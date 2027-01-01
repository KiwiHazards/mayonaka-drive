// Another night in the game (camp.rise.parts.again) and its screen: what is said before the story begins again, asked twice, and the copies
// of the save kept from before. Rules and words: js/again.js. Styles: again.css.
import * as A from './again.js';
import { RIVALS, CHAPTERS } from './career.js';
import { createBackups } from './sync.js';
import { canvas } from './pixels.js';
import { cupFace } from './cup-faces.js';
import { say as perkText } from './perks.js';

const KEY = 'mayonaka.again'; // its own shelf in this browser, so that the copies of js/sync.js never push one of these out
const store = {
  get: () => localStorage.getItem(KEY),
  set: (_, v) => localStorage.setItem(KEY, v),
};
/** The saves from before each night, newest first */
export const copies = createBackups(store);

const num = n => Math.round(n).toLocaleString('en-US'),
  ask = { page: '', sure: false, at: 0, pick: null, loose: false }; // where the screen stands
let seen = false; // the dot on its card has done its work for today
const leave = () => Object.assign(ask, { page: '', sure: false, pick: null, loose: false });

/** Its card on the screen "Your rise" (js/rise-ui.js) */
export const card = {
  id: 'again',
  name: 'Another night',
  jp: '二周目',
  line(c) {
    leave(); // the way in is through that screen: whatever was on here before is over
    const n = A.round(c.state);
    if (A.canBegin(c.state)) return `The ${A.nightName(n + 1).name.toLowerCase()} can begin`;
    return n ? `${A.nightName(n).name}, chapter ${c.storyChapter()}` : 'After Moonrise';
  },
  alert: c => !seen && A.canBegin(c.state),
  share: c => {
    const s = c.state;
    return A.round(s) || s.done.final ? A.GIFTS.filter(g => A.now(s, g.ev)).length / 5 : null;
  },
};

