// A hot pursuit race from the other side (night patrol events with `duty: 'join'`): you sit in the police car that waits at the kerb, the field comes
// past at full speed, and you stop as many as you can before the line. The race itself is the one of js/hotrace.js: its field, road blocks,
// gaps, colleagues and flares. What is different is in `Raid`: they are after everybody but you, and nobody is stopped by standing beside a
// police car for a moment. As on a night patrol each of them has nerve, and it is yours to wear down; your colleagues only help.
// raid: { own: how strong the field is (`band` in js/hotrace.js), grit: how little of it all gets to them, heat: which colleagues come, blocks: as there }
import { THREE } from './kit.js';
import { HotRace, layout, words } from './hotrace.js';
import { ROAD, RING } from './net.js';
import { TUN } from './road.js';
import { UNITS } from './force.js';
import { NERVE, specFor } from './patrol.js';

const { abs, max, min, hypot } = Math;

/** Those who race. Nobody you know */
const RACERS = {
  kirara: { name: 'The mint Kirara', look: { paint: 3, wheels: 1, wing: 0, glow: 0 }, skill: 0.86 },
  momo: { name: 'The lemon Momo', look: { paint: 6, wheels: 1, wing: 1, glow: 0 }, skill: 0.84 },
  royale: { name: 'The plum Royale', look: { paint: 5, wheels: 2, wing: 0, glow: 0 }, skill: 0.88 },
  tsubame: { name: 'The white Tsubame', look: { paint: 0, wheels: 2, wing: 1, glow: 0 }, skill: 0.89 },
  kagero: { name: 'The red Kagero', look: { paint: 1, wheels: 2, wing: 2, glow: 1 }, skill: 0.9 },
  kamome: { name: 'The gold Kamome', look: { paint: 4, wheels: 1, wing: 0, glow: 0 }, skill: 0.88 },
  suisei: { name: 'The blue Suisei', look: { paint: 2, wheels: 3, wing: 2, glow: 0 }, skill: 0.93 },
  raiden: { name: 'The dark Raiden', look: { paint: 7, wheels: 2, wing: 1, glow: 0 }, skill: 0.9 },
  inazuma: { name: 'The white Inazuma', look: { paint: 0, wheels: 2, wing: 2, glow: 0 }, skill: 0.92 },
  tengu: { name: 'The red Tengu', look: { paint: 1, wheels: 1, wing: 1, glow: 0 }, skill: 0.93 },
  gekko: { name: 'The plum Gekko', look: { paint: 5, wheels: 3, wing: 2, glow: 0 }, skill: 0.95 },
  falkner: { name: 'The green Falkner', look: { paint: 3, wheels: 1, wing: 2, glow: 0 }, skill: 0.94 },
  oni: { name: 'The gold Oni', look: { paint: 4, wheels: 1, wing: 1, glow: 0 }, skill: 0.94 },
  tempesta: { name: 'The black Tempesta', look: { paint: 7, wheels: 0, wing: 1, glow: 0 }, skill: 0.96 },
};
export const RACER_IDS = Object.keys(RACERS);
export const WAITS = -6.1; // where you wait, at the kerb
const BACK = 175, // metres behind you that the first of them is when the count begins
  SPACE = 15,
  COME = 42, // m/s, on the way past you
  LOST = 420, // metres: too far to do anything about
  GONE = 30, // seconds of that, and they are away
  HELP = 0.012, // of nerve a second, from a colleague beside one while you are about
  ROOM = 620; // metres an extra road block needs before the next one of the race
/** The field as js/campaign.js wants it. like: they are made for the car the event comes with */
export const fieldOf = ev => {
  const like = specFor(UNITS[ev.unit || 0]);
  return ev.racers.map(id => ({ id: 'raid-' + id, crew: '', jp: '', car: id, parts: {}, like, ...RACERS[id] }));
};
export const behindYou = (ev, i) => [ev.s - BACK - i * SPACE, i % 2 ? -4 : -1.6];

/** One of them, as js/tools.js and js/patrol.js know a runaway */
class Marked {
  constructor(race, it) {
    Object.assign(this, { race, it, r: 0, shock: 0, dead: 0, tag: 0, cool: {}, wary: null, spun: 0, jam: 0, hidden: 0, unlit: false });
    this.cs = { x: 0, z: 0, h: 0 };
  }
  get on() {
    return !this.it.towed && !this.it.done;
  }
  get done() {
    return !!this.it.nicked;
  }
  get away() {
    return !this.it.o.group.visible; // in another district, or too far off to see
  }
  get road() {
    return RING[this.race.camp.E.S.di];
  }
  get s() {
    return this.race.camp.local(this.it.g);
  }
  get lat() {
    return this.it.lat;
  }
  get psi() {
    return this.it.psi;
  }
  get speed() {
    return this.it.v;
  }
  get skill() {
    return this.it.skill;
  }
  get name() {
    return this.it.r.name;
  }
  get gap() {
    return abs(this.it.gone - this.race.camp.gone);
  }
  along() {
    return this.it.v;
  }
  set flat(t) {
    this.it.flat = t;
  }
  get flat() {
    return this.it.flat;
  }
  // js/jobs.js asks every car of a job for these
  hold() {}
  leave() {}
}

