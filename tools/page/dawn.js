// PORT=8123 node tools/page.mjs OUT page/dawn.js ONLY=all WHO=good SEEDS=1 PART=drive : the dawn targets and the car book in the game.
// PART=drive: each event of ONLY (comma list, or all) is driven after the finale by an automatic driver in a well-built car of the
// event's class (S where any car may enter), and the line shows gold, the dawn target, what was reached and whether it counted.
// WHO=average drives like an average player (skill 0.9, no nitro). THIN=0 clears the road: the automatic driver is poor at
// traffic, and this shows the pace of the car and the line. USE: a car id instead. SEEDS: tries, until one meets it.
const { profile } = await import('./js/drive.js'),
  K = await import('./js/career.js'),
  N = await import('./js/net.js'),
  { router } = await import('./tools/router.js'),
  P = await import('./js/passroad.js'),
  { passDriver } = await import('./tools/passdriver.js'),
  { runRoute } = await import('./js/runs.js'),
  CR = await import('./js/cityrace.js'),
  DAWN = await import('./js/dawn.js');
if (!window.citypilot) eval(await (await fetch('tools/citypilot.js')).text());
window.D_ = D;
eval(PILOT);
eval(RACER);
let attempt = 0;
const arg = (v, d) => (/^[A-Z]+$/.test(v) ? d : v),
  who = arg('WHO', 'good'),
  good = who === 'good',
  seeds = +arg('SEEDS', 1),
  only = arg('ONLY', 'all'),
  out = [],
  b = C.body;
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
D.enter(3, 'chuo');
const car0 = C.career;
car0.state.cash = 1e9;
car0.state.fans = 1e6;
car0.pickStarter('tsubame');
for (const id of K.CAR_IDS) car0.owns(id) || car0.addCar(id);
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.save = () => {};
let res = null;
C.E.showResults = (e, r) => (res = r);
const read0 = Object.getPrototypeOf(C).read;

/** The car of a class with everything the class lets it carry */
const ORDER = ['tyres', 'nitro', 'engine', 'turbo', 'brakes', 'suspension', 'weight', 'gearbox', 'aero'],
  MODEL = { D: 'tsubame', C: 'kagero', B: 'kagero', A: 'raiden', S: 'gekko' };
function build(id, cls) {
  const parts = {},
    fits = () => K.CLASSES.indexOf(K.ratingOf(id, parts).class) <= K.CLASSES.indexOf(cls);
  for (let n = 0; n < 3; n++)
    for (const p of ORDER) {
      parts[p] = (parts[p] || 0) + 1;
      if (!fits()) parts[p]--;
    }
  return parts;
}

/** The straight-street driver's racing line for a run downtown, from the races' own course builder */
function cityLine(e) {
  const legs = runRoute(e).legs;
  if (legs.some(l => N.ROAD[l.road].di !== 3)) return null;
  const last = legs[legs.length - 1],
    way = Math.sign(last.b - last.a) || 1,
    end = way > 0 ? e.to.s : e.to.s - 340;
  let first = true;
  const ev = {
    course: legs.map(l => l.road),
    road: e.road,
    rounds: 1,
    get s() {
      const v = first ? e.s : end;
      first = false;
      return v;
    },
  };
  const T = CR.courseTrack(ev);
  return { T, lim: CR.limits(T.line, CR.openRects(N.courseOpen(e))), u: T.start };
}
/** citypilot on such a line, the traffic standing in for rivals */
function follow(cr, k) {
  const at = () => {
    const p = N.ROAD[C.road].path.pos(b.s, b.lat),
      h = N.ROAD[C.road].path.at(b.s).a + b.psi;
    return { x: p.x, z: p.z, h };
  };
  const me = at(),
    q = CR.project(cr.T.line, me.x, me.z, cr.u - 20, cr.u + 40);
  cr.u = q.u;
  cr.e = q.e;
  const cars = [];
  for (const t of D.traffic())
    if (t.on) {
      const g = t.o.group.position;
      if (Math.hypot(g.x - me.x, g.z - me.z) > 60) continue;
      const w = CR.project(cr.T.line, g.x, g.z, cr.u - 10, cr.u + 60);
      if (w.d < 9) cars.push({ city: { u: w.u, e: w.e }, v: 0, len: t.len, wid: t.wid || 1.8 });
    }
  cr.me = at;
  const keep = [C.cr, C.rivals];
  C.cr = cr;
  C.rivals = cars;
  window.citypilot(C, { profile, k, skill: good ? 1.02 : 0.9 });
  [C.cr, C.rivals] = keep;
}

