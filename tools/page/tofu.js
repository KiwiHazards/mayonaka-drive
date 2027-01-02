// PORT=8123 node tools/page.mjs OUT page/tofu.js IDS=all DRIVERS=all CAR=auto HZ=60 : every tofu run driven with on/off keys by five kinds of driver,
// through traffic. Prints time against gold, silver and bronze, final and peak spill (not capped, so 1.30 is a third past full), when it would have
// failed, the medal, what spilled the water (cornering, braking, accelerating, hits) and how hard the drive was in g.
// IDS=moves tries single kinds of handling instead. TRAFFIC 0 to 1 replaces the event's own.
// IDS and DRIVERS take comma lists, CAR one car id (auto: what a player would plausibly own by then), HZ the step rate.
const { profile } = await import('./js/drive.js'),
  { EVENTS } = await import('./js/career.js'),
  N = await import('./js/net.js'),
  { router } = await import('./tools/router.js');
const src = PILOT;
eval(src);
const OWN = {
  tofu1: ['tsubame', 'momo'],
  tofu2: ['tsubame', 'kagero'],
  city2: ['tsubame', 'kagero'],
  tofu3: ['kagero', 'suisei'],
  city5: ['suisei', 'raiden'],
  last5: ['kagero', 'raiden'],
  tama2: ['kagero', 'suisei'],
  storm1: ['kagero', 'suisei'],
};
// skill and line: the speed the driver aims for. tick: how often the hands move. dead: how far off before a key goes down.
// tap: steers by tapping rather than holding. late: m/s over its speed before braking. top: speed on a city street.
const WHO = {
  careful: { skill: 0.72, line: 1.05, tick: 0.07, dead: 0.12, tap: true, late: 1.5, top: 24 },
  average: { skill: 0.88, line: 0.85, tick: 0.11, dead: 0.22, late: 2, top: 28 },
  fast: { skill: 1.0, line: 0.62, tick: 0.08, dead: 0.2, late: 2, top: 34 },
  sloppy: { skill: 0.95, line: 0.62, tick: 0.2, dead: 0.12, late: 4, top: 31, wobble: 0.45 },
  reckless: { skill: 1.15, line: 0.62, tick: 0.15, dead: 0.15, late: 5, top: 40, wobble: 0.3, blind: true, hand: true },
};
D.shot({ d: 0, s: 478 });
D.enter(3, 'chuo');
C.career.state.cash = 1e9;
C.career.state.fans = 1e6;
C.career.pickStarter('tsubame');
for (const id of ['momo', 'kagero', 'suisei', 'raiden']) C.career.addCar(id);
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.E.showResults = () => {};
C.save = () => {};
// a word nobody replaced is still in capitals
const arg = (v, d) => (/^[A-Z]+$/.test(v) ? d : v),
  want = (list, all) => (list === 'all' ? all : list.split(',')),
  b = C.body,
  out = [],
  baseRead = C.read,
  dt = 1 / arg('HZ', 60),
  traffic = +arg('TRAFFIC', -1);
