// node tools/line.mjs [IDS=all] [CARS=tsubame,suisei,gekko] [MODS=slicks]: the line of the GPS upgrades (js/racingline.js), Node only. Exits with 1 when something is wrong.
// 1. The line itself on every event with a way to go: inside its room, never a kink, the right lane at every fork, no jump when more of it is laid.
// 2. A driver who only follows the line and its colours, full throttle on blue, nothing on yellow, full brakes on red, in the game's own car
//    physics: how far off the line that takes it, and how its time compares with a driver who only has the blue line and the same eyes for speed.
// SNOW=1 as well: every event on snow, the colours read with the margin the game gives them (js/seasons.js); WET= and SEE= set the
// road's wetness and what the line is told.
// node tools/line.mjs grip: how much of its tyres' grip each car really turns with at each speed, beside the table in js/racingline.js.
import { chart, lay, pace, advise, cornering } from '../js/racingline.js';
import { ROAD, RING, DOWN, SWAP, FORK, JUNCTIONS, route } from '../js/net.js';
import { courseLegs } from '../js/gps.js';
import { runRoute } from '../js/runs.js';
import { Body, accel } from '../js/drive.js';
import { half } from '../js/passroad.js';
import { EVENTS, CAR_STATS, specOf } from '../js/career.js';
import { withMods } from '../js/stash.js';
import { SNOW, TYRED } from '../js/seasons.js';
const arg = Object.fromEntries(process.argv.slice(2).map(a => a.split('='))),
  loop = RING.reduce((n, id) => n + ROAD[id].len - 2 * SWAP, 0),
  mods = arg.MODS ? arg.MODS.split(',') : [],
  cars = (arg.CARS || 'tsubame,suisei,gekko').split(',');
