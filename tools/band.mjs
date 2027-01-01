// The band that follows your driving (js/bandleader.js, js/music.js), in Node: which parts play when over made-up drives
// and one recorded in the game (tools/banddrive.json, made by tools/page/band.js PART=record), the four-bar rule, the
// notes of the solo against the chords, playing on the beat and its fans, and that without the band every tune is played
// exactly as before (give an older build to compare with). Exits with 1.
//   node tools/band.mjs [OLD_DIR] [TABLE=1]
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import Music from '../js/music.js';
import { PARTS, HOLD, WINDOW, PACE, createLeader, createGroove, onTime, tones, beatFans } from '../js/bandleader.js';
import { SCENES, recorded, perform } from './bandscenes.js';

const here = path.dirname(fileURLToPath(import.meta.url)),
  args = process.argv.slice(2),
  oldDir = args.find(a => !a.includes('=')),
  table = args.includes('TABLE=1');
let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  console.log((x ? 'ok   ' : 'FAIL ') + what);
};

// ---------- a band that only writes down what it is asked to play ----------
const NAMES =
  'keys gtr bass pad sax horn vibes kick snare rim brush hat ride slap upright clav brass synth thump tom crash sweep shaker tamb conga four clap tick block low stab piano organ bell air acid rise sub vox saw strings whistle hiss filt space'.split(
    ' ',
  );
function fake(log) {
  const gain = () => ({ gain: { setTargetAtTime() {} } }),
    lane = () => ({ g: gain(), r: gain() });
  return {
    I: Object.fromEntries(NAMES.map(k => [k, (...a) => log.push([k, ...a])])),
    L: { base: lane(), comp: lane(), lead: lane(), extra: lane() },
    X: {},
    ix: null,
    ixTo: 0.7,
  };
}
const DRUMS = new Set(['kick', 'snare', 'rim', 'hat', 'thump', 'tom', 'crash']);
const drive = JSON.parse(fs.readFileSync(path.join(here, 'banddrive.json'))),
  scenes = { ...SCENES, drive: recorded(drive) };
const tunes = Music.TRACKS;

// first, before anything has been played: the first three tunes remember where their last solo ended
if (oldDir) {
  const old = (await import(pathToFileURL(path.resolve(oldDir, 'js/music.js')).href)).default;
  const rnd = Math.random;
  const play = (M, tr) => {
    let seed = 1;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const log = [],
      b = fake(log),
      copy = { ...tr };
    for (let n = 0; n < 1200; n++) M.step(b, copy, n, n / 8);
    Math.random = rnd;
    return JSON.stringify(log);
  };
  const differ = old.TRACKS.filter(o => play(old, o) !== play(Music, tunes.find(t => t.title === o.title))).map(t => t.title);
  ok(!differ.length, `without the band all ${old.TRACKS.length} tunes play note for note as in the older build ${differ.join(', ')}`);
}

// ---------- the rules, for every tune over every drive ----------
let spells = 0,
  short = [],
  away = [],
  midbar = 0,
  notes = 0,
  wrong = [],
  across = 0,
  late = 0,
  soloTunes = new Set();
const heard = {};
for (const [name, scene] of Object.entries(scenes))
  for (const tr of tunes) {
    const leader = createLeader(),
      log = [],
      b = fake(log),
      S = 60 / tr.bpm / 4,
      state = Object.fromEntries(PARTS.map(p => [p, { on: null, since: 0, nitro: false }])),
      bars = [];
    let quiet = 0, // sixteenths since the car slid
      nitroBar = false,
      sec = null;
    perform(leader, tr, Music.chordAt, scene, (n, t, parts, car, abs) => {
      const s = abs % 16,
        bar = (n / 16) | 0;
      if (car.nitro) nitroBar = true;
      if (s === 0)
        sec = bars[bar] = { t, level: leader.level, on: PARTS.filter(leader.has), solo: 0, hunted: false, tune: 0, steps: 0, calls: new Set() };
      sec.hunted ||= car.hunted;
      // the tune sounds: its part is up, or the sax is standing in for it
      sec.tune += !parts || parts.tune > 0 || !!parts.soloing;
      sec.steps++;
      for (const p of PARTS) {
        const q = state[p],
          on = leader.has(p);
        if (q.on === null) ((q.on = on), (q.since = -99));
        else if (on !== q.on) {
          if (s) midbar++;
          const lasted = bar - q.since;
          if (q.on) (spells++, lasted < HOLD && short.push(`${name} ${tr.title} ${p} ${lasted} bars`));
          else if (lasted < HOLD && !nitroBar) away.push(`${name} ${tr.title} ${p} ${lasted} bars`);
          ((q.on = on), (q.since = bar));
        }
      }
      if (s === 0) nitroBar = !!car.nitro;
      quiet = car.sliding ? 0 : quiet + 1;
      const note = parts?.solo;
      if (note) {
        const c = Music.chordAt(tr, abs);
        notes++;
        sec.solo++;
        soloTunes.add(tr.title);
        if (!tones(c).includes(note.m % 12)) wrong.push(`${tr.title} bar ${bar} step ${s}: ${note.m} on ${c.root}:${c.q}`);
        if (note.l < 1 || s + note.l > (s < 8 ? 8 : 16)) across++;
        // half a second of grace for changing sides, and at most a beat to the closing note
        if (quiet * S > 0.5 + 4 * S + 0.2) late++;
      }
      log.length = 0;
      b.parts = parts;
      Music.step(b, tr, abs, t);
      for (const [k] of log) sec.calls.add(k);
    });
    (heard[name] ||= {})[tr.title] = bars;
  }
