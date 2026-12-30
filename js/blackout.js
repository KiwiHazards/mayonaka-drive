// Blackouts: a quarter loses its power for a few minutes, and the headlamp switch that goes with it.
// The power goes and comes back block by block, each with one slow fade. The picture is one uniform, uOut (`power` in kit.js), and the
// same sum here for the street lamps. Nothing is written while the power is on, so every other night looks exactly as before.
// With your lamps off the police see you from much less far (`shows`, `eyes`), and in the dark they have to look for you (`search`).
import { U, clamp, rng } from './kit.js';
import { ROAD, DOWN, town, crossAt, quarter } from './net.js';
import { TUN } from './road.js';

const { abs, min, max, sin, cos, hypot, floor, atan2, PI } = Math,
  SOFT = 60, // metres of edge
  PACE = 38, // metres a second: a block takes a second and a half
  REST = 30, // the ragged part of the edge
  LAST = [200, 260], // seconds without power
  FIRST = [35, 75], // seconds into a dark night before the first one
  AGAIN = [80, 150], // and between two of them
  POOLS = 5; // cars whose headlamps light the road
/** Middle and half width of what goes dark. A ring district keeps its tunnels; downtown it is one quarter, or all of it in an event */
const PLACES = {
  quarter: [
    [-250, -235, 236],
    [235, -235, 236],
    [-250, 250, 236],
    [235, 250, 236],
  ],
  all: [-10, 10, 450],
};
/** How the police see a car: lamps off on a lit street, and in the dark; with the brakes or the nitro on; from inside their beams */
export const HIDE = { lit: 0.75, dark: 0.2, brake: 2.4, nitro: 4, still: 0.7, touch: 10, beam: 52, cone: 0.42 };

/** Half width that leaves both tunnels of a ring district lit */
function middle(road) {
  const p = ROAD[road].path,
    c = p.pos(p.len / 2, 0),
    reach = s => {
      const q = p.pos(s, 0);
      return max(abs(q.x - c.x), abs(q.z - c.z));
    };
  return [c.x, c.z, min(reach(TUN), reach(p.len - TUN)) - REST - 60];
}
const fr = x => x - floor(x);
function h21(x, y) {
  let a = fr(x * 0.1031),
    b = fr(y * 0.1031),
    c = a;
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d;
  b += d;
  c += d;
  return fr((a + b) * c);
}

export class Blackout {
  constructor(camp) {
    this.camp = camp;
    this.rand = rng((Date.now() % 2147483647) | 0);
    this.lamps = true; // the player's headlamp switch
    this.dark = 0; // how dark it is where the player is, 0 to 1
    this.pools = Array.from({ length: POOLS }, () => [0, { x: 0, y: 1.5, z: 0, r: 15, c: [0, 0, 0], down: 0 }, 1]);
    this.near = Array(POOLS).fill(1e9);
    this.clear();
  }
  /** Power everywhere, at once */
  clear() {
    this.on = false; // there is a blackout somewhere
    this.night = false; // a night that has them
    this.going = 0; // 1 spreading, -1 coming back
    this.edge = 0;
    this.time = 0;
    this.wait = 1e9;
    this.rushed = false;
    this.dark = 0;
    U.uOut.value.set(0, 0, 0, SOFT);
  }
  /** A dark night begins (nights.js) */
  begin() {
    this.clear();
    this.night = true;
    this.wait = FIRST[0] + this.rand() * (FIRST[1] - FIRST[0]);
  }
  get full() {
    return this.half + REST + SOFT;
  }
  /** Cut the power of a place: 'quarter' of the player, or 'all' of the district. now: it has been out for a while */
  cut(what = 'quarter', now = false) {
    const { camp } = this,
      di = town(camp.E.S.di);
    if (di > DOWN) return false;
    let at = PLACES.all;
    this.name = ROAD[camp.road].name;
    if (di < DOWN) at = middle(camp.road);
    else if (what === 'quarter') {
      const p = camp.path.pos(camp.body.s, camp.body.lat),
        i = (p.x < -5 ? 0 : 1) + (p.z < 5 ? 0 : 2);
      at = PLACES.quarter[i];
      this.name = quarter(p.x, p.z).name;
    }
    this.on = true;
    this.di = di;
    [this.x, this.z, this.half] = at;
    this.going = now ? 0 : 1;
    this.edge = now ? this.full : 0;
    this.time = LAST[0] + this.rand() * (LAST[1] - LAST[0]);
    this.show();
    return true;
  }
  /** The power comes back, from the rim to the middle */
  restore() {
    if (this.on) this.going = -1;
  }
  /** What the picture is told: only the district that is on screen */
  show() {
    const here = this.on && town(this.camp.E.S.di) === this.di;
    U.uOut.value.set(here ? this.x : 0, here ? this.z : 0, here ? max(0, this.edge) : 0, SOFT);
  }
  /** Power at a place: 1 on, 0.02 out. The same sum as in kit.js */
  power(x, z) {
    if (!this.on || this.edge <= 0 || town(this.camp.E.S.di) !== this.di) return 1;
    const a = floor(x / 34),
      b = floor(z / 34),
      q = max(abs((a + 0.5) * 34 - this.x), abs((b + 0.5) * 34 - this.z)) + h21(a + 7.3, b + 7.3) * 30 - this.edge,
      k = clamp(q / SOFT + 1, 0, 1);
    return 0.02 + 0.98 * k * k * (3 - 2 * k);
  }

