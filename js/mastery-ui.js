// Car mastery in the game: what the car being driven learns, its voice and horn, the last test, and the shelf with all cars. Rules and
// words: js/mastery.js. Styles: mastery.css. The pictures on the shelf are the real cars, each built, photographed once and let go again.
import { THREE, U, NL, clamp } from './kit.js';
import * as M from './mastery.js';
import * as history from './history.js';
import { CAR_STATS, eventById, eventLength, specOf } from './career.js';
import { buildCar } from './fleet.js';
import { isMyth } from './myths.js';
import { modelOf } from './finds.js';
import { aside, wetOf } from './seasons.js';
import { cityRun } from './runs.js';
import { lapTime } from './drive.js';
import { race } from './rise-ui.js';
import { streets } from './net.js';
import { HULL } from './crash.js';

const yen = n => '¥' + n.toLocaleString('en-US'),
  num = n => n.toLocaleString('en-US'),
  nameOf = id => CAR_STATS[id].name,
  short = id => nameOf(id).split(' ').slice(1).join(' ') || nameOf(id);
const clockOf = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

// ---------------------------------------------------------------- the last test
/** Seconds asked for: what a good driver needs in this very car, most of it as it stands in your garage, some as it was built */
export function timeFor(camp, ev, carId) {
  const model = modelOf(carId),
    run = spec =>
      ev.road
        ? cityRun(ev, spec, camp.paths)
        : lapTime(spec, g => camp.curveG(g), camp.loop, eventLength(ev), {
            from: camp.G(ev.di, ev.s),
            skill: 0.9,
            line: 0.62,
            wet: wetOf(ev),
          }) *
            (1.09 + 0.32 * ev.traffic) +
          1,
    parts = camp.career.state.cars[carId]?.parts || {},
    { ramps } = streets;
  streets.ramps = false; // the way as it is in an event: no short cut by the slip roads
  const t = 0.35 * run(specOf(model, {})) + 0.65 * run(specOf(model, parts));
  streets.ramps = ramps;
  return Math.round(t * ev.data.pace * 10) / 10;
}
/** The test of a car as an event, ready to start. carId: the car it is driven in, of that model */
export function testFor(camp, carId) {
  const t = M.testOf(carId),
    ev = race({ ...t, ...(t.to ? { to: { ...eventById(t.like).to, ...t.to } } : null) });
  if (ev.type === 'time' || ev.type === 'tofu') {
    const s = timeFor(camp, ev, carId);
    ev.times = [s, s, s];
  }
  return ev;
}
/** What has to be done, with its number */
const asked = ev =>
  ev.times
    ? `Be there in ${clockOf(ev.times[0])}`
    : ev.type === 'drift'
      ? `${num(ev.data.target)} points`
      : ev.type === 'jump'
        ? `Fly ${ev.data.target} m`
        : ev.type === 'race'
          ? 'Come first'
          : 'Win the duel';

// ---------------------------------------------------------------- on the road
const PLACE = { 3: 'town', 12: 'town', 13: 'town', 4: 'pass', 5: 'pass', 9: 'pass', 10: 'pass' },
  FAST = 50; // m/s from which a kilometre counts as high speed

