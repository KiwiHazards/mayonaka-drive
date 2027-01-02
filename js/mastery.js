// Car mastery (愛車): every car learns from being driven, ten levels each, and has a last test made for it. Pure data and rules (Node too).
// The screen, the road and the results are in js/mastery-ui.js; js/rise.js says what is asked of this file.
// A car counts by its model: a barn find, one won on pink slips and one from the dealer are the same car to know, so nothing is given twice,
// and what you know of a car stays when it is sold or lost.
// Saved as state.rise.mastery = { v: 1, c: { momo: { x: points, g: level reached, p: 1 or 2 (picked at level 5), m: 1 mastered,
// s: 1 the test has been looked at, f: 1 plate frame taken off } } }, from the first metres driven.
import { BUY_IDS, recordOf } from './carlist.js';
import { MYTHS, isMyth } from './myths.js';
import { modelOf } from './finds.js';
import { goals } from './carbook.js';
import { say } from './perks.js';
import { part } from './rise.js';

/** Points at which each level is reached: the first in two minutes, the tenth in about forty of mixed driving */
export const AT = [0, 40, 120, 250, 430, 660, 950, 1300, 1720, 2200, 2750];
export const TOP = 10,
  FULL = AT[TOP],
  PAINT = 15;
/** All cars with a page on the shelf. The three nobody sells come last and are not asked for by "every car" */
export const IDS = [...BUY_IDS, ...MYTHS.map(m => m.id)];
export const SHELF = BUY_IDS;

// ---------------------------------------------------------------- what cars like
/** What a car learns twice as fast from: two of these each */
export const LIKES = {
  slide: { name: 'Long slides', jp: '横滑り' },
  near: { name: 'Near misses', jp: 'すれすれ' },
  speed: { name: 'High speed', jp: '高速' },
  tofu: { name: 'Careful deliveries', jp: '配達' },
  police: { name: 'Shaking the police', jp: '逃走' },
  race: { name: 'Races and battles', jp: '勝負' },
  pass: { name: 'Mountain roads', jp: '峠' },
  town: { name: 'City streets', jp: '市街' },
  rain: { name: 'Rain and snow', jp: '雨と雪' },
  clean: { name: 'Clean kilometres', jp: '無傷' },
};
/** What is learnt from what. Everything a liked thing has to do with counts twice */
export const GAIN = {
  km: 10, // in a car of 200 km/h; a faster one covers more ground and gets less for each
  clean: 4, // a kilometre without a knock (js/clean.js)
  slide: 1 / 90, // for each point of a drift
  near: 2.5,
  takedown: 25,
  chain: 1 / 130, // of a banked chain's points
  chainMost: 120,
  medal: { gold: 130, silver: 100, bronze: 80 },
  tried: 35,
  first: 40, // the first time an event is won
  battle: 90,
  lost: 30,
  star: 14, // at a speed trap or in a zone, for each new star
  escape: 45, // for each level of heat
  dare: 30,
  taxi: 50,
  job: 90,
};

// ---------------------------------------------------------------- the effects
/** The size of each effect at its first step (js/perks.js) */
const UNIT = {
  hurt: -0.06,
  ram: 0.1,
  mend: 0.05,
  limp: 1,
  chain: 0.12,
  forgive: 1,
  points: 0.07,
  slidenos: 0.18,
  exit: 0.05,
  sight: -0.06,
  hide: -0.07,
  tool: -0.07,
  bounty: 0.1,
  draft: 0.08,
  nearnos: 0.18,
  nitro: 0.06,
  repair: -0.09,
  bay: 0.12,
  rumour: 0.12,
  cash: 0.05,
  fans: 0.05,
  xp: 0.1,
};
const whole = id => UNIT[id] === 1,
  size = (id, k) => (whole(id) ? 1 : Math.round(UNIT[id] * k * 1000) / 1000);
/** How strong the car's own effect is by level, and the one you pick */
const OWN = lv => (lv >= 7 ? 2 : lv >= 2 ? 1 : 0),
  PICKED = lv => (lv >= 9 ? 2.5 : lv >= 5 ? 1.5 : 0);

// ---------------------------------------------------------------- the cars
/**
 * own: its effect. pick: the two to choose from at level 5. likes: see LIKES. horn: [notes in Hz], step: seconds from one to the next (0: together).
 * pipe: what is heard when the gas is let go, pop or flutter. hello: what it says at level 1, done: what it says when it is mastered.
 * test: the last test. like: the event whose place it borrows (js/rise-ui.js `race`), goal: what is asked, in a few words.
 *   pace: how much of a good driver's time is allowed. target: points or metres. skill, hand: the rival, and their car beside yours
 */
