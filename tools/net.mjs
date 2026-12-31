// node tools/net.mjs [OUT.svg] : checks the road network (no browser). Crossings, continuity, plan, nearest and routes; optionally draws the plan.
import * as P from '../js/places.js';
import fs from 'fs';
import * as N from '../js/net.js';
import { DISTRICTS, EVENTS, TRAPS } from '../js/career.js';
import { runRoute } from '../js/runs.js';
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } }, near = (a, b, e) => Math.abs(a - b) < e;
N.RING.forEach((id, i) => ok(N.ROAD[id].len === DISTRICTS[i].len, id + ' length'));
for (const J of N.JUNCTIONS) {
  for (const q of J.roads) { const p = N.ROAD[q.road].path.at(q.s); ok(near(p.x, J.x, 1e-6) && near(p.z, J.z, 1e-6), J.id + ' not on ' + q.road); }
  const [a, b] = J.roads; for (const [x, y] of [[0, 0], [7, -6], [-7.6, 7.6]]) {
    const p = N.reproject(a.road, b.road, a.s + x, y), u = N.ROAD[a.road].path.pos(a.s + x, y), v = N.ROAD[b.road].path.pos(p.s, p.lat); ok(u.distanceTo(v) < 1e-6, 'reproject ' + J.id); }
}
for (const J of N.JOINTS) for (const e of J.ends) for (const s of J.starts) { const a = N.plan(e, N.ROAD[e].to), b = N.plan(s, N.ROAD[s].from); ok(near(a.x, b.x, 0.01) && near(a.y, b.y, 0.01), `joint ${e} ${s}`); }
let jump = 0, back = 0; for (const R of N.ROADS) { let p; for (let s = R.from; s <= R.to; s++) { const q = N.plan(R.id, s); if (p) { jump = Math.max(jump, Math.hypot(q.x - p.x, q.y - p.y)); let d = q.a - p.a; d -= Math.round(d / 6.2832) * 6.2832; ok(Math.abs(d) < (R.ramp ? 0.17 : 0.08), `kink ${R.id} ${s} ${d}`); } p = q; } }
// no two open-air roads cross, apart from downtown crossings
const seg = []; for (const l of N.LINES) { const R = N.ROAD[l.id]; l.pts.forEach((p, i) => { const q = l.pts[i + 1]; if (q && (!R.gated || (p[2] >= 300 && q[2] <= R.mouth))) seg.push([R, p, q]); }); }
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
for (const [R, a, b] of seg) for (const [Q, c, d] of seg) if (R.id < Q.id && !R.ramp && !Q.ramp /* slip roads pass under the expressway */ && (R.ring || Q.ring) && side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) ok(0, `${R.id} crosses ${Q.id}`);
let gap = 1e9; for (const [R, a] of seg) if (R.ring) for (const [Q, c] of seg) if (Q !== R && !Q.ramp) gap = Math.min(gap, Math.hypot(a[0] - c[0], a[1] - c[1]));
// away from the joints, a tunnel must not touch another road on the map, or it looks like a junction
const ends = N.JOINTS.map(j => N.plan(j.ends[0], N.ROAD[j.ends[0]].to)); let clear = 1e9; for (const l of N.LINES) { const R = N.ROAD[l.id]; if (R.gated) for (const p of l.pts) if ((p[2] < 300 || p[2] > R.mouth) && !ends.some(e => Math.hypot(e.x - p[0], e.y - p[1]) < 450)) for (const m of N.LINES) if (m !== l && !N.ROAD[m.id].ramp && !(l.id === 'skyline' && m.id === 'wangan')) for (const q of m.pts) if (!(R.di === 3 && N.ROAD[m.id].di === 3)) clear = Math.min(clear, Math.hypot(p[0] - q[0], p[1] - q[1])); }
// (the tunnel from the coast to Mt Kurokami has to pass under the Wangan line: once, and square enough that nobody takes it for a junction)
{ const P1 = N.LINES.find(l => l.id === 'skyline').pts, P2 = N.LINES.find(l => l.id === 'wangan').pts, cuts = []; for (let i = 0; i + 1 < P1.length; i++) for (let k = 0; k + 1 < P2.length; k++) { const [a, b, c, d] = [P1[i], P1[i + 1], P2[k], P2[k + 1]]; if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) cuts.push(Math.abs(Math.sin(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(d[1] - c[1], d[0] - c[0]))) * (P1[i][2] > 524 ? 1 : 0)); }
  ok(cuts.length === 1 && cuts[0] > 0.6, `the tunnel to the mountain and the Wangan line on the map: ${cuts}`); }
