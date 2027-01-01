// Messages from the people you race, left on the answering machine at Night Owl Tuning, and the rematches they ask for.
// Data and rules only, no DOM: the card and the screens are in messages-ui.js. The save keeps ids and numbers, never text.
// state.mail, only once somebody has something to say:
//   n     messages ever left (the next one's number)
//   km, s the odometer at the last one, and seconds driven since (no further than GAP_S)
//   r     { rival: [rematches won, flags] }
//   box   the last KEEP, oldest first: {n, r, k (kind), o: 1 with a rematch on offer, u: 1 not yet read}
//   due   what is still to be said: {r, k, km (not before this on the odometer)}
import { EVENTS, RIVALS, eventById } from './career.js';
import { BOARD_LINES } from './wanted-lines.js';
import { NAMED } from './rep-lines.js';
import { pay as byRules } from './rules.js';

export const GAP_KM = 6, // between two messages, at least this far
  GAP_S = 240, // and this much driving
  OFFERS = 2, // rematches waiting at once
  WINS = 3, // rematches for each rival
  KEEP = 20,
  LATER = 25, // km from the first message to the one that moves their own story on
  AGAIN = 30, // km before someone asks again after "Not now"
  SHARE = [0.8, 0.45, 0.6]; // of a duel of their chapter, for each rematch won: the last carries their gift
const DUE = 30;
export const KINDS = ['beat', 'lost', 'later', 'w1', 'w2', 'end', 'ask', 'board'];
const BEAT = 1,
  LOST = 2,
  LATE = 4;