const CARS = {
  momo: {
    own: 'nearnos',
    pick: ['chain', 'cash'],
    likes: ['town', 'tofu'],
    horn: [659, 784],
    step: 0.13,
    pipe: 'flutter',
    hello: 'It starts on the first turn of the key now. It did not do that for the last owner.',
    done: 'Nobody laughs at the little one any more. A few of them have moved over to let it pass.',
    test: {
      like: 'street1',
      type: 'race',
      name: 'Lunchbox cup',
      jp: '弁当箱カップ',
      rivals: ['riku', 'taichi', 'saeko'],
      fleet: 'momo',
      skills: { riku: 0.84, taichi: 0.86, saeko: 0.88 },
      hand: 0.96,
      goal: 'Four Momos, four corners a lap, empty streets. Come first.',
    },
  },
  tsubame: {
    own: 'slidenos',
    pick: ['points', 'repair'],
    likes: ['pass', 'slide'],
    horn: [587, 740],
    step: 0,
    pipe: 'pop',
    hello: 'The steering goes light just before the tail does. That is it telling you.',
    done: 'A swallow turns in its own length and is gone. So, now, do you.',
    test: {
      like: 'pass5',
      type: 'duel',
      name: 'Turn of the swallow',
      jp: '燕返し',
      rivals: ['haruka'],
      skill: 0.87,
      hand: 0.95,
      goal: 'Down Tsukimi Pass against Haruka. First to the foot of it.',
    },
  },
  royale: {
    own: 'cash',
    pick: ['hurt', 'fans'],
    likes: ['clean', 'tofu'],
    horn: [349, 440, 523],
    step: 0,
    pipe: 'pop',
    hello: 'You have found the seat position. There is only one, and it is the last one you try.',
    done: 'Gen opened the door for you. He has never done that for anybody who was not paying.',
    test: {
      like: 'duel3',
      type: 'duel',
      name: 'Last fare of the night',
      jp: '最後の客',
      rivals: ['gen'],
      closed: true,
      traffic: 0,
      skill: 0.83,
      hand: 0.925,
      goal: 'One lap of the empty city against Gen, saloon against saloon.',
    },
  },
  kagero: {
    own: 'points',
    pick: ['forgive', 'exit'],
    likes: ['slide', 'town'],
    horn: [494, 622],
    step: 0,
    pipe: 'flutter',
    hello: 'It leans on the outside back wheel and waits for you to say something.',
    done: 'Heat over the road, a shape in it, and then only the smoke. That was you.',
    test: {
      like: 'pass2',
      type: 'drift',
      name: 'Heat on the bends',
      jp: '陽炎立つ',
      target: 1500,
      goal: 'Slide up the bends of the pass, two minutes at most.',
    },
  },
  suisei: {
    own: 'draft',
    pick: ['nitro', 'nearnos'],
    likes: ['speed', 'race'],
    horn: [698, 880],
    step: 0,
    pipe: 'pop',
    hello: 'Past seven thousand it stops shouting and starts to sing. Leave it there.',
    done: 'A comet comes by once in a lifetime. This one comes by every night at about two.',
    test: {
      like: 'lap5',
      type: 'time',
      name: 'Orbit',
      jp: '彗星の軌道',
      pace: 1.05,
      goal: 'One lap of the closed ring against the clock.',
    },
  },
  raiden: {
    own: 'hurt',
    pick: ['ram', 'bay'],
    likes: ['rain', 'race'],
    horn: [294, 370, 440],
    step: 0,
    pipe: 'flutter',
    hello: 'Four wheels pull, and all four have started to pull for you.',
    done: 'Thunder comes after the light. By the time they heard you, you had gone.',
    test: {
      like: 'boss4',
      type: 'duel',
      name: 'Thunder in the tunnels',
      jp: '雷鳴',
      rivals: ['tetsuya'],
      laps: 1,
      rain: true,
      closed: true,
      traffic: 0,
      skill: 0.83,
      hand: 0.91,
      goal: 'One wet lap against Tetsuya, thunder god against thunder god.',
    },
  },
  gekko: {
    own: 'nitro',
    pick: ['draft', 'tool'],
    likes: ['speed', 'police'],
    horn: [440, 554, 659],
    step: 0,
    pipe: 'pop',
    hello: 'It does not flatter you. It has started to forgive you, which is better.',
    done: 'Sayo says there are two moons over the bay tonight, and that she only drove one of them.',
    test: {
      like: 'final',
      type: 'duel',
      name: 'Two moons',
      jp: '二つの月',
      rivals: ['sayo'],
      laps: 1,
      rain: false,
      skill: 0.77,
      hand: 0.933,
      goal: 'One closed lap from the bay against Sayo, moonlight against moonlight.',
    },
  },
  hakobi: {
    own: 'repair',
    pick: ['sight', 'cash'],
    likes: ['tofu', 'slide'],
    horn: [392, 330],
    step: 0.2,
    pipe: 'pop',
    hello: 'It knows the way to the tofu shop. You only have to not argue.',
    done: 'The goat got out at the bottom, looked back at the mountain once, and asked to go again.',
    test: {
      like: 'pass3',
      type: 'tofu',
      name: 'One goat, whole',
      jp: '山羊をそっと',
      traffic: 0,
      closed: true,
      pace: 1.0,
      goal: 'Down the pass with a tray of tofu and no brakes to speak of. Spill nothing that matters, and be on time.',
    },
  },
  shirakaba: {
    own: 'hurt',
    pick: ['mend', 'repair'],
    likes: ['rain', 'clean'],
    horn: [330, 415],
    step: 0,
    pipe: 'flutter',
    hello: 'There is still a stethoscope hook by the mirror. It has begun to feel like yours.',
    done: 'The doctor heard about the time. She says she once did it quicker, and that you must never tell anyone.',
    test: {
      like: 'call4',
      type: 'time',
      name: 'House call',
      jp: '往診',
      to: { name: 'the ward in Shinjuku', jp: '新宿の病院' },
      traffic: 0.1,
      rain: true,
      pace: 1.5,
      goal: 'Across the wet city to a ward in Shinjuku. Somebody is waiting for the doctor.',
    },
  },
  shinkiro: {
    own: 'exit',
    pick: ['slidenos', 'fans'],
    likes: ['slide', 'speed'],
    horn: [523, 659, 784],
    step: 0,
    pipe: 'pop',
    hello: 'You have stopped looking at it over your shoulder when you walk away. No, you have not.',
    done: 'There is a new poster in the shop window. It is out of focus, sideways, and it is you.',
    test: {
      like: 'daikoku2',
      type: 'drift',
      name: 'The angle on the poster',
      jp: 'ポスターの角度',
      target: 4200,
      goal: 'Down the loop to Daikoku in one long slide, as it hangs on the wall.',
    },
  },
  kamome: {
    own: 'fans',
    pick: ['rumour', 'chain'],
    likes: ['pass', 'clean'],
    horn: [784, 988],
    step: 0.1,
    pipe: 'pop',
    hello: 'You left the roof at home again and it did not rain. It is starting to trust you.',
    done: 'A gull kept level with you the whole way along the water. At the last bend it gave up.',
    test: {
      like: 'shonan2',
      type: 'time',
      name: 'Level with the gulls',
      jp: '鴎と並んで',
      traffic: 0,
      pace: 0.93,
      goal: 'Along the Shonan coast with nothing over your head but the morning.',
    },
  },
  kirara: {
    own: 'nearnos',
    pick: ['hide', 'chain'],
    likes: ['town', 'near'],
    horn: [622, 831],
    step: 0.1,
    pipe: 'pop',
    hello: 'You lifted in the corner and the tail came round. You both laughed.',
    done: 'Sixteen valves, one shopping bag, not an egg broken. The whole of Shibuya saw it.',
    test: {
      like: 'shibuya3',
      type: 'time',
      name: 'Five minutes to closing',
      jp: '閉店五分前',
      to: { name: 'the shop on the hill', jp: '坂の上の店' },
      traffic: 0.1,
      pace: 1.08,
      goal: 'Through Shibuya to a shop that is about to shut.',
    },
  },
  fubuki: {
    own: 'slidenos',
    pick: ['points', 'repair'],
    likes: ['slide', 'rain'],
    horn: [277, 349],
    step: 0,
    pipe: 'pop',
    hello: 'You turned in early and waited for it. That is all it ever wanted.',
    done: 'Two old cars came down out of the snow, and Isao took his cap off to the one in front.',
    test: {
      like: 'kuro6',
      type: 'duel',
      name: 'Two blizzards',
      jp: '吹雪二台',
      rivals: ['isao'],
      skill: 0.91,
      hand: 0.95,
      goal: 'Down Mt Kurokami in the snow against Isao, in a car like yours.',
    },
  },
  inazuma: {
    own: 'hurt',
    pick: ['bay', 'exit'],
    likes: ['rain', 'pass'],
    horn: [370, 466],
    step: 0,
    pipe: 'flutter',
    hello: 'It is happiest on the worst road you can find. So you have started to look for them.',
    done: 'Fourth gear, on snow, in the dark. The other four thousand nine hundred never knew.',
    test: {
      like: 'kuro3',
      type: 'time',
      name: 'Snow stage',
      jp: '雪のステージ',
      pace: 1.03,
      to: { name: 'Stage finish', jp: 'フィニッシュ' },
      goal: 'Up Mt Kurokami, past the snow line, against the clock.',
    },
  },
  miyabi: {
    own: 'draft',
    pick: ['cash', 'nitro'],
    likes: ['speed', 'clean'],
    horn: [330, 415, 494],
    step: 0,
    pipe: 'flutter',
    hello: 'The dashboard said good evening before you had touched anything. It has never done that before.',
    done: 'Chiaki turned her music down at the last corner. She only does that for people she means to remember.',
    test: {
      like: 'miyabi1',
      type: 'duel',
      name: 'The long way home',
      jp: '遠回りの帰り道',
      rivals: ['chiaki'],
      closed: true,
      traffic: 0,
      skill: 0.84,
      hand: 0.97,
      goal: 'One lap against Chiaki after the club has closed.',
    },
  },
  yadokari: {
    own: 'sight',
    pick: ['chain', 'ram'],
    likes: ['slide', 'police'],
    horn: [440, 392, 440],
    step: 0.14,
    pipe: 'flutter',
    hello: 'The futon slides, the surfboard slides, the van slides. You have found the rhythm.',
    done: 'Seven seats over open water. The harbour master has written to say he does not believe it.',
    test: {
      like: 'jump1',
      type: 'jump',
      name: 'The hermit crab flies',
      jp: '宿ごと飛ぶ',
      target: 62,
      goal: 'The bridge is up for a ship. Take the van over it.',
    },
  },
  tempesta: {
    own: 'nitro',
    pick: ['fans', 'ram'],
    likes: ['speed', 'race'],
    horn: [392, 494, 587, 784],
    step: 0,
    pipe: 'pop',
    hello: 'You still cannot see behind you. You have stopped needing to.',
    done: 'Four of them left with you and none of them saw anything but the back of it.',
    test: {
      like: 'race5',
      type: 'race',
      name: 'Storm over the ring',
      jp: '環状の嵐',
      rivals: ['kuga', 'emi', 'shin', 'sayo'],
      laps: 1,
      skills: { kuga: 0.76, emi: 0.76, shin: 0.76, sayo: 0.74 },
      hand: 0.92,
      goal: 'One closed lap against four of the quickest. Come first.',
    },
  },
  falkner: {
    own: 'exit',
    pick: ['points', 'tool'],
    likes: ['pass', 'slide'],
    horn: [466, 587],
    step: 0,
    pipe: 'flutter',
    hello: 'You stayed on the gas when everything said lift. It noticed.',
    done: 'Kuga has gone back to the quay. He says he may have to order himself a harder one.',
    test: {
      like: 'kirara1',
      type: 'duel',
      name: 'Do as the importer does',
      jp: '輸入元の手本',
      rivals: ['kuga'],
      skill: 0.82,
      hand: 0.95,
      goal: 'Right angles downtown against Kuga: brake straight, turn, stay on the gas.',
    },
  },
  stallion: {
    own: 'ram',
    pick: ['limp', 'slidenos'],
    likes: ['slide', 'police'],
    horn: [262, 330, 392],
    step: 0,
    pipe: 'pop',
    hello: 'You rested an arm on the door and it settled into the lane by itself. Nearly.',
    done: 'Seven litres of smoke are still hanging over the bay. The ships are sounding their horns at it.',
    test: {
      like: 'drift4',
      type: 'drift',
      name: 'Seven litres of smoke',
      jp: '七リッターの煙',
      target: 5000,
      goal: 'Slide it over the closed bridge until they can see the smoke from Yokohama.',
    },
  },
  tengu: {
    own: 'nitro',
    pick: ['draft', 'hurt'],
    likes: ['speed', 'race'],
    horn: [587, 740, 880],
    step: 0,
    pipe: 'pop',
    hello: 'At two hundred and fifty it went quiet, and you understood what it had been waiting for.',
    done: 'It ran a day and a night once. For two laps tonight it thought it was still there.',
    test: {
      like: 'zero3',
      type: 'time',
      name: 'The twenty-fifth hour',
      jp: '二十五時',
      pace: 1.14,
      goal: 'Two closed laps of the ring, as fast as the day it was built for.',
    },
  },
  oni: {
    own: 'bay',
    pick: ['exit', 'hurt'],
    likes: ['pass', 'rain'],
    horn: [311, 392, 466],
    step: 0,
    pipe: 'flutter',
    hello: 'Above four thousand it wakes up. It has stopped being angry about it.',
    done: 'Natsuki closed the notebook. The stage has been driven, and there was somebody to read to.',
    test: {
      like: 'tama1',
      type: 'duel',
      name: 'Left four, tightens',
      jp: '左四、奥きつい',
      rivals: ['natsuki'],
      closed: true,
      skill: 0.89,
      hand: 0.95,
      goal: 'Round the dark lake against Natsuki, who has the notes by heart.',
    },
  },
  mame: {
    own: 'sight',
    pick: ['nearnos', 'forgive'],
    likes: ['near', 'town'],
    horn: [831, 1047],
    step: 0.08,
    pipe: 'flutter',
    hello: 'You no longer get into it. You put it on without looking.',
    done: 'Through the eye of the needle, both doors shut, and not one cone has moved.',
    test: {
      like: 'daikoku1',
      type: 'time',
      name: 'Eye of the needle',
      jp: '針の穴',
      pace: 1.05,
      goal: 'The gates between the containers. Leave the cones where they are.',
    },
  },
  // the armoured cars of Tekkotsu Works (js/cars/armour.js)
  kabuto: {
    own: 'limp',
    pick: ['ram', 'repair'],
    likes: ['town', 'race'],
    horn: [330, 415],
    step: 0.1,
    pipe: 'pop',
    hello: 'You have stopped saying sorry when it touches something. So has it.',
    done: 'Four beetles went up the branch. One is still sitting there, and it is yours.',
    test: {
      like: 'street3',
      type: 'race',
      name: 'Top of the branch',
      jp: '枝の上',
      rivals: ['riku', 'taichi', 'saeko'],
      fleet: 'kabuto',
      skills: { riku: 0.81, taichi: 0.83, saeko: 0.85 },
      hand: 0.95,
      goal: 'Four Kabuto, two laps of the outer streets. Come first.',
    },
  },
  tsumuji: {
    own: 'points',
    pick: ['slidenos', 'hurt'],
    likes: ['slide', 'near'],
    horn: [523, 622],
    step: 0,
    pipe: 'flutter',
    hello: 'The first time the rollers touched, you let go of the wheel. Now you lean.',
    done: 'There is a yellow line along the wall at just the height of your tail. Everybody knows whose it is.',
    test: {
      like: 'drift3',
      type: 'drift',
      name: 'Eye of the whirlwind',
      jp: 'つむじ風の目',
      target: 4500,
      goal: 'Slide it down a thousand metres of expressway, and keep it turning.',
    },
  },
  inoshishi: {
    own: 'ram',
    pick: ['mend', 'bounty'],
    likes: ['police', 'race'],
    horn: [196, 247],
    step: 0,
    pipe: 'pop',
    hello: 'You meant to go round it. The car had already decided.',
    done: 'It ran straight, and it is still running. Somebody should go and fetch it before Chiba.',
    test: {
      like: 'duel1',
      type: 'duel',
      name: 'Headlong',
      jp: '猪突猛進',
      rivals: ['hideo'],
      closed: true,
      traffic: 0,
      skill: 0.84,
      hand: 0.89,
      goal: 'Down the closed expressway against Hideo. Nobody is asking you to turn much.',
    },
  },
  kamoshika: {
    own: 'forgive',
    pick: ['limp', 'exit'],
    likes: ['pass', 'rain'],
    horn: [370, 466],
    step: 0,
    pipe: 'flutter',
    hello: 'It put one wheel where there was no road and carried on. You may breathe now.',
    done: 'From the top you can see every place where the others turned back.',
    test: {
      like: 'kuro1',
      type: 'time',
      name: 'Above the last tree',
      jp: '森の上',
      pace: 1.05,
      goal: 'From the toll gate to the snow at the top of Kurokami, against the clock.',
    },
  },
  yokozuna: {
    own: 'hurt',
    pick: ['fans', 'mend'],
    likes: ['clean', 'police'],
    horn: [185, 233, 277],
    step: 0,
    pipe: 'pop',
    hello: 'It bowed a little when you braked. Only to you.',
    done: 'A grand champion is never pushed out of the ring. He leaves when the stew is ready.',
    test: {
      like: 'tofu3',
      type: 'tofu',
      name: 'Stew for the stable',
      jp: 'ちゃんこ番',
      closed: true,
      traffic: 0,
      pace: 1.2,
      goal: 'A full pot of stew for the wrestlers, over the bay in the rain. Bring it hot, and bring all of it.',
    },
  },
  yajiri: {
    own: 'draft',
    pick: ['nitro', 'repair'],
    likes: ['speed', 'clean'],
    horn: [622, 784, 932],
    step: 0,
    pipe: 'pop',
    hello: 'At three hundred it stops shaking and simply points.',
    done: 'They never heard it leave. They heard it arrive, in Yokohama.',
    test: {
      like: 'wangan1',
      type: 'time',
      name: 'The middle of the target',
      jp: '的の真ん中',
      traffic: 0,
      pace: 1.04,
      goal: 'Under the shipping lane and up to the works in Kawasaki, in one breath.',
    },
  },
  shuten: {
    own: 'ram',
    pick: ['limp', 'bounty'],
    likes: ['police', 'slide'],
    horn: [208, 262, 311],
    step: 0,
    pipe: 'flutter',
    hello: 'It has poured you a cup. You are not sure when.',
    done: 'The horns, the smoke, the laughing. By morning nobody could say which of the two was the demon.',
    test: {
      like: 'myth1',
      type: 'duel',
      name: 'Tag with a demon',
      jp: '鬼ごっこ',
      rivals: ['kiyo'],
      skill: 0.79,
      hand: 0.9,
      goal: 'One closed lap against Kiyo and her mask.',
    },
  },
  hannya: {
    own: 'hide',
    pick: ['bounty', 'tool'],
    likes: ['police', 'speed'],
    horn: [233, 277],
    step: 0.18,
    pipe: 'pop',
    hello: 'From the driver’s seat you see the back of the mask. It is calm in there.',
    done: 'They all remember her face. None of them can agree on yours.',
    test: {
      like: 'wangan2',
      type: 'time',
      name: 'Behind the stare',
      jp: '睨みの奥',
      pace: 1.0,
      goal: 'The closed Wangan line to Daikoku without once looking away.',
    },
  },
  kaguya: {
    own: 'xp',
    pick: ['fans', 'rumour'],
    likes: ['speed', 'clean'],
    horn: [523, 659, 880, 1047],
    step: 0.12,
    pipe: 'pop',
    hello: 'It hums a little when the moon is out. You have started to hum it too.',
    done: 'She was always going to go home. Tonight she decided to stay one night more.',
    test: {
      like: 'parade2',
      type: 'time',
      name: 'One night more',
      jp: 'もう一夜',
      laps: 1,
      pace: 1.1,
      goal: 'One closed lap before the moon goes down.',
    },
  },
};
/** Everything about a car, by any id of it, or null */
export const rowOf = id => {
  const m = id && modelOf(id);
  return Object.hasOwn(CARS, m) ? CARS[m] : null;
};
const mythRow = id => MYTHS.find(m => m.id === id),
  priceOf = id => (isMyth(id) ? mythRow(id).price / 4 : recordOf(id).stats.price);