  // ---------- every step ----------
  step(dt) {
    const { camp } = this,
      { S } = camp.E,
      ev = camp.mode !== 'roam' && camp.ev?.dark;
    if (!this.night) {
      this.dark = 0;
      return;
    }
    if (ev) {
      // an event's blackout is there from the start and stays
      if (!this.on || this.di !== town(S.di)) this.cut('all', true);
    } else if (this.on) {
      if (this.going) {
        this.edge = clamp(this.edge + this.going * PACE * dt, 0, this.full);
        if (this.going > 0 && this.edge >= this.full) this.going = 0;
        else if (this.going < 0 && this.edge <= 0) {
          this.on = false;
          this.wait = AGAIN[0] + this.rand() * (AGAIN[1] - AGAIN[0]);
        }
      } else if (camp.police.state !== 'chase' && (this.time -= dt) <= 0) {
        this.restore();
        if (this.dark > 0.5) camp.E.toast?.('The power is coming back');
      }
    } else if (dt > 0) {
      // sooner when the police are after you: that is when it matters
      if (camp.police.state !== 'chase') this.rushed = false;
      else if (!this.rushed) {
        this.rushed = true;
        this.wait = min(this.wait, 9);
      }
      if ((this.wait -= dt) <= 0 && this.ready() && this.cut()) camp.E.toast?.(`Power cut in ${this.name}`);
    }
    this.show();
    const p = this.on ? camp.path.pos(camp.body.s, camp.body.lat) : null;
    this.dark = p ? (1 - this.power(p.x, p.z)) / 0.98 : 0;
  }
  /** Out in the open, free, and not at a meet or in a battle */
  ready() {
    const { camp } = this,
      { S } = camp.E,
      R = ROAD[camp.road];
    if (
      town(S.di) > DOWN ||
      S.tun > 0.02 ||
      camp.mode !== 'roam' ||
      camp.battle.on ||
      camp.meet?.on ||
      camp.finds?.busy ||
      camp.body.speed < 4
    )
      return false;
    return R.path.open || (camp.body.s > TUN + 120 && camp.body.s < R.len - TUN - 200);
  }

  // ---------- the switch ----------
  /** Lamps on or off. Only while you are driving yourself */
  toggle() {
    const { mode, E } = this.camp;
    if (mode !== 'roam' && mode !== 'run' && mode !== 'grid') return;
    this.lamps = !this.lamps;
    E.P.sfx?.('flash', 0.5);
  }
  lit() {
    this.lamps = true;
  }

