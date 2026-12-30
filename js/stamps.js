// The stamp book (スタンプ帳): sixty ink stamps, six to a page. Data and rules only, no DOM and no three.js, so career.js can use
// it and Node can test it. The screen and the line on the road are in stamps-ui.js.
//
// Nothing is kept in order to earn a stamp: every rule reads the save as it is, so an older save finds what it has done.
// state.stamps = {got: [ids already shown as new, which stay inked], paid: [page numbers paid], book: 1}, only once there is some.
import * as book from './carbook.js';
import { findOf, DONE } from './finds.js';

/** What a finished page pays, later pages more, and what the whole book pays on top. Money only */
export const PAGE_PAY = [150000, 200000, 250000, 300000, 350000, 400000, 450000, 500000, 650000, 800000],
  BOOK_PAY = 3000000;

const any = o => Object.values(o || {}),
  cars = s => Object.entries(s.cars || {}),
  /** Events with a medal that pass the test */
  medals = (K, s, test) => K.EVENTS.filter(e => s.done[e.id] && (!test || test(e, s.done[e.id]))).length,
  golds = (K, s, test) => medals(K, s, (e, d) => d.medal === 'gold' && (!test || test(e))),
  wins = s => any(s.rec).reduce((a, r) => a + (r[0] || 0), 0),
  starred = (K, s, test) => K.TRAPS.some(t => (!test || test(t)) && (s.traps[t.id] || 0) >= t.stars[0]),
  hooks = s => Math.max(0, ...book.MODELS.map(m => s.book?.[m]?.gutter || 0));
const CITY = ['hakusan', 'hibiya', 'chuo', 'showa', 'kuramae', 'yasukuni', 'harumi', 'sotobori'];
/** A part above what the car came with (a barn find comes with one or two) */
const tuned = ([id, c]) => Object.entries({ ...c.parts, ...c.had }).some(([p, n]) => n > (findOf(id)?.parts[p] || 0));