/** The ten things on the way. kind: for the pictures */
export const STEPS = [
  { n: 1, name: 'First-name terms', jp: '顔なじみ', kind: 'word' },
  { n: 2, name: 'Its gift', jp: '持ち味', kind: 'own' },
  { n: 3, name: 'Something in the glovebox', jp: 'お小遣い', kind: 'money' },
  { n: 4, name: 'It clears its throat', jp: '排気音', kind: 'pipe' },
  { n: 5, name: 'Your choice', jp: '二択', kind: 'pick' },
  { n: 6, name: 'A horn of its own', jp: '警笛', kind: 'horn' },
  { n: 7, name: 'Its gift, doubled', jp: '持ち味 二倍', kind: 'own' },
  { n: 8, name: 'Silver plate frame', jp: '銀の額縁', kind: 'frame' },
  { n: 9, name: 'Your choice, stronger', jp: '二択 強化', kind: 'pick' },
  { n: 10, name: 'The last test', jp: '最後の試験', kind: 'test' },
];
/** Money at levels 3 and 9, and for the last test: by what the car costs */
export const gift = (id, lv) => {
  const p = priceOf(modelOf(id)),
    share = { 3: 0.03, 9: 0.05, 10: 0.1 }[lv];
  return share ? Math.round(Math.max(30000 * share * 33, Math.min(1500000, p * share)) / 5000) * 5000 : 0;
};
export const FANS = { 1: 150, 6: 250, 9: 400, 10: 2000 };
/** What a step gives, in one line */
export function stepText(id, n) {
  const r = rowOf(id);
  switch (n) {
    case 1:
      return `It has something to say, and ${FANS[1]} people heard you talking to it`;
    case 2:
      return say(r.own, size(r.own, 1));
    case 3:
      return `¥${gift(id, 3).toLocaleString('en-US')} you had forgotten about`;
    case 4:
      return r.pipe === 'pop' ? 'It pops and crackles when you lift off' : 'The turbo flutters when you lift off';
    case 5:
      return 'Pick one of two for the way you drive it';
    case 6:
      return `Its own horn, and ${FANS[6]} people who know it by ear`;
    case 7:
      return say(r.own, size(r.own, 2));
    case 8:
      return 'A silver frame round the number plate';
    case 9:
      return `What you picked grows, and ¥${gift(id, 9).toLocaleString('en-US')}`;
    default:
      return 'Win it and the car is mastered: both choices at once, a gold frame and its seal';
  }
}
/** The two to choose from at level 5: [{id, text}] as they are at this level */
export const picks = (id, lv = 5) => rowOf(id).pick.map(e => ({ id: e, text: say(e, size(e, PICKED(Math.max(5, lv)))) }));

