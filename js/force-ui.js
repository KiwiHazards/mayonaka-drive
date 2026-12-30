// The police garage on the screen: which car, on a night patrol's card, and the upgrades with their own panel. Rules and prices are in js/force.js.
import {
  UNITS,
  UPGRADES,
  KEYS,
  TOP,
  RANKS,
  TOOL_AT,
  level,
  price,
  medals,
  open,
  unitFor,
  rank,
  points,
  brings,
  toolLevel,
} from './force.js';
import { TOOLS } from './toolbox.js';

const ROMAN = ['', 'I', 'II', 'III'],
  /** When a car opens: by medals, by rank, or both */
  opens = u =>
    u.need === Infinity
      ? `Opens at rank ${u.rank}`
      : `Opens after ${u.need} patrol ${u.need === 1 ? 'event' : 'events'} with a medal${u.rank ? `, or at rank ${u.rank}` : ''}`;
/** The rank as a badge: 警部 Inspector, rank 5 of 10, and how far it is to the next */
export function rankBadge({ h, career, patrols, long }) {
  const st = career.state,
    r = rank(st, patrols),
    R = RANKS[r - 1],
    next = RANKS[r],
    n = points(st, patrols);
  return h(
    'div',
    { class: 'fo-rank' },
    h('span', { class: 'fo-plate', lang: 'ja', 'aria-hidden': 'true', text: R.jp }),
    h(
      'div',
      {},
      h('b', { text: R.name }),
      h('small', { text: ` Rank ${r} of ${RANKS.length}` }),
      h(
        'span',
        { class: 'fo-bar', 'aria-hidden': 'true' },
        RANKS.map((_, i) =>
          h('i', {}, h('i', { style: `width:${i < r - 1 ? 100 : i > r - 1 ? 0 : next ? (100 * (n - R.at)) / (next.at - R.at) : 100}%` })),
        ),
      ),
      long
        ? h('small', {
            text: next
              ? `${n} ${n === 1 ? 'point' : 'points'}. Next at ${next.at}. Gold gives 3, silver 2, bronze 1`
              : `${n} points. There is nothing above this`,
          })
        : null,
    ),
  );
}
/** What a rank brings, in a few words */
const gift = r => {
  const b = brings(r);
  return [...b.cars.map(u => u.name), ...b.tools.map(([id, l]) => `${TOOLS[id].name} ${ROMAN[l]}`)].join(', ');
};

/** On a night patrol's card. kit: { h, button, career, sound, go, render(focus), patrols } */
export function forceRow(e, { h, button, career, sound, go, render, patrols }) {
  if (e.type !== 'patrol') return [];
  const st = career.state,
    own = e.unit || 0,
    now = unitFor(st, e, patrols),
    u = UNITS[now],
    n = KEYS.reduce((a, k) => a + level(st, k), 0);
  return [
    h(
      'div',
      { class: 'cm-trunk' },
      rankBadge({ h, career, patrols }),
      h('p', { class: 'cm-note', text: 'Your car tonight:' }),
      h(
        'div',
        { class: 'cm-actions' },
        UNITS.map((x, i) => {
          const ok = open(st, i, patrols, own);
          return button(
            x.name,
            () => {
              if (i === now) return;
              career.chooseForce(i === own ? '' : x.id);
              sound('ok');
              render('unit-' + x.id);
            },
            {
              'data-k': 'unit-' + x.id,
              'aria-pressed': String(i === now),
              title: x.text,
              ...(ok ? {} : { 'aria-disabled': 'true', why: opens(x) }),
            },
          );
        }),
      ),
      h('p', { class: 'cm-note' }, h('b', { text: u.name + '. ' }), u.text),
      button(
        ['Police garage ', h('small', { text: n ? `${n} of ${KEYS.length * TOP} steps done` : 'Upgrades for the police cars' })],
        () => {
          sound('ok');
          go('force');
        },
        { 'data-k': 'force' },
      ),
    ),
  ];
}

