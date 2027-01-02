// Takedowns: in a race or a highway battle, push a rival into traffic or a wall and he spins out for some seconds. In
// "Shake them" the police can be taken down the same way. A short slow shot of it from the side, fans and a little nitro,
// and after that the rival keeps away from you. Nothing here does anything until the player has pushed somebody: a clean
// drive is exactly the drive it was. What a blow does to a car for good is its harm (js/harm.js): a rival spins out as before and drives on,
// damaged, and after two or three he is wrecked and out of the race; a police car is out when its engine, its frame or two wheels are gone. Everything that changes while driving is a plain number, so rewind can take it back
// (world in rewind.js). The rules at the top are pure and run in Node (tools/takedown.mjs).
import { clamp } from './kit.js';
import { DOWN, WALL, SWAP, crossAt } from './net.js';
import { EVENTS } from './career.js';
import { duelRoad } from './passdrive.js';
import { whole, force, strike, cool, SLAM, STOUT, BOSS } from './harm.js';

export const PUSH = 2, // seconds a push counts
  OUT = 3.5, // seconds a rival is out
  GUARD = 2, // and after that cannot be taken down again for this long
  SPIN = 1.4, // of OUT: turning round, then
  STAND = 1.2, // standing askew, and the rest straightening up
  SHOT = 0.395, // seconds of the game the slow shot lasts: under 1.2 of yours
  SLOW = 1 / 3,
  LONG = 1.2, // and never longer than this by the clock on the wall
  APART = 15, // seconds between two shots
  LATE = 1.2, // a shot waits this long for a safe moment, then is left out
  SIDE = 1.5, // m/s sideways into him that is a push
  LOOSE = 0.6, // seconds a shoved rival cannot steer back
  SHUNT = 5, // m/s faster into his tail, on the gas
  MEANT = 0.6, // and into his side only with the wheel held at least this far towards him
  NITRO = 0.6, // seconds of nitro
  THREE = 150, // fans for the third in one race
  WRECK = 60, // and for a rival wrecked
  KERB = -6.5, // where a wreck rolls to
  TOWED = 420; // metres from you, and it is taken away

/** Tougher than the rest, and they never lose hold of the car, in any race or battle they turn up in */
export const BOSSES = new Set([...EVENTS.filter(e => e.boss).flatMap(e => e.rivals || []), 'shadow', 'onda']); // and who learns you, and the keeper
export const fans = chapter => 30 + 10 * clamp(chapter | 0, 1, 5);

/**
 * Was that contact the player's push? Everything in the road's frame before the blow: vs, vl the player's speed along and
 * across, ov, ovl the other car's, ds, dl from the player to him, long, wide: lengths and widths, halves added, and what
 * the player was asking of the car (steer: + = right). A bump is not a push: it takes the wheel held towards him, or the
 * gas held into his tail.
 * Returns null, or {side: the speed sideways into him, signed (+ = to the right), 0 for a shunt from behind}.
 */
export function push(vs, vl, ov, ovl, ds, dl, long, wide, steer, gas, brake) {
  if (Math.abs(dl) / wide > Math.abs(ds) / long) {
    const way = dl < 0 ? -1 : 1,
      mine = vl * way,
      his = -ovl * way;
    return steer * way >= MEANT && mine >= SIDE && mine > his && mine + his >= SIDE ? { side: mine * way } : null;
  }
  // nose to tail: only the car behind can do it, and only going the same way
  return gas > 0.5 && !(brake > 0.3) && ds > 0 && vs - ov >= SHUNT && ov > 0 ? { side: 0 } : null;
}

