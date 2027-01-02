// House mode's screens: the building with its floors and nights, the records, the lights, and how a night ended.
// Rules: js/club.js, js/clubnights.js. The night itself: js/gig.js. Pictures: js/clubrooms.js, js/sleeves.js. Styles: club.css.
import { NEED } from './club.js';
import { CLUB_STATIONS } from './club-ui.js';
import * as N from './clubnights.js';
import * as R from './clubrooms.js';
import { nameOf } from './keys.js';
import Music from './music.js';
import { jacket } from './sleeves.js';
import { NAME as HALL_NAME } from './warehouse.js';

const { FLOORS, NIGHTS, TINTS, SHOWS, LIKES, MAX_STARS } = N,
  TRIP = [
    ['full', 'Full', 'Colours run, the edges fold and lasers open over the road. The middle stays clear.'],
    ['soft', 'Soft', 'Slow colours and trails. Nothing bends.'],
    ['off', 'Off', 'Nitro is only fast.'],
  ],
  TABS = [
    ['floors', 'Floors', 'フロア'],
    ['records', 'Records', 'レコード'],
    ['lights', 'Lights', '照明'],
  ],
  stationOf = id => CLUB_STATIONS.find(s => s.id === id),
  floorAt = title => FLOORS.find(f => stationOf(f.station)?.songs.includes(title)),
  clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`,
  many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`,
  HOME = '#5fc8ff';
/** What is open: kept while the screen stays up */
const at = { tab: 'floors', floor: 'deep', song: null };

/** The house record that plays now, or null */
const playing = () => {
  const P = Music.P,
    t = P?.on && !P.quiet ? Music.TRACKS[P.track] : null;
  return t && floorAt(t.title) ? t.title : null;
};
const starRow = (h, n, cls = '') =>
  h(
    'span',
    { class: 'cb-stars ' + cls, role: 'img', 'aria-label': `${n} of 3 stars` },
    [0, 1, 2].map(i => h('i', { class: i < n ? 'on' : '' })),
  );
/** A strip of pictures that club.css moves. n: how many */
const reel = (h, strip, n, cls = '') => {
  strip.className = 'cb-strip n' + n;
  return h('span', { class: 'cb-reel ' + cls, 'aria-hidden': 'true' }, strip);
};
/** What a night brings the first time it is won, in words: [kind, name, colours] */
function gives(n) {
  const f = N.floorOf(n.floor),
    up = FLOORS[FLOORS.indexOf(f) + 1],
    tint = TINTS.find(t => t.from === n.id),
    show = SHOWS.find(t => t.from === n.id);
  return [
    ['Record', n.song],
    tint && ['Colours', tint.name, tint.c],
    show && ['Light show', show.name],
    n.no === 0 && !['deep', 'rave'].includes(f.station) && ['Station', f.name],
    n.no === 2 && up && ['Floor', up.level],
  ].filter(Boolean);
}
const dots = (h, c) =>
  h(
    'span',
    { class: 'cb-dots', 'aria-hidden': 'true' },
    c.map(x => h('i', { style: 'background:' + x })),
  );

