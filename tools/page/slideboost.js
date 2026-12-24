// PORT=8123 node tools/page.mjs OUT page/slideboost.js PART=drift|laps|shots  (W, H from the environment)
// Slide boost in the game. drift: the drift events driven by the automatic drivers with it off, on, and on with the driver
// straightening up on purpose once two steps are stored: points, medal, pushes. laps: a downtown street course and the pass driven
// alone, with a push of each step given out of every bend, as if each had been slid: seconds saved. shots: the smoke from the
// chase camera, dry and in rain.
const { EVENTS } = await import('/js/career.js'),
  P = await import('/js/passroad.js'),
  { passDriver } = await import('/tools/passdriver.js'),
  { profile } = await import('/js/drive.js'),
  b = C.body,
  SB = C.slideboost,
  out = [];
let seed = 7;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
D.enter(3, 'chuo');
C.career.state.cash = 1e9;
C.career.state.fans = 1e6;
C.career.pickStarter('tsubame');
for (const id of ['kagero', 'suisei', 'raiden']) C.career.addCar(id);
C.career.state.nights = { off: true };
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.save = () => {};
C.battle.update = () => {};
let res = null;
C.E.showResults = (e, r) => (res = r);
const read = C.read;
let pushes, was;
const count = () => {
  if (SB.left > was + 0.3) pushes[SB.level - 1]++;
  was = SB.left;
};
const fresh = () => ((pushes = [0, 0, 0]), (was = 0), (res = null), (seed = 7), (C.read = read));

