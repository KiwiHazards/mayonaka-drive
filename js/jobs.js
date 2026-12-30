// The rules of the jobs from the bar (story.js has their names, places and pay). One Job runs at a time; campaign.js calls step() after everyone has moved.
// The other cars are Chasers (pursuit.js): real cars on the road network that can be blocked, pushed, spun and wrecked.
import { clamp } from './kit.js';
import { Chaser, aimAt } from './pursuit.js';
import { ROAD, DOWN, SWAP, JUNCTIONS, exits, pick, route, remote } from './net.js';
import { HULL } from './crash.js';
import { specOf } from './career.js';
import { GIFT_PAINT } from './story.js';

const { abs, max, min, hypot, random } = Math,
  sg = x => (x < 0 ? -1 : 1),
  mix = (a, b) => a ** 0.6 * b ** 0.4;

// ---------------------------------------------------------------- the cars
const MODELS = {
  // the enforcer: quick in a straight line, heavy in the corners
  margrave: { hull: 'margrave', spec: () => ({ ...specOf('royale'), mass: 1690, power: 178000, grip: 1.02, brake: 1 }), skill: 0.78 },
  // Hatano drives the same car carefully
  hatano: { hull: 'margrave', body: 'margrave', spec: () => ({ ...specOf('royale'), mass: 1690 }), skill: 0.95 },
  regent: { hull: 'regent', spec: () => ({ ...specOf('royale'), mass: 2350, power: 210000, grip: 1.05 }), skill: 0.95 },
  shota: {
    hull: 'tsubame',
    look: { paint: 6, wheels: 1, wing: 1, glow: 0 },
    car: 'tsubame',
    spec: () => specOf('tsubame', { engine: 1, tyres: 1 }),
    skill: 0.84,
  },
  kei: { hull: 'gekko', look: { paint: GIFT_PAINT, wheels: 2, wing: 1, glow: 4 }, car: 'gekko', spec: () => specOf('gekko'), skill: 1 },
};
/** The strength of a car that is to give this player a good run: between his own and what it really is */
export function fair(own, me) {
  const top = mix(me.gears.at(-1), own.gears.at(-1)) / own.gears.at(-1);
  return {
    ...own,
    power: mix(me.power / me.mass, own.power / own.mass) * own.mass,
    grip: mix(me.grip, own.grip),
    brake: mix(me.brake, own.brake),
    gears: own.gears.map(g => g * top),
  };
}

