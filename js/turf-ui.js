// Take over Tokyo in the game and its screens: the city in neon, the boss before a race, what came of it. Rules: js/turf.js, crests:
// js/turf-crests.js, boards on the road: js/turf-world.js. Styles: turf.css.
import * as T from './turf.js';
import { RIVALS, CAR_STATS } from './career.js';
import { crest, MARK_NAMES } from './turf-crests.js';
import { cupFace, CUP_FACES } from './cup-faces.js';
import { paint, CLOTH } from './taxi-faces.js';
import { suit } from './faces.js';
import { race } from './rise-ui.js';
import { createBoards } from './turf-world.js';

const { AREAS, IDS, FINAL } = T;
const NS = 'http://www.w3.org/2000/svg',
  yen = n => '¥' + Math.round(n).toLocaleString('en-US'),
  pc = n => Math.round(n) + '%',
  short = id => RIVALS[id].name.split(' ')[0],
  names = ids => ids.map(short).join(ids.length > 2 ? ', ' : ' and '),
  nights = n => (n === 1 ? 'one night' : `${['no', 'one', 'two', 'three'][n]} nights`),
  chapterOf = career => career.chapter();
/** The areas that ask for something, the most pressing first */
function calls(career) {
  const s = career.state,
    ch = chapterOf(career),
    t = T.look(s),
    out = [];
  if (t.r) out.push(['raid', t.r.a]);
  if (T.ready(s, 'final', ch) === 'yes') out.push(['boss', 'final']);
  for (const id of T.inReach(s, ch).list) if (T.ready(s, id, ch) === 'yes') out.push(['boss', id]);
  return out;
}

/** Its card on the screen "Your rise" (js/rise-ui.js) */
export const card = {
  id: 'turf',
  name: 'Take over Tokyo',
  jp: '縄張り',
  line(career) {
    const s = career.state,
      t = T.look(s),
      [first] = calls(career),
      n = Object.keys(t.o).length;
    if (first?.[0] === 'raid') return `${T.crewOf(t.r.by).name} want ${AREAS[t.r.a].name} back`;
    if (first)
      return first[1] === 'final'
        ? 'The Twenty-Fifth Hour is waiting'
        : `${names(AREAS[first[1]].boss.foes)} will race for ${AREAS[first[1]].name}`;
    if (t.f) return 'All of Tokyo is yours';
    return n ? `${n} of 12 areas are yours` : 'Twelve areas, twelve crews';
  },
  alert: career => calls(career).length > 0,
  share: career => T.share(career.state),
};

