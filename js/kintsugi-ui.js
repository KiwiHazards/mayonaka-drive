// The Kintsugi screen (金継ぎ): a cracked bowl from above. Every crossing of its cracks is a seam to fill with gold, paid for with scars. Pressing
// a seam only picks it, the button beside the bowl fills it. The rules, places and prices: js/kintsugi.js. Styles: kintsugi.css (.kg-*).
import { BRANCHES, NODES, NODE, LINKS, has, isOpen, left, total, toggleGold, whole } from './kintsugi.js';

const NS = 'http://www.w3.org/2000/svg',
  ENDS = NODES.filter(n => n.branch && n.id[1] === '5');
let picked = null, // the seam being looked at
  fresh = null; // the one just filled: its gold runs in

const svg = (tag, attrs = {}, ...kids) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  e.append(...kids);
  return e;
};
const chance = n => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
/** A crack from one place to another, never straight and always the same */
function crack(a, b, seed) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    l = Math.hypot(dx, dy) || 1,
    n = Math.max(3, Math.round(l / 2.6));
  let d = `M${a.x.toFixed(2)} ${a.y.toFixed(2)}`;
  for (let i = 1; i < n; i++) {
    const t = (i + (chance(seed + i * 3.1) - 0.5) * 0.5) / n,
      off = (chance(seed * 1.7 + i) - 0.5) * 2.6 * Math.sin(Math.PI * t) ** 0.4;
    d += `L${(a.x + dx * t - (dy / l) * off).toFixed(2)} ${(a.y + dy * t + (dx / l) * off).toFixed(2)}`;
  }
  return d + `L${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}
const out = (n, r) => {
  const l = Math.hypot(n.x - 50, n.y - 50);
  return { x: 50 + ((n.x - 50) / l) * r, y: 50 + ((n.y - 50) / l) * r };
};
// every crack of the bowl: [path, the seams at its ends]
const CRACKS = LINKS.map(([a, b], i) => {
  const [p, q] = b === 'z' ? [b, a] : [a, b]; // gold runs outwards
  return [crack(NODE[p], NODE[q], i + 1), p, q];
}).concat(ENDS.map((n, i) => [crack(n, out(n, 48.6), 60 + i), n.id, n.id]));
// fine ones that lead nowhere
const HAIRS = NODES.filter(n => n.id !== 'z').flatMap((n, i) =>
  [0, 1].map(k => {
    const w = chance(i * 5 + k) * 6.283,
      l = 3.5 + 4 * chance(i * 9 + k + 2);
    return crack(n, { x: n.x + Math.cos(w) * l, y: n.y + Math.sin(w) * l }, 90 + i * 2 + k);
  }),
);
/** Is there gold in this crack? From the middle to a root as soon as the root is filled */
const gilt = (state, p, q) => (p === 'z' ? has(state, q) : has(state, p) && has(state, q));

const stop = (offset, color, o = 1) => svg('stop', { offset, 'stop-color': color, 'stop-opacity': o });
function bowl(state) {
  const gold = CRACKS.filter(([, p, q]) => gilt(state, p, q)),
    line = (list, cls) =>
      list.map(([d, p, q]) => svg('path', { d, class: cls + (fresh && (p === fresh || q === fresh) ? ' new' : ''), pathLength: 1 }));
  return svg(
    'svg',
    { viewBox: '0 0 100 100', class: 'kg-bowl' + (has(state, 'z') ? ' full' : ''), 'aria-hidden': 'true' },
    svg(
      'defs',
      {},
      svg(
        'radialGradient',
        { id: 'kg-glaze', cx: 0.42, cy: 0.36, r: 0.72 },
        stop(0, '#2f3b63'),
        stop(0.45, '#1b2140'),
        stop(0.8, '#10122a'),
        stop(1, '#090918'),
      ),
      svg(
        'linearGradient',
        { id: 'kg-rim', x1: 0, y1: 0, x2: 1, y2: 1 },
        stop(0, '#ff9ec4'),
        stop(0.35, '#4a4470'),
        stop(0.7, '#232142'),
        stop(1, '#58c9c4'),
      ),
      svg(
        'linearGradient',
        { id: 'kg-gold', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 100, y2: 100 },
        stop(0, '#fff0bd'),
        stop(0.3, '#f0b843'),
        stop(0.55, '#ffe39a'),
        stop(0.8, '#d98f28'),
        stop(1, '#ffdf8e'),
      ),
      svg('clipPath', { id: 'kg-in' }, svg('circle', { cx: 50, cy: 50, r: 48.6 })),
      svg('linearGradient', { id: 'kg-shine', x1: 0, y1: 0, x2: 0.6, y2: 1 }, stop(0, '#ffd9ec', 0.28), stop(0.6, '#ffd9ec', 0)),
    ),
    svg('circle', { cx: 50, cy: 50, r: 49, fill: 'url(#kg-glaze)' }),
    // the glaze: rings from the wheel, and flecks
    ...[46.4, 37.5, 20.5].map(r => svg('circle', { cx: 50, cy: 50, r, class: 'kg-ring' })),
    ...Array.from({ length: 70 }, (_, i) => {
      const a = chance(i + 300) * 6.283,
        r = 47 * Math.sqrt(chance(i + 400));
      return svg('circle', {
        cx: (50 + Math.cos(a) * r).toFixed(2),
        cy: (50 + Math.sin(a) * r).toFixed(2),
        r: (0.1 + 0.22 * chance(i + 500)).toFixed(2),
        class: 'kg-fleck',
      });
    }),
    svg('path', { d: 'M9 40A43 43 0 0 1 58 7.8A52 52 0 0 0 9 40Z', fill: 'url(#kg-shine)' }),
    ...HAIRS.map(d => svg('path', { d, class: 'kg-hair' })),
    ...CRACKS.map(([d]) => svg('path', { d, class: 'kg-edge' })),
    ...CRACKS.map(([d]) => svg('path', { d, class: 'kg-crack' })),
    svg('g', { 'clip-path': 'url(#kg-in)' }, ...line(gold, 'kg-glow')),
    ...line(gold, 'kg-gold'),
    svg('circle', { cx: 50, cy: 50, r: 48.6, class: 'kg-lip', stroke: has(state, 'z') ? 'url(#kg-gold)' : 'url(#kg-rim)' }),
  );
}

/** For the results: a row, or nothing */
export const scarLine = (h, n) =>
  n > 0 ? h('div', { class: 'kg-line' }, h('dt', {}, 'Scars ', h('span', { lang: 'ja', text: '傷跡' })), h('dd', { text: '+' + n })) : null;
/** The way in, with the scars there are to spend */
export const kintsugiButton = ({ h, button, go, career }) => {
  const n = left(career.state);
  return button(
    ['Kintsugi ', h('small', { lang: 'ja', text: '金継ぎ' }), n ? h('b', { class: 'kg-count', text: String(n) }) : null],
    () => go('kintsugi'),
    {
      'data-k': 'kintsugi',
      'aria-label': n ? `Kintsugi, ${n} ${n === 1 ? 'scar' : 'scars'} to spend` : 'Kintsugi',
    },
  );
};

const scars = n => `${n} ${n === 1 ? 'scar' : 'scars'}`;
export function kintsugiScreen({ h, panel, button, career, attempt, focusNext, act, say, sound, render }) {
  const { state } = career,
    rest = left(state),
    can = n => !has(state, n.id) && isOpen(state, n.id) && n.cost <= rest;
  if (!NODE[picked]) picked = (NODES.find(can) || NODES.find(n => !has(state, n.id)) || NODES[0]).id;
  const nodes = {};
  /** Why this seam cannot be filled now, or null */
  const lack = n =>
    has(state, n.id)
      ? 'Filled already'
      : !isOpen(state, n.id)
        ? n.id === 'z'
          ? 'Fill the outer seam of all four branches first'
          : 'Fill a seam next to it first'
        : n.cost > rest
          ? `${scars(n.cost - rest)} short`
          : null;
  const card = () => {
    const n = NODE[picked],
      b = BRANCHES.find(x => x.id === n.branch),
      why = lack(n),
      done = has(state, n.id);
    return h(
      'div',
      { class: 'kg-card' + (done ? ' done' : '') },
      h('small', { class: 'kg-of' }, b ? b.name + ' ' : 'The middle ', h('span', { lang: 'ja', text: b ? b.jp : '芯' })),
      h('h3', {}, n.name, ' ', h('small', { lang: 'ja', text: n.jp })),
      h('p', { text: n.text }),
      done
        ? h('p', { class: 'kg-state', text: 'Filled with gold' })
        : button(why && isOpen(state, n.id) ? why : why ? 'Closed' : `Fill with gold: ${scars(n.cost)}`, fill, {
            class: 'cm-primary',
            'data-k': 'kg-fill',
            ...(why ? { 'aria-disabled': 'true', why } : {}),
          }),
      why && !done && !isOpen(state, n.id) ? h('p', { class: 'cm-note', text: `${why}. It takes ${scars(n.cost)}.` }) : null,
    );
  };
  let shown;
  const look = id => {
    if (id === picked) return;
    nodes[picked]?.classList.remove('on');
    picked = id;
    nodes[id].classList.add('on');
    const next = card();
    shown.replaceWith(next);
    shown = next;
  };
  function fill() {
    const n = NODE[picked];
    fresh = n.id;
    focusNext('kg-' + n.id);
    attempt(career.fillSeam(n.id), n.name + ' filled with gold');
    fresh = null;
  }
  for (const n of NODES) {
    const done = has(state, n.id),
      open = isOpen(state, n.id);
    nodes[n.id] = button(
      done ? '' : String(n.cost),
      () => {
        look(n.id);
        sound('move');
        if (!can(n)) return;
        const go = shown.querySelector('[data-k="kg-fill"]');
        go?.focus({ preventScroll: true });
        go?.scrollIntoView({ block: 'nearest' });
      },
      {
        'data-k': 'kg-' + n.id,
        class: `kg-node ${done ? 'gold' : open ? (n.cost <= rest ? 'open can' : 'open') : 'shut'}${n.id === 'z' ? ' mid' : n.id[1] === '5' ? ' end' : ''}${n.id === fresh ? ' new' : ''}${n.id === picked ? ' on' : ''}`,
        style: `left:${n.x}%;top:${n.y}%`,
        'data-first': n.id === picked,
        'aria-label': `${n.name}, ${done ? 'filled' : scars(n.cost) + (open ? '' : ', closed')}`,
      },
    );
    nodes[n.id].addEventListener('focus', () => look(n.id));
  }
  shown = card();
  const any = BRANCHES.some(b => whole(state, b.id)),
    plain = !!state.kintsugi?.plain;
  return panel(
    'full',
    'Kintsugi',
    '金継ぎ',
    h(
      'div',
      { class: 'kg-wrap' },
      h(
        'div',
        { class: 'kg-plate' },
        bowl(state),
        BRANCHES.map(b =>
          h(
            'span',
            { class: `kg-branch kg-${b.id}` + (whole(state, b.id) ? ' whole' : '') },
            b.name,
            h('small', { lang: 'ja', text: b.jp }),
            h('i', { text: `${NODES.filter(n => n.branch === b.id && has(state, n.id)).length} of 5` }),
          ),
        ),
        NODES.map(n => nodes[n.id]),
      ),
      h(
        'div',
        { class: 'kg-side' },
        h(
          'p',
          { class: 'kg-scars' },
          h('b', { text: String(rest) }),
          h('span', {}, rest === 1 ? 'scar ' : 'scars ', h('small', { lang: 'ja', text: '傷跡' })),
        ),
        shown,
        any
          ? button(
              `Gold on your car: ${plain ? 'off' : 'on'}`,
              () => {
                toggleGold(state);
                act('changed');
                sound('ok');
                say(plain ? 'Gold in the dents of your car' : 'No gold on your car');
                render();
              },
              { 'data-k': 'kg-gold', 'aria-pressed': String(!plain) },
            )
          : null,
        has(state, 'z')
          ? null
          : h('p', {
              class: 'cm-note',
              text: total(state)
                ? 'Bring a battered car home for more: up to three scars from each event or battle, and one or two for each escape from the police.'
                : 'You have no scars yet. Finish an event, win a battle or lose the police in a damaged car. The worse it looks, the more you get. A wreck gets none.',
            }),
        h('p', { class: 'cm-note kg-long', text: 'The gold holds in every car you own. A car with no damage drives as it always did.' }),
      ),
    ),
    null,
    { money: false },
  );
}
