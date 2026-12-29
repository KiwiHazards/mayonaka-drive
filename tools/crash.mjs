// node tools/crash.mjs [OLD_REPO_DIR] : reversing, turning round, walls and car against car, for every car that can be bought
// (CARS=id,id for some of them), in Node.
// Prints the figures (with a second folder, that build's too, as "was") and exits with 1 when a limit is broken.
import { resolve } from 'path';
import { existsSync } from 'fs';
const DT = 1 / 60,
  DEG = 180 / Math.PI,
  here = new URL('..', import.meta.url).pathname,
  load = async d => {
    const m = f => import(resolve(d, 'js', f)),
      hull = existsSync(resolve(d, 'js/crash.js')) ? await m('crash.js') : null;
    return { ...(await m('drive.js')), ...(await m('career.js')), hull, bump: hull ? null : (await m('campaign.js')).Campaign.prototype.bump };
  },
  NEW = await load(here),
  OLD = process.argv[2] ? await load(process.argv[2]) : null,
  { HULL } = NEW.hull,
  CARS = process.env.CARS ? process.env.CARS.split(',') : [...NEW.CAR_IDS, ...(await import('../js/lot.js')).LOT_IDS], // the seven and every later car (js/cars); CARS=id,id for some
  street = { curve: () => 0, half: 7.75, wet: 0, draft: 0 },
  open = { ...street, half: 1e9 },
  key = o => ({ steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, ...o }),
  f1 = x => (x === undefined || x === null ? 'never' : x.toFixed(1));
let bad = 0;
const limit = (ok, what) => {
  if (ok) return;
  bad++;
  console.log('BROKEN  ' + what);
};
const make = (B, id) => {
  const b = new B.Body(B.specOf(id, {}), HULL[id][1], HULL[id][0]);
  b.off = B === NEW ? HULL[id][2] : 0;
  return b;
};
const finite = b => ['s', 'lat', 'psi', 'u', 'w', 'r'].every(k => Number.isFinite(b[k]));
/** How far the car's worst corner is through a side wall */
const through = (b, half = 7.75) => {
  let worst = -9;
  for (const x of [-b.length / 2 + (b.off || 0), b.length / 2 + (b.off || 0)])
    for (const y of [-b.width / 2, b.width / 2]) worst = Math.max(worst, Math.abs(b.lat + x * Math.sin(b.psi) + y * Math.cos(b.psi)) - half);
  return worst;
};
/** Print a line of figures, the old build's beside them */
const show = (name, fn, id, ...a) => {
  const n = fn(NEW, id, ...a),
    o = OLD?.CAR_STATS[id] && fn(OLD, id, ...a),
    txt = x => x.map(v => (typeof v === 'number' ? f1(v) : (v ?? 'never'))).join(' ');
  console.log(id.padEnd(8), name.padEnd(24), txt(n), o ? `   was ${txt(o)}` : '');
  return n;
};

