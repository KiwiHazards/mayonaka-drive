// What barn finds show on screen: the rough pictures, the rumour card, the Rumours page, the restoring rows in the
// garage and the few words under the reveal. Styles: finds.css.
import { FINDS, STEPS, FOUND, DONE, findOf, heard, stepCost, stepsDone } from './finds.js';
import { nearest, plan } from './net.js';

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
};

/** A rough picture of the place: 80 by 48 pixels */
export function picture(f) {
  const cv = mk('canvas', { width: 80, height: 48, className: 'bf-pic' }),
    g = cv.getContext('2d'),
    box = (c, x, y, w, h) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
  cv.setAttribute('aria-hidden', 'true');
  box('#1a1430', 0, 0, 80, 40);
  box('#2a1c3e', 0, 26, 80, 14);
  for (let i = 0; i < 26; i++) box('#c9b8e8', (i * 37 + f.place.s) % 80, (i * 13) % 20, 1, 1);
  box('#efe6c8', 66, 4, 6, 6);
  box('#1a1430', 64, 3, 5, 5);
  box('#3a3048', 0, 40, 80, 8);
  for (let x = 2; x < 80; x += 14) box('#8a6a50', x, 44, 7, 1);
  // the building
  const wall = { shed: '#4d6a62', garage: '#6a6474', arch: '#7a4438', boat: '#6b5340', bay: '#585a66' }[f.kind];
  box(wall, 18, 17, 44, 23);
  if (f.kind === 'arch') {
    box(wall, 12, 8, 56, 10);
    for (let x = 14; x < 66; x += 6) box('#a89080', x, 9, 2, 2);
    box('#2a1c3e', 24, 17, 32, 4);
  } else box('#2a2234', 16, 14, 48, 4);
  box('#0c0914', 25, 21, 30, 19);
  if (f.sign === 'shutter') for (let y = 21; y < 30; y += 2) box('#8f8b9c', 25, y, 30, 1);
  else for (let y = 21; y < 40; y += 3) box('#6c6878', 25, y, 30, 2);
  if (f.sign === 'shutter') {
    box('#565064', 32, 34, 18, 4);
    box('#565064', 36, 31, 9, 3);
  }
  // the lamp and its light
  box('rgba(255,170,70,.18)', 14, 18, 12, 22);
  box('#ffb04a', 18, 18, 4, 2);
  if (f.sign === 'cat') {
    box('#e8e0d8', 58, 35, 6, 5);
    box('#e8e0d8', 62, 31, 4, 5);
    box('#e8e0d8', 62, 29, 1, 2);
    box('#e8e0d8', 65, 29, 1, 2);
    box('#2a2234', 58, 35, 3, 2);
    box('#e8e0d8', 56, 32, 1, 5);
    box('#ffd23c', 63, 33, 1, 1);
  }
  if (f.sign === 'sheet') for (let i = 0; i < 12; i++) box(i % 3 ? '#7d8aa4' : '#5f6b86', 56 + (i * i) / 14, 18 + i, 7 - (i >> 2), 1);
  return cv;
}

const lines = f => f.lines.map(t => mk('p', { textContent: t }));

/** The card that brings a new rumour. It stays about 14 seconds of free driving, or until tapped. */
export function createCard(stage) {
  const el = mk('button', { type: 'button', id: 'rumour', hidden: true });
  let left = 0;
  const close = () => {
    left = 0;
    el.hidden = true;
  };
  el.onclick = () => {
    el.blur();
    close();
  };
  stage.append(el);
  return {
    show(f) {
      left = 14;
      el.replaceChildren(
        mk('b', {}, 'A rumour ', mk('small', { lang: 'ja', textContent: '噂' })),
        picture(f),
        mk('span', {}, ...lines(f), mk('small', { textContent: 'Somewhere in the circle on your map.' })),
      );
      el.hidden = false;
    },
    /** free: whether it may be seen now */
    step(dt, free) {
      if (left <= 0) return;
      el.hidden = !free;
      if (free && (left -= dt) <= 0) close();
    },
    close,
    get open() {
      return left > 0;
    },
  };
}

