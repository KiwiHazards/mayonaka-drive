// Everything the driver without a name says (task 28). Every claim about you is made from the counters of js/shadow.js and
// nothing else: tools/shadow.mjs holds each line against them. Runs in Node.
import { KEYS, habits, DUELS } from './shadow.js';

// what is said of each habit, by which way it leans: the message, and the words after "you" once a duel is over
const SAID = {
  side: [
    { line: 'You pass on the left.', after: 'you pass on the left', did: 'passed on the left' },
    { line: 'You pass on the right.', after: 'you pass on the right', did: 'passed on the right' },
  ],
  brake: [
    { line: 'You brake late for bends.', after: 'you brake late for bends', did: 'braked late' },
    { line: 'You brake early for bends. Very polite.', after: 'you brake early for bends', did: 'braked early' },
  ],
  nitro: [
    { line: 'You spend your nitro in the first half.', after: 'you spend your nitro early', did: 'burned in the first half' },
    { line: 'You keep your nitro for the second half.', after: 'you keep your nitro for later', did: 'burned in the second half' },
  ],
  defend: [
    { line: 'When a car comes up behind, you move across.', after: 'you move across when followed', did: 'moved across' },
    { line: 'When a car comes up behind, you do not move.', after: 'you hold your line when followed', did: 'held your line' },
  ],
};
/** Openers: none of them says anything about you */
export const OPEN = [
  'You do not know me. That is fine.',
  'Same machine. Different road.',
  'I have a new page.',
  'I sharpened the pencil.',
  'Nearly at the end of the book.',
  'Last one. Then you may look.',
];
export const UNSEEN = 'I have not seen enough of you. Drive. I will watch.';
export const MIXED = 'I looked for a pattern. Lately you have not given me one.';

/** "About 8 times in 10, lately." True of the counter to the nearest tenth. Nothing else seen at all, or nearly: said plainly */
export const often = share =>
  share >= 0.995
    ? 'Every time, lately.'
    : share >= 0.95
      ? 'Nearly every time, lately.'
      : `About ${Math.round(share * 10)} times in 10, lately.`;

/** The habits worth speaking of, the strongest first */
export function known(h) {
  return KEYS.filter(k => h[k].strength > 0).sort((a, b) => h[b].strength - h[a].strength || h[b].n - h[a].n);
}
/** The message before duel n (1 to 6), from the counters as they stand */
export function message(state, n) {
  const h = habits(state),
    top = known(h),
    out = [OPEN[n - 1]];
  if (top.length) {
    const a = top[0];
    out.push(`${SAID[a][h[a].dir].line} ${often(h[a].share)}`);
    if (top[1]) out.push(SAID[top[1]][h[top[1]].dir].line);
  } else out.push(KEYS.some(k => h[k].n >= 6) ? MIXED : UNSEEN);
  return out;
}
/** One sentence after a duel. p: the plan they drove with, seen: what tonight showed, { side: [n, n], ... } */
export function learned(p, seen) {
  const top = known(p.h);
  if (!top.length) return 'They had learned nothing they could use: there was no habit of yours to wait for.';
  const a = top[0],
    b = top[1],
    s = SAID[a][p.h[a].dir],
    both = b ? `${s.after} and that ${SAID[b][p.h[b].dir].after}` : s.after,
    mine = seen?.[a] || [0, 0],
    all = mine[0] + mine[1];
  const got = mine[p.h[a].dir],
    tonight = all ? `, and tonight you ${s.did} ${got} ${got === 1 ? 'time' : 'times'} out of ${all}` : '';
  return `They had learned that ${both}${tonight}.`;
}
/** What they say when the last one is yours */
export const LAST = [
  'I count cars for the city, from a footbridge, five nights a week.',
  'White vans, green taxis. Then you, and you, and you.',
  'Take the paint. I have written it down as yours.',
];
export const LOST_LINE = 'Good night. I have written it down.';
export const WON_LINE = 'Noted. I will have to start a new page.';
export const afterDuel = (n, won) => (!won ? LOST_LINE : n >= DUELS ? LAST.join(' ') : WON_LINE);
