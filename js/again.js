// Another night: the story once more (new game plus). Pure data and rules (Node too), see js/rise.js for what is asked of it.
// Nothing is ever taken out of the save for it. state.done, state.story, cars, parts, finds, tools, stamps, licences and the rest stay
// where they are and go on counting; what is new is a second book beside them, only while there is one:
//   state.rise.again = { n: how often the story was begun again,
//                        done: {event: medal} of this night, for the events of the story alone (isStory),
//                        story: the bar's story of this night, as state.story,
//                        end: the last of these nights whose ending was watched,
//                        jobs: {job: best time} of the bar's other side, once both have been driven }
// Who asks: career.now(id), career.storyChapter(), career.story, and addRival in js/campaign.js for `edge`. With n = 0 each of them
// answers exactly what it did before there was any of this.
import { EVENTS, eventById } from './career.js'; // used inside functions only: career.js reads this file first
import { SCENES, chain, cleanStory, SIDES } from './story.js';

const isObj = v => v && typeof v === 'object' && !Array.isArray(v),
  MEDALS = ['bronze', 'silver', 'gold'],
  TOP = 4, // the night from which it gets no harder
  EDGE = 0.014, // a night: how much nearer the limit they drive, and how much more car they have
  PAY = 0.25; // a night: more money and fans for the story
export const MOST = 99; // nights that are counted

/** The words for each night. The first is the story as it was */
export const NIGHTS = [
  { name: 'First night', jp: '一夜目' },
  { name: 'Second night', jp: '二夜目' },
  { name: 'Third night', jp: '三夜目' },
  { name: 'Fourth night', jp: '四夜目' },
  { name: 'Fifth night', jp: '五夜目' },
];
export const nightName = n => NIGHTS[n] || { name: `Night ${n + 1}`, jp: `${n + 1}夜目` };

/** Events that are begun again: the five chapters. Side packs, seasons, far places, one car's own events and what gives a car or a paint stay won */
export const isStory = e => !!e && !e.late && !e.season && !e.least && !e.only && !e.myth && eventById(e.id) === e;
export const storyEvents = () => EVENTS.filter(isStory);

const book = state => state.rise?.again;
/** How often the story has been begun again: 0 the first time */
export const round = state => book(state)?.n || 0;
/** What an event has come to this night: {medal, best} or undefined. The best is the best there ever was */
export function now(state, id) {
  const a = book(state),
    ever = state.done[id];
  if (!a?.n || !isStory(eventById(id))) return ever;
  const medal = a.done[id];
  return medal ? { medal, best: ever?.best || 0 } : undefined;
}
const chapterFrom = has => {
  let n = 1;
  for (const e of EVENTS) if (e.boss && has(e.id)) n = Math.max(n, Math.min(5, e.chapter + 1));
  return n;
};
/** The chapter the story is in, or null in the first night (js/career.js counts that one itself) */
export const chapter = state => (round(state) ? chapterFrom(id => Object.hasOwn(book(state).done, id)) : null);
export const story = state => (round(state) ? book(state).story : state.story);

/** Nights driven to their end, the first left out: what the prizes are for */
export const finished = state => {
  const a = book(state);
  return a?.n ? a.n - 1 + (a.done.final ? 1 : 0) : 0;
};
/** Moonrise is won in the night that is on: another can begin */
export const canBegin = state => !!now(state, 'final') && round(state) < MOST;

