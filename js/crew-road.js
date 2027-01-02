// Your crew on the road (js/crew.js has the rules, js/crew-ui.js the screen): one key calls whoever is shown beside the minimap.
//   blocker, tow and fixer come in their own car, a Chaser of js/pursuit.js that nothing can hurt (Mate). It is out of the pool, built
//   behind a fade or in a menu and never while driving; while it is out nothing can be rewound (js/rewind.js asks `out`)
//   spotter, scout and caller do it by telephone
// Free roam only, in the city; at the first sign of anything else (an event, a battle, a shop, a tunnel to somewhere else) all of it is over.
import { clamp } from './kit.js';
import * as C from './crew.js';
import { LINES } from './crew-lines.js';
import { RIVALS, TRAPS, specOf } from './career.js';
import * as rules from './rules.js';
import { Chaser, aimAt } from './pursuit.js';
import { HULL } from './crash.js';
import { PARTS, settle, health } from './harm.js';
import { FINDS, HEARD } from './finds.js';
import { HOT } from './stash.js';
import { CATS, has as hasCat } from './cats.js';
import { DOWN, RING, ROAD, ROADS, route, town, crossAt } from './net.js';
import { mini } from './crew-faces.js';
import { nameOf } from './keys.js';
import { after } from './clean.js';

const { abs, min, max, cos, hypot, round, ceil, PI } = Math,
  { random } = Math, // its own chance: neither the traffic's nor the tape's
  sg = x => (x < 0 ? -1 : 1),
  HOLD = 0.38, // seconds the key is down until it means the next one
  NIGHT = 720, // the fixer: a new night, or this long
  REACH = 95, // metres behind him that the blocker holds the police
  HANDS = 3.2, // seconds the fixer needs beside you
  SLOW = 80 / 3.6, // and how fast you may be
  THERE = 13; // metres: at a tip or a place to go to

/** One of yours in a car. Nothing hurts it, nobody counts it, and it bumps nobody on purpose */
class Mate extends Chaser {
  constructor(...a) {
    super(...a);
    this.tough = 0;
    this.skill = 1;
  }
  knock(v, by) {
    if (v > this.hit.v) ((this.hit.v = v), (this.hit.by = by));
  }
  finish() {}
}

