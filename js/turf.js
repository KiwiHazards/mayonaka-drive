// Take over Tokyo: the city in twelve areas, each held by a crew. Pure data and rules (Node too), see js/rise.js for what is asked of it.
// What you do in an area takes away its crew's hold; three short races do it faster; at nothing left the boss asks for one last race.
// Won, the area is yours: rent every night, an effect of js/perks.js, your crest on the map. Now and then somebody comes to take one back.
// The screen is js/turf-ui.js, the crests js/turf-crests.js, the boards on the road js/turf-world.js.
//
// Saved as state.rise.turf:
//   a: {area: {h: the crew's hold 0..100, c: races won as bits, m: 1 once met, s: how many of their lines you have heard}}   not yours yet
//   o: {area: {g: your grip 20..100, w: nights of rent waiting}}   yours, in the order you took them
//   n: nights gone by here, km and day: when the last one began, next: the night from which a raid may come
//   r: {a: area, by: crew, left: nights to answer} while somebody is coming, k: raids held off, l: raids lost, got: yen collected
//   mark: [crest, colour], f: 1 once the last boss is beaten, z: [night, repeats in it]
import { ROAD, quarter } from './net.js';
import { RIVALS, EVENTS, TRAPS } from './career.js';
import { ZONES } from './zones.js';
import { say } from './perks.js';
import { pay as byRules } from './rules.js';
import { members } from './crew.js';

const { min, max, round, floor } = Math,
  clamp = (x, a, b) => max(a, min(b, x)),
  has = (o, k) => Object.hasOwn(o, k),
  isObj = v => v && typeof v === 'object' && !Array.isArray(v),
  int = (v, a, b, d = a) => (Number.isFinite(+v) && v !== null && typeof v !== 'boolean' ? clamp(round(+v), a, b) : d);

// ---------------------------------------------------------------- the balance
export const NIGHT_KM = 30, // a night has gone by after so much driving, or when the date has changed
  CAP = 3, // nights of rent an area keeps for you: being away makes nobody rich
  ANSWER = 3, // nights to answer a raid
  LOSS = 35, // grip a lost defence costs, and what nobody answering costs
  LEAST = 20, // grip that always stays: an area is never lost
  WEAK = 50, // below this much grip an area gives half
  RESCUE = 30, // grip a defence won gives back
  CLOSED = 40, // as far as deeds bring down a hold where you are not wanted yet
  FROM_OLD = 20; // and as far as what an old save has done does
/** What each deed takes off a hold. Twice that where the crew is soft, half where they shrug it off */
export const DEEDS = {
  event: { name: 'Events', icon: 'flag' },
  zone: { name: 'Zones', icon: 'gate' },
  trap: { name: 'Speed traps', icon: 'speed' },
  chain: { name: 'Skill chains', icon: 'chain' },
  dare: { name: 'Dares', icon: 'dare' },
  battle: { name: 'Highway battles', icon: 'lamps' },
  escape: { name: 'Escapes', icon: 'siren' },
  takedown: { name: 'Takedowns', icon: 'crash' },
  taxi: { name: 'Night taxi', icon: 'taxi' },
};
const MEDAL = { bronze: 8, silver: 11, gold: 14 },
  OLD = { bronze: 5, silver: 7, gold: 9 };
/** Yen by the chapter of the area: a short race, the boss, a night's rent */
const PAY = { run: [300000, 450000, 750000, 1200000], boss: [1000000, 1600000, 2600000, 4200000], rent: [30000, 50000, 80000, 120000] };
export const FINAL_PAY = 12000000;
const FANS = { run: [250, 350, 550, 800], boss: [900, 1500, 2400, 3600] };
/** What each short race takes off the hold */
export const CUTS = [20, 22, 24];

// ---------------------------------------------------------------- the races
const at = (road, s, name, jp) => ({ road, s, name, jp }),
  far = (di, road, s, to, more) => ({ di, road, s, to, dist: Math.abs(to.s - s), dir: to.s < s ? -1 : 1, far: true, ...more }),
  city = (road, s, round, rounds, dist, more) => ({
    di: 3,
    road,
    s,
    course: [road, ...round],
    rounds,
    to: at(road, s, 'Finish', 'ゴール'),
    dist,
    city: true,
    closed: true,
    traffic: 0,
    ...more,
  }),
  // two people on a road with a line to be first over, a clock to beat, slides to be judged, or everybody at once
  duel = (name, jp, foe, like, blurb, more) => ({ type: 'duel', name, jp, foes: [foe], like, blurb, ...more }),
  clock = (name, jp, like, blurb, more) => ({ type: 'time', name, jp, foes: [], like, blurb, ...more }),
  slide = (name, jp, like, blurb, more) => ({ type: 'drift', name, jp, foes: [], like, blurb, ...more }),
  pack = (name, jp, foes, like, blurb, more) => ({ type: 'race', name, jp, foes, like, blurb, ...more });
const CLOCK = 'Silver time or better.',
  POINTS = 'Silver points or better.';

/**
 * The areas in the order they open. ch: the chapter from which they do; near: the areas next to it; soft and hard: which deed counts twice and
 * which half; gift: the effect that is yours with it; runs: the three short races; boss: the last one.
 * crew: colour, and what they say: hi (you are new here), low (their hold at 60), low2 (at 30), call (nothing left: the boss),
 * eve (the boss before the race), beat (the boss afterwards), raid (they come for one of yours)
 */