let bad = 0;
const ok = (c, m) => {
  if (!c) bad++;
  if (!c || !m.startsWith('.')) console.log((c ? '  ok   ' : '  FAIL ') + m.replace(/^\./, ''));
};
if (arg.SNOW) (arg.WET = SNOW), (arg.SEE = SNOW + 0.6);
if ('grip' in arg) {
  const V = [10, 20, 30, 40, 50, 60];
  let short = 0;
  for (const car of Object.keys(CAR_STATS)) {
    const spec = withMods(specOf(car, {}), mods);
    for (const wet of [0, TYRED, 1, SNOW])
      console.log(
        car.padEnd(9) + ({ 0: 'dry ', 1: 'wet ', [SNOW]: 'snow ', [TYRED]: 'tyres ' }[wet]) +
          V.filter(v => v < spec.gears.at(-1))
            .map(v => {
              let best = 0;
              for (let steer = 0.3; steer < 1.01; steer += 0.1) {
                const b = new Body(spec),
                  inp = { steer, gas: 0, brake: 0, hand: 0, nos: 0, up: 0, down: 0, clutch: 0, fine: 0, pad: true },
                  env = { curve: () => 0, half: 1e9, wet, draft: 0, manual: false, slope: 0 };
                b.place(0, 0, v, 0);
                while (b.gear < 5 && v > spec.gears[b.gear - 1] * 0.95) b.gear++;
                let a = 0,
                  sp = 0,
                  slid = 0;
                for (let i = 0; i < 300; i++) {
                  inp.gas = Math.max(0, Math.min(1, 0.4 + (v - b.speed) * 0.8));
                  b.step(1 / 60, inp, env);
                  if (i < 180) continue;
                  a += (b.speed * b.r) / 120;
                  sp += b.speed / 120;
                  slid = Math.max(slid, Math.abs(b.beta));
                }
                if (Math.abs(sp - v) < 2 && slid < 0.3) best = Math.max(best, a);
              }
              const share = best / cornering(spec, v, wet);
              if (best && share < 0.9) short++;
              return `${v}: ${best ? share.toFixed(2) : '-'}`;
            })
            .join('  '),
      );
  }
  console.log(short ? short + ' turn less than nine tenths of what the line counts on' : 'all good');
  process.exit(short ? 1 : 0);
}
const TRACK = +(arg.TRACK ?? 0.2);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/** Follow line L with car spec by the colours alone */
function drive(L, P, spec, wet) {
  // on a plane without a road the car's s, lat and psi are simply a place and a heading
  const b = new Body(spec),
    env = { curve: () => 0, half: 1e9, wet, draft: 0, manual: false, slope: 0 },
    acc = v => accel(spec, v),
    out = new Uint8Array(1),
    inp = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, up: 0, down: 0, clutch: 0, fine: 0, pad: true },
    head = i => Math.atan2(L.x[i + 1] - L.x[i], L.z[i] - L.z[i + 1]);
  b.place(-L.z[4], L.x[4], 0, head(4));
  let i = 4,
    t = 0,
    worst = 0,
    sign = 0,
    where = 0;
  while (i < L.n - 30 && t < 400) {
    let d = 1e9;
    for (let j = i; j < Math.min(L.n, i + 12); j++) {
      const q = Math.hypot(L.x[j] - b.lat, L.z[j] + b.s);
      if (q < d) ((d = q), (i = j));
    }
    const h = head(i),
      side = (b.lat - L.x[i]) * Math.cos(h) + (-b.s - L.z[i]) * Math.sin(h);
    if (Math.abs(side) > worst) ((worst = Math.abs(side)), (sign = Math.sign(side) * Math.sign(wrap(head(Math.min(L.n - 2, i + 3)) - head(Math.max(0, i - 3))))), (where = L.d[i]));
    if (worst > 12) break;
    advise(P, acc, b.speed, Math.floor(L.u[i] / 5), out);
    // blue: foot down, yellow: just enough to hold the speed, red: brake
    inp.gas = out[0] === 0 ? 1 : out[0] === 1 ? 0.3 : 0;
    inp.brake = out[0] === 2 ? 1 : 0;
    // hands: as much lock as the bend a moment ahead needs at this speed, and back to the line
    const ahead = m => {
        let a = i;
        while (a < L.n - 2 && L.u[a] - L.u[i] < m) a++;
        return a;
      },
      c = ahead(1 + b.speed * 0.16),
      bend = wrap(head(Math.min(L.n - 2, c + 2)) - head(Math.max(0, c - 2))) / (L.u[Math.min(L.n - 2, c + 2)] - L.u[Math.max(0, c - 2)]),
      a = ahead(4 + b.speed * 0.32),
      e = wrap(Math.atan2(L.x[a] - b.lat, -b.s - L.z[a]) - b.psi - b.beta);
    inp.steer = Math.max(-1, Math.min(1, (0.8 * bend * b.speed ** 2) / cornering(spec, b.speed, wet) + (e - (bend * (4 + b.speed * 0.32)) / 2) * 3 - side * TRACK));
    env.slope = L.g[i];
    b.step(1 / 60, inp, env);
    t += 1 / 60;
  }
  return { t, worst: worst, sign, where, done: i >= L.n - 30 };
}

