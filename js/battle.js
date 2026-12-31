// Highway battles: flash your lights at a rival in free roam and race from where you are. Rules only: campaign.js moves the cars and draws them.
import { clamp } from './kit.js';
import { DOWN, SWAP, WALL } from './net.js';
import { profile } from './drive.js';
import { HULL, box, collide } from './crash.js';
import { RIVALS, CLASSES, rivalsFor } from './career.js';
export const WIN = 200, // metres ahead that end it
  FAR = 5000; // or the leader after this many
const REACH = 25,
  ROLL = 80 / 3.6,
  CRUISE = [21, 25],
  AHEAD = 390, // where a rival joins the road, out of sight
  LINE_UP = 3,
  FORK_ZONE = 20; // round the middle of a tunnel, where the kerb lane leads downtown

/** A rival in the shape collide() wants the player's body in */
const them = {
  s: 0,
  lat: 0,
  psi: 0,
  v: 0,
  vl: 0,
  r: 0,
  length: 0,
  width: 0,
  off: 0,
  spec: null,
  along() {
    return this.v;
  },
  across() {
    return this.vl;
  },
  setRoad(v, vl) {
    this.v = v;
    this.vl = vl;
  },
};

/** C is the Campaign. One battle at a time, on the loop only. */
export class Battles {
  constructor(C) {
    this.C = C;
    this.now = null; // the battle being lined up or driven: {r, stake, phase, t, wait, still, back, at}
    this.near = null; // the rival who would see your lights
    this.last = null; // the result card
    this.shut = false; // the tunnel forks stay closed until the player is out of the tunnel
    this.wait = 9;
    this.seen = [];
  }
  get on() {
    return !!this.now;
  }
  /** How far ahead of the player a rival is, the short way round the loop */
  gap(r) {
    const { C } = this,
      L = C.loop,
      d = (r.g - C.G(C.E.S.di, C.body.s)) % L;
    return d > L / 2 ? d - L : d < -L / 2 ? d + L : d;
  }

