// The damage chart's numbers and drawing (js/damageplan.js). Node only: node tools/damagechart.mjs     exits with 1
import { PARTS, level, health, rowsOf, drawing } from '../js/damageplan.js';
import { CHOICES, clean, look, choose } from '../js/damagelook.js';
import { HULL } from '../js/crash.js';

let bad = 0;
const ok = (yes, what) => yes || (bad++, console.log('FAILED ' + what));
ok([0, 0.1, 0.5, 0.9, 1].map(level).join('') === '01234', 'five levels');
ok([undefined, null, NaN, -1, 'x'].every(v => level(v) === 0) && level(9) === 4, 'broken numbers read as whole, too much as gone');
let was = 0;
for (let v = 0; v <= 1; v += 0.001) {
  ok(level(v) >= was, 'a level never falls as damage grows');
  was = level(v);
}
const whole = Object.fromEntries(PARTS.map(p => [p, 0]));
ok(health(whole) === 1, 'whole');
for (const p of PARTS) {
  const h = health({ ...whole, [p]: 1 });
  ok(h === (p === 'engine' || p === 'frame' ? 0 : 1), `${p} alone gone leaves ${h}`);
  ok(rowsOf({ ...whole, [p]: 1 }).filter(([w, v]) => v > 0 && w).length === 1, `${p} moves one bar`);
}
ok(health({ ...whole, fl: 1, rr: 1 }) === 0, 'two wheels gone');
for (const [id, hull] of Object.entries(HULL)) {
  const { box, list } = drawing(id, null, hull),
    bike = id === 'White bike',
    want = bike ? PARTS.slice(0, 6).concat('front2', 'rear2') : PARTS;
  ok(want.every(p => list.filter(l => l.part === p).length === 1), `${id}: every part once`);
  ok(list.every(l => /^M/.test(l.d) && !/NaN|undefined|Infinity/.test(l.d)) && box.every(Number.isFinite), `${id}: whole paths`);
  for (const l of list) {
    if (/a/.test(l.d)) continue; // the cylinders are inside the engine
    for (const m of l.d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g))
      ok(+m[1] >= box[0] && +m[1] <= box[0] + box[2] && +m[2] >= box[1] && +m[2] <= box[1] + box[3], `${id}: ${l.part || l.cls} leaves the picture`);
  }
}
// the looks to choose from
ok([null, 7, 'x', {}, { chart: 'gone', bar: 3, when: null }].every(o => Object.values(clean(o)).join() === 'line,line,hit,on'), 'a broken choice is the standard');
for (const k in CHOICES) for (const [id] of CHOICES[k]) (choose(k, id), ok(look[k] === id && clean(look)[k] === id, `${k} ${id} is kept`));
console.log(bad ? `${bad} FAILED` : `damage chart: ${Object.keys(HULL).length} cars, all right`);
process.exit(bad ? 1 : 0);
