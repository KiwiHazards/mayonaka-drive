// Night cups in the game: a round from its start line to the points (class CupRun, camp.cup), the Cups screen, the table after a round,
// Records, and the cups on the shelf at Night Owl Tuning. Rules, rounds and the save: cups.js. Styles: cups.css.
import * as K from './cups.js';
import { CAR_STATS, RIVALS } from './career.js';
import { courseLegs, routeLine } from './gps.js';
import { ROAD } from './net.js';
import { canvas } from './pixels.js';
import { cupFace } from './cup-faces.js';
import { Mesher } from './kit.js';
import { RACE, pay as byRules } from './rules.js';
import { NAMES } from './harm.js';

const { CUP, CUPS, PLACES } = K,
  yen = n => '¥' + Math.round(n).toLocaleString('en-US'),
  num = n => Math.round(n).toLocaleString('en-US');

// ---------------------------------------------------------------- on the road
/** C is the Campaign */
export class CupRun {
  constructor(C) {
    this.C = C;
    this.running = null; // {n, round} of the round on the road
    this.out = null; // what the last round came to
    this.owed = null; // the end of a cup nobody has seen yet: shown at the next quiet moment
    this.off = [];
    const mark = leaving => () => this.mark(leaving);
    globalThis.addEventListener?.('pagehide', mark(true));
    globalThis.addEventListener?.('pageshow', mark(false));
  }
  get state() {
    return this.C.career.state;
  }
  /** The cup in the save, while one of its rounds is on the road */
  get now() {
    const s = this.state.cup,
      r = this.running;
    return r && s?.n === r.n && s.done.length + 1 === r.round ? s : null;
  }
  get on() {
    return !!this.now;
  }
  /** Would leaving now cost the round? */
  get live() {
    return !!this.now?.live;
  }
  /** Line up for the next round, in the car of the cup. False if that is not possible now */
  start() {
    const C = this.C,
      s = this.state.cup;
    if (!s || C.slips.on || C.battle.on || !['roam', 'show', 'done'].includes(C.mode) || K.refuses(C.career, CUP[s.id], s.car))
      return false;
    C.career.select(s.car);
    this.out = null;
    C.start(K.raceFor(this.state));
    if (C.damageMode === 'full') K.giveHarm(this.state, C.harm); // what the last round left on the car
    this.running = { n: s.n, round: s.done.length + 1 };
    C.save();
    return true;
  }
  step() {
    const s = this.now,
      C = this.C;
    if (s && !s.live && C.mode === 'run') {
      s.live = 1; // from here on, leaving is leaving the round
      C.save();
    }
    if (this.owed && C.mode === 'roam' && C.idle) {
      const o = this.owed;
      this.owed = null;
      C.E.showResults({ cup: { id: o.id } }, { cup: o });
    }
  }
  /** The page is being closed, or has come back */
  mark(leaving) {
    const s = this.now;
    if (!s?.live) return;
    if (leaving) (this.wear(), (s.left = 1));
    else delete s.left;
    this.C.save();
    this.C.E.flush?.();
  }
  /** The damage of this round stays on the car until somebody is paid for it */
  wear() {
    if (this.C.damageMode === 'full') K.keepHarm(this.state, this.C.harm);
  }
  /** Who finished where, 0 is you */
  order(ok) {
    const C = this.C,
      ev = C.ev;
    if (ev.type !== 'race') return K.byTime(ok ? C.time : null, ev.times);
    const ids = CUP[ev.cup.id].field.map(f => f[0]),
      list = [...C.rivals].sort((a, b) => (a.done || Infinity) - (b.done || Infinity) || b.gone - a.gone).map(r => ids.indexOf(r.r.id) + 1);
    list.splice(ok ? C.place - 1 : list.length, 0, 0); // a wreck is last, wherever it happened
    return list.join('');
  }
  /** Over the line, or out of time: points and money are written now, before anything else can happen */
  finish(ok) {
    const s = this.now,
      ev = this.C.ev;
    if (!s) return (this.out = null);
    const order = this.order(ok);
    this.wear();
    this.running = null;
    this.out = K.settle(this.state, order, this.C.career.payPct(RACE));
    if (ev.times && ok) this.out.time = this.C.time;
    if (ev.times) this.out.times = ev.times;
    this.C.save();
    return this.out;
  }
  /** The round was left: quit, title, or anything else that clears the road */
  left() {
    const s = this.now;
    this.running = null;
    if (!s) return;
    if (!s.live) return this.C.E.pop('Round not started. Nothing lost.', 'warn');
    this.wear();
    const out = K.settle(this.state, null, this.C.career.payPct(RACE));
    this.C.save();
    this.C.E.pop(`You left round ${out.round}. No points.`, 'bad');
    if (out.end) this.owed = out;
  }
  /** The whole save was swapped under a running round: stop it */
  replaced() {
    this.owed = null;
    if (this.running && !this.now) {
      this.running = null;
      this.C.roam();
    }
  }
  /** A line to show once, if a round was settled as the save was loaded */
  news() {
    const n = this.C.career.cupNews;
    this.C.career.cupNews = null;
    if (!n) return null;
    if (n.end) this.owed = n;
    return `You left round ${n.round} of the ${CUP[n.id].name}. No points for it.`;
  }
  /** For the HUD: what stands over the race */
  head(ev) {
    const { id, round, of } = ev.cup,
      name = CUP[id].name;
    return ev.rounds > 1 ? `${name} ${round}/${of}` : `${name}, round ${round} of ${of}`; // the lap stands beside it
  }
}

