// House rules (掟): how hard the driving is, and what that does to the money. Every rule adds to or takes from one figure, the pay rate
// (歩合), 100 % with the standard rules. A rule counts only where it matters: rivals not in a time trial, rewinds not where there are none.
// The rules change only between events, never in one. Pure data and sums, so Node reads it too; the screen is js/rules-ui.js.
import { boostFits } from './slideboost.js';

/** Rules whose part of the game is not built yet: neither shown, paid nor saved. Take an id out when its part is there */
const WAITING = [];
/** The headings of the screen: [id, English, Japanese] */
export const GROUPS = [
  ['others', 'The others', '相手と街'],
  ['car', 'Your car', '車'],
  ['damage', 'Damage', '損傷'],
  ['driver', 'You', '運転手'],
];
/** The rules in the order of the screen. Each option: [id, name, per cent, what it does]. The first with 0 is the standard one */
export const RULES = [
  {
    id: 'rivals',
    group: 'others',
    name: 'Rivals',
    jp: '相手',
    in: 'in races, duels and battles',
    options: [
      ['easy', 'Relaxed', -25, 'They drive 4% slower.'],
      ['normal', 'Standard', 0, 'As they have always been.'],
      ['hard', 'Hard', 20, 'They drive 2% faster.'],
      ['demon', 'Demon', 40, 'They drive 4% faster.'],
    ],
  },
  {
    id: 'traffic',
    group: 'others',
    name: 'Traffic',
    jp: '交通',
    in: 'wherever there is traffic',
    options: [
      ['light', 'Light', -5, 'Half as many cars.'],
      ['normal', 'Standard', 0, 'As it has always been.'],
      ['heavy', 'Heavy', 10, 'Over half as many again, as far as the road holds them.'],
    ],
  },
  {
    id: 'police',
    group: 'others',
    name: 'Police',
    jp: '警察',
    in: 'on the open road',
    options: [
      ['off', 'Off', -20, 'Nobody chases you on the open road.'],
      ['soft', 'Lenient', -10, 'They come less often, drive slower and give up sooner.'],
      ['on', 'Standard', 0, 'They are about.'],
      ['strict', 'Strict', 15, 'They come more often, drive faster and look for you longer.'],
    ],
  },
  {
    id: 'damage',
    group: 'damage',
    name: 'Your damage',
    short: 'Damage',
    jp: '損傷',
    in: 'everywhere',
    options: [
      ['off', 'Off', -25, 'Your car takes none, and has no chart.'],
      ['show', 'Chart only', -20, 'The chart shows it. The car drives as if it were new.'],
      ['full', 'Full', 0, 'What is broken no longer works as it should.'],
    ],
  },
  {
    id: 'blows',
    group: 'damage',
    name: 'Crashes',
    jp: '衝撃',
    in: 'everywhere',
    options: [
      ['light', 'Light', -5, 'Your car takes 40% less from each.'],
      ['normal', 'Standard', 0, 'A hard hit breaks something.'],
      ['hard', 'Hard', 15, 'Your car takes half as much again from each.'],
    ],
  },
  {
    id: 'faults',
    group: 'damage',
    name: 'Faults',
    jp: '故障',
    in: 'everywhere',
    options: [
      ['none', 'None', -6, 'Damage costs power, grip and speed, and nothing else.'],
      ['mild', 'Mild', -3, 'Loose steering, pulling brakes and misfires, but half as strong.'],
      ['full', 'Full', 0, 'Loose steering, pulling brakes, misfires, slipping gears.'],
    ],
  },
  {
    id: 'spread',
    group: 'damage',
    name: 'Slow leaks',
    jp: '漏れ',
    in: 'everywhere',
    options: [
      ['off', 'Off', -3, 'Damage stays as it is until the next hit.'],
      ['on', 'On', 0, 'Punctures and oil leaks get worse while you drive on.'],
    ],
  },
  {
    id: 'wreck',
    group: 'damage',
    name: 'Wrecks',
    jp: '大破',
    in: 'everywhere',
    options: [
      ['never', 'Never', -5, 'However bad it gets, your car limps on.'],
      ['last', 'Last straw', 0, 'A finished car limps on. One more heavy crash ends the drive.'],
      ['any', 'At once', 20, 'Engine, frame or two wheels gone, and the drive is over.'],
    ],
  },
  {
    id: 'rewinds',
    group: 'driver',
    name: 'Rewinds in an event',
    short: 'Rewinds',
    jp: '巻き戻し',
    in: 'in events that allow them',
    options: [
      ['three', 'Three', 0, 'Three in each event.'],
      ['one', 'One', 10, 'One in each event.'],
      ['none', 'None', 20, 'What happened, happened.'],
    ],
  },
  {
    id: 'gears',
    group: 'car',
    name: 'Gears',
    jp: '変速',
    in: 'everywhere but in drag races',
    options: [
      ['auto', 'Automatic', 0, 'The car changes for you.'],
      ['manual', 'Manual', 10, 'You change. Going back to automatic in an event loses it.'],
    ],
  },
  {
    id: 'brakes',
    group: 'car',
    name: 'Brakes',
    jp: '制動',
    in: 'everywhere but in drag races',
    options: [
      ['anti', 'Anti-lock', 0, 'Hold the pedal down as long as you like.'],
      [
        'lock',
        'They can lock',
        15,
        'As in the eighties: held down hard, the front wheels lock, stop you later and no longer steer. Let go for a moment.',
      ],
    ],
  },
  {
    id: 'boost',
    group: 'car',
    name: 'Slide boost',
    jp: '加速',
    in: 'in races, drift events and on the open road',
    options: [
      ['on', 'On', -10, 'Hold a slide, then straighten up for a short push. Mint, amber, pink smoke: small, medium, large.'],
      ['off', 'Off', 0, 'No push after a slide.'],
    ],
  },
  {
    id: 'view',
    group: 'driver',
    name: 'View',
    jp: '視点',
    in: 'everywhere, while you look out from the seat',
    options: [
      ['any', 'Any camera', 0, 'Look at your car from where you like.'],
      ['seat', "Driver's seat", 15, 'The cockpit camera. Another one in an event loses it for that event.'],
    ],
  },
  {
    id: 'aids',
    group: 'driver',
    name: 'Map and driving line',
    short: 'Map and line',
    jp: '案内',
    in: 'everywhere',
    options: [
      ['on', 'Shown', 0, 'Minimap, next turn and any line you have fitted.'],
      ['off', 'Hidden', 10, 'Read the road signs. The full map still opens.'],
    ],
  },
  {
    id: 'handling',
    group: 'car',
    name: 'Real handling',
    short: 'Handling',
    jp: '実走',
    in: 'everywhere but in drag races',
    options: [
      ['normal', 'Standard', 0, 'As the cars have always driven.'],
      ['real', 'Real', 15, 'Tyres and brakes warm up and fade, weight leans, puddles pull.'],
    ],
  },
  {
    id: 'traction',
    group: 'car',
    name: 'Traction control',
    short: 'Traction',
    jp: '空転',
    in: 'with real handling',
    options: [
      ['on', 'On', 0, 'It takes gas away before the wheels spin.'],
      ['off', 'Off', 5, 'Too much gas spins the wheels.'],
    ],
  },
  {
    id: 'fuel',
    group: 'car',
    name: 'Fuel',
    jp: '燃料',
    in: 'on the open road',
    options: [
      ['off', 'Always full', 0, 'The tank never runs down.'],
      ['on', 'Runs down', 5, 'Fill up at a petrol station now and then.'],
    ],
  },
].filter(r => !WAITING.includes(r.id));
const RULE = Object.fromEntries(RULES.map(r => [r.id, r]));
export const STANDARD = Object.fromEntries(RULES.map(r => [r.id, r.options.find(o => o[2] === 0)[0]]));
/** All that is realistic, laid out by one button. Rivals stay as they are: how fast they are is a matter of taste */
export const REALISTIC = {
  traffic: 'heavy',
  police: 'strict',
  damage: 'full',
  blows: 'hard',
  faults: 'full',
  spread: 'on',
  wreck: 'last',
  rewinds: 'none',
  gears: 'manual',
  brakes: 'lock',
  boost: 'off',
  view: 'seat',
  aids: 'off',
  handling: 'real',
  traction: 'off',
  fuel: 'on',
};
for (const id of WAITING) delete REALISTIC[id];
/** Those kept in the save. Slide boost, and police on or off, stay in the browser, where they always were */
const SAVED = [
  'rivals',
  'traffic',
  'police',
  'damage',
  'blows',
  'faults',
  'spread',
  'wreck',
  'rewinds',
  'gears',
  'brakes',
  'view',
  'aids',
  'handling',
  'traction',
  'fuel',
].filter(id => !WAITING.includes(id));
/** How much faster or slower rivals drive */
export const PACE = { easy: 0.96, normal: 1, hard: 1.02, demon: 1.04 };
/** How many cars there are, against the usual number */
const DENSITY = { light: 0.5, normal: 1, heavy: 1.6 };
/** The police of the open road: how fast they drive, how long they look for you, how soon the next one comes */
const LAW = { soft: [0.94, 0.7, 0.6], on: [1, 1, 1], strict: [1.05, 1.35, 1.6] };
/** What js/campaign.js makes of a blow, and of what is broken (js/harm.js) */
const BLOWS = { light: 0.6, normal: 1, hard: 1.5 },
  FAULTS = { none: 0, mild: 0.5, full: 1 };
