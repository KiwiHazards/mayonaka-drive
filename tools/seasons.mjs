// node tools/seasons.mjs [OLD_DIR] : the seasons in Node (js/seasons.js): which season a date is, the saved choice, snow tyres, the
// season events (only in their season, after everything, counting for nothing) and, with an older build, that every event it had is
// untouched. Exits with 1.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const { Career, EVENTS, CAR_STATS } = await import('../js/career.js'),
  S = await import('../js/seasons.js');
let bad = 0;
const ok = (c, what) => {
  if (!c && ++bad < 30) console.log('FAIL', what);
};
const J = c => JSON.stringify(c.toJSON()),
  copy = c => new Career(JSON.parse(J(c)));

// the date
const months = 'winter winter spring spring spring summer summer summer autumn autumn autumn winter'.split(' ');
for (let m = 0; m < 12; m++)
  for (const day of [1, 28]) ok(S.seasonOf(new Date(2026, m, day, 23, 59)) === months[m], `month ${m + 1} is ${months[m]}`);

// the saved choice
const c = new Career();
c.pickStarter('tsubame');
ok(!('season' in c.state), 'a new save says nothing of seasons');
const before = J(c);
for (const v of [...S.ORDER, 'date']) ok(new Career({ ...JSON.parse(before), season: v }).state.season === v, `${v} is kept`);
for (const v of ['monsoon', 1, null, {}, [], 'Winter'])
  ok(!('season' in new Career({ ...JSON.parse(before), season: v }).state), `season ${JSON.stringify(v)} is dropped`);
ok(J(copy(c)) === before, 'a save without any of it loads back exactly');

// the year that turns while you drive
{
  const w = [0, 0, 0, 0],
    year = 4 * S.LONG;
  let jump = 0,
    was = null;
  for (let t = 0; t <= 2 * year; t += 0.5) {
    S.shares(t, w);
    const most = Math.max(...w),
      n = w.filter(x => x > 0).length;
    if (Math.abs(w.reduce((a, x) => a + x) - 1) > 1e-9 || n > 2 || w[S.ORDER.indexOf(S.seasonAt(t))] < most - 1e-9) ok(false, `shares at ${t}: ${w}`);
    if (was) jump = Math.max(jump, ...w.map((x, i) => Math.abs(x - was[i])));
    was = [...w];
  }
  ok(jump < 0.004, `no season ever jumps: at most ${jump.toFixed(4)} in half a second`);
  for (const [i, season] of S.ORDER.entries()) {
    S.shares(S.yearFrom(season), w);
    ok(w[i] === 1 && S.seasonAt(S.yearFrom(season)) === season, `a year from ${season} begins with all of it`);
    ok(S.seasonAt(S.yearFrom(season) + S.LONG) === S.ORDER[(i + 1) % 4], `and ${S.ORDER[(i + 1) % 4]} is next`);
  }
  const from = v => new Career({ ...JSON.parse(before), year: v });
  for (const v of [0, 120, 98765]) ok(from(v).state.year === v && J(copy(from(v))) === J(from(v)), `year ${v} is kept`);
  for (const v of [-1, 1.5, '7', null, {}, NaN, 1e15]) ok(!('year' in from(v).state), `year ${v} is dropped`);
}