// ---------- reversing ----------
const reverse = (B, id, steer) => {
  const b = make(B, id);
  let go = null,
    at = 0,
    most = 0,
    flip = 0,
    was = false;
  for (let i = 0; i < 300; i++) {
    b.step(DT, key({ brake: 1, steer }), open);
    if (go === null && b.u < -0.1) go = (i + 1) * DT;
    if (i === 89) at = -b.u * 3.6;
    most = Math.max(most, -b.u * 3.6);
    if (b.rev !== was) flip++;
    was = b.rev;
  }
  const turned = b.psi === 0 ? 0 : Math.sign(b.r) * -Math.sign(steer || 1);
  // throttle: stop, then away forwards
  let away = null;
  for (let i = 0; i < 360; i++) {
    b.step(DT, key({ gas: 1 }), open);
    if (b.rev !== was) flip++;
    was = b.rev;
    if (away === null && b.u > 3) away = (i + 1) * DT;
  }
  return [go, at, most, away, flip, turned];
};
/** Round to face the other way in a street `half` wide each side, with keys only: forwards one lock, back the other */
const turnRound = (B, id, half) => {
  const b = make(B, id),
    env = { ...street, half };
  b.place(0, -half + 2.2);
  let back = false,
    moves = 1,
    wait = 0;
  for (let t = 0; t < 60; t += DT) {
    const left = Math.PI - b.psi;
    if (Math.abs(left) < 0.2) return [t, moves];
    // ends of the car against the kerbs
    const x = (b.length / 2) * Math.sin(b.psi),
      y = (b.width / 2) * Math.abs(Math.cos(b.psi)),
      room = half - y - (back ? Math.abs(Math.min(0, b.lat - x)) : b.lat + x),
      stop = (b.u * b.u) / 14 + 0.25;
    wait -= DT;
    if (room < stop && wait < 0) {
      back = !back;
      moves++;
      wait = 0.8;
    }
    const v = b.u * (back ? -1 : 1),
      go = v < 4 ? 1 : 0;
    b.step(DT, key({ steer: back ? -1 : 1, gas: back ? +(v < -0.3) : go, brake: back ? go : +(v < -0.3) }), env);
    if (B === NEW) limit(through(b, half) < 0.02, `${id} went ${through(b, half).toFixed(2)} m through the kerb turning round`);
  }
  return [null, moves];
};
/** Held at a stop with the wheel turned, and driven at walking pace on full lock */
const walk = (B, id) => {
  const b = make(B, id);
  for (let i = 0; i < 240; i++) b.step(DT, key({ steer: 1 }), open);
  const crept = Math.hypot(b.s, b.lat);
  b.place(0, 0);
  let r = 0;
  for (let i = 0; i < 300; i++) {
    b.step(DT, key({ steer: 1, gas: b.u < 1.8 ? 0.4 : 0 }), open);
    if (i === 299) r = b.r > 0.02 ? b.u / b.r : null;
  }
  return [crept, b.u, r];
};
console.log('reversing, brake held: seconds to move off, km/h after 1.5 s, most km/h, then throttle: seconds to 11 km/h forwards, gear changes, right way round');
for (const id of CARS) {
  for (const steer of [0, 1]) {
    const [go, at, most, away, flip, turned] = show(steer ? 'full lock' : 'straight', reverse, id, steer);
    limit(go !== null && go <= 0.35, `${id} takes ${go} s to start reversing`);
    limit(at >= 14, `${id} reverses at ${at.toFixed(1)} km/h after 1.5 s`);
    limit(most >= 35 && most <= 45, `${id} reverses at ${most.toFixed(1)} km/h at most`);
    limit(away !== null && away < 3.6, `${id} takes ${away} s to drive off out of reverse`);
    limit(flip === 2, `${id} changed in and out of reverse ${flip} times`);
    if (steer) limit(turned > 0, `${id} steers the wrong way in reverse`);
  }
}
console.log('turning round, keys only: seconds, moves');
for (const id of CARS) {
  const [t] = show('9 m street', turnRound, id, 4.5),
    [u] = show('full road (15.5 m)', turnRound, id, 7.75);
  limit(t !== null && t < 14, `${id} takes ${t} s to turn round in a 9 m street`);
  limit(u !== null && u < 9, `${id} takes ${u} s to turn round in the road`);
}
console.log('wheel turned: metres crept in 4 s at a stop, m/s at a walking pace, radius of the turn in metres');
for (const id of CARS) {
  const [crept, u, r] = show('walking pace', walk, id);
  limit(crept < 0.02, `${id} creeps ${crept.toFixed(2)} m with the wheel turned`);
  limit(u > 1.2 && r > 3 && r < 6, `${id} cannot turn at walking pace`);
}