// [id, name, how, seal (one or two characters), rule(save, K, career)]
const PAGE = (id, name, jp, stamps) => ({ id, name, jp, stamps });
export const PAGES = [
  PAGE('first', 'First nights', 'はじめの夜', [
    ['key', 'First key', 'Have a car of your own.', '始', s => cars(s).length >= 1],
    ['medal', 'First medal', 'Win a medal in any event.', '賞', (s, K) => medals(K, s) >= 1],
    ['gold', 'First gold', 'Win a gold medal.', '金', (s, K) => golds(K, s) >= 1],
    ['road', 'Out and about', 'Drive 10 km.', '旅', s => s.stats.km >= 10],
    ['fast', 'Quick night', 'Reach 200 km/h.', '速', s => s.stats.topKmh >= 200],
    ['flash', 'Smile', 'Earn a star at a speed trap.', '撮', (s, K) => starred(K, s)],
  ]),
  PAGE('race', 'Racing', '勝負', [
    ['race', 'First past the post', 'Come first in a race.', '一着', (s, K) => golds(K, s, e => e.type === 'race') >= 1],
    ['duel', 'One on one', 'Win a duel.', '勝', (s, K) => golds(K, s, e => e.type === 'duel') >= 1],
    ['boss', 'Big name', 'Beat a chapter boss.', '大将', (s, K) => medals(K, s, e => e.boss) >= 1],
    ['final', 'Lord of the loop', 'Win the last race of the story.', '制覇', s => !!s.done.final],
    ['clock', 'Against the clock', 'Win gold in five time trials.', '計時', (s, K) => golds(K, s, e => e.type === 'time') >= 5],
    ['drag', 'Straight line', 'Win a medal in a drag race.', '直線', (s, K) => medals(K, s, e => e.drag) >= 1],
  ]),
  PAGE('slide', 'Sliding', '滑り', [
    ['slip', 'Loose tail', 'Score 1,000 in a drift event.', '滑', s => s.stats.driftBest >= 1000],
    ['dance', 'Long dance', 'Score 5,000 in a drift event.', '舞', s => s.stats.driftBest >= 5000],
    ['arc', 'Clean arc', 'Win gold in a drift event.', '弧', (s, K) => golds(K, s, e => e.type === 'drift') >= 1],
    ['bloom', 'Full bloom', 'Win gold in six drift events.', '華', (s, K) => golds(K, s, e => e.type === 'drift') >= 6],
    ['pair', 'Side by side', 'Win a medal in a tandem drift.', '双', (s, K) => medals(K, s, e => e.lead) >= 1],
    ['chain', 'No pause', 'Bank a 10,000 point skill chain.', '連', s => s.stats.skillBest >= 10000],
  ]),
  PAGE('city', 'The city', '街', [
    ['town', 'Downtown', 'Win a medal in an event downtown.', '街', (s, K) => medals(K, s, e => CITY.includes(e.road)) >= 1],
    ['tofu', 'Still in one piece', 'Win gold on a tofu run.', '豆腐', (s, K) => golds(K, s, e => e.type === 'tofu') >= 1],
    ['street', 'Crossroads', 'Win a medal in a street race.', '辻', (s, K) => medals(K, s, e => e.city) >= 1],
    ['ways', 'Your own way', 'Win a medal where you pick the way.', '道', (s, K) => medals(K, s, e => e.open) >= 1],
    ['jump', 'Borrowed wheels', "Win someone's challenge in Jump into traffic.", '乗', s => (s.jumps?.length || 0) >= 1],
    ['nights', 'Three nights running', "Finish tonight's list three nights in a row.", '三夜', s => (s.nightly?.streak || 0) >= 3],
  ]),
  PAGE('pass', 'The pass', '峠', [
    ['pass', 'Tsukimi Pass', 'Win a medal on the pass.', '峠', (s, K) => medals(K, s, e => e.road === 'pass') >= 1],
    ['moon', 'Moon viewing', 'Win three golds on the pass.', '月', (s, K) => golds(K, s, e => e.road === 'pass') >= 3],
    ['down', 'The way down', 'Win the downhill duel.', '下り', s => !!s.done.pass5],
    ['ridge', 'Under the ridge', "Earn a star at the pass's speed trap.", '峰', (s, K) => starred(K, s, t => t.road === 'pass')],
    ['drain', 'In the gutter', 'Make a clean gutter hook in a hairpin.', '溝', s => hooks(s) >= 1],
    ['artisan', 'Old hand', 'Make 20 clean gutter hooks in one car.', '匠', s => hooks(s) >= book.EXTRA.need],
  ]),
  PAGE('dark', 'After dark', '夜更け', [
    ['away', 'Gone', 'Shake off the police.', '逃', s => s.stats.escapes >= 1],
    ['shadow', 'Just a shadow', 'Shake off the police ten times.', '影', s => s.stats.escapes >= 10],
    ['patrol', 'On duty', 'Win a medal on a night patrol.', '番', (s, K) => medals(K, s, e => e.type === 'patrol') >= 1],
    ['fare', 'First fare', 'Finish a ride in your night taxi.', '客', s => (s.taxi?.n || 0) >= 1],
    ['dark', 'Lights out', 'Win a medal in a blackout.', '闇', (s, K) => medals(K, s, e => e.dark) >= 1],
    ['train', 'Last train', 'Beat the last train to a medal.', '終電', (s, K) => medals(K, s, e => e.type === 'train') >= 1],
  ]),
  PAGE('people', 'People', '人', [
    ['battle', 'Flash the lamps', 'Win a highway battle.', '競', s => wins(s) >= 1],
    ['meet', 'Show yours', 'Show your car at a car meet.', '集', s => s.shown >= 0 || s.shownRoof >= 0 || s.shownPier >= 0],
    ['bar', 'A seat at the counter', 'Hear the first story at Last Chorus.', '酒', s => s.story.step >= 1],
    ['errand', 'A favour', "Finish one of the bar's jobs.", '頼', s => Object.keys(s.story.best).length >= 1],
    ['reply', 'Once more', 'Win a rematch someone asked you for.', '文', s => any(s.mail?.r).some(r => r[0] >= 1)],
    ['stake', 'Keys on the table', 'Win a car on pink slips.', '賭', s => (s.slip?.won.length || 0) >= 1],
  ]),
  PAGE('cars', 'Cars', '車', [
    ['two', 'Second key', 'Own two cars.', '二台', s => cars(s).length >= 2],
    ['all', 'Full house', 'Own all seven models.', '全車', (s, K) => K.CAR_IDS.every(id => s.cars[id])],
    ['barn', 'Under the sheet', 'Restore a barn find.', '蔵', s => any(s.finds?.at).includes(DONE)],
    ['wrench', 'First spanner', 'Have a car with an upgraded part.', '整', s => cars(s).some(tuned)],
    [
      'top',
      'Top shelf',
      'Have a car with a level 3 part.',
      '極',
      s => cars(s).some(([, c]) => any({ ...c.parts, ...c.had }).some(n => n >= 3)),
    ],
    ['paint', 'Your colours', 'Paint a design on a car.', '彩', s => cars(s).some(([, c]) => c.design)],
  ]),
  PAGE('collect', 'Collector', '収集', [
    ['ten', 'Ten medals', 'Hold ten medals.', '拾', (s, K) => medals(K, s) >= 10],
    ['forty', 'Forty medals', 'Hold forty medals.', '蒐', (s, K) => medals(K, s) >= 40],
    ['hoard', 'Gold drawer', 'Hold 25 gold medals.', '宝', (s, K) => golds(K, s) >= 25],
    ['far', 'Long way round', 'Drive 500 km.', '遠', s => s.stats.km >= 500],
    ['page', 'A full page', 'Finish all four goals for a car in the car book.', '帳', s => book.MODELS.some(m => book.complete(s, m))],
    ['dawn', 'Small hours', 'Reach ten dawn targets.', '暁', s => Object.keys(s.dawn || {}).length >= 10],
  ]),
  PAGE('secret', 'Secrets', '秘密', [
    ['engine', 'By ear', 'Beat the engine you followed by sound.', '音', s => !!s.legend?.won],
    ['mirror', 'The last page', 'Beat the rival who learns you, six times over.', '鏡', s => !!s.done['shadow6']],
    ['lantern', 'Red lantern', 'Pick up a part that is not road legal.', '秘', s => any(s.stash).includes(1)],
    ['demon', 'Nobody sells it', 'Win one of the three cars nobody sells.', '鬼', (s, K) => K.MYTHS.some(id => s.cars[id])],
    ['sunrise', 'Daybreak', 'Watch the ending.', '夜明', s => s.ending === 2],
    [
      'beyond',
      'Past the dial',
      'Reach class X.',
      '超',
      (s, K, c) => !!s.proto?.seen || cars(s).some(([id]) => K.CLASSES.indexOf(c.rating(id).class) >= K.CLASSES.indexOf('X')),
    ],
  ]),
];

