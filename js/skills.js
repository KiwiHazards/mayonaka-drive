// Driver level and skills (技), pure data and rules (Node too: tools/skills.mjs). Everything you do on the road brings driver points, points
// bring levels 1 to 40, and a level brings a skill point: 48 in all for six trees that would take 114, so it is always a choice. All of them can be
// taken back for nothing. What a skill does is an effect of js/perks.js; the hooks in the game ask `camp.perk` and `career.perk`.
// The balance: `FIRST` and `GROW` (how long a level takes), `XP` (what brings how much), `TREES` (what each skill gives and costs).
// Saved as state.rise.skills = { xp, got: [ids in the order of NODES] }, only once there is something in it.
export const TOP = 40;
const FIRST = 100, // driver points from level n to n + 1: FIRST + GROW * n^POWER
  GROW = 34,
  POWER = 1.4,
  MOST = 1e7;

// ---------------------------------------------------------------- levels
const NEED = Array.from({ length: TOP }, (_, n) => (n ? Math.round((FIRST + GROW * n ** POWER) / 10) * 10 : 0)),
  FROM = NEED.map((_, i) => NEED.slice(0, i + 1).reduce((a, b) => a + b, 0)); // FROM[n - 1]: the points level n begins at
export const from = lv => FROM[Math.max(1, Math.min(TOP, lv)) - 1];
export const levelOf = xp => {
  let lv = 1;
  while (lv < TOP && xp >= FROM[lv]) lv++;
  return lv;
};
/** Skill points a level has brought: one each, and one more every fifth */
export const points = lv => lv + Math.floor(lv / 5);
/** What the step to this level brings */
export const gain = lv => points(lv) - points(lv - 1);

