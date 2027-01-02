// The onboard computer (車載パソコン): an old laptop wired to the car. It watches your own car's damage part by part and opens an error window
// for whatever was just hurt. One screen, drawn on one canvas: the HUD shows it (`el`, laptop.css), and so does the laptop standing in
// the cabin (js/laptopcab.js). Between errors it runs small programs: diagnosis, engine log, police band, screen saver.
// Only reads the game: no chance, nothing of the drive, nothing on the rewind's tape. What counts as news is pure (`Watch`, `says`; tools/laptop.mjs).
// The player's choices are `pc` and `pcLook` in js/damagelook.js.
import { HOT, KIT, NAMES, PARTS, health } from './harm.js';
import { level } from './damageplan.js';
import { look } from './damagelook.js';
import { CAR_STATS } from './career.js';

export const W = 224,
  H = 140;
export const HOLD = 5; // seconds a window stays
const BOOT = 4.2,
  REST = 25, // standing this long brings the screen saver
  FPS = 10;

// ---------------------------------------------------------------- what it says
/** For every part: hurt, badly hurt, gone. No longer than 20 letters, or it runs out of its window */
export const SAYS = {
  engine: ['Cylinder 3 misfire', 'Oil pressure low', 'Engine not answering'],
  frame: ['Chassis out of line', 'Chassis cracked', 'Chassis broken'],
  front: ['Panel dented', 'Crushed', 'Bumper not found'],
  rear: ['Panel dented', 'Crushed', 'Bumper not found'],
  left: ['Door panel dented', 'Door will not shut', 'Door not found'],
  right: ['Door panel dented', 'Door will not shut', 'Door not found'],
  fl: ['Losing air', 'Tyre nearly flat', 'Running on the rim'],
  fr: ['Losing air', 'Tyre nearly flat', 'Running on the rim'],
  rl: ['Losing air', 'Tyre nearly flat', 'Running on the rim'],
  rr: ['Losing air', 'Tyre nearly flat', 'Running on the rim'],
  cooler: ['Coolant leak', 'Coolant nearly gone', 'No coolant'],
  gearbox: ['Worn gear teeth', 'Gears slipping', 'Gearbox broken'],
  brakes: ['Brake pressure low', 'Brakes failing', 'No brake pressure'],
  steering: ['Wheels out of line', 'Steering rod bent', 'Steering rod broken'],
  damper: ['Damper leaking', 'Spring broken', 'No damping left'],
  shaft: ['Shaft vibration', 'Drive shaft bent', 'Drive shaft broken'],
  tank: ['Fuel leak', 'Heavy fuel leak', 'Tank holed'],
  wires: ['Short circuit', 'Voltage dropping', 'Power line cut'],
};
/** The tank (js/fuel-world.js): on the reserve, and dry. These windows stay and flash for as long as it is so */
export const FUEL = {
  reserve: { code: 'E-34', name: 'Fuel', near: 'On reserve', text: 'Running on reserve', bad: 3, stay: true },
  dry: { code: 'E-35', name: 'Fuel', near: 'No fuel', text: 'Tank is empty', bad: 4, stay: true },
};
const SHORT = { fl: 'Tyre FL', fr: 'Tyre FR', rl: 'Tyre RL', rr: 'Tyre RR' };
/** The window for a part: { code, name, text, bad: 1 to 4 } */
export function says(part, v) {
  const bad = Math.max(1, level(v));
  return {
    code: 'E-' + String(PARTS.indexOf(part) + 1).padStart(2, '0'),
    name: NAMES[part][0],
    text: SAYS[part][bad >= 4 ? 2 : bad === 3 ? 1 : 0],
    bad,
  };
}

/** What is new on a car. A blow tells of everything it touched; slow wear only of a step to worse */
export class Watch {
  constructor() {
    this.of = null;
    this.was = {};
    this.hit = 0;
    this.near = 0; // seconds since the last blow in which its damage still arrives
  }
  /** Everything as it is now is old news */
  settle(h) {
    this.of = h;
    for (const p of PARTS) this.was[p] = h?.[p] || 0;
    this.hit = h?.hit || 0;
    this.near = 0;
  }
  /** The parts hurt since the last call, the worst last */
  step(h, dt) {
    if (h !== this.of) return (this.settle(h), []);
    if (h.hit !== this.hit) {
      if (h.hit > this.hit) this.near = 0.4; // fewer than before: the game went back
      this.hit = h.hit;
    } else this.near = Math.max(0, this.near - dt);
    const out = [];
    for (const p of PARTS) {
      const v = h[p] || 0,
        d = v - this.was[p];
      if (d < 0)
        this.was[p] = v; // mended, or gone back
      else if (this.near > 0 ? d >= 0.02 : d >= 0.25 || (d >= 0.02 && level(v) > level(this.was[p]))) {
        this.was[p] = v;
        if (level(v)) out.push(p);
      }
    }
    return out.sort((a, b) => h[a] - h[b]);
  }
}

