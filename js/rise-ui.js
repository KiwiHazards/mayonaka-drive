// Your rise in the game: `camp.rise` hands everything that happens on to its seven parts (js/rise.js), the screens in the pause menu, the
// one line on the road, and races made on the fly for a part (events with `rise: 'turf'`: never in EVENTS, no medal, no best).
// A part's file (js/crew-ui.js and so on) exports `card`, `screen(kit)` and `create(E, camp)`. Styles: rise.css.
import * as R from './rise.js';
import { eventById } from './career.js';
import * as skills from './skills-ui.js';
import * as turf from './turf-ui.js';
import * as crew from './crew-ui.js';
import * as mastery from './mastery-ui.js';
import * as home from './home-ui.js';
import * as rep from './rep-ui.js';
import * as again from './again-ui.js';

const UI = { skills, turf, crew, mastery, home, rep, again };
export const SCREEN_IDS = Object.keys(UI);

/**
 * A race on the fly for a part. like: the id of an event whose place and course it borrows, or an object with di, s, dist (and road, course,
 * closed, rain, traffic). skill: how near the limit the rivals corner (0.8 easy, 0.86 even, 0.92 hard). hand: their car beside yours (0.93 even).
 * data: whatever the part wants back in done()
 */
export function race({ part, like, name, jp, rivals, type = 'duel', skill = 0.85, hand = 0.95, chapter = 3, data = {}, ...more }) {
  const from = typeof like === 'string' ? eventById(like) : like,
    { needFans, boss, reward, only, season, least, late, beside, hot, blurb, ...place } = from;
  return {
    closed: false,
    rain: false,
    traffic: 0.25,
    ...place,
    chapter,
    id: 'rematch-duel', // what music, notes and ghosts already know as a race of no event
    rise: part,
    type,
    name,
    jp,
    rivals,
    cls: null,
    fit: null,
    lift: 0,
    skill,
    hand,
    data,
    ...more,
  };
}

const LINE = 4.4; // seconds a line stays
export function createRise(E, camp) {
  const parts = {},
    state = () => camp.career.state,
    lines = [];
  let el = null,
    left = 0,
    all = null, // the perks, worked out again twice a second and after every change
    age = 0;
  const each = (f, ...a) => {
    for (const id in parts) parts[id][f]?.(...a);
  };
  function draw(l) {
    if (!el) {
      el = document.createElement('div');
      el.id = 'riseline';
      el.setAttribute('role', 'status');
      el.append(document.createElement('small'), document.createElement('b'), document.createElement('span'));
      E.stage.append(el);
    }
    const [small, b, span] = el.children;
    small.textContent = l.jp || '';
    small.lang = 'ja';
    b.textContent = l.title;
    span.textContent = l.text || '';
    el.dataset.kind = l.kind || '';
    el.hidden = false;
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
  }
  const rise = {
    parts,
    out: null, // what the last race of a part came to, for its result screen
    get on() {
      return !!camp.ev?.rise && camp.mode !== 'show';
    },
    /** A perk on the road: 0 but in free roam in your own car */
    perk(id) {
      if (camp.mode !== 'roam' || camp.battle.on || camp.jump.on || camp.tdrive.on || camp.school.on || camp.job?.patrol) return 0;
      return (all ||= R.perksOf(state()))[id] || 0;
    },
    /** Something was bought, learnt or won: the perks are worked out again at once */
    changed() {
      all = null;
    },
    /** One line on the road, one after another. {title, jp, text, kind}: kind is a part's id, for its colour */
    say(l) {
      if (lines.length < 6) lines.push(l);
    },
    begin: () => each('begin'),
    leave() {
      each('leave');
      lines.length = left = 0;
      if (el) el.hidden = true;
    },
    moved: () => each('moved'),
    touch: (v, knock) => each('touch', v, knock),
    feat: (name, pts, once) => each('feat', name, pts, once),
    /** What has happened, from js/career.js and the road: see the list in docs/tasks/60-rise.md */
    hear(kind, data) {
      each('hear', kind, data);
      all = null;
    },
    /** What a rewind takes back (js/rewind.js) */
    keep: r => each('keep', r),
    step(dt) {
      if ((age += dt) > 0.5) ((age = 0), (all = null));
      each('step', dt);
      if (left > 0) {
        if ((left -= dt) <= 0) el.hidden = true;
      } else if (lines.length && (camp.mode === 'roam' || camp.mode === 'run') && !E.busy()) {
        draw(lines.shift());
        left = LINE;
      }
    },
    /** A race for a part is about to run: their cars matched to yours */
    tune(spec, me, own, ev) {
      spec.power = (me.power / me.mass) * own.mass * ev.hand;
      spec.grip = me.grip * (ev.hand + 0.02);
      spec.aero = me.aero;
      spec.brake = me.brake;
      const top = me.gears.at(-1) / own.gears.at(-1);
      spec.gears = own.gears.map(g => g * top);
    },
    /** It is over. won: a duel won, a race won outright, anything else driven to its end */
    finish(ev, won, res) {
      const got = ev.type === 'race' ? won && camp.place === 1 : won;
      this.out = { part: ev.rise, ev, won: got, ...(parts[ev.rise]?.done?.(ev, got, res) || {}) };
      all = null;
      return this.out;
    },
  };
  for (const id in UI) parts[id] = UI[id].create(E, camp, rise) || {};
  camp.career.road = id => rise.perk(id); // money and fans of the open road (js/perks.js `cash`, `fans`)
  camp.career.tell = (kind, data) => rise.hear(kind, data);
  return rise;
}