// ---------------------------------------------------------------- the trees
// A tree: a first skill, then two ways of five each, one after another. [name, Japanese, what it gives]
const COST = [1, 1, 1, 2, 2, 3]; // by row, the first skill is row 0
const T = (id, name, jp, line, root, ways) => ({ id, name, jp, line, root, ways });
export const TREES = [
  // dealing blows and driving through. How long a hurt car lasts is Kintsugi's (js/kintsugi.js): nothing of that here
  T(
    'impact',
    'Impact',
    '撃',
    'Hit harder, or go right through',
    ['Lean in', '当たり負けなし', { ram: 0.06 }],
    [
      {
        name: 'Bruiser',
        jp: '攻め',
        list: [
          ['Shoulder', '体当たり', { ram: 0.1 }],
          ['Spare parts', '部品取り', { mend: 0.05 }],
          ['Heavy hand', '剛腕', { ram: 0.12 }],
          ['Scrapyard', '解体屋', { mend: 0.07 }],
          ['Wrecking ball', '鉄球', { ram: 0.15, mend: 0.06 }],
        ],
      },
      {
        name: 'Breakthrough',
        jp: '突破',
        list: [
          ['Bull bar', 'グリルガード', { ram: 0.06, hurt: -0.03 }],
          ['Full steam', '全速', { nitro: 0.05 }],
          ['Keep rolling', '止まらない', { forgive: 1 }],
          ['Head down', '突っ込む', { hurt: -0.05 }],
          ['Avalanche', '雪崩', { points: 0.08, hurt: -0.07 }],
        ],
      },
    ],
  ),
  T(
    'drift',
    'Drift',
    '滑',
    'For show, or for speed',
    ['Warm tyres', '熱いタイヤ', { chain: 0.08 }],
    [
      {
        name: 'Style',
        jp: '魅せる',
        list: [
          ['Long note', '余韻', { chain: 0.1 }],
          ['Crowd pleaser', '人気者', { fans: 0.08 }],
          ['Flourish', '見せ場', { points: 0.08 }],
          ['Encore', 'アンコール', { fans: 0.1 }],
          ['Showtime', '千両役者', { points: 0.15, chain: 0.15 }],
        ],
      },
      {
        name: 'Speed',
        jp: '速さ',
        list: [
          ['Smoke to fire', '煙を力に', { slidenos: 0.25 }],
          ['Straighten up', '立ち上がり', { exit: 0.06 }],
          ['Long burn', '長い煙', { slidenos: 0.3 }],
          ['Hard exit', '押し出し', { exit: 0.07 }],
          ['Bullet', '弾丸', { exit: 0.09, slidenos: 0.2 }],
        ],
      },
    ],
  ),
  T(
    'police',
    'Police',
    '逃',
    'Vanish, or make the front page',
    ['Eyes open', '用心', { sight: -0.05 }],
    [
      {
        name: 'Ghost',
        jp: '影',
        list: [
          ['Side streets', '裏道', { hide: -0.08 }],
          ['Soft steps', '忍び足', { sight: -0.07 }],
          ['Cold trail', '足跡なし', { hide: -0.1 }],
          ['Dark night', '闇夜', { sight: -0.08 }],
          ['Ghost', '幽霊', { hide: -0.12, sight: -0.06 }],
        ],
      },
      {
        name: 'Outlaw',
        jp: '無法',
        list: [
          ['Quick hands', '早業', { tool: -0.07 }],
          ['Talk of the town', '噂の的', { bounty: 0.1 }],
          ['Spare battery', '予備電源', { tool: -0.08 }],
          ['Front page', '一面記事', { bounty: 0.12 }],
          ['Public enemy', 'お尋ね者', { tool: -0.1, bounty: 0.15 }],
        ],
      },
    ],
  ),
  T(
    'racer',
    'Street racer',
    '走',
    'Behind them, or between them',
    ['Read the wind', '風を読む', { draft: 0.05 }],
    [
      {
        name: 'Slipstream',
        jp: '風',
        list: [
          ['On their tail', 'ぴったり', { draft: 0.07 }],
          ['Extra bottle', '予備の瓶', { nitro: 0.04 }],
          ['In the wake', '引き波', { draft: 0.08 }],
          ['Read the road', '道を読む', { xp: 0.08 }],
          ['Tailwind', '追い風', { draft: 0.12, nitro: 0.04 }],
        ],
      },
      {
        name: 'Nerve',
        jp: '度胸',
        list: [
          ['Paper thin', '紙一重', { nearnos: 0.2 }],
          ['Full tank', '満タン', { nitro: 0.04 }],
          ['Calm hands', '平常心', { nearnos: 0.25 }],
          ['High pressure', '高圧', { nitro: 0.05 }],
          ['No fear', '怖いもの知らず', { nearnos: 0.35, nitro: 0.05 }],
        ],
      },
    ],
  ),
  T(
    'garage',
    'Garage',
    '匠',
    'Good hands, or a good nose',
    ['Own toolbox', '道具箱', { repair: -0.06 }],
    [
      {
        name: 'Mechanic',
        jp: '職人',
        list: [
          ['Good ears', '耳で診る', { repair: -0.08 }],
          ['Fast jacks', '手際', { bay: 0.12 }],
          ['Friends in parts', '顔なじみ', { repair: -0.09 }],
          ['Full service', '総点検', { bay: 0.13 }],
          ['Master', '親方', { repair: -0.12, bay: 0.1 }],
        ],
      },
      {
        name: 'Dealer',
        jp: '商い',
        list: [
          ['Good word', '口利き', { resale: 0.07 }],
          ['Sharp ears', '地獄耳', { rumour: 0.15 }],
          ['Side money', '小遣い', { cash: 0.06 }],
          ['Known face', '顔が利く', { xp: 0.1 }],
          ['Night market', '夜の市', { cash: 0.09, rumour: 0.15 }],
        ],
      },
    ],
  ),
  // what a knock costs (js/clean.js), and room for mistakes in chains and dares
  T(
    'clean',
    'Clean',
    '清',
    'Keep the paint, or keep it going',
    ['Light touch', '軽いタッチ', { brush: 0.1 }],
    [
      {
        name: 'Smooth',
        jp: '丁寧',
        list: [
          ['Soft hands', '柔らかい手', { slip: -0.15 }],
          ['Rub along', 'かすり傷', { brush: 0.15 }],
          ['Shake it off', '気にしない', { slip: -0.2 }],
          ['Second chance', 'もう一度', { spare: 1 }],
          ['Not a mark', '無傷', { brush: 0.25, slip: -0.25 }],
        ],
      },
      {
        name: 'Unbroken',
        jp: '続行',
        list: [
          ['Take a breath', '一息', { chain: 0.1 }],
          ['Up for it', '受けて立つ', { dare: 0.15 }],
          ['Hold together', '持ちこたえる', { forgive: 1 }],
          ['Cool head', '冷静', { dare: 0.2 }],
          ['Endless night', '終わらない夜', { forgive: 1, chain: 0.15 }],
        ],
      },
    ],
  ),
];
/** Every skill in one list: { id: 'impact-a3', tree, way: 0, 1 or -1, row: 0 to 5, name, jp, give, cost, needs: id of the one before } */
export const NODES = TREES.flatMap(t => [
  { id: t.id, tree: t.id, way: -1, row: 0, name: t.root[0], jp: t.root[1], give: t.root[2], cost: COST[0], needs: null },
  ...t.ways.flatMap((w, k) =>
    w.list.map(([name, jp, give], i) => ({
      id: `${t.id}-${'ab'[k]}${i + 1}`,
      tree: t.id,
      way: k,
      row: i + 1,
      name,
      jp,
      give,
      cost: COST[i + 1],
      needs: i ? `${t.id}-${'ab'[k]}${i}` : t.id,
    })),
  ),
]);
export const NODE = Object.fromEntries(NODES.map(n => [n.id, n]));
export const ALL = NODES.reduce((a, n) => a + n.cost, 0);

