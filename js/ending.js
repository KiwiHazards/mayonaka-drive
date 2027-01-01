// The ending: about a minute at daybreak. Your own car crosses the bridge at Tokyo Bay while the moon sets, the lamps go out one
// by one and the sun comes up, with a word from people you beat, a count of your nights and the credits. Any key, touch or button
// ends it. Everything it changes is noted first and put back exactly. Played after the first win of the finale, and from the menu.
// career.state.ending: 0 not yet offered, 1 offered in the menu once, 2 watched. Looks: ending.css.
import { THREE, U, lin, clamp, lerp } from './kit.js';
import { EVENTS, RIVALS } from './career.js';
import { CAMS } from './cams.js';
import { parting, round, watched } from './again.js';
import { SWAP } from './net.js';
import { hazardSign, hazardName, smallName, campsName, chameleon, gameName } from './pixels.js';

export const LENGTH = 64; // seconds
const START = 420, // metres along the bridge road
  SPEED = 20,
  LANE = -2.1,
  TUNE = 'Bayshore Blue',
  ANY = ['keydown', 'pointerdown'];

/** What people say once it is light, each only if you beat them */
export const PARTING = {
  sayo: 'The moon is down. Same time tonight?',
  isao: 'Daylight. She and I are going home to cool down.',
  chiaki: 'Morning already. I never see it. Thank you for the lap.',
  kuga: 'First light on the quay. The next ship is due at six.',
  ginji: 'Checkout is at ten. Come up and sleep, there is a room kept for you.',
  natsuki: 'Flat over the bridge, into morning. End of notes.',
  tetsuya: 'The cones are away. The road is yours again.',
  haruka: 'You can see the bridge from up here. It suits you.',
  emi: 'I am going to draw one more curve. For next time.',
  shin: 'No complications. Go and sleep.',
  kaoru: 'Chairs are up and the floor is mopped. You can go home now.',
  jun: 'Switching my signs off now. Try not to miss me.',
  yuki: 'It is five o’clock. Somebody out there drove very well.',
  gen: 'The meter is on again. Get in, boss. Kidding.',
  hideo: 'First bus out. I will wave if you are slow enough.',
  mari: 'Last set is done. You kept time all night.',
  nao: 'The market is open. Come and smell something that is not petrol.',
  saeko: 'My shift is over. Go to bed. That is medical advice.',
  riku: 'I told my boss I was sick. Worth it.',
  taichi: 'The stall is still open. Your egg is waiting.',
};

