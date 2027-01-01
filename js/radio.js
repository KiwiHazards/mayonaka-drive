// The radio stations and the rules of the panel. No DOM, so tools/radio.mjs can run it. The panel is js/radio-ui.js.
import { actionOf, codeOf } from './keys.js';

/** The panel, its key and its stations in casual mode too. Off: casual keeps its deck and its three tunes */
export const CASUAL_RADIO = false;
export const CASUAL_TUNES = 3; // the first three tracks of music.js
export const KEY = 'mayonaka.radio';
export const FAV = 'fav';
export const BAND = [76, 90]; // MHz on the dial

/** The keys for songs, while driving too (js/keys.js) */
export const keyOf = e => ({ songPrev: 'prev', songNext: 'next' })[actionOf(codeOf(e), 'camp')] || null;

/* In the order of the dial. club: on the air only once house mode is open (js/club.js) */
export const STATIONS = [
  {
    id: 'jazz',
    name: 'Blue Hour',
    jp: '青の時間',
    freq: '76.5',
    colour: '#ffb85c',
    line: 'Late jazz from a bar with one seat left.',
    songs: ['Bayshore Blue', 'Garage After Two', 'Half a Highball'],
  },
  {
    id: 'study',
    name: 'Night Desk',
    jp: '夜ふかし',
    freq: '78.2',
    colour: '#a9a4ff',
    line: 'Slow and soft, for one more page.',
    songs: ['Desk Lamp', 'Rain on the Balcony', 'Page Forty Two'],
  },
  {
    id: 'alley',
    name: 'Alley Two-Step',
    jp: '裏通り',
    freq: '79.1',
    colour: '#ffd84a',
    line: 'Two-step between the vending machines.',
    songs: ['Vending Machine Light', 'Skip the Puddle', 'Shutter Half Down'],
    club: true,
  },
  {
    id: 'city',
    name: 'Neon City',
    jp: 'ネオン放送',
    freq: '80.0',
    colour: '#ff6fa5',
    line: 'City pop for the long way home.',
    songs: ['Last Exit, Roppongi', 'Sodium Lamp Avenue', 'Second Floor Telephone'],
  },
  {
    id: 'disco',
    name: 'Mirrorball FM',
    jp: 'ミラーボール',
    freq: '81.2',
    colour: '#ff8fe0',
    line: 'Filtered disco and borrowed shoes.',
    songs: ['Platform Boots', 'Silver Ceiling', 'One More Photograph'],
    club: true,
  },
  {
    id: 'deep',
    name: 'Basement Mirai',
    jp: '地下みらい',
    freq: '82.3',
    colour: '#5fc8ff',
    line: 'Deep house from two floors under Shibuya.',
    songs: [
      'Coat Check Romance',
      'Two Floors Down',
      'Missed the Last Train',
      'Umbrella Stand',
      'Ice in the Glass',
      "Someone Else's Lighter",
    ],
    club: true,
  },
  {
    id: 'dub',
    name: 'Slow Tide',
    jp: '引き潮',
    freq: '83.5',
    colour: '#4fe0c8',
    line: 'Long echoes from the end of the quay.',
    songs: ['Buoy Seven', 'Fog on the Quay', 'Low Water'],
    club: true,
  },
  {
    id: 'kissa',
    name: 'Komorebi Kissa',
    jp: 'こもれび喫茶',
    freq: '84.7',
    colour: '#7fe0a8',
    line: 'Bossa nova and a second cup.',
    songs: ['Kissaten Bossa', 'Morning Set at Midnight', 'Cream Soda Window'],
  },
  {
    id: 'trance',
    name: 'Platform Zero',
    jp: '零番線',
    freq: '85.8',
    colour: '#a58bff',
    line: 'For the first train, and everyone still up.',
    songs: ['First Train Out', 'Window Seat to the Sun', 'Six Hours Ahead'],
    club: true,
  },
  {
    id: 'express',
    name: 'Wangan Express',
    jp: '湾岸急行',
    freq: '86.9',
    colour: '#ff7a4d',
    line: 'The race tunes. Both lanes, no brakes.',
    songs: ['Tatsumi Overtake', 'Shibaura Duel', 'Hakozaki Junction'],
  },
  {
    id: 'rave',
    name: 'Warehouse 88',
    jp: '倉庫放送',
    freq: '88.4',
    colour: '#c8ff4a',
    line: 'Piano, acid and no clock on the wall.',
    songs: ['Hands Up, Shibaura', 'Acid Ramen', 'Sunrise on Pier Nine', 'Forklift Ballet', 'Whistle and Steam', 'Fire Exit Piano'],
    club: true,
  },
];
const stationOf = title => STATIONS.find(s => s.songs.includes(title));
const stationById = id => STATIONS.find(s => s.id === id);
const EVERY = STATIONS.flatMap(s => s.songs);