ok(!short.length, `no part comes and goes within ${HOLD} bars (${spells} spells ended)${short.length ? ': ' + short.slice(0, 5).join('; ') : ''}`);
ok(!away.length, `no part stays away less than ${HOLD} bars unless nitro calls it back${away.length ? ': ' + away.slice(0, 5).join('; ') : ''}`);
ok(!midbar, `parts only change on a bar line (${midbar} elsewhere)`);
ok(notes > 500 && !wrong.length, `every solo note fits its chord (${notes} notes, ${wrong.length} wrong) ${wrong.slice(0, 3).join('; ')}`);
ok(!across, `no solo note is held into the next chord (${across})`);
ok(!late, `the solo ends with the slide (${late} notes late)`);
ok(soloTunes.size === tunes.length, `every one of the ${tunes.length} tunes has its solo`);

const T = 'Sodium Lamp Avenue';
const bars = name => heard[name][T];
const at = (name, t) => bars(name).findLast(x => x.t <= t);
const share = list => list.reduce((a, x) => a + x.tune, 0) / list.reduce((a, x) => a + x.steps, 0);
// the player who picks a song hears it: every tune, over every drive, outside a chase
for (const name of Object.keys(scenes)) {
  const least = Math.min(...Object.values(heard[name]).map(list => share(list.filter(x => !x.hunted))));
  ok(least >= 0.9, `${name}: outside a chase the tune sounds ${(least * 100).toFixed(1)}% of the time or more`);
}
const sung = bars('drive').filter(x => !x.hunted);
const voiced = sung.filter(x => x.calls.has('sax')).length / sung.length;
ok(voiced >= 0.9, `${T} in the recorded drive: the sax is heard in ${(voiced * 100).toFixed(0)}% of the bars outside the chase`);

/** The band after half a minute at one speed */
const settled = (kmh, o = {}) => {
  const leader = createLeader();
  let parts;
  for (let n = 0; n < 16 * 14; n++) {
    leader.drive(1 / 8, { v: kmh / 3.6, ...o });
    parts = leader.step(n % 16, Music.chordAt(tunes[0], n));
  }
  return { on: PARTS.filter(leader.has).join(), lifted: leader.lifted, parts: { ...parts } };
};
const stand = settled(0);
ok(stand.on === 'bass,brush,keys,tune' && stand.parts.tune < 0.9, 'standing still: bass, brushes, keys and the tune a little further back');
ok(settled(40).on === 'bass,brush,keys,tune', 'at 40 km/h the same');
ok(settled(60).on.includes('drums'), 'the full kit by 60 km/h');
ok(settled(85).on === 'bass,drums,keys,guitar,tune', 'the guitar by 85');
ok(settled(130).on === 'bass,drums,keys,guitar,tune,colour' && !settled(130).lifted, 'pad, ride and small things by 130');
ok(settled(175).lifted && settled(175).parts.bass > 1 && settled(60, { nitro: true }).lifted, 'everything up a little at 170 and with nitro');
ok(
  settled(45, { pace: PACE[3] }).on.includes('drums') && settled(62, { pace: PACE[3] }).on.includes('guitar') && !settled(45).on.includes('drums'),
  'downtown and the pass build up at their own, lower speeds',
);
ok(
  bars('cruise').every(x => x.on.join() === 'bass,drums,keys,guitar,tune' && !x.solo),
  'cruising: the song as it is on the radio, without pad and ride',
);
ok(bars('cruise').every(x => ['bass', 'keys', 'gtr', 'sax', 'kick'].every(k => x.calls.has(k))), 'and that is what is played');
ok(at('fast', 39).on.join() === 'bass,drums,keys,guitar,tune,colour', 'nitro: the whole band');
ok(bars('slide').filter(x => x.solo).length >= 4 && !at('slide', 1).solo && !at('slide', 40).solo, 'a long slide brings the sax, a short one does not');
const hunt = bars('chase').filter(x => x.t > 6 && x.t < 44);
ok(
  hunt.some(x => x.on.join() === 'bass') && at('chase', 22).on.join() === 'bass,drums' && at('chase', 43).on.join() === 'bass,drums,guitar',
  'hunted: the bass alone, then drums, a guitar when it gets serious',
);
ok(at('chase', 54).on.includes('tune'), 'and the tune is back when it is over');