/** The story from the top. The one place where a night begins. Nothing outside state.rise.again is touched */
export function begin(state) {
  if (!canBegin(state)) return false;
  const a = ((state.rise ||= {}).again ||= { n: 0, done: {}, story: null });
  keepJobs(state);
  a.n++;
  a.done = {};
  a.story = cleanStory(null, 1);
  return true;
}
/** An event of the story has been driven to a medal: into this night's book. Its medal here only ever gets better */
export function note(state, id, medal) {
  const a = book(state);
  if (!a?.n || !isStory(eventById(id)) || !MEDALS.includes(medal)) return;
  if (!(MEDALS.indexOf(a.done[id]) >= MEDALS.indexOf(medal))) a.done[id] = medal;
}
/** Best times of the bar's jobs that state.story has no room for, because the other side was taken there */
function keepJobs(state) {
  const a = book(state);
  if (!a?.story) return;
  for (const [id, t] of Object.entries(a.story.best)) {
    if (Object.hasOwn(state.story.best, id)) {
      if (t && (!state.story.best[id] || t < state.story.best[id])) state.story.best[id] = t;
    } else if (!a.jobs?.[id] || t < a.jobs[id]) if (t) (a.jobs ||= {})[id] = t;
  }
}
/** Best time of a job over all nights, or 0 */
export const jobBest = (state, id) =>
  [story(state).best[id], state.story.best[id], book(state)?.jobs?.[id]].filter(t => t > 0).reduce((a, b) => Math.min(a, b), Infinity) %
    Infinity || 0;
/** The bar's story has moved on: whoever had not heard it to its end in an earlier night has the further one now, and its paint and level with it */
export function heard(state) {
  const a = book(state);
  if (!a?.n) return;
  keepJobs(state);
  const s = a.story,
    old = state.story;
  if (s.step <= old.step) return;
  const lost = Object.entries(old.best).filter(([id]) => !Object.hasOwn(s.best, id));
  for (const [id, t] of lost) if (t && !(a.jobs?.[id] <= t)) (a.jobs ||= {})[id] = t;
  const best = {};
  for (const id in s.best)
    best[id] = Object.hasOwn(old.best, id) && old.best[id] ? Math.min(old.best[id], s.best[id] || Infinity) : s.best[id];
  state.story = { step: s.step, side: s.side, best };
}

/** How much stronger the story's rivals are: 0 in the first night and in everything outside the story */
export const edge = (state, ev) => (round(state) && isStory(ev) ? EDGE * Math.min(TOP, round(state)) : 0);
/** What the story pays, times this. Jobs of the bar have a `kind` and count as the story */
export const worth = (state, e) => (round(state) && (e?.type === 'job' || isStory(e)) ? 1 + PAY * Math.min(TOP, round(state)) : 1);

// ---------------------------------------------------------------- what they remember
/** What each boss gives you when you beat them again, and what it does. A little more for each night, up to the third */
export const GIFTS = [
  {
    who: 'gen',
    ev: 'boss1',
    name: 'Meter flag',
    jp: '空車の札',
    text: 'The little flag that says vacant. Fares look for it.',
    perk: { cash: 0.02 },
  },
  {
    who: 'kaoru',
    ev: 'boss2',
    name: 'Bar spoon',
    jp: '銀の匙',
    text: 'Long, silver and steady. So is the talk about you.',
    perk: { fans: 0.03 },
  },
  {
    who: 'emi',
    ev: 'boss3',
    name: 'Curve ruler',
    jp: '雲形定規',
    text: 'She drew the expressway with it. Try it on a slide.',
    perk: { points: 0.03 },
  },
  {
    who: 'tetsuya',
    ev: 'boss4',
    name: 'Tunnel key',
    jp: 'トンネルの鍵',
    text: 'It opens the door behind the fans. The air moves with you.',
    perk: { draft: 0.05 },
  },
  { who: 'sayo', ev: 'final', name: 'Moon charm', jp: '月のお守り', text: 'From her mirror. For the last stretch.', perk: { nitro: 0.04 } },
];
/** How often each boss was beaten again, in the order of GIFTS */
export const gifts = state => {
  const a = book(state);
  return GIFTS.map(g => (a?.n ? a.n - 1 + (a.done[g.ev] ? 1 : 0) : 0));
};
export function perks(state) {
  if (!round(state)) return null;
  const out = {};
  gifts(state).forEach((k, i) => {
    for (const [id, v] of Object.entries(GIFTS[i].perk)) if (k) out[id] = (out[id] || 0) + v * Math.min(3, k);
  });
  return out;
}
export const PAINT = 17;
export const paints = state => (finished(state) ? [PAINT] : []);