/** act.tune(id, title): put on a house station (with one of its records); true: the last one, false: back to the one before */
export function clubScreen(o) {
  const { h, panel, button, sound, say, pop, render, focusNext, club, tune, listening, state, gig, night, floor } = o,
    now = club.now,
    jp = (text, cls) => h('small', { lang: 'ja', class: cls, text }),
    key = nameOf('tint');
  if (!now.open) return lockedScreen(o);
  const next = N.nextNight(state);
  if (!document.querySelector('.cb-room')) Object.assign(at, { tab: 'floors', floor: (next || NIGHTS.at(-1)).floor }); // opened afresh
  const won = N.stars(state),
    shut = gig?.why?.() || '';

  const turnOn = value => {
    if (!club.set('on', value)) return false;
    tune(value);
    return true;
  };
  const change = (what, value, k, words) => () => {
    if (!now.on && what !== 'trip') turnOn(true); // to choose a colour is to want it
    if (!club.set(what, value)) return sound('deny');
    focusNext(k);
    sound('ok');
    say(words);
    render();
  };

  // ------------------------------------------------------------ floors
  const play = n => () => {
    const why = night(n.id);
    if (why) (sound('deny'), pop(why, 'warn'));
  };
  /** A night as a flyer. The whole of it is the button */
  const flyer = n => {
    const f = N.floorOf(n.floor),
      got = N.starsOf(state, n.id),
      open = N.nightOpen(state, n.id),
      before = NIGHTS[NIGHTS.findIndex(x => x.id === n.id) - 1],
      why = !open ? `Win ${before.name}, ${N.floorOf(before.floor).level}, first` : shut,
      first = next ? next.id === n.id : n.id === f.nights[0].id;
    return button(
      [
        h('span', { class: 'cb-print' }, R.copy(R.flyer(n)), h('b', { lang: 'ja', text: n.jp })),
        h('span', { class: 'cb-name' }, h('b', { text: n.name }), starRow(h, got)),
        h(
          'span',
          { class: 'cb-song' },
          got ? R.cover(n.song) : jacket(document.createElement('canvas'), f.colour),
          h('span', {}, h('b', { text: n.song }), h('small', { text: `${clock(n.secs)} on the floor` })),
        ),
        h('small', { class: 'cb-want', text: `People: ${n.need.join(', ')}` }),
        h(
          'span',
          { class: 'cb-gives' },
          gives(n)
            .slice(1)
            .map(([kind, name, c]) => h('small', { class: got ? 'had' : '' }, c ? dots(h, c) : null, `${kind}: ${name}`)),
        ),
        h('span', { class: 'cb-go', text: !open ? 'Shut' : shut ? 'Not now' : !got ? 'Play' : got < 3 ? 'Play again' : 'Encore' }),
      ],
      play(n),
      {
        class: 'cb-flyer' + (got ? ' won' : '') + (first && open ? ' next' : ''),
        'data-k': 'cb-night-' + n.id,
        'data-first': first && at.tab === 'floors',
        'aria-label': `${n.name}. ${n.song}, ${clock(n.secs)}. ${got ? `Best: ${many(got, 'star')}` : open ? 'Not won yet' : why}`,
        ...(why ? { 'aria-disabled': 'true', why } : {}),
      },
    );
  };
  const floorPage = f => {
    const open = N.floorOpen(state, f.id),
      s = stationOf(f.station),
      air = ['deep', 'rave'].includes(f.station) || f.nights.some(n => N.starsOf(state, n.id)),
      on = listening() === f.station,
      below = FLOORS[FLOORS.indexOf(f) - 1],
      like = LIKES[f.like],
      why = `Win ${f.nights[0].name} to put this station on the dial`;
    return h(
      'div',
      { class: 'cb-floor', style: `--c:${f.colour}` },
      button(
        [
          open ? reel(h, R.room(f.id, true), 4) : h('span', { class: 'cb-reel', 'aria-hidden': 'true' }, still(R.shuttered(f.id, true))),
          h('span', { class: 'cb-level', text: f.level }),
          h('span', { class: 'cb-title' }, h('b', { text: f.name }), jp(f.jp)),
          h(
            'span',
            { class: 'cb-air' + (on ? ' on' : '') },
            air ? (on ? `On air, ${s.freq} MHz` : `Listen, ${s.freq} MHz`) : 'Not on the dial yet',
          ),
        ],
        () => {
          tune(f.station);
          focusNext('cb-' + f.station);
          sound('ok');
          say(f.name + ' is on');
          render();
        },
        {
          class: 'cb-stage' + (open ? '' : ' shut'),
          'data-k': 'cb-' + f.station,
          'aria-pressed': String(on),
          'aria-label': `${f.name}, ${f.level}. ${air ? `Put on its station, ${s.freq} MHz` : why}`,
          ...(air ? {} : { 'aria-disabled': 'true', why }),
        },
      ),
      h(
        'div',
        { class: 'cb-host' },
        h('span', { class: 'cb-dj' + (open ? '' : ' shut') }, still(R.dj(f))),
        h(
          'p',
          {},
          h('b', { text: f.dj }),
          h('span', { text: open ? f.says : `The lift does not stop here yet. Win ${below.nights[2].name}, ${below.level}.` }),
        ),
        h('p', { class: 'cb-like' }, h('b', { text: 'Likes: ' + like.name.toLowerCase() }), h('span', { text: like.tip })),
        f.name === HALL_NAME ? lesson({ button, sound, floor }) : null,
      ),
      h('div', { class: 'cb-flyers' }, NIGHTS.filter(n => n.floor === f.id).map(flyer)),
    );
  };
  const floors = () => {
    const list = [...FLOORS].reverse();
    let page = floorPage(N.floorOf(at.floor));
    const turn = id => {
      if (at.floor === id) return;
      at.floor = id;
      const to = floorPage(N.floorOf(id)),
        root = page.closest('.cb-room');
      page.replaceWith(to);
      page = to;
      root?.style.setProperty('--c', N.floorOf(id).colour);
      for (const b of house.querySelectorAll('.cb-win')) b.setAttribute('aria-pressed', String(b.dataset.k === 'cb-floor-' + id));
      house.style.setProperty(
        '--at',
        list.findIndex(f => f.id === id),
      );
    };
    const house = h(
      'div',
      { class: 'cb-house', style: `--at:${list.findIndex(f => f.id === at.floor)}` },
      h('span', { class: 'cb-out', 'aria-hidden': 'true' }, still(R.outside())),
      h(
        'div',
        { class: 'cb-wins', role: 'group', 'aria-label': 'Floors' },
        list.map(f => {
          const open = N.floorOpen(state, f.id),
            n = f.nights.reduce((a, x) => a + N.starsOf(state, x.id), 0);
          return button(
            [
              open ? reel(h, R.room(f.id), 4) : h('span', { class: 'cb-reel', 'aria-hidden': 'true' }, still(R.shuttered(f.id))),
              h('span', { class: 'cb-level', text: f.level }),
              h('span', { class: 'cb-tag' }, h('b', { text: f.name }), h('small', { text: open ? `${n} of 9` : 'Shut' })),
            ],
            e => {
              turn(f.id);
              e.currentTarget.focus({ preventScroll: true });
              sound('ok');
              say(`${f.name}. ${open ? f.says : 'Shut'}`);
              if (house.offsetWidth < 120) page.scrollIntoView({ block: 'start' });
            },
            {
              class: 'cb-win' + (open ? '' : ' shut'),
              style: `--c:${f.colour}`,
              'data-k': 'cb-floor-' + f.id,
              'aria-pressed': String(f.id === at.floor),
              'aria-label': `${f.level}, ${f.name}. ${open ? `${n} of 9 stars` : 'Shut'}`,
              // up and down the lift turns the page; coming from elsewhere leads back to the chosen floor
              onfocus: e => {
                const from = e.relatedTarget;
                if (from?.closest('.cb-wins') || at.floor === f.id) return turn(f.id);
                house.querySelector(`[data-k="cb-floor-${at.floor}"]`).focus({ preventScroll: true });
              },
            },
          );
        }),
      ),
      h('span', { class: 'cb-street', 'aria-hidden': 'true' }),
      h('span', { class: 'cb-shaft', 'aria-hidden': 'true' }, h('i')),
    );
    return h('div', { class: 'cb-floors' }, house, page);
  };

  // ------------------------------------------------------------ records
  const records = () => {
    const title = playing() || at.song,
      f = title && floorAt(title),
      s = f && stationOf(f.station),
      n = title && N.nightOfSong(title),
      track = Music.TRACKS.find(t => t.title === title),
      have = FLOORS.flatMap(x => stationOf(x.station).songs).filter(t => N.hasSong(state, t)).length;
    return h(
      'div',
      { class: 'cb-records' },
      h(
        'div',
        { class: 'cb-player', style: f ? `--c:${f.colour}` : null },
        h(
          'div',
          { class: 'cb-deck' + (playing() ? ' on' : ''), 'aria-hidden': 'true' },
          still(R.deck()),
          title ? h('span', { class: 'cb-disc' }, still(R.copy(R.record(title)))) : null,
          h('span', { class: 'cb-arm' + (title ? ' down' : '') }, still(R.arm())),
        ),
        h(
          'p',
          { class: 'cb-now' },
          h('small', { text: title ? (playing() ? 'On now' : 'On the turntable') : 'The turntable is empty' }),
          h('b', { text: title || 'Pick a record' }),
          track?.jp ? jp(track.jp) : null,
        ),
        h('p', {
          class: 'cb-note',
          text: f
            ? `${f.name}, ${s.freq} MHz. ${n ? `Won at ${n.name}, ${f.level}.` : 'It came with the key to the door.'}`
            : 'Press a sleeve to put it on.',
        }),
        h('p', { class: 'cb-note' }, h('b', { text: `${have} of 24` }), ' records in the crate'),
      ),
      h(
        'div',
        { class: 'cb-crate' },
        FLOORS.map(x => {
          const st = stationOf(x.station);
          return h(
            'section',
            { class: 'cb-slot' + (st.songs.length > 3 ? ' wide' : ''), style: `--c:${x.colour}`, 'aria-label': st.name },
            h('h3', {}, h('b', { text: st.name }), h('small', { text: `${x.level}, ${st.freq} MHz` })),
            h(
              'div',
              { class: 'cb-sleeves' },
              st.songs.map((t, i) => {
                const mine = N.hasSong(state, t),
                  from = N.nightOfSong(t),
                  on = title === t,
                  k = `cb-song-${x.station}-${i}`,
                  how = from && `Win ${from.name}, ${x.level}`;
                return button(
                  [
                    mine ? R.cover(t) : jacket(document.createElement('canvas'), x.colour),
                    h('span', { class: 'cb-cap' }, mine ? t : from.name),
                  ],
                  () => {
                    at.song = t;
                    tune(x.station, t);
                    focusNext(k);
                    sound('ok');
                    say(t + ' is on');
                    render();
                  },
                  {
                    class: 'cb-sleeve',
                    'data-k': k,
                    title: mine ? t : how,
                    'aria-pressed': String(on),
                    'aria-label': mine ? `${t}, ${st.name}` : `A record you do not have. ${how}`,
                    ...(mine ? {} : { 'aria-disabled': 'true', why: how }),
                  },
                );
              }),
            ),
          );
        }),
      ),
    );
  };

  // ------------------------------------------------------------ lights
  const lights = () => {
    const tint = TINTS.find(t => t.id === now.tint),
      sh = SHOWS.find(t => t.id === now.show),
      ready = now.trip !== 'off';
    const card = (x, kind, has, pic) => {
      const on = now.on && now[kind] === x.id,
        how = N.howTo(x),
        k = `cb-${kind}-${x.id}`;
      return button(
        [
          pic,
          h('span', { class: 'cb-cname' }, h('b', { text: x.name }), has ? jp(x.jp) : h('small', { text: how })),
          x.c ? dots(h, x.c) : null,
        ],
        change(kind, x.id, k, `${kind === 'tint' ? 'Colours' : 'Light show'}: ${x.name}`),
        {
          class: 'cb-card' + (has ? '' : ' shut'),
          style: `--c:${x.c ? x.c[1] : '#c8ff4a'}`,
          'data-k': k,
          'aria-pressed': String(on),
          'aria-label': `${x.name}. ${has ? x.line : how}`,
          ...(has ? {} : { 'aria-disabled': 'true', why: how }),
        },
      );
    };
    return h(
      'div',
      { class: 'cb-lights' },
      h(
        'div',
        { class: 'cb-desk' },
        h(
          'div',
          { class: 'cb-view' },
          ready
            ? later(h, () => reel(h, R.copy(R.show(now.show, now.tint)), 8, 'go'))
            : h('span', { class: 'cb-reel' }, still(R.copy(R.street(now.tint)))),
        ),
        h(
          'p',
          { class: 'cb-now' },
          h('small', { text: now.on ? 'On the road now' : 'When house mode is on' }),
          h('b', { text: tint.name }),
          h('span', { text: tint.line }),
        ),
        h(
          'p',
          { class: 'cb-now' },
          h('small', { text: 'While nitro burns' }),
          h('b', { text: ready ? sh.name : 'Nothing' }),
          h('span', { text: ready ? sh.line : 'The light show is off.' }),
        ),
        h('p', { class: 'cb-key' }, h('kbd', { text: key }), 'Tap for the next colour, hold for the next light show'),
        h('h3', { text: 'How strong' }),
        h(
          'div',
          { class: 'cb-trip', role: 'group', 'aria-label': 'How strong nitro is' },
          TRIP.map(([id, name]) =>
            button(name, change('trip', id, 'cb-trip-' + id, `Nitro effects: ${name.toLowerCase()}`), {
              'data-k': 'cb-trip-' + id,
              'aria-pressed': String(now.trip === id),
            }),
          ),
        ),
        h('p', { class: 'cb-note', text: TRIP.find(t => t[0] === now.trip)[2] }),
        h('p', {
          class: 'cb-note',
          text: 'Moving colours and patterns can trouble people who are sensitive to light. Choose soft or off if that is you.',
        }),
      ),
      h(
        'div',
        { class: 'cb-racks' },
        h('h3', {}, h('b', { text: 'Colours' }), jp('色')),
        h(
          'div',
          { class: 'cb-cards' },
          TINTS.map(t => card(t, 'tint', N.hasTint(state, t.id), h('span', { class: 'cb-pic' }, still(R.copy(R.street(t.id)))))),
        ),
        h('h3', {}, h('b', { text: 'Light shows' }), jp('光のショー')),
        h(
          'div',
          { class: 'cb-cards' },
          SHOWS.map(s => {
            const has = N.hasShow(state, s.id);
            return card(
              s,
              'show',
              has,
              h(
                'span',
                { class: 'cb-pic' },
                later(h, () => (has ? reel(h, R.show(s.id), 8) : h('span', { class: 'cb-reel' }, still(R.show(s.id, 'vivid', true))))),
              ),
            );
          }),
        ),
      ),
    );
  };

  // ------------------------------------------------------------ the frame round all three
  const prize = TINTS.filter(t => t.stars > won).sort((a, b) => a.stars - b.stars)[0],
    tab = at.tab;
  const meter = h(
    'div',
    { class: 'cb-meter' },
    h('p', {}, h('i', { class: 'cb-star on' }), h('b', { text: won }), ` of ${MAX_STARS} stars`),
    h(
      'span',
      {
        class: 'cb-bar',
        role: 'progressbar',
        'aria-label': 'Stars',
        'aria-valuemin': 0,
        'aria-valuemax': MAX_STARS,
        'aria-valuenow': won,
      },
      h('i', { style: `width:${(won / MAX_STARS) * 100}%` }),
      TINTS.filter(t => t.stars).map(t =>
        h('u', { class: won >= t.stars ? 'on' : '', style: `left:${(t.stars / MAX_STARS) * 100}%;--c:${t.c[1]}` }),
      ),
    ),
    h('small', {}, prize ? [dots(h, prize.c), `${prize.name} at ${prize.stars}`] : 'Every star in the house'),
  );
  const song = playing() || at.song,
    colour = tab === 'floors' ? N.floorOf(at.floor).colour : tab === 'records' ? (song ? floorAt(song).colour : HOME) : tintOf(now);
  return coloured(
    colour,
    panel(
      'full cb-room' + (now.on ? ' lit' : ''),
      'House mode',
      'ハウスモード',
      [
        h(
          'div',
          { class: 'cb-top' },
          h(
            'div',
            { class: 'cb-tabs', role: 'tablist' },
            TABS.map(([id, name, j]) =>
              button(
                [h('b', { text: name }), jp(j)],
                () => (((at.tab = id), focusNext('cb-tab-' + id), sound('ok'), render()), undefined),
                {
                  class: 'cb-tab',
                  role: 'tab',
                  'data-k': 'cb-tab-' + id,
                  'aria-selected': String(tab === id),
                  'data-first': tab === id && tab !== 'floors',
                },
              ),
            ),
          ),
          meter,
        ),
        { floors, records, lights }[tab](),
      ],
      [
        h('p', {
          class: 'cb-told',
          text: gig?.on
            ? `${gig.now.night.name} is playing. The floor waits while you are in here.`
            : shut || (now.on ? 'On. Races and menus play house too.' : 'Off. The city looks and sounds as always.'),
        }),
        gig?.on
          ? button('Leave the night', () => (gig.leave('You left before the end'), sound('back'), render()), { 'data-k': 'cb-leave' })
          : null,
        button(
          now.on ? 'Switch it off' : 'Switch it on',
          () => {
            const on = !now.on;
            if (!turnOn(on)) return sound('deny');
            focusNext('cb-on');
            sound(on ? 'unlock' : 'ok');
            say(on ? 'House mode on' : 'House mode off');
            render();
          },
          { class: now.on ? 'cb-off' : 'cm-primary', 'data-k': 'cb-on' },
        ),
      ],
      { money: false },
    ),
  );
}
const coloured = (c, el) => (el.style.setProperty('--c', c), el),
  /** The middle of the three colours, light enough to read */
  tintOf = now => `color-mix(in srgb, ${TINTS.find(t => t.id === now.tint).c[1]} 65%, #ffffff)`;
