// The house campaign: a building with no sign, six floors, three nights on each. A night is a set played on the road: what you do in the
// car brings people on to the floor. Win it and the record that was playing is yours; some nights and the stars give colours and light
// shows too. Pure (Node: tools/club.mjs). On the road: js/gig.js. The screens: js/club-screen.js. The look of each: js/club-look.js.
import { hasAll } from './warehouse.js';

/** Colours of the whole picture. from: the night that gives it, or stars: how many stars. Neither: there from the start */
export const TINTS = [
  { id: 'plain', name: 'As always', jp: 'いつもの', line: 'Tokyo as it is.', c: ['#1b1830', '#8a6a5a', '#ffd9a0'] },
  { id: 'vivid', name: 'Vivid', jp: '鮮やか', line: 'Everything a little too much.', c: ['#2a1466', '#ff4f9a', '#5fe0ff'] },
  { id: 'blue', name: 'Blueprint', jp: '青写真', line: 'White lines on deep blue.', c: ['#06194a', '#2a6ad0', '#e8f4ff'], from: 'deep2' },
  {
    id: 'ultra',
    name: 'Blacklight',
    jp: 'ブラックライト',
    line: 'Only what glows, glows.',
    c: ['#14042e', '#8a2bff', '#7dffea'],
    stars: 6,
  },
  {
    id: 'sodium',
    name: 'Sodium',
    jp: 'ナトリウム灯',
    line: 'One lamp colour for the whole city.',
    c: ['#1a0c04', '#d9741a', '#ffe0a0'],
    from: 'alley2',
  },
  {
    id: 'riso',
    name: 'Two inks',
    jp: '二色刷り',
    line: 'Printed like a flyer, pink over teal.',
    c: ['#0f4a5a', '#ff5a7a', '#fff3dc'],
    stars: 15,
  },
  {
    id: 'sakura',
    name: 'Night blossom',
    jp: '夜桜',
    line: 'Rose in the lights, plum in the dark.',
    c: ['#2a0c2c', '#e0629a', '#ffe3ee'],
    from: 'disco2',
  },
  { id: 'silver', name: 'Silver', jp: '銀と赤', line: 'Black and white. The red stays.', c: ['#0c0c10', '#9a9aa4', '#ff3b3b'], stars: 27 },
  { id: 'acid', name: 'Acid', jp: 'アシッド', line: 'Yellow, green and no apology.', c: ['#102008', '#7ad01a', '#f4ff5a'], from: 'rave2' },
  {
    id: 'infra',
    name: 'Infrared',
    jp: '赤外線',
    line: 'Warm things burn, cold things sink.',
    c: ['#0a0a4a', '#e0305a', '#ffe85a'],
    stars: 40,
  },
  {
    id: 'lagoon',
    name: 'Deep water',
    jp: '深海',
    line: 'The city, thirty metres down.',
    c: ['#02181f', '#0f8a8a', '#b8fff0'],
    from: 'dub2',
  },
  { id: 'dawn', name: 'First light', jp: '曙', line: 'Peach above, blue below.', c: ['#1a2a5a', '#ff9a6a', '#ffe8c0'], from: 'trance2' },
  {
    id: 'hands',
    name: 'Hands up',
    jp: '手をあげて',
    line: 'Warehouse light, out on the street.',
    c: ['#1a0a38', '#f0409a', '#d4ff6a'],
    floor: true,
  },
  { id: 'gold', name: 'Gold leaf', jp: '金箔', line: 'Every star in the house.', c: ['#0c0804', '#b8861a', '#fff0b0'], stars: 54 },
];
/** What nitro draws. How strongly is the switch `trip` in js/club.js */
export const SHOWS = [
  { id: 'mirror', name: 'Six mirrors', jp: '万華鏡', line: 'The edges fold and turn.' },
  { id: 'liquid', name: 'Oil and water', jp: '油と水', line: 'Slow coloured pools.', from: 'deep3' },
  { id: 'prism', name: 'Prism', jp: 'プリズム', line: 'Every light comes apart into colours.', from: 'alley3' },
  { id: 'ball', name: 'Mirrorball', jp: 'ミラーボール', line: 'Spots of light drift round you.', from: 'disco3' },
  { id: 'grid', name: 'Laser grid', jp: 'レーザー格子', line: 'Green lines, all the way out.', from: 'rave3' },
  { id: 'rings', name: 'Ripples', jp: '波紋', line: 'One ring for each beat.', from: 'dub3' },
  { id: 'rays', name: 'Sunrise', jp: '御来光', line: 'Light from behind the road.', from: 'trance3' },
];