/** Sideways as long as it can be: from page/drift.js */
function drifter(top) {
  let side = 1,
    hb = 0,
    pc = 0;
  return () => {
    C.read = () => {
      const i = C.inp,
        k = C.curveG(C.G(S.di, b.s + 15)),
        chi = b.psi + b.beta,
        cr = (chi - pc) * 60;
      pc = chi;
      i.nos = i.brake = i.hand = i.up = i.down = 0;
      i.gas = 1;
      if (b.speed < 19 && Math.abs(b.beta) < 0.15) {
        i.steer = Math.max(-1, Math.min(1, -b.lat * 0.06 - b.psi * 3 + k * 80));
        hb = 0;
        return i;
      }
      const p = chi + cr * 0.5 + b.lat * 0.06;
      if (p > 0.2) side = -1;
      if (p < -0.2) side = 1;
      i.steer = side;
      hb -= 1 / 60;
      if (b.beta * -side < 0.12 && hb < -0.6 && Math.abs(b.beta) < 0.16) hb = 0.4;
      i.hand = hb > 0 ? 1 : 0;
      if (Math.abs(b.beta) > 0.6 || b.speed > top) i.gas = 0.45;
      return i;
    };
  };
}

/** Sets up a driver for the event under way; returns what to call each step */
function driver(e) {
  const tofu = e.type === 'tofu';
  if (e.road === 'pass' && e.type === 'drift' && good) {
    // up and down the bends for as long as the clock allows, and to the finish at the end of it
    const a = passDriver(D, C, S, P, { keys: false, skill: [0.97, 0.9, 1.05][(attempt / 5) % 3 | 0], slide: [0.6, 0.55, 0.65, 0.5, 0.75][attempt % 5], line: 0.8 });
    let way = 1;
    a.go(way);
    return () => {
      const turn = way > 0 ? b.s > e.to.s - 90 && C.time < 80 : b.s < e.s + 60;
      if (turn && C.mode === 'run') {
        way = -way;
        b.place(b.s, way * 2.1, 8, way > 0 ? 0 : Math.PI);
        a.go(way);
      }
    };
  }
  if (e.road === 'pass') {
    const a = passDriver(D, C, S, P, {
      nitro: good && !tofu,
      keys: false,
      skill: tofu ? (good ? 0.8 : 0.62) : good ? 0.97 : 0.82,
      slide: e.type === 'drift' ? 0.55 : 0,
      line: good ? 0.8 : 0.6,
    });
    a.go(e.dir || 1);
    return () => {};
  }
  if (e.city) {
    const step_ = () => {
      window.citypilot(C, { profile, k: good ? 1 : 0.92, skill: good ? 1.02 : 0.9 });
      const read = C.read;
      C.read = () => {
        const i = read();
        i.nos = good && i.gas && Math.abs(i.steer) < 0.15 ? 1 : 0;
        return i;
      };
    };
    return step_;
  }
  if (e.road) {
    if (e.limit && good) {
      // the whole time on the longest straight, weaving from side to side: what slides are worth where there is room.
      // Near its end the car is set back to the start, as if the street went on
      let side = 1,
        hb = 0,
        set = false;
      return () => {
        if (C.mode !== 'run') return;
        if (!set || C.road !== 'yasukuni' || b.s > 1350) {
          if (C.road !== 'yasukuni') C.E.setRoad('yasukuni');
          b.place(200, -2.1, set ? b.speed : 15, 0);
          set = true;
        }
        C.read = () => {
          const i = C.inp,
            off = b.psi + b.beta + b.lat * 0.08;
          // how far over it lets the car come before swinging it back
          const over = [0.12, 0.1, 0.15][(attempt / 3) % 3 | 0];
          if (off > over) side = -1;
          if (off < -over) side = 1;
          i.nos = i.brake = i.up = i.down = 0;
          i.gas = Math.abs(b.beta) > 0.7 || b.speed > 26 ? 0.4 : 1;
          hb -= 1 / 60;
          if (Math.abs(b.beta) < 0.15 && hb < -0.5) hb = 0.25;
          i.hand = hb > 0 && b.speed >= 14 ? 1 : 0;
          i.steer = b.speed < 14 ? side * 0.3 : side;
          return i;
        };
      };
    }
    if (e.limit) {
      const a = router(D, C, S, N, 26, false),
        at = [330, 560, 330, 330],
        roads = ['showa', 'yasukuni', 'hakusan', 'harumi'];
      let n = 0,
        set = false;
      return () => {
        if (C.mode !== 'run') return;
        if (!set || (C.road === roads[n % 4] && Math.abs(b.s - at[n % 4]) < 14)) {
          if (set) n++;
          set = true;
          a.trip({ road: roads[n % 4], s: at[n % 4] });
        }
        a.tick();
        if (Math.abs(b.beta) < 0.5 && b.speed > 8 && N.crossAt(C.road, b.s, 16)) C.inp.hand = 1;
      };
    }
    const line = cityLine(e);
    if (line) return () => C.mode === 'run' && follow(line, tofu ? (good ? 0.86 : 0.72) : good ? 1 : 0.9);
    const a = router(D, C, S, N, tofu ? 30 : good ? 52 : 34, false, good ? 11 : 9, true);
    let set = false;
    return () => {
      if (C.mode !== 'run') return;
      if (!set) set = a.trip(e.to);
      a.tick();
    };
  }
  if (e.type === 'drift') return drifter(good ? 27 : 24);
  if (tofu) {
    // slow hands and feet, as page/tofu.js's careful driver: early, soft, and no nitro
    const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: good ? TOFU : 0.74, line: good ? 0.95 : 1.05, wet: e.rain ? 1 : 0 });
    return () => {
      window.pilot(C, S, { prof });
      const read = C.read;
      C.read = () => {
        const i = read();
        i.gas *= 0.7;
        i.brake *= 0.45;
        return i;
      };
    };
  }
  return planner(e, good);
}

