// PORT=8123 node tools/page.mjs OUT page/dawn.js PART=rules|frame|drive [ONLY= WHO= SEEDS= THIN= USE= TOP=] : dawn times and the car
// book in the game.
// PART=rules: for every type of event, a run that ends just short of its dawn target and one that reaches it, through the real end of
// an event, with what the event card and the results card show; then a goal of every kind of the car book, reached in the game.
// PART=frame: the plate frame on all seven cars: inside the hitbox, switched off again, and the car as built without it.
// PART=drive: each event of ONLY (comma list, all, or the sample) is driven after the finale by an automatic driver in a well-built
// car of the event's class (S where any car may enter); the line shows gold, the dawn target, what was reached and whether it counted.
// WHO=average drives like an average player (skill 0.9, no nitro). SEEDS: tries, until one meets it. USE: a car id instead.
// THIN=0 clears the road: the automatic driver is poor in traffic, and this shows the pace of the car and the line.
// "Shake them" is driven by the police's own driver: page/police.js WHAT=shake SHAKE=shake3 WHO=quick RUNS=8.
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
  SAMPLE = 'hello,boss1,clock1,clock2,tofu1,tofu2,drift1,drift3,city1,city5,shut1,pass5,street1,wet5',
  only = arg('ONLY', SAMPLE),
  part = arg('PART', 'drive'),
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
      skill: tofu ? (good ? 0.62 : 0.55) : good ? 0.97 : 0.82,
      slide: e.type === 'drift' ? 0.55 : 0,
      line: good && !tofu ? 0.8 : 0.6,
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
    const a = router(D, C, S, N, tofu ? +arg('TOP', 43) : good ? 52 : 34, false, tofu ? 9 : good ? 11 : 9, true);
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
    const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: good ? 0.72 : 0.74, line: good ? 0.95 : 1.05, wet: e.rain ? 1 : 0 });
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