// ---------------------------------------------------------------- pictures
const SKY = [
  ['#0b0a22', '#1a1440', '#3a1d58', '#7a2f62', '#c9576a'],
  ['#080a24', '#10194a', '#1f2f72', '#3a4f94', '#7f86b8'],
  ['#0d0716', '#240d2c', '#4a1430', '#8a2436', '#e0673e'],
  ['#04100f', '#08241f', '#0f4038', '#1f6a56', '#6fb08a'],
  ['#070508', '#17101c', '#2c1f38', '#4d3a60', '#a58ab8'],
];
/** The bay on a given night: more moon each time, and a lamp on the bridge for every boss beaten in it. Pixel art, one dot a pixel */
function bay(n, lit) {
  const W = 480,
    MOON = 330,
    H = 96,
    sea = 70;
  let k = 7 + n * 13;
  const r = () => (k = (k * 16807) % 2147483647) / 2147483647;
  return canvas(W, H, g => {
    const dot = (c, x, y, w = 1, h = 1) => ((g.fillStyle = c), g.fillRect(Math.round(x), Math.round(y), w, h));
    const sky = SKY[n % SKY.length];
    // sky in bands, their edges broken as on old hardware
    for (let y = 0; y < sea; y++) {
      const f = (y / sea) ** 1.4 * (sky.length - 1),
        i = Math.floor(f);
      dot(sky[i], 0, y, W);
      for (let x = (y & 1) * 2; x < W; x += 4)
        if (f - i > 0.5 || (f - i > 0.25 && (x >> 2) & 1)) dot(sky[Math.min(i + 1, sky.length - 1)], x + (y % 3), y, 1 + (f - i > 0.75));
    }
    for (let i = 0; i < 74; i++) dot(r() < 0.2 ? '#ffffff' : '#9f9ad0', r() * W, r() * 34);
    // moons: one for each night, the one that is on the largest
    for (let m = Math.min(n, 5); m >= 0; m--) {
      const now = m === 0,
        R = now ? 15 : 5,
        cx = now ? MOON : MOON - 28 - (m - 1) * 17,
        cy = now ? 25 : 14 + m * 3;
      for (let y = -R; y <= R; y++)
        for (let x = -R; x <= R; x++) {
          const d = Math.hypot(x, y);
          if (d <= R + 0.3) dot(d > R - 1.4 ? '#e9b98a' : (x * 3 + y * 5 + 90) % 11 < 1 && now ? '#e8d2ae' : '#fff1d0', cx + x, cy + y);
          else if (now && d < R + 7 && (x + y) & 1 && d < R + 3 + r() * 4) dot('#ffe2b455', cx + x, cy + y);
        }
      if (now)
        for (const [x, y, q] of [
          [-5, -4, 3],
          [4, 3, 4],
          [-3, 6, 2],
          [6, -6, 2],
        ])
          for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (i * i + j * j < q * q) dot('#e2c79c', cx + x + i, cy + y + j);
    }
    // the city on the far shore
    for (let x = 0; x < W;) {
      const w = 5 + Math.floor(r() * 12),
        h = 6 + r() * r() * 30;
      dot('#0c0a1a', x, sea - h, w, h);
      dot('#1b1630', x, sea - h, 1, h);
      for (let y = sea - h + 2; y < sea - 2; y += 3)
        for (let i = x + 2; i < x + w - 1; i += 2)
          if (r() < 0.34) dot(['#ffcf7a', '#ff9a5c', '#8fd8ff', '#ff6f9c'][Math.floor(r() * 4)], i, y);
      if (h > 26) dot('#ff3d4e', x + (w >> 1), sea - h - 1);
      x += w + (r() < 0.3 ? 2 : 0);
    }
    // the sea, and the moon and the lights in it
    for (let y = sea; y < H; y++) {
      dot(y < sea + 2 ? '#1c1a3c' : '#0a0a1e', 0, y, W);
      for (let i = 0; i < 26; i++) dot(['#2a2a5c', '#3c2f5e', '#5a3a5e', '#1e2450'][Math.floor(r() * 4)], r() * W, y, 3 + r() * 12);
      const w = 4 + (y - sea) * 0.7;
      for (let i = 0; i < 3; i++) dot('#ffe2b4', MOON + (r() - 0.5) * w * 2, y, 2 + r() * 4);
    }
    // the bridge, over everything, with five lamps
    const road = sea - 5;
    dot('#06050e', 0, road, W, 3);
    dot('#2b2548', 0, road, W, 1);
    for (const t of [32, 140, 248, 420]) {
      dot('#06050e', t - 2, road - 34, 4, 50);
      dot('#2b2548', t - 2, road - 34, 1, 50);
      dot('#ff3d4e', t - 1, road - 36, 2, 2);
      for (let x = -52; x <= 56; x++) dot('#4a4272', t + x, road - 32 + (Math.abs(x) / 54) ** 1.7 * 30);
      for (let x = -48; x <= 48; x += 6)
        dot('#2b2548', t + x, road - 32 + (Math.abs(x) / 54) ** 1.7 * 30, 1, 30 - (Math.abs(x) / 54) ** 1.7 * 30 + 2);
    }
    for (let i = 0; i < 5; i++) {
      const x = 172 + i * 32,
        on = lit[i];
      dot('#06050e', x, road - 9, 1, 9);
      if (!on) {
        dot('#3a3458', x - 1, road - 10, 3, 2);
        continue;
      }
      for (let y = -6; y <= 6; y++)
        for (let q = -6; q <= 6; q++) if (Math.hypot(q, y) < 6.4 && (q + y) & 1) dot('#ff8f6b66', x + q, road - 9 + y);
      dot('#fff1d0', x - 1, road - 11, 3, 3);
      for (let y = sea; y < sea + 18; y += 2) dot('#ff8f6b', x - 1 + (r() - 0.5) * 3, y, 3);
    }
  });
}
/** What the bosses give, as brass and silver on dark cloth: 28 x 28 dots each */
const THING = [
  // the flag of a taxi meter
  p => (
    p('#3a0f16', 5, 6, 18, 11),
    p('#c8283c', 6, 7, 16, 9),
    p('#ff5f6e', 6, 7, 16, 1),
    p('#fff1d0', 9, 10, 2, 4),
    p('#fff1d0', 12, 9, 1, 5),
    p('#fff1d0', 14, 10, 5, 1),
    p('#fff1d0', 14, 13, 5, 1),
    p('#8a7a5a', 13, 17, 2, 7),
    p('#d8c49a', 13, 17, 1, 7),
    p('#8a7a5a', 9, 23, 10, 2)
  ),
  // a long bar spoon
  p => {
    for (let i = 0; i < 17; i++) (p('#8f95a8', 7 + i * 0.8, 21 - i), p(i % 3 ? '#e9eef8' : '#6f7488', 8 + i * 0.8, 21 - i));
    (p('#8f95a8', 3, 20, 6, 5), p('#e9eef8', 4, 20, 4, 4), p('#ffffff', 5, 21, 1, 2), p('#e9eef8', 20, 3, 4, 3), p('#ff8f6b', 21, 4, 2, 1));
  },
  // a French curve
  p => {
    for (let a = 0; a < 5.4; a += 0.05) {
      const R = 2.5 + a * 1.65,
        x = 14 + Math.cos(a) * R,
        y = 14 + Math.sin(a) * R;
      (p('#e08a3c', x, y, 4, 3), p('#ffcf8a', x, y, 3, 1));
    }
    (p('#1a1220', 13, 13, 2, 2), p('#1a1220', 18, 18, 2, 2));
  },
  // a heavy key
  p => (
    p('#6f5a2a', 3, 9, 10, 10),
    p('#d8b04e', 4, 9, 8, 9),
    p('#fff1b8', 4, 9, 7, 1),
    p('#1a1220', 6, 12, 4, 3),
    p('#d8b04e', 12, 12, 13, 3),
    p('#fff1b8', 12, 12, 13, 1),
    p('#d8b04e', 19, 15, 2, 4),
    p('#d8b04e', 23, 15, 2, 5),
    p('#6f5a2a', 12, 15, 7, 1)
  ),
  // a crescent on a cord
  p => {
    p('#c8283c', 14, 1, 1, 7);
    p('#ff5f6e', 13, 6, 3, 2);
    for (let y = -8; y <= 8; y++)
      for (let x = -8; x <= 8; x++)
        if (Math.hypot(x, y) < 8.2 && Math.hypot(x - 4, y - 2) > 6.6) p(Math.hypot(x, y) > 7 ? '#b9a6e8' : '#f4ecff', 14 + x, 17 + y);
    p('#ffd97a', 18, 18, 2, 2);
  },
];
const thing = i =>
  canvas(28, 28, g => THING[i]((c, x, y, w = 1, h = 1) => ((g.fillStyle = c), g.fillRect(Math.round(x), Math.round(y), w, h))));

