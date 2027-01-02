// The campaign's menus and HUD, built in the DOM inside `root`. Styles: campaign.css.
import { LESSON } from './gutter.js';
import { SNOW_TYRES } from './seasons.js';
import { eventFor, nameOf } from './keys.js';
import { keysScreen } from './keys-ui.js';
import { damageScreen } from './damagelook-ui.js';
import { arrange, equalizer, lookScreen, wearLook } from './uilook.js';
import { rulesScreen, rateRow, rateResult } from './rules-ui.js';
import { kintsugiScreen, kintsugiButton, scarLine } from './kintsugi-ui.js';
import { pay as byRules, seal } from './rules.js';
import { createTrainHud } from './train.js';
import { createTyres } from './real-ui.js';
import { createFuelGauge, PUMP } from './fuel-ui.js';
import { clubScreen, clubResult, clubLine } from './club-screen.js';
import { createDamageChart, createHealthBars } from './damagechart.js';
import { createLaptop } from './laptop.js';
import { createWarnLamps, symbol, symbolOf } from './warnlamps.js';
import { look as damageLook } from './damagelook.js';
import { level as damageLevel } from './damageplan.js';
import { createChainHud } from './chain-ui.js';
import { createTuner, createRide } from './tuner.js';
import { update } from './update.js';
import { createGps } from './gps.js';
import { createBar } from './bar.js';
import { GIFT_PAINT, jobById } from './story.js';
import { SHADOW_PAINT } from './shadow.js';
import { shadowCard, shadowResult } from './shadow-drive.js';
import { createBench, LIGHTS } from './gauges.js';
import { createGuideBench } from './guide.js';
import { splitRows } from './grandloop.js';
import { ghostRow, ghostFact, ghostHud } from './ghost.js';
import { restoring, owned, foundCount, restoreRows, rumourScreen } from './finds-ui.js';
import { tipRows, backRoom } from './stash-ui.js';
import { dawnRow, dawnResult, markMap, sealRows, garageGoals, recordLines, bookScreen } from './dawn-ui.js';
import { stampsScreen, stampsMove, stampsLeap, stampsShut, count as stampCount } from './stamps-ui.js';
import { garageStory, bookStory } from './history-ui.js';
import { dynoScreen, dynoOpen, dynoForget, dynoRevs } from './dyno-ui.js';
import { offers, fit as fitSet, complete } from './upgrades.js';
import { stages, setFor, wear as wearSet } from './classfit.js';
import { nightlyScreen, nightlyCount, nightlyDue } from './nightly-ui.js';
import { liveryScreen } from './livery-ui.js';
import * as notes from './notes.js';
import { findOf } from './finds.js';
import { MYTHS, digits, isMyth } from './myths.js';
import { legendsScreen, modsScreen, ownLook, ownedMyths } from './myths-ui.js';
import { KEEPER, CAR, sings, setSing } from './legend.js';
import { legendRow } from './legend-world.js';
import { taxiRecords } from './taxi-ui.js';
import { chaseFacts, chaseRecords } from './chase-ui.js';
import { fanRecords, fanScreen } from './fanclub-ui.js';
import { LOT_IDS, LOT_FROM, LOT_SAYS } from './lot.js';
import { grouped } from './dealer.js';
import * as repairs from './mechanic.js';
import { GUARDS, TOUGH_IDS, GEAR_IDS, owned as guardOwned, fitted as guardOn, facts as guardFacts, armourSays } from './guard.js';
import { zoneRecords } from './zones-world.js';
import { schoolPause, schoolRecords, schoolResult, schoolScreen } from './school-ui.js';
import { isPrize, paintsOf } from './school.js';
import { floorLine, floorScreen } from './skillfloor.js';
import { PAINT as WANTED_PAINT, hasPaint as wantedPaint } from './wanted.js';
import { PAINTS as LUCK_PAINTS, paintsOf as luckPaints, tickets, freeDue } from './luck.js';
import { luckScreen } from './luck-ui.js';
import { today } from './nightly.js';
import { TOOLS, POLICE, trunk } from './toolbox.js';
import { createAside } from './aside.js';
import { forceRow, forceScreen } from './force-ui.js';
import { meetScreens } from './meet.js';
import { PLACES } from './places.js';
import {
  GAUGES,
  GAUGE_IDS,
  CAR_STATS,
  CAR_IDS,
  STARTERS,
  PARTS,
  PART_IDS,
  PART_LEVELS,
  TOP_LEVEL,
  X_LEVEL,
  swapOf,
  EVENTS,
  TRAPS,
  RIVALS,
  CHAPTERS,
  DISTRICTS,
  eventById,
  eventLength,
  carValue,
  ownedParts,
} from './career.js';
import { card as slipCard, onlyCarFor } from './slips.js';
import { mailHub, mailScreen, mailResult, mailRecords } from './messages-ui.js';
import { riseHub, riseScreens, riseResult, SCREEN_IDS } from './rise-ui.js';
import { masteryLine } from './mastery-ui.js';
import { isPrizePaint, paintsOf as risePaints } from './rise.js';
import * as again from './again.js';
import { cupHub, cupScreen, cupResult, cupRecords, cupCalm } from './cups-ui.js';