// beat: you beat them. lost: they beat you. later: their own story. ask: the offer, under any of those (or by itself).
// w1, w2, end: you won the first, second and third rematch. Two or three short lines each, with the offer
const say = (beat, lost, later, ask, w1, w2, end) => ({ beat, lost, later, ask: [ask], w1: [w1], w2: [w2], end });
export const TEXT = {
  riku: say(
    ['Riku here. I am whispering because my boss is next door.', 'You went past me as if I was still on the bicycle.'],
    ['Did that really happen? I got there first.', 'I rang my own bicycle bell. Nobody else was going to.'],
    ['I passed the test for the delivery van.', 'The boss is pleased. He does not know why I corner so well.'],
    'Go again? I finish at midnight and my legs are fine.',
    'I have been practising behind the depot. There are complaints.',
    'My boss saw me take the ramp. He asked if the van can do that.',
    [
      'I am starting my own night parcel round. One small car, no boss.',
      'Your share of week one is at the garage. Do not open it mid corner.',
    ],
  ),
  taichi: say(
    ['It is Taichi. I was thinking about that last stretch and the broth boiled over.', 'You owe me a pot. I owe you an egg.'],
    ['I won, so everyone at the stall got a free egg.', 'Then I counted the eggs. Please do not let me win too often.'],
    ['The city wants its pavement back by spring.', 'There is a shop by the station. Eight seats. I stood in it for an hour.'],
    'I am closing early. One more while the broth rests?',
    'A customer asked why the stall opened late. I pointed at your car.',
    'I signed for the shop. Eight seats and a door that sticks.',
    ['The shop is open. There is a ninth stool at the end. It is yours.', 'Half the first takings are at the garage. Do not argue.'],
  ),
  saeko: say(
    ['Saeko. I am on my break, so this is quick.', 'You were faster. I took my pulse to see how much I minded.'],
    ['I beat you, then went to take blood from a man who hates needles.', 'He asked why I was smiling. Bad timing.'],
    ['They offered me the day ward. Mornings, weekends off.', 'I have not answered. Who drives at seven in the morning?'],
    'I am off at two. Same again, if you are awake.',
    'You braked very late and lived. As a nurse, I cannot recommend it.',
    'I turned down the day ward. Somebody calm has to do nights.',
    ['I teach the new nurses now. Lesson one: breathe out before the bend.', 'Something for you is at the garage. A clean bill of health.'],
  ),
  nao: say(
    ['Nao. The tulips arrived crooked and so did I.', 'You were gentle on the way out of that corner. I saw.'],
    ['I was early for the auction, with your lamps nowhere behind me.', 'I bought white irises to celebrate. Too many.'],
    ['The woman at the next stall is retiring. She offered me her corner.', 'It gets the morning light. I am thinking with my foot down.'],
    'The market opens at five. There is room for one run before it.',
    'I drove home behind a hundred lilies and could not hurry. Unfair.',
    'I took the corner stall. I am painting the sign myself.',
    [
      'The sign is up. The letters lean a little. I call it a style.',
      'The first good week is at the garage. Buy something without pollen.',
    ],
  ),
  mari: say(
    ['It is Mari. You left the tunnel half a beat ahead of me.', 'I have been counting it on the table ever since.'],
    ['I kept time tonight and you did not.', 'No shame. Our drummer does it nightly and we keep him.'],
    ['I am writing something. It starts in second gear.', 'The band says it is too fast. The band is slow.'],
    'The last set ends at one. Count me in after?',
    'I put your downshift in the middle eight. It sits well.',
    'We are recording it at night. I still cannot hear the ending.',
    ['The song is finished. It ends quietly, after the other car has gone.', 'The record pays a little. Your share is at the garage.'],
  ),
  hideo: say(
    ['This is Hideo Baba. Is this a machine? Very well.', 'That was a clean pass. My passengers would have clapped.'],
    ['Baba again. You braked on the polished part of the road.', 'Thirty years of buses put the shine there. I know where it is.'],
    ['The company says it is a good age to stop. They gave me a form.', 'I have been using it as a coaster.'],
    'My first bus is not until five. I will wait by the line.',
    'I told the new drivers about you. I told them not to copy you.',
    'I showed the manager my notes on the night roads. He went quiet.',
    ['They are keeping me on. First bus, then I teach the young ones.', 'The teaching pays extra. It is at your garage, with my thanks.'],
  ),
  gen: say(
    ['Gen. Nicely driven, boss.', 'I had a fare once who drove like that. Only in his head.'],
    ['No charge for the lesson, boss.', 'You left me the inside at the end. Nobody at the taxi rank is that kind.'],
    ['The company wants meters that talk. Mine is not going to talk.', 'I am looking at buying a plate. One taxi, my name on the door.'],
    'I am off duty from one. Same fare as last time.',
    'A fare asked for the quick way. I thought of you and took the legal one.',
    'The loan man asked about my record. I said spotless. Back me up.',
    ['I have my own plate. Tachibana Taxi. One car, and no boss but you.', 'There is an envelope at the garage. Do not make it strange.'],
  ),
  yuki: say(
    ['Yuki Seno. We are between records.', 'I had to tell the whole night why I was late. I blamed you. No surname.'],
    ['This one goes out to a car I watched in my mirror for a long time.', 'You know who you are. So does my producer.'],
    ['The station wants to move me to the afternoon. Better money.', 'Who on earth needs company at three in the afternoon?'],
    'I am off air at two. Chase me again?',
    'A listener says she heard your engine under the intro. She may be right.',
    'I am staying on nights. I said it on air, so they cannot argue.',
    ['I have a second show, and I choose every record. The first is yours.', 'The sponsor paid up. Your part is waiting at the garage.'],
  ),
  jun: say(
    ['Jun. I lost right under my own pink sign. It was flickering.', 'It gets fixed on Friday and then I have no excuse.'],
    ['You looked lovely going backwards past the blue one.', 'Figure of speech. You were behind. It was still a good colour.'],
    ['A big firm offered me two hundred plastic light boxes.', 'They never flicker, never burn out, and I hate them.'],
    'I am up a ladder until one. After that, come and lose.',
    'I fixed the pink sign. It did not help.',
    'I said no to the light boxes. A bar wants a whole front in real glass.',
    ['The front is lit. It is a little car going very fast, in yellow.', 'Do not make it a thing. Your cut is at the garage.'],
  ),
  kaoru: say(
    ['Kaoru. I am putting chairs up, so excuse the noise.', 'You finished clean. Most people spill a little at the end.'],
    ['I won. I poured a glass of water to mark the occasion.', 'Yours is on the house whenever you want it.'],
    ['The owner is selling and asked if I want the bar.', 'I laughed. Then I wrote his price on a napkin and kept the napkin.'],
    'Last orders at one. One more for the road, no drinks.',
    'A regular asked what is wrong. I said I am trying to beat someone.',
    'I counted three years of tips. It is close to the number on the napkin.',
    ['The bar is mine. There is a coffee on the menu named for you. It is strong.', 'You filled my stools. Your share is at the garage.'],
  ),
  shin: say(
    ['Arakawa. I have reviewed the drive.', 'I made the larger error, at the third bend. Yours were small.'],
    ['Arakawa. A good result for me, without complications.', 'My advice: brake earlier, and sleep more.'],
    ['I have been asked to run the department. It is mostly meetings.', 'I would operate on Mondays only. My hands would notice.'],
    'I am on call and nobody has called. Again tonight?',
    'I thought about your line at work. Only while washing my hands.',
    'I declined the department. A student closed her first wound alone today.',
    ['I took a whole night off. Nothing happened to anybody.', 'I left something at the garage. It is not a fee. Do not send it back.'],
  ),
  emi: say(
    ['Emi Hoshino. You took the long bend wider than I drew it.', 'It was better. I am not happy about that.'],
    ['My line held. I knew it would.', 'Yours wandered in the middle. I have marked it in red.'],
    ['There is an open competition for a new junction.', 'I have drawn it nine times. The tenth has a tail lamp going through.'],
    'Come and test my lines again. I have sharpened my pencils.',
    'I laid tracing paper over your line. Three sheets. It holds up.',
    'I entered the junction under my own name, not the studio.',
    ['Second prize. They will still build one curve of it. The one you drove.', 'Half the money is yours. It is at the garage.'],
  ),
  tetsuya: say(
    ['Kurose. I am calling from the box by the tunnel.', 'You did not mark the new seam. I checked with a lamp.'],
    ['Kurose. The road was good tonight. I laid it.', 'There is more grip on the left. I will not say where.'],
    ['They want me at a desk, planning the work.', 'From a desk you cannot hear a loose joint.'],
    'The lane is mine from two. Come and borrow it.',
    'The crew heard. They laughed through a whole tea break.',
    'Two days at the desk, five on the road. That was my offer. They took it.',
    ['We relaid the bend where you passed me. Best work I have done.', 'The crew passed a helmet round. What was in it is at your garage.'],
  ),
  isao: say(
    ['Tachibana. I am ringing from the workshop, the kettle is on.', 'She ran clean and you still went by. I listened to it happen.'],
    ['Tachibana here. The old girl did it. I gave her fresh oil for it.', 'You brake too late for a young person. I approve.'],
    ['A museum wrote to me. They want her on a turntable, under lamps.', 'They would drain the fuel. I did not write back.'],
    'She is warm and the road is dry. Shall we, on the loop?',
    'I changed the needles after you. First time since the Olympics.',
    'I wrote to the museum. I said she is busy at night.',
    ['My granddaughter asked to learn on her. I said yes, when she can reach.', 'I boxed a little something for you. It is at the garage.'],
  ),
  chiaki: say(
    [
      'Mikage, from the Velvet Hour. We have closed, the glasses are drying.',
      'You went past me in fifth. I did not think there was room above it.',
    ],
    ['Mikage here. The pianist asked why I came in smiling.', 'You lift before the long bend. I never do. Think about it.'],
    ['A regular wants to buy the club and put in screens.', 'I told him the piano stays, and so do I. He ordered another.'],
    'The last guest has gone and the road is empty. Once round the ring?',
    'I had the turbos looked at after you. They were fine. It was me.',
    'The pianist plays your song when I walk in now. He means well.',
    ['The man with the screens gave up. I took the lease myself.', 'The first bottle on it is yours. It is at your garage.'],
  ),
  kuga: say(
    ['Kuga, of Kuga Imports. I brought that car in on a ship myself.', 'You went round the outside of it. I shall not tell the customers.'],
    ['Kuga here. A crate came in from Hamburg this morning.', 'Springs, mostly. I am fitting them tonight. You know why.'],
    ['A man wanted to buy mine today. He asked if it was safe.', 'I said no. He doubled his offer and I said no again.'],
    'The quay is shut and the ring is dry. Once round, before the dew?',
    'I lifted in the long bend again. Thirty years and it still catches me.',
    'The new springs are in. It is no kinder. I like it for that.',
    ['The customs men know your name now. They ask how you did.', 'Something came for you in the last crate. It is at your garage.'],
  ),
  natsuki: say(
    ['Shirase. I read notes for a living once. You are not in them.', 'I wrote you in this morning. Fast right, do not follow.'],
    ['Shirase here. I had you at page four and then you were gone.', 'I read it back twice. The notes were right. You lifted.'],
    ['I walked the stage they never ran. It is a tea field now.', 'The marks for the start are still on the road. I sat there a while.'],
    'Same stage, new notes. I have written them in ink this time. Come?',
    'I called the corner and then I did not listen. It is lonely, being both.',
    'I turned two pages at once. My old driver would have laughed.',
    ['I have closed the notebook. The last page is only your name.', 'The team left me a box of spares. Half of it is at your garage.'],
  ),
  ginji: say(
    ['Yuasa, from the inn. The guests asked who went past us.', 'I said it was the wind. They did not believe me either.'],
    ['Yuasa. I had tea poured before you came over the bridge.', 'It is still warm. Come up and try it again.'],
    ['My mother put you in the guest book. Under weather.', 'She says you come through about as often as the first snow.'],
    'No bookings tonight and the ring is empty. I will come down to you.',
    'I took the fourth bend wide with a full car. Nobody woke up.',
    'We had snow on the bridge this morning. I drove over it twice.',
    ['The inn is full until spring. They all ask about the fast one.', 'My mother sent something down with me. It is at your garage.'],
  ),
  sayo: say(
    ['It is Sayo. The city was very quiet after you went by.', 'I stayed until the moon moved. I am not used to being second.'],
    ['I waited at the line for you. Not long.', 'Long enough to wonder if you would come back. Come back.'],
    ['I always drove when nobody else was up. I liked that.', 'Last night I stopped at Shiokaze and said hello to people. Strange.'],
    'The moon is up late tonight. Meet me under it.',
    'I looked for the part of me that minds losing. It was not there.',
    'Someone at the meet asked about my car. I talked for an hour.',
    ['I thought I was the only one awake for this. Now I know their names.', 'You started that. There is something from me at the garage.'],
  ),
  haruka: say(
    ['Haruka. I am on the tea house telephone, so the line is bad.', 'You took my third bend as if you grew up beside it.'],
    ['You lost my lamps. I did warn you about the third bend.', 'Come up again. This road likes people who come twice.'],
    [
      'The owner of the tea house is tired. She may not open in spring.',
      'She taught me to park on that slope. I have been sweeping for her.',
    ],
    'The road is dry tonight, before the snow. Come up.',
    'My mother asked why losing makes me smile. I had no answer.',
    'I mind the tea house at weekends now. I am bad at tea.',
    ['The tea house stays open. My tea is nearly good.', 'She wants you to have the first takings. They are at your garage.'],
  ),
};