const INKS = ['red', 'indigo', 'green'];
export const STAMPS = PAGES.flatMap((p, page) =>
  p.stamps.map(([id, name, how, seal, rule], k) => {
    const i = page * 6 + k;
    return {
      id,
      i,
      page,
      name,
      how,
      seal,
      rule,
      secret: p.id === 'secret',
      shape: (i + page) % 2 ? 'square' : 'round',
      ink: INKS[(k + page) % 3],
      // degrees: sixty different ones, none of them straight
      angle: -9.2 + ((i * 17) % 60) * 0.31,
    };
  }),
);
PAGES.forEach((p, i) => (p.stamps = STAMPS.slice(i * 6, i * 6 + 6)));
export const STAMP = Object.fromEntries(STAMPS.map(t => [t.id, t]));

/** The save's field, made safe, or null for none */
export function cleanStamps(raw) {
  const d = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {},
    list = v => (Array.isArray(v) ? [...new Set(v)] : []),
    got = list(d.got).filter(id => typeof id === 'string' && Object.hasOwn(STAMP, id)),
    paid = list(d.paid).filter(n => Number.isInteger(n) && n >= 1 && n <= PAGES.length),
    out = {};
  if (got.length) out.got = got;
  if (paid.length) out.paid = paid;
  if (d.book === 1) out.book = 1;
  return Object.keys(out).length ? out : null;
}

/** K: {EVENTS, TRAPS, CAR_IDS, CLASSES, MYTHS (their ids)}, from career.js and myths.js. A stamp once shown stays */
export function earned(career, K) {
  const s = career.state,
    had = new Set(s.stamps?.got);
  return new Set(STAMPS.filter(t => had.has(t.id) || t.rule(s, K, career)).map(t => t.id));
}
/** Earned and not yet shown as new, in the order of the book */
export function pending(career, K, have = earned(career, K)) {
  const had = new Set(career.state.stamps?.got);
  return [...have].filter(id => !had.has(id));
}
/** Shown: written into the save, where they stay */
export function mark(state, ids) {
  for (const id of ids) {
    if (!Object.hasOwn(STAMP, id) || state.stamps?.got?.includes(id)) continue;
    ((state.stamps ||= {}).got ||= []).push(id);
  }
}
/** Pay every page that is complete and not yet paid, and the whole book. Returns [{page: 1..10, or 0 for the book, cash}] */
export function pay(career, K, have = earned(career, K)) {
  const s = career.state,
    out = [];
  PAGES.forEach((p, i) => {
    if (s.stamps?.paid?.includes(i + 1) || !p.stamps.every(t => have.has(t.id))) return;
    mark(
      s,
      p.stamps.map(t => t.id),
    );
    ((s.stamps ||= {}).paid ||= []).push(i + 1);
    s.cash += PAGE_PAY[i];
    out.push({ page: i + 1, cash: PAGE_PAY[i] });
  });
  if (!s.stamps?.book && s.stamps?.paid?.length === PAGES.length) {
    s.stamps.book = 1;
    s.cash += BOOK_PAY;
    out.push({ page: 0, cash: BOOK_PAY });
  }
  return out;
}