export const create = (E, camp, rise) => {
  const state = () => camp.career.state,
    run = { acc: 0, clean: 0, slid: 0 },
    news = [];
  // the points of the car being driven, for a rewind: a chain that is taken back takes back what it taught. Levels reached stay
  const mine = {
    get x() {
      const s = state();
      return s.rise?.mastery?.c[modelOf(s.current)]?.x || 0;
    },
    set x(v) {
      const s = state(),
        r = s.rise?.mastery?.c[modelOf(s.current)];
      if (r) r.x = v;
    },
  };
  let tick = 0,
    quiet = 0,
    gas = 0,
    lift = 0;
  const here = (di = E.S.di) => (PLACE[di] ? [PLACE[di]] : []),
    wet = () => E.S.rain > 0.4 || camp.wet > 0.3,
    yours = () => !camp.job?.patrol && !camp.jump.on && !camp.tdrive.on && !camp.school.on && !!state().current;
  function learn(n, tags) {
    if (!yours()) return;
    const out = M.learn(state(), n, tags);
    if (out) told(out);
  }
  /** The frame on the plate is on the car at once */
  const dress = () => {
    const id = state().current,
      h = E.hero?.();
    if (id && h?.setParts && !E.badge?.()) h.setParts(camp.career.worn(id));
  };
  function told({ id, from, to, old }) {
    const s = state();
    if (old)
      news.push({
        title: old.cars > 1 ? `${old.cars} cars know you already` : 'Your car knows you already',
        jp: '愛車',
        text: `${yen(old.cash)} in the glovebox${old.cars > 1 ? 'es' : ''}. See Car mastery in Your rise`,
      });
    if (to <= from) return;
    if (from < 1 && s.cars[s.current]) history.add(s.cars[s.current], s.current, 'i', { where: 'one' });
    const step = M.STEPS[to - 1],
      text =
        to === 1
          ? M.rowOf(id).hello
          : to === 5
            ? 'Something to choose: see Car mastery in Your rise'
            : to === M.TOP
              ? 'Its last test is open: see Car mastery in Your rise'
              : M.stepText(id, to);
    news.push({ title: `${short(id)}, level ${to}: ${step.name}`, jp: step.jp, text, big: to === M.TOP || to === 5 });
    rise.changed();
    if (to >= 8 && from < 8) dress();
    camp.save();
  }
  return {
    begin() {
      const s = state();
      if (s.rise?.mastery || !s.current || !M.IDS.some(id => M.levelOf(s, id))) return;
      const { old } = M.open(s);
      if (old) told({ from: 0, to: 0, old });
    },
    leave() {
      news.length = 0;
      run.acc = run.clean = 0;
    },
    moved() {
      run.acc = run.clean = 0;
    },
    /** Its own horn from level 6: {notes, step}, or nothing for the ordinary one */
    horn() {
      const id = state().current;
      return yours() && M.levelOf(state(), id) >= 6 ? { notes: M.rowOf(id).horn, step: M.rowOf(id).step } : undefined;
    },
    step(dt) {
      const { mode, body: b } = camp;
      if (quiet > 0) quiet -= dt;
      if (news.length && mode === 'roam' && !E.busy() && quiet <= 0) {
        const n = news.shift();
        rise.say({ ...n, kind: 'mastery' });
        E.P.sfx?.(n.big ? 'win' : 'bank');
        quiet = 5;
      }
      if ((mode !== 'roam' && mode !== 'run') || !yours()) return;
      const m = Math.abs(b.speed) * dt;
      run.acc += m;
      run.clean += m;
      if ((tick += dt) > 0.5) {
        tick = 0;
        const id = state().current,
          tags = here();
        if (b.speed > FAST) tags.push('speed');
        if (wet()) tags.push('rain');
        if (run.acc > 5) learn((run.acc / 1000) * M.kmWorth(modelOf(id)), tags);
        if (run.slid) learn(run.slid * M.GAIN.slide, ['slide', ...here()]);
        run.acc = run.slid = 0;
        if (run.clean > 1000) {
          run.clean -= 1000;
          learn(M.GAIN.clean, ['clean']);
        }
      }
      this.voice(dt, b);
    },
    /** From level 4 it is heard when the gas is let go at high revs */
    voice(dt, b) {
      const g = camp.inp.gas,
        off = gas > 0.6 && g < 0.2;
      gas += (g - gas) * Math.min(1, dt * 9);
      if (lift > 0) lift -= dt;
      if (!off || lift > 0 || b.shift > 0 || camp.harm.out || b.rpm < b.spec.redline * 0.68) return;
      const id = state().current;
      if (M.levelOf(state(), id) < 4) return;
      lift = 1.1;
      const { pipe } = M.rowOf(id);
      E.P.sfx?.(pipe === 'pop' ? 'backfire' : 'flutter', 0.45 + 0.3 * clamp(b.rpm / b.spec.redline, 0, 1));
      if (pipe === 'pop' && E.rig.id !== 'cockpit') {
        const z = b.length / 2,
          c = Math.cos(b.psi),
          s = Math.sin(b.psi);
        E.fx.sparks(camp.path.pos(b.s - z * c + 0.3 * s, b.lat - z * s, 0.3), null, 3);
      }
    },
    touch(v, knock) {
      if (knock) run.clean = 0;
    },
    feat(name, pts, once) {
      if (name === 'Drift') run.slid += pts;
      else if (once && name.startsWith('Near miss')) learn(M.GAIN.near, ['near', ...here()]);
    },
    hear(kind, d) {
      const G = M.GAIN;
      if (kind === 'event') {
        const { e, out, had } = d;
        if (!e || e.type === 'patrol') return;
        const tags = here(e.di);
        if (e.type === 'drift') tags.push('slide');
        else if (e.type === 'tofu') tags.push('tofu');
        else if (e.type === 'shake' || e.hot) tags.push('police');
        else if (e.type === 'race' || e.type === 'duel') tags.push('race');
        else if (e.type === 'time' && !PLACE[e.di]) tags.push('speed');
        if (wetOf(e)) tags.push('rain');
        learn((G.medal[out?.medal] || G.tried) + (out?.medal && !had ? G.first : 0), tags);
      } else if (kind === 'battle') learn(d.won ? G.battle : G.lost, ['race', ...here()]);
      else if (kind === 'chain') learn(Math.min(G.chainMost, d.points * G.chain), []);
      else if (kind === 'dare') learn(G.dare, here());
      else if (kind === 'trap') learn(G.star * d.stars, ['speed', ...here()]);
      else if (kind === 'zone')
        d.out?.record && learn(G.star * d.out.stars, [String(d.id).startsWith('zd') ? 'slide' : 'speed', ...here()]);
      else if (kind === 'escape') learn(G.escape * Math.max(1, d.report?.heat || 1), ['police']);
      else if (kind === 'takedown') learn(G.takedown, ['police']);
      else if (kind === 'taxi') learn(d.good ? G.taxi : G.taxi / 2, ['tofu', ...here()]);
      else if (kind === 'job') learn(G.job, here());
    },
    keep(r) {
      r.num(mine, 'x');
      for (const k of ['acc', 'clean', 'slid']) r.num(run, k);
    },
    done(ev, won, res) {
      const s = state(),
        { car } = ev.data,
        good = M.judge(ev, won, res),
        got = good ? M.master(s, car) : null,
        facts = [],
        was =
          ev.type === 'time' || ev.type === 'tofu'
            ? res.why
              ? res.why
              : `${clockOf(res.time)}, asked for ${clockOf(ev.times[0])}`
            : ev.type === 'drift'
              ? `${num(res.score)} points, asked for ${num(ev.data.target)}`
              : ev.type === 'jump'
                ? res.score > 0
                  ? `${res.score} m, asked for ${ev.data.target} m`
                  : res.why || 'Into the water'
                : ev.type === 'race' && res.place
                  ? `You came ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][res.place - 1]}`
                  : res.why || '';
      if (got?.first) {
        const id = s.current;
        if (s.cars[id]) history.add(s.cars[id], id, 'i', { value: 1, where: 'mastered' });
        facts.push(['Money', yen(got.cash)], ['Fans', '+' + num(got.fans)]);
        if (got.paint) facts.push(['New paint', 'Old silver 燻し銀']);
        if (got.set) facts.push([got.set.name, got.set.text]);
        dress();
      }
      return {
        won: good,
        title: ev.name,
        jp: ev.jp,
        head: good ? (got?.first ? `${short(car)}, mastered` : 'Again, and it was good') : 'Not yet',
        sub: was,
        lines: good ? [M.rowOf(car).done] : ['It knows what went wrong, and so do you. Go again whenever you like.'],
        facts,
      };
    },
  };
};

