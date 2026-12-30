// What the police do together in a free roam chase, and the two of theirs who are not cars like the others (js/squad-heavy.js). js/police.js decides who
// comes and calls step() once a step; everything here is told on the wire first (js/chase.js), so that the radio warns you, and each has a way out:
//   head    the heavy unit, once a chase, head-on down your lane. It follows you across the road until it is COMMIT seconds away and then cannot: change lane late
//   roll    two cars in front of you on an expressway slow down side by side. The other side of the road is open
//   corner  a quick car holds your rear quarter for a moment and steers in. Counter-steer and you keep it
//   drop    the helicopter lays a strip ahead of you, if its lamp stays on you long enough
// One at a time, never in an event, never beside a road block. The cars take places of the pack (PACK in js/police.js): to make room one that is far
// behind drops back and is gone. Nothing is made while it runs: the state is a handful of numbers on this object.
import { clamp } from './kit.js';
import { ROAD, DOWN, town, crossAt } from './net.js';
import { TUN } from './road.js';

export const HEAVY = 4, // in squad.js
  BIKE = 5;
const { abs, min, max, sin, cos, hypot, random } = Math,
  sg = x => (x < 0 ? -1 : 1);
/** The balance */
export const COMMIT = 2.1, // seconds before the heavy unit meets you: from here on it goes where it goes
  CHARGE = [21, 15], // m/s, on the ring and downtown
  SWERVE = 2.6, // m/s, how fast it can move across the road before that
  CRAWL = 6, // m/s: what a rolling block slows you down to
  ROLL = 26, // seconds one lasts at most
  QUARTER = [-3.1, 1.1], // metres from your middle to its middle when it holds your corner, and for how many seconds it does
  SHOVE = 1, // seconds it leans on you
  DAZE = 6, // seconds after a head-on in which the others keep their distance: time to find reverse
  LAMP = 2, // seconds the helicopter needs you in its light
  BREATH = 12; // seconds between two of them
/** Seconds at a heat before each is tried the first time, and [least, more] before the next */
const WAIT = { head: 8, roll: 20, corner: 22, drop: 14 },
  AGAIN = { head: [20, 10], roll: [70, 30], corner: [42, 20], drop: [40, 18] };

// Orders for a car (js/pursuit.js), written into the ones it has: nothing new is made while a chase runs
/** Keep to this lane at this speed */
const lane = (o, dir, lat, top, bold = false) => {
  o.mode = 'lane';
  o.t = null;
  o.dir = dir;
  o.lat = lat;
  o.top = top;
  o.bold = bold;
  o.push = 0;
};
const fit = (u, road) => u.busy && u.h.on && !u.h.out && u.h.spun <= 0 && u.h.road === road;

export class Tactics {
  constructor(police) {
    this.police = police;
    this.reset();
  }
  /** A chase begins, or is over */
  reset() {
    this.what = ''; // which one is on
    this.a = this.b = null; // its cars
    this.t = 0;
    this.k = 0; // 0 to 1, for the bar in the Heat box
    this.dir = 1;
    this.lat = 0;
    this.pace = 0;
    this.side = 0;
    this.hold = 0;
    this.far = 1;
    this.near = 0;
    this.horn = 0;
    this.now = false;
    this.hit = false;
    this.rest = 4;
    this.saving = 0; // seconds a place is kept free for one of them
    this.met = false; // the heavy unit has been and gone
    this.daze = 0; // seconds the others still wait after a head-on
    this.shove = 0; // seconds somebody still leans on your rear corner
    this.after = 0; // and until it is clear whether you kept the car
    this.bikeT = 0; // before another bike comes
    this.wait = { ...WAIT };
  }
  again(what) {
    const [least, more] = AGAIN[what];
    this.wait[what] = least + random() * more;
  }
  /** Over: the cars are the police's again */
  end(what) {
    if (this.what) this.rest = BREATH;
    if (what) this.again(what);
    if (this.a && this.a.duty !== 'gone') this.a.duty = '';
    if (this.b) this.b.duty = '';
    this.a = this.b = null;
    this.what = '';
    this.k = 0;
  }
  /** Is this lane kept clear, so that you see the heavy unit coming? Asked by the traffic before a new car goes into it */
  keeps(lat) {
    return this.what === 'head' && abs(lat - this.lat) < 2.4;
  }
  /** Is this car told what to do here, not by command() in js/police.js? */
  owns(u) {
    return !!u.duty;
  }

