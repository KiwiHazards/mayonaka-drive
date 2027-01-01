// Film replays: see the race again, cut like television. Ten times a second of an event every car's place is written into a
// tape (js/rewind.js has the machine), at most three minutes of it, never saved. Watching poses the cars from the tape while
// no physics, traffic, clock or money runs: campaign.update hands every step to `step`, and everything that was moved is put
// back on leaving. Which moments and angles: js/director.js.
import { actionOf, codeOf, keysOf, nameOf } from './keys.js';
import { THREE, clamp } from './kit.js';
import { ROADS, ROAD, DOWN } from './net.js';
import { GARAGE } from './garageroad.js';
import { farOf } from './places.js';
import { CAMS, Rig } from './cams.js';
import { Tape } from './rewind.js';
import { PARTS } from './harm.js';
import { SHOTS, SUITS, INSIDE, moments, cut, filmLength, inside } from './director.js';

export const RATE = 10, // frames a second
  LIMIT = 180; // seconds kept
const TYPES = ['race', 'duel', 'time', 'jump', 'train'],
  SLOWED = 0.35,
  HIGH = 3.8; // above every roof: a camera higher than this is in no car
const NUM = 'di zero road ct go done vs vl2 gear brake air nose under td tint cp rb xon xway marks'.split(' '),
  POS = 'st s lat v vl rpm steer load pitch roll heave nos rush rain tun clock wide beta slip lock gas burn tt xu xlit xdown dF dR'.split(
    ' ',
  ),
  ROADNAME = ROADS.map(r => r.id);
export const HEAD = NUM.length + POS.length + 9, // numbers in a frame besides the cars: these, t, yaw and your own place
  CAR = 13; // for each car

/** What a frame holds. v: {t, me, cars} and the plain numbers above */
function list(r, v) {
  for (let i = 0; i < NUM.length; i++) r.num(v, NUM[i]); // di and zero come first: the tape does not blend across them
  r.num(v, 't');
  for (let i = 0; i < POS.length; i++) r.pos(v, POS[i]);
  r.ang(v, 'yaw');
  body(r, v.me);
  for (let i = 0; i < v.cars.length; i++) {
    const c = v.cars[i];
    r.num(c, 'on');
    body(r, c);
    r.pos(c, 'v');
    r.num(c, 'brake');
    r.num(c, 'flag'); // indicator, or a rival's nitro
    r.pos(c, 'steer');
    r.pos(c, 'slip');
  }
}
function body(r, o) {
  r.pos(o, 'x');
  r.pos(o, 'y');
  r.pos(o, 'z');
  r.pos(o, 'qx');
  r.pos(o, 'qy');
  r.pos(o, 'qz');
  r.pos(o, 'qw');
}
const blank = () => ({ on: 0, x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1, v: 0, brake: 0, flag: 0, steer: 0, slip: 0 });
/** The place of a group into o. A turn and its negative are one and the same: keep to the side of the last, so they blend */
function took(o, g) {
  const p = g.position,
    q = g.quaternion,
    k = o.qx * q.x + o.qy * q.y + o.qz * q.z + o.qw * q.w < 0 ? -1 : 1;
  o.x = p.x;
  o.y = p.y;
  o.z = p.z;
  o.qx = k * q.x;
  o.qy = k * q.y;
  o.qz = k * q.z;
  o.qw = k * q.w;
}
function put(g, o) {
  g.position.set(o.x, o.y, o.z);
  g.quaternion.set(o.qx, o.qy, o.qz, o.qw).normalize();
}

/** Does the line from the camera to the car stay over the road? st: the road state, p: the camera, o: the car */
function sight({ path, s }, p, o) {
  const far = Math.hypot(p.x - o.x, p.z - o.z),
    q = new THREE.Vector3();
  if (far < 9 && !path.room) return true;
  for (let f = 0.04; f <= 1; f += path.room ? 0.08 : 0.14) {
    const x = o.x + (p.x - o.x) * f,
      y = o.y + 0.9 + (p.y - o.y - 0.9) * f,
      z = o.z + (p.z - o.z) * f;
    let best = 1e9,
      at = s,
      high = 0;
    for (let a = s - far - 4; a <= s + far + 4; a += 2) {
      path.pos(a, 0, 0, q);
      const d = Math.hypot(q.x - x, q.z - z);
      if (d < best) ((best = d), (at = a), (high = q.y));
    }
    const wide = path.room ? Math.min(path.room(at, 1), path.room(at, -1)) - 0.4 : 8.5;
    if (best > wide || y < high + 0.3) return false;
  }
  return true;
}

