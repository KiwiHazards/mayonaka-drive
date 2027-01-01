// How the damage charts and the bars over the cars look, and when those bars are there: the player's choice in Settings, kept in this
// browser and never in the save. Looks only: what is shown comes from js/damagechart.js. Styles: damagelook.css. The screen: js/damagelook-ui.js.
const KEY = 'mayonaka.damage';

/** What can be chosen. The first of each is the standard one: [id, name, Japanese, a word about it] */
export const CHOICES = {
  chart: [
    ['line', 'Line drawing', '線画', 'Colours tell how bad it is.'],
    ['blue', 'Blueprint', '青写真', 'A workshop drawing with figures.'],
    ['lcd', 'Pocket screen', '液晶', 'Dark shapes on green. No colours to tell apart.'],
    ['neon', 'Neon', 'ネオン', 'Tubes on the bare night, no box.'],
    ['sheet', 'Repair sheet', '修理書', 'Ink on paper, damage in red.'],
    ['small', 'Small', '小', 'The car and one bar, nothing else.'],
  ],
  bar: [
    ['line', 'Line', '線', 'One plain bar.'],
    ['blocks', 'Blocks', '目盛', 'Ten blocks that go out.'],
    ['neon', 'Neon', 'ネオン', 'A thin tube.'],
    ['number', 'Number', '数字', 'What is left, as a percentage.'],
    ['parts', 'Four lamps', '四灯', 'Engine, frame, body and wheels.'],
  ],
  when: [
    ['hit', 'After a hit', '', 'For a few seconds after a car takes damage.'],
    ['always', 'Always', '', 'Over every police car and racer near you.'],
    ['off', 'Never', '', 'No bars. The charts still come.'],
  ],
  lamps: [
    ['on', 'On', '', 'They light while something on your car is wrong. Amber is hurt, red is nearly gone, pulsing is happening now.'],
    ['off', 'Off', '', 'No lamps. The chart still comes after a hit.'],
  ],
  pc: [
    [
      'hit',
      'On damage',
      '',
      'It opens on the road when something on your car breaks, in place of the chart. In the cockpit it stands on the dash.',
    ],
    ['always', 'Always', '', 'It stays open on the road, and on the dash in the cockpit.'],
    ['cabin', 'Cockpit only', '', 'Only on the dash. On the road the chart comes after a hit.'],
    ['off', 'Off', '', 'No laptop anywhere.'],
  ],
  pcLook: [
    ['grey', 'Grey windows', '', 'A late nineties desktop.'],
    ['green', 'Green', '', 'An old green screen.'],
    ['amber', 'Amber', '', 'An old amber screen.'],
  ],
};

/** Anything wrong in what was stored is the standard */
export function clean(o) {
  const set = {};
  for (const k in CHOICES) set[k] = CHOICES[k].some(c => c[0] === o?.[k]) ? o[k] : CHOICES[k][0][0];
  return set;
}

let stored = null;
try {
  stored = JSON.parse(localStorage[KEY] || 'null');
} catch {}
/** The choice as it is now: { chart, bar, when, lamps, pc, pcLook }. Read it, never write into it */
export const look = clean(stored);

export function choose(kind, id) {
  Object.assign(look, clean({ ...look, [kind]: id }));
  try {
    localStorage[KEY] = JSON.stringify(look);
  } catch {}
}
