// PORT=8230 node tools/page.mjs OUT page/rewind.js PART=exact TIMES=100 | rules | shots
// exact: drive, note every step and the keys held, rewind, hold the same keys again: how far apart the two drives are, in mm
//   (car, traffic, rivals), through a tunnel, a turn at a crossing and in events. ONLY=tunnel,crossing picks scenarios.
//   YEAR=2640 does it while autumn turns into winter.
// rules: where it is off, three an event, no ghost, record or dawn time, money not paid twice, the tofu, the button.
// soak: free roam with police, rivals and nights, rewinding at any moment: no errors, no broken numbers.
// counts: tonight's list, crowd, kilometres and best times do not count twice.
// shots: pictures of it running (W and H from the environment).
const { EVENTS } = await import('./js/career.js'),
  N = await import('./js/net.js'),
  dt = 1 / 60,
  b = C.body,
  R = C.rewind,
  h = D.held,
  out = [],
  KEYS = ['left', 'right', 'gas', 'brake', 'hand', 'nos'],
  pops = [];
let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  out.push(`${x ? 'ok  ' : 'FAIL'} ${what}`);
};
const arg = (v, d) => (/^[A-Z]+$/.test(v) ? d : v);
let seed = 5;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
D.enter(3, 'chuo');
C.career.state.cash = 1e9;
C.career.state.fans = 1e6;
C.career.pickStarter('tsubame');
for (const id of ['momo', 'kagero', 'suisei', 'raiden']) C.career.addCar(id);
C.career.state.current = 'kagero';
C.career.state.cars.kagero.parts = { nitro: 2 };
C.enterMode();
S.run = true;
C.E.pop = t => pops.push(t);
C.E.showResults = () => {};
C.save = () => {};
C.career.state.nights = { off: true };
const realBattle = C.battle.update.bind(C.battle);
C.battle.update = () => {}; // rivals out for a drive would come and go
const clear = () => {
  for (const k of KEYS) h[k] = false;
  h.rew = false;
};
const one = () => {
  S.t += dt;
  S.rain += ((S.wantRain ? 1 : 0) - S.rain) * 0.015;
  C.update(dt);
};
const keys = () => KEYS.reduce((a, k, i) => a | (h[k] ? 1 << i : 0), 0),
  hold = m => KEYS.forEach((k, i) => (h[k] = !!(m & (1 << i))));
