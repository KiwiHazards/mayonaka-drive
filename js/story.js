// The Yosame-kai story: who is in it, what they say, the jobs and the order they come in. Pure data and book keeping, no DOM.
// The rules of each job are in jobs.js, the pictures in faces.js, the bar's screens in bar.js.

/** The bar on Sotobori-dori where it all happens. It appears with chapter 2. */
export const BAR = { id: 'bar', kind: 'bar', name: 'Last Chorus', jp: 'ラストコーラス', di: 3, road: 'sotobori', s: 372, chapter: 2 };
/** The paint you get at the end. It is never for sale. */
export const GIFT_PAINT = 8;

export const PEOPLE = {
  michiyo: { name: 'Michiyo Sawa', jp: '沢美智代', role: 'Owner, Last Chorus' },
  kuzumi: { name: 'Seiichiro Kuzumi', jp: '久住誠一郎', role: 'Head of the Yosame-kai' },
  hatano: { name: 'Reiji Hatano', jp: '波多野礼二', role: 'His right hand' },
  kei: { name: 'Kei Hayami', jp: '速水圭', role: 'His driver' },
  shota: { name: 'Shota Minegishi', jp: '峰岸翔太', role: 'The youngest' },
};

// ---------------------------------------------------------------- scenes: [who, what they say]
export const SCENES = {
  counter: {
    title: 'The end stool',
    lines: [
      ['michiyo', 'You are the one with the loud car. Mari says you keep good time.'],
      ['michiyo', 'I owe a quiet man some money tonight. Three friends are lending it to me, and none of them can leave the till.'],
      ['michiyo', 'Three envelopes, before the last set. I will hold your stool.'],
    ],
  },
  quietman: {
    title: 'The quiet man',
    lines: [
      ['kuzumi', 'Kuzumi. The Yosame-kai is my house. You carried that money as if it were yours to lose.'],
      ['kuzumi', 'I have a letter for an old friend by the harbour. Someone at home reads my post, so it goes by hand.'],
      ['michiyo', 'If a black sedan comes close, do not stop. Not even to be polite.'],
    ],
  },
  tower: {
    title: 'The practical side',
    lines: [
      ['hatano', 'Hatano. I look after the practical side. The old man looks after his records.'],
      ['hatano', 'By spring this block will be an office tower. Be sensible, and one of the parking spaces is yours.'],
      ['kei', 'He meets someone every night at this hour, and it is not the boss. He would know my headlamps anywhere.'],
      ['kei', 'He does not know yours. Not too close.'],
    ],
  },
  choice: {
    title: 'Two umbrellas',
    lines: [
      ['michiyo', 'A land agent. So Hatano has sold our street, and nobody told the boss.'],
      ['kuzumi', 'Now somebody has. Drive for me until my house is clean, and this street stays as it is. So does the rent.'],
      ['michiyo', 'Or we stop paying. All of us, on the same night. I would need somebody quick.'],
    ],
    choose: [
      { side: 'house', who: 'kuzumi', label: 'Drive for Kuzumi', note: 'Clean up the house from the inside.' },
      { side: 'street', who: 'michiyo', label: 'Stand with Michiyo', note: 'Nobody on this street pays again.' },
    ],
  },
  // ---- with Kuzumi
  longcar: {
    title: 'The long car',
    lines: [
      ['kuzumi', 'I will tell the harbour families myself that nothing is for sale. Hatano would rather I sat in traffic.'],
      ['kei', 'His sedans will try to stop me on the way. I drive the long car. You keep them off it.'],
    ],
  },
  ledger: {
    title: 'The youngest',
    lines: [
      ['kei', 'Shota has run. He is twenty, he is frightened, and he has Hatano’s ledger under the seat.'],
      ['kuzumi', 'Reach him before Hatano does. Lean on the car, not on the boy.'],
      ['shota', 'Leave me alone! I only wrote down the numbers he told me to!'],
    ],
  },
  nineyears: {
    title: 'Nine years',
    lines: [
      ['kuzumi', 'The ledger was sad reading. Hatano leaves in the morning, for a small town with an excellent fish market.'],
      ['kei', 'Nine years I have driven at the speed of a man listening to a ballad. Before that I raced.'],
      ['kei', 'One run across the city, you and me. I want to know what is left.'],
    ],
  },
  houseend: {
    title: 'Night rain',
    lines: [
      ['kei', 'So. Enough is left to start again. I have sent for my racing licence.'],
      ['kuzumi', 'Then I need a driver. No, do not say it. I know what you would say.'],
      ['kuzumi', 'I had a colour mixed for you instead. It is black until the lamps find it.'],
      ['michiyo', 'And the rent has gone down. He says there was a mistake in the sums.'],
    ],
  },
  // ---- with Michiyo
  signing: {
    title: 'Three names',
    lines: [
      ['michiyo', 'If three owners sign, nobody can sell the street. They are all over the centre tonight.'],
      ['kei', 'I was never here. He has sent sedans. They are fast in a straight line and heavy in the corners.'],
    ],
  },
  window: {
    title: 'The night window',
    lines: [
      ['michiyo', 'Everybody has signed. The ward office opens its night window for one hour.'],
      ['michiyo', 'I will walk the papers over myself. The sedans should be looking at something else.'],
      ['michiyo', 'I thought of you.'],
    ],
  },
  oldway: {
    title: 'The old way',
    lines: [
      ['kuzumi', 'So my street has learned to write. Hatano has left town. He does not like being laughed at.'],
      ['kuzumi', 'One thing remains, and it is old-fashioned. My driver against yours, across the city.'],
      ['kei', 'Finish first, and our cars never stop here again. I will not be kind about it.'],
    ],
  },
  streetend: {
    title: 'Same as everyone',
    lines: [
      ['kuzumi', 'I came by taxi, alone. What do I owe you for the coffee?'],
      ['michiyo', 'Same as everyone.'],
      ['kuzumi', 'I like the sound of that. The paint was mixed for Kei’s car. She says it should be yours.'],
      ['michiyo', 'Sit down, both of you. Nobody talks during the bass solo.'],
    ],
  },
};