// ---------- walls ----------
/** Into the kerb at an angle, throttle on or off after. Returns speed into the wall, along it before and after, the bounce, the heading, repeats */
const wall = (B, id, kmh, deg, gas) => {
  const b = make(B, id),
    a = deg / DEG;
  b.place(0, 2, kmh / 3.6, a);
  let hit = 0,
    bounce = 0,
    hard = 0,
    deep = -9,
    psi = 0,
    after = 0,
    before = 0,
    jump = 0;
  for (let i = 0, left = 120; i < 600 && left > 0; i++) {
    const p = b.psi,
      run = b.along() * 3.6;
    b.step(DT, key({ gas: hit ? gas : 0 }), street);
    if (b.hit && b.hit.v > 0.3) {
      if (!hit) {
        hit = b.hit.v;
        before = run;
      }
      if (b.hit.v > 2.6) hard++;
    }
    if (hit) {
      left--;
      bounce = Math.max(bounce, -b.across());
      if (left > 90) jump = Math.max(jump, Math.abs(b.psi - p));
      if (left === 108) after = b.speed * 3.6;
      if (left === 1) psi = b.psi * DEG;
    }
    deep = Math.max(deep, through(b));
    if (!finite(b)) deep = 99;
  }
  // and away again: back off with the wheel over, then forwards
  let free = null;
  const lat = b.lat;
  for (let i = 0; i < 240; i++) {
    b.step(DT, key(b.psi * DEG > 40 ? { brake: 1, steer: 1 } : { gas: 1, steer: -0.6 }), street);
    if (free === null && lat - b.lat > 1) free = (i + 1) * DT;
  }
  return [hit, before, after, bounce, psi, hard, jump * DEG, free, deep];
};
console.log('walls: m/s into it, km/h along it before, km/h 0.2 s after, m/s of bounce, heading 2 s after, hard hits, most degrees turned in a frame, seconds to get away');
for (const id of CARS)
  for (const kmh of [40, 100, 200])
    for (const deg of [4, 15, 40, 65, 90])
      for (const gas of [0, 1]) {
        const fn = (B, ...a) => wall(B, ...a).slice(0, 8),
          full = wall(NEW, id, kmh, deg, gas);
        if (id === 'tsubame' && gas) show(`${kmh} km/h at ${deg} deg`, fn, id, kmh, deg, gas);
        const [, along, after, bounce, psi, hard, jump, free, deep] = full,
          at = `${id} at ${kmh} km/h, ${deg} degrees${gas ? ', throttle on' : ''}: `;
        limit(deep < 0.02, at + `${deep.toFixed(2)} m inside the wall`);
        limit(bounce < 0.6, at + `bounces off at ${bounce.toFixed(1)} m/s`);
        limit(hard <= 2, at + `one crash counts as ${hard}`);
        limit(jump < 5, at + `turned ${jump.toFixed(1)} degrees in a frame`);
        limit(psi < deg + 3 && psi > -4, at + `points ${psi.toFixed(0)} degrees after`);
        limit(free !== null && free < 3.5, at + `cannot get away (${free} s)`);
        if (deg === 4) limit(after > along * 0.86, at + `a graze leaves ${after.toFixed(0)} of ${along.toFixed(0)} km/h`);
        if (deg === 90) limit(after < 8, at + `still doing ${after.toFixed(0)} km/h`);
      }