// board: you went past them on the wanted board at the bar (js/wanted.js). Never with an offer: it is not about a race
for (const id in TEXT) TEXT[id].board = BOARD_LINES[id];
// n0 to n3: what they think of your name (js/rep.js), one for each way to be known. Never with an offer either
const NAMES = NAMED.riku.map((_, i) => 'n' + i),
  talk = k => k === 'end' || k === 'board' || NAMES.includes(k);
KINDS.push(...NAMES);
for (const id in TEXT) NAMES.forEach((k, i) => (TEXT[id][k] = [NAMED[id][i]]));

// ---------------------------------------------------------------- where each rematch is run
const loop = (di, s, dist, traffic, more) => ({ di, s, dist, traffic, ...more });
/** A part of the loop for most. like: the place and course of that event (a street race downtown, or the pass) */
export const PLACE = {
  riku: loop(0, 380, 3600, 0.2),
  taichi: loop(1, 1280, 3800, 0.25),
  saeko: loop(0, 1240, 4000, 0.25),
  nao: loop(2, 380, 3800, 0.2),
  mari: loop(1, 380, 4200, 0.3),
  hideo: { like: 'street2' },
  gen: { like: 'street3' },
  yuki: loop(0, 1540, 4600, 0.3),
  jun: loop(0, 380, 4400, 0.3, { rain: true }),
  kaoru: loop(0, 1840, 4600, 0.3),
  shin: loop(2, 1580, 5000, 0.35),
  emi: loop(1, 980, 5200, 0.3),
  tetsuya: loop(1, 2150, 5400, 0, { closed: true }),
  sayo: loop(2, 980, 6420, 0, { closed: true }),
  isao: loop(0, 940, 4600, 0.3),
  chiaki: loop(1, 1280, 5600, 0.3),
  kuga: loop(2, 1400, 5400, 0.3),
  natsuki: loop(1, 700, 4800, 0.3),
  ginji: loop(0, 700, 5000, 0.3),
  haruka: { like: 'pass5' },
};
/** How close to the limit they corner in the first rematch, and how much more after each one won. The same number asks less downtown and on the pass */
const SKILL = { loop: [0.83, 0.008], city: [0.89, 0.025], pass: [0.85, 0.018] };
export function placeName(id) {
  const p = PLACE[id];
  return p.like
    ? p.like === 'pass5'
      ? 'Tsukimi Pass'
      : 'Downtown streets'
    : ['Roppongi', 'Shinjuku', 'Tokyo Bay'][p.di] + (p.rain ? ', in the rain' : p.closed ? ', road closed' : '');
}
export const distance = id => (PLACE[id].like ? eventById(PLACE[id].like).dist : PLACE[id].dist);
/** The rematch as an event made on the fly, as pink slips are: never in EVENTS, so no medal. level: rematches already won */
export function raceFor(id, level) {
  const p = PLACE[id],
    from = p.like ? eventById(p.like) : p,
    [skill, step] = SKILL[p.like === 'pass5' ? 'pass' : p.like ? 'city' : 'loop'];
  return {
    closed: false,
    rain: false,
    ...from,
    chapter: p.like === 'pass5' ? 4 : 3, // how hard the rival presses, the same for every player
    id: 'rematch-duel',
    mail: level + 1,
    type: 'duel',
    name: 'Rematch',
    jp: '再戦',
    rivals: [id],
    cls: null,
    lift: 0,
    skill: skill + step * level,
  };
}

