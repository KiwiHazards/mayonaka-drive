// Your own garage on the screen: a bar along the top, a sheet about what you look at, a row of cards; behind it the place itself (js/home/den.js).
// It is laid out as the police garage is (js/force-ui.js, depot.css). Rules and prices: js/home.js. Styles: home.css.
import * as H from './home.js';
import * as perks from './perks.js';
import * as crew from './crew.js';
import { Den } from './home/den.js';
import { trophies, total } from './home/trophies.js';
import { cupFace, CUP_FACES } from './cup-faces.js';
import { RIVALS, CAR_STATS } from './career.js';

const TABS = [
    ['place', 'Place', '場所'],
    ['cars', 'Cars', '車庫'],
    ['things', 'Things', '道具'],
    ['looks', 'Looks', '内装'],
    ['trophies', 'Trophies', '栄光'],
    ['crew', 'Crew', '仲間'],
  ],
  LANDLORD = 'Old Mrs. Kume',
  ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'],
  sel = { tab: 'place', step: 0, thing: 'tools', look: 'wall0', car: null, trophy: 'medals', who: null, said: null };
let den = null;

/** Its card on the screen "Your rise" (js/rise-ui.js) */
export const card = {
  id: 'home',
  name: 'Your garage',
  jp: '秘密基地',
  line(career) {
    const s = career.state,
      t = H.tier(s),
      next = H.nextStep(s);
    if (!t) return `An arch under the railway, ${yen(H.STEPS[0].price)}`;
    return `${H.STEPS[t - 1].name}. ${H.count(s)} of ${H.THINGS.length} things.${next ? ` Next step ${yen(next.price)}` : ''}`;
  },
  alert: career => H.ready(career.state),
  share: career => (H.tier(career.state) ? H.share(career.state) : null),
};
const yen = n => '¥' + Math.round(n).toLocaleString('en-US');
const nameOf = id => CAR_STATS[id]?.name || id;
/** Why the place cannot be gone into now, or '' */
const away = camp =>
  camp.mode !== 'roam' && camp.mode !== 'show'
    ? 'Finish what you are doing first. The key is in your pocket.'
    : camp.police.busy
      ? 'Not with the police behind you. Nobody may know where it is.'
      : camp.battle.on || camp.jump.on || camp.tdrive.on || camp.school.on || camp.job || camp.taxi?.on
        ? 'Finish what you are doing first. The key is in your pocket.'
        : '';

/** Small pictures drawn here: how many arches a step has, and what a wall, floor or lamp looks like */
function paint(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d'), w, h);
  return c;
}
const arches = (n, lit) =>
  paint(108, 64, (g, w, h) => {
    const a = Math.min(30, (w - 8) / n),
      x0 = (w - a * n) / 2,
      cols = ['#ff4a98', '#38d0ff', '#ffb040', '#b070ff', '#5affb0'];
    g.fillStyle = lit ? '#7c3f34' : '#3a3444';
    g.fillRect(0, 12, w, h - 12);
    g.fillStyle = lit ? '#94503f' : '#474054';
    for (let y = 12; y < h; y += 4) for (let x = (y % 8) - 4; x < w; x += 8) g.fillRect(x, y, 7, 3);
    g.fillStyle = '#20202c';
    g.fillRect(0, 8, w, 4);
    g.fillStyle = lit ? '#ffe6b4' : '#4a4860';
    for (let x = 3; x < w; x += 9) g.fillRect(x, 1, 6, 5);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * a + 2,
        q = a - 4;
      g.fillStyle = '#14101a';
      g.beginPath();
      g.arc(x + q / 2, 24 + q / 2, q / 2, Math.PI, 0);
      g.rect(x, 24 + q / 2, q, h - 24 - q / 2);
      g.fill();
      const grad = g.createLinearGradient(0, 28, 0, h);
      grad.addColorStop(0, lit ? cols[i] : '#2a2636');
      grad.addColorStop(1, '#14101a');
      g.fillStyle = grad;
      g.fillRect(x + 1, 24 + q / 2, q - 2, h - 26 - q / 2);
    }
  });
