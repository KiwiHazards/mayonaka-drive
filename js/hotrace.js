// Hot pursuit races (events of type `pursuit`): a loop race that the police join. `camp.hot` while one is on.
// The police cars are entries in `camp.rivals` (`r.cop`: 1 a chaser, 2 one of the two that stand across the road), so that
// campaign.js `race` moves them, js/clash.js keeps them out of other cars, Rewind has them on its tape and a film shows them.
// They are not the `Chaser`s of free roam, and `camp.police.state` stays calm. All of them are on the list from the start;
// one that has nothing to do stands far beside the road (`FAR`, each further out than the last) with `duty` 0.
// `step` runs at the end of `race`, inside Rewind's taped chance: everything it changes is a number in `keep`. `show` runs
// after it and only draws (lamps, the strip, the helicopter): nothing there may change the drive.
import { THREE, clamp, lerp } from './kit.js';
import { RING } from './net.js';
import { HULL } from './crash.js';
import { knock, hurt } from './clash.js';
import { SQUAD_SPECS } from './squad.js';
import { profile } from './drive.js';
import { BOSSES } from './takedown.js';
import { TOOLS } from './toolbox.js';

const { abs, min, max, sin, cos, sqrt, floor, PI, sign } = Math,
  FAR = 1e6, // metres beside the road: not there
  HELD = 3, // seconds at a stand with one of them beside you: caught, as in "Shake them"
  SET = 520, // metres ahead of the field a road block is put up
  CALL = 400, // and ahead of you it is called on the radio
  NEAR = 240, // from here everybody makes for the gap
  BEHIND = 140, // metres behind you a car joins
  CARS = [0, 1, 2, 3, 4], // chasing at each heat
  OFF = 0,
  CHASE = 1,
  PARKED = 2,
  BLOCK = 3,
  OUT = 4,
  HOLDS = 5, // with a racer who has pulled over
  WAKES = 6;
/** What is kept of each police car and of each racer, and of the race itself (js/rewind.js) */
const UNIT = ['duty', 'lit', 'mark', 'pick', 'rest', 'dead', 'fool', 'cut', 'wake', 'home', 'gate', 'cap', 'far'],
  RACER = ['nab', 'bust', 'late', 'kit', 'shy', 'gate', 'cap'],
  STATE = ['live', 'age', 'heat', 'hot', 'slow', 'back', 'bi', 'bs', 'bt', 'clean', 't', 'top', 'out', 'blocks', 'spikes', 'cost', 'busts'],
  STATE0 = Object.fromEntries(STATE.map(k => [k, 0]));
export const racing = ev => ev?.type === 'race' || ev?.type === 'pursuit';

/** Chance of our own for building cars: three.js names what it makes with Math.random, and the traffic's must not move */
function apart(fn) {
  const real = Math.random;
  let s = 20260101;
  Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  try {
    return fn();
  } finally {
    Math.random = real;
  }
}

/**
 * Where two cars stand and where the way through is. side: -1 left, 0 middle, 1 right. half: the road's half width.
 * Plain: both across, one gap. With spikes: one across and one along the far wall; the wide gap between them has a strip over
 * all of it, and the other gap is between the first car's tail and the wall on `side`.
 */
export function layout(side, half, spikes) {
  const L = HULL.Patrol[0],
    W = HULL.Patrol[1];
  if (!spikes) {
    // as js/police.js `barricade` sets them
    const lats = side ? [-side * 0.1, -side * 5.2] : [-5.45, 5.45],
      edge = side ? L / 2 - 0.1 : 0; // where the first car ends, on the side of the gap
    return {
      lats,
      across: [1, 1],
      gap: side ? (side * (half + edge)) / 2 : 0,
      wide: side ? half - edge : 2 * (5.45 - L / 2),
      strip: null,
    };
  }
  const TIGHT = 2.95,
    a = side * (half - TIGHT - L / 2),
    b = -side * (half - 0.3 - W / 2),
    inA = side * (half - TIGHT - L), // the first car's nose
    inB = -side * (half - 0.3 - W); // the second car's side
  return {
    lats: [a, b],
    across: [1, 0],
    gap: side * (half - TIGHT / 2),
    wide: TIGHT,
    strip: { lat: (inA + inB) / 2, wide: abs(inA - inB) - 0.1 },
  };
}