const crash = C.crash,
  end = C.end;
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** A driver for a road of the big map, where the router knows no way: keeps its lane, slows for bends, waits behind others */
function country(d, eyes) {
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)),
    clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  let side = -1;
  C.read = () => {
    const dir = C.ev?.dir || 1,
      at = q => C.path.curve(clamp(b.s + dir * q, 1, C.path.len - 1)),
      e = wrap(b.psi - (dir > 0 ? 0 : Math.PI));
    let v = d.top * 1.25;
    for (let q = 0; q < 130; q += 5) v = Math.min(v, Math.sqrt((5.4 * d.skill) / Math.max(1e-4, Math.abs(at(q))) + 2 * 3.4 * d.skill * q));
    // over to the other side past a slow car when nobody comes, and back when it is behind
    const T = eyes.traffic().filter(t => t.on && t.dir === dir),
      gap = t => (t.s - b.s) * dir - (t.len + b.length) / 2,
      come = eyes.traffic().some(t => t.on && t.dir !== dir && gap(t) > -6 && gap(t) < 230);
    if (side < 0 && !come && T.some(t => gap(t) > 0 && gap(t) < 45 && Math.abs(t.v) < v - 2)) side = 1;
    else if (side > 0 && !T.some(t => gap(t) > -16 && gap(t) < 34)) side = -1;
    const lat = side * dir * 2.1;
    for (const t of eyes.traffic()) if (t.on && gap(t) > -2 && gap(t) < 60 && Math.abs(t.lat - b.lat) < 2.2) v = Math.min(v, Math.max(0, t.v * dir + (gap(t) - 8) * 0.5));
    return Object.assign(C.inp, {
      steer: clamp((clamp((lat - b.lat) * dir * 0.09, -0.13, 0.13) - e) * clamp(60 / Math.max(b.speed, 10), 1.4, 4) + at(b.speed * 0.25) * dir * (18 + b.speed * 0.9), -1, 1),
      gas: b.speed < v ? 1 : 0,
      brake: b.speed > v + d.late ? 1 : 0,
      hand: 0,
      nos: 0,
    });
  };
  return { tick() {}, trip: () => true };
}

/** IDS=moves: what each kind of handling does to a full tray, on the expressway with nobody about */
function moves() {
  C.career.state.current = 'tsubame';
  C.roam();
  C.start('tofu1');
  step(4);
  C.ev = { ...C.ev, traffic: 0 };
  const row = (name, v, secs, keys, on) => {
    C.put(1, 500, -2.1, v);
    C.clearTraffic();
    C.spill = 0;
    C.tray = { x: 0, y: 0, hit: 0, add: 0, pouring: 0 };
    let t = 0,
      full = null,
      half = null,
      high = 0;
    while (t < secs) {
      t += dt;
      // never let it end the run, and keep clear of the walls unless the move is about them
      Object.assign(D.held, { left: false, right: false, gas: false, brake: false, hand: false }, keys(t));
      if (Math.abs(b.lat) > 3) b.lat = 0;
      if (v > 10 && b.speed < 6 && !D.held.brake) b.place(b.s, -2.1, v);
      C.mode = 'run';
      C.time = 1;
      C.gone = 0;
      on?.(t);
      C.update(dt);
      high = Math.max(high, C.spill);
      if (C.spill > 0.5 && half == null) half = t;
      if (C.spill > 0.98 && full == null) full = t;
      if (C.spill > 0.98) break;
    }
    out.push(`${name.padEnd(34)} spill ${high.toFixed(2)} after ${t.toFixed(1)} s${half ? ', half at ' + half.toFixed(1) : ''}${full ? ', full at ' + full.toFixed(1) : ''}`);
  };
  const every = (gap, f) => {
    let next = 0.5;
    return t => t >= next && ((next += gap), f());
  };
  row('taps left and right, 0.1 s each', 30, 10, t => ({ gas: true, left: t % 0.6 < 0.1, right: t % 0.6 > 0.3 && t % 0.6 < 0.4 }));
  row('weaving, full lock 0.35 s a side', 30, 10, t => ({ gas: true, left: t % 0.7 < 0.35, right: t % 0.7 >= 0.35 }));
  row('one corner held 2 s', 30, 2, () => ({ gas: true, left: true }));
  row('full lock held 15 s', 30, 15, () => ({ gas: true, left: true }));
  row('flat out to a full stop', 55, 5, () => ({ brake: C.body.u > 3 }));
  row('stop and go, five times', 30, 20, t => ({ gas: t % 4 < 2.5, brake: t % 4 >= 2.5 && C.body.u > 3 }));
  row('handbrake and lock, four turns', 28, 12, t => ({ gas: true, left: t % 3 < 1.4, hand: t % 3 < 0.9 }), every(3, () => b.place(b.s, -2.1, 28)));
  row('wall ground along, 1 m/s knocks', 30, 10, () => ({ gas: true }), every(0.05, () => C.crash(1, 1, 'wall')));
  row('one hit at 4 m/s', 30, 1, () => ({ gas: true }), every(9, () => C.crash(4, 1, 'car')));
  row('one hit at 25 m/s', 30, 1, () => ({ gas: true }), every(9, () => C.crash(25, 1, 'car')));
  row('a 6 m/s hit every 2 s', 30, 30, () => ({ gas: true }), every(2, () => C.crash(6, 1, 'car')));
  Object.assign(D.held, { left: false, right: false, gas: false, brake: false, hand: false });
}
if (arg('IDS', 'all') === 'moves') {
  moves();
  return out.join('\n');
}