const LAMPS = ['#ffa850', '#d6e6ff', '#ffe8c4', '#ff4a98', '#ffc46a'];
const swatch = (k, n) =>
  paint(108, 64, (g, w, h) => {
    if (k === 'wall') {
      const W = den?.P?.walls[n],
        cv = den?.P?.atlas.tex.image,
        S = cv?.width;
      if (!W) return;
      const cut = (t, y, H) => g.drawImage(cv, t.uv[0] * S, (1 - t.uv[3]) * S, t.w, t.h, 0, y, H * (t.w / t.h) * 1, H);
      for (const [t, y, H] of [
        [W.up, 0, 64],
        [W.low, 40, 64],
      ])
        for (let x = 0; x < w; x += H) (g.save(), g.translate(x, 0), cut(t, y, H), g.restore());
      g.fillStyle = W.trim[0];
      g.fillRect(0, 38, w, 3);
    } else if (k === 'floor') {
      const base = ['#3c3632', '#5c6068', '#14513a', '#0c0a0e', '#0a0b14'][n];
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      if (n === 0)
        for (const [x, y, r] of [
          [30, 40, 18],
          [82, 22, 13],
        ])
          ((g.fillStyle = '#7a5a78'), g.beginPath(), g.ellipse(x, y, r, r * 0.5, 0, 0, 7), g.fill());
      if (n === 1) ((g.fillStyle = '#d8a21c'), g.fillRect(24, 0, 4, h), g.fillRect(80, 0, 4, h));
      if (n === 2) ((g.fillStyle = '#e6e6da'), g.fillRect(24, 0, 4, h), g.fillRect(80, 0, 4, h), g.fillRect(24, 44, 60, 4));
      if (n === 3)
        for (let i = 0; i < 9; i++)
          for (let j = 0; j < 6; j++) if ((i + j) % 2) ((g.fillStyle = '#d8c8a4'), g.fillRect(i * 12, j * 12, 12, 12));
      if (n === 4) {
        g.strokeStyle = '#d8a94a';
        g.lineWidth = 2;
        for (const r of [20, 25]) (g.beginPath(), g.arc(54, 32, r, 0, 7), g.stroke());
        g.fillStyle = '#d8a94a';
        g.fillRect(8, 0, 2, h);
        g.fillRect(98, 0, 2, h);
      }
      const s = g.createLinearGradient(0, 0, w, h);
      s.addColorStop(0.3, 'rgba(255,255,255,0)');
      s.addColorStop(0.5, `rgba(255,220,240,${0.08 + n * 0.05})`);
      s.addColorStop(0.7, 'rgba(255,255,255,0)');
      g.fillStyle = s;
      g.fillRect(0, 0, w, h);
    } else {
      g.fillStyle = '#120c16';
      g.fillRect(0, 0, w, h);
      const glow = (x, y, r, c) => {
        const q = g.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, c);
        q.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, w, h);
      };
      if (n === 0) (glow(54, 26, 40, '#c87830'), (g.fillStyle = '#ffe8c0'), g.beginPath(), g.arc(54, 26, 4, 0, 7), g.fill());
      if (n === 1) (glow(54, 24, 50, '#6a7a9a'), (g.fillStyle = '#f0f6ff'), g.fillRect(16, 18, 76, 3), g.fillRect(16, 26, 76, 3));
      if (n > 1) {
        const c = [LAMPS[n], n === 3 ? '#38d8ff' : LAMPS[n]];
        for (const [i, r] of [42, 30].entries()) {
          g.strokeStyle = c[i];
          g.shadowColor = c[i];
          g.shadowBlur = n === 4 ? 16 : 9;
          g.lineWidth = n === 4 ? 2 : 3;
          g.beginPath();
          g.arc(54, 58, r, Math.PI, 0);
          g.stroke();
        }
        g.shadowBlur = 0;
      }
    }
  });