// ---------------------------------------------------------------- the map
// Corners of the twelve areas on a sheet of 1000 by 720, shared by neighbours. Not to scale: the centre is large, the mountains near
const V = {
  a: [188, 62],
  b: [410, 26],
  c: [562, 48],
  d: [424, 170],
  e: [252, 150],
  g: [622, 162],
  f: [806, 214],
  F: [784, 26],
  G: [920, 104],
  v: [908, 246],
  j: [804, 338],
  h: [622, 312],
  i: [420, 314],
  k: [784, 478],
  l: [614, 474],
  m: [424, 466],
  p: [350, 380],
  q: [224, 368],
  o: [184, 296],
  r: [336, 560],
  s: [202, 556],
  t: [136, 442],
  u: [612, 622],
  w: [772, 656],
  y: [984, 372],
  z: [964, 566],
  x: [92, 394],
  A: [22, 124],
  B: [14, 312],
  C: [34, 484],
  D: [84, 616],
  E: [296, 704],
  H: [644, 710],
};
const SHAPE = {
  hills: 'AaeoqtxB',
  pass: 'abcgde',
  asakusa: 'cFGvfg',
  jimbocho: 'dghi',
  akihabara: 'gfjh',
  ginza: 'hjkl',
  shimbashi: 'ihlm',
  shinjuku: 'edipqo',
  shibuya: 'qprst',
  roppongi: 'pimlur',
  bay: 'fvyzwulkj',
  coast: 'xtsruwHEDC',
};
/** Where the crest stands */
const SPOT = {
  hills: [110, 220],
  pass: [404, 92],
  asakusa: [752, 118],
  jimbocho: [522, 236],
  akihabara: [710, 254],
  ginza: [704, 392],
  shimbashi: [520, 388],
  shinjuku: [306, 258],
  shibuya: [250, 458],
  roppongi: [462, 509],
  bay: [876, 420],
  coast: [292, 618],
  final: [908, 632],
};
// one landmark each, thin lines beside the crest: [path, x, y]
const SIGHTS = {
  roppongi: ['M0 0l9-54 9 54M2-12h14M4-24h10M9-54v-12', 560, 596],
  shinjuku: ['M0 0v-54h13V0M20 0v-42h12V0M4-46h5M4-38h5M4-30h5M24-34h5M24-26h5', 366, 228],
  bay: ['M0 0h112M22 0v-40M90 0v-40M0-6Q18-10 22-40Q56 12 90-40Q94-10 112-6', 820, 548],
  jimbocho: ['M0 0c8-5 14-5 18 0 4-5 10-5 18 0v-20c-8-5-14-5-18 0-4-5-10-5-18 0zM18 0v-20', 438, 300],
  akihabara: ['M0 0v-26h30V0zM6-26v-10M24-26v-14M6-18h18M6-10h18', 766, 320],
  ginza: ['M0 0v-26h24V0M6-26v-8h12v8M12-34v-8M8-18h8v8H8z', 750, 466],
  shimbashi: ['M0 0h46M4 0v-12M16 0v-12M30 0v-12M42 0v-12M0-12h46v-12H0zM8-20h7M20-20h7M32-20h7', 560, 458],
  asakusa: ['M8 0v-10h20V0M0-10h36M6-22h24M4-22l4 12M32-22l-4 12M10-34h16M8-34l4 12M28-34l-4 12M18-34v-18', 846, 196],
  shibuya: ['M0 0l40-22M8-26L36 4M-2-10L22 6M16-30L42-14', 176, 508],
  pass: ['M0 0c10-14 26-2 34-14s22-4 30-16 20 0 26-12M60-44a11 11 0 1 0 8 16 13 13 0 0 1-8-16', 494, 136],
  coast: ['M0 0c8-9 16-9 24 0s16 9 24 0 16-9 24 0M14-18h34l-6 9H20zM30-18v-20l14 14z', 470, 682],
  hills: ['M0 0l28-46 14 20 10-14L80 0M28-46l14 20-7 4-6-6-7 6', 36, 372],
};
const f = n => Math.round(n * 10) / 10;
/** An area's outline, d in from its corners' lines, its corners rounded */
function outline(id, d) {
  const q = [...SHAPE[id]].map(k => V[k]),
    n = q.length,
    area = q.reduce((s, [x, y], i) => s + x * q[(i + 1) % n][1] - q[(i + 1) % n][0] * y, 0),
    turn = area > 0 ? 1 : -1,
    side = q.map(([x, y], i) => {
      const [X, Y] = q[(i + 1) % n],
        L = Math.hypot(X - x, Y - y),
        nx = (-(Y - y) / L) * turn,
        ny = ((X - x) / L) * turn;
      return { x: x + nx * d, y: y + ny * d, dx: (X - x) / L, dy: (Y - y) / L };
    }),
    c = side.map((B, i) => {
      const A = side[(i + n - 1) % n],
        w = A.dx * B.dy - A.dy * B.dx;
      if (Math.abs(w) < 0.05) return [B.x, B.y];
      const k = ((B.x - A.x) * B.dy - (B.y - A.y) * B.dx) / w;
      return [A.x + A.dx * k, A.y + A.dy * k];
    }),
    to = ([x, y], [X, Y], r) => {
      const L = Math.hypot(X - x, Y - y),
        k = Math.min(r, L * 0.4) / L;
      return `${f(x + (X - x) * k)} ${f(y + (Y - y) * k)}`;
    };
  return (
    c.map((p, i) => `${i ? 'L' : 'M'}${to(p, c[(i + n - 1) % n], 15)}Q${f(p[0])} ${f(p[1])} ${to(p, c[(i + 1) % n], 15)}`).join('') + 'z'
  );
}
const svg = (tag, attrs = {}, kids = []) => {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) if (attrs[k] != null) el.setAttribute(k, attrs[k]);
  el.append(...kids);
  return el;
};
/** The colour an area burns in: its holder's */
const inkOf = (s, id) => {
  const t = T.look(s);
  return t.o[id] || (id === 'final' && t.f) ? T.INKS[t.mark[1]] : T.crewOf(id).color;
};
const markOf = (s, id) => {
  const t = T.look(s);
  return t.o[id] || (id === 'final' && t.f) ? t.mark[0] : id;
};
/** The city as a sign. just: an area that has only now changed hands */
function neon(s, ch, just) {
  const t = T.look(s),
    WAVES = [
      [860, 708, 5],
      [740, 712, 2],
      [990, 240, 1],
      [972, 200, 1],
      [60, 676, 2],
      [130, 706, 4],
      [990, 610, 1],
    ];
  return svg('svg', { viewBox: '0 0 1000 720', class: 'tf-neon', 'aria-hidden': 'true' }, [
    svg('defs', {}, [
      svg('pattern', { id: 'tf-hatch', width: 9, height: 9, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(38)' }, [
        svg('path', { d: 'M0 0V9', stroke: '#0b0714', 'stroke-width': 8 }),
      ]),
      svg('pattern', { id: 'tf-dots', width: 22, height: 22, patternUnits: 'userSpaceOnUse' }, [
        svg('circle', { cx: 11, cy: 11, r: 1.1, fill: '#6d5b8c', opacity: 0.35 }),
      ]),
    ]),
    svg('rect', { width: 1000, height: 720, fill: 'url(#tf-dots)' }),
    svg(
      'g',
      { class: 'tf-sea' },
      WAVES.map(([x, y, n]) => svg('path', { d: `M${x - n * 14} ${y}` + 'q7-7 14 0t14 0'.repeat(n) })),
    ),
    // the ring road, under everything
    svg('path', { class: 'tf-ring', d: 'M300 280C190 440 330 600 540 560S900 600 890 420 700 140 540 150 370 170 300 280z' }),
    ...IDS.map(id => {
      const how = T.standing(s, id, ch),
        hold = how === 'mine' ? t.o[id].g : t.a[id].h,
        d = outline(id, 6),
        [path, x, y] = SIGHTS[id];
      return svg('g', { class: `tf-area is-${how}`, 'data-a': id, style: `--c:${inkOf(s, id)};--x:${hold / 100}` }, [
        svg('path', { class: 'tf-fill', d }),
        how === 'mine' ? '' : svg('path', { d, fill: 'url(#tf-hatch)' }),
        t.r?.a === id ? svg('path', { class: 'tf-threat', d: outline(id, 13), style: `--c:${T.crewOf(t.r.by).color}` }) : '',
        just === id ? svg('path', { class: 'tf-was', d, style: `--c:${T.crewOf(id).color}` }) : '',
        svg('path', { class: 'tf-sight', d: path, transform: `translate(${x} ${y})` }),
        svg('path', { class: 'tf-tube', d }),
        svg('path', { class: 'tf-core', d }),
      ]);
    }),
  ]);
}
/** A ring round the crest: how much of the hold, or of your grip, is left */
const dial = part => {
  const L = 2 * Math.PI * 29;
  return svg('svg', { viewBox: '0 0 64 64', class: 'tf-dial', 'aria-hidden': 'true' }, [
    svg('circle', { cx: 32, cy: 32, r: 29 }),
    svg('circle', {
      cx: 32,
      cy: 32,
      r: 29,
      class: 'tf-left',
      'stroke-dasharray': `${f(L * part)} ${f(L)}`,
      transform: 'rotate(-90 32 32)',
    }),
  ]);
};
let chosen = null, // the area the card is about
  just = null; // taken a moment ago

