// node tools/puddles.mjs   Puddles (js/puddles.js, js/poolshape.js), Node only, about half a minute, exits with 1 when something is wrong.
// Where they lie: none under a roof, all inside the road, clear of each other's square. The shader's text against the numbers of the
// physics. Filling and drying. What they do to every car: bit for bit nothing without the rule, never a spin on a straight road.
import { ROADS, ROAD, DOWN } from '../js/net.js';
import { TUN } from '../js/road.js';
import { Body } from '../js/drive.js';
import { Real } from '../js/real.js';
import { specOf } from '../js/career.js';
import { CAR_IDS } from '../js/career.js';
import { LOT_IDS } from '../js/lot.js';
import { Puddles, lay, layTown, depth, TOWN, DEEP } from '../js/puddles.js';
import { CELL, SLOTS, REACH, POOL_SHAPE, POOL_GLSL, rim } from '../js/poolshape.js';
let bad = 0;
const say = (ok, what) => (console.log((ok ? 'ok   ' : 'BAD  ') + what), ok || bad++);
const { abs, max, min, floor } = Math;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- places
let n = 0,
  roofed = 0,
  out = 0,
  over = 0,
  deepest = 0,
  crossed = 0;
const under = (R, s) =>
  (!R.path.open && (s < TUN || (!R.path.dead && s > R.path.len - TUN))) ||
  (R.ramp && s + R.u0 > R.ramp.cover[0] && s + R.u0 < R.ramp.cover[1]) ||
  R.far?.roofed(s) > 0.02;
for (const R of ROADS) {
  const q = lay(R.id);
  if (!q) continue;
  for (const p of q.list) {
    n++;
    deepest = max(deepest, p.deep);
    const c = floor(p.s / CELL);
    if (floor((p.s - p.long * REACH) / CELL) !== c || floor((p.s + p.long * REACH) / CELL) !== c) over++;
    for (let a = -p.long * 1.35; a <= p.long * 1.35; a += 0.25)
      for (let b = -p.wide * 1.35; b <= p.wide * 1.35; b += 0.08) {
        const s = p.s + a,
          lat = p.lat + b;
        if (!(depth(R.id, s, lat, 1) > 0)) continue;
        if (under(R, s)) roofed++;
        if (abs(lat) > (R.half ? R.half(s, lat < 0 ? -1 : 1) : 7.6)) out++;
        if (R.di === DOWN && !R.ramp && R.cross.some(x => abs(x.s - s) < 8)) crossed++;
      }
  }
}
say(n > 3000, `${n} puddles on ${ROADS.filter(r => lay(r.id)).length} roads, the deepest ${(deepest * 1000).toFixed(0)} mm`);
say(!roofed, 'no water under a roof');
say(!out, 'all of it inside the road');
say(!over, 'each inside its own square of the table');
say(!crossed, 'none on a crossing');
say(ROADS.filter(r => !lay(r.id)).every(r => ['garage', 'daikoku-down', 'daikoku-up'].includes(r.id) || r.far?.spur), 'every road under the sky has some, but for the short ways between two places and the helix of the pier');