// ---------------------------------------------------------------- money
let firsts;
/** The chapter a rival is first met in; the last night counts as the one before, whose duels are the nearest thing */
export function chapterOf(id) {
  firsts ||= {};
  return (firsts[id] ||=
    RIVALS[id].from ?? Math.min(4, ...EVENTS.filter(e => e.rivals.includes(id) && e.road !== 'pass' && !e.hot).map(e => e.chapter)));
}
/** What winning this rival's next rematch pays (level: rematches already won) */
export function prize(id, level, pct = 100) {
  const duel = EVENTS.filter(e => e.type === 'duel' && e.chapter === chapterOf(id) && !e.beside).reduce((a, e) =>
    e.reward.cash < a.reward.cash ? e : a,
  ).reward;
  const k = SHARE[Math.min(level, WINS - 1)];
  return { cash: byRules(Math.round((duel.cash * k) / 10000) * 10000, pct), fans: Math.round(duel.fans * k) };
}

// ---------------------------------------------------------------- the machine
const make = () => ({ n: 0, s: 0, r: {}, box: [], due: [] });
export const won = (state, id) => state.mail?.r[id]?.[0] || 0;
export const offers = state => (state.mail?.box || []).filter(m => m.o);
export const offerFrom = (state, id) => offers(state).find(m => m.r === id) || null;
export const unread = state => (state.mail?.box || []).filter(m => m.u).length;
/** The lines of one message */
export const lines = m => [...TEXT[m.r][m.k], ...(m.o && m.k !== 'ask' ? TEXT[m.r].ask : [])];
/** The newest first */
export const inbox = state => [...(state.mail?.box || [])].reverse();

