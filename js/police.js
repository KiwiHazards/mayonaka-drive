// The police in free roam: now and then a speed check at the kerb, a patrol car on its round or an unmarked saloon, and a chase only when one of them has seen you do something. A chase has five levels of heat: the longer it lasts and the more you hit, the more of them come. Also the "Shake them" events.
// The cars themselves are Chasers (pursuit.js); this file decides who comes, what they are told to do, and when it is over.
import { clamp } from './kit.js';
import { Chaser, aimAt, sight } from './pursuit.js';
import { HULL, hull } from './crash.js';
import { SQUAD_SPECS } from './squad.js';
import { specOf } from './career.js';
import { today } from './nightly.js';
import { loud } from './stash.js';
import { ROAD, DOWN, town } from './net.js';
import { TUN } from './road.js';
import { SITES } from './ramps.js';
import { spawn as citySpawn, clearView } from './city.js';
import { createWire } from './chase.js';
import { Tactics, HEAVY, BIKE } from './tactics.js';
import { SEARCH, WAIT } from './hideouts.js';
import { pay as byRules } from './rules.js';

const { abs, min, max, sin, cos, PI, hypot, random } = Math,
  sg = x => (x < 0 ? -1 : 1);
/** What the signs say, and from what speed an officer minds, km/h: [Roppongi, Shinjuku, Tokyo Bay, downtown] */
export const LIMITS = [
  [60, 112],
  [80, 138],
  [100, 155],
  [50, 96],
];
/** For each level of heat: cars, points that lead to it, seconds out of sight to get away, the risk they take (m/s downtown, on the ring), fine, and what
 *  getting away pays */
export const HEAT = [
  null,
  { cars: 1, from: 0, lose: 4, top: [20, 39], fine: 20000, cash: 15000, fans: 25 },
  { cars: 2, from: 40, lose: 5, top: [23, 43], fine: 50000, cash: 35000, fans: 60 },
  { cars: 3, from: 95, lose: 7, top: [27, 56], fine: 90000, cash: 70000, fans: 120 },
  { cars: 4, from: 170, lose: 9, top: [32, 90], fine: 150000, cash: 130000, fans: 220 },
  { cars: 6, from: 260, lose: 11, top: [34, 95], fine: 220000, cash: 240000, fans: 400 },
];
/** How often somebody in uniform is about in free roam, in seconds of quiet road */
export const BEAT = {
  first: 45, // after a new place, an event, the title
  gap: [60, 70], // between two of them, and up to so much more
  won: 200, // after a chase you got away from
  lost: 260, // after one that cost you a fine
  warned: 120, // after a word at the roadside
  call: 80, // so much sooner when somebody rings the police about you
};
/** Who is on the road tonight, out of 1: a speed check at the kerb, a car on its round, and the rest unmarked (expressways only) */
const ROUND = { camp: 0.5, cruise: 0.35 };
const CHECKED = 95, // metres: how far a speed check or a patrol car sees a car that is too fast
  CRASH = 6, // m/s: running into somebody harder than this in front of an officer. A scrape he lets go
  BEHIND = 48; // and how far in its mirrors
// free roam: how many cars at each heat, how many of them are the quick ones, and how many Pursuit Specials. The "Shake them" events keep the
// numbers above, and end at heat 4
const PACK = [0, 2, 3, 4, 5, 6],
  SWIFT = [0, 0, 0, 1, 2, 2],
  SPECIAL = [0, 0, 0, 0, 1, 2],
  TOP = 5;
const SHARE = 0.04, // a fine is never more than this part of your money
  WARN = 6, // seconds to slow down
  WRECK = 4, // seconds off the clock for a police car put out of a "Shake them"
  OUT_LIT = 0.7; // the lamps of a car that has had enough
// where each car wants to be beside you: on your tail, alongside, in front. [ahead, right, push], one row for each heat
export const KERB = 6.7, // from the middle of the road to a car standing at its edge
  HELD = 3; // seconds boxed in or stopped before it is over
export const PLACES = [
  null,
  [[-8, 0, 0]],
  [
    [-6.5, 0, 0.5],
    [0.5, 2.5, 0],
  ],
  [
    [-4.4, 0, 3],
    [1, -2, 1],
    [10, 0, 0],
  ],
  [
    [-3.8, 0, 4],
    [1.2, 1.7, 2],
    [10, 0, 0],
    [1.2, -1.7, 2],
  ],
  [
    [-3.8, 0, 4],
    [1.2, 1.7, 2.5],
    [10, 0, 0],
    [1.2, -1.7, 2.5],
    [-9, 1.8, 0],
    [-9, -1.8, 0],
  ],
];
export const BOX = [
  [-5.6, 0],
  [5.8, 0],
  [0.4, 2.3],
  [0.4, -2.3],
];

/** What is said when one of the odd two is out */
const OUT = { [HEAVY]: 'Heavy unit out', [BIKE]: 'White bike out of it' };
/** The six of squad.js: 0 patrol car, 1 interceptor, 2 pursuit special, 3 unmarked, 4 heavy unit, 5 white bike (these two: js/tactics.js). like, parts: the car of the garage it drives like; power, grip,
 *  top: against that; skill: of its driver, and how much of that is luck; most: how many are ever built; more: m/s it dares over the others;
 *  mass: its own, when it is far from that car's; is: what kind of thing it is (js/pursuit.js); far: how far it sees downtown; most speed there */
export const FORCE = [
  { like: 'royale', parts: { tyres: 1 }, power: 0.94, grip: 0.94, top: 0.96, skill: [0.76, 0.12], most: 5, more: 0 },
  { like: 'suisei', parts: { power: 1, tyres: 1, brakes: 1 }, power: 1, grip: 0.98, top: 1, skill: [0.94, 0], most: 3, more: 6 },
  { like: 'gekko', parts: { engine: 1, tyres: 1, brakes: 1 }, power: 1.06, grip: 1.01, top: 1.03, skill: [0.97, 0], most: 2, more: 10 },
  { like: 'suisei', parts: { tyres: 1 }, power: 0.98, grip: 0.96, top: 0.98, skill: [0.88, 0.04], most: 1, more: 3 },
  { like: 'royale', parts: {}, power: 0.8, grip: 0.86, top: 0.8, skill: [0.9, 0], most: 1, more: 0, mass: 2350, is: { tough: 0.3 } },
  {
    like: 'suisei',
    parts: { tyres: 1 },
    power: 1.05,
    grip: 0.98,
    top: 0.85,
    skill: [0.96, 0],
    most: 1,
    more: 0,
    mass: 330,
    is: { slim: true, frail: true, margin: 0.2 },
  },
];
const EYES = 160, // metres the rider sees downtown, against 115 from a car
  BIKE_TOP = 24, // m/s: quick between the cars, left behind on any straight
  BIKE_BACK = 14; // metres it stays behind you