/** What several masteries open together */
export const SETS = [
  { need: 3, name: 'Three keys', jp: '三本の鍵', text: 'Every car learns a third faster', learn: 1.33, perks: {} },
  {
    need: 6,
    name: 'Six keys',
    jp: '六本の鍵',
    text: 'The mechanic costs 10% less and repair bays mend 10% more',
    perks: { repair: -0.1, bay: 0.1 },
  },
  { need: 12, name: 'Twelve keys', jp: '十二本の鍵', text: '5% more money and fans on the open road', perks: { cash: 0.05, fans: 0.05 } },
  {
    need: 22, // as many as there were when it was made: cars that came later count too, and take it from nobody
    all: true,
    name: 'The whole board',
    jp: '鍵束',
    text: 'One knock in each chain is forgiven, and chains are worth 10% more',
    perks: { forgive: 1, points: 0.1 },
  },
];

// ---------------------------------------------------------------- the save
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v),
  levelAt = x => {
    let n = 0;
    while (n < TOP && x >= AT[n + 1]) n++;
    return n;
  },
  perKm = id => GAIN.km * (200 / (isMyth(id) ? mythRow(id).stats.top : recordOf(id).stats.real || recordOf(id).stats.top)) ** 0.6;

/** What driving from before mastery was counted is worth: kilometres in the car's story, sold ones too, and its page in the car book */
function before(state, id) {
  let km = 0;
  for (const where of [state?.cars, state?.sold])
    for (const k in where || {}) if (modelOf(k) === id) km += Math.min(1e5, +where[k]?.tale?.k || 0);
  const page = isMyth(id) ? [] : goals(state || {}, id),
    done = page.reduce((a, q) => a + q.have / q.need, 0);
  km = Math.max(km, page.find(q => q.kind === 'km')?.have || 0);
  const x = perKm(id) * (Math.min(km, 60) + Math.max(0, km - 60) * 0.5) + done * 65;
  return Math.round(Math.min(AT[9], x)); // the last level is always still to be driven
}
/** All of it as rows, before anything has been written */
function seed(state) {
  const c = {};
  for (const id of IDS) {
    const x = before(state, id);
    if (x >= AT[1]) c[id] = { x, g: levelAt(x) };
  }
  return c;
}
let memo = { sum: '', c: null };
const old = state => {
  // asked twice a second on the road, and only until the first metre is driven
  const sum = JSON.stringify([state?.book, Object.entries(state?.cars || {}).map(([k, c]) => [k, c?.tale?.k])]);
  if (memo.sum !== sum) memo = { sum, c: seed(state) };
  return memo.c;
};
const rowsIn = state => state?.rise?.mastery?.c || old(state),
  held = (state, id) => rowsIn(state)[id && modelOf(id)] || null;
