// Can a save be read back with nothing lost, whatever is in it? js/sync.js leaves a stored save alone when it cannot (`keeps`), so a
// "no" on an ordinary save would stop the syncing. This listens in on the other Node tests, which make saves of every kind:
//   node --import ./tools/reads.mjs tools/taxi.mjs
import { Career } from '../js/career.js';
import { keeps } from '../js/sync.js';
import { reads } from '../js/readable.js';
const P = Career.prototype,
  bad = new Map();
const MOST = +process.env.MOST || 1500;
const EVERY = +process.env.EVERY || 97;
let busy = false,
  seen = 0,
  calls = 0;
const where = (a, b, at = '') => {
  if (a && typeof a === 'object') {
    for (const k in a) if (!b || !(k in b) || !keeps({ x: a[k] }, { x: b[k] })) return b && k in b ? where(a[k], b[k], at + '.' + k) : `${at}.${k} is gone: ${JSON.stringify(a[k])?.slice(0, 120)}`;
  }
  return `${at}: ${JSON.stringify(a)?.slice(0, 80)} became ${JSON.stringify(b)?.slice(0, 80)}`;
};
for (const k of Object.getOwnPropertyNames(P)) {
  const d = Object.getOwnPropertyDescriptor(P, k);
  if (k === 'constructor' || typeof d.value !== 'function' || k === 'toJSON') continue;
  P[k] = function (...a) {
    const r = d.value.apply(this, a);
    if (busy || seen > MOST || ++calls % EVERY) return r;
    busy = true;
    try {
      const s = JSON.parse(JSON.stringify(this.state));
      // in the middle of a pink slip the car driven may be gone already, and those tests make up times nobody can drive: not saves
      for (const id in s.done) if (/^shake/.test(id)) s.done[id].best = 0;
      if (s.cars[s.current]) {
        seen++;
        if (!reads(s)) {
          delete s.slip?.stake;
          const w = where(s, new Career(JSON.parse(JSON.stringify(s))).toJSON()).replace(/\d+/g, '#').slice(0, 160);
          bad.set(w, (bad.get(w) || 0) + 1);
        }
      }
    } finally {
      busy = false;
    }
    return r;
  };
}
process.on('exit', () => {
  console.log(`reads: ${seen} saves looked at, ${[...bad.values()].reduce((a, b) => a + b, 0)} not read back whole`);
  for (const [w, n] of bad) console.log('  ', n, w);
  if (bad.size) process.exitCode = 1;
});