// ---------------------------------------------------------------- small helpers
const SVGNS = 'http://www.w3.org/2000/svg';
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c);
  return el;
}
const s = (tag, attrs = {}) => {
  const el = document.createElementNS(SVGNS, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  return el;
};
const ICON = {
  // 8x8 pixel icons
  meet: 'M3 0h2v1H3zM3 1h2v1H3zM2 3h4v1h1v1h1v2H7v1H6V7H2v1H1V7H0V5h1V4h1z',
  race: 'M1 0h1v8H1zM2 0h2v2H2zM4 2h2v2H4zM6 0h1v2H6zM2 4h2v1H2z',
  time: 'M2 0h4v1H2zM1 1h1v1H1zM6 1h1v1H6zM0 2h1v4H0zM7 2h1v4H7zM1 6h1v1H1zM6 6h1v1H6zM2 7h4v1H2zM3 2h1v3h3v1H3z',
  drift: 'M2 1h5v1H2zM1 2h1v1H1zM7 2h1v1H7zM6 3h1v1H6zM4 4h2v1H4zM2 5h2v1H2zM1 6h1v1H1zM2 7h5v1H2z',
  tofu: 'M2 1h6v1H2zM1 2h5v1H1zM0 3h6v4H0zM6 2h2v4H6zM6 6h1v1H6z',
  duel: 'M0 0h2v1h1v1h1v1H3v1H2V3H1V2H0zM6 0h2v2H7v1H6v1H5v1H4v1H3V5h1V4h1V3h1V2H5V1h1zM1 5h2v1h1v1H3v1H2V7H0V6h1zM5 5h2v1h1v1H6v1H5V7H4V6h1z',
  garage: 'M5 0h2v1H6v2h2V2v2H7v1H5v1H4v1H3v1H1V7H0V6h1V5h1V4h1V3h1V1h1z',
  dealer: 'M2 2h4v1h1v1h1v3H7v1H6V7H2v1H1V7H0V4h1V3h1zM2 3v1h4V3zM1 5v1h1V5zM6 5v1h1V5z',
  trap: 'M3 0h2v4H3zM3 6h2v2H3zM0 2h1v4H0zM7 2h1v4H7z',
  bar: 'M0 0h8v1H7v1H6v1H5v3h1v1h1v1H1V7h1V6h1V3H2V2H1V1H0zM5 1v1h1V1z',
  lock: 'M2 0h4v1h1v3h1v4H0V4h1V1h1zM2 1v3h4V1z',
  done: 'M7 1h1v2H7zM6 3h1v1H6zM5 4h1v1H5zM4 5h1v1H4zM3 6h1v1H3zM2 5h1v1H2zM1 4h1v1H1zM0 3h1v1H0z',
  shake: 'M3 0h2v1H3zM1 1h2v2H1zM5 1h2v2H5zM1 3h6v1H1zM0 4h8v3H0zM1 7h2v1H1zM5 7h2v1H5z',
  patrol: 'M3 0h2v1h3v4H7v1H6v1H5v1H3V7H2V6H1V5H0V1h3zM3 2v1H2v1h1v1h2V4h1V3H5V2z',
  train: 'M1 0h6v1h1v5H7v1H1V6H0V1h1zM1 2v2h2V2zM5 2v2h2V2zM1 7h1v1H1zM6 7h1v1H6z',
  jump: 'M2 0h3v1H2zM1 1h1v1H1zM5 1h1v1H5zM6 2h1v1H6zM5 3h3v1H5zM6 4h1v1H6zM0 5h3v3H0zM5 6h3v2H5z',
  hot: 'M1 0h6v3H1zM0 3h8v1H0zM1 5h2v1H1zM5 5h2v1H5zM3 6h2v1H3zM1 7h2v1H1zM5 7h2v1H5z',
  school: 'M3 1h2v1h2v1h1v1H7v1H5v1H3V5H1V4H0V3h1V2h2zM2 6h4v1H5v1H3V7H2zM7 5h1v3H7z',
  star: 'M3 0h2v2h3v2H6v2h1v2H5V7H3v1H1V6h1V4H0V2h3z',
  fuel: PUMP,
  note: 'M3 0h5v6H7v1H5V5h2V2H4v5H3v1H1V6h2z',
  player: 'M3 0h2v2h1v2h1v2h1v2H5V7H3v1H0V6h1V4h1V2h1z',
};
const icon = (name, cls = '') => {
  const v = s('svg', { viewBox: '0 0 8 8', class: 'cm-ico ' + cls, 'aria-hidden': 'true' });
  v.append(s('path', { d: ICON[name] || ICON.star }));
  return v;
};
const TYPE = {
  race: 'Race',
  time: 'Time trial',
  drift: 'Drift',
  tofu: 'Tofu run',
  duel: 'Duel',
  job: 'Job',
  shake: 'Shake them',
  patrol: 'Night patrol',
  jump: 'Bridge jump',
  train: 'Last train',
};
const typeName = e => (e.drag ? 'Drag race' : e.hot ? 'Hot pursuit' : TYPE[e.type]);
const MEDAL = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' };
const yen = n => '¥' + Math.round(n || 0).toLocaleString('en-US');
const num = n => Math.round(n || 0).toLocaleString('en-US');
const clock = t => {
  if (!(t >= 0)) return '-:--.--';
  const c = Math.round(t * 100),
    m = Math.floor(c / 6000);
  return `${m}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`;
};
const km = m => (m / 1000).toFixed(1) + ' km';
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
const badge = r =>
  h('span', { class: 'cm-badge cm-c' + r.class, title: 'Class and performance index' }, h('b', { text: r.class }), digits(r.pi));
const BAR_NAMES = { power: 'Power', top: 'Top speed', grip: 'Grip', brakes: 'Brakes', weight: 'Weight' };
function statBars(before, after) {
  return h(
    'div',
    { class: 'cm-bars' },
    Object.entries(BAR_NAMES).map(([k, name]) => {
      const a = before[k],
        b = after ? after[k] : a,
        good = k === 'weight' ? b < a : b > a;
      const bar = h(
        'span',
        {
          class: 'cm-bar',
          role: 'img',
          'aria-label': `${name} ${Math.round(a * 100)}${b === a ? '' : ` to ${Math.round(b * 100)}`} of 100`,
        },
        h('i', { style: `width:${Math.min(a, b) * 100}%` }),
        b === a
          ? null
          : h('u', {
              class: good ? 'good' : 'less',
              style: `left:${Math.min(a, b) * 100}%;width:${Math.max(1.5, Math.abs(b - a) * 100)}%`,
            }),
      );
      return h('div', {}, h('span', { text: name }), bar);
    }),
  );
}

export function createMenu(root, { career, lists = {}, actions = {}, sound = () => {} }) {
  const act = (name, ...a) => actions[name]?.(...a);
  const names = (list, n, fallback) => Array.from({ length: n }, (_, i) => list?.[i]?.name || `${fallback} ${i + 1}`);
  const PAINT =
    lists.PAINTS?.length >= 8
      ? lists.PAINTS
      : ['#e8e4da', '#d8423c', '#f0b73f', '#3f8f6b', '#3566b8', '#7a2f45', '#8fa3b0', '#1c1a24'].map((hex, i) => ({
          name: 'Paint ' + (i + 1),
          hex,
        }));
  const GLOW = Array.from({ length: 6 }, (_, i) => lists.GLOWS?.[i] || { name: i ? 'Glow ' + i : 'None', hex: null });
  const LOOKS = {
    paint: PAINT.map(p => p.name),
    wheels: names(lists.WHEELS, 3, 'Wheels'),
    wing: names(lists.WINGS, 3, 'Wing'),
    glow: GLOW.map(g => g.name),
  };

  root.classList.add('cm');
  const bench = createBench(),
    road = createGuideBench();
  const veil = h('div', { class: 'cm-screen', hidden: true });
  const live = h('div', { class: 'cm-sr', role: 'status', 'aria-live': 'polite' });
  const settingsSlot = h('div', { class: 'cm-settings' });
  const hudEl = h('div', { class: 'cm-hud', hidden: true });
  const pops = h('div', { class: 'cm-pops', 'aria-hidden': 'true' });
  root.append(hudEl, veil, pops, live);

  let stack = [],
    ctx = {},
    previewing = false,
    counter = 0,
    sel = {},
    lastFocus = null;
  const top = () => stack[stack.length - 1];
  const car = () => career.state.current;
  const carName = id => CAR_STATS[id].name;
  /** Show a car, as it is or with another look or parts. what: the thing to look at, as in js/workshop.js focus */
  const preview = (id, look, parts, what = 'car', level) => {
    previewing = true;
    act('preview', id, look || career.state.cars[id]?.look || restoring(career, id) || { paint: 0, wheels: 0, wing: 0, glow: 0 }, parts);
    act('focus', what, level);
  };
  const endPreview = () => {
    if (previewing) {
      previewing = false;
      act('previewEnd');
    }
  };
  const say = t => {
    live.textContent = '';
    live.textContent = t;
  };
  const attempt = (result, msg) => {
    if (result.ok) {
      sound('buy');
      act('changed');
      if (msg) say(msg);
      render();
    } else {
      sound('deny');
      pop(result.why, 'warn');
      say(result.why);
    }
    return result.ok;
  };

  // ------------------------------------------------------------ frame pieces
  const wallet = () =>
    h(
      'div',
      { class: 'cm-wallet' },
      h('span', { class: 'cm-cash', text: yen(career.state.cash) }),
      h('span', { class: 'cm-fans', text: num(career.state.fans) + ' fans' }),
    );
  const button = (label, fn, props = {}) =>
    h(
      'button',
      {
        type: 'button',
        ...props,
        class: 'cm-btn ' + (props.class || ''),
        onclick: e => {
          if (e.currentTarget.getAttribute('aria-disabled') === 'true') {
            sound('deny');
            if (props.why) pop(props.why, 'warn');
            return;
          }
          fn(e);
        },
      },
      label,
    );
  const go = (screen, arg) => {
    if (
      [
        'garage',
        'dealer',
        'bar',
        'setup',
        'tune',
        'look',
        'gauges',
        'gps',
        'mods',
        'livery',
        'legends',
        'dyno',
        'force',
        'luck',
        'mechanic',
        'kintsugi',
        'fans',
      ].includes(screen) &&
      act('chased')
    ) {
      sound('deny');
      return pop('Lose the police first', 'warn');
    }
    sound('ok');
    stack.push({ screen, arg });
    gps.deselect();
    render(true);
  };
  function panel(kind, title, jp, body, foot, { back: canBack = true, money = true } = {}) {
    return h(
      'section',
      { class: 'cm-panel cm-' + kind, role: 'dialog', 'aria-label': title },
      h(
        'header',
        {},
        canBack ? button('Back', () => back(), { class: 'cm-back', 'data-k': 'back', 'aria-label': 'Back' }) : null,
        h('h2', {}, title, jp ? h('small', { lang: 'ja', text: jp, style: `--n:${jp.length}` }) : null),
        money ? wallet() : null,
      ),
      h('div', { class: 'cm-body' }, body),
      foot ? h('footer', {}, foot) : null,
    );
  }

  // ------------------------------------------------------------ paying
  // Nothing is paid for on the first press: it is shown first, then this bar at the foot of the panel asks once more.
  let ask = null;
  const settle = () => (ask = null);
  /** Ask before paying. what: the name shown, run: does it, key: the button to go back to, stay: leave the focus there, wear: what is tried on meanwhile */
  const buy = (what, price, run, { key, stay, wear, sell } = {}) => {
    ask = { what, price, run, key, wear, sell, on: top(), t: performance.now() };
    sound('ok');
    say(`${what} for ${yen(price)}?`);
    lastFocus = stay ? key : 'pay';
    render();
  };
  /** The same on the button itself (Tune): the first press shows what it does and writes askAgain below, the second one pays. A double click
   * buys; a key held down does not. Show it with askAgain(key) under the button, and call settle() in whatever else changes the car there */
  const buyTwice = (what, price, run, { key }) => {
    if (ask?.on === top() && ask.key === key && ask.what === what && ask.price === price) return payTwice();
    ask = { what, price, run, key, on: top(), tap: keys ? null : tap };
    sound('ok');
    say(`${what} for ${yen(price)}? ${againText(price - career.state.cash)}`);
    lastFocus = key;
    render();
  };
  const payTwice = () => {
    if (held) return;
    const { run, key, price } = ask;
    if (price > career.state.cash) {
      sound('deny');
      return pop('Not enough money', 'warn');
    }
    settle();
    lastFocus = key;
    run();
  };
  // the first click may move the button (a box above it closes, the panel scrolls): a quick second one on the same spot is still meant for it
  let tap = null;
  veil.addEventListener(
    'click',
    e => {
      if (!e.detail) return; // a key or a gamepad
      const was = tap;
      tap = { x: e.clientX, y: e.clientY, t: performance.now() };
      if (!was || ask?.tap !== was || ask.on !== top()) return;
      if (tap.t - was.t > 500 || Math.hypot(tap.x - was.x, tap.y - was.y) > 16) return;
      e.stopPropagation();
      payTwice();
    },
    true,
  );
  const againText = short =>
    short > 0 ? `${yen(short)} short` : `${keys ? 'Press' : matchMedia('(hover: none)').matches ? 'Tap' : 'Click'} again to confirm`;
  /** The small line under a button that waits for its second press, or null */
  const askAgain = key =>
    ask?.on === top() && ask.key === key ? h('p', { class: 'cm-again', text: againText(ask.price - career.state.cash) }) : null;
  /** The bar for the panel's foot, or null */
  /** Snow tyres for one car, in the garage: asked before paying like everything else, then on and off as you like */
  const snowButton = k => {
    const short = career.state.cash < SNOW_TYRES.price;
    const { snow, snowOff } = career.state.cars[k];
    if (snow)
      return button(
        `${SNOW_TYRES.name}: ${snowOff ? 'off' : 'on'}`,
        () => attempt(career.fitSnow(k, !!snowOff), `${SNOW_TYRES.name} ${snowOff ? 'fitted' : 'taken off'}`),
        { 'data-k': 'snow', 'aria-pressed': String(!snowOff) },
      );
    return button(
      `${SNOW_TYRES.name} ${yen(SNOW_TYRES.price)}`,
      () => buy(SNOW_TYRES.name, SNOW_TYRES.price, () => attempt(career.buySnow(k), SNOW_TYRES.name + ' fitted'), { key: 'snow' }),
      { 'data-k': 'snow', ...(short ? { 'aria-disabled': 'true', why: 'Not enough money' } : {}) },
    );
  };
  /** The mechanic, from the garage: how much is to be done to a car */
  const mechanicButton = k => {
    const list = career.bill(k);
    return button(list.length ? `Repairs ${yen(repairs.total(list))}` : 'Repairs', () => ((sel.fix = null), go('mechanic', k)), {
      'data-k': 'mechanic',
    });
  };
  /** Selling a car from the garage (js/sell.js): asked twice, as anything paid for is */
  const sellButton = k => {
    if (!career.canSell(k).ok) return null;
    const price = career.salePrice(k),
      only = onlyCarFor(career, k),
      note = only ? `It is your only car for ${only.name}.` : 'Its parts, paint and setup go with it.';
    return button(
      `Sell ${yen(price)}`,
      () =>
        buy(
          `Sell the ${carName(k)}`,
          price,
          () => {
            act('written'); // the drive so far goes into its book first
            if (attempt(career.sellCar(k), carName(k) + ' sold')) {
              sel.garage = car();
              render();
            }
          },
          { key: 'sell', sell: note },
        ),
      { 'data-k': 'sell' },
    );
  };
  /** At the dealer: ninety seconds in it before you pay (js/testdrive.js) */
  const testButton = k =>
    button(
      'Test drive',
      () => {
        const no = act('testWhy');
        if (no) return (sound('deny'), pop(no, 'warn'));
        sound('ok');
        settle();
        sel.said = null;
        act('testDrive', k);
      },
      { 'data-k': 'test' },
    );
  const payBar = () => {
    if (ask && ask.on !== top()) ask = null;
    if (!ask) return null;
    const { what, price, run, key, sell, t } = ask,
      left = career.state.cash + (sell ? price : -price),
      after = sell ? `${yen(left)} after. ${sell}` : left < 0 ? 'Not enough money' : `${yen(left)} left after`;
    return [
      h('p', { class: 'cm-ask' }, h('b', { text: what }), h('small', { text: after })),
      button(
        sell ? `Sell for ${yen(price)}` : left < 0 ? `${yen(-left)} short` : `Pay ${yen(price)}`,
        () => {
          // a held key or a double tap must not pay by itself
          if (performance.now() - t < 350) return;
          settle();
          lastFocus = key || null;
          run();
        },
        { class: 'cm-primary', 'data-k': 'pay', 'aria-disabled': left < 0 ? 'true' : null, why: 'Not enough money' },
      ),
      button(
        'Not now',
        () => {
          settle();
          sound('back');
          lastFocus = key || null;
          render();
        },
        { 'data-k': 'notnow' },
      ),
    ];
  };

  // ------------------------------------------------------------ screens
  // changing nights: a small mark in the pause menu, only when tonight is not clear
  const tonight = () => {
    const n = act('night');
    if (!n) return null;
    const v = s('svg', { viewBox: '0 0 8 8', class: 'cm-ico', 'aria-hidden': 'true' });
    v.append(s('path', { d: n.icon }));
    return h('small', { class: 'cm-night' }, v, ` Tonight: ${n.name} `, h('span', { lang: 'ja', text: n.jp }));
  };
  // the ending (js/ending.js), once the finale is won: marked the first time it is there, and never pushed
  let endingNew = false;
  const ending = item => {
    if (!career.state.done.final || act('racing')) return null;
    if (!career.state.ending) {
      endingNew = true;
      act('offeredEnding');
    }
    const due = again.dawnDue(career.state), // of another night
      seen = career.state.ending === 2 && !due,
      b = item(
        seen ? 'Watch the ending again' : 'Watch the ending',
        '夜明け',
        'star',
        () => {
          if (!act('canEnding')) return pop('Not in the middle of something', 'warn');
          sound('ok');
          close();
          act('ending');
        },
        'ending',
      );
    if ((endingNew || due) && !seen) b.classList.add('cm-new');
    return b;
  };
  const nightlyItem = item => {
    const b = item("Tonight's list", '今夜の三本', 'star', () => go('nightly'), 'nightly');
    b.querySelector('span').append(h('b', { class: 'nl-count', text: '  ' + nightlyCount(career) }));
    return b;
  };
  const stampsItem = item => {
    const b = item('Stamp book', 'スタンプ帳', 'star', () => go('stamps'), 'stamps');
    b.querySelector('span').append(h('b', { class: 'nl-count', text: '  ' + stampCount(career) }));
    return b;
  };
  const hallItem = item => {
    const b = item('Fukubiki Hall', '福引会館', 'star', () => go('luck'), 'luck'),
      n = tickets(career.state) + (freeDue(career.state, today()) ? 1 : 0);
    if (n) b.querySelector('span').append(h('b', { class: 'nl-count', text: '  ×' + n }));
    return b;
  };
  const floorItem = item => {
    const b = item('Skill floor', '技の床', 'race', () => go('skillfloor'), 'skillfloor');
    b.querySelector('span').append(h('b', { class: 'nl-count', text: '  ' + floorLine(career.state) }));
    return b;
  };
  const clubItem = item => {
    const b = item('House mode', 'ハウス', 'note', () => go('club'), 'club');
    b.querySelector('span').append(
      h('b', { class: 'nl-count', text: '  ' + clubLine(act('club'), career.state).replace(/ of (\d+).*/, '/$1') }),
    );
    return b;
  };
  let paintShop;
  /** What the screens of js/rise-ui.js and its parts are lent */
  const riseKit = () => ({
    career,
    camp: act('camp'),
    rise: act('camp')?.rise,
    button,
    h,
    icon,
    panel,
    sound,
    say,
    pop,
    buy,
    payBar,
    render,
    go,
    act,
    close,
    back,
    save: () => act('saveNow'),
    focusNext: k => (lastFocus = k),
    yen,
    num,
    badge,
    // for your own garage, which is a place behind its screen (js/home-ui.js)
    wallet,
    settle,
    keyed: () => stack.length && keys,
    show: o => {
      previewing = true;
      act('den', o);
    },
    /** Into a race made by race() of js/rise-ui.js, or say why not */
    start(ev) {
      const why = act('riseBusy');
      if (why) return (sound('deny'), pop(why, 'warn'));
      sound('ok');
      close();
      act('riseStart', ev);
    },
  });
  const SCREENS = {
    fans: () =>
      fanScreen({
        ...{ career, button, sound, render, buy, payBar, attempt, wallet },
        save: () => act('save'),
        back: () => back(),
        show: o => {
          previewing = true;
          act('house', o);
        },
      }),
    luck: () =>
      luckScreen({
        ...{ h, button, career, say, sound, render, sel, yen },
        save: () => act('save'),
        back: () => back(),
        live: () => stack.length > 0 && top().screen === 'luck',
        show: o => {
          previewing = true;
          act('luck', o);
        },
        hall: () => act('hall'),
        render: k => {
          lastFocus = k;
          render();
        },
      }),
    ...riseScreens(riseKit),
    riseResult: out => riseResult(out, riseKit()),
    stamps: () => stampsScreen({ career, button, panel, sound, say, render, focusNext: k => (lastFocus = k), save: () => act('save') }),
    starter() {
      const id = (sel.starter ||= STARTERS[0]);
      preview(id);
      return panel(
        'side',
        'Choose your first car',
        '最初の一台',
        [
          h('p', { class: 'cm-note', text: 'One of these is yours, free. You can buy the other later.' }),
          STARTERS.map(k =>
            row(
              k,
              sel.starter === k,
              () => {
                sel.starter = k;
                render();
              },
              carName(k),
              CAR_STATS[k].jp,
              badge(career.rating(k)),
              () => [
                h('p', {
                  text:
                    k === 'momo'
                      ? 'Small, light and front driven. Forgiving and eager.'
                      : 'Rear driven and happy to slide. Faster, and it expects a little care.',
                }),
                statBars(career.bars(k)),
                button(
                  'Take the ' + carName(k).split(' ')[1],
                  () => {
                    if (attempt(career.pickStarter(k), carName(k) + ' is yours')) {
                      stack = [{ screen: 'hub' }];
                      render(true);
                    }
                  },
                  { class: 'cm-primary', 'data-k': 'take' },
                ),
              ],
            ),
          ),
        ],
        [
          button(
            'Casual drive',
            () => {
              sound('ok');
              close();
              act('casual');
            },
            { 'data-k': 'casual' },
          ),
          button('Save account', () => act('account'), { 'data-k': 'account' }),
        ],
        { back: false, money: false },
      );
    },
    hub() {
      const n = career.storyChapter(),
        ch = CHAPTERS[n - 1],
        mine = EVENTS.filter(
          e => e.chapter === n && !e.least && !e.season && !e.myth && !e.only && !(e.secret && career.status(e.id).status === 'locked'),
        ),
        done = mine.filter(e => career.now(e.id)).length,
        nights = again.round(career.state);
      if (car()) preview(car());
      const on = act('racing'),
        slip = act('slipRace');
      if (!on) nightlyDue(career);
      const item = (label, jp, ico, fn, k) =>
        button([icon(ico), h('span', { text: label }), h('small', { lang: 'ja', text: jp })], fn, { class: 'cm-item', 'data-k': k });
      const hub = panel(
        'side',
        'Midnight loop',
        '真夜中の環',
        [
          h(
            'div',
            { class: 'cm-chapter' },
            h(
              'span',
              {},
              nights ? h('small', { lang: 'ja', class: 'ag-night', text: again.nightName(nights).jp + ' ' }) : null,
              `Chapter ${n}: ${ch.name}`,
            ),
            h('small', { text: `${done} of ${mine.length} events` }),
            car() ? h('small', {}, carName(car()), ' ', badge(career.rating())) : null,
            tonight(),
          ),
          h(
            'nav',
            { class: 'cm-menu' },
            ending(item),
            on
              ? item(
                  'Restart ' + (eventById(on) || jobById(on)).name,
                  'もう一度',
                  'time',
                  () => {
                    sound('ok');
                    close();
                    act('startEvent', on);
                  },
                  'again',
                )
              : null,
            on
              ? item(
                  'Quit the event',
                  'やめる',
                  'player',
                  () => {
                    sound('back');
                    close();
                    act('quit');
                  },
                  'quit',
                )
              : null,
            act('battling')
              ? item(
                  'Give up the battle',
                  'やめる',
                  'player',
                  () => {
                    sound('back');
                    close();
                    act('quit');
                  },
                  'quit',
                )
              : null,
            slip ? null : nightlyItem(item),
            item('Map', '地図', 'race', () => go('map'), 'map'),
            item('Garage', '車庫', 'garage', () => go('garage'), 'garage'),
            car() ? item('Mechanic', '整備士', 'garage', () => go('setup', car()), 'setup') : null,
            item('Dealer', '販売店', 'dealer', () => go('dealer'), 'dealer'),
            career.chapter() > 1 ? item('Legends', '伝説', 'star', () => go('legends'), 'legends') : null,
            item('Records', '記録', 'time', () => go('records'), 'records'),
            stampsItem(item),
            on || slip || act('battling') ? null : hallItem(item),
            Object.keys(career.state.finds.at).length || career.state.stash || career.state.legend?.asked || career.state.legend?.n
              ? item('Rumours', '噂', 'star', () => go('rumours'), 'rumours')
              : null,
            act('club') ? clubItem(item) : null,
            on || slip || act('battling') || !act('school') ? null : floorItem(item),
            on || slip || act('battling') ? null : item('Fan club', 'ファンクラブ', 'star', () => go('fans'), 'fans'),
            item('Radio', 'ラジオ', 'note', () => act('radio'), 'radio'),
            item('Settings', '設定', 'star', () => go('settings'), 'settings'),
            item('Save account', 'セーブ', 'player', () => act('account'), 'account'),
            on || slip || act('battling')
              ? null
              : item(
                  'Casual drive',
                  'ドライブ',
                  'race',
                  () => {
                    sound('ok');
                    close();
                    act('casual');
                  },
                  'casual',
                ),
          ),
        ],
        [
          button(
            'Back to the road',
            () => {
              sound('ok');
              close();
              act('resume');
            },
            { class: 'cm-primary', 'data-k': 'road', 'data-first': true },
          ),
          button(
            'Leave to title',
            () => {
              sound('back');
              close();
              act('toTitle');
            },
            { 'data-k': 'title' },
          ),
          // a newer build is online: not in the middle of something that would be lost
          update.found && !act('busy')
            ? button(
                update.words,
                () => {
                  act('saveNow');
                  update.load();
                },
                { class: 'cm-update', 'data-k': 'update' },
              )
            : null,
        ],
      );
      if (slip) slipPause(hub, slip);
      else if (career.state.slip?.prize)
        hub.querySelector('.cm-menu').prepend(item('Collect winnings', '賞品', 'star', () => go('slipResult'), 'prize'));
      mailHub(hub, mailKit());
      cupHub(hub, cupKit());
      riseHub(hub, riseKit());
      return arrange(hub, { h, cash: yen(career.state.cash), car: car() ? carName(car()) : '', hifi: () => act('hifi') });
    },
    school: () => schoolScreen(schoolKit()),
    schoolresult: r => schoolResult(r, schoolKit()),
    schoolpause: () => (act('school').floor.on ? floorScreen : schoolPause)(schoolKit()),
    skillfloor: () => floorScreen(schoolKit()),
    jumped: () =>
      panel(
        'side',
        'Somebody else’s car',
        '乗り換え中',
        [h('p', { class: 'cm-note', text: 'Your own car is waiting at the kerb. Nothing that happens in this one is written down.' })],
        [
          button(
            'Keep driving',
            () => {
              sound('ok');
              close();
              act('resume');
            },
            { class: 'cm-primary', 'data-k': 'road', 'data-first': true },
          ),
          button(
            'Back to my car',
            () => {
              sound('back');
              close();
              act('resume');
              act('jumpQuit');
            },
            { 'data-k': 'quit' },
          ),
        ],
        { back: false, money: false },
      ),
    keys: () => keysScreen({ panel, button, h, sound, say, render }),
    club: () =>
      clubScreen({
        ...{ panel, button, h, sound, say, pop, render, focusNext: k => (lastFocus = k), club: act('club') },
        tune: (id, title) => act('clubTune', id, title), // title: one of the station's records
        listening: () => act('listening'),
        gig: act('gig'),
        night: id => act('clubNight', id), // starts it and closes the menu; says why not, or ''
        state: career.state,
        floor: () => go('skillfloor'),
      }),
    clubresult: () =>
      clubResult({
        ...{ panel, button, h, sound, say, pop, render, act, focusNext: k => (lastFocus = k), club: act('club'), gig: act('gig') },
        night: id => act('clubNight', id),
        state: career.state,
        go,
        road: () => (sound('ok'), close(), act('resume')),
      }),
    uilook: () => lookScreen({ panel, button, h, sound, say, render }),
    damage: () => damageScreen({ panel, button, h, sound, say, render, id: car() }),
    rules: () => rulesScreen({ panel, button, h, sound, say, pop, render, focusNext: k => (lastFocus = k), house: act('house') }),
    kintsugi: () => kintsugiScreen({ ...{ h, panel, button, career, attempt, act, say, sound, render }, focusNext: k => (lastFocus = k) }),
    settings() {
      dispatchEvent(new Event('club-changed')); // the medals may have
      return panel('side', 'Settings', '設定', [
        settingsSlot,
        settingsSlot.childElementCount
          ? null
          : h('p', { class: 'cm-note', text: 'Nothing to set here yet. Sound and camera controls are on the deck below.' }),
      ]);
    },
    map: () => markMap(gps.screen(), career, EVENTS),
    meet: () => meets.screen(),
    meetlook: () => meets.close(),
    setup: id => {
      preview(id || car(), null, null, 'setup');
      return tuner.screen(id || car());
    },
    bar: () => bar.screen(),
    scene: id => bar.scene(id),
    jobend: x => bar.ended(x),
    garage() {
      const ids = [...ownedMyths(career), ...owned(career, [...CAR_IDS, ...LOT_IDS])];
      const id = career.owns(sel.garage) || restoring(career, sel.garage) ? sel.garage : car();
      sel.garage = id;
      if (id) preview(id);
      const el = panel(
        'side',
        'Garage',
        '車庫',
        ids.length
          ? [xNews()].concat(
              ids.map(k =>
                row(
                  k,
                  k === id,
                  () => {
                    sel.garage = k;
                    render();
                  },
                  carName(k),
                  k === car() ? 'Driving now' : CAR_STATS[k].jp,
                  badge(career.rating(k)),
                  () => [
                    statBars(career.bars(k)),
                    armourSays(k) ? h('p', { class: 'cm-armour', text: armourSays(k) }) : null,
                    masteryLine(career, k, { button, h, go }), // how well you know it
                    h(
                      'div',
                      { class: 'cm-actions' },
                      k === car()
                        ? null
                        : button('Drive this car', () => attempt(career.select(k), carName(k) + ' selected'), {
                            class: 'cm-primary',
                            'data-k': 'use',
                          }),
                      button('Tune', () => go('tune', k), { 'data-k': 'tune', class: k === car() ? 'cm-primary' : '' }),
                      button('Setup', () => go('setup', k), { 'data-k': 'setup' }),
                      mechanicButton(k),
                      button('Look', () => go('look', k), { 'data-k': 'look' }),
                      button('Gauges', () => ((sel.gauge = null), go('gauges', k)), { 'data-k': 'gauges' }),
                      button('GPS', () => ((sel.gps = null), go('gps', k)), { 'data-k': 'gps' }),
                      career.state.stash ? button('Back room', () => go('mods', k), { 'data-k': 'mods' }) : null,
                      career.far
                        ? button(
                            sings(career.state, k) ? 'Engine voice: his' : 'Engine voice: its own',
                            () => {
                              const on = !sings(career.state, k);
                              setSing(career.state, k, on);
                              act('changed');
                              say(on ? `${carName(k)} now sings like the ${CAR.name}` : `${carName(k)} sounds like itself again`);
                              render();
                            },
                            { 'data-k': 'voice' },
                          )
                        : null,
                      tuner.hireButton(k),
                      snowButton(k),
                      k === car() ? button('Dyno', () => (dynoOpen(career, k), go('dyno', k)), { 'data-k': 'dyno' }) : null,
                      sellButton(k),
                    ),
                    garageGoals(career, k), // the car book (dawn-ui.js)
                    garageStory({ career, button, buy, attempt, go }, k), // and what has happened to it (history-ui.js)
                  ],
                ),
              ),
            )
          : h('p', { class: 'cm-note', text: 'No car yet.' }),
        payBar() || [
          kintsugiButton({ h, button, go, career }),
          button(
            ['Police garage ', h('small', { lang: 'ja', text: '警察車庫' })],
            () => {
              Object.assign(sel, { unit: null, tab: 'cars' });
              go('force');
            },
            { 'data-k': 'force' },
          ),
        ],
      );
      sealRows(el, career, ids);
      // the cars still under restoration, after the ones that drive
      el.querySelector('.cm-body').append(
        ...restoreRows(findsKit(), id, k => {
          sel.garage = k;
          render();
        }),
      );
      return el;
    },
    testing: () =>
      panel(
        'side',
        'Test drive',
        '試乗中',
        [
          h('p', {
            class: 'cm-note',
            text: 'Their car, not yours. Nothing that happens in it is written down, and a crash costs nothing.',
          }),
        ],
        [
          button(
            'Keep driving',
            () => {
              sound('ok');
              close();
              act('resume');
            },
            { class: 'cm-primary', 'data-k': 'road', 'data-first': true },
          ),
          button(
            'Bring it back',
            () => {
              sound('back');
              close();
              act('resume');
              act('testQuit');
            },
            { 'data-k': 'quit' },
          ),
        ],
        { back: false, money: false },
      ),
    dyno(id) {
      preview(id || car());
      return dynoScreen({ career, panel, say }, id || car());
    },
    dealer() {
      const id = (sel.dealer ||= CAR_IDS.find(k => !career.owns(k)) || CAR_IDS[0]);
      preview(id);
      return panel(
        'side',
        'Dealer',
        '販売店',
        // in groups (js/dealer.js): the names of the groups in a row, then the cars of the open one
        grouped({ h, open: id, owns: k => career.owns(k), pick: k => ((sel.dealer = k), settle(), sound('ok'), render()), line: carLine }),
        payBar(),
      );
      /** The row of one car */
      function carLine(k) {
        {
          const c = CAR_STATS[k],
            own = career.owns(k),
            soon = !own && LOT_FROM[k] > career.chapter(), // the lot fills up chapter by chapter
            short = !own && (soon || career.state.cash < c.price);
          const line = row(
            k,
            k === id,
            () => {
              sel.dealer = k;
              settle();
              render();
            },
            c.name,
            own ? 'In your garage' : soon ? `From chapter ${LOT_FROM[k]}` : yen(c.price),
            badge(career.rating(k)),
            () => [
              sel.said?.id === k ? h('p', { class: 'cm-note cm-said' }, h('b', { text: 'The salesman: ' }), sel.said.text) : null,
              h(
                'p',
                {},
                h('span', { lang: 'ja', text: c.jp }),
                ` · ${Math.round(c.kw * 1.341)} hp · ${num(c.kg)} kg · ${c.drive.toUpperCase()} · ${c.real || c.top} km/h`,
              ),
              LOT_SAYS[k] ? h('p', { class: 'cm-note', text: LOT_SAYS[k] }) : null,
              armourSays(k) ? h('p', { class: 'cm-armour', text: armourSays(k) }) : null,
              statBars(career.bars(k)),
              masteryLine(career, k, { button, h, go }),
              own
                ? button(
                    'Open in garage',
                    () => {
                      sel.garage = k;
                      go('garage');
                    },
                    { 'data-k': 'buy' },
                  )
                : h(
                    'div',
                    { class: 'cm-actions' },
                    button(
                      soon
                        ? `On the lot from chapter ${LOT_FROM[k]}`
                        : short
                          ? `${yen(c.price - career.state.cash)} short`
                          : `Buy for ${yen(c.price)}`,
                      () => buy(c.name, c.price, () => attempt(career.buyCar(k), c.name + ' bought'), { key: 'buy' }),
                      {
                        class: 'cm-primary',
                        'data-k': 'buy',
                        'aria-disabled': short ? 'true' : null,
                        why: soon ? 'Not on the lot yet' : 'Not enough money',
                      },
                    ),
                    soon ? null : testButton(k),
                  ),
            ],
          );
          return line;
        }
      }
    },
    legends: () => legendsScreen(mythKit(), sel),
    tune(id) {
      if (isMyth(id)) return modsScreen(mythKit(), sel, id);
      const quick = offers(career, id),
        asked = ask?.on === top() ? quick.find(x => 'q-' + x.kind === ask.key) : null; // the quick upgrade that waits for your word
      const pick1 = quick.find(x => x.kind === 'next')?.changes[0];
      const open = (sel.part ||= pick1?.part || PART_IDS[0]),
        swap = open === 'swap', // the engine swap is a row of its own, below the parts
        lv = career.level(id, open),
        own = career.ownedLevel(id, open),
        next = own > lv || own === X_LEVEL || career.partLack(id, open) ? lv : own + 1; // with better parts in store, stay on what is fitted: never one press from buying
      // the level being looked at: the next one to buy, until another is picked
      const at = sel.level?.key === id + open ? sel.level.n : next;
      const show = n => preview(id, null, { ...career.state.cars[id].parts, [open]: n }, open, n);
      if (asked?.kind === 'next') preview(id, null, asked.parts, pick1.part, pick1.to);
      else if (asked) preview(id, null, asked.parts);
      else if (swap) preview(id, null, { ...career.state.cars[id].parts, swap: 1 }, 'engine', X_LEVEL);
      else if (GUARDS[open]) preview(id);
      else show(at);
      const pick = n => {
        sel.level = { key: id + open, n };
        settle();
        if (keys && n !== lv) lastFocus = 'fit';
        render();
      };
      const fitted = (r, msg) => {
        sel.level = null;
        settle();
        attempt(r, msg);
      };
      const body = [
        xNews(),
        h('div', { class: 'cm-sub' }, h('span', { text: carName(id) }), badge(career.rating(id))),
        career.tokens || PART_IDS.some(p => career.ownedLevel(id, p) >= TOP_LEVEL)
          ? h('p', { class: 'cm-tokens' }, h('i', {}), `Prototype tokens: ${career.tokens}`)
          : null,
        quickUpgrades(id, quick, asked),
        quickDowngrade(id),
        equalizer(
          h,
          PART_IDS.map(p => {
            const now = career.level(id, p),
              have = career.ownedLevel(id, p),
              cost = career.partCost(id, p);
            const pips = h(
              'span',
              {
                class: 'cm-pips',
                role: 'img',
                'aria-label': `Level ${levelName(now)} of X${have > now ? `, level ${levelName(have)} in store` : ''}`,
              },
              [0, 1, 2, 3].map(i => h('i', { class: (i < now ? 'on' : i < have ? 'had' : '') + (i === TOP_LEVEL ? ' x' : '') })),
            );
            return row(
              p,
              p === open,
              () => {
                sel.part = p;
                sel.level = null;
                settle();
                render();
              },
              PARTS[p].name,
              (have > now ? PART_LEVELS[p][now] : cost == null ? 'Maxed' : yen(cost) + (have === TOP_LEVEL ? ' and a token' : '')) +
                (p === pick1?.part ? ' · Best next' : ''),
              pips,
              () => {
                const c = career.compare(id, p, at),
                  short = at > own && career.state.cash < cost,
                  proto = at > own && at === X_LEVEL, // the level that takes a token
                  lack = at === own + 1 ? career.partLack(id, p) : null;
                return [
                  h('p', { text: PARTS[p].desc }),
                  h(
                    'div',
                    { class: 'cm-levels', role: 'group', 'aria-label': PARTS[p].name + ' levels' },
                    PART_LEVELS[p].map((name, n) => {
                      const b = button(
                        [
                          h('span', {}, n === X_LEVEL ? h('b', { class: 'cm-x', text: 'X' }) : null, name),
                          h('small', {
                            text:
                              n === lv
                                ? 'Fitted'
                                : n <= own
                                  ? 'Yours'
                                  : n === own + 1
                                    ? yen(cost) + (n === X_LEVEL ? ' and a token' : '')
                                    : `After level ${n - 1}`,
                          }),
                        ],
                        () => pick(n),
                        { 'data-k': 'level' + n, 'aria-pressed': String(n === at), class: n === lv ? 'fitted' : '' },
                      );
                      // the pointer or the focus only shows a level; a press picks it
                      b.addEventListener('focus', () => keys && show(n));
                      b.addEventListener('blur', () => keys && b.isConnected && show(at));
                      b.addEventListener('pointerenter', () => show(n));
                      b.addEventListener('pointerleave', () => show(at));
                      return b;
                    }),
                  ),
                  statBars(c.before, c.after),
                  at === lv
                    ? h('p', { class: 'cm-good', text: lv === X_LEVEL ? 'Fully upgraded.' : 'Fitted to this car.' })
                    : h(
                        'div',
                        { class: 'cm-actions' },
                        at <= own
                          ? button(
                              at < lv ? `Go back to ${at ? 'level ' + at : 'factory'}: free` : `Fit level ${levelName(at)}: free`,
                              () => fitted(career.fitPart(id, p, at), `${PART_LEVELS[p][at]} fitted`),
                              { class: 'cm-primary', 'data-k': 'fit' },
                            )
                          : button(
                              at > own + 1
                                ? `Level ${at - 1} first`
                                : lack
                                  ? 'Token needed'
                                  : short
                                    ? `${yen(cost - career.state.cash)} short`
                                    : `Fit level ${levelName(at)}: ${yen(cost)}${proto ? ' and a token' : ''}`,
                              () => {
                                sel.level = { key: id + p, n: at };
                                buyTwice(
                                  PART_LEVELS[p][at] + (proto ? ', with one token' : ''),
                                  cost,
                                  () => fitted(career.buyPart(id, p), `${PART_LEVELS[p][at]} fitted`),
                                  {
                                    key: 'fit',
                                  },
                                );
                              },
                              {
                                class: 'cm-primary',
                                'data-k': 'fit',
                                'aria-disabled': short || lack || at > own + 1 ? 'true' : null,
                                why: at > own + 1 ? `Buy level ${at - 1} first` : lack || 'Not enough money',
                              },
                            ),
                        h('span', { class: 'cm-pi' }, badge(c.piBefore), ' to ', badge(c.piAfter)),
                      ),
                  askAgain('fit'),
                  proto ? tokenNote() : null,
                  own > lv || at < lv ? h('p', { class: 'cm-note', text: 'Parts you take off stay with this car.' }) : null,
                ];
              },
            );
          }),
        ),
        swapRow(id, swap),
        guardRows(id, open),
      ];
      return panel('side', 'Tune', '整備', body);
    },
    look(id) {
      const own = career.state.cars[id];
      // a found car's first paint and wheels are its own
      const mine = findOf(id) || ownLook(id),
        paints = mine ? [mine.paint, ...PAINT.slice(1)] : PAINT,
        names_ = mine ? { ...LOOKS, paint: paints.map(p => p.name), wheels: [mine.rim.name, ...LOOKS.wheels.slice(1)] } : LOOKS;
      // what is being tried on: any mix of paint, wheels, wing and light, paid for together
      const tried = (ask?.on === top() && ask.wear) || {},
        wear = { ...own.look, ...tried };
      preview(id, wear, null, sel.look?.on === top() ? sel.look.key : 'car');
      const tryOn = (key, i, name) => {
        const again = ask && tried[key] === i,
          set = { ...tried, [key]: i };
        if (set[key] === own.look[key]) delete set[key];
        sel.look = { on: top(), key }; // what the camera looks at
        if (again) {
          lastFocus = 'pay';
          sound('ok');
          return render();
        }
        settle();
        const cost = career.lookCost(id, set),
          wear = () => attempt(career.setLook(id, set), `${name} applied`);
        if (!Object.keys(set).length) {
          sound('ok');
          return render();
        }
        if (!cost) return wear();
        const names = Object.entries(set).map(([k, n]) => names_[k][n]);
        // the focus stays on the swatch, so that more can be tried on: a second press goes to the price
        buy(names.join(', '), cost, wear, { key: key + i, stay: true, wear: set });
      };
      const group = (key, title, jp) =>
        h(
          'fieldset',
          {},
          h('legend', {}, title, ' ', h('small', { lang: 'ja', text: jp })),
          h(
            'div',
            { class: 'cm-swatches' + (key === 'paint' ? ' paint' : '') },
            names_[key].map((name, i) => {
              if (key === 'paint' && i === GIFT_PAINT && !career.gift) return null;
              if (key === 'paint' && i === SHADOW_PAINT && !career.page) return null;
              if (key === 'paint' && i === PAINT && !career.far) return null;
              if (key === 'paint' && isPrize(i) && !paintsOf(career.state).includes(i)) return null;
              if (key === 'paint' && isPrizePaint(i) && !risePaints(career.state).includes(i)) return null; // js/rise.js
              if (key === 'paint' && LUCK_PAINTS.some(x => x.id === i) && !luckPaints(career.state).includes(i)) return null; // Fukubiki Hall
              if (key === 'paint' && i === WANTED_PAINT && !wantedPaint(career.state)) return null; // wanted level 5 (js/wanted.js)
              const next = { ...wear, [key]: i },
                cost = career.lookCost(id, { [key]: i }),
                on = wear[key] === i;
              const hex = key === 'paint' ? paints[i].hex : key === 'glow' ? GLOW[i].hex : null;
              const b = button(
                [
                  hex != null
                    ? h('i', {
                        class: 'cm-chip',
                        style: `background:${typeof hex === 'number' ? '#' + hex.toString(16).padStart(6, '0') : hex}`,
                      })
                    : null,
                  key === 'paint' ? null : h('span', { text: name }),
                  cost ? h('small', { text: yen(cost) }) : null,
                ],
                () => tryOn(key, i, name),
                { 'data-k': key + i, 'aria-pressed': String(on), 'aria-label': `${title}: ${name}${cost ? ', ' + yen(cost) : ''}` },
              );
              const show = () => preview(id, next, null, key);
              b.addEventListener('focus', () => keys && show()); // not when the screen opens: that shows the car as it is
              b.addEventListener('pointerenter', show);
              b.addEventListener('pointerleave', () => preview(id, wear, null, key));
              return b;
            }),
          ),
        );
      const body = [
        h('div', { class: 'cm-sub' }, h('span', { text: carName(id) }), h('small', { text: names_.paint[wear.paint] })),
        group('paint', 'Paint', '塗装'),
        group('wheels', 'Wheels', 'ホイール'),
        isMyth(id) ? null : group('wing', 'Wing', '羽根'), // theirs are extreme modifications
        group('glow', 'Underglow', '下回りの光'),
        button('Paint shop: stickers and stripes', () => go('livery', id), { 'data-k': 'livery', class: 'lv-open' }),
      ];
      return panel('side', 'Look', '見た目', body, payBar());
    },
    gauges(id) {
      preview(id, null, null, 'gauges');
      const fit = career.state.cars[id].gauge,
        spec = career.spec(id),
        of = kind => GAUGE_IDS.filter(k => GAUGES[k].kind === kind),
        now = fit?.cluster || 'std',
        open = (sel.gauge ||= now);
      // what the bench shows: the open cluster, with everything else as fitted, or as `more` would have it
      const trying = ask?.on === top() ? ask.wear : null;
      const show = more => bench.show({ ...fit, cluster: open, ...trying, ...more }, spec);
      show();
      const take = (k, on) => {
        const own = career.ownsGauge(k),
          name = GAUGES[k].name;
        if (own) {
          settle();
          return attempt(career.fitGauge(id, k, on), name + (on ? ' on' : ' off'));
        }
        const { kind, price } = GAUGES[k];
        // it stays on the bench while the question stands
        const wear = kind === 'cluster' ? null : kind === 'light' ? { light: k } : { [k]: true };
        buy(name, price, () => attempt(career.buyGauge(id, k), name + ' bought'), { key: kind === 'cluster' ? 'fit' : 'g-' + k, wear });
      };
      const short = k => !career.ownsGauge(k) && career.state.cash < GAUGES[k].price;
      const deny = k => (short(k) ? { 'aria-disabled': 'true', why: 'Not enough money' } : {});
      const extra = k => {
        const on = career.gaugeFitted(id, k),
          own = career.ownsGauge(k);
        const b = button(
          [
            h(
              'span',
              {},
              GAUGES[k].name,
              ' ',
              h('small', { lang: 'ja', text: GAUGES[k].jp }),
              h('small', { class: 'gg-what', text: GAUGES[k].desc }),
            ),
            h('b', { text: own ? (on ? 'On' : 'Off') : yen(GAUGES[k].price) }),
          ],
          () => take(k, !on),
          { class: 'gg-extra', 'data-k': 'g-' + k, 'aria-pressed': own ? String(on) : null, ...deny(k) },
        );
        if (k !== 'chime') hover(b, () => show({ [k]: true }), show);
        return b;
      };
      const hover = (b, on, off) => {
        b.addEventListener('focus', () => keys && on());
        b.addEventListener('blur', () => bench.el.isConnected && off());
        b.addEventListener('pointerenter', on);
        b.addEventListener('pointerleave', () => off());
      };
      const plain = open === 'std';
      const body = [
        bench.el,
        h('div', { class: 'cm-sub' }, h('span', { text: carName(id) }), h('small', { text: GAUGES[now].name })),
        of('cluster').map(k => {
          const g = GAUGES[k],
            own = career.ownsGauge(k);
          return row(
            k,
            k === open,
            () => {
              sel.gauge = k;
              settle();
              render();
            },
            g.name,
            k === now ? 'Fitted' : own ? 'Yours' : yen(g.price),
            h('small', { lang: 'ja', text: g.jp }),
            () => [
              h('p', { text: g.desc }),
              k === now
                ? h('p', { class: 'cm-good', text: 'Fitted to this car.' })
                : button(
                    short(k) ? `${yen(g.price - career.state.cash)} short` : own ? 'Fit' : `Buy and fit for ${yen(g.price)}`,
                    () => take(k, true),
                    {
                      class: 'cm-primary',
                      'data-k': 'fit',
                      ...deny(k),
                    },
                  ),
            ],
          );
        }),
        h('fieldset', {}, h('legend', {}, 'Extras ', h('small', { lang: 'ja', text: '追加' })), of('extra').map(extra)),
        h(
          'fieldset',
          {},
          h('legend', {}, 'Lighting ', h('small', { lang: 'ja', text: '照明' })),
          plain ? h('p', { class: 'cm-note', text: 'The standard cluster keeps its own colour. The others can change.' }) : null,
          plain
            ? null
            : h(
                'div',
                { class: 'cm-swatches' },
                ['', ...of('light')].map(k => {
                  const on = k ? career.gaugeFitted(id, k) : !fit?.light,
                    cost = k && !career.ownsGauge(k) ? GAUGES[k].price : 0;
                  const b = button(
                    [
                      h('i', { class: 'cm-chip', style: `background:${k ? LIGHTS[k] : 'linear-gradient(90deg,#ffb347 50%,#6fe4ff 0)'}` }),
                      h('span', { text: k ? GAUGES[k].name : 'Its own' }),
                      cost ? h('small', { text: yen(cost) }) : null,
                    ],
                    () => {
                      if (on) return (settle(), render());
                      if (k) take(k, true);
                      else attempt(career.fitGauge(id, fit.light, false), 'Its own colour');
                    },
                    { 'data-k': 'g-' + (k || 'own'), 'aria-pressed': String(on), ...(k ? deny(k) : {}) },
                  );
                  hover(b, () => show({ light: k || null }), show);
                  return b;
                }),
              ),
        ),
      ];
      return panel('side', 'Gauges', 'メーター', body, payBar());
    },
    /** What the navigation puts on the road: bought and fitted like a gauge cluster */
    gps(id) {
      preview(id, null, null, 'gauges');
      const list = GAUGE_IDS.filter(k => GAUGES[k].kind === 'gps'),
        now = list.find(k => career.gaugeFitted(id, k)),
        open = (sel.gps ||= now);
      road.show(open, GAUGES[open].name);
      const take = k => {
        const { name, price } = GAUGES[k];
        if (career.ownsGauge(k)) {
          settle();
          return attempt(career.fitGauge(id, k), name + ' on');
        }
        buy(name, price, () => attempt(career.buyGauge(id, k), name + ' bought'), { key: 'fit' });
      };
      const body = [
        road.el,
        h('div', { class: 'cm-sub' }, h('span', { text: carName(id) }), h('small', { text: GAUGES[now].name })),
        list.map(k => {
          const g = GAUGES[k],
            own = career.ownsGauge(k),
            short = g.price - career.state.cash;
          return row(
            k,
            k === open,
            () => {
              sel.gps = k;
              settle();
              render();
            },
            g.name,
            k === now ? 'Fitted' : own ? 'Yours' : yen(g.price),
            h('small', { lang: 'ja', text: g.jp }),
            () => [
              h('p', { text: g.desc }),
              k === now
                ? h('p', { class: 'cm-good', text: 'Fitted to this car.' })
                : button(own ? 'Fit' : short > 0 ? `${yen(short)} short` : `Buy and fit for ${yen(g.price)}`, () => take(k), {
                    class: 'cm-primary',
                    'data-k': 'fit',
                    ...(!own && short > 0 ? { 'aria-disabled': 'true', why: 'Not enough money' } : {}),
                  }),
            ],
          );
        }),
        h('p', { class: 'cm-note', text: 'A line needs somewhere to go: set a destination on the map, or start an event.' }),
      ];
      return panel('side', 'GPS', 'ナビ', body, payBar());
    },
    records() {
      const st = career.state.stats,
        done = Object.values(career.state.done);
      const fact = (name, v) => h('div', {}, h('dt', { text: name }), h('dd', { text: v }));
      return panel(
        'wide',
        'Records',
        '記録',
        h(
          'div',
          { class: 'cm-cols' },
          h(
            'div',
            {},
            fanRecords({ career, button, go }),
            h('h3', { text: 'The road so far' }),
            h(
              'dl',
              { class: 'cm-facts' },
              fact('Events cleared', `${done.length} of ${EVENTS.length}`),
              fact('Gold medals', String(done.filter(d => d.medal === 'gold').length)),
              fact('Distance', st.km.toFixed(1) + ' km'),
              fact('Top speed', Math.round(st.topKmh) + ' km/h'),
              st.escapes ? fact('Police shaken off', num(st.escapes)) : null,
              fact('Best drift', num(st.driftBest)),
              fact('Best skill chain', num(st.skillBest)),
              career.state.dares ? fact('Dares met', `${num(career.state.dares.n)}, ${num(career.state.dares.best)} in a row`) : null,
              fact(
                'Cars owned',
                `${CAR_IDS.filter(id => career.owns(id)).length} of ${CAR_IDS.length}${LOT_IDS.some(id => career.owns(id)) ? `, ${LOT_IDS.filter(id => career.owns(id)).length} of ${LOT_IDS.length} second-hand` : ''}${foundCount(career) ? `, ${foundCount(career)} found` : ''}${ownedMyths(career).length ? `, ${ownedMyths(career).length} of ${MYTHS.length} legends` : ''}`,
              ),
            ),
            recordLines({ career, button, go }, EVENTS),
            ...taxiRecords(career),
            ...chaseRecords(career),
            ...schoolRecords(schoolKit()),
          ),
          h(
            'div',
            {},
            ...zoneRecords(career, h, stars),
            h('h3', { text: 'Speed traps' }),
            h(
              'ul',
              { class: 'cm-list' },
              TRAPS.map(t => {
                const best = career.state.traps[t.id] || 0,
                  n = t.stars.filter(v => best >= v).length;
                return h(
                  'li',
                  {},
                  h(
                    'span',
                    {},
                    t.name,
                    h('small', {
                      text: `${DISTRICTS[t.di]?.name || (t.road === 'pass' ? 'Tsukimi Pass' : t.far ? PLACES[t.di].name : 'City centre')} · next star ${t.stars[n] ? t.stars[n] + ' km/h' : 'earned'}`,
                    }),
                  ),
                  stars(n),
                  h('b', { text: best ? best + ' km/h' : 'Not yet' }),
                );
              }),
            ),
          ),
          h(
            'div',
            {},
            cupRecords(mailKit()),
            mailRecords(mailKit()),
            h('h3', { text: 'Events' }),
            copyNotes(),
            done.length
              ? h(
                  'ul',
                  { class: 'cm-list' },
                  EVENTS.filter(e => career.state.done[e.id]).map(e => {
                    const d = career.state.done[e.id];
                    return h(
                      'li',
                      {},
                      h('span', {}, e.name, h('small', { text: typeName(e) })),
                      medalIcon(d.medal),
                      h('b', { text: bestText(e, d.best) || noBest(e).slice(2) }),
                    );
                  }),
                )
              : h('p', { class: 'cm-note', text: 'Nothing yet. The map has plenty.' }),
          ),
        ),
      );
    },
    book() {
      const el = bookScreen({ career, button, panel, attempt, say }, CAR_STATS),
        story = bookStory({ career, button, render });
      if (story) el.querySelector('.cm-body').append(story);
      return el;
    },
    livery: id => (paintShop ||= liveryScreen({ h, button, panel, career, act, render, sound, say, preview, top }))(id),
    mods(id) {
      preview(id);
      return backRoom(id, carName(id), { career, button, panel, badge, statBars, attempt });
    },
    rumours: () => rumourScreen(findsKit(), [...legendRow({ ...findsKit(), legend: () => act('listen') }), ...tipRows(findsKit())]),
    nightly: () =>
      nightlyScreen({
        ...findsKit(),
        render: () => render(),
        busy: !!act('racing') || !!act('battling') || !!act('chased'),
      }),
    messages: () => mailScreen(mailKit()),
    mailResult: r => mailResult(r, mailKit()),
    force: () => forceScreen(forceKit()),
    cups: () => cupScreen(cupKit()),
    cupResult: r => cupResult(r, cupKit()),
    event(id) {
      const e = eventById(id),
        st = career.status(id),
        can = career.eligible(id),
        own = career.state.current,
        lower = st.status !== 'locked' && !can.ok && (!e.only || e.only === own) ? setFor(career, own, e.cls) : null; // too strong: older parts will do
      return panel(
        'card',
        e.name,
        e.jp,
        eventDetail(e, st, true).concat(forceRow(e, forceKit()), trunkRow(e), ghostRow(e, { h, button, career, sound, render })),
        [
          button(
            'Start',
            () => {
              sound('ok');
              close();
              act('startEvent', id);
            },
            { class: 'cm-primary', 'data-k': 'start', 'data-first': true, 'aria-disabled': can.ok ? null : 'true', why: can.why },
          ),
          lower
            ? button(
                `Fit class ${lower.cls} setup: free`,
                () => {
                  lastFocus = 'start';
                  attempt(wearSet(career, own, lower), `Strongest class ${lower.cls} setup fitted`);
                },
                { 'data-k': 'lower' },
              )
            : null,
          !can.ok && st.status !== 'locked' ? button('Garage', () => go('garage'), { 'data-k': 'garage' }) : null,
          button('Not now', () => back(), { 'data-k': 'no' }),
        ],
      );
    },
    slip(rivalId) {
      const c = slipCard(career, rivalId),
        first = c.rival.name.split(' ')[0];
      let id = c.mine.some(x => x.car === sel.slip && x.ok) ? sel.slip : c.mine.find(x => x.ok)?.car;
      const me = c.mine.find(x => x.car === id),
        armed = me && sel.armed === rivalId + id;
      const side = (head, x) =>
        h(
          'div',
          { class: 'cm-slip-car' },
          h('h3', { text: head }),
          h('b', { text: carName(x.car) }),
          h('small', { lang: 'ja', text: CAR_STATS[x.car].jp }),
          badge(x.class),
          h('span', { class: 'cm-cash', text: yen(x.value) }),
          h('small', {
            text:
              Object.entries(x.parts)
                .map(([p, n]) => (p === 'swap' ? 'Engine swap' : `${PARTS[p]?.name} ${levelName(n)}`))
                .join(', ') || 'No parts fitted',
          }),
        );
      const arm = on => {
        sel.armed = on ? rivalId + id : null;
        lastFocus = on ? 'keep' : 'no';
        render();
      };
      const theirCar = carName(c.theirs.car);
      return panel(
        'card',
        c.back ? 'Win it back' : 'Pink slips',
        '車検証勝負',
        [
          h('p', {
            class: 'cm-slip-intro',
            text: c.back
              ? `${c.rival.name} puts your ${theirCar} back on the line. This is your one chance at it.`
              : `${c.rival.name} will race you for keeps: the winner takes the other car.`,
          }),
          h('div', { class: 'cm-slip-cars' }, me ? side('Yours', me) : null, side(first + "'s", c.theirs)),
          armed
            ? null
            : h(
                'fieldset',
                { class: 'cm-slip-pick' },
                h('legend', { text: 'The car you put up' }),
                c.mine.map(x =>
                  button(
                    [h('span', { text: carName(x.car) }), x.ok ? null : h('small', { text: x.why })],
                    () => {
                      sound('ok');
                      sel.slip = x.car;
                      lastFocus = 'stake-' + x.car;
                      render();
                    },
                    {
                      'data-k': 'stake-' + x.car,
                      'aria-pressed': String(x.car === id),
                      ...(x.ok ? {} : { 'aria-disabled': 'true', why: x.why }),
                    },
                  ),
                ),
              ),
          me
            ? h(
                'dl',
                { class: 'cm-slip-terms' },
                h('dt', { text: 'If you win' }),
                h('dd', {
                  text: c.owns
                    ? `You own a ${theirCar} already, so you choose: ${yen(c.theirs.value)}, or its paint and fittings.`
                    : c.back
                      ? `Your ${theirCar} comes home, with its parts and look.`
                      : `The ${theirCar} is yours, with its parts and look.`,
                }),
                h('dt', { text: 'If you lose' }),
                h('dd', { text: `${first} takes your ${carName(id)}, with its parts, and drives it from then on.` }),
              )
            : h('p', { class: 'cm-warn', text: 'None of your cars can go on this one.' }),
          h('p', {
            class: 'cm-note',
            text: 'One race on closed streets, no retry. Quitting or closing after the first 10 seconds loses. A page crash never does.',
          }),
          armed
            ? h('p', { class: 'cm-warn', role: 'alert', text: `Really put up your ${carName(id)}? There is no taking it back.` })
            : null,
        ],
        armed
          ? [
              button(
                'Yes, race for it',
                () => {
                  sel.armed = null;
                  sound('ok');
                  close();
                  act('startSlip', rivalId, id);
                },
                { 'data-k': 'sure' },
              ),
              button('No, keep my car', () => arm(false), { class: 'cm-primary', 'data-k': 'keep', 'data-first': true }),
            ]
          : [
              button('Not tonight', () => back(), { class: 'cm-primary', 'data-k': 'no', 'data-first': true }),
              me ? button(`Put up the ${carName(id).split(' ').slice(1).join(' ')}`, () => arm(true), { 'data-k': 'stake' }) : null,
            ],
      );
    },
    slipResult(r) {
      const prize = career.state.slip?.prize,
        done = () => (stack.length > 1 ? back() : (sound('ok'), close(), act('resume'))),
        head = !r?.outcome ? 'Your winnings' : r.outcome === 'win' ? 'You won' : r.outcome === 'lose' ? 'You lost' : 'Called off';
      const name = r?.car && carName(r.car),
        rival = r?.r && RIVALS[r.r].name;
      const text = prize
        ? `The ${carName(prize.car)} is yours, but you have one already. Take what it is worth, or put its paint and fittings on yours.`
        : r?.outcome === 'win'
          ? r.back
            ? `Your ${name} is home.`
            : `The ${name} is yours. It is waiting in the garage.`
          : r?.outcome === 'lose'
            ? `${rival} drives your ${carName(r.mine)} now.${r.back ? '' : ' One day they will offer a chance to win it back.'}`
            : 'Both cars stay where they are.';
      const take = choice => () => {
        if (attempt(career.take(choice), choice === 'money' ? 'Paid' : 'Look fitted')) done();
      };
      return panel(
        'card',
        'Pink slips',
        '車検証勝負',
        [
          h(
            'div',
            { class: 'cm-result' },
            h('div', {}, h('strong', { text: head }), rival ? h('span', { text: 'Against ' + rival }) : null),
          ),
          h('p', { text }),
        ],
        prize
          ? [
              button('Take ' + yen(carValue(prize.car, ownedParts(prize.kept))), take('money'), { 'data-k': 'money' }),
              button('Take the look', take('look'), { 'data-k': 'look' }),
              button('Decide later', done, { 'data-k': 'later', 'data-first': true }),
            ]
          : button('Next', done, { class: 'cm-primary', 'data-k': 'next', 'data-first': true }),
        { back: false },
      );
    },
    /** Stopped by the police: {fine, heat} */
    /** The mechanic: every damaged part a row with its price, working parts first, then the bodywork */
    mechanic(id) {
      const list = career.bill(id),
        open = list.find(x => x.part === sel.fix)?.part || list[0]?.part,
        fix = (what, parts, cost, key) =>
          button(`${what} ${yen(cost)}`, () => buy(what, cost, () => attempt(career.fixParts(id, parts), 'Repaired'), { key }), {
            'data-k': key,
            class: key === 'fixall' ? 'cm-primary' : '',
            ...(career.state.cash < cost ? { 'aria-disabled': 'true', why: 'Not enough money' } : {}),
          }),
        group = (title, jp, rows) =>
          rows.length
            ? [
                h('div', { class: 'cm-sub' }, h('span', {}, title + ' ', h('small', { lang: 'ja', text: jp }))),
                rows.map(x =>
                  row(
                    'fix-' + x.part,
                    x.part === open,
                    () => ((sel.fix = x.part), render()),
                    partName(repairs.nameOf(x.part)[0], x.part, x.n / 100),
                    yen(x.cost),
                    h('small', { text: x.n + '% damage' }),
                    () => [
                      h('p', { text: repairs.says(x) }),
                      h('div', { class: 'cm-actions' }, fix('Repair', [x.part], x.cost, 'fix-' + x.part)),
                    ],
                  ),
                ),
              ]
            : null,
        body = list.filter(x => x.body),
        work = list.filter(x => !x.body),
        ids = l => l.map(x => x.part),
        old = career.wearCost(id), // chips, scratches and odd panels from its years on the road (js/history.js)
        worn = old
          ? [
              h('div', { class: 'cm-sub' }, h('span', {}, 'Wear ', h('small', { lang: 'ja', text: '小傷' }))),
              h('p', { class: 'cm-note', text: 'Chips, scratches and odd panels. Looks only.' }),
              h(
                'div',
                { class: 'cm-actions' },
                button(
                  'Touch up ' + yen(old),
                  () => buy('Touch up', old, () => attempt(career.repair(id), 'Touched up'), { key: 'fixwear' }),
                  {
                    'data-k': 'fixwear',
                    ...(career.state.cash < old ? { 'aria-disabled': 'true', why: 'Not enough money' } : {}),
                  },
                ),
              ),
            ]
          : null;
      preview(id);
      return panel(
        'side',
        'Mechanic',
        '修理',
        list.length
          ? [
              h('p', { class: 'cm-note', text: `${carName(id)}. Pay for one part or for all of it.` }),
              h(
                'div',
                { class: 'cm-actions' },
                fix('Repair everything', ids(list), repairs.total(list), 'fixall'),
                work.length && body.length ? fix('Working parts', ids(work), repairs.total(work), 'fixwork') : null,
                work.length && body.length ? fix('Bodywork', ids(body), repairs.total(body), 'fixbody') : null,
              ),
              group('Working parts', '機関', work),
              group('Bodywork', '外装', body),
              worn,
            ]
          : [h('p', { class: 'cm-note', text: `${carName(id)} has ${worn ? 'no damage' : 'nothing to repair'}.` }), worn],
        payBar() || kintsugiButton({ h, button, go, career }),
      );
    },
    /** Wrecked in free roam: the truck has brought the car in */
    towed({ shop, fee, fine, report, lost }) {
      const cost = repairs.total(career.bill(car()));
      return panel(
        'card',
        'Towed in',
        '修理',
        [
          h('p', { text: `Your car was wrecked, and a truck brought it to ${shop.name}. It runs again, just about.` }),
          lost ? h('p', { text: `You lost the battle with ${lost}.` }) : null,
          fine != null ? h('p', { text: 'The police were there before the truck.' }) : null,
          h(
            'dl',
            { class: 'cm-facts' },
            h('div', { class: 'cm-money' }, h('dt', { text: 'Tow truck' }), h('dd', { text: yen(fee) })),
            fine != null ? h('div', { class: 'cm-money' }, h('dt', { text: 'Fine' }), h('dd', { text: yen(fine) })) : null,
            h('div', {}, h('dt', { text: 'Full repair' }), h('dd', { text: yen(cost) })),
            h('div', {}, h('dt', { text: 'You have' }), h('dd', { text: yen(career.state.cash) })),
          ),
          report ? chaseFacts(report, report.best, true) : null,
        ],
        [
          button(
            'To the mechanic',
            () => {
              sel.garage = car();
              sel.fix = null;
              stack = [{ screen: 'garage' }];
              go('mechanic', car());
            },
            { class: 'cm-primary', 'data-k': 'mechanic', 'data-first': true },
          ),
          button(
            'Back to the road',
            () => {
              sound('ok');
              close();
              act('resume');
            },
            { 'data-k': 'road' },
          ),
        ],
        { back: false, money: false },
      );
    },
    pulled({ fine, heat, hot, report }) {
      return panel(
        'card',
        'Pulled over',
        '停車命令',
        [
          h('p', {
            text: [
              '',
              'Licence, please. Slower next time.',
              'You gave us a run. Take it easy tonight.',
              'That was half the precinct. Go home.',
              'Every car we had. We will remember the plate.',
              'They woke the chief for you. He wants to know what is under that bonnet.',
            ][heat],
          }),
          hot ? h('p', { class: 'cm-warn', text: 'And those parts are not road legal. Half as much again.' }) : null,
          h(
            'dl',
            { class: 'cm-facts' },
            h('div', { class: 'cm-money' }, h('dt', { text: 'Fine' }), h('dd', { text: yen(fine) })),
            h('div', {}, h('dt', { text: 'You keep' }), h('dd', { text: yen(career.state.cash) })),
          ),
          report ? chaseFacts(report, report.best, true) : null,
        ],
        [
          button(
            'Back to the road',
            () => {
              sound('ok');
              close();
              act('resume');
            },
            { class: 'cm-primary', 'data-k': 'road', 'data-first': true },
          ),
        ],
        { back: false, money: false },
      );
    },
    results({ ev: e, result: r }) {
      const race = e.type === 'race',
        duel = e.type === 'duel';
      const head = duel
        ? r.medal
          ? 'You won'
          : 'You lost'
        : race && r.place
          ? ordinal(r.place) + ' place'
          : e.hot && !(e.type === 'time' && r.won !== false)
            ? 'Pulled over'
            : r.medal
              ? e.type === 'shake'
                ? 'You got away'
                : e.type === 'patrol'
                  ? patrolHead(e, r)
                  : 'Cleared'
              : e.times
                ? 'Not this time'
                : e.type === 'train'
                  ? 'Missed the train'
                  : e.type === 'jump' && r.won === false
                    ? 'Into the bay'
                    : e.type === 'tofu' && r.won === false
                      ? 'Spilled'
                      : 'Missed it';
      const money = h('span', { class: 'cm-count', text: yen(0) });
      countUp(money, r.cash || 0);
      return panel(
        'card',
        'Results',
        e.jp,
        [
          h(
            'div',
            { class: 'cm-result' },
            r.medal ? medalIcon(r.medal, 'big') : null,
            h(
              'div',
              {},
              h('strong', { text: head }),
              h('span', { text: [e.name, r.medal ? MEDAL[r.medal] : null].filter(Boolean).join(' · ') }),
            ),
          ),
          h(
            'dl',
            { class: 'cm-facts' },
            e.type === 'drift' || e.type === 'jump'
              ? h(
                  'div',
                  {},
                  h('dt', { text: e.type === 'jump' ? 'Flown' : 'Score' }),
                  h('dd', { text: num(r.score) + (e.type === 'jump' ? ' m' : '') }),
                )
              : e.type === 'train' && r.medal
                ? h('div', {}, h('dt', { text: 'Early by' }), h('dd', { text: num(r.score) + ' s' }))
                : r.time > 0
                  ? h('div', {}, h('dt', { text: 'Time' }), h('dd', { text: clock(r.time) }))
                  : null,
            h('div', { class: 'cm-money' }, h('dt', { text: 'Money' }), h('dd', {}, '+', money)),
            rateResult(h, r, yen),
            r.bonus ? h('div', {}, h('dt', { text: '4 a.m. bonus' }), h('dd', { text: '+' + yen(r.bonus) })) : null,
            r.gym
              ? h(
                  'div',
                  {},
                  h('dt', { text: 'Gates' }),
                  h('dd', { text: `${r.gym.gates} of ${r.gym.of}${r.gym.fine ? `, +${r.gym.fine} s` : ''}` }),
                )
              : null,
            r.nightly ? h('div', {}, h('dt', { text: "Tonight's list" }), h('dd', { text: '+' + yen(r.nightly.cash) })) : null,
            r.xp
              ? h(
                  'div',
                  {},
                  h('dt', { text: 'Driver points' }),
                  h('dd', { text: '+' + num(r.xp.n) + (r.xp.now > r.xp.was ? `, level ${r.xp.now}` : '') }),
                )
              : null,
            r.bounty ? h('div', {}, h('dt', { text: 'Bounty' }), h('dd', { text: yen(r.bounty) })) : null,
            scarLine(h, r.scars),
            h('div', {}, h('dt', { text: 'Fans' }), h('dd', { text: '+' + num(r.fans) })),
            ghostFact(r.ghost, h),
            dawnResult(e, r, clock),
            r.note
              ? h('div', {}, h('dt', { text: 'Try' }), h('dd', { text: [r.note.n, notes.off(e, r.note)].filter(Boolean).join(' · ') }))
              : null,
          ),
          splitRows(h, r.splits),
          lastWord(e, r),
          r.unlocked?.length
            ? h(
                'div',
                { class: 'cm-unlocks' },
                h('h3', { text: 'Unlocked' }),
                h(
                  'ul',
                  {},
                  r.unlocked.map(u =>
                    h(
                      'li',
                      {},
                      icon(['event', 'style', 'token', 'car'].includes(u.kind) ? 'star' : 'duel'),
                      (u.kind === 'chapter'
                        ? `Chapter ${u.id}: `
                        : u.kind === 'boss'
                          ? 'Boss duel: '
                          : u.kind === 'title'
                            ? 'Title: '
                            : '') + u.name,
                    ),
                  ),
                ),
              )
            : null,
        ],
        [
          button(
            'Next',
            () => {
              sound('ok');
              close();
              // the finale won for the first time: the night ends
              act(e.id === 'final' && r.first && r.medal ? 'ending' : 'resume');
            },
            { class: 'cm-primary', 'data-k': 'next', 'data-first': true },
          ),
          button(
            'Retry',
            () => {
              sound('ok');
              close();
              act('startEvent', e.id);
            },
            { 'data-k': 'retry' },
          ),
        ],
        { back: false },
      );
    },
  };

  // what school-ui.js needs to draw its screens
  const schoolKit = () => ({
    h,
    panel,
    button,
    row,
    medalIcon,
    career,
    clock,
    yen,
    num,
    sel,
    act,
    close,
    sound,
    say,
    pop,
    attempt,
    render,
    open,
  });

  // what messages-ui.js needs to draw its parts of these menus
  const mailKit = () => ({ career, h, button, panel, icon, sound, go, back, close, act, render, save: () => act('saveNow') });

  const cupKit = () => ({ ...mailKit(), say, pop });

  // what finds-ui.js needs to draw its parts of these menus
  /** For js/force-ui.js */
  const forceKit = () => ({
    ...{ h, button, wallet, statBars, buy, payBar, settle, attempt, yen, career, sound, go },
    shut: why => {
      sound('deny');
      pop(why, 'warn');
      say(why);
    },
    ev: stack.map(x => x.screen === 'event' && eventById(x.arg)).find(x => x?.type === 'patrol'),
    keyed: () => stack.length && keys,
    show: o => {
      previewing = true;
      act('depot', o);
    },
    photo: key => act('depotPhoto', key) || h('canvas'),
    back: () => back(),
    render: k => {
      lastFocus = k;
      render();
    },
    patrols: EVENTS.filter(x => x.type === 'patrol'),
    sel,
  });
  const findsKit = () => ({ career, button, panel, row, attempt, yen, sound, gps, go, pop, price: m => CAR_STATS[m].price });

  /** While a car is on the line there is no garage, map or restart, and leaving takes two presses */
  function slipPause(hub, { live }) {
    hub.querySelectorAll('[data-k="map"],[data-k="garage"],[data-k="setup"],[data-k="dealer"]').forEach(e => e.remove());
    const twice = (key, label, sure, fn) => {
      let armed = false;
      const b = button(
        label,
        () => {
          if (live && !armed) {
            armed = true;
            sound('deny');
            b.textContent = sure;
            say(sure);
            return;
          }
          sound('back');
          close();
          fn();
        },
        { 'data-k': key, class: 'cm-wide-item' },
      );
      return b;
    };
    hub.querySelector('.cm-menu').prepend(
      twice('quit', live ? 'Quit and lose the car' : 'Call the race off', 'Press again to lose the car', () => {
        act('quit');
      }),
    );
    hub.querySelector('[data-k="title"]').replaceWith(twice('title', 'Leave to title', 'Lose the car and leave?', () => act('toTitle')));
  }
  function row(key, open, select, title, sub, right, detail) {
    const head = h(
      'button',
      {
        type: 'button',
        class: 'cm-row',
        'aria-expanded': String(open),
        'data-k': 'row-' + key,
        onclick: () => {
          if (!open) {
            sound('ok');
            select();
          }
        },
      },
      h(
        'span',
        {},
        h('b', typeof title === 'string' ? { text: title } : {}, typeof title === 'string' ? null : title),
        h('small', { text: sub }),
      ),
      right,
    );
    if (!open)
      head.addEventListener('focus', () => {
        if (stack.length && keys) {
          lastFocus = 'row-' + key;
          select();
        }
      });
    return h('div', { class: 'cm-acc' + (open ? ' open' : '') }, head, open ? h('div', { class: 'cm-detail' }, detail()) : null);
  }
  // ------------------------------------------------------------ quick upgrades (js/upgrades.js)
  /** The top of the Tune screen: what to buy next, and whole sets at once. One press shows what is in it, the next one pays */
  function quickUpgrades(id, list, asked) {
    if (!list.length) return null;
    const now = career.rating(id),
      many = n => `${n} part${n === 1 ? '' : 's'}`;
    const words = x => {
      const price = x.cost ? yen(x.cost) + (x.token ? ' and a token' : '') : 'Free';
      if (x.kind === 'store') return ['Put your best parts back', price];
      if (x.kind === 'next') return ['Best next: ' + x.changes[0].name.toLowerCase(), `${x.changes[0].label} · ${price}`];
      if (x.kind === 'class') return ['Up to class ' + x.rating.class, `${many(x.bought)} · ${price}`];
      return [complete(x) ? 'Everything money buys' : 'All your money buys', `${many(x.bought)} · ${price}`];
    };
    const run = x =>
      attempt(fitSet(career, id, x), x.kind === 'next' ? x.changes[0].label + ' fitted' : `${many(x.changes.length)} fitted`);
    return h(
      'div',
      { class: 'cm-quick', role: 'group', 'aria-label': 'Quick upgrade' },
      h('p', { class: 'cm-quick-head' }, 'Quick upgrade', h('small', { lang: 'ja', text: 'おすすめ' })),
      list.map((x, i) => {
        const key = 'q-' + x.kind,
          on = x === asked,
          [name, sub] = words(x);
        const b = button(
          [
            h('span', {}, h('b', { text: name }), h('small', { text: sub + (x.cost > career.state.cash ? ' · save up' : '') })),
            badge(x.rating),
          ],
          () => {
            sel.level = null;
            if (!x.cost) return (settle(), run(x));
            const c = x.changes[0];
            buyTwice(x.kind === 'next' ? c.label + (x.token ? ', with one token' : '') : many(x.bought), x.cost, () => run(x), { key });
          },
          { 'data-k': key, 'data-first': i ? null : '', 'aria-pressed': String(on), class: 'cm-quick-row' },
        );
        if (!on) return b;
        const parts = career.state.cars[id].parts;
        return h(
          'div',
          { class: 'cm-acc open' },
          b,
          h(
            'div',
            { class: 'cm-detail' },
            askAgain(key),
            x.kind === 'next'
              ? null
              : h(
                  'ul',
                  { class: 'cm-quick-list' },
                  x.changes.map(c =>
                    h('li', {}, h('span', { text: `${c.name}: ${c.label}` }), h('small', { text: c.price ? yen(c.price) : 'Yours' })),
                  ),
                ),
            statBars(career.bars(id, parts), career.bars(id, x.parts)),
            x.rating.class === now.class
              ? null
              : h('p', { class: 'cm-note', text: `Too strong for class ${now.class} events then. Older parts go back on for free.` }),
          ),
        );
      }),
    );
  }
  // ------------------------------------------------------------ quick downgrade (js/classfit.js)
  /** One button per class the car can be in: the strongest set for it from parts already bought, on at once and for nothing */
  function quickDowngrade(id) {
    const list = stages(career, id);
    if (!list.length || (list.length === 1 && list[0].fitted)) return null;
    return h(
      'div',
      { class: 'cm-quick', role: 'group', 'aria-label': 'Quick downgrade' },
      h('p', { class: 'cm-quick-head' }, 'Quick downgrade', h('small', { lang: 'ja', text: 'クラス別' })),
      h(
        'div',
        { class: 'cm-stages' },
        list.map(x => {
          const n = x.changes.length;
          return button(
            [badge(x.rating), h('small', { text: x.fitted ? 'Fitted' : `${n} change${n === 1 ? '' : 's'}` })],
            () => {
              settle();
              sel.level = null;
              if (x.fitted) return say(`The class ${x.cls} setup is fitted already`);
              attempt(wearSet(career, id, x), `Strongest class ${x.cls} setup fitted`);
            },
            {
              'data-k': 'st-' + x.cls,
              'aria-pressed': String(x.fitted),
              'aria-label': `Strongest class ${x.cls} setup, ${x.rating.pi}: ${x.fitted ? 'fitted' : n + ' parts change'}`,
            },
          );
        }),
      ),
      h('p', { class: 'cm-note', text: 'The strongest setup for each class, from parts you own. Free, both ways.' }),
    );
  }
  // ------------------------------------------------------------ class X (js/proto.js)
  const levelName = n => (n >= X_LEVEL ? 'X' : String(n));
  /** How many tokens there are, and where more come from */
  const tokenNote = () =>
    h(
      'div',
      { class: 'cm-proto' },
      h('p', { text: `Takes one prototype token as well as money. You have ${career.tokens || 'none'}.` }),
      h(
        'ul',
        {},
        career
          .tokenSources()
          .map(x => h('li', {}, h('span', { text: x.name }), h('b', { text: x.of ? `${x.have} of ${x.of}` : String(x.have) }))),
      ),
      h('small', { text: 'Each of these is worth one token.' }),
    );
  /** The first class X car: said once, at the top of the garage or the Tune screen, until that screen is left */
  let newX = null;
  const xNews = () => {
    if (career.firstX()) {
      newX = top();
      act('saveNow');
      sound('unlock');
    }
    if (!newX || newX !== top()) return (newX = null);
    return h(
      'div',
      { class: 'cm-xnews', role: 'status' },
      h('b', { class: 'cm-xmark', text: 'X' }),
      h(
        'div',
        {},
        h('h3', {}, 'Class X ', h('small', { lang: 'ja', text: '規格外' })),
        h('p', { text: 'Past everything the old classes were made for. A crew called Zero Hour has put six events on the map for it.' }),
      ),
    );
  };
  const mythKit = () => ({
    ...{
      career,
      button,
      panel,
      row,
      badge,
      statBars,
      go,
      render,
      preview,
      sound,
      num,
      buyTwice,
      askAgain,
      attempt,
      settle,
      yen,
      tokenNote,
      events: EVENTS,
    },
  });
  /** A part's name with its warning lamp (js/warnlamps.js), in the lamp's colour when damaged */
  const partName = (name, part, v = 0) =>
    h('span', { class: 'wl-part', 'data-lv': String(Math.min(2, Math.max(0, damageLevel(v) - 1))) }, symbol(symbolOf(part)), name);
  /** Tougher parts and gear (js/guard.js): they protect or help, weigh something, and leave the class alone */
  function guardRows(id, open) {
    return [
      h(
        'div',
        { class: 'cm-sub' },
        h('span', {}, 'Tougher parts ', h('small', { lang: 'ja', text: '補強' })),
        kintsugiButton({ h, button, go, career }),
      ),
      guardList(id, open, TOUGH_IDS),
      h('div', { class: 'cm-sub' }, h('span', {}, 'On-board gear ', h('small', { lang: 'ja', text: '車載装備' }))),
      h('p', { class: 'cm-note', text: 'For when something is already broken. Each one eases the trouble its lamp shows.' }),
      guardList(id, open, GEAR_IDS),
    ];
  }
  function guardList(id, open, ids) {
    const c = career.state.cars[id];
    return [
      ids.map(g => {
        const G = GUARDS[g],
          own = guardOwned(c, g),
          on = guardOn(c, g),
          cost = career.guardCost(id, g);
        return row(
          g,
          open === g,
          () => {
            sel.part = g;
            sel.level = null;
            settle();
            render();
          },
          partName(G.name, G.main),
          own ? G.levels[on] : 'From ' + yen(cost),
          h(
            'span',
            { class: 'cm-pips', role: 'img', 'aria-label': `Level ${on} of 2` },
            [0, 1].map(i => h('i', { class: i < on ? 'on' : i < own ? 'had' : '' })),
          ),
          () => [
            h('p', { text: g === 'kit' && !matchMedia('(hover: none)').matches ? `${G.text} Press ${nameOf('kit')}.` : G.text }),
            h(
              'div',
              { class: 'cm-levels', role: 'group', 'aria-label': G.name + ' levels' },
              G.levels.map((name, n) => {
                const next = n === own + 1,
                  short = next && career.state.cash < cost;
                return button(
                  [
                    h('span', {}, name, h('small', { text: ' ' + guardFacts(g, n) })),
                    h('small', { text: n === on ? 'Fitted' : n <= own ? 'Yours' : next ? yen(cost) : `After level ${n - 1}` }),
                  ],
                  () => {
                    if (n === on) return sound('ok');
                    if (n <= own) return (settle(), attempt(career.fitGuard(id, g, n), n ? name + ' fitted' : G.name + ' taken out'));
                    buyTwice(name, cost, () => attempt(career.buyGuard(id, g), name + ' fitted'), { key: 'level' + n });
                  },
                  {
                    'data-k': 'level' + n,
                    'aria-pressed': String(n === on),
                    class: n === on ? 'fitted' : '',
                    'aria-disabled': n > own + 1 || short ? 'true' : null,
                    why: n > own + 1 ? `Buy level ${n - 1} first` : 'Not enough money',
                  },
                );
              }),
            ),
            askAgain('level' + (own + 1)),
            h('p', { class: 'cm-note', text: 'They do not change your class. The weight slows you a little. Taking them out is free.' }),
          ],
        );
      }),
    ];
  }
  function swapRow(id, open) {
    const x = swapOf(id),
      own = career.ownedLevel(id, 'swap'),
      on = career.level(id, 'swap'),
      lack = own ? null : career.swapLack(id),
      short = !own && career.state.cash < x.price;
    return row(
      'swap',
      open,
      () => {
        sel.part = 'swap';
        sel.level = null;
        settle();
        render();
      },
      'Engine swap',
      own ? x.name : yen(x.price) + ' and a token',
      h('span', { class: 'cm-swap' + (on ? ' on' : ''), text: on ? 'In' : own ? 'Yours' : '載せ替え', lang: on || own ? null : 'ja' }),
      () => {
        const c = career.compare(id, 'swap', on ? 0 : 1);
        return [
          h('p', {}, h('b', { text: x.name }), ' ', h('span', { lang: 'ja', text: x.jp })),
          h('p', { text: x.desc }),
          h('p', {
            class: 'cm-note',
            text: 'One for each car. It opens once Moonrise is won.',
          }),
          statBars(c.before, c.after),
          h(
            'div',
            { class: 'cm-actions' },
            own
              ? button(
                  on ? 'Put the old engine back: free' : 'Fit it: free',
                  () => (settle(), attempt(career.fitPart(id, 'swap', on ? 0 : 1), on ? 'The old engine is back' : x.name + ' fitted')),
                  { class: 'cm-primary', 'data-k': 'fit' },
                )
              : button(
                  !career.state.done.final
                    ? 'Win Moonrise first'
                    : lack
                      ? 'Token needed'
                      : short
                        ? `${yen(x.price - career.state.cash)} short`
                        : `Swap it: ${yen(x.price)} and a token`,
                  () =>
                    buyTwice(x.name + ', with one token', x.price, () => attempt(career.buySwap(id), x.name + ' fitted'), { key: 'fit' }),
                  { class: 'cm-primary', 'data-k': 'fit', 'aria-disabled': lack || short ? 'true' : null, why: lack || 'Not enough money' },
                ),
            h('span', { class: 'cm-pi' }, badge(c.piBefore), ' to ', badge(c.piAfter)),
          ),
          askAgain('fit'),
          own ? h('p', { class: 'cm-note', text: 'Your setup is kept, held to what the engine in the car allows.' }) : tokenNote(),
        ];
      },
    );
  }
  const stars = n =>
    h(
      'span',
      { class: 'cm-stars', role: 'img', 'aria-label': n + ' of 3 stars' },
      [0, 1, 2].map(i => icon('star', i < n ? 'on' : '')),
    );
  const medalIcon = (m, cls = '') =>
    h('span', { class: `cm-medal cm-${m} ${cls}`, role: 'img', 'aria-label': MEDAL[m] + ' medal' }, h('i'));
  const bestText = (e, v) =>
    !v ? '' : e.duty === 'join' ? `${num(v)} stopped` : e.type === 'drift' ? num(v) : e.type === 'train' ? num(v) + ' s early' : clock(v);
  // a medal won with a rewind, or a time that no longer counts (career.js)
  const noBest = e =>
    e.type === 'drift' || e.type === 'jump' || e.type === 'train' || e.duty === 'join' ? ', no score yet' : ', no time yet';
  function countUp(el, to) {
    const id = ++counter;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !to) {
      el.textContent = yen(to);
      return;
    }
    const t0 = performance.now();
    const tick = t => {
      if (id !== counter) return;
      const k = Math.min(1, (t - t0) / 1300);
      el.textContent = yen(Math.round((to * (1 - (1 - k) ** 3)) / 100) * 100);
      if (k < 1) requestAnimationFrame(tick);
      else el.textContent = yen(to);
    };
    requestAnimationFrame(tick);
  }
  /** What the second pack for the police side asks for (duty, js/career.js) */
  const patrolGoal = e =>
    e.duty === 'lone'
      ? `Stop them before the tunnel to ${e.out.name}. Gold under ${clock(e.times[0])}`
      : e.duty === 'call'
        ? `Be there in time. 2 s for every car you touch, 5 s for a wall. Gold under ${clock(e.times[0])}`
        : `Stop as many as you can before the line. Bronze ${e.target[0]}, silver ${e.target[1]}, gold ${e.target[2]} of ${e.racers.length}`;
  const patrolHead = (e, r) =>
    e.duty === 'lone'
      ? 'Stopped'
      : e.duty === 'call'
        ? 'There in time'
        : e.duty === 'join'
          ? `${r.score} of ${e.racers.length} stopped`
          : 'All stopped';
  function eventDetail(e, st, full) {
    const d = career.now(e.id),
      ever = career.state.done[e.id],
      more = again.worth(career.state, e), // another night (js/again.js)
      par = career.par(e);
    const goal =
      e.type === 'time' || e.type === 'tofu'
        ? `${e.hot ? 'Get to the tunnel. Pulled over is out. ' : ''}Gold under ${clock(par)}`
        : e.type === 'drift'
          ? `Gold at ${num(e.target[2])} points`
          : e.type === 'train'
            ? `Make all ${e.stations} stations. Gold for ${e.target[2]} seconds early in all`
            : e.type === 'jump'
              ? `Gold for ${num(e.target[2])} m through the air. The gap is ${e.gap} m`
              : e.type === 'duel'
                ? e.drag
                  ? `Hold the needle in the green, then change gear with ${matchMedia('(hover: none)').matches ? 'Shift' : `${nameOf('hand')} or ${nameOf('up')}`}`
                  : 'First to the finish wins. So does wrecking their car'
                : e.type === 'shake'
                  ? `Lose ${e.waves} groups of police. Gold under ${clock(e.times[0])}`
                  : e.type === 'patrol'
                    ? e.duty
                      ? patrolGoal(e)
                      : `${e.runners.length > 1 ? `Stop all ${e.runners.length} of them` : 'Stop the racer'}. Gold under ${clock(e.times[0])}`
                    : e.hot?.hill
                      ? 'Be first to the tunnel for gold. Pulled over is out'
                      : e.open
                        ? 'Take every light and finish in the top three'
                        : e.hot
                          ? 'Finish in the top three. Pulled over is out'
                          : 'Finish in the top three';
    return [
      h(
        'p',
        { class: 'cm-meta' },
        h('span', { class: 'cm-tag' }, icon(e.hot ? 'hot' : e.type), e.boss ? 'Boss duel' : typeName(e)),
        h('span', {
          text: `${DISTRICTS[e.di]?.name || (e.road === 'pass' ? 'Tsukimi Pass' : e.road === 'garage' ? 'Hoshimi Parking' : e.far ? PLACES[e.di].name : 'City centre')}${e.to && !e.city ? ' to ' + e.to.name : ''} · ${e.laps ? (e.laps === 1 ? '1 lap, ' : e.laps + ' laps, ') : ''}${e.rounds ? e.rounds + ' laps, ' : ''}${e.heat ? 'Heat ' + e.heat : e.type === 'patrol' ? (e.duty ? 'Police car, ' + km(eventLength(e)) : 'Police car') : e.limit ? e.limit + ' seconds' : km(eventLength(e))} · ${e.only ? `${CAR_STATS[e.only].name} only` : e.least ? `Class ${e.least} only` : e.cls ? 'Class ' + e.cls + ' or lower' : e.type === 'patrol' ? 'No car of yours needed' : 'Any class'}${e.rain ? ' · Rain' : ''}${e.open ? ' · ' + e.checks.length + ' lights, any way' : ''}${e.closed ? ' · Streets closed' : ''}${e.dark ? ' · Blackout' : ''}${e.hot ? ` · ${e.hot.blocks.length} road block${e.hot.blocks.length > 1 ? 's' : ''}` : ''}`,
        }),
      ),
      h('p', { text: again.blurb(career.state, e) }),
      st.status === 'locked'
        ? h('p', { class: 'cm-warn' }, icon('lock'), st.reason)
        : full && !career.eligible(e.id).ok
          ? h('p', { class: 'cm-warn', text: career.eligible(e.id).why })
          : null,
      e.rivals.length
        ? h(
            'ul',
            { class: 'cm-rivals' },
            e.rivals.map(k => {
              const r = RIVALS[k],
                drives = e.fleet || career.rivalCar(k, e.cls || e.fit).car;
              return h(
                'li',
                {},
                h(
                  'span',
                  {},
                  h('b', { text: r.name }),
                  ' ',
                  h('span', { lang: 'ja', text: r.jp }),
                  h('small', { text: `${r.crew} · ${carName(drives)}` }),
                ),
                e.says?.[k]
                  ? h('q', { text: e.says[k][0] })
                  : full && (e.rivals.length === 1 || k === e.rivals[0])
                    ? h('q', { text: again.said(career.state, e, 0) || r.before })
                    : null,
              );
            }),
          )
        : null,
      e.shadow ? shadowCard(career, e, h, carName('kagero')) : null,
      e.legend ? said(KEEPER.before, KEEPER) : null,
      e.from ? said(e.from.before, e.from.who) : null,
      finaleNote(e),
      h(
        'dl',
        { class: 'cm-facts' },
        h('div', {}, h('dt', { text: 'Goal' }), h('dd', { text: goal })),
        dawnRow(career, e, clock),
        h(
          'div',
          {},
          h('dt', { text: d ? 'Repeat pays' : 'Reward' }),
          h('dd', {
            text: `${yen(byRules(e.reward.cash * (d ? 0.35 : 1) * more, career.payPct(e)))} · ${num(e.reward.fans * (d ? 0.35 : 1) * more)} fans`,
          }),
        ),
        rateRow(h, act('house'), e),
        ever
          ? h(
              'div',
              {},
              h('dt', { text: 'Best' }),
              h('dd', {}, medalIcon(ever.medal), ' ' + MEDAL[ever.medal] + (ever.best ? ' ' + bestText(e, ever.best) : noBest(e))),
            )
          : null,
        ever && d?.medal !== ever.medal
          ? h('div', {}, h('dt', { text: 'This night' }), h('dd', {}, d ? medalIcon(d.medal) : null, d ? ' ' + MEDAL[d.medal] : 'Not yet'))
          : null,
        ...noteFacts(e, full),
      ),
    ];
  }

  /** Your own notes on an event: goes so far, and how the last one went (js/notes.js) */
  const noteFacts = (e, full) => {
    const x = full && career.state.notes?.[e.id];
    if (!x) return [];
    return [
      ['Tries', notes.tries(x)],
      ['Last', [notes.last(e, x, clock), x.car && carName(x.car)].filter(Boolean).join(' · ')],
    ]
      .filter(([, text]) => text)
      .map(([name, text]) => h('div', {}, h('dt', { text: name }), h('dd', { text })));
  };
  /** A line from someone, with their name. who: a rival's id, or {name} */
  const said = (text, who) => h('blockquote', {}, h('p', { text }), h('cite', { text: (RIVALS[who] || who).name }));
  /** On a night patrol's card: which two of the five tools go into the police car */
  const trunkRow = e =>
    e.type !== 'patrol' || e.duty === 'call' // nobody to use them on
      ? []
      : [
          h(
            'div',
            { class: 'cm-trunk' },
            h('p', { class: 'cm-note', text: 'In the boot, two of five:' }),
            h(
              'div',
              { class: 'cm-actions' },
              POLICE.map(id => {
                const on = trunk.kit.includes(id);
                return button(
                  TOOLS[id].name,
                  () => {
                    if (on) return;
                    trunk.kit = [trunk.kit[1], id];
                    sound('ok');
                    lastFocus = 'kit-' + id;
                    render();
                  },
                  { 'data-k': 'kit-' + id, 'aria-pressed': String(on), title: TOOLS[id].text },
                );
              }),
            ),
            ...trunk.kit.map(id => h('p', { class: 'cm-note' }, h('b', { text: TOOLS[id].name + '. ' }), TOOLS[id].text)),
          ),
        ];
  /** On the finale's card: the rest of the last night is worth doing first, and none of it is needed */
  const finaleNote = e => {
    if (e.id !== 'final' || career.now('final')) return null;
    const n = EVENTS.filter(x => x.beside && !x.late && x.chapter === e.chapter && !career.now(x.id)).length;
    return n
      ? h('p', {
          class: 'cm-note',
          text: `${n} other ${n === 1 ? 'event is' : 'events are'} still waiting tonight. Worth seeing first, but not needed.`,
        })
      : null;
  };
  /** Records: every note as plain text, to paste somewhere. Without a clipboard the text is there to be copied by hand */
  const copyNotes = () => {
    if (!career.state.notes) return null;
    const box = h('textarea', { class: 'cm-notes', readonly: true, rows: 5, 'aria-label': 'My event notes', hidden: true }),
      say = h('p', { class: 'cm-note', role: 'status' });
    return h(
      'div',
      {},
      button(
        'Copy my event notes',
        async () => {
          sound('ok');
          box.value = notes.sheet(career.state, EVENTS, { clock, carName });
          try {
            await navigator.clipboard.writeText(box.value);
            say.textContent = 'Copied. Paste it anywhere.';
          } catch {
            box.hidden = false;
            box.select();
            say.textContent = 'Copy it from the box.';
          }
        },
        { 'data-k': 'notes' },
      ),
      say,
      box,
    );
  };
  /** What is said under a result */
  const lastWord = (e, r) => {
    const first = e.rivals[0],
      quit = 'Good run. Same place, any night.';
    if (e.from) return r.medal ? said(e.from.after, e.from.who) : null;
    if (e.shadow) return shadowResult(career, r, h);
    if (e.legend) return said(r.medal ? KEEPER.after : quit, KEEPER);
    if (e.says) return said(r.medal ? e.says[first][1] : quit, first);
    const word = e.type === 'duel' ? said(r.medal ? again.said(career.state, e, 1) || RIVALS[first].after : quit, first) : null;
    return r.teach ? h('div', {}, word, said(LESSON.lines, LESSON.who)) : word; // the gutters (js/gutter.js)
  };

  const tuner = createTuner({
    h,
    icon,
    button,
    panel,
    row: (...a) => row(...a),
    badge,
    statBars,
    career,
    act,
    sound,
    say,
    pop: (...a) => pop(...a),
    go,
    carName,
    render: () => render(),
    buy, // (what, price, run, { drop, key }): asks once more before paying; put payBar() in the panel's foot
    payBar,
    tuneAt: (id, part) => ((sel.part = part), (sel.level = null), (ctx.from = 'row-' + part), go('tune', id)),
  });

  // ------------------------------------------------------------ car meets (js/meet.js)
  const meets = meetScreens({
    h,
    button,
    badge,
    statBars,
    act,
    sound,
    say,
    go,
    career,
    carName,
    pop: (...a) => pop(...a),
    back: () => back(),
    render: () => render(),
    top: () => top()?.screen,
    cycle: d => cycle(d),
  });

  // ------------------------------------------------------------ map and navigation (js/gps.js)
  const gps = createGps({
    h,
    icon,
    button,
    panel,
    career,
    act,
    sound,
    say,
    typeName,
    medalIcon,
    stars,
    eventDetail,
    fuel: () => career.state.rules?.fuel === 'on', // petrol stations on the map (js/fuel.js)
    pop: (...a) => pop(...a),
    go,
    close: () => close(),
    render: () => render(),
    focusNext: k => (lastFocus = k),
  });

  // ------------------------------------------------------------ the jazz bar and its story (js/bar.js)
  const bar = createBar({
    h,
    icon,
    button,
    panel,
    row: (...a) => row(...a),
    career,
    act,
    sound,
    say,
    yen,
    num,
    clock,
    countUp,
    buy,
    payBar,
    attempt,
    pop: (...a) => pop(...a),
    go,
    root: veil,
    top: () => top()?.screen,
    pop1: () => {
      stack.pop();
      if (bar.waiting) stack.push({ screen: 'scene', arg: bar.waiting }); // one leads straight to the next
      render(true);
    },
    close: () => close(),
    render: () => render(),
  });

  wearLook(root); // the look of all these menus and of the HUD, the player's choice (js/uilook.js)
  let shown = ''; // the screen on show: drawn again, it does not slide in again

  // ------------------------------------------------------------ open, close, focus
  let keys = false,
    held = false; // a key held down repeats its press: that never pays
  const focusables = () =>
    [...veil.querySelectorAll('button:not([tabindex="-1"]), input, select, a[href], article[tabindex="0"]')].filter(
      el => el.offsetParent !== null,
    );
  function focus(el, quiet = true) {
    if (!el) return;
    const was = keys;
    if (quiet) keys = false;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    keys = was;
  }
  function render(fresh = false) {
    if (!stack.length) return;
    const { screen, arg } = top();
    if (screen !== 'stamps') stampsShut();
    const keep = lastFocus || document.activeElement?.dataset?.k,
      scroll = fresh ? [] : [...veil.querySelectorAll('.cm-body,.cm-events')].map(e => e.scrollTop);
    lastFocus = null;
    counter++;
    if (
      ![
        'starter',
        'hub',
        'garage',
        'dealer',
        'tune',
        'look',
        'gauges',
        'gps',
        'setup',
        'mods',
        'livery',
        'legends',
        'dyno',
        'force',
        'fans',
        'luck',
        'mechanic',
        'kintsugi',
        'towed',
        'home',
      ].includes(screen)
    )
      endPreview();
    veil.dataset.screen = screen;
    const el = SCREENS[screen](arg);
    veil.replaceChildren(el);
    veil.classList.toggle('same', screen === shown);
    shown = screen;
    if (screen === 'results' || screen === 'slipResult' || screen === 'mailResult') watchIt(el, screen, arg);
    veil.querySelectorAll('.cm-body,.cm-events').forEach((e, i) => (e.scrollTop = scroll[i] || 0));
    const all = focusables();
    const want =
      (!fresh && keep && all.find(e => e.dataset.k === keep)) ||
      (fresh && ctx.from && all.find(e => e.dataset.k === ctx.from)) ||
      all.find(e => e.dataset.first != null) ||
      all.find(e => e.matches('.cm-acc.open > .cm-row')) ||
      all.find(e => !e.classList.contains('cm-back')) ||
      all[0];
    ctx.from = null;
    focus(want);
    if (screen === 'starter') veil.querySelector('.cm-primary')?.scrollIntoView({ block: 'nearest' }); // a phone on its side has room for little else
    if (pops.childElementCount) aside.step(0, true); // a message that is up finds its place beside the new screen
  }
  /** After a race: the film of it (js/replay.js), and back to this screen */
  function watchIt(el, screen, arg) {
    const film = act('replay'),
      next = el.querySelector('[data-k="next"], [data-k="money"]');
    if (!film?.ready || !next) return;
    const watch = () => {
      sound('ok');
      close();
      film.start(() => {
        open(screen, arg);
        focus(veil.querySelector('[data-k="watch"]'));
      });
    };
    next.after(button('Watch it', watch, { 'data-k': 'watch' }));
  }
  function show() {
    veil.hidden = false;
    root.classList.add('cm-open');
    if (!polling) {
      polling = true;
      padWas = padBits();
      requestAnimationFrame(padPoll);
    }
  }
  function open(screen = 'hub', arg) {
    if (!career.state.current && screen !== 'results') screen = 'starter';
    if (act('jumped') && (screen === 'hub' || screen === 'map')) screen = 'jumped'; // in somebody else's car
    if (act('testing') && (screen === 'hub' || screen === 'map')) screen = 'testing'; // in the dealer's
    if (act('school')?.on && (screen === 'hub' || screen === 'map')) screen = 'schoolpause'; // in the middle of a licence test
    sel.armed = null;
    stack = [{ screen, arg }];
    if (screen === 'bar' && bar.waiting) stack.push({ screen: 'scene', arg: bar.waiting });
    gps.reset();
    show();
    render(true);
  }
  /** Back from a test drive: the dealer's screen on that car */
  function driven(id, said) {
    sel.dealer = id;
    sel.said = { id, text: said };
    open('dealer');
  }
  function close() {
    if (!stack.length) return;
    dynoForget();
    sel.said = null;
    stampsShut();
    stack = [];
    counter++;
    veil.hidden = true;
    shown = '';
    veil.replaceChildren();
    root.classList.remove('cm-open');
    endPreview();
  }
  function back() {
    if (!stack.length) return;
    const { screen } = top();
    if (screen === 'starter') return;
    sound('back');
    cupCalm();
    if (screen === 'map' && gps.unpick()) return;
    if (screen === 'scene') return bar.skip();
    sel.armed = null;
    if (stack.length === 1 || screen === 'results' || screen === 'jobend') {
      close();
      act('resume');
      return;
    }
    stack.pop();
    ctx.from = {
      tune: 'tune',
      look: 'look',
      gauges: 'gauges',
      gps: 'gps',
      mods: 'mods',
      livery: 'livery',
      map: 'map',
      garage: 'garage',
      force: 'force',
      luck: 'luck',
      dealer: 'dealer',
      dyno: 'dyno',
      mechanic: 'mechanic',
      kintsugi: 'kintsugi',
      records: 'records',
      fans: 'fans',
      stamps: 'stamps',
      book: 'book',
      rumours: 'rumours',
      nightly: 'nightly',
      messages: 'messages',
      cups: 'cups',
      settings: 'settings',
      rise: 'rise',
      ...Object.fromEntries(SCREEN_IDS.map(id => [id, id])),
      rules: 'rules',
      keys: 'keys',
      damage: 'damage',
      uilook: 'uilook',
      club: 'club',
      skillfloor: 'skillfloor',
      styles: 'styles',
      event: 'start',
      meetlook: 'look',
    }[screen];
    render(true);
  }
  function move(dx, dy) {
    if (top().screen === 'stamps' && stampsMove(dx)) return;
    if (veil.querySelector('.ms')?.move(dx, dy)) return; // the shelf of js/mastery-ui.js
    const all = focusables(),
      cur = document.activeElement;
    if (!all.includes(cur)) return focus(all[0], false);
    const a = cur.getBoundingClientRect();
    let best = null,
      score = Infinity;
    for (const el of all) {
      if (el === cur) continue;
      const b = el.getBoundingClientRect(),
        x = (b.left + b.right - a.left - a.right) / 2,
        y = (b.top + b.bottom - a.top - a.bottom) / 2;
      const along = dx ? x * dx : y * dy;
      const gap = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right);
      if (along <= 2 || (dx && gap > 0)) continue;
      const v = along + gap * 3 + Math.abs(dx ? y : x) * 0.1;
      if (v < score) {
        score = v;
        best = el;
      }
    }
    if (!best && dy) best = all[(all.indexOf(cur) + dy + all.length) % all.length];
    if (best) {
      sound('move');
      focus(best, false);
    }
  }
  /** Page Up, Page Down, Home and End in a long list: about a screenful, or to its ends. False outside a list */
  function leap(key) {
    if (top().screen === 'stamps') return stampsLeap(key);
    const cur = document.activeElement,
      box = cur?.closest?.('.cm-events, .cm-body, .cm-scroll');
    if (!box || !veil.contains(box)) return false;
    const all = focusables().filter(el => box.contains(el)),
      far = box.clientHeight * 0.85,
      y = el => el.getBoundingClientRect().top - cur.getBoundingClientRect().top;
    const to =
      key === 'Home'
        ? all[0]
        : key === 'End'
          ? all.at(-1)
          : key === 'PageDown'
            ? all.find(el => y(el) >= far) || all.at(-1)
            : all.findLast(el => y(el) <= -far) || all[0];
    if (to !== cur) {
      sound('move');
      focus(to, false);
    }
    return true;
  }
  addEventListener(
    'keydown',
    e => {
      held = e.repeat;
      if (!stack.length || e.ctrlKey || e.metaKey || e.altKey) return;
      if (top().screen === 'map' && gps.key(e)) return;
      if (top().screen.startsWith('meet')) {
        const a = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
        if (a) {
          keys = true;
          e.preventDefault();
          e.stopImmediatePropagation();
          meets.nav(...a);
          return;
        }
      }
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      const field = e.target.matches?.('input, select, textarea');
      keys = true;
      if (d && !(field && d[0])) {
        e.preventDefault();
        move(...d);
      } else if (!field && ['PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) {
        if (!leap(e.key)) return;
        e.preventDefault();
      } else if (e.key === 'Escape' || (e.key === 'Backspace' && !e.target.matches?.('input, textarea'))) {
        e.preventDefault();
        back();
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (!veil.contains(document.activeElement)) {
          e.preventDefault();
          focus(focusables()[0], false);
        } else {
          e.stopImmediatePropagation();
          return;
        }
      } else if (e.key !== 'Tab') return;
      e.stopImmediatePropagation();
    },
    true,
  );
  addEventListener('keyup', () => (held = false), true);
  addEventListener('pointerdown', () => (keys = held = false), true);

  // ------------------------------------------------------------ gamepad: d-pad or stick moves, A presses, B goes back
  // Polled only while a menu is open. Acts on a new press, so whatever was held as it opened is left alone.
  let polling = false,
    padWas = 0,
    padAgain = 0,
    padHeld = 0;
  function padBits() {
    let p = null;
    try {
      for (const x of navigator.getGamepads?.() || []) if (x?.connected && x.mapping === 'standard') p ||= x;
    } catch {}
    if (!p) return 0;
    const b = i => (p.buttons[i]?.value > 0.5 || p.buttons[i]?.pressed ? 1 : 0),
      [x = 0, y = 0] = p.axes;
    return (
      b(0) |
      (b(1) << 1) |
      ((b(12) || y < -0.6 ? 1 : 0) << 2) |
      ((b(13) || y > 0.6 ? 1 : 0) << 3) |
      ((b(14) || x < -0.6 ? 1 : 0) << 4) |
      ((b(15) || x > 0.6 ? 1 : 0) << 5)
    );
  }
  function padStep(dx, dy) {
    keys = true;
    if (top().screen.startsWith('meet')) return meets.nav(dx, dy);
    const el = document.activeElement;
    if (dx && veil.contains(el) && el.matches('input[type=range], select')) {
      if (el.tagName === 'SELECT') el.selectedIndex = Math.max(0, Math.min(el.length - 1, el.selectedIndex + dx));
      else dx > 0 ? el.stepUp() : el.stepDown();
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } else move(dx, dy);
  }
  function padPoll(now) {
    if (!stack.length) return (polling = false);
    requestAnimationFrame(padPoll);
    const bits = padBits();
    let hit = bits & ~padWas;
    // a direction held down repeats; never off one long frame
    padHeld = bits & 60 && !(hit & 60) ? padHeld + 1 : 0;
    if (hit & 60) padAgain = now + 420;
    else if (bits & 60 && padHeld > 3 && now > padAgain) {
      hit |= bits & 60;
      padAgain = now + 150;
    }
    padWas = bits;
    if (!hit || document.querySelector('dialog[open]')) return;
    if (hit & 2) back();
    else if (hit & 1) {
      keys = true;
      if (veil.contains(document.activeElement)) document.activeElement.click();
      else focus(focusables()[0], false);
    } else if (hit & 4) padStep(0, -1);
    else if (hit & 8) padStep(0, 1);
    else if (hit & 16) padStep(-1, 0);
    else if (hit & 32) padStep(1, 0);
  }
  /** Buttons in the order they are written, round and round */
  function cycle(d) {
    const all = focusables(),
      i = all.indexOf(document.activeElement);
    sound('move');
    focus(all[(i + d + all.length) % all.length], false);
  }

  // ------------------------------------------------------------ HUD (built once, only changed values are written)
  const el = (cls, ...kids) => h('div', { class: cls }, ...kids);
  const t = (cls, tag = 'span') => h(tag, { class: cls });
  const H = {};
  H.money = el('hud-money', (H.cash = t('cm-cash')), (H.fans = t('cm-fans')), (H.rate = t('hud-rate')));
  H.race = el(
    'hud-race',
    el('hud-line', (H.place = t('hud-place', 'b')), (H.type = t('hud-type')), (H.time = t('hud-time', 'b'))),
    (H.prog = el('hud-prog', (H.progFill = t('', 'i')))),
    (H.runRate = t('hud-rate', 'small')),
    (H.par = t('hud-par', 'small')),
    (H.job = el('hud-job', (H.jobText = t('')), (H.jobGauge = el('hud-gauge', (H.jobFill = t('', 'i')))))),
    (H.duel = el('hud-duel', (H.themName = t('')), (H.gap = t('hud-gap', 'small')))),
    (H.spill = el('hud-spill', (H.spillName = h('span', { text: 'Spill' })), el('hud-gauge', (H.spillFill = t('', 'i'))))),
    (H.drift = el('hud-drift', h('span', { text: 'Drift' }), (H.driftN = t('', 'b')))),
  );
  H.time.after((H.ghost = t('hud-ghost', 'small')));
  H.battle = el('hud-battle', (H.batGap = t('', 'b')), (H.batName = t('')), (H.batPay = t('hud-pay')), (H.batLine = t('', 'q')));
  H.law = el(
    'hud-law',
    el('hud-siren', t('', 'i'), t('', 'i')),
    (H.lawHeat = t('', 'strong')),
    (H.lawLamps = el('hud-lamps', t('', 'i'), t('', 'i'), t('', 'i'), t('', 'i'), t('', 'i'))),
    (H.lawText = t('', 'b')),
    (H.lawSub = t('', 'small')),
    (H.lawBar = el('hud-gauge', (H.lawFill = t('', 'i')))),
  );
  H.law.setAttribute('role', 'status');
  H.count = el('hud-count');
  H.wrong = el('hud-wrong', h('span', { text: 'Wrong way' }), h('small', { lang: 'ja', text: '逆走' }));
  const chain = createChainHud({ h }); // the skill chain (chain-ui.js)
  H.skill = chain.el;
  H.near = el('hud-near', (H.nearIcon = t('')), (H.nearName = t('')));
  H.key = h('kbd');
  H.prompt = h(
    'button',
    {
      type: 'button',
      class: 'hud-prompt',
      onclick: () => dispatchEvent(new KeyboardEvent('keydown', eventFor(H.promptKey === 'Enter' ? 'go' : 'flash'))),
    },
    H.key,
    (H.promptText = t('')),
  );
  H.map = h('canvas', { class: 'hud-map', width: 96, height: 96, role: 'img', 'aria-label': 'Minimap' });
  H.nitro = el('hud-nitro', h('span', { text: 'Nitro' }), el('hud-gauge', (H.nitroFill = t('', 'i'))));
  H.tool = el(
    'hud-tool',
    el('', (H.toolKey = h('kbd', { text: nameOf('tool') })), (H.toolName = t('', 'b'))),
    el('hud-gauge', (H.toolFill = t('', 'i'))),
  );
  // drag races: the needle, where it should be, and how the last gear change was
  H.strip = el(
    'hud-strip',
    el('hud-needle', (H.stripGood = t('good', 'u')), (H.stripBest = t('best', 'u')), (H.stripX = t('', 'i'))),
    el('', (H.stripGear = t('', 'b')), (H.stripWord = t('', 'span'))),
  );
  hudEl.append(H.strip, H.money, H.race, H.battle, H.law, H.count, H.wrong, H.skill, H.near, H.prompt, H.map, H.nitro, H.tool, gps.card);
  gps.attach(H.map);
  const trainHud = createTrainHud(); // the line of stations (train.js)
  H.race.append(trainHud.el); // under the clock, wherever that is
  const seen = new Map();
  const set = (node, key, v, apply) => {
    let o = seen.get(node);
    if (!o) seen.set(node, (o = {}));
    if (o[key] !== v) {
      o[key] = v;
      apply(v);
    }
  };
  const text = (node, v) => set(node, 't', v ?? '', x => (node.textContent = x));
  const vis = (node, on) => set(node, 'v', !on, x => (node.hidden = x));
  const fill = (node, v) => set(node, 'w', Math.round(Math.max(0, Math.min(1, v || 0)) * 200) / 2, x => (node.style.width = x + '%'));
  const cls = (node, name, on) => set(node, name, !!on, x => node.classList.toggle(name, x));
  function hud(st) {
    vis(hudEl, !!st);
    gps.hud(st);
    if (!st) return aside.step(performance.now(), stack.length > 0);
    trainHud.set(st.train);
    const racing = st.mode !== 'roam',
      type = st.type;
    cls(hudEl, 'racing', racing);
    text(H.cash, yen(st.cash));
    text(H.fans, num(st.fans) + ' fans');
    // the pay rate of the house rules, where it is not the usual 100 %: beside the money, and in an event under its line
    const odd = st.rate !== 100,
      rate = odd ? `${seal(st.rate).jp} ${st.rate}%` : '';
    vis(H.rate, odd);
    text(H.rate, rate);
    vis(H.runRate, odd);
    text(H.runRate, rate);
    vis(H.race, racing);
    if (racing) {
      vis(H.place, st.place != null && st.of > 1);
      if (st.place != null) text(H.place, `${st.place}/${st.of}`);
      const job = st.job;
      text(H.type, job ? job.head : [st.head || TYPE[type], st.lap].filter(Boolean).join(' · '));
      vis(H.job, !!job);
      if (job) {
        text(H.jobText, job.say);
        vis(H.jobGauge, job.bar != null);
        if (job.bar != null) fill(H.jobFill, job.bar);
        cls(H.job, 'hot', job.hot);
        cls(H.job, 'good', job.good);
      }
      vis(H.time, st.time != null);
      if (st.time != null) text(H.time, clock(st.time));
      ghostHud(H.ghost, st.ghost);
      vis(H.prog, st.progress != null);
      fill(H.progFill, st.progress);
      vis(H.par, st.par > 0);
      if (st.par > 0)
        text(
          H.par,
          (st.beat || 'Gold ') +
            (type === 'drift'
              ? num(st.par)
              : type === 'jump'
                ? num(st.par) + ' m'
                : type === 'train'
                  ? st.par + ' s early'
                  : clock(st.par)),
        );
      vis(H.duel, !!st.duel);
      if (st.duel) {
        const m = Math.round(st.duel.gap);
        text(H.themName, st.duel.name);
        text(H.gap, m === 0 ? 'Side by side' : `${Math.abs(m)} m ${m > 0 ? 'behind you' : 'ahead'}`);
        cls(H.duel, 'behind', m < 0);
      }
      vis(H.spill, st.spill != null);
      if (st.spill != null) {
        fill(H.spillFill, st.spill);
        cls(H.spill, 'hot', st.spill > 0.66 || st.pouring);
        text(H.spillName, st.pouring ? 'Spilling' : 'Spill');
      }
      vis(H.drift, type === 'drift' && st.drift != null);
      if (st.drift != null) text(H.driftN, num(st.drift));
    }
    const g = st.strip;
    vis(H.strip, !!g);
    document.body.classList.toggle('stripped', !!g);
    if (g) {
      const span = (n, [a, b]) =>
        set(n, 'b', a * 100 + b, () => {
          n.style.left = a * 100 + '%';
          n.style.width = (Math.min(1, b) - a) * 100 + '%';
        });
      span(H.stripGood, g.good);
      span(H.stripBest, g.perfect);
      set(H.stripX, 'x', Math.round(Math.min(1, g.x) * 400) / 4, v => (H.stripX.style.left = v + '%'));
      text(H.stripGear, String(g.gear));
      text(H.stripWord, g.word);
      set(H.strip, 'how', g.how, v => (H.strip.dataset.how = v));
      cls(H.strip, 'hot', g.hot);
    }
    const f = st.battle;
    vis(H.battle, !!f);
    if (f) {
      const over = f.won != null,
        m = Math.round(f.gap || 0);
      text(
        H.batGap,
        over ? (f.won ? 'You win' : 'You lose') : f.gap == null ? 'Line up at 80 km/h' : m === 0 ? 'Side by side' : `${Math.abs(m)} m`,
      );
      text(H.batName, over ? f.why || f.name : f.gap == null ? f.name : m > 0 ? 'You lead' : m < 0 ? f.name + ' leads' : f.name);
      vis(H.batPay, over && f.cash > 0);
      text(H.batPay, over ? `+${yen(f.cash)}, ${num(f.fans)} fans` : '');
      vis(H.batLine, over);
      text(H.batLine, over ? f.line : '');
      cls(H.battle, 'behind', over ? !f.won : m < 0);
    }
    const c = st.count;
    vis(H.count, c != null && c !== '' && c !== 0);
    if (c != null) {
      text(H.count, String(c));
      cls(H.count, 'go', c === 'GO');
    }
    const law = st.police;
    vis(H.law, !!law);
    if (law) {
      set(H.law, 's', law.state, v => (H.law.dataset.state = v));
      set(H.law, 'h', law.heat, v => [...H.lawLamps.children].forEach((x, i) => x.classList.toggle('on', i < v)));
      text(H.lawHeat, law.state === 'warn' ? 'Police' : 'Heat ' + law.heat);
      H.lawLamps.setAttribute('aria-label', 'Heat ' + law.heat);
      vis(H.lawLamps, law.state !== 'warn');
      text(H.lawText, law.text);
      text(H.lawSub, law.sub);
      vis(H.lawSub, !!law.sub);
      vis(H.lawBar, law.state !== 'chase');
      fill(H.lawFill, law.k);
    }
    vis(H.wrong, st.wrongWay);
    chain.update(st.skill, st.chained, !!f);
    vis(H.near, !!st.near && !st.prompt);
    if (st.near) {
      text(H.nearName, st.near.name);
      set(H.nearIcon, 'k', st.near.kind, k => H.nearIcon.replaceChildren(icon(ICON[k] ? k : 'star')));
    }
    vis(H.prompt, !!st.prompt);
    if (st.prompt) {
      H.promptKey = st.prompt.key;
      text(H.key, st.prompt.show || (st.prompt.key === 'Enter' ? nameOf('go') : st.prompt.key));
      text(H.promptText, st.prompt.text);
    }
    ride.update(st.ride);
    damage.update(st.damage?.foe);
    ownDamage.update(laptop.shown ? null : st.damage?.own); // the laptop shows the same and more
    warn.update(st.warn);
    tyres.update(st.tyres);
    petrol.update(st.fuel);
    healthBars.update(st.damage);
    vis(H.nitro, st.nitro != null);
    vis(H.tool, !!st.tool);
    if (st.tool) {
      text(H.toolName, st.tool.name);
      text(H.toolKey, nameOf('tool'));
      fill(H.toolFill, st.tool.k);
      cls(H.tool, 'wait', !st.tool.ready);
    }
    // shown while filling or burning, and for a moment after; money after it changes
    const now = performance.now(),
      cash = `${st.cash}/${st.fans}/${st.rate}`;
    if (st.nitro != null && Math.abs(st.nitro - (H.nWas ?? -1)) > 0.004) {
      if (H.nWas == null || st.nitro < H.nWas || st.nitro > 0.999) H.nTill = now + 3500;
      H.nWas = st.nitro;
    }
    if (cash !== H.cashWas) {
      H.cashWas = cash;
      H.cashTill = now + 5000;
    }
    H.nitro.classList.toggle('calm', now > (H.nTill || 0) && st.mode !== 'run');
    H.money.classList.toggle('calm', now > (H.cashTill || 0));
    if (st.nitro != null) fill(H.nitroFill, st.nitro);
    set(H.nitro, 'dry', !!st.dry, v => H.nitro.classList.toggle('dry', v));
    aside.step(now);
  }
  const aside = createAside({ stage: document.getElementById('stage'), pops, root }); // nothing over anything else
  const ride = createRide({ h }),
    damage = createDamageChart({ h }), // the car you have hit
    ownDamage = createDamageChart({ h, own: true }),
    warn = createWarnLamps({ h, use: () => act('patch'), on: () => damageLook.lamps === 'on' }), // your own car's
    laptop = createLaptop({ h, sfx: (n, v) => sound(n, v) }), // the onboard computer
    tyres = createTyres({ h }), // real handling
    petrol = createFuelGauge({ h }), // the tank, and the pump at a station
    healthBars = createHealthBars({ h });
  hudEl.prepend(healthBars.el);
  hudEl.append(ride.el, damage.el, ownDamage.el, warn.el, laptop.el, tyres.el, petrol.el, petrol.pump);
  function pop(msg, kind = 'good', ms = 1600) {
    const p = h('div', { class: 'cm-pop ' + kind, text: msg });
    if (ms !== 1600) p.style.animationDuration = ms + 'ms';
    pops.append(p);
    while (pops.childElementCount > 3) pops.firstChild.remove();
    aside.step(0, stack.length > 0);
    setTimeout(() => p.remove(), ms);
  }

  return {
    open,
    driven,
    /** The engine on the dyno's rollers, or null */
    get revs() {
      return dynoRevs();
    },
    close,
    back,
    /** A screen over the one that is open, with Back leading to it */
    go,
    /** The keyboard's place in the menu, taken again after something lay over it */
    focus: () => focus(focusables().find(e => e.dataset.k === lastFocus || e.dataset.first != null) || focusables()[0]),
    hud,
    /** Every piece of the HUD at the place its style gives it */
    unstack: () => aside.clear(),
    pop,
    gps,
    laptop,
    settingsSlot,
    get isOpen() {
      return stack.length > 0 || !!actions.covered?.(); // the radio panel stops the game like a menu
    },
    get screen() {
      return top()?.screen || null;
    },
    event(id) {
      open('event', id);
    },
    /** The stake card. Over a menu that is open (a car meet), Back returns to it */
    slipCard(rivalId) {
      sel.armed = null;
      if (stack.length) go('slip', rivalId);
      else open('slip', rivalId);
    },
    results(ev, result) {
      if (ev?.type === 'job') return open('jobend', { job: ev, result });
      const e = typeof ev === 'string' ? eventById(ev) : ev;
      if (e.slip) return open('slipResult', result?.slip);
      if (e.mail) return open('mailResult', result?.mail);
      if (e.rise) return open('riseResult', result?.rise);
      if (e.cup) return open('cupResult', result?.cup);
      open('results', { ev: e, result: result || {} });
      if (result?.medal) sound('ok');
    },
    refresh() {
      render();
    },
  };
}
