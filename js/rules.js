// House rules (掟): how hard the driving is, and what that does to the money. Every rule adds to or takes from one figure, the pay rate
// (歩合), 100 % with the standard rules. A rule counts only where it matters: rivals not in a time trial, rewinds not where there are none.
// The rules change only between events, never in one. Pure data and sums, so Node reads it too; the screen is js/rules-ui.js.
import { boostFits } from './slideboost.js';

/** Rules whose part of the game is not built yet: neither shown, paid nor saved. Take an id out when its part is there */
const WAITING = ['handling', 'aids', 'fuel'];
/** The rules in the order of the screen. Each option: [id, name, per cent, what it does]. The first with 0 is the standard one */
export const RULES = [
  {
    id: 'rivals',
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
    id: 'damage',
    name: 'Your damage',
    short: 'Damage',
    jp: '損傷',
    in: 'everywhere',
    options: [
      ['off', 'Off', -20, 'Your car takes none, and has no chart.'],
      ['show', 'Chart only', -15, 'The chart shows it. The car drives as if it were new.'],
      ['full', 'Full', 0, 'Engine and wheels suffer. A wreck ends the drive.'],
    ],
  },
  {
    id: 'rewinds',
    name: 'Rewinds in an event',
    short: 'Rewinds',
    jp: '巻き戻し',
    in: 'in events that allow them',
    options: [
      ['three', 'Three', 0, 'Three in each event.'],
      ['one', 'One', 5, 'One in each event.'],
      ['none', 'None', 10, 'What happened, happened.'],
    ],
  },
  {
    id: 'gears',
    name: 'Gears',
    jp: '変速',
    in: 'everywhere but in drag races',
    options: [
      ['auto', 'Automatic', 0, 'The car changes for you.'],
      ['manual', 'Manual', 5, 'You change. Going back to automatic in an event loses it.'],
    ],
  },
  {
    id: 'boost',
    name: 'Slide boost',
    jp: '加速',
    in: 'in races, drift events and on the open road',
    options: [
      ['on', 'On', -10, 'Hold a slide, then straighten up for a short push. Mint, amber, pink smoke: small, medium, large.'],
      ['off', 'Off', 0, 'No push after a slide.'],
    ],
  },
  {
    id: 'police',
    name: 'Police',
    jp: '警察',
    in: 'on the open road',
    options: [
      ['off', 'Off', -20, 'Nobody chases you on the open road.'],
      ['on', 'On', 0, 'They are about.'],
    ],
  },
  {
    id: 'handling',
    name: 'Real handling',
    short: 'Handling',
    jp: '実走',
    in: 'everywhere but in drag races',
    options: [
      ['normal', 'Standard', 0, 'As the cars have always driven.'],
      ['real', 'Real', 15, 'Tyres and brakes warm up, fade and lock, weight leans, puddles pull.'],
    ],
  },
  {
    id: 'aids',
    name: 'Driver aids',
    short: 'Aids',
    jp: '補助',
    in: 'with real handling',
    options: [
      ['both', 'ABS and traction', 0, 'The wheels neither lock nor spin away.'],
      ['abs', 'ABS only', 5, 'Too much gas spins the wheels.'],
      ['none', 'None', 10, 'Your foot is the only aid.'],
    ],
  },
  {
    id: 'fuel',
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
/** Those kept in the save. Slide boost and police stay in the browser, where they always were */
const SAVED = ['rivals', 'damage', 'rewinds', 'gears', 'handling', 'aids', 'fuel'].filter(id => !WAITING.includes(id));
/** How much faster or slower rivals drive */
export const PACE = { easy: 0.96, normal: 1, hard: 1.02, demon: 1.04 };
export const REWINDS = { three: 3, one: 1, none: 0 };

const option = (id, pick) => RULE[id].options.find(o => o[0] === pick);
/** From a save: only what differs from the standard, or null */
export function cleanRules(d) {
  const out = {};
  if (d && typeof d === 'object')
    for (const id of SAVED) if (typeof d[id] === 'string' && d[id] !== STANDARD[id] && option(id, d[id])) out[id] = d[id];
  return Object.keys(out).length ? out : null;
}

/** Whether an event allows rewinds (js/rewind.js asks too; there the road must allow it as well) */
export const rewindFits = ev => ['race', 'time', 'drift', 'tofu', 'train'].includes(ev.type) && !ev.slip && !ev.mail && !ev.drag;
/** Whether a race has rivals whose speed the rule changes. Pink slips never: a car is at stake, and it must not get cheaper */
export const paced = ev => (ev.type === 'race' || ev.type === 'duel') && !(ev.slip || ev.drag || ev.lead || ev.racers);
/** Where each rule counts. at: an event, or 'road' (traps, zones, chains, getting away) or 'battle' */
const COUNTS = {
  rivals: at => at === 'battle' || (at !== 'road' && paced(at)),
  damage: () => true,
  rewinds: at => typeof at === 'object' && rewindFits(at) && !at.far,
  gears: at => !at.drag,
  boost: at => at === 'road' || (at !== 'battle' && boostFits(at)),
  police: at => at === 'road',
  handling: at => !at.drag,
  aids: (at, set) => !at.drag && set.handling === 'real',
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
        : { jp: '鬼', name: 'Demon' };

/** The rules in the game, camp.house */
export class Rules {
  constructor(camp) {
    this.camp = camp;
    this.eased = false; // driven in automatic during this event or battle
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
  /** Real handling (js/real.js), its aids, and whether the tank runs down (js/fuel.js) */
  get real() {
    return this.camp.career.state.rules?.handling === 'real';
  }
  get aids() {
    return this.camp.career.state.rules?.aids ?? STANDARD.aids;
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
      police: camp.police.on ? 'on' : 'off',
    };
  }
  rate(at) {
    return rate(this.set, at);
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
    this.eased = false;
    if (camp.slideboost.on !== (set.boost === 'on')) camp.slideboost.choose(set.boost === 'on');
    camp.police.on = set.police === 'on';
    this.keep(set);
    if (set.damage === 'off') camp.mend(); // nothing old stays to be seen on it (js/dents.js)
  }
  /** A new start */
  begin() {
    this.eased = false;
  }
  /** Every step */
  step() {
    const c = this.camp;
    if (c.mode === 'run' || c.battle.on) this.eased ||= !c.manual;
    else if (c.mode === 'roam') this.eased = false;
  }
}