/** A picture that does not move, without the class a strip may have left on it */
function still(c) {
  c.className = '';
  return c;
}
/** Pictures that take a moment to paint come one after the other, when the page is up */
const queue = [];
function later(h, fn) {
  const box = h('span', { class: 'cb-reel' });
  queue.push(() => box.isConnected && box.replaceWith(fn()));
  if (queue.length === 1) setTimeout(work, 30);
  return box;
}
function work() {
  queue.shift()?.();
  if (queue.length) setTimeout(work, 0);
}

/** Before the tenth medal: the door, a bulb over it for each medal */
/** To the skill floor of Warehouse 88, which is open to everybody */
const lesson = ({ button, sound, floor }, cls) =>
  floor && button('Skill moves', () => (sound('ok'), floor()), { class: 'cb-teach ' + (cls || ''), 'data-k': 'cb-teach' });

function lockedScreen({ h, panel, button, club, sound, floor }) {
  const n = Math.min(club.medals, NEED),
    left = `${NEED - n} more ${NEED - n === 1 ? 'medal' : 'medals'} to go`;
  return panel(
    'full cb-room cb-locked',
    'House mode',
    'ハウスモード',
    [
      h(
        'div',
        { class: 'cb-door' },
        h('span', { class: 'cb-reel', 'aria-hidden': 'true' }, still(R.door(n))),
        h(
          'div',
          { class: 'cb-knock' },
          h('p', {
            class: 'cb-say',
            text: 'Two floors under the street there is a door with no sign. They let you in when they know your name.',
          }),
          h('p', { class: 'cb-need' }, h('b', { text: `${n} of ${NEED}` }), ` medals. Win one in ${NEED} different events.`),
          h(
            'span',
            {
              class: 'cb-pips',
              role: 'progressbar',
              'aria-label': 'Medals',
              'aria-valuemin': 0,
              'aria-valuemax': NEED,
              'aria-valuenow': n,
            },
            Array.from({ length: NEED }, (_, i) => h('i', { class: i < n ? 'on' : '' })),
          ),
        ),
      ),
      h(
        'ul',
        { class: 'cb-behind' },
        [
          [FLOORS.length, 'floors', 'フロア'],
          [NIGHTS.length, 'nights', '夜'],
          [CLUB_STATIONS.flatMap(s => s.songs).length, 'records', 'レコード'],
          [TINTS.length, 'colours', '色'],
          [SHOWS.length, 'light shows', '光のショー'],
        ].map(([x, name, j], i) =>
          h(
            'li',
            { style: `--c:${FLOORS[i].colour}` },
            h('b', { text: x }),
            h('span', { text: name }),
            h('small', { lang: 'ja', text: j }),
          ),
        ),
      ),
    ],
    [
      h('p', { class: 'cb-told', text: left }),
      lesson({ button, sound, floor }),
      button('Switch it on', () => {}, { class: 'cm-primary', 'data-k': 'cb-on', 'data-first': true, 'aria-disabled': 'true', why: left }),
    ],
    { money: false },
  );
}