ok(clear > 80, `a tunnel passes ${clear | 0} m from another road`);
let off = 0; for (let i = 0; i < 1000; i++) { const R = N.ROADS[i % N.ROADS.length], s = R.from + Math.random() * (R.to - R.from), p = N.plan(R.id, s), n = N.nearest(p.x, p.y); off = Math.max(off, n.d); const q = N.plan(n.road, n.s); back = Math.max(back, Math.hypot(q.x - p.x, q.y - p.y)); }
ok(off < 1 && back < 2.5, `nearest off by ${off} ${back}`);
// routes: every road to every road, both ways, legs join up and obey the joint table
const NET = N.ROADS.filter(r => !r.ramp && !P.WAYS.some(w => w.id === r.id) && !P.FAR.some(p => (p.link || p.street || p.ends || p.way || p.id === 'shonan') && p.roads.includes(r.id))); // slip roads are only open in free roam: see tools/ramps.mjs. A place reached only by one, or only past such a place: tools/places.mjs
const T = [['', ...NET.map(r => r.id.slice(0, 6))]]; for (const A of NET) { const row = [A.id]; for (const B of NET) { const cell = []; for (const dir of [1, -1]) {
  const f = { road: A.id, s: (A.from + A.to) / 2 + 20, dir }, t = { road: B.id, s: (B.from + B.to) / 2 - 30 }, r = N.route(f, t); if (!r) { ok(0, `no route ${A.id} ${B.id} ${dir}`); cell.push('-'); continue; }
  ok(near(r.legs.reduce((n, l) => n + Math.abs(l.b - l.a), 0), r.len, 0.01), 'length'); ok(r.legs[0].road === A.id && near(r.legs[0].a, f.s, 0.01) && r.legs.at(-1).road === B.id && near(r.legs.at(-1).b, t.s, 0.01), 'ends');
  for (let i = 1; i < r.legs.length; i++) { const p = r.legs[i - 1], q = r.legs[i], u = N.plan(p.road, p.b), v = N.plan(q.road, q.a); ok(Math.hypot(u.x - v.x, u.y - v.y) < ([p.road, q.road].includes('garage') ? 7.1 : 0.1), 'legs apart'); // the garage's ramp begins at the kerb, 7 m from the middle of its street
    if (N.ROAD[p.road].to === p.b && N.ROAD[p.road].gated && !N.ROAD[p.road].path.dead) ok(N.exits(p.road, 1).includes(q.road), 'illegal joint'); if (N.ROAD[p.road].from === p.b && N.ROAD[p.road].gated) ok(N.exits(p.road, -1).includes(q.road), 'illegal joint back'); }
  cell.push(Math.round(r.len) + (r.back ? 'u' : '')); } row.push(cell.join('/')); } T.push(row); }
console.log('Route lengths in metres, driving forward/backward at the start; u = turn round first'); for (const r of T) console.log(r.map(c => c.padEnd(12)).join(''));
console.log(`plan: longest step ${jump.toFixed(1)} m, ring keeps ${gap | 0} m from other roads, tunnels ${clear | 0} m, nearest within ${back.toFixed(2)} m`);
if (process.argv[2]) { const c = ['#f66', '#6cf', '#fd6'], P = N.LINES.map((l, i) => `<polyline fill="none" stroke="${c[i] || '#fff'}" stroke-width="14" points="${l.pts.map(p => p[0].toFixed(0) + ',' + p[1].toFixed(0)).join(' ')}"/>`); fs.writeFileSync(process.argv[2], `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1700 -1700 3900 3300" width="945" height="800"><rect x="-1700" y="-1700" width="3900" height="3300" fill="#123"/>${P.join('')}</svg>`); }
// the mountain pass never comes near itself, and is as wide as it should be everywhere
{ const { path: P, half } = await import('../js/passroad.js'); let self = 1e9, thin = 9, steep = 0; const at = []; for (let s = 300; s < P.len; s += 2) at.push([s, P.at(s)]); for (const [s, a] of at) { for (const [q, c] of at) if (q - s > 90) self = Math.min(self, Math.hypot(a.x - c.x, a.z - c.z)); for (const d of [-1, 1]) { thin = Math.min(thin, half(s, d)); steep = Math.max(steep, Math.abs(P.curve(s))); } }
  ok(self > 30, `the pass comes within ${self} m of itself`); ok(thin > 4.5 && steep * 9 < 0.95, 'pass width'); console.log(`pass: ${P.len} m, never nearer than ${self.toFixed(1)} m to itself, tightest radius ${(1 / steep).toFixed(1)} m, narrowest half ${thin.toFixed(2)} m`); }
// city runs: the stored distance is the shortest way, you set off facing it, and starts, goals and traps keep clear of crossings and tunnels
for (const e of EVENTS.filter(e => e.road && !e.city)) {
  const clear = (q, m) => { const R = N.ROAD[q.road]; ok(!N.crossAt(q.road, q.s, m) && (!R.gated || (q.s > 310 && q.s < Math.min(R.mouth, R.to) - 10)), `${e.id} place ${q.road} ${q.s}`); }; clear(e, 22); if (!e.to) continue; clear(e.to, 22);
  const r = runRoute(e); ok(near(r.len, e.dist, 1) && !r.back, `${e.id} dist ${e.dist}, route ${r.len.toFixed(0)}${r.back ? ', starts the wrong way' : ''}`);
  console.log(e.id.padEnd(7), String(e.dist).padStart(5), 'm ', r.turns.map(t => t.kind + ' ' + t.name).join(', '));
}
// street races: the length on the card is the length of the course, and you set off facing it
const { courseTrack } = await import('../js/cityrace.js');
for (const e of EVENTS.filter(e => e.city)) { const T = courseTrack(e); ok(near(T.finish - T.start, e.dist, 1), `${e.id} dist ${e.dist}, course ${(T.finish - T.start).toFixed(0)}`);
  ok(Math.cos(T.line[T.start].h - N.ROAD[e.road].path.at(e.s).a) > 0.9, `${e.id} sets off facing its course`); }
for (const t of TRAPS.filter(t => t.road)) ok(!N.crossAt(t.road, t.s, 40), t.id);
console.log(bad ? `${bad} FAILED` : 'network ok'); process.exit(bad ? 1 : 0);
