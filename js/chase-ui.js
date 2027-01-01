// A chase on the screen (`camp.chase`): the police radio's one line, the report card after it, its bests in Records, and
// the look behind by a held touch. It listens to `camp.police.wire` (js/chase.js) and reads nothing else of the police.
// Nothing here draws chance or changes the drive. Styles: chase.css.
import { createReport, rows, keep, cleanChase, FIELDS } from './chase.js';
import { createScanner, colourOf, modelWord, wayOf, roadWord } from './police-radio.js';
import { CAR_STATS } from './career.js';
import { PAINTS } from './fleet.js';
import { MYTHS } from './myths.js';
import { ROAD } from './net.js';
import { findOf } from './finds.js';
import { counts } from './wanted.js';
import { bountyLines, wantedRecords, month } from './wanted-ui.js';
import { createWantedWorld } from './wanted-world.js';

const NOISE = 'HQ: ... kssh ... ...'; // your radio is jammed (js/tools.js)
const KEY = 'mayonaka.policeradio',
  CARD = 9, // seconds the report stays up
  LONGER = 13; // with a new wanted level to read
const mk = (tag, o, ...c) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...c.filter(Boolean));
  return e;
};

/** The paint of the car in the save as '#hex', whichever car it is */
export function carPaint(state) {
  const id = state.current,
    look = state.cars?.[id]?.look,
    own = MYTHS.find(m => m.id === id)?.paint || findOf(id)?.paint;
  return own && !look?.paint ? own.hex : (PAINTS[look?.paint | 0] || PAINTS[0]).hex;
}
/** "white Tsubame": the colour and model of the car in the save */
export const carWords = state => `${colourOf(carPaint(state))} ${modelWord(CAR_STATS[state.current]?.name)}`;

/** The report's rows as a list of facts, for the card, the "Pulled over" screen and Records */
export function chaseFacts(r, best = [], narrow = false) {
  const keys = FIELDS;
  return mk(
    'dl',
    { className: 'cm-facts ch-facts' },
    ...rows(r).map(([name, v, jp, short], i) =>
      mk(
        'div',
        { className: best.includes(keys[i]) ? 'ch-best' : '' },
        mk('dt', { textContent: ((narrow && short) || name) + ' ' }, jp ? mk('small', { lang: 'ja', textContent: jp }) : null),
        mk('dd', { textContent: v + (best.includes(keys[i]) ? '  best' : '') }),
      ),
    ),
  );
}
/** Records: the best of each, once there has been a chase, and the bounty they brought (js/wanted-ui.js) */
export function chaseRecords(career) {
  const c = cleanChase(career.state.chase);
  return [
    ...(c
      ? [
          mk('h3', { textContent: 'Police chases ' }, mk('small', { lang: 'ja', textContent: '追跡' })),
          mk('p', { className: 'cm-note', textContent: `${c.n} ${c.n === 1 ? 'chase' : 'chases'} in free roam. The best of each:` }),
          chaseFacts(c),
        ]
      : []),
    ...wantedRecords(career),
  ];
}