export class Replay {
  constructor(camp) {
    this.camp = camp;
    this.on = false;
    this.dt = 0; // of the picture: 0 while paused
    this.film = null; // the camera of the shot on screen, for Rig.update
    this.reset();
  }
  /** Throw the recording away: a new event */
  reset() {
    this.tape = null;
    this.due = false;
    this.clock = 0;
    this.acc = 1 / RATE;
    this.last = 0;
  }
  get wanted() {
    const c = this.camp,
      ev = c.ev;
    return !!ev && (c.mode === 'grid' || c.mode === 'run' || c.mode === 'done') && (!!ev.drag || TYPES.includes(ev.type));
  }
  /** Is there a film to watch? */
  get ready() {
    return !this.on && this.camp.mode === 'done' && !!this.tape && this.tape.n > 3 * RATE;
  }
  make() {
    const c = this.camp,
      traffic = [...c.E.traffic], // our own list: the slip roads take cars out of the game's and put them back at its end
      units = c.hot ? [...c.hot.units] : [], // the police of a hot pursuit race
      cars = traffic.length + c.rivals.length + units.length;
    this.traffic = traffic;
    this.rivals = [...c.rivals];
    this.units = units;
    this.sizes = [
      ...traffic.map(t => [t]), // a traffic car has its size once it has been on the road
      ...this.rivals.map(r => [r]),
      ...units.map(u => [u.h]),
    ];
    this.view = { me: blank(), cars: Array.from({ length: cars }, blank) };
    this.spare = { me: blank(), cars: Array.from({ length: cars }, blank) }; // the director's own
    this.hurts = Array.from({ length: cars + 1 }, () => []); // damage, noted only when it changes: [{ t, h }], yours last
    this.tape = new Tape(LIMIT * RATE, HEAD + CAR * cars, Float32Array);
  }
  /** At the end of a step of the game */
  tick(dt) {
    const c = this.camp;
    if (!this.wanted) {
      if (this.tape && c.mode === 'roam') this.reset();
      return;
    }
    if (!this.tape) this.make();
    // The slip roads and the garage's door are shut during an event. Should a car get through all the same, the film
    // begins on the other side: a tape never holds a crossing
    const inside = c.E.S.di === GARAGE;
    if (c.ramps.on || (this.tape.n && inside !== this.inside)) this.tape.clear();
    this.inside = inside;
    if (c.ramps.on) return;
    this.clock += dt;
    this.acc += dt;
    // a rewind has taken the race back: what was taken back is not in the film
    if (c.mode === 'run' && c.time < this.last - 1e-4) {
      const t = this.tape,
        v = this.spare;
      while (t.n > 0) {
        t.put(t.n - 1, list, v);
        if (v.ct <= c.time) break;
        t.n--;
      }
      this.clock = t.n ? t.time(t.n - 1) + dt : 0;
      for (const l of this.hurts) while (l.length && l.at(-1).t >= this.clock) l.pop();
    }
    this.last = c.time;
    if (this.acc > 1 / RATE - 1e-6) {
      this.acc = this.acc < 2 / RATE ? this.acc - 1 / RATE : 0;
      this.due = true; // written when the car has been posed
    }
  }
  /** Called while the player's car is being posed (main.js): while watching, the tape has the last word */
  pose(g) {
    if (this.on) put(g, this.view.me);
    else if (this.due) {
      this.due = false;
      this.take(g);
    }
  }
  take(g) {
    const c = this.camp,
      E = c.E,
      S = E.S,
      b = c.body,
      v = this.view;
    v.di = S.di;
    v.zero = 0;
    v.road = ROADNAME.indexOf(c.road);
    v.ct = c.mode === 'grid' ? 0 : c.time;
    v.go = c.mode === 'grid' ? 0 : 1;
    v.done = c.mode === 'done' ? 1 : 0;
    v.t = this.clock;
    v.vs = b.along();
    v.vl2 = b.across();
    v.gear = S.gear === 'R' ? -1 : S.gear;
    v.brake = S.brake;
    v.air = S.air || 0;
    v.nose = S.nose || 0;
    v.td = c.takedown.n;
    v.tint = c.slideboost.tint; // the colour of the rear smoke, js/slideboost.js
    v.cp = c.cr?.got || 0; // checkpoints taken, for their lights (js/openrace.js)
    v.rb = c.hot?.shown || 0; // which road block stands there (js/hotrace.js)
    v.under = S.under || 0;
    v.st = S.t;
    v.tt = c.train?.now ?? 0; // the last train's clock: it goes on after the result
    v.xon = v.xway = v.xu = v.xlit = v.xdown = 0;
    farOf(S.di)?.cross?.film(v); // the train at the level crossing (js/levelcrossing.js)
    v.yaw = S.yaw;
    for (const k of ['s', 'lat', 'v', 'vl', 'rpm', 'steer', 'load', 'pitch', 'roll', 'heave', 'rain', 'tun', 'clock', 'beta']) v[k] = S[k];
    v.nos = S.nos || 0;
    v.rush = S.rush || 0;
    const kind = E.district().def.kind;
    v.wide = kind === 'street' ? 11.4 : kind === 'express' ? 8.2 : 13;
    v.slip = b.slip;
    v.lock = b.lock;
    v.marks = c.feel.mine ? c.feel.packed : -1; // real handling: what each wheel marks, and the brakes (js/real-ui.js)
    [v.dF, v.dR] = c.real.d;
    v.gas = c.inp.gas;
    v.burn = b.burning;
    took(v.me, g);
    const n = this.traffic.length,
      m = n + this.rivals.length;
    for (let i = 0; i < v.cars.length; i++) {
      const o = v.cars[i];
      if (i < n) {
        const t = this.traffic[i];
        o.on = t.on ? 1 : 0;
        if (!t.on) continue;
        took(o, t.o.group);
        o.v = Math.abs(t.v);
        o.brake = t.brake;
        o.flag = t.stun > 0 && Math.abs(t.v) < 1.5 ? 2 : 0;
      } else if (i >= m) {
        const u = this.units[i - m];
        o.on = u.busy && u.o.group.visible ? 1 : 0;
        if (!o.on) continue;
        took(o, u.o.group);
        o.v = u.h.speed;
        o.brake = u.h.brake || 0;
        o.flag = u.siren;
        o.steer = u.h.steerNow || 0;
        o.slip = u.h.unlit ? 1 : 0; // its headlamps are off
      } else {
        const r = this.rivals[i - n];
        o.on = r.o.group.visible ? 1 : 0;
        if (!o.on) continue;
        took(o, r.o.group);
        o.v = r.v;
        o.brake = r.brake;
        o.flag = r.burn || 0;
        o.steer = r.steer || 0;
        o.slip = r.psi;
      }
    }
    this.tape.keep(this.clock, list, v);
    this.rivals.forEach((r, i) => this.note(n + i, r.harm));
    this.units.forEach((u, i) => this.note(m + i, u.busy ? u.h.harm : null));
    this.note(v.cars.length, c.harm);
  }
  note(i, h) {
    const l = this.hurts[i],
      last = l.at(-1)?.h;
    let same = !!last === !!h || !h;
    if (h && last) for (const k of PARTS) same &&= h[k] === last[k];
    if (h && last) same &&= h.out === last.out && Math.abs((h.heat || 0) - (last.heat || 0)) < 0.08;
    if (!h && last) same = false;
    if (!same) l.push({ t: this.clock, h: h && { ...h } });
  }
  /** The damage of a car at the moment on screen (js/dents.js). own: yours */
  harmOf(car, own) {
    const n = this.traffic.length,
      i = own || car === this.camp.E.badge() ? this.hurts.length - 1 : n + this.rivals.findIndex(r => r.o === car),
      j = i < n ? n + this.rivals.length + this.units.findIndex(u => u.o === car) : i,
      l = this.hurts[j];
    if (!l || j < n) return null;
    let h = null;
    for (const x of l) {
      if (x.t > this.t + 1e-3) break;
      h = x.h;
    }
    return h;
  }