/** A Chaser that knows its way about the whole city and does not need the player near to stay in it */
export class Runner extends Chaser {
  constructor(camp, model, hull, spec) {
    super(camp, model, hull, spec);
    this.nav = { road: '', s: 0, lat: 0, v: 0, dir: 1 }; // the next place to drive at
    this.mark = { road: '', s: 0, lat: 0, v: 0, dir: 1 }; // whom it is after
  }
  join(road, s, lat, v, dir) {
    Object.assign(this, {
      was: road,
      wasS: s,
      via: '',
      planned: '',
      plan: 0,
      left: 1e9,
      there: false,
      away: false,
      beat: 0,
      rest: 0,
      unseen: 0,
      cue: 0,
    });
    return super.join(road, s, lat, v, dir);
  }
  /** Losing sight of the player is no reason to vanish */
  leave() {
    if (this.lost) this.lost = false;
    else super.leave();
  }
  locate() {
    super.locate();
    this.away = ROAD[this.road].di !== this.camp.E.S.di;
    if (this.away) this.cs.x += 1e5; // each district has its own ground plan: far from everything on this one
  }
  near(...a) {
    if (!this.away) super.near(...a);
  }
  step(dt) {
    // the player went through a tunnel and took this car along, but its own way leads elsewhere
    if (this.road !== this.was && this.via && this.via !== this.road) {
      this.road = this.was;
      this.s = this.wasS;
    }
    super.step(dt);
    this.through();
    this.was = this.road;
    this.wasS = this.s;
  }
  /** Tunnels it drives through by itself: once well inside, or at once when the player is not in this one to see it */
  through() {
    const R = ROAD[this.road],
      d = sg(this.along()),
      deep = this.deep(d);
    if (deep < (this.camp.road === this.road ? 135 : 0) || this.speed < 0.5) return;
    // the city's own tunnels only: its cars have no business on the mountain pass. around: one who stays on the ring
    const to = pick(this.road, d, this.lat, this.around || !this.camp.E.forks || remote(exits(this.road, d)[1]));
    this.s += d > 0 ? 2 * SWAP - R.len : ROAD[to].len - 2 * SWAP;
    this.road = to;
    this.fork = exits(to, -d)[1] === R.id ? 1 : 0;
    this.turnTo = '';
    this.planned = '';
    this.locate();
  }
  /** Metres past the point in a tunnel where the roads change over, going d */
  deep(d) {
    const R = ROAD[this.road];
    return R.path.open ? -1e9 : d > 0 ? this.s - R.len + SWAP : SWAP - this.s;
  }
  /** Drive to a place anywhere in the city. top: no faster than this, m/s */
  go(to, top, dt) {
    const o = this.order,
      n = this.nav;
    o.mode = 'go';
    o.top = top;
    o.t = n;
    // stood still for long where nobody looks: put it straight in its lane again
    this.idle = this.speed < 1 ? (this.idle || 0) + dt : 0;
    if (this.idle > 5 && !this.out && !this.sees && this.gap > 40 && this.planned) {
      const d = this.head;
      this.idle = 0;
      this.join(this.road, this.s, -2.1 * d, 6, d);
      return;
    }
    this.left -= abs(this.along()) * dt;
    if ((this.plan -= dt) > 0 && this.planned === this.road && this.dest === to) return;
    if (this.via && this.planned === this.road && this.deep(this.face) > -40) return; // in the tunnel the way is settled
    this.plan = 0.8 + random() * 0.4;
    this.planned = this.road;
    this.dest = to;
    const r = route({ road: this.road, s: this.s, dir: this.face }, to);
    if (!r) return;
    this.left = r.len;
    const [a, b] = r.legs,
      d = sg(a.b - a.a);
    this.via = '';
    this.head = d;
    n.v = top;
    n.lat = null;
    if (a.road !== this.road) Object.assign(n, { road: a.road, s: a.b, dir: d, lat: -2.1 * d });
    else if (!b) Object.assign(n, { road: a.road, s: to.s, dir: d, lat: -3.4 * d });
    else if (ROAD[a.road].gated && (a.b === ROAD[a.road].to || a.b === ROAD[a.road].from)) {
      this.via = b.road;
      Object.assign(n, { road: a.road, s: a.b + d * 170, dir: d, lat: (exits(a.road, d)[1] === b.road ? -5.4 : -1.5) * d });
    } else Object.assign(n, { road: b.road, s: b.b, dir: sg(b.b - b.a), lat: -2.1 * sg(b.b - b.a) });
  }
  /** Go for somebody: {road, s, lat, v, dir}. ds, dl: the place beside him */
  hunt(t, ds, dl, push, top, dt) {
    const o = this.order;
    if (t.road !== this.road && !(ROAD[t.road].di === DOWN && ROAD[this.road].di === DOWN)) return this.go(t, top, dt);
    this.via = '';
    this.planned = '';
    o.mode = 'chase';
    o.t = t;
    o.ds = ds;
    o.dl = dl;
    o.push = push;
    o.top = top;
  }
  hold() {
    this.order.mode = 'hold';
  }
}
const apart = (a, b) => hypot(a.cs.x - b.cs.x, a.cs.z - b.cs.z);
const isAt = (o, to, r = 14) => o.road === to.road && abs(o.s - to.s) < r;

// ---------------------------------------------------------------- one job
const HELD = 2.6, // seconds pinned before they have you
  COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