export class Police {
  constructor(camp) {
    this.camp = camp;
    this.wire = createWire(); // what happens in a chase, told as plain events: js/chase.js
    this.enabled = true;
    this.gentle = false; // prefers-reduced-motion
    this.units = [];
    this.lamp = { x: 0, y: 1.6, z: 0, r: 17, c: [0, 0, 0], down: 0 };
    this.T = {};
    this.ghost = {};
    this.tactics = new Tactics(this);
    this.state = 'calm'; // calm, warn, chase, off (an event's own ending)
    this.heat = 0;
    this.wait = BEAT.first;
    this.reset();
  }
  reset() {
    Object.assign(this, {
      state: 'calm',
      heat: 0,
      points: 0,
      age: 0,
      unseen: 0,
      slow: 0,
      call: 0,
      over: 0,
      wrong: 0,
      crimes: 0, // hard knocks nobody in uniform has seen
      since: 0,
      unlit: 0,
      hid: false, // hiding with your lamps off in a blackout
      look: 0,
      ghostT: 0,
      blockT: 0,
      bang: 0,
      known: 0,
      beat: '', // what the patrol about is doing: camp, cruise, plain
      wave: 0, // which group this is, in a "Shake them" event
      rest: 0, // before the next one
      met: true, // it has seen you
    });
    this.block = null;
    this.patrol = null;
    this.why = '';
    this.camp.hitCar = 0;
    this.tactics.reset();
  }
  /** Everything off the road at once: new place, title, event start */
  clear() {
    for (const u of this.units) this.dismiss(u);
    this.camp.tools?.reset();
    this.camp.heli?.clear();
    if (this.state !== 'calm') this.camp.E.P.intensity?.(0.6);
    this.wire.finish('end');
    this.reset();
    this.wait = max(this.wait, BEAT.first);
  }
  set on(v) {
    this.enabled = v;
    if (!v && !this.camp.ev) this.clear();
  }
  get on() {
    return this.enabled;
  }
  /** A chase is running: no shops, no events */
  get busy() {
    return this.state === 'chase';
  }
  /** Patrols are about: free roam, after the first two events, not during the lessons or a battle, and not on the mountain pass */
  get due() {
    const { camp } = this;
    return (
      this.enabled &&
      town(camp.E.S.di) <= DOWN &&
      camp.mode === 'roam' &&
      !camp.battle.on &&
      !camp.gig?.on && // nobody is sent while a house night is played
      !camp.E.lesson?.() &&
      Object.keys(camp.career.state.done).length >= 2
    );
  }

  // ---------- cars ----------
  unit(kind) {
    let u = this.units.find(x => x.kind === kind && !x.busy);
    if (u) return u;
    if (this.units.filter(x => x.kind === kind).length >= FORCE[kind].most) return null;
    const { E } = this.camp,
      ty = E.squad()[kind],
      car = ty.make();
    E.setLayer(car.group, 1);
    E.scene.add(car.group);
    car.group.visible = false;
    u = { kind, ty, busy: false, lit: 0, siren: 0, glow: 0, phase: this.units.length * 1.7, role: 0, t: null, h: null };
    // both the traffic and the hunting driver draw it through this, so its bar works for either
    u.o = {
      group: car.group,
      fine: car.fine, // for js/dents.js
      specs: SQUAD_SPECS[ty.name],
      update: p => {
        p.siren = u.siren;
        p.flash = u.flash ?? 1;
        if (u.t.on && u.t.parked) p.brake = 0; // standing there with the engine off
        car.update(p);
      },
    };
    u.t = { ty, o: u.o, on: false, s: 0, lat: 0, v: 0, dir: 1, len: ty.length };
    u.h = new Chaser(this.camp, u.o, HULL[ty.name], this.spec(kind));
    u.h.eyes = h => this.camp.blackout.eyes(h);
    Object.assign(u.h, FORCE[kind].is);
    this.units.push(u);
    return u;
  }
  /** Quick for what they are, and a little quicker when you are. Hidden parts are not counted: that is what they are for */
  spec(kind) {
    const st = this.camp.career.state,
      me = specOf(st.current || 'tsubame', st.cars[st.current]?.parts),
      F = FORCE[kind],
      own = specOf(F.like, F.parts),
      mix = (a, b) => a ** 0.5 * b ** 0.5,
      spec = { ...own };
    if (F.mass) spec.mass = F.mass;
    spec.power = mix(me.power / me.mass, own.power / own.mass) * spec.mass * F.power;
    spec.grip = mix(me.grip, own.grip) * F.grip;
    spec.brake = mix(me.brake, own.brake);
    const top = (mix(me.gears.at(-1), own.gears.at(-1)) / own.gears.at(-1)) * F.top;
    spec.gears = own.gears.map(g => g * top);
    return spec;
  }
  /** Take a car off the road */
  dismiss(u) {
    u.busy = false;
    u.fooled = 0;
    u.duty = '';
    u.lit = u.siren = 0;
    u.h.leave();
    this.park(u);
    u.o.group.visible = false;
  }
  /** It is no longer part of the traffic */
  park(u) {
    const list = this.camp.E.traffic,
      i = list.indexOf(u.t);
    if (i >= 0) list.splice(i, 1);
    u.t.on = false;
    u.t.cs = undefined;
  }
  /** Out of the traffic and under its own command, on the same spot */
  wake(u) {
    const t = u.t,
      road = town(this.camp.E.S.di) === DOWN ? t.road : this.camp.road,
      at = [road, t.s, t.lat, abs(t.v), t.dir];
    this.park(u);
    this.sendOut(u, ...at);
    return u;
  }
  sendOut(u, road, s, lat, v, dir) {
    const h = u.h;
    u.busy = true;
    u.lit = 1;
    u.still = false;
    u.duty = '';
    u.felt = 0;
    h.set(this.spec(u.kind));
    const [least, luck] = FORCE[u.kind].skill;
    h.skill = least + (luck && luck * random());
    if (this.camp.ev?.waves && this.wave > 1) h.skill = min(1, h.skill + 0.06); // the later groups are the better drivers
    Object.assign(h.order, { mode: 'chase', t: this.T, ds: -9, dl: 0, push: 0, top: 90 });
    h.join(road, s, lat, v, dir);
  }
  /** Back to being traffic, lamps off, when it is lined up with a lane; otherwise it rolls on until it is */
  goHome(u, dt) {
    const { camp } = this,
      h = u.h,
      down = town(camp.E.S.di) === DOWN;
    u.lit = max(0, u.lit - dt * 1.5);
    if (h.out || h.spun > 0) {
      if (h.out) u.lit = OUT_LIT;
      h.order.mode = 'hold';
      if (h.gap > 130 || (h.gap > 60 && !h.sees)) this.dismiss(u);
      return;
    }
    const d = h.face;
    Object.assign(this.away, { road: h.road, s: h.s + d * 60, dir: d, v: 12 });
    Object.assign(h.order, { mode: 'go', t: (u.path ||= {}), top: 13 });
    Object.assign(u.path, this.away);
    if (h.gap > 240 || h.lost) return this.dismiss(u);
    if (ROAD[h.road].ramp) return; // off the slip road first
    if (
      abs(sin(h.psi)) < 0.06 &&
      h.speed > 7 &&
      h.lat * d < -1 &&
      h.lat * d > -6 &&
      !(down && ROAD[h.road].cross.some(c => abs(c.s - h.s) < 34))
    ) {
      const lane = (abs(h.lat) > 3.75 ? -5.4 : -2.1) * d,
        t = u.t;
      if (camp.E.traffic.some(o => o.on && (!down || o.road === h.road) && abs(o.lat - lane) < 1.6 && abs(o.s - h.s) < 12)) return;
      const at = { road: h.road, s: h.s, lat: h.lat, v: h.speed * d };
      h.leave();
      this.enlist(u, at.road, at.s, at.lat, lane, d, 11);
      t.v = at.v;
      u.path = null;
    }
  }
  away = {};
  /** Put it into the traffic of js/campaign.js or js/city.js, which then drives it */
  enlist(u, road, s, lat, lane, dir, own) {
    const t = u.t;
    Object.assign(t, hull(t), {
      on: true,
      road,
      s,
      lat,
      lane,
      dir,
      own,
      v: own * dir,
      vl: 0,
      brake: 0,
      mass: FORCE[u.kind].mass || 1420,
      yaw: 0,
      stun: 0,
      spin: 0,
      side: 0,
      mad: 0,
    });
    t.parked = false;
    u.lit = 0;
    t.cs = undefined;
    t.o.group.visible = true;
    u.busy = true;
    if (!this.camp.E.traffic.includes(t)) this.camp.E.traffic.push(t);
  }

