// What the goals after the ending show: the dawn row on event cards and results, the mark on the map, the car book page and
// its few lines in the garage and Records, and the one note on the road that says dawn times are open. Styles: dawn.css.
import { LOT_IDS } from './lot.js';
import { gone } from './sell.js';
import * as dawn from './dawn.js';
import * as book from './carbook.js';

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
};
const jp = t => mk('small', { lang: 'ja', textContent: t });
const num = n => Math.round(n).toLocaleString('en-US');

/** A target in a few words. clock: the menu's way of writing a time */
export function words(e, t, clock) {
  if (t.kind === 'metres') return `${num(t.value)} m through the air`;
  if (t.kind === 'score') return `${num(t.value)} points`;
  if (t.kind === 'stops') return `Stop all ${num(t.value)}`;
  if (t.kind === 'lead') return `Win by ${num(t.value)} m`;
  return `Under ${clock(t.value)}${e.type === 'tofu' ? ', tofu whole' : ''}`;
}
const reached = (t, v, clock) =>
  t.kind === 'metres'
    ? `${num(v)} m`
    : t.kind === 'score'
      ? `${num(v)} points`
      : t.kind === 'lead'
        ? `${num(v)} m ahead`
        : t.kind === 'stops'
          ? `${num(v)} stopped`
          : clock(v);
const fact = (cls, ...dd) => mk('div', { className: cls }, mk('dt', {}, 'Dawn ', jp('暁')), mk('dd', {}, ...dd));

/** For the event card: nothing until the finale is won */
export function dawnRow(career, e, clock) {
  if (!dawn.open(career.state)) return null;
  const t = career.dawnTarget(e),
    mine = career.state.dawn?.[e.id];
  return fact(
    'dw-row' + (mine != null ? ' won' : ''),
    mk('span', { textContent: words(e, t, clock) }),
    // a time is set for one class: say so to a smaller car
    mine == null && career.dawnPar(e) && career.rating().class !== dawn.dawnClass(e)
      ? mk('small', { textContent: `Set for class ${dawn.dawnClass(e)}` })
      : null,
    mine != null ? mk('small', { textContent: 'Reached: ' + reached(t, mine, clock) }) : null,
  );
}
/** For the results card. r: what Career.finish returned */
export function dawnResult(e, r, clock) {
  const d = r.dawn;
  if (!d) return null;
  if (d.met)
    return fact('dw-row won', mk('span', { textContent: (d.first ? 'Reached: ' : 'Reached again: ') + reached(d.target, d.value, clock) }));
  return fact(
    'dw-row',
    mk('span', { textContent: 'Not yet' }),
    mk('small', {
      textContent:
        words(e, d.target, clock) + (d.value != null && d.target.kind !== 'time' ? `, you had ${reached(d.target, d.value, clock)}` : ''),
    }),
  );
}

/** A small mark on every event of the map's list and board: filled once its dawn is reached */
export function markMap(el, career, events) {
  if (!dawn.open(career.state)) return el;
  for (const e of events)
    if (career.state.dawn?.[e.id] != null)
      for (const at of el.querySelectorAll(`[data-k="ev-${e.id}"], [data-pin="${e.id}"]`))
        at.append(mk('span', { className: 'dw-mark', lang: 'ja', textContent: '暁', title: 'Dawn reached' }));
  return el;
}

/** The seal beside the name of a car whose four goals are done */
const seal = () => mk('span', { className: 'dw-seal', lang: 'ja', textContent: '帳', title: 'Car book complete' });
export function sealRows(el, career, ids) {
  for (const id of ids) if (book.complete(career.state, id)) el.querySelector(`[data-k="row-${id}"] b`)?.append(' ', seal());
}
const goalList = goals =>
  mk(
    'ul',
    { className: 'dw-goals' },
    ...goals.map(q =>
      mk(
        'li',
        { className: q.done ? 'done' : '' },
        mk('span', { textContent: q.text }),
        mk('b', { textContent: q.done ? 'Done' : `${num(Math.floor(q.have))} / ${num(q.need)}` }),
      ),
    ),
  );
