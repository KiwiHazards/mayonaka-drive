// Night patrol: you drive a police car and stop one to four street racers before the time is up. An event of its own, on top of the frame that
// the jobs from the bar use (jobs.js): the racers are its Runners, real cars that find their own way through the city.
// Nobody has a health bar. A racer has nerve: a car close behind him, a knock, soft tyres, the helicopter's lamp and above all being boxed in
// wear it down, being left alone brings some of it back. As it goes he drives slower and worse, weaves and smokes, and in the end he pulls over.
// The police car is the same for everybody, only for the event, and nothing you do in it is noted in your own cars' books.
import { clamp } from './kit.js';
import { Job, Runner, fair } from './jobs.js';
import { ROAD, DOWN, JUNCTIONS, route } from './net.js';
import { TUN } from './road.js';
import { HULL } from './crash.js';
import { specOf, EVENTS } from './career.js';
import { trunk } from './toolbox.js';
import { UNITS, unitFor, tuned, ram, level } from './force.js';

const { abs, min, max, sin, random, PI } = Math,
  sg = x => (x < 0 ? -1 : 1);

const PATROLS = EVENTS.filter(e => e.type === 'patrol'),
  specFor = u => {
    const s = specOf(u.like, u.parts);
    return u.mass ? { ...s, mass: u.mass, power: (s.power * u.mass) / s.mass } : s;
  };
/** Those who run. Nobody you know: no rival of the story is ever arrested */
const RUNNERS = {
  momo: { name: 'the red Momo', car: 'momo', look: { paint: 1, wheels: 1, wing: 1, glow: 0 }, skill: 0.8 },
  tsubame: { name: 'the lemon Tsubame', car: 'tsubame', look: { paint: 6, wheels: 2, wing: 1, glow: 0 }, skill: 0.84 },
  kagero: { name: 'the blue Kagero', car: 'kagero', look: { paint: 2, wheels: 2, wing: 2, glow: 2 }, skill: 0.87 },
  suisei: { name: 'the gold Suisei', car: 'suisei', look: { paint: 4, wheels: 3, wing: 2, glow: 4 }, skill: 0.9 },
  gekko: { name: 'the dark Gekko', car: 'gekko', look: { paint: 7, wheels: 3, wing: 1, glow: 0 }, skill: 0.93 },
};
/** What wears nerve down, per second or at once, and what brings it back */
export const NERVE = {
  tail: 0.036, // on his bumper
  near: 0.012, // within 26 m
  beside: 0.02, // more, alongside
  boxed: 0.16, // hardly moving, with you there
  lamp: 0.03,
  knock: 0.04, // and this much more for each m/s
  perMs: 0.014,
  wall: 0.05,
  rest: 0.022,
  wedged: 0.12, // stuck somewhere, with you looking on
  fresh: 0.4, // of all that, in the first seconds and just after a friend was stopped
};
const CITY = 27, // m/s, how fast they dare go downtown
  FAR = 230, // metres: out of reach
  GONE = 27; // seconds out of reach, all of them, before they are away

/** The road ahead of him where two cars can stand across it: {s} or null */
function room(h) {
  const R = ROAD[h.road],
    d = h.face,
    down = R.di === DOWN;
  for (const far of down ? [85, 100, 70, 115, 130, 150, 170] : [140, 170, 200, 120, 230]) {
    const s = h.s + d * far;
    if (s < 30 || s > R.len - 30) continue;
    if (!R.path.open && (s < TUN + 40 || s > R.len - TUN - 40)) continue;
    if (down && R.cross.some(c => abs(c.s - s) < 27)) continue;
    return s;
  }
  return null;
}

