// The keys: which one does what, what the player changed, and the words for them. No DOM at load, so tools/keymap.mjs can run it.
// The screen is js/keys-ui.js. Keys are known by `code`, their place on the keyboard, so every layout works; the letter shown is the one
// printed on the key, where the browser says which. Anything that reads a key or names one does it through here.
// Escape, Tab, Enter and the arrows in menus are fixed: whatever is chosen, a menu can be opened, walked and left.
export const KEY = 'mayonaka.keys';

/** scope: where the key is read. 'camp' the campaign, 'casual' casual mode, 'both'. Two actions share a key only if never read together */
const a = (id, name, keys, scope = 'camp') => ({ id, name, keys, scope });
export const GROUPS = [
  [
    'Driving',
    [
      a('gas', 'Gas', ['ArrowUp', 'KeyW'], 'both'),
      a('brake', 'Brake and reverse', ['ArrowDown', 'KeyS'], 'both'),
      a('left', 'Steer left', ['ArrowLeft', 'KeyA'], 'both'),
      a('right', 'Steer right', ['ArrowRight', 'KeyD'], 'both'),
      a('hand', 'Drift', ['Space']),
      a('nos', 'Nitro', ['Shift']),
      a('up', 'Gear up', ['KeyE']),
      a('down', 'Gear down', ['KeyQ']),
      a('clutch', 'Clutch', ['KeyF']),
      a('fine', 'Gentle steering and gas', ['KeyZ']),
      a('rew', 'Rewind, hold', ['Backspace']),
      a('jump', 'Jump into traffic, hold', ['Slash']),
    ],
  ],
  [
    'Car',
    [
      a('go', 'Start an event, enter a shop', ['Enter']),
      a('recover', 'Back on the road', ['KeyR']),
      a('manual', 'Manual gears on or off', ['KeyT']),
      a('flash', 'Flash the lights', ['KeyG']),
      a('lamps', 'Lights on or off', ['KeyL']),
      a('tool', 'Use a tool, hold to change', ['KeyU']),
      a('crew', 'Call your crew, hold to change', ['Quote']),
      a('kit', 'Repair kit', ['Semicolon']),
      a('pc', 'Onboard computer', ['Quote']),
      a('horn', 'Horn', ['KeyH'], 'both'),
    ],
  ],
  [
    'Radio',
    [
      a('songPrev', 'Previous song', ['Comma'], 'both'),
      a('songNext', 'Next song', ['Period'], 'both'),
      a('play', 'Play or pause', ['KeyM'], 'both'),
      a('stationPrev', 'Station before', ['KeyB'], 'both'),
      a('stationNext', 'Next station', ['KeyN'], 'both'),
      a('radio', 'Radio', ['KeyI'], 'both'),
    ],
  ],
  [
    'Screens',
    [
      a('cam', 'Next camera', ['KeyC'], 'both'),
      a('camBack', 'Camera before', ['KeyV'], 'both'),
      a('rear', 'Look behind, hold', ['KeyX'], 'both'),
      a('map', 'Full map', ['KeyJ']),
      a('mini', 'Minimap size', ['KeyK']),
      a('panel', 'Radio, camera and view panel', ['KeyO'], 'both'),
      a('tint', 'House mode colours, hold for the light show', ['BracketLeft']),
      a('flow', 'Flow state', ['BracketRight']),
      a('photo', 'Photo', ['KeyP'], 'both'),
      a('fps', 'FPS counter', ['KeyY'], 'both'),
      a('rain', 'Rain, casual', ['KeyR'], 'casual'),
      a('paint', 'Paint, casual', ['KeyG'], 'casual'),
      a('look', 'Picture look, casual', ['KeyL'], 'casual'),
      a('full', 'Full view, casual', ['KeyF'], 'casual'),
    ],
  ],
];
export const ACTIONS = GROUPS.flatMap(g => g[1]);
const BY = Object.fromEntries(ACTIONS.map(x => [x.id, x]));
/** Read as long as they are down */
export const HELD = ['gas', 'brake', 'left', 'right', 'hand', 'nos', 'up', 'down', 'clutch', 'fine', 'tool', 'rew', 'jump', 'crew'];

