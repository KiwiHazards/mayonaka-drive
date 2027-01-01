// The police on the mountain pass: only in two events of its own (`hot` with `hill`), never in free roam. A HotRace (js/hotrace.js) with
// the numbers of a road with one lane each way: two Interceptors, one behind the other but on a straight, a road block with its gap on the
// valley side, and nobody of theirs in a drain (js/pursuit.js `brim`). `Down` is the chase from the lookout to the tunnel,
// `Over` the same way down as a race with two rivals in it.
// Everything that changes the drive is a plain number on the tape of js/rewind.js, as in js/hotrace.js.
//
// hill: 'down' or 'race'     hot: { hill, from, heat, blocks: [{ at: metres driven }], own } as in js/hotrace.js. The gap's side is the
// valley's. own: how hard the rivals of `Over` drive, beside what they would in a duel
import { clamp } from './kit.js';
import { ROAD, PASS } from './net.js';
import { HULL } from './crash.js';
import { knock } from './clash.js';
import { FORCE } from './police.js';
import { HotRace, across, SKEW, ORDER, MINE } from './hotrace.js';
import { path, half, walled, PLACE } from './passroad.js';
import { GUTTERS } from './gutter.js';

const { abs, max, min, sin, cos, PI } = Math,
  ROADS = ['pass'],
  TWO = [1, 1], // two Interceptors, and no others after them
  TOUGH = 0.45, // a blow hurts them less than elsewhere: there are only the two, and a wall on both sides
  FREE = 99, // order.fix: no place of its own across the road
  ORDERS = [...ORDER, 'fix'],
  OWN = [...MINE, 'hold', 'told', 'turn', 'shove', 'judge', 'rest'],
  TOP = 66, // m/s
  PULL = 1.9, // more power than an Interceptor has elsewhere: there is little straight road to get past you on
  EVEN = 1.14, // their grip beside your car's, when that has more than they do
  QUICK = [170, 1.285], // W/kg and grip: a car with more than that is a quick one
  NEAR = 15, // metres behind you from which they try harder,
  FURTHER = 110, // and where they do their utmost:
  LOST = 150, // the same behind a car that is not quick, from BEHIND on
  HASTE = 0.2, // so much more grip
  GAP = 3.25, // metres: a road block's gap. The road is 9.8 m wide there
  HOLD = 0.6, // seconds one holds your rear corner in a hairpin before it steers in
  SHOVE = 1.5, // seconds it leans on you
  SCRUB = 2.6, // of your speed a second meanwhile
  REST = 3.5, // seconds before the next
  ROOM = 3.1, // metres it needs between you and the inside edge for that. Whoever is in the drain leaves less
  WIDE = 8, // m/s they do round a hairpin while you are on its drain
  BEHIND = 45, // metres: further back than that they are not in your bend, and lose nothing by it
  SLOW = 14.5, // m/s: below this they come past you in a bend too. In a hairpin that is everybody who does not take its drain
  OPEN = 45, // metres of straight road ahead that it takes to come alongside
  PIN = [8, 11, 1.6],
  FIELD_HOLD = 1.4, // and how long one holds your rear corner
  FIELD_PIN = [4.5, 8.5, 3.2], // in the race: a queue in a hairpin is not yet a stop
  THROUGH = 20, // m/s a rival does through a road block's gap
  AIM = 140, // metres before it from which he lines up
  GRID = [
    [3, -2.3], // metres down the road from the start line, and across it: one beside you,
    [12, -2.3], // one ahead
  ],
  BEND = 0.007; // what still counts as straight
/** 0 to 1 from a to b, without a corner */
const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
/** The dark end of the car park, where they wait: [along the road, across it] */
export const WAITS = [
  [PLACE.park[0] + 44, 12.4],
  [PLACE.park[0] + 66, -13.6], // further back: they leave one after the other
];
/** Which side the valley is on, seen along the road: -1 left, 1 right */
export const valley = s => (walled(s, 1) > 0.5 ? -1 : 1);
/**
 * A road block here: one car right across the hill's side, and past it a second one along the road that leaves the gap at the rail.
 * dir: which way it is met. Returns {cars: [[metres past the line, lat, psi], ...], gap: {lat, wide}, side: of the gap, as its driver sees it}
 */