/** Its part of the save, made now if there is none. `news.old`: levels that came with it, whose gifts are due */
export function open(state) {
  const now = part(state, 'mastery');
  if (now) return { rows: now.c, old: null };
  const c = seed(state),
    due = { cars: 0, cash: 0, fans: 0 };
  for (const id in c) {
    due.cars++;
    for (let n = 1; n <= c[id].g; n++) pay(state, id, n, due);
  }
  part(state, 'mastery', { v: 1, c });
  return { rows: c, old: due.cars ? due : null };
}
function pay(state, id, n, into) {
  const cash = gift(id, n),
    fans = FANS[n] || 0;
  state.cash += cash;
  state.fans += fans;
  into.cash += cash;
  into.fans += fans;
}

/** How well you know a car: 0 to 10. A level reached is kept, whatever a rewind takes back */
export function levelOf(state, id) {
  const r = held(state, id);
  return r ? Math.max(r.g || 0, levelAt(r.x || 0)) : 0;
}
export const mastered = (state, id) => !!held(state, id)?.m;
/** How many are mastered. all: only those that can be bought */
export const count = (state, all) => (all ? SHELF : IDS).filter(id => mastered(state, id)).length;
const reached = (state, s) => count(state, s.all) >= s.need;
export const sets = state => SETS.map(s => ({ ...s, have: Math.min(s.need, count(state, s.all)), open: reached(state, s) }));
/** Everything a screen wants to know of one car */
export function standing(state, id) {
  const r = held(state, id) || {},
    lv = levelOf(state, id),
    x = Math.min(FULL, r.x || 0),
    a = AT[lv],
    b = AT[Math.min(TOP, lv + 1)];
  return {
    id: modelOf(id),
    lv,
    x,
    share: lv >= TOP ? 1 : Math.max(0, Math.min(1, (x - a) / (b - a))), // of the way to the next level
    left: Math.max(0, Math.ceil(b - x)),
    pick: r.p || 0,
    mastered: !!r.m,
    ready: lv >= TOP && !r.m,
    choose: lv >= 5 && !r.p && !r.m,
    seen: !!r.s,
    frameOff: !!r.f,
  };
}
/** A car of this model in the garage: the one being driven if it is one, or null */
export const ownedOf = (state, id) => {
  const m = modelOf(id),
    all = Object.keys(state.cars || {}).filter(k => modelOf(k) === m);
  return all.includes(state.current) ? state.current : all.find(k => k === m) || all[0] || null;
};