const rec = (mail, id) => (mail.r[id] ||= [0, 0]);
function owe(mail, r, k, km) {
  if (mail.due.length < DUE && !mail.due.some(d => d.r === r && d.k === k)) mail.due.push({ r, k, km: Math.max(0, km) });
}
/** Somebody has something to say that is not about a race (kind `board`). Left like any other message, when its turn comes */
export function tell(state, id, k) {
  if (!Object.hasOwn(TEXT, id) || !TEXT[id][k]) return false;
  owe((state.mail ||= make()), id, k, state.stats.km);
  return true;
}
/** You have raced these people: ids in the order they should be thought of, youWon the outcome. At most one of them has something to say */
export function raced(state, ids, youWon) {
  const known = ids.filter(id => Object.hasOwn(TEXT, id) && won(state, id) < WINS);
  if (!known.length) return;
  const mail = (state.mail ||= make()),
    bit = youWon ? BEAT : LOST,
    k = youWon ? 'beat' : 'lost',
    km = state.stats.km,
    flags = id => mail.r[id]?.[1] | 0, // nothing is written down about somebody until they have rung
    fresh = known.find(id => !(flags(id) & bit) && !mail.due.some(d => d.r === id));
  if (fresh) return owe(mail, fresh, k, km);
  // somebody who has had their say and has nothing on offer may ask again
  const id = known.find(id => flags(id) && !offerFrom(state, id) && !mail.due.some(d => d.r === id));
  if (id) owe(mail, id, 'ask', km + 8);
}
/** A rematch is over. Losing costs nothing and the offer stays. Returns what the results screen shows */
export function result(state, id, youWon, pct = 100) {
  const level = won(state, id),
    offer = offerFrom(state, id),
    out = { r: id, won: !!youWon, n: level + 1, cash: 0, fans: 0, last: false };
  if (!youWon || !offer || level >= WINS) return out;
  const mail = state.mail,
    pay = prize(id, level, pct);
  state.cash += pay.cash;
  state.fans += pay.fans;
  rec(mail, id)[0] = level + 1;
  for (const m of mail.box) if (m.r === id) delete m.o;
  const last = level + 1 === WINS;
  // what was waiting to be said is overtaken; their own story still comes, unless this was the end of it
  mail.due = mail.due.filter(d => d.r !== id || (!last && d.k === 'later'));
  mail.due.unshift({ r: id, k: ['w1', 'w2', 'end'][level], km: state.stats.km });
  return { ...out, ...pay, last };
}
/** "Not now": the offer is put away and they ask again after a while. Nothing is lost */
export function decline(state, n) {
  const m = state.mail?.box.find(x => x.n === n);
  if (!m?.o) return false;
  delete m.o;
  delete m.u;
  owe(state.mail, m.r, 'ask', state.stats.km + AGAIN);
  return true;
}
export function read(state) {
  for (const m of state.mail?.box || []) delete m.u;
}
/** Seconds of driving, for the pacing. Counts only while there is a machine to count for */
export function drove(state, dt) {
  const mail = state.mail;
  if (mail && mail.s < GAP_S) mail.s = Math.min(GAP_S, mail.s + dt);
}
export const paced = state =>
  !!state.mail && (state.mail.km == null || (state.mail.s >= GAP_S && state.stats.km - state.mail.km >= GAP_KM));