/** Before and after a duel with somebody who has lost to you before. By night: the second, the third, and all that follow */
const SAYS = {
  gen: [
    [
      'You again, boss. I took the long way here and thought about that last corner the whole time.',
      'Same fare, same place. I should have charged you double.',
    ],
    [
      'I had the clutch done for this. My daughter paid. Do not tell her how it went.',
      'Third time. I am putting your picture on the dashboard.',
    ],
    ['Get in line, boss. I have been here since midnight.', 'You know, I drive better since I met you. It costs me every time.'],
  ],
  kaoru: [
    [
      'I remember how you took the second bend. So this time I am already there.',
      'You changed your line. Nobody told me you could do that.',
    ],
    ['I closed early. The regulars came to watch. Try to look nervous.', 'They paid for their own drinks tonight. That is your doing.'],
    ['The usual?', 'The usual.'],
  ],
  emi: [
    [
      'I went back to the drawing board. There is a curve in here with your name on it.',
      'I drew it for you, and you drove straight past the idea.',
    ],
    ['I have your last run on tracing paper. It is not as tidy as you think.', 'Now I need new paper.'],
    ['Do not follow my line. I have hidden a better one.', 'You found it. You always look at the floor first.'],
  ],
  tetsuya: [
    [
      'I have repaired this road twice since you were here. I know what it will do. Do you?',
      'No marks on it. I looked. Well driven, both times.',
    ],
    ['My crew has money on this. I will not say on whom.', 'They bet on you. I am surrounded by honest men.'],
    ['The lamps are all new. No more excuses, for either of us.', 'Then it was only ever the driver. Good to know.'],
  ],
  sayo: [
    ['You came back up. I was hoping, and I was practising.', 'The moon is the same one. We are not. Thank you for that.'],
    ['I know every sound your car makes. I heard you leave the city.', 'I had you at the bridge. For one breath I really had you.'],
    ['Again?', 'Again, then. Some other night.'],
  ],
};
const line = (state, who, i) => {
  const n = round(state);
  return n && SAYS[who] ? SAYS[who][Math.min(n, 3) - 1][i] : null;
};
/** What a boss says on the card (0) and after losing (1), or null for their old words */
export const said = (state, e, i) => (e.boss && round(state) ? line(state, e.rivals[0], i) : null);
/** On the card of a boss duel, in place of the old words */
const BLURB = {
  boss1: 'He has had time to think about it, and there is a new clutch in the taxi.',
  boss2: 'The shutters are down early. She has been practising after closing.',
  boss3: 'Same expressway, other lines. She has drawn it again since you won.',
  boss4: 'He has swept the road for you. He has also learned it by heart.',
  final: 'The same road, the same hour. She is waiting where you left her, and she is faster.',
};
export const blurb = (state, e) => (round(state) && isStory(e) ? BLURB[e.id] : null) || e.blurb;