export function createChase(camp) {
  const wire = camp.police.wire,
    scanner = createScanner(),
    words = { car: '', road: '', way: '', kmh: 0, dist: null, units: null };
  let line = null, // the radio's line on the screen
    card = null,
    cardT = 0,
    law = null, // the Heat box: held on a phone, it looks behind
    held = false,
    block = null; // { road, s } of the road block that was called
  let sparkT = 0,
    shown = ''; // what the line on the screen says
  try {
    scanner.on = localStorage[KEY] !== 'off';
  } catch {}

  const dist = () => {
    if (!block || block.road !== camp.road) return undefined;
    return Math.max(50, Math.round(Math.abs(block.s - camp.body.s) / 50) * 50);
  };
  /** What is true this moment, for the line about to be said */
  const now = () => {
    const b = camp.body,
      back = Math.cos(b.psi) < 0;
    words.car = carWords(camp.career.state);
    words.road = roadWord(ROAD[camp.road]);
    words.way = wayOf(camp.path.at(b.s).a + (back ? Math.PI : 0));
    words.kmh = Math.round(b.speed * 3.6);
    words.dist = dist;
    words.n = undefined;
    return words;
  };
  const look = on => {
    if (held === on) return;
    held = on;
    if (camp.E.rig) camp.E.rig.back = on;
  };
  const hide = () => {
    if (card) card.hidden = true;
    cardT = 0;
  };
  /** The card at the left, where the Heat box was. The game goes on under it. got: the bounty, see js/wanted.js `bank` */
  function show(r, best, got) {
    if (!card) {
      card = mk('div', { id: 'chasecard', hidden: true });
      card.setAttribute('role', 'status');
      document.getElementById('menus')?.append(card);
    }
    card.replaceChildren(
      mk('strong', { textContent: 'Chase report ' }, mk('small', { lang: 'ja', textContent: '追跡記録' })),
      chaseFacts(r, best, matchMedia('(hover: none)').matches),
      bountyLines(got, matchMedia('(hover: none)').matches),
    );
    card.hidden = false;
    cardT = got?.level > got?.was ? LONGER : CARD;
  }
  const chase = {
    scanner,
    last: null, // the last report: { t, top, out, blocks, spikes, cost, heat, how, best }
    report: createReport(wire, (r, how) => {
      // only a chase in free roam is kept: an event has its own clock and medals
      const best = camp.ev ? [] : keep(camp.career.state, r),
        // getting away in free roam is worth a bounty; so is finishing a hot pursuit race; caught, or in any other event, nothing (js/wanted.js)
        got = counts(how, !!camp.ev && !camp.hot) ? camp.career.bounty(r, month()) : null;
      chase.last = { ...r, how, best, bounty: got };
      if (got?.level > got?.was) camp.E.pop(`Wanted level ${got.level}`, 'cash');
      if (!camp.ev && how === 'away') {
        const n = r.heat > 1 ? camp.scar(null) : 0; // got away battered (js/kintsugi.js)
        if (n) camp.E.pop(`${n} ${n > 1 ? 'scars' : 'scar'} for the gold tree`, 'good');
        show(r, best, got);
      }
    }),
    /** The police boxes downtown and the notice on their boards (js/wanted-world.js) */
    boxes: createWantedWorld(camp, { paint: () => carPaint(camp.career.state), words: () => carWords(camp.career.state) }),
    /** The switch in Settings, kept in this browser */
    get radio() {
      return scanner.on;
    },
    set(on) {
      scanner.on = !!on;
      if (!on) scanner.clear();
      try {
        localStorage[KEY] = on ? 'on' : 'off';
      } catch {}
    },
    /** Once a step of the game, chase or not */
    step(dt) {
      if (cardT > 0 && ((cardT -= dt) <= 0 || camp.mode !== 'roam')) hide();
      chase.boxes.step(dt);
      if (sparkT > 0) sparkT -= dt;
      if (scanner.step(dt, now)) camp.E.P.sfx?.('radio', 0.22); // the squelch, turned down
      const text = scanner.on && camp.tools.mute > 0 ? NOISE : scanner.text;
      if (text === shown) return;
      shown = text;
      if (!line) {
        line = mk('div', { id: 'policeradio', hidden: true }, mk('span'));
        line.setAttribute('aria-hidden', 'true');
        document.getElementById('menus')?.append(line);
      }
      line.firstChild.textContent = text;
      line.hidden = !text;
    },
    /** A new place, an event, the title: nothing of the last chase stays up */
    leave() {
      scanner.clear();
      if (line) line.hidden = true;
      hide();
      look(false);
    },
  };
  wire.listen((kind, a, b, c) => {
    scanner.hear(kind, a, b, c);
    if (kind === 'tick') return;
    if (kind === 'start' || kind === 'duty') {
      hide();
      block = null;
      // the Heat box is the one thing on a phone that is only there in a chase: hold it to look behind
      if (!law && (law = document.querySelector('.hud-law'))) {
        law.addEventListener('pointerdown', e => e.pointerType !== 'mouse' && look(true));
        for (const k of ['pointerup', 'pointercancel', 'pointerleave']) law.addEventListener(k, () => look(false));
      }
    } else if (kind === 'block') block = { road: a, s: b };
    else if (kind === 'through') block = null;
    else if (kind === 'end') look(false);
    else if (kind === 'knock' && b > 5 && a.gap < 90 && sparkT <= 0) {
      sparkT = 0.5; // one burst for a blow, however long the cars grind
      spark(a, 6 + Math.min(14, b));
    } else if (kind === 'out' && a.gap < 150) spark(a, 26);
  });
  /** Sparks where a police car took a blow: from the pool of js/fx.js */
  const up = camp.v3.clone(),
    at = camp.v3.clone();
  function spark(h, n) {
    at.set(h.cs.x, 0.45 + (h.level || 0), h.cs.z);
    up.set(Math.sin(h.cs.h) * h.speed * 0.5, 2.5, -Math.cos(h.cs.h) * h.speed * 0.5);
    camp.E.fx.sparks?.(at, up, n | 0);
  }
  return chase;
}