// ---------------------------------------------------------------- colours
const LOOKS = {
  grey: {
    desk: '#175d63',
    far: '#1d6f74',
    win: '#c3c0b6',
    lit: '#f5f2e6',
    shade: '#6f6c66',
    ink: '#17141c',
    bar: '#23327e',
    barInk: '#fdfaf0',
    dark: '#0b1418',
    line: '#4fe3c1',
    lv: ['#4fe3c1', '#e0a62c', '#ec7a1e', '#e02a2a', '#e02a2a'],
    err: '#c81e2c',
    warn: '#e8b020',
    blue: '#1b2fa8',
  },
  green: {
    desk: '#03140a',
    far: '#06230f',
    win: '#06200f',
    lit: '#1f8a45',
    shade: '#0e4a24',
    ink: '#5dff92',
    bar: '#124f28',
    barInk: '#b6ffcb',
    dark: '#020b05',
    line: '#3ecf6e',
    lv: ['#1f8a45', '#4fe07d', '#8dffae', '#e2ffe9', '#e2ffe9'],
    err: '#3ee677',
    errInk: '#021006',
    warn: '#8dffae',
    blue: '#0a3a1c',
  },
  amber: {
    desk: '#170c02',
    far: '#271503',
    win: '#231303',
    lit: '#a8640f',
    shade: '#573206',
    ink: '#ffb545',
    bar: '#5c3506',
    barInk: '#ffe2ad',
    dark: '#0d0701',
    line: '#e0922a',
    lv: ['#a8640f', '#f0a030', '#ffc766', '#fff1d6', '#fff1d6'],
    err: '#ffa52a',
    errInk: '#1a0d00',
    warn: '#ffc766',
    blue: '#452705',
  },
};

// ---------------------------------------------------------------- pixels
let g = null,
  P = LOOKS.grey;
const box = (x, y, w, h, c) => {
  g.fillStyle = c;
  g.fillRect(x | 0, y | 0, w, h);
};
// the page's pixel font, drawn at twice its size and read back one dot in two: whole pixels. Each letter once, as runs [x, y, length]
const letters = new Map();
let pad = null;
function letter(ch) {
  let l = letters.get(ch);
  if (l) return l;
  if (!pad) {
    const c = document.createElement('canvas');
    c.width = c.height = 40;
    pad = c.getContext('2d', { willReadFrequently: true });
  }
  pad.clearRect(0, 0, 40, 40);
  pad.font = '32px DotGothic16, monospace';
  pad.fillStyle = '#fff';
  pad.fillText(ch, 0, 28);
  const d = pad.getImageData(0, 0, 40, 32).data,
    runs = [];
  for (let y = 0; y < 16; y++)
    for (let x = 0, n = 0; x <= 18; x++) {
      const on = x < 18 && d[(y * 80 + x * 2) * 4 + 3] > 110;
      if (on) n++;
      else if (n) (runs.push([x - n, y, n]), (n = 0));
    }
  letters.set(ch, (l = { w: Math.round(pad.measureText(ch).width / 2), runs }));
  return l;
}
/** Text with its box's top left at x, y; 16 high. at 2: ends at x */
function text(s, x, y, c, at = 0) {
  s = String(s);
  if (at) for (const ch of s) x -= letter(ch).w;
  g.fillStyle = c;
  for (const ch of s) {
    const l = letter(ch);
    for (const r of l.runs) g.fillRect(x + r[0], y + r[1], r[2], 1);
    x += l.w;
  }
  return x;
}
function frame(x, y, w, h, c, up = true) {
  box(x, y, w, h, c);
  box(x, y, w, 1, up ? P.lit : P.shade);
  box(x, y, 1, h, up ? P.lit : P.shade);
  box(x, y + h - 1, w, 1, up ? P.shade : P.lit);
  box(x + w - 1, y, 1, h, up ? P.shade : P.lit);
}
function win(x, y, w, h, title, bar = P.bar, ink = P.barInk) {
  frame(x, y, w, h, P.win);
  box(x + 2, y + 2, w - 4, 16, bar);
  text(title, x + 5, y + 1, ink);
  frame(x + w - 15, y + 4, 11, 11, P.win);
  for (let i = 0; i < 5; i++) {
    box(x + w - 12 + i, y + 7 + i, 1, 1, P.ink);
    box(x + w - 8 - i, y + 7 + i, 1, 1, P.ink);
  }
}
/** The jellyfish of the maker's sign */
const FISH = ['..####..', '.######.', '########', '########', '#.#..#.#', '#..##..#', '.#.#..#.', '..#..#..'];
const fish = (x, y, k, c) =>
  FISH.forEach((r, j) => {
    for (let i = 0; i < 8; i++) if (r[i] === '#') box(x + i * k, y + j * k, k, k, c);
  });