car0.state.done.final = { medal: 'gold', best: 300 };
if (part === 'rules') await rules();
if (part === 'frame') await frame();
if (part === 'drive') {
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
      if (e.type === 'tofu' && n % 2) kit = {}; // a gentle run can be easier in the car as built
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

/** Ends the run under way as if it had gone like this, and waits for the results */
function finishAs(e, over) {
  res = null;
  for (let i = 0; i < 900 && C.mode !== 'run'; i++) C.update(1 / 60);
  if (over.time != null) C.time = over.time;
  if (over.spill != null) C.spill = over.spill;
  if (over.score != null) C.score = over.score;
  if (over.lead != null) {
    C.place = 1;
    C.gone = Math.max(...C.rivals.map(r => r.gone)) + over.lead;
  }
  C.end(true);
  for (let i = 0; i < 600 && !res; i++) C.update(1 / 60);
  return res;
}
function begin(e, id = 'gekko') {
  car0.state.current = id;
  C.roam();
  C.fit();
  C.start(e.id);
}

async function rules() {
  const say = (ok, text) => out.push(`${ok ? 'ok  ' : 'FAIL'} ${text}`),
    menu = D.menu(),
    text = () => document.querySelector('.cm')?.textContent || '';
  // one of every type, and of every kind of street
  for (const eid of ['clock1', 'tofu1', 'drift1', 'hello', 'boss1', 'shake1', 'city1', 'shut1', 'pass1', 'pass5', 'street1', 'street2']) {
    const e = K.eventById(eid),
      cls = DAWN.dawnClass(e),
      id = MODEL[cls];
    car0.state.cars[id].parts = build(id, cls);
    delete car0.state.dawn;
    const t = car0.dawnTarget(e),
      at = d =>
        t.kind === 'time'
          ? { time: t.value + d, spill: 0.05 }
          : t.kind === 'score'
            ? { score: Math.round(t.value - d * 10) }
            : { time: 100, lead: t.value - d };
    begin(e, id);
    const miss = finishAs(e, at(t.kind === 'lead' ? 1 : 0.1));
    say(miss?.dawn && !miss.dawn.met && !car0.state.dawn, `${eid} ${e.type}: just short (${miss?.dawn?.value?.toFixed(1)} against ${t.value}), nothing kept`);
    menu.results(e, miss);
    say(/Dawn/.test(text()) && /Not yet/.test(text()), `${eid}: the results say not yet`);
    menu.close();
    const medal = car0.state.done[eid]?.medal;
    begin(e, id);
    const hit = finishAs(e, at(t.kind === 'lead' ? -1 : -0.1));
    say(hit?.dawn?.met && hit.dawn.first && car0.state.dawn?.[eid] != null, `${eid}: reached (${hit?.dawn?.value?.toFixed(1)}) and kept; medal ${medal} then ${car0.state.done[eid]?.medal}`);
    menu.results(e, hit);
    say(/Reached/.test(text()), `${eid}: the results say reached`);
    menu.close();
    menu.open('event', eid);
    say(/Dawn/.test(text()) && /Reached:/.test(text()), `${eid}: the card shows the target and what was reached`);
    menu.close();
  }
  delete car0.state.dawn;
  begin(K.eventById('tofu1'), 'kagero');
  say(!finishAs(K.eventById('tofu1'), { time: 1, spill: 0.2 }).dawn.met, 'tofu with a fifth spilled does not count, however quick');
  delete car0.state.done.final;
  begin(K.eventById('clock1'), 'kagero');
  say(!finishAs(K.eventById('clock1'), { time: 1 }).dawn && !car0.state.dawn, 'before the finale there is no dawn');
  menu.open('event', 'clock1');
  say(!/Dawn/.test(text()), 'and the card says nothing of it');
  menu.close();
  menu.open('records');
  say(!/Dawn times/.test(text()) && /Car book/.test(text()), 'Records has the car book but no dawn line yet');
  menu.close();
  car0.state.done.final = { medal: 'gold', best: 300 };

  // ---- the car book: a goal of every kind, reached in the game
  delete car0.state.book;
  const row = (m, k) => car0.state.book?.[m]?.[k] || 0,
    need = m => ((car0.state.book ||= {})[m] ||= {}),
    take = id => {
      car0.state.cars[id].parts = build(id, 'S');
      car0.state.current = id;
      delete C.read;
      C.roam();
      C.fit();
    };
  take('tsubame');
  C.put(1, 400, -2.1, 25);
  C.clearTraffic();
  step(3, { gas: true });
  say(row('tsubame', 'km') > 0.04, `km: ${row('tsubame', 'km').toFixed(3)} after three seconds of road`);
  need('tsubame').km = 39.99;
  step(3, { gas: true });
  say(row('tsubame', 'km') === 40, 'km: the goal is reached and it stops there');
  // one long slide: the stock car, swung from side to side on the longest straight downtown
  car0.state.cars.tsubame.parts = {};
  C.fit();
  C.start('city3');
  for (let i = 0; i < 900 && C.mode !== 'run'; i++) C.update(1 / 60);
  C.E.setRoad('yasukuni');
  b.place(200, -2.1, 21.2, 0);
  C.dA = C.dT = C.time = 0;
  let side = 1;
  // (found by trying many ways of holding the wheel)
  C.read = () => {
    const i = C.inp,
      off = b.psi + b.beta + b.lat * 0.14;
    if (off > 0.22) side = -1;
    if (off < -0.22) side = 1;
    i.nos = i.brake = i.hand = i.up = i.down = 0;
    i.steer = Math.max(-1, Math.min(1, side * 1.36 - off * 1.07 - (b.r || 0) * 0.037));
    i.gas = Math.abs(b.beta) > 1.23 || b.speed > 33.8 ? 0.37 : 1;
    if (C.time < 0.3) i.hand = 1;
    return i;
  };
  for (let t = 0; t < 25 && b.s < 1380 && row('tsubame', 'slide') < 500; t += 1 / 60) C.update(1 / 60);
  delete C.read;
  say(row('tsubame', 'slide') === 500, `slide: ${row('tsubame', 'slide')} points in one slide`);
  take('momo');
  for (let i = 0; i < 12; i++) C.feat('Near miss', 400, true);
  C.dropSkill(true);
  say(row('momo', 'chain') === 4000, `chain: banked, ${row('momo', 'chain')}`);
  take('royale');
  C.put(1, 500, -2.1, 62);
  step(1, { gas: true });
  say(row('royale', 'speed') === 0, 'speed: nothing on the expressway');
  take('suisei');
  C.put(2, 500, -2.1, 72);
  C.clearTraffic();
  step(1, { gas: true });
  say(row('suisei', 'speed') === 250, `speed: ${row('suisei', 'speed')} km/h on Tokyo Bay`);
  take('raiden');
  for (let i = 0; i < 3; i++) C.career.battle('riku', true);
  say(row('raiden', 'battle') === 3, 'battle: three highway battles won');
  const gold = (eid, id, over, times) => {
    for (let i = 0; i < times; i++) {
      begin(K.eventById(eid), id);
      finishAs(K.eventById(eid), over);
    }
  };
  need('momo').km = 30;
  gold('clock1', 'momo', { time: 5 }, 3);
  say(row('momo', 'limit') === 3, 'limit: three golds in a class-limit event');
  gold('tofu1', 'momo', { time: 5, spill: 0 }, 2);
  say(row('momo', 'tofu') === 2 && car0.worn('momo', {}).frame === 1, 'tofu: delivered whole twice; all four of the Momo done, frame on');
  gold('drift1', 'tsubame', { score: 9000 }, 2);
  say(row('tsubame', 'slides') === 2, 'slides: two drift golds');
  gold('clock2', 'suisei', { time: 5 }, 3);
  say(row('suisei', 'clock') === 3, 'clock: three time trial golds');
  gold('tofu2', 'raiden', { time: 5, spill: 0 }, 3);
  say(row('raiden', 'rain') === 3, 'rain: three golds in the rain');
  menu.open('book');
  say(/Plate frame: on/.test(text()), 'the book page shows the Momo complete');
  document.querySelector('[data-k="book-momo"]').click();
  say(/Plate frame: off/.test(text()) && !car0.worn('momo', {}).frame, 'a press takes the frame off');
  document.querySelector('[data-k="book-momo"]').click();
  say(car0.worn('momo', {}).frame === 1, 'and another puts it back');
  menu.close();
  menu.open('garage');
  say(/Car book/.test(text()) && !!document.querySelector('.dw-seal'), 'the garage shows the open car’s goals and the seal');
  menu.close();
}

async function frame() {
  const { buildCar } = await import('./js/fleet.js'),
    { HULL } = await import('./js/crash.js'),
    say = (ok, text) => out.push(`${ok ? 'ok  ' : 'FAIL'} ${text}`);
  for (const id of K.CAR_IDS) {
    const h = buildCar(id),
      meshes = () => {
        let n = 0;
        h.group.traverse(o => o.isMesh && o.visible && n++);
        return n;
      },
      before = meshes();
    h.setParts({ frame: 1 });
    const f = h.group.getObjectByName('book-frame');
    f.geometry.computeBoundingBox();
    const box = f.geometry.boundingBox,
      [len, wid, off = 0] = HULL[id];
    say(
      meshes() === before + 1 && box.max.z <= len / 2 + off + 0.001 && box.min.z > 1.4 && Math.max(-box.min.x, box.max.x) < wid / 2,
      `${id}: frame y ${box.min.y.toFixed(2)} to ${box.max.y.toFixed(2)}, z to ${box.max.z.toFixed(3)} (hitbox ends ${(len / 2 + off).toFixed(3)}), ${f.geometry.index.count / 3} triangles`,
    );
    h.setParts({});
    say(meshes() === before && !f.visible, `${id}: off again, as built`);
  }
}
return out.join('\n');