/** Whom you really beat: every duel cleared, and everyone in a race you won. The finale's first, then the best of them */
export function beaten(state) {
  const who = new Set();
  for (const e of EVENTS) {
    const d = state.done[e.id];
    if (d && (e.type === 'duel' || (e.type === 'race' && d.medal === 'gold'))) e.rivals.forEach(r => who.add(r));
  }
  for (const [id, r] of Object.entries(state.rec || {})) if (r[0]) who.add(id);
  return [...who].filter(id => PARTING[id]).sort((a, b) => (b === 'sayo') - (a === 'sayo') || RIVALS[b].skill - RIVALS[a].skill);
}
/** Up to three of them: the finale's rival, one of the best and one from the early nights */
export function voices(state) {
  const all = beaten(state);
  return all.length <= 3 ? all : [all[0], all[1], all[all.length - 1]];
}
const clock = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`,
  count = n => Math.round(n).toLocaleString('en-US');
/** The count of your nights, as [name, value] */
export function tally(state) {
  const done = Object.values(state.done),
    st = state.stats,
    final = state.done.final?.best;
  return [
    ...(round(state) ? [['Nights', String(round(state) + 1)]] : []),
    ['Kilometres', st.km.toFixed(1)],
    ['Events cleared', `${done.length} of ${EVENTS.length}`],
    ['Gold medals', count(done.filter(d => d.medal === 'gold').length)],
    ['Top speed', `${count(st.topKmh)} km/h`],
    final
      ? ['Best moment', `Moonrise, won in ${clock(final)}`]
      : st.skillBest
        ? ['Best moment', `A ${count(st.skillBest)} point chain`]
        : null,
  ].filter(Boolean);
}

// ---------------------------------------------------------------- the sky, from night to first light
const DAY = [
    // at: seconds. The first row is the district's own night
    { at: 7 },
    { at: 19, sky: ['#7a6ea8', '#4a5a9c', '#2c4288', '#1a2a66', '#0c1644'], amb: ['#7482d0', '#504a7a'], k: 1.15 },
    { at: 34, sky: ['#ee967c', '#b882ac', '#6c7ec0', '#3a5894', '#1e3870'], amb: ['#9a96d4', '#806484'], k: 1.5 },
    { at: 50, sky: ['#eca466', '#dc948c', '#8c98c8', '#4c7cb8', '#285090'], amb: ['#c4b8e0', '#a8848c'], k: 1.7 },
  ].map(r => (r.sky ? { ...r, sky: r.sky.map(lin), amb: r.amb.map(lin) } : r)),
  smooth = x => ((x = clamp(x, 0, 1)), x * x * (3 - 2 * x)),
  span = (t, a, b) => smooth((t - a) / (b - a)),
  h21 = (x, y) => {
    // the shader's own dice (kit.js), so a lamp and the light it throws go out together
    const f = v => v - Math.floor(v);
    let a = f(x * 0.1031),
      b = f(y * 0.1031),
      c = f(x * 0.1031);
    const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
    a += d;
    b += d;
    c += d;
    return f((a + b) * c);
  };

// ---------------------------------------------------------------- the cameras
// Each shot: seconds, then where the eye and the point it looks at go: [metres right, height, metres ahead] of the car,
// from the first to the second over the shot. Field of view for a wide screen.
const SHOTS = [
  {
    to: 12,
    eye: [
      [13, 15, -44],
      [6, 7, -20],
    ],
    at: [
      [-6, 8, 60],
      [-4, 4, 40],
    ],
    fov: 52,
  },
  {
    to: 22,
    eye: [
      [2.2, 1.15, -7.5],
      [1.2, 1.5, -6.4],
    ],
    at: [
      [0, 1, 4],
      [-0.5, 1.2, 8],
    ],
    fov: 50,
  },
  {
    to: 32,
    eye: [
      [-6.5, 1.3, 3.5],
      [-6, 1.6, -2.5],
    ],
    at: [
      [0, 0.8, 0.5],
      [0, 0.9, 0],
    ],
    fov: 44,
  },
  {
    to: 42,
    eye: [
      [-1.4, 0.9, 9],
      [-2.6, 1.6, 7],
    ],
    at: [
      [0, 0.9, 0],
      [0, 1.1, -4],
    ],
    fov: 48,
  },
  {
    to: 52,
    eye: [
      [5, 4, -13],
      [9, 17, -30],
    ],
    at: [
      [0, 1.5, 12],
      [0, 3, 40],
    ],
    fov: 55,
  },
  {
    to: LENGTH + 1,
    eye: [
      [1.5, 3.2, -11],
      [1, 9, -18],
    ],
    at: [
      [0, 1.5, 20],
      [0, 6, 60],
    ],
    fov: 56,
  },
];

const el = (tag, cls, ...kids) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter(k => k != null));
  return e;
};
const ja = (tag, cls, t) => Object.assign(el(tag, cls, t), { lang: 'ja' });
const pic = (c, dots, label) => {
  c.style.setProperty('--w', c.width * dots);
  c.setAttribute(label ? 'aria-label' : 'aria-hidden', label || 'true');
  if (label) c.setAttribute('role', 'img');
  return c;
};

export class Ending {
  constructor(camp) {
    this.camp = camp;
    this.t = 0;
    this.was = null; // everything to put back, only while it plays
    this.onInput = e => this.input(e);
  }
  get on() {
    return !!this.was;
  }
  /** Only from free roam with nothing else going on */
  can() {
    const c = this.camp,
      { S } = c.E;
    return (
      !this.on &&
      c.mode === 'roam' &&
      !!c.career.car &&
      !!c.career.state.done.final &&
      !c.battle.on &&
      c.police.state === 'calm' &&
      !c.meet.on &&
      !c.workshop.on &&
      !c.depot.on &&
      !c.live.on &&
      !c.luck.on &&
      !c.slips.on &&
      !c.finds.busy &&
      !S.photo
    );
  }
  /** The menu has shown that it is there: once is enough */
  offered() {
    const s = this.camp.career.state;
    if (s.ending) return;
    s.ending = 1;
    this.camp.save();
  }

  play() {
    if (!this.can()) return false;
    const c = this.camp,
      { S, rig, P } = c.E,
      b = c.body;
    watched(c.career.state);
    if (c.career.state.ending !== 2) {
      c.career.state.ending = 2;
      c.save();
    }
    const v = u => u.clone();
    this.was = {
      di: S.di,
      road: c.road,
      body: { s: b.s, lat: b.lat, psi: b.psi, u: b.u, w: b.w, r: b.r, nitro: b.nitro, rpm: b.rpm, gear: b.gear },
      S: { wantRain: S.wantRain, rain: S.rain, clock: S.clock },
      cam: { i: rig.i, drag: { ...rig.drag }, shift: rig.shift, lift: rig.lift, back: rig.back },
      sky: U.uSky.value.map(v),
      amb: U.uAmb.value.map(v),
      fog: v(U.uFog.value),
      moon: v(U.uMoon.value),
      moonCol: v(U.uMoonCol.value),
      late: U.uLate.value,
      track: P.track,
    };
    c.clearRivals(); // and with them whoever was out for a drive
    c.ret = null;
    c.mode = 'ending';
    c.E.forks?.show(null);
    c.E.shutdown?.show(null);
    c.near = null;
    c.spots = [];
    c.nights.sync(); // its own sky, from a clear night
    c.E.rain(false);
    S.rain = 0;
    c.put(2, START, LANE, SPEED);
    c.E.fx.clearMarkers();
    c.clearTraffic();
    rig.set(CAMS.findIndex(x => x.id === 'orbit'));
    this.t = 0;
    this.shot = -1;
    this.cars = [];
    this.build();
    const tune = c.E.tracks.findIndex(t => t.title === TUNE);
    if (tune >= 0 && tune !== P.track) P.tune(tune);
    document.body.classList.add('ending');
    for (const n of ANY) addEventListener(n, this.onInput, true);
    this.held = true; // a button already down does not count
    this.step(0);
    return true;
  }
  input(e) {
    if (e.type === 'keydown') {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'F5' || e.key === 'F12') return;
      e.preventDefault();
    }
    e.stopImmediatePropagation();
    if (e.type === 'pointerdown') e.preventDefault();
    if (!e.repeat) this.stop(true);
  }
  /** The end, or enough: put everything back */
  stop(skipped) {
    const was = this.was;
    if (!was) return;
    const c = this.camp,
      { S, rig, P } = c.E;
    this.was = null;
    for (const n of ANY) removeEventListener(n, this.onInput, true);
    // the sheet goes black at once and then clears, and holds on to the touch that ended it
    const sheet = this.el;
    this.el = null;
    sheet.classList.add('done');
    sheet.replaceChildren();
    setTimeout(() => sheet.remove(), 500);
    document.body.classList.remove('ending');
    this.dropCars();
    this.birds?.removeFromParent();
    this.birds?.geometry.dispose();
    this.birds = null;
    U.uDay.value = U.uSun.value = 0;
    if (P.track !== was.track) P.tune(was.track);
    if (c.mode !== 'ending') return; // the campaign has been left
    c.put(was.di, was.body.s, was.body.lat, was.body.u, was.road);
    U.uSky.value.forEach((u, i) => u.copy(was.sky[i]));
    U.uAmb.value.forEach((u, i) => u.copy(was.amb[i]));
    U.uFog.value.copy(was.fog);
    U.uMoon.value.copy(was.moon);
    U.uMoonCol.value.copy(was.moonCol);
    c.mode = 'roam';
    c.roam();
    Object.assign(c.body, was.body);
    U.uLate.value = was.late;
    Object.assign(S, was.S);
    rig.set(was.cam.i);
    Object.assign(rig.drag, was.cam.drag);
    Object.assign(rig, { shift: was.cam.shift, lift: was.cam.lift, back: was.cam.back, snap: true });
    c.sync(0);
    S.clock = was.S.clock;
    if (skipped) c.E.pop('Watch it again from the menu', 'good');
  }

  // ---------- what the screen says ----------
  build() {
    const state = this.camp.career.state,
      who = voices(state);
    const card = (from, to, cls, ...kids) => {
      const e = el('section', 'dawn-card ' + cls, ...kids);
      this.cards.push({ e, from, to });
      return e;
    };
    this.cards = [];
    const root = el('div', 'dawn');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'The ending. Any key or touch skips it.');
    root.append(
      card(1.5, 8, 'dawn-title', el('h2', '', 'Moonset'), ja('p', '', '月の入り')),
      ...who.map((id, i) => {
        const r = RIVALS[id],
          from = 13 + i * 10;
        return card(
          from,
          from + 8,
          'dawn-line',
          el('p', '', parting(state, id) || PARTING[id]),
          el('cite', '', r.name + ' ', ja('span', '', r.jp)),
        );
      }),
      card(
        43,
        51.5,
        'dawn-tally',
        el('h2', '', 'Your nights ', ja('small', '', '夜明け')),
        el('dl', '', ...tally(state).map(([k, v]) => el('div', '', el('dt', '', k), el('dd', '', v)))),
      ),
      card(52.5, 55.8, 'dawn-credits', pic(gameName(), 2.6, 'Mayonaka drive'), ja('p', 'dawn-jp', '真夜中ドライブ')),
      card(
        56,
        59.4,
        'dawn-credits',
        pic(hazardSign(), 2),
        pic(hazardName(), 2.6, 'HZRDS Studios'),
        pic(smallName('STUDIOS', '#f7ead8'), 2.6),
        pic(chameleon(), 3),
        pic(campsName(), 2.4, 'Chameleon Camps'),
        pic(smallName('CAMPS', '#ffd27a'), 3),
      ),
      card(
        59.6,
        LENGTH,
        'dawn-credits',
        el('p', '', 'Music from the car radio'),
        el('p', '', TUNE + ' ', ja('span', '', '湾岸ブルー')),
        el('p', 'dim', 'Everyone and everything in this game is made up.'),
        el('p', '', 'Thank you for driving.'),
        ja('p', 'dawn-jp', '安全運転で'),
      ),
      (this.veil = el('div', 'dawn-veil')),
      el('p', 'dawn-skip', matchMedia('(hover: none)').matches ? 'Tap to skip' : 'Press any key to skip'),
    );
    this.el = root;
    this.camp.E.stage.append(root);
  }

  // ---------- every step (from campaign.js update) ----------
  step(dt) {
    if (!this.was) return;
    const c = this.camp,
      { S } = c.E,
      b = c.body;
    let pad = false;
    try {
      pad = [...(navigator.getGamepads?.() || [])].some(p => p?.buttons.some(x => x.pressed));
    } catch {}
    if (pad && !this.held) return this.stop(true);
    this.held = pad;
    this.t += dt;
    if (this.t >= LENGTH) return this.stop(false);
    const t = this.t;
    Object.assign(b, { s: START + SPEED * t, lat: LANE, psi: 0, u: SPEED, w: 0, r: 0, rpm: 2600, gear: 4 });
    c.sync(dt);
    S.tun = 0;
    S.brake = 0;
    this.traffic(dt);
    for (const k of this.cards) k.e.classList.toggle('on', t >= k.from && t < k.to);
    // black at the start, at the end and between cameras
    const cut = Math.min(...SHOTS.slice(0, -1).map(q => Math.abs(t - q.to)));
    this.veil.style.opacity = Math.max(1 - t / 1.6, (t - (LENGTH - 1.8)) / 1.6, 1 - cut / 0.45, 0).toFixed(3);
  }
  /** The first of the morning's traffic, coming the other way */
  traffic(dt) {
    const { E } = this.camp,
      me = this.camp.body.s;
    // [when, metres ahead then, lane]
    const due = [
      [21, 150, 5.4],
      [31, 80, 2.1],
      [33.5, 115, 5.4],
      [40, 130, 2.1],
      [45, 120, 5.4],
      [52, 140, 2.1],
      [57, 150, 5.4],
    ];
    due.forEach(([at, ahead, lat], i) => {
      if (this.t < at || this.cars[i]) return;
      const x = E.traffic[i];
      if (!x) return;
      this.camp.mix.bare(x);
      Object.assign(x, { on: true, s: me + ahead, lat, dir: -1, v: 15, own: 15, brake: 0 });
      x.o.group.visible = true;
      this.cars[i] = x;
    });
    for (const x of this.cars)
      if (x?.on) {
        x.s -= x.v * dt;
        if (x.s < me - 90 || x.s < SWAP + 40) {
          x.on = false;
          x.o.group.visible = false;
        } else E.poseTraffic(x, dt);
      }
  }
  dropCars() {
    for (const x of this.cars || [])
      if (x) {
        x.on = false;
        x.o.group.visible = false;
      }
    this.cars = [];
  }

  // ---------- just before the picture is drawn (main.js frame), after the lamps are chosen ----------
  frame(cam) {
    if (!this.was) return;
    const c = this.camp,
      { S } = c.E,
      D = c.E.worlds()[S.di],
      path = c.path,
      t = this.t;
    if (!D) return;
    this.dress(D, t);
    const i = SHOTS.findIndex(q => t < q.to),
      q = SHOTS[i < 0 ? SHOTS.length - 1 : i],
      from = i > 0 ? SHOTS[i - 1].to : 0,
      k = smooth((t - from) / (q.to - from)) * 0.8 + ((t - from) / (q.to - from)) * 0.2,
      mix = p => p[0].map((v, n) => lerp(v, p[1][n], k));
    // tall screens stand further off and see wider
    const tall = clamp((1.5 - cam.aspect) / 1, 0, 1),
      far = 1 + tall * 0.35,
      [ex, ey, ez] = mix(q.eye),
      [ax, ay, az] = mix(q.at);
    cam.position.copy(path.pos(S.s + ez * far, S.lat + ex, ey * far));
    cam.up.set(0, 1, 0);
    cam.lookAt(path.pos(S.s + az, S.lat + ax, ay));
    cam.fov = (2 * Math.atan(Math.tan((q.fov * Math.PI) / 360) * (1 + tall * 0.5)) * 180) / Math.PI;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    c.E.pickLights();
    // the pools of light go with their lamps
    const day = U.uDay.value;
    U.uLampCol.value.forEach((col, n) => {
      const p = U.uLamp.value[n],
        h = h21(Math.floor(p.x / 17), Math.floor(p.z / 17)) * 0.9,
        f = 1 - smooth((day - h) / 0.05);
      col.x *= f;
      col.y *= f;
      col.z *= f;
    });
    U.uHeadCol.value.multiplyScalar(1 - span(t, 30, 44));
    this.flock(t, D);
  }
  /** The look at time t, blended from the district's own values */
  dress(D, t) {
    let i = 0;
    while (i < DAY.length - 1 && t >= DAY[i + 1].at) i++;
    const own = { sky: D.sky, amb: D.amb, k: 1 },
      a = DAY[i].sky ? DAY[i] : own,
      z = DAY[i + 1]?.sky ? DAY[i + 1] : a,
      k = DAY[i + 1] ? span(t, DAY[i].at, DAY[i + 1].at) : 0;
    U.uSky.value.forEach((u, n) => u.set(...a.sky[n].map((v, j) => lerp(v, z.sky[n][j], k))));
    U.uAmb.value.forEach((u, n) =>
      u.set(...a.amb[n].map((v, j) => lerp(v * (n ? 0.7 : 0.8) * a.k, z.amb[n][j] * (n ? 0.7 : 0.8) * z.k, k))),
    );
    const f = D.def.fog;
    U.uFog.value.set(f[0] * lerp(1, 1.25, span(t, 15, 50)), f[1], f[2]);
    U.uDay.value = span(t, 17, 50);
    U.uLate.value = span(t, 14, 40);
    // the moon goes down ahead and to the right; then the sun comes up in much the same quarter, as far as this sky cares
    const moon = D.def.moon,
      az = Math.atan2(moon[0], moon[2]),
      set = span(t, 3, 27),
      sun = t >= 29;
    U.uSun.value = sun ? span(t, 29, 37) : 0;
    const a2 = sun ? az + 0.42 : az,
      y = sun ? lerp(-0.035, 0.085, span(t, 33, 62)) : lerp(moon[1], -0.04, set),
      r = Math.sqrt(1 - y * y);
    U.uMoon.value.set(Math.sin(a2) * r, y, Math.cos(a2) * r);
    const night = this.was.moonCol,
      warm = span(t, 34, 52),
      dim = 1 - set * (sun ? 0 : 0.7);
    U.uMoonCol.value.set(lerp(night.x * dim, 0.9, warm), lerp(night.y * dim, 0.46, warm), lerp(night.z * dim, 0.24, warm));
  }
  /** A few gulls going about their morning */
  flock(t, D) {
    const c = this.camp,
      { S } = c.E,
      N = 16;
    if (!this.birds) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 18), 3));
      this.birds = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#1c1830', side: THREE.DoubleSide }));
      this.birds.frustumCulled = false;
      c.E.scene.add(this.birds);
    }
    this.birds.visible = t > 26;
    if (!this.birds.visible) return;
    const p = this.birds.geometry.attributes.position.array,
      centre = c.path.pos(START + SPEED * 26 + 190 + (t - 26) * 9, -34 + (t - 26) * 1.6, 17 + (t - 26) * 0.35),
      a = c.path.at(S.s).a,
      fx = Math.sin(a),
      fz = -Math.cos(a);
    for (let n = 0; n < N; n++) {
      const x = centre.x + h21(n, 1) * 44 - 22,
        y = centre.y + h21(n, 2) * 12 - 6 + Math.sin(t * 0.7 + n) * 0.8,
        z = centre.z + h21(n, 3) * 44 - 22,
        flap = Math.sin(t * (6 + h21(n, 4) * 3) + n * 2) * 0.45,
        w = 0.95;
      // two wings: tip, front and back of the body
      for (let side = 0; side < 2; side++) {
        const s = side ? 1 : -1;
        p.set(
          [x + -fz * s * w, y + flap, z + fx * s * w, x + fx * 0.28, y, z + fz * 0.28, x - fx * 0.22, y, z - fz * 0.22],
          n * 18 + side * 9,
        );
      }
    }
    this.birds.geometry.attributes.position.needsUpdate = true;
  }
}
