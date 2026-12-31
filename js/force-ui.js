// The police garage on the screen: which car, on a night patrol's card, and the upgrades with their own panel. Rules and prices are in js/force.js.
import {
  UNITS,
  UPGRADES,
  KEYS,
  TOP,
  RANKS,
  TOOL_AT,
  level,
  price,
  medals,
  open,
  unitFor,
  rank,
  points,
  brings,
  toolLevel,
  better,
  tuned,
} from './force.js';
import { TOOLS, POLICE, trunk } from './toolbox.js';
import { times } from './dyno.js';
import { specFor } from './patrol.js';
import { barsOf } from './career.js';

const ROMAN = ['', 'I', 'II', 'III'],
  /** When a car opens: by medals, by rank, or both */
  opens = u =>
    u.need === Infinity
      ? `Opens at rank ${u.rank}`
      : `Opens after ${u.need} patrol ${u.need === 1 ? 'event' : 'events'} with a medal${u.rank ? `, or at rank ${u.rank}` : ''}`;
/** The rank as a badge: 警部 Inspector, rank 5 of 10, and how far it is to the next */
export function rankBadge({ h, career, patrols, long }) {
  const st = career.state,
    r = rank(st, patrols),
    R = RANKS[r - 1],
    next = RANKS[r],
    n = points(st, patrols);
  return h(
    'div',
    { class: 'fo-rank' },
    h('span', { class: 'fo-plate', lang: 'ja', 'aria-hidden': 'true', text: R.jp }),
    h(
      'div',
      {},
      h('b', { text: R.name }),
      h('small', { text: ` Rank ${r} of ${RANKS.length}` }),
      h(
        'span',
        { class: 'fo-bar', 'aria-hidden': 'true' },
        RANKS.map((_, i) =>
          h('i', {}, h('i', { style: `width:${i < r - 1 ? 100 : i > r - 1 ? 0 : next ? (100 * (n - R.at)) / (next.at - R.at) : 100}%` })),
        ),
      ),
      long
        ? h('small', {
            text: next
              ? `${n} ${n === 1 ? 'point' : 'points'}. Next at ${next.at}. Gold gives 3, silver 2, bronze 1`
              : `${n} points. There is nothing above this`,
          })
        : null,
    ),
  );
}
/** What a rank brings, in a few words */
const gift = r => {
  const b = brings(r);
  return [...b.cars.map(u => u.name), ...b.tools.map(([id, l]) => `${TOOLS[id].name} ${ROMAN[l]}`)].join(', ');
};

/** On a night patrol's card. kit: { h, button, career, sound, go, render(focus), patrols } */
export function forceRow(e, { h, button, career, sound, go, render, patrols, sel }) {
  if (e.type !== 'patrol') return [];
  const st = career.state,
    own = e.unit || 0,
    now = unitFor(st, e, patrols),
    u = UNITS[now],
    n = KEYS.reduce((a, k) => a + level(st, k), 0);
  return [
    h(
      'div',
      { class: 'cm-trunk' },
      rankBadge({ h, career, patrols }),
      h('p', { class: 'cm-note', text: 'Your car tonight:' }),
      h(
        'div',
        { class: 'cm-actions' },
        UNITS.map((x, i) => {
          const ok = open(st, i, patrols, own);
          return button(
            x.name,
            () => {
              if (i === now) return;
              career.chooseForce(i === own ? '' : x.id);
              sound('ok');
              render('unit-' + x.id);
            },
            {
              'data-k': 'unit-' + x.id,
              'aria-pressed': String(i === now),
              title: x.text,
              ...(ok ? {} : { 'aria-disabled': 'true', why: opens(x) }),
            },
          );
        }),
      ),
      h('p', { class: 'cm-note' }, h('b', { text: u.name + '. ' }), u.text),
      button(
        [
          'Police garage ',
          h('small', { text: n ? `${n} of ${KEYS.length * TOP} steps done` : 'See the cars, the tools and the upgrades' }),
        ],
        () => {
          sel.unit = null; // on the car for tonight
          sound('ok');
          go('force');
        },
        { 'data-k': 'force' },
      ),
    ),
  ];
}