// ---------------------------------------------------------------- pictures
/** Lines of a round on the plan: all of its road, and the part that is driven */
function lines(r) {
  if (r.kind === 'ring') {
    const lap = 6420;
    return [routeLine({ legs: courseLegs(r, 0, lap) }), routeLine({ legs: courseLegs(r, 0, Math.min(lap, r.dist)) })];
  }
  const p = ROAD[r.road].path,
    pts = [];
  if (r.kind === 'street') {
    const at = (a, b) => {
      const s = ROAD[a].cross.find(c => c.road === b).s;
      return ROAD[a].path.pos(s, 0);
    };
    const start = p.pos(r.s, 0);
    pts.push([start.x, start.z]);
    for (let i = 0; i + 1 < r.course.length; i++) {
      const q = at(r.course[i], r.course[i + 1]);
      pts.push([q.x, q.z]);
    }
    pts.push([start.x, start.z]);
  } else
    for (let k = 0; k <= 160; k++) {
      const q = p.pos(r.s + ((r.to.s - r.s) * k) / 160, 0);
      pts.push(r.kind === 'garage' ? [q.x, q.z * 0.42 - q.y * 2.6] : [q.x, q.z]);
    }
  return [pts, pts];
}
const drawn = {};
/** A round's road as a small picture */
function roadPicture(r, color, key, dim) {
  const id = key + (dim ? '-' : ''),
    W = 60,
    H = 44;
  drawn[id] ||= canvas(W, H, g => {
    const [all, part] = lines(r),
      xs = all.map(p => p[0]),
      ys = all.map(p => p[1]),
      x0 = Math.min(...xs),
      y0 = Math.min(...ys),
      w = Math.max(...xs) - x0,
      h = Math.max(...ys) - y0,
      k = Math.min((W - 12) / w, (H - 12) / h),
      X = x => Math.round((W - w * k) / 2 + (x - x0) * k),
      Y = y => Math.round((H - h * k) / 2 + (y - y0) * k),
      sky = r.rain ? ['#131c30', '#1c2c44'] : ['#1a1026', '#2a1838'];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        g.fillStyle = sky[y / H > 0.3 + ((x * 7 + y * 3) % 8) / 20 ? 1 : 0];
        g.fillRect(x, y, 1, 1);
      }
    if (r.kind === 'street' || r.kind === 'town') {
      g.fillStyle = '#3a2450';
      for (let y = 3; y < H; y += 7) for (let x = 3; x < W; x += 8) g.fillRect(x, y, 6, 5);
    }
    if (r.kind === 'coast') {
      g.fillStyle = '#1e5a78';
      for (let y = H - 16; y < H; y += 4) for (let x = (y * 3) % 7; x < W; x += 9) g.fillRect(x, y, 4, 1);
    }
    if (r.kind === 'snow') {
      g.fillStyle = '#dfe8f4';
      for (let i = 0; i < 34; i++) g.fillRect((i * 29) % W, (i * 13) % H, 1, 1);
    }
    const trace = (pts, size, c) => {
      g.fillStyle = c;
      let [px, py] = [X(pts[0][0]), Y(pts[0][1])];
      for (const p of pts) {
        const nx = X(p[0]),
          ny = Y(p[1]),
          n = Math.max(1, Math.abs(nx - px), Math.abs(ny - py));
        for (let i = 0; i <= n; i++)
          g.fillRect(Math.round(px + ((nx - px) * i) / n) - (size >> 1), Math.round(py + ((ny - py) * i) / n) - (size >> 1), size, size);
        [px, py] = [nx, ny];
      }
    };
    trace(all, 4, '#0a0612');
    trace(all, 2, '#6a5680');
    trace(part, 2, dim ? '#8a7a98' : color);
    const [sx, sy] = part[0],
      [ex, ey] = part.at(-1);
    g.fillStyle = '#ffffff';
    g.fillRect(X(ex) - 2, Y(ey) - 2, 4, 4);
    g.fillStyle = '#5ce8a0';
    g.fillRect(X(sx) - 2, Y(sy) - 2, 4, 4);
    if (r.rain) {
      g.fillStyle = '#8fc0e8';
      for (let i = 0; i < 26; i++) {
        const x = (i * 23) % W,
          y = (i * 17) % H;
        g.fillRect(x, y, 1, 2);
      }
    }
    if (r.dark) {
      g.fillStyle = '#e6dcff';
      g.fillRect(W - 11, 4, 5, 7);
      g.fillRect(W - 12, 5, 7, 5);
    }
  });
  const c = canvas(W, H, g => g.drawImage(drawn[id], 0, 0));
  c.setAttribute('aria-hidden', 'true');
  return c;
}
const mixHex = (a, b, t) => {
  const p = [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t));
  return '#' + p.map(v => v.toString(16).padStart(2, '0')).join('');
};
/** Half widths of a cup from the rim down to the foot, one per row. Each cup has its own shape */
const SHAPE = {
  sodium: [11, 11, 11, 10, 10, 10, 9, 9, 8, 7, 6, 4, 2, 2, 2, 3, 5, 7, 7],
  neon: [12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 2, 2, 2, 3, 5, 7, 7],
  touge: [8, 8, 8, 8, 9, 9, 10, 10, 10, 9, 8, 6, 3, 2, 2, 3, 5, 7, 7],
  wangan: [13, 13, 12, 12, 11, 9, 7, 5, 3, 2, 2, 2, 2, 2, 2, 3, 5, 8, 8],
  moonrise: [9, 10, 11, 12, 12, 12, 12, 11, 10, 9, 7, 4, 2, 2, 3, 4, 6, 8, 8],
  oldtown: [6, 8, 10, 11, 12, 12, 12, 12, 11, 10, 8, 5, 3, 2, 2, 3, 5, 7, 7], // round, as a paper lantern
  snowsea: [12, 12, 12, 11, 9, 8, 7, 7, 8, 8, 6, 4, 2, 2, 2, 3, 6, 9, 9],
};
/** A cup in pixels, or its shadow while it has not been won */
export function trophy(id, won = true) {
  const cup = CUP[id],
    S = SHAPE[id],
    W = 40,
    H = 40,
    c = canvas(W, H, g => {
      const put = (x, y, w, h, col) => {
          g.fillStyle = won ? col : '#0c0716';
          g.fillRect(x, y, w, h);
        },
        dark = mixHex(cup.color, '#1a0a20', 0.62),
        mid = mixHex(cup.color, '#1a0a20', 0.24),
        light = mixHex(cup.color, '#ffffff', 0.62);
      const cx = 20,
        top = 6;
      // handles
      for (const s of [-1, 1])
        for (const [x, y] of [
          [0, 2],
          [1, 2],
          [2, 2],
          [3, 3],
          [4, 4],
          [4, 5],
          [4, 6],
          [3, 7],
          [2, 8],
          [1, 9],
          [0, 9],
        ])
          put(cx + s * (S[y] + x) - (s < 0 ? 1 : 0), top + y, 2, 2, s < 0 ? mid : dark);
      S.forEach((w, y) => {
        for (let x = -w; x < w; x++) {
          const u = (x + w) / (2 * w);
          put(cx + x, top + y, 1, 1, u < 0.14 ? mid : u < 0.32 ? light : u < 0.66 ? cup.color : u < 0.84 ? mid : dark);
        }
      });
      put(cx - S[0], top, S[0] * 2, 1, light);
      put(cx - 9, 25, 18, 3, '#4a2c20');
      put(cx - 11, 28, 22, 7, '#33191a');
      put(cx - 11, 28, 22, 1, '#7a4a34');
      put(cx - 6, 30, 12, 3, '#d8b060');
      if (!won) return;
      g.fillStyle = '#ffffff';
      g.fillRect(cx - S[3] + 3, top + 2, 1, 4);
      if (id === 'moonrise') {
        g.fillStyle = '#5a4a8a';
        g.fillRect(cx - 2, top + 4, 5, 5);
        g.fillStyle = '#fff6d8';
        g.fillRect(cx - 1, top + 4, 3, 5);
        g.fillRect(cx - 2, top + 5, 5, 3);
      }
    });
  c.className = 'cup-trophy';
  c.setAttribute('aria-hidden', 'true');
  return c;
}

