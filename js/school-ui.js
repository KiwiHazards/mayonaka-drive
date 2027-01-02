// The driving school in the game (campaign): its sign at the kerb, the borrowed car, cones, boxes and lights of a test, what the
// HUD says, and its screens. Rules, tests and the save: school.js. Styles: school.css.
// While a test is on, campaign.js hands the whole step to this file, so nothing that counts for your own car or career runs.
import { THREE, Atlas, Mesher, glowMaterial, nightMaterial, clamp } from './kit.js';
import { CAR_STATS, SHOPS, specOf } from './career.js';
import { HULL } from './crash.js';
import { ROAD, DOWN, courseOpen, streets } from './net.js';
import { nameOf } from './keys.js';
import { PAINTS } from './fleet.js';
import { pack } from './livery.js';
import * as R from './school.js';
import { createFloor } from './skillfloor.js';

const { abs, max, min, cos, sin, PI } = Math,
  TOUCH = () => matchMedia('(hover: none)').matches,
  // the school's colours: white over green, with a yellow side line (js/livery.js)
  DESIGN = pack({ two: [2, 6], stripe: [4, 5], num: null, st: [] }),
  // where the plate stands on each roof: height and metres ahead of the car's origin
  ROOF = { momo: [1.36, -0.25], kagero: [1.2, -0.45], gekko: [1.1, -0.35] },
  PAUSE = [0.75, 0.4], // seconds a rolling car is held back: at first, and when going again
  COAST = 1.1, // seconds from the end of a test to its card
  WHY = { wall: 'You touched the wall', cone: 'You hit a cone', time: 'Out of time' };
// the crossed quads of the two posts of light: half width in x, height, half width in z
const POSTS = [0, 1].flatMap(() => [
  [0.09, 2.6, 0],
  [0, 2.6, 0.09],
]);
export const spot = SHOPS.find(q => q.kind === 'school');

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
};
/** three.js draws names from Math.random, and the traffic's chance must not move */
const aside = fn => {
  const theirs = Math.random;
  let seed = 47;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  try {
    return fn();
  } finally {
    Math.random = theirs;
  }
};

