// Every place of the map in one list: its number, its roads, what lies next to it, how it is built and how heavy it is.
// Pure data, so it also runs in Node. `di` 0 to 5 keep their numbers for good (saves, events and tests know them);
// a new place goes on from 6 and brings its road as a js/farroad.js road.
//
// kind: ring (the three districts of the loop, the only ones casual mode knows), city (downtown), pass, garage, far.
// town: the part of the city a place stands in, where that is not itself (the parking garage stands downtown).
// keep: built once and never taken away. Without it a place is built on the way there and taken down when the player is far off.
// lonely: no police, highway battles, story cars or helicopter come here.
// heavy: about how many thousand triangles it has: the heavier, the earlier its building starts.
// next: the places one can drive to from here without a place in between.
// join: which tunnel joint a far road hangs on, by its end ('end') or its start ('start').
//   bow: how far its curve on the map runs straight at the joint and at the road.
//   back: true makes it a way back only (a: its own heading at the joint on the map, degrees): out of the far road into that joint, never from the joint into the far road.
// home: a second joint, a way back only (as join with back).
// later: its road comes after all the older ones (stored ghosts know a road by its number).
// link: a slip road from the ring that leads there (js/ramps.js `link`), where no tunnel has a lane free.
// street: a slip road from a street downtown that leads there (js/ramps.js `off`).
// put: where its open road starts on the map and which way it runs overall (x, y, degrees), as PLACE in js/net.js.
// ends: a place that hangs on another far road by slip roads of its own, in that road's coordinates: {of, slips, roads}.
// hops: how far it is from here to a neighbour that no tunnel leads to, and whether one is driving there (js/worlds.js).
// way: a side road of another place's road that leads to its joint (js/turnoff.js): {id, of: that road, road}. It stands in that place's world.
// also: a second one, the way in at the place's other end.
// holds: neighbours that stay built while the player is here, because the only way out leads through them.
import { PASS } from './passroad.js';
import { GARAGE } from './garageroad.js';
import * as chuodo from './chuodo.js';
import * as wangan from './wangan.js';
import * as daikoku from './daikoku.js';
import * as tama from './tama.js';
import * as kurokami from './kurokami.js';
import * as skyline from './skyline.js';
import * as shonan from './shonan.js';
import * as shibuya from './shibuya.js';
import * as asakusa from './asakusa.js';
import { TUN } from './road.js';

export const LOOP = 3, // districts on the ring: casual mode counts round them with % 3
  DOWNTOWN = 3;