/** How a night ended. gig.result: js/gig.js */
export function clubResult(o) {
  const { h, panel, button, gig, act, night, sound, pop, club, state } = o,
    r = gig?.result;
  if (!r)
    return clubScreen({ ...o, tune: o.tune || ((...a) => act('clubTune', ...a)), listening: o.listening || (() => act('listening')) });
  const { night: n, floor: f, people, stars, got } = r,
    best = Math.max(r.best, stars),
    short = n.need[stars],
    next = r.next && r.next.id !== n.id && stars ? r.next : null,
    record = got.some(g => g.kind === 'song'),
    start = id => () => {
      const why = night(id);
      if (why) (sound('deny'), pop(why, 'warn'));
    };
  const WORD = { station: 'New station', tint: 'New colours', show: 'New light show', floor: 'The lift goes to' };
  const prize = (g, i) => {
    const t = (g.kind === 'tint' ? TINTS : g.kind === 'show' ? SHOWS : []).find(x => x.id === g.id),
      pic =
        g.kind === 'tint'
          ? still(R.copy(R.street(g.id)))
          : g.kind === 'show'
            ? still(R.copy(R.show(g.id, 'vivid', true)))
            : g.kind === 'floor'
              ? cut(R.room(g.id))
              : cut(R.room(f.id));
    return h(
      'li',
      { class: 'cb-won', style: `--i:${i};--c:${t?.c?.[1] || N.floorOf(g.id)?.colour || f.colour}` },
      h('span', { class: 'cb-pic', 'aria-hidden': 'true' }, pic),
      h('span', {}, h('small', { text: WORD[g.kind] }), h('b', { text: g.name })),
    );
  };
  return coloured(
    f.colour,
    panel(
      'full cb-room cb-end lit',
      stars ? n.name : 'The floor emptied',
      stars ? n.jp : '静かな夜',
      [
        h(
          'div',
          { class: 'cb-stage', style: `--c:${f.colour}` },
          reel(h, R.room(f.id, true), 4),
          h('span', { class: 'cb-level', text: f.level }),
          h('span', { class: 'cb-title' }, h('b', { text: f.name }), h('small', { lang: 'ja', text: f.jp })),
        ),
        h(
          'div',
          { class: 'cb-sum' },
          h(
            'div',
            { class: 'cb-disc-out' + (record || best ? '' : ' none') },
            h('span', { class: 'cb-disc', 'aria-hidden': 'true' }, still(R.copy(R.record(best ? n.song : '')))),
            best ? R.cover(n.song) : jacket(document.createElement('canvas'), f.colour),
          ),
          h(
            'div',
            { class: 'cb-count' },
            h('p', { class: 'cb-people' }, h('b', { text: people }), ` ${people === 1 ? 'person' : 'people'} on the floor`),
            starRow(h, stars, 'big'),
            h('p', {
              class: 'cb-note',
              text: short
                ? `${short - people} more for ${stars ? 'the next star' : 'the first star'}.`
                : 'All three. Nobody wants to go home.',
            }),
            h('p', {
              class: 'cb-note',
              text: `Best here: ${best ? many(best, 'star') : 'none yet'}. ${N.stars(state)} of ${MAX_STARS} in the whole house.`,
            }),
            best
              ? h(
                  'p',
                  { class: 'cb-now' },
                  h('small', { text: record ? 'New record in your crate' : 'The record' }),
                  h('b', { text: n.song }),
                )
              : h('p', { class: 'cb-note' }, h('b', { text: `${f.dj}: ` }), LIKES[f.like].tip),
          ),
          got.some(g => g.kind !== 'song') ? h('ul', { class: 'cb-prizes' }, got.filter(g => g.kind !== 'song').map(prize)) : null,
        ),
      ],
      [
        next ? button(`Next: ${next.name}`, start(next.id), { class: 'cm-primary', 'data-first': true, 'data-k': 'cb-next' }) : null,
        button('Play it again', start(n.id), { class: next ? '' : 'cm-primary', 'data-first': !next, 'data-k': 'cb-again' }),
        button('House mode', () => o.go('club'), { 'data-k': 'cb-club' }),
        button('Back to the road', () => o.road(), { 'data-k': 'cb-road' }),
      ],
      { back: false, money: false },
    ),
  );
}
/** The first picture of a strip */
function cut(strip) {
  const c = document.createElement('canvas');
  c.width = strip.width;
  c.height = strip.height / 4;
  c.getContext('2d').drawImage(strip, 0, 0);
  return c;
}
/** The line on House mode's sign in the pause menu */
export const clubLine = (club, state) =>
  club.now.open ? `${N.stars(state)} of ${MAX_STARS} stars` : `${Math.min(club.medals, NEED)} of ${NEED} medals`;
