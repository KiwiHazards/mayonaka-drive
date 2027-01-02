// Driver level and skills in the game: six trees of neon tube on a wall, the card beside them, and what the road brings (driver points, the moment
// a level is reached). Rules, numbers and the save: js/skills.js. What a skill does: js/perks.js. Styles: skills.css.
// The screen has three shapes, all from `place`: every tree at once (wide), one from the ground up (tall), one on its side (flat).
import * as K from './skills.js';
import { perksOf } from './rise.js';
import { EFFECTS, say } from './perks.js';

const { TREES, NODES, NODE } = K,
  num = n => Math.round(n).toLocaleString('en-US'),
  many = (n, one) => `${num(n)} ${one}${n === 1 ? '' : 's'}`,
  SVG = 'http://www.w3.org/2000/svg';
// what stands in a skill's lamp: one sign for each effect
const SIGN = {
  hurt: '盾',
  ram: '拳',
  mend: '継',
  limp: '命',
  chain: '鎖',
  forgive: '赦',
  brush: '触',
  slip: '軽',
  spare: '許',
  dare: '挑',
  points: '星',
  slidenos: '煙',
  exit: '矢',
  sight: '目',
  hide: '影',
  tool: '電',
  bounty: '賞',
  draft: '風',
  nearnos: '隙',
  nitro: '瓶',
  repair: '直',
  bay: '工',
  resale: '値',
  rumour: '噂',
  cash: '円',
  fans: '人',
  xp: '学',
};
const signOf = n => (n.way < 0 ? TREES.find(t => t.id === n.tree).jp : SIGN[Object.keys(n.give)[0]]);

/** Its card on the screen "Your rise" */
export const card = {
  id: 'skills',
  name: 'Driver skills',
  jp: '技',
  line(career) {
    const n = K.left(career.state);
    return `Level ${K.level(career.state)}, ${n ? many(n, 'point') + ' to spend' : 'all points spent'}`;
  },
  alert: career => K.any(career.state),
  share: career => K.level(career.state) / K.TOP,
};

// ---------------------------------------------------------------- the screen
let sel = 'impact', // the skill the card is about
  all = false, // the card shows everything together
  sure = 0, // taking all back has been pressed once
  lit = null, // just learnt: its tube catches
  watch = null;