const SAYS = { mine: 'Yours', open: 'Contested', shut: 'Out of reach' },
  KIND = { duel: 'duel', race: 'race', time: 'time', drift: 'drift' };
/** Its own screen. kit: see js/rise-ui.js. arg: {race: [area, what]} for the page before a boss or a defence, {mark: 1} to choose your crest */
export function screen(kit, arg) {
  const s = kit.career.state;
  if (arg?.race) return faceOff(kit, ...arg.race);
  if (arg?.mark) return marks(kit);
  const { h, button, yen: Y } = kit,
    ch = chapterOf(kit.career),
    t = T.look(s),
    reach = T.inReach(s, ch),
    [first] = calls(kit.career);
  if (!chosen || (chosen !== 'final' && !AREAS[chosen])) chosen = first?.[1] || reach.list[0] || 'final';
  const side = h('aside', { class: 'tf-card', 'aria-live': 'polite' }),
    picture = neon(s, ch, just);
  just = null;
  const map = h('div', { class: 'tf-map' }, picture);
  const choose = id => {
    chosen = id;
    for (const g of picture.querySelectorAll('.tf-area')) g.classList.toggle('on', g.dataset.a === id);
    for (const b of map.querySelectorAll('.tf-spot')) b.classList.toggle('on', b.dataset.k === 'area-' + id);
    side.style.setProperty('--c', inkOf(s, id));
    side.replaceChildren(...about(kit, id).flat(Infinity).filter(Boolean));
  };
  const spot = id => {
    const last = id === 'final',
      how = last ? { yes: 'open', done: 'mine' }[T.ready(s, id, ch)] || 'shut' : T.standing(s, id, ch),
      A = last ? FINAL : AREAS[id],
      part = last ? T.share(s) : how === 'mine' ? t.o[id].g / 100 : t.a[id].h / 100,
      call = t.r?.a === id || T.ready(s, id, ch) === 'yes',
      [x, y] = SPOT[id];
    return button(
      [
        h('i', { class: 'tf-seal' }, dial(part), crest(markOf(s, id))),
        h('b', { text: last ? 'The last hour' : A.name }),
        h('small', { lang: 'ja', text: last ? '二十五時' : A.jp }),
        call ? h('span', { class: 'tf-call', 'aria-hidden': 'true', text: '!' }) : null,
      ],
      e => {
        choose(id);
        if (e.detail === 0) side.querySelector('button:not([aria-disabled])')?.focus(); // by key: on to what can be done here
      },
      {
        class: `tf-spot is-${how}`,
        style: `left:${x / 10}%;top:${y / 7.2}%;--c:${inkOf(s, id)}`,
        'data-k': 'area-' + id,
        'data-first': id === chosen,
        'aria-label': `${A.name}: ${last ? '' : SAYS[how] + ', '}${how === 'mine' ? 'your grip' : 'hold'} ${pc(part * 100)}${call ? ', somebody is waiting' : ''}`,
        onfocus: () => chosen !== id && choose(id),
      },
    );
  };
  map.append(...IDS.map(spot), spot('final'));
  const n = reach.mine.length;
  map.append(
    h('p', { class: 'tf-count' }, h('b', { text: n }), h('span', { text: ' of 12' }), h('small', { lang: 'ja', text: '東京制覇' })),
  );
  choose(chosen);
  const rent = T.waiting(s);
  const collect = button(
    rent ? `Collect ${Y(rent)}` : 'No rent waiting',
    () => {
      const got = T.collect(s);
      if (!got) return;
      kit.sound('buy');
      kit.save();
      kit.pop(`${Y(got)} from your areas`, 'good');
      kit.focusNext('collect');
      kit.render();
    },
    {
      'data-k': 'collect',
      class: rent ? 'cm-primary' : '',
      'aria-disabled': rent ? null : 'true',
      why: n ? 'A night has to go by first' : 'Take an area first',
    },
  );
  return kit.panel(
    'wide tf-panel',
    'Take over Tokyo',
    '縄張り',
    [h('div', { class: 'tf-wrap' }, map, side)],
    [
      n ? collect : null,
      button(
        [h('span', { class: 'tf-chip', style: `--c:${T.INKS[t.mark[1]]}` }, crest(t.mark[0])), 'Your crest'],
        () => kit.go('turf', { mark: 1 }),
        {
          'data-k': 'mark',
        },
      ),
      button('Done', () => kit.back(), { 'data-k': 'done' }),
    ],
  );
}
/** Twenty tubes, lit as far as the number goes */
const meter = (h, value, label, note) =>
  h(
    'div',
    { class: 'tf-meter' },
    h('span', {}, label, h('b', { text: pc(value) })),
    h(
      'i',
      { class: 'tf-tubes', role: 'img', 'aria-label': `${label} ${pc(value)}` },
      Array.from({ length: 20 }, (_, i) => h('u', { class: value > i * 5 ? 'lit' : '' })),
    ),
    note ? h('small', { text: note }) : null,
  );