// the car from above, nose up, 44 by 88: [part, x, y, w, h], drawn in this order
const PLAN = [
  ['frame', 10, 12, 3, 64],
  ['frame', 31, 12, 3, 64],
  ['frame', 13, 42, 18, 3],
  ['front', 8, 0, 28, 5],
  ['front', 5, 4, 5, 6],
  ['front', 34, 4, 5, 6],
  ['rear', 8, 83, 28, 5],
  ['rear', 5, 78, 5, 6],
  ['rear', 34, 78, 5, 6],
  ['left', 4, 29, 4, 33],
  ['right', 36, 29, 4, 33],
  ['fl', 1, 12, 7, 15],
  ['fr', 36, 12, 7, 15],
  ['rl', 1, 62, 7, 15],
  ['rr', 36, 62, 7, 15],
  ['cooler', 14, 7, 16, 3],
  ['engine', 15, 12, 14, 14],
  ['steering', 9, 27, 26, 2],
  ['gearbox', 19, 28, 6, 12],
  ['shaft', 21, 46, 2, 20],
  ['brakes', 9, 18, 3, 5],
  ['brakes', 32, 18, 3, 5],
  ['damper', 13, 66, 3, 8],
  ['damper', 28, 66, 3, 8],
  ['tank', 15, 68, 13, 9],
  ['wires', 27, 32, 4, 7],
];
function plan(h, x, y, hot, beat) {
  for (const [p, a, b, w, d] of PLAN) {
    const n = level(h[p]),
      on = hot && hot.includes(p);
    box(x + a, y + b, w, d, on && beat ? P.barInk : P.lv[n]);
    if (!n && w > 4 && d > 4) box(x + a + 1, y + b + 1, w - 2, d - 2, P.dark); // whole: only its outline
  }
}
const meter = (x, y, w, k, c) => {
  box(x, y, w, 7, P.shade);
  box(x + 1, y + 1, w - 2, 5, P.dark);
  for (let i = 0, n = Math.round(((w - 2) / 5) * Math.min(1, Math.max(0, k))); i < n; i++) box(x + 1 + i * 5, y + 1, 4, 5, c);
};
/** The same figure for the same number, 0 to 1. Nothing here draws chance */
const grain = n => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const whole = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');

