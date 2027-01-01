// Where the pieces of the HUD and the pins of the full map go when their own place is taken (js/aside.js, js/pins.js). Node only.
//   node tools/aside.mjs [ROUNDS=4000] [SEED=1]     exits with 1
import { place, GAP } from '../js/aside.js';
import { gather, DOT } from '../js/pins.js';

const arg = (name, or) => +(process.argv.find(a => a.startsWith(name + '='))?.split('=')[1] ?? or);
let seed = arg('SEED', 1),
  bad = 0;
const rnd = (a = 1, b = 0) => {
    seed = (seed * 16807) % 2147483647;
    return b + (seed / 2147483647) * (a - b);
  },
  ok = (yes, what) => {
    if (yes) return;
    if (bad++ < 12) console.log('FAILED ' + what);
  },
  hits = (a, b, gap = 0) => a.l < b.r + gap && a.r > b.l - gap && a.t < b.b + gap && a.b > b.t - gap,
  sizes = [
    [1920, 1080],
    [1280, 720],
    [1024, 640],
    [844, 390],
    [390, 844],
    [667, 375],
  ];

// alone a piece stays where the styles put it, wherever that is
for (const [w, h] of sizes) {
  const r = { l: w * 0.4, t: h * 0.5, r: w * 0.6, b: h * 0.6 },
    to = place(r, [], { w, h }, true);
  ok(to && !to.x && !to.y, `alone at ${w}x${h} it moved`);
}
// the nearest gap below, above for the lower half, beside when that is nearer, nothing when all is full
const box = { w: 1000, h: 1000 };
let to = place({ l: 10, t: 10, r: 110, b: 60 }, [{ l: 0, t: 0, r: 200, b: 100 }], box);
ok(to?.x === 0 && to.y === 90 + GAP, 'down from the top');
to = place({ l: 10, t: 900, r: 110, b: 950 }, [{ l: 0, t: 880, r: 200, b: 990 }], box);
ok(to?.x === 0 && to.y === -70 - GAP, 'up from the bottom');
to = place({ l: 700, t: 10, r: 900, b: 60 }, [{ l: 690, t: 0, r: 1000, b: 420 }], box, true);
ok(to?.x === -210 - GAP && to.y === 0, 'beside');
ok(place({ l: 0, t: 0, r: 100, b: 100 }, [{ l: 0, t: 0, r: 1000, b: 1000 }], box, true) === null, 'full');

let moved = 0,
  none = 0;
const rounds = arg('ROUNDS', 4000);
for (let n = 0; n < rounds; n++) {
  const [w, h] = sizes[n % sizes.length],
    taken = [];
  for (let i = 0; i < 12; i++) {
    const pw = rnd(w * 0.4, 40),
      ph = rnd(h * 0.25, 20),
      l = rnd(w - pw - 4, 4),
      t = rnd(h - ph - 4, 4),
      r = { l, t, r: l + pw, b: t + ph },
      at = place(r, taken, { w, h }, i % 2 === 0);
    if (!at) {
      none++;
      continue;
    }
    if (at.x || at.y) moved++;
    const q = { l: l + at.x, t: t + at.y, r: r.r + at.x, b: r.b + at.y };
    ok(!taken.some(o => hits(q, o, GAP - 2)), `round ${n}: one over another`);
    ok(q.l >= 0 && q.t >= 0 && q.r <= w && q.b <= h, `round ${n}: off the screen`);
    ok(i % 2 === 0 || !at.x, `round ${n}: sideways`);
    const road = { l: w * 0.34, t: h * 0.55 + 0.01, r: w * 0.66, b: h * 0.86 };
    ok((!at.x && !at.y) || (i % 2 && r.t + r.b > h) || hits(r, road) || !hits(q, road), `round ${n}: moved on to the road`);
    taken.push(q);
  }
}

// pins
let whole = 0,
  dots = 0,
  off = 0;
for (let n = 0; n < rounds / 4; n++) {
  const box = { w: rnd(1100, 300), h: rnd(600, 200) },
    size = 24,
    pins = Array.from({ length: 60 }, (_, i) => {
      const near = i % 3 ? 90 : 900;
      return { x: box.w / 2 + rnd(near, -near), y: box.h / 2 + rnd(near / 2, -near / 2), rank: i === 7 ? 0 : 1 + (i % 4), dot: i % 4 === 3 };
    }),
    out = gather(pins, size, box);
  ok(out.length === pins.length, 'one answer for each pin');
  let told = 0;
  pins.forEach((p, i) => {
    const o = out[i],
      inside = p.x >= 4 && p.y >= 4 && p.x <= box.w - 4 && p.y <= box.h - 4;
    ok(o.x === p.x && o.y === p.y, `map ${n}: a pin is not at its place`);
    ok(inside || (o.off && o.host < 0), `map ${n}: a pin from off the map is shown or counted`);
    if (inside && !p.dot) ok(!o.off || (o.host >= 0 && !out[o.host].off && pins[o.host].rank <= p.rank), `map ${n}: an event nobody stands for`);
    if (inside && p.rank === 0) ok(!o.off, `map ${n}: the chosen one is left out`);
    told += o.n;
    o.off ? off++ : o.dot ? dots++ : whole++;
  });
  ok(told === out.filter(o => !o.off || o.host >= 0).length, `map ${n}: the numbers do not add up`);
  const seen = out.filter(o => !o.off);
  for (let a = 0; a < seen.length; a++)
    for (let b = 0; b < a; b++) {
      const A = seen[a],
        B = seen[b],
        gap = ((A.dot ? DOT : size) + (B.dot ? DOT : size)) / 2;
      ok(Math.abs(A.x - B.x) >= gap || Math.abs(A.y - B.y) >= gap, `map ${n}: one pin on another`);
    }
  ok(JSON.stringify(out) === JSON.stringify(gather(pins, size, box)), `map ${n}: not the same twice`);
}
console.log(`${rounds} screens: ${moved} pieces moved, ${none} waited. ${Math.floor(rounds / 4)} maps: ${whole} pins, ${dots} dots, ${off} left out`);
console.log(bad ? `${bad} FAILED` : 'aside: all right');
process.exit(bad ? 1 : 0);