  // ---------- being seen ----------
  /** How far off the police notice you, against a car with its lamps on */
  shows() {
    if (this.lamps) return 1;
    const { camp } = this,
      b = camp.body,
      i = camp.inp;
    if (camp.ev && !camp.ev.dark && this.dark < 0.5) return 1; // events on lit streets are as they were
    let k = HIDE.lit + (HIDE.dark - HIDE.lit) * this.dark;
    if (b.speed < 2) k *= HIDE.still;
    if (b.burning > 0) k *= HIDE.nitro;
    else if ((i?.brake > 0.1 && !b.rev) || i?.hand) k *= HIDE.brake;
    return min(1, k);
  }
  /** Can this hunting car (pursuit.js) make you out? Called when nothing stands between you */
  eyes(h) {
    const look = this.camp.hideouts.look(h); // in a hiding place: js/hideouts-world.js
    if (look !== undefined) return look;
    const jam = this.camp.tools.sight;
    if (this.lamps && jam === 1) return true;
    const k = this.shows() * jam,
      gap = h.gap;
    if (gap < HIDE.touch || gap < h.far * k) return true;
    if (gap > HIDE.beam) return false;
    // in its headlamps
    const p = this.camp.path.pos(this.camp.body.s, this.camp.body.lat),
      a = atan2(p.x - h.cs.x, -(p.z - h.cs.z)) - h.cs.h;
    return abs(a - Math.round(a / (2 * PI)) * 2 * PI) < HIDE.cone;
  }
  /** Hiding: they are after you, your lamps are off and it is dark */
  get hiding() {
    return !this.lamps && this.dark > 0.5;
  }
  /** Where a police car looks next, i of them: about the place where they lost you, and now and then where they heard you */
  search(u, i, ghost, dt) {
    const g = (u.seek ||= { road: '', s: 0, lat: 0, dir: 1, v: 0, t: 0 }),
      h = u.h,
      { camp } = this,
      b = camp.body;
    g.t -= dt;
    if (g.t > 0 && g.road && ROAD[g.road].di === town(camp.E.S.di) && !(g.road === h.road && abs(g.s - h.s) < 14)) return g;
    const heard = this.rand() < clamp((b.speed - 9) / 30, 0.06, 0.6),
      road = heard ? camp.road : ghost.road,
      s = heard ? b.s : ghost.s,
      R = ROAD[road],
      side = (i + floor(this.rand() * 2)) % 2 ? 1 : -1;
    g.road = road;
    g.s = s + side * (30 + this.rand() * 80);
    if (R.di === DOWN && i % 3 !== 0 && this.rand() < 0.75) {
      // a side street
      const c = crossAt(road, clamp(s, 0, R.len), 260);
      if (c) {
        g.road = c.road;
        g.s = c.cs + side * (40 + this.rand() * 90);
      }
    }
    const L = ROAD[g.road].len;
    g.s = clamp(g.s, 25, L - 25);
    g.dir = side;
    g.lat = -3.4 * side;
    g.t = 5 + this.rand() * 4;
    return g;
  }

  // ---------- light ----------
  /** main.js has chosen the lamps near the camera, best: [[distance, lamp, share]]. Those without power go last, and the cars about light the road instead */
  light(best, cam) {
    if (!this.on || this.di !== this.camp.E.S.di || this.edge <= 0) return;
    for (const e of best) {
      const k = this.power(e[1].x, e[1].z);
      e[2] = (e[2] ?? 1) * k;
      if (k < 0.05) e[0] = 1e9;
    }
    if (this.dark < 0.02) return;
    const { traffic } = this.camp.E,
      c = cam.position,
      near = this.near;
    near.fill(1e9);
    for (const t of traffic) if (t.on && t.o) this.pool(t.o.group, c, near, 1);
    for (const h of this.camp.hostiles) if (h.on && !h.unlit) this.pool(h.o.group, c, near, 1.5);
    for (let i = 0; i < POOLS; i++) if (near[i] < 90) best.push(this.pools[i]);
  }
  pool(g, c, near, bright) {
    if (!g.visible) return;
    const a = -g.rotation.y,
      x = g.position.x + sin(a) * 9,
      z = g.position.z - cos(a) * 9,
      d = hypot(x - c.x, z - c.z);
    if (d > 90) return;
    let i = 0;
    for (let k = 1; k < POOLS; k++) if (near[k] > near[i]) i = k;
    if (d >= near[i]) return;
    near[i] = d;
    const e = this.pools[i],
      k = this.dark * bright * clamp((90 - d) / 25, 0, 1);
    e[0] = d;
    e[2] = 1;
    e[1].x = x;
    e[1].z = z;
    e[1].c[0] = 1.5 * k;
    e[1].c[1] = 1.32 * k;
    e[1].c[2] = 1.0 * k;
  }
}