/** Leave the next message that is due, if it is time. Returns it, or null */
export function deliver(state) {
  if (!paced(state) || !state.mail.due.length) return null;
  const mail = state.mail,
    km = state.stats.km,
    room = id => won(state, id) < WINS && !offerFrom(state, id) && offers(state).length < OFFERS,
    // an offer with nothing else to say waits until there is room for it
    i = mail.due.findIndex(d => d.km <= km && (d.k !== 'ask' || room(d.r)));
  if (i < 0) return null;
  const { r, k } = mail.due.splice(i, 1)[0],
    who = rec(mail, r),
    first = !who[1],
    m = { n: ++mail.n, r, k };
  if (!talk(k) && room(r)) m.o = 1;
  m.u = 1;
  if (k === 'beat') who[1] |= BEAT;
  if (k === 'lost') who[1] |= LOST;
  if (k === 'later') who[1] |= LATE;
  if ((k === 'beat' || k === 'lost') && first && !(who[1] & LATE)) owe(mail, r, 'later', km + LATER);
  // no room for an offer just now: they will ring about it
  if (!m.o && !talk(k) && k !== 'ask' && who[0] < WINS && !offerFrom(state, r)) owe(mail, r, 'ask', km + GAP_KM);
  mail.box.push(m);
  while (mail.box.length > KEEP)
    mail.box.splice(
      mail.box.findIndex(x => !x.o),
      1,
    );
  mail.km = km;
  mail.s = 0;
  return m;
}