/** Name and history under the reveal, and the way past it. skip(): the player has seen enough */
export function createCaption(stage, skip) {
  const name = mk('b'),
    jp = mk('small', { lang: 'ja' }),
    line = mk('p'),
    btn = mk('button', { type: 'button', textContent: 'Skip' }),
    el = mk('div', { id: 'reveal', hidden: true }, mk('div', {}, name, jp, line), btn);
  el.onclick = e => {
    e.stopPropagation();
    skip();
  };
  stage.append(el);
  return {
    show(f) {
      name.textContent = f.name;
      jp.textContent = f.jp;
      line.textContent = f.line;
      el.classList.remove('told');
      el.hidden = false;
    },
    tell: () => el.classList.add('told'),
    hide: () => (el.hidden = true),
  };
}

// ---------------------------------------------------------------- the menus (kit: see menu.js)
/** The look of a car still being restored, or null for any other */
export const restoring = (career, car) => {
  const f = findOf(car),
    n = f ? stepsDone(career.state, f.id) : -1;
  return n >= 0 && n < STEPS.length ? { paint: 0, wheels: 0, wing: 0, glow: 0, stage: n } : null;
};
/** Every car the player has, the found ones after the seven models */
export const owned = (career, models) => [...models, ...FINDS.map(f => f.car)].filter(id => career.owns(id));
export const foundCount = career => FINDS.filter(f => career.state.finds.at[f.id] >= FOUND).length;

/** Garage rows for the cars under restoration */
export function restoreRows(kit, selected, select) {
  const { career, button, row, attempt, yen } = kit;
  return FINDS.filter(f => restoring(career, f.car)).map(f => {
    const n = stepsDone(career.state, f.id);
    return row(
      f.car,
      f.car === selected,
      () => select(f.car),
      f.name,
      `Restoring · next: ${STEPS[n].name.toLowerCase()}`,
      mk('span', { className: 'bf-count', textContent: `${n}/${STEPS.length}` }),
      () => {
        const cost = stepCost(kit.price(f.model), n),
          short = career.state.cash < cost;
        return [
          mk('p', { textContent: f.line }),
          mk(
            'ol',
            { className: 'bf-steps' },
            ...STEPS.map((q, i) =>
              mk(
                'li',
                { className: i < n ? 'done' : i === n ? 'next' : '' },
                q.name,
                mk('small', { lang: 'ja', textContent: q.jp }),
                mk('b', { textContent: i < n ? 'Done' : yen(stepCost(kit.price(f.model), i)) }),
              ),
            ),
          ),
          button(
            short ? `${yen(cost - career.state.cash)} short` : `${STEPS[n].name}: ${yen(cost)}`,
            () =>
              attempt(
                career.restore(f.id),
                n + 1 === STEPS.length ? f.name + ' is finished. It earned you a prototype token' : STEPS[n].did,
              ),
            { class: 'cm-primary', 'data-k': 'restore', 'aria-disabled': short ? 'true' : null, why: 'Not enough money' },
          ),
        ];
      },
    );
  });
}

/** Every rumour heard, newest first, with the way to its search area */
export function rumourScreen(kit, tips = []) {
  const { career, button, panel, sound, gps, go, pop } = kit;
  return panel(
    'side',
    'Rumours',
    '噂',
    tips.concat(
      heard(career.state)
        .reverse()
        .map(f => {
          const n = career.state.finds.at[f.id];
          return mk(
            'article',
            { className: 'bf-rumour' },
            picture(f),
            mk(
              'div',
              {},
              mk('h3', {}, n >= FOUND ? f.name : 'Not found yet', ' ', mk('small', { lang: 'ja', textContent: f.title })),
              ...lines(f),
              mk('small', {
                textContent:
                  n === DONE
                    ? 'Restored. In your garage.'
                    : n >= FOUND
                      ? `At Night Owl Tuning, ${n - FOUND} of ${STEPS.length} steps done.`
                      : 'Somewhere in the circle on your map.',
              }),
            ),
            n === 0
              ? button(
                  'Set destination',
                  () => {
                    sound('ok');
                    const at = plan(f.place.road, f.place.s, -f.place.front),
                      near = nearest(at.x + f.off[0], at.y + f.off[1]);
                    gps.setTarget({ road: near.road, s: near.s, name: 'Rumour' });
                    pop('Destination: the search area');
                  },
                  { 'data-k': 'go-' + f.id },
                )
              : n < DONE
                ? button('Open garage', () => go('garage'), { 'data-k': 'garage-' + f.id })
                : null,
          );
        }),
    ),
  );
}
