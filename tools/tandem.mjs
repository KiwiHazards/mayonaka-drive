// node tools/tandem.mjs : drifting for two, in Node. What points are given for, and every tandem driven by a good follower, one who hangs
//   back and one who bumps: only the good one may reach gold (exits with 1).
// node tools/tandem.mjs record : drive the rivals' runs again and write js/tandemruns.js. Needed after a change to the driving, the
//   garage or the pass. WHAT=table shows seconds, angles and points for each kind of driver and car.
import fs from 'node:fs';
import { Body } from '../js/drive.js';
import { HULL, collide, box } from '../js/crash.js';
import { EVENTS, RIVALS, CAR_IDS, CLASSES, ratingOf, specOf } from '../js/career.js';
import { ROADS } from '../js/net.js';
import * as garage from '../js/garageroad.js';
import * as pass from '../js/passroad.js';
import { Recorder, pack } from '../js/ghost.js';
import { slider, runner } from './slider.js';

const ROAD = { garage, pass },
  RAMP = { want: 0.62, dare: 0.85, tight: 1 / 28, at: 0, straight: -1.6, lag: 0.1 },
  DUOS = EVENTS.filter(e => e.lead),
  STEP = 1 / 60,
  // the drivers who recorded the runs: found by trying many, all without a touch
  STYLE = {
    tandem2: { want: 0.5, dare: 0.8, tight: 1 / 28, at: 0, straight: -1.6, lag: 0.03 },
    tandem3: { want: 0.68, dare: 0.5125, tight: 0.0298, at: -0.063, straight: -0.215, lag: 0.03 },
    tandem4: { want: 0.55, dare: 0.8, tight: 1 / 28, at: 0, straight: -1.6, lag: 0.03 },
  };
let bad = 0;
const ok = (c, m) => {
  if (!c) {
    bad++;
    console.log('FAIL', m);
  }
};

if (process.argv[2] === 'record') {
  const out = [];
  for (const e of DUOS) {
    const R = ROAD[e.road],
      id = RIVALS[e.lead].car,
      dir = e.dir || 1,
      car = runner(R, Body, specOf(id, {}), HULL[id], { s: e.s + dir * 23, lat: -1.7 * dir, dir }),
      { b } = car,
      drive = slider(R, { dir, ...STYLE[e.id] }),
      rec = new Recorder(),
      road = ROADS.findIndex(r => r.id === e.road);
    rec.reset(true);
    let t = 0,
      hard = 0;
    const over = e.to.s + dir * 30;
    rec.add(0, b.s, b.lat, b.psi, road, 0, 0);
    for (; (over - b.s) * dir > 0 && t < 150; ) {
      const inp = drive(b, STEP),
        far = (b.s - e.to.s) * dir > -6; // past the line he slows down
      const h = car.step(STEP, far ? { ...inp, gas: 0, brake: b.speed > 5 ? 0.5 : 0, hand: 0 } : inp);
      if (h) hard = Math.max(hard, h.v);
      t += STEP;
      rec.add(t, b.s, b.lat, b.psi, road, inp.brake > 0.1, b.speed);
      if (far && b.speed < 5.2) break;
    }
    rec.close();
    rec.progress(0);
    const text = pack(rec);
    console.log(`${e.id}: ${id}, ${t.toFixed(1)} s, ${text.length} characters, hardest touch ${hard.toFixed(2)} m/s`);
    ok(hard < 0.8, `${e.id} touches a wall`);
    out.push(`  ${e.id}: {\n    dir: ${dir},\n    text: '${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}',\n  },`);
  }
  if (!bad)
    fs.writeFileSync(
      new URL('../js/tandemruns.js', import.meta.url),
      `// The rivals' runs of the tandem events (js/tandem.js), in the format of js/ghost.js. Made by: node tools/tandem.mjs record\nexport const RUNS = {\n${out.join('\n')}\n};\n`,
    );
  process.exit(bad ? 1 : 0);
}