  step(dt, seen, n) {
    const P = this.police,
      { camp } = P,
      { S } = camp.E,
      b = camp.body;
    if (this.shove > 0) this.lean(dt);
    else if (this.after > 0 && (this.after -= dt) <= 0) this.judge();
    if (this.daze > 0) this.daze -= dt;
    if (this.bikeT > 0) this.bikeT -= dt;
    if (this.saving > 0) this.saving -= dt;
    this.leaving(dt);
    if (this.what) return this[this.what](dt, seen);
    if (this.rest > 0) return void (this.rest -= dt);
    if (!seen || P.block || camp.ramps.on || camp.takedown.t > 0 || town(S.di) > DOWN || S.tun > 0.1 || this.after > 0) return;
    const w = this.wait,
      { heat } = P;
    if (heat >= 4 && !this.met && (w.head -= S.di === DOWN ? dt * 0.4 : dt) <= 0) {
      if (this.startHead(n)) return;
      w.head = 0.4; // no room just here
    }
    if (heat >= 3 && S.di < DOWN && camp.E.defs[S.di].kind !== 'street' && (w.roll -= dt) <= 0) {
      if (this.startRoll(n)) return;
      w.roll = 0.4;
    }
    if (heat >= 3 && (w.corner -= dt) <= 0) {
      if (this.startCorner()) return;
      w.corner = 0.6;
    }
    if (heat >= 5 && this.lamp && b.speed > 16 && b.flat <= 0 && (w.drop -= dt) <= 0) {
      this.what = 'drop';
      this.t = this.hold = 0;
      P.wire.tell('drop');
      camp.E.pop('Spikes from the helicopter. Leave its light', 'warn');
    }
  }

  // ---------- places in the pack ----------
  /** Are there places for k more? If not, the ones furthest behind are told to drop back, and nobody new comes meanwhile */
  room(k, n) {
    const P = this.police;
    let need = n + k - P.pack;
    if (need <= 0) return true;
    this.saving = 3;
    for (const u of P.units) if (u.busy && u.duty === 'leave') need--;
    while (need-- > 0) {
      let far = null;
      for (const u of P.units) if (u.busy && u.h.on && !u.h.out && !u.still && !u.duty && (!far || u.h.gap > far.h.gap)) far = u;
      if (!far) break;
      far.duty = 'leave';
    }
    return false;
  }
  /** Those on their way out of the chase: slower and slower, and gone when nobody can see it */
  leaving(dt) {
    const P = this.police;
    for (const u of P.units) {
      if (!u.busy || !u.h.on || u.h.out || (u.duty !== 'leave' && u.duty !== 'gone')) continue;
      const h = u.h,
        o = h.order;
      if (u.duty === 'leave') {
        o.mode = 'go';
        o.t = P.T;
        o.top = 11;
        o.push = 0;
      } else if (h.dead <= 0) o.top = 14;
      if (h.gap > (h.sees ? 85 : 45)) P.dismiss(u);
    }
  }