/** What the car being driven has learnt. tags: what it has to do with (LIKES). Returns {id, from, to} when a level was reached */
export function learn(state, amount, tags = [], car = state.current) {
  const id = car && modelOf(car),
    r = rowOf(id);
  if (!r || !(amount > 0) || !Number.isFinite(amount)) return null;
  const { rows, old: due } = open(state),
    row = (rows[id] ||= { x: 0, g: 0 }),
    from = row.g,
    k = (tags.some(t => r.likes.includes(t)) ? 2 : 1) * (SETS[0].learn && reached(state, SETS[0]) ? SETS[0].learn : 1);
  if (row.x < FULL) row.x = Math.min(FULL, row.x + Math.min(400, amount * k));
  const to = levelAt(row.x),
    out = { id, from, to: Math.max(from, to), cash: 0, fans: 0, old: due };
  for (let n = from + 1; n <= to && n < TOP; n++) pay(state, id, n, out); // what comes with the tenth is won in the test
  if (to > from) row.g = to;
  return to > from || due ? out : null;
}
export const kmWorth = perKm;

/** The choice of level 5, 1 or 2. It may be changed at any time */
export function choose(state, id, n) {
  if (![1, 2].includes(n) || levelOf(state, id) < 5) return false;
  const { rows } = open(state);
  rows[modelOf(id)].p = n;
  return true;
}
/** The test has been looked at: no more red dot for it */
export function look(state, id) {
  const s = standing(state, id);
  if (!s.ready || s.seen) return false;
  open(state).rows[s.id].s = 1;
  return true;
}
/** The plate frame off or on again */
export function toggleFrame(state, id) {
  const s = standing(state, id);
  if (s.lv < 8) return false;
  const row = open(state).rows[s.id];
  if (row.f) delete row.f;
  else row.f = 1;
  return true;
}
/** The last test is won: pays once. Returns {first, cash, fans, paint, set}, or null when it was not open */
export function master(state, id) {
  const s = standing(state, id);
  if (s.lv < TOP) return null;
  if (s.mastered) return { first: false, cash: 0, fans: 0, paint: false, set: null };
  const had = SETS.filter(x => reached(state, x)).length,
    out = { first: true, cash: 0, fans: 0, paint: !paints(state).length, set: null };
  open(state).rows[s.id].m = 1;
  pay(state, s.id, 10, out);
  const now = SETS.filter(x => reached(state, x));
  if (now.length > had) out.set = now.at(-1);
  return out;
}