const OK =
  /^(Key[A-Z]|Arrow(Up|Down|Left|Right)|Shift|Space|Backspace|Comma|Period|Semicolon|Quote|Bracket(Left|Right)|Backslash|Slash|Minus|Equal|Backquote|Intl(Backslash|Ro|Yen)|Delete|Insert|Home|End|Page(Up|Down)|Numpad(Add|Subtract|Multiply|Divide|Decimal|Comma|Equal))$/;
/** May this key do that? Enter is the menus', except for the one thing it does on the road already */
export const bindable = (code, id) => (code === 'Enter' ? id === 'go' : typeof code === 'string' && OK.test(code));

export const standard = () => Object.fromEntries(ACTIONS.map(x => [x.id, [...x.keys]]));
const meet = (x, y) => x.scope === 'both' || y.scope === 'both' || x.scope === y.scope;
/** No key does two things in one place */
export const sound = map =>
  ACTIONS.every(x =>
    map[x.id].every((c, i) => ACTIONS.every(y => !meet(x, y) || map[y.id].every((d, j) => d !== c || (x === y && i === j)))),
  );
const SPARE = [...'QWERTYUIOPASDFGHJKLZXCVBNM']
  .map(c => 'Key' + c)
  .concat(
    'Slash',
    'Minus',
    'Equal',
    'Insert',
    'Delete',
    'Home',
    'End',
    'PageUp',
    'PageDown',
    'Backquote',
    'Backslash',
    'Semicolon',
    'Quote',
    'BracketLeft',
    'BracketRight',
  );
/** An action the player never touched gives way when they had put something else on its key: it is newer than their settings.
 *  It goes to the first free key, theirs stay */
function giveWay(map, stored) {
  const used = new Set(ACTIONS.flatMap(x => map[x.id])),
    theirs = ACTIONS.filter(x => Object.hasOwn(stored, x.id));
  for (const x of ACTIONS)
    if (!Object.hasOwn(stored, x.id))
      map[x.id] = map[x.id].map(c => {
        if (!theirs.some(y => meet(x, y) && map[y.id].includes(c))) return c;
        const free = SPARE.find(k => !used.has(k));
        used.add(free);
        return free || c;
      });
  return map;
}
/** Stored settings as a whole map. Anything wrong in them and every key is the standard one */
export function clean(stored) {
  const map = standard();
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return map;
  for (const x of ACTIONS) {
    if (!Object.hasOwn(stored, x.id)) continue;
    const v = stored[x.id];
    if (!Array.isArray(v) || v.length !== x.keys.length || !v.every(c => bindable(c, x.id))) return standard();
    map[x.id] = [...v];
  }
  return sound(map) || sound(giveWay(map, stored)) ? map : standard();
}

// ---------------------------------------------------------------- what the player has
let map = standard(),
  layout = null;
const tell = () => {
  if (typeof window !== 'undefined') dispatchEvent(new Event('keys-changed'));
};
const keep = () => {
  const d = {};
  for (const x of ACTIONS) if (map[x.id].join() !== x.keys.join()) d[x.id] = map[x.id];
  try {
    if (Object.keys(d).length) localStorage[KEY] = JSON.stringify(d);
    else localStorage.removeItem(KEY);
  } catch {}
};
export function load() {
  let stored;
  try {
    stored = JSON.parse(localStorage[KEY]);
  } catch {}
  map = clean(stored);
}
if (typeof window !== 'undefined') load();

/** Ask the browser what is printed on the keys. Not every browser says, and a framed page may not ask */
export function askLayout() {
  try {
    globalThis.navigator?.keyboard?.getLayoutMap?.().then(
      m => {
        layout = m;
        tell();
      },
      () => {},
    );
  } catch {}
}
if (typeof window !== 'undefined') askLayout();