  // ---------- the heavy unit ----------
  startHead(n) {
    const P = this.police,
      { camp, T } = P,
      { S, traffic } = camp.E,
      b = camp.body,
      down = S.di === DOWN,
      dir = T.dir,
      L = ROAD[camp.road].len,
      far = down ? 185 + b.speed * 1.5 : clamp((b.speed + CHARGE[0]) * 6.4, 240, 390),
      s = b.s + dir * far,
      edge = down ? 24 : TUN + 40;
    if (b.speed < 14 || abs(sin(b.psi)) > 0.25 || s < edge || s > L - edge) return false;
    // not where you are about to turn, nor where somebody already stands
    if (down && crossAt(camp.road, b.s + dir * 30, 45)) return false;
    const lat = clamp(T.lat, -6, 6);
    // nor with somebody in the lane between: you could not see it coming
    for (const t of traffic) {
      const g = (t.s - b.s) * dir;
      if (t.on && (!down || t.road === camp.road) && abs(t.lat - lat) < 2.2 && g > 15 && (g < (down ? far : 220) || abs(g - far) < 15))
        return false;
    }
    if (!this.room(1, n)) return false;
    const u = P.unit(HEAVY);
    if (!u) return false;
    P.sendOut(u, camp.road, s, lat, CHARGE[+down], -dir);
    u.duty = 'head';
    // the lane beyond where you can see is kept clear for it
    if (!down) for (const t of traffic) if (t.on && abs(t.lat - lat) < 1.8 && (t.s - b.s) * dir > 220 && (s - t.s) * dir > 0) camp.drop(t);
    Object.assign(this, { what: 'head', a: u, t: 0, dir, lat, far, near: far, horn: 0, now: false, hit: false, met: true });
    P.wire.tell('headon', camp.road, s);
    camp.E.P.sfx?.('radio');
    camp.E.pop('Heavy unit coming at you. Change lane late', 'warn');
    this.blast(0.55);
    return true;
  }
  blast(v) {
    this.horn++;
    this.camp_.E.P.blast?.(0, v);
  }
  get camp_() {
    return this.police.camp;
  }
  head(dt) {
    const P = this.police,
      { camp, T } = P,
      b = camp.body,
      u = this.a,
      h = u.h,
      o = h.order,
      g = (h.s - b.s) * this.dir - (h.length + b.length) / 2;
    this.t += dt;
    if (u.felt > 2) this.hit = true;
    const lost = !u.busy || !h.on || h.road !== camp.road || camp.ramps.on;
    if (lost || h.out || this.hit || g < -b.length - h.length || T.dir !== this.dir || this.t > 25 || (b.speed < 6 && g < 60)) {
      const met = this.hit || (!lost && g < 0);
      if (met) {
        P.wire.tell('dodged', !this.hit);
        camp.E.pop(this.hit ? 'Head-on' : 'Past the heavy unit', this.hit ? 'bad' : 'skill');
      } else this.met = false; // you turned off before it came: it may try again
      if (!lost && !h.out) {
        // on down the road, on its own side, and away
        lane(o, -this.dir, 3.4 * this.dir, this.hit ? 0 : 14);
        u.duty = 'gone';
        if (this.hit) {
          h.dead = 5; // its engine has stopped too
          this.daze = DAZE;
        }
      }
      return this.end('head');
    }
    const close = max(4, b.speed + h.speed),
      left = g / close;
    this.near = g;
    this.now = left < COMMIT;
    this.k = clamp(1 - g / this.far, 0, 1);
    if (left > COMMIT) this.lat += clamp(clamp(T.lat, -6.2, 6.2) - this.lat, -SWERVE * dt, SWERVE * dt);
    else if (this.horn < 2) this.blast(1);
    lane(o, -this.dir, this.lat, CHARGE[+(town(camp.E.S.di) === DOWN)], true);
  }

