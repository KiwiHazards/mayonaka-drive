// The mechanic's screen (車両診断): the car from above as a drawing with every part named round it, and over it three ratings that are also the
// three lists beside it. Health: what is broken and what it costs. Toughness: the tougher parts, and a crash test of this very car. On-board
// gear: what helps once something is broken. Pressing a name or a part of the drawing opens what there is to do about it in the list that is
// open. What the numbers mean is pure, in js/carhealth.js; prices and words in js/mechanic.js and js/guard.js. Styles: carhealth.css.
import * as repairs from './mechanic.js';
import { GUARDS, TOUGH_IDS, GEAR_IDS, owned, fitted, facts, armourSays } from './guard.js';
import {
  toughness,
  condition,
  withLevel,
  bestNext,
  guardFor,
  gearFor,
  about,
  aboard,
  callouts,
  bounds,
  STOCK_CRASHES,
  SHIELDS,
  HARD,
} from './carhealth.js';
import { drawing, level } from './damageplan.js';
import { symbol, symbolOf } from './warnlamps.js';
import { planOf } from './fleet.js';
import { HULL } from './crash.js';
import { kintsugiButton } from './kintsugi-ui.js';
import { nameOf } from './keys.js';

const NS = 'http://www.w3.org/2000/svg',
  svg = (tag, attrs = {}, ...kids) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    e.append(...kids);
    return e;
  },
  // names short enough to stand beside the drawing
  SHORT = { front: 'Nose', rear: 'Tail', fl: 'FL wheel', fr: 'FR wheel', rl: 'RL wheel', rr: 'RR wheel' },
  ROWS = 9,
  pc = v => Math.round(v * 100),
  shade = v => (v < 0.02 ? 0 : v < 0.25 ? 1 : v < 0.45 ? 2 : v < 0.65 ? 3 : 4); // how much less a part takes

/** Five shields, in halves */
function shields(h, n) {
  const half = (side, on) =>
    svg('path', { d: side ? 'M12 2 21 5v6c0 5.500-3.600 9-9 11z' : 'M12 2 3 5v6c0 5.500 3.600 9 9 11z', class: on ? 'on' : null });
  return h(
    'span',
    { class: 'ch-shields', role: 'img', 'aria-label': `${n} of ${SHIELDS} shields` },
    Array.from({ length: SHIELDS }, (_, i) =>
      svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, half(0, n >= i + 0.5), half(1, n >= i + 1)),
    ),
  );
}
/** One line for other screens: what is left of the car and how tough it is */
export function healthButton({ h, button, go, career, id, tab, before }) {
  const car = career.state.cars[id],
    c = condition(car),
    t = toughness(car, id);
  return button(
    [
      h('span', {}, 'Car health ', h('small', { lang: 'ja', text: '車両診断' })),
      h('b', { class: 'ch-left', 'data-lv': c.level, text: pc(c.left) + '%' }),
      shields(h, t.shields),
    ],
    () => {
      before?.(tab);
      go('mechanic', id);
    },
    { class: 'ch-link', 'data-k': 'mechanic', 'aria-label': `Car health: ${pc(c.left)}%, ${c.word}. Toughness ${t.shields} of ${SHIELDS}` },
  );
}

/**
 * sel: what the menu remembers, here `sel.health` ({ tab, part, guard }). row, buy, payBar (repairs), buyTwice, askAgain (parts and
 * gear: the button itself asks and pays), attempt, settle: of js/menu.js.
 * asked(): the key of what waits for a yes, or null
 */