/** At the bar the story is played again like a song: one line first, from whoever has heard it before */
const OPEN = {
  counter: ['michiyo', 'Your stool is still warm. Same tune tonight, second set. Play it your own way.'],
  quietman: ['kuzumi', 'We have met. I like people who listen to the same record twice.'],
  tower: ['hatano', 'You have a familiar face. I do not trust those.'],
  choice: ['michiyo', 'Here we are again, on the corner with two umbrellas. You may take the other one, you know.'],
  longcar: ['kei', 'I had the long car waxed. He says it slips through the air better. He is seventy.'],
  ledger: ['kei', 'I know. I also thought that he had learned.'],
  nineyears: ['kei', 'Ten years, by now. I stopped counting out loud.'],
  houseend: ['michiyo', 'I like this part. I always pretend that I have something in my eye.'],
  signing: ['michiyo', 'Paper gets lost in this city. So we do it again, properly.'],
  window: ['michiyo', 'The clerk remembers you. She has put out a second cup.'],
  oldway: ['kuzumi', 'An old way is a thing one does more than once.'],
  streetend: ['michiyo', 'Last verse. Everybody knows the words, so nobody has to sing.'],
};
/** A scene as it is shown: in a later night with a line in front */
export const scene = (state, id) => {
  const S = SCENES[id];
  return S && round(state) && OPEN[id] ? { ...S, lines: [OPEN[id], ...S.lines] } : S;
};
export const OPENERS = OPEN; // for tools/again.mjs
/** What Michiyo says at the counter in a later night, by mood, or null */
const HELLO = {
  wait: 'Early again. The story is not ready, but the coffee is.',
  job: 'There you are. Somebody has asked for you, and I said the good stool is taken.',
  done: 'We have run out of story. Stay for the music.',
};
export const hello = (state, mood) => (round(state) ? HELLO[mood] : null);
/** In the ending of a later night, in place of the first one's words */
const PARTING = {
  sayo: 'Twice now I have watched the lamps go out with you. I am starting to like mornings.',
  gen: 'I could set my meter by you, boss. Same bridge, same sun.',
  kaoru: 'I poured one for you and one for the road. The road finished first.',
  emi: 'I have stopped drawing it. It is better when you do not know.',
  tetsuya: 'Not one cone out of place. See you when it rains.',
};
export const parting = (state, id) => (round(state) ? PARTING[id] : null);

/** The ending of the night that is on has not been watched yet */
export const dawnDue = state => finished(state) === round(state) && round(state) > (book(state)?.end || 0);
export function watched(state) {
  if (dawnDue(state)) book(state).end = round(state);
}
/** For the save windows and the start screen: '3', or '3, second night' */
export const where = (state, chapter) => chapter + (round(state) ? `, ${nightName(round(state)).name.toLowerCase()}` : '');

/** What there is to say in the results once Moonrise is won in a later night */
export function closing(state) {
  const n = round(state);
  if (!n) return [];
  const { name } = nightName(n);
  return [
    { kind: 'title', id: 'night', name: `${name} driven to its end` },
    ...(finished(state) === 1 ? [{ kind: 'paint', id: 'again', name: 'The paint of another night, in the garage' }] : []),
  ];
}

/** From a save, or null while the story has not been begun again. Keeps everything it wrote itself */
export function clean(raw, state) {
  if (!isObj(raw)) return null;
  const n = Number.isInteger(raw.n) && raw.n > 0 ? Math.min(MOST, raw.n) : 0;
  if (!n) return null;
  const done = {};
  for (const [id, medal] of Object.entries(isObj(raw.done) ? raw.done : {}))
    if (typeof medal === 'string' && MEDALS.includes(medal) && isStory(eventById(id))) {
      done[id] = medal;
      // whatever became of the first book, a medal of this night was won: nothing may be less for it
      if (state && !state.done[id]) state.done[id] = { medal, best: 0 };
    }
  if (state && !state.done.final) state.done.final = { medal: 'bronze', best: 0 }; // nobody gets here without it
  const out = {
      n,
      done,
      story: cleanStory(
        raw.story,
        chapterFrom(id => Object.hasOwn(done, id)),
      ),
    },
    known = new Set(SIDES.flatMap(chain).map(b => b.job)),
    jobs = Object.entries(isObj(raw.jobs) ? raw.jobs : {}).filter(([id, t]) => known.has(id) && Number.isFinite(t) && t > 0);
  if (Number.isInteger(raw.end) && raw.end > 0) out.end = Math.min(raw.end, n);
  if (jobs.length) out.jobs = Object.fromEntries(jobs);
  return out;
}
