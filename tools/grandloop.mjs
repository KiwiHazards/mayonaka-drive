// node tools/grandloop.mjs : the grand loop (js/grandloop.js) as data: one unbroken way round the whole map, its length, its splits.
import { ROAD, exits, streets } from '../js/net.js';
import { WAYS } from '../js/places.js';
import { loop, grandPar, START, GRID, LENGTH } from '../js/grandloop.js';
import { EVENTS, eventLength } from '../js/career.js';
let bad = 0;
const ok = (c, t) => (console.log(`${c ? '  ok  ' : '  FAIL'} ${t}`), c || bad++);
streets.ramps = false;
const { legs, stages, len } = loop();
ok(!streets.ramps, 'working out the route leaves the slip roads as they were');
for (const l of legs) console.log(`        ${l.road.padEnd(13)} ${Math.round(l.a)} to ${Math.round(l.b)} (${Math.round(l.len)} m)`);
ok(legs[0].road === START.road && legs.at(-1).road === START.road, 'begins and ends on the road of the start line');
ok(Math.abs(legs[0].a - START.s) < 1 && Math.abs(legs.at(-1).b - START.s) < 1, 'and at the line itself');
ok(Math.abs(len - LENGTH) < 30, `${(len / 1000).toFixed(2)} km, said ${LENGTH / 1000}`);
for (let i = 0; i + 1 < legs.length; i++) {
  const a = legs[i],
    b = legs[i + 1],
    end = a.dir > 0 ? ROAD[a.road].len : 0,
    tunnel = Math.abs(a.b - end) <= 151 && exits(a.road, a.dir).includes(b.road),
    way = WAYS.some(w => [w.id, w.of].includes(a.road) && [w.id, w.of].includes(b.road)),
    slip = !!(ROAD[a.road].ramp || ROAD[b.road].ramp);
  ok(a.len > 0 && (tunnel || way || slip), `${a.road} > ${b.road} by a ${tunnel ? 'tunnel' : way ? 'side road' : 'slip road'}`);
}
ok(stages.map(g => g.id).join(' ') === 'bay wangan shonan kurokami tama chuodo shinjuku bay', 'the places in order');
ok(Math.abs(stages.reduce((n, g) => n + g.len, 0) - len) < 1, 'the splits add up to the whole');
const e = EVENTS.find(x => x.id === 'loop1'),
  i = EVENTS.indexOf(e);
ok(e && e.grand && e.road === START.road && e.s === GRID && eventLength(e) === LENGTH, 'the event stands on the line');
ok(!e.to && !e.limit && e.chapter === 5 && e.late && e.beside && !e.rivals.length, 'chapter 5, no rivals, beside the story');
ok(EVENTS.slice(i + 1).every(x => x.only || x.typhoon), "only the typhoon's and the cars' own events come after it");
console.log(`  gold: ${['D', 'B', 'S'].map(c => `${c} ${(grandPar(c) / 60).toFixed(1)} min`).join(', ')}`);
console.log(bad ? `${bad} wrong` : 'nothing wrong');
process.exit(bad ? 1 : 0);