for (const id of want(arg('IDS', 'all'), Object.keys(OWN))) {
  const e = EVENTS.find(x => x.id === id);
  for (const car of arg('CAR', 'auto') === 'auto' ? OWN[id] : [arg('CAR', '')])
    for (const name of want(arg('DRIVERS', 'all'), Object.keys(WHO))) {
      const d = WHO[name];
      seed = 7 + Object.keys(OWN).indexOf(id) * 31;
      C.career.state.current = car;
      C.read = baseRead;
      C.roam();
      let virt = 0,
        peak = 0,
        failAt = null,
        done = null,
        hitAdd = 0,
        sinceHit = 9,
        hits = 0,
        bumps = 0,
        over = 0,
        steps = 0,
        clock = 0,
        key = 0,
        acc = 0,
        stuck = 0,
        recovered = 0,
        nan = false,
        t = 0;
      const from = { corner: 0, brake: 0, accel: 0, hit: 0 },
        gs = [];
      C.crash = (v, side, what, z) => {
        const x = C.spill;
        crash.call(C, v, side, what, z);
        hitAdd += C.spill - x;
        sinceHit = 0;
        if (v > 2.6) hits++;
        else bumps++;
      };
      C.end = (won, why) => {
        if (why === 'You spilled the tofu' || C.mode !== 'run') return;
        done = { won, why, time: C.time, par: C.par };
        end.call(C, won, why);
      };
      /** what the driver's two hands do with what it wants */
      const keys = i => {
        if ((clock -= dt) <= 0) {
          clock += d.tick;
          let st = i.steer + (d.wobble ? (Math.random() - 0.5) * d.wobble : 0);
          const a = Math.abs(st);
          if (a < d.dead) key = acc = 0;
          else if (d.tap) {
            acc += Math.min(1, a * 1.3);
            key = acc >= 1 ? ((acc -= 1), Math.sign(st)) : 0;
          } else key = Math.sign(st);
        }
        i.steer = key;
        i.gas = i.gas > 0.3 ? 1 : 0;
        i.brake = i.brake > 0.3 ? 1 : 0;
        return i;
      };
      C.start(id);
      if (traffic >= 0) C.ev = { ...C.ev, traffic };
      C._pf = null;
      let auto = null;
      if (e.road) {
        const eyes = d.blind ? { traffic: () => [], held: D.held } : D;
        auto = N.ROAD[e.road].far ? country(d, eyes) : router(eyes, C, S, N, d.top, false);
        const read = C.read;
        C.read = () => {
          const i = keys(read());
          if (d.hand && Math.abs(b.beta) < 0.5 && b.speed > 9 && N.crossAt(C.road, b.s, 16) && key) i.hand = 1;
          return i;
        };
      }
      window.D_ = d.blind ? { traffic: () => [], held: D.held } : D;
      const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: d.skill, line: d.line, wet: e.rain ? 1 : 0 });
      let started = false;
      while (!done && t < 420) {
        S.t += dt;
        t += dt;
        S.rain += ((S.wantRain ? 1 : 0) - S.rain) * 0.9 * dt;
        if (auto) {
          auto.tick();
          if (C.mode === 'run' && !started) started = auto.trip(e.to);
        } else {
          window.pilot(C, S, { prof });
          const read = C.read;
          C.read = () => {
            const i = read();
            if (i.gas && b.speed > C._pf[Math.floor(C.G(S.di, b.s) / 5) % C._pf.length] + d.late) i.gas = 0;
            keys(i);
            i.brake = b.speed > C._pf[Math.floor(C.G(S.di, b.s) / 5) % C._pf.length] + d.late && b.u > 3 ? 1 : i.brake;
            if (d.hand && key && b.speed > 14 && Math.abs(C.curveG(C.G(S.di, b.s) + 20)) > 0.002 && Math.abs(b.beta) < 0.45) i.hand = 1;
            return i;
          };
        }
        const running = C.mode === 'run',
          base = Math.min(virt, 0.5);
        C.spill = base;
        hitAdd = 0;
        C.update(dt);
        D.pose(dt);
        if (!running) continue;
        const delta = C.spill - base,
          rule = delta - hitAdd;
        virt = Math.max(0, virt + delta);
        sinceHit += dt;
        const lat = Math.abs(b.r * b.u) / 9.81,
          lon = b.ax / 9.81,
          g = Math.hypot(lat, lon);
        gs.push(g);
        steps++;
        if (g > 0.66) over++;
        from.hit += hitAdd;
        if (rule > 0) from[sinceHit < 0.6 ? 'hit' : lat >= Math.abs(lon) ? 'corner' : lon < 0 ? 'brake' : 'accel'] += rule;
        peak = Math.max(peak, virt);
        if (virt >= 1 && failAt == null) failAt = C.time;
        if (![b.s, b.lat, b.u, virt].every(Number.isFinite)) nan = true;
        stuck = b.speed < 1 ? stuck + dt : 0;
        if (stuck > 4) {
          C.recover();
          if (auto) auto.trip(e.to);
          recovered++;
          stuck = 0;
        }
      }
      gs.sort((x, y) => x - y);
      const p = done?.par || C.par || [0, 0, 0],
        time = done?.time ?? C.time,
        finished = done && done.won && !done.why,
        spilled = failAt != null;
      let medal = !finished ? 'unfinished' : spilled ? 'SPILLED' : time <= p[0] ? 'gold' : time <= p[1] ? 'silver' : time <= p[2] ? 'bronze' : 'none';
      // a wet tray takes the top medals
      const cap = 1 - virt >= 0.9 ? 3 : 1 - virt >= 0.6 ? 2 : 1,
        rank = ['gold', 'silver', 'bronze'].indexOf(medal);
      if (rank >= 0 && 3 - rank > cap) medal = ['bronze', 'silver'][cap - 1];
      out.push(
        `${id.padEnd(6)}${car.padEnd(8)}${name.padEnd(9)}t ${time.toFixed(1)} (${p.map(x => x.toFixed(0)).join('/')}) spill ${virt.toFixed(2)} peak ${peak.toFixed(2)}${spilled ? ' fail@' + failAt.toFixed(0) + 's' : ''} ${medal.padEnd(8)} from c ${from.corner.toFixed(2)} b ${from.brake.toFixed(2)} a ${from.accel.toFixed(2)} hit ${from.hit.toFixed(2)} | hits ${hits}+${bumps} g50 ${gs[(steps * 0.5) | 0]?.toFixed(2)} g95 ${gs[(steps * 0.95) | 0]?.toFixed(2)} gmax ${gs[steps - 1]?.toFixed(1)} over.66 ${((100 * over) / steps) | 0}%${recovered ? ' rec ' + recovered : ''}${nan ? ' NAN' : ''}${done?.why ? ' ' + done.why : ''}`,
      );
      delete C.crash;
      delete C.end;
      C.read = baseRead;
      C.mode = 'done';
    }
}
return out.join('\n');
