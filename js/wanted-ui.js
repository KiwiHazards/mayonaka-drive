// Bounty and the wanted board on the screen: the lines under the chase report, the rows in Records, the board and the
// ladder of levels at the bar Last Chorus. Rules and data: js/wanted.js. The police boxes: js/wanted-world.js.
// Styles: chase.css (.wb-*).
import * as W from './wanted.js';
import { time } from './nightly.js';
import { CAR_STATS } from './career.js';

const mk = (tag, o, ...c) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...c.flat().filter(Boolean));
  return e;
};
const yen = v => '¥' + Math.round(v).toLocaleString('en'),
  clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`,
  ja = text => mk('small', { lang: 'ja', textContent: text });
/** The month the board is for: the player's own date */
export const month = () => W.monthOf(time.now());

/** Under the report's rows: what the chase was worth and where that puts you. got: what `career.bounty` gave */
export function bountyLines(got, narrow = false) {
  if (!got) return null;
  const up = got.level > got.was;
  return mk(
    'div',
    { className: 'wb-card' + (up ? ' wb-up' : '') },
    mk('p', { className: 'wb-sum' }, mk('span', { textContent: 'Bounty ' }, ja('懸賞金')), mk('b', { textContent: yen(got.b) })),
    mk(
      'p',
      { className: 'wb-level' },
      mk('span', { textContent: (up && !narrow ? 'Now wanted level ' : 'Wanted level ') + got.level + ' ' }, ja('手配度')),
      mk('i', { textContent: `No. ${got.place}` }),
    ),
    ...got.prizes.map(p => mk('p', { className: 'wb-prize', textContent: p.text })),
    got.level < W.TOP && !up
      ? mk('p', { className: 'wb-next', textContent: `${yen(W.LEVELS[got.level] - got.total)} to level ${got.level + 1}` })
      : null,
  );
}

/** Records: level, sum and the five best chases, once there is a bounty */
export function wantedRecords(career) {
  const w = W.cleanWanted(career.state.wanted);
  if (!w) return [];
  const lv = W.levelOf(w.total),
    left = W.toNext({ wanted: w });
  return [
    mk('h3', { textContent: 'Wanted ' }, ja('手配度')),
    mk(
      'p',
      { className: 'cm-note' },
      `Wanted level ${lv} of ${W.TOP}. ${yen(w.total)} of bounty from ${w.n} ${w.n === 1 ? 'chase' : 'chases'}` +
        (left ? `, ${yen(left)} more for level ${lv + 1}.` : '.'),
    ),
    mk(
      'ol',
      { className: 'wb-best' },
      ...W.bests({ wanted: w }).map(r =>
        mk(
          'li',
          {},
          mk('b', { textContent: yen(r.b) }),
          mk('span', {
            textContent: `${clock(r.t)} · heat ${r.heat}` + (r.out ? ` · ${r.out} out` : '') + (r.blocks ? ` · ${r.blocks} blocks` : ''),
          }),
        ),
      ),
    ),
  ];
}

/** What a tool does at the level this player has it, for the counter at the bar: [name, line] */
export function toolFacts(state, id) {
  const lv = W.level(state),
    n = W.toolLevel(lv, id),
    t = W.toolOf(state, id),
    next = W.toolNext(lv, id),
    does = id === 'pulse' ? `reaches ${t.range} metres` : id === 'decoy' && t.two ? `two sets for ${t.time} seconds` : `${t.time} seconds`;
  return [
    ['In a free roam chase', `${W.toolName(id, n)}: ${does}`],
    ['Better', next ? `At wanted level ${next}` : 'As good as it gets'],
  ];
}

/**
 * The bar's part: the board of the month as one row that unfolds, with the ladder of levels under it.
 * kit: what js/bar.js has from menu.js. open: whether the row is unfolded, select: unfold it.
 */
export function wantedBoard(kit, open, select) {
  const { h, career, button } = kit,
    state = career.state,
    m = month(),
    rows = W.board(state, m, career.chapter()),
    mine = rows.find(r => r.you),
    lv = W.level(state),
    car = CAR_STATS[state.current]?.name || '';
  return [
    h('h3', { class: 'st-under' }, 'Wanted board ', h('span', { lang: 'ja', text: '手配書' })),
    kit.row(
      'board',
      open,
      select,
      `${W.monthName(m)}: the ten best chases`,
      mine.sum ? `You are no. ${mine.place} with ${yen(mine.sum)}` : 'Your name is not chalked in yet',
      h('span', { class: 'st-done' }, h('small', { text: lv ? `Level ${lv}` : 'Level 0' })),
      () => [
        h('p', {
          class: 'cm-note',
          text: 'Get away from a chase in free roam and its bounty goes on the board. Long chases, high heat, units put out and road blocks passed are worth more. Caught, it is worth nothing.',
        }),
        h(
          'ol',
          { class: 'wb-list' },
          rows.map(r =>
            h(
              'li',
              { class: r.you ? 'wb-you' : '' },
              h('b', { text: String(r.place) }),
              h('span', {}, r.you ? 'You' : r.name, ' ', h('small', { text: r.you ? car : r.car })),
              h('i', { text: r.sum ? yen(r.sum) : 'No chase yet' }),
            ),
          ),
        ),
        h(
          'dl',
          { class: 'cm-facts' },
          h('div', {}, h('dt', {}, 'Wanted level ', h('small', { lang: 'ja', text: '手配度' })), h('dd', { text: `${lv} of ${W.TOP}` })),
          h(
            'div',
            {},
            h('dt', {}, 'Bounty in all ', h('small', { lang: 'ja', text: '懸賞金' })),
            h('dd', { text: yen(state.wanted?.total || 0) }),
          ),
          lv < W.TOP ? h('div', {}, h('dt', { text: `Level ${lv + 1} at` }), h('dd', { text: yen(W.LEVELS[lv]) })) : null,
        ),
        h(
          'ol',
          { class: 'wb-levels' },
          W.PRIZES.map((p, i) =>
            h(
              'li',
              { class: i < lv ? 'wb-got' : '' },
              h('b', { text: String(i + 1) }),
              h('span', { text: p.text }),
              h('i', { text: yen(W.LEVELS[i]) }),
            ),
          ),
        ),
        W.has(state, 'frame')
          ? button(
              `Plate frame: ${W.framed(state) ? 'on' : 'off'}`,
              () => kit.attempt(career.wantedFrame(), `Plate frame ${W.framed(state) ? 'on' : 'off'}`),
              { 'data-k': 'wanted-frame' },
            )
          : null,
      ],
    ),
  ];
}