// ---------------------------------------------------------------- menus. kit: what menu.js lends
const jp = (h, t) => h('small', { lang: 'ja', text: t });
const pts = n => (n === 1 ? '1 point' : n + ' points');
/** In the pause menu: Cups, or the way out of a round */
export function cupHub(hub, { career, button, h, icon, go, act, close, sound, say }) {
  const nav = hub.querySelector('.cm-menu'),
    s = career.state.cup,
    on = act('cupOn');
  if (!on) {
    if (act('racing') || act('slipRace') || act('rematchOn') || act('battling')) return;
    const b = button(
      [
        icon('star'),
        h('span', { text: 'Cups' }),
        s ? h('b', { class: 'cup-count', text: `${s.done.length + 1} of ${CUP[s.id].rounds.length}` }) : null,
        jp(h, '杯'),
      ],
      () => go('cups'),
      { class: 'cm-item', 'data-k': 'cups' },
    );
    return nav.insertBefore(b, nav.querySelector('[data-k="records"]'));
  }
  for (const k of ['map', 'garage', 'setup', 'dealer', 'legends', 'nightly', 'casual', 'ending', 'rumours', 'messages'])
    nav.querySelector(`[data-k="${k}"]`)?.remove();
  const twice = (b, sure, fn) => {
    let armed = !on.live; // before the start there is nothing to lose
    const words = b.querySelector('span') || b;
    b.onclick = () => {
      if (!armed) {
        armed = true;
        sound('deny');
        words.textContent = sure;
        return say(sure);
      }
      sound('back');
      close();
      fn();
    };
    return b;
  };
  const sign = [icon('player'), h('span', { text: on.live ? 'Leave the round' : 'Leave the start' }), jp(h, 'やめる')];
  nav.prepend(
    twice(
      button(sign, () => {}, { class: 'cm-item', 'data-k': 'quit' }),
      'No points. Press again',
      () => act('quit'),
    ),
  );
  const title = hub.querySelector('[data-k="title"]');
  title.replaceWith(
    twice(
      button('Leave to title', () => {}, { 'data-k': 'title' }),
      'Leave the round and go?',
      () => act('toTitle'),
    ),
  );
}