export class HotRace {
  constructor(camp, ev) {
    this.camp = camp;
    this.ev = ev;
    this.d = ev.hot;
    this.k = { ...STATE0 };
    this.units = [];
    this.racers = [];
    this.blocksAt = [];
    this.fakeOn = false;
    this.heliUp = false;
    this.strip = null;
    this.view = { heat: 0, state: 'chase', text: '', sub: '', k: 0 };
    this.ear = { x: 0, z: 0 };
  }
  /** After the field stands on the grid: the police cars join the list, parked or far away */
  begin() {
    const c = this.camp,
      { E } = c,
      d = this.d,
      ev = this.ev,
      at = (di, s, lap = 0) => ((c.G(di, s) - c.g0 + c.loop) % c.loop) + lap * c.loop,
      tries = c.career.state.notes?.[ev.id]?.n || 0;
    this.racers = [...c.rivals];
    for (const q of this.racers) Object.assign(q, { nab: 0, bust: 0, late: 0, kit: d.tool?.[0] === q.r.id ? 1 : 0, shy: 0, gate: 0 });
    const sides = d.spikes ? [-1, 1] : [-1, 1, 0];
    this.blocksAt = (d.blocks || []).map(([di, s, lap], i) => ({
      di,
      s,
      at: at(di, s, lap),
      side: sides[(tries + i * (d.spikes ? 1 : 2)) % sides.length],
      half: E.defs[di].kind === 'street' ? 7.75 : 8.15,
    }));
    const pool = (c.hotPool ||= [[], []]),
      used = [0, 0],
      make = (kind, cop, i) => {
        const ty = E.squad()[kind],
          p = (pool[kind][used[kind]++] ||= apart(() => {
            const car = ty.make(),
              outer = new THREE.Group();
            outer.add(car.group);
            E.setLayer(outer, 1);
            E.scene.add(outer);
            return { car, outer };
          })),
          spec = c.police.spec(kind),
          skill = d.skill ?? 0.93,
          e = {
            r: { id: 'hot' + i, car: ty.name, name: 'Police', skill },
            cop,
            kind,
            g: c.g0,
            gone: 0,
            lat: FAR * (i + 1), // each its own place out there: two in one spot would be knocked apart, on to the road
            to: FAR * (i + 1),
            spot: FAR * (i + 1),
            v: 0,
            vl: 0,
            psi: 0,
            skill,
            spec,
            prof: profile(spec, g => c.curveG(g), c.loop, { skill, wet: c.wet }),
            think: i * 0.05,
            out: 0,
            brake: 0,
            len: HULL[ty.name][0],
            wid: HULL[ty.name][1],
            react: 1e9, // campaign.js never drives it by itself: only while `goal` is set
            pace: 1,
            pull: 1,
            mass: spec.mass,
            done: 0,
            rpm: 3000,
            duty: OFF,
            lit: 0,
            mark: -2,
            pick: 0,
            rest: 0,
            dead: 0,
            fool: 0,
            cut: 0,
            wake: 0,
            home: 0,
            gate: 0,
            far: 0,
            glow: 0,
            siren: 0,
            flash: 1,
            phase: i * 1.7,
            inner: p.car.group,
            log: [], // when its lamps went on and off, by the race's clock: a film shows them as they were
            was: 0,
            park: 0,
          };
        e.o = {
          group: p.outer,
          specs: SQUAD_SPECS[ty.name],
          update: q => {
            this.bar(e, q);
            q.siren = e.siren;
            q.flash = e.flash;
            p.car.update(q);
          },
        };
        p.outer.visible = false;
        p.car.group.rotation.y = 0;
        this.units.push(e);
        c.rivals.push(e);
        return e;
      };
    (d.cars || [0]).forEach((kind, i) => make(kind, 1, i));
    // the two of a road block: the same two every time, and they never chase, so their shape on the road never changes
    if (this.blocksAt.length) {
      const lay = layout(1, 8, d.spikes);
      for (let j = 0; j < 2; j++) {
        const e = make(0, 2, this.units.length);
        e.across = lay.across[j];
        if (e.across) [e.len, e.wid] = [e.wid, e.len]; // as campaign.js and js/clash.js see it: a box along the road
        e.inner.rotation.y = e.across ? -(PI / 2 - 0.12) * (j ? -1 : 1) : -0.1;
      }
      if (d.spikes) this.strip = apart(() => c.tools.model('strip'));
    }
    // parked on the hard shoulder, lamps off
    this.parked = (d.parked || []).map(([di, s, lap]) => at(di, s, lap));
    this.parked.forEach((m, i) => {
      const u = this.units[i],
        half = E.defs[d.parked[i][0]].kind === 'street' ? 7.75 : 8.15;
      if (!u) return;
      this.place(u, m, -(half - u.wid / 2 - 0.12), 0, PARKED);
      u.park = 1;
    });
    this.joinAt = d.at ?? (this.parked.length ? Infinity : 800);
  }
  place(u, gone, lat, v, duty) {
    const c = this.camp;
    u.gone = gone;
    u.g = (((c.g0 + gone) % c.loop) + c.loop) % c.loop;
    u.lat = u.to = u.home = lat;
    u.v = v;
    u.vl = u.psi = 0;
    u.duty = duty;
    u.goal = duty === CHASE ? v : duty === OFF || duty === PARKED ? undefined : 0;
    u.hold = duty === CHASE || duty === OFF ? undefined : lat;
    u.stun = u.down = u.push = u.sore = 0;
    u.dead = u.fool = u.cut = u.rest = u.pick = u.gate = u.far = 0;
    u.cap = undefined;
    u.mark = -2;
  }
  away(u) {
    this.place(u, 0, u.spot, 0, OFF);
    u.lit = 0;
  }
  get live() {
    return !!this.k.live;
  }
  get chasers() {
    return this.units.filter(u => u.cop === 1);
  }
  running(q) {
    return !q.bust && !q.done;
  }