const shape = () => (innerWidth >= 1100 && innerHeight >= 560 ? 'wide' : innerHeight > innerWidth ? 'tall' : 'flat');
const svg = (tag, attrs) => {
  const el = document.createElementNS(SVG, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  return el;
};

/** Where a lamp hangs: x and y in pixels on a wall of w by h. i: which tree of how many */
function place(n, how, w, h, i) {
  const side = n.way < 0 ? 0 : n.way ? 1 : -1,
    sway = [0, 0.75, 1.12, 0.86, 1.1, 0.95][n.row]; // the boughs lean out and in again
  if (how === 'flat') {
    const from = 74,
      step = (w - from - 46) / 5;
    return [from + step * n.row, h * 0.47 + side * sway * h * 0.27];
  }
  const cw = how === 'wide' ? w / TREES.length : w,
    x0 = how === 'wide' ? cw * (i + 0.5) : cw / 2,
    foot = how === 'wide' ? 100 : 46,
    top = how === 'wide' ? 80 : 58,
    step = (h - foot - top) / 5;
  return [x0 + side * sway * Math.min(cw * (how === 'wide' ? 0.25 : 0.172), 110), h - foot - step * n.row];
}
const bend = (a, b, how) =>
  how === 'flat'
    ? `M${a[0]} ${a[1]}C${(a[0] + b[0]) / 2} ${a[1]} ${(a[0] + b[0]) / 2} ${b[1]} ${b[0]} ${b[1]}`
    : `M${a[0]} ${a[1]}C${a[0]} ${(a[1] + b[1]) / 2} ${b[0]} ${(a[1] + b[1]) / 2} ${b[0]} ${b[1]}`;
/** Two leaves on the way from a to b, to the outside and the inside */
function leaves(a, b, k) {
  const mx = a[0] + (b[0] - a[0]) * 0.5,
    my = a[1] + (b[1] - a[1]) * 0.5,
    l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    ux = (b[0] - a[0]) / l,
    uy = (b[1] - a[1]) / l,
    size = Math.min(15, l * 0.2);
  return [1, -1]
    .map(s => {
      const px = -uy * s,
        py = ux * s,
        o = s * k > 0 ? 1.15 : 0.8,
        tx = mx + (px * 1.1 + ux * 0.9) * size * o,
        ty = my + (py * 1.1 + uy * 0.9) * size * o;
      return `M${mx} ${my}Q${mx + px * size * o} ${my + py * size * o * 0.2 + uy * 2} ${tx} ${ty}Q${mx + ux * size * o} ${my + uy * size * o} ${mx} ${my}`;
    })
    .join('');
}

/** Its own screen. kit: see js/rise-ui.js */
export function screen(kit) {
  const { career, h, button, panel, sound, pop } = kit,
    state = career.state,
    how = shape(),
    trees = how === 'wide' ? TREES : [TREES.find(t => t.id === NODE[sel].tree)],
    fresh = lit;
  lit = null;
  const k = id => 'n-' + id;

  // ------------------------------------------------ the card
  const box = h('aside', { class: 'sk-card' }),
    learnt = h('button', { type: 'button', class: 'sk-learn', 'data-k': 'learn' });
  learnt.addEventListener('click', () => learn(sel));
  function meters(give, own) {
    const now = perksOf(state);
    return Object.keys(give).map(id => {
      const e = EFFECTS[id],
        top = Math.max(e.max, -e.min),
        was = Math.abs(now[id] || 0),
        more = own ? 0 : Math.max(0, Math.min(top, was + Math.abs(give[id])) - was),
        pc = v => Math.round((v / top) * 100) + '%';
      return h(
        'div',
        { class: 'sk-give' },
        h('b', { text: say(id, give[id]) }),
        e.count || (top === 1 && Math.abs(give[id]) === 1)
          ? null
          : [
              h(
                'span',
                { class: 'sk-meter', 'aria-hidden': 'true' },
                h('i', { style: 'width:' + pc(was) }),
                more ? h('i', { class: 'sk-more', style: `left:${pc(was)};width:${pc(more)}` }) : null,
              ),
              h('small', {
                text:
                  own || !more
                    ? `Together ${Math.round(was * 100)}%`
                    : `Together ${Math.round(was * 100)}%, with this ${Math.round((was + more) * 100)}%`,
              }),
            ],
      );
    });
  }
  function fill() {
    const n = NODE[sel],
      t = TREES.find(x => x.id === n.tree),
      st = K.status(state, sel);
    box.dataset.tree = n.tree;
    box.dataset.st = st;
    if (all) {
      const now = Object.entries(perksOf(state)).filter(([, v]) => v);
      box.replaceChildren(
        h('h3', {}, 'All together', h('small', { lang: 'ja', text: '合計' })),
        now.length
          ? h(
              'ul',
              { class: 'sk-all' },
              now.map(([id, v]) => h('li', {}, h('i', { lang: 'ja', 'aria-hidden': 'true', text: SIGN[id] }), say(id, v))),
            )
          : h('p', { text: 'Nothing learnt yet. Light the first lamp of any tree.' }),
        h('p', { class: 'sk-note', text: 'Skills work on the open road and in the garage, never in an event.' }),
      );
      return;
    }
    learnt.textContent = st === 'got' ? 'Learnt' : `Learn for ${many(n.cost, 'point')}`;
    learnt.setAttribute('aria-disabled', String(st !== 'open'));
    box.replaceChildren(
      h(
        'header',
        {},
        h('i', { class: 'sk-big', lang: 'ja', 'aria-hidden': 'true', text: signOf(n) }),
        h('h3', {}, n.name, h('small', { lang: 'ja', text: n.jp })),
      ),
      h('p', { class: 'sk-way', text: n.way < 0 ? `${t.name}. ${t.line}` : `${t.name}, ${t.ways[n.way].name}` }),
      h('div', { class: 'sk-gives' }, meters(n.give, st === 'got')),
      h('p', {
        class: 'sk-note',
        text:
          st === 'got'
            ? 'This one is yours.'
            : st === 'shut'
              ? `Learn ${NODE[n.needs].name} first.`
              : st === 'short'
                ? `${many(n.cost - K.left(state), 'more point')} needed.`
                : 'You can learn this now.',
      }),
      ...(how === 'wide' ? [steps(n, t)] : []),
      learnt,
    );
  }
  /** The way it lies on, from the ground up, or where the two ways of a tree lead */
  const steps = (n, t) =>
    h(
      'ol',
      { class: 'sk-steps' },
      (n.way < 0 ? [`${t.id}-a5`, `${t.id}-b5`] : [t.id, ...t.ways[n.way].list.map((_, i) => `${t.id}-${'ab'[n.way]}${i + 1}`)]).map(id =>
        h(
          'li',
          { class: `${K.status(state, id)}${id === sel ? ' here' : ''}` },
          h('span', { text: n.way < 0 ? `${t.ways[NODE[id].way].name} ends in ${NODE[id].name}` : NODE[id].name }),
        ),
      ),
    );
  const pick = id => {
    if (sel === id && !all) return;
    sel = id;
    all = false;
    wall.querySelectorAll('.sk-node').forEach(e => e.classList.toggle('on', e.dataset.k === k(id)));
    fill();
  };
  function learn(id) {
    const r = K.learn(state, id);
    if (!r.ok) return (sound('deny'), pop(r.why, 'warn'));
    sound('learn');
    kit.rise?.changed();
    kit.save();
    kit.say(`${NODE[id].name} learnt. ${many(K.left(state), 'point')} left.`);
    lit = id;
    kit.focusNext(k(id));
    kit.render();
  }

  // ------------------------------------------------ the wall
  let armed = null; // a tap: the first shows it, the next one learns it. Enter and the pad learn at once
  const lines = svg('svg', { class: 'sk-tubes', 'aria-hidden': 'true' }),
    wall = h('div', { class: 'sk-wall' }, lines),
    dead = [];
  for (const t of trees) {
    const mine = NODES.filter(n => n.tree === t.id),
      own = mine.filter(n => K.has(state, n.id));
    const glow = h('div', { class: 'sk-glow', 'data-tree': t.id, style: `--n:${(own.length / 11).toFixed(2)}` });
    lines.before(glow);
    const plate = h(
      'div',
      { class: 'sk-plate' + (own.length ? ' lit' : ''), 'data-tree': t.id },
      h('i', { lang: 'ja', 'aria-hidden': 'true', text: t.jp }),
      h('span', {}, h('b', { text: t.name }), h('small', { text: `${own.length} of ${mine.length}` })),
    );
    if (how !== 'wide') plate.hidden = true; // the tabs say it
    wall.append(plate);
    const tags = t.ways.map((w, i) =>
      h('div', { class: 'sk-tag', 'data-tree': t.id, 'data-way': i }, h('b', { text: w.name }), h('small', { lang: 'ja', text: w.jp })),
    );
    wall.append(...tags);
    const nodes = mine.map(n => {
      const st = K.status(state, n.id);
      return button(
        [
          h('i', { lang: 'ja', 'aria-hidden': 'true', text: signOf(n) }),
          how === 'wide' ? null : h('span', { class: 'sk-name', text: n.name }),
          n.id === fresh ? h('em', { class: 'sk-spark', 'aria-hidden': 'true' }) : null,
        ],
        e => {
          const at = armed;
          armed = null;
          if (e.detail && at !== n.id) return pick(n.id);
          pick(n.id);
          learn(n.id);
        },
        {
          class: `sk-node ${st}${n.row === 5 ? ' last' : ''}${n.id === sel ? ' on' : ''}${n.id === fresh ? ' fresh' : ''}`,
          'data-k': k(n.id),
          'data-tree': n.tree,
          'data-way': n.way,
          'data-first': n.id === sel ? true : null,
          'aria-label': `${n.name}, ${{ got: 'learnt', open: 'can be learnt', short: 'not enough points', shut: 'closed' }[st]}, ${many(n.cost, 'point')}`,
          onfocus: () => pick(n.id),
          onpointerdown: () => (armed = !all && sel === n.id ? n.id : null),
        },
      );
    });
    wall.append(...nodes);
    dead.push({ t, mine, nodes, plate, tags, glow });
  }
  const lay = () => {
    const w = wall.clientWidth,
      H = wall.clientHeight;
    if (!w || !H) return;
    lines.setAttribute('viewBox', `0 0 ${w} ${H}`);
    lines.replaceChildren();
    dead.forEach(({ t, mine, nodes, plate, tags, glow }, i) => {
      const at = Object.fromEntries(mine.map(n => [n.id, place(n, how, w, H, i)])),
        g = svg('g', { 'data-tree': t.id });
      const cw = w / dead.length;
      mine.forEach((n, j) => {
        const [x, y] = at[n.id];
        nodes[j].style.left = x + 'px';
        nodes[j].style.top = y + 'px';
      });
      Object.assign(glow.style, { left: cw * i + 'px', width: cw + 'px' });
      Object.assign(plate.style, { left: cw * i + 'px', width: cw + 'px' });
      tags.forEach((el, s) => {
        const tip = at[`${t.id}-${'ab'[s]}5`];
        if (how === 'flat') Object.assign(el.style, { left: '8px', top: s ? H - 14 + 'px' : '14px' });
        else Object.assign(el.style, { left: tip[0] + 'px', top: tip[1] - (how === 'wide' ? 56 : 42) + 'px' });
      });
      // the trunk and its roots, then a tube from each lamp to the next, with leaves
      const [rx, ry] = at[t.id],
        st0 = K.status(state, t.id) === 'got' ? 'got' : 'open',
        down = how === 'flat' ? null : H - (how === 'wide' ? 52 : 14);
      const tube = (d, st, more = '') => {
        g.append(svg('path', { d, class: `sk-glass ${st}${more}`, pathLength: 100 }));
        if (st === 'got')
          g.append(svg('path', { d, class: 'sk-core' + more, pathLength: 100 }), svg('path', { d, class: 'sk-run', pathLength: 100 }));
        if (st === 'open') g.append(svg('path', { d, class: 'sk-way-on', pathLength: 100 }));
      };
      if (how === 'flat') tube(`M4 ${ry + 18}C26 ${ry + 18} 24 ${ry} ${rx} ${ry}M4 ${ry - 18}C26 ${ry - 18} 24 ${ry} ${rx} ${ry}`, st0);
      else
        tube(
          `M${rx - 30} ${down}C${rx - 8} ${down} ${rx - 5} ${down - 6} ${rx - 4} ${ry}M${rx + 30} ${down}C${rx + 8} ${down} ${rx + 5} ${down - 6} ${rx + 4} ${ry}`,
          st0,
        );
      for (const n of mine) {
        if (!n.needs) continue;
        const st = K.status(state, n.id),
          a = at[n.needs],
          b = at[n.id],
          own = st === 'got' ? 'got' : st === 'open' ? 'open' : 'off',
          more = n.id === fresh ? ' fresh' : '';
        tube(bend(a, b, how), own, more);
        const d = leaves(a, b, n.way ? 1 : -1);
        g.append(svg('path', { d, class: `sk-leaf ${own}${more}` }));
      }
      lines.append(g);
    });
  };
  watch?.disconnect();
  watch = new ResizeObserver(() => {
    if (!wall.isConnected) return void watch?.disconnect();
    if (shape() !== how) return kit.render();
    lay();
  });
  watch.observe(wall);

  // how long a hurt car lasts is another tree: a way there, from the one about dealing blows
  const gold = button(
    [h('i', { lang: 'ja', 'aria-hidden': 'true', text: '金' }), h('span', { text: 'Taking damage: Kintsugi' })],
    () => (sound('ok'), kit.go('kintsugi')),
    { class: 'sk-gold', 'data-k': 'kintsugi' },
  );
  if (how !== 'wide' && trees[0].id === 'impact') wall.append(gold);

  // ------------------------------------------------ round it
  const lv = K.level(state),
    pts = K.left(state),
    tabs =
      how === 'wide'
        ? null
        : h(
            'nav',
            { class: 'sk-tabs' },
            TREES.map(t => {
              const news = NODES.some(n => n.tree === t.id && K.status(state, n.id) === 'open');
              return button(
                [
                  h('i', { lang: 'ja', 'aria-hidden': 'true', text: t.jp }),
                  h('span', { text: t.name }),
                  news ? h('em', { class: 'sk-new', 'aria-label': 'Something can be learnt' }) : null,
                ],
                () => {
                  sound('ok');
                  // where there is something to learn, or its first lamp
                  sel = (NODES.find(n => n.tree === t.id && K.status(state, n.id) === 'open') || NODE[t.id]).id;
                  all = false;
                  kit.focusNext('t-' + t.id);
                  kit.render();
                },
                { 'data-k': 't-' + t.id, 'data-tree': t.id, 'aria-pressed': String(t.id === trees[0].id) },
              );
            }),
          );
  fill();
  const spent = K.spent(K.got(state)),
    chased = kit.camp?.mode && kit.camp.police?.busy,
    el = panel(
      'full',
      'Driver skills',
      '技',
      h('div', { class: 'sk sk-' + how }, tabs, wall, box),
      [
        button(
          all ? 'One by one' : 'All together',
          () => {
            sound('ok');
            all = !all;
            kit.focusNext('sum');
            kit.render();
          },
          { 'data-k': 'sum', 'aria-pressed': String(all) },
        ),
        button(
          sure && spent ? 'Yes, take them back' : 'Take all points back',
          () => {
            if (!spent) return (sound('deny'), pop('Nothing is learnt yet', 'warn'));
            if (chased) return (sound('deny'), pop('Not with the police behind you', 'warn'));
            kit.focusNext('reset');
            if (performance.now() - sure > 6000) {
              sure = performance.now();
              sound('ok');
              kit.say(`${many(spent, 'point')} come back, free. Press again.`);
              return kit.render();
            }
            sure = 0;
            const n = K.forget(state);
            sound('dropped');
            kit.rise?.changed();
            kit.save();
            pop(`${many(n, 'point')} back to spend`, 'info');
            kit.render();
          },
          { 'data-k': 'reset', 'aria-disabled': String(!spent) },
        ),
        how === 'wide' ? gold : null,
        h('p', { class: 'sk-foot', text: 'Skills work on the open road, never in an event.' }),
      ],
      { money: false },
    );
  el.querySelector('header').append(
    h(
      'div',
      { class: 'sk-level', 'aria-label': `Level ${lv}, ${many(pts, 'point')} to spend` },
      h('span', { class: 'sk-lv' }, h('small', { text: 'Level' }), h('b', { text: lv })),
      h(
        'span',
        { class: 'sk-xp' },
        h('span', { class: 'sk-xpbar' }, h('i', { style: `width:${(K.share(state) * 100).toFixed(1)}%` })),
        h('small', {
          text: lv >= K.TOP ? 'The last level' : `${num(K.toNext(state))} ${how === 'tall' ? '' : 'driver points '}to level ${lv + 1}`,
        }),
      ),
      h(
        'span',
        { class: 'sk-pts' + (pts ? ' lit' : '') },
        h('b', { text: pts }),
        h('small', { text: pts === 1 ? 'point to spend' : 'points to spend' }),
      ),
    ),
  );
  if (sure && performance.now() - sure > 6000) sure = 0;
  return el;
}

// ---------------------------------------------------------------- on the road
const LIGHT = [0.16, 0.62, 0.78], // the ring round the car at a new level
  MIN = 8; // driver points for the road itself are written down in lots of this
/** Its part of the drive (js/rise-ui.js) */
export function create(E, camp, rise) {
  const state = () => camp.career.state,
    part = () => state().rise?.skills,
    // what a rewind takes back: driver points, the kilometres counted and what they have not yet brought
    t = { xp: 0, km: 0, rest: 0 };
  let told = 0, // the level last spoken of
    was = null, // the state this was begun for
    first = false,
    gleam = null;
  const get = (kind, d) => {
    const n = K.worth(kind, d);
    return n ? K.earn(state(), n, camp.career.perk('xp')) : null;
  };
  function begin() {
    const s = state();
    if (was === s) return;
    was = s;
    t.km = s.stats.km;
    t.rest = 0;
    if (!part()) {
      // a save from before: its level from all it has done, once
      const n = K.seed(s);
      if (n) (K.earn(s, 0, 0), ((s.rise ||= {}).skills = { xp: n, got: [] }));
      first = n >= K.from(2);
      told = first ? 0 : 1;
    } else told = K.level(s);
  }
  /** A new level: the line, the sound, a ring of light on the road and a gleam at the edge */
  function moment(lv) {
    const pts = K.left(state());
    rise.say({
      title: `Driver level ${lv}`,
      jp: first ? '技' : '昇級',
      text: first ? `${many(pts, 'skill point')} to spend. Pause, then Your rise.` : `${many(pts, 'skill point')} to spend`,
      kind: 'skills',
    });
    first = false;
    E.P?.sfx?.('level');
    camp.chain?.flash?.(LIGHT);
    if (!gleam) {
      gleam = document.createElement('div');
      gleam.className = 'sk-gleam';
      gleam.setAttribute('aria-hidden', 'true');
      E.stage.append(gleam);
      gleam.addEventListener('animationend', () => (gleam.hidden = true));
    }
    gleam.hidden = true;
    void gleam.offsetWidth;
    gleam.hidden = false;
  }
  camp.police?.wire?.listen(kind => {
    if (kind === 'out' && camp.mode === 'roam' && !camp.ev) get('law');
  });
  return {
    begin,
    hear(kind, d) {
      begin();
      const r = get(kind, d);
      if (r && kind === 'event' && d.out) d.out.xp = r; // shown with the result
    },
    step() {
      begin();
      const s = state(),
        d = s.stats.km - t.km;
      t.km = s.stats.km;
      if (d > 0 && d < 1) t.rest += d * K.XP.km;
      if (t.rest >= MIN) {
        K.earn(s, MIN, camp.career.perk('xp'));
        t.rest -= MIN;
      }
      const lv = K.level(s);
      if (lv < told) told = Math.max(1, told); // a rewind: it is not said twice
      if (lv > told && camp.mode === 'roam' && !camp.skill && !E.busy() && !camp.police.busy) {
        told = lv;
        moment(lv);
      }
    },
    keep(r) {
      t.xp = part()?.xp ?? null;
      const had = t.xp;
      r.num(t, 'xp');
      r.num(t, 'km');
      r.num(t, 'rest');
      if (r.back && had != null && t.xp != null) part().xp = Math.max(K.least(part().got), Math.min(had, t.xp));
    },
  };
}
