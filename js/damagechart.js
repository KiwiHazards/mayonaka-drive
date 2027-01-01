// The damage charts: a line drawing from above of the police car or racer you have just hit, and one of your own car when it has been hit,
// with engine, frame, bodywork and wheels coloured by how much is left of them. Over the cars themselves a small bar with what is left.
// All of it goes by itself after HOLD seconds. It only reads and shows: no chance, nothing of the drive.
// A car's damage is `harm` on a Chaser (js/pursuit.js) or a rival of camp.rivals: { engine, frame, front, rear, left, right, fl, fr,
// rl, rr } from 0 (whole) to 1 (gone), `out` once it is finished, `hit`: up by one with every damaging blow of the player. No harm: no chart.
// The player's own is `camp.harm`, the same; its `hit` goes up with every damaging blow it takes.
// How it looks and when the bars show is the player's choice (js/damagelook.js, damagelook.css).
// The drawing and what each number means are pure, in js/damageplan.js (tools/damagechart.mjs). Styles: damagechart.css.
import { planOf } from './fleet.js';
import { HULL } from './crash.js';
import { look } from './damagelook.js';
import { drawing, PARTS, HOT, level, health, rowsOf } from './damageplan.js';

const HOLD = 4.5, // seconds everything here stays after a blow, then it goes by itself
  FADE = 0.35, // the last of them, going
  REACH = 120, // metres: further off it is of no use
  BARS = 90, // and a bar over a car that far off
  OVER = 0.45; // metres between a roof and its bar

const CALLED = { Patrol: 'Patrol car', Unmarked: 'Unmarked car' };
const title = s => ((s = s.replace(/^the /i, '')), s[0].toUpperCase() + s.slice(1));
const total = h => PARTS.reduce((a, p) => a + (h[p] || 0), h.out ? 1 : 0);

// what is wrong this moment, in place of the Japanese word. Hot brakes and leaks: only your own car has them (js/harm.js `live`)
const trouble = h =>
  h.out
    ? 'Out'
    : h.fire > 0
      ? 'Fire'
      : h.heat >= HOT
        ? 'Hot'
        : h.fade > 0.55
          ? 'Brakes'
          : Math.max(h.fl, h.fr, h.rl, h.rr) >= 0.8
            ? 'Flat'
            : h.leak
              ? 'Oil'
              : h.drip
                ? 'Fuel'
                : '';
/** Whom the charts and bars are about. Reads the campaign, writes nothing into it */
export function createDamage(camp) {
  const seen = new WeakMap(), // car: { hit, sum } when last looked at, and till when its bar stays
    at = camp.v3.clone(),
    me = camp.v3.clone(),
    foe = { key: null, name: '', id: '', size: null, harm: null, going: false },
    own = { ...foe, name: 'Your car' },
    bars = [], // { x, y } in shares of the screen, left: 1 to 0, harm, going, quiet (nothing new).
    // Used again; `n` of them count
    view = { foe: null, own: null, bars, n: 0 };
  let car = null,
    till = 0,
    ownHit = null,
    hot = false,
    lit = false, // on fire
    worn = false, // your engine: said once each time it gets there
    ownTill = 0,
    was = 0;
  /** Everybody it may be about: f(car, its model, name, id of its plan) */
  function each(f) {
    const { job } = camp;
    for (const r of camp.rivals) f(r, r.o, r.r.name, r.r.car);
    if (camp.duo) f(camp.duo.foe, camp.duo.o, camp.duo.r.name, camp.duo.r.car); // the other one of a tandem
    if (job) for (const c of job.cars) if (c.on) f(c, c.o, c.who?.name || c.name || 'Car', c.who?.car || '');
    if (!job?.patrol) for (const u of camp.police.units) if (u.busy && u.h.on) f(u.h, u.o, CALLED[u.ty.name] || u.ty.name, u.ty.name);
  }
  function bar(harm, now, end, cam, id) {
    const stay = look.when === 'always';
    at.y += (id === 'Heavy unit' ? 1.95 : 1.35) + OVER;
    at.project(cam);
    if (!(at.z < 1) || Math.abs(at.x) > 0.98 || Math.abs(at.y) > 0.98) return;
    const b = (bars[view.n] ||= {});
    view.n++;
    b.x = (at.x + 1) / 2;
    b.y = (1 - at.y) / 2;
    b.left = harm.out ? 0 : health(harm);
    b.harm = harm;
    b.quiet = stay && now >= end;
    b.going = !stay && end - now < FADE;
  }
  return {
    /** For the HUD, once a frame: { foe, own: { key, name, id, size, harm, going } or null, bars, n } */
    hud() {
      view.foe = view.own = null;
      view.n = 0;
      const mine = camp.harm, // the player's own car
        hits = mine?.hit ?? null,
        now = camp.E.S.t,
        off = camp.mode === 'done' || camp.mode === 'grid' || camp.jump.on || camp.tdrive.on || camp.school.on;
      if (now < was) till = ownTill = 0; // a new start of the clock
      if (off) till = ownTill = 0;
      else if (ownHit !== null && hits > ownHit) ownTill = now + HOLD;
      else if (hits < ownHit) ownTill = 0; // mended, or the game went back
      ownHit = hits;
      const heat = mine?.heat || 0;
      if (!hot && heat >= HOT) {
        hot = true;
        if (!off) ownTill = now + HOLD;
      } else if (heat < HOT - 0.12) hot = false;
      if (!lit && mine?.fire > 0) {
        lit = true;
        if (!off) ownTill = now + HOLD;
      } else if (!(mine?.fire > 0)) lit = false;
      const fade = mine?.fade || 0; // and hot brakes
      if (!worn && fade > 0.55) {
        worn = true;
        if (!off) ownTill = now + HOLD;
      } else if (fade < 0.2) worn = false;
      was = now;
      if (off) return ((car = null), view);
      if (mine && now < ownTill) {
        const { job } = camp;
        own.key = own.harm = mine;
        own.id = job?.patrol && job.unit ? job.unit.hull : camp.career.state.current;
        own.going = ownTill - now < FADE;
        view.own = own;
      }
      const { cam } = camp.E.rig;
      me.setFromMatrixPosition(camp.E.hero().group.matrixWorld);
      let there = false;
      each((c, o, name, id) => {
        const { harm } = c;
        if (!harm) return;
        const hit = harm.hit || 0,
          sum = total(harm);
        let q = seen.get(c);
        if (!q) seen.set(c, (q = { hit: 0, sum: 0, till: 0 }));
        // fewer than before: it is new on the road, or the game went back
        const struck = hit > q.hit,
          worse = sum > q.sum + 0.004;
        if (sum < q.sum - 0.004 || now < q.till - HOLD) q.till = 0;
        q.hit = hit;
        q.sum = sum;
        if (!o.group.visible) return;
        const d = at.setFromMatrixPosition(o.group.matrixWorld).distanceTo(me);
        if (d > REACH) return;
        if (worse || struck) q.till = now + HOLD;
        if (struck || (c === car && worse)) {
          car = c;
          till = now + HOLD;
          foe.name = title(name);
          foe.id = id;
          foe.size = c.wid ? [c.len, c.wid] : null;
        }
        if (c === car) there = true;
        if (d < BARS && look.when !== 'off' && (now < q.till || look.when === 'always')) bar(harm, now, q.till, cam, id);
      });
      if (!there || now >= till) car = null;
      if (car) {
        foe.key = car;
        foe.harm = car.harm;
        foe.going = till - now < FADE;
        view.foe = foe;
      }
      return view;
    },
  };
}