/** The loop's slalom drifter, as page/dawn.js drives it */
function slalom(top) {
  let side = 1,
    hb = 0,
    pc = 0;
  return () => {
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
}
/** The same driver, who straightens the car out once enough is stored, and takes the push */
const cashing = (drive, at) => {
  let out = 0;
  return () => {
    const i = drive();
    if (SB.charge >= at) out = 1.6;
    if ((out -= 1 / 60) > 0) {
      if (!SB.charge && !SB.left) out = 0;
      const k = C.path.curve(b.s + 8);
      Object.assign(i, { hand: 0, brake: 0, gas: 1, steer: Math.max(-1, Math.min(1, -b.psi * 2.5 - b.lat * 0.05 + k * 60)) });
    }
    return i;
  };
};

if ('PART' === 'drift') {
  const runs = [
    ['drift1', 'tsubame', () => slalom(27)],
    ['drift2', 'tsubame', () => slalom(27)],
    ['drift3', 'kagero', () => slalom(27)],
    ['drift4', 'kagero', () => slalom(24)],
    ['pass2', 'kagero', null],
  ];
  for (const [id, car, make] of runs.filter(r => 'IDS' === 'IDS' || 'IDS'.split('+').includes(r[0]))) {
    const ev = EVENTS.find(e => e.id === id),
      row = [];
    for (const [name, on, at] of [
      ['off', false, 0],
      ['on', true, 0],
      ['on, cashed at 1 step', true, 1],
      ['on, cashed at 2 steps', true, 2],
    ]) {
      C.career.state.current = car;
      C.career.state.done = {};
      SB.on = on;
      C.roam();
      fresh();
      C.start(id);
      let drive;
      if (make) drive = make();
      else {
        const a = passDriver(D, C, S, P, { skill: 0.75, slide: 0.55 });
        a.go(ev.dir || 1);
        drive = C.read;
      }
      C.read = at ? cashing(drive, at) : drive;
      let t = 0,
        hits = 0,
        score = 0;
      const crash = C.crash;
      C.crash = (v, s, w, z) => {
        if (v > 2.6) hits++;
        crash.call(C, v, s, w, z);
      };
      while (!res && t < 200) {
        step(1 / 60, {}, count);
        t += 1 / 60;
        if (C.mode === 'run') score = C.score;
      }
      C.crash = crash;
      row.push(
        `  ${name.padEnd(22)} ${String(Math.round(res?.score ?? score)).padStart(6)} points  ${(res?.medal || 'no medal').padEnd(8)} ${(+(res?.time ?? t)).toFixed(1)} s  pushes ${pushes.join('/')}  hits ${hits}${res?.rewound ? '  no best' : ''}`,
      );
    }
    out.push(`${id} ${ev.name}, ${car}, targets ${ev.target.join(' ')}`, ...row);
  }
}

if ('PART' === 'laps') {
  const { citypilot } = window;
  if (!citypilot) await new Promise(ok => document.head.append(Object.assign(document.createElement('script'), { src: '/tools/citypilot.js', onload: ok })));
  for (const car of ['tsubame', 'raiden']) {
    for (const where of ['downtown', 'pass up']) {
      const times = [],
        given = [];
      let bends = 0;
      for (let n = 0; n <= 3; n++) {
        C.career.state.current = car;
        SB.on = n > 0;
        C.roam();
        fresh();
        let bend = false,
          t = 0,
          drive;
        bends = 0;
        const exit = k => {
          if (Math.abs(k) > 1 / 60) bend = true;
          else if (bend && Math.abs(k) < 1 / 200) {
            bend = false;
            bends++;
            if (n) SB.charge = n;
          }
        };
        if (where === 'downtown') {
          C.start('street1');
          C.clearRivals();
          while (C.mode === 'grid') step(1 / 60);
          C.clearTraffic();
          const len = C.cr.T.line.length;
          while (C.mode === 'run' && t < 400) {
            C.rivals.length = 0;
            window.citypilot(C, { profile, skill: 0.9 });
            step(1 / 60, {}, () => (C.cr && exit(C.cr.T.line[Math.min(len - 1, Math.round(C.cr.u))].k), count()));
            t += 1 / 60;
          }
          times.push(C.time);
        } else {
          D.enter(4);
          C.arrive();
          C.put(4, P.PLACE.start?.[0] ?? 60, -2.2, 0);
          C.E.traffic.forEach(x => ((x.on = false), (x.o.group.visible = false)));
          const a = passDriver(D, C, S, P, { skill: 0.8 });
          a.go(1);
          const end = P.PLACE.park[1] - 60;
          while (b.s < end && t < 400) {
            step(1 / 60, {}, () => {
              C.E.traffic.forEach(x => ((x.on = false), (x.o.group.visible = false)));
              exit(C.path.curve(b.s));
              count();
            });
            t += 1 / 60;
          }
          times.push(t);
        }
        given.push(pushes[0] + pushes[1] + pushes[2]);
      }
      out.push(
        `${where.padEnd(9)} ${car.padEnd(8)} ${times[0].toFixed(2)} s without; saved with every bend at step 1, 2, 3: ${times
          .slice(1)
          .map(t => (times[0] - t).toFixed(2))
          .join(', ')} s (${bends} bend exits, pushes taken ${given.slice(1).join(', ')})`,
      );
    }
  }
}

if ('PART' === 'shots') {
  C.career.state.current = 'tsubame';
  SB.on = true;
  for (const [name, d, s, rain] of [
    ['dry', 1, 500, 0],
    ['rain', 0, 500, 1],
  ]) {
    for (const n of [0, 1, 2, 3, 'push']) {
      D.shot({ d, s, cam: 'chase', rain });
      C.roam();
      C.put(d, s, -2.1, 25);
      C.E.rain(!!rain);
      S.rain = rain;
      fresh();
      C.E.traffic.forEach(x => ((x.on = false), (x.o.group.visible = false)));
      SB.charge = n === 'push' ? 3 : n ? n - 0.0 : 0;
      SB.on = n !== 0;
      // the smoke has to age, so the effects' clock is moved on with every step
      const age = () => C.E.fx.update(1 / 60, C.E.rig.cam, S.t);
      D.frame(1 / 60, true);
      step(0.3, { left: true, hand: true, gas: true }, age);
      step(0.55, { left: true, gas: true }, age);
      if (n === 'push') {
        C.inp.hand = 0;
        for (let i = 0; i < 150 && !(SB.left > 0); i++)
          step(1 / 60, { gas: true, right: b.psi < -0.03, left: b.psi > 0.03 }, age);
        step(0.15, { gas: true }, age);
      }
      out.push(`${name} ${n}: smoke ${SB.tint}, ${Math.round(b.speed * 3.6)} km/h, angle ${Math.round(b.beta * 57.3)}`);
      await snap(`${name}-${n}`);
    }
  }
}
return out.join('\n');