// ---------------------------------------------------------------- the screen
const GOES = [
  ['The five chapters', '章', 'Races, rivals and bosses of the story, from the first one on.'],
  ['The bar', '酒場', 'Last Chorus tells its story again. You may take the other side.'],
  ['The rivals', '相手', 'They drive closer to the limit and bring more car, a little more each night.'],
];
const STAYS = c => {
  const s = c.state,
    n = Object.keys(s.cars).length;
  return [
    [`${n} ${n === 1 ? 'car' : 'cars'}`, 'with parts, paint and setup'],
    ['¥' + num(s.cash), 'all of it'],
    [`${num(s.fans)} fans`, 'and your name'],
    ['Skills, turf, crew', 'mastery and garage'],
    ['Best times', 'and your best medals'],
    ['Finds, stamps, cups', 'licences, tools and cats'],
    ...(s.kintsugi ? [['Scars and seams', 'each race pays its scars once']] : []),
  ];
};
const perkLine = (g, k) =>
  Object.entries(g.perk)
    .map(([id, v]) => perkText(id, v * Math.max(1, Math.min(3, k))))
    .join('. ');

export function screen(kit) {
  const { career, h, button, panel, sound, render, act } = kit,
    s = career.state,
    n = A.round(s),
    can = A.canBegin(s),
    night = A.nightName(n);
  seen = true;
  const to = (o, f) => () => {
    sound(f || 'ok');
    Object.assign(ask, { sure: false }, o, { at: performance.now() });
    if (o.focus) kit.focusNext(o.focus);
    render();
  };
  const jp = (t, cls = '') => h('span', { lang: 'ja', class: cls, text: t });
  const top = (big, small, k = n) =>
    h(
      'div',
      { class: 'ag-top' },
      (() => {
        const c = bay(
          k,
          A.GIFTS.map(g => k === n && !!A.now(s, g.ev)),
        );
        c.className = 'ag-bay';
        c.setAttribute('aria-hidden', 'true');
        return c;
      })(),
      h('div', { class: 'ag-name' }, jp(A.nightName(k).jp, 'ag-kanji'), h('b', { text: big }), small ? h('span', { text: small }) : null),
    );
  const wrap = (body, foot, title = 'Another night') =>
    panel('card', title, '二周目', [h('div', { class: 'ag' }, body)], foot, { back: !ask.page, money: false });

  if (ask.page === 'begun') return begun();
  if (ask.page === 'begin' && can) return about();
  if (ask.page === 'copies') return shelf();
  leave();

  const gifts = A.gifts(s),
    beaten = A.GIFTS.filter(g => A.now(s, g.ev)).length;
  const small = can
    ? `Driven to its end. The ${A.nightName(n + 1).name.toLowerCase()} can begin.`
    : n || s.done.final
      ? `Chapter ${career.storyChapter()}: ${CHAPTERS[career.storyChapter() - 1].name}. ${beaten} of 5 lamps lit.`
      : `Beat the five bosses, up to Moonrise. ${beaten} of 5 lamps lit.`;
  return wrap(
    [
      top(night.name, small),
      h(
        'div',
        { class: 'ag-gifts' },
        A.GIFTS.map((g, i) => {
          const k = gifts[i],
            pic = thing(i);
          pic.className = 'ag-thing';
          pic.setAttribute('aria-hidden', 'true');
          return h(
            'div',
            { class: 'ag-gift' + (k ? ' got' : '') },
            pic,
            h('b', { text: k ? g.name : RIVALS[g.who].name + ' again' }),
            jp(k ? g.jp : '？？？'),
            h('p', { text: k ? g.text : n ? `Beat ${RIVALS[g.who].name} in this night.` : 'Waits in the second night.' }),
            h('small', { text: perkLine(g, k) }),
            h(
              'i',
              { class: 'ag-pips', 'aria-label': `${Math.min(3, k)} of 3` },
              [0, 1, 2].map(j => h('i', { class: j < k ? 'on' : '' })),
            ),
          );
        }),
      ),
      h(
        'p',
        { class: 'ag-more' },
        n
          ? `The story pays ${Math.round((A.worth(s, { type: 'job' }) - 1) * 100)}% more tonight. `
          : 'Drive the story again in the cars you own now, against rivals who have practised. It pays more each time. ',
        A.paints(s).length ? 'The paint Morning glow is in your garage.' : 'Drive a second night to its end for a paint nobody sells.',
      ),
    ],
    [
      can
        ? button(`The ${A.nightName(n + 1).name.toLowerCase()}`, to({ page: 'begin' }), {
            class: 'cm-primary',
            'data-k': 'begin',
            'data-first': true,
          })
        : button('Done', () => kit.back(), { 'data-k': 'done', 'data-first': true }),
      copies.list().length ? button('Saves from before', to({ page: 'copies', pick: null }), { 'data-k': 'copies' }) : null,
    ],
  );

  /** What goes back and what stays: said before anything happens, then asked once more */
  function about() {
    const next = A.nightName(n + 1),
      why = act('riseBusy') || (act('riseOn') ? 'Finish the race first' : null);
    return wrap(
      [
        top(next.name, 'The story from the top. Nothing you own is touched.', n + 1),
        h(
          'div',
          { class: 'ag-two' },
          h(
            'section',
            { class: 'ag-goes' },
            h('h3', {}, 'Begins again ', jp('もう一度')),
            GOES.map(([a, k, t]) =>
              h('div', { class: 'ag-row' }, jp(k, 'ag-seal'), h('div', {}, h('b', { text: a }), h('span', { text: t }))),
            ),
          ),
          h(
            'section',
            { class: 'ag-stays' },
            h('h3', {}, 'Stays yours ', jp('そのまま')),
            h(
              'div',
              { class: 'ag-tags' },
              STAYS(career).map(([a, t]) => h('div', {}, h('b', { text: a }), h('span', { text: t }))),
            ),
          ),
        ),
        h('p', {
          class: 'ag-more',
          text: ask.loose
            ? 'There is no room here for a copy of your save. Take a save code first: Save account in the pause menu.'
            : 'Dealers, cups, side events and far roads stay open. A copy of your save is kept here, and you can bring it back from this screen.',
        }),
      ],
      ask.sure
        ? [
            h(
              'p',
              { class: 'cm-ask' },
              h('b', { text: `Begin the ${next.name.toLowerCase()}?` }),
              h('small', { text: 'Chapter 1, from the first race.' }),
            ),
            button(ask.loose ? 'I have a code, begin' : 'Yes, begin', begin, { class: 'cm-primary', 'data-k': 'yes', 'data-first': true }),
            button('Not yet', to({ page: 'begin', focus: 'go' }, 'back'), { 'data-k': 'no' }),
          ]
        : [
            button('Begin again', to({ page: 'begin', sure: true, focus: 'yes' }), {
              class: 'cm-primary',
              'data-k': 'go',
              'data-first': true,
              ...(why ? { 'aria-disabled': 'true', why } : {}),
            }),
            button('Not now', to({ page: '', focus: 'begin' }, 'back'), { 'data-k': 'not' }),
          ],
    );
  }
  function begin() {
    if (performance.now() - ask.at < 350) return; // a held key or a double tap
    if (act('riseBusy') || act('riseOn')) return sound('deny');
    act('saveNow');
    if (!copies.add(s, 'choice') && !ask.loose) {
      sound('deny');
      Object.assign(ask, { loose: true, sure: false, at: performance.now() });
      kit.focusNext('go');
      return render();
    }
    if (!A.begin(s)) return sound('deny');
    career.tell?.('night', { n: A.round(s) });
    act('changed');
    sound('win');
    Object.assign(ask, { page: 'begun', sure: false, at: performance.now() });
    kit.focusNext('road');
    render();
  }
  function begun() {
    const face = cupFace('gen');
    face.className = 'ag-face';
    return wrap(
      [
        h('div', { class: 'ag-rise' }, top(night.name, `Chapter 1: ${CHAPTERS[0].name}`)),
        h(
          'div',
          { class: 'ag-said' },
          face,
          h('div', {}, h('p', { text: SAID[Math.min(n, SAID.length) - 1] }), h('cite', { text: RIVALS.gen.name })),
        ),
      ],
      button(
        'To the road',
        () => {
          leave();
          sound('ok');
          kit.close();
          act('resume');
        },
        { class: 'cm-primary', 'data-k': 'road', 'data-first': true },
      ),
      night.name,
    );
  }

  /** The copies from before each night, and the way back to one */
  function shelf() {
    const list = copies.list(),
      day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      facts = x => {
        const q = x.save,
          k = Object.keys(q.cars || {}).length;
        return `${A.nightName(A.round(q)).name} · ${k} ${k === 1 ? 'car' : 'cars'} · ¥${num(q.cash || 0)} · ${num(q.fans || 0)} fans`;
      },
      sel = list.find(x => x.h === ask.pick);
    return wrap(
      [
        h('p', {
          class: 'ag-more',
          text: 'One is kept each time a night begins. Bring one back and everything is as it was that day. The save you play now is kept here in its place.',
        }),
        h(
          'div',
          { class: 'ag-copies' },
          list.map((x, i) =>
            button(
              [jp(A.nightName(A.round(x.save)).jp, 'ag-seal'), h('b', { text: day(x.kept) }), h('span', { text: facts(x) })],
              to({ page: 'copies', pick: x.h, sure: false, focus: 'bring' }),
              {
                class: 'ag-copy',
                'data-k': 'copy' + i,
                'data-first': i ? null : true,
                'aria-pressed': String(x === sel),
              },
            ),
          ),
        ),
      ],
      [
        ...(sel
          ? ask.sure
            ? [
                h(
                  'p',
                  { class: 'cm-ask' },
                  h('b', { text: 'Go back to this save?' }),
                  h('small', { text: 'The one you play now is kept.' }),
                ),
                button('Yes, bring it back', () => bring(sel), { class: 'cm-primary', 'data-k': 'yes' }),
                button('No', to({ page: 'copies', focus: 'bring' }, 'back'), { 'data-k': 'no' }),
              ]
            : [button('Bring it back', to({ page: 'copies', sure: true, focus: 'yes' }), { class: 'cm-primary', 'data-k': 'bring' })]
          : []),
        ask.sure ? null : button('Done', to({ page: '', pick: null, focus: 'copies' }, 'back'), { 'data-k': 'shelfdone' }),
      ],
      'Saves from before',
    );
  }
  function bring(x) {
    if (performance.now() - ask.at < 350) return;
    const why = act('riseBusy') || (act('riseOn') ? 'Finish the race first' : null);
    if (why) return (sound('deny'), kit.pop(why, 'warn'));
    act('saveNow');
    if (!copies.add(s, 'choice')) return (sound('deny'), kit.pop('No room to keep the save you play now', 'warn'));
    leave();
    sound('ok');
    act('takeSave', JSON.parse(JSON.stringify(x.save)));
    kit.pop('Your save from before is back', 'good');
  }
}
const SAID = [
  'Word is that you are starting over, boss. Same city, same meter. Only this time everybody knows your lights.',
  'Third time round? My regulars have a bet on. I am not allowed to say what the bet is.',
  'I have stopped counting, boss. The city has not.',
];

// ---------------------------------------------------------------- on the road
export function create(E, camp, rise) {
  const state = () => camp.career.state;
  return {
    hear(kind, d) {
      const s = state(),
        n = A.round(s);
      if (kind === 'night')
        return rise.say({
          title: A.nightName(n).name,
          jp: A.nightName(n).jp,
          text: 'Chapter 1. They know who you are now.',
          kind: 'again',
        });
      if (kind !== 'event' || !d.out?.first) return;
      const g = A.GIFTS.find(x => x.ev === d.e.id);
      if (g && n) rise.say({ title: g.name, jp: g.jp, text: g.text, kind: 'again' });
      if (d.e.id === 'final')
        rise.say({
          title: A.nightName(n + 1).name,
          jp: A.nightName(n + 1).jp,
          text: 'The story can begin again, with all you own. See Your rise.',
          kind: 'again',
        });
    },
  };
}