  // ------------------------------------------------------------ the recording, read
  at(t, v) {
    this.tape.show(t, list, v);
    return v;
  }
  /** Sizes of the cars, filled in by what has been seen */
  size(i) {
    const [o] = this.sizes[i];
    return [o.len || 4.6, o.wid || 1.8];
  }
  rows() {
    const t = this.tape,
      v = this.spare,
      b = this.camp.body,
      rows = [];
    for (let k = 0; k < t.n; k++) {
      t.put(k, list, v);
      rows.push({
        t: t.time(k),
        go: v.go,
        done: v.done,
        v: Math.abs(v.v),
        slide: v.beta,
        air: v.air > 0.2,
        td: v.td,
        me: { ...v.me, wid: b.width },
        cars: v.cars.map((c, i) => ({ on: c.on, x: c.x, z: c.z, wid: this.size(i)[1] })),
      });
    }
    return rows;
  }

  // ------------------------------------------------------------ choosing the angles, ahead of time
  /** The road state at one moment, as Rig.update wants it */
  state(v, t) {
    const c = this.camp,
      road = ROADNAME[v.road],
      ds = clamp(t - v.t, -0.15, 0.15); // s and lat are not blended, they are carried on
    return {
      road,
      path: v.di < DOWN ? c.paths[v.di] : ROAD[road].path,
      s: v.s + v.vs * ds,
      lat: v.lat + v.vl2 * ds,
      v: v.v,
      yaw: v.yaw,
      wide: v.wide,
    };
  }
  /** May the camera of this shot stand where it wants to, all the way through? */
  clear(shot) {
    const hero = this.camp.E.hero(),
      g = hero.group;
    // a camera on the car goes where the car is: put it there, and back afterwards
    const was = shot.rig != null && [g.position.clone(), g.quaternion.clone()],
      ok = this.stands(shot, hero);
    if (was) {
      g.position.copy(was[0]);
      g.quaternion.copy(was[1]);
      g.updateMatrixWorld(true);
    }
    return ok;
  }
  stands(shot, hero) {
    const v = this.spare,
      rig = (this.scratch ||= new Rig()),
      p = new THREE.Vector3(),
      mine = shot.rig == null,
      from = Math.max(this.tape.time(0), shot.t0 - 0.35),
      to = Math.min(this.tape.time(this.tape.n - 1), shot.t1 + 0.5);
    rig.i = mine ? 0 : shot.rig;
    let first = null;
    for (let t = from; t <= to; t += 0.08) {
      this.at(t, v);
      const st = this.state(v, t);
      first ||= st;
      // a camera that stands on the road stays on one road, and the car stays in its reach
      if (mine && SHOTS[shot.id].fixed && (st.road !== first.road || Math.abs(st.s - shot.q.s0) > (st.path.room ? 38 : 75))) return false;
      if (!mine) {
        put(hero.group, v.me);
        hero.group.updateMatrixWorld(true);
      }
      rig.snap = true;
      const film = mine ? (road, s) => this.angle(shot, t, road, s) : null,
        cam = rig.update({ ...st, dt: 0.016, t, hero, fast: true, film });
      p.copy(cam.position);
      if (p.y - v.me.y > HIGH) continue;
      const me = { ...v.me, len: this.camp.body.length, wid: this.camp.body.width };
      if (mine && inside(p, me)) return false;
      // one that stands far off sees the car along the road, not through a bend or over a brow
      if (mine && (SHOTS[shot.id].fixed || st.path.room) && !sight(st, p, me)) return false;
      for (let i = 0; i < v.cars.length; i++) {
        const c = v.cars[i];
        if (!c.on || Math.abs(c.x - me.x) > 110 || Math.abs(c.z - me.z) > 110) continue;
        const [len, wid] = this.size(i),
          box = { ...c, len, wid };
        // not in it, and not looking at its side instead of ours
        for (const f of mine ? [0, 0.25, 0.5, 0.7] : [0]) {
          const q = { x: p.x + (me.x - p.x) * f, y: p.y + (me.y + 0.8 - p.y) * f, z: p.z + (me.z - p.z) * f };
          if (inside(q, box, f ? 0.1 : mine ? 0.7 : 0.35)) return false;
        }
      }
    }
    return true;
  }
  angle(shot, t, road, st) {
    return SHOTS[shot.id].at(Math.max(0, t - shot.t0), road, st, shot.q);
  }
  /** Give each shot an angle that suits its moment, is not the one before, and is clear */
  cast(shots) {
    const v = this.spare;
    let road = 0,
      rep = 0,
      prev = '';
    for (const shot of shots) {
      const suits = SUITS[shot.tag],
        // the first that suits, but the road and the moments shown again take turns
        turn = shot.again ? ++rep : shot.tag === 'road' ? road++ : 0,
        all = suits.map((_, i) => suits[(i + turn) % suits.length]);
      let chosen = null;
      for (const id of all) {
        if (id === prev) continue;
        if (INSIDE.includes(id)) {
          const rig = CAMS.findIndex(c => c.id === id);
          if (!this.clear({ ...shot, id, rig })) continue;
          chosen = { id, rig };
          break;
        }
        const spec = SHOTS[id],
          at = shot.t0 + (shot.t1 - shot.t0) * (spec.ahead || 0),
          s0 = this.state(this.at(at, v), at);
        for (const k of (road + rep) % 2 ? [-1, 1] : [1, -1]) {
          const q = { s0: s0.s, k, f: Math.cos(s0.yaw) < 0 ? -1 : 1 };
          if (this.clear({ ...shot, id, q })) {
            chosen = { id, q };
            break;
          }
        }
        if (chosen) break;
      }
      if (!chosen) {
        const s0 = this.state(this.at(shot.t0, v), shot.t0);
        chosen = { id: 'high', q: { s0: s0.s, k: 1, f: Math.cos(s0.yaw) < 0 ? -1 : 1 } };
      }
      shot.rig = null;
      Object.assign(shot, chosen);
      prev = shot.id;
    }
    return shots;
  }
  /** The whole film, ready to run */
  plan() {
    const c = this.camp,
      E = c.E,
      tr = E.tracks[E.P.track],
      bar = 240 / (tr?.bpm || 100),
      rows = this.rows();
    this.marks = moments(rows);
    this.bar = bar;
    return this.cast(cut(rows, this.marks, bar));
  }

