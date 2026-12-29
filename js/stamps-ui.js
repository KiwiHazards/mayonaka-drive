// The stamp book's screen and the one line on the road. Seals are drawn in code on one canvas, made when the book is first
// opened. Data and rules: stamps.js. Styles: stamps.css.
import { CAR_IDS, CLASSES, EVENTS, TRAPS } from './career.js';
import { MYTHS } from './myths.js';
import { PAGES, STAMPS, STAMP, PAGE_PAY, BOOK_PAY, earned, pending, mark, pay } from './stamps.js';

export const K = { EVENTS, TRAPS, CAR_IDS, CLASSES, MYTHS: MYTHS.map(m => m.id) };
const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
};
const jp = (t, cls = '') => mk('span', { lang: 'ja', className: cls, textContent: t });
const yen = v => '¥' + v.toLocaleString('en-US');

// ---------------------------------------------------------------- the seals
const SIZE = 128,
  COLS = 10,
  INK = { red: [184, 38, 48], indigo: [42, 62, 140], green: [32, 108, 74] };
/** Small marks between the two rings, one kind for each page */
const MOTIF = [
  g => g.fillRect(-2, -2, 4, 4),
  g => g.fillRect(-1, -3, 2, 6),
  g => (g.beginPath(), g.arc(0, 2, 3, Math.PI, 0), g.stroke()),
  g => g.fillRect(-3, -1, 6, 3),
  g => (g.beginPath(), g.moveTo(-4, 3), g.lineTo(0, -3), g.lineTo(4, 3), g.fill()),
  g => (g.beginPath(), g.arc(0, 0, 3, 0.6, 4.6), g.stroke()),
  g => (g.fillRect(-4, -1, 3, 3), g.fillRect(2, -1, 3, 3)),
  g => (g.beginPath(), g.arc(0, 0, 2.5, 0, Math.PI * 2), g.stroke()),
  g => (g.beginPath(), g.moveTo(0, -3.5), g.lineTo(3, 0), g.lineTo(0, 3.5), g.lineTo(-3, 0), g.fill()),
  g => (g.fillRect(-3, -1, 6, 2), g.fillRect(-1, -3, 2, 6)),
];