/** The card beside the map */
function about(kit, id) {
  const { h, button, icon, career, yen: Y } = kit,
    s = career.state,
    t = T.look(s),
    ch = chapterOf(career),
    last = id === 'final',
    A = last ? FINAL : AREAS[id],
    how = last ? null : T.standing(s, id, ch),
    ready = T.ready(s, id, ch),
    pct = career.payPct('road'),
    jp = text => h('small', { lang: 'ja', text });
  const head = (name, sub) =>
    h(
      'header',
      {},
      h('i', { class: 'tf-big' }, crest(markOf(s, id))),
      h('div', {}, h('h3', {}, A.name, jp(A.jp)), h('p', {}, name, sub ? jp(sub) : null)),
    );
  const gift = share => h('p', { class: 'tf-gift' }, icon('star'), h('span', { text: T.giftText(id, share) }));
  const goBoss = (what, label, sub) =>
    button([h('b', { text: label }), h('small', { text: sub })], () => kit.go('turf', { race: [id, what] }), {
      class: 'tf-boss',
      'data-k': 'boss',
    });
  if (last) {
    const no = T.why(s, id, 'boss', ch);
    return [
      head(ready === 'done' ? 'All of it is yours' : A.crew.name, ready === 'done' ? '' : A.crew.jp),
      h('p', { class: 'tf-quote', text: ready === 'done' ? A.crew.beat : ready === 'areas' ? A.crew.about : A.crew.call }),
      meter(h, T.share(s) * 100, 'Your share of the city'),
      ready === 'yes'
        ? goBoss('boss', 'The last race', names(A.boss.foes))
        : ready === 'done'
          ? null
          : h('p', { class: 'cm-note', text: no + '.' }),
      gift(1),
      h('p', { class: 'tf-gift' }, icon('star'), h('span', { text: 'A paint nobody can buy: Edo purple' })),
    ];
  }
  if (how === 'mine') {
    const o = t.o[id],
      raid = t.r?.a === id ? T.crewOf(t.r.by) : null;
    return [
      head(`Yours, taken from ${A.crew.name}`),
      raid
        ? h('p', { class: 'tf-quote tf-hot', style: `--c:${raid.color}` }, h('i', {}, crest(t.r.by)), h('span', { text: `${raid.raid}` }))
        : null,
      raid ? goBoss('raid', `Defend ${A.name}`, `${raid.name}, ${nights(t.r.left)} to answer`) : null,
      meter(h, o.g, 'Your grip', o.g < T.WEAK ? 'Weak: half the rent and half the effect. What you do here brings it back.' : null),
      gift(o.g < T.WEAK ? 0.5 : 1),
      h('dl', { class: 'tf-facts' }, [
        h('div', {}, h('dt', { text: 'Rent a night' }), h('dd', { text: Y(T.rentOf(s, id)) })),
        h('div', {}, h('dt', { text: 'Waiting for you' }), h('dd', { text: Y(T.waiting(s, id)) })),
      ]),
    ];
  }
  const q = t.a[id],
    P = T.placesOf(id),
    todo = P.events.filter(e => !e.only && !e.season && !e.myth && s.done[e.id]?.medal !== 'gold').length;
  if (how === 'shut')
    return [
      head(A.crew.name, A.crew.jp),
      h('p', { class: 'tf-quote', text: A.crew.about }),
      meter(h, q.h, 'Their hold'),
      h('p', {
        class: 'cm-note',
        text: `They will not race you yet. Take ${A.near
          .filter(n => !t.o[n])
          .map(T.nameOf)
          .slice(0, 2)
          .join(' or ')} first.`,
      }),
      gift(1),
    ];
  return [
    head(A.crew.name, A.crew.jp),
    h('p', { class: 'tf-quote', text: q.h <= 0 ? A.crew.call : q.h <= 30 ? A.crew.low2 : q.h <= 60 ? A.crew.low : A.crew.about }),
    meter(h, q.h, 'Their hold'),
    q.h <= 0
      ? goBoss('boss', `Race for ${A.name}`, `${names(A.boss.foes)}: ${A.boss.name}`)
      : h(
          'p',
          { class: 'tf-soft' },
          h('span', {}, h('b', { text: '×2 ' }), T.DEEDS[A.soft].name),
          h('span', { class: 'tf-hard' }, h('b', { text: '×½ ' }), T.DEEDS[A.hard].name),
          todo ? h('span', {}, h('b', { text: todo + ' ' }), todo === 1 ? 'event left here' : 'events left here') : null,
        ),
    h(
      'div',
      { class: 'tf-runs' },
      A.runs.map((r, i) => {
        const won = q.c & (1 << i),
          p = T.prize(s, id, i, pct);
        return button(
          [
            icon(won ? 'star' : KIND[r.type]),
            h('span', {}, h('b', { text: r.name }), h('small', { text: won ? 'Won' : r.blurb })),
            h('em', {}, won ? '' : `-${T.CUTS[i]}%`, won ? null : h('small', { text: Y(p.cash) })),
          ],
          () => kit.start(race(T.raceOf(s, id, i))),
          {
            class: 'tf-run' + (won ? ' done' : ''),
            'data-k': 'run' + i,
            'aria-disabled': won ? 'true' : null,
            why: 'Already won',
            title: `${r.name}, ${r.jp}`,
          },
        );
      }),
    ),
    gift(1),
  ];
}
// ---------------------------------------------------------------- your crest
function marks(kit) {
  const { h, button } = kit,
    s = kit.career.state,
    [m, c] = T.look(s).mark,
    pick = (a, b, k) => {
      T.setMark(s, a, b);
      kit.sound('ok');
      kit.save();
      kit.focusNext(k);
      kit.render();
    };
  return kit.panel(
    'card tf-marks',
    'Your crest',
    '家紋',
    [
      h('div', { class: 'tf-own', style: `--c:${T.INKS[c]}` }, crest(m)),
      h(
        'div',
        { class: 'tf-pick' },
        MARK_NAMES.map((name, i) =>
          button(crest(i), () => pick(i, c, 'mark' + i), {
            'data-k': 'mark' + i,
            'data-first': i === m,
            'aria-label': name,
            'aria-pressed': String(i === m),
            style: `--c:${T.INKS[c]}`,
          }),
        ),
      ),
      h(
        'div',
        { class: 'tf-inks' },
        T.INKS.map((ink, i) =>
          button('', () => pick(m, i, 'ink' + i), {
            'data-k': 'ink' + i,
            'aria-label': 'Colour ' + (i + 1),
            'aria-pressed': String(i === c),
            style: `--c:${ink}`,
          }),
        ),
      ),
      h('p', { class: 'cm-note', text: 'It goes up on every area you take, on the map and on the boards along the road.' }),
    ],
    button('Done', () => kit.back(), { 'data-k': 'done' }),
  );
}