export function healthScreen(
  {
    h,
    panel,
    button,
    row,
    badge,
    career,
    sel,
    sound,
    say,
    render,
    buy,
    payBar,
    buyTwice,
    askAgain,
    attempt,
    settle,
    asked,
    yen,
    go,
    focusNext,
    carName,
  },
  id,
) {
  const car = career.state.cars[id],
    at = (sel.health ||= { tab: 'fix' }),
    list = career.bill(id),
    now = condition(car),
    tough = toughness(car, id),
    gear = aboard(car),
    { tab } = at;
  if (at.car !== id) Object.assign(at, { car: id, part: null, guard: null });
  const ids = tab === 'gear' ? GEAR_IDS : TOUGH_IDS,
    price = g => career.guardCost(id, g),
    best = tab === 'tough' ? bestNext(car, id, price) : null,
    open = tab === 'fix' ? null : ids.includes(at.guard) ? at.guard : best || ids[0],
    part = at.part || (tab === 'fix' ? now.worst : null),
    // a level that waits for a yes is shown as if it were fitted
    trial = tab === 'tough' && asked()?.startsWith('level') ? toughness(withLevel(car, open, owned(car, open) + 1), id) : null,
    told = trial || tough,
    lit = open ? about(open) : part ? [part] : [],
    poor = cost => (career.state.cash < cost ? { 'aria-disabled': 'true', why: 'Not enough money' } : {}),
    partName = (name, p, v = 0) =>
      h('span', { class: 'wl-part', 'data-lv': Math.min(2, Math.max(0, level(v) - 1)) }, symbol(symbolOf(p)), name),
    show = t => {
      at.tab = t;
      settle();
      sound('ok');
      render();
    };

  // ------------------------------------------------------------ the three ratings
  const tile = (key, name, jp, figure, meter, word, extra = {}) =>
    button(
      [
        h('span', { class: 'ch-name' }, name + ' ', h('small', { lang: 'ja', text: jp })),
        figure,
        meter,
        h('small', { class: 'ch-word', text: word }),
      ],
      () => show(key),
      { class: 'ch-tile', 'data-k': 'ch-' + key, 'aria-pressed': String(tab === key), 'data-first': tab === key, ...extra },
    );
  const bar = h('span', { class: 'ch-bar' }, h('i', { style: `width:${pc(now.left)}%` }));
  const ratings = h(
    'div',
    { class: 'ch-tiles', role: 'group', 'aria-label': 'Ratings' },
    tile(
      'fix',
      'Health',
      '状態',
      h('b', { text: pc(now.left) + '%' }),
      bar,
      now.word + (list.length ? `. Repairs ${yen(repairs.total(list))}` : ''),
      { 'data-lv': now.level },
    ),
    tile(
      'tough',
      'Toughness',
      '耐久',
      h('b', { text: told.shields + '/' + SHIELDS }),
      shields(h, told.shields),
      told.less < 0.005 ? 'Ordinary. Takes full damage' : `${told.word}. Takes ${pc(told.less)}% less damage`,
      { 'data-trial': trial ? '' : null },
    ),
    tile(
      'gear',
      'On-board gear',
      '車載装備',
      h('b', { text: gear.fitted + '/' + gear.of }),
      h(
        'span',
        { class: 'cm-pips' },
        GEAR_IDS.map(g => h('i', { class: fitted(car, g) ? 'on' : owned(car, g) ? 'had' : '' })),
      ),
      gear.kits
        ? `${gear.kits} repair kit${gear.kits > 1 ? 's' : ''} on board`
        : gear.fitted
          ? 'No repair kit on board'
          : 'Nothing on board',
    ),
  );

  // ------------------------------------------------------------ the drawing
  const hull = HULL[id] || [4.5, 1.7, 0],
    plan = drawing(id, planOf(id), hull),
    box = bounds(plan.list),
    names = callouts(plan.list),
    left = p => 1 - now.harm[p],
    said = p => (tab === 'tough' ? (shade(told.parts[p]) ? `-${pc(told.parts[p])}%` : '0%') : pc(left(p)) + '%'),
    lv = p => (tab === 'tough' ? 'p' + shade(told.parts[p]) : level(now.harm[p])),
    pick = p => {
      at.part = p;
      settle();
      if (tab === 'tough') at.guard = guardFor(p);
      if (tab === 'gear') at.guard = gearFor(p) || at.guard;
      at.jump = true;
      focusNext('part-' + p);
      sound('ok');
      render();
    };
  const lines = svg('g', { class: 'ch-leads' }),
    art = svg(
      'svg',
      { class: 'ch-art', 'aria-hidden': 'true' },
      svg('ellipse', { class: 'ch-shade', cx: box[0] + box[2] / 2, cy: box[1] + box[3] / 2, rx: box[2] * 0.72, ry: box[3] * 0.56 }),
      lines,
      ...plan.list.map(({ part: p, d, cls }) => {
        const e = svg('path', {
          d,
          class: `ch-${p ? 'part' : 'line'}${cls ? ' ch-' + cls : ''}${p && lit.includes(p) ? ' lit' : ''}`,
          'data-lv': p ? lv(p) : null,
        });
        if (p) e.addEventListener('click', () => pick(p));
        return e;
      }),
    );
  // the drawing takes what room there is, and the lines run from its edges, where the names stand, to the parts
  const lay = ({ width: w, height: t }) => {
    if (!w || !t) return;
    const k = Math.min((w * 0.74) / box[2], (t * 0.95) / box[3]), // pixels to a unit
      x = box[0] + box[2] / 2 - w / k / 2,
      y = box[1] + box[3] / 2 - t / k / 2;
    art.setAttribute('viewBox', `${x} ${y} ${w / k} ${t / k}`);
    lines.replaceChildren(
      ...['left', 'right'].flatMap(side =>
        names[side].flatMap((n, i) => {
          const edge = side === 'left' ? x : x + w / k,
            ey = y + ((i + 0.5) * (t / k)) / ROWS,
            bend = edge + (side === 'left' ? 1 : -1) * (w / k) * 0.08,
            cls = lit.includes(n.part) ? 'lit' : null;
          return [
            svg('path', { d: `M${edge} ${ey}L${bend} ${ey}L${n.x} ${n.y}`, class: cls, 'data-lv': lv(n.part) }),
            svg('circle', { cx: n.x, cy: n.y, r: 3 / k, class: cls, 'data-lv': lv(n.part) }),
          ];
        }),
      ),
    );
  };
  new ResizeObserver(es => lay(es[0].contentRect)).observe(art);
  const label = ({ part: p }) => {
    const [word] = repairs.nameOf(p),
      v = said(p);
    return button([symbol(symbolOf(p)), h('span', {}, SHORT[p] || word), h('b', { text: v })], () => pick(p), {
      class: 'ch-label' + (lit.includes(p) ? ' lit' : ''),
      'data-k': 'part-' + p,
      'data-lv': lv(p),
      'aria-label': tab === 'tough' ? `${word}: takes ${pc(told.parts[p])}% less damage` : `${word}: ${v} left`,
    });
  };
  const key =
    tab === 'tough'
      ? [
          ['p0', 'Ordinary'],
          ['p1', 'Takes less'],
          ['p4', 'Far less'],
        ]
      : [
          [0, 'Sound'],
          [1, 'Light damage'],
          [2, 'Hurt'],
          [3, 'Nearly gone'],
        ];
  // one line on the part that was picked: what it does to the drive, and what stands in front of it
  const caption = () => {
    if (!part)
      return tab === 'tough'
        ? 'How much less each part takes in a crash. Press one to see what protects it.'
        : 'Press a part to see how it is.';
    const [word] = repairs.nameOf(part),
      hurt = list.find(x => x.part === part),
      less = pc(tough.parts[part]);
    return [
      h('b', { text: word + ' ' }),
      hurt ? `${100 - hurt.n}% left. ${repairs.says(hurt)}` : 'Nothing wrong with it.',
      less ? ` Takes ${less}% less in a crash.` : ` ${GUARDS[guardFor(part)].name} would protect it.`,
    ];
  };
  const chart = h(
    'div',
    { class: 'ch-chart' },
    h(
      'div',
      { class: 'ch-head' },
      h('b', { text: carName(id) }),
      badge(career.rating(id)),
      h('small', { text: `${hull[0].toFixed(2)} m` }),
    ),
    h(
      'div',
      { class: 'ch-plan' },
      h('div', { class: 'ch-names' }, names.left.map(label)),
      art,
      h('div', { class: 'ch-names right' }, names.right.map(label)),
    ),
    h(
      'div',
      { class: 'ch-key' },
      h('b', { text: tab === 'tough' ? 'Less damage taken' : 'What is left' }),
      key.map(([l, word]) => h('span', { 'data-lv': l }, h('i', {}), word)),
    ),
    h('p', { class: 'ch-say', role: 'status' }, caption()),
  );

  // ------------------------------------------------------------ the list beside it
  const sub = (title, jp) => h('div', { class: 'cm-sub' }, h('span', {}, title + ' ', h('small', { lang: 'ja', text: jp })));
  const fixes = () => {
    const openFix = list.find(x => x.part === part)?.part || null,
      fix = (what, parts, cost, k) =>
        button(`${what} ${yen(cost)}`, () => buy(what, cost, () => attempt(career.fixParts(id, parts), 'Repaired'), { key: k }), {
          'data-k': k,
          class: k === 'fixall' ? 'cm-primary' : '',
          ...poor(cost),
        }),
      group = (title, jp, rows) =>
        rows.length
          ? [
              sub(title, jp),
              rows.map(x =>
                row(
                  'fix-' + x.part,
                  x.part === openFix,
                  () => {
                    at.part = x.part;
                    settle();
                    render();
                  },
                  partName(repairs.nameOf(x.part)[0], x.part, x.n / 100),
                  yen(x.cost),
                  h('span', { class: 'ch-left', 'data-lv': level(x.n / 100), text: `${100 - x.n}% left` }),
                  () => {
                    const g = guardFor(x.part),
                      more = fitted(car, g) < 2;
                    return [
                      h('p', { text: repairs.says(x) }),
                      h(
                        'div',
                        { class: 'cm-actions' },
                        fix('Repair', [x.part], x.cost, 'fix-' + x.part),
                        more
                          ? button(
                              'Protect it: ' + GUARDS[g].name.toLowerCase(),
                              () => {
                                at.guard = g;
                                at.jump = true;
                                focusNext('row-' + g);
                                show('tough');
                              },
                              { 'data-k': 'protect' },
                            )
                          : null,
                      ),
                    ];
                  },
                ),
              ),
            ]
          : null,
      body = list.filter(x => x.body),
      work = list.filter(x => !x.body),
      of = l => l.map(x => x.part),
      old = career.wearCost(id); // chips, scratches and odd panels from its years on the road (js/history.js)
    return [
      list.length
        ? h(
            'div',
            { class: 'cm-actions' },
            fix('Repair everything', of(list), repairs.total(list), 'fixall'),
            work.length && body.length ? fix('Working parts', of(work), repairs.total(work), 'fixwork') : null,
            work.length && body.length ? fix('Bodywork', of(body), repairs.total(body), 'fixbody') : null,
          )
        : h('p', { class: 'cm-good ch-fine', text: 'Nothing to repair.' }),
      group('Working parts', '機関', work),
      group('Bodywork', '外装', body),
      old
        ? [
            sub('Wear', '小傷'),
            h('p', { class: 'cm-note', text: 'Chips, scratches and odd panels. Looks only.' }),
            h(
              'div',
              { class: 'cm-actions' },
              button(
                'Touch up ' + yen(old),
                () => buy('Touch up', old, () => attempt(career.repair(id), 'Touched up'), { key: 'fixwear' }),
                {
                  'data-k': 'fixwear',
                  ...poor(old),
                },
              ),
            ),
          ]
        : null,
    ];
  };
  /** The crash test: this car against an ordinary one, at each place */
  const crashTest = () => {
    const most = Math.max(30, ...Object.values(told.crashes));
    return h(
      'div',
      { class: 'ch-test' },
      sub('Crash test', '衝突試験'),
      [
        ['nose', 'Nose'],
        ['sides', 'Sides'],
        ['tail', 'Tail'],
      ].map(([k, word]) =>
        h(
          'div',
          { role: 'img', 'aria-label': `${word}: ${told.crashes[k]} crashes, an ordinary car ${STOCK_CRASHES[k]}` },
          h('span', { text: word }),
          h(
            'span',
            { class: 'ch-bar' },
            h('i', { style: `width:${(told.crashes[k] / most) * 100}%` }),
            h('u', { style: `left:${(STOCK_CRASHES[k] / most) * 100}%` }),
          ),
          h('b', { text: told.crashes[k] }),
        ),
      ),
      h('p', { class: 'cm-note', text: `Crashes at ${Math.round(HARD * 3.6)} km/h until it is a wreck. The mark is an ordinary car.` }),
    );
  };
  const shop = () =>
    ids.map(g => {
      const G = GUARDS[g],
        own = owned(car, g),
        on = fitted(car, g),
        cost = price(g);
      return row(
        g,
        open === g,
        () => {
          at.guard = g;
          at.part = null;
          settle();
          render();
        },
        partName(G.name, G.main),
        (own ? G.levels[on] : 'From ' + yen(cost)) + (g === best ? ' · Best next' : ''),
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
                  h('span', {}, name, h('small', { text: ' ' + facts(g, n) })),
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
          h('p', { class: 'cm-note', text: 'It does not change your class. The weight slows you a little. Taking it out is free.' }),
        ],
      );
    });
  const side = h(
    'div',
    { class: 'ch-side' },
    tab === 'fix'
      ? fixes()
      : tab === 'tough'
        ? [armourSays(id) ? h('p', { class: 'cm-armour', text: armourSays(id) }) : null, crashTest(), sub('Tougher parts', '補強'), shop()]
        : [h('p', { class: 'cm-note', text: 'For when something is already broken. Each one eases the trouble its lamp shows.' }), shop()],
  );
  // a part picked on the drawing: its row comes into sight, where the list has a scroll of its own
  if (at.jump) {
    at.jump = false;
    requestAnimationFrame(() => {
      const r = side.querySelector('.cm-acc.open');
      if (r && side.scrollHeight > side.clientHeight + 2)
        side.scrollTop += r.getBoundingClientRect().top - side.getBoundingClientRect().top - 8;
    });
  }
  return panel(
    'full',
    'Car health',
    '車両診断',
    [ratings, h('div', { class: 'ch-wrap' }, chart, side)],
    (tab === 'fix' && payBar()) || kintsugiButton({ h, button, go, career }),
  );
}