const RULE = {
  start(j) {
    const { ev, camp } = j;
    j.patrol = true;
    const st = camp.career.state;
    j.unit = UNITS[unitFor(st, ev, PATROLS)]; // js/force.js: the event's own, or the one you chose in the police garage
    j.spec = tuned(specFor(j.unit), st);
    j.like = specFor(UNITS[ev.unit || 0]); // the runaways are made for the car the event comes with: a better one is yours to enjoy
    j.ram = ram(st) * (j.unit.knock || 1);
    j.bumper = level(st, 'bar');
    j.known = j.unit.id !== 'plain'; // nobody minds an unmarked car until it is on his bumper
    j.kit = [...trunk.kit];
    j.stopped = 0;
    j.view.say = ev.runners.length > 1 ? 'Stop them all' : 'Stop him'; // on the grid, before the first step
    j.grace = 0;
    j.fresh = 13; // seconds: they start in a bunch, one strip must not end it for all of them
    camp.tools.cool.block = 9; // not before they have got going
    j.quiet = 9; // seconds before the first of them uses something
    j.blocks = [];
    j.flash = 0;
    j.seat();
    camp.body.nitro = j.spec.nitro;
    ev.runners.forEach((r, i) => j.racer(r, i));
  },
  step(j, dt) {
    const { ev, view: v, camp } = j;
    let near = null,
      left = 0;
    if (!camp.police.wire.duty && camp.mode === 'run') camp.police.wire.patrol(ev.runners.length); // js/chase.js: tonight you hear your own side
    j.quiet -= dt;
    j.grace -= dt;
    j.fresh -= dt;
    for (const c of j.cars) {
      if (!c.on) continue;
      if (c.done) j.park(c, dt);
      else {
        j.run(c, dt);
        if (c.done) continue;
        left++;
        if (!near || c.gap < near.gap) near = c;
      }
    }
    j.clearBlocks(dt);
    j.near = near;
    v.head = ev.runners.length > 1 ? `Stopped ${j.stopped} of ${ev.runners.length}` : 'Night patrol';
    v.time = camp.time;
    if (!left) {
      v.say = 'All of them. Good work';
      v.good = true;
      if ((j.ending = (j.ending || 0) + dt) > 1.2) j.end(true);
      return;
    }
    if (camp.time > ev.times[2]) return j.end(false, 'Out of time');
    const far = near.gap > FAR || (near.gap > 140 && !near.sees);
    if (near.nerve <= 0.3 && !near.wired) {
      near.wired = true;
      camp.police.wire.tell('runner', 'slows', left);
    }
    const spot = near.tag > 0 || (camp.heli.on && camp.heli.lit && camp.heli.after !== 'player');
    if (j.watch('far', far && !spot && j.grace <= 0, dt, GONE, 3)) return j.end(false, left > 1 ? 'They got away' : 'He got away');
    v.good = near.gap < 16;
    const m = Math.round(near.gap / 5) * 5;
    v.say = far
      ? j.grace > 0
        ? `Next one, ${m} m`
        : left > 1
          ? 'You are losing them'
          : 'You are losing him'
      : near.gap > 26
        ? `${near.who.name.replace(/^t/, 'T')}, ${m} m`
        : near.nerve > 0.66
          ? 'Stay on his bumper'
          : near.nerve > 0.3
            ? 'He is getting nervous'
            : 'He is about to stop';
  },
};