const pin = (list, p, road, s, lat) => {
  p.road = road;
  p.s = s;
  p.lat = lat;
  list.push(p);
};
export class Raid extends HotRace {
  constructor(camp, ev, job) {
    const { heat, ...raid } = ev.raid;
    super(camp, { id: ev.id, hot: { ...raid, from: 0, how: 'behind', heat: [heat, heat] } });
    this.job = job;
    this.count = 0; // stopped
    this.lost = 0; // seconds they have all been out of reach
    this.police.heat = heat;
    job.cars = camp.rivals.map(r => {
      Object.assign(r, { nerve: 1, goal: COME, v: COME, hitT: 0, fell: 0 });
      return (r.mark = new Marked(this, r));
    });
    this.bare = new THREE.Group(); // a road block that you call has no flares: nothing is built while driving
    this.bare.visible = false;
  }
  /** Theirs are not to be put out by a shove */
  get on() {
    return false;
  }
  running(i) {
    return i > 0 && super.running(i);
  }
  step(dt) {
    const { camp } = this;
    for (const r of camp.rivals) {
      const m = r.mark,
        p = r.o.group.position;
      if (camp.mode === 'run') r.goal = null;
      m.cs.x = p.x;
      m.cs.z = p.z;
      m.cs.h = -r.o.group.rotation.y;
      if (m.tag > 0) m.tag -= dt;
      if (m.dead > 0) m.dead -= dt;
    }
    super.step(dt);
  }
  arrive() {
    this.phase = 2;
    this.call = 5;
    this.camp.police.wire.patrol(this.camp.rivals.length, 'join');
  }
  /** Your colleagues: from behind, after whoever they please */
  chase(dt) {
    const { camp, police: P } = this;
    let n = 0;
    for (const x of this.them) x.n = x.role = 0;
    for (const u of this.units) if (this.after(u)) this.them[u.prey].n++;
    for (const u of this.units) {
      const h = u.h;
      if (!u.busy) continue;
      if (!h.on) {
        P.dismiss(u);
        continue;
      }
      const d = this.ahead(h);
      h.hit.v = 0;
      if (h.out) {
        if (!u.told) {
          u.told = true;
          u.lit = 0.7;
          this.call = max(this.call, 6);
        }
        if (abs(d) > 150) P.dismiss(u);
        continue;
      }
      if (d < (u.still || u.with ? -170 : -260) || (d > 360 && !u.still)) {
        P.dismiss(u);
        continue;
      }
      if (u.with) this.attend(u);
      else if (!u.still) {
        n++;
        this.send(u, d, dt);
      }
    }
    if ((this.call -= dt) <= 0 && n < P.heat - 1 && !(this.up === 1 && this.to(this.now) < 260) && camp.dist - camp.gone > 350) {
      this.call = 4 + Math.random() * 3;
      this.bring();
    }
  }
  /** One of them for one step: what is left of the nerve */
  rival(r, dt) {
    const { camp } = this,
      m = r.mark,
      N = NERVE;
    if (r.flat > 0) r.flat -= dt;
    if (r.hitT > 0) r.hitT -= dt;
    if (r.nicked) {
      if (!r.towed && abs(r.gone - camp.gone) > 420) r.towed = 1;
      if (r.towed) r.g = (camp.G(camp.E.S.di, camp.body.s) + camp.loop / 2) % camp.loop;
      return;
    }
    if (r.done) return;
    const d = r.gone - camp.gone,
      dl = abs(r.lat - camp.body.lat),
      gap = hypot(d, max(0, dl - 1.5)),
      lamp = camp.heli.on && camp.heli.lit && camp.heli.after === m;
    let w = 0;
    if (gap < 13) w += N.tail * 1.25;
    else if (gap < 26) w += N.near;
    if (gap < 6.5) w += N.beside;
    if (gap < 9.5 && r.v < 5) w += N.boxed;
    if (lamp) w += N.lamp;
    if (abs(d) < 130)
      for (const u of this.units)
        if (this.after(u) && abs(camp.gone + this.ahead(u.h) - r.gone) < 11 && abs(u.h.lat - r.lat) < 5) {
          w += HELP;
          break;
        }
    if (r.down > 0) {
      if (!r.fell) m.shock += 0.4; // spun out by a push that was meant
      r.fell = 1;
    } else r.fell = 0;
    if (r.miss === 2) {
      m.shock += 0.45; // into the block
      r.miss = 0;
    }
    if (m.shock > 0) r.nerve -= m.shock * this.hot.grit;
    m.shock = 0;
    if (w > 0) r.nerve -= w * this.hot.grit * dt;
    else if (gap > 60) r.nerve = min(1, r.nerve + N.rest * 0.4 * dt);
    if (r.nerve > 0) return;
    // nobody stops in a gap, where the others could not get past
    const q = this.now,
      gate = this.up && camp.E.S.di === q.di ? q.at - r.gone : 1e9;
    if (r.miss === 3 && gate < -25) r.miss = 0;
    if (gate < -25 || gate > 60) this.nick(r);
  }
  /** campaign.js: your car has touched this one */
  knocked(r, v) {
    if (r.nicked || v < 1 || r.hitT > 0) return;
    r.hitT = 1.2;
    r.mark.shock += (NERVE.knock + NERVE.perMs * min(v, 9)) * this.job.ram * 1.4;
    if (v > 3) this.camp.E.P.sfx?.('skill', 0.6);
  }
  nick(r) {
    const { camp } = this;
    r.nicked = r.haz = 1;
    r.down = r.stun = r.push = 0;
    r.hold = -6.5;
    r.kerbed = 1;
    this.count++;
    this.lost = 0;
    if (camp.heli.after === r.mark) camp.heli.going = true;
    camp.E.P.sfx?.('bank');
    camp.E.pop(`${r.r.name} pulls over`, 'cash');
    camp.police.wire.tell('runner', 'stops', this.left);
  }
  /** Still in the race */
  get left() {
    let n = 0;
    for (const r of this.camp.rivals) if (!r.nicked && !r.done) n++;
    return n;
  }
  pace(r, want, dt) {
    const go = super.pace(r, want, dt);
    if (r.nicked) return go;
    if (r.mark.dead > 0) return max(0, r.v - 7 * dt); // the engine lock
    const n = max(0, min(1, r.nerve));
    return go * (0.7 + 0.3 * n);
  }
  /** A road block you called for, ahead of m. It must not stand in the way of those of the race */
  extra(m) {
    const { camp } = this;
    if (this.up) return false;
    const next = this.now,
      from = max(camp.gone, m.it.gone) + 330;
    for (let at = from; at < from + 240; at += 30) {
      const [di, s] = camp.where(camp.g0 + at),
        L = ROAD[RING[di]].len;
      if (di !== camp.E.S.di || s < TUN + 60 || s > L - TUN - 60) continue;
      if (next && next.at - at < ROOM) return false;
      if (camp.dist - at < 250) return false;
      const data = { at, side: ((Math.random() * 3) | 0) - 1 };
      this.blocks.splice(this.k, 0, { ...data, di, s, road: RING[di], ...layout(data, this.half(di)) });
      this.flares.splice(this.k, 0, this.bare);
      return true;
    }
    return false;
  }
  /** Taken over by JOIN of js/patrol.js once a step: the words, and the end of it */
  tell(j, dt) {
    const { camp } = this,
      { ev, view: v } = j,
      all = camp.rivals.length,
      [bronze] = ev.target,
      next = ev.target.find(n => n > this.count),
      q = this.now,
      d = q ? this.to(q) : 1e9;
    let near = null,
      gap = 1e9;
    for (const r of camp.rivals) {
      if (r.nicked || r.done) continue;
      const g = abs(r.gone - camp.gone);
      if (g < gap) ((gap = g), (near = r));
    }
    j.stopped = camp.score = this.count;
    v.time = camp.time;
    v.head = `Stopped ${this.count} of ${all}`;
    this.lost = gap > LOST ? this.lost + dt : max(0, this.lost - dt * 2);
    if (!near || this.lost > GONE)
      return j.end(this.count >= bronze, this.count >= bronze ? null : near ? 'They got away' : 'They are over the line');
    const to = camp.dist - near.gone,
      m = Math.round(gap / 5) * 5;
    v.good = gap < 16;
    if (this.up === 1 && this.named && d > 0) v.say = `Road block ${max(50, Math.ceil(d / 50) * 50)} m. ${words(q)}`;
    else if (gap > 26)
      v.say =
        near.gone < camp.gone
          ? `${near.r.name}, ${m} m behind`
          : to < 1200
            ? `${near.r.name}, ${m} m. ${Math.ceil(to / 100) * 100} m to the line`
            : `${near.r.name}, ${m} m`;
    else v.say = near.nerve > 0.66 ? 'Stay on their bumper' : near.nerve > 0.3 ? 'They are getting nervous' : 'They are about to stop';
    if (next) v.head += `, ${next === ev.target[2] ? 'gold' : next === ev.target[1] ? 'silver' : 'bronze'} ${next}`;
  }
  /** For the maps */
  marks(j) {
    const m = j.marks,
      { camp } = this;
    m.length = 0;
    if (!this.job.over)
      for (const r of camp.rivals) {
        if (r.nicked || r.done) continue;
        const [di, s] = camp.where(r.g);
        r.pin ||= { road: '', s: 0, lat: 0, name: r.r.name };
        pin(m, r.pin, RING[di], s, r.lat);
      }
    for (const u of this.units)
      if (u.busy && u.h.on) {
        u.pin ||= { road: '', s: 0, lat: 0, police: true };
        pin(m, u.pin, u.h.road, u.h.s, u.h.lat);
      }
    j.view.marks = m;
    return j.view;
  }
  /** It was never a chase after you: nothing to report */
  over() {
    this.camp.heli.going = true;
  }
  hud() {
    return null;
  }
}
