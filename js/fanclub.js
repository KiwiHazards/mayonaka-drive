// The fan club (ファンクラブ): what fans are for. Levels by fans (never spent, never lost), small groups at the kerb, one request
// at a time from a fan, and three firms that offer a deal. Data, rules and the save: no DOM, no three.js, runs in Node.
// On the road and on the screen: fanclub-ui.js.
import { plan } from './net.js';
import { groupOf } from './carlist.js';
import { gain } from './proto.js';
import { after } from './clean.js';

// ---------------------------------------------------------------- the levels
/** from: fans. spots: groups out on a night. size: the most people in one */
export const LEVELS = [
  { from: 1000, name: 'First faces', jp: '顔なじみ', brings: 'Fans wait at the kerb at night.', spots: 2, size: 3 },
  { from: 5000, name: 'Regulars', jp: '常連', brings: 'Fans start asking you for things.', spots: 3, size: 4 },
  { from: 15000, name: 'Fan circle', jp: '仲間の輪', brings: 'Four groups a night.', spots: 4, size: 4 },
  { from: 30000, name: 'Supporters', jp: '後援会', brings: 'Firms come to you with sponsor deals.', spots: 5, size: 5 },
  { from: 60000, name: 'The following', jp: '追っかけ', brings: 'Six groups a night, and bigger ones.', spots: 6, size: 6 },
  { from: 120000, name: 'Face of the town', jp: '街の顔', brings: 'Requests pay half as much again.', spots: 7, size: 6 },
  { from: 250000, name: 'Living legend', jp: '生ける伝説', brings: 'Eight groups a night, under gold banners.', spots: 8, size: 6 },
];
export const TOP = LEVELS.length,
  ASKS = 2, // the level requests start at
  FIRMS_AT = 4, // and sponsors
  RICH = 6,
  GOLD = 7;
export const levelOf = fans => LEVELS.filter(l => fans >= l.from).length;

// ---------------------------------------------------------------- where fans stand
/** side: -1 left of the road towards higher s, 1 right. Every place 30 m from everything else: tools/fanclub.mjs */
const at = (id, road, s, side, name) => ({ id, road, s, side, name, lat: side * 8.75 });
export const SPOTS = [
  at('nogi', 'roppongi', 837, 1, 'the Nogizaka bus bay'),
  at('azabu', 'roppongi', 900, -1, 'the Azabu record shop'),
  at('imoarai', 'harumi', 342, -1, 'the Harumi fruit parlour'),
  at('torii', 'roppongi', 1728, 1, 'the Torii-zaka corner'),
  at('lastcab', 'roppongi', 1917, -1, 'the last taxi rank'),
  at('hakusan', 'hakusan', 690, 1, 'the Hakusan bookstalls'),
  at('jimbocho', 'hibiya', 385, 1, 'the Hibiya fountain end'),
  at('kanda', 'hibiya', 500, -1, 'the Kanda noodle bar'),
  at('ginza', 'chuo', 285, 1, 'the Ginza arcade'),
  at('akiba', 'showa', 630, -1, 'the radio stalls'),
  at('ryogoku', 'yasukuni', 1212, -1, 'the Ryogoku side'),
  at('moat', 'sotobori', 115, -1, 'the moat railings'),
  at('marunouchi', 'sotobori', 684, 1, 'the Marunouchi arches'),
  at('kuramae', 'kuramae', 48, -1, 'the Kuramae warehouses'),
];
export const SPOT = Object.fromEntries(SPOTS.map(p => [p.id, p]));
export const spotPlace = p => plan(p.road, p.s, p.lat);

/** What is written on the banners, one per group */
export const BANNERS = ['いつも見てる', '夜を走れ', '風になれ', 'がんばれ'];