  // ---------------------------------------------------------------- one step, inside the tape
  step(dt) {
    const c = this.camp,
      k = this.k;
    if (c.mode === 'grid') return;
    if (c.mode !== 'run') {
      // over: they slow down where they are
      for (const u of this.units) if (u.duty === CHASE || u.duty === WAKES) ((u.goal = max(0, u.v - 6 * dt)), (u.hold = undefined));
      return;
    }
    const b = c.body,
      me = c.gone;
    let lead = me;
    for (const q of this.racers) if (!q.bust) lead = max(lead, q.gone);
    lead = min(lead, me + 900); // what happens further ahead than that nobody sees
    this.join(dt, lead);
    if (k.live) {
      k.age += dt;
      k.t += dt;
      k.top = max(k.top, b.speed * 3.6);
      k.hot += dt / (this.d.rise || 45);
      const heat = min(this.d.heat || 2, 1 + floor(k.hot));
      if (heat > k.heat) {
        k.heat = heat;
        if (heat > 1) c.E.pop('Heat ' + heat, 'warn');
      }
    }
    this.blocks(dt, lead);
    for (const u of this.units) {
      if (u.cop !== 1) continue;
      if (u.down > 0 && u.duty !== OUT && u.duty !== OFF) this.lost(u);
      if (u.duty === CHASE) this.drive(u, dt);
      else if (u.duty === OUT) this.wreck(u);
      else if (u.duty === HOLDS) this.hold(u, dt);
      else if (u.duty === WAKES && (u.wake -= dt) <= 0) {
        u.duty = CHASE;
        u.goal = 4;
        u.hold = undefined;
      }
    }
    this.settle();
    if (k.live) this.field(dt);
    if (k.live) this.watch(dt);
    if (k.live) c.police.wire.frame(dt, true, false, k.heat, k.slow > 0.4, b.speed * 3.6); // the radio and the report listen (js/chase.js)
  }
  /**
   * A police car that has run into the tail of a car before it. `race` asks each car about those after it on the list
   * before they have moved, so a later car that drives into an earlier one from behind is never asked: here it is.
   */
  settle() {
    const c = this.camp,
      S = c.E.S,
      L = c.paths[S.di]?.len;
    if (!L) return;
    for (const u of this.units) {
      if (!u.duty || u.duty === BLOCK) continue;
      const s = c.local(u.g);
      if (s < 1 || s > L - 1 || abs(s - c.body.s) > 700) continue;
      for (const q of c.rivals) {
        if (q === u) break;
        if (abs(q.lat) > 20) continue;
        const sq = c.local(q.g);
        if (abs(sq - s) > 6 || sq < s) continue;
        const hit = knock(u, q, sq - s, q.lat - u.lat, (u.len + q.len) / 2, (u.wid + q.wid) / 2);
        if (!hit) continue;
        c.nudge(u, hit.a);
        c.nudge(q, hit.b);
        if (hit.hit > 5) (hurt(q, hit.hit * 0.6, -hit.side), hurt(u, hit.hit * 0.6, hit.side));
      }
    }
  }
  /** The police come: those parked wake as the field goes by, the others come up from behind you */
  join(dt, lead) {
    const c = this.camp,
      k = this.k,
      d = this.d;
    this.parked.forEach((m, i) => {
      const u = this.units[i];
      if (u.duty !== PARKED || lead < m - 20) return;
      u.duty = WAKES;
      u.wake = 1.1 + i * 0.5;
      u.lit = 1;
      this.start();
    });
    if (!k.live && lead >= this.joinAt) this.start();
    if (!k.live) return;
    if (k.back > 0) k.back -= dt;
    const chasing = this.units.filter(u => u.cop === 1 && (u.duty === CHASE || u.duty === WAKES)).length,
      want = min(d.cars.length, CARS[k.heat] ?? 1),
      spare = this.units.find(u => u.cop === 1 && u.duty === OFF);
    if (chasing >= want || !spare || k.back > 0 || this.parked.some((m, i) => this.units[i].duty === PARKED && m > lead)) return;
    // behind you, where there is room
    let gone = c.gone - BEHIND,
      lat = -2.1;
    for (let n = 0; n < 6; n++) {
      const full = l => c.rivals.some(r => r !== spare && abs(r.gone - gone) < 14 && abs(r.lat - l) < 2.4);
      if (!full(-2.1)) break;
      if (!full(-5.4)) {
        lat = -5.4;
        break;
      }
      gone -= 16;
    }
    this.place(spare, gone, lat, clamp(c.body.along(), 18, 70), CHASE);
    spare.lit = 1;
    k.back = d.back || 14;
    c.police.wire.tell('join', spare.kind, chasing + 1);
  }
  start() {
    const c = this.camp,
      k = this.k;
    if (k.live) return;
    k.live = 1;
    k.heat = 1;
    k.back = 0;
    c.police.wire.begin(1, 'race');
    c.E.P.sfx?.('radio');
    c.E.pop('Police. They are after all of you', 'warn');
  }
  /** Who a car goes for: the nearest racer, you or a rival. -1 you, i a rival, -2 nobody */
  choose(u) {
    const c = this.camp,
      d = this.d;
    let best = 700,
      mark = -2;
    const look = (i, gone) => {
      let far = abs(gone - u.gone);
      if (this.units.some(o => o !== u && o.cop === 1 && o.duty === CHASE && o.mark === i)) far += 160; // one each, while there are enough
      if (i === u.mark) far -= 30;
      if (far < best) {
        best = far;
        mark = i;
      }
    };
    if (!(c.tools.jam > 0) && !(u.fool > 0)) look(-1, c.gone + (d.shy || 0));
    this.racers.forEach((q, i) => this.running(q) && !(q.shy > 0) && look(i, q.gone));
    return mark;
  }
  /** One car after its racer: up to them, beside them, in front of them */
  drive(u, dt) {
    const c = this.camp,
      k = this.k,
      b = c.body,
      top = u.prof[floor(u.g / 5) % u.prof.length];
    if (u.fool > 0) u.fool -= dt;
    if (u.dead > 0) {
      // a pulse: the engine is out, it rolls
      u.dead -= dt;
      u.goal = max(0, u.v - 3.2 * dt);
      u.hold = undefined;
      return;
    }
    if ((u.pick -= dt) <= 0) {
      u.pick = 0.6;
      u.mark = this.choose(u);
    }
    const q = u.mark >= 0 ? this.racers[u.mark] : null;
    if (u.mark === -2 || (q && !this.running(q))) {
      // nobody to go for: it follows the road, and leaves once nobody can see it go
      u.pick = 0;
      u.goal = min(top, 34);
      u.hold = undefined;
      u.far += dt;
      if (u.far > 6 && abs(u.gone - c.gone) > 260) this.away(u);
      return;
    }
    u.far = 0;
    const T = q || { gone: c.gone, lat: b.lat, v: max(0, b.along()), wid: b.width },
      gap = T.gone - u.gone,
      mine = !q;
    if (u.gate) return; // on its way through a road block: `blocks` has it
    if (gap > 14) {
      // up to them
      u.goal = min(top * (gap > 80 ? 1.07 : 1.02), T.v + clamp(gap * 0.3, 2, 14));
      u.hold = undefined;
      if (gap > 30) u.cut = u.rest = 0;
      return;
    }
    const side = T.lat > 0.5 ? -1 : T.lat < -4.4 ? 1 : u.lat >= T.lat ? 1 : -1,
      BESIDE = mine ? 4 : 6,
      ACROSS = mine ? 2 : 4;
    if (u.rest > 0) {
      // it has had its go: off to one side and slower, so that they get by
      u.rest -= dt;
      u.hold = clamp(T.lat + (u.lat >= T.lat ? 1 : -1) * 3.6, -6.2, 6.2);
      u.goal = max(T.v - 6, min(top * 0.5, T.v));
      return;
    }
    u.cut += dt;
    if (u.cut < BESIDE || gap > -(T.len || 4.4) / 2 - u.len / 2 - 1.5) {
      // beside, on the side with more room; from heat 3 now and then a lean on them. Then past them
      const lean = k.heat >= 3 && (k.age + u.phase) % 5 < 0.9 ? (mine ? 0.9 : 1.2) : 0,
        past = u.cut >= BESIDE;
      u.hold = clamp(T.lat + side * ((T.wid + u.wid) / 2 + 0.7 - (past ? 0 : lean)), -6.6, 6.6);
      u.goal = min(top * 1.04, T.v + (past ? 5 : clamp((gap + 1) * 0.7, -4, 5)));
    } else {
      // in front: across their way and slower, for a moment
      u.hold = T.lat;
      u.goal = max(T.v - (mine ? 5 : 6), min(top * 0.5, T.v));
    }
    if (u.cut > BESIDE + ACROSS) {
      u.cut = 0;
      u.rest = mine ? 9 : 5;
      if (mine) u.fool = max(u.fool || 0, 18); // it has had its go at you: now somebody else, if anybody is near
    }
  }
  /** Shoved out by you (js/takedown.js): it stands where it stopped, half its bar dark */
  lost(u) {
    const c = this.camp,
      k = this.k;
    u.duty = OUT;
    k.out++;
    k.hot += 0.5;
    k.cost += u.kind ? 4200000 : 2400000;
    k.back = max(k.back, 8);
    const at = u.o.group.position;
    // what a listener asks of a car that is out: how far off, where, how fast (js/chase-ui.js throws its sparks there)
    c.police.wire.tell('out', { gap: abs(u.gone - c.gone), cs: { x: at.x, z: at.z, h: u.o.group.rotation.y }, speed: u.v }, 'push', u.kind);
  }
  wreck(u) {
    const c = this.camp;
    if (u.down < 1.2) u.down = 1.2; // js/takedown.js: turned, at a stand
    u.goal = 0;
    u.hold = u.lat;
    u.sore = 3;
    if (abs(u.gone - c.gone) > 320 && !this.racers.some(q => this.running(q) && abs(q.gone - u.gone) < 200)) {
      u.down = 0;
      this.away(u);
    }
  }
  /** Behind the racer it stopped, until you are far away */
  hold(u, dt) {
    u.goal = 0;
    u.rest -= dt;
    if (u.rest < 0 && abs(u.gone - this.camp.gone) > 300) this.away(u);
  }
  /** The racers: who has a car beside them for how long, who is caught, who uses a tool */
  field(dt) {
    const c = this.camp,
      k = this.k,
      d = this.d,
      most = d.busts ?? 1;
    for (const q of this.racers) {
      if (q.shy > 0) q.shy -= dt;
      if (q.bust) {
        q.goal = 0;
        q.haz = 1;
        continue;
      }
      if (q.done) continue;
      let by = null,
        far = 1e9;
      for (const u of this.units) {
        if (u.cop !== 1 || u.duty !== CHASE || u.dead > 0) continue;
        const along = abs(u.gone - q.gone);
        if (along < far) {
          far = along;
          by = u;
        }
      }
      const close = by && far < 9 && abs(by.lat - q.lat) < 4.5,
        down = q.down > 0 || q.stun > 0;
      if (close) q.nab += dt * (down || q.v < 12 ? 3 : 1);
      else q.nab = max(0, q.nab - dt * 0.6);
      // one of them has something in the glovebox, for the police only
      if (q.kit > 0 && by && far < 26 && q.nab > 2) {
        q.kit = 0;
        q.nab = 0;
        const tool = d.tool[1],
          first = q.r.name.split(' ')[0];
        if (tool === 'pulse') by.dead = TOOLS.pulse.time;
        else q.shy = 12;
        for (const u of this.units) if (u.mark === this.racers.indexOf(q)) u.pick = 0;
        c.E.pop(`${first} used a ${TOOLS[tool].short.toLowerCase()}`, 'skill');
        c.police.wire.tell('tool', tool, 'racer');
      }
      const boss = BOSSES.has(q.r.id);
      if (boss) q.nab = min(q.nab, 3);
      // shoved out by you with one of them in sight, or boxed for long enough
      // shoved out by you with one of them near: theirs, whatever they have stopped already
      if (!boss && q.down > 0 && by && far < 90) this.bust(q, by, 'shove');
      else if (!boss && q.nab >= 6 + (q.skill - 0.8) * 30 && k.busts < most) this.bust(q, by);
      else if (k.busts >= most) q.nab = min(q.nab, 3); // they have stopped all they may
    }
  }
  bust(q, u, how = 'police') {
    const c = this.camp,
      k = this.k;
    q.bust = 1;
    q.goal = 0;
    q.hold = -6.6;
    q.cap = undefined;
    q.gate = 0;
    q.haz = 1;
    if (how !== 'shove') k.busts++;
    if (u && u.cop === 1) {
      u.duty = HOLDS;
      u.rest = 20;
      u.hold = -6.6;
      u.goal = 0;
    }
    const left = this.racers.filter(x => !x.bust).length;
    c.E.pop(`${q.r.name.split(' ')[0]} is ${how === 'block' ? 'in the road block' : 'pulled over'}. ${left} of them left`, 'skill');
    c.police.wire.tell('pulled', q.r.name, left, how === 'block' ? 'block' : 'police');
  }
  /**
   * You: at a stand with one of them beside you is the end, as in "Shake them". Beside a car of a road block it takes
   * twice as long: whoever runs into one needs a moment to back out
   */
  watch(dt) {
    const c = this.camp,
      k = this.k,
      b = c.body;
    let rate = 0;
    for (const u of this.units) {
      if (u.duty === OFF || u.duty === PARKED || u.duty === OUT || abs(u.lat - b.lat) > 7) continue;
      if (abs(u.gone - c.gone) < (u.cop === 2 ? 5 : 9.5) + u.len / 2) rate = max(rate, u.cop === 2 ? 0.5 : 1);
    }
    if (k.age > 3 && b.speed < 2.6 && rate) k.slow += dt * rate;
    else k.slow = max(0, k.slow - dt * 2);
    if (k.slow >= HELD) {
      c.police.wire.finish('caught', k.heat, 0);
      c.end(false, 'Pulled over');
    }
  }