  // ---------- one step ----------
  step(dt) {
    const { camp } = this;
    if (town(camp.E.S.di) > DOWN && !camp.hot) for (const u of this.units) if (u.busy) this.dismiss(u); // none on the mountain, not even on the way home, but in js/passchase.js
    if (camp.job?.patrol) {
      // you are the police tonight: these are your colleagues, and js/patrol.js tells them what to do
      this.time = (this.time || 0) + dt;
      this.wire.tell('tick', dt, camp.body.speed * 3.6);
      if (camp.hot) return camp.hot.step(dt); // and here they have a race to stop with you: js/patrolrace.js
      return this.lamps(dt);
    }
    if (camp.hot) return camp.hot.step(dt); // a race they have joined: js/hotrace.js tells them what to do
    if (this.state === 'calm' && !this.units.some(u => u.busy)) {
      // nobody about: next to nothing to do
      if (!this.due) return;
      this.reported(dt);
      if ((this.wait -= dt * camp.house.law[2]) > 0) return;
      this.wait = 1.5; // no room just here: try again in a moment
      this.sendPatrol();
      return;
    }
    // back in the traffic, and the traffic has left it behind
    for (const u of this.units) if (u.busy && !u.h.on && !u.t.on && u !== this.patrol) this.dismiss(u);
    aimAt(camp, this.T);
    this.time = (this.time || 0) + dt;
    this.dt = dt;
    if (this.state === 'calm') this.watch(dt);
    else if (this.state === 'warn') this.warning(dt);
    else if (this.state === 'chase') this.chase(dt);
    if (this.state === 'calm' || this.state === 'off') for (const u of this.units) if (u.busy && u.h.on) this.goHome(u, dt);
    this.lamps(dt);
    camp.hitCar = 0;
  }
  lamps(dt) {
    // each side of a bar swells and fades about once a second, far below anything that could be called a strobe
    const f = this.gentle ? 0.3 : 0.95;
    let best = 1e9;
    this.lamp.on = false;
    this.first = null;
    for (const u of this.units) {
      if (!u.busy) continue;
      u.glow += (u.lit - u.glow) * min(1, dt * 5);
      const w = sin(this.time * 2 * PI * f + u.phase);
      u.siren = u.glow < 0.02 ? 0 : sg(w) * u.glow * (this.gentle ? 0.45 + 0.15 * abs(w) : 0.18 + 0.82 * abs(w));
      if (u.h.out && u.siren < 0) u.siren = 0; // put out: one half of its bar is dark, the other still turns
      // waiting at the kerb it is dark: nobody parks a speed check with its headlamps on
      const wait = u === this.patrol && u.t.on && u.t.parked;
      u.flash = wait ? 0.06 : u.glow > 0.5 && !this.gentle ? 1 + 0.45 * sin(this.time * 2 * PI * 1.4 + u.phase) : 1;
      const h = u.h;
      if (h.on && u.glow > 0.05 && h.gap < best) {
        best = h.gap;
        this.first = u;
        const k = abs(u.siren) * clamp((90 - h.gap) / 30, 0, 1),
          l = this.lamp;
        l.on = k > 0;
        l.x = h.cs.x + cos(h.cs.h) * sg(u.siren) * 0.5;
        l.z = h.cs.z + sin(h.cs.h) * sg(u.siren) * 0.5;
        l.c[0] = 3 * k;
        l.c[1] = 0.12 * k;
        l.c[2] = 0.1 * k;
      }
    }
  }

  /** Three cars run into within half a minute: somebody rings the police, and the next patrol is out sooner. It still has to see you do something */
  reported(dt) {
    const { camp } = this;
    this.since += dt;
    if (this.since > 30) this.crimes = 0;
    const hit = camp.hitCar > 3.2 && (this.crimes === 0 || this.since > 0.8);
    camp.hitCar = 0;
    if (!hit) return;
    this.crimes++;
    this.since = 0;
    if (this.crimes < 3) return;
    this.crimes = 0;
    if (this.wait > 8) {
      this.wait = max(8, this.wait - BEAT.call);
      camp.E.P.sfx?.('radio', 0.35);
      camp.E.pop('Someone called the police. They will come and look', 'warn');
    }
  }

