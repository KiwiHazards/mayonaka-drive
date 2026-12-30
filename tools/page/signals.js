// PORT=8123 node tools/page.mjs OUT page/signals.js [MINUTES=10] [PICTURES=1]
// Downtown traffic with indicators: every turning car signals the right side well before its turn and until it is
// through, none signals going straight on, the flashes keep 85 a minute, hazard lights come on after a hard hit (downtown
// and on the loop), and casual mode draws none of the new triangles. Then pictures of every model.
const out = [],
  bad = [],
  check = (ok, text) => (ok ? out : bad).push(`${ok ? 'ok  ' : 'FAIL'} ${text}`);
D.shot({ d: 0, s: 478 });
const casual = D.traffic().map(t => t.o.group.children[0].children[0].geometry.drawRange.count);
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
D.enter(3, 'chuo');
const { ROAD } = await import('/js/net.js'),
  traffic = D.traffic(),
  seen = new Map();
for (const t of traffic) {
  const update = t.o.update;
  t.real = update;
  t.o.update = o => {
    t.shows = o.indicator || 0;
    update(o);
  };
}
// the bodies of js/haulers.js that these cars wear at times
for (const B of C.mix?.bodies || []) {
  const update = B.o.update;
  B.o.update = o => {
    if (B.t) B.t.shows = o.indicator || 0;
    update(o);
  };
}
/** What the lamp shader is given */
const lamp = t => {
  let body = t.o.group;
  while (!body.isMesh) body = body.children[0]; // (the scooter's lies one deeper: it leans)
  body.onBeforeRender();
  return body.material.uniforms.uGlow.value[3];
};

// ---------- the drive ----------
const tally = { left: 0, right: 0, straight: 0, late: 0, wrong: 0, straightFlash: 0, unfinished: 0, waiting: 0 },
  leads = [],
  times = [],
  flashes = [];
// near the ends of roads, where cars have to turn both ways, and in the middle of the grid
const PLACES = [
  ['chuo', 640],
  ['harumi', 90],
  ['sotobori', 420],
  ['hakusan', 600],
  ['chuo', 200],
  ['kuramae', 560],
];
let now = 0;
const frames = MINUTES * 3600;
for (let i = 0; i < frames; i++) {
  if (i % Math.ceil(frames / PLACES.length) === 0) {
    const [road, s] = PLACES[Math.floor(i / Math.ceil(frames / PLACES.length))];
    C.clearTraffic();
    seen.clear();
    S.road = road;
    C.body.place(s, -5.4, 0);
  }
  S.t += 1 / 60;
  now += 1 / 60;
  C.body.u = C.body.w = 0;
  C.update(1 / 60);
  for (const t of traffic) {
    if (!t.on || !t.cs) {
      seen.delete(t);
      continue;
    }
    const c = t.cs;
    let r = seen.get(t);
    if (!r) seen.set(t, (r = { age: 0, sig: null, arc: false, h: 0, blink: [], was: 0 }));
    r.age++;
    const shows = t.shows === 2 ? 0 : t.shows;
    if (shows && !r.sig) r.sig = { at: now, lead: c.arc ? 0 : (c.cs - t.s) * t.dir - c.m.start, side: shows, fresh: r.age < 3 };
    if (!shows) r.sig = null;
    if (shows && Math.abs(t.v) < 0.3 && !c.arc) tally.waiting += 1 / 60;
    if (!c.arc && !c.m.turn && shows) tally.straightFlash++;
    if (c.arc && !r.arc) {
      // the turn begins
      r.turn = c.m.turn;
      r.h = c.m.h;
      if (!r.sig || r.sig.side !== c.m.turn) tally.wrong++;
      else if (!r.sig.fresh) {
        leads.push(r.sig.lead);
        times.push(now - r.sig.at);
        if (r.sig.lead < 35 && now - r.sig.at < 3) tally.late++;
      }
    }
    if (c.arc && shows !== c.m.turn && t.shows !== 2) tally.unfinished++;
    if (!c.arc && r.arc) {
      // the turn is over: which way did it really go
      const turned = Math.sin(c.m.h - r.h);
      if (Math.sign(turned) !== r.turn) tally.wrong++;
      tally[r.turn < 0 ? 'left' : 'right']++;
    }
    if (c.passed >= 0 && c.passed !== r.passed) {
      if (!r.turned && !c.m.turn) tally.straight++;
      r.passed = c.passed;
      r.turned = false;
    }
    if (c.arc) r.turned = true;
    // flashes: the moments the lamp comes on while signalling without a break
    const on = shows ? Math.sign(lamp(t)) : 0;
    if (on && !r.was && r.sig) {
      if (r.blink.length && r.blink.side === r.sig.at) flashes.push(now - r.blink[0]);
      r.blink = [now];
      r.blink.side = r.sig.at;
    }
    if (on && on !== shows) tally.wrong++;
    r.was = on;
    r.arc = c.arc;
  }
}
const mid = a => [...a].sort((x, y) => x - y)[a.length >> 1];
out.push(
  `${MINUTES} min: turns ${tally.left} left, ${tally.right} right, ${tally.straight} straight on; time signalling while stopped ${tally.waiting.toFixed(0)} car s`,
);
check(tally.left > 5 && tally.right > 5, 'enough turns to judge');
check(!tally.wrong, `wrong side or no signal at the start of a turn: ${tally.wrong}`);
check(!tally.straightFlash, `frames signalling while going straight on: ${tally.straightFlash}`);
check(!tally.unfinished, `frames dark during a turn: ${tally.unfinished}`);
check(
  !tally.late,
  `lead before the turn: least ${Math.min(...leads).toFixed(1)} m, middle ${mid(leads)?.toFixed(1)} m and ${mid(times)?.toFixed(1)} s; under 35 m and under 3 s: ${tally.late}`,
);
const rate = 60 / mid(flashes);
check(Math.abs(rate - 85) < 3, `flashes a minute ${rate.toFixed(1)}`);
for (const t of traffic) C.mix?.bare(t); // `real` is the update of their own bodies
const phases = new Set(
  traffic.map((t, k) => {
    let n = 0;
    for (; n < 90; n++) {
      t.real({ t: 100 + n / 100, indicator: 1 });
      if (!lamp(t)) break;
    }
    return n;
  }),
);
check(phases.size > 6, `flash phases among ${traffic.length} cars: ${phases.size}`);