const PUNCT = { ' ': 'Space', ',': 'Comma', '<': 'Comma', '.': 'Period', '>': 'Period' };
/** The key of an event as this file names it. A made-up event with no code (a gamepad, a test) is read by its key */
export function codeOf(e) {
  let c = e.code;
  const k = e.key || '';
  if (!c) c = /^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : /^\d$/.test(k) ? 'Digit' + k : PUNCT[k] || (k.length > 1 ? k : '');
  else if (c.startsWith('Numpad') && k.length > 1) c = k; // Num Lock off: the number pad is arrows, and its Enter is Enter
  return c === 'ShiftLeft' || c === 'ShiftRight' ? 'Shift' : c;
}
export const has = (id, code) => map[id].includes(code);
/** What a key does there: scope 'camp' or 'casual' */
export const actionOf = (code, scope) => ACTIONS.find(x => (x.scope === 'both' || x.scope === scope) && map[x.id].includes(code))?.id;
/** A key event that does this, for a button on screen that stands for the key */
export const eventFor = id => ({ key: '', code: map[id][0], bubbles: true });
export const isStandard = (...ids) => ids.every(id => map[id].join() === BY[id].keys.join());

const NAMED = {
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  PageUp: 'Page Up',
  PageDown: 'Page Down',
};
const SIGNS = {
  Comma: '<',
  Period: '>',
  Semicolon: ';',
  Quote: "'",
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Slash: '/',
  Minus: '-',
  Equal: '=',
  Backquote: '`',
  IntlBackslash: '\\',
  IntlRo: 'Ro',
  IntlYen: '¥',
  NumpadAdd: 'Num +',
  NumpadSubtract: 'Num -',
  NumpadMultiply: 'Num *',
  NumpadDivide: 'Num /',
  NumpadDecimal: 'Num .',
  NumpadComma: 'Num ,',
  NumpadEqual: 'Num =',
};
/** The words for one key */
export function label(code) {
  if (NAMED[code]) return NAMED[code];
  let c = layout?.get(code);
  if (c && c.trim() && !(code === 'Comma' && c === ',') && !(code === 'Period' && c === '.')) {
    const up = c.toUpperCase();
    return up.length === c.length ? up : c;
  }
  return SIGNS[code] || (code.startsWith('Key') ? code.slice(3) : code);
}
/** The first key of an action, as words */
export const nameOf = id => label(map[id][0]);
/** All its keys: "Up or W" */
export const namesOf = id => map[id].map(label).join(' or ');
export const keysOf = id => [...map[id]];

/** Put a key on an action. A key already in use there changes places with the old one. {ok, say} */
export function assign(id, slot, code) {
  const x = BY[id],
    old = map[id][slot],
    name = c => label(c);
  if (!bindable(code, id)) return { ok: false, say: `${code === 'Enter' ? 'Enter' : 'That key'} is kept. Try another.` };
  if (code === old) return { ok: true, say: `${x.name} is on ${name(code)}.` };
  const taken = ACTIONS.filter(y => meet(x, y) && map[y.id].some((c, j) => c === code && !(y === x && j === slot)));
  const next = Object.fromEntries(ACTIONS.map(y => [y.id, [...map[y.id]]]));
  if (taken.length) {
    // the two keys change places everywhere, so nothing is ever left with two jobs
    for (const y of ACTIONS) next[y.id] = next[y.id].map(c => (c === code ? old : c === old ? code : c));
    if (!ACTIONS.every(y => next[y.id].every(c => bindable(c, y.id))))
      return { ok: false, say: `${name(code)} is on ${taken[0].name}. Move that one first.` };
  } else next[id][slot] = code;
  const moved = ACTIONS.filter(y => y !== x && next[y.id].join() !== map[y.id].join());
  map = next;
  keep();
  tell();
  const also = moved.map(y => ` ${y.name} is now on ${map[y.id].map(name).join(' or ')}.`).join('');
  return { ok: true, say: `${x.name} is now on ${map[id].map(name).join(' or ')}.${also}` };
}
export function reset() {
  map = standard();
  keep();
  tell();
}