/** The panel. kit: { h, panel, row, button, buy, payBar, attempt, yen, career, sound, back, sel, patrols } */
export function forceScreen({ h, panel, row, button, buy, payBar, attempt, yen, career, sound, back, sel, patrols }) {
  const st = career.state,
    r = rank(st, patrols),
    fact = (a, b) => h('div', {}, h('dt', { text: a }), h('dd', { text: b })),
    at = UPGRADES[sel.force] ? sel.force : KEYS[0],
    got = medals(st, patrols);
  return panel(
    'side',
    'Police garage',
    '警察車庫',
    [
      rankBadge({ h, career, patrols, long: true }),
      h('p', { class: 'cm-note', text: `Sergeant Okabe: “${RANKS[r - 1].says}”` }),
      r < RANKS.length ? h('p', { class: 'cm-note' }, h('b', { text: `Rank ${r + 1} brings: ` }), gift(r + 1) + '.') : null,
      h('h3', {}, 'Garage ', h('small', { lang: 'ja', text: '整備' })),
      h('p', {
        class: 'cm-note',
        text: 'Sergeant Okabe has the key and no budget. What you pay for here is on every police car you drive, on every night patrol.',
      }),
      ...KEYS.map(k => {
        const U = UPGRADES[k],
          n = level(st, k),
          p = price(st, k);
        return row(
          k,
          k === at,
          () => {
            sel.force = k;
            sel.draw();
          },
          U.name,
          n ? `Step ${n} of ${TOP}` : 'As it left the factory',
          h(
            'span',
            { class: 'fo-steps', 'aria-hidden': 'true' },
            Array.from({ length: TOP }, (_, i) => h('i', { class: i < n ? 'on' : '' })),
          ),
          () => [
            h('p', { text: U.text }),
            h(
              'dl',
              { class: 'cm-facts' },
              fact('Now', n ? `${U.step[n - 1]} ${U.unit}` : 'Standard'),
              p ? fact('Next', `${U.step[n]} ${U.unit}`) : null,
            ),
            p
              ? button(
                  `Buy ${yen(p)}`,
                  () =>
                    buy(`${U.name}, step ${n + 1}`, p, () => attempt(career.buyForce(k), `${U.name}: step ${n + 1} fitted`), {
                      key: 'buy-' + k,
                    }),
                  {
                    class: 'cm-primary',
                    'data-k': 'buy-' + k,
                    ...(st.cash < p ? { 'aria-disabled': 'true', why: 'Not enough money' } : {}),
                  },
                )
              : h('p', { class: 'cm-note', text: 'As good as it gets.' }),
          ],
        );
      }),
      h('h3', {}, 'Cars ', h('small', { lang: 'ja', text: '車両' })),
      ...UNITS.map((u, i) =>
        h(
          'p',
          { class: 'cm-note' },
          h('b', { text: u.name + ' ' }),
          h('small', { lang: 'ja', text: u.jp + ' ' }),
          open(st, i, patrols) ? u.text : `${opens(u)}.${u.need < Infinity ? ` You have ${got}.` : ''}`,
        ),
      ),
      h('h3', {}, 'Tools by rank ', h('small', { lang: 'ja', text: '装備' })),
      h('p', {
        class: 'cm-note',
        text: 'Each level is ready a tenth sooner, reaches a little further and works longer. In patrol events only.',
      }),
      ...Object.keys(TOOL_AT).map(id => {
        const l = toolLevel(id, r),
          at = TOOL_AT[id][l - 1];
        return h(
          'p',
          { class: 'cm-note' },
          h('b', { text: `${TOOLS[id].name} ${ROMAN[l]}` }),
          at ? `. ${ROMAN[l + 1]} at rank ${at}` : '. As good as it gets',
        );
      }),
    ],
    payBar() || button('Back', () => back(), { 'data-k': 'back' }),
  );
}