// ---------------------------------------------------------------- the programs
/** s: what the computer knows now (`read` below). Each draws between the top and the bar at the foot, 122 high */
const APPS = {
  diag(s) {
    win(2, 2, 220, 119, 'Diagnosis 診断');
    frame(7, 22, 54, 95, P.dark, false);
    plan(s.harm, 12, 26, null, false);
    const bad = PARTS.filter(p => level(s.harm[p])).sort((a, b) => s.harm[b] - s.harm[a]);
    if (!bad.length) {
      text('All systems OK', 68, 22, P.ink);
      text('異常なし', 68, 40, P.ink);
    } else
      bad.slice(0, 3).forEach((p, i) => {
        text(SHORT[p] || NAMES[p][0], 68, 21 + i * 17, P.ink);
        text(Math.round(s.harm[p] * 100) + '%', 216, 21 + i * 17, P.ink, 2);
      });
    if (bad.length > 3) text(`and ${bad.length - 3} more`, 68, 72, P.ink);
    text('Health', 68, 99, P.ink);
    meter(122, 104, 92, s.left, P.lv[s.left > 0.7 ? 0 : s.left > 0.4 ? 1 : s.left > 0.15 ? 2 : 3]);
  },
  log(s) {
    win(2, 2, 220, 119, 'Engine log 記録');
    frame(7, 22, 210, 62, P.dark, false);
    for (let i = 1; i < 6; i++) box(8 + i * 35, 23, 1, 60, P.far);
    for (let i = 1; i < 4; i++) box(8, 23 + i * 15, 208, 1, P.far);
    const draw = (list, c) => {
      let was = null;
      for (let i = 0; i < 104; i++) {
        const v = list[(s.at + i) % 104],
          y = 81 - Math.round(Math.min(1, v) * 56);
        box(8 + i * 2, was === null ? y : Math.min(y, was), 2, 1 + Math.abs(y - (was ?? y)), c);
        was = y;
      }
    };
    draw(s.push, P.lv[1]);
    draw(s.revs, P.line);
    text(whole(s.rpm) + ' rpm', 8, 85, P.ink);
    text(Math.round(s.kmh) + ' km/h', 216, 85, P.ink, 2);
    text(s.turbo ? 'Boost' : 'No turbo', 8, 101, P.ink);
    if (s.turbo) meter(54, 106, 62, s.boost, P.lv[1]);
    text('Top ' + Math.round(s.top), 216, 101, P.ink, 2);
  },
  band(s) {
    win(2, 2, 220, 119, 'Police band 無線');
    frame(7, 22, 210, 62, P.dark, false);
    for (let i = 0; i < 34; i++) {
      const near = Math.exp(-(((i - 21) / 2.6) ** 2)) * s.signal,
        v = 0.07 + 0.1 * grain(i * 3 + Math.floor(s.t * 5)) + near * (0.8 + 0.2 * grain(i + Math.floor(s.t * 5) * 7)),
        n = Math.round(v * 14);
      for (let k = 0; k < n; k++) box(10 + i * 6, 79 - k * 4, 5, 3, k > 9 ? P.lv[3] : k > 5 ? P.lv[1] : P.line);
    }
    const word = s.chased ? 'Calling all cars' : s.unit < 400 ? 'Voice on 8 channel' : 'Nobody talking';
    text(s.mute ? 'No signal' : word, 8, 85, P.ink);
    text(s.unit < 400 && !s.mute ? `Nearest car ${Math.round(s.unit / 10) * 10} m` : 'Listening...', 8, 101, P.ink);
  },
  rest(s) {
    box(0, 0, W, H, '#000');
    const go = (v, n) => Math.abs((((v % (2 * n)) + 2 * n) % (2 * n)) - n);
    const x = go(s.t * 17, W - 48),
      y = go(s.t * 11 + 30, H - 64);
    fish(x, y, 6, P.line);
    text('KURAGE', x, y + 48, P.barInk);
  },
};
const ORDER = ['diag', 'log', 'band'];

function desk(s) {
  box(0, 0, W, H, P.desk);
  for (let y = 0; y < 122; y += 4) box(0, y, W, 1, P.far);
  fish(150, 30, 7, P.far);
  frame(0, 122, W, 18, P.win);
  frame(2, 124, 62, 14, P.win);
  fish(5, 127, 1, P.ink);
  text('Kurage', 15, 122, P.ink);
  text(s.clock, 220, 122, P.ink, 2);
  const n = s.wins.length;
  if (n) text(n > 1 ? n + ' errors' : '1 error', 74, 122, P.ink);
}
/** Front to back: the newest in front, a step down and to the left of the one before */
function errors(s) {
  frame(3, 14, 54, 95, P.dark, false);
  plan(
    s.harm,
    8,
    18,
    s.wins.map(w => w.part),
    s.beat,
  );
  const few = s.wins.slice(-3);
  few.forEach((w, i) => {
    const k = few.length - 1 - i,
      x = 42 + k * 5,
      y = 34 - k * 14,
      top = !k,
      flash = top && (w.stay || w.fresh > 0) && s.beat;
    win(x, y, 170, 74, `エラー ${w.code}`, flash ? P.ink : P.err, flash ? P.win : P.errInk || P.barInk);
    if (!top) return;
    // a triangle with a stroke in it
    for (let j = 0; j < 15; j++) box(x + 14 - (j >> 1), y + 23 + j, (j >> 1) * 2 + 1, 1, flash ? P.err : P.warn);
    box(x + 13, y + 28, 2, 5, P.dark);
    box(x + 13, y + 35, 2, 2, P.dark);
    text(w.name, x + 27, y + 22, P.ink);
    // longer ones begin further left
    text(w.text, x + (w.text.length > 17 ? 4 : 27), y + 38, P.ink);
    if (w.v == null) return;
    meter(x + 6, y + 60, 112, w.v, P.lv[w.bad]);
    text(Math.round(w.v * 100) + '%', x + 162, y + 55, P.ink, 2);
  });
}
function start(s) {
  box(0, 0, W, H, '#000');
  const c = P === LOOKS.grey ? '#c8d0cc' : P.ink,
    n = s.boot,
    line = (at, i, t) => n > at && text(t, 4, 2 + i * 17, c);
  fish(190, 6, 3, P.line);
  line(0.15, 0, 'KURAGE Note 486');
  line(0.5, 1, `Memory ${Math.min(16384, Math.floor(Math.max(0, n - 0.5) * 16) * 1024)} KB`);
  line(1.5, 3, 'Car    ' + s.car.slice(0, 18));
  line(1.9, 4, 'Engine link .... OK');
  line(2.3, 5, 'Sensors 18 ..... OK');
  line(2.8, 6, '夜行 OS 2.1');
  if (n > 2.8) box(4, 124, Math.min(1, (n - 2.8) / 1.2) * 216, 6, P.line);
}
/** A wreck */
function fatal(s) {
  const c = P === LOOKS.grey ? '#f4f6ff' : P.barInk;
  box(0, 0, W, H, P.blue);
  box(58, 8, 108, 18, c);
  text('致命的エラー', 64, 9, P.blue);
  text('The car has stopped', 8, 36, c);
  text('and cannot go on.', 8, 53, c);
  text('E-99 ' + s.worst, 8, 76, c);
  text('Please call a tow', 8, 106, c);
  if (Math.floor(s.t * 2) % 2) box(146, 119, 8, 2, c);
}
function mending(s) {
  win(30, 36, 164, 62, 'Repair kit 修理');
  text(SHORT[s.mend] || NAMES[s.mend][0], 38, 55, P.ink);
  text(Math.round(s.mendK * 100) + '%', 186, 55, P.ink, 2);
  meter(38, 78, 148, s.mendK, P.line);
}
/** What a hard life does to the screen itself: dead lines, then a crack */
function worn(s) {
  if (s.left < 0.55) box(171, 0, 1, H, '#e85ad0');
  if (s.left < 0.4) box(0, 47, W, 1, '#69f0ff');
  if (s.left < 0.25) {
    let x = W - 26;
    for (let y = 0; y < 76; y++) {
      x += grain(y) > 0.62 ? 1 : grain(y + 90) > 0.5 ? -1 : 0;
      box(x, y, 1, 1, '#05040a');
      box(x + 1, y, 1, 1, '#ffffff90');
      if (y > 30 && y < 62) box(x + (y - 30), y - ((y - 30) >> 1), 1, 1, '#05040a');
    }
  }
}
/** Jammed by the police, or the wiring gives out for a moment: rows pushed aside */
function torn(s, hard) {
  const n = Math.floor(s.t * 6);
  for (let i = 0; i < (hard ? 9 : 3); i++) {
    const y = Math.floor(grain(n * 9 + i) * (H - 8)),
      d = 2 + Math.floor(grain(n + i * 5) * 6);
    g.drawImage(g.canvas, 0, y, W, d, Math.round((grain(n * 3 + i) - 0.5) * (hard ? 40 : 14)), y, W, d);
    if (hard) box(Math.floor(grain(i + n * 2) * W * 0.6), y, 70, 1, P.barInk);
  }
}