  // ------------------------------------------------------------ watching
  /** done: what to show again afterwards */
  start(done) {
    if (!this.ready) return false;
    const c = this.camp,
      E = c.E,
      { S, rig } = E,
      groups = [E.hero().group, ...this.traffic.map(t => t.o.group), ...this.rivals.map(r => r.o.group), ...this.units.map(u => u.o.group)];
    if (c.ghost.car) groups.push(c.ghost.car.group);
    this.shots = this.plan();
    this.was = {
      mode: c.mode,
      pace: c.pace,
      road: c.road,
      S: Object.fromEntries(Object.entries(S).filter(([, x]) => x === null || typeof x !== 'object')),
      rig: { i: rig.i, drag: { ...rig.drag }, back: rig.back },
      on: this.traffic.map(t => t.on),
      groups: groups.map(g => [g, g.position.clone(), g.quaternion.clone(), g.visible]),
    };
    this.done = done;
    this.on = true;
    c.mode = 'replay';
    c.pace = 1;
    if (c.ghost.car) c.ghost.car.group.visible = false;
    for (const k in E.held) E.held[k] = false;
    rig.back = false;
    this.paused = false;
    this.slow = false;
    this.mine = -1; // the director's choice of camera
    this.ended = false;
    this.pad = null;
    this.ui();
    this.seek(0);
    return true;
  }
  seek(i) {
    this.i = i;
    this.t = this.shots[i].t0;
    this.ended = false;
    this.cutTo(true);
    this.show(0);
  }
  /** A new angle. jumped: the time on the tape jumps too */
  cutTo(jumped) {
    const { E } = this.camp,
      { rig } = E,
      shot = this.shots[this.i];
    if (jumped) E.fx.reset();
    this.beat = -1;
    if (this.mine >= 0) {
      rig.i = this.mine;
      this.film = null;
    } else if (shot.rig != null) {
      rig.i = shot.rig;
      this.film = null;
    } else {
      rig.i = 0; // the chase camera's lens and near plane, the director's place
      this.film = (road, st) => {
        const out = this.angle(shot, this.t, road, st);
        // a phone held upright sees a narrow strip: a wider lens, turned towards the car
        if (rig.cam.aspect < 0.8) {
          out[1].lerp(road(0, st.lat, 0.8, 99), 0.75);
          out[2] = Math.min(78, out[2] * 1.35);
        }
        return out;
      };
    }
    rig.drag = { x: 0, y: 0, t: 0, zoom: 1 };
    rig.snap = true;
    this.label();
  }
  /** One step of the game while watching: nothing else moves */
  step(dt) {
    this.dt = 0;
    if (!this.on) return;
    this.gamepad();
    if (!this.on) return;
    if (dt > 0 && !this.paused && !this.ended) {
      const shot = this.shots[this.i],
        rate = shot.rate * (this.slow ? SLOWED : 1),
        next = this.shots[this.i + 1];
      this.dt = dt * rate;
      this.t += this.dt;
      if (next) {
        if (this.time4cut(shot, rate)) {
          const jumped = Math.abs(next.t0 - shot.t1) > 0.01;
          this.i++;
          if (jumped) this.t = next.t0;
          this.cutTo(jumped);
        }
      } else if (this.t >= shot.t1) {
        this.t = shot.t1;
        this.dt = 0;
        this.ended = true;
        this.label();
      }
      this.again.hidden = !shot.again;
    }
    this.show(this.dt);
  }
  /** Time to cut? With music on, on a bar or half bar near the planned moment */
  time4cut(shot, rate) {
    const P = this.camp.E.P,
      near = this.bar * 0.3 * rate;
    if (P.on && P.step != null) {
      const beat = Math.floor(P.step / 8),
        struck = this.beat >= 0 && beat !== this.beat;
      this.beat = beat;
      if (struck && this.t >= shot.t1 - near) return true;
      return this.t >= shot.t1 + near * 1.6;
    }
    return this.t >= shot.t1;
  }
  /** Put the world at the moment on screen */
  show(dt) {
    const c = this.camp,
      E = c.E,
      S = E.S,
      v = this.at(this.t, this.view),
      st = this.state(v, this.t);
    if (S.di !== v.di) {
      E.enter(v.di, st.road);
      c.arrive();
      c.nights.dress();
    } else if (c.road !== st.road) E.setRoad(st.road);
    S.s = st.s;
    S.lat = st.lat;
    for (const k of ['v', 'vl', 'rpm', 'steer', 'load', 'pitch', 'roll', 'heave', 'rain', 'tun', 'clock', 'beta', 'nos', 'rush', 'yaw'])
      S[k] = v[k];
    S.gear = v.gear < 0 ? 'R' : v.gear;
    S.brake = v.brake;
    S.air = v.air;
    S.nose = v.nose;
    S.under = v.under;
    S.t = v.st;
    S.wantRain = v.rain > 0.5;
    S.flash = 0;
    farOf(S.di)?.cross?.shown(v);
    c.train?.shown(v.tt); // where the train is follows from its clock and your arrivals
    const n = this.traffic.length,
      m = n + this.rivals.length,
      p = (this.p ||= { lights: true, pitch: 0, roll: 0 });
    p.dt = dt;
    p.t = S.t;
    p.rain = S.rain;
    c.cr?.draw?.(v.cp);
    c.hot?.show(v.rb);
    for (let i = 0; i < v.cars.length; i++) {
      const o = v.cars[i],
        car = i < n ? this.traffic[i] : i < m ? this.rivals[i - n] : this.units[i - m],
        g = car.o.group;
      if (i < n) car.on = !!o.on;
      g.visible = !!o.on;
      if (!o.on) continue;
      put(g, o);
      g.updateMatrixWorld(true);
      p.speed = o.v;
      p.brake = o.brake;
      p.steer = i < n ? 0 : o.steer;
      p.indicator = i < n ? o.flag : 0;
      if (i >= m) {
        car.siren = o.flag;
        car.flash = o.slip ? 0.05 : 1;
        p.lights = !o.slip;
      } else p.lights = true;
      car.o.update(p);
      if (i >= n && i < m && dt > 0)
        E.fx.car(
          car.r.id,
          {
            m: g.matrixWorld,
            specs: car.o.specs,
            speed: o.v,
            slip: clamp(Math.abs(o.slip) * 2.2 - 0.25, 0, 0.6),
            lock: 0,
            throttle: o.brake ? 0 : 1,
            brake: o.brake,
            nitro: o.flag,
            shift: false,
            rain: S.rain,
            tun: S.tun,
            player: false,
          },
          dt,
        );
    }
  }
  /** Your own smoke, trails and flames (main.js calls this in place of the driving ones) */
  fx(dt) {
    const { E } = this.camp,
      v = this.view;
    if (!(dt > 0)) return;
    const hero = E.hero();
    E.fx.car(
      'me',
      {
        m: hero.group.matrixWorld,
        specs: hero.specs,
        speed: Math.abs(v.v),
        slip: v.slip,
        lock: v.lock,
        throttle: v.gas,
        brake: v.brake,
        nitro: v.burn,
        roar: 1.7,
        up: v.air,
        shift: false,
        rain: v.rain,
        tun: v.tun,
        unlit: !this.camp.blackout.lamps,
        player: true,
        tint: v.tint,
        rave: this.camp.club.trip,
        four: this.camp.feel.four,
        embers: this.camp.feel.hot,
      },
      dt,
    );
  }
  leave() {
    if (!this.on) return;
    const c = this.camp,
      E = c.E,
      { S, rig } = E,
      was = this.was;
    if (S.photo) this.photo(false);
    this.on = false;
    this.film = null;
    this.dt = 0;
    c.mode = was.mode;
    c.pace = was.pace;
    if (S.di !== was.S.di) {
      E.enter(was.S.di, was.road);
      c.arrive();
      c.nights.dress();
    } else if (c.road !== was.road) E.setRoad(was.road);
    // nothing new stays behind either
    for (const k in S) if (!(k in was.S) && typeof S[k] !== 'object') delete S[k];
    Object.assign(S, was.S);
    this.traffic.forEach((t, i) => (t.on = was.on[i]));
    for (const [g, p, q, seen] of was.groups) {
      g.position.copy(p);
      g.quaternion.copy(q);
      g.visible = seen;
      g.updateMatrixWorld(true);
    }
    rig.i = was.rig.i;
    rig.drag = was.rig.drag;
    rig.back = was.rig.back;
    rig.shot = null;
    rig.snap = true;
    E.fx.reset();
    c.cr?.draw?.(); // the lights as the race left them
    c.hot?.show();
    removeEventListener('keydown', this.onKey, true);
    this.el.remove();
    this.el = null;
    document.body.classList.remove('replaying');
    this.done?.();
  }