// ---------------------------------------------------------------- before a boss
const TIE = ['#1a1230', '#4a3a8a', '#b9a2ff'],
  HOUR = {
    rei: { room: 'violet', hair: ['long', 'black'], coat: suit(CLOTH.charcoal, { tie: TIE, open: 3 }), lip: '#8a4c94' },
    kiko: { room: 'blue', hair: ['bob', 'silver'], coat: ['charcoal', 'navy'], glasses: true, lip: '#c46a64' },
    tomo: { room: 'violet', hair: ['mop', 'silver'], coat: ['navy', 'charcoal'], young: true, tired: 1 },
  };
/** A fresh canvas with the face of any of the bosses */
const faceOf = id => {
  const c = CUP_FACES.includes(id)
    ? cupFace(id)
    : paint(HOUR[id] || { room: 'blue', hair: ['short', 'black'], coat: ['charcoal', 'cream'] });
  c.setAttribute('aria-hidden', 'true');
  return c;
};
function faceOff(kit, id, what) {
  const { h, button, career, yen: Y } = kit,
    s = career.state,
    ch = chapterOf(career),
    t = T.look(s),
    raid = what === 'raid',
    A = id === 'final' ? FINAL : AREAS[id],
    by = raid && t.r ? t.r.by : id,
    crew = T.crewOf(by),
    r = T.raceOf(s, id, what),
    no = T.why(s, id, what, ch),
    p = T.prize(s, id, what, career.payPct('road')),
    km = (T.lengthOf(r) / 1000).toFixed(1) + ' km';
  return kit.panel(
    'wide tf-face',
    raid ? `Defend ${A.name}` : id === 'final' ? 'The last race' : `The race for ${A.name}`,
    raid ? '防衛戦' : '最終決戦',
    [
      h(
        'div',
        { class: 'tf-versus' },
        h(
          'div',
          { class: 'tf-half tf-you', style: `--c:${T.INKS[t.mark[1]]}` },
          crest(t.mark[0], 'tf-back'),
          h('b', { text: 'You' }),
          h('span', { text: CAR_STATS[s.current]?.name || '' }),
        ),
        h(
          'div',
          { class: 'tf-half tf-them', style: `--c:${crew.color}` },
          crest(by, 'tf-back'),
          h('div', { class: 'tf-faces n' + r.rivals.length }, r.rivals.map(faceOf)),
          h('b', { text: r.rivals.length > 1 ? names(r.rivals) : RIVALS[r.rivals[0]].name }),
          h('span', {}, crew.name, h('small', { lang: 'ja', text: crew.jp })),
        ),
        h('strong', { lang: 'ja', 'aria-hidden': 'true', text: '対' }),
      ),
      h('p', { class: 'tf-quote', style: `--c:${crew.color}`, text: raid ? crew.raid : crew.eve }),
      h('dl', { class: 'tf-facts' }, [
        h('div', {}, h('dt', { text: raid ? 'Defence' : A.boss.name }), h('dd', { text: raid ? 'First over the line' : A.boss.blurb })),
        h('div', {}, h('dt', { text: 'Length' }), h('dd', { text: km })),
        h('div', { class: 'cm-money' }, h('dt', { text: 'Pays' }), h('dd', { text: Y(p.cash) })),
        h(
          'div',
          {},
          h('dt', { text: raid ? 'If you lose' : 'Yours with it' }),
          h('dd', { text: raid ? `${T.LOSS - 5 * T.crewHelp(s)}% of your grip and the rent waiting there` : T.giftText(id) }),
        ),
      ]),
    ],
    [
      button(raid ? 'Defend it' : 'Race', () => kit.start(race(r)), {
        class: 'cm-primary',
        'data-k': 'race',
        'data-first': true,
        'aria-disabled': no ? 'true' : null,
        why: no,
      }),
      button('Not yet', () => kit.back(), { 'data-k': 'later' }),
    ],
  );
}

