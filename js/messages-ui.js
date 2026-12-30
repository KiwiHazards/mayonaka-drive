// The answering machine on screen: the card on the road when a message comes, the Messages screen, what a rematch ends with,
// and the little the campaign has to know of all that (createMail). The words and the rules are in messages.js. Styles: messages.css.
import * as M from './messages.js';
import { RIVALS } from './career.js';
import { PAINTS } from './fleet.js';
import { RACE } from './slips.js';
import { shadowMail } from './shadow-drive.js';

const LIFT = [-0.047, -0.046, -0.046]; // a rival's engine and grip in the first, second and third rematch, on top of a pink slips race
const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
};
const jp = t => mk('small', { lang: 'ja', textContent: t });
const yen = n => '¥' + Math.round(n).toLocaleString('en-US');

/** A name stamp in the colour of their car: the first character of their name */
export function stamp(id) {
  const r = RIVALS[id],
    el = mk('span', { className: 'mail-stamp', lang: 'ja', textContent: r.jp[0] });
  el.setAttribute('aria-hidden', 'true');
  el.style.setProperty('--paint', PAINTS[r.look.paint].hex);
  return el;
}

/** The card for a new message, as the other cards on the road: small, and goes by itself */
function createNote(stage) {
  const el = mk('button', { type: 'button', id: 'mailnote', className: 'notice', hidden: true });
  let left = 0;
  const close = () => {
    left = 0;
    el.hidden = true;
  };
  el.onclick = () => {
    el.blur();
    close();
  };
  stage.append(el);
  return {
    show(m) {
      left = 10;
      el.replaceChildren(
        stamp(m.r),
        mk(
          'span',
          {},
          mk('b', {}, 'A message ', jp('伝言')),
          mk('em', { textContent: RIVALS[m.r].name }),
          mk('small', {
            textContent: m.o ? 'A rematch is on offer. See the menu.' : 'Open the menu to hear it.',
          }),
        ),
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
const otherCard = () => document.querySelector('#rumour:not([hidden]), #tip:not([hidden]), .notice:not([hidden]):not(#mailnote)');

/** What the campaign asks of the answering machine. C is the Campaign */
export function createMail(C) {
  let note = null,
    calm = 0;
  const state = () => C.career.state;
  return {
    out: null,
    /** A rematch is on the road */
    get on() {
      return !!C.ev?.mail && C.mode !== 'show';
    },
    start(id) {
      const s = state();
      if (C.battle.on || C.slips.on || !M.offerFrom(s, id)) return false;
      C.start(M.raceFor(id, M.won(s, id)));
      return true;
    },
    /** The rival has learnt: their car is matched to yours, and a little better each time you have won */
    tune(spec, me, own, ev) {
      const hand = (RACE.hand[state().current] ?? 0.93) + LIFT[ev.mail - 1];
      spec.power = (me.power / me.mass) * own.mass * hand;
      spec.grip = me.grip * (hand + 0.02);
      spec.aero = me.aero;
      spec.brake = me.brake;
      const top = me.gears.at(-1) / own.gears.at(-1);
      spec.gears = own.gears.map(g => g * top);
    },
    /** A race is over, any kind. ids default to the rivals on the road */
    raced(ev, youWon, ids) {
      if (ev?.mail) return (this.out = M.result(state(), ev.rivals[0], youWon));
      ids ||= [...C.rivals]
        .filter(r => !r.cop) // the police of a pursuit race write to nobody
        .sort((a, b) => b.gone - a.gone)
        .map(r => r.r.id);
      M.raced(state(), ids, ev?.type === 'race' ? C.place === 1 : ev?.type === 'pursuit' ? youWon && C.place === 1 : youWon);
    },
    step(dt) {
      const s = state();
      if (!s.mail) return note?.close();
      const driving = C.body.speed > 3;
      if (driving && C.mode !== 'show') M.drove(s, dt);
      const free = C.idle && !C.finds.busy && !otherCard();
      calm = free ? calm + dt : 0;
      if (note?.open && !M.unread(s)) note.close(); // heard already
      note?.step(dt, free);
      // a few quiet seconds on the road first
      if (!note?.open && calm > 5 && driving) {
        const m = M.deliver(s);
        if (!m) return;
        C.save();
        (note ||= createNote(C.E.stage)).show(m);
        note.step(0, true);
        C.E.sfx?.('skill');
      }
    },
    leave() {
      note?.close();
      calm = 0;
    },
  };
}

// ---------------------------------------------------------------- menus. kit: what menu.js lends
/** In the pause menu: Messages once there is one, and a way out of a rematch */
export function mailHub(hub, { career, button, h, icon, go, act, close, sound }) {
  const s = career.state,
    menu = hub.querySelector('.cm-menu');
  if (s.mail?.box.length || s.shadow?.told) {
    const n = M.unread(s),
      b = button(
        [
          icon('star'),
          h('span', { text: 'Messages' }),
          n ? h('b', { class: 'mail-count' }, String(n), h('i', { text: ' new' })) : null,
          jp('留守電'),
        ],
        () => go('messages'),
        { class: 'cm-item', 'data-k': 'messages' },
      );
    menu.insertBefore(b, menu.querySelector('[data-k="records"]'));
  }
  const id = act('rematchOn');
  if (!id) return;
  const item = (label, k, fn) =>
    button([icon('duel'), h('span', { text: label }), jp(k === 'quit' ? 'やめる' : 'もう一度')], fn, { class: 'cm-item', 'data-k': k });
  menu.prepend(
    item('Restart the rematch', 'again', () => {
      sound('ok');
      close();
      act('rematch', id);
    }),
    item('Quit the rematch', 'quit', () => {
      sound('back');
      close();
      act('quit');
    }),
  );
}

const metres = d => (d / 1000).toFixed(1) + ' km';
/** The Messages screen, newest first. Opening it marks them read; which were new is remembered while it is up */
let fresh = new Set();
export function mailScreen({ career, button, h, panel, sound, back, close, act, render, save }) {
  const s = career.state;
  if (M.unread(s)) {
    fresh = new Set(s.mail.box.filter(m => m.u).map(m => m.n));
    M.read(s);
    save();
  }
  const offer = m => {
    const level = M.won(s, m.r),
      pay = M.prize(m.r, level),
      busy = act('rematchBusy');
    return h(
      'div',
      { class: 'mail-offer' },
      h(
        'p',
        {},
        h('b', {}, `Rematch ${level + 1} of ${M.WINS} `, jp('再戦')),
        h('small', { text: `${M.placeName(m.r)}, ${metres(M.distance(m.r))}. Win ${yen(pay.cash)}. Losing costs nothing.` }),
      ),
      button(
        'Accept',
        () => {
          sound('ok');
          close();
          act('rematch', m.r);
        },
        { class: 'cm-primary', 'data-k': 'accept-' + m.n, 'aria-disabled': busy ? 'true' : null, why: busy },
      ),
      button(
        'Not now',
        () => {
          sound('back');
          M.decline(s, m.n);
          save();
          render();
        },
        { 'data-k': 'no-' + m.n },
      ),
    );
  };
  return panel(
    'card',
    'Messages',
    '留守電',
    [
      h('p', { class: 'cm-note mail-note', text: 'The answering machine at Night Owl Tuning. Any phone will play it.' }),
      shadowMail(career, h),
      M.inbox(s).map(m =>
        h(
          'article',
          { class: 'mail' + (m.o ? ' offers' : ''), tabindex: m.o ? null : '0', 'data-k': m.o ? null : 'mail-' + m.n },
          stamp(m.r),
          h(
            'div',
            {},
            h('h3', {}, RIVALS[m.r].name, ' ', jp(RIVALS[m.r].jp), fresh.has(m.n) ? h('b', { class: 'mail-count', text: 'New' }) : null),
            M.lines(m).map(t => h('p', { text: t })),
            m.o ? offer(m) : null,
          ),
        ),
      ),
    ],
    button('Done', () => back(), { 'data-k': 'done', 'data-first': true }),
  );
}

/** After a rematch */
export function mailResult(r, { career, button, h, panel, sound, close, act }) {
  const rival = RIVALS[r.r],
    open = !!M.offerFrom(career.state, r.r),
    done = () => {
      sound('ok');
      close();
      act('resume');
    };
  return panel(
    'card',
    'Rematch',
    '再戦',
    [
      h(
        'div',
        { class: 'cm-result mail-result' },
        stamp(r.r),
        h('div', {}, h('strong', { text: r.won ? 'You won' : 'You lost' }), h('span', { text: 'Against ' + rival.name })),
      ),
      r.won ? h('p', { text: `“${rival.after}”` }) : null,
      r.won
        ? h(
            'dl',
            { class: 'cm-facts' },
            h('div', { class: 'cm-money' }, h('dt', { text: 'Money' }), h('dd', { text: '+' + yen(r.cash) })),
            h('div', {}, h('dt', { text: 'Fans' }), h('dd', { text: '+' + r.fans.toLocaleString('en-US') })),
          )
        : null,
      h('p', {
        class: 'cm-note',
        text: !r.won
          ? 'Nothing lost. The offer stands, on the answering machine.'
          : r.last
            ? `That was the third. ${rival.name} has a mark by their name in Records.`
            : `${r.n} of ${M.WINS}. You may hear from them again.`,
      }),
    ],
    [
      button('Next', done, { class: 'cm-primary', 'data-k': 'next', 'data-first': true }),
      open
        ? button(
            'Try again',
            () => {
              sound('ok');
              close();
              act('rematch', r.r);
            },
            { 'data-k': 'retry' },
          )
        : null,
    ],
    { back: false },
  );
}

/** In Records: rematches won against each rival, once there are any */
export function mailRecords({ career, h }) {
  const s = career.state,
    ids = Object.keys(RIVALS).filter(id => M.won(s, id));
  if (!ids.length) return null;
  return [
    h('h3', { text: 'Rematches' }),
    h(
      'ul',
      { class: 'cm-list' },
      ids.map(id => {
        const n = M.won(s, id),
          all = n >= M.WINS;
        return h(
          'li',
          {},
          h('span', {}, RIVALS[id].name, h('small', { text: all ? 'Their story is told' : RIVALS[id].crew })),
          all ? stamp(id) : h('i'),
          h('b', { text: `${n} of ${M.WINS}` }),
        );
      }),
    ),
  ];
}