  // ------------------------------------------------------------ the buttons
  press(what) {
    const E = this.camp.E;
    E.P.sfx?.(what === 'leave' ? 'back' : 'ok');
    if (what === 'leave') return this.leave();
    if (what === 'photo') return this.photo(!E.S.photo);
    if (E.S.photo) return;
    if (what === 'pause') {
      if (this.ended) {
        this.paused = false;
        return this.seek(0);
      }
      this.paused = !this.paused;
    } else if (what === 'slow') this.slow = !this.slow;
    else if (what === 'camera') {
      // the director, then the game's own cameras, one by one
      do this.mine = this.mine + 1 >= CAMS.length ? -1 : this.mine + 1;
      while (CAMS[this.mine]?.id === 'cine');
      this.cutTo(false);
    }
    this.label();
  }
  /** The game's own photo mode on the frame on screen */
  photo(on) {
    const { E } = this.camp,
      { rig } = E;
    if (on) {
      this.paused = true;
      this.film = null;
      rig.set(CAMS.findIndex(c => c.id === 'orbit'));
      rig.drag.x = 0.2;
      E.photo(true);
    } else {
      E.photo(false);
      this.cutTo(false);
    }
    this.label();
  }
  gamepad() {
    let pad = null;
    try {
      pad = [...(navigator.getGamepads?.() || [])].find(p => p?.connected && p.mapping === 'standard');
    } catch {}
    if (!pad) return;
    const now = [0, 1, 3, 9].map(k => !!pad.buttons[k]?.pressed),
      was = this.pad;
    this.pad = now;
    if (!was) return; // a button held over from the menu does not count
    const hit = i => now[i] && !was[i];
    if (hit(1) || hit(3)) this.press('leave');
    else if (hit(0)) this.press('pause');
    else if (hit(2)) this.press('camera');
  }
  ui() {
    const make = (tag, attrs, ...kids) => {
        const e = Object.assign(document.createElement(tag), attrs);
        e.append(...kids);
        return e;
      },
      button = (what, key) => {
        const name = make('span', {}),
          b = make('button', { type: 'button' }, name, make('kbd', { textContent: key }));
        b.dataset.k = what;
        b.onclick = () => this.press(what);
        this.buttons[what] = name;
        return b;
      };
    // camera and photo are on the player's own keys; pause and slow are the film's, and win if the two meet
    const own = id => (['Space', 'KeyS'].includes(keysOf(id)[0]) ? '' : nameOf(id));
    this.buttons = {};
    this.camname = make('b', {});
    this.again = make('em', { textContent: 'Once more', hidden: true });
    const head = make(
        'p',
        {},
        make('strong', { textContent: 'Replay' }),
        make('small', { lang: 'ja', textContent: '再生' }),
        this.camname,
        this.again,
      ),
      bar = make(
        'nav',
        {},
        button('pause', 'Space'),
        button('camera', own('cam')),
        button('slow', 'S'),
        button('photo', own('photo')),
        button('leave', 'Esc'),
      );
    bar.setAttribute('aria-label', 'Replay');
    this.el = make('div', { id: 'replay' }, head, bar);
    this.camp.E.stage.append(this.el);
    document.body.classList.add('replaying');
    const KEY = { ' ': 'pause', s: 'slow', Escape: 'leave' },
      OWN = { cam: 'camera', photo: 'photo' };
    this.onKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab') return;
      e.stopImmediatePropagation(); // the game's own keys are asleep
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key,
        on = document.activeElement?.closest?.('#replay');
      if (on && (k === 'Enter' || k === ' ')) return; // presses the button that has the focus
      e.preventDefault();
      if (e.repeat) return;
      if (k === 'Escape' && this.camp.E.S.photo) return this.press('photo');
      if (k === 'ArrowLeft' || k === 'ArrowRight') {
        const all = [...bar.children],
          i = all.indexOf(document.activeElement);
        return all[(i + (k === 'ArrowLeft' ? all.length - 1 : 1)) % all.length].focus();
      }
      const what = KEY[k] || OWN[actionOf(codeOf(e), 'camp')];
      if (what) this.press(what);
    };
    addEventListener('keydown', this.onKey, true);
    document.activeElement?.blur?.();
  }
  label() {
    if (!this.el) return;
    const b = this.buttons,
      { rig, S } = this.camp.E;
    b.pause.textContent = this.ended ? 'Again' : this.paused ? 'Play' : 'Pause';
    b.camera.textContent = 'Camera';
    b.slow.textContent = 'Slow';
    b.slow.parentElement.setAttribute('aria-pressed', this.slow);
    b.photo.textContent = S.photo ? 'Back' : 'Photo';
    b.leave.textContent = 'Leave';
    this.camname.textContent = this.mine < 0 ? 'Director' : CAMS[rig.i].name;
    this.el.classList.toggle('photo', !!S.photo);
  }
  /** Seconds of film, for the test */
  get length() {
    return this.shots ? filmLength(this.shots) : 0;
  }
}
