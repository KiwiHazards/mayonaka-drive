// node tools/physics.mjs [OLD_REPO_DIR] : acceleration, braking and top speed per car. With a second folder, also proves both builds drive identically
// on open road. Walls, reverse and anything under 22 km/h are meant to differ from builds before js/crash.js, so there the second car is put level
// with the first again and the seconds are counted; so are slides. tools/crash.mjs and tools/slides.mjs cover those.
import { resolve } from 'path';
const load = async d => ({ ...(await import(resolve(d, 'js/drive.js'))), ...(await import(resolve(d, 'js/career.js'))) });
const here = new URL('..', import.meta.url).pathname, A = await load(here), B = process.argv[2] ? await load(process.argv[2]) : null;
const idle = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 }, env = { curve: s => Math.sin(s / 90) / 260, half: 1e9, wet: 0, draft: 0 }, flat = { ...env, curve: () => 0 };
const slid = b => { let on = false; const f = b.loosen; if (f) b.loosen = (...x) => { b.loose = f.apply(b, x); on ||= b.loose > 0; return b.loose; }; return () => { const x = on || b.loose > 0; on = b.loose > 0; return x; }; }; // was the car sliding at any moment since the last call
for (const id of [...A.CAR_IDS, ...['hakobi', 'shirakaba', 'shinkiro'].filter(id => A.CAR_STATS[id])]) {
  const b = new A.Body(A.specOf(id, {})); let t = 0, t100 = 0;
  while (t < 60) { b.step(1 / 60, { ...idle, gas: 1 }, flat); t += 1 / 60; if (!t100 && b.u > 27.8) t100 = t; }
  const top = b.u * 3.6; b.place(0, 0, 27.8); while (b.u > 0.5) b.step(1 / 60, { ...idle, brake: 1 }, flat);
  let same = '';
  if (B?.CAR_STATS[id]) { // two bodies, one random but repeatable set of inputs
    const p = new A.Body(A.specOf(id, { tyres: 1 })), q = new B.Body(B.specOf(id, { tyres: 1 })); let r = 7, worst = 0, slow = 0; p.place(0, 0, 12); const slide = slid(p); q.place(0, 0, 12); const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; let i = idle;
    for (let n = 0; n < 60 * 240; n++) { if (n % 20 === 0) i = { steer: Math.round(rnd() * 2 - 1), gas: +(rnd() < 0.75), brake: +(rnd() < 0.15), hand: +(rnd() < 0.2), nos: 0 }; p.step(1 / 60, i, env); q.step(1 / 60, i, env); if (slide() || Math.min(p.speed, q.speed) < 6.2 || p.rev || q.rev) { slow++; for (const k in q) if (typeof q[k] !== 'object' && k in p) p[k] = q[k]; continue; } for (const k of ['s', 'lat', 'psi', 'u', 'w', 'r']) if (!Object.is(p[k], q[k])) worst++; }
    same = worst ? `DIFFERENT in ${worst} values` : `identical over ${240 - Math.round(slow / 60)} s`;
  }
  console.log(id.padEnd(8), `0-100 ${t100.toFixed(1)} s`, `top ${top.toFixed(0)}`, `100-0 ${b.s.toFixed(0)} m`, same);
}
