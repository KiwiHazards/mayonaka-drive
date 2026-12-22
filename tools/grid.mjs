// node tools/grid.mjs : checks the downtown layout as data (no browser)
import { makeGrid, SET, BOX, phase, CYCLE } from '../js/districts/grid.js';
import { TUN } from '../js/road.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('BAD', m); } };
for (const gateA of [1, 2]) for (const gateB of [1, 2]) {
  const g = makeGrid({ gateA, gateB });
  for (const r of g.ROADS) for (let w = r.lo; w <= r.hi; w += 7) { const [x, z] = r.axis === 'z' ? [r.at, w] : [w, r.at], p = r.path.at(r.sOf(x, z)), end = Math.min(w - r.lo, r.hi - w); if (!r.gated || end > 20) ok(Math.hypot(p.x - x, p.z - z) < .02, `${r.id} path off by ${Math.hypot(p.x - x, p.z - z).toFixed(3)} at ${w}`); }
  for (const j of g.JUNCTIONS) for (const q of j.roads) { const p = g.road(q.road).path.at(q.s); ok(Math.hypot(p.x - j.x, p.z - j.z) < .02, `${j.id} is not on ${q.road}`); }
  for (const a of g.BLOCKS) { ok(a.x1 - a.x0 > 8 && a.z1 - a.z0 > 8, `${a.id} too small ${(a.x1 - a.x0).toFixed(1)} x ${(a.z1 - a.z0).toFixed(1)}`); ok(a.faces.length + a.ends.length, `${a.id} faces no road`); for (const b of g.BLOCKS) if (a !== b) ok(!(a.x0 < b.x1 - .01 && b.x0 < a.x1 - .01 && a.z0 < b.z1 - .01 && b.z0 < a.z1 - .01), `${a.id} overlaps ${b.id}`);
    for (const r of g.ROADS) { for (let s = 0; s <= r.path.len; s += 5) { const p = r.path.at(s), dx = Math.max(a.x0 - p.x, 0, p.x - a.x1), dz = Math.max(a.z0 - p.z, 0, p.z - a.z1); if (Math.hypot(dx, dz) < SET - .3) { ok(false, `${a.id} stands ${Math.hypot(dx, dz).toFixed(1)} m from ${r.id} at s ${s} (tunnel ${s < TUN || s > r.path.len - TUN})`); break; } } } }
  for (const j of g.JUNCTIONS) for (let t = 0; t < CYCLE; t += .25) { const p = phase(j, t); ok(p.ns === 'r' || p.ew === 'r', `${j.id} both ways open`); }
  console.log(`gates ${g.ROADS.filter(r => r.gated).map(r => r.id)}: ${g.ROADS.length} roads, ${g.JUNCTIONS.length} junctions (${g.JUNCTIONS.map(j => Object.values(j.arms).filter(Boolean).length).join('')} arms), ${g.BLOCKS.length} blocks, ${g.BLOCKS.flatMap(b => b.corners).length} corners, ${g.BLOCKS.flatMap(b => b.ends).length} road ends`);
}
console.log(bad ? `${bad} problems` : 'layout ok'); process.exit(bad ? 1 : 0);