  // ---------- the rolling block ----------
  startRoll(n) {
    const P = this.police,
      { camp, T } = P,
      { traffic } = camp.E,
      b = camp.body,
      dir = T.dir,
      s = b.s + dir * 215,
      L = ROAD[camp.road].len;
    if (b.speed < 18 || abs(sin(b.psi)) > 0.25) return false;
    if (s < TUN + 40 || s > L - TUN - 40 || (dir > 0 ? L - TUN - s : s - TUN) < 260) return false;
    if (!this.room(2, n)) return false;
    const a = P.unit(0);
    if (!a) return false;
    a.busy = true;
    const c = P.unit(P.heat > 3 ? 1 : 0) || P.unit(0);
    a.busy = false;
    if (!c) return false;
    this.pace = max(13, b.speed * 0.6);
    for (const t of traffic) if (t.on && t.lat * dir < 0 && abs(t.s - s) < 30) camp.drop(t);
    P.sendOut(a, camp.road, s, -2.1 * dir, this.pace, dir);
    P.sendOut(c, camp.road, s, -5.4 * dir, this.pace, dir);
    a.duty = c.duty = 'roll';
    Object.assign(this, { what: 'roll', a, b: c, t: 0, dir, near: 215 });
    P.wire.tell('roll', camp.road, s);
    camp.E.P.sfx?.('radio');
    camp.E.pop('Rolling block ahead. Go round them', 'warn');
    return true;
  }
  roll(dt) {
    const P = this.police,
      { camp, T } = P,
      b = camp.body,
      p = this.a.h,
      q = this.b.h;
    this.t += dt;
    const ok = fit(this.a, camp.road) && fit(this.b, camp.road),
      back = (this.dir > 0 ? min(p.s, q.s) : max(p.s, q.s)) - b.s,
      g = back * this.dir - (p.length + b.length) / 2,
      by = max(p.s * this.dir, q.s * this.dir) - b.s * this.dir < -3; // past both
    if (!ok || by || T.dir !== this.dir || this.t > ROLL || g > 330) {
      if (by || !ok) {
        P.wire.tell('rolled');
        if (by) camp.E.pop('Past the rolling block', 'skill');
      }
      return this.end('roll');
    }
    this.near = max(0, g);
    // they let you come up and then slow down together, one beside the other
    if (g > 55) this.pace += clamp(max(13, T.v * 0.55) - this.pace, -4 * dt, 3 * dt);
    else this.pace = max(CRAWL, this.pace - (g < 25 ? 2.6 : 1.4) * dt);
    this.k = clamp(1 - (this.pace - CRAWL) / 14, 0.05, 1);
    const lead = (p.s - q.s) * this.dir * 0.45; // the one in front waits for the other
    lane(p.order, this.dir, -2.1 * this.dir, max(0, this.pace - clamp(lead, -3, 3)));
    lane(q.order, this.dir, -5.4 * this.dir, max(0, this.pace + clamp(lead, -3, 3)));
  }

  // ---------- the push at the rear corner ----------
  startCorner() {
    const P = this.police,
      { camp, T } = P,
      b = camp.body;
    if (b.speed < 17 || b.loose > 0.2 || b.flat > 0 || abs(sin(b.psi)) > 0.2 || camp.tools.aimer) return false;
    if (town(camp.E.S.di) === DOWN && crossAt(camp.road, b.s + T.dir * 40, 62)) return false;
    for (const u of P.units) {
      const h = u.h,
        g = (b.s - h.s) * T.dir;
      if (!u.busy || !h.on || h.out || u.still || u.duty || u.kind === BIKE || u.kind === 0 || h.road !== camp.road) continue;
      if (h.spun > 0 || h.dead > 0 || !h.sees || g < 1 || g > 24 || h.face !== T.dir) continue;
      let side = sg((h.lat - b.lat) * T.dir);
      if (abs(b.lat * T.dir + side * 2) > 6.1) side = -side;
      u.duty = 'corner';
      Object.assign(this, { what: 'corner', a: u, t: 0, side, hold: 0, dir: T.dir });
      P.wire.tell('corner', side, h);
      camp.E.P.sfx?.('radio', 0.6);
      camp.E.pop(`At your rear corner, ${side < 0 ? 'left' : 'right'}. Be ready to counter-steer`, 'warn');
      return true;
    }
    return false;
  }
  corner(dt) {
    const P = this.police,
      { camp, T } = P,
      b = camp.body,
      u = this.a,
      h = u.h,
      o = h.order,
      wide = (h.width + b.width) / 2,
      along = (h.s - b.s) * this.dir,
      gap = (h.lat - b.lat) * this.dir * this.side - wide;
    this.t += dt;
    if (!u.busy || !h.on || h.out || h.spun > 0 || h.dead > 0 || h.road !== camp.road || T.dir !== this.dir || b.speed < 11 || this.t > 7)
      return this.end('corner'); // you braked, ran or shook it off
    const there = along > -5 && along < -1.6 && gap < 0.75;
    if (this.hold < QUARTER[1]) this.hold = there ? this.hold + dt : max(0, this.hold - dt * 2);
    const now = this.hold >= QUARTER[1];
    this.k = clamp(this.hold / QUARTER[1], 0, 1);
    o.mode = 'chase';
    o.t = T;
    o.ds = QUARTER[0];
    o.dl = this.side * (now ? wide - 0.5 : wide + 0.3);
    o.push = now ? 2 : 1.5;
    o.top = 90;
    if (now && there && gap < 0.12) {
      this.shove = SHOVE;
      camp.E.P.sfx?.('hit', 0.6);
      camp.E.pop('Counter-steer', 'bad');
      this.end('corner');
    }
  }
  /** Its nose in your rear corner: the tail goes one way, the nose the other. Wheel the other way and it comes to nothing */
  lean(dt) {
    const b = this.camp_.body;
    this.shove -= dt;
    if (this.shove <= 0) this.after = 1.4;
    if (b.speed < 8) return;
    const turn = this.side, // in your own frame: pushed at the right corner, the nose goes right
      against = clamp(-b.steer * turn, 0, 1);
    b.loose = max(b.loose, 0.8 * (1 - 0.7 * against));
    b.r += turn * 26 * (1 - 1.25 * against) * dt;
    b.w -= turn * 7 * (1 - against) * dt;
  }
  judge() {
    const { camp, T, wire } = this.police,
      b = camp.body,
      kept = b.speed > 9 && cos(b.psi) * this.dir > 0.75 && T.dir === this.dir;
    wire.tell('turned', kept);
    camp.E.pop(kept ? 'You held it' : 'Turned round', kept ? 'skill' : 'bad');
  }