  // ---------------------------------------------------------------- road blocks
  blocks(dt, lead) {
    const c = this.camp,
      k = this.k,
      d = this.d,
      B = this.blocksAt[k.bi],
      cars = this.units.filter(u => u.cop === 2);
    if (!B) return;
    const me = c.gone,
      L = layout(B.side, B.half, d.spikes);
    if (!k.bs) {
      if (!k.live || lead < B.at - SET) return;
      if (me > B.at - 200) return void k.bi++; // too late for this one: you would see it appear
      cars.forEach((u, j) => {
        this.place(u, B.at + j * 2, L.lats[j], 0, BLOCK);
        u.lit = 1;
      });
      k.bs = 1;
      k.clean = 1;
      k.cost += 120000;
      // now and then one of them leaves it too late
      const can = this.racers.filter(q => this.running(q) && !BOSSES.has(q.r.id) && q.gone < B.at - 60);
      if (can.length > 2 && k.busts < (d.busts ?? 1) && Math.random() < (d.clip ?? 0.25)) can[floor(Math.random() * can.length)].late = 1;
    }
    // they stand: whoever runs into one moves it
    for (const u of cars) {
      u.goal = 0;
      u.sore = 3;
      const moved = u.v > 0.4 || abs(u.lat - u.home) > 0.06;
      if (moved && abs(me - B.at) < 16) k.clean = 0;
      u.hold = u.lat;
    }
    // No traffic in it, where nobody sees a car go. Until you are through nothing comes the other way either: the gap may
    // be on that side of the road, and the road beyond is shut
    for (const t of c.E.traffic) {
      if (!t.on || c.E.S.di !== B.di || abs(t.s - c.body.s) < 110) continue;
      if (k.bs < 3 ? t.s > B.s - 110 || (t.dir < 0 && t.s > c.body.s) : abs(t.s - B.s) < 110) c.drop(t);
    }
    if (k.bs === 1 && me >= B.at - CALL && c.E.S.di === B.di && me < B.at - 40) {
      k.bs = 2;
      const way = !B.side ? 'in the middle' : B.side < 0 ? 'on the left' : 'on the right';
      c.police.wire.tell('block', RING[B.di], B.s, B.side);
      c.E.P.sfx?.('radio');
      c.E.pop(d.spikes ? `Road block. Spikes in the wide gap, the other is ${way}` : `Road block, gap ${way}`, 'warn');
    }
    // everybody makes for the gap, one at a time, and slower
    const through = d.spikes ? 25 : 32;
    for (const e of c.rivals) {
      if (e.cop === 2 || e.bust || e.duty === OFF || e.duty === PARKED || e.duty === OUT || e.duty === HOLDS) continue;
      const left = B.at - e.gone;
      if (left > 0 && left < NEAR) {
        e.gate = 1;
        if (e.late) {
          e.hold = L.lats[0]; // sees it too late
          e.cap = undefined;
        } else {
          e.hold = L.gap;
          e.cap = sqrt(through * through + 2 * 5 * max(0, left - 25));
        }
        if (e.cop) e.goal = min(e.cap ?? 99, e.prof[floor(e.g / 5) % e.prof.length]);
        if (e.late && left < 16 && (e.stun > 0 || e.v < 10)) k.busts < (d.busts ?? 1) ? this.bust(e, null, 'block') : (e.late = 0);
      } else if (e.gate && (left <= -12 || left >= NEAR)) {
        e.gate = 0;
        e.hold = e.cap = undefined;
        if (e.late) e.late = 0;
      } else if (e.gate && e.late && (e.stun > 0 || e.v < 10)) k.busts < (d.busts ?? 1) ? this.bust(e, null, 'block') : (e.late = 0);
    }
    if (k.bs < 3 && me > B.at + 5) {
      const b = c.body,
        over = L.strip && abs(b.lat - L.strip.lat) < L.strip.wide / 2 + b.width / 2 - 0.25;
      k.bs = 3;
      k.bt = 0;
      c.police.wire.tell('through', !!k.clean, null);
      if (over) c.tools.soft();
      else if (L.strip) {
        k.spikes++;
        c.police.wire.tell('missed');
      }
      if (k.clean) {
        k.blocks++;
        c.feat(L.strip && !over ? 'Tight gap' : 'Through the gap', L.strip && !over ? 900 : 500, true, 'near');
      }
    }
    if (k.bs === 3) {
      k.bt += dt;
      const gone = !this.racers.some(q => this.running(q) && q.gone < B.at + 20 && q.gone > B.at - 600);
      if (me > B.at + 260 && (gone || k.bt > 25)) {
        for (const u of cars) this.away(u);
        for (const e of c.rivals)
          if (e.gate) {
            e.gate = 0;
            e.hold = e.cap = undefined;
            e.late = 0;
          }
        k.bi++;
        k.bs = 0;
      }
    }
  }
  /** For the traffic (campaign.js): room for a car that stands at the kerb, police or pulled over */
  kerb(t) {
    if (t.lane > -4) return 0;
    const c = this.camp;
    for (const r of c.rivals) {
      if (!(r.bust || r.duty === PARKED || r.duty === HOLDS || r.duty === WAKES) || r.lat > -5.6 || r.v > 6) continue;
      const gap = c.local(r.g) - t.s;
      if (gap > -10 && gap < 50) return 1.3;
    }
    return 0;
  }