/** The loop's racing line: how far right of the middle to be at each 4 m, so that the whole lap bends as little as it can */
let ideal = null;
function racingLine() {
  if (ideal) return ideal;
  const n = Math.ceil(C.loop / 4),
    k = Float64Array.from({ length: n }, (_, i) => C.curveG(i * 4)),
    e = new Float64Array(n),
    bend = i => k[(i + n) % n] + (e[(i + 1) % n] - 2 * e[(i + n) % n] + e[(i - 1 + n) % n]) / 16;
  // coarse to fine: each place moved to where the sum of the squared bends about it is least
  for (const h of [64, 32, 16, 8, 4, 2, 1])
    for (let it = 0; it < 300; it++)
      for (let i = 0; i < n; i += h) {
        const at = j => e[(j + n * h) % n],
          c = j => k[(j + n * h) % n] + (at(j + h) - 2 * at(j) + at(j - h)) / (16 * h * h),
          move = ((c(i - h) - 2 * c(i) + c(i + h)) / 6) * (16 * h * h),
          v = Math.max(-5.8, Math.min(5.8, at(i) - move));
        for (let j = 0; j < h && i + j < n; j++) e[i + j] = v + ((at(i + h) - v) * j) / h;
      }
  ideal = { e: i => e[Math.floor((((i % C.loop) + C.loop) % C.loop) / 4) % n], k: x => bend(Math.floor(x / 4) % n) };
  return ideal;
}

