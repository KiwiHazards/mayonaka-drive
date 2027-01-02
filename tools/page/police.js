// PORT=8123 node tools/page.mjs OUT page/police.js WHAT=notice|state|chase|units|shake|soak [PLACE=ring|city LEVEL=1 WHO=average RUNS=4 MINUTES=10 FAST=1 DARK=lit|unlit]
// units: the heavy unit, the white bike and what they do together (js/tactics.js), each met, beaten by its weak point and lost to without it
// (RUNS times each, ONLY=head|bike|roll|corner|drop, SHOT=1 stills). Says BAD when one is not what it should be.
// The police of js/police.js. notice: what a patrol minds and what it does not. state: caught, escaped, refused, saved, district changes.
// OWN='show': your own car's damage does nothing to it
// chase: an automatic driver runs from them at one heat, how often and how fast it gets away. soak: minutes of driving with everything on, looking for
// cars in walls or in each other, NaN and cars left over.
window.D_ = D;
const { whole } = await import('./js/harm.js');
const N = await import('./js/net.js'),
  { profile } = await import('./js/drive.js'),
  { HEAT } = await import('./js/police.js'),
  { EVENTS, Career } = await import('./js/career.js'),
  { router } = await import('./tools/router.js');
eval(PILOT);
const word = (v, d) => (/^[A-Z]+$/.test(v) ? d : v),
  what = 'WHAT',
  place = word('PLACE', 'ring'),
  heat = +word('LEVEL', 1),
  who = word('WHO', 'average'),
  runs = +word('RUNS', 4),
  minutes = +word('MINUTES', 10),
  out = [];
if (!C.E.forks) Object.defineProperty(C.E, 'forks', { value: { show() {} }, configurable: true });
D.shot({ d: 0, s: 478 });
C.career.state.fans = 1e6;
C.career.pickStarter('tsubame');
if (heat > 2 || what === 'soak' || what === 'units') {
  C.career.addCar('kagero');
  Object.assign(C.career.state.cars.kagero.parts, { engine: 1, turbo: 1, tyres: 2, brakes: 1 });
}
for (const id of ['hello', 'clock1']) C.career.state.done[id] = { medal: 'gold', best: 1 };
if ('SHAKE'.startsWith('zero')) {
  // class X: a car with every prototype part, but its own engine
  C.career.addCar('raiden');
  for (const p of ['engine', 'turbo', 'gearbox', 'tyres', 'suspension', 'brakes', 'weight', 'aero', 'nitro']) C.career.state.cars.raiden.parts[p] = 4;
  C.career.state.current = 'raiden';
}
if (/^[a-z]+$/.test('CARX')) {
  C.career.owns('CARX') || C.career.addCar('CARX');
  C.career.state.current = 'CARX'; // as it comes from the dealer
}
C.enterMode();
S.run = true;
if (word('OWN', '')) C.house ? C.house.force?.({ damage: word('OWN', '') }) : (C.house = { damage: word('OWN', '') });
C.roam();
C.fit();
const P = C.police,
  b = C.body,
  pops = [];
C.E.lesson = () => false;
let card = null;
C.E.pop = t => pops.push(t);
C.E.pulled = o => (card = o);
let tows = 0; // your own car wrecked: the truck comes at once
C.E.towed = o => {
  tows++;
  card = o;
  C.towing = false;
  C.mend();
};
const read0 = Object.getPrototypeOf(C).read,
  inp = C.inp;
const DRIVER = { careful: { k: 0.75, top: 19, bend: 8 }, average: { k: 0.87, top: 27, bend: 11 }, poor: { k: 0.8, top: 23, bend: 9, slip: 0.2 }, quick: { k: 0.97, top: 33, bend: 12.5 } }[who],
  prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 });
let route,
  slip = 0,
  jam = 0,
  away = 0;