  // ---------------------------------------------------------------- the player's tools (js/tools.js)
  /** A pulse: the nearest of them within reach rolls to a stand. Says whether one was near enough */
  pulse(range, time) {
    const c = this.camp;
    let best = range,
      hit = null;
    for (const u of this.units) {
      if (u.cop !== 1 || u.duty !== CHASE) continue;
      const far = Math.hypot(u.gone - c.gone, u.lat - c.body.lat);
      if (far < best) {
        best = far;
        hit = u;
      }
    }
    if (hit) hit.dead = time;
    return !!hit;
  }
  /** A decoy has just gone off: whoever is not right behind you follows it */
  decoy(time) {
    const c = this.camp;
    for (const u of this.units)
      if (u.cop === 1 && u.duty === CHASE && abs(u.gone - c.gone) > 13) {
        u.fool = time;
        u.pick = 0;
      }
  }

  // ---------------------------------------------------------------- the end
  /** From campaign.js `end`, before the result is made. At the line and not caught: that is a chase got away from */
  finish(won, why) {
    const c = this.camp,
      k = this.k,
      wire = c.police.wire;
    if (!wire.on) return null;
    if (why || !won) return (wire.finish('end'), null);
    // the numbers as the tape has them: a rewind must not count a road block twice
    Object.assign(c.chase.report, { t: k.t, top: k.top, out: k.out, blocks: k.blocks, spikes: k.spikes, cost: k.cost, heat: k.heat });
    wire.finish('away', k.heat, 0);
    return c.chase.last?.bounty || null;
  }
  leave() {
    const c = this.camp;
    c.police.wire.finish('end');
    for (const u of this.units) u.o.group.visible = false;
    if (this.strip) this.strip.visible = false;
    if (this.heliUp) c.heli.clear();
    c.police.lamp.on = false;
  }

