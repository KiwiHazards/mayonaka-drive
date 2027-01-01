// The look of the campaign's menus and of the display while driving: the player's choice in Settings, kept in this browser and never in
// the save. Looks only. `data-look` on the menus' root names the menus' look, `data-road` on the page the one on the road, so that a look
// may be made of two. Styles: styles/sleeve.css, styles/deck.css, and styles/city.css for the first one the game had.
// Also here: what a look needs that styles alone cannot give (`arrange`, `createSpeedo`) and the screen where one is chosen.
const KEY = 'mayonaka.look';

/** id, name, Japanese, a word about it, the menus' look, the road's look */
export const LOOKS = [
  ['mix', 'Mixed', 'ミックス', 'Record sleeve menus, and the car stereo’s digits on the road.', 'sleeve', 'deck'],
  ['sleeve', 'Record sleeve', 'レコード', 'A city pop LP: navy, coral and one heavy typeface.', 'sleeve', 'sleeve'],
  ['deck', 'Car stereo', 'カーステレオ', 'Green glass, amber keys and a graphic equalizer.', 'deck', 'deck'],
  ['city', 'Living city', 'ネオン街', 'The first one: neon signs, chalk and posters.', 'city', 'city'],
];

/** Anything wrong in what was stored is the standard */
export const clean = id => (LOOKS.some(l => l[0] === id) ? id : LOOKS[0][0]);

let now = LOOKS[0][0];
try {
  now = clean(localStorage[KEY]);
} catch {}
const row = () => LOOKS.find(l => l[0] === now);
export const ui = {
  get id() {
    return now;
  },
  /** 'sleeve', 'deck' or 'city' */
  get menus() {
    return row()[4];
  },
  get road() {
    return row()[5];
  },
};
let root = null;
const dress = () => {
  if (root) root.dataset.look = ui.menus;
  document.body.dataset.menus = ui.menus;
  document.body.dataset.road = ui.road;
};
/** el: the menus' root */
export function wearLook(el) {
  root = el;
  dress();
}
export function chooseLook(id) {
  now = clean(id);
  try {
    localStorage[KEY] = now;
  } catch {}
  dress();
}

// ------------------------------------------------------------ menus
const MAIN = ['ending', 'again', 'quit', 'prize', 'map', 'nightly', 'garage', 'setup', 'dealer', 'cups'];
/**
 * The pause menu, once it is complete: what matters first and the rest after it, in two lists of their own. The living city keeps its
 * one row of signs. h: the element maker of js/menu.js. hifi: a function that gives the game's
 * clock and how loud the music is by pitch, for the stereo
 */
export function arrange(hub, { h, cash, car, hifi }) {
  const nav = hub.querySelector('.cm-menu');
  if (ui.menus === 'city' || !nav) return hub;
  const all = [...nav.children],
    key = e => e.dataset.k,
    first = all.filter(e => MAIN.includes(key(e))).sort((a, b) => MAIN.indexOf(key(a)) - MAIN.indexOf(key(b))),
    rest = all.filter(e => !first.includes(e)),
    side = (name, cls, list) =>
      h('div', { class: 'ui-side ' + cls, role: 'group', 'aria-label': name }, h('p', { class: 'ui-name', text: name }), list);
  nav.classList.add('ui-sides');
  nav.replaceChildren(side('Side A', 'ui-a', first), side('Side B', 'ui-b', rest));
  if (ui.menus === 'deck') hub.querySelector('header').after(glass(hub, { h, cash, car, hifi }));
  return hub;
}