export class Patrol extends Job {
  constructor(camp, ev) {
    super(camp, ev, RULE);
  }
  /** The police car, in place of your own */
  seat() {
    const { camp, unit } = this,
      b = camp.body,
      v = b.u;
    camp.E.squadHero?.(unit.kind, unit.seat, this.bumper);
    const [length, width, off = 0] = HULL[unit.hull];
    b.set(this.spec, width, length);
    b.off = off;
    b.u = v;
  }
  racer(id, i) {
    const { camp, ev } = this,
      who = RUNNERS[id],
      list = ((camp.jobCars ||= {})['patrol-' + id] ||= []),
      own = specOf(who.car, { engine: 1, tyres: 1, brakes: 1 }),
      spec = fair(own, this.like),
      o = camp.poolCar(who.car);
    o.setLook(who.look);
    o.setParts({});
    // the driver stays, the car may be another one from the pool
    let c = list[0];
    if (!c) list.push((c = new Runner(camp, o, HULL[who.car], spec)));
    c.o = o;
    c.fxs.m = o.group.matrixWorld;
    c.fxs.specs = o.specs;
    c.set(spec);
    Object.assign(c, {
      who,
      name: who.name,
      base: min(1, who.skill + 0.02 * (ev.chapter - 2)),
      nerve: 1,
      done: false,
      rested: 0,
      hidden: 0,
      jam: 0,
      tag: 0, // seconds your tracker is on him
      cool: {},
      shock: 0,
      wave: random() * 6,
      slow: 0,
      bump: 0,
      smokeT: 0,
      flee: null,
      homing: false,
      tools: ev.tools?.[i] || [],
      wired: false, // the radio has said that he is slowing
      last: c.last || { road: '', s: 0, lat: 0, name: who.name },
    });
    c.skill = c.base;
    c.friend = false;
    c.hold();
    c.join(ev.road, ev.s + 58 + i * 13, i % 2 ? -5.4 : -2.1, 0, 1);
    c.unlit = !!ev.dark;
    this.cars.push(c);
  }
  /** One racer for one step: how he feels, where he goes, what he throws */
  run(c, dt) {
    const { camp } = this,
      down = ROAD[c.road].di === DOWN,
      N = NERVE,
      gap = c.gap,
      heli = camp.heli.on && camp.heli.lit && camp.heli.after === c;
    let d = 0;
    if (gap < 12) d += N.tail;
    else if (gap < 26 && c.sees) d += N.near;
    if (gap < 6.5) d += N.beside;
    if (gap < 9.5 && c.speed < 3.5 && this.t > 5) d += N.boxed;
    if (heli) d += N.lamp;
    if (c.slow > 3 && gap < 60 && this.t > 5) d += N.wedged;
    c.bump -= dt;
    const h = c.hit;
    if (!this.known && (gap < 11 || (h.v > 1.2 && h.by === 'player'))) this.known = true;
    if (h.v > 1.2 && c.bump <= 0 && (h.by === 'player' || h.by === 'ram')) {
      c.shock += (N.knock + N.perMs * min(h.v, 9)) * this.ram;
      c.bump = 1.4;
      if (h.v > 3) camp.E.P.sfx?.('skill', 0.6);
    } else if (h.v > 5 && h.by === 'wall' && gap < 60 && c.bump <= 0) {
      c.shock += N.wall;
      c.bump = 1.4;
    }
    h.v = 0;
    c.hurt = 0;
    c.out = false; // dented, not finished: he stops when his nerve does
    const calmer = this.fresh > 0 ? N.fresh : 1;
    if (c.shock > 0) {
      c.nerve -= c.shock * calmer;
      c.shock = 0;
    }
    if (d > 0) c.nerve -= d * calmer * dt;
    else if (gap > 60 && !c.sees) c.nerve = min(1, c.nerve + N.rest * dt);
    if (c.nerve <= 0 && !c.done) return this.give(c);
    const n = clamp(c.nerve, 0, 1);
    // left alone he slows down and looks about; hunted he goes as fast as he still dares
    const calm = gap > 130 && !c.sees ? 0.55 : gap > 80 ? 0.86 : 1;
    c.skill = c.base - 0.2 * (1 - n);
    const top = (down ? CITY : 44) * (0.74 + 0.26 * n) * (0.92 + 0.1 * c.base) * calm * (this.known ? 1 : 0.84);
    if (!c.flee || (c.road === c.flee.road && abs(c.s - c.flee.s) < 48) || (c.homing && gap < 110) || (!c.homing && gap > 260 && down))
      this.away(c);
    // wedged across the road somewhere out of sight: straight in its lane again
    c.slow = c.speed < 2.5 ? c.slow + dt : max(0, c.slow - dt * 2);
    if (c.slow > 1.6 && c.back <= 0 && c.slow % 3 < 1.7 && c.slow % 3 > 1.6) c.back = 1.3; // somebody in front: back out and go round
    if (c.slow > 4 && gap > (c.sees ? 90 : 25)) {
      const { base, nerve } = c;
      c.join(c.road, c.s, -2.1 * c.face, 6, c.face);
      Object.assign(c, { base, nerve, slow: 0, unlit: !!this.ev.dark });
    }
    c.go(c.flee, top, dt);
    // nerves in the hands: he wanders across his lane, and the engine is not happy either
    if (n < 0.6 && c.speed > 8) c.r += sin(this.t * 2.3 + c.wave) * (0.6 - n) * 1.5 * dt;
    if (n < 0.45 && gap < 120 && (c.smokeT -= dt) <= 0) {
      c.smokeT = 0.25 + 0.6 * n;
      camp.E.fx.steam?.(c.cs.x + sin(c.cs.h) * 1.7, 0.9, c.cs.z - Math.cos(c.cs.h) * 1.7);
    }
    if (c.jam > 0) c.jam -= dt;
    if (c.tag > 0) c.tag -= dt;
    if (c.hidden > 0) c.hidden -= dt;
    for (const k in c.cool) if (c.cool[k] > 0) c.cool[k] -= dt;
    if (this.known && this.quiet <= 0 && c.tools.length && c.speed > 7) this.throwOne(c);
    // in a blackout he drives without lamps: you know where he was, not where he is
    if (!c.unlit || gap < 30 || heli || (c.sees && (gap < 55 || c.brake)) || this.t < 6) c.mark_ = 0;
    else c.mark_ = (c.mark_ || 0) + dt;
    if (!c.mark_ || c.mark_ > 6) {
      // and every few seconds somebody rings in
      c.mark_ = c.mark_ ? 0.001 : 0;
      Object.assign(c.last, { road: c.road, s: c.s, lat: c.lat });
    }
  }
  /** Somewhere else in the city, not back towards you */
  away(c) {
    if (ROAD[c.road].di === DOWN) {
      // far from you he comes back for a look at what became of the others; near you he takes the corner that leads away
      const back = c.gap > 170,
        at = { road: c.road, s: c.s, dir: c.face },
        me = this.camp.path.pos(this.camp.body.s, this.camp.body.lat);
      let best = -1e9,
        to = null;
      for (const J of JUNCTIONS) {
        const q = J.roads[random() < 0.5 ? 0 : 1];
        if (q.road === c.road || (c.flee && q.road === c.flee.road && abs(q.s - c.flee.s) < 5)) continue;
        const r = route(at, q);
        if (!r || r.back || r.legs.some(l => ROAD[l.road].di !== DOWN)) continue;
        const p = ROAD[q.road].path.pos(q.s, 0),
          d = Math.hypot(p.x - me.x, p.z - me.z),
          v = random() * 200 - (back ? abs(d - 150) + r.len * 0.3 : abs(r.len - 480) - min(d, 300) * 0.5);
        if (v > best) {
          best = v;
          to = q;
        }
      }
      if (to) c.flee = { road: to.road, s: to.s };
      c.homing = back;
      return;
    }
    const R = ROAD[c.road];
    c.flee = { road: c.road, s: c.face > 0 ? R.len - 60 : 60 };
  }
  /** The tools a racer carries, when they help him */
  throwOne(c) {
    const T = this.camp.tools,
      behind = c.gap < 60,
      ok = n => c.tools.includes(n) && !(c.cool[n] > 0);
    let did = false;
    if (ok('pulse') && c.gap < 20 && c.nerve < 0.75) did = T.use('pulse', c);
    else if (ok('decoy') && c.gap > 24 && c.gap < 90 && c.nerve < 0.9) did = T.use('decoy', c);
    else if (ok('jammer') && c.gap > 34 && c.gap < 150) did = T.use('jammer', c);
    else if (!behind) return;
    this.quiet = did ? 11 + random() * 6 : 0.5;
  }
  /** He has had enough */
  give(c) {
    const { camp } = this;
    c.done = true;
    c.nerve = 0;
    c.unlit = false;
    c.signal = -1;
    this.stopped++;
    this.quiet = max(this.quiet, 6);
    this.worry.far = 0;
    this.fresh = max(this.fresh, 7);
    this.grace = 20; // time to find the next one
    if (camp.heli.after === c) camp.heli.going = true;
    camp.E.P.sfx?.('bank');
    camp.E.pop(`${c.who.name.replace(/^t/, 'T')} pulls over`, 'cash');
    camp.police.wire.tell('runner', 'stops', this.ev.runners.length - this.stopped);
  }
  /** Out of the way to the kerb, and stand there with the indicator going */
  park(c, dt) {
    const o = c.order,
      p = (c.kerb ||= { road: '', s: 0, lat: 0, v: 0, dir: 1 }),
      d = c.face,
      cross = ROAD[c.road].di === DOWN && ROAD[c.road].cross.some(x => abs(x.s - c.s) < 20);
    c.rested += dt;
    c.hit.v = 0;
    c.out = false;
    p.road = c.road;
    p.s = c.s + d * 40;
    p.lat = -6.5 * d;
    p.dir = d;
    o.t = p;
    o.push = 0;
    o.top = max(cross ? 7 : 4, 16 - c.rested * 5);
    o.mode = !cross && c.rested > 2.6 && (c.lat * d < -4.6 || c.rested > 6) ? 'hold' : 'go';
  }
  /** Two patrol cars across his road, with a gap for a careful driver */
  block(h, time) {
    const { camp } = this,
      s = room(h);
    if (s === null || h.away) return false;
    if (camp.E.traffic.some(t => t.on && (ROAD[h.road].di !== DOWN || t.road === h.road) && abs(t.s - s) < 7)) return false;
    const P = camp.police,
      a = P.unit(0);
    if (!a) return false;
    a.busy = true;
    const b = P.unit(0);
    a.busy = false;
    if (!b) return false;
    const d = h.face,
      gap = [-5.2, 0, 5.2][(random() * 3) | 0],
      lats = gap ? [-sg(gap) * 0.1, -sg(gap) * 5.2] : [-5.35, 5.35];
    [a, b].forEach((u, i) => {
      P.sendOut(u, h.road, s + d * 2 * i, lats[i], 0, 1);
      u.still = true;
      u.h.order.mode = 'hold';
      u.h.psi = (PI / 2 - 0.12) * (i ? -1 : 1);
      u.h.locate();
      u.h.pose(0);
    });
    this.blocks.push({ cars: [a, b], s, road: h.road, t: time, him: h });
    return true;
  }
  clearBlocks(dt) {
    const P = this.camp.police;
    for (let i = this.blocks.length - 1; i >= 0; i--) {
      const k = this.blocks[i];
      if (!k.met && k.him.on && k.him.road === k.road && abs(k.him.s - k.s) < 13) {
        k.met = true;
        k.him.shock += 0.08;
      }
      k.t -= dt;
      if (k.t > 0 || k.cars.some(u => u.h.on && u.h.gap < 45 && k.t > -12)) continue;
      for (const u of k.cars) P.dismiss(u);
      this.blocks.splice(i, 1);
    }
  }
  /** What the map knows of them */
  hud() {
    const m = this.marks,
      f = this.camp.tools.fake;
    m.length = 0;
    for (const c of this.cars) {
      if (!c.on || c.done) continue;
      const tagged = c.tag > 0,
        quiet = !tagged && ((c.jam > 0 && c.gap > 45) || c.hidden > 0);
      if (!quiet) m.push(c.unlit && !tagged ? c.last : c);
    }
    if (f.on && f.by !== 'player') m.push(f);
    for (const k of this.blocks)
      for (const u of k.cars) if (u.h.on) m.push(Object.assign((u.pin ||= { police: true }), { road: u.h.road, s: u.h.s, lat: u.h.lat }));
    this.view.marks = m;
    return this.view;
  }
  /** -1 to 1: which half of your own roof bar is lit. The same slow swell as on the others (police.js) */
  get bar() {
    const g = this.camp.police.gentle,
      w = sin(this.camp.E.S.t * 2 * PI * (g ? 0.3 : 0.95));
    return this.over || this.camp.mode !== 'run' ? 0 : sg(w) * (g ? 0.45 + 0.15 * abs(w) : 0.18 + 0.82 * abs(w));
  }
  sound(live) {
    const q = (this.horn ||= { on: false, vol: 0.34, pan: 0, pitch: 1 });
    q.kind = this.unit.kind === 1 || this.unit.kind === 2 ? 1 : 0; // in the quick ones you hear their own siren
    q.on = !!live && !this.over && this.camp.mode === 'run';
    if (q.on || this.heard) this.camp.E.P.siren?.(q);
    this.heard = q.on;
  }
  /** Lost: they drive on */
  end(won, why) {
    if (won) return super.end(won, why);
    if (why !== 'Out of time') this.camp.police.wire.tell('runner', 'away', this.ev.runners.length - this.stopped);
    this.over = true;
    this.view.bar = null;
    this.camp.end(won, why);
  }
  stop() {
    super.stop();
    this.camp.police.wire.finish('end');
    this.camp.E.P.siren?.({ on: false, vol: 0, pan: 0, pitch: 1 });
    for (const u of this.camp.police.units) this.camp.police.dismiss(u);
    this.blocks.length = 0;
  }
}