export function block(s, dir, hull = HULL.Patrol) {
  const v = valley(s),
    w = half(s, v),
    edge = w - GAP, // of the gap, towards the middle of the road
    wide = hull[1] * cos(0.05) + hull[0] * sin(0.05);
  return {
    cars: [
      [5, v * (edge - wide / 2), (dir > 0 ? 0 : PI) - v * dir * 0.05],
      [0, -v * (half(s, -v) - across(hull) / 2 - 0.05), (PI / 2 - SKEW) * -v],
    ],
    gap: { lat: v * (w - GAP / 2), wide: GAP },
    easy: null,
    side: v * dir,
  };
}
/** Is the road straight for so many metres from s? */
export const straight = (s, dir, far = OPEN) => {
  for (let x = 0; x <= far; x += 12) if (abs(path.curve(s + x * dir)) > BEND) return false;
  return true;
};

export class Down extends HotRace {
  constructor(camp, ev) {
    super(camp, ev);
    Object.assign(this, {
      hold: 0, // seconds one of them has been at your rear corner
      told: 0, // it has been said
      turn: 0, // which way your nose will go: 1 right
      shove: 0, // seconds it still leans on you
      judge: 0, // seconds until it is known whether you held the car
      rest: 0, // seconds until the next one
    });
  }
  get dir() {
    return -1;
  }
  get roads() {
    return ROADS;
  }
  pathOf() {
    return ROAD.pass.path;
  }
  /** They stay after you all the way down, however far a drain has thrown them back */
  get beyond() {
    return 4000;
  }
  get mine() {
    return OWN;
  }
  /** Two of them round you on so narrow a road: a crawl is as good as stopped */
  get pin() {
    return PIN;
  }
  get orders() {
    return ORDERS;
  }
  half(di, s = this.camp.body.s) {
    return min(half(s, -1), half(s, 1));
  }
  /** Metres driven at a place on the road, coming down */
  at(s) {
    return this.camp.ev.s - s;
  }
  spot(at) {
    return { at, di: PASS, s: this.camp.ev.s - at, road: 'pass' };
  }
  plan(b, q) {
    return block(q.s, this.dir);
  }
  stock() {
    return [2, 2, 0, 0];
  }
  crew() {
    return TWO;
  }
  aim() {
    const { camp } = this;
    camp.gone = this.at(camp.body.s);
    super.aim();
    // sideways or turned round in a bend you are still on your way down, unless you drive back up
    if (camp.body.along() * this.dir > -4) this.them[0].T.dir = this.police.T.dir = this.dir;
  }
  ahead(h) {
    return this.at(h.s) - this.camp.gone;
  }

