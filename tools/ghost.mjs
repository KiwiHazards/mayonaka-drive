// node tools/ghost.mjs : ghost races without a browser. The curve against hard driving (corners, crossings, a tunnel swap, hits,
// spins, a recover), the packed size, storage that is full, blocked or corrupt, other versions, and no garbage while recording.
import { PerformanceObserver } from 'perf_hooks';
import * as N from '../js/net.js';
import * as G from '../js/ghost.js';
import { eventById, eventLength } from '../js/career.js';
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const id = r => N.ROADS.indexOf(N.ROAD[r]);

/** Record truth(t) = {s, lat, psi, road, v, brake} at a frame rate, pack, unpack, and measure against it at every frame */
function trip(name, truth, T, { fps = 60, roads = true } = {}) {
  const rec = new G.Recorder(), seen = [];
  rec.reset(roads);
  for (let f = 0; f / fps <= T + 1e-9; f++) {
    const t = f / fps, p = truth(t);
    rec.add(t, p.s, p.lat, p.psi, roads ? id(p.road) : 0, p.brake, p.v);
    seen.push({ t, ...p });
  }
  rec.close();
  const text = G.pack(rec), K = G.unpack(text), o = {};
  ok(K, name + ' does not unpack');
  let worst = 0, turn = 0;
  for (const p of seen) {
    G.sample(K, p.t * G.RATE, o);
    const q = roads ? G.into(id(p.road), o.road, o.s, o.lat, o.psi) : [o.s, o.lat, o.psi];
    // across a recover nothing can be said for the one frame the car was moved in
    if (p.moved) continue;
    worst = Math.max(worst, Math.hypot(q[0] - p.s, q[1] - p.lat));
    turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(q[2] - p.psi), Math.cos(q[2] - p.psi))));
  }
  console.log(`${name.padEnd(34)} ${T.toFixed(0).padStart(3)} s  ${String(K.n).padStart(4)} points  ${String(text.length).padStart(5)} chars  worst ${worst.toFixed(3)} m  ${((turn * 180) / Math.PI).toFixed(1)} deg`);
  ok(worst <= 0.5, `${name}: ${worst.toFixed(2)} m`);
  return { K, text, rec };
}

// a square turn downtown: up Chuo-dori, left or right into Harumi-dori, on a circle of radius R at v
const A = N.ROAD.chuo, B = N.ROAD.harumi, J = A.cross.find(c => c.road === 'harumi'), a0 = A.path.at(0), O = A.path.pos(J.s, 0);
const onRoad = (r, x, z, h) => {
  const p = N.ROAD[r].path.at(0), dx = x - p.x, dz = z - p.z;
  return { road: r, s: dx * Math.sin(p.a) - dz * Math.cos(p.a), lat: dx * Math.cos(p.a) + dz * Math.sin(p.a), psi: h - p.a };
};
function corner(R, v, dir) {
  const h0 = a0.a, fx = Math.sin(h0), fz = -Math.cos(h0), rx = Math.cos(h0), rz = Math.sin(h0), L = 60, arc = (R * Math.PI) / 2;
  return [t => {
    const d = v * t;
    let along, side, turn = 0;
    if (d < L) { along = d - L - R; side = -2.1; }
    else if (d < L + arc) { turn = (d - L) / R; along = -R + R * Math.sin(turn); side = -2.1 + dir * R * (1 - Math.cos(turn)); }
    else { turn = Math.PI / 2; along = d - L - arc; side = -2.1 + dir * R; }
    const x = O.x + fx * along + rx * side, z = O.z + fz * along + rz * side, h = h0 + dir * turn;
    return { ...onRoad(turn < Math.PI / 4 ? 'chuo' : 'harumi', x, z, h), v, brake: d > L - 20 && d < L ? 1 : 0 };
  }, (2 * L + arc) / v];
}
for (const [R, v] of [[7, 9], [9, 16], [14, 24]]) for (const dir of [1, -1]) trip(`junction, radius ${R} at ${v} m/s ${dir > 0 ? 'right' : 'left'}`, ...corner(R, v, dir));
trip('junction at 30 frames a second', ...corner(7, 9, 1), { fps: 30 });