  // ---------- patrol ----------
  fitted(id) {
    return this.camp.career.mods().includes(id);
  }
  sendPatrol() {
    const { camp } = this,
      { S, traffic } = camp.E,
      b = camp.body,
      dice = random(),
      down = town(S.di) === DOWN,
      fast = !down && camp.E.defs[S.di].kind !== 'street';
    let beat = dice < ROUND.camp ? 'camp' : dice < ROUND.camp + ROUND.cruise || !fast ? 'cruise' : 'plain';
    if (camp.ramps.on) return;
    const u = this.unit(beat === 'plain' ? 3 : 0);
    if (!u) return;
    if (down) {
      const t = u.t;
      this.enlist(u, 'chuo', 0, 0, -5.4, 1, 11);
      t.on = false;
      if (!citySpawn(t, camp, traffic)) return this.dismiss(u);
      if (beat === 'camp') {
        // in at the kerb where he is, well clear of the crossings, with nobody just behind him
        const lat = -KERB * t.dir;
        if (
          ROAD[t.road].cross.some(c => abs(c.s - t.s) < 42) ||
          traffic.some(o => o !== t && o.on && o.road === t.road && abs(o.lat - lat) < 3 && abs(o.s - t.s) < 24)
        )
          beat = 'cruise';
        else {
          Object.assign(t, { own: 0, v: 0, lane: lat, lat, parked: true });
          t.cs = undefined; // js/city.js takes it from where it stands
        }
      }
    } else {
      const face = cos(b.psi) < 0 ? -1 : 1,
        s = b.s + face * (300 + random() * 110),
        L = ROAD[camp.road].len;
      if (s < TUN + 40 || s > L - TUN - 40) return;
      const parked = beat === 'camp',
        dir = parked || beat === 'plain' ? face : random() < 0.65 ? face : -face,
        lane = parked ? -KERB * dir : -5.4 * dir;
      if (traffic.some(o => o.on && abs(o.s - s) < 22 && abs(o.lat - lane) < 1.8)) return;
      if (parked && !this.room(s)) return;
      this.enlist(u, camp.road, s, lane, lane, dir, parked ? 0 : beat === 'plain' ? 19 : 11.5);
      u.t.parked = parked;
    }
    this.beat = beat;
    this.patrol = u;
    this.over = this.wrong = this.known = 0;
    if (this.fitted('scanner')) {
      camp.E.P.sfx?.('radio', 0.35);
      camp.E.pop('Scanner: a patrol is about', 'skill');
    }
  }
  /** Nothing else at the kerb there: the mouth of a slip road, or somebody just off one */
  room(s) {
    return (
      !SITES.some(x => x.ring === this.camp.road && s > x.at - 130 && s < x.at + 160) &&
      !this.camp.ramps.kerb().some(o => abs(o.s - s) < 40)
    );
  }
  /** Is anything going on that an officer in this car would mind? */
  watch(dt) {
    const { camp } = this,
      { S } = camp.E,
      b = camp.body,
      u = this.patrol;
    if (!u) return;
    const t = u.t;
    if (!t.on || !this.due) {
      this.dismiss(u);
      this.patrol = null;
      this.wait = BEAT.gap[0] + random() * BEAT.gap[1];
      return;
    }
    const kmh = b.speed * 3.6;
    if (camp.hitCar > CRASH) this.bang = 0.6;
    this.bang = max(0, this.bang - dt);
    if ((this.look -= dt) > 0 && !(t.stun > 0)) return;
    this.look = 0.15;
    if (t.stun > 0) return this.pursue('You hit a police car', 2);
    const seen = loud(camp.career.mods());
    const road = town(S.di) === DOWN ? t.road : camp.road,
      dim = camp.blackout.shows() * (1 + camp.perk('sight')), // your own lamps off: he has to be nearer
      // he sees what is in front of him, and in his mirrors only what is close. A speed check looks both ways
      ahead = road !== camp.road || t.parked || (b.s - t.s) * t.dir > -8,
      see = far => sight(camp.road, b.s, b.lat, road, t.s, t.lat, (ahead ? far : min(far, BEHIND)) * dim),
      watched = see(CHECKED),
      // only what he sees counts: brake before he has you in view, and there was nothing. In a zone the speed is asked for
      quick = watched && kmh > LIMITS[town(S.di)][1] && !camp.zones?.judge.run,
      across = watched && b.lat * cos(b.psi) > 1.6 && abs(cos(b.psi)) > 0.8 && kmh > 50;
    this.over = quick ? this.over + 0.15 : max(0, this.over - 0.3);
    this.wrong = across ? this.wrong + 0.15 : 0;
    this.unlit = !camp.blackout.lamps && camp.blackout.dark < 0.5 && kmh > 20 ? this.unlit + 0.15 : 0;
    // hidden parts: he has to have you in view for a moment, from further the louder they are
    this.known =
      seen && sight(camp.road, b.s, b.lat, road, t.s, t.lat, (10 + 8 * min(5, seen)) * (1 + camp.perk('sight')))
        ? this.known + 0.15
        : max(0, this.known - 0.15);
    if (this.known > 1.8) return this.pursue('That car is not road legal');
    if (this.bang > 0 && watched) return this.pursue('You hit a car');
    if (this.over > 0.7)
      return this.pursue(`${Math.round(kmh)} in a ${LIMITS[town(S.di)][0]} zone`, kmh > LIMITS[town(S.di)][1] * 1.6 ? 2 : 1);
    if (this.wrong > 1.8) return this.pursue('Wrong side of the road');
    if (this.unlit > 1.5 && see(60)) this.warn('No lights on'); // the one thing he only flashes at you for
  }
  /** No words first: lamps, siren and after you, and he has already called for another */
  pursue(why, heat = 1) {
    const { beat } = this;
    this.patrol.t.parked = false;
    this.wake(this.patrol);
    this.camp.E.P.sfx?.('chirp');
    this.start(heat, beat);
    if (beat === 'plain') this.camp.E.pop('Unmarked police car', 'warn');
    this.why = why;
    this.call = 2.5;
  }
  warn(why) {
    const { P } = this.camp.E;
    this.state = 'warn';
    this.why = why;
    this.age = 0;
    this.calmT = 0;
    this.tooFar = 0;
    this.patrol.t.parked = false;
    this.wake(this.patrol);
    this.patrol.h.order.ds = -13;
    P.sfx?.('chirp');
    P.sfx?.('radio', 0.6);
    this.wire.tell('warn', why);
  }
  warning(dt) {
    const { camp } = this,
      b = camp.body,
      u = this.patrol,
      h = u.h,
      kmh = b.speed * 3.6;
    this.age += dt;
    if (!h.on || !this.due) {
      if (h.lost || !h.on) camp.E.pop('You lost them', 'good');
      return this.quiet(40);
    }
    // it drops back beside you, in the kerb lane, and then sits behind
    const ahead = h.road === camp.road && (h.s - b.s) * this.T.dir > -9;
    h.order.dl = ahead ? clamp(-5.6 - b.lat * this.T.dir, -9, 0) : 0;
    if (this.age > 1.2 && h.hit.v > 3 && h.hit.by === 'player') return this.start(1);
    h.hit.v = 0;
    this.calmT = kmh < LIMITS[town(camp.E.S.di)][0] + 14 ? this.calmT + dt : 0;
    if (this.calmT > 0.7) {
      camp.E.P.sfx?.('radio', 0.5);
      camp.E.pop('Let off with a warning', 'good');
      this.wire.tell('calm');
      return this.quiet(BEAT.warned);
    }
    if (this.age > WARN) {
      if (h.gap > 260 && !h.sees) return this.quiet(40);
      this.start(1);
    }
  }
  /** No more interest in the player. The cars drive home */
  quiet(wait) {
    this.wire.finish('end');
    this.camp.heli.going = true;
    this.camp.tools.calm();
    this.state = 'calm';
    this.heat = 0;
    this.patrol = null;
    this.block = null;
    this.wait = wait + random() * 40;
  }