const ease = k => k * k * (3 - 2 * k);
/** How far a car that is out has turned from the way it was going, after e seconds (spin: +1 or -1) */
export function turned(e, spin) {
  const full = Math.PI * 2 + 1; // once round and a bit
  if (e < 0 || e >= OUT) return 0;
  if (e < SPIN) return spin * full * ease(e / SPIN);
  if (e < SPIN + STAND) return spin * (full - Math.PI * 2);
  return spin * (full - Math.PI * 2) * (1 - ease((e - SPIN - STAND) / (OUT - SPIN - STAND)));
}
/** The speed it wants, after e seconds: sliding to a walking pace, then on again */
export const limp = (e, v, dt) => (e < SPIN + STAND ? Math.min(v, Math.max(e < SPIN ? 7 : 2, v - 13 * dt)) : 1e9);

/**
 * May the player's car be left to hold its lane for the next `time` seconds? me: {v, lat, len, wid}, cars: [{ds, dl, v, vl,
 * len, wid, brake}], v along the player's way, brake: how hard it is stopping. Nothing may come within a margin of it.
 */
export function clear(me, cars, time = 1.8, lat = me.lat) {
  for (const c of cars) {
    const long = (me.len + c.len) / 2 + 0.6,
      wide = (me.wid + c.wid) / 2 + 0.35;
    for (let t = 0; t <= time + 1e-9; t += 0.1) {
      const stop = c.brake ? Math.min(t, Math.max(0, c.v) / c.brake) : t,
        ds = c.ds + c.v * stop - (c.brake ? (c.brake * stop * stop) / 2 : 0) - me.v * t,
        // the player's car takes a moment to move over
        dl = c.dl + (c.vl || 0) * Math.min(t, 0.6) - (lat - me.lat) * Math.min(1, t / 0.35);
      if (Math.abs(ds) < long && Math.abs(dl) < wide) return false;
    }
  }
  return true;
}

