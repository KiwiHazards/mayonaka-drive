// The story of a car, under its goals in the garage and on the car book page, with the garage's offer to put its wear right.
// Words and rules: history.js. Styles: dawn.css (.hs-*).
import { EVENTS, RIVALS, CAR_STATS } from './career.js';
import { FIND, FINDS } from './finds.js';
import { REGULARS } from './taxi-lines.js';
import * as history from './history.js';

/** Names for the words of history.js */
export const NAMES = {
  event: id => EVENTS.find(e => e.id === id)?.name,
  rival: id => (Object.hasOwn(RIVALS, id) ? RIVALS[id].name.split(' ')[0] : undefined),
  find: id => (Object.hasOwn(FIND, id) ? FIND[id].name + '.' : undefined),
  rider: id => REGULARS.find(x => x.id === id)?.name,
};

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
};
const head = () => mk('h4', {}, 'Its story ', mk('small', { lang: 'ja', textContent: '履歴' }));
const page = (car, list) =>
  mk(
    'ol',
    { className: 'hs-list' },
    ...list.map(e =>
      mk('li', {}, mk('time', { textContent: history.date(e.night) }), mk('span', { textContent: history.words(e, NAMES, car.tale.s) })),
    ),
  );
const marks = car => {
  const line = history.wearLine(car);
  return line ? mk('p', { className: 'hs-marks', textContent: line }) : null;
};

/** The open car in the garage: its last few lines, what shows on it, and the repair. Null while there is nothing to tell */
export function garageStory({ career, button, buy, attempt, go }, id) {
  const car = career.state.cars[id],
    list = history.entries(car?.tale),
    cost = history.repairCost(car);
  if (!list.length && !cost) return null;
  return mk(
    'div',
    { className: 'hs-garage' },
    head(),
    page(car, list.slice(-3)),
    marks(car),
    cost ? mk('p', { className: 'hs-leave', textContent: 'Repair it, or leave it. Some people like it.' }) : null,
    mk(
      'div',
      { className: 'cm-actions' },
      cost
        ? button(
            `Repair ¥${cost.toLocaleString('en-US')}`,
            () => buy('Repair', cost, () => attempt(career.repair(id), 'Put right. It looks surprised'), { key: 'repair' }),
            { 'data-k': 'repair' },
          )
        : null,
      list.length > 3 ? button(`All ${list.length} lines`, () => ((chosen = id), go('book')), { 'data-k': 'story' }) : null,
    ),
  );
}

let chosen = null; // whose pages are open on the car book page
/** Under the goals on the car book page: one car's whole story, and a button for each car that has one. Sold cars keep theirs */
export function bookStory({ career, button, render }) {
  const s = career.state,
    ids = [...Object.keys(CAR_STATS), ...FINDS.map(f => f.car)].filter((id, i, all) => all.indexOf(id) === i),
    // {key, id, car, name}: the cars in the garage first, then those that have been sold
    books = [
      ...ids.map(id => ({ key: id, id, car: s.cars[id], name: CAR_STATS[id].name })),
      ...ids.map(id => ({ key: 'sold-' + id, id, car: s.sold?.[id], name: CAR_STATS[id].name + ', sold' })),
    ].filter(b => history.entries(b.car?.tale).length);
  if (!books.length) return null;
  const open = books.find(b => b.key === chosen) || books.find(b => b.key === s.current) || books[0],
    car = open.car;
  return mk(
    'section',
    { className: 'hs-book' },
    head(),
    books.length > 1
      ? mk(
          'div',
          { className: 'hs-cars' },
          ...books.map(b =>
            button(b.name, () => ((chosen = b.key), render()), { 'data-k': 'story-' + b.key, 'aria-pressed': String(b === open) }),
          ),
        )
      : mk('p', { className: 'hs-name', textContent: open.name }),
    page(car, history.entries(car.tale)),
    s.cars[open.id] === car ? marks(car) : null,
  );
}