// ---------------------------------------------------------------- the save
const mine = state => state.rise?.skills;
const whole = (v, most) => (Number.isFinite(+v) ? Math.min(most, Math.max(0, Math.floor(+v))) : 0);
export const spent = got => got.reduce((a, id) => a + NODE[id].cost, 0);
/** The points at which this many skill points are there: a rewind never takes more than that (js/skills-ui.js `keep`) */
export function least(got) {
  const n = spent(got);
  let lv = 1;
  while (lv < TOP && points(lv) < n) lv++;
  return from(lv);
}
export function clean(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const xp = whole(raw.xp, MOST),
    had = new Set(Array.isArray(raw.got) ? raw.got : []),
    most = points(levelOf(xp)),
    got = [];
  let used = 0;
  for (const n of NODES)
    if (had.has(n.id) && (!n.needs || got.includes(n.needs)) && used + n.cost <= most) {
      got.push(n.id);
      used += n.cost;
    }
  return xp || got.length ? { xp, got } : null;
}
export const xpOf = state => mine(state)?.xp ?? seed(state);
/** Driver level, from 1 */
export const level = state => levelOf(xpOf(state));
export const got = state => mine(state)?.got || [];
export const has = (state, id) => got(state).includes(id);
/** Skill points still to spend */
export const left = state => points(level(state)) - spent(got(state));
/** 0 to 1 on the way to the next level */
export function share(state) {
  const xp = xpOf(state),
    lv = levelOf(xp);
  return lv >= TOP ? 1 : (xp - from(lv)) / (from(lv + 1) - from(lv));
}
export const toNext = state => {
  const xp = xpOf(state),
    lv = levelOf(xp);
  return lv >= TOP ? 0 : from(lv + 1) - xp;
};
/** 'got', 'open' (may be learnt now), 'short' (points are missing) or 'shut' (the one before it is missing) */
export function status(state, id) {
  const n = NODE[id];
  if (has(state, id)) return 'got';
  if (n.needs && !has(state, n.needs)) return 'shut';
  return n.cost <= left(state) ? 'open' : 'short';
}
/** Is there one that could be learnt now? */
export const any = state => left(state) > 0 && NODES.some(n => status(state, n.id) === 'open');
const write = state => ((state.rise ||= {}).skills ||= { xp: seed(state), got: [] });
export function learn(state, id) {
  const how = NODE[id] ? status(state, id) : 'shut';
  if (how !== 'open')
    return {
      ok: false,
      why: how === 'got' ? 'Already learnt' : how === 'short' ? 'Not enough skill points' : 'Learn the one before it first',
    };
  const s = write(state);
  s.got = NODES.filter(n => n.id === id || s.got.includes(n.id)).map(n => n.id);
  return { ok: true };
}
/** Every skill point back, for nothing. Returns how many */
export function forget(state) {
  const s = mine(state),
    n = s ? spent(s.got) : 0;
  if (n) s.got = [];
  if (s && !s.xp && !s.got.length) delete state.rise.skills; // nothing in it, nothing to keep
  return n;
}
/** What a list of skills adds up to */
export function sumOf(ids) {
  const out = {};
  for (const id of ids) for (const k in NODE[id].give) out[k] = (out[k] || 0) + NODE[id].give[k];
  for (const k in out) out[k] = Math.round(out[k] * 1000) / 1000;
  return out;
}
export const perks = state => (got(state).length ? sumOf(got(state)) : null);