export const AREAS = {
  roppongi: {
    name: 'Roppongi',
    jp: '六本木',
    ch: 1,
    near: ['shinjuku', 'bay', 'shibuya', 'shimbashi'],
    gift: { cash: 0.04 },
    soft: 'battle',
    hard: 'taxi',
    crew: {
      name: 'Black Meter',
      jp: '黒メーター',
      color: '#ffcf4a',
      about: 'Taxi drivers off the clock. They own the rank, the kerb and, if you ask them, the road.',
      hi: 'This rank is taken. So is the road. Keep rolling, friend.',
      low: 'You are costing us fares. We charge for that.',
      low2: 'Half the rank has gone home. Do not look so pleased.',
      call: 'Gen has put his meter on. He wants a word.',
      eve: 'I told them to be polite to you. They are not good at it. Drive with me once and I will settle the bill.',
      beat: 'All right. The rank is yours. I will tell the boys to wave.',
      raid: 'We left our lamps on your street. We are coming to fetch them.',
    },
    runs: [
      duel('Short fare', '近距離', 'saeko', { di: 0, s: 380, dist: 2800, traffic: 0.2 }, 'Three kilometres through their traffic.'),
      slide('Kerb to kerb', '横づけ', { di: 0, s: 660, dist: 900, traffic: 0.1, target: [900, 2200, 3800] }, POINTS),
      pack('Everybody off the rank', '総出', ['saeko', 'riku'], { di: 0, s: 1240, dist: 3600, traffic: 0.22 }, 'Two of them. Be first.'),
    ],
    boss: duel(
      'The last fare',
      '最後の乗客',
      'gen',
      { di: 0, s: 1540, dist: 5200, traffic: 0, closed: true },
      'The road is closed for you both.',
    ),
  },
  jimbocho: {
    name: 'Jimbocho',
    jp: '神保町',
    ch: 1,
    near: ['shinjuku', 'akihabara', 'shimbashi'],
    gift: { xp: 0.08 },
    soft: 'dare',
    hard: 'takedown',
    crew: {
      name: 'Paper Tigers',
      jp: '張り子の虎',
      color: '#ff8a3c',
      about: 'Students with loud exhausts and quiet engines. They shout from behind closed shutters.',
      hi: 'Halt! These streets belong to the Paper Tigers! There are, um, hundreds of us!',
      low: 'You were lucky. We were studying.',
      low2: 'We have exams on Monday. That is the only reason.',
      call: 'Riku and Taichi will race you. Both of them. At once.',
      eve: 'Taichi says two against one is unfair. I said, have you seen them drive?',
      beat: 'We were made of paper. It was in the name, you know.',
      raid: 'Exams are over! The Tigers are back! We mean it this time!',
    },
    runs: [
      duel(
        'Round the block',
        '一回り',
        'riku',
        city('hakusan', 560, ['kuramae', 'hibiya', 'yasukuni', 'hakusan'], 3, 2820),
        'Three laps of the book quarter.',
      ),
      clock(
        'Overdue book',
        '返却期限',
        {
          di: 3,
          road: 'yasukuni',
          s: 500,
          course: ['yasukuni', 'chuo', 'harumi', 'hibiya', 'sotobori', 'showa', 'kuramae'],
          to: at('kuramae', 120, 'Kuramaebashi-dori', '蔵前橋通り'),
          dist: 2978,
          closed: true,
          traffic: 0,
        },
        CLOCK,
      ),
      pack(
        'Tiger parade',
        '虎の行列',
        ['taichi', 'saeko'],
        city('hakusan', 560, ['kuramae', 'hibiya', 'harumi', 'hakusan'], 2, 2870),
        'Two of them. Be first.',
      ),
    ],
    boss: pack(
      'Two tigers',
      '二頭の虎',
      ['riku', 'taichi'],
      city('kuramae', 200, ['showa', 'sotobori', 'hakusan', 'kuramae'], 2, 5731),
      'Both of them at once, twice round the centre. Only first place counts.',
    ),
  },
  bay: {
    name: 'Tokyo Bay',
    jp: '東京湾',
    ch: 1,
    near: ['roppongi', 'ginza', 'asakusa', 'coast'],
    gift: { nitro: 0.06 },
    soft: 'trap',
    hard: 'chain',
    crew: {
      name: 'Cold Chain',
      jp: '冷凍組',
      color: '#8fb8ff',
      about: 'Market drivers with ice in the back. Before dawn the bridge is theirs, and they do not slow down for sightseers.',
      hi: 'The bridge is a road, not a view. Move.',
      low: 'Our fish was four minutes late. We noticed why.',
      low2: 'It is getting warm in here. We do not like warm.',
      call: 'Nao wants to see you before the auction. Bring the car.',
      eve: 'They are not bad people. They are only always late. Let us see who the bridge listens to.',
      beat: 'It is yours, then. Leave us a lane at four in the morning.',
      raid: 'The auction is over and we have nothing else to do tonight.',
    },
    runs: [
      duel('Before it melts', '溶ける前に', 'riku', { di: 2, s: 380, dist: 3200, traffic: 0.2 }, 'Over the bridge with ice in the back.'),
      clock('Auction bell', '競りの鐘', { di: 2, s: 1280, dist: 3200, traffic: 0.15 }, CLOCK),
      pack('Three lorries late', '遅刻三台', ['taichi', 'saeko'], { di: 2, s: 1000, dist: 4000, traffic: 0.2 }, 'Two of them. Be first.'),
    ],
    boss: duel(
      'First light',
      '夜明けの橋',
      'nao',
      { di: 2, s: 680, dist: 5600, traffic: 0, closed: true },
      'Nearly the whole ring, and nobody else on it.',
    ),
  },
  shimbashi: {
    name: 'Shimbashi',
    jp: '新橋',
    ch: 2,
    near: ['jimbocho', 'ginza', 'roppongi'],
    gift: { repair: -0.1 },
    soft: 'zone',
    hard: 'dare',
    crew: {
      name: 'Loose Ties',
      jp: 'ネクタイ組',
      color: '#c7e05a',
      about: 'Office men after the third bar, ties round their heads. By day they file your complaint.',
      hi: 'Excuse me. Do you have an appointment for this street?',
      low: 'We will be raising this at the morning meeting.',
      low2: 'Two of us have asked for a transfer. This is your doing.',
      call: 'Our senior would like to discuss the matter. On wheels.',
      eve: 'I drove them home for thirty years. They think I will drive them out of this too. Let us be on time, at least.',
      beat: 'End of the line. Everybody off, please. The street is yours.',
      raid: 'Per our last conversation, we are taking the street back.',
    },
    runs: [
      duel(
        'Third bar',
        '三軒目',
        'taichi',
        city('hakusan', 60, ['harumi', 'hibiya', 'sotobori', 'hakusan'], 3, 2820),
        'Three laps under the railway.',
      ),
      slide(
        'Expense account',
        '接待費',
        { di: 3, road: 'harumi', s: 80, limit: 60, traffic: 0.1, target: [1500, 3600, 6500] },
        'A minute of corners. ' + POINTS,
      ),
      pack(
        'Overtime',
        '残業',
        ['saeko', 'nao'],
        city('sotobori', 60, ['showa', 'harumi', 'hakusan', 'sotobori'], 2, 3800),
        'Two of them. Be first.',
      ),
    ],
    boss: duel(
      'Last bus home',
      '終バス',
      'hideo',
      city('hakusan', 300, ['kuramae', 'showa', 'sotobori', 'hakusan'], 2, 5731),
      'Twice round the centre against thirty years at the wheel.',
    ),
  },
  ginza: {
    name: 'Ginza',
    jp: '銀座',
    ch: 2,
    near: ['shimbashi', 'akihabara', 'bay'],
    gift: { resale: 0.04 },
    soft: 'escape',
    hard: 'takedown',
    crew: {
      name: 'Gold Button',
      jp: '金ボタン会',
      color: '#f3d9a0',
      about: 'Valets in white gloves. They park across both lanes and look at your shoes.',
      hi: 'Deliveries go round the back. Oh. That is your car?',
      low: 'A guest asked who you were. We were embarrassed to know.',
      low2: 'One of us has scuffed a glove. Are you happy now?',
      call: 'Mari has finished her last set. She will see you now.',
      eve: 'They keep the kerb for people who never come to hear me play. I would not mind a new doorman.',
      beat: 'You kept time the whole way. Ginza is yours. Tell them to move those cars.',
      raid: 'We have pressed our gloves. We should like our street returned.',
    },
    runs: [
      duel(
        'White gloves',
        '白手袋',
        'nao',
        city('chuo', 60, ['harumi', 'showa', 'sotobori', 'chuo'], 3, 2790),
        'Three laps past the shop windows.',
      ),
      clock(
        'Your car, sir',
        'お車です',
        {
          di: 3,
          road: 'chuo',
          s: 300,
          course: ['chuo', 'yasukuni', 'hibiya', 'sotobori', 'hakusan', 'kuramae', 'showa'],
          to: at('showa', 360, 'Ginza 4-chome', '銀座四丁目'),
          dist: 2986,
          closed: true,
          traffic: 0,
        },
        CLOCK,
      ),
      pack(
        'Valet parking',
        '配車係',
        ['saeko', 'hideo'],
        city('chuo', 60, ['kuramae', 'showa', 'sotobori', 'chuo'], 2, 3800),
        'Two of them. Be first.',
      ),
    ],
    boss: duel(
      'Second set',
      '二回目のステージ',
      'mari',
      city('showa', 300, ['kuramae', 'chuo', 'yasukuni', 'hibiya', 'harumi', 'hakusan', 'sotobori', 'showa'], 2, 5705),
      'Eight corners a lap, and she never misses a beat.',
    ),
  },
  shinjuku: {
    name: 'Shinjuku',
    jp: '新宿',
    ch: 2,
    near: ['roppongi', 'jimbocho', 'shibuya', 'pass', 'hills'],
    gift: { fans: 0.05, hide: -0.08 },
    soft: 'chain',
    hard: 'trap',
    crew: {
      name: 'Velvet Rope',
      jp: 'ビロードの縄',
      color: '#ff4fa0',
      about: 'Doormen of clubs nobody has seen the inside of. There is a list. You are not on it.',
      hi: 'Name? No. Not tonight. Not any night.',
      low: 'Who let this one past the rope?',
      low2: 'The queue is laughing at us. Make it stop.',
      call: 'Kaoru has closed the bar early. That never happens.',
      eve: 'They used to be nice boys. Then somebody bought them a rope. One race, and I take it away.',
      beat: 'The rope comes down tonight. I will use it for the curtains.',
      raid: 'We found another rope. You are still not on the list.',
    },
    runs: [
      duel(
        'Not on the list',
        '名簿になし',
        'mari',
        { di: 1, s: 380, dist: 3400, traffic: 0.22 },
        'Under the towers, through their traffic.',
      ),
      slide('Coat check', 'クローク', { di: 1, s: 980, dist: 1000, traffic: 0.05, target: [1000, 2600, 4400] }, POINTS),
      pack('House rules', '出入り禁止', ['hideo', 'mari'], { di: 1, s: 1280, dist: 4000, traffic: 0.22 }, 'Two of them. Be first.'),
    ],
    boss: duel(
      'Last orders',
      'ラストオーダー',
      'kaoru',
      { di: 1, s: 2150, dist: 6000, traffic: 0, closed: true },
      'Nearly the whole ring, and nobody else on it.',
    ),
  },
  akihabara: {
    name: 'Akihabara',
    jp: '秋葉原',
    ch: 3,
    near: ['jimbocho', 'ginza', 'asakusa'],
    gift: { tool: -0.1 },
    soft: 'takedown',
    hard: 'dare',
    crew: {
      name: 'Short Circuit',
      jp: '漏電クラブ',
      color: '#5dff9e',
      about: 'Parts shop boys with soldering burns. They jam your radio and call it a joke.',
      hi: 'Nice radio. Listen. Now it is ours.',
      low: 'You broke a thing that took me all winter.',
      low2: 'We are down to one fuse. Do not breathe on it.',
      call: 'Jun has switched off his signs. He wants to see your lamps.',
      eve: 'Half the signs here are mine and they use them to spell rude words. Beat me and I pull the plug on them.',
      beat: 'There. Every sign in the quarter is on your side now.',
      raid: 'We have a new fuse. It is a big one.',
    },
    runs: [
      duel(
        'Blown fuse',
        'ヒューズ',
        'hideo',
        city('chuo', 560, ['kuramae', 'showa', 'yasukuni', 'chuo'], 3, 2790),
        'Three laps between the parts shops.',
      ),
      slide(
        'Loose wires',
        '配線むき出し',
        { di: 3, road: 'kuramae', s: 560, limit: 60, traffic: 0.1, target: [1500, 3600, 6500] },
        'A minute of corners. ' + POINTS,
      ),
      pack(
        'Chain reaction',
        '連鎖反応',
        ['yuki', 'kaoru'],
        city('kuramae', 560, ['showa', 'yasukuni', 'hakusan', 'kuramae'], 2, 3800),
        'Two of them. Be first.',
      ),
    ],
    boss: duel(
      'Lights out',
      '消灯',
      'jun',
      city('yasukuni', 1050, ['showa', 'sotobori', 'chuo', 'yasukuni'], 4, 5700),
      'Four short laps with hardly a straight in them.',
    ),
  },
  asakusa: {
    name: 'Asakusa',
    jp: '浅草',
    ch: 3,
    near: ['akihabara', 'bay', 'pass'],
    gift: { points: 0.06 },
    soft: 'chain',
    hard: 'dare',
    crew: {
      name: 'Thunder Uncles',
      jp: '雷おやじ',
      color: '#ff5a4a',
      about: 'Old men, old iron, very loud opinions. They have been young longer than you have been alive.',
      hi: 'Oi! Whose child is this? Does your mother know what you drive?',
      low: 'In our day people lost politely.',
      low2: 'Turn that thing down. No. Ours is meant to be like that.',
      call: 'Isao has let the engine warm up for an hour. He is ready.',
      eve: 'They shout because their ears are gone. Mine are fine. Start it up and let me listen to what you are.',
      beat: 'I heard you go by. Clean as a bell. The street is yours, and I will tell them so. Loudly.',
      raid: 'We had a sit down and a cup of tea. Now we want it back.',
    },
    runs: [
      duel(
        'Get off my street',
        '出ていけ',
        'nao',
        far(13, 'asakusa', 800, at('asakusa', 2260, 'Temple road', '浅草寺通り'), { closed: true, traffic: 0 }),
        'Lanes as wide as two cars and a cat.',
      ),
      slide(
        'Bank to bank',
        '川から川へ',
        far(13, 'asakusa', 2590, at('asakusa', 4090, 'Kuramaebashi', '蔵前橋'), { traffic: 0, target: [1000, 2000, 3200] }),
        POINTS,
      ),
      clock(
        'Tea is getting cold',
        'お茶が冷める',
        far(13, 'asakusa', 730, at('asakusa', 2540, 'Azumabashi', '吾妻橋'), { traffic: 0 }),
        CLOCK,
      ),
    ],
    boss: duel(
      'Rolling thunder',
      '雷鳴',
      'isao',
      far(13, 'asakusa', 730, at('asakusa', 4090, 'Kuramaebashi', '蔵前橋'), { closed: true, traffic: 0 }),
      'Through the gate, over the red bridge and back along the river.',
    ),
  },
  shibuya: {
    name: 'Shibuya',
    jp: '渋谷',
    ch: 3,
    near: ['roppongi', 'shinjuku'],
    gift: { chain: 0.1 },
    soft: 'trap',
    hard: 'chain',
    crew: {
      name: 'Dead Air',
      jp: '無音放送',
      color: '#c77dff',
      about: 'They rent the big screens by the minute and fill them with themselves.',
      hi: 'You are live on every screen in Shibuya. You look nervous.',
      low: 'We cut that part out. Nobody saw it.',
      low2: 'People have started looking at the road instead. At you.',
      call: 'Yuki is on air in ten minutes. She wants you in the car park, now.',
      eve: 'They took my late show off the screens. If you win I read your name out first, and theirs never.',
      beat: 'Good evening, Shibuya. As of tonight the screens belong to a friend of the programme.',
      raid: 'We are back after this short break.',
    },
    runs: [
      duel(
        'Live tonight',
        '生放送',
        'emi',
        far(12, 'shibuya', 720, at('shibuya', 2900, 'Scramble', '渋谷駅前'), { closed: true, traffic: 0 }),
        'Down the avenue to the big crossing.',
      ),
      slide(
        'Screen test',
        '画面映え',
        far(12, 'shibuya', 4340, at('shibuya', 5420, 'Foot of the hill', '坂の下'), { traffic: 0, target: [700, 1400, 2300] }),
        POINTS,
      ),
      clock(
        'Commercial break',
        'CMのあと',
        far(12, 'shibuya', 3280, at('shibuya', 5560, 'Yamate-dori', '山手通り'), { traffic: 0 }),
        CLOCK,
      ),
    ],
    boss: duel(
      'The late show',
      '深夜放送',
      'yuki',
      far(12, 'shibuya', 720, at('shibuya', 5420, 'Foot of the hill', '坂の下'), { closed: true, traffic: 0 }),
      'The whole of Shibuya, end to end, with the screens on.',
    ),
  },
  pass: {
    name: 'Tsukimi Pass',
    jp: '月見峠',
    ch: 4,
    near: ['shinjuku', 'asakusa', 'hills'],
    gift: { slidenos: 0.15, exit: 0.05 },
    soft: 'zone',
    hard: 'chain',
    crew: {
      name: 'Cedar Line',
      jp: '杉並木',
      color: '#4fc98a',
      about: 'Village boys who know every stone, because they put it there.',
      hi: 'Mind the gravel in the third bend. We did.',
      low: 'You found all our stones. Clever.',
      low2: 'The tea house gave you a cup. They never give us a cup.',
      call: 'Haruka is at the top with her lamps on. The road is swept.',
      eve: 'I swept up after them for a year. Gravel, on a road like this. Follow me down and show them how it is done.',
      beat: 'You were kind to the road. It should belong to somebody who is.',
      raid: 'There is gravel on your mountain again. Guess who.',
    },
    runs: [
      clock('Swept clean', '掃き清め', 'pass1', 'From the foot to the lookout. ' + CLOCK, { more: { traffic: 0.05 } }),
      slide('Cedar smoke', '杉の煙', 'pass2', 'Six bends sideways. ' + POINTS),
      duel(
        'Village boys',
        '村の若い衆',
        'natsuki',
        {
          di: 4,
          road: 'pass',
          s: 384,
          to: at('pass', 3230, 'Tsukimi lookout', '月見峠展望台'),
          dist: 2846,
          dir: 1,
          closed: true,
          traffic: 0,
        },
        'First to the top.',
      ),
    ],
    boss: duel('Sweeping up', '落ち葉掃き', 'haruka', 'pass5', 'From the top to the tunnel. She knows where the drains are.'),
  },
  coast: {
    name: 'Wangan and coast',
    jp: '湾岸・湘南',
    ch: 4,
    near: ['bay', 'hills'],
    gift: { draft: 0.1 },
    soft: 'trap',
    hard: 'dare',
    crew: {
      name: 'Bonded Warehouse',
      jp: '保税倶楽部',
      color: '#a9bfe0',
      about: 'Importers with cars still wrapped in paper. They count your doors and name a price.',
      hi: 'How much for the car? No, no. I was being kind.',
      low: 'We had the coast appraised. Your being here lowers it.',
      low2: 'Two ships are waiting outside. They ask who is in charge.',
      call: 'Mr Kuga has unwrapped his own car. That is new.',
      eve: 'They buy and never drive. I keep the one nobody can. Stay behind me, and lift in a bend if you want to know why.',
      beat: 'Not for sale, I see. Good. The coast is not mine to sell anyway.',
      raid: 'We should like to make an offer. It is not really an offer.',
    },
    runs: [
      clock('Duty free', '免税', far(7, 'wangan', 2480, at('wangan', 6900, 'Undersea tube', '海底トンネル'), { traffic: 0.2 }), CLOCK),
      slide('Turning circle', '回頭', 'daikoku2', 'Down the loop to the car park. ' + POINTS),
      duel(
        'Sea view',
        '海が見える',
        'chiaki',
        far(11, 'shonan', 1265, at('shonan', 4400, 'Harbour', '漁港'), { closed: true, traffic: 0 }),
        'Along the green train to the harbour.',
      ),
    ],
    boss: duel(
      'Not for sale',
      '非売品',
      'kuga',
      far(11, 'shonan', 905, at('shonan', 5330, 'Isobe halt', '磯辺'), { closed: true, traffic: 0 }),
      'The coast road from the hill to the last halt.',
    ),
  },
  hills: {
    name: 'Tama and Kurokami',
    jp: '多摩・黒髪山',
    ch: 4,
    near: ['shinjuku', 'pass', 'coast'],
    gift: { hurt: -0.08, rumour: 0.1 },
    soft: 'event',
    hard: 'dare',
    crew: {
      name: 'Frost Heave',
      jp: '凍上連',
      color: '#d7f0ff',
      about: 'Snow plough drivers with nothing to plough. They closed the mountain and kept the key.',
      hi: 'Road closed. Snow. What do you mean, what snow?',
      low: 'That sign cost money. You drove round it.',
      low2: 'It is thawing. We hate it when it thaws.',
      call: 'Ginji is at the red bridge with the engine running. He has the key.',
      eve: 'My mother has inns to fill and these fools shut the road. Come up behind me. If you can stay there, I open it.',
      beat: 'The mountain is open. The bath is still on the house.',
      raid: 'Snow is forecast. We are bringing it ourselves.',
    },
    runs: [
      clock(
        'Village road',
        '里の道',
        far(9, 'tama', 7470, at('tama', 10180, 'Foot of the gorge', '渓谷の下'), { traffic: 0, ease: 1.08 }),
        CLOCK,
      ),
      slide('Black ice', '黒い氷', 'kuro4', 'Six hairpins. ' + POINTS),
      duel(
        'Road closed',
        '通行止め',
        'natsuki',
        far(10, 'kurokami', 6990, at('kurokami', 4790, 'Top of the town', '湯の町の上'), { closed: true, traffic: 0 }),
        'Down to the steam.',
      ),
    ],
    boss: duel(
      'The key to the mountain',
      '山の鍵',
      'ginji',
      far(10, 'kurokami', 4240, at('kurokami', 8340, 'Weather station', '山頂測候所'), { closed: true, traffic: 0 }),
      'From the red bridge up into the snow.',
    ),
  },
};
export const IDS = Object.keys(AREAS);
/** Who waits when all twelve are yours */
export const FINAL = {
  name: 'All Tokyo',
  jp: '東京',
  crew: {
    name: 'The Twenty-Fifth Hour',
    jp: '二十五時',
    color: '#b9a2ff',
    about: 'Nobody has seen them arrive. Every crew you met was paying them rent.',
    call: 'You collected all twelve. We have been waiting for somebody to do that.',
    eve: 'The day has twenty-four hours and they are all yours now. We only ever wanted the one after.',
    beat: 'So this is what the city looks like when it belongs to somebody. Look after it. We will take the hour, and go.',
  },
  boss: pack(
    'The twenty-fifth hour',
    '二十五時',
    ['rei', 'kiko', 'tomo'],
    { di: 2, s: 680, dist: 6420, traffic: 0, closed: true },
    'Three of them, once round the whole ring, and only first place counts.',
  ),
};
/** Who holds, or held, an area */
export const crewOf = id => (id === 'final' ? FINAL.crew : AREAS[id].crew);
export const nameOf = id => (id === 'final' ? FINAL : AREAS[id]).name;