function face(g, t) {
  const round = t.shape === 'round',
    chars = [...t.seal],
    two = chars.length > 1; // two characters take the middle: a thinner frame and no marks
  g.fillStyle = g.strokeStyle = '#000';
  g.lineWidth = 6;
  g.beginPath();
  if (round) g.arc(64, 64, 59, 0, Math.PI * 2);
  else g.roundRect(5, 5, 118, 118, 14);
  g.stroke();
  g.lineWidth = 2;
  g.beginPath();
  if (round) g.arc(64, 64, two ? 53 : 47, 0, Math.PI * 2);
  else g.roundRect(two ? 12 : 18, two ? 12 : 18, two ? 104 : 92, two ? 104 : 92, 7);
  g.stroke();
  const n = two ? 0 : round ? 16 : 24;
  for (let i = 0; i < n; i++) {
    g.save();
    if (round) {
      g.translate(64, 64);
      g.rotate((i / n) * Math.PI * 2);
      g.translate(0, -51.5);
    } else {
      // six along each side
      const side = Math.floor(i / 6),
        at = 29 + (i % 6) * 14;
      g.translate(64, 64);
      g.rotate((side * Math.PI) / 2);
      g.translate(at - 64, -52.5);
    }
    MOTIF[t.page](g);
    g.restore();
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const size = two ? 48 : 64;
  g.font = `${size}px DotGothic16, monospace`;
  g.lineWidth = 1.5;
  chars.forEach((c, i) => {
    const y = (two ? 65 : 66) + (i - (chars.length - 1) / 2) * size;
    g.fillText(c, 64, y);
    if (!two) g.strokeText(c, 64, y); // a carved stroke is heavier than a printed one
  });
}
/** Hard edges, then the ink as it came off the pad: heavier on one side, with pin holes */
function ink(g, t) {
  const img = g.getImageData(0, 0, SIZE, SIZE),
    d = img.data,
    [r, gr, b] = INK[t.ink];
  let seed = 2166136261 ^ (t.i * 16777619);
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  const lean = rnd() * Math.PI * 2,
    holes = new Set();
  for (let i = 0; i < 420; i++) holes.add((((rnd() * SIZE) / 2) | 0) + (((rnd() * SIZE) / 2) | 0) * (SIZE / 2));
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const p = (y * SIZE + x) * 4,
        on = d[p + 3] > 100,
        press = 0.84 + (((x - 64) * Math.cos(lean) + (y - 64) * Math.sin(lean)) / 64) * 0.16,
        patch = Math.sin(x * 0.11 + lean * 3) * Math.sin(y * 0.13 + lean * 5);
      d[p] = r;
      d[p + 1] = gr;
      d[p + 2] = b;
      d[p + 3] = on && !holes.has((x >> 1) + (y >> 1) * (SIZE / 2)) ? Math.round(255 * Math.min(1, press + patch * 0.12)) : on ? 70 : 0;
    }
  g.putImageData(img, 0, 0);
}
let sheet = null;
function atlas() {
  if (sheet) return sheet;
  sheet = mk('canvas', { width: COLS * SIZE, height: Math.ceil(STAMPS.length / COLS) * SIZE });
  const out = sheet.getContext('2d'),
    one = mk('canvas', { width: SIZE, height: SIZE }),
    g = one.getContext('2d', { willReadFrequently: true });
  for (const t of STAMPS) {
    g.clearRect(0, 0, SIZE, SIZE);
    face(g, t);
    ink(g, t);
    out.drawImage(one, (t.i % COLS) * SIZE, Math.floor(t.i / COLS) * SIZE);
  }
  return sheet;
}
export function seal(t) {
  const c = mk('canvas', { width: SIZE, height: SIZE, className: 'stk-seal' });
  c.getContext('2d').drawImage(atlas(), (t.i % COLS) * SIZE, Math.floor(t.i / COLS) * SIZE, SIZE, SIZE, 0, 0, SIZE, SIZE);
  c.style.rotate = t.angle.toFixed(2) + 'deg';
  c.setAttribute('aria-hidden', 'true');
  return c;
}

// ---------------------------------------------------------------- the book
let page = 0,
  fresh = new Set(), // new since the book was last closed: they are marked on the page
  kit = null,
  open = false,
  just = 0, // yen paid as the book was opened, said while it stays open
  opened = 0; // times the book was shown: the road has nothing left to say of what was in it

/** How many are inked, for the menu */
export const count = career => `${earned(career, K).size} / ${STAMPS.length}`;
function turn(n) {
  const to = Math.max(0, Math.min(PAGES.length - 1, n));
  if (to === page) return false;
  const back = to < page;
  page = to;
  kit.sound('move');
  kit.focusNext('stk-' + PAGES[page].stamps[back ? 2 : 0].id);
  kit.render();
  return true;
}
/** Arrow keys and the d-pad: past the edge of the page, the next one. True when it was taken */
export function stampsMove(dx) {
  const cur = document.activeElement;
  if (!dx || !cur?.classList.contains('stk-slot')) return false;
  const a = cur.getBoundingClientRect(),
    beside = [...cur.parentNode.children].some(el => {
      const b = el.getBoundingClientRect();
      return el !== cur && Math.abs(b.top - a.top) < a.height / 2 && (b.left - a.left) * dx > 0;
    });
  return !beside && turn(page + dx);
}
/** Page Up, Page Down, Home, End */
export function stampsLeap(key) {
  const to = { PageUp: page - 1, PageDown: page + 1, Home: 0, End: PAGES.length - 1 }[key];
  if (to === undefined) return false;
  turn(to);
  return true;
}
/** The book has been shut: what was new has been seen */
export function stampsShut() {
  if (open) (fresh.clear(), (just = 0));
  open = false;
}

