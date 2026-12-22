// The campaign's menus and HUD, built in the DOM inside `root`. Styles: campaign.css.
import { createTuner, createSlideGauge } from './tuner.js';
import {
  CAR_STATS,
  CAR_IDS,
  STARTERS,
  PARTS,
  PART_IDS,
  EVENTS,
  TRAPS,
  RIVALS,
  SHOPS,
  CHAPTERS,
  DISTRICTS,
  LOOP_M,
  LOOK_COST,
  eventById,
  eventLength,
} from './career.js';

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
  race: 'M1 0h1v8H1zM2 0h2v2H2zM4 2h2v2H4zM6 0h1v2H6zM2 4h2v1H2z',
  time: 'M2 0h4v1H2zM1 1h1v1H1zM6 1h1v1H6zM0 2h1v4H0zM7 2h1v4H7zM1 6h1v1H1zM6 6h1v1H6zM2 7h4v1H2zM3 2h1v3h3v1H3z',
  drift: 'M2 1h5v1H2zM1 2h1v1H1zM7 2h1v1H7zM6 3h1v1H6zM4 4h2v1H4zM2 5h2v1H2zM1 6h1v1H1zM2 7h5v1H2z',
  tofu: 'M2 1h6v1H2zM1 2h5v1H1zM0 3h6v4H0zM6 2h2v4H6zM6 6h1v1H6z',
  duel: 'M0 0h2v1h1v1h1v1H3v1H2V3H1V2H0zM6 0h2v2H7v1H6v1H5v1H4v1H3V5h1V4h1V3h1V2H5V1h1zM1 5h2v1h1v1H3v1H2V7H0V6h1zM5 5h2v1h1v1H6v1H5V7H4V6h1z',
  garage: 'M5 0h2v1H6v2h2V2v2H7v1H5v1H4v1H3v1H1V7H0V6h1V5h1V4h1V3h1V1h1z',
  dealer: 'M2 2h4v1h1v1h1v3H7v1H6V7H2v1H1V7H0V4h1V3h1zM2 3v1h4V3zM1 5v1h1V5zM6 5v1h1V5z',
  trap: 'M3 0h2v4H3zM3 6h2v2H3zM0 2h1v4H0zM7 2h1v4H7z',
  lock: 'M2 0h4v1h1v3h1v4H0V4h1V1h1zM2 1v3h4V1z',
  done: 'M7 1h1v2H7zM6 3h1v1H6zM5 4h1v1H5zM4 5h1v1H4zM3 6h1v1H3zM2 5h1v1H2zM1 4h1v1H1zM0 3h1v1H0z',
  star: 'M3 0h2v2h3v2H6v2h1v2H5V7H3v1H1V6h1V4H0V2h3z',
  player: 'M3 0h2v2h1v2h1v2h1v2H5V7H3v1H0V6h1V4h1V2h1z',
};
const icon = (name, cls = '') => {
  const v = s('svg', { viewBox: '0 0 8 8', class: 'cm-ico ' + cls, 'aria-hidden': 'true' });
  v.append(s('path', { d: ICON[name] || ICON.star }));
  return v;
};
const TYPE = { race: 'Race', time: 'Time trial', drift: 'Drift', tofu: 'Tofu run', duel: 'Duel' };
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
  h('span', { class: 'cm-badge cm-c' + r.class, title: 'Class and performance index' }, h('b', { text: r.class }), String(r.pi));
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
      ? lists.PAINTS.slice(0, 8)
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
    filter = 'all',
    pick = null,
    sel = {},
    lastFocus = null;
  const top = () => stack[stack.length - 1];
  const car = () => career.state.current;
  const carName = id => CAR_STATS[id].name;
  const preview = (id, look) => {
    previewing = true;
    act('preview', id, look || career.state.cars[id]?.look || { paint: 0, wheels: 0, wing: 0, glow: 0 });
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
    sound('ok');
    stack.push({ screen, arg });
    pick = null;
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
        h('h2', {}, title, jp ? h('small', { lang: 'ja', text: jp }) : null),
        money ? wallet() : null,
      ),
      h('div', { class: 'cm-body' }, body),
      foot ? h('footer', {}, foot) : null,
    );
  }

  // ------------------------------------------------------------ screens
  const SCREENS = {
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
        button(
          'Leave to title',
          () => {
            sound('back');
            close();
            act('toTitle');
          },
          { 'data-k': 'title' },
        ),
        { back: false, money: false },
      );
    },
    hub() {
      const n = career.chapter(),
        ch = CHAPTERS[n - 1],
        mine = EVENTS.filter(e => e.chapter === n),
        done = mine.filter(e => career.state.done[e.id]).length;
      if (car()) preview(car());
      const on = act('racing');
      const item = (label, jp, ico, fn, k) =>
        button([icon(ico), h('span', { text: label }), h('small', { lang: 'ja', text: jp })], fn, { class: 'cm-item', 'data-k': k });
      return panel(
        'side',
        'Midnight loop',
        '真夜中の環',
        [
          h(
            'div',
            { class: 'cm-chapter' },
            h('span', { text: `Chapter ${n}: ${ch.name}` }),
            h('small', { text: `${done} of ${mine.length} events` }),
            car() ? h('small', {}, carName(car()), ' ', badge(career.rating())) : null,
          ),
          h(
            'nav',
            { class: 'cm-menu' },
            on
              ? item(
                  'Restart ' + eventById(on).name,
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
            item('Map', '地図', 'race', () => go('map'), 'map'),
            item('Garage', '車庫', 'garage', () => go('garage'), 'garage'),
            car() ? item('Mechanic', '整備士', 'garage', () => go('setup', car()), 'setup') : null,
            item('Dealer', '販売店', 'dealer', () => go('dealer'), 'dealer'),
            item('Records', '記録', 'time', () => go('records'), 'records'),
            item('Settings', '設定', 'star', () => go('settings'), 'settings'),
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
        ],
      );
    },
    settings() {
      return panel('side', 'Settings', '設定', [
        settingsSlot,
        settingsSlot.childElementCount
          ? null
          : h('p', { class: 'cm-note', text: 'Nothing to set here yet. Sound and camera controls are on the deck below.' }),
      ]);
    },
    map: mapScreen,
    setup: id => tuner.screen(id || car()),
    garage() {
      const ids = CAR_IDS.filter(id => career.owns(id));
      const id = career.owns(sel.garage) ? sel.garage : car();
      sel.garage = id;
      if (id) preview(id);
      return panel(
        'side',
        'Garage',
        '車庫',
        ids.length
          ? ids.map(k =>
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
                    button('Look', () => go('look', k), { 'data-k': 'look' }),
                  ),
                ],
              ),
            )
          : h('p', { class: 'cm-note', text: 'No car yet.' }),
      );
    },
    dealer() {
      const id = (sel.dealer ||= CAR_IDS.find(k => !career.owns(k)) || CAR_IDS[0]);
      preview(id);
      return panel(
        'side',
        'Dealer',
        '販売店',
        CAR_IDS.map(k => {
          const c = CAR_STATS[k],
            own = career.owns(k),
            short = !own && career.state.cash < c.price;
          return row(
            k,
            k === id,
            () => {
              sel.dealer = k;
              render();
            },
            c.name,
            own ? 'In your garage' : yen(c.price),
            badge(career.rating(k)),
            () => [
              h(
                'p',
                {},
                h('span', { lang: 'ja', text: c.jp }),
                ` · ${Math.round(c.kw * 1.341)} hp · ${num(c.kg)} kg · ${c.drive.toUpperCase()} · ${c.top} km/h`,
              ),
              statBars(career.bars(k)),
              own
                ? button(
                    'Open in garage',
                    () => {
                      sel.garage = k;
                      go('garage');
                    },
                    { 'data-k': 'buy' },
                  )
                : button(
                    short ? `${yen(c.price - career.state.cash)} short` : `Buy for ${yen(c.price)}`,
                    () => attempt(career.buyCar(k), c.name + ' bought'),
                    { class: 'cm-primary', 'data-k': 'buy', 'aria-disabled': short ? 'true' : null, why: 'Not enough money' },
                  ),
            ],
          );
        }),
      );
    },
    tune(id) {
      preview(id);
      const open = (sel.part ||= PART_IDS[0]);
      return panel('side', 'Tune', '整備', [
        h('div', { class: 'cm-sub' }, h('span', { text: carName(id) }), badge(career.rating(id))),
        PART_IDS.map(p => {
          const lv = career.level(id, p),
            cost = career.partCost(id, p),
            short = cost != null && career.state.cash < cost;
          const pips = h(
            'span',
            { class: 'cm-pips', role: 'img', 'aria-label': `Level ${lv} of 3` },
            [0, 1, 2].map(i => h('i', { class: i < lv ? 'on' : '' })),
          );
          return row(
            p,
            p === open,
            () => {
              sel.part = p;
              render();
            },
            PARTS[p].name,
            cost == null ? 'Maxed' : yen(cost),
            pips,
            () => {
              const c = career.compare(id, p);
              return [
                h('p', { text: PARTS[p].desc }),
                statBars(c.before, c.after),
                cost == null
                  ? h('p', { class: 'cm-good', text: 'Fully upgraded.' })
                  : h(
                      'div',
                      { class: 'cm-actions' },
                      button(
                        short ? `${yen(cost - career.state.cash)} short` : `Fit level ${lv + 1}: ${yen(cost)}`,
                        () => attempt(career.buyPart(id, p), `${PARTS[p].name} level ${lv + 1} fitted`),
                        { class: 'cm-primary', 'data-k': 'fit', 'aria-disabled': short ? 'true' : null, why: 'Not enough money' },
                      ),
                      h('span', { class: 'cm-pi' }, badge(c.piBefore), ' to ', badge(c.piAfter)),
                    ),
              ];
            },
          );
        }),
      ]);
    },
    look(id) {
      const own = career.state.cars[id];
      preview(id);
      const group = (key, title, jp) =>
        h(
          'fieldset',
          {},
          h('legend', {}, title, ' ', h('small', { lang: 'ja', text: jp })),
          h(
            'div',
            { class: 'cm-swatches' + (key === 'paint' ? ' paint' : '') },
            LOOKS[key].map((name, i) => {
              const next = { ...own.look, [key]: i },
                cost = career.lookCost(id, { [key]: i }),
                on = own.look[key] === i;
              const hex = key === 'paint' ? PAINT[i].hex : key === 'glow' ? GLOW[i].hex : null;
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
                () => {
                  if (!on) attempt(career.setLook(id, { [key]: i }), name + ' applied');
                },
                { 'data-k': key + i, 'aria-pressed': String(on), 'aria-label': `${title}: ${name}${cost ? ', ' + yen(cost) : ''}` },
              );
              const show = () => preview(id, next);
              b.addEventListener('focus', show);
              b.addEventListener('pointerenter', show);
              b.addEventListener('pointerleave', () => preview(id));
              return b;
            }),
          ),
        );
      return panel('side', 'Look', '見た目', [
        h('div', { class: 'cm-sub' }, h('span', { text: carName(id) }), h('small', { text: LOOKS.paint[own.look.paint] })),
        group('paint', 'Paint', '塗装'),
        group('wheels', 'Wheels', 'ホイール'),
        group('wing', 'Wing', '羽根'),
        group('glow', 'Underglow', '下回りの光'),
      ]);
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
            h('h3', { text: 'The road so far' }),
            h(
              'dl',
              { class: 'cm-facts' },
              fact('Events cleared', `${done.length} of ${EVENTS.length}`),
              fact('Gold medals', String(done.filter(d => d.medal === 'gold').length)),
              fact('Distance', st.km.toFixed(1) + ' km'),
              fact('Top speed', Math.round(st.topKmh) + ' km/h'),
              fact('Best drift', num(st.driftBest)),
              fact('Best skill chain', num(st.skillBest)),
              fact('Cars owned', `${Object.keys(career.state.cars).length} of ${CAR_IDS.length}`),
            ),
          ),
          h(
            'div',
            {},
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
                    h('small', { text: `${DISTRICTS[t.di].name} · next star ${t.stars[n] ? t.stars[n] + ' km/h' : 'earned'}` }),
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
            h('h3', { text: 'Events' }),
            done.length
              ? h(
                  'ul',
                  { class: 'cm-list' },
                  EVENTS.filter(e => career.state.done[e.id]).map(e => {
                    const d = career.state.done[e.id];
                    return h(
                      'li',
                      {},
                      h('span', {}, e.name, h('small', { text: TYPE[e.type] })),
                      medalIcon(d.medal),
                      h('b', { text: bestText(e, d.best) }),
                    );
                  }),
                )
              : h('p', { class: 'cm-note', text: 'Nothing yet. The map has plenty.' }),
          ),
        ),
      );
    },
    event(id) {
      const e = eventById(id),
        st = career.status(id),
        can = career.eligible(id);
      return panel('card', e.name, e.jp, eventDetail(e, st, true), [
        button(
          'Start',
          () => {
            sound('ok');
            close();
            act('startEvent', id);
          },
          { class: 'cm-primary', 'data-k': 'start', 'data-first': true, 'aria-disabled': can.ok ? null : 'true', why: can.why },
        ),
        !can.ok && st.status !== 'locked' ? button('Garage', () => go('garage'), { 'data-k': 'garage' }) : null,
        button('Not now', () => back(), { 'data-k': 'no' }),
      ]);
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
          : r.medal
            ? 'Cleared'
            : e.type === 'tofu' && r.won === false
              ? 'Spilled'
              : 'Missed it';
      const money = h('span', { class: 'cm-count', text: yen(0) });
      countUp(money, r.cash || 0);
      const rival = duel ? RIVALS[e.rivals[0]] : null;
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
            e.type === 'drift'
              ? h('div', {}, h('dt', { text: 'Score' }), h('dd', { text: num(r.score) }))
              : r.time > 0
                ? h('div', {}, h('dt', { text: 'Time' }), h('dd', { text: clock(r.time) }))
                : null,
            h('div', { class: 'cm-money' }, h('dt', { text: 'Money' }), h('dd', {}, '+', money)),
            h('div', {}, h('dt', { text: 'Fans' }), h('dd', { text: '+' + num(r.fans) })),
          ),
          rival
            ? h(
                'blockquote',
                {},
                h('p', { text: r.medal ? rival.after : 'Good run. Same place, any night.' }),
                h('cite', { text: rival.name }),
              )
            : null,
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
                      icon(u.kind === 'event' ? 'star' : 'duel'),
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
              act('resume');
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
      h('span', {}, h('b', { text: title }), h('small', { text: sub })),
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
  const stars = n =>
    h(
      'span',
      { class: 'cm-stars', role: 'img', 'aria-label': n + ' of 3 stars' },
      [0, 1, 2].map(i => icon('star', i < n ? 'on' : '')),
    );
  const medalIcon = (m, cls = '') =>
    h('span', { class: `cm-medal cm-${m} ${cls}`, role: 'img', 'aria-label': MEDAL[m] + ' medal' }, h('i'));
  const bestText = (e, v) => (!v ? '' : e.type === 'drift' ? num(v) : clock(v));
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
  function eventDetail(e, st, full) {
    const d = career.state.done[e.id],
      par = career.par(e);
    const goal =
      e.type === 'time' || e.type === 'tofu'
        ? `Gold under ${clock(par)}`
        : e.type === 'drift'
          ? `Gold at ${num(e.target[2])} points`
          : e.type === 'duel'
            ? 'Drain their spirit, or stay ahead to the line'
            : 'Finish in the top three';
    return [
      h(
        'p',
        { class: 'cm-meta' },
        h('span', { class: 'cm-tag' }, icon(e.type), e.boss ? 'Boss duel' : TYPE[e.type]),
        h('span', {
          text: `${DISTRICTS[e.di].name} · ${e.laps ? (e.laps === 1 ? '1 lap, ' : e.laps + ' laps, ') : ''}${km(eventLength(e))} · ${e.cls ? 'Class ' + e.cls + ' or lower' : 'Any class'}${e.rain ? ' · Rain' : ''}`,
        }),
      ),
      h('p', { text: e.blurb }),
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
              const r = RIVALS[k];
              return h(
                'li',
                {},
                h(
                  'span',
                  {},
                  h('b', { text: r.name }),
                  ' ',
                  h('span', { lang: 'ja', text: r.jp }),
                  h('small', { text: `${r.crew} · ${carName(r.car)}` }),
                ),
                full && (e.rivals.length === 1 || k === e.rivals[0]) ? h('q', { text: r.before }) : null,
              );
            }),
          )
        : null,
      h(
        'dl',
        { class: 'cm-facts' },
        h('div', {}, h('dt', { text: 'Goal' }), h('dd', { text: goal })),
        h(
          'div',
          {},
          h('dt', { text: d ? 'Repeat pays' : 'Reward' }),
          h('dd', { text: `${yen(e.reward.cash * (d ? 0.35 : 1))} · ${num(e.reward.fans * (d ? 0.35 : 1))} fans` }),
        ),
        d
          ? h(
              'div',
              {},
              h('dt', { text: 'Best' }),
              h('dd', {}, medalIcon(d.medal), ' ' + [MEDAL[d.medal], bestText(e, d.best)].filter(Boolean).join(' ')),
            )
          : null,
      ),
    ];
  }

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
  });

  // ------------------------------------------------------------ map
  const OFFSET = [0, 1920, 4140],
    CUT = 150; // metres round the loop where each district begins
  const loopAt = (di, sm) => (OFFSET[di] + sm - CUT + LOOP_M) % LOOP_M;
  function ringPoint(m, r = 1) {
    // a squared-off circle, clockwise from the upper left
    const a = (m / LOOP_M) * Math.PI * 2 - Math.PI * 0.8,
      c = Math.cos(a),
      d = Math.sin(a),
      p = 2 / 2.8;
    return [50 + 33 * r * Math.sign(c) * Math.abs(c) ** p, 50 + 33 * r * Math.sign(d) * Math.abs(d) ** p];
  }
  const snap = v => Math.round(v / 1.25) * 1.25;
  const arc = (a, b, r = 1) => {
    let d = '';
    for (let i = 0; i <= 60; i++) {
      const [x, y] = ringPoint(a + ((b - a) * i) / 60, r);
      d += (i ? 'L' : 'M') + snap(x) + ' ' + snap(y);
    }
    return d;
  };
  function placeList() {
    const spots = new Map(),
      order = { open: 0, done: 1, locked: 2 };
    for (const e of EVENTS) {
      const st = career.status(e.id),
        o = spots.get(e.spot);
      if (!o || order[st.status] < order[o.st.status] || (st.status === o.st.status && st.status !== 'locked'))
        spots.set(e.spot, { e, st });
    }
    return [...spots.values()];
  }
  function mapScreen() {
    const events = EVENTS.map((e, i) => ({ key: e.id, kind: e.type, e, st: career.status(e.id), i })).sort(
      (a, b) => ({ open: 0, done: 1, locked: 2 })[a.st.status] - { open: 0, done: 1, locked: 2 }[b.st.status] || a.i - b.i,
    );
    const places = [...SHOPS.map(p => ({ key: p.id, kind: p.kind, shop: p })), ...TRAPS.map(t => ({ key: t.id, kind: 'trap', trap: t }))];
    const FILTERS = [
      ['all', 'All'],
      ['race', 'Race'],
      ['time', 'Time'],
      ['drift', 'Drift'],
      ['tofu', 'Tofu'],
      ['duel', 'Duel'],
      ['places', 'Places'],
    ];
    const shown = [...events, ...places].filter(x => filter === 'all' || (filter === 'places' ? !x.e : x.kind === filter));
    const choose = key => {
      sound('ok');
      pick = key;
      lastFocus = 'start';
      render();
    };
    const chosen = [...events, ...places].find(x => x.key === pick);

    const svg = s('svg', {
      viewBox: '0 0 100 100',
      class: 'cm-ring',
      role: 'img',
      'aria-label': 'The loop: Roppongi, Shinjuku and Tokyo Bay joined by tunnels',
    });
    for (const [d, cls] of [
      [arc(0, LOOP_M), 'edge'],
      [arc(0, LOOP_M), 'road'],
      [arc(0, LOOP_M), 'lane'],
    ])
      svg.append(s('path', { d, class: cls }));
    for (const m of OFFSET) svg.append(s('path', { d: arc(m - 190, m + 190), class: 'tunnel' }));
    DISTRICTS.forEach((d, i) => {
      const [x, y] = [
        [50, 3.8],
        [82, 89],
        [19, 89],
      ][i];
      const t = s('text', { x, y, class: 'name' });
      t.textContent = d.name;
      const j = s('text', { x, y: y + 5, class: 'jp', lang: 'ja' });
      j.textContent = d.jp;
      svg.append(t, j);
    });
    const mid = s('text', { x: 50, y: 50, class: 'jp' });
    mid.textContent = '環状 6.4 km';
    svg.append(mid);
    const board = h('div', { class: 'cm-board' }, svg);
    const pin = (di, sm, r, cls, ico, key, label) => {
      const [x, y] = ringPoint(loopAt(di, sm), r);
      board.append(
        h(
          'button',
          {
            type: 'button',
            tabindex: '-1',
            class: `cm-pin ${cls}${pick === key ? ' sel' : ''}`,
            style: `left:${x}%;top:${y}%`,
            title: label,
            'aria-label': label,
            onclick: () => choose(key),
          },
          icon(ico),
        ),
      );
    };
    for (const t of TRAPS) pin(t.di, t.s, 0.77, 'trap', 'trap', t.id, t.name);
    for (const p of SHOPS) pin(p.di, p.s, 0.77, 'shop', p.kind, p.id, p.name);
    for (const { e, st } of placeList()) {
      const shownHere = chosen?.e?.spot === e.spot ? chosen : null,
        v = shownHere ? shownHere.e : e,
        vs = shownHere ? shownHere.st : st;
      pin(v.di, v.s, 1, vs.status, vs.status === 'locked' ? 'lock' : v.type, v.id, v.name);
    }
    const where = act('where');
    if (where) {
      const [x, y] = ringPoint(loopAt(where.di, where.s), 1.11);
      board.append(
        h('span', { class: 'cm-you', style: `left:${x}%;top:${y}%`, role: 'img', 'aria-label': 'You are here' }, icon('player')),
      );
    }

    const chips = h(
      'div',
      { class: 'cm-filters', role: 'group', 'aria-label': 'Filter' },
      FILTERS.map(([k, label]) =>
        button(
          label,
          () => {
            filter = k;
            sound('ok');
            render();
          },
          { 'aria-pressed': String(filter === k), 'data-k': 'f-' + k },
        ),
      ),
    );
    const list = h(
      'div',
      { class: 'cm-events' },
      shown.map((x, n) => {
        const status = x.e ? x.st.status : '';
        const title = x.e ? x.e.name : x.shop ? x.shop.name : x.trap.name;
        const sub = x.e
          ? `${x.e.boss ? 'Boss duel' : TYPE[x.e.type]} · ${DISTRICTS[x.e.di].name}`
          : x.shop
            ? x.shop.kind === 'garage'
              ? 'Tuning shop'
              : 'Car dealer'
            : `Speed trap · ${DISTRICTS[x.trap.di].name}`;
        const right = x.e
          ? status === 'done'
            ? medalIcon(career.state.done[x.e.id].medal)
            : status === 'locked'
              ? icon('lock')
              : h('em', { text: 'Open' })
          : x.trap
            ? stars(x.trap.stars.filter(v => (career.state.traps[x.trap.id] || 0) >= v).length)
            : null;
        return h(
          'button',
          {
            type: 'button',
            class: 'cm-row ' + status,
            'data-k': 'ev-' + x.key,
            'data-first': n === 0 ? true : null,
            'aria-current': pick === x.key ? 'true' : null,
            onclick: () => choose(x.key),
          },
          icon(x.e ? x.e.type : x.kind),
          h('span', {}, h('b', { text: title }), h('small', { text: sub })),
          right,
        );
      }),
    );

    let detail;
    if (!chosen) detail = h('div', { class: 'cm-info empty' }, h('p', { class: 'cm-note', text: 'Pick a pin or an event.' }));
    else {
      const x = chosen,
        travel = () => {
          sound('ok');
          close();
          act('travel', x.key);
        };
      const can = x.e ? career.eligible(x.e.id) : null;
      const body = x.e
        ? [h('h3', {}, x.e.name, ' ', h('small', { lang: 'ja', text: x.e.jp })), ...eventDetail(x.e, x.st, false)]
        : x.shop
          ? [
              h('h3', {}, x.shop.name, ' ', h('small', { lang: 'ja', text: x.shop.jp })),
              h('p', {
                text: x.shop.kind === 'garage' ? 'Parts and paint. The kettle is always on.' : 'Seven cars under one sodium lamp.',
              }),
              h('p', { class: 'cm-meta', text: DISTRICTS[x.shop.di].name }),
            ]
          : [
              h('h3', { text: x.trap.name }),
              h('p', { text: 'Go through as fast as you dare.' }),
              h(
                'dl',
                { class: 'cm-facts' },
                h('div', {}, h('dt', { text: 'Stars at' }), h('dd', { text: x.trap.stars.join(', ') + ' km/h' })),
                h(
                  'div',
                  {},
                  h('dt', { text: 'Best' }),
                  h('dd', { text: career.state.traps[x.trap.id] ? career.state.traps[x.trap.id] + ' km/h' : 'Not yet' }),
                ),
              ),
            ];
      const buttons = [
        x.e
          ? button('Start', () => go('event', x.e.id), {
              class: 'cm-primary',
              'data-k': 'start',
              'aria-disabled': x.st.status === 'locked' ? 'true' : null,
              why: x.st.reason || can.why,
            })
          : null,
        x.shop
          ? button(x.shop.kind === 'garage' ? 'Open garage' : 'Open dealer', () => go(x.shop.kind), {
              class: 'cm-primary',
              'data-k': 'start',
            })
          : null,
        button('Drive there', travel, { 'data-k': x.trap ? 'start' : 'travel', class: x.trap ? 'cm-primary' : '' }),
      ];
      detail = h(
        'div',
        { class: 'cm-info' },
        h(
          'div',
          { class: 'cm-scroll' },
          button(
            'List',
            () => {
              sound('back');
              lastFocus = 'ev-' + pick;
              pick = null;
              render();
            },
            { class: 'cm-tolist', 'data-k': 'tolist' },
          ),
          body,
        ),
        h('div', { class: 'cm-actions' }, buttons),
      );
    }
    return panel(
      'full',
      'Map',
      '地図',
      h('div', { class: 'cm-map' + (chosen ? ' picked' : '') }, board, h('div', { class: 'cm-side' }, chips, list), detail),
    );
  }

  // ------------------------------------------------------------ open, close, focus
  let keys = false;
  const focusables = () =>
    [...veil.querySelectorAll('button:not([tabindex="-1"]), input, select, a[href]')].filter(el => el.offsetParent !== null);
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
    const keep = lastFocus || document.activeElement?.dataset?.k,
      scroll = fresh ? [] : [...veil.querySelectorAll('.cm-body,.cm-events')].map(e => e.scrollTop);
    lastFocus = null;
    counter++;
    if (!['starter', 'hub', 'garage', 'dealer', 'tune', 'look', 'setup'].includes(screen)) endPreview();
    veil.dataset.screen = screen;
    veil.replaceChildren(SCREENS[screen](arg));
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
  }
  function show() {
    veil.hidden = false;
    root.classList.add('cm-open');
  }
  function open(screen = 'hub', arg) {
    if (!career.state.current && screen !== 'results') screen = 'starter';
    stack = [{ screen, arg }];
    pick = null;
    show();
    render(true);
  }
  function close() {
    if (!stack.length) return;
    stack = [];
    counter++;
    veil.hidden = true;
    veil.replaceChildren();
    root.classList.remove('cm-open');
    endPreview();
  }
  function back() {
    if (!stack.length) return;
    const { screen } = top();
    if (screen === 'starter') return;
    sound('back');
    if (screen === 'map' && pick && matchMedia('(max-width: 1099px)').matches) {
      lastFocus = 'ev-' + pick;
      pick = null;
      render();
      return;
    }
    if (stack.length === 1 || screen === 'results') {
      close();
      act('resume');
      return;
    }
    stack.pop();
    ctx.from = {
      tune: 'tune',
      look: 'look',
      map: 'map',
      garage: 'garage',
      dealer: 'dealer',
      records: 'records',
      settings: 'settings',
      event: 'start',
    }[screen];
    render(true);
  }
  function move(dx, dy) {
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
  addEventListener(
    'keydown',
    e => {
      if (!stack.length || e.ctrlKey || e.metaKey || e.altKey) return;
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      const field = e.target.matches?.('input, select');
      keys = true;
      if (d && !(field && d[0])) {
        e.preventDefault();
        move(...d);
      } else if (e.key === 'Escape' || e.key === 'Backspace') {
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
  addEventListener('pointerdown', () => (keys = false), true);

  // ------------------------------------------------------------ HUD (built once, only changed values are written)
  const el = (cls, ...kids) => h('div', { class: cls }, ...kids);
  const t = (cls, tag = 'span') => h(tag, { class: cls });
  const H = {};
  H.money = el('hud-money', (H.cash = t('cm-cash')), (H.fans = t('cm-fans')));
  H.race = el(
    'hud-race',
    el('hud-line', (H.place = t('hud-place', 'b')), (H.type = t('hud-type')), (H.time = t('hud-time', 'b'))),
    (H.prog = el('hud-prog', (H.progFill = t('', 'i')))),
    (H.par = t('hud-par', 'small')),
    (H.duel = el(
      'hud-duel',
      el('', (H.meName = t('')), (H.me = el('hud-gauge', (H.meFill = t('', 'i'))))),
      el('', (H.themName = t('')), (H.them = el('hud-gauge them', (H.themFill = t('', 'i'))))),
      (H.gap = t('hud-gap', 'small')),
    )),
    (H.spill = el('hud-spill', h('span', { text: 'Spill' }), el('hud-gauge', (H.spillFill = t('', 'i'))))),
    (H.drift = el('hud-drift', h('span', { text: 'Drift' }), (H.driftN = t('', 'b')))),
  );
  H.count = el('hud-count');
  H.wrong = el('hud-wrong', h('span', { text: 'Wrong way' }), h('small', { lang: 'ja', text: '逆走' }));
  H.skill = el(
    'hud-skill',
    el('', (H.pts = t('hud-pts', 'b')), (H.mult = t('hud-mult'))),
    (H.names = t('hud-names', 'small')),
    el('hud-gauge', (H.left = t('', 'i'))),
  );
  H.near = el('hud-near', (H.nearIcon = t('')), (H.nearName = t('')));
  H.key = h('kbd');
  H.prompt = h(
    'button',
    {
      type: 'button',
      class: 'hud-prompt',
      onclick: () =>
        dispatchEvent(new KeyboardEvent('keydown', { key: H.key.textContent, code: 'Key' + H.key.textContent, bubbles: true })),
    },
    H.key,
    (H.promptText = t('')),
  );
  H.map = h('canvas', { class: 'hud-map', width: 96, height: 96, role: 'img', 'aria-label': 'Minimap' });
  H.nitro = el('hud-nitro', h('span', { text: 'Nitro' }), el('hud-gauge', (H.nitroFill = t('', 'i'))));
  hudEl.append(H.money, H.race, H.count, H.wrong, H.skill, H.near, H.prompt, H.map, H.nitro);
  const g = H.map.getContext('2d');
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
  const BLIP = {
    rival: '#ff6a5e',
    traffic: '#a99bc4',
    event: '#ffd9a0',
    trap: '#8ff5dc',
    shop: '#7fd3ff',
    garage: '#7fd3ff',
    dealer: '#7fd3ff',
    gate: '#f7ead8',
  };
  const RANGE = 220;
  function drawMap(m) {
    const k = 48 / RANGE,
      X = x => Math.round(48 + x * k),
      Y = y => Math.round(58 - y * k);
    g.fillStyle = '#171126';
    g.fillRect(0, 0, 96, 96);
    if (m.line?.length) {
      g.lineJoin = 'round';
      for (const [w, c] of [
        [11, '#594b76'],
        [7, '#2d2542'],
      ]) {
        g.lineWidth = w;
        g.strokeStyle = c;
        g.beginPath();
        m.line.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
        g.stroke();
      }
    }
    for (const [x, y, kind] of m.blips || []) {
      let px = X(x),
        py = Y(y);
      if (kind !== 'traffic') {
        px = Math.max(8, Math.min(87, px));
        py = Math.max(8, Math.min(87, py));
      }
      g.fillStyle = '#0a0612';
      g.fillRect(px - 4, py - 4, 8, 8);
      g.fillStyle = BLIP[kind] || '#f7ead8';
      g.fillRect(px - 3, py - 3, 6, 6);
    }
    g.fillStyle = '#0a0612';
    for (const [x, y, w] of [
      [46, 50, 4],
      [44, 54, 8],
      [42, 58, 12],
    ])
      g.fillRect(x, y, w, 5);
    g.fillStyle = '#8ff5dc';
    for (const [x, y, w] of [
      [47, 51, 2],
      [46, 54, 4],
      [45, 57, 6],
      [43, 60, 3],
      [50, 60, 3],
    ])
      g.fillRect(x, y, w, 3);
  }
  function hud(st) {
    vis(hudEl, !!st);
    if (!st) return;
    const racing = st.mode !== 'roam',
      type = st.type;
    cls(hudEl, 'racing', racing);
    text(H.cash, yen(st.cash));
    text(H.fans, num(st.fans) + ' fans');
    vis(H.race, racing);
    if (racing) {
      vis(H.place, st.place != null && st.of > 1);
      if (st.place != null) text(H.place, `${st.place}/${st.of}`);
      text(H.type, TYPE[type] || '');
      vis(H.time, st.time != null);
      if (st.time != null) text(H.time, clock(st.time));
      vis(H.prog, st.progress != null);
      fill(H.progFill, st.progress);
      vis(H.par, st.par > 0);
      if (st.par > 0) text(H.par, 'Gold ' + (type === 'drift' ? num(st.par) : clock(st.par)));
      vis(H.duel, !!st.duel);
      if (st.duel) {
        text(H.meName, 'You');
        text(H.themName, st.duel.name);
        fill(H.meFill, st.duel.me);
        fill(H.themFill, st.duel.them);
        vis(H.gap, st.duel.gap != null);
        if (st.duel.gap != null) text(H.gap, `${st.duel.gap >= 0 ? '+' : '-'}${Math.abs(Math.round(st.duel.gap))} m`);
      }
      vis(H.spill, st.spill != null);
      if (st.spill != null) {
        fill(H.spillFill, st.spill);
        cls(H.spill, 'hot', st.spill > 0.66);
      }
      vis(H.drift, type === 'drift' && st.drift != null);
      if (st.drift != null) text(H.driftN, num(st.drift));
    }
    const c = st.count;
    vis(H.count, c != null && c !== '' && c !== 0);
    if (c != null) {
      text(H.count, String(c));
      cls(H.count, 'go', c === 'GO');
    }
    vis(H.wrong, st.wrongWay);
    vis(H.skill, !!st.skill);
    if (st.skill) {
      text(H.pts, num(st.skill.points));
      text(H.mult, 'x' + st.skill.mult);
      text(H.names, (st.skill.names || []).slice(-3).join(' + '));
      fill(H.left, st.skill.left);
    }
    vis(H.near, !!st.near && !st.prompt);
    if (st.near) {
      text(H.nearName, st.near.name);
      set(H.nearIcon, 'k', st.near.kind, k => H.nearIcon.replaceChildren(icon(ICON[k] ? k : 'star')));
    }
    vis(H.prompt, !!st.prompt);
    if (st.prompt) {
      text(H.key, st.prompt.key);
      text(H.promptText, st.prompt.text);
    }
    vis(H.map, !!st.map);
    if (st.map) drawMap(st.map);
    slide.update(st.slide);
    vis(H.nitro, st.nitro != null);
    if (st.nitro != null) fill(H.nitroFill, st.nitro);
  }
  const slide = createSlideGauge({ h });
  hudEl.append(slide.el);
  function pop(msg, kind = 'good') {
    const p = h('div', { class: 'cm-pop ' + kind, text: msg });
    pops.append(p);
    while (pops.childElementCount > 3) pops.firstChild.remove();
    setTimeout(() => p.remove(), 1600);
  }

  return {
    open,
    close,
    back,
    hud,
    pop,
    settingsSlot,
    get isOpen() {
      return stack.length > 0;
    },
    get screen() {
      return top()?.screen || null;
    },
    event(id) {
      open('event', id);
    },
    results(ev, result) {
      const e = typeof ev === 'string' ? eventById(ev) : ev;
      open('results', { ev: e, result: result || {} });
      if (result?.medal) sound('ok');
    },
    refresh() {
      render();
    },
  };
}