const KEY = 'mayonaka.takedown';
const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Takedown {
  constructor(camp) {
    this.camp = camp;
    let off = false;
    try {
      off = localStorage[KEY] === 'off';
    } catch {}
    this.shots = !off; // the setting
    this.calm = still;
    this.reset();
    this.film = null;
    this.slowed = false;
    this.list = [];
    this.cam = (road, st) => this.shoot(road, st);
    // the police (js/chase.js tells it): a unit put out, a road block passed at its gap, the moment a chase is lost
    camp.police?.wire.listen((kind, a, b) => {
      if (kind === 'out' && a.frail) return; // the rider of a white bike only pulls over: nothing to look at
      if (kind === 'out') this.ask(0, a);
      else if (kind === 'through' && a) this.ask(1, b);
      else if (kind === 'away') this.ask(2, null);
    });
  }
  /** A slow shot of something the police did or had done to them. kind: 0 from beside the car h, 1 and 2 looking back past your own */
  ask(kind, h) {
    if (!this.shots || this.calm || this.cool > 0 || this.t > 0 || this.wait > 0) return;
    const i = h ? this.camp.hostiles.indexOf(h) : -1;
    if (i < 0 && !kind) return;
    this.kind = kind;
    this.who = i < 0 ? -1e6 : -i - 1; // nobody: the shot of a chase lost needs no other car
    this.wait = LATE;
  }
  /** The setting, kept in this browser */
  set(on) {
    this.shots = on;
    try {
      localStorage[KEY] = on ? 'on' : 'off';
    } catch {}
    if (!on) this.stop();
  }
  /** A new race or battle */
  reset() {
    this.n = 0; // takedowns in it
    this.t = 0; // seconds of the slow shot left
    this.cool = 0; // until another shot may start
    this.wait = 0; // for a safe moment to start one
    this.who = 0; // rivals[who], or hostiles[-who - 1]
    this.kind = 0; // of shot: 0 beside the car that was hit; for the police also 1 past a road block, 2 a chase lost
    this.lat = 0; // where the car is held
    this.cs = 0; // the camera's place on the road
    this.cl = 0;
    this.real = 0;
    this.rest?.();
  }
  /** Give the clock and the camera back, without forgetting anything: also while rewinding */
  rest() {
    this.film = null;
    if (!this.slowed) return;
    this.slowed = false;
    this.camp.pace = 1;
    if (this.camp.E.rig) this.camp.E.rig.snap = true;
  }
  stop() {
    this.t = this.wait = 0;
    this.rest();
  }

  // ---------- damage ----------
  /** May this one be damaged at all in this event? Whoever you race: in a field, a duel of any kind, a drag race or a tandem */
  mortal(r, ev = this.camp.ev) {
    return !ev || ev.type === 'race' || ev.type === 'duel' || !!ev.lead || ev.duty === 'join';
  }
  /** Does this one keep hold of his car when he is shoved into something? A boss, and anybody with only you to race: one spin would settle it */
  firm(r, ev = this.camp.ev) {
    return BOSSES.has(r.r.id) || ev?.type === 'duel' || !!ev?.lead;
  }
  /** How much of a blow gets through to him */
  tough(r) {
    return this.camp.hot?.bite ?? (BOSSES.has(r.r.id) ? BOSS : STOUT);
  }
  /** A new race or battle: a whole car, or null for one that nothing hurts */
  ready(r, ev) {
    r.harm = this.mortal(r, ev) ? (r.harm ? whole(r.harm) : whole()) : null;
    r.nicked = r.kerbed = r.towed = 0;
  }
  /** A blow of strength a to rival r. f, l: where on his car, 1 forward, 1 right. mine: yours */
  dent(r, a, f, l, mine = true) {
    if (r.harm && strike(r.harm, a, f, l, mine)) this.wreck(r);
  }
  /** His car is finished: he rolls to the kerb, and is out of the race */
  wreck(r) {
    const c = this.camp;
    if (r.nicked) return;
    if (c.hot) return c.hot.nick(r, null, true);
    if (c.duo) return void (r.nicked = 1); // js/tandem.js ends the run
    r.veer = null;
    r.nicked = r.haz = r.kerbed = 1;
    r.hold = KERB;
    r.stun = r.push = 0;
    c.career.state.fans += WRECK;
    c.rewind.bank(0, WRECK);
    c.E.pop(`${r.r.name} is out, car wrecked  +${WRECK} fans`, 'cash');
  }
  /** A wreck: the speed it still rolls at (js/campaign.js). Off the road first, then it stands; far behind you it is taken away */
  roll(r, dt) {
    const over = Math.abs(r.lat - KERB);
    r.hold = KERB;
    if (over > 0.8) r.sore = 1;
    return over > 0.8 ? Math.max(5, r.v - 6 * dt) : Math.max(0, r.v - 5 * dt);
  }
  tow(r) {
    const c = this.camp;
    if (!r.towed && Math.abs(r.gone - c.gone) > TOWED) r.towed = 1;
    if (r.towed) r.g = (c.G(c.E.S.di, c.body.s) + c.loop / 2) % c.loop; // nobody meets him on the next lap
  }

  // ---------- who can ----------
  /** May this rival be pushed, and the push count? Some are worn down by it but keep hold of the car: `firm` */
  counts(r) {
    const c = this.camp,
      ev = c.ev,
      now = c.battle.now;
    if (now) return now.phase === 'run' && now.r === r;
    return c.mode === 'run' && !!ev && this.mortal(r, ev) && !r.done && !r.nicked;
  }
  get police() {
    return this.camp.mode === 'run' && this.camp.ev?.type === 'shake';
  }
  /** A chase in free roam, or a race the police have joined: there a shove that is meant puts a police car out for the rest of it */
  get roam() {
    const c = this.camp;
    if (c.hot) return c.hot.on;
    return c.mode === 'roam' && c.police.state === 'chase' && !c.jump?.on;
  }

  // ---------- pushes and what they lead to ----------
  /** The player has touched rival r. Arguments as for push(), taken before the blow */
  touched(r, vs, vl, ov, ovl, ds, dl, psi, hit) {
    if (r.dir < 0) {
      // down a road: everything as the two of you see it, forward and right
      [vs, vl, ov, ovl, ds, dl] = [-vs, -vl, -ov, -ovl, -ds, -dl];
      if (Math.cos(psi) < 0) psi -= Math.PI;
    }
    const b = this.camp.body,
      i = this.camp.inp,
      p = push(vs, vl, ov, ovl, ds, dl, (b.length + r.len) / 2, (b.width + r.wid) / 2, i.steer, i.gas, i.brake);
    // nothing counts while the car is not in your hands
    if (this.t > 0 || !this.counts(r)) return;
    // any blow of yours leaves its mark where it landed. One who runs into you himself has nothing from it, but in a police car all count
    const long = (b.length + r.len) / 2,
      door = Math.abs(dl) / ((b.width + r.wid) / 2) > Math.abs(ds) / long,
      yours = door ? (vl + ovl) * dl > 0 : ds > 0,
      co = Math.cos(psi),
      si = Math.sin(psi);
    if (this.camp.hot?.bite || yours)
      this.dent(
        r,
        force(hit, 'player', this.tough(r)) * (this.camp.ramming ?? 1),
        -(ds * co + dl * si) / r.len,
        (ds * si - dl * co) / r.wid,
      );
    if (!p || r.nicked) return;
    if (this.camp.duo) return this.slam(r, p.side); // he is on his recorded line and goes into no wall: the shove itself is the blow
    // round a corner downtown both cars are moving across the road and everybody's wheel is over: no side push there
    const cr = this.camp.cr;
    if (p.side && cr && cr.bent(1)) return;
    r.push = PUSH;
    // a shunt must not forget a shove a moment before it
    if (p.side || !(r.shove && r.push > 0)) r.shove = p.side;
  }
  /** A pushed rival has run into a car: hit, how hard, rel, how much faster or slower than it he was */
  struck(r, hit, rel = 0) {
    if (hit > 1.5 || rel > 8) this.down(r);
  }
  /** The heavy blow of a shove that worked: on the side he was pushed to; from behind, on the nose */
  slam(r, side) {
    this.dent(r, SLAM * this.tough(r) * (this.camp.ramming ?? 1), side ? 0.3 : 1, side ? Math.sign(side) : 0);
  }
  down(r) {
    if (!(r.push > 0) || r.down > -GUARD || !this.counts(r)) return;
    r.push = 0;
    if (this.firm(r)) return this.slam(r, r.shove);
    r.down = OUT;
    r.spin = r.shove < 0 || (!r.shove && r.lat < 0) ? -1 : 1;
    r.wary = 1;
    r.stun = 0;
    r.sore = OUT + 2; // traffic stops for him
    r.crashes = (r.crashes || 0) + 1;
    this.slam(r, r.shove);
    this.won(this.camp.rivals.indexOf(r), 'Takedown', this.camp.ev?.chapter ?? this.camp.career.chapter());
  }
  /** The player has driven into police car h (pursuit.js) */
  shoved(h, v) {
    if (!(this.police || this.roam) || v < 2 || h.out || this.t > 0) return;
    // as with a rival, it has to be meant: the wheel towards it, or the gas into the back of it
    const b = this.camp.body,
      i = this.camp.inp,
      p = this.place(h),
      way = (p.lat - b.lat) * Math.cos(b.psi) < 0 ? -1 : 1,
      behind = (p.s - b.s) * Math.cos(b.psi) > (b.length + p.len) / 3;
    if (i.steer * way >= MEANT || (behind && v >= SHUNT && i.gas > 0.5 && !(i.brake > 0.3))) h.tdT = PUSH;
  }
  /** and it has hit a wall or a car. Returns the least that this does to it (js/harm.js), or nothing if it was no work of yours */
  slammed(h, v) {
    if (this.roam && h.tdT > 0 && v >= 2.5 && !h.out) {
      // when that puts it out js/police.js sees it, says so, and the slow shot follows from there
      h.tdT = 0;
      h.spun = Math.max(h.spun, 1.5);
      h.r += (h.r < 0 ? -1 : 1) * 2;
      return SLAM;
    }
    if (!this.police || !(h.tdT > 0) || h.tdDown > -GUARD || v < 2.5) return 0;
    h.tdT = 0;
    h.tdDown = OUT;
    h.spun = Math.max(h.spun, OUT);
    h.dead = Math.max(h.dead || 0, OUT);
    h.r += (h.r < 0 ? -1 : 1) * 2.5;
    this.won(-this.camp.hostiles.indexOf(h) - 1, 'Police car spun out', this.camp.ev.chapter);
    return SLAM;
  }
  won(who, what, chapter) {
    const c = this.camp,
      b = c.body,
      pay = fans(chapter);
    this.n++;
    if (who >= 0 && !c.job?.patrol) c.tale?.takedown(c.rivals[who].r.id);
    c.career.tell?.('takedown', { who: who >= 0 ? c.rivals[who].r.id : null });
    const bonus = this.n === 3 ? THREE : 0;
    c.career.state.fans += pay + bonus;
    c.rewind.bank(0, pay + bonus); // a rewind takes them back
    if (b.spec.nitro) b.nitro = Math.min(b.spec.nitro, b.nitro + NITRO);
    c.E.P.sfx?.('bank');
    c.E.pop(`${what}  +${pay} fans`, 'cash');
    if (bonus) c.E.pop(`Three takedowns  +${bonus} fans`, 'cash');
    this.who = who;
    this.kind = 0;
    this.wait = this.shots && !this.calm && !(this.cool > 0) ? LATE : 0;
  }
  target() {
    return this.who >= 0 ? this.camp.rivals[this.who] : this.camp.hostiles[-this.who - 1];
  }

  /** A rival just shoved sideways: the speed he is still carried at (+ = right), or null once he has hold of the car again */
  adrift(r) {
    const left = r.push - (PUSH - LOOSE);
    return left > 0 && r.shove ? clamp(r.shove * 1.2, -5, 5) * (0.5 + (0.5 * left) / LOOSE) : null;
  }

  // ---------- rivals while they are out, and after ----------
  /** Seconds since rival r was taken down, or -1 */
  out(r) {
    return r.down > 0 ? OUT - r.down : -1;
  }
  angle(r) {
    return turned(this.out(r), r.spin);
  }
  /** Room a turned car takes to each side of its middle */
  room(r) {
    const a = this.angle(r);
    return (Math.abs(Math.sin(a)) * r.len + Math.abs(Math.cos(a)) * r.wid) / 2;
  }
  /** What it costs a wary rival to drive at `lat` when the player is g metres ahead of him, there at `me` */
  shy(r, lat, g, me) {
    if (!r.wary || Math.abs(g) > 18) return 0;
    return Math.max(0, 4.2 - Math.abs(lat - me)) * 3;
  }

  // ---------- where everything is, seen from the player's road ----------
  /** Metres along the player's road and right of its middle for a place in the world */
  flat(x, z) {
    const c = this.camp,
      b = c.body,
      a = c.path.at(b.s).a,
      o = c.path.pos(b.s, 0),
      dx = x - o.x,
      dz = z - o.z;
    return { s: b.s + dx * Math.sin(a) - dz * Math.cos(a), lat: dx * Math.cos(a) + dz * Math.sin(a), a };
  }
  /** A rival or police car: {s, lat, v, len, wid}, v along the player's road */
  place(x) {
    const c = this.camp,
      b = c.body;
    if (x.cs) {
      // police: its own place in the world
      const p = this.flat(x.cs.x, x.cs.z);
      return { s: p.s, lat: p.lat, v: x.speed * Math.cos(x.cs.h - p.a), len: x.length, wid: x.width };
    }
    if (c.cr) {
      const p = this.flat(x.city.x, x.city.z);
      return { s: p.s, lat: p.lat, v: x.v * Math.cos(x.city.h - p.a), len: x.len, wid: x.wid };
    }
    const L = c.loop;
    let d = (((x.g - c.G(c.E.S.di, b.s)) % L) + L) % L;
    if (d > L / 2) d -= L;
    return { s: b.s + d, lat: x.lat, v: x.v, len: x.len, wid: x.wid };
  }
  /** Every car the player could run into during the shot, as clear() wants them */
  around() {
    const c = this.camp,
      b = c.body,
      face = Math.cos(b.psi) < 0 ? -1 : 1,
      list = this.list,
      it = this.target();
    list.length = 0;
    const add = (s, lat, v, len, wid, brake = 0, vl = 0) => {
      const ds = (s - b.s) * face;
      if (Math.abs(ds) < 90) list.push({ ds, dl: (lat - b.lat) * face, v: v * face, len, wid, brake, vl: vl * face });
    };
    const down = c.E.S.di === DOWN;
    for (const t of c.E.traffic) {
      if (!t.on || (this.who < 0 && c.hostiles.some(h => h.o === t.o))) continue;
      if (!down) add(t.s, t.lat, t.v, t.len, t.wid || 1.8, 0, t.vl || 0);
      else if (t.cs) {
        const p = this.flat(t.cs.x, t.cs.z);
        add(p.s, p.lat, t.v * t.dir * Math.cos(t.cs.h - p.a), t.len, t.wid || 1.8);
      }
    }
    for (const x of [...c.rivals, ...c.hostiles]) {
      if (x.on === false) continue;
      const p = this.place(x),
        hit = x === it;
      // the one spinning out needs more room, and is stopping hard
      add(p.s, p.lat, p.v, p.len, hit ? p.wid + 0.9 : p.wid, hit ? 12 : 0, x.city ? 0 : x.vl || 0);
    }
    return list;
  }
  /** Is this a moment the car may be left to itself? Returns the lane to hold, or null */
  calmMoment() {
    const c = this.camp,
      { S } = c.E,
      b = c.body,
      v = b.speed;
    if (S.di > DOWN || c.ramps.on || c.door.busy || b.rev || v < 10 || b.hit) return null;
    if (c.inp.brake > 0.3 || c.inp.hand > 0.3 || Math.abs(b.beta) > 0.13 || (b.loose || 0) > 0.25) return null;
    const off = Math.asin(clamp(Math.sin(b.psi), -1, 1));
    if (Math.abs(off) > 0.2) return null;
    const path = c.path,
      face = Math.cos(b.psi) < 0 ? -1 : 1;
    // nothing sharp ahead
    for (let d = 0; d <= v * 1.6; d += 8) if (Math.abs(path.curve(b.s + face * d)) * v * v > b.spec.grip * 9.81 * 0.45) return null;
    if (S.di === DOWN) {
      for (let d = -5; d <= v * 2 + 15; d += 10) if (crossAt(c.road, b.s + face * d, 0)) return null;
      if (c.cr && c.cr.bent(v * 2 + 10)) return null;
    } else if (!path.open) {
      // not where the road hands over to the next one
      const L = path.len;
      if (b.s < SWAP + 30 || b.s > L - SWAP - 30 - v) return null;
    }
    const half = c.half(),
      room = Math.min(half, WALL) - b.width / 2 - 0.45,
      it = this.target();
    // and not while the car is still on its way across the road: it would take too long to stop it short of the wall
    const across = v * Math.sin(b.psi);
    if ((!it && !this.kind) || Math.abs(across) > 2.2 || Math.abs(b.lat + across * 0.45) > room + 0.3) return null;
    const me = { v, lat: 0, len: b.length, wid: b.width },
      cars = this.around(),
      away = !it ? 0 : this.place(it).lat < b.lat ? face : -face;
    // the lane it is in, or a little further from him
    for (const shift of [0, away * 0.8, away * 1.6]) {
      const lat = clamp(b.lat + shift, -room, room);
      if (Math.abs(lat - b.lat) > 2) continue;
      if (clear(me, cars, 1.8, (lat - b.lat) * face)) return lat;
    }
    return null;
  }

  // ---------- the shot ----------
  begin(lat) {
    const c = this.camp,
      b = c.body,
      it = this.target();
    if (this.kind) {
      // looking back past your own car: on the side with more road
      this.cl = b.lat > 0 ? -1 : 1;
      this.lat = lat;
      this.t = SHOT;
      this.cool = APART;
      this.wait = this.real = 0;
      c.E.rig && (c.E.rig.snap = true);
      return;
    }
    const p = this.place(it),
      face = Math.cos(b.psi) < 0 ? -1 : 1;
    if (Math.abs(p.s - b.s) > 45) return;
    // beside it, on the side with the road: a little further on than where it is now
    const side = p.lat >= 0 ? -1 : 1,
      cars = this.around();
    let best = null;
    for (const k of [side, -side])
      for (const ahead of [0.22, 0.45, 0, 0.7]) {
        const cl = clamp(p.lat + k * 7, -7.2, 7.2),
          cs = p.s + p.v * ahead + face * 1.5;
        // not inside a car, nor looking through one
        const blocked = cars.some(o => {
          const s = b.s + o.ds * face,
            lat = b.lat + o.dl * face;
          if (Math.abs(s - p.s) < 1 && Math.abs(lat - p.lat) < 1) return false; // itself
          return [0, 0.25, 0.5].some(f => {
            const qs = cs + (p.s - cs) * f,
              ql = cl + (p.lat - cl) * f;
            return Math.abs(qs - s) < o.len / 2 + 0.7 && Math.abs(ql - lat) < o.wid / 2 + 0.7;
          });
        });
        if (!blocked && Math.abs(cl - p.lat) > 3.5 && !best) best = [cs, cl];
      }
    if (!best) return;
    [this.cs, this.cl] = best;
    this.lat = lat;
    this.t = SHOT;
    this.cool = APART;
    this.wait = 0;
    this.real = 0;
    c.E.rig && (c.E.rig.snap = true);
  }
  shoot(road, st) {
    if (this.kind) {
      // from in front of your car, low, looking back at it and at what is left behind
      const face = Math.cos(this.camp.body.psi) < 0 ? -1 : 1,
        near = this.kind === 1,
        pos = road(face * (near ? 8.5 : 6.2), st.lat + this.cl * (near ? 2.6 : 1.9), near ? 1.25 : 0.85),
        look = road(-face * (near ? 9 : 26), st.lat, near ? 0.9 : 1.5, 99);
      return [pos, look, near ? 46 : 40, this.cl * 0.02];
    }
    const p = this.place(this.target()),
      look = road(p.s - st.s, p.lat, 0.75, 99),
      pos = road(this.cs - st.s, this.cl, 1.35),
      tall = (this.camp.E.rig?.cam.aspect || 1.6) < 0.8,
      size = tall ? 5.8 : 3.4,
      fov = clamp((2 * Math.atan(size / Math.max(3, pos.distanceTo(look))) * 180) / Math.PI, 26, tall ? 72 : 48);
    return [pos, look, fov, this.cl > p.lat ? 0.025 : -0.025];
  }
  /** The player's input while the shot runs: hold the lane and the speed */
  input(i, env) {
    if (!(this.t > 0)) return i;
    if (i.brake > 0.5 || i.hand > 0.5) {
      // you want the car: it is yours
      this.stop();
      return i;
    }
    const b = this.camp.body,
      v = b.speed,
      face = Math.cos(b.psi) < 0 ? -1 : 1,
      look = 7 + v * 0.36,
      psi = face > 0 ? b.psi : b.psi - Math.PI * Math.sign(b.psi),
      curve = env.curve(b.s) * face,
      steer = clamp(
        (Math.atan2((this.lat - b.lat) * face, look) - psi) * 3.4 -
          (b.r - curve * v) * 0.1 +
          ((env.curve(b.s + face * v * 0.15) * face * v * v) / 9.81 / b.spec.grip) * 0.8,
        -1,
        1,
      );
    return { ...i, steer, gas: Math.min(i.gas || 0, 1) || 0.7, brake: 0, hand: 0, nos: 0, up: 0, down: 0 };
  }

  /** Every step, after the cars have moved */
  step(dt) {
    const c = this.camp,
      rivals = c.rivals;
    for (let i = 0; i < rivals.length; i++) {
      const r = rivals[i];
      if (r.push > 0) this.walled(r);
      if (r.push > 0) r.push -= dt;
      if (r.down > -GUARD) r.down -= dt;
      if (!r.harm) continue;
      cool(r.harm, dt);
      if (r.harm.out && !r.nicked && !c.job) this.wreck(r); // by a tool, without a blow. On a night patrol js/patrolrace.js sees to it
    }
    for (const h of c.hostiles) {
      if (h.tdT > 0) h.tdT -= dt;
      if (h.tdDown > -GUARD) h.tdDown -= dt;
    }
    if (this.cool > 0) this.cool -= dt;
    const on = (c.mode === 'run' && c.ev) || c.battle.now || c.mode === 'roam';
    if (!on || (!this.target() && !this.kind && (this.t > 0 || this.wait > 0))) return this.stop();
    if (this.wait > 0) {
      this.wait -= dt;
      const lat = this.calmMoment();
      if (lat !== null) this.begin(lat);
    } else if (this.t > 0) {
      this.t -= dt;
      const b = c.body,
        face = Math.cos(b.psi) < 0 ? -1 : 1;
      // something has come in the way after all
      if (b.hit || !clear({ v: b.speed, lat: 0, len: b.length, wid: b.width }, this.around(), 0.6, (this.lat - b.lat) * face)) this.t = 0;
    }
    this.apply();
  }
  apply() {
    if (this.t > 0 && (this.target() || this.kind) && this.shots && !this.calm) {
      this.film = this.cam;
      this.slowed = true;
      this.camp.pace = SLOW;
    } else this.rest();
  }
  /** Pushed into the kerb wall or the barrier: past where any of them would drive by himself */
  walled(r) {
    const c = this.camp,
      city = r.city && c.cr;
    let way = 0,
      at = 0;
    if (city) {
      const i = Math.floor(r.city.u),
        lim = c.cr.limOf(r)[i];
      if (r.city.e <= lim[0] + 0.15) way = -1;
      else if (r.city.e >= lim[1] - 0.15) way = 1;
      at = r.city.ve;
    } else if (r.dir) {
      // a mountain road (js/passdrive.js): its edges are nearer, and `shove` is as he sees it
      const { half } = duelRoad(c.E.S.di);
      if (r.lat <= r.wid / 2 + 0.4 - half(r.s, -1)) way = -r.dir;
      else if (r.lat >= half(r.s, 1) - r.wid / 2 - 0.4) way = r.dir;
      at = r.vl * r.dir;
    } else {
      if (Math.abs(r.lat) >= WALL - r.wid / 2 - 0.4) way = r.lat < 0 ? -1 : 1;
      at = r.vl;
    }
    if (way && (r.shove * way >= SIDE || at * way > 1.5)) this.down(r);
  }
  /** The player has run into something: the car is his again */
  crashed(v) {
    if (v > 1.2 && this.t > 0) this.stop();
  }
  /** Once a frame from the loop, in real seconds: the shot never lasts long, however slow the frames */
  tick(raw) {
    if (this.t > 0 && this.film && (this.real += raw) > LONG) this.stop();
  }
}