  // ---------- rivals out for a drive ----------
  /** Behind a fade: build the cars of the next rivals, so nothing is built while driving */
  ready() {
    const { career } = this.C;
    this.wait = Math.min(this.wait, 9);
    this.near = null;
    if (!career.car) return;
    for (let i = 0; i < 2; i++) {
      const id = this.next(() => true);
      if (id) this.C.poolCar(career.rivalCar(id).car);
      this.seen.push(id);
    }
    this.seen.splice(-2);
  }
  /** Who comes along next: whoever has been away longest */
  next(ok) {
    const { C, seen } = this;
    let best = null,
      age = 1e9;
    for (const id of rivalsFor(C.career.chapter())) {
      if (C.rivals.some(r => r.r.id === id) || !ok(id)) continue;
      const a = seen.lastIndexOf(id) + Math.random() * 0.5;
      if (a < age) {
        age = a;
        best = id;
      }
    }
    return best;
  }
  spawn() {
    const { C } = this,
      { traffic } = C.E,
      id = this.next(x => C.spare(C.career.rivalCar(x).car));
    if (!id) return;
    const [di, s] = C.where(C.G(C.E.S.di, C.body.s) + AHEAD),
      lat = this.inFork(di, s, 200) || Math.random() < 0.5 ? -2.1 : -5.4;
    if (di === C.E.S.di && traffic.some(t => t.on && Math.abs(t.s - s) < 26 && Math.abs(t.lat - lat) < 2)) {
      this.wait = 1;
      return;
    }
    const r = this.add(id, di, s, lat);
    r.v = r.cruise;
    this.seen.push(id);
    if (this.seen.length > 20) this.seen.shift();
  }
  add(id, di, s, lat) {
    const { C } = this;
    C.wet = C.E.S.rain > 0.5 ? 1 : 0;
    C.g0 = 0;
    C.addRival(RIVALS[id], { di, chapter: C.career.chapter() }, s, lat, 0);
    const r = C.rivals[C.rivals.length - 1];
    r.cruise = CRUISE[0] + Math.random() * (CRUISE[1] - CRUISE[0]);
    r.goal = r.cruise;
    r.hold = null;
    r.haz = 0;
    r.tired = false;
    return r;
  }
  remove(r) {
    r.o.group.visible = false;
    this.C.rivals.splice(this.C.rivals.indexOf(r), 1);
  }
  inFork(di, s, more) {
    return s < SWAP + FORK_ZONE + more || s > this.C.paths[di].len - SWAP - FORK_ZONE - more;
  }
  prof(r) {
    return r.prof[Math.floor(r.g / 5) % r.prof.length];
  }
  /** Every step of free roam, before the cars move */
  update(dt) {
    const { C } = this,
      { S } = C.E;
    if (this.last && (this.last.t -= dt) <= 0) this.last = null;
    if (S.di >= DOWN || C.ramps.on) {
      this.near = null;
      this.shut = false;
      if (C.rivals.length) C.clearRivals();
      return;
    }
    if (this.shut && !this.now && S.tun < 0.5) {
      this.shut = false;
      C.marks();
    }
    const b = C.body,
      fwd = Math.cos(b.psi) > 0;
    let best = 1e9;
    this.near = null;
    for (let i = C.rivals.length - 1; i >= 0; i--) {
      const r = C.rivals[i];
      if (r.haz > 0) r.haz -= dt;
      if (this.now?.r === r) continue;
      const gap = this.gap(r);
      if (gap < -260 || gap > 750) {
        this.remove(r);
        continue;
      }
      r.goal = Math.min(r.cruise, this.prof(r) * 0.8);
      if (r.nicked) {
        r.haz = 1; // a wreck at the kerb
        continue;
      }
      const [di, s] = C.where(r.g);
      r.hold = !this.shut && this.inFork(di, s, 70) ? -2.1 : null; // the lane that stays on the loop
      if (fwd && !r.tired && gap > -b.length - 3 && gap < REACH + r.len && Math.abs(gap) < best) {
        best = Math.abs(gap);
        this.near = r;
      }
    }
    if (this.now) {
      this.near = null;
      this.fight(dt);
      return;
    }
    if (!C.idle) {
      this.near = null;
      return;
    }
    if (!fwd || b.speed < 8 || (this.wait -= dt) > 0) return;
    this.wait = 15 + Math.random() * 25;
    if (C.rivals.length < (S.di === 1 ? 2 : 1)) this.spawn();
  }

  /** After the cars have moved: rivals on the road are solid to traffic and to each other */
  knocks(dt) {
    const { C } = this,
      { S, traffic } = C.E;
    if (S.di >= DOWN || C.ramps.on) return;
    for (const r of C.rivals) {
      if (!r.o.group.visible) continue;
      const s = C.local(r.g);
      Object.assign(them, {
        s,
        lat: r.lat,
        psi: r.psi,
        v: r.v,
        vl: r.vl,
        r: 0,
        length: r.len,
        width: r.wid,
        off: HULL[r.r.car][2],
        spec: r.spec,
      });
      let hit = 0;
      for (const t of traffic) {
        if (!t.on || Math.abs(t.s - s) > 14) continue;
        Object.assign(box, { s: t.s, lat: t.lat, v: t.v, vl: t.vl, r: 0, len: t.body, wid: t.wid, off: t.off * t.dir, mass: t.mass });
        box.psi = t.yaw + Math.atan2(t.vl, Math.max(6, Math.abs(t.v))) * t.dir;
        const h = collide(them, box, dt);
        if (!h) continue;
        hit = Math.max(hit, h.v, 0.01);
        C.takedown.struck(r, h.v);
        t.s = box.s;
        t.lat = clamp(box.lat, t.wid / 2 - WALL, WALL - t.wid / 2);
        t.v = box.v;
        t.vl = box.vl;
        if (h.v > 2.5) {
          t.stun = 2.2;
          t.spin = box.r;
          t.side = 9;
        }
      }
      for (const o of C.rivals) {
        if (o === r) break; // each pair once
        const q = C.local(o.g);
        Object.assign(box, {
          s: q,
          lat: o.lat,
          psi: o.psi,
          v: o.v,
          vl: o.vl,
          r: 0,
          len: o.len,
          wid: o.wid,
          off: HULL[o.r.car][2],
          mass: o.mass,
        });
        const h = Math.abs(q - s) < 14 && collide(them, box, dt);
        if (!h) continue;
        hit = Math.max(hit, h.v, 0.01);
        this.shift(o, box.s - q, box.lat, box.v, box.vl);
      }
      if (hit) this.shift(r, them.s - s, them.lat, them.v, them.vl);
    }
  }
  shift(r, ds, lat, v, vl) {
    r.g = (r.g + ds + this.C.loop) % this.C.loop;
    r.gone += ds;
    r.lat = clamp(lat, r.wid / 2 - WALL, WALL - r.wid / 2);
    r.v = Math.max(0, v);
    r.vl = vl;
  }