/** The table, best first */
function standings(h, cup, done, last) {
  return h(
    'table',
    { class: 'cup-table' },
    h('caption', { class: 'cup-out', text: `Points after round ${done.length}` }),
    h(
      'thead',
      {},
      h(
        'tr',
        {},
        h('th', { scope: 'col', text: '' }),
        h('th', { scope: 'col', text: 'Driver' }),
        h('th', { scope: 'col', class: 'cup-each', text: 'Rounds' }),
        h('th', { scope: 'col', text: 'Points' }),
        h('th', { scope: 'col', text: 'Gap' }),
      ),
    ),
    h(
      'tbody',
      {},
      K.table(done).map(r => {
        const id = r.who ? cup.field[r.who - 1][0] : null;
        return h(
          'tr',
          { class: r.who ? '' : 'you' },
          h('td', { text: String(r.place) }),
          h(
            'th',
            { scope: 'row' },
            id ? cupFace(id) : h('i', { class: 'cup-me', 'aria-hidden': 'true' }),
            h('span', { text: K.nameOf(cup, r.who) }),
          ),
          h(
            'td',
            { class: 'cup-each' },
            r.places.map(p => h('i', { class: p < 3 && p >= 0 ? 'p' + p : '', text: p < 0 ? '-' : String(p + 1) })),
          ),
          h('td', {}, h('b', { text: String(r.points) }), last ? h('small', { text: ' +' + (K.POINTS[r.places.at(-1)] || 0) }) : null),
          h('td', { text: r.gap ? '-' + r.gap : '' }),
        );
      }),
    ),
  );
}
const quote = (h, q) =>
  q
    ? h(
        'div',
        { class: 'cup-quote' },
        cupFace(q.id),
        h(
          'p',
          {},
          h('b', { text: `${RIVALS[q.id].name}, just ${q.ahead ? 'in front of' : 'behind'} you` }),
          h('span', { text: `“${q.text}”` }),
        ),
      )
    : null;