  // ---------------------------------------------------------------- they join
  step(dt) {
    if (this.camp.mode === 'grid') this.lurk(); // they stand there before you leave
    super.step(dt);
  }
  /** Two of them in the dark at the edge of the car park, with their lamps off, until you have gone by */
  lurk() {
    if (this.phase === 0) {
      WAITS.forEach(([s, lat], i) => {
        const u = this.spare(1);
        if (!u) return;
        this.out(u, 'pass', s, lat, 0);
        u.h.psi = PI + (i ? 0.45 : -0.45); // their noses towards the way out
        u.h.order.mode = 'hold';
        u.h.unlit = u.h.kerbed = true;
        u.lit = u.glow = 0;
        u.h.locate();
      });
      this.phase = 1;
    }
  }
  arrive() {
    const { camp } = this;
    this.lurk();
    if (!this.woken()) return;
    this.phase = 2;
    for (const u of this.units)
      if (u.busy && u.h.kerbed) {
        u.lit = 1;
        u.h.unlit = u.h.kerbed = false;
        u.flash = 1;
        u.h.order.mode = 'chase';
      }
    camp.E.P.sfx?.('chirp');
    this.police.start(this.hot.heat[0]);
    this.beat = this.hot.heat[0];
    camp.E.pop('Two interceptors in the car park', 'warn');
  }
  woken() {
    return this.camp.gone > this.hot.from;
  }
  /** The two are all there is: whoever is put out, or left behind by a drain, is not replaced */
  bring() {}
  leave() {
    for (const u of this.units) u.h.tough = FORCE[u.kind].is?.tough ?? 1;
    super.leave();
  }
  out(...of) {
    super.out(...of);
    const u = of[0],
      p = u.h.spec,
      you = this.camp.body.spec,
      per = you.power / you.mass;
    u.h.order.fix = FREE;
    // rated to your car: behind one no quicker than a stock Suisei they are what they were
    const k = u.kind ? clamp(max(Math.log2(per / QUICK[0]), (you.grip - QUICK[1]) / 0.1), 0, 1) : 0;
    if (u.kind) {
      p.power *= PULL;
      u.h.tough = TOUGH;
    }
    u.zeal = k;
    u.power0 = p.power + k * max(0, per * p.mass - p.power);
    u.grip0 = p.grip + k * max(0, you.grip * EVEN - p.grip);
    u.brake0 = p.brake + k * max(0, you.brake * EVEN - p.brake);
    this.ease(u, 0);
  }
  /** Behind a quick car they drive better the further back they are, and behind any car once it is out of reach, smoothly: worked out from the distance alone, so the tape needs nothing of it */
  ease(u, d) {
    const by = max(u.zeal * smooth(NEAR, FURTHER, -d), smooth(BEHIND, LOST, -d)),
      p = u.h.spec;
    p.power = u.power0 * (1 + 0.5 * by);
    p.grip = u.grip0 * (1 + HASTE * by);
    p.brake = u.brake0 * (1 + HASTE * by);
  }
  stand(u, q, i) {
    const [past, lat, psi] = q.cars[i];
    this.out(u, 'pass', q.s + past * this.dir, lat, 0);
    u.h.psi = psi;
  }