/** What a save holds, without anything that does not add up. Null when there is nothing in it */
export function cleanMail(raw, odometer) {
  const d = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {},
    num = (v, top) => (Number.isFinite(v) && v > 0 ? Math.min(v, top) : 0),
    list = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []),
    ok = x => Object.hasOwn(TEXT, x.r) && KINDS.includes(x.k),
    mail = make();
  for (const [id, v] of Object.entries(d.r && typeof d.r === 'object' ? d.r : {})) {
    if (!Object.hasOwn(TEXT, id) || !Array.isArray(v)) continue;
    const a = [Math.floor(num(v[0], WINS)), Math.floor(num(v[1], 7))];
    if (a[0] || a[1]) mail.r[id] = a;
  }
  const open = new Set();
  let last = 0;
  // the newest offers are the ones kept
  for (const x of list(d.box).slice(-KEEP).reverse()) {
    if (!ok(x) || !Number.isInteger(x.n) || x.n < 1 || mail.box.some(m => m.n === x.n)) continue;
    const o = x.o && x.k !== 'end' && open.size < OFFERS && !open.has(x.r) && (mail.r[x.r]?.[0] || 0) < WINS;
    if (o) open.add(x.r);
    mail.box.unshift({ n: x.n, r: x.r, k: x.k, ...(o ? { o: 1 } : {}), ...(x.u ? { u: 1 } : {}) });
    last = Math.max(last, x.n);
  }
  for (const x of list(d.due))
    if (ok(x) && mail.due.length < DUE && !mail.due.some(q => q.r === x.r && q.k === x.k))
      mail.due.push({ r: x.r, k: x.k, km: num(x.km, odometer + 100) });
  mail.n = Math.max(last, Math.floor(num(d.n, 1e6)));
  mail.s = num(d.s, GAP_S);
  if (Number.isFinite(d.km)) mail.km = num(d.km, odometer);
  return mail.box.length || mail.due.length || Object.keys(mail.r).length ? mail : null;
}