const wetWord = r =>
  [r.rain ? 'rain' : '', r.dark ? 'no street lamps' : '', r.type === 'time' ? 'against the clock' : ''].filter(Boolean).join(', ');
const roundLine = r => `${(r.dist / 1000).toFixed(1)} km${wetWord(r) ? ', ' + wetWord(r) : ''}`;
const rounds = (h, cup, done) =>
  h(
    'ol',
    { class: 'cup-rounds' },
    cup.rounds.map((r, i) => {
      const p = done && i < done.length ? done[i].indexOf('0') : null;
      return h(
        'li',
        { class: done && i === done.length ? 'next' : p !== null ? 'gone' : '', title: r.name },
        roadPicture(r, cup.color, cup.id + i, p !== null),
        h('span', {}, r.name, ' ', jp(h, r.jp)),
        h('small', { text: p === null ? roundLine(r) : p < 0 ? 'Left' : `${PLACES[p]}, ${pts(K.POINTS[p])}` }),
      );
    }),
  );
const field = (h, cup, state) =>
  h(
    'ul',
    { class: 'cup-field' },
    cup.field.map(([id, form]) =>
      h(
        'li',
        {},
        cupFace(id),
        h(
          'span',
          {},
          RIVALS[id].name,
          h('small', { text: CAR_STATS[RIVALS[id].car].name }),
          h('small', { class: 'form', text: K.FORM[form].text }),
        ),
      ),
    ),
  );