  // ---------------------------------------------------------------- the chase
  /** How far in front of you the other one is */
  lead(u) {
    for (const x of this.units) if (x !== u && this.after(x)) return this.ahead(x.h);
    return -1e9;
  }
  /** Is it the nearer of the two? */
  first(u, d) {
    for (const x of this.units) if (x !== u && this.after(x) && abs(this.ahead(x.h)) < abs(d)) return false;
    return true;
  }
  /** Who does what: the nearer one is on your tail, and on a straight it goes past and slows you down. The other keeps behind it */
  send(u, d, dt) {
    const { camp, police: P } = this,
      h = u.h,
      o = h.order,
      now = this.now,
      { dir } = this,
      x = this.them[0],
      T = x.T,
      role = this.first(u, d) ? 0 : 1;
    this.ease(u, d);
    h.far = 180;
    o.mode = 'chase';
    o.t = T;
    o.top = TOP;
    o.fix = FREE;
    const gate = this.up ? (now.s - h.s) * dir : -1e9;
    h.margin = 0.4;
    if (gate > -14 && gate < 75) {
      h.margin = 0.05; // it is tight, and tighter when somebody has touched one of the cars
      // through their own gap, one behind the other
      const g = u.goal;
      g.road = 'pass';
      g.s = h.s + 40 * dir;
      g.lat = o.fix = now.gap.lat;
      g.dir = dir;
      g.v = 14;
      o.t = g;
      o.ds = o.dl = o.push = 0;
      o.top = 13 + max(0, gate - 8) * 0.3;
      if (d < 0 && d > -30 && abs(T.lat - h.lat) < 2.4) o.top = min(o.top, max(4, T.v + (-d - 11) * 0.7));
      return;
    }
    if (this.hold > 0 && !role) {
      // at your rear corner, on the inside
      o.ds = -3.4;
      o.dl = 0;
      o.push = 1.5;
      o.fix = clamp(T.lat + this.turn * dir * 1.7, -4, 4);
      return;
    }
    if (u.fooled > 0 && camp.tools.fooled(u, dt)) {
      o.mode = 'go';
      o.t = camp.tools.fake;
      o.push = 0;
      return;
    }
    if (camp.tools.jam > 0 && d < 0 && T.v > 7) {
      // no radio: they cannot work together, and hang back
      o.ds = role ? -34 : -20;
      o.push = 0;
      return;
    }
    const held = T.v < 7, // you stand, or nearly
      open = T.v < SLOW || (straight(h.s, dir) && straight(T.s, dir)),
      bend = !straight(h.s, dir, 12),
      side = T.lat > 0 ? -1 : 1; // the half of the road that is free
    o.push = 0;
    o.dl = 0;
    if (camp.gutter.i >= 0 && d < 0 && d > -BEHIND) o.top = WIDE; // you are down in the drain: they have to go round the outside, and wait for the bend to end
    if (this.shove > 0 || this.judge > 0) {
      // while you slide to the wall the one that pushed you comes through on the inside and stops across your nose, and the other closes up
      const inside = this.turn * dir;
      if (!role) h.spun = 0; // it meant to touch you
      if (role && d < 0) o.ds = -5.6;
      else if (d < 3.4) {
        o.ds = 14;
        o.push = 6;
        o.fix = clamp(T.lat + inside * 3.4, -4, 4);
      } else {
        o.ds = 5.6;
        o.fix = clamp(T.lat + inside * 0.7, -4, 4);
        o.top = T.v < 9 ? 0 : max(4, T.v - 3);
      }
    } else if (held) {
      // round you, and side by side across the road: whoever stops here has had it, unless they get between the two
      o.ds = 5.8;
      if (d < 5) o.fix = clamp(T.lat + side * 2.7, -3.3, 3.3);
      else {
        o.fix = role ? clamp(T.lat + side * 2.6, -3.3, 3.3) : T.lat;
        o.top = max(0, T.v - 2);
      }
    } else if (role && !(this.lead(u) > 3)) o.ds = -14;
    else if (d > 5.5) {
      // it has got past: it stays in front of you, and slows down on a straight
      o.ds = 9;
      o.top = max(5, T.v * (open ? 0.8 : 0.93));
      // both of them in front: side by side, and slower and slower. The way out is a drain, under the inside one, or a good push
      if (this.lead(u) > 3) o.fix = role ? clamp(T.lat + side * 2.5, -3.3, 3.3) : clamp(T.lat, -3.3, 3.3);
    } else if (d > 0.5 || (open && d > (role ? -30 : -11))) {
      // past you on the half of the road that is free
      o.ds = 11;
      o.fix = clamp(T.lat + side * (abs(d) < 3.5 && !bend ? 1.7 : 2.7), -3.3, 3.3); // and leans on your door on the way
    } else {
      // on your bumper: it leans on you and lets go again, and never in a bend
      o.ds = -4.6;
      if (open && sin(P.time * 0.9 + u.phase * 2) > -0.2) o.push = 2.5;
    }
  }
  chase(dt) {
    super.chase(dt);
    if (!this.stopped) this.corner(dt);
  }
  /**
   * In a hairpin the one behind you puts its nose in on the inside of your tail, and turns you round. It needs room there: whoever
   * is down in the drain, or close to it, leaves none, and otherwise the wheel the other way holds the car (as in js/tactics.js).
   */
  corner(dt) {
    const { camp, police: P } = this,
      b = camp.body,
      { dir } = this;
    if (this.rest > 0) this.rest -= dt;
    if (this.shove > 0) {
      this.shove -= dt;
      if (this.shove <= 0) this.judge = 2.4;
      if (b.speed < 7) return;
      const against = clamp(-b.steer * this.turn, 0, 1);
      b.loose = max(b.loose, 0.8 * (1 - 0.7 * against));
      b.r += this.turn * 36 * (1 - 1.25 * against) * dt;
      b.w -= this.turn * 8 * (1 - against) * dt;
      b.u *= 1 - SCRUB * (1 - 0.7 * against) * dt; // sideways it loses its speed
      return;
    }
    if (this.judge > 0) {
      if (cos(b.psi) * dir < 0.7) b.u *= 1 - SCRUB * dt; // across the road the engine is no use
      if ((this.judge -= dt) > 0) return;
      const kept = b.speed > 5 && cos(b.psi) * dir > 0.75;
      P.wire.tell('turned', kept);
      camp.E.pop(kept ? 'You held it' : 'Turned round', kept ? 'skill' : 'bad');
      return;
    }
    let u = null;
    const g = this.rest > 0 || camp.tools.jam > 0 || b.speed < 8 ? null : GUTTERS.find(g => b.s < g.to + 24 && b.s > g.from + 12);
    if (g && camp.gutter.i < 0 && half(b.s, g.side) - g.side * b.lat > ROOM) for (const x of this.units) if (this.close(x)) u = x;
    this.hold = u ? this.hold + dt : max(0, this.hold - dt * 2);
    if (!u) {
      if (!this.hold) this.told = 0;
      return;
    }
    this.turn = g.side * dir;
    if (!this.told && this.hold > 0.15) {
      this.told = 1;
      P.wire.tell('corner', this.turn, u.h);
      camp.E.P.sfx?.('radio', 0.7);
    }
    if (this.hold < this.holds || b.s > g.to - 9 || this.ahead(u.h) < -8) return; // not before you could have been in the drain
    this.hold = this.told = 0;
    this.shove = SHOVE;
    this.rest = REST;
    camp.E.P.sfx?.('hit', 0.6);
    camp.E.pop('Counter-steer', 'bad');
  }
  get holds() {
    return HOLD;
  }
  /** Right behind you, close enough to reach your tail */
  close(u) {
    const d = this.ahead(u.h);
    return this.after(u) && d < -1.5 && d > (u.zeal > 0.5 ? -12 : -8);
  }
  /** Over: they let go, and roll on */
  home(u, dt) {
    if (u.h.unlit) return; // still waiting
    super.home(u, dt);
    if (u.still || u.with || u.h.out) return;
    u.goal.s = u.h.s + 60 * this.dir;
    u.goal.dir = this.dir;
    u.h.order.fix = -2.3 * this.dir;
  }
  hud(o) {
    super.hud(o);
    if (o.text !== 'Police chase') return o;
    if (this.hold > 0.15 || this.shove > 0) {
      o.text = this.shove > 0 ? 'Counter-steer' : 'At your rear corner';
      o.sub = this.shove > 0 ? '' : 'Take the drain';
      o.k = this.shove > 0 ? 1 : this.hold / this.holds;
      return o;
    }
    // how far off they are: what a drain has won you
    let near = 1e9;
    for (const u of this.units) if (this.after(u)) near = min(near, u.h.gap);
    o.sub = near > 900 ? '' : near < 12 ? 'Right behind you' : `${Math.round(near / 5) * 5} m behind you`;
    return o;
  }
}