// ---------- car against car ----------
/** o: another car {s, lat, psi, v, vl, mass, len, wid}. Runs a second, returns what became of both */
const meet = (B, id, kmh, o, { gas = 0, psi = 0, dt = DT, time = 1 } = {}) => {
  const b = make(B, id);
  o = { lat: 0, psi: 0, v: 0, vl: 0, r: 0, off: 0, mass: 1350, len: 4.77, wid: 1.7, ...o };
  b.place(0, o.at ?? 0, kmh / 3.6, psi);
  let hits = 0,
    worst = 0,
    deep = 0,
    shift = 0,
    first = null,
    spin = 0,
    side = 0;
  const fake = { body: b, crash() {} },
    v0 = b.u,
    p0 = b.spec.mass * b.along() + o.mass * o.v;
  let gain = 0;
  for (let t = 0; t < time; t += dt) {
    b.step(dt, key({ gas }), open);
    o.s += o.v * dt;
    o.lat += o.vl * dt;
    const s = b.s,
      l = b.lat,
      p = b.spec.mass * b.along() + o.mass * o.v,
      hit = B.bump ? B.bump.call(fake, o) : B.hull.collide(b, o, dt)?.v || 0;
    if (hit > 2.6) hits++;
    if (hit > 0.8 && first === null) first = hit;
    worst = Math.max(worst, hit);
    shift = Math.max(shift, Math.hypot(b.s - s, b.lat - l));
    gain = Math.max(gain, Math.abs(b.spec.mass * b.along() + o.mass * o.v - p) / Math.abs(p0 || 1));
    spin = Math.max(spin, Math.abs(b.r));
    side = Math.max(side, Math.abs(b.across() - Math.sin(psi) * v0));
    o.vl *= Math.exp(-dt * 3);
    if (!finite(b)) hits = 99;
  }
  return { b, o, hits, worst, first, shift, spin, side, gain, passed: b.s > o.s };
};
const line = r => [r.first, r.b.along() * 3.6, r.o.v * 3.6, r.spin * DEG, r.side, r.hits, r.shift, r.passed ? 'THROUGH' : 'ok'];
const cases = {
  'head on, 150 each': [150, { s: 30, v: -150 / 3.6 }],
  'head on, half across': [80, { s: 25, v: -80 / 3.6, lat: 0.8 }],
  'rear end, 100 into 40': [100, { s: 12, v: 40 / 3.6 }],
  'rear end, bus': [100, { s: 14, v: 40 / 3.6, mass: 9500, len: 10.63, wid: 2.52 }],
  'parked across, 60': [60, { s: 8, psi: Math.PI / 2 }],
};
console.log('cars: m/s of the hit, our km/h after, theirs, our most spin deg/s, most m/s sideways, hard hits, most metres moved by it in a frame');
for (const id of CARS)
  for (const [name, [kmh, o]] of Object.entries(cases)) {
    if (id === 'tsubame' || name.startsWith('rear end, 100')) show(name, (B, id) => line(meet(B, id, kmh, o)), id);
    for (const dt of [DT, 0.05]) {
      const r = meet(NEW, id, kmh, o, { dt }),
        at = `${id}, ${name}: `;
      limit(r.first > 1, at + 'no contact');
      limit(!r.passed, at + 'went through it');
      limit(r.hits <= 1, at + `one crash counts as ${r.hits}`);
      limit(r.gain < 0.02, at + `momentum is not kept (${r.gain.toFixed(2)})`);
      limit(r.side < 5, at + `thrown sideways at ${r.side.toFixed(1)} m/s`);
      limit(r.spin < 2, at + `spun at ${r.spin.toFixed(1)} rad/s`);
      const part = (r.o.v - r.b.along()) / Math.max(1, r.first);
      limit(part < 0.2, at + `springs back at ${part.toFixed(2)} of the closing speed`);
    }
  }
// side by side at 120: we steer gently into them. And leaning on a parked car's bumper with the throttle on
for (const id of CARS) {
  const run = (B, id) => {
    const r = meet(B, id, 120, { s: 0, lat: 2.4, v: 120 / 3.6 }, { psi: 0.06 });
    return [r.first ?? 0, r.b.along() * 3.6, r.o.v * 3.6, r.b.psi * DEG, r.side, r.hits, r.shift];
  };
  const [v, us, , psi, side, hits] = id === 'tsubame' ? show('side swipe at 120', run, id) : run(NEW, id);
  limit(v < 4 && us > 108, `${id}, side swipe: hit ${v.toFixed(1)} m/s, ${us.toFixed(0)} km/h left`);
  limit(hits <= 1 && side < 4 && Math.abs(psi) < 12, `${id}, side swipe: thrown (${side.toFixed(1)} m/s, ${psi.toFixed(0)} degrees)`);
  const b = make(NEW, id),
    o = { s: b.length / 2 + 2.6, lat: 0.3, psi: 0, v: 0, vl: 0, mass: 9500, len: 4.77, wid: 1.7, off: 0 };
  let shake = 0,
    last = 0;
  for (let i = 0; i < 180; i++) {
    b.step(DT, key({ gas: 1 }), open);
    o.v *= 0.9; // its brakes are on
    o.s += o.v * DT;
    NEW.hull.collide(b, o, DT);
    const gap = o.s - b.s;
    if (i > 90) shake = Math.max(shake, Math.abs(gap - last));
    last = gap;
  }
  limit(shake < 0.02, `${id} shakes by ${shake.toFixed(3)} m leaning on a car`);
}
console.log(bad ? `${bad} limits broken` : 'all within limits');
process.exit(bad ? 1 : 0);