/** The next round's button: it says why when it cannot be driven */
function nextButton({ career, button, act, sound, close }, props = {}) {
  const s = career.state.cup,
    cup = CUP[s.id],
    why = K.refuses(career, cup, s.car) || act('cupBusy');
  return button(
    s.done.length ? `Next round: ${cup.rounds[s.done.length].name}` : `Drive round 1: ${cup.rounds[0].name}`,
    () => {
      sound('ok');
      act('cupRound');
    },
    { class: 'cm-primary', 'data-k': 'cup-next', 'aria-disabled': why ? 'true' : null, why, ...props },
  );
}
/** What the last rounds left on the car, and the mechanics' prices. One press asks, the second pays */
function repairs(kit) {
  const { career, button, h, act, sound, say, pop, save, render } = kit,
    list = act('cupHarm') ? K.bill(career.state) : [];
  if (!list.length) return null;
  const all = list.reduce((a, x) => a + x.cost, 0),
    pick = (key, part, words, cost) => {
      const short = career.state.cash < cost,
        on = armed === key;
      return button(
        on ? `Pay ${yen(cost)}` : `${words}: ${yen(cost)}`,
        () => {
          if (!on) {
            armed = key;
            sound('ok');
            say(`${words} for ${yen(cost)}?`);
            return render();
          }
          armed = '';
          const r = K.repair(career, part);
          if (!r.ok) return (sound('deny'), pop(r.why, 'warn'));
          save();
          sound('buy');
          say('Repaired');
          render();
        },
        { 'data-k': key, class: on ? 'cm-primary' : '', 'aria-disabled': short ? 'true' : null, why: 'Not enough money' },
      );
    };
  return h(
    'div',
    { class: 'cup-harm' },
    h('b', {}, 'Damage on the car ', jp(h, '修理')),
    h('p', {
      text:
        list
          .slice(0, 5)
          .map(x => `${NAMES[x.part][0]} ${Math.round(x.n * 100)}%`)
          .join(', ') + (list.length > 5 ? ' and more' : ''),
    }),
    h('small', { text: 'It stays on for the next round unless you pay the cup’s mechanics.' }),
    h(
      'div',
      { class: 'cm-actions' },
      pick('cup-fix', null, 'Repair everything', all),
      list.length > 1 ? pick('cup-fix1', list[0].part, `Only the ${NAMES[list[0].part][0].toLowerCase()}`, list[0].cost) : null,
    ),
  );
}
let armed = ''; // which button waits for its second press
export const cupCalm = () => (armed = '');
export function cupScreen(kit) {
  const { career, button, h, panel, sound, act, render, save, say, pop } = kit,
    st = career.state,
    s = st.cup,
    car = st.current;
  const twice = (key, label, sure, run, props = {}) =>
    button(
      armed === key ? sure : label,
      () => {
        if (armed !== key) {
          armed = key;
          sound('deny');
          say(sure);
          return render();
        }
        armed = '';
        run();
      },
      { 'data-k': key, ...props },
    );
  const enter = cup => {
    armed = '';
    const r = K.enter(career, cup.id, st.current, Math.random() * 1e6);
    if (!r.ok) return (sound('deny'), pop(r.why, 'warn'));
    save();
    sound('ok');
    act('cupRound');
  };
  const card = cup => {
    const wait = K.waits(career, cup),
      mine = s?.id === cup.id,
      rec = st.cups?.[cup.id],
      won = !!rec?.[2],
      why = wait || (car ? K.refuses(career, cup, car) : 'Choose a car first') || act('cupBusy'),
      pay = [1, 2, 3].map(p => yen(byRules(K.prize(st, cup, p).cash, career.payPct(RACE))));
    const again = rec && !mine;
    return h(
      'article',
      { class: 'cup-card' + (wait ? ' shut' : '') + (mine ? ' mine' : ''), style: `--cup:${cup.color}` },
      h(
        'header',
        {},
        trophy(cup.id, won),
        h(
          'div',
          {},
          h('h3', {}, cup.name, ' ', jp(h, cup.jp)),
          h('p', { class: 'cup-sub', text: `Class ${cup.cls} or lower. ${cup.rounds.length} rounds.` }),
          h('p', {
            class: 'cup-best',
            text: rec ? `Best finish ${PLACES[rec[0] - 1]}, driven ${rec[1] === 1 ? 'once' : rec[1] + ' times'}` : wait || 'Not driven yet',
          }),
        ),
      ),
      h('p', { class: 'cup-blurb', text: cup.blurb }),
      rounds(h, cup, mine ? s.done : null),
      mine && s.done.length ? standings(h, cup, s.done) : field(h, cup, st),
      mine ? quote(h, K.says(cup, s.done, s.n)) : null,
      h(
        'p',
        { class: 'cup-pay' },
        ...pay.map((t, i) => h('span', {}, h('b', { text: PLACES[i] }), ' ' + t)),
        again ? h('small', { text: 'Smaller, as you have driven it before' }) : null,
      ),
      mine
        ? h(
            'div',
            { class: 'cup-do' },
            h('p', {
              class: 'cm-note',
              text: `Your car for this cup: ${CAR_STATS[s.car].name}. Parts and setup may change between rounds.`,
            }),
            repairs(kit),
            nextButton(kit),
            twice('cup-drop', 'Give up this cup', 'Press again to give it up', () => {
              K.giveUp(st);
              save();
              sound('back');
              render();
            }),
          )
        : wait
          ? null
          : h(
              'div',
              { class: 'cup-do' },
              s && !why
                ? twice('cup-' + cup.id, 'Enter', `Press again: the ${CUP[s.id].name} ends`, () => enter(cup))
                : button('Enter', () => enter(cup), {
                    'data-k': 'cup-' + cup.id,
                    class: 'cm-primary',
                    'aria-disabled': why ? 'true' : null,
                    why,
                  }),
              h('small', { text: why || `With your ${CAR_STATS[car].name}. One car for the whole cup.` }),
            ),
    );
  };
  // the cup under way comes first
  const list = s ? [CUP[s.id], ...CUPS.filter(c => c.id !== s.id)] : CUPS;
  return panel('wide', 'Night cups', '夜の杯', [
    h('p', {
      class: 'cm-note cup-note',
      text: 'The same five rivals over several rounds. Points for places: 10, 7, 5, 3, 2, 1. Most points takes the cup.',
    }),
    h('div', { class: 'cup-cards' }, list.map(card)),
  ]);
}

