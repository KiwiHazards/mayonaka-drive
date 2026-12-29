// node tools/page.mjs OUT page/zones.js PART=drive [ONLY=zs-] [CARS=kagero,suisei,gekko] [RUNS=3] [TRAFFIC=1] [TUNE={}]
// Speed and drift zones (js/zones.js) in the game. drive: an automatic driver goes through every zone in stock cars of class C, B
// and S, and says what it reached against the stars. rules: the ways that must not count. shots: stills of the gates.
window.D_ = D;
const Z = await import('./js/zones.js'),
  N = await import('./js/net.js'),
  P = await import('./js/passroad.js');
const part = 'PART',
  only = 'ONLY'.replace(/^ONL.$/, ''),
  ids = 'CARS'.replace(/^CAR.$/, 'kagero,suisei,gekko').split(','),
  runs = +'RUNS'.replace(/^RUN.$/, '1'),
  busy = +'TRAFFIC'.replace(/^TRAFFI.$/, '1');
const out = [];
let bad = 0;
const ok = (v, t) => {
  if (!v) bad++;
  out.push((v ? 'ok   ' : 'FAIL ') + t);
};
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
for (const id of ids) if (!C.career.owns(id)) C.career.addCar(id);
C.enterMode();
S.run = true;
const pops = [];
C.E.pop = t => pops.push(t);
const b = C.body,
  wrap = a => Math.atan2(Math.sin(a), Math.cos(a)),
  clamp = (v, a, c) => Math.max(a, Math.min(c, v));
const police = C.police.step.bind(C.police);
C.police.step = () => {};
C.legend.step = () => {}; // the engine to be followed would keep the player busy
let got = null,
  earned = 0; // what zones have paid
const settle = C.career.zone.bind(C.career);
C.career.zone = (id, v) => {
  got = { id, v };
  const r = settle(id, v);
  earned += (r?.cash || 0) + (r?.bonus || 0);
  return r;
};
const run = dt => {
  S.t += dt;
  C.update(dt);
};
const car = id => {
  C.career.state.current = id;
  C.fit();
};
/** Put the car `back` metres before the zone's start gate, facing the way it is driven */
function line(z, back, o = {}) {
  const l = Z.legs(z)[0],
    R = N.ROAD[l.road],
    d = o.wrong ? -l.d : l.d,
    s = clamp(l.from - d * back, R.from + 6, R.to - 6),
    lat = o.lat ?? -d * 2.1;
  C.roam();
  C.put(z.di, s, lat, o.v || 0, l.road);
  b.place(s, z.di === 4 ? -d * 2.3 : lat, o.v || 0, d > 0 ? 0 : Math.PI);
  C.sync(0);
  C.zones.cancel();
  if (!busy) {
    C.traffic = () => {};
    C.clearTraffic();
  }
}