/** Stored settings as far as they make sense: anything else is left at its default. station is null when none was stored */
export function clean(o) {
  const out = { station: null, song: null, fav: [], auto: true, race: true, follow: true, own: false };
  if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
  if (Array.isArray(o.fav)) out.fav = EVERY.filter(t => o.fav.includes(t));
  if (typeof o.auto === 'boolean') out.auto = o.auto;
  if (typeof o.race === 'boolean') out.race = o.race;
  if (typeof o.follow === 'boolean') out.follow = o.follow;
  if (typeof o.own === 'boolean') out.own = o.own;
  if (o.station === FAV ? out.fav.length : stationById(o.station)) out.station = o.station;
  if (out.station) {
    const list = out.station === FAV ? out.fav : stationById(out.station).songs;
    out.song = list.includes(o.song) ? o.song : list[0];
  }
  return out;
}

/** Sixteenths a tune plays before the next one: two times through, three for a short one */
export function songSteps(tr) {
  const legacy = !tr.S, // 'iABsA': the intro is played once
    once = tr.form.length * 128,
    again = once - (legacy ? 128 : 0),
    times = (once * 15) / tr.bpm < 65 ? 3 : 2;
  return once + (times - 1) * again;
}

/** P: the player of music.js. tracks: its list. store: localStorage or something like it. club(): are the house stations on the air.
 *  has(title): is that record won (js/clubnights.js); a station none of whose records is won is not on the dial */