/** One step of driving, on the ring or in the centre. A poor driver now and then loses the car */
function drive(q = DRIVER) {
  if (S.di < 3) pilot(C, S, { prof, k: q.k });
  else {
    route = router(D, C, S, N, q.top, true, q.bend, true);
    let read = C.read,
      goal = null;
    C.read = () => {
      if (!goal || route.still > 6 || (C.road === goal.road && Math.abs(b.s - goal.s) < 22) || S.di < 3) {
        const roads = Object.values(N.ROAD).filter(r => r.di === 3 && !r.ramp),
          dir = Math.cos(b.psi) < 0 ? -1 : 1;
        // somewhere that needs no turning round
        for (let i = 0; i < 30; i++) {
          const r = roads[(Math.random() * roads.length) | 0];
          goal = { road: r.id, s: r.len * (0.25 + 0.5 * Math.random()) };
          if (r.id !== C.road && !N.route({ road: C.road, s: b.s, dir }, goal)?.back) break;
        }
        route.trip(goal);
      }
      return read();
    };
  }
}
let mode = -1;
function tick(q) {
  const m = S.di < 3 ? 0 : 1;
  if (m !== mode) {
    mode = m;
    drive(q);
  } else if (!m) pilot(C, S, { prof, k: (q || DRIVER).k });
  if (m) route.tick();
  else {
    // the ring's driver knows no reverse: against a wall or another car, back off with the wheel over
    jam = b.speed < 1.5 ? jam + 1 / 60 : 0;
    if (jam > 0.7) ((away = 1.1), (jam = 0));
    if ((away -= 1 / 60) > 0) {
      const turn = Math.sign(Math.sin(b.psi)) || 1;
      C.read = () => Object.assign(inp, { steer: turn, gas: 0, brake: 1, hand: 0, nos: 0 });
    }
  }
  if (slip > 0) slip -= 1 / 60;
  else if ((q || DRIVER).slip && Math.random() < (q || DRIVER).slip / 60) slip = 0.5;
  if (slip > 0) {
    const r = C.read;
    C.read = () => Object.assign(r(), { steer: Math.sin(P.time * 3) > 0 ? 0.7 : -0.7, hand: 1 });
    C.fumble = r;
  } else if (word('HEED', 0)) heed();
}
/** A driver who does what the Heat box says: a late change of lane for the heavy unit, the wheel against a push at the rear corner */
function heed() {
  const X = P.tactics;
  if (!X || b.speed < 8) return;
  const dir = Math.cos(b.psi) < 0 ? -1 : 1,
    dodge = X.what === 'head' && X.now;
  if (!dodge && !(X.shove > 0)) return;
  const r = C.read;
  C.read = () => {
    const o = r();
    if (!dodge) return Object.assign(o, { steer: -X.side });
    const to = [-5.8, -2.1, 1.6, 5.4].map(l => l * dir).filter(l => Math.abs(l - X.lat) > 3.4).sort((p, q) => Math.abs(p - b.lat) - Math.abs(q - b.lat))[0],
      want = Math.max(-0.2, Math.min(0.2, (to - b.lat) * 0.08));
    return Object.assign(o, { steer: Math.max(-1, Math.min(1, (want - Math.sin(b.psi)) * dir * 3.4)), hand: 0 });
  };
  C.fumble = r;
}
const after = () => {
  if (C.fumble) {
    C.read = C.fumble;
    C.fumble = null;
  }
};
const told = {}; // what they did together (js/tactics.js)
P.wire?.listen((k, a) => /^(headon|dodged|roll|rolled|corner|turned|drop)$/.test(k) && ((k += a === true ? ' clean' : ''), (told[k] = (told[k] || 0) + 1)));
const blows = {},
  over = [];
const bad = { nan: 0, wall: 0, overlap: 0 },
  walls = [];