// ---------------------------------------------------------------- pictures of the cars
const shots = new Map(), // key: {small, big} canvases
  KEEP = 7; // large ones
let queue = [],
  working = 0;
const lookKey = (career, id) => {
  const c = career.state.cars[id];
  return JSON.stringify([id, c?.look, c?.parts, c?.design, c ? M.frameOf(career.state, id) : 0]);
};
/** Photograph a car: small from the side for the shelf, large from the front corner. what: 'small' or 'big' */
function shoot(E, career, id, canvases) {
  const r = E.renderer(),
    c = career.state.cars[id],
    h = aside(() => {
      const o = buildCar(id, { detail: 'rival' });
      o.setLook(c?.look || {});
      if (c) o.setParts?.(career.worn(id));
      return o;
    }),
    scene = new THREE.Scene(),
    lamps = U.uLamp.value.map(v => v.clone()),
    cols = U.uLampCol.value.map(v => v.clone()),
    was = r.getRenderTarget(),
    clear = r.getClearColor(new THREE.Color()),
    alpha = r.getClearAlpha(),
    auto = r.autoClear;
  h.group.visible = true;
  h.group.position.set(0, 0, 0);
  h.update?.({ dt: 0, t: 0, speed: 0, steer: 0, brake: 0, indicator: 0, lights: true });
  // no light on a road that is not there
  h.group.children.forEach(o => o.isMesh && o.material === h.parts.glowM && (o.visible = false));
  scene.add(h.group);
  for (const [what, cv] of canvases) {
    const W = cv.width,
      H = cv.height,
      big = what === 'big',
      cam = new THREE.PerspectiveCamera(1, W / H, 0.1, 60);
    h.group.rotation.y = big ? 0.62 : 0;
    if (big) {
      cam.position.set(-11.5, 1.9, 0);
      cam.lookAt(0, 0.53, 0.05);
      const [l, w] = HULL[modelOf(id)];
      cam.fov = (((l * 0.815 + w * 0.6) * 1.12) / 11.5 / (W / H)) * 57.3; // the whole car, whatever its length
    } else {
      cam.position.set(-22, 1.3, 0);
      cam.lookAt(0, 0.68, 0);
      cam.fov = 4.6;
    }
    cam.updateProjectionMatrix();
    cam.layers.enableAll();
    cam.updateMatrixWorld();
    [
      [-4.2, 4.4, -2.6, 15, 3.1, 2.9, 2.6],
      [-3.4, 2.2, 3.8, 14, 2.6, 1.5, 1.9],
      [2.6, 3.8, 0.4, 13, 2.2, 2.5, 3.6],
      [-5.4, 0.5, 0.4, 9, 0.5, 0.7, 1.5],
    ].forEach(([x, y, z, rr, a, b, g], i) => {
      U.uLamp.value[i].set(x, y, z, rr);
      U.uLampCol.value[i].set(a, b, g, 0);
    });
    for (let i = 4; i < NL; i++) U.uLampCol.value[i].set(0, 0, 0, 0);
    const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }),
      px = new Uint16Array(W * H * 4);
    r.setRenderTarget(rt);
    r.setClearColor(0, 0);
    r.autoClear = true;
    r.render(scene, cam);
    r.readRenderTargetPixels(rt, 0, 0, W, H, px);
    rt.dispose();
    const g = cv.getContext('2d'),
      img = g.createImageData(W, H),
      half = THREE.DataUtils.fromHalfFloat;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const a = ((H - 1 - y) * W + x) * 4,
          b = (y * W + x) * 4;
        for (let i = 0; i < 3; i++) img.data[b + i] = 255 * (1 - Math.exp(-half(px[a + i]) * 1.25)) ** (1 / 2.2);
        img.data[b + 3] = 255 * clamp(half(px[a + 3]), 0, 1);
      }
    g.putImageData(img, 0, 0);
    cv.dataset.done = '1';
  }
  r.setRenderTarget(was);
  r.setClearColor(clear, alpha);
  r.autoClear = auto;
  U.uLamp.value.forEach((v, i) => v.copy(lamps[i]));
  U.uLampCol.value.forEach((v, i) => v.copy(cols[i]));
  scene.remove(h.group);
  h.dispose?.();
}
const canvas = (w, h, cls) => Object.assign(document.createElement('canvas'), { width: w, height: h, className: cls });
/** The picture of a car, filled in when its turn comes */
function picture(kit, id, what) {
  const key = lookKey(kit.career, id),
    has = shots.get(key) || {};
  shots.set(key, has);
  if (!has[what]) {
    has[what] = what === 'big' ? canvas(660, 300, 'ms-big') : canvas(216, 78, 'ms-small');
    queue.push({ id, key, what, cv: has[what] });
    if (what === 'big') {
      const large = [...shots.values()].filter(s => s.big && s.big !== has.big);
      while (large.length >= KEEP) delete large.shift().big;
    }
  }
  work(kit);
  return has[what];
}
function work(kit) {
  if (working || !queue.length || !kit.camp) return;
  working = setTimeout(() => {
    working = 0;
    // the large one of the car being looked at first
    const i = Math.max(
        0,
        queue.findIndex(q => q.what === 'big' && q.cv.isConnected),
      ),
      next = queue[i],
      same = queue.filter(q => q.key === next.key);
    if (!document.querySelector('.ms')) return; // the screen is shut: go on when it is open again
    queue = queue.filter(q => q.key !== next.key);
    try {
      shoot(
        kit.camp.E,
        kit.career,
        next.id,
        same.map(q => [q.what, q.cv]),
      );
    } catch (e) {
      console.warn('mastery picture', next.id, e);
    }
    work(kit);
  }, 30);
}
/** For the checks: pictures still to be taken */
export const pending = () => queue.length + (working ? 1 : 0);