/** After a round, and at the end of a cup */
export function cupResult(r, kit) {
  const { career, button, h, panel, sound, close, act, go } = kit;
  if (!r)
    return panel(
      'card',
      'Night cup',
      '杯',
      [],
      button('Next', () => (close(), act('resume')), { 'data-k': 'next', 'data-first': true }),
      { back: false },
    );
  const cup = CUP[r.id],
    round = cup.rounds[r.round - 1],
    more = !r.end && career.state.cup?.n === r.n;
  const later = (label, props) =>
    button(
      label,
      () => {
        sound('ok');
        close();
        act('resume');
      },
      props,
    );
  const gap = r.times && r.time ? r.time - Math.min(...r.times) : null;
  const how = r.left ? `You left round ${r.round}` : `${PLACES[r.place - 1]} place`,
    under = r.left
      ? 'No points for it.'
      : `${round.name}: ${pts(K.POINTS[r.place - 1])}.` +
        (gap === null
          ? ''
          : gap < 0
            ? ` ${(-gap).toFixed(2)} s faster than the best of them.`
            : ` ${gap.toFixed(2)} s behind the best time.`);
  return panel(
    'card',
    r.end ? cup.name : `${cup.name}, round ${r.round} of ${cup.rounds.length}`,
    cup.jp,
    [
      r.end
        ? h(
            'div',
            { class: 'cup-end' + (r.end === 1 ? ' won' : ''), style: `--cup:${cup.color}` },
            r.end <= 3 ? trophy(cup.id, r.end === 1) : null,
            h(
              'div',
              {},
              h('strong', { text: r.end === 1 ? `The ${cup.name} is yours` : `You finished ${PLACES[r.end - 1]}` }),
              h('span', { text: r.left ? `${how}. ${under}` : `${how} in the last round. ${under}` }),
              r.cash ? h('b', { text: '+' + yen(r.cash) }) : null,
              r.fans ? h('small', { text: `+${num(r.fans)} fans` }) : null,
              r.first ? h('small', { text: 'It stands on the shelf at Night Owl Tuning.' }) : null,
              r.end > 3 ? h('small', { text: 'The first three are paid. The cup can be driven again.' }) : null,
            ),
          )
        : h('div', { class: 'cm-result cup-now' }, h('div', {}, h('strong', { text: how }), h('span', { text: under }))),
      standings(h, cup, r.done, true),
      more ? repairs(kit) : null,
      r.end ? null : quote(h, K.says(cup, r.done, r.n)),
    ],
    more
      ? [
          nextButton(kit, { 'data-first': true }),
          button('Garage', () => go('garage'), { 'data-k': 'garage' }),
          later('Later', { 'data-k': 'next' }),
        ]
      : later('Next', { class: 'cm-primary', 'data-k': 'next', 'data-first': true }),
    { back: false },
  );
}

