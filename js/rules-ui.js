// The House rules screen: every rule with its choices, and the pay rate they add up to. Choices are only laid out until they are sealed,
// and nothing can be sealed during an event. The rules and sums: js/rules.js. Styles: rules.css.
import { GROUPS, RACE, REALISTIC, RULES, STANDARD, hurts, parts, rate, seal } from './rules.js';

let draft = null; // what is laid out and not sealed yet
/** Opened anew: nothing laid out */
export const rulesOpen = () => (draft = null);

export const signed = n => (n ? (n > 0 ? '+' : '−') + Math.abs(n) + '%' : '±0');
/** The seal and the rate, small, for a card, a wallet or the results */
export function rateMark(h, pct) {
  const s = seal(pct);
  return h(
    'span',
    { class: 'hr-mark' + (pct > 100 ? ' up' : pct < 100 ? ' down' : ''), 'aria-label': `Pay rate ${pct} per cent, ${s.name}` },
    h('i', { lang: 'ja', text: s.jp }),
    ` ${pct}%`,
  );
}
/** The row on an event's card: the rate that holds there, and what it is made of */
export function rateRow(h, house, at) {
  if (!house) return null;
  const said = parts(house.held(at), at)
    .filter(p => p.pct)
    .map(p => `${p.name.toLowerCase()} ${p.says.toLowerCase()} ${signed(p.pct)}`)
    .join(', ');
  return h(
    'div',
    {},
    h('dt', {}, 'Pay rate ', h('span', { lang: 'ja', text: '歩合' })),
    h('dd', {}, rateMark(h, house.rate(at)), said ? h('small', { class: 'hr-why', text: said[0].toUpperCase() + said.slice(1) }) : null),
  );
}
/** The row on the results: what the money was before the rules, times the rate */
export function rateResult(h, r, yen) {
  if (r.pct == null) return null;
  return h(
    'div',
    {},
    h('dt', {}, 'Pay rate ', h('span', { lang: 'ja', text: '歩合' })),
    h(
      'dd',
      {},
      rateMark(h, r.pct),
      r.pct !== 100 && r.cash ? h('small', { class: 'hr-why', text: `of ${yen(r.cash / (r.pct / 100))}` }) : null,
    ),
  );
}

export function rulesScreen({ h, panel, button, sound, say, pop, render, focusNext, house }) {
  const now = house.set,
    set = { ...now, ...draft },
    why = house.shut(),
    changed = RULES.some(r => set[r.id] !== now[r.id]),
    was = rate(now, RACE),
    pct = rate(set, RACE),
    s = seal(pct);
  const pick = (r, id) => {
    draft = { ...draft, [r.id]: id };
    focusNext(`hr-${r.id}-${id}`);
    sound('move');
    say(`${r.name}: ${r.options.find(o => o[0] === id)[1]}. Pay rate ${rate({ ...now, ...draft }, RACE)} per cent`);
    render();
  };
  const row = r => {
    const mine = r.options.find(o => o[0] === set[r.id]);
    return h(
      'div',
      { class: 'hr-rule' + (set[r.id] !== now[r.id] ? ' changed' : ''), role: 'group', 'aria-label': r.name },
      h(
        'h3',
        {},
        r.name,
        ' ',
        h('small', { lang: 'ja', text: r.jp }),
        h('b', { class: mine[2] > 0 ? 'up' : mine[2] < 0 ? 'down' : '', text: signed(mine[2]) }),
      ),
      h(
        'div',
        { class: 'hr-options' },
        r.options.map(([id, name, p]) =>
          button(name, () => pick(r, id), {
            'data-k': `hr-${r.id}-${id}`,
            'aria-pressed': String(set[r.id] === id),
            'aria-label': `${name}, ${signed(p)}`,
            ...(why ? { 'aria-disabled': 'true', why } : {}),
          }),
        ),
      ),
      h('p', { class: 'cm-note', text: `${mine[3]} Counts ${r.in}.` }),
    );
  };
  const real = Object.keys(REALISTIC).every(k => set[k] === REALISTIC[k]);
  const standard = RULES.every(r => set[r.id] === STANDARD[r.id]);
  return panel(
    'full',
    'House rules',
    '掟',
    [
      h(
        'div',
        { class: 'hr-head' + (why ? ' shut' : '') },
        h(
          'div',
          { class: 'hr-seal ' + (pct > 100 ? 'up' : pct < 100 ? 'down' : ''), 'aria-hidden': 'true' },
          h('span', { lang: 'ja', text: s.jp }),
        ),
        h(
          'div',
          { class: 'hr-sum' },
          h('small', {}, 'Pay rate ', h('span', { lang: 'ja', text: '歩合' })),
          h('strong', {}, changed && was !== pct ? h('s', { text: was + '%' }) : null, pct + '%'),
          h('small', { text: `${s.name}, in a race. ${rate(set, 'road')}% on the open road.` }),
        ),
        h('p', {
          class: 'hr-say',
          text: why
            ? why + '.'
            : 'Harder rules pay more, easier ones less, in events, battles, cups, traps, zones and chains, and for getting away from the police. Fans and medals stay the same.',
        }),
      ),
      GROUPS.map(([id, name, jp]) =>
        h(
          'section',
          { class: 'hr-group' },
          h('h2', {}, name, ' ', h('span', { lang: 'ja', text: jp })),
          h(
            'div',
            { class: 'hr-list' },
            RULES.filter(r => r.group === id && (r.group !== 'damage' || r.id === 'damage' || hurts(set))).map(row),
          ),
        ),
      ),
    ],
    [
      h('p', {
        class: 'hr-told',
        text: why || (changed ? 'Not in force until you seal them.' : 'Sealed. They hold until you change them here.'),
      }),
      button(
        'Standard',
        () => {
          draft = { ...STANDARD };
          sound('move');
          render();
        },
        { 'data-k': 'hr-standard', ...(why || standard ? { 'aria-disabled': 'true', why: why || 'These are the standard rules' } : {}) },
      ),
      button(
        'Realistic',
        () => {
          draft = { ...draft, ...REALISTIC };
          sound('move');
          say(`Realistic rules laid out. Pay rate ${rate({ ...now, ...draft }, RACE)} per cent`);
          render();
        },
        {
          'data-k': 'hr-realistic',
          ...(why || real ? { 'aria-disabled': 'true', why: why || 'These are the realistic rules' } : {}),
        },
      ),
      button(
        'Seal them',
        () => {
          if (!house.choose(set)) return (sound('deny'), pop(house.shut(), 'warn'));
          draft = null;
          sound('buy');
          pop(`House rules sealed. Pay rate ${pct}%`, 'good');
          say(`House rules sealed. Pay rate ${pct} per cent`);
          render();
        },
        {
          class: 'cm-primary hr-go',
          'data-k': 'hr-seal',
          ...(why || !changed ? { 'aria-disabled': 'true', why: why || 'Nothing has changed' } : {}),
        },
      ),
    ],
    { money: false },
  );
}