  // ---------- chase ----------
  /** beat: what the car that saw you was doing, if one did */
  start(heat, beat = '') {
    const { P } = this.camp.E;
    this.state = 'chase';
    this.heat = heat;
    this.points = HEAT[heat].from;
    this.age = this.unseen = this.slow = 0;
    this.call = 5;
    this.blockT = 14;
    this.block = null;
    this.patrol = null;
    this.why = '';
    this.tactics.reset();
    for (const u of this.units) if (u.busy) u.h.hit.v = 0;
    P.sfx?.('radio');
    P.intensity?.(0.62 + 0.09 * heat);
    if (this.wave > 1) this.wire.next(heat, this.wave, this.camp.ev?.waves);
    else this.wire.begin(heat, beat);
  }
  chase(dt) {
    const { camp, T } = this,
      { P, S } = camp.E,
      b = camp.body;
    if (camp.mode !== 'roam' && camp.mode !== 'run' && camp.mode !== 'grid') return this.quiet(40);
    if (camp.mode === 'grid') return;
    this.age += dt;
    if (this.rest > 0) {
      if ((this.rest -= dt) <= 0) this.nextWave();
      return;
    }
    const need = HEAT[this.heat],
      show = camp.ev?.waves,
      inside = camp.hideouts.siege(dt); // you are up in Hoshimi Parking and they stand at its door
    let seen = false,
      near = 1e9,
      n = 0,
      stop = false;
    for (const u of this.units) {
      const h = u.h;
      if (!u.busy) continue;
      if (!h.on) {
        // left behind at a fork, or by a change of district
        this.dismiss(u);
        continue;
      }
      if (h.hit.v > 3 && h.hit.by === 'player' && !u.still) {
        this.points += min(10, h.hit.v);
      }
      u.felt = h.hit.by === 'player' || h.hit.by === 'ram' ? h.hit.v : 0;
      if (u.still && h.hit.v > 1.5 && h.hit.by === 'player' && this.block) this.block.hit = true;
      h.hit.v = 0;
      if (h.out) {
        if (!u.told) {
          u.told = true;
          u.lit = OUT_LIT;
          this.wire.tell('out', h, h.tdOut ? 'push' : 'wreck', u.kind);
          if (h.tdOut || h.harm.hit > 0) camp.salvage(); // your work, all of it or some
          h.tdOut = false;
          if (show && camp.mode === 'run') camp.time = max(0, camp.time - WRECK);
          if (h.gap < 160) camp.E.pop(show ? `Police car out  −${WRECK} s` : (OUT[u.kind] ?? 'Police car out'), 'skill');
          if (!camp.ev) this.points += 14;
          this.call = max(this.call, show ? 4 : 3);
        }
        if (h.gap > 150) this.dismiss(u);
        continue;
      }
      u.told = false;
      if (h.gap > (u.still ? 170 : 330) && !h.sees && h.age > 4 && !inside && !(u.still && (h.s - b.s) * T.dir > 0)) {
        this.dismiss(u);
        continue;
      }
      if (h.sees && h.spun <= 0 && !(h.dead > 0) && !(h.held > 0) && !camp.tools.fooled(u, dt)) seen = true;
      near = min(near, h.gap);
      if (h.gap < 9.5 && h.speed < 5 && u.kind !== BIKE && !u.duty && !camp.hideouts.safe) stop = true; // the rider calls the others and holds nobody
      if (!u.still) n++;
    }
    if (camp.heli.lit && camp.heli.after === 'player') seen = true;
    if (camp.tools.tag > 0) seen = true; // their tracker is on the car
    if (camp.hitCar > 3.2) this.points += seen ? 5 : 0;
    if (camp.hitCar > 3.2 && seen) this.wire.tell('crash', camp.hitCar);
    this.near = near;
    if (inside) return this.waiting(dt, n);
    // sight: they know where you are, or only where you were
    if (seen) this.met = true;
    else if (!this.met) seen = true; // a new group is told where you are until it has seen you
    if (seen) {
      this.unseen = max(0, this.unseen - dt * 5);
      Object.assign(this.ghost, T);
      this.ghostT = 0;
      camp.tools.police(dt, this.heat, seen);
      // at the highest heat a helicopter comes, stays as long as its fuel lasts, and comes back
      if (this.heat >= 4 && !camp.ev && town(S.di) <= DOWN && !camp.heli.on && camp.heli.rest <= 0 && S.tun < 0.1 && this.age > 6) {
        camp.heli.call('player');
        camp.E.pop('Helicopter overhead', 'warn');
        this.wire.tell('heli', 'player');
      }
      this.points += dt * (camp.ev ? 0.5 : 1);
    } else {
      this.unseen += dt * (camp.hideouts.safe ? SEARCH : near > (camp.blackout.hiding ? 26 : 40) ? 1 : 0.4);
      this.follow(dt);
      if (this.unseen > this.lose) return this.escaped();
    }
    this.hide(dt, seen, near);
    if (this.heat < (camp.ev ? 4 : TOP) && this.points >= HEAT[this.heat + 1].from) {
      this.heat++;
      this.call = min(this.call, 2);
      this.blockT = 9;
      this.why = '';
      P.sfx?.('radio');
      P.intensity?.(0.62 + 0.09 * this.heat);
    }
    this.command(seen, b);
    if (!camp.ev) this.tactics.step(dt, seen, n);
    if (seen && this.tactics.saving <= 0 && n < (camp.ev ? need.cars : this.pack) && (this.call -= dt) <= 0) {
      this.call = show ? 2 + random() * 2 : camp.ev ? 5 + random() * 4 : 2.5 + random() * 2.5;
      const about = kind => this.units.filter(u => u.busy && u.kind === kind).length;
      const bike = this.heat >= 2 && !camp.ev && town(S.di) === DOWN && this.tactics.bikeT <= 0 && !about(BIKE);
      this.reinforce(
        bike ? BIKE : !camp.ev && about(2) < SPECIAL[this.heat] ? 2 : about(1) < (camp.ev ? this.heat - 2 : SWIFT[this.heat]) ? 1 : 0,
      );
    }
    if (this.heat >= 3 && S.di < DOWN && seen && !this.block && !this.tactics.what && b.speed > 22 && (this.blockT -= dt) <= 0)
      this.barricade();
    if (this.block) this.passBlock();
    // stopped with a police car beside you
    this.slow = stop && b.speed < 2.6 && this.age > 3 ? this.slow + dt : max(0, this.slow - dt * 2);
    this.wire.frame(dt, this.met, this.unseen > 0.35, this.heat, this.slow > 0.4, b.speed * 3.6);
    if (this.slow > HELD) this.caught();
  }
  /** They do not come into the parking garage. Whoever is about stands at its door, nobody else is sent for, and nothing gets worse */
  waiting(dt, n) {
    this.met = true;
    this.unseen = this.slow = 0;
    this.hide(dt, true, 0);
    this.tactics.step(dt, false, n);
    let i = 0;
    for (const u of this.units) if (u.busy && u.h.on && !u.h.out && !u.still) this.camp.hideouts.post(u.h, this.T, i++);
    this.wire.frame(dt, true, false, this.heat, false, this.camp.body.speed * 3.6);
  }
  /** They have stood there long enough: one level less */
  cool() {
    this.heat = max(1, this.heat - 1);
    this.points = HEAT[this.heat].from;
    this.unseen = 0;
    Object.assign(this.ghost, this.T);
    this.ghostT = 0;
    this.wire.cool(this.heat);
    this.camp.E.P.sfx?.('radio', 0.6);
    this.camp.E.P.intensity?.(0.62 + 0.09 * this.heat);
  }
  /** Lost in the dark: the music holds its breath, and your heart is louder the nearer they come */
  hide(dt, seen, near) {
    const { P } = this.camp.E,
      on = !seen && (this.camp.blackout.hiding || this.camp.hideouts.safe);
    if (on !== this.hid) {
      this.hid = on;
      this.beat = 0;
      P.intensity?.(on ? 0.2 : 0.62 + 0.09 * this.heat);
    }
    if (!on || (this.beat -= dt) > 0) return;
    const k = clamp(1 - (near - 12) / 70, 0, 1);
    this.beat = 1.05 - 0.55 * k;
    P.sfx?.('heart', 0.25 + 0.75 * k);
  }
  /** Seconds out of sight to get away: fewer when they cannot be sure of the number plate */
  get lose() {
    // several groups, so less for each; in a blackout they look for you a good while longer
    return (
      HEAT[this.heat].lose *
      (this.fitted('plate') ? 0.66 : 1) *
      (this.camp.ev?.waves ? 0.7 : 1) *
      (this.camp.blackout.dark > 0.5 ? 1.7 : 1) *
      this.camp.tools.sight *
      this.camp.house.law[1] *
      (1 + this.camp.perk('hide'))
    );
  }
  /** They drive on to where you were last seen, and look about there */
  follow(dt) {
    const g = this.ghost;
    if (!g.road || ROAD[g.road].di !== town(this.camp.E.S.di)) Object.assign(g, this.T);
    this.ghostT += dt;
    const v = this.ghostT < 2.5 ? g.v : min(g.v, 15);
    g.s = clamp(g.s + g.dir * v * dt, 4, ROAD[g.road].len - 4);
  }
  /** How many cars there may be at this heat in free roam */
  get pack() {
    return PACK[this.heat];
  }
  /** Who goes where. The nearest takes the tail */
  command(seen, b) {
    const list = (this.order_ ||= []);
    list.length = 0;
    for (const u of this.units)
      if (u.busy && u.h.on && !u.h.out && !u.still && !u.duty) {
        if (u.kind === BIKE) this.ride(u, seen);
        else list.push(u);
      }
    list.sort((p, q) => p.h.gap - (p.role === 0 ? 8 : 0) - (q.h.gap - (q.role === 0 ? 8 : 0)));
    const held = b.speed < 7;
    const down = town(this.camp.E.S.di) === DOWN,
      top = HEAT[this.heat].top[down ? 0 : 1] * this.camp.house.law[0];
    list.forEach((u, i) => {
      u.h.far = (down ? 115 : 180) * (1 + this.camp.perk('sight'));
      if (u.fooled > 0) {
        // off after the decoy
        Object.assign(u.h.order, { mode: 'go', t: this.camp.tools.fake, top, push: 0 });
        return;
      }
      const o = u.h.order,
        p = PLACES[this.heat][min(i, PLACES[this.heat].length - 1)];
      u.role = i;
      if (!seen) {
        const dark = this.camp.blackout.dark > 0.5;
        // in the dark they split up and look down the side streets
        o.mode = 'go';
        o.t = dark && this.ghostT > 2 + i ? this.camp.blackout.search(u, i, this.ghost, this.dt) : this.ghost;
        o.top = this.ghostT < 3 ? top : min(top, dark ? 13 + 2 * (i % 3) : 24);
        o.push = 0;
        return;
      }
      o.mode = 'chase';
      o.t = this.T;
      o.top = top + FORCE[u.kind].more;
      if (this.tactics.daze > 0) {
        o.ds = -15 - 4 * i;
        o.dl = o.push = 0;
      } else if (held) {
        o.ds = BOX[i % 4][0] - (u.kind ? 0.1 : 0);
        o.dl = BOX[i % 4][1];
        o.push = 0;
      } else {
        o.ds = p[0];
        o.dl = p[1] * (p[1] && abs(b.lat * this.T.dir + p[1]) > 6.2 ? -1 : 1);
        // they lean on you and let go again, not all the time
        o.push = p[2] * (sin(this.time * 0.9 + u.phase * 2) > -0.2 ? 1 : 0);
      }
    });
  }
  /** The white bike: behind you, where it can see you, and never nearer. It has no part in boxing you in */
  ride(u, seen) {
    const h = u.h,
      o = h.order;
    h.far = EYES * (1 + this.camp.perk('sight'));
    o.mode = seen && !(u.fooled > 0) ? 'chase' : 'go';
    o.t = u.fooled > 0 ? this.camp.tools.fake : seen ? this.T : this.ghost;
    o.ds = -BIKE_BACK;
    o.dl = o.push = 0;
    o.top = BIKE_TOP;
  }
  /** One more car: from behind, or out of a side street downtown, never into view */
  reinforce(kind, i = 0) {
    const u = this.unit(kind) || this.unit(0);
    if (!u) return;
    if (kind === BIKE) this.tactics.bikeT = 25; // the next one is not here at once
    const { camp, T } = this,
      b = camp.body,
      { S } = camp.E,
      v = clamp(b.speed + 3, 12, 48);
    if (camp.ramps.on) {
      const at = camp.ramps.behind(T.dir, 150 + random() * 40);
      return at && this.sent(u, at.road, at.s, at.lat, min(v, 24), at.dir);
    }
    if (S.di < DOWN) {
      const s = b.s - T.dir * ((this.camp.ev?.waves ? 70 + 14 * i : 125) + random() * (this.camp.ev?.waves ? 8 : 40));
      if (s > ROAD[camp.road].len + 60 || s < -60) return;
      return this.sent(u, camp.road, s, -3.4 * T.dir, v, T.dir);
    }
    const p = camp.path.pos(b.s, b.lat);
    if (!ROAD[T.road].cross.length) return; // on the way out of the city: no side street to come from
    for (let i = 0; i < 8; i++) {
      const R = ROAD[T.road], // the player's own, or the street outside while he is in the parking garage
        c = R.cross[(random() * R.cross.length) | 0],
        X = ROAD[c.road],
        side = random() < 0.5 ? -1 : 1,
        s = c.cs + side * (45 + random() * 70),
        along = i & 1;
      let road = X.id,
        at = s,
        dir = -side;
      if (along) {
        road = R.id;
        at = T.s - T.dir * (95 + random() * 60);
        dir = T.dir;
      }
      if (at < 20 || at > ROAD[road].len - 20) continue;
      const q = ROAD[road].path.pos(at, -3.4 * dir),
        d = hypot(q.x - p.x, q.z - p.z);
      if (d < 70 || d > 260 || (!along && clearView(p.x, p.z, q.x, q.z))) continue;
      if (camp.E.traffic.some(o => o.on && o.road === road && abs(o.s - at) < 12)) continue;
      return this.sent(u, road, at, -3.4 * dir, min(v, 20), dir);
    }
  }
  /** sendOut for one that joins a chase */
  sent(u, road, s, lat, v, dir) {
    this.sendOut(u, road, s, lat, v, dir);
    let n = 0;
    for (const x of this.units) if (x.busy && x.h.on && !x.h.out && !x.still) n++;
    this.wire.tell('join', u.kind, n);
  }
  /** Two cars across the road with a gap a car and a half wide */
  barricade() {
    this.blockT = 4;
    const { camp, T } = this,
      s = camp.body.s + T.dir * 340,
      L = ROAD[camp.road].len;
    if (camp.ramps.on || s < TUN + 50 || s > L - TUN - 50 || !camp.hideouts.free(s)) return;
    const a = this.unit(0),
      gap = [-5.2, 0, 5.2][(random() * 3) | 0],
      lats = gap ? [-sg(gap) * 0.1, -sg(gap) * 5.2] : [-5.35, 5.35];
    if (!a) return;
    this.sendOut(a, camp.road, s, lats[0], 0, 1);
    const c = this.unit(1) || this.unit(0);
    if (!c) return this.dismiss(a);
    this.sendOut(c, camp.road, s + T.dir * 2, lats[1], 0, 1);
    for (const [u, i] of [
      [a, 1],
      [c, -1],
    ]) {
      u.still = true;
      u.h.order.mode = 'hold';
      u.h.psi = (PI / 2 - 0.12) * i;
      u.h.locate();
    }
    for (const t of camp.E.traffic) if (t.on && abs(t.s - s) < 70) camp.drop(t);
    this.block = { s, road: camp.road, gap, cars: [a, c], dir: T.dir };
    this.wire.tell('block', camp.road, s, sg(gap * T.dir) * (gap ? 1 : 0));
    camp.E.P.sfx?.('radio');
    camp.E.pop(`Road block, gap ${!gap ? 'in the middle' : gap * T.dir < 0 ? 'on the left' : 'on the right'}`, 'warn');
  }
  passBlock() {
    const k = this.block,
      { camp } = this;
    if (!k.told && camp.road === k.road && (camp.body.s - k.s) * k.dir > 3) {
      // past the line of it: through the gap if nothing was touched
      k.told = true;
      this.wire.tell('through', !k.hit, k.cars[1].h);
    }
    if (camp.road === k.road && (camp.body.s - k.s) * k.dir < 25 && k.cars.some(u => u.h.on && (u.h.age < 1 || u.h.gap < 460))) return;
    // through it: one of them joins in, the other stays behind
    this.block = null;
    this.blockT = this.camp.ev ? 30 : 34 - 4 * this.heat;
    const u = k.cars[0];
    if (u.h.on && !u.h.out) {
      u.still = false;
      u.h.order.mode = 'chase';
    }
  }
  escaped() {
    const { camp } = this,
      { P } = camp.E,
      { cash: worth, fans } = HEAT[this.heat],
      pay = { cash: worth, fans: camp.career.moreFans(fans) },
      st = camp.career.state;
    st.stats.escapes = (st.stats.escapes || 0) + 1;
    camp.tale?.escape(this.heat);
    P.intensity?.(0.6);
    if (camp.ev) {
      if (this.wave < camp.ev.waves) return this.shaken();
      this.state = 'off';
      this.wire.finish('away', this.heat, 0);
      return camp.end(true);
    }
    camp.hideouts.away();
    const cash = byRules(pay.cash, camp.career.payPct('road')); // the house rules
    st.cash += cash;
    st.fans += pay.fans;
    P.sfx?.('bank');
    if (camp.career.outrun(this.heat, today())) camp.E.pop('Heat 5 shaken off. A prototype token is yours', 'cash');
    camp.E.pop(`You got away  +¥${cash.toLocaleString('en')}  +${pay.fans} fans`, 'cash');
    this.wire.finish('away', this.heat, cash);
    camp.save();
    this.quiet(BEAT.won);
  }
  /** Your car is a wreck and they are there: the fine, and no more. For `tow` in js/campaign.js */
  wrecked() {
    return this.caught(true);
  }
  caught(wreck) {
    if (!wreck && !this.camp.ev && this.camp.harm.out) return this.camp.tow(); // it would not have rolled much further
    const { camp } = this,
      { P } = camp.E,
      st = camp.career.state,
      heat = this.heat;
    P.intensity?.(0.6);
    P.sfx?.('radio');
    if (camp.ev) {
      this.state = 'off';
      this.wire.finish('caught', heat, 0);
      return camp.end(false, 'Pulled over');
    }
    const more = camp.career.mods().length ? 1.5 : 1, // hidden parts on the car
      fine = Math.floor((clamp(st.cash * SHARE, 0, HEAT[heat].fine) * more) / 1000) * 1000;
    st.cash = max(0, st.cash - fine);
    camp.dropSkill();
    if (!wreck) camp.mend(); // the fine pays for the car too: nobody starts the next chase in a wreck
    this.wire.finish('caught', heat, fine);
    camp.save();
    this.quiet(BEAT.lost);
    const o = { fine, heat, hot: more > 1, report: camp.chase?.last };
    if (wreck) return o;
    camp.E.pulled?.(o);
  }