/** How deep a police car is in the player's, in metres: the least overlap over the four sides of both */
function inside(h) {
  const ds = h.s - b.s,
    dl = h.lat - b.lat;
  let least = 9;
  for (const psi of [h.psi, b.psi])
    for (const q of [0, Math.PI / 2]) {
      const u = Math.cos(psi + q),
        v = Math.sin(psi + q),
        half = o => (Math.abs(u * Math.cos(o.psi) + v * Math.sin(o.psi)) * o.length + Math.abs(v * Math.cos(o.psi) - u * Math.sin(o.psi)) * o.width) / 2;
      least = Math.min(least, half(h) + half(b) - Math.abs(ds * u + dl * v));
    }
  return least;
}
function sane() {
  for (const u of P.units) {
    const h = u.h;
    if (!h.on) continue;
    if (h.hit.v > 4) blows[h.hit.by] = (blows[h.hit.by] || 0) + 1;
    if (!Number.isFinite(h.s + h.lat + h.psi + h.u + h.w + h.cs.x)) bad.nan++;
    const R = N.ROAD[h.road],
      c = R.di === 3 && N.crossAt(h.road, h.s, 16);
    if (!c && Math.abs(h.lat) + h.reach(0, Math.sign(h.lat)) > h.half() + 0.3) {
      if (bad.wall++ % 20 === 0 && walls.length < 8)
        walls.push(`${u.ty.name} ${h.road} ${h.s.toFixed(0)}/${h.lat.toFixed(2)} of ${h.half().toFixed(1)} psi ${h.psi.toFixed(2)} v ${h.speed.toFixed(1)}${h.out ? ' put out' : ''} age ${h.age.toFixed(1)}`);
    }
    if (h.road === C.road && inside(h) > 0.35) {
      bad.overlap++;
      if (bad.overlap < 4) over.push(`${h.road} ${(h.s - b.s).toFixed(1)}/${(h.lat - b.lat).toFixed(1)} psi ${h.psi.toFixed(2)} v ${h.speed.toFixed(1)} me ${b.s.toFixed(0)}/${b.lat.toFixed(1)} ${b.psi.toFixed(2)} v ${b.speed.toFixed(1)} age ${h.age.toFixed(1)}`);
    }
  }
  if (!Number.isFinite(b.s + b.lat + b.psi + b.u)) bad.nan++;
}
const go = (di, road, s, lat = -2.1, v = 0) => {
  C.put(di, s, lat, v, road);
  mode = -1;
};
const run = (sec, f) => {
  for (let i = 0; i < sec * 60; i++) {
    step(1 / 90, {}); // one step
    if (f?.()) return;
  }
};
/** A patrol car just ahead, driving our way */
function patrol(ds = 50) {
  P.clear();
  const u = P.unit(0);
  P.enlist(u, C.road, b.s + ds, -5.4, -5.4, 1, 11);
  u.t.v = b.speed;
  u.t.own = b.speed;
  P.patrol = u;
  return u;
}
if (what === 'notice') {
  const quiet = C.traffic;
  const hold = (kmh, lat, f) => {
    C.read = () => Object.assign(inp, { steer: Math.max(-1, Math.min(1, (lat - b.lat) * 0.2 - b.psi * 3 + C.curveG(C.G(S.di, b.s)) * 60)), gas: b.speed * 3.6 < kmh ? 0.8 : 0, brake: b.speed * 3.6 > kmh + 6 ? 0.6 : 0, hand: 0, nos: 0 });
  };
  const CASES = [
    ['at the limit', 0, 62, -2.1, false],
    ['a little over', 0, 95, -2.1, false],
    ['far over', 0, 140, -2.1, true],
    ['expressway, 120', 1, 120, -2.1, false],
    ['expressway, 170', 1, 170, -2.1, true],
    ['wrong side', 0, 70, 2.6, true],
    ['far over, patrol 160 m away', 0, 140, -2.1, false, 160],
    ['slide only', 0, 80, -2.1, false, 45, () => (b.w = Math.sin(P.time * 2) * 5)],
    ['near miss only', 0, 80, -2.1, false, 45, () => C.feat('Near miss', 100, true)],
    ['hits a car', 0, 80, -2.1, true, 45, () => (C.hitCar = 8)],
    ['scrapes a car', 0, 80, -2.1, false, 45, () => (C.hitCar = 5)],
    ['far over, coming up 70 m behind him', 0, 140, -2.1, false, 70],
    ['far over, 60 m in front of him', 0, 140, -2.1, true, -60],
    ['far over at a speed check', 0, 140, -2.1, true, 60, u => (u.t.parked = true)],
    ['braked in time', 0, 90, -2.1, false, 60, u => (u.t.parked = true)],
    ['a quiet part, 45 m', 0, 62, -2.1, false, 45, () => (C.career.state.cars[C.career.state.current].mods = ['scanner'])],
    ['turning plate, 45 m', 0, 62, -2.1, false, 45, () => (C.career.state.cars[C.career.state.current].mods = ['plate'])],
    ['turning plate, 15 m', 0, 62, -2.1, true, 15, () => (C.career.state.cars[C.career.state.current].mods = ['plate'])],
    ['pipe and grey box, 40 m', 0, 62, -2.1, true, 40, () => (C.career.state.cars[C.career.state.current].mods = ['pipe', 'box'])],
    ['police switched off', 0, 140, -2.1, false, 45, () => (P.enabled = false)],
  ];
  for (const [name, di, kmh, lat, want, ds = 45, extra] of CASES) {
    let n = 0;
    delete C.career.state.cars[C.career.state.current].mods;
    for (let i = 0; i < 3; i++) {
      P.enabled = true;
      go(di, N.RING[di], 500, lat, kmh / 3.6);
      const u = patrol(ds);
      hold(kmh, lat);
      let hit = false;
      run(4, () => {
        // keep everybody else and the distance out of it
        for (const t of C.E.traffic) if (t !== u.t) t.on = false;
        if (P.state === 'calm' && u.t.on) u.t.s = b.s + ds;
        extra?.(u);
        hit ||= P.state === 'chase'; // no warning first
        return hit;
      });
      n += hit;
    }
    out.push(`${(want ? n === 3 : n === 0) ? 'ok  ' : 'BAD '} ${name}: noticed ${n} of 3`);
  }
  // three hard knocks with nobody in uniform about: no chase out of nowhere, only an earlier patrol
  P.enabled = true;
  go(0, 'roppongi', 700, -2.1, 25);
  for (const u of P.units) if (u.busy) P.dismiss(u);
  P.patrol = null;
  P.wait = 200;
  hold(80, -2.1);
  let k = 0;
  run(8, () => {
    if (k++ % 90 === 0 && k < 200) C.hitCar = 5;
    return P.state === 'chase';
  });
  out.push(`${P.state === 'calm' && P.wait < 125 && P.wait > 100 ? 'ok  ' : 'BAD '} somebody calls them after three knocks: ${P.state}, the next patrol in ${P.wait.toFixed(0)} s`);
  // how a chase grows: seconds until each heat, and how many cars are after you, with nothing hit
  go(1, 'shinjuku', 500, -2.1, 25);
  patrol(45);
  P.pursue('test');
  hold(170, -2.1);
  let sec = 0,
    was = 0,
    line = '';
  run(300, () => {
    sec += 1 / 60;
    P.slow = P.unseen = 0;
    for (const u of P.units) if (u.busy && u.h.on && !u.h.sees) u.h.sees = true;
    if (P.heat !== was) line += ` heat ${(was = P.heat)} at ${sec.toFixed(0)} s`;
    P.most = Math.max(P.most || 0, P.units.filter(u => u.busy && u.h.on).length);
    return P.state !== 'chase';
  });
  out.push(`left alone:${line}, most cars at once ${P.most}`);
} else if (what === 'chase') {
  let away = 0,
    caught = 0,
    wrecks = 0,
    rams = 0,
    spins = 0;
  const T = [],
    TC = [],
    peak = [],
    fines = [];
  const dark = word('DARK', '');
  for (let i = 0; i < runs; i++) {
    const di = place === 'city' ? 3 : i % 3;
    C.roam();
    whole(C.harm); // each chase in a sound car
    C.career.state.cash = 1e6;
    go(di, di === 3 ? 'chuo' : N.RING[di], di === 3 ? 290 + 40 * (i % 4) : 700 + 200 * (i % 4), -2.1, 20);
    const u = P.unit(0);
    P.sendOut(u, C.road, b.s - 32, -2.1, 20, 1);
    P.start(heat);
    if (dark) {
      C.nights.choose('dark');
      C.blackout.cut('all', true);
      C.blackout.lamps = dark === 'lit';
    }
    card = null;
    let t = 0,
      top = heat;
    const lost = C.career.state.stats.escapes || 0,
      was = new Map();
    run(+word('LIMIT', 180), () => {
      after();
      tick();
      sane();
      t += 1 / 60;
      top = Math.max(top, P.heat);
      for (const x of P.units) {
        const o = was.get(x) || {};
        if (x.h.out && !o.out) wrecks++;
        if (x.h.spun > 0 && !(o.spun > 0)) spins++;
        was.set(x, { out: x.h.out, spun: x.h.spun });
      }
      if (word('LOG', 0) && i === 0 && Math.floor(t) !== Math.floor(t - 1 / 60) && t < 90)
        out.push(`${t.toFixed(0)} h${P.heat} ${C.road.slice(0, 4)} ${b.s.toFixed(0)} v${b.speed.toFixed(0)} out ${P.unseen.toFixed(1)} | ${P.units.filter(u => u.busy).map(u => `${u.h.road.slice(0, 4)} g${u.h.gap.toFixed(0)} v${u.h.speed.toFixed(0)} l${u.h.lat.toFixed(0)}${u.h.sees ? 'S' : ''}${u.h.spun > 0 ? 'X' : ''}${u.h.out ? 'OUT' : ''}`).join(' | ')}`);
      return P.state !== 'chase';
    });
    after();
    if ((C.career.state.stats.escapes || 0) > lost) {
      away++;
      T.push(t);
    } else if (card) {
      caught++;
      TC.push(t);
      fines.push(card.fine);
    }
    peak.push(top);
  }
  const mid = l => (l.length ? l.sort((a, c) => a - c)[l.length >> 1].toFixed(0) + ' s' : '-');
  out.push(
    `${place} heat ${heat} ${who}${dark && ', blackout, lamps ' + dark}: away ${away}, caught ${caught} (${tows} of them wrecked), still running ${runs - away - caught} of ${runs}; median away ${mid(T)}, caught ${mid(TC)}; peak heat ${peak.join('')}; police spins ${spins}, wrecks ${wrecks}; blows ${JSON.stringify(blows)}; together ${JSON.stringify(told)}; fines ${fines.join(' ')}; nan ${bad.nan} wall ${bad.wall} overlap ${bad.overlap}`,
  );
} else if (what === 'state') {
  const say = (ok, text) => out.push((ok ? 'ok   ' : 'BAD  ') + text);
  const clean = () => P.state === 'calm' && P.heat === 0;
  const chase = (h = 2) => {
    P.clear();
    P.sendOut(P.unit(0), C.road, b.s - 30, -2.1, b.speed, 1);
    P.start(h);
  };
  // caught: stand still
  for (const cash of [2e6, 300, 0]) {
    C.roam();
    go(0, 'roppongi', 700);
    C.career.state.cash = cash;
    card = null;
    chase(2);
    C.read = () => Object.assign(inp, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 });
    let t = 0;
    run(40, () => ((t += 1 / 60), !!card));
    say(card && card.fine <= cash * 0.05 && C.career.state.cash === cash - card.fine && clean(), `standing still: pulled over after ${t.toFixed(1)} s, fine ${card?.fine} of ${cash}, left ${C.career.state.cash}`);
  }
  mode = -1;
  let t = 0;
  run(60, () => ((t += 1 / 60), tick({ k: 0.5 }), !P.units.some(u => u.busy && (u.h.on || u.glow > 0.02))));
  say(t < 40, `the police go back to work: after ${t.toFixed(0)} s`);
  // away
  go(0, 'roppongi', 700);
  chase(2);
  const cash = C.career.state.cash;
  for (const u of P.units) if (u.busy) u.h.leave();
  run(12, () => P.state !== 'chase');
  say(clean() && C.career.state.cash === cash + HEAT[2].cash, `out of sight: ${pops.at(-1)}`);
  // refused
  chase(1);
  const near = C.near;
  C.near = { kind: 'garage', name: 'x' };
  C.spots = [{ kind: 'garage', name: 'x', s: b.s }];
  C.interact?.();
  C.action();
  say(D.menu().screen !== 'garage' && P.state === 'chase', `garage in a chase refused: "${pops.at(-1)}"`);
  C.near = near;
  C.marks();
  // an event start and a place change end it without anything left
  for (const e of EVENTS.filter(e => ['race2', 'city2', 'shake1', 'shake2', 'shake3'].includes(e.id))) {
    C.roam();
    chase(3);
    C.start(e.id);
    const hunted = P.units.filter(u => u.busy).length;
    say(e.type === 'shake' ? P.state === 'chase' && hunted > 0 : clean() && !hunted, `${e.id} starts with ${hunted} police, state ${P.state}`);
  }
  // shake: won and lost
  for (const [id, end] of [
    ['shake1', 'away'],
    ['shake2', 'caught'],
    ['shake3', 'late'],
  ]) {
    C.roam();
    C.start(id);
    for (let i = 0; i < 900 && C.mode !== 'run'; i++) C.update(1 / 60);
    C.read = () => Object.assign(inp, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 });
    const cash = C.career.state.cash;
    if (end === 'late') C.time = C.ev.times[2] - 0.5;
    const groups = C.ev.waves;
    if (end === 'away')
      for (let i = 0; i < 60 * 60 && C.mode === 'run'; i++) {
        if (i % 30 === 0) for (const u of P.units) if (u.busy) u.h.leave(); // every group is lost as soon as it comes
        P.met = true;
        C.update(1 / 60);
      }
    else run(40, () => C.mode === 'done');
    if (end === 'away') say(P.wave === groups, `${id}: all ${groups} groups came`);
    const r = C.result;
    say(!!r && r.won === (end === 'away') && (end === 'away' || C.career.state.cash === cash), `${id} ${end}: ${JSON.stringify(r)}`);
  }
  C.roam();
  say(clean() && !P.units.some(u => u.busy), 'free roam after them is clean');
  // saves
  const old = JSON.parse(JSON.stringify(C.career.toJSON()));
  delete old.stats.escapes;
  for (const k of Object.keys(old.done)) if (k.startsWith('shake')) delete old.done[k];
  const c = new Career(old);
  say(c.state.stats.escapes === 0 && JSON.stringify(c.state.cars) === JSON.stringify(C.career.state.cars), 'an old save loads');
  say(new Career(C.career.toJSON()).state.stats.escapes === C.career.state.stats.escapes, 'a new one keeps the count');
  // title and casual
  chase(4);
  C.leaveMode();
  say(clean() && !C.E.traffic.some(q => q.ty.name === 'Patrol') && C.hostiles.length === 0, 'leaving clears them');
} else if (what === 'units') {
  const only = word('ONLY', ''),
    X = P.tactics,
    drive = { kmh: 125, lat: -2.1, more: null };
  C.career.state.current = 'kagero';
  C.roam();
  C.fit();
  C.traffic = () => {}; // an empty road: only the two sides count
  C.read = () => {
    const kmh = drive.kmh,
      p = C.path,
      k = p.open ? 0 : p.curve(b.s + 6);
    Object.assign(inp, {
      steer: Math.max(-1, Math.min(1, (drive.lat - b.lat) * 0.26 - b.psi * 3.4 + k * 60)),
      gas: b.speed * 3.6 < kmh ? 1 : 0,
      brake: b.speed * 3.6 > kmh + 8 ? 0.7 : 0,
      hand: 0,
      nos: 0,
    });
    drive.more?.(inp);
    return inp;
  };
  /** A chase at this heat with one thing about to happen and nothing else */
  const stage = (di, road, s, lat, level, which, kind = 0, back = 34) => {
    P.clear();
    C.heli.clear();
    C.tools.reset();
    Object.assign(drive, { kmh: di === 3 ? 72 : 125, lat, more: null });
    go(di, road, s, lat, drive.kmh / 3.6);
    for (const q of C.E.traffic) C.drop(q);
    pops.length = 0;
    const u = P.unit(kind);
    P.sendOut(u, C.road, b.s - back, lat, b.speed, 1);
    P.start(level);
    P.call = 1e9;
    P.blockT = 1e9;
    C.heli.rest = 1e9;
    C.tools.wait = 1e9;
    X.rest = 0;
    for (const k in X.wait) X.wait[k] = k === which ? 0.2 : 1e9;
    return u;
  };
  const play = (sec, f) => {
      let t = 0;
      run(sec, () => {
        t += 1 / 60;
        P.points = Math.min(P.points, HEAT[P.heat + 1] ? HEAT[P.heat + 1].from - 1 : 1e9);
        sane();
        return f(t);
      });
      return t;
    },
    rate = (name, want, n, of, more = '') => out.push(`${want(n / of) ? 'ok  ' : 'BAD '} ${name}: ${n} of ${of}${more}`),
    all = x => x >= 0.99,
    none = x => x <= 0.01,
    most = x => x >= 0.75,
    N_ = runs;
  // ---------- the heavy unit ----------
  if (!only || only === 'head')
    for (const [name, want, move] of [
      ['heavy unit, you hold your lane: head-on', all, () => {}],
      ['heavy unit, you change lane early: it follows you', most, (g, close) => g / close < 4 && (drive.lat = -5.4)],
      ['heavy unit, you change lane late: past it', none, (g, close) => g / close < 1.8 && (drive.lat = -5.4)],
      ['heavy unit, late, over the middle line', none, (g, close) => g / close < 1.8 && (drive.lat = 1.6)],
    ]) {
      let hit = 0,
        met = 0,
        v1 = 0;
      for (let i = 0; i < N_; i++) {
        stage(i % 3, N.RING[i % 3], 520 + 90 * i, -2.1, 4, 'head');
        let on = false,
          touched = false;
        play(16, () => {
          if (X.what === 'head') {
            if (!on) met++;
            on = true;
            move(X.near, b.speed + X.a.h.speed);
            if (word('LOG', 0) && X.near < 1.5) out.push(`  near ${X.near.toFixed(1)} his ${X.a.h.lat.toFixed(1)} order ${X.lat.toFixed(1)} me ${b.lat.toFixed(1)} v ${X.a.h.speed.toFixed(0)}/${b.speed.toFixed(0)} hit ${C.hitCar.toFixed(1)} gap ${X.a.h.gap.toFixed(1)}`);
            return false;
          }
          return on;
        });
        touched = pops.includes('Head-on');
        hit += touched;
        if (word('LOG', 0)) out.push(`head ${i}: s ${b.s.toFixed(0)} lat ${b.lat.toFixed(1)} v ${b.speed.toFixed(0)} t ${X.t.toFixed(1)} lat ${X.lat.toFixed(1)} ${pops.join(' / ')}`);
        v1 += b.speed / N_;
      }
      rate(name, want, hit, N_, ` hit; it came ${met} times, your speed after it ${v1.toFixed(0)} m/s`);
      if (met < N_) out.push('BAD  it did not come every time');
    }
  // ---------- the white bike ----------
  if (!only || only === 'bike') {
    let kept = 0,
      gone = 0,
      touched = 0,
      wall = 0,
      top = 0;
    const gaps = [];
    for (let i = 0; i < N_; i++) {
      // at the pace of the traffic it never loses you
      stage(3, 'chuo', 260, -2.1, 2, '', 5, 26);
      drive.kmh = 62;
      let blind = 0;
      play(16, () => {
        blind = Math.max(blind, P.unseen);
        return b.s > N.ROAD.chuo.len - 60;
      });
      kept += blind < 0.4 && P.units.some(u => u.busy && u.kind === 5 && u.h.on && !u.h.out);
      // flat out on a straight it is left behind
      stage(3, 'chuo', 120, -2.1, 2, '', 5, 26);
      drive.kmh = 170;
      const u = P.units.find(u => u.kind === 5);
      play(14, () => ((top = Math.max(top, u.h.speed)), b.s > N.ROAD.chuo.len - 60));
      gaps.push(u.h.gap.toFixed(0));
      gone += u.h.gap > 90;
      // a touch and it is out, and stands at the kerb with nobody hurt
      const q = stage(3, 'chuo', 200, -2.1, 2, '', 5, 12);
      drive.kmh = 50;
      play(3, () => false);
      drive.more = o => Object.assign(o, { gas: 0, brake: 1, steer: Math.max(-1, Math.min(1, (q.h.lat - b.lat) * 0.6 - b.psi * 3)) });
      q.h.order.ds = 0;
      play(6, () => {
        if (!q.h.out) {
          // it will not run into you by itself: you go for it
          if (b.speed < 6) q.h.lat = b.lat, (q.h.s = Math.max(q.h.s, b.s - 4.4)), (q.h.u = 7);
        }
        return q.h.out;
      });
      touched += q.h.out;
      drive.more = null;
      play(6, () => false);
      if (word('LOG', 0)) out.push(`bike ${i}: lat ${q.h.lat.toFixed(1)} v ${q.h.speed.toFixed(1)} on ${q.h.on} limp ${q.h.limp}`);
      wall += Math.abs(q.h.lat) > 5 && q.h.speed < 0.5;
    }
    rate('white bike, at the pace of the traffic it keeps you in sight', all, kept, N_);
    rate('white bike, flat out on a straight you leave it', all, gone, N_, ` more than 90 m (${gaps.join(', ')}), it did ${(top * 3.6).toFixed(0)} km/h at most`);
    rate('white bike, a touch puts it out', all, touched, N_);
    rate('white bike, out, it stands at the kerb', all, wall, N_);
  }
  // ---------- the rolling block ----------
  if (!only || only === 'roll')
    for (const [name, want, move] of [
      ['rolling block, you stay behind it: slowed to a crawl', all, () => {}],
      ['rolling block, you go round it', none, g => g < 70 && (drive.lat = 2.4)],
    ]) {
      let slow = 0,
        met = 0,
        past = 0,
        least = 99;
      for (let i = 0; i < N_; i++) {
        const di = 1 + (i % 2);
        stage(di, N.RING[di], 420 + 60 * i, -2.1, 3, 'roll', 1);
        for (const u of P.units) if (u.busy) u.h.order.push = 0;
        let on = false,
          v = 99;
        play(62, () => {
          if (X.what === 'roll') {
            if (!on) met++;
            on = true;
            move(X.near);
            // a driver who does not want to run into them
            drive.kmh = X.near < 45 && drive.lat < 0 ? Math.min(125, (X.a.h.speed + X.near * 0.3) * 3.6) : 125;
            v = Math.min(v, b.speed);
            return false;
          }
          if (on && word('LOG', 0)) out.push(`end: ${P.units.filter(u => u.busy).map(u => `${u.kind} ${u.h.on} out ${u.h.out} spun ${u.h.spun.toFixed(1)} s ${u.h.s.toFixed(0)} l ${u.h.lat.toFixed(1)} frame ${u.h.harm.frame.toFixed(2)} engine ${u.h.harm.engine.toFixed(2)}`)} dir ${P.T.dir}`);
          return on;
        });
        least = Math.min(least, v);
        if (word('LOG', 0)) out.push(`roll ${i}: di ${di} s ${b.s.toFixed(0)} v ${v.toFixed(0)} t ${X.t.toFixed(0)} ${pops.join(' / ')}`);
        slow += v < 11;
        past += pops.includes('Past the rolling block');
      }
      rate(name, want, slow, N_, ` below 40 km/h (least ${(least * 3.6).toFixed(0)}), past them ${past}; it came ${met} times`);
      if (met < N_) out.push('BAD  it did not come every time');
    }
  // ---------- the push at the rear corner ----------
  if (!only || only === 'corner')
    for (const [name, want, move] of [
      ['rear corner, hands off the wheel: turned round', most, (t, o) => (o.steer = 0)],
      ['rear corner, counter-steer after 0.35 s: you keep the car', none, (t, o) => t > 0.35 && (o.steer = -X.side)],
      ['rear corner, you brake as it lines up: no push', none, null],
    ]) {
      let turned = 0,
        met = 0,
        pushed = 0;
      const angles = [];
      for (let i = 0; i < N_; i++) {
        const di = [1, 2, 0][i % 3];
        stage(di, N.RING[di], 520 + 60 * i, i & 1 ? -2.1 : -3.4, 3, 'corner', 1 + (i % 2), 16);
        if (di === 0) drive.kmh = 100;
        let on = false,
          t = 0,
          ang = 0;
        drive.more = o => {
          if (X.shove > 0 && move) move((t += 1 / 60), o);
          else if (X.after > 0 && move && t && name.includes('hands off')) o.steer = 0;
          if (!move && X.what === 'corner' && X.hold > 0.25) Object.assign(o, { gas: 0, brake: 1 });
        };
        play(14, () => {
          if (X.what === 'corner' && !on) ((on = true), met++);
          if (X.shove > 0 && !(ang > 0)) pushed++;
          if (X.shove > 0 || X.after > 0) ang = Math.max(ang, Math.abs(Math.sin(b.psi / 2)) * 2 + 1e-6);
          return on && !X.what && X.shove <= 0 && X.after <= 0;
        });
        angles.push((ang * 57).toFixed(0));
        turned += pops.includes('Turned round');
      }
      rate(name, want, turned, N_, ` turned; it came ${met} times and pushed ${pushed}, angle ${angles.join(', ')}`);
    }
  // ---------- spikes from the helicopter ----------
  if (!only || only === 'drop')
    for (const [name, want, move, s0] of [
      ['helicopter, you stay in its lamp and drive on: spikes', most, () => {}],
      ['helicopter, you steer round the strip', none, o => o && (drive.lat = o.lat < -2.8 ? 1 : -6.2)],
      ['helicopter, into the tunnel before it lets go: no strip', none, () => {}, true],
    ]) {
      let flat = 0,
        laid = 0;
      for (let i = 0; i < N_; i++) {
        const di = i % 3,
          L = N.ROAD[N.RING[di]].len;
        stage(di, N.RING[di], s0 ? L - 300 - 520 : 520 + 60 * i, -2.1, 5, 'drop');
        X.wait.drop = 1e9;
        drive.kmh = 95; // faster, and its lamp seldom finds you at all: that is one way out
        b.setRoad(drive.kmh / 3.6, 0);
        C.heli.rest = 0;
        C.heli.call('player');
        let strip = null,
          soft = false;
        const far = () => L - 300 - b.s;
        play(62, () => {
          for (const u of P.units) if (u.busy && u.h.on) u.h.order.push = 0;
          if (X.lamp && (!s0 || far() < 55) && X.wait.drop > 1e8) X.wait.drop = 0;
          strip ||= C.tools.strips.find(x => x.on && x.by === 'heli');
          move(strip);
          soft ||= b.flat > 0;
          return soft || (strip && b.s > strip.s + 25) || (s0 && far() < -60);
        });
        laid += !!strip;
        if (word('LOG', 0)) out.push(`drop ${i}: di ${di} s ${b.s.toFixed(0)} v ${b.speed.toFixed(0)} ${pops.join(' / ')}`);
        flat += soft;
      }
      rate(name, want, flat, N_, ` on soft tyres; strips laid ${laid}`);
    }
} else if (what === 'shake') {
  // the "Shake them" events by the automatic driver: SHAKE=shake1 WHO=quick RUNS=3, CARX=yokozuna for another car
  for (let n = 0; n < runs; n++) {
    C.roam();
    mode = -1;
    C.start('SHAKE');
    for (let i = 0; i < 900 && C.mode !== 'run'; i++) C.update(1 / 60);
    let waves = '',
      w = 0,
      last = 0;
    run(+word('LIMIT', 420), () => {
      after();
      tick();
      // a driver who knows about the dark: lamps off as soon as nobody sees the car
      if (word('DARK', '') === 'unlit') C.blackout.lamps = !(P.unseen > 0.4 || (!C.blackout.lamps && P.unseen > 0));
      sane();
      if (P.wave !== w) waves += ` ${(w = P.wave)}@${C.time.toFixed(0)}(heat ${P.heat})`;
      last = C.time;
      return C.mode !== 'run';
    });
    after();
    out.push(`SHAKE ${who} in ${C.career.state.current}: ${C.result?.won ? 'away' : 'not away'} ${C.result?.why || ''} at ${last.toFixed(0)} s, groups${waves}, ${pops.splice(0).filter(t => /out|block/.test(t)).length} wrecks and blocks`);
  }
} else if (what === 'soak') {
  // free driving for a long time, with whatever comes: district changes, tunnels, forks, the centre and back
  const seen = {},
    ends = { away: 0, card: 0 };
  let chases = 0,
    last = '',
    swaps = 0,
    road = C.road,
    stuck = 0,
    worst = 0;
  let was = null,
    sent = 0;
  const still = new Map();
  go(0, 'roppongi', 500);
  step(minutes * 60, {}, () => {
    after();
    if ('FAST' === '1' && P.state === 'calm') P.wait = Math.min(P.wait, 3);
    if (P.patrol !== was) {
      was = P.patrol;
      if (was) sent++;
    }
    tick({ slip: 0.05, ...DRIVER });
    if (S.di < 3 && P.state === 'chase' && Math.random() < 1 / 900) C.read(); // no change, only another draw of chance
    sane();
    if (C.road !== road) swaps++, (road = C.road);
    if (P.state !== last) {
      if (P.state === 'chase') chases++;
      last = P.state;
      seen[last] = (seen[last] || 0) + 1;
    }
    if (card) (ends.card++, (card = null));
    for (const u of P.units) {
      const h = u.h;
      const k = u.busy && h.on && !h.out && !u.still && h.speed < 0.6 && h.gap > 14 && h.order.mode !== 'hold' ? (still.get(u) || 0) + 1 / 60 : 0;
      still.set(u, k);
      worst = Math.max(worst, k);
      if (k > 12) stuck++, still.set(u, 0);
    }
    if (P.units.length > 6 || C.hostiles.length > 6) bad.many = 1;
  });
  out.push(`${minutes} minutes: ${sent} patrols, ${chases} chases, states ${JSON.stringify(seen)}, away ${C.career.state.stats.escapes || 0}, caught ${ends.card}, road changes ${swaps}, ${P.units.length} cars built, ${JSON.stringify(bad)}, stood longest ${worst.toFixed(1)} s, stuck ${stuck}`);
}
if (over.length) out.push('in each other: ' + over.join(' ; '));
if (walls.length) out.push('in a wall: ' + walls.join(' ; '));
return out.join('\n');
