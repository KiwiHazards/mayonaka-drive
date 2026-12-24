// The three cars nobody sells on screen (js/myths.js): the Legends page with the way to each of them, and the garage page where
// their extreme modifications are fitted. Styles: campaign.css.
import { MYTHS, MYTH, MOD_IDS, digits, isMyth, progress } from './myths.js';

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
};
const ALL = Object.fromEntries(MOD_IDS.map(k => [k, 1]));
/** The ones the player has, for the top of the garage */
export const ownedMyths = career => MYTHS.map(m => m.id).filter(id => career.owns(id));
/** A car's own paint and wheels, as the Look screen names them, or null */
export const ownLook = id => (isMyth(id) ? { paint: MYTH[id].paint, rim: { name: MYTH[id].rim } } : null);
/** The class and number of a car, as text: three digits up to X, two past it */
export const rated = r => `${r.class} ${digits(r.pi)}`;

const STATE = {
  yours: () => 'Yours',
  called: () => 'The keeper is waiting',
  trials: p => (p.lack.length && p.done === p.of ? 'One thing left' : `${p.done} of ${p.of} done`),
  unheard: () => 'Nobody has told you yet',
};
/** Legends: what they are, what they ask, how far you have come. kit: see menu.js. sel: which row is open, and whether it is shown with everything on it */
export function legendsScreen(kit, sel) {
  const { career, button, panel, row, badge, statBars, go, render, preview, sound, num } = kit,
    open = (sel.myth ||= (MYTHS.find(m => career.mythState(m.id) !== 'yours') || MYTHS[0]).id),
    at = career.mythState(open);
  // before you have heard of it there is only a shape in the dark, with its lamps lit
  if (at === 'unheard') preview(open, { paint: 0, veil: 1 }, {});
  else preview(open, null, sel.mythAll ? ALL : at === 'yours' ? null : {});
  return panel('side', 'Legends', '伝説', [
    mk('p', { className: 'cm-note', textContent: 'Three cars nobody sells. They are past class X, and there is only one way to own one.' }),
    ...MYTHS.map(m => {
      const st = career.mythState(m.id),
        p = progress(m.id, career.state),
        rate = career.ratingOf(m.id, st === 'yours' ? undefined : {});
      return row(
        m.id,
        m.id === open,
        () => {
          sel.myth = m.id;
          sel.mythAll = false;
          render();
        },
        st === 'unheard' ? '？？？' : m.name,
        STATE[st](p),
        badge(rate),
        () => {
          if (st === 'unheard')
            return [
              mk('p', {
                textContent: m.after
                  ? 'Somebody will talk about it after Moonrise.'
                  : `Somebody will talk about it in chapter ${m.chapter}.`,
              }),
            ];
          const most = career.ratingOf(m.id, ALL);
          return [
            mk('p', {}, mk('span', { lang: 'ja', textContent: m.jp }), ' · ', m.line),
            st === 'yours' ? null : mk('p', { className: 'cm-say', textContent: m.rumour }),
            st === 'yours'
              ? null
              : mk(
                  'ol',
                  { className: 'my-trials' },
                  ...p.rows.map(t =>
                    mk(
                      'li',
                      { className: t.done ? 'done' : '' },
                      mk('b', {}, t.name, ' ', mk('small', { lang: 'ja', textContent: t.jp })),
                      mk('span', { textContent: `${t.text}: ${num(t.need)} ${t.unit}`.trim() }),
                      bar(t),
                      mk('em', { textContent: t.done ? 'Done' : `${num(t.have)}` }),
                    ),
                  ),
                  ...(m.needs || []).map(x =>
                    mk(
                      'li',
                      { className: career.owns(x) ? 'done' : '' },
                      mk('b', { textContent: 'A place in the parade' }),
                      mk('span', { textContent: `Own the ${MYTH[x].name}` }),
                      mk('em', { textContent: career.owns(x) ? 'Done' : 'Not yet' }),
                    ),
                  ),
                ),
            statBars(career.bars(m.id, st === 'yours' ? undefined : {}), sel.mythAll ? career.bars(m.id, ALL) : undefined),
            mk(
              'div',
              { className: 'cm-actions' },
              st === 'called'
                ? button('Race for it', () => go('event', m.event), { class: 'cm-primary', 'data-k': 'duel' })
                : st === 'yours'
                  ? button(
                      'Open in garage',
                      () => {
                        sel.garage = m.id;
                        go('garage');
                      },
                      { class: 'cm-primary', 'data-k': 'garage' },
                    )
                  : null,
              button(
                sel.mythAll ? 'Show it as it comes' : 'Show it with everything on',
                () => {
                  sel.mythAll = !sel.mythAll;
                  sound('ok');
                  render();
                },
                { 'data-k': 'all', 'aria-pressed': String(!!sel.mythAll) },
              ),
              mk('span', { className: 'cm-pi' }, badge(rate), ' to ', badge(most)),
            ),
          ].filter(Boolean);
        },
      );
    }),
    ...paradeRows(kit),
  ]);
}
/** The three events for these cars alone, once there is one to bring */
function paradeRows({ career, button, go, events }) {
  const list = events.filter(e => e.least === 'YY' && career.status(e.id).status !== 'locked');
  if (!list.length) return [];
  return [
    mk('h3', { className: 'my-parade' }, 'The night parade ', mk('small', { lang: 'ja', textContent: '百鬼夜行' })),
    ...list.map(e => {
      const d = career.state.done[e.id];
      return button(
        [e.name, mk('small', { textContent: d ? d.medal[0].toUpperCase() + d.medal.slice(1) : 'Not won yet' })],
        () => go('event', e.id),
        {
          'data-k': 'ev-' + e.id,
          class: 'my-event',
        },
      );
    }),
  ];
}
function bar(t) {
  const b = mk('i', { className: 'my-bar' }, mk('u'));
  b.firstChild.style.width = `${Math.min(1, t.have / t.need) * 100}%`;
  b.setAttribute('aria-hidden', 'true');
  return b;
}