// ---------------------------------------------------------------- menus
// kit: { career, camp, button, h, icon, panel, sound, say, pop, buy, payBar, render, go, act, close, back, save, focusNext, yen, num, badge,
//        rise (camp.rise), start(ev): fades into a race made by `race` }
const jpEl = (h, t) => h('small', { lang: 'ja', text: t });

/** In the pause menu: the button at the foot, and a way out of a race of one of the parts */
export function riseHub(hub, kit) {
  const { career, h, button, icon, go, act, sound, close } = kit,
    ids = SCREEN_IDS.filter(id => UI[id].card.alert(career)),
    lv = R.PARTS.skills.level(career.state);
  const strip = button(
    [
      'Your rise ',
      h('small', { text: `Level ${lv}` }),
      ids.length ? h('i', { class: 'rs-dot', title: UI[ids[0]].card.line(career), 'aria-label': 'Something new' }) : null,
    ],
    () => go('rise'),
    { class: 'rs-strip', 'data-k': 'rise' },
  );
  hub.querySelector('footer [data-k="road"]')?.after(strip);
  const ev = act('riseOn');
  if (!ev) return;
  const item = (label, jp, k, fn) => button([icon('duel'), h('span', { text: label }), jpEl(h, jp)], fn, { class: 'cm-item', 'data-k': k });
  hub.querySelector('.cm-menu').prepend(
    item('Start again', 'もう一度', 'again', () => kit.start(ev)),
    item('Quit the race', 'やめる', 'quit', () => {
      sound('back');
      close();
      act('quit');
    }),
  );
}

/** Your rise: a card for each part */
export function riseScreen(kit) {
  const { career, h, button, panel, go, back } = kit;
  return panel(
    'card',
    'Your rise',
    '成り上がり',
    [
      h(
        'div',
        { class: 'rs-grid' },
        SCREEN_IDS.map((id, i) => {
          const c = UI[id].card,
            share = c.share(career);
          return button(
            [
              h('span', { class: 'rs-kanji', lang: 'ja', 'aria-hidden': 'true', text: c.jp }),
              h('b', { text: c.name }),
              h('span', { class: 'rs-line', text: c.line(career) }),
              share == null
                ? null
                : h('span', { class: 'rs-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.round(share * 100)}%` })),
              c.alert(career) ? h('i', { class: 'rs-dot', 'aria-label': 'Something new' }) : null,
            ],
            () => go(id),
            { class: 'rs-card rs-' + id, 'data-k': id, 'data-first': i ? null : true },
          );
        }),
      ),
    ],
    button('Done', () => back(), { 'data-k': 'done' }),
  );
}
export const riseScreens = kitOf =>
  Object.fromEntries([['rise', () => riseScreen(kitOf())], ...SCREEN_IDS.map(id => [id, arg => UI[id].screen(kitOf(), arg)])]);

/** After a race of a part. out: from finish(): title, jp, lines [text], facts [[name, value]], again: may it be run again */
export function riseResult(out, kit) {
  const { h, button, panel, sound, close, act } = kit;
  return panel(
    'card',
    out.title || out.ev.name,
    out.jp || out.ev.jp,
    [
      h(
        'div',
        { class: 'cm-result rs-result rs-' + out.part },
        h('div', {}, h('strong', { text: out.head || (out.won ? 'You won' : 'You lost') }), out.sub ? h('span', { text: out.sub }) : null),
      ),
      out.art?.(kit) || null, // a picture of what it came to
      (out.lines || []).map(t => h('p', { text: t })),
      out.facts?.length
        ? h(
            'dl',
            { class: 'cm-facts' },
            out.facts.map(([k, v], i) => h('div', { class: i ? '' : 'cm-money' }, h('dt', { text: k }), h('dd', { text: v }))),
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
      out.won || out.again === false ? null : button('Try again', () => kit.start(out.ev), { 'data-k': 'retry' }),
    ],
    { back: false },
  );
}