/** The small bars over the cars, a piece of the HUD that lies under all others. style: a look of its own, for a picture; else the chosen one */
export function createHealthBars({ h, style }) {
  const el = h('div', { class: 'harm-bars' }),
    list = [];
  el.setAttribute('aria-hidden', 'true');
  return {
    el,
    /** v: what createDamage().hud() said, or nothing */
    update(v) {
      const n = v?.n || 0,
        kind = style || look.bar;
      if (el.dataset.bar !== kind) el.dataset.bar = kind;
      while (list.length < n) {
        const fill = h('i', {}),
          four = [0, 1, 2, 3].map(() => h('u', {})),
          e = h('div', { class: 'harm-bar', hidden: true }, fill, ...four);
        el.append(e);
        list.push({ e, fill, four, w: -1, lv: -1 });
      }
      list.forEach((q, i) => {
        const on = i < n;
        if (q.e.hidden === on) q.e.hidden = !on;
        if (!on) return;
        const b = v.bars[i],
          w = Math.round(b.left * 50) * 2,
          lv = level(1 - b.left);
        q.e.style.left = (b.x * 100).toFixed(2) + '%';
        q.e.style.top = (b.y * 100).toFixed(2) + '%';
        if (q.w !== w) ((q.fill.style.width = (q.w = w) + '%'), (q.e.dataset.n = w));
        if (q.lv !== lv) q.e.dataset.lv = q.lv = lv;
        q.e.classList.toggle('going', !!b.going);
        q.e.classList.toggle('quiet', !!b.quiet);
        const rows = kind === 'parts' && b.harm && rowsOf(b.harm);
        if (rows)
          q.four.forEach((u, k) => {
            const x = rows[k][1];
            if (u.dataset.lv !== String(level(x))) u.dataset.lv = level(x);
          });
      });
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

/** A chart, a piece of the HUD. h: the element maker of js/menu.js; own: the player's car, at the other edge; style: as for the bars */
export function createDamageChart({ h, own = false, style }) {
  const name = h('b', {}),
    svg = document.createElementNS(NS, 'svg'),
    rows = rowsOf({}).map(([word]) => {
      const fill = h('i', {}),
        num = h('em', {});
      const tag = h('span', { text: word });
      return { fill, num, tag, el: h('div', { class: 'dc-row' }, tag, h('div', { class: 'dc-bar' }, fill), num) };
    }),
    all = h('i', {});
  let word;
  const el = h(
    'div',
    { class: 'hud-harm' + (own ? ' own' : ''), hidden: true },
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
    /** v: `foe` or `own` of what createDamage().hud() said */
    update(v) {
      if (el.hidden !== !v) el.hidden = !v;
      if (!v) return void (key = null);
      const kind = style || look.chart;
      if (el.dataset.chart !== kind) el.dataset.chart = kind;
      const id = v.id || String(v.size);
      if (id !== drawn) ((drawn = id), draw(v.id, v.size), (now = {}));
      el.classList.toggle('going', !!v.going);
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
      rowsOf(harm).forEach(([word, x], i) => {
        if (i === 4) {
          if (rows[i].el.hidden !== !word) rows[i].el.hidden = !word;
          if (rows[i].tag.textContent !== word) rows[i].tag.textContent = word;
        }
        width(rows[i].fill, 'r' + i, 1 - x);
        const left = Math.round(100 - x * 100);
        if (now['n' + i] !== left) rows[i].num.textContent = (now['n' + i] = left) + '%';
        put(rows[i].el, 'l' + i, level(x));
      });
      const state = trouble(harm) || '損傷';
      if (now.word !== state) ((now.word = word.textContent = state), (word.lang = state === '損傷' ? 'ja' : 'en'));
      const left = harm.out ? 0 : health(harm);
      width(all, 'all', left);
      put(el, 'el', harm.out ? 4 : level(1 - left));
    },
  };
}