// ---------- hazard lights ----------
{
  const t = traffic.find(t => t.on);
  Object.assign(t, { stun: 2, v: 0 });
  C.update(1 / 60);
  check(t.shows === 2, `downtown, hit and stopped: ${t.shows}`);
  D.enter(0);
  C.clearTraffic();
  const u = traffic[0];
  Object.assign(u, { on: true, s: 700, lat: -2.1, dir: 1, v: 0, yaw: 0, vl: 0, stun: 2, body: u.len });
  C.poseCar(u, 1 / 60);
  check(u.shows === 2, `loop, hit and stopped: ${u.shows}`);
  u.stun = 0;
  C.poseCar(u, 1 / 60);
  check(u.shows === 0, `loop, otherwise: ${u.shows}`);
}

// ---------- casual keeps its triangles ----------
const count = () => traffic.map(t => t.o.group.children[0].children[0].geometry.drawRange.count);
D.shot({ d: 0, s: 478 });
const inCampaign = count();
S.camp = false;
D.shot({ d: 0, s: 478 });
check(String(count()) === String(casual) && casual.every(Number.isFinite), `casual draws what it did before: ${casual}`);
S.camp = true;
check(
  inCampaign.every(n => n === Infinity),
  'the campaign draws the lamps too',
);

// ---------- pictures ----------
if (PICTURES) {
  const NAMES = ['taxi', 'saloon', 'van', 'truck', 'coupe', 'bus'],
    set = { ind: 0, brake: 0 };
  for (const t of traffic)
    t.o.update = o => {
      // a moment when this car's lamps are lit
      for (let n = 0; n < 8; n++) {
        t.real({ ...o, dt: 1, brake: set.brake, indicator: set.ind, t: 5 + n / 10 });
        if (!set.ind || lamp(t)) break;
      }
    };
  const lat = -5.4,
    base = { car: 'tsubame', d: 3, road: 'chuo', s: 150, lat, t: 5, kmh: 0 };
  const take = async (name, o, ind, brake) => {
    Object.assign(set, { ind, brake });
    await save(name, D.shot({ ...base, ...o }).url);
  };
  for (let ty = 0; ty < 6; ty++) {
    const n = NAMES[ty],
      long = ty === 5 || ty === 3 ? 4 : 0,
      at = ds => [[ds + long, -2.1, 1, ty]],
      // close views from a free camera: behind and to one side, and the same for the front of a car coming the other way
      back = { free: [-4.6, 2.1, 9 - long * 0.6, -2.1, 0.9, 16], fov: 44 },
      front = { free: [-4.6, 2.1, 9 - long * 0.6, -2.1, 0.9, 16], fov: 44 };
    await take(`${n}-rear-off`, { traffic: at(16), ...back }, 0, 0);
    await take(`${n}-rear-left`, { traffic: at(16), ...back }, -1, 0);
    await take(`${n}-rear-brake`, { traffic: at(16), ...back }, 0, 1);
    await take(`${n}-rear-right`, { traffic: at(16), ...back }, 1, 0);
    await take(`${n}-front-off`, { traffic: [[16 + long, -2.1, -1, ty]], ...front }, 0, 0);
    await take(`${n}-front-left`, { traffic: [[16 + long, -2.1, -1, ty]], ...front }, -1, 0);
    await take(`${n}-front-hazard`, { traffic: [[16 + long, -2.1, -1, ty]], ...front }, 2, 0);
    // forty metres ahead of the chase camera, in rain
    await take(`${n}-far-off`, { traffic: at(34), rain: 1 }, 0, 0);
    await take(`${n}-far-left`, { traffic: at(34), rain: 1 }, -1, 0);
    await take(`${n}-far-right`, { traffic: at(34), rain: 1 }, 1, 0);
    await take(`${n}-far-brake`, { traffic: at(34), rain: 1 }, 0, 1);
  }
}
return [...out, ...bad, `${bad.length} failed`].join('\n');
