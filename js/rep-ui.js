// Your name in the game (camp.rise.parts.rep): counting how you drive, the invitations with their own rules, what people say, and the screen
// with the compass. Data, points and words: js/rep.js, js/rep-lines.js. Styles: rep.css.
import * as R from './rep.js';
import { RIVALS, eventById } from './career.js';
import { modelOf } from './finds.js';
import { race } from './rise-ui.js';
import { pay as byRules } from './rules.js';
import { cupFace } from './cup-faces.js';
import { say as perkText } from './perks.js';
import { tell } from './messages.js';

const { WAYS, WAY, RANKS, INVITES, INVITE } = R,
  num = n => Math.round(n).toLocaleString('en-US'),
  yen = n => '¥' + num(n),
  clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`,
  NS = 'http://www.w3.org/2000/svg',
  svg = (tag, a = {}, ...kids) => {
    const e = document.createElementNS(NS, tag);
    for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]);
    e.append(...kids.flat().filter(x => x != null));
    return e;
  };

/** Its card on the screen "Your rise" (js/rise-ui.js) */
export const card = {
  id: 'rep',
  name: 'Your name',
  jp: '評判',
  line(c) {
    const t = R.title(c.state);
    return t ? `${t.title}, ${WAY[t.way].name.toLowerCase()} rank ${t.rank}` : 'Nobody knows you yet';
  },
  alert: c => !!c.state.rise?.rep?.fresh,
  share: c => R.share(c.state),
};

/** The event of an invitation, made on the fly */
export function eventFor(i, career) {
  const from = eventById(i.like);
  return race({
    part: 'rep',
    like: i.like,
    id: 'rep-' + i.id, // its own: the ideal time of a course is kept by id
    name: i.name,
    jp: i.jp,
    type: i.type,
    rivals: i.rivals || [],
    chapter: 3,
    skill: i.skill,
    hand: i.hand,
    ...(i.hot ? { hot: from.hot } : {}),
    ...(i.rule?.own ? { fleet: modelOf(career.state.current) } : {}),
    data: { i: i.id },
    ...i.set,
  });
}

// ---------------------------------------------------------------- the screen
const at = { way: null, inv: null };
const POS = { race: [50, 17], outlaw: [83, 50], night: [50, 83], drift: [17, 50] }; // where each sign hangs, in percent
const DIR = { race: [0, -1], outlaw: [1, 0], night: [0, 1], drift: [-1, 0] };

/** Where you stand between the four, -1 to 1 each way: the needle */
export function needle(state) {
  const r = R.late(state),
    all = WAYS.reduce((a, w) => a + r[w], 0);
  let x = 0,
    y = 0;
  if (all > 0) for (const w of WAYS) ((x += (DIR[w][0] * r[w]) / all), (y += (DIR[w][1] * r[w]) / all));
  return [x, y];
}
function dial(state) {
  const [x, y] = needle(state),
    len = Math.hypot(x, y),
    a = len > 0.02 ? (Math.atan2(x, -y) * 180) / Math.PI : 0,
    name = R.known(state),
    c = name ? WAY[name].color : '#8f7fa8',
    ticks = Array.from({ length: 72 }, (_, i) =>
      svg('line', {
        x1: 0,
        x2: 0,
        y1: -118,
        y2: i % 18 === 0 ? -98 : i % 6 === 0 ? -106 : -112,
        transform: `rotate(${i * 5})`,
        class: i % 18 === 0 ? 'big' : '',
      }),
    ),
    p = R.points(state);
  // a fan of light towards each way, as long as you are known for it
  const fans = WAYS.map((w, i) => {
    const r = R.rankOf(p[w]),
      q = 26 + Math.min(1, p[w] / RANKS[4]) ** 0.45 * 66,
      t = { race: 0, outlaw: 90, night: 180, drift: 270 }[w];
    return svg('path', {
      d: `M0 0L${-q * 0.3} ${-q * 0.95}A${q} ${q} 0 0 1 ${q * 0.3} ${-q * 0.95}Z`,
      transform: `rotate(${t})`,
      fill: WAY[w].color,
      class: 'rp-fan',
      opacity: r ? 0.5 : 0.16,
      'data-i': i,
    });
  });
  const el = svg(
    'svg',
    { viewBox: '-130 -130 260 260', class: 'rp-dial', 'aria-hidden': 'true' },
    svg('circle', { r: 124, class: 'rp-rim' }),
    svg('circle', { r: 96, class: 'rp-in' }),
    ...ticks,
    ...fans,
    ...[0, 45, 90, 135].map(t => svg('line', { x1: -92, x2: 92, y1: 0, y2: 0, transform: `rotate(${t})`, class: 'rp-cross' })),
    svg(
      'g',
      { class: 'rp-needle', style: `--a:${a.toFixed(1)}deg;--from:${(at.turn ?? a - 130).toFixed(1)}deg;--c:${c}` },
      // a car seen from above, its lamps on, standing as far out as your driving leans that way
      svg('path', { d: 'M0 0L-17 -92Q0 -104 17 -92Z', class: 'rp-beam' }),
      svg(
        'g',
        { transform: `translate(0 ${(-14 - 30 * Math.min(1, len)).toFixed(1)})` },
        svg('rect', { x: -8, y: -17, width: 16, height: 34, rx: 5, class: 'rp-car' }),
        svg('rect', { x: -6, y: -7, width: 12, height: 7, rx: 2, class: 'rp-glass' }),
        svg('rect', { x: -6, y: 8, width: 12, height: 4, rx: 2, class: 'rp-glass' }),
        svg('rect', { x: -7, y: -18, width: 4, height: 2.5, class: 'rp-lamp' }),
        svg('rect', { x: 3, y: -18, width: 4, height: 2.5, class: 'rp-lamp' }),
        svg('rect', { x: -7, y: 15, width: 4, height: 2.5, class: 'rp-tail' }),
        svg('rect', { x: 3, y: 15, width: 4, height: 2.5, class: 'rp-tail' }),
      ),
    ),
  );
  at.turn = a; // it swings only when it has moved
  return el;
}

export function screen(kit) {
  const { career, h, button, panel, sound, render } = kit,
    s = career.state,
    name = R.known(s),
    t = R.title(s),
    p = R.points(s);
  if (s.rise?.rep?.fresh) {
    delete s.rise.rep.fresh;
    at.way = at.inv = null; // straight to what is new
    kit.save();
  }
  at.way ||= name || WAYS.reduce((a, w) => (p[w] > p[a] ? w : a), 'drift');
  const W = WAY[at.way],
    r = R.rankOf(p[at.way]),
    jp = (text, cls = '') => h('span', { lang: 'ja', class: cls, text }),
    list = INVITES.filter(i => i.way === at.way),
    inv = INVITE[at.inv],
    ready = inv && inv.way === at.way && R.open(s, inv) ? inv : null,
    famous = R.fameOf(s);

  const signs = WAYS.map(w => {
    const n = R.rankOf(p[w]);
    const b = button(
      [
        jp(WAY[w].sign, 'rp-kanji'),
        h('b', { text: WAY[w].name }),
        h(
          'i',
          { class: 'rp-pips', 'aria-label': `Rank ${n} of 5` },
          RANKS.map((_, i) => h('i', { class: i < n ? 'on' : '' })),
        ),
        INVITES.some(i => i.way === w && R.open(s, i) && !R.kept(s, i)) ? h('i', { class: 'rs-dot', 'aria-label': 'An invitation' }) : null,
      ],
      () => {
        sound('move');
        at.way = w;
        at.inv = null;
        kit.focusNext('way-' + w);
        render();
      },
      {
        class: `rp-sign rp-${w}` + (n ? ' lit' : '') + (w === name ? ' you' : ''),
        'data-k': 'way-' + w,
        'data-first': w === at.way ? true : null,
        'aria-pressed': String(w === at.way),
        style: `--c:${WAY[w].color};left:${POS[w][0]}%;top:${POS[w][1]}%`,
      },
    );
    return b;
  });
  const next = r < 5 ? RANKS[r] : 0,
    from = r ? RANKS[r - 1] : 0;
  // on a small screen the letter lies below the fold: bring it up when it is opened
  if (ready) requestAnimationFrame(() => document.querySelector('.rp-letter')?.scrollIntoView({ block: 'center' }));
  return panel(
    'card',
    'Your name',
    '評判',
    [
      h(
        'div',
        { class: 'rp', style: `--c:${W.color}` },
        h(
          'section',
          { class: 'rp-left' },
          h('div', { class: 'rp-compass' }, dial(s), signs),
          h(
            'div',
            { class: 'rp-say', style: `--c:${name ? WAY[name].color : '#c99bff'}` },
            t
              ? h('p', { class: 'rp-title' }, jp(t.jp), h('b', { text: t.title }))
              : h('p', { class: 'rp-title' }, jp('名もなき車'), h('b', { text: 'No name yet' })),
            h('q', { text: t ? R.CITY[t.way][t.rank - 1] : R.NOBODY }),
          ),
        ),
        h(
          'section',
          { class: 'rp-right' },
          h(
            'div',
            { class: 'rp-head' },
            jp(W.jp, 'rp-jp'),
            h('b', { text: r ? W.titles[r - 1][0] : W.name }),
            h('small', { text: next ? `${num(p[at.way])} of ${num(next)} to ${W.titles[r][0]}` : 'Nobody is known better for it' }),
            h('i', { class: 'rs-bar' }, h('i', { style: `width:${next ? Math.round(((p[at.way] - from) / (next - from)) * 100) : 100}%` })),
            h('p', { text: W.how }),
            h('p', {
              class: 'rp-perk',
              text: `${at.way === name ? 'Your name gives' : 'As your name it gives'}: ${Object.entries(W.perk)
                .map(([id, v]) => perkText(id, v * Math.max(1, r)).replace(/^./, c => c.toLowerCase()))
                .join(', ')}.`,
            }),
          ),
          h('h3', {}, 'Invitations ', jp('招待状')),
          h(
            'div',
            { class: 'rp-list' },
            list.map((i, n) => {
              const on = R.open(s, i),
                k = R.kept(s, i),
                face = on ? cupFace(i.who) : null;
              if (face) face.className = 'rp-face';
              return button(
                [
                  face || h('i', { class: 'rp-seal', lang: 'ja', 'aria-hidden': 'true', text: '封' }),
                  h('b', { text: on ? i.name : 'Sealed' }),
                  h('span', { text: on ? RIVALS[i.who].name : `Opens at ${W.titles[n][0]}` }),
                  k
                    ? h('em', {
                        class: k === 2 ? 'fine' : '',
                        lang: 'ja',
                        'aria-label': k === 2 ? 'Kept perfectly' : 'Kept',
                        text: k === 2 ? '極' : '済',
                      })
                    : null,
                ],
                () => {
                  if (!on) return sound('deny');
                  sound('ok');
                  at.inv = at.inv === i.id ? null : i.id;
                  kit.focusNext(at.inv ? 'take' : 'inv-' + i.id);
                  render();
                },
                {
                  class: 'rp-inv' + (on ? '' : ' shut') + (i === ready ? ' sel' : ''),
                  'data-k': 'inv-' + i.id,
                  'aria-pressed': String(i === ready),
                  ...(on ? {} : { 'aria-disabled': 'true', why: `Opens at ${W.titles[n][0]}` }),
                },
              );
            }),
          ),
          ready
            ? h(
                'div',
                { class: 'rp-letter' },
                h('q', { text: ready.text }),
                h('p', {}, h('b', { text: ready.task + '.' })),
                h('small', {
                  text: `Pays ${yen(byRules(R.pays(s, ready).cash, career.payPct('road')))} and ${num(R.pays(s, ready).fans)} fans. Perfect: ${ready.fine.charAt(0).toLowerCase() + ready.fine.slice(1)}.`,
                }),
              )
            : h(
                'ol',
                { class: 'rp-steps', 'aria-label': 'The five names of this way' },
                W.titles.map(([title, j], n) => h('li', { class: n < r ? 'on' : '' }, h('b', { text: title }), jp(j))),
              ),
          fame(),
        ),
      ),
    ],
    [
      ready ? button(`Go: ${ready.name}`, () => kit.start(eventFor(ready, career)), { class: 'cm-primary', 'data-k': 'take' }) : null,
      button(
        ready ? 'Not now' : 'Done',
        () => (ready ? ((at.inv = null), sound('back'), kit.focusNext('inv-' + ready.id), render()) : kit.back()),
        { 'data-k': 'done' },
      ),
    ],
    { money: false },
  );

  function fame() {
    const next = R.FAME[famous];
    return h(
      'div',
      { class: 'rp-fame' + (s.done.final ? '' : ' shut') },
      h(
        'b',
        {},
        s.done.final && famous ? R.FAME[famous - 1].name : 'Fame',
        ' ',
        jp(s.done.final && famous ? R.FAME[famous - 1].jp : '名声'),
      ),
      h(
        'i',
        { class: 'rp-lamps', 'aria-hidden': 'true' },
        R.FAME.map((_, i) => h('i', { class: i < famous ? 'on' : '' })),
      ),
      h('small', {
        text: !s.done.final
          ? 'After Moonrise your fans count for more: five ranks of fame, each with a gift.'
          : next
            ? `${num(s.fans)} of ${num(next.fans)} fans to ${next.name}`
            : `${num(s.fans)} fans. There is nobody left who has not heard of you.`,
      }),
    );
  }
}

// ---------------------------------------------------------------- on the road
const TOUCH = 1, // m/s: anything softer is a brush
  AGAIN = 0.8, // seconds in which one knock counts once
  LONG = 1.6, // seconds over the cap, or under the floor, before it is lost
  PAUSE = 1.1, // seconds between two slides that still count as one
  CLEAN = 120 / 3.6;
const WHY = {
  touch: ['That was one touch too many', 'She woke up'],
  cap: ['Too fast', 'She woke up'],
  floor: ['The engine has locked itself'],
  spill: ['Too much on the floor'],
};

export function create(E, camp, rise) {
  const state = () => camp.career.state,
    drive = { km: 0, quiet: 0, air: 6 }; // a kilometre without a touch, and how far to the next word on the radio
  let run = null, // the invitation on the road
    pill = null,
    age = 0;

  /** Points, and whatever comes of them */
  function award(way, n) {
    const got = R.gain(state(), way, n);
    if (got.up || got.name) announce(way, got);
    return got;
  }
  function announce(way, { up, name }) {
    const s = state(),
      i = up ? INVITES.find(x => x.way === way && R.needs(x) === up) : null,
      t = R.title(s, name || way);
    rise.changed();
    rise.say({
      title: name ? `They call you ${t.title}` : t.title,
      jp: t.jp,
      text: i
        ? `${RIVALS[i.who].name} has an invitation for you. See Your rise.`
        : up === 5
          ? 'The paint Old gold is in your garage. Nobody sells it.'
          : R.CITY[t.way][t.rank - 1],
      kind: 'rep',
    });
    if (R.known(s) === way) tell(s, R.caller(way, Math.max(1, up || t.rank)), R.kindOf(way));
  }

  // ---------- an invitation ----------
  function begin(ev) {
    stop();
    const i = INVITE[ev.data?.i];
    run = {
      ev,
      i,
      rule: i.rule || {},
      touches: 0,
      last: 0,
      over: 0,
      near: 0,
      soft: 0,
      slide: 0,
      best: 0,
      gap: 9,
      score: 0,
      warm: 0,
      headed: !i.rule?.head,
    };
  }
  function lost(kind) {
    const w = WHY[kind],
      why = run.i.id === 'n1' ? w[1] || w[0] : w[0];
    run.why = why;
    camp.end(false, why);
  }
  function rules(dt) {
    const r = run,
      { rule } = r,
      kmh = camp.body.speed * 3.6;
    if (!r.headed && (camp.mode === 'grid' || camp.mode === 'run')) {
      r.headed = true;
      for (const x of camp.rivals) ((x.g = (x.g + rule.head) % camp.loop), (x.gone += rule.head));
    }
    if (camp.mode !== 'run') return draw();
    r.last -= dt;
    if (rule.cap) {
      r.over = Math.max(0, r.over + (kmh > rule.cap ? dt : -dt * 0.5));
      if (kmh > rule.cap - 10) r.soft += dt; // for a perfect one
      if (r.over > LONG) return lost('cap');
    }
    if (rule.floor) {
      r.warm = Math.max(r.warm, kmh >= rule.floor ? 1 : camp.time > 14 ? 1 : 0);
      r.over = r.warm && kmh < rule.floor ? r.over + dt : Math.max(0, r.over - dt);
      if (r.over > LONG * 1.6) return lost('floor');
    }
    if (rule.spill != null && camp.spill > rule.spill) return lost('spill');
    if (rule.chain) {
      const d = camp.score - r.score;
      r.score = camp.score;
      if (d > 0) ((r.slide += d), (r.gap = 0));
      else if ((r.gap += dt) > PAUSE) r.slide = 0;
      r.best = Math.max(r.best, r.slide);
    }
    draw();
  }
  function draw() {
    const { rule, i } = run;
    if (!rule || !['touch', 'cap', 'floor', 'chain', 'spill'].some(k => rule[k] != null)) return;
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'repline';
      pill.innerHTML = '<div></div><i><i></i></i>';
      E.stage.append(pill);
    }
    const say = [];
    let bar = 0,
      hot = false;
    if (rule.cap || rule.floor) {
      const v = rule.cap || rule.floor;
      say.push([rule.cap ? 'Under' : 'Over', `${v} km/h`]);
      bar = run.over / (rule.cap ? LONG : LONG * 1.6);
      hot = bar > 0.05;
    }
    if (rule.touch != null) {
      say.push(['Touches', rule.touch ? `${run.touches} of ${rule.touch}` : 'none']);
      if (!rule.cap) bar = rule.touch ? run.touches / rule.touch : 0;
      hot ||= run.touches >= rule.touch && rule.touch > 0;
    }
    if (rule.chain) {
      say.push(['This slide', num(run.slide)], ['Best', `${num(run.best)} of ${num(rule.chain)}`]);
      bar = Math.min(1, run.best / rule.chain);
    }
    if (rule.spill != null) {
      say.push(['Spilt', `${Math.round(camp.spill * 100)} of ${Math.round(rule.spill * 100)}%`]);
      bar = camp.spill / rule.spill;
      hot = bar > 0.7;
    }
    const key = say.join() + Math.round(bar * 40) + hot;
    pill.hidden = false;
    if (pill.key === key) return;
    pill.key = key;
    pill.dataset.hot = hot ? 1 : '';
    pill.style.setProperty('--c', WAY[i.way].color);
    pill.firstChild.replaceChildren(
      ...say.map(([a, b]) => {
        const e = document.createElement('span');
        e.append(a + ' ', Object.assign(document.createElement('b'), { textContent: b }));
        return e;
      }),
    );
    pill.lastChild.firstChild.style.width = `${Math.round(Math.min(1, bar) * 100)}%`;
  }
  const stop = () => {
    run = null;
    if (pill) ((pill.hidden = true), (pill.key = ''));
  };
  /** Kept? And perfectly? */
  function judge(ev, won, res) {
    const { i, rule, touches } = run;
    let ok = won && !res.why;
    if (ev.type === 'race') ok = !res.why && (rule.first ? res.place === 1 : res.place <= 3);
    if (ev.type === 'drift') ok = !res.why && (rule.chain ? run.best >= rule.chain : res.score >= ev.target[0]);
    if (ev.type === 'time' || ev.type === 'tofu') ok = won && !res.why && res.time <= camp.par[2];
    const fine =
      ok &&
      ({
        d2: () => res.score >= ev.target[2],
        d4: () => run.best >= ev.target[2],
        o1: () => res.time < 90,
        o2: () => res.time < 140,
        o4: () => res.place === 1,
        n1: () => run.soft < 1.5,
        n3: () => 1 - res.score <= 0.1,
      }[i.id]?.() ??
        touches === 0);
    return { ok, fine: !!fine };
  }

  return {
    leave: stop,
    moved() {
      drive.quiet = 0;
    },
    step(dt) {
      const ev = camp.ev;
      if (ev?.rise === 'rep' && camp.mode !== 'show') {
        if (run?.ev !== ev || (camp.mode === 'grid' && camp.time === 0 && run.used)) begin(ev);
        if (camp.mode === 'run') run.used = true;
        rules(dt);
        return;
      }
      if (run) stop();
      if (camp.mode !== 'roam') return;
      const v = camp.body.speed;
      if (camp.idle && v > 5) {
        const d = (v * dt) / 1000;
        if (v > CLEAN) drive.quiet = 0;
        else if ((drive.quiet += d) >= 1) {
          drive.quiet = 0;
          award(...R.worth('cleankm'));
        }
        const t = R.title(state());
        if (t && t.rank > 1 && (drive.air -= d) <= 0) {
          drive.air = 40;
          rise.say({ title: 'On the air', jp: '深夜放送', text: `Yuki: ${R.CITY[t.way][t.rank - 1]}`, kind: 'rep' });
        }
      }
      if ((age += dt) > 2 && camp.idle) {
        age = 0;
        const f = R.famed(state());
        if (f) {
          rise.changed();
          rise.say({ title: f.name, jp: f.jp, text: `${f.text} +${yen(f.paid)}`, kind: 'rep' });
          E.sfx?.('win');
        }
      }
    },
    touch(v) {
      if (v < TOUCH) return;
      drive.quiet = 0;
      if (!run || camp.mode !== 'run' || run.last > 0) return;
      run.last = AGAIN;
      run.touches++;
      if (run.rule.touch != null && run.touches > run.rule.touch) lost('touch');
      else if (run.rule.touch != null) E.sfx?.('deny');
    },
    feat(name, pts, once) {
      if (!once || camp.mode !== 'roam') return;
      const kind = name === 'Drift' ? 'slide' : name.startsWith('Near miss') ? 'near' : name === 'Overtake' ? 'overtake' : null;
      if (kind) award(...R.worth(kind, { pts }));
    },
    hear(kind, d) {
      const got = R.worth(kind, d);
      if (got) award(...got);
    },
    /** What a rewind takes back: the kilometre, and points made since */
    keep(r) {
      const b = state().rise?.rep;
      r.num(drive, 'quiet');
      r.num(drive, 'air');
      for (const w of WAYS)
        for (const k of ['p', 'r']) {
          const v = r.value(b ? b[k][w] : NaN);
          if (r.back && b && v === v) b[k][w] = v;
        }
    },
    done(ev, won, res) {
      if (!run) return {};
      const { i } = run,
        s = state(),
        { ok, fine } = judge(ev, won, res),
        lines = [],
        facts = [];
      if (ev.type === 'drift') facts.push(['Points', num(run.rule.chain ? run.best : res.score)]);
      else if (ev.type === 'race' && !res.why) facts.push(['Place', String(res.place)]);
      else if (ev.type === 'tofu') facts.push(['Spilt', Math.round((1 - res.score) * 100) + '%']);
      facts.push(['Time', clock(res.time)], ['Touches', String(run.touches)]);
      const out = { title: i.name, jp: i.jp, head: ok ? (fine ? 'Perfect' : 'Kept') : 'Not this time', again: !ok };
      if (!ok) {
        out.sub = run.why || res.why || i.task;
        lines.push(`${i.task}. The invitation stays open.`);
      } else {
        const got = R.keepInvite(s, i, fine, y => byRules(y, camp.career.payPct('road')));
        if (got.up || got.name) announce(i.way, got);
        out.sub = `${RIVALS[i.who].name}: ${THANKS[i.id]}`;
        if (!fine) lines.push(`Perfect would be: ${i.fine.charAt(0).toLowerCase() + i.fine.slice(1)}.`);
        facts.unshift(['Money', yen(got.cash)], ['Fans', '+' + num(got.fans)], [WAY[i.way].name, `+${got.points}`]);
      }
      return { ...out, won: ok, lines, facts };
    },
  };
}
const THANKS = {
  d1: 'The pillars are whole. I would send you flowers, but you have seen them.',
  d2: 'Eleven people rang in to ask what that noise was. I said it was art.',
  d3: 'You did not look at the signs once. Now you know it by heart too.',
  d4: 'One line. I am going to have it framed.',
  o1: 'They drove right past me! I waved. I should not have waved.',
  o2: 'The sign is up. When the lights came back it was the first thing I saw.',
  o3: 'Still warm. You may keep the thermometer.',
  o4: 'Nobody was caught and nobody has paid. Your stool is free, for good.',
  r1: 'The pot had not even started to sing. I will get the sponge.',
  r2: 'Not one of them would have spilt a drop. I would have hired you.',
  r3: 'So it is the driver. I had hoped it was the car.',
  r4: 'I saw you in the mirror, and then I saw your lamps. Both were beautiful.',
  n1: 'She snored the whole way. I have to ask you again next week.',
  n2: 'They were still cold. Somebody is going to be all right tonight.',
  n3: 'Still in tune. It never stays in tune for anybody.',
  n4: 'Two bolts and a hat. Thank you. That could have been a bad morning.',
};