const HAS = { p: [1, 2], m: [1], s: [1], f: [1] };
/** The saved part made safe */
export function clean(raw) {
  if (!isObj(raw) || !isObj(raw.c)) return null;
  const c = {};
  for (const id of IDS) {
    const r = Object.hasOwn(raw.c, id) ? raw.c[id] : null;
    if (!isObj(r)) continue;
    const num = (v, most) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(most, v)) : 0),
      row = { x: num(r.x, FULL), g: Math.floor(num(r.g, TOP)) };
    for (const k in HAS) if (HAS[k].includes(r[k])) row[k] = r[k];
    if (row.g < 5) delete row.p;
    if (row.g < 8) delete row.f;
    if (row.g < TOP) (delete row.m, delete row.s);
    c[id] = row;
  }
  return { v: 1, c };
}

/** The effects of a car at a level: [[effect, size]] */
export function effectsOf(id, lv, pick, done) {
  const r = rowOf(id),
    out = [];
  if (!r) return out;
  if (OWN(lv)) out.push([r.own, size(r.own, OWN(lv))]);
  const k = done ? PICKED(9) : PICKED(lv);
  r.pick.forEach((e, i) => k && (done || pick === i + 1) && out.push([e, size(e, k)]));
  return out;
}
/** Those of the car being driven, and what all masteries open together */
export function perks(state) {
  if (!state) return null;
  const out = {},
    add = (id, n) => (out[id] = (out[id] || 0) + n),
    s = state.current ? standing(state, state.current) : null;
  if (s) for (const [id, n] of effectsOf(s.id, s.lv, s.pick, s.mastered)) add(id, n);
  for (const x of SETS) if (Object.keys(x.perks).length && reached(state, x)) for (const id in x.perks) add(id, x.perks[id]);
  return out;
}
export const paints = state => (count(state) ? [PAINT] : []);
/** The number plate's frame: 3 silver, 4 gold, 0 none (js/fitted.js) */
export function frameOf(state, id) {
  const s = standing(state, id);
  return s.frameOff ? 0 : s.mastered ? 4 : s.lv >= 8 ? 3 : 0;
}
/** One short line for the garage and the dealer, or '' for a car you have not begun to know */
export function lineOf(state, id) {
  const s = standing(state, id);
  if (!rowOf(id)) return '';
  if (s.mastered) return 'Mastered';
  if (s.ready) return 'Its last test is open';
  if (s.choose) return `You know it: level ${s.lv}, and something to choose`;
  return s.lv ? `You know it: level ${s.lv} of ${TOP}` : `Learns twice as fast from ${likesText(id)}`;
}
export const likesText = id =>
  rowOf(id)
    .likes.map(k => LIKES[k].name.toLowerCase())
    .join(' and ');