// ---------------------------------------------------------------- the driver
/** tune: top (m/s it will not pass), skill (share of the tyres it dares), angle (a slide is held up to), weave */
function driver(z, tune = {}) {
  const L = Z.legs(z),
    drift = z.kind === 'drift',
    { skill = 0.9, top = drift ? 27 : 99, angle = 0.6, gain = 0.2, hold = 0.06, nitro = 1, line: cut = 1 } = tune;
  let leg = 0,
    side = 1,
    hb = 0,
    pc = 0,
    still = 0,
    back = 0;
  return () => {
    const i = C.inp;
    i.up = i.down = i.hand = i.nos = 0;
    if (leg === 0 && L[1] && b.s !== undefined && C.road === L[1].road) leg = 1;
    const l = L[leg],
      dir = l.d,
      base = dir > 0 ? 0 : Math.PI,
      path = C.path,
      half = C.half(),
      lane = z.di === 4 ? 2.3 : 2.1;
    // where to be across the road: our own side, another lane when there is something in the way
    let lat = -dir * lane;
    const cars = D.traffic()
      .filter(t => t.on && (t.road === undefined || C.E.S.di !== 3 || t.road === C.road))
      .map(t => [t.s, t.lat, t.v * (t.dir || 1) * dir, t.len || 4.5]);
    const lanes = z.di === 4 || z.di === 5 ? [-dir * lane, dir * lane] : [-dir * 2.1, -dir * 5.4, dir * 2.1, dir * 5.4];
    let best = 1e9;
    for (const q of lanes) {
      let c = Math.abs(q - b.lat) * 0.25 + (q * dir > 0 ? 1.5 : 0) + Math.abs(q + dir * lane) * 0.15;
      for (const [s, la, v, len] of cars) {
        const gap = (s - b.s) * dir - (len + b.length) / 2,
          cl = b.speed - v;
        if (gap < -8 || Math.abs(la - q) > 2.3) continue;
        const t = gap / Math.max(cl, 0.5);
        if (gap < 6) c += 10;
        else if (cl > 0 && t < 5) c += (5 - t) * 5;
      }
      if (c < best) ((best = c), (lat = q));
    }
    // how fast: what the bends ahead allow, and whatever stands in the way
    const a = b.spec.grip * 9.81 * skill,
      stop = b.spec.brake * 9.81 * 0.6 * skill;
    let v = top;
    for (let m = 0; m < 260; m += 6) {
      const k = Math.abs(path.curve(b.s + dir * m));
      if (k > 1e-4) v = Math.min(v, Math.sqrt(a / k + 2 * stop * Math.max(0, m - 8)));
    }
    for (const [s, la, ov, len] of cars) {
      const gap = (s - b.s) * dir - (len + b.length) / 2;
      if (gap > -1 && gap < 30 + b.speed && Math.abs(la - b.lat) < 2 && Math.abs(la - lat) < 2)
        v = Math.min(v, Math.max(3, ov + (gap - 4) * 0.8));
    }
    // the corner of a zone that turns: slow down, turn round it
    const turning = L[1] && leg === 0;
    if (turning) {
      const to = (l.to - b.s) * dir;
      v = Math.min(v, Math.sqrt(12 * 12 + 2 * stop * Math.max(0, to - 16)));
    }
    const look = drift ? 10 + b.speed * 0.4 : 6 + b.speed * 0.42,
      s = b.s + dir * look,
      k = path.curve(b.s + dir * look * 0.7);
    if (!drift && z.di === 4) lat = clamp(lat + clamp(k * 60, -1, 1) * 2 * cut, -half + 1.3, half - 1.3);
    let aim = path.pos(s, lat);
    if (turning && (l.to - b.s) * dir < 10 + b.speed * 0.4) {
      const n = L[1],
        R = N.ROAD[n.road];
      aim = R.path.pos(n.from + n.d * 16, -n.d * 2.1);
    }
    const me = path.pos(b.s, b.lat),
      h = path.at(b.s).a + b.psi,
      e = wrap(Math.atan2(aim.x - me.x, me.z - aim.z) - h);
    let st = clamp(e * 2.6 - b.r * 0.08, -1, 1),
      gas = b.speed < v ? clamp((v - b.speed) * 0.5, 0.2, 1) : 0,
      brake = b.speed > v + 1 && b.u > 1 ? clamp((b.speed - v) * 0.4, 0.2, 1) : 0;
    const tight = Math.abs(path.curve(b.s + dir * (4 + b.speed * 0.5))) > 1 / 60 || (turning && Math.abs(e) > 0.35);
    if (!drift) i.nos = nitro && v > b.speed + 8 && Math.abs(b.beta) < 0.08 ? 1 : 0;
    else if (tight) {
      // a hairpin or a corner: round it on the handbrake
      i.hand = b.speed > 8 && Math.abs(b.beta) < angle * 0.8 && Math.abs(st) > 0.3 ? 1 : 0;
      if (b.speed < v && Math.abs(b.beta) > 0.15) gas = 0.85;
      side = Math.sign(st) || side;
    } else if (b.speed > 13) {
      // one side and the other, the handbrake to start each slide
      const chi = wrap(b.psi + b.beta - base),
        rate = (chi - pc) * 60,
        mid = z.di === 4 ? -dir * 0.3 : -dir * 1.2;
      pc = chi;
      const p = chi + rate * 0.5 + (b.lat - mid) * dir * hold - path.curve(b.s + dir * 14) * dir * 8;
      if (p > gain) side = -1;
      if (p < -gain) side = 1;
      st = side;
      hb -= 1 / 60;
      if (b.beta * -side < 0.12 && hb < -0.6 && Math.abs(b.beta) < 0.16) hb = 0.35;
      i.hand = hb > 0 ? 1 : 0;
      gas = b.speed > v || Math.abs(b.beta) > angle ? 0.45 : 1;
      brake = b.speed > v + 6 ? 0.5 : 0;
    }
    if (still > 1.5 && v > 3 && back < -3) back = 1.2;
    if ((back -= 1 / 60) > 0) ((gas = 0), (brake = 0.8), (st = -st), (i.hand = 0));
    still = b.speed < 1 ? still + 1 / 60 : 0;
    i.steer = st;
    i.gas = gas;
    i.brake = brake;
    return i;
  };
}
/** One go through a zone: what it gave, or why not */
function go(z, tune = {}, o = {}) {
  line(z, o.back ?? 260, o);
  got = null;
  const drive = driver(z, tune),
    read = C.read;
  C.read = drive;
  let started = 0,
    dropped = 0,
    hits = 0,
    most = 0,
    t = 0;
  const crash = C.crash;
  C.crash = function (v, ...r) {
    if (v > 2.6 && started) hits++;
    return crash.call(this, v, ...r);
  };
  for (; t < 100 && !got; t += 1 / 60) {
    run(1 / 60);
    const r = C.zones.judge.run;
    if (r && r.z === z) ((started = 1), (most = Math.max(most, r.at)));
    else if (started && !got) {
      dropped = 1;
      if (o.why)
        out.push(
          JSON.stringify({ s: b.s | 0, mode: C.mode, battle: C.battle.on, busy: C.E.busy(), taxi: C.taxi.riding, legend: C.legend.busy, jump: C.jump.on }),
        );
      break;
    }
    o.each?.(t);
  }
  C.read = read;
  C.crash = crash;
  return { v: got?.id === z.id ? got.v : null, started, dropped, hits, at: most | 0, t: t | 0 };
}
const zones = Z.ZONES.filter(z => z.id.startsWith(only));

