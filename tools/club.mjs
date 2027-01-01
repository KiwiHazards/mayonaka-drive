// node tools/club.mjs : house mode in Node (exits with 1). When it opens, its switches in the save, broken saves, the house stations
// with the door shut and open, favourites and a station that another save has not opened, and that `reads` takes the save.
import { Career } from '../js/career.js';
import { NEED, TRIPS, cleanClub, clubOf, isOpen, medals, setClub } from '../js/club.js';
import { STATIONS, FAV, KEY, createRadio } from '../js/radio.js';
import { reads } from '../js/readable.js';
import { EVENTS } from '../js/career.js';
import Music from '../js/music.js';

let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  console.log(x ? 'ok  ' : 'FAIL', what);
};
const ids = EVENTS.filter(e => e.chapter === 1 && !e.only && !e.late).map(e => e.id),
  done = n => Object.fromEntries(EVENTS.slice(0, n).map(e => [e.id, { medal: 'bronze', best: 99 }]));

// ---------- the door ----------
ok(!isOpen({}) && !isOpen(null) && !isOpen({ done: done(NEED - 1) }) && isOpen({ done: done(NEED) }), `${NEED} medals open it, ${NEED - 1} do not`);
ok(medals({ done: { a: { medal: null }, b: null, c: { medal: 'gold' } } }) === 1, 'an event without a medal does not count');
ok(ids.length + EVENTS.filter(e => e.chapter === 2 && !e.only && !e.late).length >= NEED, 'there are enough events for it in the first two chapters');
const shut = { done: done(3) };
ok(!setClub(shut, 'on', true) && !shut.club && !clubOf({ ...shut, club: { on: 1 } }).on, 'it cannot be switched on before, nor by a save that says so');

// ---------- the switches ----------
const s = { done: done(NEED) };
ok(JSON.stringify(clubOf(s)) === '{"open":true,"on":false,"vivid":false,"trip":"full"}', 'open, and off until somebody wants it');
ok(clubOf(s, true).trip === 'soft', 'soft to begin with where less motion is asked for');
setClub(s, 'on', true);
ok(clubOf(s).on && clubOf(s).vivid, 'on, with vivid colours');
setClub(s, 'plain', true);
ok(!clubOf(s).vivid && clubOf(s).on, 'the colours by themselves');
for (const t of TRIPS) ok((setClub(s, 'trip', t), clubOf(s, true).trip === t), `nitro: ${t}, whatever the device asks for`);
setClub(s, 'trip', 'nonsense');
ok(TRIPS.includes(clubOf(s).trip), 'an unknown choice falls back');
for (const k of ['on', 'plain']) setClub(s, k, false);
ok(!('club' in s), 'nothing is kept when nothing differs from the standard');

// ---------- the save ----------
const junk = [null, undefined, 0, 1, '', 'on', [], [1], {}, { on: true }, { on: 1, x: 2 }, { trip: 'hard' }, { trip: {} }, { plain: 1, told: 1 }, NaN];
ok(
  junk.every(j => {
    const c = cleanClub(j);
    return c === null || Object.entries(c).every(([k, v]) => (k === 'trip' ? TRIPS.includes(v) : ['on', 'plain', 'told'].includes(k) && v === 1));
  }),
  'broken switches are dropped',
);
const career = new Career({ cash: 5000, done: done(NEED), club: { on: 1, trip: 'soft', junk: 4 } });
ok(JSON.stringify(career.state.club) === '{"on":1,"trip":"soft"}', 'a save brings them back');
const text = JSON.parse(JSON.stringify(career.state));
ok(reads(text), 'this copy of the game reads that save whole');
ok(!('club' in new Career({ cash: 5000, done: done(4) }).state), 'an old save gets no new field');
const nine = new Career({ cash: 5000, cars: { tsubame: { parts: {} } }, current: 'tsubame', done: done(NEED - 1) }),
  next = EVENTS.slice(NEED - 1).find(e => e.par || e.parFn || e.type === 'time' || e.type === 'race');
const r = nine.finish(next.id, { pos: 1, time: 1, score: 1e7, caught: false });
ok(!r.medal || r.unlocked.filter(u => u.id === 'club').length === 1, `the medal that opens it says so (${next.id}: ${r.medal})`);
ok(!!r.medal === isOpen(nine.state), 'and it is open then');
if (r.medal) ok(!nine.finish(next.id, { pos: 1, time: 1, score: 1e7 }).unlocked.some(u => u.id === 'club'), 'only once');

// ---------- the stations ----------
const T = Music.TRACKS,
  club = STATIONS.filter(x => x.club);
ok(club.length === 2 && club.every(x => x.songs.length === 3), 'two house stations with three songs each');
const make = (open, stored) => {
  const m = new Map(stored ? [[KEY, JSON.stringify(stored)]] : []),
    P = { track: 0, on: true, tune: i => (P.track = i), start() {}, hush() {} },
    door = { open },
    radio = createRadio({ P, tracks: T, store: { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, club: () => door.open });
  return { P, radio, door };
};
{
  const { P, radio, door } = make(false);
  radio.enter();
  const met = new Set();
  for (let i = 0; i < 20; i++) (radio.station(1), met.add(radio.now().station.id));
  ok(club.every(x => !met.has(x.id)) && met.size === STATIONS.length - 2, 'with the door shut the keys pass them by');
  ok(club.every(x => !radio.choose(x.id) && !radio.list(x.id).length), 'and they cannot be chosen');
  door.open = true;
  met.clear();
  for (let i = 0; i < 20; i++) (radio.station(1), met.add(radio.now().station.id));
  ok(met.size === STATIONS.length, 'with the door open all of them come round');
  radio.choose('deep');
  const n = Music.TRACKS[P.track];
  ok(n.mode === 'house' && radio.turn(1e9) && T[P.track].mode === 'house' && T[P.track] !== n, 'one house song follows another');
}
for (const stored of [
  { station: 'rave', song: club[1].songs[1], fav: [], auto: true, race: true },
  { station: FAV, song: club[0].songs[0], fav: [club[0].songs[0]], auto: true, race: true },
  { station: FAV, song: club[0].songs[0], fav: [club[0].songs[0], 'Desk Lamp'], auto: true, race: true },
]) {
  const { P, radio } = make(false, stored);
  P.track = T.findIndex(t => t.title === stored.song);
  radio.enter();
  ok(T[P.track].mode !== 'house' && radio.list(radio.state.station).includes(radio.state.song), `another save, door shut, ${stored.station} stored: something else plays (${T[P.track].title})`);
  for (let i = 0; i < 9; i++) (radio.song(1), radio.skip(1), radio.station(-1));
  ok(T[P.track].mode !== 'house', 'and no key leads there');
}
console.log(bad ? `${bad} FAILED` : 'house mode ok');
process.exit(bad ? 1 : 0);