  // ---------- the helicopter's strip ----------
  /** Its light is on you, or at your heels: it trails a quick car by a few metres, and above 170 km/h it falls behind */
  get lamp() {
    const { heli } = this.camp_,
      at = heli.at;
    return heli.on && heli.after === 'player' && heli.power > 0.5 && !at.hid && hypot(at.x - heli.spot.x, at.z - heli.spot.z) < 10.5;
  }
  drop(dt) {
    const P = this.police,
      { camp, T } = P,
      b = camp.body,
      v = max(b.speed, 14);
    this.t += dt;
    // the lamp lags behind a quick car: a blink of dark does not count
    this.hold = this.lamp ? max(0, this.hold - dt) : this.hold + dt;
    if (!camp.heli.on || this.hold > 0.6 || b.speed < 9) {
      camp.E.pop('Out of its light. No spikes', 'good');
      return this.end('drop');
    }
    this.k = clamp(this.t / LAMP, 0, 1);
    if (this.t < LAMP) return;
    const s = b.s + T.dir * (22 + v * 1.8),
      down = town(camp.E.S.di) === DOWN,
      L = ROAD[camp.road].len;
    if (this.t > LAMP + 4) return this.end('drop');
    // never in a corner, a tunnel or on a crossing, where nobody could go round it
    if (down ? crossAt(camp.road, s, 26) || crossAt(camp.road, b.s, 22) : s < TUN + 40 || s > L - TUN - 40) return;
    camp.tools.lay(camp.road, s, clamp(b.lat, -5.2, 5.2), T.dir, 'heli');
    camp.tools.wait = max(camp.tools.wait, 10); // the cars keep theirs in the boot meanwhile
    this.end('drop');
  }

  // ---------- for the Heat box ----------
  /** o: what js/police.js hands to the screen. True when it was filled in */
  hud(o) {
    if (this.shove > 0) {
      o.text = 'Counter-steer';
      o.sub = this.side < 0 ? 'Wheel to the right' : 'Wheel to the left';
      o.k = this.shove / SHOVE;
    } else if (this.what === 'head') {
      o.text = 'Heavy unit';
      o.sub = this.now ? 'Change lane now' : `${Math.round(max(0, this.near) / 10) * 10} m. Change lane late`;
      o.k = this.k;
    } else if (this.what === 'roll') {
      o.text = 'Rolling block';
      o.sub = this.near > 60 ? `${Math.round(this.near / 10) * 10} m` : 'Go round them';
      o.k = this.k;
    } else if (this.what === 'corner') {
      o.text = this.side < 0 ? 'Rear corner, left' : 'Rear corner, right';
      o.sub = 'Brake, or be ready';
      o.k = this.k;
    } else if (this.what === 'drop') {
      o.text = 'Spikes above';
      o.sub = 'Leave its light';
      o.k = this.k;
    } else return false;
    o.state = 'lock';
    return true;
  }
}