/** E: what the campaign has from main.js; camp: the Campaign */
export function createSchool(E, camp) {
  const S = E.S,
    floor = createFloor(E, camp); // the skill floor of Warehouse 88: whoever asks for the school asks for it too
  let phase = 'off', // ready (a rolling car held back for a moment), drive, done, card (its result is up)
    left = 0, // seconds in ready and done
    away = false, // a fade is on its way to another test or home
    own = null, // your car as you left it: {di, road, body: every number of it, passed, lastG, cam, rain}
    test = null,
    run = null,
    result = null,
    set = null, // what stands on the road for this test
    pays = null; // what the last one earned
  const state = () => camp.career.state;

  // ---------------------------------------------------------------- what is drawn
  let mats = null,
    sign = null,
    plate = null;
  const materials = () =>
    (mats ||= aside(() => {
      const atlas = new Atlas(256),
        board = atlas.draw(212, 76, c => {
          c.fillStyle = '#f4efe4';
          c.fillRect(0, 0, 212, 76);
          c.fillStyle = '#1d7a48';
          c.fillRect(3, 3, 206, 70);
          const mid = (s, y, colour, size) => Atlas.text(c, s, Math.round((212 - Atlas.measure(s, size)) / 2), y, colour, size);
          mid(R.JP, 10, '#ffffff', 32);
          mid('Driving school', 50, '#ffe27a', 16);
        }),
        roof = atlas.draw(72, 22, c => {
          c.fillStyle = '#fff6da';
          c.fillRect(0, 0, 72, 22);
          c.fillStyle = '#1d7a48';
          c.fillRect(0, 0, 72, 2);
          c.fillRect(0, 20, 72, 2);
          Atlas.text(c, '教習中', Math.round((72 - Atlas.measure('教習中', 16)) / 2), 3, '#1d5a38', 16);
        });
      return { board, roof, solid: nightMaterial({ map: atlas.tex, own: true }), glow: glowMaterial({ own: true }) };
    }));
  /** The school's sign and a few cones, on the pavement behind its marker. Only in free roam */
  function stand() {
    const on = camp.mode === 'roam' && S.camp && phase === 'off' && S.di === spot.di;
    if (!sign) {
      if (!on) return;
      const M = materials();
      sign = aside(() => {
        const m = new Mesher();
        m.at(camp.paths[spot.di].frame(spot.s, 0, 0, 0));
        // two posts and a lit board across the pavement's outer half, read by both ways along the road
        for (const x of [-11.6, -9]) m.set('#3a3b46', 0.05, 0.4).bar([x, 0.1, 0], [x, 3.7, 0], 0.12);
        m.set('#2a4a3a', 0.1, 0.3).box(-10.3, 2.5, 0, 3.2, 1.2, 0.2, '');
        for (const e of [0, 1]) {
          m.move(-10.3, 0, 0, e * PI);
          m.set('#ffffff', 1.15, 0, 1).sign(M.board, 0, 2.55, 0.12, 3.06);
          m.pop();
        }
        // a lesson's furniture: cones in a row, and a box of light at the foot of the board
        for (const z of [-4.5, -3, 3, 4.5]) cone(m, -10.6, 0.14, z);
        m.set('#ffe27a', 1.6).box(-10.3, 3.72, 0, 2.6, 0.06, 0.1, '');
        const o = m.mesh(M.solid);
        E.scene.add(o);
        return o;
      });
    }
    sign.visible = on && abs(S.s - spot.s) < 420;
  }
  /** One cone, standing at (x, y, z). Always the same number of corners */
  function cone(m, x, y, z, slim) {
    const k = slim ? 1.15 : 1;
    m.set('#20202a', 0.03).box(x, y, z, 0.34, 0.04, 0.34);
    m.set('#ff5a18', 0.75, 0.2).cyl(x, y + 0.04, z, 0.14, 0.095, 0.24 * k, 7, false);
    m.set('#fff4e4', 1.1, 0.3).cyl(x, y + 0.04 + 0.24 * k, z, 0.095, 0.065, 0.16 * k, 7, false);
    m.set('#ff5a18', 0.75, 0.2).cyl(x, y + 0.04 + 0.4 * k, z, 0.065, 0.025, 0.2 * k, 7);
  }
  /** The plate on the roof: a lit box, read from the front and from behind */
  function roofPlate(on) {
    if (!on) return void plate?.removeFromParent();
    const [y, ahead] = ROOF[R.licence(test.licence).car];
    plate ||= aside(() => {
      const m = new Mesher(),
        M = materials();
      m.set('#1d7a48', 0.2, 0.4).box(0, 0, 0, 0.72, 0.26, 0.14, 'd');
      for (const e of [0, 1]) {
        m.move(0, 0, 0, e * PI);
        m.set('#ffffff', 0.8, 0, 1).sign(M.roof, 0, 0.025, 0.085, 0.68);
        m.pop();
      }
      const o = m.mesh(M.solid);
      E.setLayer(o, 1);
      return o;
    });
    plate.position.set(0, y, -ahead);
    E.hero().group.add(plate);
  }
  /** Everything on the road for a test: one mesh of cones and one of light for each world it touches, and two posts of light that
   *  stand at whatever comes next */
  function build() {
    clear();
    const M = materials();
    set = aside(() => {
      const di = [...new Set([...run.cones, ...run.steps].map(o => o.di))],
        out = { cones: [], lights: [], fly: [] };
      for (const w of di) {
        const m = new Mesher(),
          mine = run.cones.filter(c => c.di === w);
        for (const c of mine) {
          c.v = m.p.length / 3;
          m.at(ROAD[c.road].path.frame(c.s, c.lat, 0, 0));
          cone(m, 0, 0, 0, c.slim);
          c.n = m.p.length / 3 - c.v;
        }
        if (mine.length) {
          const o = m.mesh(M.solid);
          o.frustumCulled = false; // a knocked cone leaves its place
          for (const c of mine) c.mesh = o;
          o.userData.di = w;
          o.userData.home = o.geometry.attributes.position.array.slice();
          out.cones.push(o);
        }
        const l = new Mesher();
        for (const q of run.steps) if (q.di === w) lines(l, q);
        // the two posts are the last corners of the same mesh, moved by look()
        const v = l.p.length / 3;
        l.at(new THREE.Matrix4());
        for (const [x, y, z] of POSTS) {
          l.set('#8ff5dc', 1.5, 0, 0).quad([-x, 0, -z], [x, 0, z], [x, y, z], [-x, y, -z], [0, 1, 1, 0]);
        }
        const o = l.mesh(M.glow);
        o.frustumCulled = false;
        o.userData.di = w;
        o.userData.posts = v;
        out.lights.push(o);
      }
      for (const o of [...out.cones, ...out.lights]) E.scene.add(o);
      return out;
    });
    look();
  }
  function clear() {
    if (!set) return;
    for (const o of [...set.cones, ...set.lights]) {
      o.removeFromParent();
      o.geometry.dispose();
    }
    set = null;
  }
  /** A strip of light on the road between two of its places */
  function strip(m, road, a, b, w) {
    const p = ROAD[road].path,
      n = max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)),
      L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      // across it
      x = (-(b[1] - a[1]) / L) * (w / 2),
      y = ((b[0] - a[0]) / L) * (w / 2),
      at = (s, l) => {
        const q = p.pos(s, l, 0.05);
        return [q.x, q.y, q.z];
      };
    for (let i = 0; i < n; i++) {
      const u = i / n,
        v = (i + 1) / n,
        s0 = a[0] + (b[0] - a[0]) * u,
        l0 = a[1] + (b[1] - a[1]) * u,
        s1 = a[0] + (b[0] - a[0]) * v,
        l1 = a[1] + (b[1] - a[1]) * v;
      m.quad(at(s0 + x, l0 + y), at(s0 - x, l0 - y), at(s1 - x, l1 - y), at(s1 + x, l1 + y), [0, 1, 1, 1]);
    }
  }
  function lines(m, q) {
    m.at(new THREE.Matrix4());
    const on = q.road;
    if (q.kind === 'box') {
      const c = cos(q.turn),
        n = sin(q.turn),
        at = (l, w) => [q.s + l * c - w * n, q.lat + l * n + w * c],
        L = q.len / 2,
        W = q.wid / 2;
      m.set('#ffe27a', 0.95, 0, 0);
      strip(m, on, at(-L, -W), at(L, -W), 0.14);
      strip(m, on, at(-L, W), at(L, W), 0.14);
      strip(m, on, at(-L, -W), at(-L, W), 0.14);
      strip(m, on, at(L, -W), at(L, W), 0.14);
      // which way the nose must point: an arrow on the ground
      const e = cos(q.face - q.turn) < 0 ? -1 : 1,
        k = min(1, W * 0.5);
      m.set('#8ff5dc', 0.8, 0, 0);
      strip(m, on, at(-e * L * 0.35, 0), at(e * L * 0.5, 0), 0.16);
      for (const f of [-1, 1]) strip(m, on, at(e * L * 0.5, 0), at(e * (L * 0.5 - k), f * k), 0.16);
      return;
    }
    if (q.pole) {
      // the side to pass on
      const d = q.dir < 0 ? -1 : 1,
        l = q.pole[1] + q.side * 1.55;
      m.set('#8ff5dc', 0.85, 0, 0);
      for (const f of [-1, 1]) strip(m, on, [q.s + d * 1, l], [q.s - d * 0.4, l + f * 0.75], 0.2);
      return;
    }
    if (q.line) {
      const p = ROAD[on],
        slide = test.slide && q.i === test.slide[0] - 1,
        h = p.di > DOWN ? 4.6 : 7.4;
      m.set(slide ? '#ff8ad0' : '#ffffff', 0.85, 0, 0);
      strip(m, on, [q.s, -h], [q.s, h], 0.35);
      return;
    }
    if (q.way) return;
    if (q.bare) return;
    m.set('#8ff5dc', 0.45, 0, 0);
    strip(m, on, [q.s, q.lat - q.w / 2 + 0.3], [q.s, q.lat + q.w / 2 - 0.3], 0.12);
  }
  /** One post of light (i 0 or 1) stands at (x, y, z), or under the road when there is nothing to show */
  function post(m, i, x, y, z) {
    const pos = m.geometry.attributes.position,
      n = POSTS.length / 2;
    for (let k = 0; k < n; k++) {
      const [a, h, b] = POSTS[i * n + k],
        v = m.userData.posts + (i * n + k) * 4;
      pos.setXYZ(v, x - a, y, z - b);
      pos.setXYZ(v + 1, x + a, y, z + b);
      pos.setXYZ(v + 2, x + a, y + h, z + b);
      pos.setXYZ(v + 3, x - a, y + h, z - b);
    }
    pos.needsUpdate = true;
  }
  /** Which of it shows, and the posts at the next step */
  function look() {
    if (!set) return;
    for (const o of [...set.cones, ...set.lights]) o.visible = o.userData.di === S.di;
    const n = phase === 'done' || phase === 'card' ? null : run.next,
      p = n && n.di === S.di ? ROAD[n.road].path : null,
      m = set.lights.find(o => o.visible);
    if (!m) return;
    for (let i = 0; i < 2; i++) {
      if (!p) {
        post(m, i, 0, -50, 0);
        continue;
      }
      const e = i ? 1 : -1;
      let s = n.s,
        l = n.lat + (e * n.w) / 2;
      if (n.kind === 'box') {
        // at its far end, as seen by the car
        const f = (camp.body.s < n.s ? 1 : -1) * (n.len / 2),
          w = (e * n.wid) / 2,
          turned = abs(sin(n.turn)) > 0.5;
        s = n.s + (turned ? w : f);
        l = n.lat + (turned ? Math.sign(n.lat) * (n.len / 2) : w);
      } else if (n.pole) ((s = n.s), (l = n.pole[1] + n.side * (i ? 2.9 : 0.3)));
      else if (n.way) ((s = n.s + (e * n.w) / 2), (l = n.lat));
      else if (n.line) {
        const h = ROAD[n.road].di > DOWN ? 4.6 : 7.4;
        l = e * h;
      }
      const q = p.pos(s, l, 0);
      post(m, i, q.x, q.y, q.z);
    }
  }
  // a knocked cone: thrown, tumbling, and then lying there
  const M4 = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    A = new THREE.Vector3(),
    V = new THREE.Vector3(),
    ONE = new THREE.Vector3(1, 1, 1);
  function knock(c) {
    const b = camp.body,
      a = camp.path.at(b.s).a + b.psi,
      v = min(14, b.speed),
      dx = c.x - (camp.path.pos(b.s, b.lat).x || 0),
      dz = c.z - (camp.path.pos(b.s, b.lat).z || 0),
      d = Math.hypot(dx, dz) || 1;
    set.fly.push({
      c,
      t: 0,
      vx: sin(a) * v * 0.7 + (dx / d) * 2,
      vz: -cos(a) * v * 0.7 + (dz / d) * 2,
      up: 1.5 + v * 0.18,
      ax: cos(a),
      az: sin(a),
      spin: 6 + v * 0.4,
      x: c.x,
      z: c.z,
      y: c.y,
    });
  }
  function tumble(dt) {
    for (const f of set.fly) {
      if (f.t > 1.4) continue;
      f.t += dt;
      const slow = Math.exp(-dt * (f.y <= f.c.y + 0.01 ? 5 : 0.6));
      f.vx *= slow;
      f.vz *= slow;
      f.up -= 9.81 * dt;
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      f.y += f.up * dt;
      if (f.y < f.c.y) ((f.y = f.c.y), (f.up = f.up < -1.2 ? -f.up * 0.35 : 0));
      // it turns over and over, and comes to rest on its side
      const turn = f.t > 1.1 ? PI / 2 : min(f.t * f.spin, PI * 2.5),
        pos = f.c.mesh.geometry.attributes.position,
        home = f.c.mesh.userData.home;
      Q.setFromAxisAngle(A.set(f.ax, 0, f.az), -turn);
      M4.compose(V.set(f.x, f.y + 0.14 * abs(sin(turn)) + 0.2 * (1 - abs(cos(turn))) * (f.t > 1.1 ? 0 : 1), f.z), Q, ONE);
      for (let i = f.c.v * 3, z = (f.c.v + f.c.n) * 3; i < z; i += 3) {
        A.set(home[i] - f.c.x, home[i + 1] - f.c.y, home[i + 2] - f.c.z).applyMatrix4(M4);
        pos.array[i] = A.x;
        pos.array[i + 1] = A.y;
        pos.array[i + 2] = A.z;
      }
      pos.needsUpdate = true;
    }
  }

  // ---------------------------------------------------------------- the button for going again, on a phone
  let redo = null,
    placed = 0;
  function againButton() {
    const show = TOUCH() && phase === 'drive' && !E.busy();
    if (!redo) {
      if (!show || !E.stage) return;
      redo = mk(
        'button',
        { type: 'button', id: 'schoolredo' },
        mk('b', { textContent: 'Again' }),
        mk('small', { lang: 'ja', textContent: 'もう一度' }),
      );
      redo.setAttribute('aria-label', 'Start this test again');
      // pointerdown, because a click may not come while another thumb is on the gas
      redo.onpointerdown = e => {
        e.preventDefault();
        again();
      };
      E.stage.append(redo);
    }
    redo.hidden = !show;
    if (!show || placed++ % 15) return;
    // where Jump is outside a test: between the arrows and the pedals when there is room, otherwise above the arrows
    const stage = E.stage.getBoundingClientRect(),
      edges = [...document.querySelectorAll('#touch > div')]
        .map(d => [...d.children].map(c => c.getBoundingClientRect()).filter(r => r.width))
        .filter(all => all.length)
        .map(all => ({ l: min(...all.map(r => r.left)), r: max(...all.map(r => r.right)), t: min(...all.map(r => r.top)) }))
        .sort((a, b) => a.l - b.l);
    if (edges.length < 2) return;
    const [a, b] = edges,
      w = redo.offsetWidth,
      h = redo.offsetHeight,
      gap = b.l - a.r,
      left = document.querySelector('#touch [data-hold="left"]')?.getBoundingClientRect().left < b.l;
    redo.style.left = Math.round((gap >= w + 16 ? a.r + (gap - w) / 2 : left ? a.l : b.r - w) - stage.left) + 'px';
    redo.style.top = Math.round(gap >= w + 16 ? stage.height - h - 14 : (left ? a : b).t - stage.top - h - 10) + 'px';
    redo.style.bottom = 'auto';
  }

  // ---------------------------------------------------------------- in and out
  /** The car at the start line, everything standing again. Nothing is made anew, so it takes no time */
  function reset(first) {
    const t = test,
      b = camp.body,
      di = ROAD[t.road].di;
    if (S.di !== di) {
      E.enter(di, t.road);
      camp.arrive();
    } else if (camp.road !== t.road) E.setRoad(t.road);
    run.reset();
    for (const o of set.cones) {
      if (!set.fly.length) break;
      o.geometry.attributes.position.array.set(o.userData.home);
      o.geometry.attributes.position.needsUpdate = true;
    }
    set.fly.length = 0;
    b.nitro = 0;
    b.place(t.s, t.lat, t.v || 0, 0);
    camp.gutter.reset();
    camp.passed = {};
    camp.lastG = null;
    S.rain = t.rain ? 1 : 0;
    E.rain(!!t.rain);
    camp.sync(0);
    E.rig.snap = true;
    E.rig.shake = 0;
    E.fx.reset();
    result = null;
    pays = null;
    away = false;
    phase = t.v ? 'ready' : 'drive';
    left = PAUSE[first ? 0 : 1];
    api.runs++;
    E.P.sfx?.(t.v ? 'count' : 'go');
    marks();
    look();
  }
  /** The school's car, stock and in its colours */
  function seat() {
    const id = R.licence(test.licence).car,
      [length, width, off] = HULL[id],
      b = camp.body;
    if (seat.id !== id) {
      E.useCar(id, { paint: 0, wheels: 0, wing: 0, glow: 0 }, { design: DESIGN });
      seat.id = id;
    }
    b.set(specOf(id, {}), width, length);
    b.off = off;
    roofPlate(true);
  }
  function enter(id) {
    const t = R.byId(id),
      b = camp.body,
      first = !own;
    if (first) {
      // what was earned in your own car is yours; then nothing of yours moves until you are back in it
      camp.dropSkill(true);
      camp.slideboost.lose();
      camp.clearRivals();
      camp.police.clear();
      camp.taxi.leave();
      camp.nightly.leave();
      camp.mail.leave();
      camp.rewind.clear();
      camp.count = null;
      own = { di: S.di, road: camp.road, body: { ...b }, passed: camp.passed, lastG: camp.lastG, cam: E.rig.i, rain: S.rain };
    }
    document.body.classList.add('schooling');
    test = t;
    phase = 'ready';
    run = new R.Run(t);
    seat();
    streets.open = t.course ? courseOpen(t) : null;
    E.shutdown?.show(t.course ? { ...t, closed: true } : null);
    api.moving = true;
    camp.put(ROAD[t.road].di, t.s, t.lat, 0, t.road);
    api.moving = false;
    build();
    reset(true);
  }
  /** Drive this test: at once when its world is here already, behind a fade when it is not */
  function begin(id) {
    const t = R.byId(id);
    if (!t || !R.openTo(state(), t.licence) || (phase === 'off' && !camp.idle && !E.busy())) return false;
    if (test === t && own) return again();
    away = !!own;
    E.fade ? E.fade(() => enter(id)) : enter(id);
    return true;
  }
  /** From the start of the same test again */
  function again() {
    if (phase === 'off' || !run) return false;
    reset(false);
    return true;
  }
  function restore() {
    const to = own;
    clear();
    roofPlate(false);
    seat.id = null;
    document.body.classList.remove('schooling');
    phase = 'off';
    away = false;
    own = test = run = null;
    streets.open = null;
    E.shutdown?.show(null);
    camp.fit(true);
    camp.put(to.di, to.body.s, to.body.lat, 0, to.road);
    E.rig.set(to.cam);
    camp.roam();
    S.rain = to.rain;
    // every number of your car as it was, but standing still. Its size and what it can do have come from fit
    const { spec, k, width, length, off, ...rest } = to.body;
    Object.assign(camp.body, rest, { u: 0, w: 0, r: 0, hit: null });
    camp.passed = to.passed;
    camp.sync(0);
    camp.lastG = to.lastG;
    E.rig.snap = true;
    if (redo) redo.hidden = true;
  }
  /** Back to the school in your own car */
  function quit(then) {
    if (phase === 'off') return;
    away = true;
    const home = () => {
      if (phase === 'off') return;
      restore();
      then?.();
    };
    E.fade ? E.fade(home) : home();
  }

  // ---------------------------------------------------------------- one step
  const HOLD = { steer: 0, gas: 0, brake: 1, hand: 0, nos: 0, up: 0, down: 0 },
    env = { curve: s => camp.path.curve(s), half: 0, wet: 0, draft: 0, manual: false };
  function step(dt) {
    if (dt <= 0) return;
    const b = camp.body;
    againButton();
    // its card was closed with the back key: from the start again
    if (phase === 'card') return void (away || E.busy() || again());
    if (phase === 'ready') {
      left -= dt;
      camp.sync(dt);
      if (left > 0) return;
      phase = 'drive';
      b.place(test.s, test.lat, test.v || 0, 0);
      E.P.sfx?.('go');
    }
    // the road is as the test says, whatever the night and the season outside
    S.rain = test.rain ? 1 : 0;
    const inp = phase === 'done' ? { ...HOLD, brake: b.u > 0.5 ? 0.45 : 0 } : { ...camp.read(), nos: 0 };
    env.half = camp.half();
    env.wet = test.rain ? 1 - S.tun : 0;
    env.manual = camp.manual;
    camp.drive(dt, inp, env);
    const h = camp.gutter.out;
    if (h) {
      camp.gutter.out = 0;
      if (h > 1) camp.gutter.jolt(b);
    }
    if (b.hit) crash(b.hit.v);
    camp.swap();
    camp.sync(dt);
    if (phase === 'drive') {
      const was = [run.i, run.missed];
      run.step(dt, b, camp.road, inp);
      for (const c of run.fell) {
        knock(c);
        E.P.sfx?.('scrape', 0.5);
        E.rig.shake = max(E.rig.shake, 0.1);
        if (!test.strict) E.pop(`Cone, +${R.COST.cone} s`, 'bad');
      }
      if (run.missed > was[1]) {
        E.pop(`Gate missed, +${(run.missed - was[1]) * R.COST.gate} s`, 'bad');
        E.P.sfx?.('deny');
      } else if (run.i > was[0] && !run.end) E.P.sfx?.('count');
      if (run.end) finish();
    } else if ((left -= dt) <= 0) return card();
    tumble(dt);
    look();
  }
  function crash(v) {
    if (v > 1.2) {
      E.rig.shake = max(E.rig.shake, min(0.5, v * 0.045));
      E.P.sfx?.(v > 3.5 ? 'hit' : 'scrape', clamp(v / 14, 0.25, 1));
    } else if (camp.body.speed > 8 && !(S.t - (camp.scr || 0) < 0.16)) {
      camp.scr = S.t;
      E.P.sfx?.('scrape', 0.35);
    }
  }
  function finish() {
    const e = run.end;
    phase = 'done';
    left = COAST;
    pays = null;
    if (e.medal) {
      pays = R.award(state(), test.id, e.time);
      E.save();
      E.P.sfx?.(e.medal > pays.had ? 'unlock' : 'bank');
    } else E.P.sfx?.('deny');
    result = { id: test.id, ...e, pays };
    api.last = result;
    api.results.push(result);
  }
  function card() {
    phase = 'card';
    if (result) E.screen('schoolresult', result);
  }
  function marks() {
    camp.spots = [];
    camp.near = null;
    E.fx.clearMarkers();
    E.forks?.show(null);
  }

  const api = {
    floor,
    moving: false, // it is this file that puts the car somewhere
    runs: 0,
    results: [],
    last: null,
    get on() {
      return !!own || floor.on;
    },
    get phase() {
      return phase;
    },
    get run() {
      return run;
    },
    get test() {
      return test;
    },
    get set() {
      return set;
    },
    step: dt => (floor.on ? floor.step(dt) : step(dt)),
    stand,
    begin,
    again: () => (floor.on ? floor.again() : again()),
    quit,
    marks,
    crash(v) {
      crash(v);
      if (floor.on) floor.touched(v);
    },
    /** At its marker: the list of tests */
    open() {
      if (!camp.idle) return false;
      E.screen('school');
      return true;
    },
    /** At once, with no fade: the campaign is left, another save comes, the car goes somewhere else */
    abort() {
      floor.restore();
      if (own) restore();
    },
    /** Free roam is left */
    leave() {
      floor.restore();
      if (own) restore();
      if (sign) sign.visible = false;
    },
    /** Enter: when the test is over, on to its card */
    action() {
      if (floor.on) return true;
      if (!own) return false;
      if (phase === 'done') card();
      return true;
    },
    /** The HUD while a test is on: the task, the clock and what has been hit */
    dress(h) {
      if (floor.on) return floor.dress(h);
      if (!own) return h;
      const straight = run.slide === false,
        cost = [
          run.hits && `${run.hits} ${run.hits > 1 ? 'cones' : 'cone'}`,
          run.missed && `${run.missed} ${run.missed > 1 ? 'gates' : 'gate'} missed`,
        ]
          .filter(Boolean)
          .join(', '),
        fresh = !run.live && !test.v;
      return {
        ...h,
        mode: 'run',
        type: null,
        head: '',
        lap: '',
        job: {
          head: test.name,
          say: straight ? 'Get it sideways' : fresh ? 'The clock starts with the gas' : [test.task, cost].filter(Boolean).join(' · '),
          bar: null,
          hot: straight || !!cost,
          good: run.slide === true,
          place: null,
          of: 1,
          marks: [],
        },
        place: null,
        of: 1,
        time: run.end ? run.end.time : run.total,
        progress: null,
        par: test.times[0],
        count: null,
        nitro: null,
        dry: false,
        goal: null,
        ride: null,
        police: null,
        tool: null,
        battle: null,
        duel: null,
        strip: null,
        spill: null,
        drift: null,
        skill: null,
        near: null,
        prompt: null,
        ghost: null,
        train: null,
        wrongWay: false,
        map: h.map && { ...h.map, rivals: [], course: null },
      };
    },
  };
  return api;
}