// ---------------------------------------------------------------- jobs
const at = (name, jp, road, s) => ({ name, jp, road, s });
const job = (id, kind, chapter, name, jp, from, goal, note, cash, fans, more) => ({
  id,
  type: 'job',
  kind,
  chapter,
  name,
  jp,
  di: 3,
  road: from[0],
  s: from[1],
  goal,
  note,
  blurb: note,
  cls: null,
  rivals: [],
  traffic: 0.35,
  rain: false,
  reward: { cash, fans },
  ...more,
});
export const JOBS = [
  job(
    'band',
    'collect',
    2,
    'Three envelopes',
    '封筒三つ',
    ['sotobori', 330],
    'Collect all three envelopes before the last set',
    'Stop at each light. Any order, any road.',
    900000,
    700,
    {
      stops: [
        at('Flower shop', '花屋', 'chuo', 400),
        at('Record shop', 'レコード店', 'yasukuni', 800),
        at('Noodle stand', '立ち食いそば', 'hibiya', 640),
      ],
      after: ['michiyo', 'You even kept the corners straight. The quiet man will like that.'],
    },
  ),
  job(
    'letter',
    'carry',
    2,
    'By hand',
    '手渡し',
    ['showa', 330],
    'Take the letter to the harbour without being stopped',
    'If a sedan holds you still, the letter is gone. Corners shake them off.',
    1100000,
    850,
    {
      to: at('The old pier', '旧桟橋', 'bay', 900),
      chasers: 2,
      after: ['kuzumi', 'He wrote back one word. It was the right one.'],
    },
  ),
  job(
    'tail',
    'tail',
    3,
    'Two lamps back',
    '尾行',
    ['kuramae', 60],
    'Follow Hatano to his meeting without being noticed',
    'Close enough to see him, far enough to be nobody.',
    1700000,
    1200,
    {
      by: [
        { road: 'chuo', s: 373 },
        { road: 'harumi', s: 373 },
      ],
      dest: at('Toranomon', '虎ノ門', 'sotobori', 60),
      after: ['kei', 'A land agent, at this hour. Come back to the bar.'],
    },
  ),
  // ---- with Kuzumi
  job(
    'escort',
    'escort',
    3,
    'Room for the long car',
    '護衛',
    ['chuo', 90],
    'Bring the limousine to the harbour',
    'The sedans want to stop it. Get in their way, or push them out of it.',
    1900000,
    1400,
    {
      side: 'house',
      dest: at('Harbour hall', '港会館', 'bay', 1000),
      chasers: 2,
      after: ['kuzumi', 'I slept through most of it. That is a compliment.'],
    },
  ),
  job(
    'runaway',
    'stop',
    4,
    'The boy with the ledger',
    '帳簿の若者',
    ['yasukuni', 520],
    'Make Shota pull over',
    'Lean on his car. Every good push slows him down.',
    3000000,
    2100,
    { side: 'house', after: ['shota', 'I was going to stop. In a minute. Thank you.'] },
  ),
  job(
    'nine',
    'duel',
    4,
    'Nine years slow',
    '九年ぶり',
    ['showa', 60],
    'Reach the old pier before Kei',
    'Any road you like. She knows them all.',
    5200000,
    3600,
    {
      side: 'house',
      to: at('The old pier', '旧桟橋', 'bay', 900),
      ace: true,
      after: ['kei', 'That was the shortest nine years of my life.'],
    },
  ),
  // ---- with Michiyo
  job(
    'names',
    'collect',
    3,
    'Three signatures',
    '三つの署名',
    ['sotobori', 330],
    'Get all three signatures without being stopped',
    'Hatano’s sedans are out. Keep moving, and stop only at the lights.',
    1900000,
    1400,
    {
      side: 'street',
      stops: [
        at('Bookshop', '古本屋', 'yasukuni', 600),
        at('Radio parts', 'ラジオ部品', 'showa', 640),
        at('Eel restaurant', 'うなぎ屋', 'harumi', 180),
      ],
      chasers: 2,
      after: ['michiyo', 'Three names. He cannot sell a street that says no.'],
    },
  ),
  job(
    'decoy',
    'decoy',
    4,
    'Something to look at',
    '囮',
    ['harumi', 60],
    'Keep the sedans busy for a minute',
    'Stay close enough to be interesting, and never let them hold you.',
    3000000,
    2100,
    { side: 'street', chasers: 3, hold: 60, after: ['michiyo', 'Stamped, dated and filed. They never looked my way.'] },
  ),
  job(
    'oldrules',
    'duel',
    4,
    'Old rules',
    '昔ながらの勝負',
    ['hakusan', 60],
    'Reach the hill at Roppongi before Kei',
    'Any road you like. She knows them all.',
    5200000,
    3600,
    {
      side: 'street',
      to: at('Roppongi hill', '六本木の坂', 'roppongi', 900),
      ace: true,
      after: ['kei', 'A promise is a promise. Drive well.'],
    },
  ),
];
const JOB = Object.fromEntries(JOBS.map(j => [j.id, j]));
export const jobById = id => (Object.hasOwn(JOB, id) ? JOB[id] : undefined);