// ---------------------------------------------------------------- the screen
const NS = 'http://www.w3.org/2000/svg',
  sv = (tag, at = {}, ...kids) => {
    const e = document.createElementNS(NS, tag);
    for (const k in at) e.setAttribute(k, at[k]);
    e.append(...kids.filter(Boolean));
    return e;
  };
/** The ten things as small signs, 16 by 16 */
const SIGN = {
  word: 'M2 3h12v8H8l-3 3v-3H2z',
  own: 'M8 1l2 5h5l-4 3 2 6-5-4-5 4 2-6-4-3h5z',
  money: 'M3 2l5 6 5-6M8 8v6M4 9h8M4 12h8',
  pipe: 'M1 9h7l2-2h1v6h-1l-2-2H1zM13 6l2-2M13 10h3M13 14l2 2',
  pick: 'M8 15V9M8 9L3 4M8 9l5-5M1 6V2h4M11 2h4v4',
  horn: 'M1 6h3l7-4v12l-7-4H1zM13 5c2 2 2 4 0 6',
  frame: 'M1 4h14v8H1zM4 7h8v2H4z',
  test: 'M3 15V1h10l-3 3 3 3H3',
};
const sign = kind =>
  sv(
    'svg',
    { viewBox: '-1 -1 18 18', class: 'ms-sign', 'aria-hidden': 'true' },
    sv('path', {
      d: SIGN[kind],
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.6,
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
    }),
  );