  // ---------- the "Shake them" events ----------
  /** The chase is already on at the start line */
  stage(ev) {
    const { camp } = this,
      b = camp.body;
    this.clear();
    aimAt(camp, this.T);
    for (let i = 0; i < min(2, HEAT[ev.heat].cars); i++) {
      const u = this.unit(i && ev.heat > 2 ? 1 : 0);
      this.sendOut(u, camp.road, b.s - 42 - i * 13, i ? -2.1 : -5.4, 0, 1);
      u.h.order.mode = 'hold';
    }
    this.start(ev.heat);
    this.wave = 1;
  }
  /** One group lost. The next has a moment to get going */
  shaken() {
    const { camp } = this,
      left = camp.ev.waves - this.wave;
    for (const u of this.units) if (u.busy) this.dismiss(u);
    this.block = null;
    this.rest = 3.2;
    this.unseen = 0;
    camp.E.P.sfx?.('bank');
    camp.E.pop(left > 1 ? `Lost them. ${left} more groups` : 'Lost them. One more group', 'cash');
  }
  /** Hotter than the last, close, and in a hurry; from the third on with a road block in the way */
  nextWave() {
    this.wave++;
    this.start(min(4, this.camp.ev.heat + this.wave - 1));
    this.met = false;
    this.call = 1.5;
    this.blockT = this.wave > 2 ? 3 : 9;
    for (let i = 0; i < min(3, HEAT[this.heat].cars); i++) this.reinforce(this.heat >= 3 && i === 0 ? 1 : 0, i);
    this.camp.E.pop(this.wave === this.camp.ev.waves ? 'Last group behind you' : 'Another group behind you', 'warn');
  }