export function createRoad(E, camp, rise) {
  const state = () => camp.career.state,
    four = () => C.members(state()),
    cool = {}, // id: seconds until they can be called again
    S = E.S;
  let sel = null, // who is shown
    down = 0, // seconds the key has been down
    held = false, // it was a long press: nobody is called when it comes up
    peek = 0, // seconds that the one chosen is shown in place of whoever is out
    tick = 0,
    now = null, // what is going on: {id, m, k, t, ...}
    chase = false,
    last = 0, // camp.nights.driven a moment ago: a new night starts it again
    km = 0,
    tell = 0,
    go = null, // the place an ask wants you to stop at
    led = false, // and the maps lead there
    lit = null; // the marker that stands
  const T = {}, // where you are, for them
    seen = new Set(), // what the spotter has told already
    run = { clean: 0, roll: 0, still: 0 };

  const shown = () => (now && peek <= 0 ? now.id : sel);

  // ---------------------------------------------------------------- may they be called
  const free = () =>
    camp.mode === 'roam' &&
    !camp.battle.on &&
    !camp.battle.shut &&
    !camp.meet?.on &&
    !camp.finds?.busy &&
    !camp.door?.busy &&
    !camp.slips.on &&
    !camp.towing &&
    !camp.harm.out;
  const inTown = () => town(S.di) <= DOWN && !camp.ramps.on;
  const face = () => sg(cos(camp.body.psi));
  /** Why somebody cannot do it now: null when they can, else words */
  function why(id) {
    const { move } = C.PEOPLE[id];
    if (cool[id] > 0) return `${RIVALS[id].name.split(' ')[0]} needs ${clock(cool[id])} more`;
    if (move !== 'scout' && !inTown()) return camp.ramps.on ? 'Not on a slip road' : 'They cannot get out here. Back in the city';
    const law = camp.police.state;
    if (move === 'blocker') {
      if (law !== 'chase') return 'Nobody is chasing you';
      if (!chasers().length) return 'No police close enough to hold up';
    }
    if (move === 'tow' && law === 'chase') return 'Not with the police behind you';
    if (move === 'fixer' && !needs()) return 'Nothing to mend';
    if (move === 'caller' && law !== 'calm') return 'Lose the police first';
    if (move === 'caller' && camp.taxi?.riding) return 'Not with a passenger';
    if (move === 'scout' && !hunted()) return 'Nothing left to hear of tonight';
    if (['blocker', 'tow', 'fixer'].includes(move) && !camp.spare(carOf(id).car)) return 'Their car is still at the garage';
    return null;
  }
  const needs = () => {
    const b = camp.body;
    return PARTS.some(p => camp.harm[p] > 0.06) || camp.harm.heat > 0.3 || (b.spec.nitro > 0 && b.nitro < b.spec.nitro * 0.6);
  };
  const carOf = id => camp.career.rivalCar(id);
  const chasers = () => camp.police.units.filter(u => u.busy && u.h.on && !u.h.out && !u.still && u.h.gap < 170);
  const clock = t => (t >= 60 ? `${Math.floor(t / 60)}:${String(ceil(t % 60) % 60).padStart(2, '0')}` : `${ceil(t)} s`);
  /** Who would be of use: shown first when things change */
  function best() {
    const all = four().filter(id => !(cool[id] > 0)),
      of = k => all.find(id => C.PEOPLE[id].move === k);
    if (camp.police.state === 'chase') return of('blocker') || of('spotter');
    if (PARTS.some(p => camp.harm[p] > 0.3)) return of('fixer');
    return null;
  }

  // ---------------------------------------------------------------- cars
  /** Behind a fade or in a menu: the cars of the four are built, so that nothing is built while driving */
  function ready() {
    drop(); // a new start, or somebody else in the seat: whoever was out is not any more
    for (const id of four()) if (['blocker', 'tow', 'fixer'].includes(C.PEOPLE[id].move)) camp.poolCar(carOf(id).car);
  }
  const mates = {};
  function mate(id, strong) {
    const { car, look, parts = {} } = carOf(id),
      o = camp.spare(car);
    if (!o) return null;
    o.used = ++camp.handed;
    o.setLook(look);
    o.setParts({ ...parts });
    const own = specOf(car, parts),
      me = camp.body.spec,
      k = me.gears.at(-1) / own.gears.at(-1),
      spec = {
        ...own,
        power: (me.power / me.mass) * own.mass * strong,
        grip: max(own.grip, me.grip) * 1.06,
        aero: max(own.aero, me.aero),
        brake: max(own.brake, me.brake),
        gears: own.gears.map(g => g * max(1, k) * (strong > 1 ? 1.12 : 1)),
      },
      m = (mates[id] ||= new Mate(camp, o, HULL[car], spec));
    m.o = o;
    m.fxs.m = o.group.matrixWorld;
    m.fxs.specs = o.specs;
    m.set?.(spec, HULL[car][1], HULL[car][0]);
    camp.meet.taken.add(o);
    return m;
  }
  /** A free place on your road, ahead (+) or behind (-), in the lane given; null when there is none */
  function spot(from, step, lat) {
    const b = camp.body,
      d = face(),
      R = ROAD[camp.road];
    for (let i = 0; i < 7; i++) {
      const s = b.s + d * (from + step * i);
      if (s < 24 || s > R.len - 24) continue;
      if (town(S.di) === DOWN && crossAt(camp.road, s, 26)) continue;
      if (camp.hideouts?.lying?.some(f => f.T.road === camp.road && abs(f.g.s - s) < 30)) continue;
      const near = o => abs(o.s - s) < 16 && abs(o.lat - lat) < 2.6;
      if (E.traffic.some(t => t.on && (S.di < DOWN || t.road === camp.road) && near(t))) continue;
      if (camp.hostiles.some(h => h.on && h.road === camp.road && near(h))) continue;
      return s;
    }
    return null;
  }
  const lane = other => {
    // our side of the road: 2.1 or 5.4 left of the middle
    const l = camp.body.lat * face(),
      inner = l > -3.75;
    return -face() * ((other ? !inner : inner) ? 2.1 : 5.4);
  };
  function enter(m, s, lat, v) {
    if (m.on) m.leave();
    m.join(camp.road, s, lat, v, face());
    m.gap = abs(s - camp.body.s); // not the one from last time
  }
  /** He has fallen far behind, or a wall or a lorry had him: he is there again, out of sight behind you. false: he has given up */
  function again(n) {
    const { m } = n,
      b = camp.body,
      back = m.road === camp.road ? (b.s - m.s) * face() : m.gap;
    if (back < 85 && m.gap < 130 && !(n.w > 5 && back > 30 && abs(m.along()) < 4)) return true;
    if (n.tries > 3) return false;
    const lat = lane(true),
      s = spot(-46, -4, lat);
    if (s === null) return m.gap < 260; // no room this moment: the next one
    n.tries = (n.tries || 0) + 1;
    enter(m, s, lat, b.speed + 6);
    return true;
  }
  /** On which side of you there is room for him: the wall and the oncoming lane are none */
  const flank = far => {
    const b = camp.body,
      d = face();
    return b.lat * d > -3.75 ? -far : far;
  };
  function hide(m) {
    if (!m) return;
    if (m.on) m.leave();
    camp.meet.taken.delete(m.o);
  }
  /** The police are themselves again */
  function release() {
    for (const u of camp.police.units)
      if (u.duty === 'crew') {
        u.duty = null;
        u.h.far = town(S.di) === DOWN ? 115 : 180;
      }
  }

  // ---------------------------------------------------------------- calls
  const says = (id, list, n = random()) => {
    const L = LINES[id][list];
    rise.say({ title: RIVALS[id].name, jp: C.MOVES[C.PEOPLE[id].move].jp, text: L[(n * L.length) | 0], kind: 'crew' });
  };
  const sfx = (n, v = 1) => E.P.sfx?.(n, v);
  function call(id) {
    if (!id) return;
    if (now?.id === id) return void sfx('deny', 0.6); // on the way already
    const no = free() ? (now?.m ? 'One of your crew is out already' : why(id)) : 'Not now';
    if (no) {
      sfx('deny');
      E.pop(no, 'warn');
      return;
    }
    const mv = C.moveOf(state(), id),
      was = now;
    const n = START[mv.id](id, mv);
    if (typeof n === 'string') {
      sfx('deny');
      E.pop(n, 'warn');
      return;
    }
    if (was) finish(false);
    peek = 0;
    sel = id;
    now = { id, k: mv.id, t: 0, long: mv.long, ...n };
    cool[id] = mv.id === 'fixer' ? NIGHT : mv.wait + mv.long;
    says(id, 'call');
    sfx('radio');
    if (now.m) camp.rewind.clear();
  }
  /** It is over. well: as it should be; then they say so */
  function finish(well) {
    const n = now;
    if (!n) return;
    now = null;
    release();
    hide(n.m);
    if (n.m) camp.rewind.clear();
    if (well && !n.said) says(n.id, 'bye');
    unlight();
  }

  const START = {
    blocker(id) {
      const lat = lane(true),
        s = spot(115, -9, lat) ?? spot(50, -6, lat);
      if (s === null) return 'No room just here. Try again in a moment';
      const m = mate(id, 1.1);
      if (!m) return 'Their car is still at the garage';
      enter(m, s, lat, max(8, camp.body.speed * 0.55));
      Object.assign(m.order, { mode: 'lane', dir: face(), lat, top: max(9, camp.body.speed * 0.5), bold: true, t: null, push: 0 });
      return { m, phase: 0, w: 0 };
    },
    tow(id) {
      const lat = lane(true),
        s = spot(-44, 4, lat) ?? spot(-24, 3, lat);
      if (s === null) return 'No room just here. Try again in a moment';
      const m = mate(id, 1.7);
      if (!m) return 'Their car is still at the garage';
      enter(m, s, lat, camp.body.speed + 9);
      Object.assign(m.order, { mode: 'chase', t: T, ds: 24, dl: flank(3.3), push: 14, top: 105, bold: false });
      return { m, phase: 0, w: 0, wake: 0 };
    },
    fixer(id) {
      const lat = lane(true),
        s = spot(-48, 5, lat) ?? spot(-22, 3, lat);
      if (s === null) return 'No room just here. Try again in a moment';
      const m = mate(id, 1.4);
      if (!m) return 'Their car is still at the garage';
      enter(m, s, lat, camp.body.speed + 5);
      Object.assign(m.order, { mode: 'chase', t: T, ds: 0.6, dl: flank(3.1), push: 1, top: 95, bold: false });
      return { m, phase: 0, w: 0, work: 0 };
    },
    spotter() {
      seen.clear();
      tell = 0;
      return { spy: null };
    },
    scout() {
      const at = hunted();
      return at ? { goal: { road: at.road, s: at.s, name: at.name }, at } : 'Nothing left to hear of tonight';
    },
    caller(id) {
      const p = tip();
      if (!p) return 'Nobody is asking just now. Try again in a moment';
      return {
        goal: { road: p.road, s: p.s, name: 'The tip' },
        long: p.time,
        left: p.time,
        pay: C.tipPay(state(), id, camp.career.chapter?.() || 1),
      };
    },
  };

  /** What a scout can point at: a heard barn find or hidden part, else the nearest lucky cat */
  function hunted() {
    const st = state(),
      list = [];
    for (const f of FINDS)
      if (st.finds?.at?.[f.id] === HEARD) list.push({ ...f.place, name: 'Under a sheet', on: () => st.finds.at[f.id] === HEARD });
    for (const h of HOT)
      if (st.stash?.[h.id] === 0) list.push({ ...h.place, name: 'A hidden part', on: () => state().stash?.[h.id] === 0 });
    if (!list.length)
      for (const c of CATS) {
        const p = c.place || c;
        if (!hasCat(st, c.id) && ROAD[p.road] && town(ROAD[p.road].di) <= DOWN)
          list.push({ road: p.road, s: p.s, name: 'A lucky cat', on: () => !hasCat(state(), c.id) });
      }
    return near(list);
  }
  const here = () => ({ road: camp.road, s: camp.body.s, dir: face() });
  const kmOf = p => {
    try {
      return route(here(), p)?.len ?? Infinity;
    } catch {
      return Infinity;
    }
  };
  function near(list) {
    let to = null,
      least = Infinity;
    for (const p of list.slice(0, 40)) {
      const d = ROAD[p.road].di === S.di || list.length < 9 ? kmOf(p) : 5000 + kmOf(p);
      if (d < least) ((least = d), (to = p));
    }
    return to;
  }
  /** Somewhere to be in time, 700 to 2300 m from here */
  function tip() {
    const all = ROADS.filter(R => town(R.di) <= DOWN && !R.ramp && R.id !== 'garage');
    for (let i = 0; i < 40; i++) {
      const R = all[(random() * all.length) | 0],
        lo = max(R.from ?? 0, 0) + 40,
        s = round(lo + random() * (min(R.to ?? R.len, R.len) - 40 - lo));
      if (R.di === DOWN && crossAt(R.id, s, 34)) continue;
      let way = null;
      try {
        way = route(here(), { road: R.id, s });
      } catch {}
      if (!way || way.back || !(way.len > 700 && way.len < 2300)) continue;
      const fast = way.legs.reduce((a, l) => a + (ROAD[l.road].di < DOWN ? abs(l.b - l.a) : 0), 0);
      return { road: R.id, s, time: C.tipTime(way.len, min(fast, way.len), way.turns.length) };
    }
    return null;
  }

  // ---------------------------------------------------------------- a light at the place
  function light(p) {
    if (!p) return unlight();
    const R = ROAD[p.road];
    if (town(R.di) !== town(S.di)) return unlight();
    const path = R.ring ? camp.paths[R.di] : R.path;
    // set again every time: the campaign clears its markers when it lays its own
    E.fx.marker('crew', { pos: path.pos(p.s, 0, 0), a: path.at(p.s).a, color: '#ffb35c', kind: 'race', on: 1 });
    lit = p;
  }
  function unlight() {
    if (lit) E.fx.removeMarker('crew');
    lit = null;
  }
  const at = p => camp.road === p.road && abs(camp.body.s - p.s) < THERE;

  // ---------------------------------------------------------------- a step of what is going on
  const STEP = {
    blocker(n, dt) {
      const { m } = n,
        b = camp.body,
        d = face();
      n.w += dt;
      if (n.phase === 0) {
        m.order.top = max(9, b.speed * 0.5);
        if (m.road !== camp.road || (b.s - m.s) * d > 5 || n.w > 14) {
          n.phase = 1;
          n.t = 0;
          sfx('flash');
          E.P.whoosh?.(0, 0.7);
        }
        return camp.police.state === 'chase' || n.w < 3;
      }
      if (n.phase === 1) {
        // across their way, slowly, and from side to side
        let close = null,
          gap = 1e9;
        for (const u of camp.police.units) {
          const h = u.h;
          if (!u.busy || !h.on || h.out || u.still) continue;
          const g = hypot(h.cs.x - m.cs.x, h.cs.z - m.cs.z),
            past = h.road === camp.road && (h.s - b.s) * d > -4; // beside you or in front already: out of his hands
          if (!u.duty && g < REACH && !past) {
            u.duty = 'crew';
            n.held = (n.held || 0) + 1;
          }
          if (u.duty !== 'crew') continue;
          h.far = 0;
          h.sees = false;
          Object.assign(h.order, { mode: 'chase', t: (n.tail ||= {}), ds: -9 - 6 * u.role, dl: 0, push: 0, top: 24 });
          if (g < gap) ((gap = g), (close = h));
        }
        const way = d * -3.7;
        m.order.dir = d;
        m.order.lat = clamp((close?.road === m.road ? close.lat : way) + Math.sin(n.t * 1.7) * 1.3, -5.8, 5.8);
        m.order.top = clamp(b.speed * 0.3, 5.5, 13);
        Object.assign((n.tail ||= {}), { road: m.road, s: m.s, lat: m.lat, dir: sg(m.along() || d), v: abs(m.along()) });
        if ((n.t += dt) > n.long || camp.police.state !== 'chase') {
          n.phase = 2;
          n.w = 0;
          release();
          if (n.held) E.pop(`${RIVALS[n.id].name.split(' ')[0]} held up ${n.held} police car${n.held > 1 ? 's' : ''}`, 'skill');
          says(n.id, 'bye');
          n.said = true;
        }
        return true;
      }
      // on his way
      m.order.lat = -5.4 * d;
      m.order.top = 20;
      return m.gap < 130 && n.w < 14;
    },
    tow(n, dt) {
      const { m } = n,
        b = camp.body,
        d = face(),
        ahead = (m.s - b.s) * d;
      n.w += dt;
      n.all = (n.all || 0) + dt;
      if (camp.police.state === 'chase') return false;
      if (n.phase === 0) {
        if (ahead < -9) m.order.dl = flank(3.3);
        if (m.road === camp.road && ahead > 7.5) {
          n.phase = 1;
          n.t = 0;
          m.order.dl = 0;
          m.order.ds = 13;
          E.P.whoosh?.(0, 1);
        } else if (n.w > 11) {
          // too much in the way: he takes a short cut and waits for you further on
          const lat = lane(false),
            s = spot(95, 9, lat);
          if (n.w > 24) return false;
          if (s !== null) {
            enter(m, s, lat, b.speed * 0.85);
            n.phase = 1;
            n.t = 0;
            Object.assign(m.order, { ds: 13, dl: 0, push: 2 });
            E.pop(`${RIVALS[n.id].name.split(' ')[0]} is ahead of you`, 'good');
          }
        }
        return again(n);
      }
      if (n.phase === 1) {
        m.order.push = b.speed > 30 ? 4 : 2;
        m.order.ds = 11.5 + b.speed * 0.07;
        const free = ahead - (m.length + b.length) / 2,
          inWake = m.road === camp.road && free > 0.5 && free < 30 && abs(m.lat - b.lat) < 2.2 && b.speed > 12;
        if (inWake) {
          n.wake = min(1, n.wake + dt * 1.6);
          if (n.wake > 0.6 && !n.felt) ((n.felt = true), E.P.whoosh?.(0, 0.8));
          camp.draft = max(camp.draft, 0.96 * n.wake);
          // the air he takes away: a pull you can feel, and the tank fills
          const top = b.spec.gears.at(-1);
          if (camp.inp.gas > 0.3 && !camp.inp.brake && b.u > 8 && b.u < top * 1.08) b.u += dt * 1.7 * n.wake;
          if (b.spec.nitro) b.nitro = min(b.spec.nitro, b.nitro + b.spec.nitro * 0.035 * n.wake * dt);
        } else n.wake = max(0, n.wake - dt * 2);
        n.t += dt * (inWake ? 1 : 0.6);
        if (n.t > n.long || n.all > 55) {
          n.phase = 2;
          n.w = 0;
          Object.assign(m.order, { ds: 60, dl: 0, push: 9 });
          says(n.id, 'bye');
          n.said = true;
        }
        if (ahead < -20 || m.road !== camp.road) {
          // you went by, or turned off: he comes past once more
          n.phase = 0;
          n.w = 0;
          Object.assign(m.order, { ds: 24, dl: flank(3.3), push: 14 });
        }
        return again(n);
      }
      return m.gap < 75 && n.w < 9;
    },
    fixer(n, dt) {
      const { m } = n,
        b = camp.body,
        d = face();
      n.w += dt;
      if (n.phase === 0) {
        const beside = m.road === camp.road && abs(m.s - b.s) < 3.4 && abs(m.lat - b.lat) < 4.6,
          slow = b.speed < SLOW;
        n.say = !slow ? 'Slow down below 80' : beside ? 'Hold it there' : 'Coming alongside';
        if (beside && slow) {
          n.work += dt;
          if ((n.tick = (n.tick || 0) - dt) < 0) {
            n.tick = 0.35;
            sfx('tick', 1);
            const p = camp.path.pos(b.s, (b.lat + m.lat) / 2, 0.7);
            E.fx.sparks?.({ x: p.x, y: 0.7 + (p.y || 0), z: p.z }, { x: 0, y: 1.5, z: 0 }, 6);
          }
          if (n.work > HANDS) {
            mend(n.id);
            n.phase = 1;
            n.w = 0;
            says(n.id, 'bye');
            n.said = true;
            Object.assign(m.order, { ds: 70, push: 8 });
          }
        } else n.work = max(0, n.work - dt * 0.5);
        n.t = n.w;
        if (n.w > n.long) {
          // it was not to be: she can be called again soon
          cool[n.id] = 60;
          return false;
        }
        if ((m.s - b.s) * d < -9) m.order.dl = flank(3.1);
        return again(n);
      }
      return m.gap < 80 && n.w < 9;
    },
    spotter(n, dt) {
      if ((tell -= dt) <= 0) {
        tell = 0.25;
        look(n);
      }
      return (n.t += dt) < n.long;
    },
    scout(n, dt) {
      if (!n.at.on()) return ((n.t = n.long), false);
      return (n.t += dt) < n.long;
    },
    caller(n, dt) {
      n.t += dt;
      n.left = n.long - n.t;
      if (at(n.goal)) {
        const st = state(),
          cash = rules.pay(n.pay, camp.career.payPct('road'));
        st.cash += cash;
        camp.rewind.clear(); // what is paid is paid
        E.pop(`In time: +¥${cash.toLocaleString('en')}`, 'cash');
        sfx('cash');
        E.save?.();
        did('tip', 1);
        return false;
      }
      if (n.left <= 0 || camp.police.state === 'chase') {
        E.pop(n.left <= 0 ? 'Too late. They gave it to somebody else' : 'Not with the police behind you. The tip is gone', 'warn');
        sfx('lose', 0.5);
        cool[n.id] = min(cool[n.id], 90);
        n.said = true;
        return false;
      }
      return true;
    },
  };
  function mend(id) {
    const h = camp.harm,
      k = max(0, 0.45 - 0.1125 * (C.loyalty(state(), id) - 1)); // what is left of it: at full loyalty nothing
    for (const p of PARTS) h[p] *= k;
    h.heat *= k;
    h.fire = h.blaze = h.lit = 0; // a fire under the bonnet is out
    h.out = health({ ...h, out: false }) <= 0;
    settle(h);
    const b = camp.body;
    if (b.spec.nitro) b.nitro = b.spec.nitro;
    camp.rewind.clear();
    sfx('buy');
    E.pop(k ? 'Patched up' : 'As good as new', 'good');
  }

  /** What lies ahead, for the spotter: the nearest of patrols, road blocks and speed traps */
  function look(n) {
    const b = camp.body,
      d = face(),
      { police } = camp,
      found = [];
    const add = (key, what, s, more) => {
      const x = (s - b.s) * d;
      if (x > -8 && x < 1000) found.push({ key, what, d: x, ...more });
    };
    const k = police.block;
    if (k && k.road === camp.road) {
      const side = k.gap * k.dir;
      add('block' + k.s, side ? `Road block, gap ${side < 0 ? 'left' : 'right'}` : 'Road block, gap in the middle', k.s, { hot: 1 });
    }
    const u = police.patrol;
    n.mark = null;
    if (police.state === 'calm' && u?.t.on) {
      const road = S.di < DOWN ? camp.road : u.t.road;
      n.mark = { road, s: u.t.s, lat: u.t.lat, police: true };
      if (road === camp.road) add('patrol', u.t.parked ? 'Speed check' : 'Patrol', u.t.s, { hot: 1 });
      else if (S.di === DOWN) found.push({ key: 'patrol' + road, what: `Patrol on ${ROAD[road].name}`, d: 2000 });
    }
    const { di } = S;
    for (const t of TRAPS) if (t.di === di && (t.road || RING[t.di]) === camp.road) add(t.id, 'Speed trap', t.s);
    found.sort((p, q) => p.d - q.d);
    n.spy = found[0] || null;
    if (n.spy && n.spy.d < 700 && !seen.has(n.spy.key)) {
      seen.add(n.spy.key);
      sfx(n.spy.hot ? 'radio' : 'chime', 0.8);
    }
  }

  // ---------------------------------------------------------------- their story on the road
  /** Something their first steps count */
  function did(k, add) {
    const st = state(),
      id = C.count(st, k, add);
    if (!id) return;
    const pay = C.finish(st, id, 1);
    if (!pay) return;
    const cash = rules.pay(pay.cash, camp.career.payPct('road'));
    st.cash += cash;
    st.fans += pay.fans;
    camp.rewind.clear();
    E.pop(`+¥${cash.toLocaleString('en')}, ${pay.fans} fans`, 'cash');
    sfx('win', 0.6);
    rise.say({ title: RIVALS[id].name, jp: RIVALS[id].jp, text: LINES[id].did, kind: 'crew' });
    rise.changed();
    E.save?.();
  }
  /** Once a step in free roam: km, clean and unbroken driving, speed, a place to stop at */
  function measure(dt) {
    const st = state(),
      b = camp.body,
      m = b.speed * dt;
    km += m / 1000;
    if (km > 0.05) {
      // in small pieces: the save need not change sixty times a second
      const want = C.wanted(st),
        x = km;
      km = 0;
      C.ride(st, x);
      if (want.has('km')) did('km', x);
      if (want.has('clean')) did('clean', (run.clean += x));
      if (want.has('roll')) did('roll', (run.roll += x));
      if (want.has('there')) {
        const id = C.asking(st, 'there'),
          { di } = C.PEOPLE[id].ask;
        if (town(S.di) === di || S.di === di) did('there', x);
      }
    }
    run.still = b.speed < 1 ? run.still + dt : 0;
    if (run.still > 1) run.roll = 0;
    const id = C.asking(st, 'fast');
    if (id && b.speed * 3.6 > C.PEOPLE[id].ask.v) did('fast', dt);
    const g = C.asking(st, 'go');
    go = g ? C.PEOPLE[g].ask.at : null;
    if (!go) led = false;
    if (go && at(go) && b.speed < 7) {
      go = null;
      unlight();
      did('go', 1);
    }
  }
  let ask = 6; // seconds until the next look at who would like to join
  const open = {}; // id: the step of theirs that waits at the garage. Told once each time the page is opened
  /** Somebody has come far enough with you for their race, or for the rest of it */
  function stories() {
    for (const id of four()) {
      const st = C.story(state(), id),
        n = st.ready && (st.kind === 'race' || st.kind === 'last') ? st.step : 0;
      if (n && open[id] !== undefined && open[id] !== n) {
        const who = RIVALS[id].name.split(' ')[0];
        rise.say({
          title: n === 2 ? `${who} has a race for you` : `${who} wants to tell you something`,
          jp: RIVALS[id].jp,
          text: 'Pause, Your rise, Your crew.',
          kind: 'crew',
        });
        open[id] = n;
        return;
      }
      open[id] = n;
    }
  }

  // ---------------------------------------------------------------- what stands on the screen
  let ui = null,
    drawn = '',
    placed = 0;
  const mk = (tag, o = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), o);
    e.append(...kids);
    return e;
  };
  function build() {
    const b = mk(
      'button',
      { type: 'button', id: 'crewb', hidden: true },
      mk('span', { className: 'cw-face' }),
      mk('span', { className: 'cw-txt' }, mk('small'), mk('b')),
      mk('kbd'),
      mk('i', { className: 'cw-bar' }),
      mk('span', { className: 'cw-pips' }),
    );
    let finger = null;
    const lift = e => {
      if (e.pointerId !== finger) return;
      finger = null;
      E.held.crew = false;
    };
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      b.setPointerCapture?.(e.pointerId);
      finger = e.pointerId;
      E.held.crew = true;
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, lift);
    b.addEventListener('contextmenu', e => e.preventDefault());
    E.stage.append(b);
    return b;
  }
  const TOUCH = () => matchMedia('(hover: none)').matches;
  function show() {
    const list = four(),
      vis = list.length > 0 && free() && !E.busy() && (inTown() || list.some(id => C.PEOPLE[id].move === 'scout'));
    if (!vis) {
      if (ui && !ui.hidden) ui.hidden = true;
      return;
    }
    ui ||= build();
    if (ui.hidden) ((ui.hidden = false), (placed = 0));
    const id = shown(),
      p = C.PEOPLE[id],
      on = now?.id === id,
      wait = cool[id] > 0 && !on,
      mv = C.moveOf(state(), id),
      name = RIVALS[id].name.split(' ')[0];
    let head = `${name}, ${mv.name.toLowerCase()}`,
      text = wait ? clock(cool[id]) : why(id) ? idle(p.move) : 'Ready',
      bar = wait ? 1 - cool[id] / (p.move === 'fixer' ? NIGHT : mv.wait + mv.long) : 1,
      hot = false;
    if (on) {
      bar = clamp(1 - now.t / now.long, 0, 1);
      if (now.k === 'blocker') text = now.phase ? (now.phase > 1 ? 'Done' : 'Holding them') : 'Go past';
      if (now.k === 'tow') text = now.phase ? (now.phase > 1 ? 'Done' : now.wake > 0.4 ? 'In the wake' : 'Get in behind') : 'Coming past';
      if (now.k === 'fixer') ((text = now.phase ? 'Done' : now.say), (bar = now.phase ? 1 : now.work / HANDS));
      if (now.k === 'spotter') {
        const q = now.spy;
        text = !q ? 'All clear' : q.d > 1000 ? q.what : `${q.what}, ${max(0, round(q.d / 10) * 10)} m`;
        hot = !!q?.hot && q.d < 700;
      }
      if (now.k === 'scout') text = `${now.at.name}, on the map`;
      if (now.k === 'caller')
        ((text = `${clock(now.left)} for ¥${rules.pay(now.pay, camp.career.payPct('road')).toLocaleString('en')}`), (hot = now.left < 12));
    }
    const key = [id, head, text, on, wait, hot, list.map(x => (cool[x] > 0 ? 0 : 1)).join(''), nameOf('crew')].join('|');
    ui.style.setProperty('--k', bar.toFixed(3));
    if (key !== drawn) {
      drawn = key;
      const [f, t, k, , pips] = ui.children;
      if (f.dataset.id !== id) ((f.dataset.id = id), f.replaceChildren(mini(id)));
      t.children[0].textContent = head;
      t.children[1].textContent = text;
      k.textContent = nameOf('crew');
      ui.className = (on ? 'on' : wait ? 'wait' : why(id) ? 'idle' : 'ready') + (hot ? ' hot' : '');
      ui.setAttribute('aria-label', `${head}: ${text}. Press to call, hold for the next`);
      pips.replaceChildren(...list.map(x => mk('i', { className: (x === id ? 'me ' : '') + (cool[x] > 0 ? '' : 'up') })));
    }
    if (TOUCH() && placed++ % 20 === 0) place();
  }
  const idle = k =>
    ({ blocker: 'For a chase', tow: 'Not now', fixer: 'Nothing to mend', caller: 'Not now', scout: 'Nothing left', spotter: 'Not now' })[k];
  /** A phone: above the arrows, whichever hand and size the player chose */
  function place() {
    const stage = E.stage.getBoundingClientRect(),
      r = document.querySelector('#touch [data-hold="left"]')?.getBoundingClientRect(),
      q = document.querySelector('#touch [data-hold="right"]')?.getBoundingClientRect();
    if (!r?.width || !q?.width) return;
    const right = (r.left + q.right) / 2 > stage.left + stage.width / 2;
    ui.style.bottom = `${round(stage.bottom - min(r.top, q.top) + 10)}px`;
    ui.style.left = right ? 'auto' : `${round(r.left - stage.left)}px`;
    ui.style.right = right ? `${round(stage.right - q.right)}px` : 'auto';
  }

  // ---------------------------------------------------------------- the part
  function drop() {
    finish(false);
    go = null;
    unlight();
  }
  function step(dt) {
    const list = four();
    // a menu, a photo: the campaign does not step then, so nothing here moves either
    if (camp.mode !== 'roam') {
      if (now || lit) drop();
      show();
      return;
    }
    for (const id in cool) if (cool[id] > 0) cool[id] -= dt;
    const d = camp.nights?.driven ?? 0;
    if (d < last) for (const id in cool) if (C.PEOPLE[id].move === 'fixer') cool[id] = 0;
    last = d;
    if ((ask -= dt) < 0 && camp.idle) {
      ask = 5;
      const ids = C.news(state());
      if (ids.length)
        rise.say({
          title: ids.length > 1 ? `${ids.length} rivals would ride with you` : `${RIVALS[ids[0]].name} would ride with you`,
          jp: '仲間',
          text: 'Pause, Your rise, Your crew: an answer is all it takes.',
          kind: 'crew',
        });
      else stories();
    }
    if (!list.length) {
      down = 0;
      return show();
    }
    if (!list.includes(sel)) sel = list[0];
    // the key
    if (camp.inp.crew) {
      if ((down += dt) > HOLD) {
        // held: the next one, and the next again if it stays down
        sel = list[(list.indexOf(shown()) + 1) % list.length];
        sfx('move');
        peek = 4;
        held = true;
        down = HOLD - 0.55;
      }
    } else {
      if (down > 0 && !held) call(shown());
      down = 0;
      held = false;
    }
    if (peek > 0 && !held) peek -= dt;
    // who would be of use now
    const law = camp.police.state === 'chase';
    if (law !== chase) {
      chase = law;
      if (!now) sel = best() || sel;
    }
    if (now) {
      aimAt(camp, T);
      const n = now;
      if (!free() || (n.m && (!n.m.on || !inTown()))) {
        if (n.k === 'caller' || (n.m && n.t < 3)) cool[n.id] = min(cool[n.id], 45);
        finish(false);
      } else if (!STEP[n.k](n, dt)) finish(n.k !== 'fixer' || n.phase > 0);
      if (!now && cool[sel] > 0) sel = best() || list.find(id => !(cool[id] > 0)) || sel;
    }
    if (free()) measure(dt);
    if (((tick += dt) > 0.4 || !lit) && (now?.goal || go)) ((tick = 0), light(now?.goal || go));
    else if (!now?.goal && !go) unlight();
    show();
  }

  return {
    ready,
    call,
    get out() {
      return !!now?.m;
    },
    get now() {
      return now;
    },
    get goal() {
      return camp.mode === 'roam' ? now?.goal || (led && camp.police.state === 'calm' && go) || null : null;
    },
    /** The way to the place a favour is about, until you are there: only when asked for on its page */
    lead() {
      led = true;
    },
    get shown() {
      return sel;
    },
    /** Tests: everybody can be called again */
    rested() {
      for (const id in cool) cool[id] = 0;
    },
    marks() {
      if (!now) return [];
      return now.m ? [{ road: now.m.road, s: now.m.s, lat: now.m.lat, friend: true }] : now.mark ? [now.mark] : [];
    },
    begin() {
      drop();
      for (const id in cool) cool[id] = 0;
      ready();
    },
    leave() {
      drop();
      if (ui) ui.hidden = true;
    },
    moved() {
      if (now) drop();
      run.clean = run.roll = 0;
    },
    step,
    touch(v, knock) {
      if (knock && camp.mode === 'roam') {
        run.clean = after(run.clean, camp.perk('slip'));
        if (C.asking(state(), 'clean')) C.count(state(), 'clean', run.clean);
      }
    },
    feat(name, pts, once) {
      if (once && camp.mode === 'roam' && /^near miss/i.test(name)) did('near', 1);
    },
    hear(kind, data) {
      if (kind === 'event') return;
      if (kind === 'chain') did('chain', data.points);
      else if (kind === 'zone') data.value > 0 && did('zone', 1);
      else if (kind === 'trap') data.stars > 0 && did('trap', 1);
      else if (kind === 'battle') data.won && did('battle', 1);
      else if (kind === 'taxi') data.good && did('taxi', 1);
      else if (['dare', 'takedown', 'escape'].includes(kind)) did(kind, 1);
    },
    /** What a rewind takes back: how far they have come with you, and the steps that count */
    keep(r) {
      const c = C.read(state());
      r.num(run, 'clean');
      r.num(run, 'roll');
      for (let i = 0; i < C.SEATS; i++) {
        const m = c.in[c.four[i]] || SPARE;
        r.num(m, 'km');
        r.num(m, 'n');
      }
    },
  };
}
const SPARE = { km: 0, n: 0 };
