// W=1280 H=720 PORT=8123 node tools/page.mjs OUT page/myths.js : the cars nobody sells on screen. Legends in all four states, the modifications page (asked, paid,
// taken off), the garage, Look, the event card and the result that hands one over. Stills of each. Prints ok and FAIL
const out = [],
  say = (ok, t) => out.push(`${ok ? 'ok  ' : 'FAIL'} ${t}`),
  q = k => document.querySelector(`#cm [data-k="${k}"], .cm [data-k="${k}"]`),
  wait = ms => new Promise(f => setTimeout(f, ms)),
  press = async (k, ms = 450) => {
    const e = q(k);
    if (!e) return say(false, 'no button ' + k);
    e.focus();
    e.click();
    await wait(ms);
  },
  text = () => document.querySelector('.cm-panel').innerText.replace(/\s+/g, ' '),
  snapAt = async (n, sel) => {
    D.frame(0.3, true);
    if (sel) document.querySelector(sel)?.scrollIntoView({ block: 'center' });
    await wait(150);
    await photo(n);
  },
  gold = ids => Object.fromEntries(ids.map(id => [id, { medal: 'gold', best: 100 }])),
  M = D.menu(),
  c = C.career;
D.shot({ d: 0, s: 690 });
const save = {
  cash: 3e8,
  fans: 1e6,
  cars: { raiden: { parts: { engine: 3, turbo: 3 } } },
  current: 'raiden',
  done: gold(['boss1', 'boss2']),
  stats: { escapes: 10, driftBest: 6100, skillBest: 9000, topKmh: 320 },
  rec: { riku: [5, 0], taichi: [4, 0] },
};
c.replace(save);
C.enterMode();
S.run = true;
M.open('legends');
await wait(600);
say(/Ginza Shuten/.test(text()) && /3 of 4 done/.test(text()) && /？？？/.test(text()), 'legends in chapter 3: ' + text().slice(0, 160));
await snapAt('trials');
await press('all');
await snapAt('everything');
await press('row-hannya');
say(/chapter 4/.test(text()) && !/Hannya/.test(text()), 'a car not heard of has no name');
await snapAt('unheard');
c.replace({ ...save, stats: { ...save.stats, skillBest: 15000 }, done: gold(['boss1', 'boss2', 'boss3', 'boss4', 'clock1']) });
M.open('legends');
await wait(500);
await press('row-shuten');
say(!!q('duel') && /keeper is waiting/.test(text()), 'the keeper asks');
await press('duel');
say(/The last cup/.test(text()) && /Domon/.test(text()), 'to the event: ' + text().slice(0, 120));
await snapAt('event');
let res;
C.E.showResults && (res = c.finish('myth1', { won: true, place: 1, time: 100, score: 0 }));
say(c.owns('shuten') && c.mythState('shuten') === 'yours', 'won');
M.close();
C.E.showResults(C.E.eventById ? C.E.eventById('myth1') : c.events?.find(e => e.id === 'myth1') || { id: 'myth1', type: 'duel', name: 'The last cup', jp: '最後の一献', rivals: ['domon'], reward: { cash: 0, fans: 0 } }, { ...res, place: 1, time: 100, won: true });
await wait(500);
await snapAt('won');
M.open('garage');
await wait(500);
await press('row-shuten');
say(/Ginza Shuten/.test(text()) && document.querySelector('.cm-cYY'), 'in the garage');
await snapAt('garage');
await press('tune');
say(/Extreme mods/.test(text()) && !/Suspension/.test(text()), 'its own page instead of parts');
const t = c.tokens,
  cash = c.state.cash;
await press('fit');
say(/again to confirm/.test(text()) && !q('pay'), 'it asks first');
await snapAt('ask');
await press('fit', 600);
say(c.level('shuten', 'm1') === 1 && c.tokens === t - 1 && c.state.cash < cash, `paid ¥${cash - c.state.cash} and a token`);
await snapAt('fitted');
await press('fit');
say(c.level('shuten', 'm1') === 0 && c.ownedLevel('shuten', 'm1') === 1, 'off again, and kept');
M.open('legends');
await wait(500);
say(!!q('ev-parade1') && !!q('ev-parade3'), 'the parade is listed');
await snapAt('parade', '[data-k="ev-parade3"]');
await press('ev-parade2');
say(/Faster than its light/.test(text()), 'and leads to its card');
M.open('look', 'shuten');
await wait(500);
say(/Oni lacquer/i.test(text()) && !/Wing/.test(text()), 'its own paint, no shop wings');
await snapAt('look');
await press('livery');
say(!/error/i.test(text()), 'paint shop opens');
await snapAt('livery');
M.open('setup', 'shuten');
await wait(900);
say(!/Parts, from what you own/.test(text()), 'setup opens');
M.open('hub');
await wait(400);
await snapAt('hub');
return out.join('\n');