// ---------------------------------------------------------------- the police garage (js/depot.js is the place, this is what lies over it)
const TABS = [
  ['cars', 'Cars', '車両'],
  ['tools', 'Tools', '装備'],
  ['work', 'Upgrades', '整備'],
];
const known = new Map();
/** Top speed and 0 to 100 as the dyno has them, bars and power of a police car with these upgrades. Driven once and kept */
function measure(u, state, extra) {
  const st = extra ? { force: { up: { ...state.force?.up, ...extra } } } : state,
    key = `${u.id} ${level(st, 'engine')} ${level(st, 'chassis')}`;
  if (!known.has(key)) {
    const spec = tuned(specFor(u), st);
    known.set(key, { ...times(spec), hp: (spec.power * 1.341) / 1000, kg: spec.mass, bars: barsOf(spec) });
  }
  return known.get(key);
}

/** The screen. kit: { h, button, wallet, statBars, buy, payBar, settle, attempt, yen, career, sound, back, render(focus), shut (say why not), sel, patrols, ev, keyed, show, photo }
 *  ev: the night patrol whose card we came from, or nothing */
export function forceScreen(kit) {
  const {
      h,
      button,
      wallet,
      statBars,
      buy,
      payBar,
      settle,
      attempt,
      yen,
      career,
      sound,
      back,
      render,
      sel,
      patrols,
      ev,
      keyed,
      show,
      photo,
    } = kit,
    st = career.state,
    r = rank(st, patrols),
    got = medals(st, patrols),
    own = ev ? ev.unit || 0 : -1,
    chosen = ev ? unitFor(st, ev, patrols) : UNITS.findIndex((u, i) => u.id === st.force?.car && open(st, i, patrols)),
    tab = TABS.some(t => t[0] === sel.tab) ? sel.tab : 'cars',
    free = UNITS.map((_, i) => open(st, i, patrols, own)),
    at = UNITS[sel.unit] ? sel.unit : Math.max(0, chosen),
    tool = TOOLS[sel.tool] ? sel.tool : POLICE[0],
    up = UPGRADES[sel.force] ? sel.force : KEYS[0],
    now = level(st, up),
    step = sel.step >= 1 && sel.step <= TOP ? sel.step : Math.min(TOP, now + 1),
    fact = (a, b, unit) =>
      h('div', {}, h('dt', { text: a }), h('dd', {}, h('b', { text: b }), unit ? h('small', { text: ' ' + unit }) : null)),
    note = text => h('p', { class: 'cm-note', text }),
    pick = (o, k) => {
      settle();
      Object.assign(sel, o);
      sound('move');
      render(k);
    };

  const take = i => {
    settle();
    const id = ev && i === own ? '' : UNITS[i].id;
    if (attempt(career.chooseForce(id), `${UNITS[i].name} for your night patrols`)) return;
  };
  const stow = id => {
    if (trunk.kit.includes(id)) return;
    trunk.kit = [trunk.kit[1], id];
    sound('ok');
    render('boot');
  };

  // ---------- what stands on the turntable or on the stand, in words ----------
  const cars = () => {
    const u = UNITS[at],
      f = measure(u, st),
      base = chosen >= 0 && chosen !== at ? measure(UNITS[chosen], st) : null,
      lit = !sel.dark;
    return {
      jp: u.jp,
      name: u.name,
      body: [
        h('p', { class: 'dp-say', text: u.text }),
        h(
          'dl',
          { class: 'dp-facts' },
          fact('Top speed', String(Math.round(f.top)), 'km/h'),
          fact('0 to 100', f.to100.toFixed(1), 's'),
          fact('Power', String(Math.round(f.hp)), 'hp'),
          fact('Weight', String(Math.round(f.kg)), 'kg'),
        ),
        base ? h('p', { class: 'dp-than', text: `Against the ${UNITS[chosen].name}` }) : null,
        chosen < 0 ? h('p', { class: 'dp-than', text: 'Until you take one, each event brings its own car.' }) : null,
        statBars(base ? base.bars : f.bars, base ? f.bars : undefined),
        free[at] ? null : h('p', { class: 'dp-shut', text: `${opens(u)}.${u.need < Infinity ? ` You have ${got}.` : ''}` }),
      ],
      foot: [
        chosen === at
          ? h('p', { class: 'dp-yours', text: ev ? 'Your car tonight' : 'Your car on night patrols' })
          : button(ev ? 'Take it tonight' : 'Take this one', () => take(at), {
              class: 'cm-primary',
              'data-k': 'take',
              ...(free[at] ? {} : { 'aria-disabled': 'true', why: opens(u) }),
            }),
        button(
          'Lights',
          () => {
            sel.dark = lit;
            sound('ok');
            render('lights');
          },
          { 'data-k': 'lights', 'aria-pressed': String(lit) },
        ),
        !ev && chosen === at
          ? button("Each event's own car", () => attempt(career.chooseForce(''), "Each event's own car"), { 'data-k': 'own' })
          : null,
      ],
    };
  };
  const tools = () => {
    const police = POLICE.includes(tool),
      T = police ? better(TOOLS[tool], st, r, tool) : TOOLS[tool],
      l = police ? toolLevel(tool, r) : 1,
      next = police ? TOOL_AT[tool]?.[l - 1] : null,
      on = trunk.kit.includes(tool);
    return {
      jp: police ? '装備' : '押収品',
      name: T.name + (police && l > 1 ? ' ' + ROMAN[l] : ''),
      body: [
        h('p', { class: 'dp-say', text: T.text }),
        h(
          'dl',
          { class: 'dp-facts' },
          T.range ? fact('Reach', String(Math.round(T.range)), 'm') : null,
          fact('Works for', T.time < 10 ? T.time.toFixed(1).replace(/\.0$/, '') : String(Math.round(T.time)), 's'),
          fact('Ready again', String(Math.round(T.cool)), 's'),
          police
            ? fact('Level', `${l} of ${1 + (TOOL_AT[tool]?.length || 0)}`)
            : fact('Tag', 'No. ' + { jammer: 114, pulse: 207, decoy: 361 }[tool]),
        ),
        police
          ? note(next ? `Level ${l + 1} at rank ${next}: ready sooner, reaches further, works longer.` : 'As good as it gets.')
          : note('Taken off a racer. Evidence, so it stays here. The bar sells them, and never says to whom.'),
        police ? note(`In the boot: ${trunk.kit.map(id => TOOLS[id].name).join(' and ')}.`) : null,
      ],
      foot: police
        ? [
            on
              ? h('p', { class: 'dp-yours', text: 'In your boot' })
              : button(['Put in the boot', h('small', { text: ` ${TOOLS[trunk.kit[0]].name} comes out` })], () => stow(tool), {
                  class: 'cm-primary',
                  'data-k': 'boot',
                }),
          ]
        : [],
    };
  };
  const work = () => {
    const U = UPGRADES[up],
      p = price(st, up),
      u = UNITS[Math.max(0, chosen)],
      a = measure(u, st).bars,
      b = (up === 'engine' || up === 'chassis') && step > now ? measure(u, st, { [up]: step }).bars : null;
    return {
      jp: U.jp,
      name: U.name,
      body: [
        h('p', { class: 'dp-say', text: U.text }),
        h(
          'div',
          { class: 'dp-steps', role: 'group', 'aria-label': 'Steps' },
          U.step.map((x, i) =>
            button([h('b', { text: ROMAN[i + 1] }), h('small', { text: x })], () => pick({ step: i + 1 }, 'step-' + (i + 1)), {
              'data-k': 'step-' + (i + 1),
              'aria-pressed': String(step === i + 1),
              'aria-label': `Step ${i + 1}, ${x} ${U.unit}${i < now ? ', fitted' : ''}`,
              class: i < now ? 'on' : '',
            }),
          ),
        ),
        h(
          'dl',
          { class: 'dp-facts' },
          fact('Now', now ? U.step[now - 1] : 'Standard', now ? U.unit : ''),
          p ? fact('Next', U.step[now], U.unit) : null,
        ),
        up === 'engine' || up === 'chassis' ? [statBars(a, b || undefined), note(`On the ${u.name}.`)] : null,
        note('What you pay for is on every police car you drive.'),
      ],
      foot: payBar() || [
        p
          ? button(
              `Buy step ${now + 1}, ${yen(p)}`,
              () =>
                buy(
                  `${U.name}, step ${now + 1}`,
                  p,
                  () => {
                    sel.step = 0;
                    attempt(career.buyForce(up), `${U.name}: step ${now + 1} fitted`);
                  },
                  { key: 'buy-' + up },
                ),
              { class: 'cm-primary', 'data-k': 'buy-' + up, ...(st.cash < p ? { 'aria-disabled': 'true', why: 'Not enough money' } : {}) },
            )
          : h('p', { class: 'dp-yours', text: 'As good as it gets' }),
      ],
    };
  };

  // ---------- the cards ----------
  /** o: what a press chooses, again: what a press on the one already chosen does */
  const card = (k, key, on, name, jp, state, o, again) => {
    const el = h(
      'button',
      {
        type: 'button',
        class: `dp-card${on ? ' on' : ''}${state.shut ? ' shut' : ''}`,
        'data-k': k,
        'data-first': on || null,
        'aria-pressed': String(on),
        'aria-label': `${name}. ${state.text}`,
        onclick: () => (on ? again?.() : pick(o, k)),
      },
      photo(key),
      h('span', {}, h('b', { text: name }), h('small', { class: state.mine ? 'mine' : '', text: state.text })),
      h('i', { lang: 'ja', 'aria-hidden': 'true', text: jp }),
    );
    if (!on) el.addEventListener('focus', () => keyed() && pick(o, k)); // with keys and pad the choice follows the focus
    return el;
  };
  const cards = {
    cars: () =>
      UNITS.map((u, i) =>
        card(
          'car-' + u.id,
          i,
          i === at,
          u.name,
          String(i + 1).padStart(2, '0'),
          i === chosen
            ? { text: ev ? 'Tonight' : 'Yours', mine: true }
            : free[i]
              ? { text: ev && i === own ? 'Comes with the event' : 'Ready' }
              : { text: u.rank ? `Rank ${u.rank}` : `${u.need} ${u.need === 1 ? 'medal' : 'medals'}`, shut: true },
          { unit: i },
          () => (chosen === i ? null : free[i] ? take(i) : kit.shut(opens(u))),
        ),
      ),
    tools: () =>
      Object.keys(TOOLS).map(id => {
        const police = POLICE.includes(id),
          l = police ? toolLevel(id, r) : 0,
          on = trunk.kit.includes(id);
        return card(
          'tool-' + id,
          id,
          id === tool,
          TOOLS[id].name,
          police ? ROMAN[l] : '押収品',
          on ? { text: 'In the boot', mine: true } : { text: police ? `Level ${l}` : 'Seized' },
          { tool: id },
          () => police && stow(id),
        );
      }),
    work: () =>
      KEYS.map(k => {
        const n = level(st, k);
        return card(
          'up-' + k,
          'up-' + k,
          k === up,
          UPGRADES[k].name,
          UPGRADES[k].jp,
          n === TOP ? { text: 'All steps done', mine: true } : { text: n ? `Step ${n} of ${TOP}` : 'Standard' },
          { force: k, step: 0 },
          () => render('buy-' + k),
        );
      }),
  };

  show({ car: at, view: tab, item: tab === 'tools' ? tool : tab === 'work' ? up : null, step, shut: free.map(x => !x), lit: !sel.dark });
  const it = { cars, tools, work }[tab](),
    next = RANKS[r];
  return h(
    'section',
    { class: 'dp', role: 'dialog', 'aria-label': 'Police garage' },
    h(
      'header',
      { class: 'dp-head' },
      button('Back', () => back(), { class: 'cm-back', 'data-k': 'back', 'aria-label': 'Back' }),
      h('h2', {}, 'Police garage', h('small', { lang: 'ja', text: '警察車庫' })),
      h(
        'nav',
        { class: 'dp-tabs', 'aria-label': 'Police garage' },
        TABS.map(([id, name, jp]) =>
          h(
            'button',
            {
              type: 'button',
              'data-k': 'tab-' + id,
              'aria-pressed': String(id === tab),
              onclick: () => id !== tab && pick({ tab: id }, 'tab-' + id),
            },
            name,
            h('small', { lang: 'ja', text: jp }),
          ),
        ),
      ),
      wallet(),
    ),
    h(
      'div',
      { class: 'dp-info' },
      h('div', { class: 'dp-name' }, h('small', { lang: 'ja', text: it.jp }), h('h3', { text: it.name })),
      h(
        'div',
        { class: 'cm-body dp-body' },
        it.body,
        h(
          'details',
          { class: 'dp-rank', open: sel.rank || null, ontoggle: e => (sel.rank = e.currentTarget.open) },
          h('summary', { 'data-k': 'rank', tabindex: '0' }, rankBadge({ h, career, patrols })),
          h('p', { class: 'cm-note', text: `Sergeant Okabe: “${RANKS[r - 1].says}”` }),
          note(
            next
              ? `${points(st, patrols)} of ${next.at} points for rank ${r + 1}. Gold gives 3, silver 2, bronze 1.`
              : `${points(st, patrols)} points. There is nothing above this.`,
          ),
          next && gift(r + 1) ? h('p', { class: 'cm-note' }, h('b', { text: `Rank ${r + 1} brings: ` }), gift(r + 1) + '.') : null,
        ),
      ),
      it.foot.length ? h('footer', { class: 'dp-foot' }, it.foot) : null,
    ),
    h('div', { class: 'dp-strip dp-' + tab, role: 'group', 'aria-label': TABS.find(t => t[0] === tab)[1] }, cards[tab]()),
  );
}