/** The stereo's window: the key under the finger in large letters, the chapter, the clock, and the music as it plays */
function glass(hub, { h, cash, car, hifi }) {
  const jp = h('span', { lang: 'ja' }),
    name = h('span', {}),
    note = h('small', { class: 'dk-note' }),
    chapter = hub.querySelector('.cm-chapter'),
    clock = h('span', { class: 'dk-clock' }),
    bars = h('canvas', { class: 'dk-bars', width: 13 * 8 - 2, height: 12 * 5 - 2, 'aria-hidden': 'true' }),
    el = h(
      'div',
      { class: 'dk-win' },
      h('div', { class: 'dk-say' }, chapter, h('p', { class: 'dk-big' }, name, ' ', jp), note),
      bars,
      h('div', { class: 'dk-facts' }, h('span', { class: 'dk-cash', text: cash }), clock, h('span', { class: 'dk-car', text: car || '' })),
    );
  const show = e => {
    const b = e?.closest?.('.cm-btn');
    if (!b) return;
    const label = b.querySelector('span'),
      count = b.querySelector('.nl-count, .mail-count, .cup-count');
    name.textContent = [...(label || b).childNodes]
      .filter(n => n.nodeType === 3)
      .map(n => n.data)
      .join('')
      .trim();
    jp.textContent = b.querySelector('small[lang]')?.textContent || '';
    note.textContent = count ? count.textContent.trim() : '';
  };
  hub.addEventListener('focusin', e => show(e.target));
  hub.addEventListener('pointerover', e => e.pointerType === 'mouse' && show(e.target));
  show(hub.querySelector('.ui-a .cm-btn'));
  const g = bars.getContext('2d'),
    still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t = 0;
  const draw = at => {
    if (t && !el.isConnected) return; // the menu is shut
    requestAnimationFrame(draw);
    if (at - t < 66) return;
    t = at || 1;
    const on = hifi() || {},
      b = still ? null : on.bins;
    digits(clock, on.clock || '0:00');
    g.clearRect(0, 0, bars.width, bars.height);
    for (let i = 0; i < 13; i++) {
      const v = b ? Math.max(1, Math.round((b[2 + i * 2] / 255) * 12)) : 1;
      for (let j = 0; j < 12; j++) {
        g.fillStyle = j >= v ? '#0c3a33' : j > 9 ? '#ff4f45' : j > 7 ? '#ffb54a' : '#63f7d5';
        g.fillRect(i * 8, (11 - j) * 5, 6, 3);
      }
    }
  };
  draw(0);
  return el;
}

/** Tune on the stereo: one fader per part instead of a list. rows: what js/menu.js `row` made */
const SHORT = { Suspension: 'Springs' };
export function equalizer(h, rows) {
  if (ui.menus !== 'deck') return rows;
  for (const r of rows) {
    const b = r.querySelector('.cm-row b');
    r.querySelector('.cm-row').setAttribute('aria-label', `${b.textContent}, ${r.querySelector('.cm-row small').textContent}`);
    b.textContent = SHORT[b.textContent] || b.textContent;
  }
  return h('div', { class: 'dk-eq' }, rows);
}

// ------------------------------------------------------------ digits of seven bars
const NS = 'http://www.w3.org/2000/svg',
  ON = {
    0: 'abcdef',
    1: 'bc',
    2: 'abged',
    3: 'abgcd',
    4: 'fgbc',
    5: 'afgcd',
    6: 'afgedc',
    7: 'abc',
    8: 'abcdefg',
    9: 'abcfgd',
    P: 'abefg',
    N: 'abcef',
    R: 'eg',
  },
  BAR = {
    a: '14,4 46,4 40,12 20,12',
    b: '48,6 48,44 44,48 40,42 40,14',
    c: '48,94 48,54 44,50 40,56 40,86',
    d: '14,96 46,96 40,88 20,88',
    e: '12,94 12,54 16,50 20,56 20,86',
    f: '12,6 12,44 16,48 20,42 20,14',
    g: '18,50 22,46 38,46 42,50 38,54 22,54',
  };
/** Write a number into `el` in lit bars; the dark ones stay visible. Built again only when its length changes */
export function digits(el, text) {
  if (el.said === text) return;
  if (el.said?.length !== text.length) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'dk-seg');
    svg.setAttribute('aria-hidden', 'true');
    let x = 4;
    el.cells = [...text].map(c => {
      const g = document.createElementNS(NS, 'g'),
        put = (points, k) => {
          const p = document.createElementNS(NS, 'polygon');
          p.setAttribute('points', points);
          p.k = k;
          g.append(p);
        };
      g.setAttribute('transform', `translate(${x},0) skewX(-5)`);
      if (c === ':') (put('12,30 20,30 20,38 12,38', ':'), put('12,62 20,62 20,70 12,70', ':'));
      else for (const k in BAR) put(BAR[k], k);
      x += c === ':' ? 24 : 50;
      svg.append(g);
      return g;
    });
    svg.setAttribute('viewBox', `0 0 ${x + 2} 100`);
    el.replaceChildren(svg);
  }
  el.said = text;
  [...text].forEach((c, i) => {
    for (const p of el.cells[i].children) p.setAttribute('class', c === ':' || ON[c]?.includes(p.k) ? 'on' : '');
  });
}