/** k: {career, button, panel, sound, say, render, focusNext, save} from menu.js */
export function stampsScreen(k) {
  kit = k;
  const { career, button, panel } = k,
    s = career.state,
    have = earned(career, K),
    news = pending(career, K, have),
    paid = pay(career, K, have);
  mark(s, news);
  news.forEach(id => fresh.add(id));
  if (!open && news.length) page = STAMP[news[0]].page;
  open = true;
  opened++;
  if (news.length || paid.length) k.save();
  if (paid.length) {
    const sum = paid.reduce((a, p) => a + p.cash, 0);
    just += sum;
    k.sound('buy');
    k.say(`${paid.length > 1 ? 'Pages complete' : 'Page complete'}. ${yen(sum)} paid.`);
  }

  const p = PAGES[page],
    inked = p.stamps.filter(t => have.has(t.id)).length,
    done = !!s.stamps?.paid?.includes(page + 1),
    name = t => (t.secret && !have.has(t.id) ? '???' : t.name),
    how = t => (t.secret && !have.has(t.id) ? '???' : t.how);

  const slipName = mk('h3'),
    slipHow = mk('p'),
    slipState = mk('p', { className: 'stk-state' });
  const tell = t => {
    slipName.textContent = name(t);
    slipHow.textContent = how(t);
    slipState.textContent = !have.has(t.id) ? 'Not yet inked' : fresh.has(t.id) ? 'Newly inked' : 'Inked';
  };
  const slots = p.stamps.map((t, n) => {
    const got = have.has(t.id),
      b = button(
        [
          mk(
            'span',
            { className: 'stk-bed' },
            got ? seal(t) : mk('span', { className: `stk-ring stk-${t.shape}` }),
            got && fresh.has(t.id) ? mk('b', { className: 'stk-new', textContent: 'New' }) : null,
          ),
          mk('span', { className: 'stk-name', textContent: name(t) }),
        ],
        () => tell(t),
        {
          class: 'stk-slot' + (got ? ' got' : ''),
          'data-k': 'stk-' + t.id,
          'aria-label': `${name(t)}. ${how(t)} ${got ? 'Inked' : 'Not yet'}`,
        },
      );
    if (!n) b.dataset.first = '';
    b.addEventListener('focus', () => tell(t));
    b.addEventListener('pointerenter', () => tell(t));
    return b;
  });
  tell(p.stamps[0]);

  const arrow = (d, label, key) =>
    button(d < 0 ? '‹' : '›', () => turn(page + d), {
      class: 'stk-turn',
      'data-k': key,
      'aria-label': label,
      ...((d < 0 ? page === 0 : page === PAGES.length - 1) ? { 'aria-disabled': 'true' } : {}),
    });
  const paper = mk(
    'div',
    { className: 'stk-paper' },
    mk(
      'header',
      {},
      mk('h3', {}, jp(p.jp, 'stk-jp'), mk('span', { textContent: p.name })),
      mk('p', { textContent: `Page ${page + 1} of ${PAGES.length} · ${inked} of 6` }),
    ),
    mk('div', { className: 'stk-grid' }, ...slots),
    mk(
      'footer',
      {},
      done ? jp('済', 'stk-done') : null,
      mk('p', {
        textContent: done ? `Page complete. ${yen(PAGE_PAY[page])} paid.` : `Fill the page for ${yen(PAGE_PAY[page])}.`,
      }),
    ),
  );
  // a finger drawn across the page turns it
  let from = null;
  paper.addEventListener('pointerdown', e => (from = [e.clientX, e.clientY]));
  paper.addEventListener('pointerup', e => {
    if (!from || e.pointerType === 'mouse') return;
    const dx = e.clientX - from[0],
      dy = e.clientY - from[1];
    from = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(page - Math.sign(dx));
  });
  const dots = mk(
    'div',
    { className: 'stk-dots' },
    ...PAGES.map((q, i) =>
      mk('button', {
        type: 'button',
        tabIndex: -1,
        className: (i === page ? 'on' : '') + (s.stamps?.paid?.includes(i + 1) ? ' full' : ''),
        title: q.name,
        onclick: () => turn(i),
      }),
    ),
  );
  return panel('wide stk', 'Stamp book', 'スタンプ帳', [
    mk(
      'div',
      { className: 'stk-desk' },
      mk('div', { className: 'stk-book' }, arrow(-1, 'Page before', 'stk-prev'), paper, arrow(1, 'Next page', 'stk-next')),
      mk(
        'div',
        { className: 'stk-side' },
        mk('div', { className: 'stk-slip', role: 'status' }, slipName, slipHow, slipState),
        dots,
        just ? mk('p', { className: 'stk-paid', textContent: `Paid just now: ${yen(just)}` }) : null,
        mk('p', {
          className: 'stk-total',
          textContent: `${have.size} of ${STAMPS.length} stamps. ${
            s.stamps?.book ? `The book is full: ${yen(BOOK_PAY)} paid.` : `The whole book pays ${yen(BOOK_PAY)} more.`
          }`,
        }),
      ),
    ),
  ]);
}

