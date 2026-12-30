// The damage chart: a line drawing from above of the police car or racer you are fighting, with its engine, frame, bodywork and
// wheels coloured by how much is left of them. It only reads and shows: no chance, nothing of the drive.
// A car's damage is `harm` on a Chaser (js/pursuit.js) or a rival of camp.rivals: { engine, frame, front, rear, left, right, fl, fr,
// rl, rr } from 0 (whole) to 1 (gone), `out` once it is finished, `hit`: up by one with every damaging blow of the player. No harm: no chart.
// The drawing and what each number means are pure, in js/damageplan.js (tools/damagechart.mjs). Styles: damagechart.css.
import { planOf } from './fleet.js';
import { HULL } from './crash.js';
import { drawing, PARTS, level, health, rowsOf } from './damageplan.js';

const HOLD = 9, // seconds the chart stays with the car you hit last
  AFTER = 3, // and with one that is out
  REACH = 120, // metres: further off it is of no use
  NEAR = 30, // a car this close shows its damage though you did not do it
  LOSE = 45; // and keeps the chart until it is this far off

const CALLED = { Patrol: 'Patrol car', Unmarked: 'Unmarked car' };
const title = s => ((s = s.replace(/^the /i, '')), s[0].toUpperCase() + s.slice(1));

/** Whom the chart is about. Reads the campaign, writes nothing into it */
export function createDamage(camp) {
  const seen = new WeakMap(), // car: its `hit` when last looked at
    at = camp.v3.clone(),
    me = camp.v3.clone(),
    view = { key: null, name: '', id: '', size: null, harm: null };
  let car = null,
    mine = false, // because of a blow of the player's, not only because it is near
    till = 0,
    ended = 0,
    was = 0;
  const show = (c, name, id, size) => {
    view.key = c;
    view.name = name;
    view.id = id;
    view.size = size;
    view.harm = c.harm;
  };
  /** Everybody it may be about: f(car, its model, name, id of its plan) */
  function each(f) {
    const { job } = camp;
    for (const r of camp.rivals) f(r, r.o, r.r.name, r.r.car);
    if (job) for (const c of job.cars) if (c.on) f(c, c.o, c.who?.name || c.name || 'Car', c.who?.car || '');
    if (!job?.patrol) for (const u of camp.police.units) if (u.busy && u.h.on) f(u.h, u.o, CALLED[u.ty.name] || u.ty.name, u.ty.name);
  }
  return {
    /** For the HUD, once a frame: { key, name, id, size, harm }, or null */
    hud() {
      if (camp.mode === 'done' || camp.mode === 'grid' || camp.jump.on || camp.tdrive.on || camp.school.on) return (car = null);
      const now = camp.E.S.t;
      if (now < was) till = ended = 0; // a new start of the clock
      was = now;
      me.setFromMatrixPosition(camp.E.hero().group.matrixWorld);
      let near = null,
        least = NEAR,
        still = null,
        struck = null;
      each((c, o, name, id) => {
        const { harm } = c;
        if (!harm) return;
        const before = seen.get(c),
          hit = harm.hit || 0;
        seen.set(c, hit);
        if (!o.group.visible) return;
        const d = at.setFromMatrixPosition(o.group.matrixWorld).distanceTo(me),
          it = [c, name, id, d];
        if (d > REACH) return;
        // fewer than before: it is new on the road, or the game went back
        if (before != null && hit > before) struck = it;
        if (c === car) still = it;
        if (d < least && !harm.out && PARTS.some(p => level(harm[p]))) ((least = d), (near = it));
      });
      let it = null;
      if (struck) ((it = struck), (mine = true), (till = now + HOLD), (ended = 0));
      else if (still) {
        const { harm } = still[0];
        if (harm.out) ended ||= now + AFTER;
        else ended = 0;
        const on = ended ? now < ended : mine && now < till ? true : still[3] < LOSE && PARTS.some(p => level(harm[p]));
        if (on) it = still;
      }
      if (!it && near) ((it = near), (mine = false), (ended = 0));
      car = it?.[0] || null;
      if (!car) return null;
      show(car, title(it[1]), it[2], car.wid ? [car.len, car.wid] : null);
      return view;
    },
  };
}