// ---------------------------------------------------------------- the screens. kit: what menu.js lends
const NAMES = ['No medal', 'Bronze', 'Silver', 'Gold'];
/** A licence as a card: whose it is, and a stamp for each test */
function licenceCard(state, l, kit) {
  const { h, medalIcon } = kit,
    g = R.gradeOf(state, l.id),
    tests = R.testsOf(l.id),
    got = tests.filter(t => R.medalOf(state, t.id)).length,
    open = R.openTo(state, l.id);
  return h(
    'div',
    { class: `sc-card sc-${l.id}${g ? ' own' : ''}${open ? '' : ' shut'}` },
    h('b', { class: 'sc-letter', text: l.id.toUpperCase() }),
    h('strong', { text: l.name }),
    h('small', { lang: 'ja', text: l.jp }),
    h(
      'span',
      { class: 'sc-stamps', role: 'img', 'aria-label': `${got} of ${tests.length} passed` },
      tests.map(t => {
        const m = R.medalOf(state, t.id);
        return m ? medalIcon(R.MEDALS[m]) : h('i', {});
      }),
    ),
    h('em', {
      text:
        g === 3
          ? `All gold. ${PAINTS[l.paint].name} is yours`
          : g
            ? g === 2
              ? 'Passed, all silver or better'
              : 'Passed'
            : open
              ? `${got} of 5`
              : 'Closed',
    }),
  );
}
export function schoolScreen(kit) {
  const { h, panel, button, row, medalIcon, career, clock, yen, sel, act, close, sound, render } = kit,
    state = career.state,
    S = act('school');
  const all = R.TESTS.filter(t => R.openTo(state, t.licence)),
    pick = (sel.school =
      R.byId(sel.school) && all.includes(R.byId(sel.school)) ? sel.school : (all.find(t => !R.medalOf(state, t.id)) || all[0]).id);
  const one = t => {
    const m = R.medalOf(state, t.id),
      l = R.licence(t.licence);
    return row(
      t.id,
      t.id === pick,
      () => {
        sel.school = t.id;
        render();
      },
      t.name,
      m ? `Best ${clock(R.bestOf(state, t.id))}` : t.task,
      m ? medalIcon(R.MEDALS[m]) : h('small', { lang: 'ja', text: t.jp }),
      () => [
        h('p', { class: 'sc-task', text: m ? t.task + '.' : '' }),
        h('p', { class: 'cm-note', text: t.tip }),
        h(
          'p',
          { class: 'sc-times' },
          [3, 2, 1].map(n => h('span', { class: m >= n ? 'got' : '' }, medalIcon(R.MEDALS[n]), clock(t.times[3 - n]))),
        ),
        h('small', {
          class: 'sc-pay',
          text: m === 3 ? 'All three medals paid' : `Next medal ${yen(l.cash[m])}. In the school's ${CAR_STATS[l.car].name}`,
        }),
        h(
          'div',
          { class: 'cm-actions' },
          button(
            'Start',
            () => {
              sound('ok');
              if (S.begin(t.id)) close();
            },
            { class: 'cm-primary', 'data-k': 'go' },
          ),
        ),
      ],
    );
  };
  return panel(
    'wide',
    R.NAME,
    R.JP,
    h(
      'div',
      { class: 'cm-cols sc-cols' },
      R.LICENCES.map((l, i) => {
        const open = R.openTo(state, l.id);
        return h(
          'div',
          {},
          licenceCard(state, l, kit),
          open
            ? h('div', { class: 'sc-list' }, R.testsOf(l.id).map(one))
            : h('p', { class: 'cm-note', text: `Opens when every test of ${R.LICENCES[i - 1].name} has a medal.` }),
          open && R.gradeOf(state, l.id) < 3 ? h('p', { class: 'cm-note', text: `All gold wins a paint: ${PAINTS[l.paint].name}.` }) : null,
        );
      }),
    ),
  );
}
export function schoolResult(r, kit) {
  const { h, panel, button, medalIcon, career, clock, yen, num, act, close, sound, open } = kit,
    S = act('school'),
    t = R.byId(r.id),
    l = R.licence(t.licence),
    p = r.pays,
    next = R.TESTS[R.TESTS.indexOf(t) + 1],
    onward = next && R.openTo(career.state, next.licence) ? next : null,
    want = r.medal < 3 ? r.medal + 1 : 0, // the next medal up
    fact = (a, b) => h('div', {}, h('dt', { text: a }), h('dd', {}, b)),
    run = f => () => {
      sound('ok');
      close();
      act('resume');
      f();
    };
  const good = r.medal > 0;
  return panel(
    'card',
    t.name,
    t.jp,
    [
      h(
        'div',
        { class: 'cm-result' },
        good ? medalIcon(R.MEDALS[r.medal], 'big') : null,
        h(
          'div',
          {},
          h('strong', { text: good ? NAMES[r.medal] : r.won ? 'No medal yet' : WHY[r.why] }),
          h('span', { text: r.won ? clock(r.time) : t.tip }),
        ),
      ),
      h(
        'dl',
        { class: 'cm-facts' },
        r.won && r.hits ? fact('Cones', `${r.hits}, +${r.hits * R.COST.cone} s`) : null,
        r.won && r.missed ? fact('Gates missed', `${r.missed}, +${r.missed * R.COST.gate} s`) : null,
        want ? fact(NAMES[want], clock(t.times[3 - want]) + (r.won ? `, ${(r.time - t.times[3 - want]).toFixed(2)} s away` : '')) : null,
        R.bestOf(career.state, t.id) ? fact('Best', clock(R.bestOf(career.state, t.id)) + (p?.best && p.had ? ', new' : '')) : null,
        p?.cash ? fact('Money', '+' + yen(p.cash)) : null,
        p?.fans ? fact('Fans', '+' + num(p.fans)) : null,
      ),
      p?.licence
        ? h(
            'div',
            { class: 'cm-unlocks' },
            h('h3', { text: `${l.name} is yours` }),
            licenceCard(career.state, l, kit),
            p.opened ? h('p', { class: 'cm-note', text: `${p.opened.name} is open.` }) : null,
          )
        : null,
      p?.prize
        ? h(
            'div',
            { class: 'cm-unlocks' },
            h('h3', { text: 'All gold' }),
            h(
              'p',
              {},
              h('i', { class: 'sc-chip', style: `background:${PAINTS[p.prize].hex}` }),
              ` ${PAINTS[p.prize].name}, a paint for any of your cars`,
            ),
          )
        : null,
    ],
    [
      button(
        'Again',
        run(() => S.again()),
        { 'data-k': 'again', class: r.medal === 3 && onward ? '' : 'cm-primary', 'data-first': r.medal === 3 && onward ? null : true },
      ),
      onward
        ? button(
            'Next test',
            run(() => S.begin(onward.id)),
            { 'data-k': 'next', class: r.medal === 3 ? 'cm-primary' : '', 'data-first': r.medal === 3 ? true : null },
          )
        : null,
      button(
        'Back to the school',
        () => {
          sound('back');
          close();
          S.quit(() => open('school'));
        },
        { 'data-k': 'school' },
      ),
    ],
    { back: false, money: false },
  );
}
export function schoolPause(kit) {
  const { h, panel, button, act, close, sound, open } = kit,
    S = act('school'),
    t = S.test;
  return panel(
    'side',
    t.name,
    t.jp,
    [
      h('p', { text: t.task + '.' }),
      h('p', { class: 'cm-note', text: t.tip }),
      TOUCH() ? null : h('p', { class: 'cm-note', text: `${nameOf('recover')} starts it again at any time.` }),
    ],
    [
      button(
        'Carry on',
        () => {
          sound('ok');
          close();
          act('resume');
        },
        { class: 'cm-primary', 'data-k': 'road', 'data-first': true },
      ),
      button(
        'Start again',
        () => {
          sound('ok');
          close();
          act('resume');
          S.again();
        },
        { 'data-k': 'again' },
      ),
      button(
        'Back to the school',
        () => {
          sound('back');
          close();
          S.quit(() => open('school'));
        },
        { 'data-k': 'quit' },
      ),
    ],
    { back: false, money: false },
  );
}
/** In Records, once there is a medal */
export function schoolRecords(kit) {
  const { h, career } = kit;
  if (!career.state.school) return [];
  return [
    h('h3', { text: 'Licences ' }, h('small', { lang: 'ja', text: '免許' })),
    h(
      'div',
      { class: 'sc-cards' },
      R.LICENCES.filter(l => R.openTo(career.state, l.id)).map(l => licenceCard(career.state, l, kit)),
    ),
  ];
}
