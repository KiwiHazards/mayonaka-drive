// The radio panel: a car stereo of the 1980s. Stations and rules: js/radio.js. Styles: radio.css.
// It is its own window over the game, so that casual mode can have it too (CASUAL_RADIO).
import { STATIONS, FAV, BAND, keyOf } from './radio.js';
import { actionOf, codeOf } from './keys.js';
import { floorOf, nightOfSong } from './clubnights.js';

export const mk = (tag, o = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(o)) {
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids.filter(Boolean));
  return e;
};
const jp = (text, o = {}) => mk('span', { ...o, lang: 'ja', text });
// 16 x 16 pixel icons, as paths
const ICON = {
  play: 'M5 2h2v1h2v2h2v2h2v2h-2v2H9v2H7v1H5z',
  pause: 'M4 3h3v10H4zM9 3h3v10H9z',
  prev: 'M3 3h2v10H3zM13 3v10h-2v-1H9v-2H7V9H6V7h1V6h2V4h2V3z',
  next: 'M11 3h2v10h-2zM3 3v10h2v-1h2v-2h2V9h1V7H9V6H7V4H5V3z',
  back: 'M8 3v4h1V6h2V4h2V3h1v10h-1v-1h-2v-2H9V9H8v4H7v-1H5v-2H3V9H2V7h1V6h2V4h2V3z',
  fore: 'M8 3v4H7V6H5V4H3V3H2v10h1v-1h2v-2h2V9h1v4h1v-1h2v-2h2V9h1V7h-1V6h-2V4H9V3z',
  heart: 'M3 3h3v1h1v1h2V4h1V3h3v1h1v1h1v4h-1v1h-1v1h-1v1h-1v1h-1v1H7v-1H6v-1H5v-1H4v-1H3V9H2V5h1z',
  close: 'M3 4h1V3h2v1h1v1h2V4h1V3h2v1h1v2h-1v1h-1v2h1v1h1v2h-1v1h-2v-1H9v-1H7v1H6v1H4v-1H3v-2h1V9h1V7H4V6H3z',
  radio: 'M11 1h1v1h-2v1H8v1H6v1h8v9H2V5h2V4h2V3h2V2h2V1zM4 7v2h8V7zM4 11v1h2v-1zM9 10v3h3v-3z',
  vol: 'M2 6h3V5h1V4h1V3h2v10H7v-1H6v-1H5v-1H2zM11 5h1v1h1v4h-1v1h-1V9h1V7h-1zM13 3h1v1h1v8h-1v1h-1v-2h1V5h-1z',
};
export const icon = name => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
    p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 16 16');
  s.setAttribute('class', 'rd-i rd-i-' + name);
  s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', ICON[name]);
  s.append(p);
  return s;
};

