// node tools/radio.mjs : the radio stations in Node (exits with 1). Every tune belongs to one station and every station has three,
// bars are sixteen sixteenths, notes stay in their instrument's range and mostly in the chord or its scale, songs follow on as
// the panel promises, and broken settings are dropped.
import Music from '../js/music.js';
import { TUNES } from '../js/tunes.js';
import { CLUB } from '../js/clubtunes.js';
import { STATIONS, FAV, KEY, CASUAL_RADIO, clean, createRadio, songSteps, BAND } from '../js/radio.js';

let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  console.log(x ? 'ok  ' : 'FAIL', what);
};
const T = Music.TRACKS,
  titles = T.map(t => t.title);

// ---------- stations ----------
ok(STATIONS.filter(s => !s.club).length >= 5 && STATIONS.length <= 11, `${STATIONS.length} stations`);
ok(STATIONS.every(s => s.songs.every(x => (T.find(t => t.title === x)?.mode === 'house') === !!s.club)), 'house is played on the house stations and nowhere else');
for (const s of STATIONS) ok(s.songs.length >= 3 && s.songs.every(x => titles.includes(x)), `${s.name}: ${s.songs.length} songs, all there`);
ok(
  titles.every(t => STATIONS.filter(s => s.songs.includes(t)).length === 1),
  `all ${titles.length} tunes are on exactly one station`,
);
ok(
  STATIONS.every((s, i) => +s.freq > BAND[0] && +s.freq < BAND[1] && (!i || +s.freq - STATIONS[i - 1].freq >= 0.8)),
  'frequencies rise along the dial, 0.8 MHz or more apart',
);
ok(CASUAL_RADIO === false, 'casual mode does not have the radio');
ok(T.slice(0, 3).every(t => !t.mode) && T[0].title === 'Last Exit, Roppongi', "casual's three tunes are the first three");
ok(T.slice(6).every(t => t.extra) && T.slice(0, 6).every(t => !t.extra), 'new tunes are kept out of race and menu music');