/** Places of everything, in metres */
const seen = () => {
  const a = [S.di, N.ROAD[C.road] ? Object.keys(N.ROAD).indexOf(C.road) : -1, b.s, b.lat, b.psi * 4.4, b.u, b.nitro, C.time || 0, (C.score || 0) / 1000, C.spill || 0, C.gone || 0];
  for (const t of C.E.traffic) {
    if (C.police.units.some(u => u.t === t)) continue;
    a.push(t.on ? 1 : 0, t.on ? t.s : 0, t.on ? t.lat : 0, t.guise || 0); // and which body it wears (js/mix.js)
  }
  for (const c of C.ramps.cars) a.push(c.u, c.off, c.v);
  a.push(C.ramps.cars.length);
  for (const r of C.rivals) a.push(r.city ? r.city.u : (r.s ?? r.g), r.city ? r.city.e : r.lat);
  // a race of your own way (js/openrace.js): the lights taken, and each rival's way
  if (C.cr?.checks) a.push(C.cr.got, C.cr.n, ...C.rivals.flatMap(r => [r.city.got, r.city.plan, r.city.plans.length, r.done]));
  if (C.duo) a.push(C.duo.him.s, C.duo.him.lat, C.duo.score / 1000);
  // a hot pursuit race (js/hotrace.js): the police cars, whom they are after, the road block, who is out
  if (C.hot) {
    const q = C.hot;
    a.push(q.phase, q.k, q.up, q.clean, q.call, C.police.heat, C.police.slow, C.tools.jam, C.tools.cool.jammer, C.heli.on ? 1 : 0, C.heli.rest, C.heli.t, C.heli.on ? C.heli.pos.x : 0, C.heli.on ? C.heli.spot.z : 0, C.heli.power);
    for (const u of q.units) a.push(u.busy ? 1 : 0, u.busy ? u.h.s : 0, u.busy ? u.h.lat : 0, u.busy ? u.h.psi * 4 : 0, u.busy ? u.prey : 0, u.busy ? u.with : 0, u.busy && u.h.dead > 0 ? u.h.dead : 0);
    for (const r of C.rivals) a.push(r.v, r.cuff, r.nicked, r.flat, r.zap, r.way, r.miss, r.towed, r.wait);
  }
  const sb = C.slideboost;
  a.push(sb.charge, sb.left, sb.level, sb.off, sb.clean);
  // what the car's book will say of this drive (js/history.js): a page taken back must not stay
  const d = C.tale;
  a.push(d.km * 1000, d.hit, d.slide / 1000, d.calls, d.scrapes, d.knocks, d.panels, d.td);
  // the hold on a gutter of the pass (js/gutter.js): what it does to the car next depends on all of it
  const q = C.gutter;
  a.push(q.i, q.got, q.t, q.lock, q.ease, q.work, q.used, q.level, d.hooks);
  return a;
};
/** Keep to a lane with on and off keys; brake above v */
const lane = (lat, v) => () => {
  const face = Math.cos(b.psi) < 0 ? -1 : 1,
    off = face > 0 ? b.psi : b.psi - Math.PI * Math.sign(b.psi),
    err = (lat - b.lat) * face * 0.12 - off * 2.2;
  h.left = err < -0.12;
  h.right = err > 0.12;
  h.gas = b.speed < v;
  h.brake = b.speed > v + 4;
};
const loopEnd = () => C.path.len - 150;
const event = (id, place) => () => {
  C.roam();
  C.start(id);
  clear();
  while (C.mode === 'grid') one();
  place?.();
};
const nearTunnel = () => {
  C.E.enter(0, 'ring');
};
const tunnelFrom = (back, v) => () => {
  b.place(loopEnd() - back, -2.1, v);
  C.sync(0);
  C.rivals.forEach((r, i) => ((r.g = C.G(S.di, b.s + 12 + 9 * i)), (r.gone = r.g - C.g0), (r.v = v)));
};
const drains = await import('/js/gutter.js');
/** A house night with its patterns of traffic (js/gigtraffic.js): waves must come again as they came. Its clock does not go back, so it gets a long one */
const night = (di, s, road, v) => ({
  setup: () => {
    for (let i = 0; i < 12; i++) C.career.state.done['x' + i] = { medal: 'gold', best: 1 };
    C.career.state.club = { on: 1 };
    C.E.gigTune = () => {};
    C.roam();
    C.put(di, s, -2.1, v, road);
    b.place(s, -2.1, v);
    C.sync(0);
    if (!C.gig.start('deep1')) ok(false, 'the night does not start: ' + C.gig.why());
    C.gig.now.t = -1e6;
    SCEN.waves = C.gig.wave;
  },
  pilot: () => ((SCEN.seen = C.gig.wave), lane(-3.8, v)()),
  must: () => SCEN.seen > SCEN.waves || `${SCEN.seen - SCEN.waves} patterns in the stretch`,
  done: () => C.gig.leave(),
});
const SCEN = {
  tunnel: {
    setup: () => {
      C.roam();
      C.put(0, 500, -2.1, 0);
      b.place(loopEnd() - 130, -2.1, 34);
      C.sync(0);
    },
    pilot: lane(-2.1, 34),
    must: (a, z) => a[0] !== z[0] || 'the district did not change',
  },
  crossing: {
    setup: () => {
      C.roam();
      const x = N.ROAD.chuo.cross[1];
      C.put(3, x.s - 75, -5.4, 13, 'chuo');
      SCEN.crossing.x = x;
      SCEN.crossing.turned = 0;
    },
    pilot: () => {
      const s = SCEN.crossing;
      if (C.road === 'chuo' && s.x.s - b.s < 7) {
        h.left = true;
        h.right = false;
        h.gas = b.speed < 9;
        h.brake = b.speed > 10;
      } else lane(C.road === 'chuo' ? -5.4 : -5.4, C.road === 'chuo' ? 11 : 14)();
    },
    must: (a, z) => a[1] !== z[1] || 'the street did not change',
  },
  // over the crest of Hakusan-dori, through the air and down again (js/hills.js); southbound, because the way north ends in a slip
  // road, where there is no going back
  hill: {
    setup: () => {
      C.roam();
      C.put(3, 690, 2.1, 0, 'hakusan');
      SCEN.hill.high = 0;
      b.place(700, 2.1, 48, Math.PI);
      C.sync(0);
    },
    pilot: () => ((SCEN.hill.high = Math.max(SCEN.hill.high || 0, S.air || 0)), lane(2.1 + 0.8 * Math.sin(C.rewind.clock * 3), 50)()),
    must: () => SCEN.hill.high > 0.3 || `never in the air: ${SCEN.hill.high}`,
  },
  // flat out, weaving from wall to wall through the traffic, sliding and on the nitro
  rough: {
    setup: () => {
      C.roam();
      C.put(1, 500, -2.1, 30);
      // let the road fill up first
      for (let i = 0; i < 480; i++) {
        lane(-2.1, 16)();
        one();
      }
    },
    pilot: () => {
      const t = C.rewind.clock;
      lane(Math.sin(t * 0.8) > 0.9 ? 9 : -3.75 + 2.6 * Math.sin(t * 2.3), 48)();
      h.gas = true;
      h.brake = false;
      h.hand = Math.sin(t * 0.9) > 0.93;
      h.nos = Math.sin(t * 0.5) > 0;
    },
  },
  // the same with a car that is falling apart: loose steering, hot brakes, a misfire, leaks (js/harm.js `live`)
  battered: {
    setup: () => {
      SCEN.rough.setup();
      Object.assign(C.harm, { engine: 0.7, frame: 0.5, fl: 0.6, fr: 0.3, brakes: 0.8, steering: 0.9, gearbox: 0.7, cooler: 0.6, front: 0.8 });
    },
    pilot: () => {
      SCEN.rough.pilot();
      h.brake = Math.sin(C.rewind.clock * 1.3) > 0.6;
    },
    must: () => C.harm.trip > 1 || 'no damage was felt',
  },
  // past the slip roads: cars leave the traffic for them and come back from them all the time
  ramps: {
    setup: () => {
      const X = N.RAMPS.find(x => x.id === 'chuo-exit');
      C.roam();
      C.put(N.ROAD[X.ring].di, X.at - 330, 2.1, 12, X.ring);
      for (let i = 0; i < 300; i++) {
        lane(2.1, 9)();
        one();
      }
      // cars in the kerb lane shortly before the exit: some of them take it
      C.E.traffic
        .filter(t => t.ty?.kmh && t.len < 7 && !t.parked)
        .slice(0, 8)
        .forEach((t, i) => {
          t.on = t.o.group.visible = true;
          Object.assign(t, { s: X.z0 - 20 - 16 * i, lane: -5.4, lat: -5.4, v: 15, own: 15, dir: 1, vl: 0, yaw: 0, stun: 0, asked: null, cs: undefined });
        });
      SCEN.ramps.most = 0;
      // until the first of them has made up its mind: whether it takes the exit is chance
      for (let i = 0; i < 900 && !C.ramps.cars.length; i++) {
        lane(2.1, 5)();
        one();
      }
    },
    pilot: () => ((SCEN.ramps.most = Math.max(SCEN.ramps.most || 0, C.ramps.cars.length)), lane(2.1, 12)()),
    must: () => SCEN.ramps.most > 0 || 'no car on a slip road',
  },
  race: { setup: event(EVENTS.find(e => e.type === 'race' && !e.city && !e.road && e.di < 3).id, () => tunnelFrom(130, 32)()), pilot: lane(-2.1, 34), must: (a, z) => a[0] !== z[0] || 'no tunnel' },
  // hot pursuit races: through a road block with the field and the police round about; the jammer runs out on the way
  pursuit: {
    setup: event('hot3', () => {
      const q = C.hot.blocks[0];
      b.place(q.s - 120, -2.1, 26);
      C.lastG = C.G(q.di, b.s);
      C.gone = C.gonePrev = q.at - 120;
      if (S.di !== q.di) C.E.enter(q.di);
      b.place(q.s - 120, -2.1, 26);
      C.clearTraffic();
      C.sync(0);
      C.rivals.forEach((r, i) => ((r.g = C.G(S.di, b.s + 40 - 22 * i)), (r.gone = C.gone + 40 - 22 * i), (r.v = 26), (r.zap = 1)));
      C.career.state.tools = { own: ['jammer'], carry: ['jammer'] };
      C.tools.cool.jammer = 0;
      for (let i = 0; i < 60 && !C.hot.up; i++) one();
      C.tools.use('jammer', 'player'); // it wears off in the stretch
    }),
    pilot: () => {
      const q = C.hot.now,
        near = q && q.at - C.gone < 200 && q.at - C.gone > -6;
      lane(near ? q.gap.lat : 2.1, near ? 22 : 30)();
    },
    must: () => (C.hot.k > 0 || C.hot.up === 2) || `no road block in the stretch: ${C.hot.phase} ${C.hot.k} ${C.hot.up} ${((C.hot.now?.at || 0) - C.gone).toFixed(0)} m v ${b.speed.toFixed(0)}`,
  },
  // the last of them, late: heat five, the helicopter, two laps round, spikes in the easy gap and into them
  pursuit5: {
    setup: event('hot6', () => {
      const q = C.hot.blocks[2];
      if (S.di !== q.di) C.E.enter(q.di);
      b.place(q.s - 170, -2.1, 26);
      C.lastG = C.G(q.di, b.s);
      C.gone = C.gonePrev = q.at - 170;
      C.hot.k = 2;
      C.hot.phase = 2;
      C.police.start(5, 'race');
      C.clearTraffic();
      C.sync(0);
      C.rivals.forEach((r, i) => ((r.g = C.G(S.di, b.s + 60 - 22 * i)), (r.gone = C.gone + 60 - 22 * i), (r.v = 26)));
    }),
    pilot: () => {
      const q = C.hot.now;
      lane(q?.easy && q.at - C.gone < 200 && q.at - C.gone > -6 ? q.easy.lat : -2.1, 26)();
    },
    must: () => (C.hot.k > 2 || C.hot.up === 2) || `no road block in the stretch: ${C.hot.phase} ${C.hot.k} ${C.hot.up} ${((C.hot.now?.at || 0) - C.gone).toFixed(0)} m v ${b.speed.toFixed(0)}`,
  },
  // the chase down the mountain pass (js/passchase.js): on the run to a hairpin, its bend and the push at the rear corner
  passchase: {
    setup: event('hot7', () => {
      for (let i = 0; i < 1200 && C.hot.phase < 2; i++) {
        lane(2.1, 12)();
        one();
      }
      b.place(1660, 2.2, 21, Math.PI);
      C.hot.aim();
      C.hot.units.filter(u => u.busy && u.kind === 1).forEach((u, i) => C.hot.out(u, 'pass', 1668 + 9 * i, 2.1, 21));
      SCEN.passchase.near = 0;
    }),
    pilot: () => {
      SCEN.passchase.near += C.hot.units.some(u => u.busy && u.h.gap < 10) ? 1 : 0;
      lane(2.1, b.s < 1600 && b.s > 1500 ? 11 : 20)();
    },
    must: () => (SCEN.passchase.near > 60 && b.s < 1620) || `nobody near: ${SCEN.passchase.near}, s ${b.s.toFixed(0)}`,
  },
  // a takedown in the stretch (js/takedown.js): the rival is held beside the car, then shoved into the wall with the keys,
  // so the push, the count, the fans and the slow shot all happen again from the same keys
  racedown: {
    setup: event(EVENTS.find(e => e.type === 'race' && !e.city && !e.road && e.di < 3).id, () => {
      C.ev = { ...C.ev, traffic: 0 };
      C.clearTraffic();
      b.place(700, -2.1, 26);
      C.sync(0);
      C.rivals.forEach((r, i) => ((r.g = C.G(S.di, b.s + (i ? 60 + 15 * i : 0))), (r.gone = r.g - C.g0), (r.v = r.goal = 26), (r.hold = r.to = r.lat = i ? 2.4 : -5.0)));
      SCEN.racedown.n = 0;
      C.takedown.calm = false;
    }),
    pilot: () => {
      const n = C.time;
      lane(-2.1, 26)();
      if (n > SCEN.racedown.at + 3.6 && n < SCEN.racedown.at + 4.2) ((h.left = true), (h.right = false), (h.gas = true));
    },
    at: 0,
    takedown: true,
  },
  streetdown: {
    setup: event(EVENTS.find(e => e.city && e.type === 'race').id, () => {
      C.takedown.calm = false;
      // the street made narrow on the rivals' side, so that any of them can be shoved into its wall at any moment
      C.cr.lim = C.cr.lim.map(() => [-10.4, -9.6]);
      for (const r of C.rivals) r.pace = 0.45;
    }),
    pilot: () => {
      const r = C.rivals.reduce((a, q) => (Math.abs(C.takedown.place(q).s - b.s) < Math.abs(C.takedown.place(a).s - b.s) ? q : a)),
        p = C.takedown.place(r),
        d = p.s - b.s;
      lane(-2.4, 16)();
      h.gas = d > 0 ? b.speed < 26 : b.speed < 9;
      h.brake = d < -4 && b.speed > 9;
      if (C.time > SCEN.streetdown.at + 3.3 && !C.takedown.n && Math.abs(d) < 3.5 && p.lat < b.lat) ((h.right = false), (h.left = true), (h.gas = true));
    },
    at: 0,
    takedown: true,
  },
  timed: { setup: event(EVENTS.find(e => e.type === 'time' && !e.road && e.di < 3).id, () => tunnelFrom(130, 32)()), pilot: lane(-2.1, 34), must: (a, z) => a[0] !== z[0] || 'no tunnel' },
  street: { setup: event(EVENTS.find(e => e.city && e.type === 'race').id), pilot: lane(-2.1, 16) },
  // your own way (js/openrace.js): through the first light with the rivals round about
  open: {
    setup: event('open2', () => {
      for (let i = 0; i < 420; i++) one();
      const q = N.JUNCTIONS[C.cr.checks[0].n].roads[0];
      C.put(3, q.s - 45, -2.1, 14, q.road);
      C.body.place(q.s - 45, -2.1, 14, 0);
      C.sync(0);
    }),
    pilot: lane(-2.1, 14),
    must: (a, z) => C.cr.n > 0 || 'no light taken in the stretch',
  },
  tofu: { setup: event('tofu1'), pilot: () => (lane(-2.1, 30)(), (h.left ||= Math.sin(C.time * 3) > 0.8)) },
  tandem: { setup: event(EVENTS.find(e => e.lead).id), pilot: () => ((h.gas = b.speed < 17), (h.left = Math.sin(C.time * 1.7) > 0.3), (h.right = Math.sin(C.time * 1.7) < -0.5), (h.brake = false)) },
  pass: { setup: event(EVENTS.find(e => e.di === 4 && e.type !== 'duel').id), pilot: lane(-2, 18) },
  // Slide boost on: handbrake slides and straightening up, so that charge and push lie in the stretch. No walls, for room.
  boost: {
    setup: () => {
      C.roam();
      C.put(0, 300, -2.1, 26);
      C.slideboost.on = true;
      C.half = () => 400;
      C.hideouts?.set(false); // their walls too
      C.battle.update = () => {};
      C.clearTraffic();
      SCEN.boost.t0 = R.clock;
      SCEN.boost.n = 0;
    },
    pilot: () => {
      const t = (R.clock - SCEN.boost.t0) % 3.5,
        side = Math.floor((R.clock - SCEN.boost.t0) / 3.5) % 2 ? -1 : 1,
        deg = (-b.beta * side * 180) / Math.PI,
        st = t < 0.35 ? side : t < 1.8 ? (deg < 30 ? side : deg > 44 ? -side : 0) : b.psi > 0.04 ? -1 : b.psi < -0.04 ? 1 : 0;
      h.left = st < 0;
      h.right = st > 0;
      h.hand = t < 0.35;
      h.gas = b.speed < 32;
      h.brake = h.nos = false;
      if (C.slideboost.left > 0) SCEN.boost.n++;
    },
    must: () => SCEN.boost.n > 20 || 'no push in the stretch: ' + SCEN.boost.n,
    done: () => {
      C.slideboost.on = false;
      delete C.half;
    },
  },
  // into hairpin 2 and out of it with the inside wheels in its drain, on on and off keys
  gutter: {
    setup: () => {
      C.roam();
      const g = drains.GUTTERS[1];
      C.put(4, g.from - 30, -2.3, 10);
      C.clearTraffic();
    },
    pilot: () => {
      const g = drains.GUTTERS[1],
        near = b.s > g.from - 16 && b.s < g.to - 3,
        line = s => (near ? drains.seat(s, g.side, b.width) + 0.15 * g.side : -2.3),
        s = b.s + 3.5 + b.speed * 0.25,
        p = C.path.pos(s, line(s)),
        m = C.path.pos(b.s, b.lat),
        e = Math.atan2(p.x - m.x, m.z - p.z) - C.path.at(b.s).a - b.psi,
        st = Math.atan2(Math.sin(e), Math.cos(e)) * 2.4 + (near ? (line(b.s) - b.lat) * 0.45 : 0);
      h.left = st < -0.2;
      h.right = st > 0.2;
      h.gas = b.speed < 11;
      h.brake = b.speed > 12;
    },
    must: (a, z) => z.at(-1) > a.at(-1) || 'no clean hook in the stretch',
  },
};