  // ---------- asking ----------
  /** The player has flashed the headlights */
  ask() {
    const r = this.near,
      { C } = this;
    if (!r || !C.idle) return;
    const c = C.career,
      rank = x => Math.min(CLASSES.indexOf('S'), CLASSES.indexOf(x.class)), // a class X car is met as S was
      step = rank(c.rating()) - rank(c.rivalRating(r.r.id)),
      no = step >= 3 ? 'That car is too fast for me.' : step <= -2 ? 'Come back with a faster car.' : null;
    if (no) {
      r.tired = true;
      this.near = null;
      C.E.pop(`${r.r.name}: ${no}`, 'bad');
      C.E.P.sfx?.('back');
    } else this.challenge(r.r.id);
  }
  /** Start a battle against this rival from where the player is, in free roam on the loop. stake: yen for winning, or nothing for the usual amount. Returns true if it began. */
  challenge(rivalId, stake) {
    const { C } = this,
      { S, traffic, P } = C.E,
      b = C.body;
    if (this.now || C.mode !== 'roam' || S.di >= DOWN || C.ramps.on || !RIVALS[rivalId] || !C.career.car) return false;
    let r = C.rivals.find(x => x.r.id === rivalId);
    if (!r) {
      const lat = b.lat < -3.75 ? -2.1 : -5.4,
        s = clamp(b.s + 1, 3, C.path.len - 3);
      for (const t of traffic) if (t.on && Math.abs(t.s - s) < 16 && Math.abs(t.lat - lat) < 2.4) C.drop(t);
      r = this.add(rivalId, S.di, s, lat);
      r.v = Math.max(0, b.along());
    }
    for (const o of C.rivals) if (o !== r) o.tired = true;
    // they remember: a little faster for every battle you are ahead by, five at most
    const { won, lost } = C.career.record(rivalId),
      up = clamp(won - lost, 0, 5);
    r.pace = (0.83 + (r.skill - 0.75) * 0.06 + up * 0.012) * C.house.pace(); // and the house rules (js/rules.js)
    r.prof = profile(r.spec, g => C.curveG(g), C.loop, { skill: r.skill + up * 0.006, wet: S.rain > 0.5 ? 1 : 0 });
    r.haz = 1.6;
    r.tired = true;
    C.takedown.reset();
    r.push = r.down = r.wary = undefined; // a new battle is a new start
    C.takedown.ready(r, null);
    this.now = {
      r,
      stake,
      top: 18 + r.spec.gears.at(-1) * 0.45,
      pull: 0.8 + (r.skill - 0.75) * 0.06 + up * 0.02,
      phase: 'line',
      t: LINE_UP,
      wait: 30,
      still: 0,
      back: 0,
      at: null,
    };
    this.near = this.last = null;
    this.shut = true;
    C.marks();
    P.sfx?.('ok');
    return true;
  }