  // ---------------------------------------------------------------- what is kept for a rewind (js/rewind.js `world`)
  keep(r) {
    for (const u of this.units) for (let i = 0; i < UNIT.length; i++) r.num(u, UNIT[i]);
    for (const q of this.racers) for (let i = 0; i < RACER.length; i++) r.num(q, RACER[i]);
    for (let i = 0; i < STATE.length; i++) r.num(this.k, STATE[i]);
  }

  // ---------------------------------------------------------------- only for the eye and the ear
  /** A car's roof bar and headlamps, each time it is drawn: on the road, while rewinding and in a film */
  bar(u, q) {
    const c = this.camp,
      gentle = c.police.gentle,
      f = gentle ? 0.3 : 0.95,
      t = q.t || 0;
    let lit = u.lit,
      dark = u.duty === PARKED;
    if (c.mode === 'replay') {
      const ct = c.replay.view?.ct ?? 0;
      lit = 0;
      for (const [at, on] of u.log) {
        if (at > ct) break;
        lit = on;
      }
      dark = !!u.park && !lit && !(u.log[0]?.[0] <= ct);
    }
    u.glow += (lit - u.glow) * min(1, (q.dt || 0.016) * 5);
    const w = sin(t * 2 * PI * f + u.phase);
    u.siren = u.glow < 0.02 ? 0 : sign(w) * u.glow * (gentle ? 0.45 + 0.15 * abs(w) : 0.18 + 0.82 * abs(w));
    if (u.duty === OUT && u.siren < 0) u.siren = 0; // put out: half its bar is dark
    u.flash = dark ? 0 : u.glow > 0.5 && !gentle ? 1 + 0.45 * sin(t * 2 * PI * 1.4 + u.phase) : 1;
  }
  /** After the step, never in a film: the light of the nearest bar on the road, the strip, the helicopter */
  show() {
    const c = this.camp,
      { E } = c,
      S = E.S,
      k = this.k,
      me = E.hero().group.position,
      lamp = c.police.lamp,
      run = c.mode === 'run' || c.mode === 'grid';
    let best = 90;
    lamp.on = false;
    this.first = null;
    for (const u of this.units) {
      if (u.lit !== u.was) {
        while (u.log.length && u.log.at(-1)[0] >= c.time) u.log.pop(); // a rewind took it back
        u.log.push([c.time, u.lit]);
        u.was = u.lit;
      }
      u.inner.visible = u.duty !== OFF;
      const g = u.o.group,
        far = Math.hypot(g.position.x - me.x, g.position.z - me.z);
      if (!(u.glow > 0.05 && g.visible && far < best)) continue;
      best = far;
      this.first = u;
      if (!run) continue;
      const q = abs(u.siren) * clamp((90 - far) / 30, 0, 1),
        a = -g.rotation.y;
      lamp.on = q > 0;
      lamp.x = g.position.x + cos(a) * sign(u.siren) * 0.5;
      lamp.z = g.position.z + sin(a) * sign(u.siren) * 0.5;
      lamp.c[0] = 3 * q;
      lamp.c[1] = 0.12 * q;
      lamp.c[2] = 0.1 * q;
    }
    this.near = best;
    // a decoy of yours has gone off
    const fake = c.tools.fake.on;
    if (fake && !this.fakeOn && k.live) this.decoy(c.tools.fake.t);
    this.fakeOn = fake;
    // the strip in the wide gap
    if (this.strip) {
      const B = this.blocksAt[k.bi],
        on = !!B && k.bs > 0 && S.di === B.di;
      this.strip.visible = on;
      if (on) {
        const L = layout(B.side, B.half, true),
          path = c.paths[B.di],
          p = path.pos(B.s, L.strip.lat);
        this.strip.position.set(p.x, p.y || 0, p.z);
        this.strip.rotation.y = -path.at(B.s).a;
        this.strip.scale.x = L.strip.wide / 4.4;
      }
    }
    // the helicopter at the highest heat: a lamp on you and nothing more
    if (this.d.heli && k.heat >= 4 && c.mode === 'run' && !this.heliUp) {
      this.heliUp = true;
      c.heli.call('player', 1e5);
      c.police.wire.tell('heli', 'player');
    }
  }
  /** Once a frame (js/police.js `sound`): the siren of the nearest one */
  sound(live) {
    const c = this.camp,
      { P, S } = c.E,
      police = c.police,
      u = this.first,
      s = (police.noise ||= { on: false, vol: 0, pan: 0, pitch: 1 });
    s.on = !!(live && u && (c.mode === 'run' || c.mode === 'done'));
    if (!s.on && !police.heard) return;
    if (s.on) {
      const h = c.E.hero().group,
        g = u.o.group.position,
        a = -h.rotation.y,
        x = g.x - h.position.x,
        z = g.z - h.position.z,
        far = max(4, this.near),
        close = this.wasU !== u || this.wasAt === undefined ? 0 : clamp((this.wasFar - far) / max(0.008, S.t - this.wasAt), -40, 40);
      s.vol = clamp(1.15 - far / 170, 0, 1) ** 2 * (S.tun > 0.5 ? 1.15 : 1);
      s.kind = u.kind;
      s.pan = clamp((x * cos(a) + z * sin(a)) / (far + 6), -0.85, 0.85);
      s.pitch = 1 + close / 340;
      if (S.t !== this.wasAt || this.wasU !== u) {
        this.wasFar = far;
        this.wasAt = S.t;
        this.wasU = u;
      }
    }
    P.siren?.(s);
    police.heard = s.on;
  }

  // ---------------------------------------------------------------- the HUD and the maps
  hud() {
    const k = this.k,
      c = this.camp;
    if (!k.live || c.mode === 'done') return null;
    const o = this.view,
      B = this.blocksAt[k.bi],
      left = this.racers.filter(q => !q.bust).length;
    o.heat = k.heat;
    if (k.slow > 0.4) {
      o.state = 'held';
      o.text = 'Get moving';
      o.sub = '';
      o.k = k.slow / HELD;
      return o;
    }
    o.state = 'chase';
    o.k = 0;
    o.text = 'Hot pursuit';
    const to = B && k.bs === 2 ? B.at - c.gone : 0;
    o.sub =
      to > 0
        ? `Block ${Math.max(50, Math.round(to / 50) * 50)} m, ${this.d.spikes ? 'tight gap' : 'gap'} ${!B.side ? 'middle' : B.side < 0 ? 'left' : 'right'}`
        : left < this.racers.length
          ? `${left} of ${this.racers.length} rivals left`
          : '';
    return o;
  }
}