SCEN.gig = night(2, 500, 'bay', 48);

function exact(name, times) {
  const s = SCEN[name];
  seed = 17;
  clear();
  C.police.on = false;
  s.setup();
  R.used = 0;
  // fill the tape a little, then the stretch that is compared
  for (let i = 0; i < 30; i++) {
    s.pilot();
    one();
  }
  s.at = C.time || 0;
  const t0 = R.clock,
    draws = R.cursor,
    held = [],
    trace = [seen()],
    STEPS = 420;
  let cars = 0,
    hits = 0,
    knocks = 0;
  const crash = C.crash;
  C.crash = (v, side, what, z) => {
    if (what === 'car') knocks++;
    crash.call(C, v, side, what, z);
  };
  for (let i = 0; i < STEPS; i++) {
    s.pilot();
    held.push(keys());
    one();
    trace.push(seen());
    cars = Math.max(cars, C.E.traffic.filter(t => t.on).length);
    if (b.hit) hits++;
  }
  const drawn = R.cursor - draws,
    downs = C.takedown.n,
    shot = C.takedown.cool > 0;
  C.crash = crash;
  const at = () => Math.round((R.clock - t0) * 60),
    moved = s.must?.(trace[0], trace[STEPS]);
  let worst = 0,
    where = '',
    back = 0,
    done = 0,
    r = 12345;
  for (let n = 0; n < times; n++) {
    r = (r * 16807) % 2147483647;
    const n60 = 40 + (r % 220);
    R.used = 0;
    clear();
    h.rew = true;
    for (let i = 0; i < n60; i++) one();
    h.rew = false;
    one(); // lets go
    const j = at();
    if (j < 0 || j > STEPS) {
      where = `released at step ${j}`;
      worst = 1e9;
      break;
    }
    back += (STEPS - j) / 60;
    const diff = k => {
      const a = seen(),
        z = trace[k];
      if (a.length !== z.length) return 1e9;
      let m = 0,
        q = 0;
      for (let i = 0; i < a.length; i++)
        if (Math.abs(a[i] - z[i]) > m) ((m = Math.abs(a[i] - z[i])), (q = i));
      if (m > worst) ((worst = m), (where = `time ${n}, step ${k} of the drive, value ${q}: ${a[q]} for ${z[q]}`));
    };
    diff(j);
    for (let i = j; i < STEPS; i++) {
      hold(held[i]);
      one();
      diff(i + 1);
    }
    done++;
  }
  ok(done === times && worst < 0.001 && moved !== 'x', `${name}: ${done} times, ${(back / done).toFixed(2)} s back on average, worst ${(worst * 1000).toFixed(6)} mm${worst >= 0.001 ? ' (' + where + ')' : ''}, ${trace[0].length} values, up to ${cars} cars, ${drawn} chance numbers, ${hits} steps against a wall, ${knocks} knocks from cars`);
  if (s.takedown) ok(downs > 0, `${name}: ${downs} takedown in the stretch, slow shot ${shot ? 'run' : 'left out'}, ${C.takedown.n} counted after all the rewinds`);
  if (s.must) ok(typeof moved !== 'string', `${name}: ${typeof moved === 'string' ? moved : 'the swap is inside the stretch'}`);
  s.done?.();
}