export function seeded(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
/** The groups out on a date at a level: {spot, size, banner}. The same date gives the same places */
export function groupsOf(day, level, wanted = null) {
  if (level < 1) return [];
  const L = LEVELS[level - 1],
    r = seeded('fans ' + day),
    order = SPOTS.map(p => [r(), p])
      .sort((a, b) => a[0] - b[0])
      .map(x => x[1]);
  const list = order.slice(0, L.spots);
  if (wanted && SPOT[wanted] && !list.includes(SPOT[wanted])) list.push(SPOT[wanted]); // whoever asked you is there
  return list.map(spot => {
    const q = seeded(day + ' ' + spot.id);
    return { spot, size: Math.min(L.size, 3 + Math.floor(q() * (L.size - 2))), banner: Math.floor(q() * BANNERS.length) };
  });
}
/** Fans for one group: by level, and twice for a slide */
export const cheerPay = (level, how) => (10 + 10 * level) * (how === 'slide' ? 2 : 1);

// ---------------------------------------------------------------- the token counter
/** Prototype tokens a night, by level (0: no club yet) */
export const LIMITS = [0, 0, 1, 2, 3, 5, 8, 12];
const FIRST = 4_000_000;
/** The nth token of a night (from 0): a quarter more than the one before */
export const tokenPrice = n => Math.round((FIRST * 1.25 ** n) / 1e5) * 1e5;
/** What the counter will do on a date. A clock put back gives nothing until the date has caught up */
export function counter(state, day) {
  const s = state.fanclub?.shop,
    back = !!s && day < s.day,
    bought = s?.day === day ? s.n : 0,
    limit = LIMITS[levelOf(state.fans)];
  return { limit, bought, back, left: back ? 0 : Math.max(0, limit - bought), price: tokenPrice(bought) };
}
/** One token for money. {ok, price} or {ok: false, why} */
export function buyToken(state, day) {
  const c = counter(state, day),
    no = why => ({ ok: false, why });
  if (!isDay(day)) return no('No date');
  if (!c.limit) return no(`The counter opens at level ${ASKS}`);
  if (c.back) return no('The clock has been put back. Come again later');
  if (!c.left) return no('Sold out for tonight');
  if (state.cash < c.price) return no('Not enough money');
  state.cash -= c.price;
  own(state).shop = { day, n: c.bought + 1 };
  gain(state, 'bought');
  return { ok: true, price: c.price };
}

// ---------------------------------------------------------------- the save
/** state.fanclub is absent until there is something in it */
const own = s => (s.fanclub ||= {});
/** A new night: nobody has been greeted yet */
export function night(state, day) {
  const f = state.fanclub;
  if (f?.night === day) return false;
  if (!f) return false;
  delete f.met;
  f.night = day;
  if (!f.req) delete f.rest; // the next night somebody new asks
  return true;
}
export const met = (state, day, id) => state.fanclub?.night === day && !!state.fanclub.met?.includes(id);
/** A group has seen you. Fans, or 0 if it had already tonight */
export function greet(state, day, id, how) {
  const level = levelOf(state.fans);
  if (!level || !SPOT[id]) return 0;
  night(state, day);
  const f = own(state);
  f.night = day;
  if (f.met?.includes(id)) return 0;
  (f.met ||= []).push(id);
  const fans = cheerPay(level, how);
  state.fans += fans;
  return fans;
}
/** The level to be told about now, or 0. One card however many levels were passed */
export const news = state => {
  const level = levelOf(state.fans);
  return level > (state.fanclub?.seen || 0) ? level : 0;
};
export function told(state) {
  const level = news(state);
  if (level) own(state).seen = level;
  return level;
}

// ---------------------------------------------------------------- requests
export const PACE = 40 / 3.6, // slower than this is a pass they can photograph
  REST = 240; // seconds of free roam before somebody else asks
const CASH = [8000, 10000, 14000, 18000, 25000],
  FANS = [150, 250, 350, 500, 700];
export const requestPay = (chapter, level) => {
  const k = level >= RICH ? 1.5 : 1,
    c = Math.max(0, Math.min(4, chapter - 1));
  return { cash: CASH[c] * k, fans: Math.round(FANS[c] * k) };
};
const GROUP_NAMES = { new: 'a new car', used: 'a second-hand car', import: 'an import' },
  GROUP_SAYS = {
    new: 'I keep the Harbour Motors catalogue by my bed. Would you race something new for me?',
    used: 'My first ride home was in a second-hand car. Would you win something in one?',
    import: 'I love the foreign ones. Would you race an import, just once?',
  };
/** ask: what the fan says. need: the line under it. spot: asked at a place. t: how much */
export const KINDS = {
  drift: {
    spot: true,
    ask: n => `My sister has never seen a real drift. Slide past her at ${n}.`,
    need: q => `Slide past ${SPOT[q.at].name}`,
  },
  photo: {
    spot: true,
    ask: n => `I keep getting a blur. Roll past ${n} slowly, just once?`,
    need: q => `Pass ${SPOT[q.at].name} under ${Math.round(PACE * 3.6)} km/h`,
  },
  fast: {
    spot: true,
    t: () => 120,
    ask: n => `My friends say you are not that quick. Show them at ${n}.`,
    need: q => `Pass ${SPOT[q.at].name} at ${q.t} km/h or more`,
  },
  slide: {
    t: c => [500, 700, 1000, 1300, 1600][c - 1],
    ask: () => 'My brother will not stop talking about your slides. Give me a long one to tell him about.',
    need: q => `Score ${q.t.toLocaleString('en-US')} in one slide`,
  },
  near: {
    t: c => (c < 3 ? 3 : 4),
    ask: () => 'I sit by the window on the night bus. Show me how close you can go.',
    need: q => `${q.t} near misses in one chain`,
  },
  chain: {
    t: c => [1500, 2500, 4000, 5500, 7000][c - 1],
    ask: () => 'I am writing about you for our circle. I need a run worth a page.',
    need: q => `Bank a chain of ${q.t.toLocaleString('en-US')} points`,
  },
  clean: {
    t: c => (c < 3 ? 2 : 4),
    ask: () => 'My father says racers cannot drive gently. Prove him wrong for me.',
    need: q => `Drive ${q.t} km clean in free roam. A light brush is fine`,
  },
  event: {
    ask: () => 'I will be at the rail next time. Please bring it home without a scratch.',
    need: () => 'Win a medal in an event without a knock. A light brush is fine',
  },
  group: {
    ask: q => GROUP_SAYS[q.g],
    need: q => `Win a medal in ${GROUP_NAMES[q.g]}`,
  },
  battle: {
    ask: () => 'Somebody at the bar says nobody loses to you any more. Is it true?',
    need: () => 'Win a highway battle',
  },
};
export const KIND_IDS = Object.keys(KINDS);
export const asks = q => (KINDS[q.k].spot ? KINDS[q.k].ask(SPOT[q.at].name) : KINDS[q.k].ask(q));
export const needs = q => KINDS[q.k].need(q);
export function progress(q) {
  if (q.k === 'clean') return `${(q.n || 0).toFixed(1)} of ${q.t} km`;
  if (q.k === 'slide' || q.k === 'chain')
    return q.n ? `Best ${Math.round(q.n).toLocaleString('en-US')} of ${q.t.toLocaleString('en-US')}` : '';
  if (q.k === 'near') return q.n ? `Best ${q.n} of ${q.t}` : '';
  return '';
}
/** Somebody asks. p: {chapter, groups: car groups the player owns a car of}. Null if nobody may now */
export function ask(state, day, p) {
  const level = levelOf(state.fans);
  if (level < ASKS || state.fanclub?.req || state.fanclub?.rest > 0) return null;
  const f = own(state),
    no = f.done || 0,
    c = Math.max(1, Math.min(5, p.chapter)),
    fits = k => (k === 'battle' ? c >= 2 : k === 'group' ? p.groups.length : true),
    pool = KIND_IDS.filter(fits);
  const r = seeded(`ask ${no} ${day}`),
    k = pool[(no * 3 + Math.floor(seeded('ask order ' + Math.floor(no / pool.length))() * pool.length)) % pool.length],
    K = KINDS[k],
    q = { k, c };
  if (K.spot) q.at = SPOTS[Math.floor(r() * SPOTS.length)].id;
  if (K.t) q.t = K.t(c);
  if (k === 'group') q.g = p.groups[Math.floor(r() * p.groups.length)];
  f.night ||= day;
  return (f.req = q);
}
/** How far something the player did takes the request: true when it is met */
const GAIN = {
  drift: (q, a) => a.at === q.at && a.how === 'slide',
  photo: (q, a) => a.at === q.at && a.slow < PACE && a.slow > 1,
  fast: (q, a) => a.at === q.at && a.kmh >= q.t,
  slide: (q, a) => a.points,
  near: (q, a) => a.count,
  chain: (q, a) => a.points,
  clean: (q, a) => (q.n || 0) + a.km,
  event: (q, a) => !!a.medal && a.clean,
  group: (q, a) => !!a.medal && groupOf(a.car).id === q.g,
  battle: () => true,
};
const HEARS = {
  pass: ['drift', 'photo', 'fast'],
  slide: ['slide'],
  near: ['near'],
  chain: ['chain'],
  drive: ['clean'],
  finish: ['event', 'group'],
  battle: ['battle'],
};
/** The player has done something. p: pct of the pay rate. Returns {cash, fans} when the request is met and paid, else null */
export function note(state, what, a = {}, pay = cash => cash) {
  const f = state.fanclub,
    q = f?.req;
  if (!q || !HEARS[what]?.includes(q.k)) return null;
  let v = GAIN[q.k](q, a);
  if (typeof v === 'number') {
    if (!(v > (q.n || 0))) return null;
    q.n = +v.toFixed(3);
    v = v >= q.t;
  }
  if (!v) return null;
  const out = requestPay(q.c, levelOf(state.fans));
  out.cash = pay(out.cash);
  state.cash += out.cash;
  state.fans += out.fans;
  delete f.req;
  f.done = (f.done || 0) + 1;
  f.rest = REST;
  return out;
}
/** A knock: the clean drive goes back a little. slip: js/perks.js */
export function touched(state, slip) {
  const q = state.fanclub?.req;
  if (q?.k === 'clean' && !(q.n = after(q.n, slip))) delete q.n;
}
/** Free roam time passing towards the next request */
export function rest(state, dt) {
  const f = state.fanclub;
  if (f?.rest > 0 && (f.rest = +(f.rest - dt).toFixed(2)) <= 0) delete f.rest;
}

// ---------------------------------------------------------------- sponsors
/** need: how many different events. clean: without a knock. gold: a gold medal. A fixed sum, never a share of anything */
export const FIRMS = [
  {
    id: 'stardust',
    name: 'Stardust Cider',
    jp: '星屑サイダー',
    sticker: 'Stardust Cider',
    says: 'Our bottles are in every machine on your route. Carry our name to the podium.',
    goal: 'Win a medal in five different events',
    need: 5,
    cash: 300000,
    fans: 1000,
  },
  {
    id: 'kazahana',
    name: 'Kazahana Tyres',
    jp: '風花タイヤ',
    sticker: 'Kazahana',
    says: 'We make tyres for people who keep their paint. Show the town how clean you are.',
    goal: 'Win medals in four different events without a knock',
    need: 4,
    clean: true,
    cash: 500000,
    fans: 1500,
  },
  {
    id: 'hinode',
    name: 'Hinode Camera',
    jp: '日の出写真機',
    sticker: 'Hinode Camera',
    says: 'We want one picture for the spring posters. It has to be you, winning.',
    goal: 'Take gold in three different events',
    need: 3,
    gold: true,
    cash: 700000,
    fans: 2000,
  },
];
export const FIRM = Object.fromEntries(FIRMS.map(x => [x.id, x]));
export const signed = state => state.fanclub?.deal || null;
export const kept = (state, id) => !!state.fanclub?.paid?.includes(id);
/** Take a firm's offer: one at a time, each once */
export function sign(state, id) {
  if (!Object.hasOwn(FIRM, id) || levelOf(state.fans) < FIRMS_AT || signed(state) || kept(state, id)) return false;
  own(state).deal = { id, ev: [] };
  return true;
}
/** An event is over. Returns the firm when this finishes the deal (paid), true when it counted, else null */
export function worked(state, { ev, medal, clean }) {
  const d = signed(state);
  if (!d || !medal || !ev) return null;
  const F = FIRM[d.id];
  if ((F.clean && !clean) || (F.gold && medal !== 'gold') || d.ev.includes(ev)) return null;
  d.ev.push(ev);
  if (d.ev.length < F.need) return true;
  delete state.fanclub.deal;
  (state.fanclub.paid ||= []).push(F.id);
  state.cash += F.cash;
  state.fans += F.fans;
  return F;
}

// ---------------------------------------------------------------- cleaning
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const ids = (list, known, max) =>
  Array.isArray(list) ? [...new Set(list.filter(x => typeof x === 'string' && (!known || Object.hasOwn(known, x))))].slice(0, max) : [];
const isDay = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d);
function cleanReq(r) {
  if (!r || typeof r !== 'object' || !Object.hasOwn(KINDS, r.k) || !int(r.c, 1, 5)) return null;
  const K = KINDS[r.k],
    q = { k: r.k, c: r.c };
  if (K.spot) {
    if (!Object.hasOwn(SPOT, r.at)) return null;
    q.at = r.at;
  }
  if (K.t) {
    if (!(r.t > 0 && r.t <= 100000)) return null;
    q.t = r.t;
  }
  if (r.k === 'group') {
    if (!Object.hasOwn(GROUP_NAMES, r.g)) return null;
    q.g = r.g;
  }
  if (r.n > 0 && Number.isFinite(r.n)) q.n = r.n;
  return q;
}
/** The saved field, made safe, or null for none */
export function cleanFanclub(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  if (int(raw.seen, 1, TOP)) out.seen = raw.seen;
  if (isDay(raw.night)) out.night = raw.night;
  const m = ids(raw.met, SPOT, SPOTS.length);
  if (m.length && out.night) out.met = m;
  const q = cleanReq(raw.req);
  if (q) out.req = q;
  if (int(raw.done, 1, 100000)) out.done = raw.done;
  if (raw.rest > 0 && raw.rest <= REST) out.rest = raw.rest;
  const paid = ids(raw.paid, FIRM, FIRMS.length);
  if (paid.length) out.paid = paid;
  const d = raw.deal;
  if (d && Object.hasOwn(FIRM, d.id) && !paid.includes(d.id))
    out.deal = { id: d.id, ev: ids(d.ev, null, FIRM[d.id].need - 1).filter(x => x.length < 40) };
  const c = raw.shop;
  if (c && isDay(c.day) && int(c.n, 1, LIMITS.at(-1))) out.shop = { day: c.day, n: c.n };
  return Object.keys(out).length ? out : null;
}