// ---------------------------------------------------------------- where is what
const ON = {
  0: 'roppongi',
  1: 'shinjuku',
  2: 'bay',
  4: 'pass',
  6: 'hills',
  7: 'coast',
  8: 'coast',
  9: 'hills',
  10: 'hills',
  11: 'coast',
  12: 'shibuya',
  13: 'asakusa',
};
/** The area a place lies in. di: js/places.js */
export function areaAt(di, road, s = 0) {
  if (ON[di]) return ON[di];
  if (di === 5) return 'akihabara'; // Hoshimi Parking stands on its side of Showa-dori
  const R = ROAD[road];
  if (!R || R.di !== 3) return 'ginza';
  const p = R.path.pos(clamp(+s || 0, 0, R.len), 0);
  return quarter(p.x, p.z).id;
}
/** The events, zones and traps of an area */
let table;
export function placesOf(id) {
  if (!table) {
    table = Object.fromEntries(IDS.map(k => [k, { events: [], zones: [], traps: [] }]));
    for (const e of EVENTS) table[areaAt(e.di, e.road, e.s)].events.push(e);
    for (const t of TRAPS) table[areaAt(t.di, t.road, t.s)].traps.push(t);
    for (const z of ZONES) table[areaAt(z.di, z.road, z.s0)].zones.push(z);
  }
  return table[id];
}