// open road on the loop, at speed: lane changes, hard braking, a slide
const fast = t => {
  const braking = t > 12 && t < 15;
  const s = t < 12 ? 80 * t : t < 15 ? 960 + 80 * (t - 12) - 6 * (t - 12) ** 2 : 1146 + 44 * (t - 15);
  return { s, lat: -2.1 + 3.3 * Math.sin(t * 1.3), psi: Math.atan2(3.3 * 1.3 * Math.cos(t * 1.3), 60) + (t > 20 && t < 24 ? 0.7 * Math.sin((t - 20) * 0.785) : 0), v: braking ? 60 : 80, brake: braking ? 1 : 0 };
};
trip('loop at 290 km/h, lanes and slide', fast, 30, { roads: false });
trip('a wall: 50 to 10 m/s at once', t => ({ s: t < 5.013 ? 50 * t : 250.65 + 10 * (t - 5.013), lat: t < 5.013 ? -2.1 + t : 2.9 - 0.5 * (t - 5.013), psi: 0.02, v: t < 5.013 ? 50 : 10 }), 10, { roads: false });
trip('a spin, two turns a second', t => ({ s: 30 * t, lat: 0, psi: Math.atan2(Math.sin(t * 6), Math.cos(t * 6)), v: 30 }), 6, { roads: false });
{
  // recover: put back in the lane in one step
  const r = trip('a recover', t => ({ s: t < 4 ? 20 * t : 80 + 3 * (t - 4) ** 2, lat: t < 4 ? 6.5 : -2.1, psi: 0, v: t < 4 ? 20 : 6 * (t - 4), moved: Math.abs(t - 4) < 0.06 }), 8, { roads: false }), o = {};
  let between = 0;
  for (let x = 0; x < 8 * G.RATE; x += 0.1) { G.sample(r.K, x, o); if (o.lat > -1.5 && o.lat < 6) between++; }
  ok(between === 0, 'glides across a recover');
}
// through a tunnel: the car's s drops by the road's length less two half tunnels, in one frame
for (const [from, to] of [['roppongi', 'shinjuku'], ['bay', 'hibiya'], ['yasukuni', 'roppongi']]) {
  const L = N.ROAD[from].len, s0 = L - 400, ds = L - 2 * N.SWAP;
  const truth = t => { const s = s0 + 60 * t, on = s >= L - N.SWAP; return { road: on ? to : from, s: on ? s - ds : s, lat: -5.4 + t * 0.1, psi: 0.01, v: 60 }; };
  const { K } = trip(`tunnel ${from} to ${to}`, truth, 8), o = {};
  let prev = null, step = 0;
  for (let x = 0; x <= 8 * G.RATE; x += G.RATE / 60) {
    G.sample(K, x, o);
    const q = G.into(id(from), o.road, o.s, o.lat, o.psi);
    if (prev !== null) step = Math.max(step, Math.abs(q[0] - prev));
    prev = q[0];
  }
  ok(step < 1.3, `tunnel ${from}: a jump of ${step.toFixed(2)} m between frames (1 m is normal)`);
}
// the longest event, twice round at speed with nothing smooth about it
const long = t => ({ s: 55 * t - 30 * Math.sin(t / 4) , lat: -2 + 3 * Math.sin(t * 0.9) * Math.sin(t / 7), psi: 0.15 * Math.sin(t * 1.1), v: 55, brake: Math.sin(t / 3) > 0.9 ? 1 : 0 });
const big = trip('two laps of weaving', long, 240, { roads: false });
ok(big.text.length < 3000, 'over 3 KB: ' + big.text.length);