// ---------- the new tunes, bar by bar ----------
const QUAL = { maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], 13: [0, 4, 7, 10, 14, 21], '7s9': [0, 4, 7, 10, 15], m7b5: [0, 3, 6, 10], '7b9': [0, 4, 7, 10, 13], m7: [0, 3, 7, 10], m: [0, 3, 7, 14], add9: [0, 4, 7, 14], sus: [0, 5, 7, 10] };
const SCALE = { maj9: [0, 2, 4, 6, 7, 9, 11], m9: [0, 2, 3, 5, 7, 9, 10], m7: [0, 2, 3, 5, 7, 8, 10], 13: [0, 2, 4, 5, 7, 9, 10], '7b9': [0, 1, 4, 5, 7, 8, 10], '7s9': [0, 3, 4, 6, 7, 8, 10], m7b5: [0, 1, 3, 5, 6, 8, 10], m: [0, 2, 3, 5, 7, 8, 10], add9: [0, 2, 4, 5, 7, 9, 11], sus: [0, 2, 5, 7, 9, 10] };
const RANGE = { sax: [55, 89], horn: [55, 86], vibes: [60, 96], synth: [55, 93], keys: [55, 86], bell: [57, 89], organ: [55, 89], piano: [55, 89], vox: [53, 86], saw: [57, 91], strings: [57, 91], whistle: [64, 94] };
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = s => {
  const m = /^([A-G])([#b]?)(\d)$/.exec(s);
  return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1);
};
// the text as written, since music.js turns it into notes and quietly takes what does not add up
const fs = await import('fs'),
  src = ['tunes', 'clubtunes'].map(f => fs.readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8')).join('\n');
const written = [...src.matchAll(/'((?:(?:-|[A-G][#b]?\d)\.\d+)(?: (?:-|[A-G][#b]?\d)\.\d+)*)'/g)].map(m => m[1]);
ok(written.length > 150, `${written.length} bars of melody written`);
ok(
  written.every(b => b.split(' ').reduce((a, t) => a + +t.split('.')[1], 0) === 16),
  'every bar is sixteen sixteenths long',
);
ok(TUNES.length >= 9 && CLUB.length === 24, `${TUNES.length} new tunes, ${CLUB.length} for the house stations`);
ok(CLUB.every(t => t.freq === STATIONS.find(s => s.songs.includes(t.title))?.freq), 'house songs carry the frequency of their station');
// of the eighteen that are won no two share tempo, key and way of playing, nor a bar-for-bar tune
const won = CLUB.slice(6);
ok(new Set(won.map(t => [t.feel, t.bpm].join())).size === won.length && new Set(won.map(t => JSON.stringify(t.S.B.m))).size === won.length, 'no two of the eighteen records are alike');
for (const tr of [...TUNES, ...CLUB]) {
  const lead = tr.mode === 'menu' ? 'vibes' : tr.mode === 'race' ? 'synth' : tr.lead,
    range = RANGE[lead];
  let out = 0,
    notes = 0,
    inside = 0,
    total = 0,
    shape = !!range && tr.pent.length === 5 && tr.form.every(n => tr.S[n]);
  for (const [name, sec] of Object.entries(tr.S)) {
    shape &&= sec.c.length === 8 && sec.c.every(c => c.length === 2 && c.every(x => QUAL[x.q]));
    if (!sec.m) {
      shape &&= tr.mode === 'house' ? 'IAL'.includes(name) : name === 'S';
      continue;
    }
    shape &&= sec.m.length === 8;
    const [low, high] = RANGE[(name === 'D' && tr.calm) || lead] || [99, 0];
    sec.m.forEach((bar, i) => {
      for (const e of bar) {
        notes++;
        if (e.m < low || e.m > high) out++;
        const c = sec.c[i][e.s < 8 ? 0 : 1],
          pc = (((e.m - c.root) % 12) + 12) % 12;
        total += e.l;
        if (QUAL[c.q].some(x => x % 12 === pc) || SCALE[c.q].includes(pc)) inside += e.l;
      }
    });
  }
  ok(shape, `${tr.title}: 8-bar sections, known chords`);
  ok(!out && notes >= 30, `${tr.title}: ${notes} notes, ${out} out of the range of the ${lead}`);
  ok(inside / total >= 0.85, `${tr.title}: ${((100 * inside) / total).toFixed(1)}% of the time in chord or scale`);
}
ok(midi('A4') === 69, 'note names');

// ---------- how long a song plays ----------
for (const t of T) {
  const n = songSteps(t),
    sec = (n * 15) / t.bpm,
    once = (t.form.length * 128 * 15) / t.bpm;
  ok(n % 128 === 0 && sec / once > 1.7 && sec / once < 3.01 && sec > 90 && sec < 320, `${t.title}: ${Math.round(sec)} s, ${(sec / once).toFixed(1)} times through`);
}

// ---------- settings ----------
const store = init => {
  const m = new Map(init === undefined ? [] : [[KEY, init]]);
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m };
};
const sound = o => {
  const fine = o.station === null ? o.song === null : o.station === FAV ? o.fav.includes(o.song) : STATIONS.find(s => s.id === o.station)?.songs.includes(o.song);
  return (
    Object.keys(o).join() === 'station,song,fav,auto,race,follow,own' &&
    fine &&
    o.fav.every(t => titles.includes(t)) &&
    new Set(o.fav).size === o.fav.length &&
    typeof o.auto === 'boolean' &&
    typeof o.race === 'boolean' &&
    typeof o.follow === 'boolean' &&
    typeof o.own === 'boolean'
  );
};
const junk = [null, undefined, 0, -1, 1e99, NaN, '', 'x', 'city', FAV, true, false, [], {}, ['Desk Lamp', 'Desk Lamp', 'nothing', 5], 'Desk Lamp', '__proto__', 'constructor', 'toString'];
const pick = () => junk[(Math.random() * junk.length) | 0];
let broken = 0;
for (let i = 0; i < 5000; i++) {
  const o = i % 10 ? { station: pick(), song: pick(), fav: pick(), auto: pick(), race: pick(), follow: pick(), own: pick() } : pick();
  if (!sound(clean(o))) broken++;
}
ok(!broken, `5000 broken settings, ${broken} got through`);
for (const text of ['{', 'null', '[]', '"a"', '{"station":"favourites","fav":1}']) {
  const r = createRadio({ P: { track: 0, tune() {} }, tracks: T, store: store(text) });
  if (!sound(r.state)) ok(false, 'stored text ' + text);
}
ok(true, 'unreadable storage is taken as nothing');
const none = createRadio({ P: { track: 0, tune() {} }, tracks: T, store: null });
none.enter();
none.heart();
ok(none.state.fav.length === 1, 'works with no storage at all');

// ---------- the rules ----------
const P = { track: 0, on: true, how: [], tune(i, how) {
  this.track = i;
  this.how.push(how);
} };
const mem = store();
let r = createRadio({ P, tracks: T, store: mem });
r.enter();
ok(r.state.station === 'city' && r.state.song === T[0].title && !P.how.length, 'first time: what is playing stays, on its station');
r.choose('study');
ok(T[P.track].title === 'Desk Lamp' && P.how.at(-1) === undefined, 'a preset changes station, with the tuning noise');
r.song(1);
ok(T[P.track].title === 'Rain on the Balcony' && P.how.at(-1) === 'song', 'next song, without it');
r.choose('city');
r.choose('study');
ok(T[P.track].title === 'Rain on the Balcony', 'a station is where you left it');
r.song(-1);
r.song(-1);
ok(T[P.track].title === 'Page Forty Two', 'previous song goes round');
const steps = songSteps(T[P.track]);
ok(!r.turn(steps - 1) && r.turn(steps) && T[P.track].title === 'Desk Lamp' && P.how.at(-1) === 'join', 'a song follows by itself when its time is up');
r.set('auto', false);
ok(!r.turn(1e6), 'not with "Next song by itself" off');
r.set('auto', true);
ok(!r.choose(FAV), 'Favourites with no hearts does nothing');
r.heart('Bayshore Blue');
r.heart('Shibaura Duel');
ok(r.choose(FAV) && T[P.track].title === 'Bayshore Blue', 'Favourites plays a hearted song');
const seen = [];
for (let i = 0; i < 4; i++) {
  r.song(1);
  seen.push(T[P.track].title);
}
ok(seen.join() === 'Shibaura Duel,Bayshore Blue,Shibaura Duel,Bayshore Blue', 'and only those');
r.heart('Bayshore Blue');
r.heart('Shibaura Duel');
ok(r.state.station === 'jazz' && sound(r.state), 'the last heart taken back leaves a real station');
r.choose('express');
r = createRadio({ P, tracks: T, store: mem });
ok(r.state.station === 'express' && r.state.auto && r.state.race, 'remembered on the device');
P.track = 1;
r.enter();
ok(T[P.track].title === 'Tatsumi Overtake', 'back as it was left');
r.leave();
ok(P.track === 1, 'the title gets back the casual tune it had');
ok(!r.turn(1e6), 'no song follows on outside the campaign');
r.enter();
r.over = true;
ok(!r.turn(1e6), 'nor during race music');
const all = new Set();
r.over = false;
r.heart('Desk Lamp');
for (let i = 0; i < STATIONS.length + 1; i++) {
  r.station(1);
  all.add(r.now().preset);
}
ok(all.size === STATIONS.length + 1, 'previous and next station go along the dial, Favourites too');

// ---------- the player's own music ----------
const did = [];
Object.assign(P, { hush: on => did.push(on ? 'hush' : 'back'), start: () => did.push('start') });
P.tune = function (i) {
  this.track = i;
  did.push('tune');
};
r.own(true);
ok(r.state.own && did.join() === 'hush', 'my own music: the game goes quiet');
r = createRadio({ P, tracks: T, store: mem });
did.length = 0;
r.enter();
ok(r.state.own && did[0] === 'hush' && !did.includes('start'), 'and stays so the next time');
did.length = 0;
r.leave();
ok(r.state.own && did[0] === 'back', 'casual mode knows nothing of it');
r.enter();
did.length = 0;
r.station(1);
ok(!r.state.own && did.join() === 'back,start,tune', 'choosing a station brings the radio back, playing before it tunes');

console.log(bad ? `${bad} FAILED` : 'all passed');
process.exit(bad ? 1 : 0);