/** The open car's four goals, for the garage */
export function garageGoals(career, car) {
  return mk(
    'div',
    { className: 'dw-garage' },
    mk('h4', {}, 'Car book ', jp('愛車手帳')),
    goalList([...book.goals(career.state, car), book.extra(career.state, car)]),
  );
}

/** Records: the way to the book, and the lines for what is done. EVENTS: all of them */
export function recordLines({ career, button, go }, EVENTS) {
  const s = career.state,
    books = book.MODELS.filter(m => book.complete(s, m)).length;
  return mk(
    'div',
    { className: 'dw-records' },
    button(['Car book ', jp('愛車手帳'), mk('small', { textContent: `${books} of ${book.MODELS.length} complete` })], () => go('book'), {
      'data-k': 'book',
    }),
    dawn.open(s) ? mk('p', { textContent: `Dawn times: ${dawn.count(s, EVENTS)} of ${EVENTS.length}` }) : null,
    dawn.open(s) && dawn.all(s, EVENTS) ? mk('p', { className: 'dw-title', textContent: 'Title: ' + dawn.TITLE }) : null,
    book.all(s) ? mk('p', { className: 'dw-title', textContent: 'Title: ' + book.TITLE }) : null,
  );
}

/** The car book page. cars: CAR_STATS */
export function bookScreen({ career, button, panel, attempt, say }, cars) {
  const s = career.state;
  return panel('wide', 'Car book', '愛車手帳', [
    mk('p', {
      className: 'cm-note',
      textContent: 'Four goals for each car. A found car counts as its model. All four earn a brass plate frame.',
    }),
    mk('p', {
      className: 'cm-note',
      textContent: 'The fifth line is from Tsukimi Pass, and nothing waits for it.',
    }),
    mk(
      'div',
      { className: 'dw-book' },
      ...[...book.MODELS, ...LOT_IDS].map(m => {
        const done = book.complete(s, m),
          on = book.framed(s, m),
          mine = career.owns(m) || career.owns('find-' + m),
          sold = !mine && (gone(s, m) || gone(s, 'find-' + m));
        return button(
          [
            mk('span', { className: 'dw-name' }, mk('strong', { textContent: cars[m].name }), done ? seal() : null),
            mk('small', { lang: 'ja', textContent: cars[m].jp }),
            goalList([...book.goals(s, m), book.extra(s, m)]),
            mk('em', {
              textContent: done
                ? `Plate frame: ${on ? 'on' : 'off'}${sold ? ', sold' : ''}`
                : mine
                  ? ''
                  : sold
                    ? 'Sold'
                    : 'Not in your garage',
            }),
          ],
          () => {
            if (book.toggle(s, m)) return attempt({ ok: true }, `Plate frame ${on ? 'off' : 'on'}`);
            const left = book.goals(s, m).filter(q => !q.done).length;
            say(`${cars[m].name}: ${left} to go`);
          },
          { 'data-k': 'book-' + m, class: 'dw-car' + (done ? ' done' : ''), 'aria-pressed': done ? String(on) : null },
        );
      }),
    ),
  ]);
}

/** The one note on the road after the ending. It waits while any other small card is up, and stays until read once */
export function createDawnNote(camp) {
  const SECS = 12;
  let el = null,
    left = SECS;
  const done = () => {
    camp.career.state.dawnTold = 1;
    el.hidden = true;
    camp.save();
  };
  const other = () => [...document.querySelectorAll('#rumour, #tip, .notice')].some(x => x !== el && !x.hidden);
  return {
    step(dt) {
      const s = camp.career.state;
      if (s.dawnTold || !dawn.open(s)) return void (el && (el.hidden = true));
      const free = camp.idle && !camp.finds.busy && !other();
      if (!free) return void (el && (el.hidden = true));
      if (!el) {
        el = mk(
          'button',
          { type: 'button', id: 'dawn-note', className: 'notice', hidden: true },
          mk('b', {}, 'Dawn times are open ', jp('暁の部')),
          mk('p', { textContent: 'Every event now has a target above gold. It is on the event card.' }),
        );
        el.onclick = () => {
          el.blur();
          done();
        };
        camp.E.stage.append(el);
      }
      el.hidden = false;
      if ((left -= dt) <= 0) done();
    },
    close() {
      if (el) el.hidden = true;
    },
  };
}