/**
 * Over the top: the same way down with two rivals in it. The police are after you, as in `Down`; the rivals (js/passdrive.js `passRace`)
 * have to get round them, round each other and through the gap of the road block, and are never pulled over: a car stood at the edge of
 * so narrow a road is in everybody's way. Nothing here is kept from one step to the next, so the tape needs nothing new.
 */
export class Over extends Down {
  constructor(camp, ev) {
    super(camp, ev);
    camp.rivals.forEach((r, i) => {
      const [down, lat] = GRID[i % GRID.length];
      r.s = camp.ev.s + down * this.dir;
      r.gone = down;
      r.lat = r.to = lat;
    });
  }
  aim() {
    super.aim();
    for (const { r, T } of this.them)
      if (r) {
        T.road = 'pass';
        T.s = r.s;
        T.lat = r.lat;
        T.v = r.v;
      }
  }
  get pin() {
    return FIELD_PIN;
  }
  /** There is a race on: you have longer to get into the drain before one of them steers in */
  get holds() {
    return FIELD_HOLD;
  }
  rival() {}
  /** As in `Down`, and they go round a rival rather than through him */
  send(u, d, dt) {
    super.send(u, d, dt);
    const h = u.h,
      o = h.order;
    if (this.up && abs((this.now.s - h.s) * this.dir - 30) < 45) return; // on the way through the gap
    for (const r of this.camp.rivals) {
      const x = (r.s - h.s) * this.dir;
      if (x > -2 && x < 12 + h.speed * 0.4 && abs(r.lat - (o.fix === FREE ? h.lat : o.fix)) < 2.3)
        o.fix = clamp(r.lat > 0 ? r.lat - 3 : r.lat + 3, -3.6, 3.6);
    }
  }
  /** What is in a rival's way: the other one, and whoever of theirs is on the move or stood about (a road block has its gap) */
  *around(r) {
    for (const o of this.camp.rivals) if (o !== r) yield [o.s, o.lat, o.v, o.len, o.wid];
    for (const u of this.units) {
      const h = u.h;
      if (u.busy && h.on && !u.still && !h.kerbed) yield [h.s, h.lat, h.along() * this.dir, h.length, h.width];
    }
  }
  /** passRace asks for each rival the speed and the place across the road it wants: [want, to] */
  field(r, want, to) {
    const { dir } = this,
      room = side => half(r.s, side) - r.wid / 2 - 0.25;
    // beside you or ahead he eases off more than in a duel, behind you he presses: the police are on your tail, not on his
    want *= this.hot.own * clamp(1 - (r.gone - this.camp.gone + 15) * 0.003, 0.82, 1.06);
    for (const [s, lat, v, len, wid] of this.around(r)) {
      const d = (s - r.s) * dir,
        long = (r.len + len) / 2,
        wide = (r.wid + wid) / 2 + 0.35;
      if (d < -long * 0.5 || d > long + 4 + max(0, r.v - v) * 1.5) continue;
      if (abs(lat - r.lat) >= wide && abs(lat - to) >= wide) continue;
      const left = lat - wide,
        right = lat + wide,
        canL = left > -room(-1),
        canR = right < room(1);
      if (canL || canR) to = canL && (!canR || abs(left - r.lat) < abs(right - r.lat)) ? min(to, left) : max(to, right);
      // never quite to a stop: one who has stood in his way is nudged out of it (`meet`), so nobody waits for ever
      if (d > 0 && abs(lat - r.lat) < wide - 0.35) want = min(want, max(4, v + (d - long - 1) * 1.2));
    }
    const q = this.now,
      d = this.up ? q.at - r.gone : 1e9;
    if (d > -8 && d < AIM) {
      to = q.gap.lat;
      want = min(want, Math.sqrt(THROUGH * THROUGH + 13 * max(0, d - 20)));
      if (d > 0 && d < 40 && abs(r.lat - to) > 0.5) want = min(want, 6 + d * 0.3); // not lined up yet
    }
    return [want, to];
  }
  /** A rival against their cars, once both have moved: as HotRace.meet does on the loop, in this road's metres */
  meet(r, dt) {
    const { dir, camp } = this;
    for (const u of this.units) {
      const h = u.h;
      if (!u.busy || !h.on || abs(h.s - r.s) > 9) continue;
      const ds = h.s + (u.still ? 0 : h.along() * dt) - r.s,
        c = abs(cos(h.psi)),
        q = abs(sin(h.psi)),
        me = { v: r.v * dir, vl: r.vl, mass: r.mass },
        it = { v: h.along(), vl: h.across(), mass: h.spec.mass * (u.still ? 2.2 : 1.1) },
        k = knock(me, it, ds, h.lat - r.lat, (r.len + h.length * c + h.width * q) / 2, (r.wid + h.width * c + h.length * q) / 2);
      if (!k) continue;
      camp.takedown.struck(r, k.hit, abs(me.v - h.along()));
      r.s += k.a[0];
      r.lat = clamp(r.lat + k.a[1], r.wid / 2 - half(r.s, -1), half(r.s, 1) - r.wid / 2);
      r.v = max(0, me.v * dir);
      r.vs = r.v * dir;
      r.vl = me.vl;
      r.gone = (r.s - camp.ev.s) * dir;
      h.s += k.b[0];
      h.lat += k.b[1];
      h.setRoad(it.v, it.vl);
      if (k.hit > 0.8) h.knock(k.hit, 'mate', (-ds * cos(h.psi)) / h.length, ((r.lat - h.lat) * cos(h.psi)) / h.width);
      h.walls_();
      h.locate();
    }
  }
}
/** The race of an event with `hill` */
export const onThePass = (camp, ev) => new (ev.hot.hill === 'race' ? Over : Down)(camp, ev);