const NS = 'http://www.w3.org/2000/svg',
  plans = new Map();
const planFor = (id, size) => {
  const key = id || String(size);
  let p = plans.get(key);
  if (!p) plans.set(key, (p = drawing(id, planOf(id), HULL[id] || size || [4.5, 1.7, 0])));
  return p;
};

/** The chart itself, a piece of the HUD. h: the element maker of js/menu.js */
export function createDamageChart({ h }) {
  const name = h('b', {}),
    svg = document.createElementNS(NS, 'svg'),
    rows = rowsOf({}).map(([word]) => {
      const fill = h('i', {});
      return { fill, el: h('div', { class: 'dc-row' }, h('span', { text: word }), h('div', { class: 'dc-bar' }, fill)) };
    }),
    all = h('i', {});
  let word;
  const el = h(
    'div',
    { class: 'hud-harm', hidden: true },
    h('header', {}, name, (word = h('small', { lang: 'ja', text: '損傷' }))),
    h('div', { class: 'dc-body' }, svg, h('div', { class: 'dc-rows' }, ...rows.map(r => r.el))),
    h('div', { class: 'dc-bar dc-all' }, all),
  );
  svg.setAttribute('aria-hidden', 'true');
  let drawn = '',
    key = null,
    parts = {},
    now = {}; // what each part last showed
  const put = (e, k, v) => {
    if (now[k] === v) return false;
    const first = !(k in now);
    now[k] = v;
    e.dataset.lv = v;
    return !first;
  };
  const width = (e, k, v) => {
    const w = Math.round(v * 50) * 2;
    if (now[k] !== w) ((now[k] = w), (e.style.width = w + '%'));
  };
  function draw(id, size) {
    const plan = planFor(id, size);
    svg.setAttribute('viewBox', plan.box.join(' '));
    parts = {};
    svg.replaceChildren(
      ...plan.list.map(({ part, d, cls }) => {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', d);
        p.setAttribute('class', 'dc-' + (part ? 'part' : 'line') + (cls ? ' dc-' + cls : ''));
        if (part) (parts[part] ||= []).push(p);
        return p;
      }),
    );
  }
  return {
    el,
    /** v: what createDamage().hud() said */
    update(v) {
      if (el.hidden !== !v) el.hidden = !v;
      if (!v) return void (key = null);
      const id = v.id || String(v.size);
      if (id !== drawn) ((drawn = id), draw(v.id, v.size), (now = {}));
      if (v.key !== key) ((key = v.key), (now = {})); // another car: nothing of it has just been hit
      if (name.textContent !== v.name) name.textContent = v.name;
      const { harm } = v;
      for (const part in parts) {
        // a bike's wheels stand for two each
        const x =
            part === 'front2' ? Math.max(harm.fl || 0, harm.fr || 0) : part === 'rear2' ? Math.max(harm.rl || 0, harm.rr || 0) : harm[part],
          lv = level(x),
          worse = lv > (now[part] ?? 9);
        if (now[part] === lv) continue;
        now[part] = lv;
        for (const p of parts[part]) {
          p.dataset.lv = lv;
          if (worse) p.animate?.([{ stroke: '#fff', fill: '#fff' }, {}], { duration: 420, easing: 'ease-out' });
        }
      }
      rowsOf(harm).forEach(([, x], i) => {
        width(rows[i].fill, 'r' + i, 1 - x);
        put(rows[i].el, 'l' + i, level(x));
      });
      if (now.out !== !!harm.out)
        ((now.out = !!harm.out), (word.textContent = now.out ? 'Out' : '損傷'), (word.lang = now.out ? 'en' : 'ja'));
      const left = harm.out ? 0 : health(harm);
      width(all, 'all', left);
      put(el, 'el', harm.out ? 4 : level(1 - left));
    },
  };
}