// ---------- station logos, 48 x 48 pixels ----------
export function logo(g, id) {
  const r = (c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h)),
    disc = (c, x, y, rad) => {
      for (let i = -rad; i <= rad; i++) {
        const w = Math.round(Math.sqrt(rad * rad - i * i + rad * 0.6));
        r(c, x - w, y + i, w * 2 + 1, 1);
      }
    },
    sky = (a, b, c) => {
      r(a, 0, 0, 48, 16);
      r(b, 0, 16, 48, 14);
      r(c, 0, 30, 48, 18);
      for (let x = 0; x < 48; x += 2) (r(b, x, 15, 1, 1), r(a, x + 1, 16, 1, 1), r(c, x, 29, 1, 1), r(b, x + 1, 30, 1, 1));
    },
    stars = list => list.forEach(([x, y]) => r('#fff1d6', x, y, 1, 1));
  g.clearRect(0, 0, 48, 48);
  if (id === 'city') {
    sky('#2a1446', '#6d1f62', '#b8336a');
    stars([
      [4, 5],
      [11, 9],
      [39, 4],
      [44, 12],
      [30, 7],
    ]);
    disc('#ffd27a', 24, 24, 13);
    disc('#ffb35c', 24, 27, 11);
    [23, 27, 30, 33].forEach((y, i) => r('#b8336a', 8, y, 32, i > 1 ? 2 : 1));
    for (const [x, y, w] of [
      [0, 29, 7],
      [7, 34, 5],
      [12, 26, 6],
      [18, 36, 7],
      [25, 31, 5],
      [30, 37, 6],
      [36, 28, 6],
      [42, 33, 6],
    ]) {
      r('#160d2b', x, y, w, 48 - y);
      for (let wy = y + 2; wy < 42; wy += 3)
        for (let wx = x + 1; wx < x + w - 1; wx += 2) if ((wx * 7 + wy * 5) % 11 < 4) r('#8ff5dc', wx, wy, 1, 1);
    }
    r('#160d2b', 0, 42, 48, 6);
    r('#ff6fa5', 0, 44, 48, 1);
    r('#8a2f66', 6, 46, 36, 1);
  } else if (id === 'jazz') {
    sky('#120f2a', '#2a1c3c', '#4a2a35');
    stars([
      [6, 6],
      [16, 4],
      [22, 11],
      [44, 22],
      [4, 20],
    ]);
    disc('#ffe3a8', 35, 12, 8);
    disc('#160f2b', 39, 9, 7);
    // a highball with ice, on the counter
    r('#d98a2b', 14, 24, 14, 16);
    r('#ffb85c', 14, 24, 14, 5);
    r('#ffd9a0', 17, 23, 6, 5);
    r('#fff1d6', 18, 24, 2, 2);
    r('#ffd9a0', 20, 31, 5, 5);
    r('#b56a1c', 14, 36, 14, 4);
    for (const x of [13, 28]) r('#dfe8ff', x, 16, 1, 25);
    r('#dfe8ff', 13, 40, 16, 2);
    r('#ffffff', 16, 18, 1, 18);
    r('#6a3a3a', 0, 42, 48, 2);
    r('#2b1724', 0, 44, 48, 4);
    r('#ff9a4a', 8, 43, 26, 1);
  } else if (id === 'kissa') {
    r('#123029', 0, 0, 48, 48);
    for (let x = 0; x < 48; x += 8) r('#17392f', x, 0, 4, 34);
    for (const [x, y] of [
      [20, 14],
      [21, 12],
      [22, 10],
      [21, 8],
      [20, 6],
      [27, 13],
      [28, 11],
      [28, 9],
      [27, 7],
    ])
      r('#cfeedd', x, y, 2, 2);
    r('#f4ead4', 12, 19, 24, 3);
    r('#f4ead4', 13, 22, 22, 9);
    r('#f4ead4', 15, 31, 18, 3);
    r('#c9b99a', 29, 22, 6, 9);
    r('#c9b99a', 27, 31, 6, 3);
    r('#5a2e1c', 14, 19, 20, 2);
    r('#f4ead4', 36, 22, 5, 2);
    r('#f4ead4', 40, 23, 2, 6);
    r('#f4ead4', 35, 28, 5, 2);
    r('#d7553f', 13, 25, 22, 2);
    r('#f4ead4', 8, 35, 32, 2);
    r('#c9b99a', 12, 37, 24, 2);
    r('#6b3f2a', 0, 40, 48, 8);
    r('#8d5636', 0, 40, 48, 1);
    r('#4d2b1d', 0, 44, 48, 1);
  } else if (id === 'deep') {
    // stairs that go down, a blue lamp at the foot of them
    r('#0b1020', 0, 0, 48, 48);
    for (let i = 0; i < 6; i++) {
      r(['#26406b', '#213960', '#1c3256', '#172a4a', '#13233f', '#101d35'][i], 4 + i * 4, 8 + i * 6, 40 - i * 4, 6);
      r('#5fc8ff', 4 + i * 4, 8 + i * 6, 40 - i * 4, 1);
    }
    disc('#1f6fa8', 36, 16, 8);
    disc('#5fc8ff', 36, 16, 5);
    disc('#d8f4ff', 36, 16, 2);
  } else if (id === 'rave') {
    // a smile as round as the moon, over the roof of a warehouse
    r('#12081f', 0, 0, 48, 48);
    for (const [x, w] of [
      [6, '#ff4fa8'],
      [41, '#5fc8ff'],
    ])
      for (let y = 0; y < 38; y++) r(w, x + Math.round(((x < 24 ? 1 : -1) * y) / 3), 38 - y, 1, 1);
    disc('#c8ff4a', 24, 20, 13);
    r('#12081f', 18, 13, 3, 6);
    r('#12081f', 27, 13, 3, 6);
    for (const [x, y, w] of [
      [15, 22, 2],
      [16, 24, 3],
      [18, 26, 3],
      [20, 28, 8],
      [27, 26, 3],
      [29, 24, 3],
      [31, 22, 2],
    ])
      r('#12081f', x, y, w, 2);
    r('#2b2340', 0, 38, 48, 10);
    for (let x = 0; x < 48; x += 8) (r('#3b2f4c', x, 38, 4, 10), r('#ff4fa8', x + 1, 41, 2, 2));
  } else if (id === 'alley') {
    // a narrow way between two walls, a vending machine alight, and the puddle that has it upside down
    r('#0d0b18', 0, 0, 48, 48);
    r('#1b2244', 17, 0, 14, 34);
    for (const [x, y] of [
      [20, 4],
      [27, 8],
      [23, 13],
    ])
      r('#fff1d6', x, y, 1, 1);
    for (let y = 0; y < 34; y += 5) (r('#2c2136', 0, y, 17, 4), r('#241b30', 31, y, 17, 4));
    r('#3a2b44', 16, 0, 1, 34);
    r('#15101f', 31, 0, 1, 34);
    for (const y of [6, 9]) r('#0a0812', 15, y, 18, 1);
    r('#ff5f6a', 3, 7, 9, 5);
    r('#ffd0c8', 5, 9, 5, 1);
    r('#ffd84a', 33, 12, 13, 23);
    r('#fff6cf', 35, 14, 9, 10);
    for (let i = 0; i < 6; i++) r(['#ff5f6a', '#4fb8ff', '#57d68a'][i % 3], 36 + (i % 3) * 3, 15 + (i > 2) * 5, 2, 3);
    r('#a8862a', 35, 26, 9, 1);
    r('#3a2c10', 36, 29, 7, 3);
    r('#1c1830', 0, 34, 48, 14);
    for (let y = 35; y < 46; y++) r(y % 3 ? '#5a4c2c' : '#ffd84a', 26 - ((y * 5) % 4), y, 16 + ((y * 3) % 5), 1);
    r('#1c1830', 22, 45, 26, 1);
    r('#8a93c8', 6, 39, 9, 1);
    r('#8a93c8', 9, 42, 7, 1);
  } else if (id === 'disco') {
    // the ball, its string, and where its light has got to
    r('#2a0f36', 0, 0, 48, 48);
    for (const [x, y] of [
      [3, 6],
      [10, 3],
      [39, 5],
      [44, 13],
      [2, 20],
      [5, 34],
      [43, 30],
      [13, 43],
      [33, 44],
      [45, 41],
      [24, 45],
    ]) {
      r('#a04a9a', x - 1, y, 4, 2);
      r('#ff8fe0', x, y - 1, 2, 4);
    }
    r('#d8c8e8', 23, 0, 2, 8);
    for (let y = -14; y <= 14; y += 4)
      for (let x = -14; x <= 14; x += 4) {
        if (x * x + y * y > 205) continue;
        const k = (x * 7 + y * 13 + 400) % 5,
          lit = x + y < -6;
        r(
          lit ? ['#ffffff', '#ffd6f4', '#ffe9b8', '#ffffff', '#c8f4ff'][k] : ['#8a5fb0', '#ff8fe0', '#5a3f86', '#b56ac0', '#6a86c8'][k],
          22 + x,
          22 + y,
          3,
          3,
        );
      }
    r('#ffffff', 12, 11, 1, 7);
    r('#ffffff', 9, 14, 7, 1);
  } else if (id === 'dub') {
    // a buoy with its lamp, and the rings that go out from it
    r('#04181f', 0, 0, 48, 48);
    for (let y = 0; y < 24; y += 2) r('#062430', 0, y, 48, 1);
    r('#0a3a44', 0, 27, 48, 21);
    for (const [w, c] of [
      [22, '#14636a'],
      [15, '#1f9a92'],
      [8, '#4fe0c8'],
    ]) {
      const h = Math.round(w * 0.36);
      for (let a = 0; a < 90; a++) r(c, 24 + Math.round(w * Math.cos(a * 0.0698)), 37 + Math.round(h * Math.sin(a * 0.0698)), 2, 1);
    }
    disc('#0b4a50', 24, 10, 7);
    disc('#1f9a92', 24, 10, 4);
    r('#d8fff4', 22, 8, 5, 5);
    r('#e0574a', 21, 14, 7, 2);
    for (let y = 16; y < 29; y++)
      r(y % 6 < 3 ? '#e0574a' : '#f4ead4', 23 - Math.round((y - 16) * 0.35), y, 3 + Math.round((y - 16) * 0.7), 1);
    r('#8a2f33', 16, 29, 17, 6);
    r('#e0574a', 16, 29, 17, 2);
    r('#0a3a44', 15, 35, 19, 1);
  } else if (id === 'trance') {
    // the sun at the end of the line, seen from the roof
    sky('#1c1550', '#5a3fa8', '#c87ac0');
    stars([
      [5, 4],
      [14, 8],
      [33, 3],
      [42, 9],
    ]);
    for (let i = -4; i <= 4; i++) for (let k = 15; k < 30; k += 2) r('#ffb8c8', 24 + Math.round((i * k) / 5), 32 - k + Math.abs(i), 1, 1);
    disc('#ffe6a8', 24, 31, 9);
    disc('#ffffff', 24, 31, 5);
    r('#171033', 0, 32, 48, 16);
    for (const [x, y, w] of [
      [0, 27, 6],
      [6, 30, 5],
      [37, 29, 5],
      [42, 25, 6],
    ])
      r('#171033', x, y, w, 8);
    for (let y = 33; y < 48; y++) {
      const w = 2 + Math.round((y - 32) * 0.8);
      r('#a58bff', 24 - w, y, 2, 1);
      r('#a58bff', 23 + w, y, 2, 1);
    }
    for (const [y, h] of [
      [34, 1],
      [37, 1],
      [41, 2],
      [46, 2],
    ])
      r('#5a4a9a', 24 - Math.round((y - 30) * 0.9), y, Math.round((y - 30) * 1.8) + 1, h);
    r('#ffe6a8', 0, 40, 9, 1);
    r('#ffe6a8', 39, 40, 9, 1);
  } else if (id === 'express') {
    sky('#190d26', '#47163a', '#8e2b34');
    disc('#ffb36b', 24, 22, 6);
    r('#140c1f', 0, 23, 48, 25);
    for (let y = 23; y < 48; y++) {
      const w = 2 + Math.round((y - 23) * 0.95);
      r('#2b2436', 24 - w, y, w * 2, 1);
      r('#ff9a4a', 24 - w, y, 1, 1);
      r('#ff9a4a', 23 + w, y, 1, 1);
    }
    for (const [y, h] of [
      [25, 1],
      [29, 2],
      [35, 3],
      [43, 5],
    ])
      r('#fff1d6', 23, y, 2, h);
    for (const [x, y] of [
      [4, 17],
      [9, 20],
      [39, 19],
      [43, 15],
    ]) {
      r('#ffd27a', x, y, 2, 2);
      r('#6a4a5a', x, y + 2, 1, 23 - y - 2);
    }
    for (const x of [28, 34]) (r('#ff3d3d', x, 36, 3, 2), r('#ff8a6a', x + 1, 36, 1, 1));
  } else if (id === 'study') {
    sky('#141433', '#1f1d48', '#2b2558');
    r('#0b0d22', 27, 4, 18, 22);
    r('#8a86c8', 26, 3, 20, 1);
    r('#8a86c8', 26, 26, 20, 2);
    r('#8a86c8', 35, 4, 1, 22);
    for (let i = 0; i < 16; i++) r('#6fa8ff', 28 + ((i * 7) % 16), 5 + ((i * 11) % 18), 1, 3);
    // the lamp and its cone
    for (let y = 18; y < 38; y++) {
      const w = Math.round((y - 16) * 0.55);
      r('rgba(255,214,140,.22)', 14 - w, y, w * 2 + 3, 1);
    }
    r('#a9a4ff', 11, 12, 9, 2);
    r('#a9a4ff', 9, 14, 13, 4);
    r('#fff1c2', 11, 18, 9, 2);
    r('#6a66a8', 15, 8, 2, 4);
    r('#6a66a8', 17, 7, 8, 2);
    r('#6a66a8', 24, 9, 2, 29);
    r('#6a66a8', 20, 37, 11, 2);
    r('#f4ead4', 6, 35, 11, 3);
    r('#f4ead4', 18, 35, 3, 3);
    r('#b9a98a', 17, 35, 1, 4);
    r('#d7553f', 33, 34, 10, 2);
    r('#4f9d8a', 32, 36, 12, 3);
    r('#5a3a4a', 0, 39, 48, 9);
    r('#7a5060', 0, 39, 48, 1);
  } else {
    r('#2b0f24', 0, 0, 48, 48);
    for (let x = 0; x < 48; x += 6) r('#3a1530', x, 0, 3, 48);
    const h = ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'];
    h.forEach((line, y) => [...line].forEach((c, x) => c === 'X' && r(y < 2 ? '#ff9ab5' : '#ff5f8a', 6 + x * 4, 9 + y * 4, 4, 4)));
    r('#ffe0ea', 11, 15, 4, 4);
  }
}
const drawn = id => {
  const c = mk('canvas', { width: 48, height: 48, 'aria-hidden': 'true' });
  logo(c.getContext('2d'), id);
  return c;
};

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * radio: createRadio. P: the player. volume: the deck's volume input. play: play or pause. paused(): the game stands still behind.
 * campaign(): the campaign is on. closed: hook.
 */