/** What a floor likes best. It counts three times there. moves: names as js/chains.js and `feat` know them */
export const LIKES = {
  mix: { name: 'Every move', tip: 'Never the same move twice. A new one counts three times.' },
  close: {
    name: 'Close passes',
    tip: 'Pass traffic as near as you dare.',
    moves: ['Near miss', 'Near miss, head-on', 'By a whisker', 'Between two cars', 'Weave'],
  },
  slide: {
    name: 'Drifts',
    tip: 'Go sideways, and stay there.',
    moves: ['Drift', 'Clean switch', 'Clean hold', 'One long slide', 'Slide round the corner'],
  },
  fast: { name: 'Speed', tip: 'Nitro, slipstreams and flat out.', moves: ['Nitro', 'Flat out', 'Slipstream', 'Slingshot', 'Wrong side'] },
  clean: {
    name: 'Smooth driving',
    tip: 'Keep above 60 km/h and touch nothing. It builds as you go.',
    moves: ['Smooth', 'Clean kilometre'],
  },
  beat: { name: 'On the beat', tip: 'Passes and nitro in time with the kick count three times.' },
};

const night = (id, name, jp, song, secs, need) => ({ id, name, jp, song, secs, need });
/** From the bottom up. station: the radio station it opens (js/radio.js). need: people for one, two and three stars */
export const FLOORS = [
  {
    id: 'deep',
    level: 'B2',
    name: 'Basement Mirai',
    jp: '地下みらい',
    colour: '#5fc8ff',
    station: 'deep',
    like: 'mix',
    dj: 'Shinobu',
    says: 'Nobody comes down here by accident. Show me you can keep a floor.',
    nights: [
      night('deep1', 'Doors open', '開場', 'Umbrella Stand', 80, [40, 80, 140]),
      night('deep2', 'Low ceiling', '低い天井', 'Ice in the Glass', 90, [60, 110, 180]),
      night('deep3', 'Lights down', '消灯', "Someone Else's Lighter", 100, [80, 145, 230]),
    ],
  },
  {
    id: 'alley',
    level: 'B1',
    name: 'Alley Two-Step',
    jp: '裏通り',
    colour: '#ffd84a',
    station: 'alley',
    like: 'close',
    dj: 'Minato',
    says: 'This alley is as wide as your mirrors. Use all of it.',
    nights: [
      night('alley1', 'Squeeze past', 'すり抜け', 'Vending Machine Light', 90, [60, 110, 180]),
      night('alley2', 'Puddle jump', '水たまり', 'Skip the Puddle', 90, [75, 135, 215]),
      night('alley3', 'Shutters', 'シャッター', 'Shutter Half Down', 100, [95, 170, 270]),
    ],
  },
  {
    id: 'disco',
    level: '1F',
    name: 'Mirrorball FM',
    jp: 'ミラーボール',
    colour: '#ff8fe0',
    station: 'disco',
    like: 'slide',
    dj: 'Lumi',
    says: 'Darling, nobody ever danced in a straight line.',
    nights: [
      night('disco1', 'Silver shoes', '銀の靴', 'Platform Boots', 90, [70, 130, 210]),
      night('disco2', 'Under the ball', '球の下', 'Silver Ceiling', 100, [90, 165, 260]),
      night('disco3', 'Last photograph', '最後の一枚', 'One More Photograph', 110, [115, 205, 320]),
    ],
  },
  {
    id: 'rave',
    level: '2F',
    name: 'Warehouse 88',
    jp: '倉庫放送',
    colour: '#c8ff4a',
    station: 'rave',
    like: 'fast',
    dj: 'Gantry',
    says: 'No clock on the wall, no brakes on the truck. Go.',
    nights: [
      night('rave1', 'Loading bay', '搬入口', 'Forklift Ballet', 90, [80, 150, 240]),
      night('rave2', 'Steam', '湯気', 'Whistle and Steam', 100, [105, 190, 300]),
      night('rave3', 'Fire exit', '非常口', 'Fire Exit Piano', 110, [130, 235, 365]),
    ],
  },
  {
    id: 'dub',
    level: '3F',
    name: 'Slow Tide',
    jp: '引き潮',
    colour: '#4fe0c8',
    station: 'dub',
    like: 'clean',
    dj: 'Nami',
    says: 'Breathe. The room can feel it when you flinch.',
    nights: [
      night('dub1', 'Harbour lamp', '港の灯', 'Buoy Seven', 100, [80, 150, 240]),
      night('dub2', 'Fog', '霧', 'Fog on the Quay', 110, [105, 190, 300]),
      night('dub3', 'Low water', '干潮', 'Low Water', 120, [135, 240, 370]),
    ],
  },
  {
    id: 'trance',
    level: 'RF',
    name: 'Platform Zero',
    jp: '零番線',
    colour: '#a58bff',
    station: 'trance',
    like: 'beat',
    dj: 'Hinode',
    says: 'The first train leaves from the roof. Drive in time and it takes you.',
    nights: [
      night('trance1', 'Timetable', '時刻表', 'First Train Out', 110, [110, 200, 310]),
      night('trance2', 'Window seat', '窓側', 'Window Seat to the Sun', 120, [140, 250, 385]),
      night('trance3', 'Sunrise set', '夜明け', 'Six Hours Ahead', 130, [175, 310, 475]),
    ],
  },
];
export const NIGHTS = FLOORS.flatMap(f => f.nights.map((n, i) => ({ ...n, floor: f.id, no: i })));
export const MAX_STARS = NIGHTS.length * 3;
export const nightOf = id => NIGHTS.find(n => n.id === id);
export const floorOf = id => FLOORS.find(f => f.id === id);
/** A record's night, or undefined for the six that came with the key to the door */
export const nightOfSong = title => NIGHTS.find(n => n.song === title);

