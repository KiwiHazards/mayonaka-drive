// Start-up: two studio logos, the autosave notice, then the start screen, which opens straight into the campaign.
// It runs while main.js builds the city, so everything that moves is a CSS transform or fade (style: intro.css).
import { update } from './update.js';
import { gameName, hazardName, hazardSign, smallName, campsName, chameleon, saveCard } from './pixels.js';

const root = document.getElementById('intro'),
  body = document.body,
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
  touch = matchMedia('(hover: none)').matches;
const el = (cls, ...kids) => {
  const e = document.createElement('div');
  e.className = cls;
  e.append(...kids);
  return e;
};
const pic = (c, cls, dots) => {
  c.className = cls;
  c.style.setProperty('--w', c.width * dots);
  c.setAttribute('aria-hidden', 'true');
  return c;
};

// ---------------------------------------------------------------- sound: a few tones of its own, once the browser allows it
let ac = null;
function wake() {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch {}
}
function tones(list, { type = 'triangle', len = 1.6, vol = 0.12, slide = 1 } = {}) {
  if (ac?.state !== 'running') return;
  const loud = (document.getElementById('vol').value / 100) ** 2;
  list.forEach(([f, at], i) => {
    const o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * loud), t + 0.03 + i * 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + len + 0.05);
  });
}
function whoosh(len = 1.1, vol = 0.35) {
  if (ac?.state !== 'running') return;
  const n = Math.floor(ac.sampleRate * len),
    b = ac.createBuffer(1, n, ac.sampleRate),
    d = b.getChannelData(0),
    s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain(),
    t = ac.currentTime;
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / n) * Math.PI) ** 2;
  s.buffer = b;
  f.type = 'bandpass';
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(300, t);
  f.frequency.exponentialRampToValueAtTime(3200, t + len * 0.45);
  f.frequency.exponentialRampToValueAtTime(200, t + len);
  g.gain.value = vol * (document.getElementById('vol').value / 100) ** 2;
  s.connect(f).connect(g).connect(ac.destination);
  s.start();
}
const SOUND = {
  hzrds: () =>
    tones(
      [
        [55, 0],
        [110, 0.05],
        [82.4, 0.5],
      ],
      { type: 'sawtooth', len: 1.3, vol: 0.09, slide: 0.98 },
    ),
  camps: () =>
    tones(
      [
        [587, 0],
        [740, 0.12],
        [880, 0.24],
        [1175, 0.4],
      ],
      { len: 1.5, vol: 0.09 },
    ),
  start: () =>
    tones(
      [
        [146.8, 0],
        [220, 0.08],
        [277.2, 0.16],
        [329.6, 0.24],
        [415.3, 0.32],
      ],
      { len: 4, vol: 0.07 },
    ), // D major nine, softly
  go: () => {
    whoosh();
    tones([[73.4, 0]], { type: 'sawtooth', len: 1.2, vol: 0.12, slide: 2.6 });
    tones(
      [
        [880, 0],
        [1318, 0.09],
      ],
      { len: 0.9, vol: 0.08 },
    );
  },
};

// ---------------------------------------------------------------- scenes
const streaks = () =>
  el(
    'in-streaks',
    ...Array.from({ length: calm ? 0 : 22 }, (_, i) => {
      const s = el(i % 3 ? 'red' : 'white');
      s.style.cssText = `top:${(i * 37) % 100}%;width:${26 + ((i * 53) % 60)}%;height:${2 + (i % 3) * 2}px;animation-delay:${((i * 29) % 90) / 100}s;animation-duration:${0.7 + ((i * 17) % 50) / 100}s`;
      return s;
    }),
  );
const text = (tag, cls, t) => Object.assign(document.createElement(tag), { className: cls, textContent: t });
const kanji = text('p', 'in-jp', '真夜中ドライブ');
kanji.lang = 'ja';
const press = text('p', 'in-press', 'Loading'),
  line = text('p', 'in-who', ''),
  fill = el('in-load', el(''));
// a newer build is online (js/update.js): a button of its own, which does not start the game
const fresh = Object.assign(text('button', 'in-update', ''), { type: 'button', hidden: true, onclick: () => update.load() });
fresh.addEventListener('pointerdown', e => e.stopPropagation());
const news = () => {
  fresh.hidden = !update.found;
  fresh.textContent = update.words;
};
addEventListener('update-news', news);
/** What main.js is at: a word, how far (0 to 1), and the line under the name */
export const status = { word: 'Loading', p: 0, line: () => '' };
const SCENES = [
  {
    id: 'hzrds',
    label: 'HZRDS Studios',
    ms: 3300,
    make: () => [
      el('in-tape'),
      pic(hazardSign(), 'in-sign', 2.4),
      pic(hazardName(), 'in-word', 3),
      pic(smallName('STUDIOS', '#f7ead8'), 'in-sub', 3),
      el('in-tape low'),
    ],
  },
  {
    id: 'camps',
    label: 'Chameleon Camps',
    ms: 3500,
    make: () => [pic(chameleon(), 'in-lizard', 4), pic(campsName(), 'in-word', 3), pic(smallName('CAMPS', '#ffd27a'), 'in-sub', 4)],
  },
  {
    id: 'notice',
    ms: 5200,
    make: () => [
      pic(saveCard(), 'in-card', 5),
      text('h2', '', 'This game saves automatically'),
      text('p', '', 'Please don’t close the page while this icon is showing.'),
      text('p', 'dim', 'Everyone and everything in this game is made up. On real roads, drive kindly.'),
    ],
  },
  {
    id: 'start',
    make: () => [
      streaks(),
      el('in-bar top'),
      el('in-bar'),
      el('in-logo', kanji, pic(gameName(), 'in-name', 2.6), el('in-line'), line),
      press,
      fill,
      fresh,
    ],
  },
];
let at = -1,
  timer = 0,
  since = 0,
  over = false,
  leaving = false;