/** A ring: how far round the ten levels. The seal goes in the middle once it is mastered */
function ring(lv, share, done, R = 20) {
  const n = M.TOP,
    parts = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + ((i + 0.08) / n) * 2 * Math.PI,
      b = -Math.PI / 2 + ((i + 0.92) / n) * 2 * Math.PI,
      arc = (from, to) =>
        `M${(R * Math.cos(from)).toFixed(2)} ${(R * Math.sin(from)).toFixed(2)}A${R} ${R} 0 0 1 ${(R * Math.cos(to)).toFixed(2)} ${(R * Math.sin(to)).toFixed(2)}`;
    parts.push(sv('path', { d: arc(a, b), class: i < lv ? 'on' : 'off' }));
    if (i === lv && share > 0.02) parts.push(sv('path', { d: arc(a, a + (b - a) * share), class: 'now' }));
  }
  return sv(
    'svg',
    { viewBox: `${-R - 4} ${-R - 4} ${2 * R + 8} ${2 * R + 8}`, class: 'ms-ring' + (done ? ' done' : ''), 'aria-hidden': 'true' },
    ...parts,
  );
}
/** The seal of a car mastered: 極 in a red square, cut a little unevenly */
const seal = h => h('span', { class: 'ms-seal', lang: 'ja', 'aria-hidden': 'true', text: '極' });

let chosen = null, // the car on the stage, and which of its ten things is being read
  step = null;
const known = (career, id) => !!M.ownedOf(career.state, id) || M.levelOf(career.state, id) > 0,
  hidden = (career, id) => isMyth(id) && !known(career, id);

/** Its card on the screen "Your rise" */
export const card = {
  id: 'mastery',
  name: 'Car mastery',
  jp: '愛車',
  line(career) {
    const s = career.state,
      n = M.count(s),
      w = M.waiting(s)[0];
    if (w) return M.standing(s, w).ready ? `The last test of your ${short(w)} is open` : `Your ${short(w)} has something for you to choose`;
    const id = s.current && modelOf(s.current);
    return `${n ? `${n} mastered. ` : ''}${id ? `${short(id)}: level ${M.levelOf(s, id)} of ${M.TOP}` : 'Every car gets to know you'}`;
  },
  alert: career => M.waiting(career.state).length > 0,
  share: career =>
    M.SHELF.reduce((a, id) => a + M.levelOf(career.state, id) + (M.mastered(career.state, id) ? 1 : 0), 0) / (M.SHELF.length * 11),
};

/** One small line for the garage and the dealer: ten pips, what they mean, and the way to the shelf */
export function masteryLine(career, id, { button, h, go }) {
  if (!M.rowOf(id)) return null;
  const s = M.standing(career.state, id);
  return button(
    [
      h(
        'span',
        { class: 'ms-pips' + (s.mastered ? ' done' : ''), 'aria-hidden': 'true' },
        Array.from({ length: M.TOP }, (_, i) => h('i', { class: i < s.lv ? 'on' : '' })),
      ),
      h('span', { text: M.lineOf(career.state, id) }),
      s.ready || s.choose ? h('i', { class: 'ms-dot', 'aria-label': 'Something waits' }) : null,
    ],
    () => {
      chosen = modelOf(id);
      step = null;
      go('mastery');
    },
    { class: 'ms-line', 'data-k': 'mastery' },
  );
}