/** Extreme modifications, in place of the nine parts. Bought once each, on and off for nothing */
export function modsScreen(kit, sel, id) {
  const { career, button, panel, row, badge, statBars, buy, attempt, preview, render, settle, yen, tokenNote, payBar } = kit,
    m = MYTH[id],
    open = MOD_IDS.includes(sel.mod) ? sel.mod : (sel.mod = MOD_IDS.find(p => !career.ownedLevel(id, p)) || MOD_IDS[0]),
    parts = career.state.cars[id].parts;
  preview(id, null, { ...parts, [open]: 1 });
  return panel(
    'side',
    'Extreme mods',
    '魔改造',
    [
      mk('div', { className: 'cm-sub' }, mk('span', { textContent: m.name }), badge(career.rating(id))),
      mk('p', { className: 'cm-tokens' }, mk('i'), `Prototype tokens: ${career.tokens}`),
      ...m.mods.map((x, i) => {
        const p = MOD_IDS[i],
          own = career.ownedLevel(id, p),
          on = career.level(id, p),
          lack = own ? null : career.modLack(),
          short = !own && career.state.cash < x.price;
        return row(
          p,
          p === open,
          () => {
            sel.mod = p;
            settle();
            render();
          },
          x.name,
          own ? x.jp : `${yen(x.price)} and a token`,
          mk('span', { className: 'cm-swap' + (on ? ' on' : ''), textContent: on ? 'On' : own ? 'Yours' : x.jp }),
          () => {
            const c = career.compare(id, p, on ? 0 : 1);
            return [
              mk('p', { textContent: x.desc }),
              statBars(c.before, c.after),
              mk(
                'div',
                { className: 'cm-actions' },
                own
                  ? button(
                      on ? 'Take it off: free' : 'Put it on: free',
                      () => attempt(career.fitPart(id, p, on ? 0 : 1), x.name + (on ? ' taken off' : ' fitted')),
                      { class: 'cm-primary', 'data-k': 'fit' },
                    )
                  : button(
                      lack ? 'Token needed' : short ? `${yen(x.price - career.state.cash)} short` : `Build it: ${yen(x.price)} and a token`,
                      () =>
                        buy(x.name + ', with one token', x.price, () => attempt(career.buyMod(id, p), x.name + ' fitted'), { key: 'fit' }),
                      {
                        class: 'cm-primary',
                        'data-k': 'fit',
                        'aria-disabled': lack || short ? 'true' : null,
                        why: lack || 'Not enough money',
                      },
                    ),
                mk('span', { className: 'cm-pi' }, badge(c.piBefore), ' to ', badge(c.piAfter)),
              ),
              own ? null : tokenNote(),
            ].filter(Boolean);
          },
        );
      }),
      mk('p', { className: 'cm-note', textContent: 'No ordinary part fits this car, and nothing built for it fits another.' }),
    ],
    payBar(),
  );
}
