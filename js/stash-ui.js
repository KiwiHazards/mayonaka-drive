// What the hidden parts show: the card with a tip or a find, their rows on the Rumours page, and the back room where they are fitted.
// Styles: finds.css.
import { HOT, PART, ROOM, JOBS, found, loud } from './stash.js';
import { nearest, plan } from './net.js';

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
};
const jp = t => mk('small', { lang: 'ja', textContent: t });

export function createTip(stage) {
  const el = mk('button', { type: 'button', id: 'tip', hidden: true });
  let left = 0;
  const close = () => {
      left = 0;
      el.hidden = true;
    },
    show = (secs, ...kids) => {
      left = secs;
      el.replaceChildren(...kids);
      el.hidden = false;
    };
  el.onclick = () => {
    el.blur();
    close();
  };
  stage.append(el);
  return {
    heard(list) {
      const h = list[0];
      show(
        12,
        mk('b', {}, 'A word from the bar ', jp('内緒の話')),
        ...h.tip.map(t => mk('p', { textContent: t })),
        mk('small', {
          textContent:
            list.length > 1
              ? `And ${list.length - 1} more, under Rumours. Red circles on your map.`
              : 'Look for a red lantern in the red circle on your map.',
        }),
      );
    },
    found(h) {
      show(
        9,
        mk('b', {}, h.name + ' ', jp(h.jp)),
        mk('p', { textContent: h.does }),
        mk('small', { textContent: 'Fit it in the garage, under Back room.' }),
      );
    },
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

/** Tips heard, for the Rumours page: those still to be found first */
export function tipRows({ career, button, sound, gps, pop }) {
  const s = career.state;
  return HOT.filter(h => s.stash && Object.hasOwn(s.stash, h.id))
    .sort((a, b) => found(s, a.id) - found(s, b.id))
    .map(h =>
      mk(
        'article',
        { className: 'bf-rumour hot' },
        mk(
          'div',
          {},
          mk('h3', {}, found(s, h.id) ? h.name : 'A hidden part', ' ', jp(found(s, h.id) ? h.jp : '裏部品')),
          ...h.tip.map(t => mk('p', { textContent: t })),
          mk('small', { textContent: found(s, h.id) ? 'Found. In the back room.' : 'A red lantern, somewhere in the red circle.' }),
        ),
        found(s, h.id)
          ? null
          : button(
              'Set destination',
              () => {
                sound('ok');
                const at = plan(h.place.road, h.place.s, h.place.lat),
                  near = nearest(at.x + h.off[0], at.y + h.off[1]);
                gps.setTarget({ road: near.road, s: near.s, name: 'Hidden part' });
                pop('Destination: the search area');
              },
              { 'data-k': 'go-' + h.id },
            ),
      ),
    );
}

const NOTICE = ['Nobody looks twice', 'Seen from close by', 'Seen from across the street', 'Seen and heard from far off'];
/** The back room: hidden parts on and off a car */
export function backRoom(id, name, { career, button, panel, badge, statBars, attempt }) {
  const s = career.state,
    on = career.mods(id),
    n = loud(on),
    level = career.standing();
  return panel('side', 'Back room', '裏部品', [
    mk('div', { className: 'cm-sub' }, mk('span', { textContent: name }), badge(career.rating(id))),
    statBars(career.bars(id)),
    mk('p', {
      className: n ? 'cm-warn' : 'cm-note',
      textContent: `${on.length} of ${ROOM} fitted. Police: ${NOTICE[Math.min(3, Math.ceil(n / 1.5))].toLowerCase()}.`,
    }),
    mk(
      'div',
      { className: 'hot-list' },
      ...HOT.map(h => {
        const mine = found(s, h.id),
          fit = on.includes(h.id);
        if (!mine)
          return mk(
            'p',
            { className: 'cm-note' },
            level >= h.level ? 'Not found yet. ' : `After ${h.level} ${h.level > 1 ? 'jobs' : 'job'} for the bar. `,
            level >= h.level ? h.tip.join(' ') : '',
          );
        const full = !fit && on.length >= ROOM;
        return button(
          [
            mk(
              'span',
              {},
              mk('b', { textContent: h.name }),
              ' ',
              jp(h.jp),
              mk('em', { textContent: h.does }),
              mk('small', { textContent: h.but }),
            ),
            mk('strong', { textContent: fit ? 'Fitted' : 'Fit' }),
          ],
          () => attempt(career.fitMod(id, h.id, !fit), h.name + (fit ? ' taken off' : ' fitted')),
          {
            'data-k': 'hot-' + h.id,
            'aria-pressed': String(fit),
            'aria-disabled': full ? 'true' : null,
            why: `Room for ${ROOM}. Take one off first`,
          },
        );
      }),
    ),
    mk('p', {
      className: 'cm-note',
      textContent: `Yosame-kai: level ${level} of ${JOBS}. These parts are the garage’s and fit every car, free. Fines are half as high again with any on.`,
    }),
  ]);
}
