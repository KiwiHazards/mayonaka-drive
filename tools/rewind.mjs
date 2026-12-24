#!/usr/bin/env node
// Rewind's recorder without the game (exits with 1): a frame put back is exact, a blend is between, the ring keeps eight
// seconds, chance numbers come again, rounds of keeping and showing make no memory, and the real list of fields fits.
// The game itself: tools/page/rewind.js.
// The game has 13 traffic slots and police take a few more; 17 are used here.
import { setFlagsFromString, getHeapStatistics } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { Tape, Rewind, RATE, SPAN } from '../js/rewind.js';

setFlagsFromString('--expose-gc');
const gc = runInNewContext('gc');
let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  console.log(`${x ? 'ok  ' : 'FAIL'} ${what}`);
};

// ---- a frame goes back exactly, and between two it is blended
const o = { s: 10, psi: 3.1, gear: 2, dry: false, road: 'b', hit: null },
  list = r => {
    r.value(0);
    r.value(0);
    r.pos(o, 's');
    r.ang(o, 'psi');
    r.num(o, 'gear');
    r.bool(o, 'dry');
    r.pick(o, 'road', ['a', 'b', 'c']);
    r.num(o, 'hit');
  },
  tape = new Tape(SPAN * RATE + 2, 16);
tape.keep(0, list);
Object.assign(o, { s: 11, psi: -3.1, gear: 3, dry: true, road: 'c' });
tape.keep(0.1, list);
tape.put(0, list);
ok(o.s === 10 && o.psi === 3.1 && o.gear === 2 && o.dry === false && o.road === 'b' && o.hit === null, 'a frame put back is exact');
tape.show(0.05, list);
ok(Math.abs(o.s - 10.5) < 1e-9 && Math.abs(Math.abs(o.psi) - Math.PI) < 0.05 && o.gear === 2, 'between two: places and angles blend, gears do not');
o.s = 2000;
tape.keep(0.2, list);
tape.show(0.19, list);
ok(o.s === 11, 'two places far apart are not blended');
for (let i = 3; i < 200; i++) ((o.s = i), tape.keep(i / RATE, list));
ok(tape.n === SPAN * RATE + 2 && tape.time(tape.n - 1) - tape.time(0) >= SPAN, `the ring keeps ${(tape.time(tape.n - 1) - tape.time(0)).toFixed(1)} s`);

// ---- the real list, on the fullest road: a made-up campaign with more cars than there ever are
const car = i => ({
    on: true, s: i * 9, lat: -2, v: 14, yaw: 0, lane: -2, own: 1, vl: 0, dir: 1, brake: 0, mass: 1, stun: 0, spin: 0, side: 0,
    mad: 0, jam: 0, struck: 0, body: 4, wid: 1.8, off: 0, len: 4, parked: false, road: 'chuo', o: { group: {} },
    cs: { road: 'chuo', s: 1, m: {}, pub: {}, to: null, tc: null },
  }),
  camp = {
    E: { S: { di: 0, t: 0, clock: 0 }, traffic: Array.from({ length: 17 }, (_, i) => car(i)), fx: {}, P: {} },
    road: 'chuo',
    ramps: { cars: [] },
    slideboost: { charge: 0, off: 0, clean: 0, left: 0, level: 0, sliding: 0 },
    police: { units: [] },
    nights: {},
    body: { s: 1, lat: 0, u: 20, psi: 0 },
    passed: {},
    door: { run: { t: 0, at: 0, best: 0, full: false } },
    log: { ago: {}, last: {}, cool: {} },
    ghost: {},
    rivals: Array.from({ length: 7 }, () => ({ g: 1, city: { u: 0 } })),
    skill: { points: 10, mult: 2, names: ['Near miss', 'Drift'], left: 1, n: 2 },
    tray: { x: 0, y: 0, hit: 0, add: 0, pouring: false },
    career: { state: { cash: 100, fans: 5, stats: {} } },
  },
  rw = new Rewind(camp),
  t = new Tape(SPAN * RATE + 2);
t.keep(0, rw.list);
const size = t.used[0];
ok(size < t.width * 0.6, `the fullest frame: ${size} of ${t.width} numbers (${((t.data.byteLength + t.kinds.length) / 1048576).toFixed(1)} MB for the ring)`);

// ---- no memory made: thousands of frames kept and shown
const round = i => {
  camp.body.s = i % 1000;
  camp.E.traffic[i % 17].s = i % 500;
  t.keep(i / RATE, rw.list);
  t.show((i - 3.5) / RATE, rw.list);
};
for (let i = 1; i < 3000; i++) round(i);
const measure = () => {
  gc();
  const h = getHeapStatistics();
  return h.used_heap_size + h.external_memory;
};
const before = measure();
for (let i = 3000; i < 23000; i++) round(i);
const kept = measure() - before;
ok(kept < 200000, `20,000 rounds of keep and show: ${(kept / 1024).toFixed(1)} KB more memory in use afterwards`);
// Nothing is kept: the ring is made once. But the list reads fields of many kinds of object through one piece of code (o[k]), and
// the engine hands each decimal it reads that way over as a new short-lived number. A sampling profile puts over nine tenths of it
// there, not in Reel.value, closures or indexOf. Ending it would take a written-out copy function for every kind of object, and
// the one list would be lost. So the limits are what was measured with room over it (about 6 and 0.5 KB), to catch growth.
const KEPT = 9000,
  SHOWN = 1500;
const each = f => {
  for (let i = 0; i < 3000; i++) f(i + 30000);
  gc();
  const h = process.memoryUsage().heapUsed;
  for (let i = 0; i < 100; i++) f(i + 33000);
  return (process.memoryUsage().heapUsed - h) / 100;
};
const keep = each(i => t.keep(i / RATE, rw.list)),
  show = each(i => t.show((i - 3.5) / RATE, rw.list));
ok(
  keep < KEPT && show < SHOWN,
  `garbage from boxed numbers: ${(keep / 1024).toFixed(1)} KB a frame kept (limit ${(KEPT / 1024).toFixed(1)}), ${(show / 1024).toFixed(1)} KB shown (limit ${(SHOWN / 1024).toFixed(1)}); kept ${RATE} a second is ${((keep * RATE) / 1024).toFixed(0)} KB a second`,
);

// ---- chance numbers come again after going back
let n = 0;
const real = Math.random;
Math.random = () => ++n / 1e6;
rw.enter();
const a = [Math.random(), Math.random(), Math.random()];
rw.cursor -= 2;
const b = [Math.random(), Math.random(), Math.random()];
rw.leave();
const after = Math.random();
Math.random = real;
ok(b[0] === a[1] && b[1] === a[2] && b[2] === 4e-6 && after === 5e-6, 'drawn again in the same order, then on from the generator');
ok(Math.random === real, 'and Math.random is left as it was');
process.exit(bad ? 1 : 0);