/** Cars where something waits: a choice, or a test nobody has looked at yet */
export const waiting = state =>
  IDS.filter(id => {
    const s = standing(state, id);
    return (s.choose || (s.ready && !s.seen)) && ownedOf(state, id);
  });

// what the event it borrows has for itself alone
const PLAIN = Object.fromEntries(
  ['from', 'duty', 'unit', 'train', 'fleet', 'keen', 'skills', 'myth', 'secret', 'shadow', 'least'].map(k => [k, undefined]),
);
/** The last test, ready for `race` of js/rise-ui.js: what it borrows and what it asks */
export function testOf(id) {
  const m = modelOf(id),
    t = CARS[m].test,
    { goal, pace, target, ...more } = t;
  return {
    part: 'mastery',
    chapter: 3,
    ...PLAIN,
    ...more,
    id: 'mastery-' + m, // its own ghost, and no other race's time
    ...(target ? { target: [target, target, target] } : {}),
    data: { car: m, pace, target, goal },
  };
}
/** Was it won? won: what the game says (a duel or race won, anything else driven to its end) */
export function judge(ev, won, res = {}) {
  if (!won) return false;
  if (ev.type === 'time' || ev.type === 'tofu') return res.time > 0 && res.time <= ev.times[0];
  if (ev.type === 'drift' || ev.type === 'jump') return res.score >= ev.data.target;
  return true;
}
