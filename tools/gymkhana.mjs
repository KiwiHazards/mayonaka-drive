// node tools/gymkhana.mjs: the gates of the stack gymkhana on Daikoku pier (js/gymkhana.js), Node only. Exits with 1 when something is wrong.
// Both lines of the GPS upgrades and the gold ghost pass every gate without a cone; cones and gates cost what they should, once.
import { chart, lay } from '../js/racingline.js';
import { goldRun, refSpec } from '../js/goldghost.js';
import { runRoute } from '../js/runs.js';
import { EVENTS } from '../js/career.js';
import { GATES, half, SPOT } from '../js/daikoku.js';
import { Judge, COST, CONE } from '../js/gymkhana.js';
let n = 0,
  bad = 0;
const ok = (c, m) => (n++, c || (bad++, console.log('  FAIL ' + m)));
const ev = EVENTS.find(e => e.gates),
  SIDE = 0.95; // half the widest car of its class, and a little
ok(ev?.id === 'daikoku1' && EVENTS.filter(e => e.gates).length === 1, 'one event with gates');
ok(GATES.every(([s, lat, w], i) => (!i || s > GATES[i - 1][0] + 40) && s > ev.s + 40 && s < ev.to.s - 14 && Math.abs(lat) + w / 2 < half(s) - 1.5), 'gates in order, inside the event and off the walls');
ok(GATES.every(([s]) => s > SPOT.gate + 20), 'all among the stacks');
/** Room at a gate for a line at this lat: metres between the side of a car on it and the nearer cone */
const room = ([, lat, w], x) => w / 2 - CONE - Math.abs(x - lat) - SIDE;
const C = chart(runRoute(ev).legs, true),
  worst = {};
const look = (name, at) => {
  const l = GATES.map(g => room(g, at(g[0])));
  worst[name] = Math.min(...l);
  ok(worst[name] >= 0, `${name}: ${l.map(x => x.toFixed(2)).join(' ')}`);
};
for (const [name, o] of [
  ['lane guide', { race: false, wide: false }],
  ['racing line', { race: true, wide: true }],
]) {
  const L = lay(C, 0, C.n, o);
  look(name, s => {
    let i = 0;
    while (i < L.n - 1 && L.d[i] < s - ev.s) i++;
    return L.off[i];
  });
}
const G = goldRun(ev, 47, refSpec('B'));
look('gold ghost', s => {
  let i = 0;
  while (i < G.n - 1 && G.s[i] < s) i++;
  return G.lat[i];
});
// the judge
const drive = (lat, psi = 0, from = 1000, to = 2060) => {
  const j = new Judge(),
    b = { s: from, lat: 0, psi, length: 4.5, width: 1.8, off: 0 },
    told = [];
  for (; b.s < to; b.s += 0.5) {
    b.lat = lat(b.s);
    const o = j.step(b);
    if (o.gate != null) told.push(o.gate);
  }
  return { j, told };
};
const middle = s => GATES.reduce((a, g) => (Math.abs(g[0] - s) < Math.abs(a[0] - s) ? g : a))[1];
let r = drive(middle);
ok(r.j.fine === 0 && r.told.length === GATES.length && r.told.every(Boolean), 'through the middle of all: nothing added');
r = drive(() => 9);
ok(r.j.missed === GATES.length && r.j.hits === 0 && r.j.fine === GATES.length * COST.gate, `round all of them: ${r.j.missed} gates, ${r.j.hits} cones`);
const [s0, l0, w0] = GATES[4];
r = drive(s => (Math.abs(s - s0) < 20 ? l0 + w0 / 2 : middle(s)));
ok(r.j.hits === 3 && r.j.missed === 1, `straight down one row of cones: ${r.j.hits} cones, ${r.j.missed} gate`);
r = drive(s => (Math.abs(s - s0) < 20 ? l0 : middle(s)), Math.PI / 2);
ok(r.told.length === GATES.length && r.j.missed === 0, 'sideways through a gate counts as through it');
{
  // back and through again: neither a gate nor a cone counts twice
  const j = new Judge(),
    b = { s: 1000, lat: 9, psi: 0, length: 4.5, width: 1.8, off: 0 };
  for (let k = 0; k < 3; k++) for (b.s = 1000; b.s < GATES[1][0] + 9; b.s += 0.5) j.step(b);
  ok(j.missed === 2 && j.i === 2, `twice round: ${j.missed}`);
  b.lat = GATES[2][1] + GATES[2][2] / 2;
  for (let k = 0; k < 3; k++) for (b.s = GATES[2][0] - 9; b.s < GATES[2][0] + 6; b.s += 0.5) j.step(b);
  ok(j.hits === 3, `cones twice: ${j.hits}`);
}
console.log(`${GATES.length} gates, ${new Judge().cones.length} cones; least room beside a car: ${Object.entries(worst).map(([k, v]) => `${k} ${v.toFixed(2)} m`).join(', ')}`);
console.log(bad ? `${bad} of ${n} FAILED` : `gymkhana ok, ${n} checks`);
process.exit(bad ? 1 : 0);