// ---------------------------------------------------------------- driver points
export const XP = {
  medal: { gold: 400, silver: 300, bronze: 220 }, // the first time; a better one later brings the difference
  boss: 250, // more for a boss, the first time
  again: { gold: 100, silver: 70, bronze: 50 },
  tried: 40,
  race: [160, 40], // pink slips, rematches, a round of a cup, a race for turf: won, lost
  battle: [180, 50],
  chain: [80, 250], // one for so many points of a chain, and the most for one
  dare: [60, 25, 10], // and for each level, and for each in a row (five at most)
  star: 80, // of a speed trap or a zone
  escape: 90, // for each level of heat
  takedown: 30,
  law: 25, // a police car put out in free roam
  taxi: [130, 40],
  job: [300, 80],
  km: 8,
};
/** What something that has happened is worth in driver points. kind, data: as js/career.js tells them (docs/tasks/60-rise.md) */
export function worth(kind, d = {}) {
  if (kind === 'event') {
    const now = d.out?.medal;
    if (!now) return XP.tried;
    const more = XP.medal[now] - (d.had ? XP.medal[d.had] : 0);
    return Math.max(more, 0) + (!d.had && d.e?.boss ? XP.boss : 0) || XP.again[now];
  }
  if (kind === 'race') return XP.race[d.won ? 0 : 1];
  if (kind === 'battle') return XP.battle[d.won ? 0 : 1];
  if (kind === 'chain') return Math.min(XP.chain[1], Math.floor((d.points || 0) / XP.chain[0]));
  if (kind === 'dare') return XP.dare[0] + XP.dare[1] * ((d.level || 0) + 1) + XP.dare[2] * Math.min(5, d.row || 0);
  if (kind === 'trap') return d.cash > 0 ? XP.star : 0;
  if (kind === 'zone') return d.out?.cash > 0 ? XP.star : 0;
  if (kind === 'escape') return XP.escape * Math.max(1, d.report?.heat || 1);
  if (kind === 'takedown') return XP.takedown;
  if (kind === 'law') return XP.law;
  if (kind === 'taxi') return XP.taxi[d.good ? 0 : 1];
  if (kind === 'job') return XP.job[d.first ? 0 : 1];
  return 0;
}
/** They are written down. more: js/perks.js `xp`. Returns { n: how many, was, now: levels } */
export function earn(state, n, more = 0) {
  const s = mine(state),
    add = Math.max(0, Math.round(n * (1 + more)));
  if (!add) return { n: 0, was: level(state), now: level(state) };
  const was = level(state),
    to = s || write(state);
  to.xp = Math.min(MOST, to.xp + add);
  return { n: add, was, now: levelOf(to.xp) };
}
const size = v => (v && typeof v === 'object' ? Object.keys(v).length : 0);
/** What a save from before is worth: its medals, zones, traps, kilometres, chases, battles, rides and jobs */
export function seed(state) {
  let n = 0;
  for (const d of Object.values(state.done || {})) n += XP.medal[d?.medal] || 0;
  n += (size(state.zones) + size(state.traps)) * XP.star * 1.5;
  n += Math.min(6000, state.stats?.km || 0) * XP.km;
  n += Math.min(150, state.stats?.escapes || 0) * XP.escape * 2;
  n += Math.min(100, state.taxi?.n || 0) * XP.taxi[0];
  n += size(state.story?.best) * XP.job[0];
  for (const b of Object.values(state.rec || {})) n += Math.min(5, b?.[0] || 0) * XP.battle[0];
  return Number.isFinite(n) ? Math.min(MOST, Math.floor(n)) : 0;
}