export function screen(kit) {
  const { career, h, button, panel, sound, camp } = kit,
    s = career.state,
    cars = M.IDS;
  chosen = cars.includes(chosen) ? chosen : M.waiting(s)[0] || (s.current && modelOf(s.current)) || cars[0];
  const stage = h('section', { class: 'ms-stage' }),
    way = h('div', { class: 'ms-way', role: 'group', 'aria-label': 'Ten levels' }),
    info = h('div', { class: 'ms-info', 'aria-live': 'polite' }),
    tiles = new Map();
  const first = () => {
    const st = M.standing(s, chosen);
    return st.choose ? 5 : Math.min(M.TOP, st.lv + 1);
  };
  const refocus = k => requestAnimationFrame(() => root.querySelector(`[data-k="${k}"]`)?.focus({ preventScroll: true }));

  function drawStage() {
    const id = chosen,
      st = M.standing(s, id),
      r = M.rowOf(id),
      own = M.ownedOf(s, id),
      dark = hidden(career, id),
      c = CAR_STATS[id],
      pic = picture(kit, own || id, 'big'),
      said = dark
        ? 'Nobody will say whose it is, or where it is kept.'
        : st.mastered
          ? r.done
          : st.lv
            ? r.hello
            : own
              ? 'It does not know you yet. Take it out.'
              : 'Not in your garage.';
    pic.classList.toggle('unknown', !own && !st.lv);
    stage.classList.toggle('mastered', st.mastered);
    stage.replaceChildren(
      h(
        'div',
        { class: 'ms-who' },
        h('small', { lang: 'ja', text: dark ? '？' : c.jp }),
        h('h3', { text: dark ? 'Somebody’s car' : c.name }),
        h('p', { class: 'ms-said', text: said }),
        dark
          ? null
          : h(
              'p',
              { class: 'ms-likes' },
              h('span', { text: 'Learns twice as fast from' }),
              r.likes.map(k => h('b', {}, M.LIKES[k].name, h('small', { lang: 'ja', text: M.LIKES[k].jp }))),
            ),
      ),
      h('div', { class: 'ms-floor' }, pic),
      h(
        'div',
        { class: 'ms-dial' },
        ring(st.lv, st.share, st.mastered),
        st.mastered ? seal(h) : h('b', {}, String(st.lv), h('small', { text: st.lv >= M.TOP ? 'ready' : `of ${M.TOP}` })),
      ),
    );
    way.replaceChildren(
      h('i', { class: 'ms-road', style: `--at:${(((st.lv - 1 + (st.lv >= M.TOP ? 0 : st.share)) / (M.TOP - 1)) * 100).toFixed(1)}%` }),
      ...M.STEPS.map(x =>
        button([sign(x.kind), h('small', { text: String(x.n) })], () => read(x.n), {
          class:
            'ms-step' +
            (x.n <= st.lv ? ' got' : x.n === st.lv + 1 ? ' next' : '') +
            (x.n === M.TOP && st.mastered ? ' won' : '') +
            ((x.n === 5 && st.choose) || (x.n === M.TOP && st.ready) ? ' waits' : ''),
          'data-k': 'step-' + x.n,
          'aria-label': `Level ${x.n}: ${x.name}`,
          onfocus: () => read(x.n),
        }),
      ),
    );
    drawInfo();
  }
  function read(n) {
    if (step === n) return;
    step = n;
    drawInfo();
  }
  function drawInfo() {
    if (typeof step === 'string') return drawSet();
    const n = (step ||= first()),
      id = chosen,
      st = M.standing(s, id),
      x = M.STEPS[n - 1],
      own = M.ownedOf(s, id),
      got = n <= st.lv,
      acts = [];
    let title = [`Level ${n}: ${x.name} `, h('small', { lang: 'ja', text: x.jp })],
      text = hidden(career, id) ? 'It would have to be yours first.' : M.stepText(id, n),
      note = got ? 'Yours' : n === st.lv + 1 && (own || st.lv) ? `${st.left} points to go` : '';
    if (hidden(career, id)) note = '';
    else if (n === M.TOP) {
      const ev = camp ? testFor(camp, own || id) : null,
        t = M.testOf(id);
      title = [`The last test: ${t.name} `, h('small', { lang: 'ja', text: t.jp })];
      text = t.data.goal;
      note = st.mastered
        ? 'Mastered: both of its choices, a gold frame and its seal are yours'
        : `${ev ? asked(ev) + '. ' : ''}Prize ${yen(M.gift(id, 10))}${M.count(s) ? '' : ' and a paint nobody sells'}`;
      if (st.lv >= M.TOP)
        acts.push(
          button(st.mastered ? 'Drive it again' : 'Drive the last test', () => start(own), {
            class: st.mastered ? '' : 'cm-primary',
            'data-k': 'test',
            'aria-disabled': own ? null : 'true',
            why: 'You need the car for that',
          }),
        );
    } else if ((n === 5 || n === 9) && st.lv >= 5) {
      if (st.mastered) note = 'Mastered: both at once';
      else note = st.pick ? 'You may change your mind at any time' : 'Pick one';
      if (n === 9 && !got) note = `${st.left} points to go`;
      M.picks(id, st.mastered ? 9 : Math.max(n, st.lv)).forEach((p, i) =>
        acts.push(
          button(
            [h('b', { text: st.mastered || st.pick === i + 1 ? '● ' : '○ ', 'aria-hidden': 'true' }), p.text],
            () => {
              if (st.mastered) return sound('ok');
              M.choose(s, id, i + 1);
              kit.rise?.changed();
              kit.save();
              sound('ok');
              drawStage();
              mark(id);
              refocus('pick-' + (i + 1));
            },
            {
              class: 'ms-pick' + (st.mastered || st.pick === i + 1 ? ' on' : ''),
              'data-k': 'pick-' + (i + 1),
              'aria-pressed': String(st.mastered || st.pick === i + 1),
            },
          ),
        ),
      );
    } else if (n === 5)
      text = M.picks(id)
        .map(p => p.text)
        .join(', or: ');
    else if (n === 4 && got)
      acts.push(button('Hear it', () => camp?.E.P.sfx?.(M.rowOf(id).pipe === 'pop' ? 'backfire' : 'flutter', 0.8), { 'data-k': 'hear' }));
    else if (n === 6 && got)
      acts.push(button('Hear it', () => camp?.E.P.horn?.({ notes: M.rowOf(id).horn, step: M.rowOf(id).step }), { 'data-k': 'hear' }));
    else if (n === 8 && got) {
      acts.push(
        button(
          st.frameOff ? 'Put it on' : 'Take it off',
          () => {
            M.toggleFrame(s, id);
            kit.save();
            if (camp && s.current && modelOf(s.current) === id) camp.E.hero()?.setParts?.(career.worn(s.current));
            sound('ok');
            drawStage();
            refocus('frame');
          },
          { 'data-k': 'frame' },
        ),
      );
    }
    info.dataset.got = got ? '1' : '';
    info.replaceChildren(
      h('div', {}, h('h4', {}, title), h('p', { text }), note ? h('small', { class: 'ms-note', text: note }) : null),
      ...(acts.length ? [h('div', { class: 'ms-acts' }, acts)] : []),
    );
    way.querySelectorAll('.ms-step').forEach((b, i) => b.classList.toggle('read', i + 1 === n));
    keys.querySelectorAll('.read').forEach(b => b.classList.remove('read'));
  }
  function drawSet() {
    const x = M.sets(s)[+step.slice(4)];
    info.dataset.got = x.open ? '1' : '';
    info.replaceChildren(
      h(
        'div',
        {},
        h('h4', {}, `${x.name} `, h('small', { lang: 'ja', text: x.jp })),
        h('p', { text: x.text }),
        h('small', {
          class: 'ms-note',
          text: x.open
            ? 'Open, whatever you drive'
            : `Master ${x.all ? `${x.need} of the cars on sale` : `${x.need} cars`}: ${x.have} of ${x.need}`,
        }),
      ),
    );
    way.querySelectorAll('.read').forEach(b => b.classList.remove('read'));
    keys.querySelectorAll('.ms-key').forEach((b, i) => b.classList.toggle('read', step === 'set-' + i));
  }
  function start(own) {
    const why = kit.act('riseBusy');
    if (why) return (sound('deny'), kit.pop(why, 'warn'));
    if (s.current !== own) {
      camp.stow?.(); // the damage of the one you leave stays with it
      career.select(own);
    }
    kit.start(testFor(camp, own));
  }
  const mark = id => {
    const st = M.standing(s, id),
      el = tiles.get(id);
    el.querySelector('.ms-dot')?.remove();
    if (M.waiting(s).includes(id)) el.append(h('i', { class: 'ms-dot', 'aria-label': 'Something waits' }));
    el.setAttribute('aria-current', String(id === chosen));
    el.classList.toggle('mastered', st.mastered);
  };
  function show(id) {
    const old = chosen;
    chosen = id;
    step = null;
    if (M.look(s, id)) kit.save();
    drawStage();
    mark(old);
    mark(id);
  }
  // the keys: what masteries open together
  const keys = h(
    'div',
    { class: 'ms-keys', role: 'group', 'aria-label': 'What masteries open together' },
    M.sets(s).map((x, i) =>
      button(
        [
          sv(
            'svg',
            { viewBox: '0 0 12 24', 'aria-hidden': 'true' },
            sv('path', {
              d: 'M6 1a5 5 0 0 1 2 9.6V22H6.6v-2H4v-2h1v-2H4v-5.4A5 5 0 0 1 6 1zm0 3a1.8 1.8 0 1 0 0 3.6A1.8 1.8 0 0 0 6 4z',
              fill: 'currentColor',
            }),
          ),
          h('small', { text: `${x.have}/${x.need}` }),
        ],
        () => ((step = 'set-' + i), drawSet()),
        {
          class: 'ms-key' + (x.open ? ' open' : ''),
          'data-k': 'set-' + i,
          'aria-label': `${x.name}: ${x.have} of ${x.need}`,
          onfocus: () => ((step = 'set-' + i), drawSet()),
        },
      ),
    ),
  );
  const shelf = h(
    'div',
    { class: 'ms-shelf', role: 'group', 'aria-label': 'Your cars' },
    cars.map(id => {
      const st = M.standing(s, id),
        own = M.ownedOf(s, id),
        pic = picture(kit, own || id, 'small'),
        el = button(
          [
            pic,
            h('span', { class: 'ms-tag', text: hidden(career, id) ? '？' : short(id) }),
            h(
              'span',
              { class: 'ms-mini' },
              ring(st.lv, st.share, st.mastered, 12),
              st.mastered ? seal(h) : h('b', { text: String(st.lv) }),
            ),
          ],
          () => {
            if (chosen !== id) show(id);
            sound('ok');
          },
          {
            class: 'ms-car',
            'data-k': 'car-' + id,
            'data-first': id === chosen || null,
            'aria-label': hidden(career, id)
              ? 'A car nobody talks about'
              : `${nameOf(id)}, level ${st.lv}${st.mastered ? ', mastered' : ''}`,
            onfocus: () => chosen !== id && show(id),
          },
        );
      pic.classList.toggle('unknown', !known(career, id));
      tiles.set(id, el);
      return el;
    }),
  );
  const root = h('div', { class: 'ms' }, stage, way, info, h('div', { class: 'ms-rack' }, keys, shelf));
  /** The arrow keys here, for js/menu.js: road, what can be done, keys and shelf lie under one another whatever their places. True: moved */
  root.move = (dx, dy) => {
    const cur = document.activeElement,
      to = el => {
        if (!el) return false;
        sound('move');
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: 'nearest', inline: shelf.contains(el) ? 'center' : 'nearest' });
        return true;
      },
      tile = tiles.get(chosen),
      act = info.querySelector('button'),
      road = way.querySelector(`[data-k="step-${typeof step === 'number' ? step : first()}"]`),
      near = (box, fn) => [...box.children].some(el => el !== cur && fn(el.getBoundingClientRect(), cur.getBoundingClientRect()));
    if (!root.contains(cur)) return dy > 0 && !cur?.closest?.('header') ? false : dy > 0 && to(road);
    if (shelf.contains(cur)) {
      if (dy < 0) return to(road);
      if (!dx) return false;
      return to(dx < 0 ? cur.previousElementSibling || keys.lastElementChild : cur.nextElementSibling) || true;
    }
    if (keys.contains(cur)) {
      if (dx > 0 && !near(keys, (a, b) => a.left >= b.right - 2 && Math.abs(a.top - b.top) < 9)) return to(tile);
      if (dy && near(keys, (a, b) => (dy > 0 ? a.top >= b.bottom - 2 : a.bottom <= b.top + 2))) return false;
      return dy < 0
        ? to(act || road)
        : dy > 0
          ? shelf.getBoundingClientRect().top > cur.getBoundingClientRect().top + 20 && to(tile)
          : false;
    }
    if (info.contains(cur)) return dy < 0 ? to(road) : dy > 0 && to(tile);
    if (way.contains(cur) && dy) {
      if (near(way, (a, b) => (dy > 0 ? a.top >= b.bottom - 2 : a.bottom <= b.top + 2))) return false;
      return dy > 0 && to(act || tile);
    }
    return false;
  };
  if (M.look(s, chosen)) kit.save();
  if (typeof step === 'string') step = null;
  drawStage();
  cars.forEach(mark);
  requestAnimationFrame(() => tiles.get(chosen).scrollIntoView({ block: 'nearest', inline: 'center' }));
  return panel('full', 'Car mastery', '愛車', [root]);
}