// ---------------------------------------------------------------- what a save has. All of it reads `state.club.nights`: { id: stars }
export const starsOf = (state, id) => state?.club?.nights?.[id] || 0;
export const stars = state => NIGHTS.reduce((n, x) => n + starsOf(state, x.id), 0);
/** The next night of a floor opens when the one before is won, a floor when the last night of the one below is */
export const nightOpen = (state, id) => {
  const i = NIGHTS.findIndex(n => n.id === id);
  return i >= 0 && (i === 0 || starsOf(state, NIGHTS[i - 1].id) > 0);
};
export const floorOpen = (state, id) => nightOpen(state, floorOf(id)?.nights[0].id);
/** The night to play next: the first that is not won, or null when all are */
export const nextNight = state => NIGHTS.find(n => !starsOf(state, n.id)) || null;
/** Is this song to be had? True for every song that no night gives */
export const hasSong = (state, title) => {
  const n = nightOfSong(title);
  return !n || starsOf(state, n.id) > 0;
};
/** floor: for every move of the skill floor (js/warehouse.js) */
const got = (state, x) => (x.floor ? hasAll(state) : x.from ? starsOf(state, x.from) > 0 : x.stars ? stars(state) >= x.stars : true);
export const hasTint = (state, id) => TINTS.some(t => t.id === id && got(state, t));
export const hasShow = (state, id) => SHOWS.some(t => t.id === id && got(state, t));
/** How to get a colour, a show or a song that is not there yet, in words */
export const howTo = x => {
  const n = x.from ? nightOf(x.from) : null;
  if (x.floor) return 'Learn every move on the Skill floor';
  return n ? `Win ${n.name}, ${floorOf(n.floor).level}` : x.stars ? `${x.stars} stars` : '';
};
export function cleanNights(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const out = {};
  for (const n of NIGHTS) if ([1, 2, 3].includes(d[n.id])) out[n.id] = d[n.id];
  return Object.keys(out).length ? out : null;
}
/** A night is over. Keeps the best; says what is new: [{ kind: 'song' | 'station' | 'tint' | 'show' | 'floor', id, name }] */
export function settle(state, id, won) {
  if (!won || won <= starsOf(state, id)) return [];
  const had = k => [
      ...TINTS.filter(t => hasTint(k, t.id)).map(t => 'tint:' + t.id),
      ...SHOWS.filter(t => hasShow(k, t.id)).map(t => 'show:' + t.id),
    ],
    before = had(state),
    first = !starsOf(state, id),
    n = nightOf(id),
    f = floorOf(n.floor),
    station = first && !f.nights.some(x => starsOf(state, x.id));
  state.club = { ...state.club, nights: { ...state.club?.nights, [id]: won } };
  const out = [];
  if (first) out.push({ kind: 'song', id: n.song, name: n.song });
  if (station && !['deep', 'rave'].includes(f.station)) out.push({ kind: 'station', id: f.station, name: f.name });
  for (const k of had(state).filter(k => !before.includes(k))) {
    const [kind, x] = k.split(':');
    out.push({ kind, id: x, name: (kind === 'tint' ? TINTS : SHOWS).find(t => t.id === x).name });
  }
  const up = FLOORS[FLOORS.indexOf(f) + 1];
  if (first && n.no === 2 && up) out.push({ kind: 'floor', id: up.id, name: `${up.level}, ${up.name}` });
  return out;
}