// ---------------------------------------------------------------- the save
export const time = { now: () => new Date() }; // a test sets it
const two = n => String(n).padStart(2, '0');
export const today = (d = time.now()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const MARKS = 8, // crests to choose from (js/turf-crests.js)
  INKS = ['#36e6ff', '#ff5a86', '#ffd257', '#7dffb0', '#b58cff', '#fff4e2'];
const starsIn = (list, v) => (Array.isArray(list) ? list.filter(n => v >= n).length : 0);

/** As it stands for a save that has none of this yet: what has been done already counts, once. but: an event that is about to count by itself */
export function fresh(state, but) {
  const a = {};
  for (const id of IDS) {
    const P = placesOf(id);
    let k = 0;
    for (const e of P.events) k += OLD[e.id === but?.e.id ? but.had : state.done?.[e.id]?.medal] || 0;
    for (const t of P.traps) k += 1.5 * starsIn(t.stars, state.traps?.[t.id] || 0);
    for (const z of P.zones) k += 1.5 * starsIn(z.stars, state.zones?.[z.id] || 0);
    a[id] = { h: max(FROM_OLD, 100 - round(k)), c: 0 };
  }
  return { a, o: {}, n: 0, km: round(state.stats?.km || 0), day: today(), next: 4, r: null, k: 0, l: 0, got: 0, mark: [0, 0] };
}
const cache = new WeakMap(); // for looking only: what a save would start with, until it does
/** What is there, saved or not. To read, never to write */
export function look(state) {
  const t = state.rise?.turf;
  if (t) return t;
  const n = Object.keys(state.done || {}).length,
    had = cache.get(state);
  if (had?.n === n) return had.t;
  const made = fresh(state);
  cache.set(state, { n, t: made });
  return made;
}
/** The part of the save itself, made when it is first needed */
export const open = (state, but) => ((state.rise ||= {}).turf ||= fresh(state, but));

export function clean(raw) {
  if (!isObj(raw)) return null;
  const out = {
    a: {},
    o: {},
    n: int(raw.n, 0, 99999),
    km: int(raw.km, 0, 1e7),
    day: /^\d{4}-\d\d-\d\d$/.test(raw.day) ? raw.day : '2000-01-01',
  };
  if (isObj(raw.o))
    for (const id of Object.keys(raw.o))
      if (has(AREAS, id) && isObj(raw.o[id])) out.o[id] = { g: int(raw.o[id].g, LEAST, 100, 100), w: int(raw.o[id].w, 0, CAP) };
  for (const id of IDS) {
    if (out.o[id]) continue;
    const x = isObj(raw.a) && isObj(raw.a[id]) ? raw.a[id] : {},
      q = (out.a[id] = { h: Number.isFinite(x.h) ? clamp(x.h, 0, 100) : 100, c: int(x.c, 0, 7) });
    if (x.m) q.m = 1;
    if (x.s) q.s = int(x.s, 0, 3);
  }
  out.next = int(raw.next, 0, 99999, min(99999, out.n + 4));
  out.r =
    isObj(raw.r) && has(out.o, raw.r.a) && has(AREAS, raw.r.by)
      ? { a: raw.r.a, by: raw.r.by, left: int(raw.r.left, 1, ANSWER, ANSWER) }
      : null;
  for (const k of ['k', 'l']) out[k] = int(raw[k], 0, 99999);
  out.got = int(raw.got, 0, 1e12);
  const m = Array.isArray(raw.mark) ? raw.mark : [];
  out.mark = [int(m[0], 0, MARKS - 1), int(m[1], 0, INKS.length - 1)];
  if (raw.f && all(out)) out.f = 1;
  if (Array.isArray(raw.z) && raw.z.length === 2) out.z = [int(raw.z[0], 0, 99999), int(raw.z[1], 0, 9999)];
  return out;
}

// ---------------------------------------------------------------- how things stand
const all = t => IDS.every(id => t.o[id]);
/** Ids of the areas that are yours */
export const owned = state => Object.keys(state.rise?.turf?.o || {});
export const perks = state => {
  const t = state.rise?.turf,
    out = {};
  if (!t) return null;
  for (const id in t.o) for (const k in AREAS[id].gift) out[k] = (out[k] || 0) + AREAS[id].gift[k] * (t.o[id].g < WEAK ? 0.5 : 1);
  if (t.f) for (const k in FINAL_GIFT) out[k] = (out[k] || 0) + FINAL_GIFT[k];
  return out;
};
const FINAL_GIFT = { cash: 0.05, fans: 0.05 };
export const paints = state => (state.rise?.turf?.f ? [16] : []);
/** What an area gives, in words */
export const giftText = (id, share = 1) =>
  Object.entries(id === 'final' ? FINAL_GIFT : AREAS[id].gift)
    .map(([k, n]) => say(k, n * share))
    .join('. ');

/**
 * The areas whose crews will race you now: two or three to choose from. Next to one of yours (or any of the first three), by chapter,
 * those already begun first; where a chapter has nothing left, the next ones have heard of you.
 */
export function inReach(state, chapter) {
  const t = look(state),
    mine = Object.keys(t.o),
    left = IDS.filter(id => !t.o[id]),
    near = id => AREAS[id].ch === 1 || AREAS[id].near.some(n => t.o[n]),
    can = left.filter(near),
    begun = id => t.a[id].c > 0 || t.a[id].m;
  const now = can.filter(id => AREAS[id].ch <= chapter),
    out = now.filter(begun);
  for (const id of now) if (out.length < 3 && !out.includes(id)) out.push(id);
  for (const id of can) if (out.length < 2 && !out.includes(id)) out.push(id);
  return { list: out.sort((a, b) => IDS.indexOf(a) - IDS.indexOf(b)), mine, left };
}
/** 'mine' | 'open' | 'shut' */
export const standing = (state, id, chapter) => (look(state).o[id] ? 'mine' : inReach(state, chapter).list.includes(id) ? 'open' : 'shut');
/** Is the boss of an area ready for you? Or, for 'final', the last of all: 'yes', or what is missing */
export function ready(state, id, chapter) {
  const t = look(state);
  if (id === 'final') return t.f ? 'done' : !all(t) ? 'areas' : !state.done?.final ? 'story' : 'yes';
  return t.o[id] ? 'done' : t.a[id].h <= 0 && inReach(state, chapter).list.includes(id) ? 'yes' : 'hold';
}
/** How much of the city is yours, 0 to 1, with what is under way */
export function share(state) {
  const t = look(state),
    n = IDS.reduce((k, id) => k + (t.o[id] ? 1 : ((100 - t.a[id].h) / 100) * 0.6), 0);
  return (n + (t.f ? 1 : 0)) / (IDS.length + 1);
}
export const rentOf = (state, id) => {
  const o = look(state).o[id];
  return round((PAY.rent[AREAS[id].ch - 1] * (o && o.g < WEAK ? 0.5 : 1)) / 1000) * 1000;
};
/** Rent waiting, in one area or in all */
export const waiting = (state, id) => {
  const t = look(state);
  return (id ? [id] : Object.keys(t.o)).reduce((n, k) => n + (t.o[k]?.w || 0) * rentOf(state, k), 0);
};
/** Takes the rent. Answers with what was there */
export function collect(state) {
  const t = state.rise?.turf,
    yen = waiting(state);
  if (!t || !yen) return 0;
  for (const id in t.o) t.o[id].w = 0;
  t.got += yen;
  state.cash += yen;
  return yen;
}
export function setMark(state, crest, ink) {
  open(state).mark = [int(crest, 0, MARKS - 1), int(ink, 0, INKS.length - 1)];
}

// ---------------------------------------------------------------- deeds
/** What a deed is worth before the crew is asked. data: as js/career.js tells it */
export function worth(kind, d) {
  if (kind === 'event') {
    const m = d.out?.medal;
    if (!m) return 0;
    const old = MEDAL[d.had] || 0,
      now = MEDAL[m] || 0;
    return now > old ? (old ? max(4, now - old) : now) : -3; // below nothing: a repeat, see hit
  }
  if (kind === 'zone') return d.out?.record && d.out.stars ? 2 + 2 * d.out.stars : 0;
  if (kind === 'trap') return d.stars ? 2 + 2 * d.stars : 0;
  if (kind === 'chain') return d.points >= 1500 ? min(6, 1 + d.points / 5000) : 0;
  if (kind === 'dare') return 2 + (d.level || 0) + min(2, (d.row || 0) * 0.5);
  if (kind === 'battle') return d.won ? 8 : 0;
  if (kind === 'escape') return 7;
  if (kind === 'takedown') return 2;
  if (kind === 'taxi') return 2 + (d.good ? 1 : 0);
  return 0;
}
const REPEAT = [3, 2, 1, 0.5]; // the same medal again, that many times in one night
/**
 * A deed in an area. Answers {id, by, h, from, line} with what it did to the hold or your grip, or null. line: which of their lines it earned.
 * log: a list the change is written to, so that a rewind can take it back (undo)
 */
export function hit(state, id, kind, data, chapter, log) {
  if (!has(AREAS, id)) return null;
  let k = worth(kind, data);
  if (!k) return null;
  const t = open(state, kind === 'event' ? data : null);
  const repeat = k < 0;
  if (repeat) {
    if (t.z?.[0] !== t.n) t.z = [t.n, 0];
    k = REPEAT[min(t.z[1]++, 3)];
  }
  const A = AREAS[id],
    mine = t.o[id];
  if (mine) {
    const from = mine.g;
    mine.g = min(100, round(from + k));
    if (mine.g === from) return null;
    log?.push([id, 'g', from]);
    return { id, mine: true, by: mine.g - from, from, h: mine.g };
  }
  const q = t.a[id],
    open_ = inReach(state, chapter).list.includes(id);
  k *= (A.soft === kind ? 2 : A.hard === kind ? 0.5 : 1) * (open_ ? 1 : 0.5);
  const from = q.h,
    least = open_ ? 0 : min(from, CLOSED);
  q.h = max(least, round((from - k) * 10) / 10);
  if (q.h === from) return null;
  log?.push([id, 'h', from, q.s || 0]);
  return { id, by: from - q.h, from, h: q.h, line: open_ ? heard(q) : null };
}
/** Which of the crew's lines is due now: each is said once */
function heard(q) {
  const due = q.h <= 0 ? 3 : q.h <= 30 ? 2 : q.h <= 60 ? 1 : 0;
  if (due <= (q.s || 0)) return null;
  q.s = due;
  return ['low', 'low2', 'call'][due - 1];
}
/** Takes back what a deed did: an entry of its log */
export function undo(state, [id, key, was, said]) {
  const t = state.rise?.turf,
    q = key === 'g' ? t?.o[id] : t?.a[id];
  if (!q) return;
  q[key] = was;
  if (key === 'h') {
    if (said) q.s = said;
    else delete q.s;
  }
}
/** You have come into an area for the first time: their greeting, once */
export function meet(state, id, chapter) {
  const t = look(state);
  if (t.o[id] || t.a[id].m || !inReach(state, chapter).list.includes(id)) return null;
  open(state).a[id].m = 1;
  return AREAS[id].crew.hi;
}

// ---------------------------------------------------------------- nights
/** A number from 0 to 1 that is always the same for the same night: no chance is drawn while driving */
const dice = (n, k) => {
  let x = (n * 374761393 + k * 668265263) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
/** How long yours hold: a crew of your own (js/crew.js) keeps raids further apart and makes them cost less */
export const crewHelp = state => min(4, members(state)?.length || 0);
/** Has a night gone by? Then rent is laid out, a raid comes nearer or a new one is called. Answers with the news, or null */
export function night(state) {
  const t = state.rise?.turf;
  if (!t) return null;
  const km = state.stats?.km || 0,
    day = today();
  if (km < t.km) t.km = round(km); // a second round or an older save
  if (km - t.km < NIGHT_KM && day === t.day) return null;
  t.km = round(km);
  t.day = day;
  t.n++;
  const mine = Object.keys(t.o);
  for (const id of mine) if (t.r?.a !== id) t.o[id].w = min(CAP, t.o[id].w + 1); // whoever is under threat pays nobody
  const news = { n: t.n, rent: waiting(state) };
  if (t.r) {
    if (--t.r.left <= 0) news.lost = giveWay(state);
    else news.soon = t.r;
  } else if (mine.length > 1 && t.n >= t.next) {
    // whoever still holds something next door; when nobody does, the ones who had it
    const able = mine.filter(id => t.o[id].g > LEAST),
      a = able[floor(dice(t.n, 1) * able.length)];
    if (a) {
      const by = AREAS[a].near.filter(id => !t.o[id]);
      t.r = { a, by: by.length ? by[floor(dice(t.n, 2) * by.length)] : a, left: ANSWER };
      news.raid = t.r;
    }
  }
  return news;
}
const rest = state => {
  const t = state.rise.turf;
  t.r = null;
  t.next = t.n + (t.f ? 7 : 4) + floor(crewHelp(state) / 2) + floor(dice(t.n, 3) * 3);
};
/** They got what they came for: some of your grip and the rent that lay there. Never the area */
function giveWay(state) {
  const t = state.rise.turf,
    { a, by } = t.r,
    o = t.o[a],
    cost = LOSS - 5 * crewHelp(state),
    from = o.g;
  o.g = max(LEAST, o.g - cost);
  o.w = 0;
  t.l++;
  rest(state);
  return { a, by, g: o.g, cost: from - o.g };
}

// ---------------------------------------------------------------- the races
const SKILL = { loop: [0.815, 0.845], city: [0.885, 0.918], hill: [0.84, 0.895] };
/**
 * A race as js/rise-ui.js `race` wants it. what: 0, 1, 2 the short ones, 'boss', 'raid', or 'final' as the area.
 * eventById: only for races that borrow the place of an event
 */
export function raceOf(state, id, what) {
  const A = id === 'final' ? FINAL : AREAS[id],
    t = look(state),
    raid = what === 'raid',
    by = raid && t.r ? t.r.by : id,
    boss = what === 'boss' || id === 'final';
  // whoever comes for yours sends their best driver to the first road of that area with two cars on it
  const own = raid ? A.runs.find(r => r.type === 'duel') : boss ? A.boss : A.runs[what],
    foes = raid ? [crewOf(by) === A.crew ? A.boss.foes[0] : AREAS[by].boss.foes[0]] : own.foes,
    like = typeof own.like === 'string' ? EVENTS.find(e => e.id === own.like) : own.like,
    where = like.city ? 'city' : like.road && like.di !== 3 ? 'hill' : 'loop',
    ch = id === 'final' ? 5 : A.ch,
    skill = SKILL[where][boss ? 1 : 0] + (ch - 1) * 0.005 + (raid ? 0.01 : 0);
  return {
    part: 'turf',
    like: own.like,
    type: own.type,
    name: raid ? 'Hold ' + A.name : own.name,
    jp: raid ? '防衛戦' : own.jp,
    rivals: foes,
    skill,
    hand: boss ? 0.98 : 0.94,
    chapter: boss ? 4 : 3,
    data: { a: id, w: what, by },
    // every clock has a gold time of its own to be kept (campaign.js parFn)
    ...(own.type === 'duel' || own.type === 'race' ? {} : { id: `turf-${id}-${what}` }),
    ...own.more,
  };
}
/** Metres of a race, for the card */
export const lengthOf = race => (typeof race.like === 'string' ? EVENTS.find(e => e.id === race.like) : race.like).dist;
/** What a race pays the first time, or now: {cash, fans}. Nothing for one that is won already */
export function prize(state, id, what, pct = 100) {
  const t = look(state);
  if (id === 'final') return t.f ? { cash: 0, fans: 0 } : { cash: byRules(FINAL_PAY, pct), fans: 9000 };
  const n = AREAS[id].ch - 1;
  if (what === 'raid')
    return t.r?.a === id
      ? { cash: byRules(round((PAY.run[n] * 0.6) / 10000) * 10000, pct), fans: round(FANS.run[n] * 0.6) }
      : { cash: 0, fans: 0 };
  if (t.o[id] || (what !== 'boss' && t.a[id].c & (1 << what))) return { cash: 0, fans: 0 };
  const k = what === 'boss' ? 'boss' : 'run';
  return { cash: byRules(PAY[k][n], pct), fans: FANS[k][n] };
}
/** Why a race cannot be driven now, or null */
export function why(state, id, what, chapter) {
  const t = look(state);
  if (id === 'final')
    return { areas: 'Take all twelve areas first', story: 'They only race whoever has won Moonrise', done: 'Already won', yes: null }[
      ready(state, id, chapter)
    ];
  if (what === 'raid') return t.r?.a === id ? null : 'Nobody is coming';
  if (t.o[id]) return 'Already yours';
  if (!inReach(state, chapter).list.includes(id)) return 'Take an area next to it first';
  if (what === 'boss') return t.a[id].h > 0 ? 'Bring their hold down to nothing first' : null;
  return t.a[id].c & (1 << what) ? 'Already won' : null;
}
/**
 * A race is over. Pays once, and once only: what the race stands for is looked up again here. Answers with what came of it:
 * {kind: 'run'|'boss'|'raid'|'final', won, cash, fans, from, h, call, all}
 */
export function settle(state, { a: id, w: what }, won, chapter, pct = 100) {
  const t = open(state),
    kind = id === 'final' ? 'final' : typeof what === 'number' ? 'run' : what,
    none = { kind, id, won, cash: 0, fans: 0 };
  if (why(state, id, what, chapter)) return { ...none, stale: true };
  if (kind === 'raid') {
    const by = t.r.by;
    if (!won) return { ...none, by, ...giveWay(state) };
    const p = prize(state, id, what, pct),
      o = t.o[id],
      from = o.g;
    o.g = min(100, o.g + RESCUE);
    t.k++;
    rest(state);
    give(state, p);
    return { ...none, ...p, by, from, g: o.g };
  }
  if (!won) return none;
  const p = prize(state, id, what, pct);
  give(state, p);
  if (kind === 'final') {
    t.f = 1;
    return { ...none, ...p };
  }
  if (kind === 'boss') {
    delete t.a[id];
    t.o[id] = { g: 100, w: 1 };
    if (t.next < t.n + 3) t.next = t.n + 3; // some peace first
    return { ...none, ...p, all: all(t) };
  }
  const q = t.a[id],
    from = q.h;
  q.c |= 1 << what;
  q.h = max(0, round((q.h - CUTS[what]) * 10) / 10);
  return { ...none, ...p, from, h: q.h, line: heard(q) };
}
function give(state, p) {
  state.cash += p.cash;
  state.fans += p.fans;
}
/** Everyone who races for a crew: names for the cards */
export const foesOf = race => race.foes.map(id => RIVALS[id].name);