/** A driver for the loop that looks seconds ahead: for every place across the road, when would it hit something, and it takes the
 * one that stays clear longest, braking only for what it cannot get round */
function planner(e, good) {
  let pf = null,
    to = null,
    cap = 1e3,
    think = 0;
  return () => {
    const sp = b.spec,
      v = b.speed,
      g = C.G(S.di, b.s),
      stop = good ? 7.5 : 5.5;
    const way = racingLine();
    pf ||= profile(sp, way.k, C.loop, { skill: good ? 1.05 : 0.9, line: good ? 1 : 1.3, wet: e.rain ? 1 : 0 });
    if (to == null) to = b.lat;
    if ((think -= 1 / 60) <= 0) {
      think = good ? 0.08 : 0.2;
      const cars = [];
      for (const t of D.traffic()) if (t.on && Math.abs(t.s - b.s) < 320) cars.push([t.s - b.s, t.lat, t.v, t.len, t.wid || 1.8]);
      for (const r of C.rivals) cars.push([C.local(r.g) - b.s, r.lat, r.v, r.len, r.wid]);
      const line = good ? way.e(g + 8 + v * 0.5) : Math.max(-5.4, Math.min(1.6, -3.4 + C.curveG(g + 10 + v * 0.8) * 420));
      let best = 1e9,
        pick = to,
        allow = 1e3;
      for (let n = -1; n < 21; n++) {
        const l = n < 0 ? line : -6.2 + n * 0.62;
        let cost = Math.abs(l - line) * 0.6 + Math.abs(l - b.lat) * 0.15 + Math.abs(l - to) * 0.15,
          most = 1e3;
        const T = Math.max(0.35, Math.abs(l - b.lat) / 5.5);
        for (const [gap, lat, ov, len, wid] of cars) {
          const need = (wid + b.width) / 2 + 0.25,
            room = (len + b.length) / 2 + 1,
            // as fast as it means to go, not as it goes now: a lane behind a slow car is not a clear one
            close = Math.min(v + 14, pf[Math.floor(g / 5) % pf.length]) - ov;
          // when the two are level along the road, and whether they are then level across it too
          let t0 = 0,
            t1 = 0;
          if (Math.abs(gap) < room) t1 = Math.abs(close) > 0.5 ? (room - gap * Math.sign(close)) / Math.abs(close) : 6;
          else if (gap * close > 0) {
            t0 = (Math.abs(gap) - room) / Math.abs(close);
            t1 = (Math.abs(gap) + room) / Math.abs(close);
          } else continue;
          if (t0 > 6) continue;
          let hit = false;
          for (let k = 0; k <= 4 && !hit; k++) {
            const t = t0 + ((Math.min(t1, 6) - t0) * k) / 4,
              mine = b.lat + (l - b.lat) * Math.min(1, t / T);
            hit = Math.abs(mine - lat) < need;
          }
          if (!hit) continue;
          // a place across the road that is clear of it only needs time to get there; one behind it does not get better
          cost += (Math.abs(l - lat) >= need ? 8 : 60) / (t0 + 0.4);
          if (gap > 0 && Math.abs(lat - b.lat) < need + 0.4)
            most = Math.min(most, ov + Math.sqrt(Math.max(0, 2 * stop * (gap - room - 1 - (ov < 0 ? -ov * t0 : 0)))));
        }
        if (cost < best) ((best = cost), (pick = l), (allow = most));
      }
      to = pick;
      cap = Math.max(3, allow);
    }
    const want = Math.min(cap, pf[Math.floor(g / 5) % pf.length]),
      look = 8 + v * 0.6,
      // aim at a point of the road ahead, in the world: it takes the bends with it
      me = C.path.pos(b.s, b.lat),
      aim = C.path.pos(b.s + look, to),
      err = Math.atan2(aim.x - me.x, me.z - aim.z) - C.path.at(b.s).a - b.psi,
      s = Math.max(-1, Math.min(1, Math.atan2(Math.sin(err), Math.cos(err)) * 3 - (b.r - C.curveG(g) * v) * 0.15)),
      i = C.inp;
    C.read = () => {
      i.steer = s;
      i.gas = v < want ? 1 : 0;
      i.brake = v > want + 1.2 ? 1 : 0;
      i.nos = good && i.gas && Math.abs(s) < 0.2 && want - v > 2 ? 1 : 0;
      i.hand = i.up = i.down = 0;
      return i;
    };
  };
}