/** The page under the start-up can be used, or not */
const awake = on => {
  for (const id of ['stage', 'deck']) document.getElementById(id).inert = !on;
};
const ready = () => body.classList.contains('ready');
function show(i) {
  clearTimeout(timer);
  at = i;
  since = performance.now();
  const q = SCENES[i],
    e = el('in-scene in-' + q.id, ...q.make());
  if (q.label) {
    e.setAttribute('role', 'img');
    e.setAttribute('aria-label', q.label);
  }
  for (const old of root.querySelectorAll('.in-scene')) {
    old.classList.add('out');
    setTimeout(() => old.remove(), 500);
  }
  root.append(e);
  root.classList.toggle('open', q.id === 'start');
  SOUND[q.id]?.();
  if (q.ms) timer = setTimeout(() => show(i + 1), q.ms);
  else invite();
}
function invite() {
  // the start screen waits for the city, then for the player
  if (over || leaving) return;
  if (!ready()) {
    press.textContent = status.word === 'Loading' || status.p === 1 ? status.word : status.word + '...';
    line.textContent = status.p === 1 ? status.line() : '';
    fill.style.setProperty('--p', status.p);
    timer = setTimeout(invite, 120);
    return;
  }
  press.textContent = touch ? 'Tap to start' : 'Press any key';
  press.classList.add('on');
  line.textContent = status.line();
  fill.hidden = true;
  root.classList.add('lit');
}
function finish() {
  if (over) return;
  over = true;
  clearTimeout(timer);
  root.remove();
  body.classList.remove('intro', 'arriving');
  watch.disconnect();
  // one press too many must not start a drive by accident
  setTimeout(
    () => {
      if (over) for (const n of ['keydown', 'keyup']) removeEventListener(n, onKey, true);
    },
    leaving ? 600 : 0,
  );
  awake(true);
  dispatchEvent(new Event('intro-over'));
}
function next() {
  wake();
  if (document.querySelector('dialog[open]')) return; // a question is in the way (js/account.js)
  if (over || leaving || performance.now() - since < 250) return;
  if (SCENES[at].id !== 'start') return show(at + 1);
  if (!ready()) return;
  leaving = true;
  SOUND.go();
  ac?.state === 'suspended' && ac.resume().then(SOUND.go);
  dispatchEvent(new Event('intro-go'));
  root.classList.add('leave');
  body.classList.add('arriving');
  setTimeout(() => {
    awake(true);
    dispatchEvent(new Event('intro-cut')); // the campaign takes over under the flash
  }, 520);
  setTimeout(finish, calm ? 560 : 1500);
}
function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'F5' || e.key === 'F12') return;
  if (document.querySelector('dialog[open]')) return; // its keys are its own
  e.stopImmediatePropagation();
  e.preventDefault();
  if (e.type === 'keydown' && !e.repeat) next();
}
// a test or a hot reload that starts driving by itself takes the start-up away
const watch = new MutationObserver(() => !leaving && body.classList.contains('driving') && finish());
function begin(from = 0) {
  over = leaving = false;
  body.classList.remove('arriving');
  body.classList.add('intro');
  awake(false);
  root.replaceChildren();
  root.className = '';
  watch.observe(body, { attributes: true, attributeFilter: ['class'] });
  for (const n of ['keydown', 'keyup']) addEventListener(n, onKey, true);
  press.className = 'in-press';
  fill.hidden = false;
  root.addEventListener('pointerdown', next);
  const pad = () => {
    if (over) return;
    try {
      const on = [...(navigator.getGamepads?.() || [])].some(p => p?.buttons.some(b => b.pressed));
      if (on && !pad.was) next();
      pad.was = on;
    } catch {}
    setTimeout(pad, 60);
  };
  pad();
  if (!root.isConnected) body.prepend(root);
  show(from);
}
const asked = new URLSearchParams(location.search);
// ?speed goes straight to the speed test's card
if (asked.has('dev') || asked.has('speed')) finish();
else begin();
/** The start screen again. logos: with everything that comes before it */
export function showStart(logos) {
  if (over) begin(logos ? 0 : SCENES.length - 1);
}