const list = EVENTS.filter(e => (e.road ? e.to : true) && (!arg.IDS || arg.IDS === 'all' || arg.IDS.split(',').includes(e.id)));
const sum = [];
for (const e of list) {
  const dist = e.dist || (e.laps || 1) * loop,
    legs = e.road ? runRoute(e).legs : courseLegs({ di: e.di, s: e.s }, 0, dist + 60),
    C = chart(legs, !!e.road),
    wide = e.traffic === 0;
  for (const race of [false, true]) {
    const o = { race, wide: race && wide },
      L = lay(C, 0, C.n, o),
      tag = `${e.id} ${race ? 'racing line' : 'lane guide'}`;
    let kink = 0,
      gap = 0,
      out = 0,
      fork = true;
    for (let i = 1; i < L.n; i++) {
      gap = Math.max(gap, Math.hypot(L.x[i] - L.x[i - 1], L.z[i] - L.z[i - 1]));
      if (C[L.leg[i]].end !== 'back' && C[L.leg[i] - 1]?.end !== 'back') kink = Math.max(kink, L.k[i]);
      if (![L.x[i], L.z[i], L.k[i], L.u[i], L.d[i]].every(Number.isFinite)) out = 99;
      const l = C[L.leg[i]],
        x = L.d[i] - l.d;
      // on a straight piece `off` is metres right of the middle
      if (x < l.cut || x > l.stop) continue;
      const s = l.a + l.dir * x,
        island = l.R.far?.island, // Daikoku pier: one road with nobody coming the other way, as wide as its walls
        side = Math.sign(L.off[i]) * l.dir,
        // a narrow road of the big map: the line may go as far out as on the pass (6.3 m), where the road there is wide enough
        narrow = l.R.far?.narrow ? Math.min(6.3, l.R.far.half(s, side) - 1.2) : 6.2,
        max = island ? l.R.far.half(s) - 1.2 : l.R.path.dead ? half(s, side) - 1.2 : narrow;
      out = Math.max(out, Math.abs(L.off[i]) - max, (wide && race) || island ? 0 : L.off[i] + 1);
      if (l.fork && l.len - x < 12) fork &&= l.fork === 'branch' ? L.off[i] < -FORK.lat - 0.5 : L.off[i] > -FORK.lat + 0.5;
    }
    ok(out <= 0, `.${tag}: inside its room (${out.toFixed(2)} m over)`);
    ok(gap < 2.8, `.${tag}: no gap (${gap.toFixed(2)} m)`);
    ok(kink < 1 / 8, `.${tag}: tightest bend ${(1 / kink).toFixed(1)} m`);
    ok(fork, `.${tag}: the right lane at every fork`);
    // laid bit by bit, as in the game
    let part = lay(C, 0, 900, o),
      jump = 0;
    for (let at = 300; at < Math.min(L.n, 3000); at += 300) {
      const next = lay(C, at - 30, at + 900, o, part, L.d[at] + 330);
      for (let m = 0; m < next.n; m++) {
        const w = m + next.i0 - part.i0;
        if (w >= 0 && w < part.n && next.d[m] < L.d[at] + 330) jump = Math.max(jump, Math.hypot(next.x[m] - part.x[w], next.z[m] - part.z[w]));
      }
      part = next;
    }
    ok(jump < 0.01, `.${tag}: stays put when more is laid (${jump.toFixed(3)} m)`);
    for (const car of cars) {
      const spec = withMods(specOf(car, {}), mods),
        wet = arg.WET !== undefined ? +arg.WET : e.rain ? 1 : 0,
        r = drive(L, pace(L, spec, +(arg.SEE ?? wet)), spec, wet);
      sum.push({ id: e.id, race, car, ...r });
      ok(r.done && r.worst < 2.3, `.${tag}, ${car}: ${r.worst.toFixed(2)} m ${r.sign > 0 ? 'inside' : 'outside'} the line at ${r.where.toFixed(0)}, ${r.t.toFixed(1)} s${r.done ? '' : ', never arrived'}`);
    }
  }
}
for (const e of list) {
  const row = cars.map(c => {
    const [a, b] = [false, true].map(q => sum.find(x => x.id === e.id && x.car === c && x.race === q));
    return `${c} ${a.t.toFixed(1)} → ${b.t.toFixed(1)} s, off ${a.worst.toFixed(1)} / ${b.worst.toFixed(1)} m`;
  });
  console.log(`  ${e.id.padEnd(9)} ${row.join('   ')}`);
}

// any way through the city: routes from random places to random places
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  ids = Object.keys(ROAD);
let n = 0,
  kinks = 0,
  slow = 0;
for (let i = 0; i < 400; i++) {
  const A = ROAD[ids[Math.floor(rnd() * ids.length)]],
    B = ROAD[ids[Math.floor(rnd() * ids.length)]],
    r = route({ road: A.id, s: A.from + rnd() * (A.to - A.from), dir: rnd() < 0.5 ? -1 : 1 }, { road: B.id, s: B.from + rnd() * (B.to - B.from) }, null);
  if (!r) continue;
  const C = chart(r.legs, true);
  for (const race of [false, true]) {
    const t = performance.now(),
      L = lay(C, 0, 900, { race });
    slow = Math.max(slow, i > 20 ? performance.now() - t : 0);
    n++; // (the very last place is loose: it is laid again long before it is seen)
    for (let m = 1; m < L.n - 1; m++) if (!Number.isFinite(L.x[m]) || Math.hypot(L.x[m] - L.x[m - 1], L.z[m] - L.z[m - 1]) > 3 || (L.k[m] > 0.2 && C[L.leg[m]].end !== 'back' && C[L.leg[m] - 1]?.end !== 'back')) kinks++;
  }
}
ok(!kinks, `${n} lines between random places, ${kinks} places with a gap or a kink; the slowest took ${slow.toFixed(1)} ms`);
console.log(bad ? bad + ' wrong' : 'all good');
process.exit(bad ? 1 : 0);