// ---------------------------------------------------------------- on the road
const SECS = 3,
  MANY = 5; // more than this at once (an old save) are told in one line

/** One short line at the right, only in free roam and only while nothing else is up there */
export function createStampLine(camp) {
  let el = null,
    left = 0,
    wait = 2,
    on = null, // {text, ids} being shown
    queue = [],
    books = opened;
  const up = () =>
    !!document.querySelector(
      '.cm-pops > *, .cm-hud:not([hidden]) .hud-skill:not([hidden]), #nightline:not([hidden]), #rumour:not([hidden]), #tip:not([hidden]), .notice:not([hidden])',
    );
  const free = () => camp.mode === 'roam' && camp.idle && !camp.finds.busy && !up();
  const hide = () => el && (el.hidden = true);
  function look() {
    const c = camp.career,
      have = earned(c, K),
      known = new Set(queue.concat(on || []).flatMap(q => q.ids)),
      news = pending(c, K, have).filter(id => !known.has(id)),
      paid = pay(c, K, have);
    if (news.length > MANY) queue.push({ text: `Stamps: ${news.length} new. See the stamp book`, ids: news });
    else for (const id of news) queue.push({ text: `Stamp: ${STAMP[id].name}`, ids: [id] });
    if (!paid.length) return;
    const sum = paid.reduce((a, p) => a + p.cash, 0),
      one = paid.length === 1 && paid[0].page;
    queue.push({ text: `${one ? `Page complete: ${PAGES[one - 1].name}` : 'Stamp book pages complete'}  +${yen(sum)}`, ids: [] });
    camp.E.sfx?.('bank');
    camp.save();
  }
  function say() {
    if (!el) {
      el = mk('div', { id: 'stampline', hidden: true }, mk('span'));
      el.setAttribute('role', 'status');
      document.getElementById('menus').append(el);
    }
    el.firstChild.textContent = on.text;
    el.hidden = false;
  }
  return {
    step(dt) {
      if (books !== opened) {
        books = opened;
        queue = [];
        on = null;
        hide();
      }
      if (on) {
        // cut short by something more important: it waits and is said again
        if (!free()) return (queue.unshift(on), (on = null), hide());
        if ((left -= dt) > 0) return;
        mark(camp.career.state, on.ids);
        if (on.ids.length) camp.save();
        on = null;
        wait = 0.6;
        return hide();
      }
      if ((wait -= dt) > 0) return;
      wait = 1;
      if (!free()) return;
      look();
      if (!queue.length) return;
      on = queue.shift();
      left = SECS;
      say();
    },
    leave() {
      on = null;
      queue = [];
      wait = 2;
      hide();
    },
  };
}