// ---------------------------------------------------------------- the order of things: a scene, then a job, and so on. A scene waits for the chapter of the job it leads to.
const START = ['counter', 'band', 'quietman', 'letter', 'tower', 'tail', 'choice'],
  ROADS = {
    house: ['longcar', 'escort', 'ledger', 'runaway', 'nineyears', 'nine', 'houseend'],
    street: ['signing', 'names', 'window', 'decoy', 'oldway', 'oldrules', 'streetend'],
  };
const beat = x => (SCENES[x] ? { scene: x } : { job: x });
export const chain = side => [...START, ...(ROADS[side] || [])].map(beat);
export const SIDES = Object.keys(ROADS);

const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
/** What the save holds: how many beats are behind you, the side you took, and the best time of each job.
 *  Anything a save claims that cannot have happened is dropped. */
export function cleanStory(saved, chapter) {
  const d = obj(saved),
    side = SIDES.includes(d.side) ? d.side : null,
    steps = chain(side),
    want = Number.isFinite(+d.step) ? Math.max(0, Math.floor(+d.step)) : 0,
    out = { step: 0, side: null, best: {} };
  while (out.step < Math.min(want, steps.length)) {
    if (needs(steps, out.step) > chapter) break;
    out.step++;
  }
  if (side && out.step >= START.length) out.side = side;
  else out.step = Math.min(out.step, START.length - 1); // the choice has not been made
  for (const b of steps.slice(0, out.step)) {
    const t = +obj(d.best)[b.job];
    if (b.job) out.best[b.job] = Number.isFinite(t) && t > 0 ? t : 0;
  }
  return out;
}
/** The chapter a beat waits for */
function needs(steps, i) {
  for (let k = i; k < steps.length; k++) if (steps[k].job) return JOB[steps[k].job].chapter;
  return steps.length && i ? JOB[steps.slice(0, i).findLast(b => b.job).job].chapter : 2;
}
/** Where the story stands: {scene | job, wait: chapter or 0, done}. */
export function next(story, chapter) {
  const steps = chain(story.side),
    b = steps[story.step];
  if (!b) return { done: true, wait: 0 };
  const n = needs(steps, story.step);
  return { ...b, wait: n > chapter ? n : 0, done: false };
}
/** Jobs done so far, in order */
export const played = story =>
  chain(story.side)
    .slice(0, story.step)
    .filter(b => b.job)
    .map(b => JOB[b.job]);