const { points, Partner, paceFor, SPAN, SORE, COST } = await import('../js/tandem.js');
const { RUNS } = await import('../js/tandemruns.js');
// ---------- the scoring alone ----------
{
  const p = o => points({ mine: 25, his: 25, gap: 2, v: 17, touching: false, ...o });
  ok(p({}) === 100, 'side by side at the same angle is worth 100 a second');
  ok(p({ touching: true }) === 0, 'touching is worth nothing');
  ok(p({ gap: 13 }) === 0 && p({ gap: 40 }) === 0, 'far away is worth nothing');
  ok(p({ gap: 4 }) > p({ gap: 7 }), 'closer is better');
  ok(p({ mine: 25 }) > p({ mine: 45 }) && p({ mine: 45 }) > 0, 'the same angle is better');
  ok(p({ mine: -25 }) === 0, 'the other way round is worth nothing');
  ok(p({ mine: 4 }) === 0 && p({ his: 4 }) === 0, 'both have to slide');
  ok(p({ v: 3 }) === 0, 'standing still is worth nothing');
}
// ---------- whole events ----------
const KINDS = {
  // stays on his tail and gives him room when he follows
  good: { span: SPAN + 0.4 },
  // slides well but stays where it is safe
  back: { far: 20 },
  // too keen, in a car with more grip than he expects: into the back of him again and again
  bump: { ram: true },
};
function drive(e, id, kind, more = {}) {
  const R = ROAD[e.road],
    dir = e.dir || 1,
    who = RIVALS[e.lead].car,
    him = new Partner(RUNS[e.id], R, { ...e.swap, len: HULL[who][0], pace: paceFor(specOf(id, {}), specOf(who, {})) * (e.pace || 1) * (kind.ram ? 0.84 : 1) }),
    mine = specOf(id, {}),
    car = runner(R, Body, kind.ram ? { ...mine, grip: mine.grip * 1.15, power: mine.power * 1.3 } : mine, HULL[id], { s: e.s + 14 * dir, lat: -2.1 * dir, dir }),
    { b } = car,
    me = { s: 0, v: 0, len: b.length },
    log = { t: 0, score: 0, touches: 0, slide: 0, near: 0, first: 0, second: 0, clash: 0, wall: 0, min: 99, far: 0, n: 0 };
  let sore = 0;
  const cap = () => {
      const ahead = (him.s - b.s) * dir;
      if (kind.ram && him.part === 'lead') return 60;
      if (kind.far && him.part === 'lead') return ahead < kind.far ? 10.5 : him.v + 1;
      if (him.part === 'lead') return Math.max(3, him.v + (ahead - kind.span) * 0.9);
      if (him.part === 'wait') return 60;
      return Math.max(6, him.tape * 1.02 - Math.max(0, -ahead - 13) * 0.3); // he keeps the distance now
    },
    drv = slider(R, { dir, ...(e.road === 'garage' ? { ...RAMP, dare: dir > 0 ? 0.85 : 0.72 } : { lag: 0.1 }), cap, ...more });
  for (; (e.to.s - b.s) * dir > 14 && log.t < 170; log.t += STEP) {
    const inp = drv(b, STEP);
    if (kind.far && him.part === 'lead' && (him.s - b.s) * dir < kind.far && b.speed > 9) Object.assign(inp, { gas: 0, brake: 0.4, hand: 0 });
    const h = car.step(STEP, inp);
    if (h && h.v > 0.8) log.wall++;
    me.s = b.s;
    me.v = b.along() * dir;
    const ahead = him.step(STEP, me);
    Object.assign(box, { s: him.s, lat: him.lat, psi: him.psi, v: him.v * dir, vl: him.vl, r: 0, len: HULL[who][0], wid: HULL[who][1], off: HULL[who][2], mass: 9000 });
    const at = box.s,
      hit = collide(b, box, STEP);
    if (hit || box.s !== at) {
      if (sore <= SORE - 0.3) {
        log.touches++;
        log.score = Math.max(0, log.score - COST);
        if (him.part === 'follow') log.clash++;
      }
      sore = SORE;
    } else sore = Math.max(0, sore - STEP);
    const gap = Math.max(0, Math.hypot(him.s - b.s, him.lat - b.lat) - (HULL[who][0] + b.length) / 2),
      order = him.part === 'lead' ? ahead > -1 : him.part === 'follow' && ahead < 1,
      r = order ? points({ mine: b.beta * 57.3, his: him.slide * 57.3, gap, v: b.u > 0 ? b.speed : 0, touching: sore > 0, leading: him.part === 'follow' }) : 0;
    ok(Number.isFinite(him.s + him.lat + him.psi + b.s), `${e.id} NaN`);
    const side = R.half(him.s, him.lat < 0 ? -1 : 1);
    ok(Math.abs(him.lat) < side, `${e.id} he is in the wall at ${him.s.toFixed(0)}`);
    log.score += r * STEP;
    log[him.part === 'lead' ? 'first' : 'second'] += r * STEP;
    log.min = Math.min(log.min, gap);
    if (him.part === 'lead') (log.far += ahead), log.n++;
  }
  log.part = him.part;
  return log;
}
if (process.env.WHAT === 'table' || !process.env.WHAT)
  for (const e of DUOS) {
    const cars = CAR_IDS.filter(id => id !== 'momo' && (!e.cls || CLASSES.indexOf(ratingOf(id, {}).class) <= CLASSES.indexOf(e.cls)));
    for (const [name, kind] of Object.entries(KINDS)) {
      const list = cars.map(id => [id, drive(e, id, kind)]);
      console.log(`${e.id} ${name.padEnd(5)}`, list.map(([id, l]) => `${id} ${l.score.toFixed(0)} (${l.first.toFixed(0)}+${l.second.toFixed(0)}, ${l.t.toFixed(0)} s, ${(l.far / l.n).toFixed(0)} m behind, touches ${l.touches}, walls ${l.wall}, ${l.part})`).join('  '));
      const gold = list.filter(([, l]) => l.score >= e.target[2]).length;
      if (name === 'good') ok(gold >= Math.ceil(list.length / 2), `${e.id}: a good follower gets gold in only ${gold} of ${list.length} cars`);
      else ok(!gold, `${e.id}: ${name} gets gold`);
      for (const [id, l] of list) if (name === 'good') ok(!l.clash, `${e.id} ${id}: he runs into you ${l.clash} times while following`);
    }
  }
console.log(bad ? `${bad} FAILED` : 'tandem ok');
process.exit(bad ? 1 : 0);