export function createRadio({ P, tracks, store, club = () => true, has = () => true }) {
  let read;
  try {
    read = JSON.parse(store.getItem(KEY));
  } catch {}
  const state = clean(read);
  const last = {}; // the song each preset was left on
  let casual = 0;
  const at = title => tracks.findIndex(t => t.title === title);
  const save = () => {
    try {
      store.setItem(KEY, JSON.stringify(state));
    } catch {} // private browsing, or full
  };
  const heard = s => !s.club || (club() && s.songs.some(has)),
    list = id =>
      id === FAV ? state.fav.filter(t => heard(stationOf(t)) && has(t)) : heard(stationById(id)) ? stationById(id).songs.filter(has) : [];

  const radio = {
    state,
    over: false, // race or menu music is on in place of the player's own
    picked: false, // the player has chosen something since main.js last set this back: it outlives a restart of the event
    heard, // can this station be had
    has, // and this song
    live: CASUAL_RADIO, // songs follow each other: the campaign, or casual mode when the radio is on there
    list,
    /** What is heard: the tune, the station that carries it, the preset lit */
    now() {
      const track = tracks[P.track],
        own = !radio.over && state.song === track.title,
        preset = own ? state.station : stationOf(track.title)?.id,
        station = stationOf(track.title) || STATIONS[0];
      return { track, station, preset, freq: station.freq, fav: state.fav.includes(track.title) };
    },
    /** Put on a preset, and a song of it: the one asked for, or where it was left. False when there is nothing to play */
    choose(id, title, how) {
      const songs = list(id);
      if (!songs.length) return false;
      if (state.own) radio.own(false); // before the tune: it asks whether music is on
      const song = songs.includes(title) ? title : songs.includes(last[id]) ? last[id] : songs[0];
      state.station = id;
      state.song = last[id] = song;
      radio.over = false;
      radio.picked = true;
      if (at(song) !== P.track) P.tune(at(song), how);
      save();
      return true;
    },
    /** Next (1) or previous (-1) station on the dial, Favourites at the end when there are any */
    station(d) {
      const ids = STATIONS.filter(heard).map(s => s.id);
      if (list(FAV).length) ids.push(FAV);
      const i = ids.indexOf(radio.now().preset);
      radio.choose(ids[(i + d + ids.length) % ids.length]);
    },
    song(d, how = 'song') {
      const n = radio.now(),
        id = radio.over || !state.station ? n.station.id : state.station,
        // a record being played that is not won yet (a night of the house campaign) has no list to go on in: back to the city
        from = [id, n.station.id, 'city'].find(x => list(x).length),
        songs = list(from),
        i = songs.indexOf(n.track.title),
        next = songs[i < 0 ? 0 : (i + d + songs.length) % songs.length];
      radio.choose(from, next, how);
    },
    /** The same from the road: while race music plays, on from the player's own song, not from the race's station */
    skip(d) {
      const songs = radio.over && state.station ? list(state.station) : [],
        i = songs.indexOf(state.song);
      if (i < 0) radio.song(d);
      else radio.choose(state.station, songs[(i + d + songs.length) % songs.length], 'song');
    },
    heart(title = tracks[P.track].title) {
      if (!has(title)) return; // heard on a night, not won yet
      const had = state.fav.includes(title);
      state.fav = EVERY.filter(t => (t === title ? !had : state.fav.includes(t)));
      // the last heart taken back while Favourites is on: the song stays, on its own station
      if (state.station === FAV && !state.fav.length) state.station = stationOf(state.song).id;
      save();
    },
    set(k, v) {
      state[k] = !!v;
      save();
    },
    /** The player's own music, from another app: the game plays none, in races and garages too. Choosing a song or play ends it */
    own(on) {
      radio.set('own', on);
      P.hush?.(on);
      if (!on) P.start?.();
    },
    /** From the scheduler before step n: true if it put another song on */
    turn(n) {
      const tr = tracks[P.track];
      if (!radio.live || radio.over || !state.auto || n < songSteps(tr) || state.song !== tr.title) return false;
      const songs = list(state.station);
      if (songs.length === 1 && songs[0] === tr.title) return false; // the only favourite: round again
      radio.song(1, 'join');
      return true;
    },
    /** Into the campaign: the radio as it was left. With nothing stored, what is playing stays */
    enter() {
      if (P.track < CASUAL_TUNES) casual = P.track;
      radio.live = true;
      P.hush?.(state.own);
      radio.over = false;
      if (state.station && list(state.station).includes(state.song)) {
        if (at(state.song) !== P.track) P.tune(at(state.song), 'song');
      } else {
        // nothing stored, or a house station or record that this save does not have
        const now = tracks[P.track].title;
        if (!heard(stationOf(now) || STATIONS[0]) || !has(now)) P.tune(casual, 'song');
        state.song = tracks[P.track].title;
        state.station = stationOf(state.song)?.id || STATIONS[0].id;
      }
    },
    /** Back to the title: casual gets one of its own three tunes */
    leave() {
      radio.live = CASUAL_RADIO;
      P.hush?.(false); // casual mode knows nothing of it
      radio.over = false;
      if (!CASUAL_RADIO && P.track >= CASUAL_TUNES) P.tune(casual, 'song');
      else if (P.track < CASUAL_TUNES) casual = P.track;
    },
  };
  return radio;
}
