// Dares on the road (`camp.dares`): when one comes up, the line, the pay, the switch in Settings, and what a rewind takes back.
// The kinds and their rules: js/dares.js. Styles: chain.css.
import * as R from './dares.js';
import { DOWN, PASS, GARAGE } from './net.js';

const KEY = 'mayonaka.dares',
  yen = n => '¥' + n.toLocaleString('en-US'),
  RARE = 4; // traffic cars about, below which nobody is dared to do something with them
const OTHERS = '#rumour:not([hidden]), #tip:not([hidden]), .notice:not([hidden])';

export function createDares(E, camp) {
  let el, // the line
    words,
    hot, // how many times the pay, in a chase
    mark,
    clock,
    bar,
    d = null, // the dare that is up
    rest = R.FIRST,
    row = 0,
    last = [], // the kinds of the last few
    hold = 0, // seconds the end of one stays
    touched = false,
    on = true,
    test = false; // a test asks for them under ?dev
  try {
    on = localStorage[KEY] !== 'off';
  } catch {}
  const q = { v: 0, kmh: 0, slide: 0, total: 0, wrong: false, wall: false, draft: 0, touched: false };
  const between = ([a, b]) => a + Math.random() * (b - a);

  function make() {
    const mk = (tag, cls, ...c) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      e.append(...c);
      return e;
    };
    const name = mk('span', '', '挑戦');
    name.lang = 'ja';
    el = mk(
      'div',
      '',
      mk('small', 'dr-head', name, ' Dare', (hot = mk('span', 'dr-hot')), (mark = mk('span', 'dr-mark'))),
      mk('div', 'dr-line', (words = mk('b')), (clock = mk('span', 'dr-clock'))),
      mk('div', 'dr-bar', (bar = mk('i'))),
    );
    el.id = 'dare';
    el.hidden = true;
    el.setAttribute('role', 'status');
    E.stage.append(el);
  }
  const set = (e, v) => e.textContent !== v && (e.textContent = v);
  const look = v => el.dataset.state !== v && (el.dataset.state = v);
  function hide() {
    hold = 0;
    if (el && !el.hidden) el.hidden = true;
  }
  /** Heat of the chase that is on, or 0 */
  const heat = () => (camp.police.busy ? camp.police.heat : 0);
  function draw() {
    if (!el) make();
    const live = d.t >= 0;
    look(live ? 'live' : 'up');
    set(words, d.text);
    set(mark, R.count(d) || (row ? `${row} in a row` : ''));
    const k = R.times(heat());
    set(hot, k > 1 ? `x${k} pay` : '');
    set(clock, live ? String(Math.ceil(Math.max(0, d.secs - d.t))) : '');
    const w = Math.round(R.share(d) * 100) + '%';
    if (bar.style.width !== w) bar.style.width = w;
  }
  function end(how) {
    if (how === 'gone') {
      hide();
      rest = between(R.IDLE);
    } else {
      rest = between(R.REST);
      hold = how === 'won' ? 2.6 : 1.8;
      look(how);
      set(clock, '');
      if (how === 'won') {
        const p = camp.career.dare(d.l, row++, heat());
        bar.style.width = '100%';
        set(words, 'Done');
        set(mark, `+${yen(p.cash)}, ${p.fans} fans`);
        E.P.sfx?.('bank');
        camp.save();
      } else {
        row = 0;
        set(hot, '');
        set(words, 'Missed it');
        set(mark, '');
      }
    }
    d = null;
  }
  /** What this place is good for */
  function place() {
    const { S } = E,
      far = camp.far;
    let busy = 0;
    for (const t of E.traffic) if (t.on) busy++;
    return {
      busy: busy >= RARE,
      open: S.di !== PASS && !far?.narrow,
      street: S.di === DOWN || S.di === 0 || S.di === 12 || S.di === 13,
      twoway: !far?.island && S.di !== PASS && !far?.narrow,
      draft: S.di < DOWN, // downtown and further out nobody is fast enough to sit behind
      grid: S.di === DOWN,
      train: far?.company != null,
      fresh: !camp.skill,
      top: camp.body.spec.gears.at(-1) * 3.6,
    };
  }
  const allowed = () =>
    on &&
    (!E.dev || test) &&
    camp.roaming && // with the police behind you too: then it pays more
    !camp.harm.out && // wrecked: the truck is on its way
    !camp.towing &&
    E.S.di !== GARAGE &&
    !camp.ramps.on &&
    !E.lesson?.() &&
    Object.keys(camp.career.state.done).length > 0;

  return {
    get on() {
      return on;
    },
    get now() {
      return d;
    },
    get row() {
      return row;
    },
    set(v) {
      on = !!v;
      if (!on) this.leave();
      try {
        localStorage[KEY] = on ? 'on' : 'off';
      } catch {}
    },
    /** Tests: let them come under ?dev, or put one up now. o: {k, level} */
    force(o = {}) {
      test = true;
      if (!o.k) return (rest = 0);
      const all = R.IDS.filter(k => k !== o.k);
      d = R.deal(
        { busy: 1, open: 1, twoway: 1, draft: 1, grid: 1, train: 1, fresh: 1, street: 0, top: 250, ...o.w },
        o.level || 0,
        () => 0,
        all,
      );
      hold = 0;
      draw();
      return d;
    },
    leave() {
      d = null;
      row = 0;
      rest = R.FIRST;
      hide();
    },
    /** The car has been put somewhere else: what was under way is off, and costs nothing */
    moved() {
      d = null;
      rest = Math.max(rest, 8);
      hide();
    },
    /** knock: harder than a brush (js/clean.js) */
    touch(v, knock) {
      if (knock) touched = true;
    },
    feat(name) {
      if (d) R.move(d, name);
    },
    step(dt) {
      const b = camp.body;
      if (hold > 0 && (hold -= dt) <= 0) hide();
      if (!allowed()) {
        touched = false;
        if (d) ((d = null), hide()); // a battle, a passenger: something else has come up
        rest = Math.max(rest, 12);
        return;
      }
      if (!d) {
        touched = false;
        if (b.speed > 8) rest -= dt;
        if (rest > 0 || hold > 0 || camp.near || document.querySelector(OTHERS)) return;
        d = R.deal(place(), R.levelOf(camp.career.chapter(), row), Math.random, last, camp.perk('dare'));
        last = [d.k, ...last].slice(0, 3);
        E.P.sfx?.('move');
        draw();
        el.hidden = false;
        return;
      }
      q.v = b.speed;
      q.kmh = b.speed * 3.6;
      q.slide = camp.dA || 0;
      q.total = camp.skill ? camp.skill.points * camp.skill.mult : 0;
      q.wrong = b.lat * Math.cos(b.psi) > 1.2 && b.speed > 18;
      q.wall = camp.moves.wall > 0;
      q.draft = camp.draft || 0;
      q.touched = touched;
      q.slip = camp.perk('slip');
      touched = false;
      const how = R.step(d, q, dt);
      draw();
      if (el.hidden !== E.busy()) el.hidden = E.busy();
      if (how) end(how);
    },
    /** js/rewind.js: the dare under way goes back with the car. One that is met stays met and paid */
    keep(r) {
      const live = r.value(d ? R.IDS.indexOf(d.k) * 10 + d.l : -1),
        at = d || {};
      const n = r.value(at.n ?? NaN),
        t = r.value(at.t ?? NaN),
        slow = r.value(at.slow || 0);
      if (!r.back || !d || live !== R.IDS.indexOf(d.k) * 10 + d.l) return;
      Object.assign(d, { n, t, slow, lost: false });
    },
  };
}