// ---------------------------------------------------------------- in the cabin
// From the seat the whole screen is some 150 pixels wide: the same things in large print, on 112 by 70, drawn twice as large
const half = (h, x, y, hot, beat) => {
  g.save();
  g.translate(x, y);
  g.scale(0.5, 0.5);
  plan(h, 0, 0, hot, beat);
  g.restore();
};
const head = (t, bar, ink) => {
  box(0, 0, 112, 70, P.win);
  box(0, 0, 112, 17, bar);
  text(t, 3, 1, ink);
};
const short = p => SHORT[p] || NAMES[p][0];
const NEAR = {
  start(s) {
    const c = P === LOOKS.grey ? '#c8d0cc' : P.ink;
    box(0, 0, 112, 70, '#000');
    fish(92, 4, 2, P.line);
    text('KURAGE', 3, 1, c);
    if (s.boot > 0.6) text('Engine OK', 3, 20, c);
    if (s.boot > 1.7) text('Sensors OK', 3, 37, c);
    box(3, 60, Math.min(1, s.boot / BOOT) * 106, 5, P.line);
  },
  fatal(s) {
    const c = P === LOOKS.grey ? '#f4f6ff' : P.barInk;
    box(0, 0, 112, 70, P.blue);
    box(4, 2, 104, 18, c);
    text('致命的エラー', 8, 3, P.blue);
    text('E-99', 8, 26, c);
    text('Call a tow', 8, 46, c);
  },
  error(s) {
    const w = s.wins[s.wins.length - 1],
      flash = (w.stay || w.fresh > 0) && s.beat;
    head(`エラー ${w.code}`, flash ? P.ink : P.err, flash ? P.win : P.errInk || P.barInk);
    box(0, 17, 27, 53, P.dark);
    half(
      s.harm,
      2,
      21,
      s.wins.map(q => q.part),
      s.beat,
    );
    text(w.near || short(w.part), 30, 19, P.ink);
    if (w.v == null) return;
    text(Math.round(w.v * 100) + '%', 30, 36, P.ink);
    meter(30, 58, 77, w.v, P.lv[w.bad]);
  },
  mending(s) {
    head('修理 Repair', P.bar, P.barInk);
    text(short(s.mend), 4, 20, P.ink);
    text(Math.round(s.mendK * 100) + '%', 4, 38, P.ink);
    meter(4, 58, 102, s.mendK, P.line);
  },
  diag(s) {
    const bad = PARTS.reduce((a, p) => (s.harm[p] > s.harm[a] ? p : a), 'engine'),
      n = level(s.harm[bad]);
    head('診断 ' + s.clock, P.bar, P.barInk);
    box(0, 17, 27, 53, P.dark);
    half(s.harm, 2, 21, null, false);
    text(n ? short(bad) : 'All OK', 30, 19, P.ink);
    text(n ? Math.round(s.harm[bad] * 100) + '%' : '異常なし', 30, 36, P.ink);
    meter(30, 58, 77, s.left, P.lv[s.left > 0.7 ? 0 : s.left > 0.4 ? 1 : s.left > 0.15 ? 2 : 3]);
  },
  log(s) {
    box(0, 0, 112, 70, P.dark);
    for (let i = 1; i < 4; i++) box(0, i * 13, 112, 1, P.far);
    for (let i = 1; i < 6; i++) box(i * 20, 0, 1, 52, P.far);
    const draw = (list, c) => {
      let was = null;
      for (let i = 0; i < 104; i++) {
        const y = 50 - Math.round(Math.min(1, list[(s.at + i) % 104]) * 46);
        box(4 + i, was === null ? y : Math.min(y, was), 1, 2 + Math.abs(y - (was ?? y)), c);
        was = y;
      }
    };
    draw(s.push, P.lv[1]);
    draw(s.revs, P.line);
    text(whole(s.rpm) + ' rpm', 108, 53, P.barInk, 2);
  },
  band(s) {
    head('無線 Police', P.bar, P.barInk);
    box(0, 17, 112, 34, P.dark);
    const n = Math.floor(s.t * 5);
    for (let i = 0; i < 18; i++) {
      const v = 0.08 + 0.12 * grain(i * 3 + n) + Math.exp(-(((i - 11) / 1.8) ** 2)) * s.signal * (0.8 + 0.2 * grain(i + n * 7));
      for (let k = 0, m = Math.round(v * 8); k < m; k++) box(3 + i * 6, 46 - k * 4, 5, 3, k > 5 ? P.lv[3] : k > 3 ? P.lv[1] : P.line);
    }
    text(s.mute ? 'No signal' : s.unit < 400 ? Math.round(s.unit / 10) * 10 + ' m' : 'Nobody near', 4, 53, P.ink);
  },
  rest(s) {
    box(0, 0, 112, 70, '#000');
    const go = (v, n) => Math.abs((((v % (2 * n)) + 2 * n) % (2 * n)) - n);
    fish(go(s.t * 9, 72), go(s.t * 6 + 9, 30), 5, P.line);
  },
};