export const REWINDS = { three: 3, one: 1, none: 0 };

const option = (id, pick) => RULE[id].options.find(o => o[0] === pick);
/** From a save: only what differs from the standard, or null */
export function cleanRules(d) {
  const out = {};
  if (d && typeof d === 'object')
    for (const id of SAVED)
      if (typeof d[id] === 'string' && d[id] !== STANDARD[id] && d[id] !== (id === 'police' && 'off') && option(id, d[id])) out[id] = d[id];
  return Object.keys(out).length ? out : null;
}

/** Whether an event allows rewinds (js/rewind.js asks too; there the road must allow it as well) */
export const rewindFits = ev =>
  ['race', 'time', 'drift', 'tofu', 'train'].includes(ev.type) && !ev.slip && !ev.mail && !ev.rise && !ev.drag;
/** Whether a race has rivals whose speed the rule changes. Pink slips never: a car is at stake, and it must not get cheaper */
export const paced = ev => (ev.type === 'race' || ev.type === 'duel') && !(ev.slip || ev.drag || ev.lead || ev.racers);
/** The finer rules about damage mean something only where damage counts in full */
export const hurts = set => (set.damage ?? STANDARD.damage) === 'full';
/** Where each rule counts. at: an event, or 'road' (traps, zones, chains, getting away) or 'battle' */
const COUNTS = {
  rivals: at => at === 'battle' || (at !== 'road' && paced(at)),
  damage: () => true,
  blows: (at, set) => hurts(set),
  faults: (at, set) => hurts(set),
  spread: (at, set) => hurts(set),
  wreck: (at, set) => hurts(set),
  rewinds: at => typeof at === 'object' && rewindFits(at) && !at.far,
  traffic: at => typeof at === 'string' || ((at.traffic ?? 0.5) > 0 && !at.drag),
  gears: at => !at.drag,
  brakes: at => !at.drag,
  view: () => true,
  aids: () => true,
  boost: at => at === 'road' || (at !== 'battle' && boostFits(at)),
  police: at => at === 'road',
  handling: at => !at.drag,
  traction: (at, set) => !at.drag && set.handling === 'real',
  fuel: at => at === 'road',
};
/** The rules that count at a place, with what each does: [{id, name, option, says, pct}] */
export const parts = (set, at) =>
  RULES.filter(r => COUNTS[r.id](at, set)).map(r => {
    const [id, name, pct] = option(r.id, set[r.id] ?? STANDARD[r.id]) || option(r.id, STANDARD[r.id]);
    return { id: r.id, name: r.short || r.name, option: id, says: name, pct };
  });
