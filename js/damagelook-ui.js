// Settings, Damage display: which look the damage charts and the bars over the cars have, each shown as it is on the road. Rules and saving:
// js/damagelook.js. Styles: damagelook.css.
import { createDamageChart, createHealthBars } from './damagechart.js';
import { CHOICES, choose, look } from './damagelook.js';
import { legend } from './warnlamps.js';
import { nameOf } from './keys.js';

// a car that has had a bad night, only for the pictures
const HURT = {
    engine: 0.45,
    frame: 0.3,
    front: 0.85,
    rear: 0.05,
    left: 0.55,
    right: 0,
    fl: 1,
    fr: 0.1,
    rl: 0.2,
    rr: 0,
    out: false,
  },
  FEW = [
    { x: 0.2, y: 0.5, left: 0.96, harm: { rear: 0.2 } },
    { x: 0.5, y: 0.5, left: 0.55, harm: HURT },
    { x: 0.8, y: 0.5, left: 0.14, harm: { engine: 0.86, frame: 0.6, front: 1, fl: 0.7 } },
  ];

/** id: the car to draw, the player's own */
export function damageScreen({ h, panel, button, sound, say, render, id }) {
  const pick = (kind, [k, word]) =>
    function () {
      if (look[kind] === k) return;
      choose(kind, k);
      sound('ok');
      say(`${word} chosen`);
      render();
    };
  const card = (kind, c, picture) =>
    button(
      [picture, h('b', { class: 'dl-name' }, c[1], ' ', h('small', { lang: 'ja', text: c[2] })), h('small', { text: c[3] })],
      pick(kind, c),
      {
        class: 'dl-card',
        'data-k': `dl-${kind}-${c[0]}`,
        'aria-pressed': String(look[kind] === c[0]),
        'aria-label': `${c[1]}. ${c[3]}`,
      },
    );
  const chart = style => {
    const c = createDamageChart({ h, style });
    c.update({ key: c, name: 'Your car', id, size: null, harm: HURT, going: false });
    c.el.setAttribute('aria-hidden', 'true');
    return h('span', { class: 'dl-road' }, c.el);
  };
  const bars = style => {
    const b = createHealthBars({ h, style });
    b.update({ bars: FEW, n: FEW.length });
    return h('span', { class: 'dl-road low', 'aria-hidden': 'true' }, b.el);
  };
  const now = kind => CHOICES[kind].find(c => c[0] === look[kind]);
  const few = (kind, label) =>
    h(
      'div',
      { class: 'dl-when', role: 'group', 'aria-label': label },
      CHOICES[kind].map(c =>
        button(c[1], pick(kind, c), {
          'data-k': `dl-${kind}-${c[0]}`,
          'aria-pressed': String(look[kind] === c[0]),
          'aria-label': `${c[1]}. ${c[3]}`,
        }),
      ),
      h('p', { class: 'cm-note', text: now(kind)[3] }),
    );
  return panel(
    'full',
    'Damage display',
    '損傷表示',
    [
      h('h3', { class: 'cm-sub', text: 'Chart' }),
      h(
        'div',
        { class: 'dl-list' },
        CHOICES.chart.map(c => card('chart', c, chart(c[0]))),
      ),
      h('h3', { class: 'cm-sub', text: 'Bars over other cars' }),
      few('when', 'When the bars show'),
      h(
        'div',
        { class: 'dl-list' + (look.when === 'off' ? ' off' : '') },
        CHOICES.bar.map(c => card('bar', c, bars(c[0]))),
      ),
      h('h3', { class: 'cm-sub' }, 'Warning lamps ', h('small', { lang: 'ja', text: '警告灯' })),
      few('lamps', 'Warning lamps'),
      look.lamps === 'on' ? legend(h) : null,
      h('h3', { class: 'cm-sub' }, 'Onboard computer ', h('small', { lang: 'ja', text: '車載パソコン' })),
      few('pc', 'When the onboard computer shows'),
      look.pc === 'off' ? null : few('pcLook', 'Screen of the onboard computer'),
      look.pc === 'off' || matchMedia('(hover: none)').matches
        ? null
        : h('p', { class: 'cm-note', text: `${nameOf('pc')} closes errors and changes the program.` }),
    ],
    null,
    { money: false },
  );
}