  // ---------- for the screen, the map and the speakers ----------
  hud() {
    if (this.state !== 'warn' && this.state !== 'chase') return null;
    const o = (this.view ||= {});
    o.heat = this.heat;
    const n = this.camp.ev?.waves,
      group = n ? `Group ${this.wave} of ${n}` : '',
      door = this.state === 'chase' && this.camp.hideouts.siegeLeft,
      tip = this.camp.hideouts.hint() || this.camp.bays.hint(); // about a hiding place, or somebody who can repair the car
    if (this.state === 'warn') {
      o.state = 'warn';
      o.text = 'Slow down';
      o.sub = this.why;
      o.k = 1 - this.age / WARN;
    } else if (door) {
      o.state = 'hide';
      o.text = 'They wait outside';
      o.sub = `Stay in here, ${Math.ceil(door)} s`;
      o.k = 1 - door / WAIT;
    } else if (this.slow > 0.4) {
      o.state = 'held';
      o.text = 'Get moving';
      o.sub = '';
      o.k = this.slow / HELD;
    } else if (this.camp.tools.locking) {
      o.state = 'lock';
      o.text = 'Engine lock';
      o.sub = 'Get out of its line';
      o.k = this.camp.tools.locking;
    } else if (this.unseen <= 0.35 && !this.camp.ev && this.tactics.hud(o)) {
      // what they are up to: js/tactics.js
    } else if (this.camp.hot) return this.camp.hot.hud(o);
    else if (this.unseen > 0.35) {
      o.state = this.hid || this.camp.hideouts.safe ? 'hide' : 'lose';
      o.text = this.hid || this.camp.hideouts.safe ? 'Hiding' : 'Losing them';
      o.sub = tip ? tip : (this.hid || this.camp.hideouts.safe) && this.near < 200 ? `Nearest ${Math.round(this.near / 5) * 5} m` : group;
      o.k = this.unseen / this.lose;
    } else {
      o.state = 'chase';
      o.text = this.rest > 0 ? 'Next group coming' : 'Police chase';
      if (this.age > 6 && this.why) this.why = '';
      o.sub =
        this.camp.tools.tag > 0
          ? `Tracker, ${Math.ceil(this.camp.tools.tag)} s`
          : this.why || tip || (this.camp.blackout.dark > 0.6 && this.camp.blackout.lamps && !group ? 'Lights off to hide' : group);
      o.k = 0;
    }
    return o;
  }
  /** Those worth a mark on the maps: {road, s, lat, police} */
  marks() {
    const out = [];
    for (const u of this.units) {
      if (!u.busy) continue;
      if (u.h.on && !u.h.out) out.push({ road: u.h.road, s: u.h.s, lat: u.h.lat, police: true });
      else if (u.t.on && u === this.patrol) {
        const road = town(this.camp.E.S.di) === DOWN ? u.t.road : this.camp.road;
        if (road !== this.camp.road || abs(u.t.s - this.camp.body.s) < (this.fitted('scanner') ? 900 : 260))
          out.push({ road, s: u.t.s, lat: u.t.lat, police: true });
      }
    }
    return out;
  }
  /** Once a frame: the siren of the nearest car, by distance and side */
  sound(live) {
    if (this.camp.job?.patrol) return this.camp.job.sound(live);
    const { P, S } = this.camp.E,
      u = this.first,
      s = (this.noise ||= { on: false, vol: 0, pan: 0, pitch: 1 });
    s.on = !!(live && this.state === 'chase' && u?.busy && u.h.on);
    if (!s.on && !this.heard) return;
    if (s.on) {
      const h = u.h,
        p = (this.ear ||= { x: 0, z: 0 }),
        g = this.camp.E.hero().group.position,
        a = -this.camp.E.hero().group.rotation.y;
      p.x = h.cs.x - g.x;
      p.z = h.cs.z - g.z;
      const d = max(4, h.gap),
        close = this.wasGap === undefined || this.wasU !== u ? 0 : clamp((this.wasGap - h.gap) / max(0.008, S.t - this.wasAt), -40, 40);
      s.vol = clamp(1.15 - d / 170, 0, 1) ** 2 * (S.tun > 0.5 ? 1.15 : 1);
      s.kind = u.kind === 1 || u.kind === 2 ? 1 : 0; // the quick ones have a siren of their own
      s.pan = clamp((p.x * cos(a) + p.z * sin(a)) / (d + 6), -0.85, 0.85);
      s.pitch = 1 + close / 340;
      if (S.t !== this.wasAt || this.wasU !== u) {
        this.wasGap = h.gap;
        this.wasAt = S.t;
        this.wasU = u;
      }
    }
    P.siren?.(s);
    this.heard = s.on;
  }
}