export class Job {
  constructor(camp, ev, rule = RULES[ev.kind]) {
    this.camp = camp;
    this.ev = ev;
    this.cars = []; // everyone who takes part
    this.goal = null; // where the line on the maps leads
    this.lights = []; // places lit on the road: [{id, name, road, s, di}]
    this.worry = {}; // timers that end the job when they are full
    this.view = { head: ev.name, say: ev.goal + '.', bar: null, hot: false, good: false, time: null, place: null, of: null };
    this.marks = []; // for the maps
    this.t = 0;
    this.me = aimAt(camp);
    this.left = 0; // metres the player has to go
    this.leftT = 0;
    const st = camp.career.state;
    this.spec = specOf(st.current, st.cars[st.current]?.parts);
    this.cls = camp.career.rating().class;
    this.rule = rule;
    this.rule.start(this);
    if (this.goal && !this.lights.length) this.light([this.goal]);
  }
  /** A car for this job, taken from the pool */
  car(id, road, s, lat, v, dir) {
    const { camp } = this,
      M = MODELS[id],
      list = ((camp.jobCars ||= {})[id] ||= []),
      spec = fair(M.spec(), this.spec);
    let c = list.find(x => !x.on && !camp.hostiles.includes(x));
    if (!c) {
      const o = M.car ? camp.E.buildCar(M.car, { detail: 'rival' }) : camp.E.black(M.body || id);
      if (M.car) {
        camp.E.setLayer(o.group, 1);
        camp.E.scene.add(o.group);
        o.setLook(M.look);
      }
      list.push((c = new Runner(camp, o, HULL[M.hull], spec)));
    }
    c.set(spec);
    c.skill = M.skill;
    c.friend = false;
    c.hold();
    c.join(road, s, lat, v, dir);
    this.cars.push(c);
    return c;
  }
  drop(c) {
    c.lost = false;
    c.leave();
    this.cars = this.cars.filter(x => x !== c);
  }
  light(list) {
    this.lights = list.map((p, i) => ({ ...p, id: 'job' + i, di: ROAD[p.road].di }));
    this.dirty = true;
  }
  stop() {
    const all = this.camp.hostiles;
    for (const c of [...this.cars]) this.drop(c);
    for (let i = all.length - 1; i >= 0; i--) if (!all[i].on) all.splice(i, 1);
  }
  end(won, why) {
    this.over = true;
    this.view.bar = null;
    for (const c of this.cars) if (!c.friend) c.hold();
    this.camp.end(won, why);
  }
  /** Something that must not go on for long. Returns true when it has gone on for `most` seconds */
  watch(key, on, dt, most, back = 1.4) {
    const v = (this.worry[key] = clamp((this.worry[key] || 0) + (on ? dt : -dt * back), 0, most));
    if (v > 0.25 && v / most > (this.view.bar || 0)) {
      this.view.bar = v / most;
      this.view.hot = true;
      this.worst = key;
    }
    return v >= most;
  }
  step(dt) {
    const run = this.camp.mode === 'run',
      v = this.view;
    if (this.over || !run) return;
    this.t += dt;
    aimAt(this.camp, this.me);
    v.bar = null;
    v.hot = v.good = false;
    this.worst = '';
    this.left -= abs(this.camp.body.along()) * dt;
    if (this.goal && (this.leftT -= dt) <= 0) {
      this.leftT = 0.4;
      this.left = route({ road: this.me.road, s: this.me.s, dir: this.me.dir }, this.goal)?.len ?? this.left;
    }
    this.rule.step(this, dt);
  }
  /** Asked for by the HUD some sixteen times a second */
  hud() {
    this.marks.length = 0;
    for (const c of this.cars) if (c.on) this.marks.push(c);
    this.view.marks = this.marks;
    return this.view;
  }
  get way() {
    return this.left > 950 ? (this.left / 1000).toFixed(1) + ' km' : max(10, Math.round(this.left / 10) * 10) + ' m';
  }