export function createRadioUI(root, { radio, P, volume, play, paused = () => false, campaign = paused, closed = () => {} }) {
  let open = false,
    built = false,
    ui,
    frame = 0,
    needle = 0,
    drew = 0, // when the dial was last drawn
    seen = '',
    said = 0,
    back = null;
  const levels = new Float32Array(32),
    peaks = new Float32Array(32),
    bins = new Uint8Array(128);

  const key = (cls, name, label, run, small) =>
    mk(
      'button',
      { type: 'button', class: 'rd-key ' + cls, 'data-k': name, 'aria-label': label, title: label, onclick: run },
      ...[].concat(small),
    );
  const act = fn => () => {
    fn();
    update();
  };

  function build() {
    built = true;
    const u = (ui = {});
    u.logo = mk('canvas', { class: 'rd-logo', width: 48, height: 48, 'aria-hidden': 'true' });
    u.freq = mk('b', { class: 'rd-freq' });
    u.station = mk('span', { class: 'rd-station' });
    u.stationJp = jp('', { class: 'rd-station-jp' });
    u.line = mk('p', { class: 'rd-line' });
    u.title = mk('b', { class: 'rd-title' });
    u.titleJp = jp('', { class: 'rd-title-jp' });
    u.event = mk('em', { class: 'rd-event', text: 'Event music' });
    u.heart = key(
      'rd-heart',
      'heart',
      'Favourite this song',
      act(() => {
        if (!radio.has(radio.now().track.title)) return say('Win this record first');
        radio.heart();
        say(radio.now().fav ? 'Added to Favourites' : 'Taken off Favourites');
      }),
      icon('heart'),
    );
    u.meter = mk('canvas', { class: 'rd-meter', 'aria-hidden': 'true' });
    u.dial = mk('canvas', { class: 'rd-dial', 'aria-hidden': 'true' });
    u.dial.onclick = e => {
      const r = u.dial.getBoundingClientRect(),
        f = BAND[0] + (((e.clientX - r.left) / r.width - 0.04) / 0.92) * (BAND[1] - BAND[0]);
      radio.choose(STATIONS.filter(radio.heard).reduce((a, s) => (Math.abs(s.freq - f) < Math.abs(a.freq - f) ? s : a)).id);
      update();
    };
    u.play = key('rd-play', 'play', 'Play or pause', act(play), [icon('play'), icon('pause'), mk('small', { text: 'Play' })]);
    const keys = mk(
      'div',
      { class: 'rd-keys' },
      key(
        'rd-st',
        'st-',
        'Previous station',
        act(() => radio.station(-1)),
        [icon('back'), mk('small', { text: 'Station' })],
      ),
      key(
        'rd-so',
        'song-',
        'Previous song',
        act(() => radio.song(-1)),
        [icon('prev'), mk('small', { text: 'Song' })],
      ),
      u.play,
      key(
        'rd-so',
        'song+',
        'Next song',
        act(() => radio.song(1)),
        [icon('next'), mk('small', { text: 'Song' })],
      ),
      key(
        'rd-st',
        'st+',
        'Next station',
        act(() => radio.station(1)),
        [icon('fore'), mk('small', { text: 'Station' })],
      ),
    );
    u.vol = mk('input', { type: 'range', min: 0, max: 100, class: 'rd-vol', 'data-k': 'vol', 'aria-label': 'Volume' });
    u.vol.oninput = () => {
      volume.value = u.vol.value;
      volume.dispatchEvent(new Event('input'));
      fill();
    };
    u.presets = new Map();
    const presets = mk(
      'div',
      { class: 'rd-presets', role: 'group', 'aria-label': 'Stations' },
      ...[...STATIONS, { id: FAV, name: 'Favourites', jp: 'お気に入り', freq: '', colour: '#ff5f8a' }].map(s => {
        const count = mk('span', { class: 'rd-pf' }, s.freq || '');
        const b = key(
          'rd-preset',
          'p-' + s.id,
          s.name,
          act(() => {
            if (!radio.choose(s.id)) say('Tap the heart on a song first');
          }),
          [mk('i', { class: 'rd-lamp' }), drawn(s.id), mk('span', { class: 'rd-pn' }, mk('span', { text: s.name }), count)],
        );
        b.style.setProperty('--c', s.colour);
        u.presets.set(s.id, { b, count });
        return b;
      }),
    );
    u.listName = mk('h3');
    u.list = mk('ol', { class: 'rd-songs' });
    const rocker = (k, name, hint, run = () => radio.set(k, !radio.state[k])) => {
      const b = mk(
        'button',
        { type: 'button', role: 'switch', class: 'rd-switch', 'data-k': k, onclick: act(run) },
        mk('span', {}, mk('b', { text: name }), mk('small', { text: hint })),
        mk('i', { 'aria-hidden': 'true' }),
      );
      u['sw' + k] = b;
      return b;
    };
    u.toast = mk('div', { class: 'rd-say', role: 'status' });
    u.paused = mk('span', { class: 'rd-paused', text: 'Game paused' });
    u.close = key('rd-close', 'close', 'Close the radio', () => api.close(), icon('close'));
    u.unit = mk(
      'div',
      { class: 'rd-unit' },
      mk(
        'header',
        {},
        mk('span', { class: 'rd-brand' }, 'AKEBONO', jp('曙')),
        mk('span', { class: 'rd-model', text: 'RS-80 FM stereo' }),
        u.paused,
        u.close,
      ),
      mk(
        'div',
        { class: 'rd-now' },
        mk(
          'div',
          { class: 'rd-glass' },
          u.logo,
          mk(
            'div',
            { class: 'rd-tuned' },
            mk('div', { class: 'rd-mhz' }, u.freq, mk('small', { text: 'MHz' }), u.event),
            mk('div', { class: 'rd-name' }, u.station, u.stationJp),
            u.line,
          ),
          mk('div', { class: 'rd-song' }, mk('div', {}, u.title, u.titleJp), u.heart),
          u.meter,
        ),
        u.dial,
        keys,
        mk('label', { class: 'rd-volume' }, icon('vol'), u.vol),
      ),
      presets,
      mk(
        'div',
        { class: 'rd-side' },
        u.listName,
        u.list,
        campaign() && rocker('own', 'My own music', 'From another app: the game plays none', () => radio.own(!radio.state.own)),
        rocker('auto', 'Next song by itself', 'When one has played for a while'),
        rocker('race', 'Race music in events', 'Off: your station stays on'),
        campaign() && rocker('follow', 'Music follows your driving', 'The band answers the car'),
      ),
      u.toast,
    );
    u.el = mk('div', { id: 'radio', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Radio', hidden: '' }, u.unit);
    u.el.addEventListener('pointerdown', e => {
      if (e.target === u.el) api.close();
    });
    root.append(u.el);
  }

  function say(text) {
    ui.toast.textContent = text;
    ui.toast.classList.add('on');
    clearTimeout(said);
    said = setTimeout(() => ui.toast.classList.remove('on'), 2200);
  }
  const fill = () => ui.vol.style.setProperty('--p', ui.vol.value + '%');

  /** Everything written, after a change */
  function update() {
    if (!open) return;
    const n = radio.now(),
      s = n.station,
      own = radio.state.own,
      u = ui,
      listId = radio.over || !radio.state.station ? s.id : radio.state.station,
      songs = radio.list(listId);
    seen = [P.track, P.on, radio.over, listId, radio.state.fav.join(), radio.state.own].join('|');
    u.el.style.setProperty('--c', s.colour);
    logo(u.logo.getContext('2d'), s.id);
    u.el.classList.toggle('own', own);
    u.freq.textContent = own ? 'AUX' : s.freq;
    u.station.textContent = own ? 'My own music' : s.name;
    u.stationJp.textContent = own ? '外部入力' : s.jp;
    u.line.textContent = own ? 'Start your songs in their own app.' : s.line;
    u.title.textContent = own ? 'Game music is off' : n.track.title;
    u.titleJp.textContent = own ? '' : n.track.jp;
    u.event.hidden = own || !radio.over;
    u.heart.setAttribute('aria-pressed', n.fav);
    u.play.classList.toggle('on', P.on);
    u.play.querySelector('small').textContent = P.on ? 'Pause' : 'Play';
    const dial = STATIONS.filter(radio.heard).length;
    u.unit.classList.toggle('many', dial > 5); // three rows of presets instead of two
    u.unit.classList.toggle('full', dial > 8); // and four, small
    for (const [id, p] of u.presets) {
      p.b.setAttribute('aria-pressed', !own && id === n.preset);
      p.b.hidden = id !== FAV && !radio.heard(STATIONS.find(s => s.id === id)); // the house stations, until they are open
      if (id === FAV) {
        const k = radio.list(FAV).length;
        p.count.textContent = k ? k + (k > 1 ? ' songs' : ' song') : 'None yet';
        p.b.classList.toggle('empty', !k);
      }
    }
    for (const k of ['own', 'auto', 'race', 'follow']) u['sw' + k]?.setAttribute('aria-checked', radio.state[k]);
    u.listName.textContent = listId === FAV ? 'Your favourites' : 'On ' + s.name;
    const had = document.activeElement?.dataset?.k;
    u.list.replaceChildren(
      ...songs.map((title, i) => {
        const here = !own && title === n.track.title,
          fav = radio.state.fav.includes(title),
          tr = P.tracks.find(t => t.title === title);
        return mk(
          'li',
          {},
          mk(
            'button',
            {
              type: 'button',
              class: 'rd-row',
              'data-k': 'song:' + title,
              'aria-current': here,
              onclick: act(() => radio.choose(listId, title, 'song')),
            },
            mk('span', { class: 'rd-no', text: String(i + 1) }),
            mk('span', { class: 'rd-t' }, mk('span', { text: title }), jp(tr.jp)),
          ),
          mk(
            'button',
            {
              type: 'button',
              class: 'rd-fav',
              'data-k': 'fav:' + title,
              'aria-pressed': fav,
              'aria-label': 'Favourite ' + title,
              onclick: act(() => radio.heart(title)),
            },
            icon('heart'),
          ),
        );
      }),
      ...away(listId),
    );
    if (had && document.activeElement === document.body) focus(had);
  }
  /** The records of a house station that are still to be won: there to be seen, not to be played */
  const away = id =>
    (STATIONS.find(s => s.id === id && s.club)?.songs || [])
      .filter(t => !radio.has(t))
      .map(t => {
        const n = nightOfSong(t);
        return mk(
          'li',
          { class: 'rd-away' },
          mk('span', { class: 'rd-no', 'aria-hidden': 'true', text: '–' }),
          mk(
            'span',
            { class: 'rd-t' },
            mk('span', { text: t }),
            mk('small', { text: n ? `Win ${n.name}, ${floorOf(n.floor).level}` : 'Not won yet' }),
          ),
        );
      });
  const focus = k => (ui.el.querySelector(`[data-k="${CSS.escape(k)}"]`) || ui.play).focus({ preventScroll: false });

  // ---------- the dial and the meter ----------
  function size(c) {
    const k = Math.min(2, devicePixelRatio || 1),
      w = Math.round(c.clientWidth * k),
      h = Math.round(c.clientHeight * k);
    if (c.width !== w || c.height !== h) ((c.width = w), (c.height = h));
    const g = c.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0);
    g.imageSmoothingEnabled = false;
    return [g, c.clientWidth, c.clientHeight];
  }
  function dial() {
    const [g, w, h] = size(ui.dial),
      n = radio.now(),
      x = f => Math.round(w * (0.04 + (0.92 * (f - BAND[0])) / (BAND[1] - BAND[0])));
    const now = performance.now();
    needle = reduced.matches || !needle ? +n.freq : needle + (n.freq - needle) * Math.min(1, (now - drew) / 110);
    drew = now;
    if (!w) return;
    const lamp = g.createLinearGradient(0, 0, 0, h);
    lamp.addColorStop(0, '#5a3318');
    lamp.addColorStop(0.45, '#a8692a');
    lamp.addColorStop(1, '#4a2914');
    g.fillStyle = lamp;
    g.fillRect(0, 0, w, h);
    const hot = g.createRadialGradient(x(needle), h / 2, 0, x(needle), h / 2, h * 2);
    hot.addColorStop(0, 'rgba(255,226,160,.6)');
    hot.addColorStop(1, 'rgba(255,226,160,0)');
    g.fillStyle = hot;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff0c8';
    g.font = `${Math.max(11, Math.min(14, h * 0.24))}px DotGothic16, monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    for (let i = 0; i <= (BAND[1] - BAND[0]) * 5; i++) {
      const f = BAND[0] + i / 5,
        big = i % 10 === 0,
        mid = i % 5 === 0,
        t = big ? 10 : mid ? 7 : 4;
      g.fillRect(x(f), h - 5 - t, 1, t);
      if (big) g.fillText(String(f), x(f), h - 18);
    }
    g.fillRect(x(BAND[0]), h - 5, x(BAND[1]) - x(BAND[0]), 1);
    for (const s of STATIONS) {
      if (!radio.heard(s)) continue;
      const at = x(+s.freq),
        on = s === n.station;
      g.fillStyle = '#2a140c';
      g.fillRect(at - 6, 3, 12, on ? 13 : 11);
      g.fillStyle = s.colour;
      g.fillRect(at - 4, 5, 8, on ? 9 : 7);
      if (on) ((g.fillStyle = '#fff6e0'), g.fillRect(at - 2, 6, 3, 2));
    }
    const p = x(needle);
    g.fillStyle = 'rgba(60,8,4,.45)';
    g.fillRect(p + 2, 0, 3, h);
    g.fillStyle = '#ff3b2f';
    g.fillRect(p - 1, 0, 3, h);
    g.fillStyle = '#ffb0a0';
    g.fillRect(p, 0, 1, h);
  }
  function meter() {
    const [g, w, h] = size(ui.meter);
    if (!w) return;
    g.clearRect(0, 0, w, h);
    const cols = w > 420 ? 28 : 18,
      rows = Math.max(5, Math.floor(h / 4)),
      cw = Math.floor(w / cols),
      still = reduced.matches;
    if (!still && P.an) P.an.getByteFrequencyData(bins);
    for (let i = 0; i < cols; i++) {
      // bass on the left, one bin each, then wider and wider bands
      const a = Math.floor(1 + (i / cols) ** 2 * 80),
        b = Math.max(a + 1, Math.floor(1 + ((i + 1) / cols) ** 2 * 80));
      let v = 0;
      for (let k = a; k < b; k++) v = Math.max(v, bins[k]);
      v = still ? (P.on ? 0.4 : 0) : P.on ? Math.max(0, v / 255 - 0.18) * 1.25 * (0.85 + (i / cols) * 0.5) : 0;
      // up at once, down slowly
      levels[i] = still ? v : Math.max(Math.min(1, v), levels[i] - 0.035);
      peaks[i] = still ? v : Math.max(levels[i], peaks[i] - 0.008);
      const lit = Math.round(levels[i] * rows),
        top = Math.round(peaks[i] * rows) - 1;
      for (let q = 0; q < rows; q++) {
        const hot = q / rows;
        g.fillStyle =
          q < lit || (q === top && q > 0) ? (hot > 0.8 ? '#ff6a5e' : hot > 0.6 ? '#ffd27a' : '#8ff5dc') : 'rgba(143,245,220,.09)';
        g.fillRect(i * cw + 1, h - (q + 1) * 4 + 1, cw - 2, 3);
      }
    }
  }
  function tick() {
    if (!open) return;
    frame = requestAnimationFrame(tick);
    const listId = radio.over || !radio.state.station ? radio.now().station.id : radio.state.station;
    if (seen !== [P.track, P.on, radio.over, listId, radio.state.fav.join(), radio.state.own].join('|')) update(); // a song that followed by itself
    dial();
    meter();
  }

  // ---------- keys ----------
  function move(dx, dy) {
    const all = [...ui.el.querySelectorAll('button, input')].filter(e => e.offsetParent),
      cur = document.activeElement;
    if (!all.includes(cur)) return ui.play.focus();
    const c = cur.getBoundingClientRect(),
      cx = c.x + c.width / 2,
      cy = c.y + c.height / 2;
    let best = null,
      score = Infinity;
    for (const e of all) {
      if (e === cur) continue;
      const r = e.getBoundingClientRect(),
        x = r.x + r.width / 2 - cx,
        y = r.y + r.height / 2 - cy,
        along = x * dx + y * dy;
      if (along <= 4) continue;
      // first what lies in the same row or column, then what is nearest to it
      const gap = dx ? Math.max(0, r.top - c.bottom, c.top - r.bottom) : Math.max(0, r.left - c.right, c.left - r.right),
        q = along + (gap ? 600 + gap * 6 : 0) + Math.abs(dx ? y : x) * 0.3;
      if (q < score) ((score = q), (best = e));
    }
    if (best) best.focus();
  }
  addEventListener(
    'keydown',
    e => {
      if (!open || e.ctrlKey || e.metaKey || e.altKey) return;
      e.stopImmediatePropagation();
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key],
        k = e.key,
        does = actionOf(codeOf(e), 'camp');
      if (d && !(e.target === ui.vol && d[0])) {
        e.preventDefault();
        move(...d);
      } else if (k === 'Escape' || k === 'Backspace' || does === 'radio') {
        e.preventDefault();
        if (!e.repeat) api.close();
      } else if (does === 'stationNext' || does === 'stationPrev') act(() => radio.station(does === 'stationNext' ? 1 : -1))();
      else if (does === 'play') act(play)();
      else if (keyOf(e)) act(() => radio.song(keyOf(e) === 'next' ? 1 : -1))();
      else if (k === 'Tab') {
        const all = [...ui.el.querySelectorAll('button, input')].filter(x => x.offsetParent),
          i = all.indexOf(document.activeElement);
        e.preventDefault();
        all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
      } else if ((k === 'Enter' || k === ' ') && !ui.el.contains(e.target)) {
        e.preventDefault();
        ui.play.focus();
      }
    },
    true,
  );

  const api = {
    get isOpen() {
      return open;
    },
    open() {
      if (open) return;
      if (!built) build();
      open = true;
      back = document.activeElement;
      ui.el.hidden = false;
      document.body.classList.add('radio-open');
      ui.vol.value = volume.value;
      fill();
      ui.paused.hidden = !paused();
      needle = 0;
      levels.fill(0);
      peaks.fill(0);
      update();
      for (const e of [ui.unit, ui.list, ui.list.parentElement]) e.scrollTop = 0;
      ui.play.focus({ preventScroll: true });
      tick();
    },
    close() {
      if (!open) return;
      open = false;
      cancelAnimationFrame(frame);
      ui.el.hidden = true;
      ui.toast.classList.remove('on');
      document.body.classList.remove('radio-open');
      back?.blur?.();
      closed();
    },
    update,
  };
  return api;
}