  // ---------- the battle ----------
  fight(dt) {
    const { C, now } = this,
      { P } = C.E,
      { r } = now,
      b = C.body,
      v = b.along();
    if (now.phase === 'line') {
      const gap = this.gap(r),
        fit = v > 14 && v < 32 && Math.abs(gap) < 30;
      r.goal = clamp(Math.max(v, 3) - gap * 0.5, 0, 30);
      if (r.hold == null || b.lat < -4.2 || b.lat > -3.3) r.hold = b.lat < -3.75 ? -2.1 : -5.4;
      if (fit) {
        const c = Math.ceil(now.t);
        if (C.count !== c && c > 0) {
          C.count = c;
          P.sfx?.('count');
        }
        now.t -= dt;
      } else {
        now.t = LINE_UP;
        if (typeof C.count === 'number') C.count = null;
        if ((now.wait -= dt) <= 0) return this.stop('Called off');
      }
      if (now.t > 0) return;
      now.phase = 'run';
      C.count = 'GO';
      C.goT = 1;
      C.gone = 0;
      r.gone = gap;
      r.hold = null;
      now.at = { di: C.E.S.di, s: b.s };
      P.sfx?.('go');
      P.intensity?.(0.8);
      return;
    }
    const lead = C.gone - r.gone;
    // someone in front eases off a little; someone behind gets hardly any help, or the gap could never open
    const ease = lead < 0 ? clamp(1 + (lead + 10) * 0.0032, 0.55, 1) : Math.min(1 + lead * 0.0001, 1.01);
    // now.top: as fast as they dare among other cars
    r.goal = Math.min(this.prof(r), now.top) * r.pace * ease;
    r.pull = now.pull * ease;
    now.still = b.speed < 1.5 ? now.still + dt : 0;
    now.back = Math.cos(b.psi) < -0.2 && b.speed > 4 ? now.back + dt : 0;
    if (now.still > 4) return this.end(false, 'You pulled over');
    if (now.back > 1.5) return this.end(false, 'You turned back');
    if (r.harm?.out) return this.end(true, 'Their car is wrecked');
    if (Math.abs(lead) >= WIN || Math.max(C.gone, r.gone) >= FAR) this.end(lead >= 0);
  }
  /** No result: nobody lined up */
  stop(why) {
    const { C, now } = this;
    this.now = null;
    now.r.hold = null;
    if (typeof C.count === 'number') C.count = null;
    C.marks();
    C.E.pop(why, 'bad');
  }
  end(won, why) {
    const { C, now } = this,
      { r } = now,
      { P } = C.E,
      pay = C.career.battle(r.r.id, won, now.stake);
    this.now = null;
    this.wait = 30;
    const scars = won ? C.scar('b:' + r.r.id) : 0;
    if (scars) C.E.pop(`${scars} ${scars > 1 ? 'scars' : 'scar'} for the gold tree`, 'good');
    C.mail.raced(null, won, [r.r.id]); // they may ring about it
    r.haz = 1.6;
    this.last = { t: 6, won, why, name: r.r.name, jp: r.r.jp, line: won ? r.r.after : r.r.before, ...pay };
    P.sfx?.(won ? 'win' : 'lose');
    P.intensity?.(0.6);
    C.marks();
    C.save();
  }
  /** Free roam is being left, or the rivals are taken off the road: a battle under way is given up */
  drop() {
    const { now, C } = this;
    this.near = this.last = null;
    this.shut = false;
    if (!now) return;
    this.now = null;
    if (C.count != null) C.count = null;
    if (now.phase !== 'run' || !C.career.car) return;
    C.career.battle(now.r.r.id, false);
    C.save();
    C.E.pop('You gave up the battle', 'bad');
  }
  /** For the driving screen: the battle, or its result for a moment */
  hud() {
    const { now, C } = this;
    if (now) return { name: now.r.r.name, gap: now.phase === 'run' ? C.gone - now.r.gone : null };
    return this.last;
  }
}