function drive(e, id, parts) {
  car0.state.cars[id].parts = { ...parts };
  car0.state.current = id;
  C.read = read0;
  delete C.read;
  C.roam();
  C.fit();
  res = null;
  C.start(e.id);
  C._pf = null;
  if ('THIN' !== 'TH' + 'IN') C.ev = { ...C.ev, traffic: +'THIN' };
  const tick = driver(e);
  for (let t = 0; !res && t < 500; t += 1 / 60) step(1 / 60, {}, tick);
  return res;
}

if ('PART' === 'drive' || /^[A-Z]+$/.test('PART')) {
  car0.state.done.final = { medal: 'gold', best: 300 };
  for (const e of K.EVENTS) {
    if (only !== 'all' && !only.split(',').includes(e.id)) continue;
    if (e.type === 'shake') continue; // driven by the police's own driver: page/police.js WHAT=shake
    const cls = DAWN.dawnClass(e),
      id = arg('USE', MODEL[cls]),
      parts = build(id, cls),
      t = car0.dawnTarget(e),
      par = e.type === 'time' || e.type === 'tofu' ? car0.par(e, cls) : e.type === 'drift' ? e.target[2] : null;
    let best = null,
      text = '';
    for (let n = 0; n < seeds && !best?.met; n++) {
      seed = 7 + n * 131 + e.s;
      attempt = n;
      delete car0.state.dawn;
      // the drifter suits some cars better than others: any car of the class may be taken
      let using = id,
        kit = parts;
      if (e.type === 'drift' && !/^[a-z]/.test('USE')) {
        // cars of the class, as built and then as bought
        const fit = ['raiden', 'kagero', 'tsubame', 'suisei', 'gekko'].filter(x => K.CLASSES.indexOf(K.ratingOf(x, {}).class) <= K.CLASSES.indexOf(cls));
        using = fit[n % fit.length];
        kit = n < fit.length ? build(using, cls) : {};
      }
      const r = drive(e, using, kit),
        d = r?.dawn;
      const v = d?.value ?? null,
        better = v != null && (best?.v == null || (t.kind === 'time' ? v < best.v : v > best.v));
      if (!best || better || d?.met) best = { car: using, v, met: d?.met, time: r?.time, score: r?.score, place: r?.place, lead: r?.lead, medal: r?.medal, why: r?.why };
      if (d?.met && car0.state.dawn?.[e.id] == null) text += ' NOT SAVED';
    }
    out.push(
      `${who} ${e.id.padEnd(8)} ${e.type.padEnd(5)} ${cls} ${(best.car + '').padEnd(7)} gold ${par == null ? '-' : +par.toFixed(1)} dawn ${t.value} got ${best.v == null ? '-' : +best.v.toFixed(1)}` +
        ` (time ${best.time?.toFixed(1)} score ${+(best.score ?? 0).toFixed(2)} place ${best.place ?? '-'} lead ${best.lead?.toFixed(0) ?? '-'} ${best.medal ?? best.why ?? 'no medal'})` +
        ` ratio ${best.v == null || !par ? (t.kind === 'lead' && best.lead != null ? (best.lead / DAWN.length(e)).toFixed(3) : '-') : (best.v / par).toFixed(3)} ${best.met ? 'MET' : 'missed'}${text}`,
    );
  }
}
return out.join('\n');