// ---------------------------------------------------------------- on the road
const QUIET = 70; // seconds between two lines that only give a number
/** Its part of the drive */
export function create(E, camp, rise) {
  const state = () => camp.career.state,
    ch = () => camp.career.chapter(),
    boards = createBoards(E, camp),
    log = [], // what deeds changed, so that a rewind can take it back
    LONG = 60;
  let gone = 0, // entries of the log that were let go
    wait = 0,
    since = QUIET;
  const say = l => rise.say({ kind: 'turf', ...l });
  const here = () => T.areaAt(E.S.di, camp.road, camp.body.s);
  const free = () => camp.mode === 'roam' && !camp.ev && !camp.jump.on && !camp.tdrive.on && !camp.school.on;
  function deed(id, kind, data) {
    const r = T.hit(state(), id, kind, data, ch(), log);
    while (log.length > LONG) (log.shift(), gone++);
    if (!r) return;
    const A = AREAS[id];
    if (r.mine) {
      if (r.from < T.WEAK && r.h >= T.WEAK) say({ title: `${A.name} holds again`, jp: A.jp, text: 'Full rent, full effect.' });
      return;
    }
    if (r.line) {
      since = 0;
      say({
        title: r.line === 'call' ? `${A.crew.name} have nothing left` : `${A.crew.name}, ${pc(r.h)}`,
        jp: A.crew.jp,
        text: A.crew[r.line],
      });
      if (r.line === 'call') camp.save();
    } else if (r.by >= 5 && since > QUIET && T.standing(state(), id, ch()) === 'open') {
      since = 0;
      say({ title: `${A.name}: their hold ${pc(r.h)}`, jp: A.jp, text: `That cost ${A.crew.name} ${pc(r.by)}.` });
    }
  }
  return {
    boards,
    begin: () => boards.changed(),
    leave: () => boards.hide(),
    step(dt) {
      boards.step();
      since += dt;
      if ((wait -= dt) > 0) return;
      wait = 1;
      if (!free() || !camp.idle) return;
      const id = here(),
        hi = T.meet(state(), id, ch());
      if (hi) say({ title: AREAS[id].crew.name, jp: AREAS[id].crew.jp, text: hi });
      const n = T.night(state());
      if (!n) return;
      if (n.raid) {
        const by = T.crewOf(n.raid.by);
        say({ title: `${by.name} want ${AREAS[n.raid.a].name}`, jp: '縄張り荒らし', text: `${by.raid} You have ${nights(n.raid.left)}.` });
      } else if (n.soon?.left === 1)
        say({
          title: `Last night to defend ${AREAS[n.soon.a].name}`,
          jp: '今夜かぎり',
          text: `${T.crewOf(n.soon.by).name} will not wait longer.`,
        });
      else if (n.lost)
        say({
          title: `Nobody answered in ${AREAS[n.lost.a].name}`,
          jp: AREAS[n.lost.a].jp,
          text: `Your grip there is down to ${pc(n.lost.g)}. It is still yours.`,
        });
      boards.changed();
      camp.save();
    },
    hear(kind, d) {
      if (kind === 'event') return d.e && deed(T.areaAt(d.e.di, d.e.road, d.e.s), kind, d);
      if (kind !== 'job' && free()) deed(here(), kind, d);
    },
    keep(r) {
      const n = r.value(gone + log.length);
      if (r.back) while (gone + log.length > n && log.length) T.undo(state(), log.pop());
    },
    /** A race of ours is over */
    done(ev, won, res) {
      const s = state(),
        { a: id, w: what } = ev.data,
        good = won && (ev.type === 'time' ? res.time <= camp.par[1] : ev.type === 'drift' ? res.score >= camp.par[1] : true),
        by = T.crewOf(ev.data.by),
        o = T.settle(s, ev.data, good, ch(), camp.career.payPct('road')),
        A = id === 'final' ? FINAL : AREAS[id],
        money = o.cash
          ? [
              ['Money', yen(o.cash)],
              ['Fans', '+' + o.fans.toLocaleString('en-US')],
            ]
          : [];
      chosen = id;
      log.length = 0; // nothing before this can be taken back
      boards.changed();
      const out = { won: good, title: ev.name, jp: ev.jp, facts: money };
      if (o.stale) return { ...out, lines: ['This one was settled already.'], again: false };
      if (o.kind === 'raid')
        return {
          ...out,
          again: false,
          head: good ? 'It stays yours' : 'They got in',
          sub: `${A.name}, grip ${pc(o.g)}`,
          lines: [
            good
              ? `${by.name} went home. The rent is safe.`
              : `It cost you ${pc(o.cost)} of your grip and the rent. ${A.name} is still yours: what you do there brings it back.`,
          ],
          art: kit => scene(kit, id, o.g / 100, good ? null : o.by),
        };
      if (o.kind === 'run')
        return {
          ...out,
          head: good ? 'You won' : 'Not this time',
          sub: good ? `${by.name}, hold ${pc(o.h)}` : `${by.name} are laughing`,
          lines: good
            ? [o.line ? by[o.line] : `From ${pc(o.from)} to ${pc(o.h)}.`]
            : [ev.type === 'time' ? 'Silver time was needed.' : ev.type === 'drift' ? 'Silver points were needed.' : by.low],
          art: good ? kit => scene(kit, id, o.h / 100, id, o.from / 100) : null,
        };
      if (good) {
        just = id === 'final' ? null : id;
        if (o.all)
          say(
            s.done.final
              ? { title: 'All twelve are yours', jp: '東京制覇', text: FINAL.crew.call }
              : {
                  title: 'All twelve are yours',
                  jp: '東京制覇',
                  text: 'Somebody has been counting. Win Moonrise and they will show themselves.',
                },
          );
      }
      return {
        ...out,
        head: good ? (id === 'final' ? 'Tokyo is yours' : `${A.name} is yours`) : 'They keep it',
        sub: good ? T.giftText(id) : `${names(ev.rivals)} will race you again`,
        lines: [good ? by.beat : `${by.name}: "${by.hi || by.about}"`],
        facts: [
          ...money,
          ...(good && id !== 'final' ? [['Rent a night', yen(T.rentOf(s, id))]] : []),
          ...(good && id === 'final' ? [['New paint', 'Edo purple']] : []),
        ],
        art: good ? kit => scene(kit, id, 1, null, null, true) : null,
      };
    },
  };
}
/** What a race came to as a picture: the area alone, in whose colour, with the crest stamped on. whose: a crew that is still in it */
function scene(kit, id, part, whose, from, taken) {
  const s = kit.career.state,
    t = T.look(s),
    list = id === 'final' ? IDS : [id],
    pts = list.flatMap(k => [...SHAPE[k]].map(c => V[c])),
    x = Math.min(...pts.map(p => p[0])) - 14,
    y = Math.min(...pts.map(p => p[1])) - 14,
    w = Math.max(...pts.map(p => p[0])) + 14 - x,
    v = Math.max(...pts.map(p => p[1])) + 14 - y,
    mine = T.INKS[t.mark[1]],
    c = whose ? T.crewOf(whose).color : mine;
  return kit.h(
    'div',
    { class: 'tf-scene' + (taken ? ' tf-taken' : ''), style: `--c:${c};--was:${T.crewOf(id).color}` },
    svg(
      'svg',
      { viewBox: `${x} ${y} ${w} ${v}`, 'aria-hidden': 'true' },
      list.flatMap((k, i) => {
        const d = outline(k, 6);
        return [
          svg('path', { class: 'tf-fill', d }),
          taken ? svg('path', { class: 'tf-was', d, style: `animation-delay:${0.5 + i * 0.12}s;--c:${T.crewOf(k).color}` }) : '',
          svg('path', { class: 'tf-tube', d }),
          svg('path', { class: 'tf-core', d }),
        ];
      }),
    ),
    kit.h('i', { class: 'tf-seal', style: from == null ? null : `--from:${from};--to:${part}` }, dial(part), crest(whose || t.mark[0])),
  );
}