const mode = arg('PART', 'exact');
// YEAR=2640: the seasons turn meanwhile, autumn into winter (js/seasons.js), and the grip with them
if (+arg('YEAR', '0')) ((C.seasons.year = +arg('YEAR', '0')), C.seasons.changed());
if (mode === 'exact') {
  const names = arg('ONLY', Object.keys(SCEN).join()).split(',');
  for (const n of names) exact(n, ['tunnel', 'crossing', 'rough', 'ramps', 'race', 'gutter'].includes(n) ? +arg('TIMES', 100) : Math.min(20, +arg('TIMES', 100)));
}
if (mode === 'rules') {
  const run = (n, f) => {
      for (let i = 0; i < n; i++) {
        f?.();
        one();
      }
    },
    go = lane(-2.1, 30),
    rew = sec => {
      clear();
      pops.length = 0;
      const c = R.clock;
      h.rew = true;
      run(Math.round(sec * 60));
      h.rew = false;
      run(1);
      return c - R.clock;
    };
  C.police.on = false;
  // free roam: as often as liked
  C.roam();
  C.put(0, 500, -2.1, 25);
  run(600, go);
  for (let i = 0; i < 6; i++) {
    run(60, go);
    if (rew(1) < 1) return 'free roam did not rewind ' + i;
  }
  ok(true, 'free roam: six in a row');
  run(600, go);
  const far = rew(12);
  ok(far > 7.9 && far < 8.2, `no further than eight seconds: ${far.toFixed(2)} s`);
  run(60, go);
  ok(rew(0.05) < 0.2 && C.mode === 'roam', 'a tap takes back next to nothing');
  // travel is for keeps
  C.put(0, 800, -2.1, 20);
  run(1, go);
  ok(rew(2) < 0.2, 'after travelling there is nothing to go back to');
  // on a slip road it is off, and nothing before it can be gone back to
  const X = N.RAMPS[0];
  C.put(X.rc.di, 60, 0, 10, X.rc.id);
  run(30, lane(0, 10));
  ok(rew(1) < 0.1 && pops.includes('Not on a slip road'), 'a slip road: ' + pops);
  C.put(0, 800, -2.1, 20);
  // skill money is not paid twice
  run(120, go);
  const cash = C.career.state.cash,
    fans = C.career.state.fans;
  C.skill = null;
  C.feat('Near miss', 3000, true);
  run(240, go);
  const paid = C.career.state.cash - cash;
  rew(5);
  ok(paid > 0 && C.career.state.cash === cash && C.career.state.fans === fans, `a chain paid ¥${paid}: taken back, ¥${C.career.state.cash - cash} left over`);
  // police
  C.police.on = true;
  C.police.state = 'chase';
  C.police.heat = 1;
  pops.length = 0;
  ok(rew(1) <= 0 && pops.includes('Not during a police chase'), 'not during a police chase');
  C.police.clear();
  C.police.on = false;
  ok(rew(1) < 0.2, 'nothing from before the chase');
  // events that do not have it
  const no = [
    ['duel', EVENTS.find(e => e.type === 'duel' && !e.city && e.di < 3)],
    ['street duel', EVENTS.find(e => e.type === 'duel' && e.city)],
    ['pass duel', EVENTS.find(e => e.type === 'duel' && e.di === 4)],
    ['shake them', EVENTS.find(e => e.type === 'shake')],
    ['hot pursuit', EVENTS.find(e => e.type === 'patrol')],
    ['drag race', EVENTS.find(e => e.drag)],
    ['bridge jump', EVENTS.find(e => e.type === 'jump')],
  ];
  for (const [name, ev] of no) {
    if (!ev) {
      out.push('     no event for ' + name);
      continue;
    }
    C.roam();
    C.start(ev.id);
    clear();
    while (C.mode === 'grid') one();
    run(120, () => (h.gas = true));
    const before = R.tape.n;
    pops.length = 0;
    h.rew = true;
    run(10);
    h.rew = false;
    ok(!R.on && before === 0 && pops.length > 0, `${name} (${ev.id}): off, "${pops.join()}"`);
  }
  // battle
  C.roam();
  C.put(0, 500, -2.1, 20);
  Object.defineProperty(C.battle, 'on', { get: () => true, configurable: true });
  run(60, go);
  pops.length = 0;
  ok(rew(1) <= 0 && pops.includes('Not in a battle'), 'not in a highway battle');
  delete C.battle.on;
  // three an event, and what it does to the records
  const timed = EVENTS.find(e => e.type === 'time' && !e.road && e.di < 3);
  C.roam();
  C.start(timed.id);
  clear();
  run(1);
  ok(rew(1) <= 0, 'not on the grid');
  while (C.mode === 'grid') one();
  let used = 0;
  for (let i = 0; i < 5; i++) {
    run(150, go);
    if (rew(1) > 0.5) used++;
  }
  ok(used === 3 && pops.includes('No rewinds left'), `three in an event: ${used}`);
  ok(R.spoiled && C.ghost.rec.full, 'the run is marked and records no ghost');
  const time0 = C.time;
  rew(1);
  ok(C.time > time0, 'the clock runs on when there are none left');
  // finish it: a medal, no best, no ghost, no dawn
  C.career.state.done.final = { medal: 'gold', best: 100 };
  C.career.state.done[timed.id] = { medal: 'bronze', best: 500 };
  localStorage.removeItem('mayonaka.ghosts');
  const stored = JSON.stringify(localStorage);
  C.time = 20;
  C.gone = C.dist - 1;
  let got;
  C.E.showResults = (e, r) => (got = r);
  run(400, go);
  ok(got?.medal === 'gold', `a rewound run wins its medal: ${got?.medal}`);
  ok(C.career.state.done[timed.id].best === 500, 'and sets no best: ' + C.career.state.done[timed.id].best);
  ok(got && !got.dawn && !C.career.state.dawn?.[timed.id], 'and no dawn time');
  ok(got && !got.ghost?.saved && JSON.stringify(localStorage) === stored, 'and keeps no ghost');
  // the same run again without rewinding does all of it
  C.roam();
  C.start(timed.id);
  clear();
  while (C.mode === 'grid') one();
  run(60, go);
  C.time = 20;
  C.gone = C.dist - 1;
  run(400, go);
  ok(C.career.state.done[timed.id].best < 500 && !!got?.dawn, `without rewinding: best ${C.career.state.done[timed.id].best.toFixed(1)}, a dawn time judged`);
  // tofu
  C.roam();
  C.start('tofu1');
  clear();
  while (C.mode === 'grid') one();
  run(120, go);
  const clean = C.spill,
    tray = { ...C.tray };
  run(20, go);
  C.crash(20, 1, 'wall');
  run(60, go);
  const spilled = C.spill;
  rew(1.6);
  ok(spilled > 0.15 && C.spill <= clean + 0.02, `tofu goes back in the tray: ${spilled.toFixed(2)} to ${C.spill.toFixed(2)}`);
  // the crash button
  C.roam();
  C.put(0, 500, -2.1, 25);
  run(120, go);
  const btn = () => document.getElementById('rewind'),
    up = () => !!btn() && !btn().hidden;
  ok(!up(), 'no button while nothing has happened');
  C.crash(8, 1, 'wall');
  run(1);
  ok(up(), 'the button shows after a crash');
  run(150, go);
  ok(up(), 'still there after 2.5 s');
  run(45, go);
  ok(!up(), 'gone after 3 s');
  C.crash(8, 1, 'wall');
  run(2);
  const c0 = R.clock;
  btn().dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, bubbles: true }));
  run(60);
  const running = R.on && btn().classList.contains('on');
  btn().dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, bubbles: true }));
  run(1);
  ok(running && !R.on && c0 - R.clock > 1, 'holding the button rewinds, letting go drives on');
  // X on a gamepad, held
  const pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) };
  Object.defineProperty(navigator, 'getGamepads', { value: () => [pad], configurable: true });
  run(200);
  const x = v => (pad.buttons[2] = { value: v, pressed: !!v });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  x(1);
  run(2);
  ok(!R.on, 'a touch of X is only the clutch');
  await wait(500);
  run(60);
  ok(R.on, 'X held rewinds');
  x(0);
  run(2);
  ok(!R.on, 'and lets go');
  // the slide watcher's and every other state still whole
  run(120, go);
  ok([b.s, b.lat, b.psi, b.u, C.time, C.career.state.cash].every(Number.isFinite), 'nothing is NaN');
}
if (mode === 'soak') {
  // free roam as it really is: police patrols, rivals out, changing nights, travel about, rewinds at any moment
  C.police.on = true;
  C.battle.update = realBattle;
  C.career.state.nights = {};
  C.roam();
  let n = 0,
    r = 99,
    nan = 0;
  const rand = k => (r = (r * 16807) % 2147483647) % k,
    spots = [[0, 500], [1, 500], [2, 500], [3, 300, 'chuo'], [4, 300]];
  for (let round = 0; round < 60; round++) {
    if (round % 6 === 0) {
      const [di, s, road] = spots[(round / 6) % spots.length | 0];
      C.put(di, s, -2.1, 20, road);
    }
    const go = lane(-2.1, 15 + rand(30));
    for (let i = 0; i < 120 + rand(600); i++) {
      go();
      one();
    }
    clear();
    h.rew = true;
    for (let i = 0; i < 5 + rand(600); i++) one();
    n += R.on ? 1 : 0;
    h.rew = false;
    one();
    if (![b.s, b.lat, b.psi, b.u, b.nitro, C.career.state.cash].every(Number.isFinite)) nan++;
    if (C.E.traffic.some(t => t.on && !Number.isFinite(t.s + t.lat + t.v))) nan++;
    if (C.mode !== 'roam') C.roam();
  }
  ok(n > 30 && !nan, `free roam soak: ${n} rewinds of 60 tries, ${nan} broken numbers`);
}
if (mode === 'counts') {
  const N = await import('./js/nightly.js'),
    state = C.career.state,
    run = (n, f) => {
      for (let i = 0; i < n; i++) {
        f?.();
        one();
      }
    },
    go = lane(-2.1, 30),
    back = sec => {
      clear();
      h.rew = true;
      run(Math.round(sec * 60));
      h.rew = false;
      run(1);
    },
    deal = tasks => (state.nightly = { day: N.today(), list: tasks });
  C.police.on = false;
  C.roam();
  // near misses: one task not met, one met by a single miss
  deal([
    { k: 'near', c: 1, t: 6 },
    { k: 'near', c: 1, t: 1 },
    { k: 'clean', c: 1, t: 90 },
  ]);
  C.put(0, 500, -2.1, 25);
  run(120, go);
  const [six, single, clean] = state.nightly.list,
    cash = state.cash,
    fans = state.fans,
    km = state.stats.km,
    at = clean.n || 0;
  let paid = 0;
  for (let i = 0; i < 10; i++) {
    run(30, go);
    C.skill = null;
    C.feat('Near miss', 100, true);
    paid ||= state.cash - cash;
    run(20, go);
    back(1);
  }
  ok(!six.n && !C.skill?.near, `ten near misses, each rewound: the task has ${six.n || 0}`);
  ok(single.done === 1 && paid > 0 && state.cash - cash === paid && state.fans > fans, `a task met in rewound seconds stays met, paid once: +${state.cash - cash}, first pay ${paid}`);
  run(30, go);
  C.feat('Near miss', 100, true);
  run(2, go);
  ok(six.n === 1, `then one kept: the task has ${six.n}`);
  C.skill = null;
  // distance driven and taken back
  const k0 = state.stats.km,
    c0 = clean.n || 0,
    row = () => state.book?.kagero?.km || 0,
    b0 = row();
  run(1, go);
  run(240, go);
  const gained = state.stats.km - k0;
  back(4);
  ok(gained > 0.08 && state.stats.km - k0 < 0.01 && (clean.n || 0) - c0 < 0.01 && row() - b0 < 0.01, `${gained.toFixed(3)} km driven and rewound: stats +${(state.stats.km - k0).toFixed(3)}, clean drive +${((clean.n || 0) - c0).toFixed(3)}, car book +${(row() - b0).toFixed(3)}`);
  // the crowd
  const ev = EVENTS.find(e => e.type === 'drift' && !e.lead && (C.crowd.begin(e), C.crowd.praise));
  C.crowd.leave();
  C.start(ev.id);
  clear();
  while (C.mode === 'grid') one();
  run(90, go);
  const f0 = state.fans;
  let first = 0;
  for (let i = 0; i < 3; i++) {
    run(20, go);
    Object.assign(C.crowd.praise, { heat: 1.4, quiet: 1 });
    run(1, go);
    first ||= state.fans - f0;
    back(0.8);
  }
  ok(first > 0 && state.fans === f0 && C.crowd.praise.won === 0, `crowd at ${ev.id} paid ${first} fans three times over, rewound each: +${state.fans - f0}`);
  // an event's first medal from a rewound run: no time yet, and the next clean run sets one
  const race = EVENTS.find(e => e.type === 'race').id;
  delete state.done[race];
  const r1 = C.career.finish(race, { place: 1, time: 50, won: true, rewound: true });
  C.career.replace(JSON.parse(JSON.stringify(state)));
  const d = () => C.career.state.done[race];
  ok(r1.medal === 'gold' && d().best === 0, `rewound first medal, saved and loaded: ${d().medal}, best ${d().best}`);
  C.career.finish(race, { place: 1, time: 55, won: true });
  ok(d().best === 55, 'the next clean run sets a best: ' + d().best);
}
if (mode === 'shots') {
  C.police.on = false;
  C.battle.update = realBattle;
  const shot = async name => {
    D.frame(0.016, true);
    C.E.busy = () => false;
    D.menu().hud(C.hud());
    R.placed = 0;
    R.ui();
    await new Promise(r => setTimeout(r, 300));
    D.frame(0.016, true);
    await window.photo(name);
    // nothing the button lies over, or that lies over it
    const a = document.getElementById('rewind').getBoundingClientRect(),
      under = [...document.querySelectorAll('.cm-hud > *:not([hidden]), .gps-card:not([hidden]), #touch button, #dash, .hud-map, .hud-nitro')]
        .filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed')
        .filter(e => {
          const r = e.getBoundingClientRect();
          return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden' && a.left < r.right - 1 && a.right > r.left + 1 && a.top < r.bottom - 1 && a.bottom > r.top + 1;
        })
        .map(e => e.className || e.id || e.dataset.hold);
    ok(!under.length && a.left >= 0 && a.right <= innerWidth && a.height >= 44, `${name} at ${innerWidth}x${innerHeight}: button ${Math.round(a.width)}x${Math.round(a.height)} at ${Math.round(a.left)},${Math.round(a.top)}, over ${under.join(' ') || 'nothing'}`);
  };
  D.cutTo('chase');
  // the tool hides the pedals and the deck: here they are wanted, to see that nothing lies over another
  for (const e of document.querySelectorAll('style')) if (e.textContent.startsWith('#deck,#title')) e.textContent = '#title,#toast{display:none!important}';
  document.body.classList.add('driving', 'camp');
  const go = lane(-2.1, 27);
  C.roam();
  C.put(3, N.ROAD.chuo.cross[0].s + 30, -2.1, 14, 'chuo');
  for (let i = 0; i < 300; i++) {
    lane(-2.1, 14)();
    one();
    D.pose(dt);
  }
  clear();
  C.crash(9, 1, 'wall');
  one();
  D.pose(dt);
  await shot('button');
  h.rew = true;
  for (let i = 0; i < 100; i++) {
    one();
    D.pose(dt);
  }
  await shot('rewinding');
  h.rew = false;
  one();
  C.start('tofu1');
  while (C.mode === 'grid') one();
  for (let i = 0; i < 360; i++) {
    go();
    one();
    D.pose(dt);
  }
  clear();
  h.rew = true;
  for (let i = 0; i < 60; i++) {
    one();
    D.pose(dt);
  }
  await shot('event');
  h.rew = false;
  one();
}
out.push(bad ? `${bad} FAILED` : 'all passed');
return out.join('\n');