// ---------- without the band, or with it standing aside ----------
const free = createLeader();
free.free = true;
let asides = 0;
for (let n = 0; n < 640; n++) (free.drive(1 / 8, SCENES.chase.at(n / 8)), free.step(n % 16, Music.chordAt(tunes[0], n)) && asides++);
ok(!asides && free.breath === 1, 'switched off, the leader says nothing and the lamps are as before');
const leaving = createLeader();
const before = [];
for (let n = 0; n < 96; n++) {
  if (n === 70) leaving.free = true;
  leaving.drive(1 / 8, SCENES.cruise.at(0));
  before.push(!!leaving.step(n % 16, Music.chordAt(tunes[0], n)));
}
ok(before[79] && !before[80], 'the whole band comes back at the next bar line, not in the middle of one');

// ---------- on the beat ----------
const P0 = 60 / 108;
ok(
  onTime(10 * P0 + 0.08, 0, 0, P0) && onTime(10 * P0 - 0.08, 0, 0, P0) && !onTime(10 * P0 + 0.1, 0, 0, P0) && !onTime(10 * P0 - 0.1, 0, 0, P0),
  `on time is ${WINDOW * 1000} ms either side of the beat`,
);
ok(onTime(10 * P0 + 0.2, 0.2, 0, P0) && !onTime(10 * P0, 0.2, 0, P0), 'a late speaker is allowed for');
ok([1, 2, 3, 4, 5, 6, 9, 12, 30].map(beatFans).join() === '0,0,20,0,0,40,60,60,60', 'every third in a row pays fans, never more than 60');
let on = true;
const pops = [],
  camp = {
    mode: 'roam',
    manual: false,
    body: { speed: 30, beta: 0, u: 30, burning: false, shifted: 0 },
    police: { state: 'calm', heat: 0 },
    career: { state: { fans: 100, cash: 0 } },
    rewind: { bank: (c, f) => (camp.banked = (camp.banked || 0) + f) },
    E: { P: { onBeat: () => on }, pop: m => pops.push(m) },
  },
  g = createGroove(camp);
g.hit();
ok(!pops.length, 'switched off, nothing counts');
g.on = true;
for (let i = 0; i < 3; i++) g.hit();
ok(camp.career.state.fans === 120 && camp.banked === 20 && g.row === 3, 'three in a row: 20 fans, noted for a rewind');
on = false;
g.hit();
ok(camp.career.state.fans === 120 && g.row === 0 && pops.length === 3, 'off the beat: no penalty and nothing said, the row starts again');
on = true;
const slide = (secs, beta) => {
  camp.body.beta = beta;
  for (let i = 0; i < secs * 60; i++) g.step(1 / 60);
};
slide(1, 0);
slide(1, 0.4);
ok(g.row === 1, 'the start of a slide counts once');
slide(0.3, 0);
slide(1, 0.4);
ok(g.row === 1, 'a swing from side to side is not a new start');
camp.body.shifted = 1;
g.step(1 / 60);
ok(g.row === 1, 'an automatic gear change does not count');
camp.manual = true;
g.step(1 / 60);
camp.body.shifted = 0;
ok(g.row === 2, 'your own gear change does');
slide(13, 0);
ok(g.row === 0, 'twelve seconds without one and the row is over');
slide(1, 0.4);
slide(1, 0);
const was = g.row;
g.hold();
camp.body.beta = 0.4;
g.step(1 / 60);
ok(g.row === was, 'a slide found again after a rewind is not a new one');

// ---------- the table ----------
console.log(`\n${T} over the drive recorded in the game (${scenes.drive.seconds.toFixed(0)} s), one letter a bar:`);
const list = heard.drive[T];
for (const p of PARTS) console.log(p.padEnd(7) + list.map(x => (x.on.includes(p) ? '#' : '.')).join(''));
console.log('sax    ' + list.map(x => (x.solo ? 'S' : '.')).join(''));
if (table)
  for (const [name, t] of Object.entries(heard))
    for (const x of t[T]) console.log(name, x.t.toFixed(1), x.level.toFixed(2), x.on.join(' '), x.solo ? `solo ${x.solo}` : '');
console.log(bad ? `${bad} failed` : 'all pass');
process.exit(bad ? 1 : 0);