export const PLACES = [
  { di: 0, id: 'roppongi', kind: 'ring', keep: true, heavy: 880, roads: ['roppongi'], next: [1, 2, 3, shonan.SHONAN, shibuya.SHIBUYA] },
  {
    di: 1,
    id: 'shinjuku',
    kind: 'ring',
    keep: true,
    heavy: 1240,
    roads: ['shinjuku'],
    next: [0, 2, 3, 4, chuodo.CHUODO, tama.TAMA, shibuya.SHIBUYA, asakusa.ASAKUSA],
  },
  { di: 2, id: 'bay', kind: 'ring', keep: true, heavy: 700, roads: ['bay'], next: [0, 1, 3, 4, wangan.WANGAN, asakusa.ASAKUSA] },
  {
    di: DOWNTOWN,
    id: 'downtown',
    kind: 'city',
    keep: true,
    heavy: 790,
    next: [0, 1, 2, PASS, GARAGE, chuodo.CHUODO, wangan.WANGAN, tama.TAMA, shonan.SHONAN, shibuya.SHIBUYA, asakusa.ASAKUSA],
  },
  { di: PASS, id: 'pass', kind: 'pass', keep: true, lonely: true, heavy: 420, roads: ['pass'], next: [1, 2, 3, asakusa.ASAKUSA] },
  { di: GARAGE, id: 'garage', kind: 'garage', keep: true, town: DOWNTOWN, heavy: 260, roads: ['garage'], next: [3] },
  {
    di: chuodo.CHUODO,
    id: 'chuodo',
    kind: 'far',
    lonely: true,
    heavy: 300,
    name: 'Chuo Expressway',
    jp: '中央道',
    roads: ['chuodo'],
    next: [1, 3, tama.TAMA],
    hops: {
      [tama.TAMA]: (road, s, face) => {
        if (face < 0) tama.road.expect(null); // by its own end
        return { d: road === 'chuodo' ? s - TUN / 2 : Infinity, toward: face < 0 };
      },
    },
    road: chuodo.road,
    look: chuodo.LOOK,
    join: { joint: 'west', by: 'end' },
    put: [-6478, 2824, 59.4],
  },
  {
    di: wangan.WANGAN,
    id: 'wangan',
    kind: 'far',
    lonely: true,
    heavy: 300, // what is built before you can drive in: the rest follows while you are there
    name: 'Wangan line',
    jp: '湾岸線',
    roads: ['wangan'],
    next: [2, 3, daikoku.DAIKOKU, shonan.SHONAN],
    hops: {
      [daikoku.DAIKOKU]: daikoku.towards,
      [shonan.SHONAN]: (road, s, face) => {
        shonan.road.expect(null); // its beginning first
        return { d: road === 'wangan' ? wangan.road.len - TUN / 2 - s : Infinity, toward: face > 0 };
      },
    },
    road: wangan.road,
    look: wangan.LOOK,
    join: { joint: 'south', by: 'start', back: true, a: 150 }, // (a: which way it leaves the joint on the map)
    link: wangan.LINK,
    put: [1000, 1250, 126],
  },
  {
    di: daikoku.DAIKOKU,
    id: 'daikoku',
    kind: 'far',
    lonely: true,
    heavy: 520,
    name: 'Daikoku pier',
    jp: '大黒ふ頭',
    roads: ['daikoku'],
    next: [wangan.WANGAN],
    hops: { [wangan.WANGAN]: daikoku.homewards },
    holds: [wangan.WANGAN],
    road: daikoku.road,
    look: daikoku.LOOK,
    ends: { of: 'wangan', slips: daikoku.SLIPS, roads: daikoku.ENDS },
  },
  {
    di: tama.TAMA,
    id: 'tama',
    kind: 'far',
    lonely: true,
    heavy: 900,
    name: 'Tama valley',
    jp: '多摩',
    roads: ['tama'],
    next: [1, 3, chuodo.CHUODO, kurokami.KUROKAMI],
    hops: {
      [chuodo.CHUODO]: (road, s, face) =>
        road === 'tama' ? { d: tama.road.len - TUN / 2 - s, toward: face > 0 } : { d: Infinity, toward: false },
      [kurokami.KUROKAMI]: kurokami.towards,
    },
    road: tama.road,
    look: tama.LOOK,
    join: { joint: 'valley', by: 'end' },
    home: { joint: 'north', by: 'start', back: true, a: 290 },
    later: true,
    put: [-3910, -2060, 212.1],
  },
  {
    di: kurokami.KUROKAMI,
    id: 'kurokami',
    kind: 'far',
    lonely: true,
    heavy: 700,
    name: 'Mt Kurokami',
    jp: '黒髪山',
    roads: ['kurokami'],
    next: [tama.TAMA, shonan.SHONAN],
    hops: { [tama.TAMA]: kurokami.homewards, [shonan.SHONAN]: skyline.seawards },
    road: kurokami.road,
    look: kurokami.LOOK,
    join: { joint: 'mountain', by: 'start' },
    home: { joint: 'north', by: 'end', back: true, a: 165 },
    way: { id: 'kurokami-way', of: 'tama', road: kurokami.WAYIN },
    also: { id: 'skyline', of: 'shonan', road: skyline.SEASIDE }, // a second way in, by the other end of the mountain
    later: true,
    put: [-6880, -4560, 80],
  },
  {
    di: shonan.SHONAN,
    id: 'shonan',
    kind: 'far',
    lonely: true,
    heavy: 700,
    name: 'Shonan coast',
    jp: '湘南',
    roads: ['shonan'],
    next: [0, 3, wangan.WANGAN, kurokami.KUROKAMI],
    hops: {
      [wangan.WANGAN]: (road, s, face) => (road === 'shonan' ? { d: s - TUN / 2, toward: face < 0 } : { d: Infinity, toward: false }),
      [kurokami.KUROKAMI]: skyline.mountainwards,
    },
    road: shonan.road,
    look: shonan.LOOK,
    join: { joint: 'coast', by: 'start' },
    home: { joint: 'south', by: 'end', back: true, a: 20 },
    way: { id: 'shonan-way', of: 'kurokami', road: skyline.SNOWSIDE },
    later: true,
    put: [12420, 10260, 196],
  },
  {
    di: shibuya.SHIBUYA,
    id: 'shibuya',
    kind: 'far',
    lonely: true,
    heavy: 700,
    name: 'Shibuya',
    jp: '渋谷',
    roads: ['shibuya'],
    next: [0, 1, 3],
    road: shibuya.road,
    look: shibuya.LOOK,
    link: shibuya.LINK, // in from Shinjuku; both its tunnels are ways out only: one to Roppongi, one to Shinjuku
    join: { joint: 'west', by: 'start', back: true, a: 20.3 },
    home: { joint: 'west', by: 'end', back: true, a: 117.2 },
    later: 2,
    put: [-803.7, -1371.5, -39.2],
  },
  {
    di: asakusa.ASAKUSA,
    id: 'asakusa',
    kind: 'far',
    lonely: true,
    heavy: 700,
    name: 'Asakusa',
    jp: '浅草',
    roads: ['asakusa'],
    next: [1, 2, 3, PASS],
    road: asakusa.road,
    look: asakusa.LOOK,
    street: asakusa.SITE, // in from Harumi-dori; both its tunnels are ways out only: one to Shinjuku and the centre, one to Tokyo Bay and the pass
    join: { joint: 'north', by: 'start', back: true, a: 60, bow: [1.6, 1.4] },
    home: { joint: 'north', by: 'end', back: true, a: 215 },
    later: 3,
    put: [2170, 290, 60],
  },
];
// each at its own number, in whatever order they stand above
for (const p of PLACES.splice(0)) PLACES[p.di] = p;
/** The place with this number. A number nobody knows counts as downtown, as it always has */
export const placeOf = di => PLACES[di] || PLACES[DOWNTOWN];
/** The road of a place of the big map (width, lanes, walls, height), or null in the city */
export const farOf = di => PLACES[di]?.road || null;
/** Is this one of the places that are built on the way and taken down again? */
export const isFar = di => PLACES[di]?.kind === 'far';
/** The side roads that lead into a place from the middle of another's road (js/turnoff.js), in the order of their numbers in js/net.js:
 *  {id, of: the road it leaves, road, to: the place} */
export const WAYS = ['way', 'also'].flatMap(k => PLACES.filter(p => p[k]).map(p => ({ ...p[k], to: p })));
/** The far road the player is driving: a place's own, or a side road of it (js/turnoff.js) */
export const farRoadOf = (di, id) => WAYS.find(w => w.id === id)?.road || farOf(di);
/** Do police, battles and story cars stay away from here? */
export const lonely = di => !!PLACES[di]?.lonely;
/** The road a place is entered on when nothing else is said */
export const homeRoad = di => PLACES[di]?.roads?.[0] || 'hibiya';
/** The places of the big map, each with its road */
export const FAR = PLACES.filter(p => p.kind === 'far');
/** How many places lie between two (0 the same, 1 neighbours): what to keep and what to take down goes by this */
export function apart(a, b) {
  if (a === b) return 0;
  const seen = new Set([a]);
  let edge = [a];
  for (let n = 1; edge.length; n++) {
    const more = [];
    for (const i of edge)
      for (const j of PLACES[i]?.next || []) {
        if (j === b) return n;
        if (!seen.has(j)) (seen.add(j), more.push(j));
      }
    edge = more;
  }
  return Infinity;
}