  // ---------- black sedans ----------
  /** Keep up to `most` sedans after `t`. o: {quota: how many may come in all, first: seconds before the first, gap: seconds between} */
  pack(t, prey, most, dt, o) {
    const p = (this.gang ||= { list: [], sent: 0, wait: o.first });
    if ((p.wait -= dt) <= 0 && p.list.length < most && p.sent < o.quota) {
      if (this.send(p, t)) p.wait = p.list.length < most && p.sent < most ? 2.5 : o.gap;
      else p.wait = 0.5;
    }
    let close = 0;
    this.nearest = 1e9;
    for (let i = p.list.length - 1; i >= 0; i--) {
      const c = p.list[i],
        d = prey ? apart(c, prey) : c.gap;
      this.nearest = min(this.nearest, c.gap);
      if (d < 90 && !c.out) close++;
      // pushed about by the player: it takes a while to get over it, and in the end it goes home
      if (c.hit.v > 2.4 && c.hit.by === 'player') {
        c.beat += c.hit.v;
        c.rest = max(c.rest, 0.5 + c.hit.v * 0.22);
      }
      c.hit.v = 0;
      if ((c.beat > 15 || c.out) && !c.gone) {
        c.gone = true;
        c.unseen = 0;
        p.wait = max(p.wait, o.gap);
        this.camp.E.pop(prey ? 'That one is finished' : 'One less behind you', 'skill');
      }
      c.unseen = c.gone ? c.unseen + dt : d > 130 && !c.sees ? c.unseen + dt : 0;
      if (c.gone ? c.unseen > 3 && (c.gap > 90 || c.unseen > 14) : c.unseen > 7) {
        if (!c.gone) {
          this.camp.E.pop('Lost one', 'skill');
          p.wait = max(p.wait, o.gap);
        }
        p.list.splice(i, 1);
        this.drop(c);
        continue;
      }
      if (c.gone || (c.rest -= dt) > 0) {
        c.hold();
        continue;
      }
      this.box(c, i, t, dt, d);
    }
    return close;
  }
  /** One gets in front and brakes, the next leans on his side, the last stays on his tail */
  box(c, i, t, dt, d) {
    const m = c.mark,
      role = i % 3;
    m.road = t.road;
    m.s = t.s;
    m.lat = t.lat;
    m.dir = t.dir;
    m.v = t.v;
    let ds = -6.5,
      dl = 0;
    // they come at you, fall back for a breath, and come again: there is always a moment to get away
    if (d < 40 && (c.lap -= dt) <= 0) {
      c.ease = !c.ease;
      c.lap = c.ease ? 3.5 + random() * 2 : 7 + random() * 3;
    }
    if (c.ease) return c.hunt(m, -15 - 7 * i, 0, 0, t.v + 5, dt);
    if (role === 0) {
      ds = 8;
      const lead = c.road === t.road ? (c.s - t.s) * t.dir : -1;
      if (lead > 4 && lead < 17 && (c.cue += dt) > 0.35) m.v = min(t.v * 0.55, 2.8);
      else if (lead < 0) c.cue = 0;
      if (lead < 6) dl = t.lat * t.dir > 0 ? -2.2 : 2.2;
    } else if (role === 1) {
      ds = 0.5;
      dl = t.lat * t.dir > 0 ? -1.7 : 1.7;
    }
    c.hunt(m, ds, dl, role === 1 ? 2.5 : 1, max(24, t.v + 10), dt);
  }
  /** Put one more on the road: out of a side street ahead, or from behind */
  send(p, t) {
    const R = ROAD[t.road],
      join = (road, s, dir, v) => {
        if (s < 14 || s > ROAD[road].len - 14) return false;
        for (const o of this.camp.E.traffic) if (o.on && (R.di !== DOWN || o.road === road) && abs(o.s - s) < 12) return false;
        const c = this.car('margrave', road, s, -2.1 * dir, v, dir);
        c.gone = false;
        c.beat = 0;
        c.ease = false;
        c.lap = 9;
        p.list.push(c);
        p.sent++;
        return true;
      };
    if (R.di === DOWN)
      for (const c of R.cross) {
        const d = (c.s - t.s) * t.dir;
        if (d < 70 || d > 230) continue;
        const side = random() < 0.5 ? 1 : -1;
        for (const q of [side, -side]) if (join(c.road, c.cs + q * 85, -q, 12)) return true;
      }
    return join(t.road, t.s - t.dir * 125, t.dir, max(12, t.v)) || (t.v < 12 && join(t.road, t.s + t.dir * 190, -t.dir, 12));
  }
  /** Pinned by the sedans, hardly moving, for too long? */
  pinned(dt, why) {
    const b = this.camp.body;
    let n = 0;
    for (const c of this.gang?.list || []) if (!c.gone && c.gap < 7.5) n++;
    if (this.watch('held', n > 0 && b.speed < 2.2, dt, HELD)) this.end(false, why);
    if (this.worst === 'held') this.view.say = 'They have you boxed in. Get moving';
    return this.over;
  }
  threat(close, calm) {
    const v = this.view;
    v.say = close ? `${COUNT[min(close, 6)]} sedan${close > 1 ? 's' : ''} on you, ${this.way} to go` : calm;
  }
}