/** The pay rate in per cent, a whole number */
export const rate = (set, at) => 100 + parts(set, at).reduce((a, p) => a + p.pct, 0);
/** An ordinary race: what the big figure on the screen stands for */
export const RACE = { type: 'race' };
/** Money at a rate. At 100 nothing is touched, not even the rounding */
export const pay = (yen, pct = 100) => (pct === 100 ? yen : Math.round((yen * pct) / 10000) * 100);
/** The seal for a rate: how such an evening is called */
export const seal = pct =>
  pct < 100
    ? { jp: '楽', name: 'Easy' }
    : pct === 100
      ? { jp: '並', name: 'Regular' }
      : pct < 135
        ? { jp: '辛', name: 'Hard' }
        : pct < 180
          ? { jp: '鬼', name: 'Demon' }
          : { jp: '極', name: 'Master' };

/** The rules in the game, camp.house */
export class Rules {
  constructor(camp) {
    this.camp = camp;
    this.eased = false; // driven in automatic during this event or battle
    this.out = false; // seen from outside during this event or battle, and on the open road right now
    this.sat = false; // put into the seat once, after the rule was sealed or an event began
    camp.career.payRate = at => this.rate(at);
  }
  get rivals() {
    return this.camp.career.state.rules?.rivals ?? STANDARD.rivals;
  }
  get damage() {
    return this.camp.career.state.rules?.damage ?? STANDARD.damage;
  }
  get rewinds() {
    return REWINDS[this.camp.career.state.rules?.rewinds ?? STANDARD.rewinds];
  }
  /** Real handling (js/real.js), its traction control, and whether the tank runs down (js/fuel.js) */
  get real() {
    return this.camp.career.state.rules?.handling === 'real';
  }
  get traction() {
    return this.camp.career.state.rules?.traction !== 'off';
  }
  get fuel() {
    return this.camp.career.state.rules?.fuel === 'on';
  }
  /** Gears may be changed at any time by their key: that is a hand on the lever, not a rule (campaign.js `manual`) */
  get manual() {
    return this.camp.career.state.rules?.gears === 'manual';
  }
  set manual(on) {
    this.keep({ ...this.camp.career.state.rules, gears: on ? 'manual' : 'auto' });
  }
  is(id) {
    return this.camp.career.state.rules?.[id] ?? STANDARD[id];
  }
  get blows() {
    return BLOWS[this.is('blows')];
  }
  get faults() {
    return FAULTS[this.is('faults')];
  }
  get spread() {
    return this.is('spread') === 'on';
  }
  /** 'never', 'last' or 'any' */
  get wreck() {
    return this.is('wreck');
  }
  /** So many cars where there would be dens (0 to 1) */
  busy(dens) {
    return Math.min(1, dens * DENSITY[this.is('traffic')]);
  }
  /** What the police of the open road are like: [speed, patience, eagerness]. In events always as they were */
  get law() {
    return LAW[this.camp.ev ? 'on' : this.is('police')] || LAW.on;
  }
  /** Brakes that can lock (js/drive.js) */
  get locks() {
    return this.is('brakes') === 'lock' && !this.camp.ev?.drag;
  }
  /** No minimap, no card for the next turn, no line on the road */
  get blind() {
    return this.is('aids') === 'off';
  }
  /** Into the save, only what is not standard */
  keep(set) {
    const st = this.camp.career.state,
      kept = cleanRules(set);
    if (kept) st.rules = kept;
    else delete st.rules;
    if (typeof dispatchEvent === 'function') dispatchEvent(new Event('rules-changed'));
  }
  /** Every rule as it is now */
  get set() {
    const { camp } = this;
    return {
      ...STANDARD,
      ...camp.career.state.rules,
      gears: camp.manual && !this.eased ? 'manual' : 'auto',
      boost: camp.slideboost.on ? 'on' : 'off',
      police: camp.police.on ? this.is('police') : 'off',
    };
  }
  /** The rules for what is paid at a place now: a view from outside takes the seat's part away (on a card in the menu nothing is lost yet) */
  held(at) {
    const { set } = this,
      c = this.camp;
    if (this.out && (at === 'road' || c.battle.on || c.mode !== 'roam')) set.view = 'any';
    return set;
  }
  rate(at) {
    return rate(this.held(at), at);
  }
  /** The rate that counts where the player is */
  get now() {
    const c = this.camp;
    return this.rate(c.battle.on ? 'battle' : c.mode !== 'roam' && c.ev ? c.ev : 'road');
  }
  /** How fast a rival of this event drives, against what they always did */
  pace(ev) {
    return ev && !paced(ev) ? 1 : PACE[this.rivals];
  }
  /** Why the rules cannot be changed now, or '' */
  shut() {
    const c = this.camp;
    if (c.battle.on) return 'Locked until the battle is over';
    if (c.mode === 'grid' || c.mode === 'run' || c.mode === 'done') return 'Locked until this event is over';
    if (c.police.busy) return 'Locked while the police are after you';
    if (c.taxi?.riding) return 'Locked until your passenger is out';
    if (c.gig?.on) return 'Locked until your house night is over';
    if (c.flow?.on) return 'Locked while you are in flow state';
    if (c.jump?.on || c.tdrive?.on || c.school?.on) return 'Locked while you are in a borrowed car';
    if (c.career.state.cup) return 'Locked until your cup is over. You can give it up on the Night cups screen';
    return '';
  }
  /** Put new rules in force. next: {id: option}. Says whether it did */
  choose(next) {
    if (this.shut()) return false;
    this.force(next);
    this.camp.save();
    return true;
  }
  /** The same without asking, for tests */
  force(next) {
    const { camp } = this,
      set = { ...this.set, ...next };
    this.eased = this.out = this.sat = false;
    if (camp.slideboost.on !== (set.boost === 'on')) camp.slideboost.choose(set.boost === 'on');
    camp.police.on = set.police !== 'off';
    if (set.handling !== this.set.handling) camp.real?.reset(); // js/real.js: no old heat
    this.keep(set);
    if (set.damage === 'off') camp.mend(); // nothing old stays to be seen on it (js/dents.js)
  }
  /** A new start */
  begin() {
    this.eased = this.out = this.sat = false;
  }
  /** Every step */
  step() {
    const c = this.camp,
      live = c.mode === 'run' || c.battle.on;
    if (live) this.eased ||= !c.manual;
    else if (c.mode === 'roam') this.eased = false;
    if (this.is('view') !== 'seat' || c.E.S.photo) return;
    if (!this.sat) {
      this.sat = true;
      if (c.E.rig.id !== 'cockpit') c.E.seat?.();
    }
    const away = c.E.rig.id !== 'cockpit';
    if (!live) this.out = away;
    else if (away && !this.out) {
      this.out = true;
      c.E.pop('Not from the seat: its part of the pay is gone for now', 'warn');
    }
  }
}