// snow tyres
const car = () => c.state.cars.tsubame;
c.state.cash = S.SNOW_TYRES.price - 1;
ok(!c.buySnow('tsubame').ok && !('snow' in car()) && c.state.cash === S.SNOW_TYRES.price - 1, 'too poor: nothing happens');
ok(!c.buySnow('momo').ok, 'not for a car you do not own');
c.state.cash = S.SNOW_TYRES.price + 7;
ok(c.buySnow('tsubame').ok && car().snow === 1 && c.state.cash === 7, 'bought and paid');
ok(!c.buySnow('tsubame').ok && c.state.cash === 7, 'never paid twice');
const sorted = x => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
ok(sorted(copy(c)) === sorted(c), 'and loads back exactly');
ok(c.fitSnow('tsubame', false).ok && car().snow === 1 && car().snowOff === 1 && c.state.cash === 7, 'taken off for nothing, and still yours');
ok(sorted(copy(c)) === sorted(c) && !c.buySnow('tsubame').ok, 'off is kept, and they are not sold twice');
ok(c.fitSnow('tsubame', true).ok && !('snowOff' in car()) && car().snow === 1 && c.state.cash === 7, 'and put back on');
ok(!c.fitSnow('momo', false).ok, 'not without a car');
{
  const d = JSON.parse(J(c));
  for (const [snow, off] of [[undefined, 1], [1, 2], [1, true]]) {
    d.cars.tsubame.snow = snow;
    d.cars.tsubame.snowOff = off;
    ok(!('snowOff' in new Career(d).state.cars.tsubame), `snowOff ${off} with snow ${snow} is dropped`);
  }
}
for (const v of [0, 2, 'yes', true, null]) {
  const d = JSON.parse(J(c));
  d.cars.tsubame.snow = v;
  ok(!('snow' in new Career(d).state.cars.tsubame), `snow ${JSON.stringify(v)} is dropped`);
}

// the events
const mine = EVENTS.filter(e => e.season),
  first = EVENTS.findIndex(e => e.season);
ok(mine.length === 8 && S.ORDER.every(s => mine.filter(e => e.season === s).length === 2), 'two events for each season');
// (what came later, js/legend.js, js/myths.js and js/lot.js, is added after them)
ok(EVENTS.slice(first).every(e => e.season || e.legend || e.myth || e.only || e.far || e.hot || e.duty || e.grand || e.typhoon || e.least === 'YY'), 'all of them at the end of EVENTS');
ok(mine.every(e => e.late && !e.boss), 'they count for nothing and none is a boss');
const cheapest = Math.min(...EVENTS.filter(e => !e.season && e.chapter === 2 && e.reward?.cash > 0).map(e => e.reward.cash));
ok(mine.every(e => e.reward.cash >= cheapest && e.reward.fans > 0), `no season event pays less than the cheapest of chapter 2 (${cheapest})`);
ok(mine.every(e => S.wetOf(e) === (e.season === 'winter' ? S.SNOW : e.rain ? 1 : 0)), 'their weather');
ok(EVENTS.filter(e => !e.season).every(e => S.wetOf(e) === (e.rain ? 1 : 0)), 'events from before keep their grip');
ok(S.SNOW > 1 && S.SNOW < 1.3 && S.TYRED < 0.4, 'snow is a little less grip than rain, snow tyres take most of it away');
const all = new Career({
  cash: 0,
  fans: 1e7,
  current: 'tsubame',
  cars: { tsubame: {} },
  done: Object.fromEntries(EVENTS.filter(e => e.boss).map(e => [e.id, { medal: 'gold', best: 90 }])),
});
for (const now of [null, ...S.ORDER]) {
  all.season = now;
  for (const e of mine) {
    const st = all.status(e.id).status;
    ok((st !== 'locked') === (e.season === now), `${e.id} in ${now}: ${st}`);
  }
}
all.season = 'winter';
ok(!('season' in all.toJSON()), 'the season of today is never saved');

// an older build: nothing it had may differ
if (process.argv[2]) {
  const old = await import(pathToFileURL(resolve(process.argv[2], 'js/career.js')));
  // the length on a street race's card may have been corrected since (tools/net.mjs checks it)
  const plain = list => JSON.stringify(list, (k, v) => (v?.city ? { ...v, dist: 0 } : v));
  ok(plain(old.EVENTS) === plain(EVENTS.slice(0, old.EVENTS.length)), 'every event of the older build, in its place');
  ok(
    EVENTS.slice(old.EVENTS.length).every(e => !old.EVENTS.some(o => o.id === e.id)),
    'and only new ones after them',
  );
  ok(plain(Object.keys(old.CAR_STATS).map(k => old.CAR_STATS[k])) === plain(Object.keys(old.CAR_STATS).map(k => CAR_STATS[k])), 'cars');
}
console.log(bad ? bad + ' wrong' : 'seasons: all well');
process.exit(bad ? 1 : 0);