/** In Records, once a cup has been driven */
export function cupRecords({ career, h }) {
  const got = career.state.cups;
  if (!got) return null;
  return [
    h('h3', { text: 'Night cups' }),
    h(
      'ul',
      { class: 'cm-list cup-list' },
      CUPS.filter(c => got[c.id]).map(c => {
        const [best, n, won] = got[c.id];
        return h(
          'li',
          {},
          h(
            'span',
            {},
            c.name,
            h('small', { text: won ? `Won ${won === 1 ? 'once' : won + ' times'}` : `Driven ${n === 1 ? 'once' : n + ' times'}` }),
          ),
          trophy(c.id, !!won),
          h('b', { text: PLACES[best - 1] }),
        );
      }),
    ),
  ];
}

// ---------------------------------------------------------------- the shelf at Night Owl Tuning
/** A board on brackets with every cup won on it, in the frame of the wall: x along it, y up, z out into the room. null while there is none */
export function shelf(state, { x = 3.3, y = 2.14, z = 0 } = {}) {
  const won = K.wins(state);
  if (!won.length) return null;
  const m = new Mesher(),
    g = new Mesher(),
    W = Math.max(1.7, won.length * 0.32 + 0.1);
  m.move(x, y, z);
  g.move(x, y, z);
  m.set('#7a4a2c', 0.05, 0.5).box(0, 0, 0.16, W, 0.045, 0.32);
  for (const s of [-1, 1]) m.set('#3c3a48', 0.04, 0.7).bar([s * (W / 2 - 0.1), -0.24, 0.02], [s * (W / 2 - 0.1), 0, 0.26], 0.03);
  // a small lamp strip under a board above, to light them
  m.set('#3c2a24', 0.04, 0.4).box(0, 0.62, 0.08, W, 0.04, 0.16);
  m.set('#ffe2b0', 2.2).box(0, 0.6, 0.12, W - 0.2, 0.015, 0.03);
  won.forEach((c, i) => {
    const cx = (i - (won.length - 1) / 2) * 0.32,
      S = SHAPE[c.id],
      k = 0.0105,
      foot = 0.045;
    m.set('#33191a', 0.05, 0.6).cyl(cx, foot, 0.17, 0.1, 0.1, 0.075, 14);
    m.set('#d8b060', 0.25, 0.9).box(cx, foot + 0.02, 0.272, 0.09, 0.035, 0.006);
    m.set(c.color, 0.42, 1);
    for (let j = 0; j + 1 < S.length; j++) {
      const lo = S[S.length - 1 - j],
        hi = S[S.length - 2 - j];
      m.cyl(cx, foot + 0.075 + j * 0.018, 0.17, lo * k, hi * k, 0.018, 14, j === S.length - 2);
    }
    const rim = foot + 0.075 + 18 * 0.018;
    for (const s of [-1, 1])
      m.tube(
        [
          [cx + s * S[2] * k, rim - 0.03, 0.17],
          [cx + s * (S[2] + 5) * k, rim - 0.07, 0.17],
          [cx + s * (S[9] + 1) * k, rim - 0.17, 0.17],
        ],
        0.009,
        6,
      );
    g.set(c.color, 0.09, 0, 1).quad([cx - 0.17, 0.05, 0.03], [cx + 0.17, 0.05, 0.03], [cx + 0.17, 0.55, 0.03], [cx - 0.17, 0.55, 0.03]);
  });
  m.pop();
  return { m, g };
}