// ---------- storage ----------
let box = {}, room = 1e9, blocked = false;
globalThis.localStorage = new Proxy({}, {
  get: (_, k) => { if (blocked) throw new Error('blocked'); return k === 'removeItem' ? k => delete box[k] : box[k]; },
  set: (_, k, v) => { if (blocked) throw new Error('blocked'); if (v.length > room) throw new Error('QuotaExceeded'); box[k] = v; return true; },
});
const e = eventById('clock1'), mk = (at, d = big.text) => ({ p: G.PHYSICS, n: eventLength(e), t: 90, at, car: 'tsubame', look: [0, 0, 0], d });
ok(G.store('clock1', mk(1)) && G.load('clock1')?.t === 90, 'store and load');
for (const bad of ['{', '"x"', '[1]', 'null', '{"clock1":5}', '{"clock1":{"p":1}}']) { box['mayonaka.ghosts'] = bad; ok(G.load('clock1') === null, 'corrupt ' + bad); ok(G.store('clock1', mk(2)), 'store over ' + bad); }
for (const d of ['', 'A', '!!!!', 'gggggggggggg', big.text.slice(0, 41), '////.//', 'QBzzz.A', big.text.replace(/./g, 'z')]) ok(G.unpack(d) === null || G.unpack(d).n >= 2, 'bad text ' + d.slice(0, 12));
for (let i = 0; i < 3000; i++) { const d = [...big.text.slice(0, 200)]; d[(i * 7) % d.length] = 'ABCgz_.!'[i % 8]; G.unpack(d.join('')); }
box = {}; G.store('clock1', { ...mk(1), p: G.PHYSICS + 1 }); ok(G.load('clock1') === null, 'another physics version');
G.store('clock1', { ...mk(1), n: eventLength(e) + 10 }); ok(G.load('clock1') === null, 'another length');
box = {};
const fill = 'A'.repeat(11000);
for (let i = 0; i < 9; i++) G.store('e' + i, mk(i + 1, fill));
const kept = Object.keys(JSON.parse(box['mayonaka.ghosts']));
ok(box['mayonaka.ghosts'].length <= 60000 && kept.includes('e8') && !kept.includes('e0'), 'the oldest go above 60 KB: ' + kept);
room = 25000; ok(G.store('clock1', mk(100)) && G.load('clock1'), 'a nearly full browser keeps the newest'); 
room = 10; const before = box['mayonaka.ghosts']; ok(G.store('clock1', mk(101)) === false && box['mayonaka.ghosts'] === before, 'a full browser: nothing lost, nothing thrown');
blocked = true; ok(G.store('clock1', mk(1)) === false && G.load('clock1') === null, 'blocked storage'); G.setGhosts(false); ok(!G.ghostsOn(), 'switch kept in memory'); G.setGhosts(true); ok(G.ghostsOn(), 'switch on'); G.clearGhosts(); blocked = false; room = 1e9;
G.setGhosts(false); ok(box['mayonaka.ghost'] === '0' && !G.ghostsOn(), 'switch remembered'); G.setGhosts(true);
console.log(`storage: ${bad ? 'see above' : 'corrupt, full, blocked, versions and the 60 KB limit all handled'}`);

// ---------- no garbage while recording: collections over five million frames (23 hours of driving at 60 a second) ----------
const rec = new G.Recorder(), crossing = id('chuo');
let gcs = 0;
new PerformanceObserver(l => (gcs += l.getEntries().length)).observe({ entryTypes: ['gc'] });
const drive = async (frames, on) => {
  await new Promise(r => setTimeout(r, 20));
  const before = gcs;
  for (let f = 0, k = 0; f < frames; f++, k++) {
    if (k === 30000) { rec.reset(true); k = 0; }
    const t = k / 60, s = 30 * t + 0.5;
    if (on) rec.add(t, s, -2.1 + (k % 7) * 0.001, 0.01, crossing, k & 64, 30);
  }
  await new Promise(r => setTimeout(r, 20));
  return gcs - before;
};
await drive(1e6, true);
const gc = await drive(5e6, true), each = gc / 5e6;
console.log(`garbage: ${gc} young collections over 5 million frames recorded (${each < 1e-5 ? 'under one in 100,000 frames' : 'too many'})`);
// an object or array made every frame would be hundreds; what is left is Node boxing the numbers passed in
ok(gc < 40, 'the recorder makes garbage');
console.log(bad ? `${bad} FAILED` : 'ghost ok');
process.exit(bad ? 1 : 0);