if (part === 'drive') {
  const tuned = JSON.parse(`TUNE`.replace(/^TUN.$/, '{}'));
  // each car is taken through with a few ways of driving; the best of them is what a good try in that car gives
  const ways = z =>
    z.kind === 'speed'
      ? [{ skill: 0.95 }, { skill: 0.8, nitro: 0 }]
      : [{}, { top: 22, angle: 0.5 }, { top: 33, angle: 0.75 }, { gain: 0.35, hold: 0.1 }];
  for (const z of zones) {
    const row = [],
      best = {};
    for (const id of ids) {
      car(id);
      const got = [];
      let fail = [];
      for (const w of tuned.ways || ways(z))
        for (let n = 0; n < runs; n++) {
          const r = go(z, w, tuned);
          if (r.v != null) got.push(r.v);
          else fail.push(`${r.dropped ? 'dropped' : r.started ? 'slow' : 'never started'} at ${r.at}`);
        }
      got.sort((a, c) => c - a);
      best[id] = got[0] || 0;
      row.push(
        `${id} ${got.length ? `${got[0]} ${'*'.repeat(Z.starsOf(z, got[0]))} (middle ${got[got.length >> 1]}, ${got.length} of ${got.length + fail.length})` : 'none ' + fail[0]}`,
      );
    }
    out.push(`${z.id.padEnd(12)} stars ${z.stars.join('/')}  ${row.join('  ')}`);
    // on a clear road the stars must be there for the car they were measured with
    if (!busy && !tuned.ways && ids.length === 3) {
      const n = id => Z.starsOf(z, best[id]);
      if (z.kind === 'speed') ok(n('kagero') >= 1 && n('suisei') >= 2 && n('gekko') >= 3, `${z.id}: a star for C, two for B, three for S`);
      else ok(n('kagero') >= 2 && Math.max(n('kagero'), n('suisei'), n('gekko')) >= 3, `${z.id}: two stars for C, three can be had`);
    }
  }
}
if (part === 'rules') {
  car('kagero');
  const bay = Z.BY_ID['zs-bay'],
    pay = () => earned;
  const never = (z, t, label) => ok(!t.ran, `${label}`);
  /** Drive z by its driver until `until` metres in, then do `what`, then carry on; says what was counted */
  function upTo(z, until, what, extra = {}) {
    let done = false;
    const r = go(z, { skill: 0.9 }, {
      ...extra,
      each: () => {
        const q = C.zones.judge.run;
        if (!done && q && q.at > until) ((done = true), what());
      },
    });
    return { ...r, done };
  }
  // both ways: against the arrow, over the whole stretch, nothing runs; on each side of the road
  for (const z of zones) {
    const L = Z.legs(z);
    for (const [name, side] of [
      ['its own lane', 1],
      ['the other lane', -1],
    ]) {
      let ran = 0;
      got = null;
      for (const l of L) {
        const R = N.ROAD[l.road],
          d = -l.d,
          from = clamp(l.to + l.d * 40, R.from + 6, R.to - 6),
          end = clamp(l.from - l.d * 25, R.from + 2, R.to - 2);
        C.roam();
        C.put(z.di, from, -d * 2.1, 0, l.road);
        C.traffic = () => {};
        C.clearTraffic();
        for (let k = 0; k < 4000; k++) {
          const s = from + d * k * 0.6;
          if ((end - s) * d < 0) break;
          // carried along by hand, heading the wrong way for this zone
          b.place(s, side * -d * (z.di === 4 ? 2.3 : 2.1), 30, d > 0 ? 0 : Math.PI);
          S.t += 1 / 60;
          C.zones.step(1 / 60);
          if (C.zones.judge.run?.z === z) ran = 1;
        }
      }
      ok(!ran && got?.id !== z.id, `${z.id}: the wrong way, ${name}, counts nothing`);
      delete C.traffic;
    }
  }
  delete C.traffic;
  // in reverse gear through the gate, facing back
  {
    line(bay, 0);
    b.place(1032, -2.1, 0, Math.PI);
    C.sync(0);
    let ran = 0;
    for (let k = 0; k < 360; k++) {
      C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 1, hand: 0, nos: 0 });
      run(1 / 60);
      if (C.zones.judge.run) ran = 1;
    }
    delete C.read;
    ok(!ran && b.s > 1042, `reversing through the gate counts nothing (backed to ${b.s | 0})`);
  }
  C.career.state.zones = undefined;
  delete C.career.state.zones;
  let cash = pay();
  // the things that end a try, each in the middle of one that would have counted
  const stops = [
    ['a police chase', () => (C.police.state = 'chase'), () => (C.police.state = 'calm')],
    ['a police warning', () => (C.police.state = 'warn'), () => (C.police.state = 'calm')],
    ['a menu', () => ((C.E.was = C.E.busy), (C.E.busy = () => true), C.update(0)), () => (C.E.busy = C.E.was)],
    ['a highway battle', () => (C.battle.was = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(C.battle), 'on'), Object.defineProperty(C.battle, 'on', { value: true, configurable: true })), () => delete C.battle.on],
    ['a jump into traffic', () => (C.jump.fake = Object.defineProperty(C.jump, 'on', { get: () => true, configurable: true })), () => delete C.jump.on],
    ['the car put somewhere else', () => C.put(2, b.s + 100, -2.1, 40), () => {}],
    ['recover', () => C.recover(), () => {}],
  ];
  for (const [label, on, off] of stops) {
    let undone = false,
      after = null;
    const r = upTo(bay, 250, () => {
      on();
      after = C.zones.judge.run;
      // some of these are seen at the next step
      run(1 / 60);
      after = C.zones.judge.run;
      off();
      undone = true;
    });
    ok(r.done && undone && !after && r.v == null && pay() === cash && !C.career.state.zones, `${label} ends the try: nothing counted or paid`);
    off();
    delete C.read;
  }
  // a rewind inside it: the try is gone, and driving on gives nothing
  {
    let held = 0;
    const r = go(bay, { skill: 0.9 }, {
      each: () => {
        const q = C.zones.judge.run;
        if (!held && q && q.at > 250) held = 1;
        if (held && held < 40) ((D.held.rew = true), held++);
        else D.held.rew = false;
      },
    });
    for (let k = 0; k < 40; k++) ((D.held.rew = true), run(1 / 60));
    D.held.rew = false;
    C.read = () => Object.assign(C.inp, { steer: 0, gas: 1, brake: 0, hand: 0, nos: 0 });
    for (let k = 0; k < 120; k++) run(1 / 60);
    delete C.read;
    ok(held > 0 && r.v == null && pay() === cash && !C.career.state.zones, `a rewind inside it ends the try (back to s ${b.s | 0})`);
  }
  // no try at all in an event, and no gates
  {
    C.career.state.fans = 1e7;
    C.start('drift1');
    let ran = 0,
      seen = 0;
    for (let k = 0; k < 400; k++) {
      run(1 / 60);
      if (C.zones.group?.visible) seen = 1;
    }
    const z = Z.BY_ID['zd-roppongi'];
    for (let s = z.s0 - 20; s < z.s0 + 40; s += 0.6) {
      b.place(s, -2.1, 30, 0);
      C.zones.slid(5);
      C.zones.step(1 / 60);
      if (C.zones.judge.run) ran = 1;
    }
    ok(C.mode !== 'roam' && !ran && !seen, 'in an event: no gates, no try');
    C.roam();
  }
  // and counted once, when it may: paid once, saved, never lowered
  C.traffic = () => {};
  C.clearTraffic();
  {
    delete C.career.state.zones;
    cash = pay();
    pops.length = 0;
    const r = go(bay, { skill: 0.95 }, { why: 1 });
    if (r.v == null) out.push(JSON.stringify({ r, mode: C.mode, idle: C.idle, legend: C.legend.busy, law: C.police.state, door: C.ramps.on }));
    const n = Z.starsOf(bay, r.v);
    const paid = Z.PAY.slice(0, n).reduce((a, c) => a + c, 0);
    ok(r.v > 0 && n >= 1 && pay() - cash === paid && C.career.state.zones['zs-bay'] === r.v, `driven through: ${r.v} km/h, ${n} stars, paid ${pay() - cash}`);
    ok(pops.some(t => t.startsWith('Shiokaze straight: +')), 'the pay is said');
    cash = pay();
    const again = go(bay, { skill: 0.8, nitro: 0 }, {});
    ok(again.v > 0 && again.v <= r.v && pay() === cash && C.career.state.zones['zs-bay'] === r.v, `a slower go (${again.v}) pays nothing and lowers nothing`);
    const back = new C.career.constructor(JSON.stringify(C.career.state));
    ok(back.state.zones?.['zs-bay'] === r.v, 'the save keeps it');
  }
  // a push of Slide boost: driven, not kept
  {
    delete C.career.state.zones;
    cash = pay();
    const r = go(bay, { skill: 0.9 }, { each: () => C.zones.judge.run && (C.slideboost.left = 0.5) });
    C.slideboost.left = 0;
    ok(r.started && !C.career.state.zones && pay() === cash, 'with a push of Slide boost the best is not kept');
  }
  delete C.traffic;
  // how much it draws: the same view with the gates and without
  {
    line(bay, 30);
    run(1 / 60);
    const calls = () => {
      D.pipe.r.info.autoReset = false;
      D.pipe.r.info.reset();
      D.frame(0.016, false);
      D.pipe.r.info.reset();
      D.frame(0.016, false);
      const c = D.pipe.r.info.render.calls;
      D.pipe.r.info.autoReset = true;
      return c;
    };
    const g = C.zones.group,
      with_ = calls();
    g.visible = false;
    const without = calls();
    g.visible = true;
    ok(g.children.length === 2 && with_ - without <= 6, `gates: ${g.children.length} meshes, ${with_ - without} draw calls a frame`);
    C.leaveMode();
    ok(!g.visible && !C.zones.judge.run, 'back in casual mode there are no gates');
  }
}
if (part === 'shots') {
  const size = 'SIZE'.replace(/^SIZ.$/, 'desk');
  for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title')) s.remove();
  document.body.classList.add('driving');
  car('kagero');
  const hud = () => {
    D.menu()?.hud(C.hud());
  };
  if (!D.menu()) await D.startCampaign();
  D.menu()?.close();
  C.police.step = () => {};
  const want = 'PICS'.replace(/^PIC.$/, 'zs-roppongi:-28,zd-roppongi:-28,zs-shinjuku:-30,zs-bay:-30,zs-moat:-28,zd-corner:-28,zd-showa:-30,zs-pass:-28,zd-moon:-24,zd-hoshimi:-18').split(',');
  let k = 0;
  for (const item of want) {
    const [id, at, end] = item.split(':'),
      z = Z.BY_ID[id],
      L = Z.legs(z),
      l = end ? L[L.length - 1] : L[0],
      s = (end ? l.to : l.from) + l.d * +at,
      d = l.d;
    C.roam();
    C.put(z.di, s, -d * 2.1, 14, l.road);
    b.place(C.body.s, z.di === 4 ? -d * 2.3 : -d * 2.1, 14, d > 0 ? 0 : Math.PI);
    C.sync(0);
    for (let i = 0; i < 3; i++) run(1 / 60);
    D.pose(1 / 60);
    D.rig.snap = true;
    D.pose(1 / 60);
    hud();
    D.frame(0.016, true);
    await photo(`${size}-${k++}-${id}${end ? '-end' : ''}`);
  }
  // the line on the screen: inside a speed zone, inside a drift zone, and the result
  for (const [id, until] of [
    ['zs-bay', 330],
    ['zd-roppongi', 200],
    ['zs-bay', 0],
  ]) {
    const z = Z.BY_ID[id];
    let shot = false;
    const show = async () => {
      D.pose(1 / 60);
      hud();
      D.frame(0.016, true);
      await photo(`${size}-hud-${id}${until ? '' : '-result'}`);
    };
    line(z, 200);
    got = null;
    const read = C.read;
    C.read = driver(z, { skill: 0.95 });
    for (let t = 0; t < 60; t += 1 / 60) {
      run(1 / 60);
      D.pose(1 / 60);
      const q = C.zones.judge.run;
      if (until ? q && q.at > until : got) {
        shot = true;
        break;
      }
    }
    C.read = read;
    if (shot) await show();
    else out.push('no picture of ' + id);
  }
  // Records and the map
  if (size !== 'none') {
    D.menu().open('records');
    await photo(`${size}-records`);
    D.menu().close();
    D.menu().open('map');
    await photo(`${size}-map`);
    const row = document.querySelector('[data-k="ev-zd-roppongi"]');
    ok(!!row && !!document.querySelector('[data-pin="zs-pass"]') && document.querySelectorAll('.cm-pin.zone').length === 16, 'the map has all sixteen');
    row?.click();
    D.menu().render?.();
    await photo(`${size}-map-zone`);
    D.menu().close();
    const kept = C.career.state.zones;
    delete C.career.state.zones;
    D.menu().open('map');
    ok(!document.querySelector('.cm-pin.zone'), 'and none before the first is driven');
    D.menu().close();
    C.career.state.zones = kept;
  }
}
return out.join('\n') + `\n${bad} failed`;