// ---------------------------------------------------------------- the kinds of job
const SPEED = { D: 13, C: 14, B: 15, A: 16, S: 16.5 };
/** The shortest way round all the stops, and what that takes */
function round(from, stops) {
  let best = 1e9;
  const go = (p, rest, len) => {
    if (!rest.length) best = min(best, len);
    for (const q of rest) {
      const r = route(p, q);
      if (r)
        go(
          { road: q.road, s: q.s },
          rest.filter(x => x !== q),
          len + r.len + r.turns.length * 12,
        );
    }
  };
  go(from, stops, 0);
  return best;
}
const RULES = {
  // ---------- pick things up in any order
  collect: {
    start(j) {
      const { ev } = j;
      j.stops = [...ev.stops];
      if (!ev.chasers) j.limit = Math.ceil(round({ road: ev.road, s: ev.s, dir: 1 }, ev.stops) / SPEED[j.cls] + 22);
      this.next(j);
      j.light(j.stops);
    },
    next(j) {
      const from = { road: j.me.road, s: j.me.s, dir: j.me.dir };
      let best = 1e9;
      for (const q of j.stops) {
        const r = route(from, q),
          len = r ? r.len + (r.back ? 350 : 0) : 1e8; // rather not turn round
        if (len < best - (q === j.goal ? 0 : 60)) {
          best = len;
          j.goal = q;
        }
      }
      j.look = 3;
      j.leftT = 0;
    },
    step(j, dt) {
      const { ev, view: v, camp } = j,
        b = camp.body,
        n = ev.stops.length;
      if ((j.look -= dt) <= 0) this.next(j);
      v.head = `${ev.chasers ? 'Signatures' : 'Envelopes'} ${n - j.stops.length} of ${n}`;
      const close = ev.chasers ? j.pack(j.me, null, ev.chasers, dt, { quota: 6, first: 7, gap: 12 }) : 0;
      if (j.limit) {
        v.time = max(0, j.limit - j.t);
        if (v.time <= 0) return j.end(false, 'The last set is over');
        v.hot = v.time < 12;
      } else v.time = j.t;
      const at = j.stops.find(q => isAt(j.me, q, 13));
      if (at && b.speed < 9) {
        j.stops = j.stops.filter(q => q !== at);
        camp.E.P.sfx?.('trap');
        camp.E.pop(`${at.name}: ${ev.chasers ? 'signed' : 'got it'}`, 'cash');
        if (!j.stops.length) return j.end(true);
        this.next(j);
        j.light(j.stops);
      }
      const name = `${j.goal.name}, ${j.way}`;
      if (at) v.say = 'Slow down inside the light';
      else if (close) j.threat(close, name);
      else v.say = name;
      if (ev.chasers) j.pinned(dt, 'They took the paper');
    },
  },

  // ---------- one place, and people who would rather you did not get there
  carry: {
    start(j) {
      j.goal = j.ev.to;
    },
    step(j, dt) {
      const { ev, view: v } = j;
      v.head = 'The letter';
      v.time = j.t;
      const close = j.pack(j.me, null, ev.chasers, dt, { quota: 6, first: 5, gap: 11 });
      if (isAt(j.me, ev.to)) return j.end(true);
      j.threat(close, `${ev.to.name}, ${j.way}`);
      j.pinned(dt, 'They have the letter');
    },
  },

  // ---------- stay behind him
  tail: {
    start(j) {
      const { ev } = j,
        s = ev.s;
      j.him = j.car('hatano', ev.road, s + 58, -2.1, 0, 1);
      j.legs = [...ev.by, ev.dest];
      j.pace = 13;
      j.ease = 9;
    },
    step(j, dt) {
      const { view: v, him } = j,
        gap = him.gap;
      if (j.legs.length > 1 && isAt(him, j.legs[0], 26)) j.legs.shift();
      const last = j.legs.length === 1;
      // now and then he slows down for a look in the mirror
      if ((j.ease -= dt) <= 0) {
        j.slow = !j.slow;
        j.ease = j.slow ? 3 : 9 + random() * 6;
      }
      if (him.there) him.hold();
      else {
        him.go(j.legs[0], j.slow ? 8 : j.pace, dt);
        if (last && isAt(him, j.legs[0], 9)) him.there = true;
      }
      v.head = 'Hatano';
      v.time = j.t;
      if (him.hit.v > 0.8 && him.hit.by === 'player') j.worry.near = (j.worry.near || 0) + 1.6;
      him.hit.v = 0;
      const near = gap < 17 && j.t > 3 && !him.there,
        far = gap > 105 || (!him.sees && gap > 45);
      const seen = j.watch('near', near, dt, 4),
        lost = j.watch('far', far, dt, 7, 2.5);
      v.good = !near && !far;
      v.say = near
        ? 'Too close. He is watching his mirror'
        : far
          ? 'You are losing him'
          : him.there
            ? 'He is getting out. Stay back'
            : `${Math.round(gap / 5) * 5} m behind him. Good`;
      if (seen) return j.end(false, 'He knows he is being followed');
      if (lost) return j.end(false, 'You lost him');
      if (him.there && him.speed < 0.5) return j.end(true);
    },
  },

  // ---------- keep them off the limousine
  escort: {
    start(j) {
      const { ev } = j;
      j.goal = ev.dest;
      j.limo = j.car('regent', ev.road, ev.s + 30, -2.1, 0, 1);
      j.limo.friend = true;
      j.at = { road: ev.road, s: 0, lat: 0, v: 0, dir: 1 };
    },
    step(j, dt) {
      const { ev, view: v, limo, at } = j;
      at.road = limo.road;
      at.s = limo.s;
      at.lat = limo.lat;
      at.dir = limo.face;
      at.v = abs(limo.along());
      // she waits for you, but not for ever
      limo.go(ev.dest, limo.gap > 65 ? 8 : ROAD[limo.road].di === DOWN ? 15 : 21, dt);
      limo.out = false; // the old man paid for armour, and Kei for lessons
      limo.hurt = 0;
      const close = limo.away ? 0 : j.pack(at, limo, ev.chasers, dt, { quota: 6, first: 6, gap: 13 });
      let on = 0;
      for (const c of j.gang?.list || []) if (!c.gone && apart(c, limo) < 9.5) on++;
      v.head = 'The long car';
      v.time = j.t;
      if (isAt(limo, ev.dest)) return j.end(true);
      const stopped = j.watch('stopped', on > 0 && limo.speed < 1.8, dt, 9),
        alone = j.watch('alone', limo.gap > 170, dt, 10);
      const to = limo.left > 950 ? (limo.left / 1000).toFixed(1) + ' km' : Math.round(limo.left / 10) * 10 + ' m';
      v.say =
        j.worst === 'stopped'
          ? 'They are stopping it. Push them off'
          : j.worst === 'alone'
            ? 'You are leaving it alone'
            : close
              ? `${COUNT[min(close, 6)]} sedan${close > 1 ? 's' : ''} near it, ${to} to go`
              : `${ev.dest.name}, ${to}`;
      v.good = !close && !j.worst;
      if (stopped) return j.end(false, 'They stopped the long car');
      if (alone) return j.end(false, 'You left the long car alone');
    },
  },

  // ---------- make him pull over
  stop: {
    start(j) {
      const { ev } = j;
      j.him = j.car('shota', ev.road, ev.s + 75, -2.1, 0, 1);
      j.pushes = 0;
      j.need = 4;
      j.cool = 0;
      j.goalFor(j.him);
    },
    step(j, dt) {
      const { view: v, him, camp } = j;
      j.cool -= dt;
      const h = him.hit;
      if (h.v > 1.3 && j.cool <= 0 && (h.by === 'player' || h.by === 'ram' || (h.by === 'wall' && h.v > 5 && him.gap < 30))) {
        j.pushes++;
        j.cool = 2.5; // one push at a time: he gets away from you after each
        him.hurt = 0;
        camp.E.P.sfx?.('skill', 0.8);
        if (j.pushes < j.need) camp.E.pop(h.by === 'wall' ? 'He found the wall' : 'Good push', 'skill');
      }
      h.v = 0;
      if (him.out && j.pushes < j.need) him.out = false; // dented, not finished
      v.head = `Pushes ${min(j.pushes, j.need)} of ${j.need}`;
      v.time = j.t;
      if (j.pushes >= j.need) {
        him.hold();
        v.say = 'He is pulling over';
        v.good = true;
        if (him.speed < 0.6 || (j.stopping = (j.stopping || 0) + dt) > 4) return j.end(true);
        return;
      }
      if (!j.to || isAt(him, j.to, 45)) j.goalFor(him);
      // tired tyres and a tired boy: every push takes some speed out of him
      him.go(j.to, (ROAD[him.road].di === DOWN ? 25 : 30) * (1 - 0.13 * j.pushes), dt);
      const far = him.gap > 190 || (him.gap > 90 && !him.sees),
        lost = j.watch('far', far, dt, 11, 2);
      v.say = far ? 'He is getting away' : him.gap < 14 ? 'Lean on him' : `Shota, ${Math.round(him.gap / 5) * 5} m ahead`;
      if (lost) return j.end(false, 'He got away');
    },
  },

  // ---------- keep them busy
  decoy: {
    start(j) {
      j.fun = 0;
    },
    step(j, dt) {
      const { ev, view: v } = j;
      const close = j.pack(j.me, null, ev.chasers, dt, { quota: 99, first: 0.4, gap: 6 });
      const watched = j.nearest < 85;
      if (watched) j.fun += dt;
      v.head = 'Decoy';
      v.time = max(0, ev.hold - j.fun);
      if (j.fun >= ev.hold) return j.end(true);
      const bored = j.watch('bored', !watched && j.t > 9, dt, 14, 3);
      v.good = watched && close > 0;
      v.say = watched ? 'They are after you. Keep them close' : j.t < 9 ? 'Let them see you' : 'They are losing interest. Slow down';
      if (j.pinned(dt, 'They caught the decoy')) return;
      if (bored) return j.end(false, 'They lost interest in you');
    },
  },

  // ---------- against Kei, by any road
  duel: {
    start(j) {
      const { ev } = j;
      j.goal = ev.to;
      j.her = j.car('kei', ev.road, ev.s, -2.1, 0, 1);
      j.left = j.her.left = route({ road: ev.road, s: ev.s, dir: 1 }, ev.to)?.len || 0;
    },
    step(j, dt) {
      const { ev, view: v, her } = j,
        ahead = j.left - her.left; // metres she leads by
      her.go(ev.to, ahead > 0 ? max(17, 38 - ahead * 0.17) : 55, dt); // the further ahead, the longer she looks in the mirror
      v.head = 'Any road';
      v.time = j.t;
      v.place = ahead > 0 ? 2 : 1;
      v.of = 2;
      if (isAt(j.me, ev.to)) return j.end(true);
      if (isAt(her, ev.to)) return j.end(false, 'Kei was there first');
      const m = Math.round(abs(ahead) / 5) * 5;
      v.good = ahead < 0;
      if (her.out) v.say = `Kei is out of it, ${j.way} to go`;
      else v.say = `Kei ${m < 5 ? 'is beside you' : `${m} m ${ahead > 0 ? 'ahead' : 'behind'}`}, ${j.way} to go`;
    },
  },
};
/** Somewhere for a runaway to run to: a crossing a few streets off, away from whoever is behind him */
Job.prototype.goalFor = function (h) {
  let best = -1e9;
  for (const J of JUNCTIONS) {
    const q = J.roads[random() < 0.5 ? 0 : 1];
    if (q.road === h.road || (this.to && q.road === this.to.road && abs(q.s - this.to.s) < 5)) continue;
    const r = route({ road: h.road, s: h.s, dir: h.face }, q);
    if (!r || r.back || r.legs.some(l => ROAD[l.road].di !== DOWN)) continue;
    const c = -abs(r.len - 520) + random() * 260;
    if (c > best) {
      best = c;
      this.to = { road: q.road, s: q.s };
    }
  }
};
