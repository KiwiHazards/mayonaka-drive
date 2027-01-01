// House mode's screens: the building with its floors and nights, the records, the lights, and how a night ended.
// Rules: js/club.js, js/clubnights.js. The night itself: js/gig.js. Styles: club.css.
import { NEED } from './club.js';
import { CLUB_STATIONS } from './club-ui.js';

const TRIP = [
  ['full', 'Full', 'Colours run, the edges fold and lasers open over the road. The middle stays clear.'],
  ['soft', 'Soft', 'Slow colours and trails. Nothing bends.'],
  ['off', 'Off', 'Nitro is only fast.'],
];
/** act.tune(id or null): put on a house station, or go back to the one before */
export function clubScreen({ h, panel, button, sound, say, pop, render, focusNext, club, tune, listening }) {
  const now = club.now,
    n = Math.min(club.medals, NEED),
    locked = !now.open,
    off = why => (locked || !now.on ? { 'aria-disabled': 'true', why: locked ? why : 'Switch house mode on first' } : {}),
    left = `${NEED - n} more ${NEED - n === 1 ? 'medal' : 'medals'} to go`;
  const change = (key, value, k, words) => () => {
    if (!club.set(key, value)) return (sound('deny'), pop(left, 'warn'));
    if (key === 'on') tune(value);
    focusNext(k);
    sound(key === 'on' && value ? 'unlock' : 'ok');
    say(words);
    render();
  };
  return panel(
    'full',
    'House mode',
    'ハウスモード',
    [
      h(
        'div',
        { class: 'cb-head' + (now.on ? ' on' : '') },
        h(
          'div',
          { class: 'cb-tiles', 'aria-hidden': 'true' },
          Array.from({ length: 15 }, () => h('i')),
        ),
        h(
          'div',
          {},
          h('p', {
            class: 'cb-say',
            text: locked
              ? 'Two floors under the street there is a door with no sign. They let you in when they know your name.'
              : 'Two house stations on the dial, colours turned up, and nitro that goes to your head.',
          }),
          locked
            ? h(
                'p',
                { class: 'cb-need' },
                h('b', { text: `${n} of ${NEED}` }),
                ` medals. Win one in ${NEED} different events.`,
                h(
                  'span',
                  {
                    class: 'cb-bar',
                    role: 'progressbar',
                    'aria-label': 'Medals',
                    'aria-valuemin': 0,
                    'aria-valuemax': NEED,
                    'aria-valuenow': n,
                  },
                  h('i', { style: `width:${(n / NEED) * 100}%` }),
                ),
              )
            : null,
        ),
      ),
      h('h3', { class: 'cm-sub', text: 'Stations' }),
      h(
        'div',
        { class: 'cb-stations' },
        CLUB_STATIONS.map(s =>
          button(
            [h('b', {}, s.name, ' ', h('small', { lang: 'ja', text: s.jp })), h('small', { text: `${s.freq} MHz. ${s.line}` })],
            () => {
              tune(s.id);
              focusNext('cb-' + s.id);
              sound('ok');
              say(s.name + ' is on');
              render();
            },
            {
              class: 'cb-station',
              style: `--c:${s.colour}`,
              'data-k': 'cb-' + s.id,
              'aria-pressed': String(listening() === s.id),
              ...(locked ? { 'aria-disabled': 'true', why: left } : {}),
            },
          ),
        ),
      ),
      h('h3', { class: 'cm-sub', text: 'Colours' }),
      h(
        'div',
        { class: 'cb-row', role: 'group', 'aria-label': 'Colours' },
        [
          ['Vivid', false],
          ['As always', true],
        ].map(([name, plain]) =>
          button(name, change('plain', plain, 'cb-plain' + +plain, `Colours: ${name.toLowerCase()}`), {
            'data-k': 'cb-plain' + +plain,
            'aria-pressed': String(now.on && now.vivid !== plain),
            ...off(left),
          }),
        ),
      ),
      h('h3', { class: 'cm-sub', text: 'What nitro does' }),
      h(
        'div',
        { class: 'cb-row', role: 'group', 'aria-label': 'What nitro does' },
        TRIP.map(([id, name]) =>
          button(name, change('trip', id, 'cb-trip-' + id, `Nitro effects: ${name.toLowerCase()}`), {
            'data-k': 'cb-trip-' + id,
            'aria-pressed': String(now.on && now.trip === id),
            ...off(left),
          }),
        ),
      ),
      h('p', { class: 'cm-note', text: TRIP.find(t => t[0] === now.trip)[2] }),
      h('p', {
        class: 'cm-note',
        text: 'Moving colours and patterns can trouble people who are sensitive to light. Choose soft or off if that is you.',
      }),
    ],
    [
      h('p', { class: 'cb-told', text: locked ? left : now.on ? 'On. Races and menus play house too.' : 'Off.' }),
      button(now.on ? 'Switch it off' : 'Switch it on', change('on', !now.on, 'cb-on', now.on ? 'House mode off' : 'House mode on'), {
        class: 'cm-primary',
        'data-k': 'cb-on',
        'data-first': true,
        ...(locked ? { 'aria-disabled': 'true', why: left } : {}),
      }),
    ],
    { money: false },
  );
}

/** How a night ended. gig.result: js/gig.js */
export function clubResult({ h, panel, button, gig, act }) {
  const r = gig.result;
  return panel(
    'full',
    'House mode',
    'ハウスモード',
    [h('p', { text: r ? `${r.night.name}: ${r.people} people, ${r.stars} stars` : '' })],
    [button('Back to the road', () => act('resume'), { class: 'cm-primary', 'data-first': true, 'data-k': 'cb-road' })],
  );
}