// ---------- the text of the shader, run as numbers
{
  const js = POOL_SHAPE.replace(/float rimOf\(float a,float b,float h\)/, 'function rimOf(a,b,h)').replace(/\bsin\(/g, 'Math.sin('),
    rimOf = new Function(js + ' return rimOf;')();
  // the loop of `pools`, by its own words: what it reads from the table, how far it looks, and its one line for the depth
  const has = [`floor(s/${CELL}.)`, `row*${SLOTS * 2}+k*2)`, `row*${SLOTS * 2}+k*2+1)`, 'q>2.31', 'd=max(d,b.x*(uFill-q))', 'q*=rimOf(e.x,e.y,b.y)'];
  say(
    has.every(x => POOL_GLSL.includes(x)),
    "the shader reads the table as the physics does",
  );
  const T = layTown(),
    texel = (q, x, y) => q.data.subarray((y * q.width + x) * 4, (y * q.width + x) * 4 + 4),
    pools = (q, s, lat, row, fill) => {
      const c = floor(s / CELL);
      if (c < 0 || c >= q.width) return 0;
      let d = 0;
      for (let k = 0; k < SLOTS; k++) {
        const a = texel(q, c, row * SLOTS * 2 + k * 2);
        if (a[2] <= 0) continue;
        const ex = s - a[0],
          ey = lat - a[1];
        let r = (ex / a[2]) ** 2 + (ey / a[3]) ** 2;
        if (r > 2.31) continue;
        const b = texel(q, c, row * SLOTS * 2 + k * 2 + 1);
        r *= rimOf(ex, ey, b[1]);
        d = max(d, b[0] * (fill - r));
      }
      return d;
    };
  let worst = 0,
    wet = 0;
  for (const R of ROADS) {
    const q = lay(R.id);
    if (!q) continue;
    const row = TOWN.indexOf(R.id);
    for (let i = 0; i < 6000; i++) {
      const s = rnd() * R.path.len,
        lat = (rnd() - 0.5) * 18,
        fill = rnd(),
        d = depth(R.id, s, lat, fill);
      if (d) wet++;
      worst = max(worst, abs(d - (row < 0 ? pools(q, s, lat, 0, fill) : pools(T, s, lat, row, fill))));
    }
  }
  say(worst < 1e-9 && wet > 2000, `drawn and felt alike at ${wet} wet places: at most ${(worst * 1000).toExponential(1)} mm apart`);
  say(abs(rimOf(1.3, -0.4, 0.3) - rim(1.3, -0.4, 0.3)) < 1e-12, 'one rim');
}

// ---------- rain
{
  const p = new Puddles(() => 'bay');
  let t = 0;
  for (; p.fill < 0.8 && t < 999; t += 1 / 60) p.step(1 / 60, min(1, t));
  let d = 0;
  for (; p.fill > 0 && d < 999; d += 1 / 60) p.step(1 / 60, max(0, 1 - d));
  say(t > 20 && t < 120 && d > 120 && d < 400, `nearly full after ${t.toFixed(0)} s of rain, gone ${d.toFixed(0)} s after it`);
  const q = new Puddles(() => 'bay');
  q.step(1 / 60, 0);
  q.step(1 / 60, 1);
  say(q.fill > 0.85, 'a wet night put on at once has its puddles at once');
}

// ---------- the drive. A driver who holds the wheel straight, and one who corrects a little
const cars = [...CAR_IDS, ...LOT_IDS],
  env = { curve: () => 0, half: 7.6, wet: 1, draft: 0 },
  spec = id => specOf({ car: id, parts: {} });
const make = id => {
  try {
    return new Body(specOf(id, {}));
  } catch {
    return new Body(spec(id));
  }
};
/** With the house rule: its tyres and brakes too, warm. Only then is a pool ever on a car (js/campaign.js) */
const real = (b, id) => {
  b.real = new Real();
  b.real.seat(id);
  b.real.reset(80);
  return b;
};
{
  const run = pool => {
    const b = make('raiden');
    b.place(400, -2.1, 40, 0);
    if (pool !== undefined) b.pool = pool;
    const o = [];
    for (let i = 0; i < 1800; i++) {
      b.step(1 / 60, { gas: i % 200 < 150 ? 1 : 0, brake: i % 200 > 180 ? 1 : 0, steer: Math.sin(i / 40) * 0.4, hand: 0, nos: 0 }, env);
      o.push(b.s, b.lat, b.psi, b.u, b.w, b.r);
    }
    return o.join();
  };
  say(run() === run(null), 'without the rule nothing is changed, not by a bit');
  const dry = new Puddles(() => 'bay');
  say(run() === run(dry), 'nor by a dry road with it');
}
{
  let most = { a: 0 },
    slip = { a: 0 },
    slower = [],
    tug = 0,
    lost = 0,
    where = '';
  for (const id of cars)
    for (const [road, half] of [
      ['bay', 7.6],
      ['shinjuku', 7.6],
      ['wangan', 7.6],
    ]) {
      const p = new Puddles(() => road);
      p.fill = 1;
      const list = lay(road).list.filter((x, i) => i % 5 === 0);
      for (const kmh of [90, 150, 230, 290])
        for (const x of list.filter((_, i) => i % 6 === (kmh / 10) % 6)) {
          const b = real(make(id), id);
          b.place(x.s - 14, x.lat + 0.74, kmh / 3.6, 0); // the left wheels go through the middle of it
          b.pool = p;
          const from = b.lat;
          for (let i = 0; i < 150; i++) {
            b.step(1 / 60, { gas: 0.6, brake: 0, steer: 0, hand: 0, nos: 0 }, { ...env, half: 400 });
            const beta = abs(Math.atan2(b.w, max(3, b.u)));
            if (abs(b.psi) > most.a) most = { a: abs(b.psi), id, road, kmh };
            if (beta > slip.a) slip = { a: beta, id, road, kmh };
          }
          if (abs(b.lat - from) > tug) ((tug = abs(b.lat - from)), (where = `${id} at ${kmh}`));
          if (b.loose > 0.05) lost++;
          slower.push(kmh / 3.6 - b.u);
        }
    }
  const deg = a => ((a * 180) / Math.PI).toFixed(1);
  say(most.a < 0.2 && slip.a < 0.1 && !lost, `hands off through ${slower.length} puddles in ${cars.length} cars: the nose turns by ${deg(most.a)} degrees at most (${most.id}, ${most.kmh}), slides by ${deg(slip.a)}, never lets go`);
  console.log(`     moved aside by ${tug.toFixed(1)} m at most within 2.5 s (${where})`);
  // it has to be felt too: a pool made for it, both ways, and what it costs in a bend
  const pool = (l, r) => ({ feel: b => ((P.wheels = (_, o = P.under) => (o.set([l, r, l, r]), o)), P.feel(b)) }),
    P = new Puddles(() => 'bay');
  const pull = (l, r) => {
      const b = real(make('suisei'), 'suisei');
      b.place(0, 0, 36, 0);
      b.pool = pool(l, r);
      for (let i = 0; i < 20; i++) b.step(1 / 60, { gas: 0.6, brake: 0, steer: 0, hand: 0, nos: 0 }, { ...env, half: 400 });
      return b;
    },
    [L, Rr, no] = [pull(DEEP, 0), pull(0, DEEP), pull(0, 0)];
  say(L.psi < -0.01 && Rr.psi > 0.01 && abs(L.psi + Rr.psi) < 1e-4, `a third of a second of deep water at 130 km/h pulls to the wet side: ${deg(Rr.psi)} degrees and ${((no.u - Rr.u) * 3.6).toFixed(1)} km/h`);
  const bend = (kmh, on) => {
    const b = real(make('suisei'), 'suisei');
    b.place(0, 0, kmh / 3.6, 0);
    for (let i = 0; i < 90; i++) {
      b.pool = on && i > 40 ? pool(DEEP, DEEP) : null;
      b.step(1 / 60, { gas: 0.5, brake: 0, steer: 0.6, hand: 0, nos: 0 }, { ...env, half: 400 });
      if (i === 60) return { r: b.r, beta: abs(Math.atan2(b.w, b.u)) };
    }
  };
  const [slow, fast] = [60, 140].map(v => bend(v, true).r / bend(v, false).r);
  say(slow > 0.93 && fast < 0.8, `it floats only at speed: in deep water the car turns ${(slow * 100).toFixed(0)} % as well at 60 km/h, ${(fast * 100).toFixed(0)} % at 140`);
}
console.log(bad ? `${bad} wrong` : 'all right');
process.exit(bad ? 1 : 0);