const big = (text, color) =>
  paint(108, 64, (g, w, h) => {
    g.fillStyle = color;
    g.font = '34px "Dela Gothic One", "DotGothic16", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
const effect = p =>
  Object.keys(p || {})
    .map(k => perks.say(k, p[k]))
    .join(', ');

/** Its own screen. kit: see js/rise-ui.js, and riseKit in js/menu.js for wallet, settle, keyed and show */
export function screen(kit) {
  const {
      career,
      camp,
      rise,
      h,
      button,
      panel,
      sound,
      pop,
      buy,
      payBar,
      render,
      act,
      back,
      save,
      focusNext,
      badge,
      wallet,
      settle,
      keyed,
      show,
      go,
    } = kit,
    st = career.state,
    t = H.tier(st),
    next = H.nextStep(st),
    why = away(camp);
  if (why)
    return panel(
      'card',
      'Your garage',
      '秘密基地',
      [h('p', { text: why }), h('p', { class: 'cm-note', text: card.line(career) })],
      button('Done', () => back(), { 'data-k': 'done' }),
    );
  const tab = TABS.some(x => x[0] === sel.tab) ? sel.tab : 'place',
    note = text => h('p', { class: 'cm-note', text }),
    fact = (a, b, unit) =>
      h('div', {}, h('dt', { text: a }), h('dd', {}, h('b', { text: b }), unit ? h('small', { text: ' ' + unit }) : null)),
    draw = k => {
      focusNext(k);
      render();
    },
    pick = (o, k) => {
      settle();
      sel.said = null;
      Object.assign(sel, o);
      sound('move');
      draw(k);
    },
    short = n => (st.cash < n ? { 'aria-disabled': 'true', why: 'Not enough money' } : {}),
    /** Something has been bought or changed: saved, its effect counted at once, the lamps come up */
    done = (r, text, k, big_) => {
      if (!r.ok) return (sound('deny'), pop(r.reason, 'warn'));
      sound(big_ ? 'buy' : 'ok');
      if (text) pop(text);
      rise.changed();
      save();
      fresh = !!big_;
      draw(k);
    };
  let scene = null;

  // ---------------------------------------------------------------- the sheet of each tab
  const step = sel.step >= 1 && sel.step <= H.TOP ? sel.step : Math.max(1, t),
    S = H.STEPS[step - 1];
  const place = () => {
    scene = { view: 'place', tier: step };
    return {
      jp: S.jp,
      name: S.name,
      body: [
        h('p', { class: 'dp-say', text: S.text }),
        h('p', { class: 'hm-says' }, h('b', { text: LANDLORD + ': ' }), `“${S.says}”`),
        h(
          'dl',
          { class: 'dp-facts' },
          fact('Step', `${step} of ${H.TOP}`),
          fact('Cars on show', String(S.cars)),
          fact('Things', `${H.count(st)} of ${H.THINGS.length}`),
          step > t ? fact('Price', yen(S.price)) : fact('Hung on the wall', String(total(trophies(st)))),
        ),
        step > t ? note(newAt(step)) : next && step === t ? note(`Next: ${next.name.toLowerCase()}, ${yen(next.price)}.`) : null,
        step === t && t === H.TOP ? note('There is nothing above this. It is the best address under the tracks.') : null,
      ],
      foot: [
        step === t + 1
          ? button(
              t ? `Take it, ${yen(S.price)}` : `Rent it, ${yen(S.price)}`,
              () =>
                buy(
                  t ? `${S.name}, step ${step}` : 'The lock-up under the railway',
                  S.price,
                  () => {
                    sel.step = step;
                    done(H.grow(career), t ? `${S.name}: it is yours` : 'The key is yours', 'step-' + step, true);
                  },
                  { key: 'grow' },
                ),
              { class: 'cm-primary', 'data-k': 'grow', ...short(S.price) },
            )
          : step > t
            ? h('p', { class: 'dp-shut', text: `Take step ${step - 1} first.` })
            : h('p', { class: 'dp-yours', text: step === t ? 'Yours' : 'It was like this once' }),
        t && step === t ? button('Radio', () => act('radio'), { 'data-k': 'radio' }) : null,
      ],
    };
  };
  const cars = () => {
    const here = H.parked(st, Math.max(1, t)),
      id = st.cars[sel.car] ? sel.car : st.current,
      in_ = here.includes(id),
      now = id === st.current;
    scene = in_ ? { view: 'cars', item: id } : { view: 'place' };
    return {
      jp: CAR_STATS[id]?.jp || '車',
      name: nameOf(id),
      body: [
        h(
          'div',
          { class: 'hm-badge' },
          badge(career.rating(id)),
          h('span', { text: now ? 'The car you drive' : in_ ? 'On show' : 'In storage' }),
        ),
        h(
          'dl',
          { class: 'dp-facts' },
          fact('Room for', String(H.STEPS[Math.max(1, t) - 1].cars), H.STEPS[Math.max(1, t) - 1].cars > 1 ? 'cars' : 'car'),
          fact('You own', String(Object.keys(st.cars).length)),
        ),
        t < H.TOP
          ? note(`More of them have room after the next step: ${H.STEPS[t].cars}.`)
          : note('The one you drive stands on the turntable.'),
      ],
      foot: [
        now
          ? h('p', { class: 'dp-yours', text: 'You drive this one' })
          : button(
              'Drive this one',
              () => {
                const r = career.select(id);
                if (r && r.ok === false) return done(r);
                done({ ok: true }, nameOf(id) + ' selected', 'car-' + id);
              },
              { class: 'cm-primary', 'data-k': 'drive' },
            ),
        !in_ && t && !now
          ? button(
              'Bring it in',
              () => {
                const r = H.bringIn(st, id, sel.last);
                done(r, r.ok ? nameOf(id) + ' is in its bay' : '', 'car-' + id);
              },
              {
                'data-k': 'bring',
                ...(H.STEPS[t - 1].cars < 2 ? { 'aria-disabled': 'true', why: 'There is room for one car only: the one you drive' } : {}),
              },
            )
          : null,
      ],
    };
  };
  const things = () => {
    const x = H.THING[sel.thing] || H.THINGS[0],
      mine = H.has(st, x.id),
      lack = H.lack(st, x.id),
      shut = t < x.from;
    scene = { view: 'things', item: x.id, tier: Math.max(1, t, x.from) };
    return {
      jp: x.jp,
      name: x.name,
      body: [
        h('p', { class: 'dp-say', text: x.text }),
        x.perk
          ? h(
              'p',
              { class: 'hm-perk' + (mine ? ' on' : '') },
              h('b', { text: effect(x.perk) }),
              h('small', { text: mine ? 'Works now' : 'Once it stands here' }),
            )
          : h('p', { class: 'hm-perk' }, h('b', { text: 'No use at all' }), h('small', { text: 'And yet' })),
        sel.said ? h('p', { class: 'hm-says', text: sel.said }) : null,
        shut ? h('p', { class: 'dp-shut', text: `${lack}.` }) : null,
      ],
      foot: mine
        ? [
            h('p', { class: 'dp-yours', text: 'In its place' }),
            x.use ? button(x.use, () => useIt(x), { class: 'cm-primary', 'data-k': 'use' }) : null,
          ]
        : [
            button(
              `Buy it, ${yen(x.price)}`,
              () =>
                buy(x.name, x.price, () => done(H.buy(career, x.id), x.name + ' is in its place', 'thing-' + x.id, true), { key: 'buy' }),
              { class: 'cm-primary', 'data-k': 'buy', ...(lack ? { 'aria-disabled': 'true', why: lack } : {}) },
            ),
          ],
    };
  };
  const useIt = x => {
    if (x.id === 'jukebox') return act('radio');
    if (x.id === 'neon') {
      H.nextSign(st);
      return done({ ok: true }, '', 'use');
    }
    sel.n = (sel.n || 0) + 1;
    sel.said = x.said[sel.n % x.said.length];
    sound(x.id === 'cat' ? 'ok' : 'tick');
    draw('use');
  };
  const looks = () => {
    const [k, n] = [sel.look.slice(0, -1), +sel.look.slice(-1)],
      [name, jp, text] = H.LOOKS[k][n],
      on = H.look(st, k) === n && t,
      price = H.lookPrice(st, k, n);
    scene = { view: 'looks', item: k, looks: { [k]: n } };
    return {
      jp,
      name,
      body: [
        h('p', { class: 'dp-say', text }),
        h('dl', { class: 'dp-facts' }, fact('For', H.PARTS[k]), fact('Comes with step', String(n + 1))),
        !on && price ? note('Yours for good once it is paid for, whatever the step.') : null,
      ],
      foot: [
        on
          ? h('p', { class: 'dp-yours', text: 'As it is now' })
          : button(
              price ? `Buy it, ${yen(price)}` : 'Have it like this',
              () => {
                const fit = () => done(H.setLook(career, k, n), name + ' it is', 'look-' + sel.look, !!price);
                if (price) buy(name, price, fit, { key: 'look' });
                else fit();
              },
              { class: 'cm-primary', 'data-k': 'look', ...(t ? short(price) : { 'aria-disabled': 'true', why: 'Rent the lock-up first' }) },
            ),
      ],
    };
  };
  const T = tab === 'trophies' ? trophies(st) : null;
  const shelves = () => [
    [
      'medals',
      'Medals',
      'メダル',
      String(T.list.length),
      `${T.medals.gold} gold, ${T.medals.silver} silver, ${T.medals.bronze} bronze, out of ${T.events} events.`,
      '#ffc23a',
    ],
    [
      'bosses',
      'The five',
      '五人',
      `${T.bosses.filter(b => b.won).length}/5`,
      T.bosses
        .map(b => (b.won ? b.name : 'somebody you have not beaten'))
        .filter((v, i, a) => a.indexOf(v) === i)
        .join(', ') + '.',
      '#ff5a86',
    ],
    [
      'cups',
      'Night cups',
      '杯',
      `${T.cups.length}/${T.cupsAll}`,
      T.cups.map(c => c.name).join(', ') || 'The shelf is dusted and empty.',
      '#ffa53c',
    ],
    [
      'licences',
      'Licences',
      '免許',
      `${T.licences.filter(l => l.grade).length}/3`,
      T.licences
        .filter(l => l.grade)
        .map(l => `${l.name}, ${['', 'bronze', 'silver', 'gold'][l.grade]}`)
        .join('. ') || 'The driving school in Roppongi still has your seat.',
      '#5ad0ff',
    ],
    [
      'masters',
      'Known by heart',
      '愛車',
      String(T.masters.length),
      T.masters.map(c => `${nameOf(c.id)}, level ${c.level}`).join('. ') || 'A car you know well gets a plate here from level 5.',
      '#8fe0ff',
    ],
    [
      'areas',
      'Areas',
      '縄張り',
      String(T.areas.length),
      T.areaNames.join(', ') || 'Every area you take hangs its pennant under the vault.',
      '#7affa0',
    ],
  ];
  const wall = () => {
    scene = { view: 'trophies' };
    const list = shelves(),
      [, name, jp, n, text] = list.find(x => x[0] === sel.trophy) || list[0];
    return {
      jp,
      name,
      body: [
        h('p', { class: 'hm-count', text: n }),
        h('p', { class: 'dp-say', text }),
        note('The wall fills by itself with what you win.'),
      ],
      foot: [],
    };
  };
  const folk = (crew.members(st) || []).filter(id => RIVALS[id]);
  const circle = () => {
    scene = { view: 'crew' };
    const id = folk.includes(sel.who) ? sel.who : folk[0];
    return {
      jp: '仲間',
      name: id ? RIVALS[id].name : 'Empty chairs',
      body: [
        h('p', {
          class: 'dp-say',
          text: id
            ? 'Has a key, a mug and an opinion about your tyres.'
            : 'A low table and room for whoever drives with you. Nobody has a key yet.',
        }),
        note(
          folk.length
            ? `${folk.length} in your crew. Up to three are here at a time, the others are out driving.`
            : 'Rivals you have beaten may want to join.',
        ),
      ],
      foot: [button('Your crew', () => go('crew'), { class: 'cm-primary', 'data-k': 'crew' })],
    };
  };

  // ---------------------------------------------------------------- the cards
  const make = (k, pic, on, name, jp, state, o, again) => {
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
      pic,
      h('span', {}, h('b', { text: name }), h('small', { class: state.mine ? 'mine' : '', text: state.text })),
      jp ? h('i', { lang: 'ja', 'aria-hidden': 'true', text: jp }) : null,
    );
    if (!on) el.addEventListener('focus', () => keyed() && pick(o, k)); // with keys and pad the choice follows the focus
    return el;
  };
  const cards = {
    place: () =>
      H.STEPS.map((x, i) =>
        make(
          'step-' + (i + 1),
          arches(i + 1, i < t),
          step === i + 1,
          x.name,
          ROMAN[i + 1],
          i + 1 === t ? { text: 'You are here', mine: true } : i < t ? { text: 'Done', mine: true } : { text: yen(x.price), shut: i > t },
          { step: i + 1 },
          () => draw('grow'),
        ),
      ),
    cars: () => {
      const here = H.parked(st, Math.max(1, t)),
        all = [...here, ...Object.keys(st.cars).filter(id => !here.includes(id))],
        id = st.cars[sel.car] ? sel.car : st.current;
      return all.map(c =>
        make(
          'car-' + c,
          den.photo('car-' + c),
          c === id,
          nameOf(c),
          career.rating(c).class,
          c === st.current
            ? { text: 'You drive it', mine: true }
            : here.includes(c)
              ? { text: 'On show', mine: true }
              : { text: 'In storage' },
          { car: c, ...(here.includes(c) && c !== st.current ? { last: c } : {}) },
          () => draw('drive'),
        ),
      );
    },
    things: () =>
      H.THINGS.map(x =>
        make(
          'thing-' + x.id,
          den.photo(x.id),
          x.id === (H.THING[sel.thing] || H.THINGS[0]).id,
          x.name,
          H.KINDS[x.kind],
          H.has(st, x.id) ? { text: 'Here', mine: true } : t < x.from ? { text: `Step ${x.from}`, shut: true } : { text: yen(x.price) },
          { thing: x.id },
          () => draw(H.has(st, x.id) ? 'use' : 'buy'),
        ),
      ),
    looks: () =>
      Object.keys(H.LOOKS).flatMap(k =>
        H.LOOKS[k].map(([name], n) =>
          make(
            `look-${k}${n}`,
            swatch(k, n),
            sel.look === k + n,
            name,
            H.PARTS[k],
            t && H.look(st, k) === n
              ? { text: 'On', mine: true }
              : H.ownsLook(st, k, n)
                ? { text: 'Yours' }
                : { text: yen(H.lookPrice(st, k, n)) },
            { look: k + n },
            () => draw('look'),
          ),
        ),
      ),
    trophies: () =>
      shelves().map(([id, name, jp, n, , color]) =>
        make('won-' + id, big(n, color), id === sel.trophy, name, '', { text: jp }, { trophy: id }),
      ),
    crew: () =>
      folk.length
        ? folk.map(id =>
            make(
              'who-' + id,
              CUP_FACES.includes(id) ? cupFace(id) : big('友', '#ffb35c'),
              id === (folk.includes(sel.who) ? sel.who : folk[0]),
              RIVALS[id].name,
              '',
              { text: 'In your crew', mine: true },
              { who: id },
            ),
          )
        : [make('who-none', big('空', '#6a5a80'), true, 'Nobody yet', '', { text: 'Three chairs' }, {})],
  };

  show({ car: st.current, view: 'place' }); // into the place first: the cards want its pictures
  const it = { place, cars, things, looks, trophies: wall, crew: circle }[tab]();
  show({ car: st.current, bought: fresh, ...scene });
  fresh = false;
  const foot = payBar() || it.foot.filter(Boolean);
  return h(
    'section',
    { class: 'dp hm', role: 'dialog', 'aria-label': 'Your garage' },
    h(
      'header',
      { class: 'dp-head' },
      button('Back', () => back(), { class: 'cm-back', 'data-k': 'back', 'aria-label': 'Back' }),
      h('h2', {}, 'Your garage', h('small', { lang: 'ja', text: '秘密基地' })),
      h(
        'nav',
        { class: 'dp-tabs', 'aria-label': 'Your garage' },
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
      { class: 'dp-info cm-panel' },
      h('div', { class: 'dp-name' }, h('small', { lang: 'ja', text: it.jp }), h('h3', { text: it.name })),
      h('div', { class: 'cm-body dp-body' }, it.body),
      foot.length ? h('footer', { class: 'dp-foot' }, foot) : null,
    ),
    h('div', { class: 'dp-strip hm-' + tab, role: 'group', 'aria-label': TABS.find(x => x[0] === tab)[1] }, cards[tab]()),
  );
  /** What a step brings, in a few words */
  function newAt(n) {
    const list = H.THINGS.filter(x => x.from === n).map(x => x.name.toLowerCase());
    return `Brings ${[H.LOOKS.wall[n - 1][0], H.LOOKS.floor[n - 1][0], H.LOOKS.light[n - 1][0]].join(', ').toLowerCase()}${list.length ? `, and room for: ${list.join(', ')}` : ''}.`;
  }
}
let fresh = false; // something was just paid for: the lamps show it

/** Its part of the drive: one line, once, when the next step can be paid for */
export function create(E, camp, rise) {
  camp.den = den = new Den(camp);
  let wait = 20;
  return {
    step(dt) {
      if ((wait -= dt) > 0) return;
      wait = 5;
      if (camp.mode !== 'roam' || !camp.idle) return;
      const st = camp.career.state,
        n = H.news(st);
      if (!n) return;
      H.told(st, n);
      const s = H.STEPS[n - 1];
      rise.say({
        kind: 'home',
        jp: s.jp,
        title: n === 1 ? 'An arch of your own' : `Your garage: ${s.name.toLowerCase()}`,
        text: `${yen(s.price)}. ${n === 1 ? 'A lock-up under the railway is to let' : 'You can pay for the next step'}. Pause, Your rise`,
      });
      camp.save();
    },
  };
}