// ------------------------------------------------------------ the speed on the road
/**
 * The standard cluster as the look on the road has it, in the page's own #dash beside the plain one, which casual mode keeps. A cluster
 * that was bought (js/gauges.js) hides both. Returns update(kmh, gear, k): k is how far up the revs are, 0 to 1
 */
export function createSpeedo(dash) {
  const make = (tag, cls) => Object.assign(document.createElement(tag), { className: cls }),
    N = 30,
    el = make('div', 'ui-speed'),
    revs = make('span', 'ui-revs'),
    cells = Array.from({ length: N }, () => make('i', '')),
    kmh = make('span', 'ui-kmh'),
    unit = make('span', 'ui-unit'),
    gear = make('span', 'ui-gear'),
    gearWord = make('small', '');
  cells.forEach((c, i) => {
    c.style.setProperty('--i', i / (N - 1));
    if (i >= N * 0.82) c.className = 'hot';
  });
  revs.append(...cells);
  gearWord.textContent = 'Gear';
  unit.textContent = 'km/h';
  const gearBox = make('span', 'ui-gearbox');
  gearBox.append(gearWord, gear);
  el.setAttribute('aria-hidden', 'true');
  el.append(revs, gearBox, kmh, unit);
  dash.append(el);
  let style = '',
    lit = -1,
    v0 = null,
    g0 = null;
  return (v, g, k) => {
    if (style !== ui.road) {
      style = ui.road;
      v0 = g0 = null;
      for (const e of [kmh, gear]) ((e.said = undefined), e.replaceChildren());
    }
    if (style === 'city') return;
    const n = Math.round(Math.max(0, Math.min(1, k)) * N);
    if (n !== lit) {
      lit = n;
      cells.forEach((c, i) => c.classList.toggle('on', i < n));
    }
    if (v !== v0) {
      v0 = v;
      if (style === 'deck') digits(kmh, String(v).padStart(3, ' '));
      else kmh.textContent = v;
    }
    if (g !== g0) {
      g0 = g;
      if (style === 'deck') digits(gear, String(g));
      else gear.textContent = g;
    }
  };
}

// ------------------------------------------------------------ Settings, Menu look
/** A small picture of each look, made of plain boxes in its own colours */
export function lookScreen({ h, panel, button, sound, say, render }) {
  const pic = (menus, road) =>
    h(
      'span',
      { class: 'ul-pic', 'aria-hidden': 'true' },
      h('span', { class: 'ul-menu ul-' + menus }, h('b', { lang: 'ja', text: '夜' }), h('i'), h('i'), h('i'), h('i')),
      h('span', { class: 'ul-road ul-' + road }, '88'),
    );
  return panel(
    'full',
    'Menu look',
    '画面',
    [
      h('p', {
        class: 'cm-note',
        text: 'Menus on the left of each picture, the speed on the road at the right. Gauges you bought stay as they are.',
      }),
      h(
        'div',
        { class: 'ul-list' },
        LOOKS.map(([id, name, jp, text, menus, road]) =>
          button(
            [pic(menus, road), h('b', {}, name, ' ', h('small', { lang: 'ja', text: jp })), h('small', { text })],
            () => {
              if (ui.id === id) return;
              chooseLook(id);
              sound('ok');
              say(`${name} chosen`);
              render();
            },
            { class: 'ul-card', 'data-k': 'ul-' + id, 'aria-pressed': String(ui.id === id), 'aria-label': `${name}. ${text}` },
          ),
        ),
      ),
    ],
    null,
    { money: false },
  );
}