// ---------------------------------------------------------------- the computer
/** h: the element maker of js/menu.js; sfx(name, level) */
export function createLaptop({ h, sfx }) {
  const canvas = h('canvas', { width: W, height: H, 'aria-hidden': 'true' }),
    led = h('i', {}),
    el = h('button', { type: 'button', class: 'hud-laptop', hidden: true, tabindex: '-1', 'aria-label': 'Onboard computer' }, [
      h('span', { class: 'lt-lid' }, canvas, h('span', { class: 'lt-name' }, 'KURAGE', led)),
      h('span', { class: 'lt-keys' }),
    ]),
    still = matchMedia('(prefers-reduced-motion: reduce)'),
    touch = matchMedia('(hover: none)'), // a small one on the road: large print there too
    watch = new Watch(),
    said = { heat: false, fire: false, fade: false, nitro: 0, chased: false, fuel: '' },
    s = {
      t: 0,
      wins: [],
      harm: null,
      left: 1,
      boot: 0,
      beat: false,
      revs: new Float32Array(104),
      push: new Float32Array(104),
      at: 0,
      top: 0,
      unit: Infinity,
      signal: 0,
      clock: '',
      car: '',
      worst: '',
      mend: '',
      mendK: 0,
    };
  let app = 0,
    open = false, // on the HUD
    pinned = false, // opened by hand
    stood = 0,
    drawnAt = -1,
    logAt = 0,
    rang = -9,
    car = '',
    clockAt = -1,
    alarm = '';
  const self = {
    el,
    canvas,
    W,
    H,
    draws: 0, // goes up whenever the picture changed
    glow: 0, // 0 to 1, how alarmed it is: the light it throws in the cabin
    state: s,
    get open() {
      return open;
    },
    /** Open, and there was room for it among the rest of the HUD (js/aside.js) */
    get shown() {
      return open && !el.classList.contains('no-room');
    },
    get app() {
      return ORDER[app];
    },
    /** The key, or a finger on it: errors are put away first, then the next program; after the last one the HUD's goes */
    press(cab = false) {
      if (look.pc === 'off') return false;
      sfx('flash', 0.7);
      stood = 0;
      if (s.wins.length) return ((s.wins.length = 0), (drawnAt = -1), true);
      if (!cab && !open) pinned = true;
      else if (s.boot >= BOOT) {
        app = (app + 1) % ORDER.length;
        if (!app && !cab) pinned = false;
      }
      drawnAt = -1;
      return true;
    },
    /** A window. key: one for each thing, so that the same one is only brought forward */
    tell(key, w, v = null, part = key) {
      const i = s.wins.findIndex(x => x.key === key),
        was = i < 0 ? null : s.wins.splice(i, 1)[0];
      // rubbing along a wall is one error that grows, not a new one each time
      const fresh = was && was.fresh > -1.5 ? was.fresh : 1.6;
      s.wins.push({ ...w, key, part, v, left: HOLD, fresh });
      if (s.wins.length > 6)
        s.wins.splice(
          s.wins.findIndex(x => !x.stay),
          1,
        );
      drawnAt = -1;
      if (s.t - rang > 1.4 && !was) {
        rang = s.t;
        sfx(w.bad >= 3 ? 'pcfault' : 'pcerror', 0.8);
      }
    },
    /** Every frame. camp: the campaign. live: driving, no menu or film; cab: the laptop in the cabin is in view */
    tick(dt, camp, live, cab) {
      const H0 = camp.harm,
        b = camp.body,
        away = camp.jump.on || camp.tdrive.on || camp.school.on || look.pc === 'off' || !H0;
      if (!live || away) {
        watch.settle(H0);
        s.wins.length = 0;
        said.heat = said.fire = said.fade = false;
        said.fuel = '';
        if (away) pinned = false;
        show(false);
        self.glow = 0;
        return;
      }
      s.t += dt;
      // another car: it starts up again
      if (camp.career.state.current !== car) {
        car = camp.career.state.current;
        s.car = CAR_STATS[car]?.name || '';
        s.boot = s.top = 0;
        s.revs.fill(0);
        s.push.fill(0);
        app = 0;
        if (cab) sfx('pcboot', 0.6);
      }
      s.boot += dt;
      s.harm = H0;
      if (camp.damageMode !== 'off') {
        for (const p of watch.step(H0, dt)) self.tell(p, says(p, H0[p]), H0[p]);
        once(
          'heat',
          H0.heat >= HOT,
          H0.heat < HOT - 0.12,
          { code: 'E-31', name: 'Temperature', near: 'Too hot', text: 'Engine overheating', bad: 3 },
          'cooler',
        );
        once(
          'fire',
          H0.fire > 0,
          !(H0.fire > 0),
          { code: 'E-32', name: 'Fire', near: 'Fire', text: 'Fire under the hood', bad: 4 },
          'engine',
        );
        once('fade', H0.fade > 0.55, H0.fade < 0.2, { code: 'E-33', name: 'Brakes', text: 'Brakes overheating', bad: 2 }, 'brakes');
      }
      tankful(camp.fuel?.reserve ?? null);
      for (let i = s.wins.length; i--;) {
        const w = s.wins[i];
        if (w.stay) continue; // `tankful` takes it away
        w.left -= dt;
        w.fresh -= dt;
        // put right, or the game went back before it happened
        if (w.left <= 0 || (w.v != null && (H0[w.part] || 0) < w.v - 0.03)) (s.wins.splice(i, 1), (drawnAt = -1));
      }
      // for show, and only where somebody is looking already
      const seen = cab || open;
      said.nitro = b.burning ? said.nitro + dt : 0;
      if (said.nitro > 1.2 && said.nitro - dt <= 1.2 && seen)
        self.tell('nitro', { code: 'W-07', name: 'Nitro', near: 'Pressure', text: 'Manifold pressure', bad: 1 }, null, 'engine');
      if (camp.police.busy !== said.chased) {
        said.chased = camp.police.busy;
        if (said.chased && seen && !pinned) app = 2;
      }
      stood = b.speed > 1 || s.wins.length || camp.police.busy ? 0 : stood + dt;
      read(camp, b, dt);
      show(
        !cab && (pinned || look.pc === 'always' || (look.pc === 'hit' && (s.wins.length > 0 || (open && s.out > 0 && (s.out -= dt) > 0)))),
      );
      if (s.wins.length) s.out = 0.6; // it does not shut with the last window
      const top = s.wins[s.wins.length - 1],
        stays = s.wins.some(w => w.stay),
        ringing = stays || (!!top && top.fresh > 0);
      s.beat = !still.matches && ringing && Math.floor((stays ? s.t : top.fresh) * 4) % 2 === 1; // twice a second, no faster
      self.glow = ringing ? (still.matches ? 0.6 : s.beat ? 1 : 0.35) : 0;
      const a = !top ? '' : s.beat ? 'on' : 'yes';
      if (a !== alarm) el.dataset.alarm = alarm = a;
      if ((open || cab) && (drawnAt < 0 || s.t - drawnAt >= 1 / FPS || s.t < drawnAt)) draw(camp, cab || touch.matches);
    },
  };
  /** The reserve: k, how much of it is left, or null. Put away with the key it stays away until the tank is dry */
  function tankful(k) {
    const now = k === null ? '' : k > 0 ? 'reserve' : 'dry',
      i = s.wins.findIndex(w => w.key === 'fuel');
    if (now === said.fuel) {
      if (i >= 0) s.wins[i].v = k;
      return;
    }
    said.fuel = now;
    if (i >= 0) (s.wins.splice(i, 1), (drawnAt = -1));
    if (now) self.tell('fuel', FUEL[now], k, 'tank');
  }
  function once(id, on, off, w, part) {
    if (said[id]) {
      if (off) said[id] = false;
    } else if (on) {
      said[id] = true;
      self.tell(id, w, null, part);
    }
  }
  function show(v) {
    if (v === open) return;
    open = v;
    el.hidden = !v;
    drawnAt = -1;
  }
  const at = { x: 0, z: 0 };
  function read(camp, b, dt) {
    s.rpm = b.rpm;
    s.kmh = Math.abs(b.speed) * 3.6;
    s.top = Math.max(s.top, s.kmh);
    s.turbo = b.spec.turbo > 0;
    s.boost = b.boost || 0;
    if ((logAt += dt) > 0.15) {
      logAt = 0;
      s.revs[s.at] = b.rpm / (b.spec.redline || 7000);
      s.push[s.at] = s.turbo ? s.boost : 0;
      s.at = (s.at + 1) % 104;
    }
    s.left = camp.harm.out ? 0 : health(camp.harm);
    s.mute = camp.tools.mute > 0;
    s.chased = camp.police.busy;
    const patch = camp.harm.patch > 0;
    s.mend = patch ? PARTS[camp.harm.patchP] : '';
    s.mendK = patch ? 1 - camp.harm.patch / KIT.time : 0;
  }
  function draw(camp, large) {
    drawnAt = s.t;
    P = LOOKS[look.pcLook] || LOOKS.grey;
    g ||= canvas.getContext('2d');
    if (clockAt < 0 || Math.abs(s.t - clockAt) > 5) {
      clockAt = s.t;
      const d = new Date();
      s.clock = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
    // how far off the nearest police car is
    const e = camp.E.hero().group.matrixWorld.elements;
    at.x = e[12];
    at.z = e[14];
    s.unit = Infinity;
    for (const u of camp.police.units)
      if (u.busy && u.h?.on) {
        const q = u.o.group.matrixWorld.elements;
        s.unit = Math.min(s.unit, Math.hypot(q[12] - at.x, q[14] - at.z));
      }
    s.signal = Math.max(0, 1 - s.unit / 400);
    const { harm } = camp;
    if (harm.out) {
      const w = PARTS.reduce((a, p) => (harm[p] > harm[a] ? p : a), 'engine');
      s.worst = NAMES[w][0];
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    const wait = s.boot < BOOT && !s.wins.length,
      rest = stood > REST && !pinned;
    if (harm.dark && !harm.out) box(0, 0, W, H, '#050407');
    else if (large) {
      g.scale(2, 2);
      NEAR[harm.out ? 'fatal' : wait ? 'start' : s.wins.length ? 'error' : s.mend ? 'mending' : rest ? 'rest' : ORDER[app]](s);
      g.setTransform(1, 0, 0, 1, 0, 0);
    } else if (harm.out) fatal(s);
    else if (wait) start(s);
    else if (rest) APPS.rest(s);
    else {
      desk(s);
      if (s.wins.length) errors(s);
      else {
        APPS[ORDER[app]](s);
        if (s.mend) mending(s);
      }
    }
    if (!harm.dark) {
      worn(s);
      if (!still.matches && (s.mute || harm.wires >= 0.7)) torn(s, s.mute);
    }
    self.draws++;
  }
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); // the keyboard stays with the car
    self.press();
  });
  return self;
}