// ---------------------------------------------------------------- one night
const EACH = 1 / 45, // people for each point of a move (js/campaign.js `feat`)
  MORE = 3, // what the floor likes
  BEAT = 1.5, // in time with the kick, on any floor
  QUIET = 6, // seconds without anything until people leave
  LEAVE = 0.025, // share a second after that
  KNOCK = 0.12, // share that goes at a knock
  FLINCH = 0.3; // on the floor that wants it smooth
export class Set_ {
  constructor(n) {
    this.night = n;
    this.like = LIKES[floorOf(n.floor).like];
    this.rule = floorOf(n.floor).like;
    this.t = this.people = this.idle = this.smooth = 0;
    this.seen = {}; // moves met tonight
    this.last = null; // { text, k, id } the last thing that brought people, for the HUD
    this.n = 0;
  }
  get left() {
    return Math.max(0, this.night.secs - this.t);
  }
  get stars() {
    return this.night.need.filter(x => this.people >= x).length;
  }
  /** A move worth pts points. once: a single thing, not a stretch of something; on: in time with the kick */
  feat(name, pts, once, on = false) {
    let k = EACH * pts;
    const fresh = !this.seen[name];
    this.seen[name] = 1;
    const liked = this.rule === 'mix' ? once && fresh : this.rule === 'beat' ? on : this.like.moves.includes(name);
    if (liked) k *= MORE;
    else if (on) k *= BEAT;
    this.people += k;
    this.idle = 0;
    if (once) this.last = { text: on ? `${name}, on the beat` : name, k: Math.max(1, Math.round(k)), id: ++this.n, liked };
  }
  /** kmh, burning (nitro). True while it goes on */
  step(dt, kmh, burning) {
    this.t += dt;
    if (burning && kmh > 60) this.feat('Nitro', 60 * dt, false);
    if (this.rule === 'clean') {
      if (kmh > 60) {
        this.smooth = Math.min(40, this.smooth + dt);
        this.feat('Smooth', (14 + this.smooth * 1.1) * dt, false);
      }
    }
    if ((this.idle += dt) > QUIET) this.people *= 1 - LEAVE * dt;
    return this.t < this.night.secs;
  }
  /** The car has hit something at v metres a second */
  touch(v) {
    if (v < 2) return;
    this.people *= 1 - (this.rule === 'clean' ? FLINCH : KNOCK);
    this.smooth = 0;
  }
}
