// The looks of the campaign's menus. Which are open is in career.js (STYLES); each look is styles/<skin>.css over the same menus, plus what is drawn
// behind them here: backdrops, the car as a drawing or a hologram, the map as a hologram. Nothing here can be pressed, and nothing is loaded until a style is on.
import { PARTS, PART_LEVELS, eventById, eventLength } from './career.js';
import { modelOf } from './finds.js';
import { LINES, RING, plan, route } from './net.js';
import { routeLine, coursePlace } from './gps.js';

const FONTS = {
  neo: 'Dela+Gothic+One&family=Chakra+Petch:wght@500;600;700',
  holo: 'Chakra+Petch:wght@500;600;700',
  city: 'Dela+Gothic+One&family=Chakra+Petch:wght@500;600;700',
};
/** skin: the style sheet, holo: cars and maps are holograms, map: colours of the map and minimap */
const LOOK = {
  neo: {
    skin: 'neo',
    map: {
      bg: '#0a0708',
      edge: '#8a1a20',
      road: '#2a0a0d',
      tunnel: '#4a1216',
      route: '#f3ead9',
      driven: '#7d6f62',
      event: '#ff5a55',
      shop: '#f3ead9',
    },
  },
  mix: {
    skin: 'neo',
    holo: true,
    map: { bg: '#0a0708', edge: '#2b8fa0', road: '#0b2a32', tunnel: '#16454f', route: '#ff4a44', driven: '#7a2a2a' },
  },
  holo: {
    skin: 'holo',
    holo: true,
    map: { bg: '#04121b', edge: '#2b8fa0', road: '#0b2a36', tunnel: '#16454f', route: '#ffffff', driven: '#4c8a96' },
  },
  city: { skin: 'city', map: {} },
};
const FRAMES = 24, // a turn of the car, 6 to a row (art/ui/holo-*.webp)
  STILL = 3; // from behind, on the left: where the labels point
/** Labels in the garage: the part, where its label stands and where it points, in hundredths of the car's picture */
const TAGS = [
  ['engine', 12, -8, 31, 46],
  ['brakes', 0, 90, 31, 60],
  ['tyres', 28, 112, 47, 74],
  ['turbo', 74, 112, 58, 80],
];
const svg = (tag, o) => {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in o) e.setAttribute(k, o[k]);
  return e;
};
/** The way an event goes, as points on the plan */
function wayOf(e) {
  if (!e.road) {
    const n = eventLength(e),
      out = [];
    for (let d = 0; d <= n; d += 40) {
      const p = coursePlace(e, d),
        q = plan(p.road, p.s);
      out.push([q.x, q.y]);
    }
    return out;
  }
  const r = e.to && route({ road: e.road, s: e.s }, { road: e.to.road || e.road, s: e.to.s }, e.streets);
  return r ? routeLine(r) : [];
}

/** gps: for the colours of the map. garage: the car the garage shows */
export function createStyles({ root, veil, h, career, gps, garage }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let on = null,
    decor = null,
    key = '',
    shown = '',
    timer = 0;
  const load = skin => {
    if (document.getElementById('skin-' + skin)) return;
    if (FONTS[skin])
      document.head.append(h('link', { rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=${FONTS[skin]}&display=swap` }));
    document.head.append(h('link', { id: 'skin-' + skin, rel: 'stylesheet', href: `styles/${skin}.css` }));
  };
  /** Puts on the style the save asks for */
  const wear = () => {
    const id = career.state.style || 'classic';
    if (id === on) return;
    on = id;
    const look = LOOK[id];
    root.dataset.look = look?.skin || '';
    root.dataset.style = id;
    if (look) load(look.skin);
    if (look?.holo) load('hologram');
    gps.tint(look?.map);
  };

  const art = (name, cls) => h('img', { class: cls, src: `art/ui/${name}.webp`, alt: '' });
  const turn = (el, f) => (el.style.backgroundPosition = `${(f % 6) * 20}% ${((f / 6) | 0) * (100 / 3)}%`);
  const hologram = (id, labels) => {
    const car = h('i', { class: 'sd-spin', style: `background-image:url(art/ui/holo-${id}.webp)` }),
      box = h(
        'div',
        { class: 'sd-holo' + (labels ? ' still' : '') },
        h('i', { class: 'sd-beam' }),
        h('i', { class: 'sd-pad' }),
        h('i', { class: 'sd-pad in' }),
        car,
      );
    let f = labels ? STILL : 14;
    turn(car, f);
    if (!labels && !calm.matches) timer = setInterval(() => document.hidden || turn(car, (f = (f + 1) % FRAMES)), 130);
    if (labels) {
      const parts = career.state.cars[labels]?.parts || {},
        lines = svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'sd-lines' });
      for (const [p, x, y, tx, ty] of TAGS) {
        lines.append(svg('path', { d: `M${x + 1} ${y}L${tx} ${ty}`, 'vector-effect': 'non-scaling-stroke' }));
        box.append(
          h('i', { class: 'sd-dot', style: `left:${tx}%;top:${ty}%` }),
          h(
            'div',
            { class: 'sd-tag', style: `left:${x}%;top:${y}%` },
            h('b', { text: PARTS[p].name }),
            h('small', { text: PART_LEVELS[p][parts[p] || 0] }),
          ),
        );
      }
      box.insertBefore(lines, car.nextSibling);
    }
    return box;
  };
  const drawing = (id, side) => art(`neo-${id}-${side}`, 'sd-car ' + side);
  const chart = e => {
    const el = svg('svg', { viewBox: '-1750 -1750 3950 3400', class: 'sd-map' }),
      g = svg('g', {});
    for (const { id, pts } of LINES)
      g.append(
        svg('polyline', {
          points: pts
            .filter((_, i) => i % 4 === 0 || i === pts.length - 1)
            .map(p => `${p[0] | 0},${p[1] | 0}`)
            .join(' '),
          class: RING.includes(id) ? 'ring' : '',
        }),
      );
    const way = e ? wayOf(e) : [];
    if (way.length) {
      g.append(svg('polyline', { points: way.map(p => `${p[0] | 0},${p[1] | 0}`).join(' '), class: 'way' }));
      g.append(svg('circle', { cx: way[0][0], cy: way[0][1], r: 60 }));
    }
    el.append(g);
    return h('div', { class: 'sd-chart' }, h('i', { class: 'sd-pad' }), el);
  };
  const giant = t => h('b', { class: 'sd-giant' + (t.length > 2 ? ' long' : ''), lang: 'ja', text: t });
  const trails = () => [0, 1, 2, 3].map(i => h('i', { class: 'sd-trail t' + i }));
  const HOME = ['hub', 'styles', 'settings', 'rumours'],
    SHEET = ['event', 'results', 'slip', 'slipResult', 'jobend', 'pulled'];
  /** What stands behind a screen: [name, build] or null, where the street or the workshop itself is seen */
  const scene = (screen, arg) => {
    const look = LOOK[on];
    if (!look || look.skin === 'city') return null;
    const { skin, holo } = look,
      neo = skin === 'neo';
    if (HOME.includes(screen)) {
      const id = modelOf(career.state.current || 'tsubame');
      return [
        'home ' + id,
        () => [
          neo ? [art('neo-main', 'sd-back'), trails()] : [h('i', { class: 'sd-grid' }), chart()],
          holo ? hologram(id) : drawing(id, 'a'),
        ],
      ];
    }
    if (screen === 'garage') {
      const car = garage(),
        id = car && modelOf(car);
      if (!id) return null;
      const sum = JSON.stringify(career.state.cars[car]?.parts || {});
      return [
        `garage ${car} ${sum}`,
        () => [
          neo ? [giant('車庫'), h('i', { class: 'sd-floor' }), trails()] : h('i', { class: 'sd-grid' }),
          holo ? hologram(id, car) : drawing(id, 'b'),
        ],
      ];
    }
    if (SHEET.includes(screen)) {
      const e = screen === 'event' ? eventById(arg) : screen === 'results' ? arg.ev : null,
        id = modelOf(career.state.current || 'tsubame'),
        word =
          screen === 'results'
            ? arg.result.medal
              ? '勝利'
              : '敗北'
            : screen === 'pulled'
              ? '停止'
              : e?.jp.length === 3
                ? e.jp
                : (e?.jp || '勝負').slice(0, 2);
      return [
        `sheet ${screen} ${e?.id}`,
        () => [
          neo ? [art('neo-event', 'sd-back'), trails(), giant(word)] : h('i', { class: 'sd-grid' }),
          holo && e ? chart(e) : neo && !holo ? drawing(id, 'a') : hologram(id),
        ],
      ];
    }
    return null;
  };
  /** Shows a screen's panel, with what belongs behind it. The backdrop stays as it is while the same screen is drawn again */
  const dress = (screen, arg, el) => {
    wear();
    const was = key,
      next = scene(screen, arg);
    key = next ? on + ' ' + next[0] : '';
    if (key !== was || !key) {
      clearInterval(timer);
      decor = next && h('div', { class: 'cm-decor', 'aria-hidden': 'true' }, next[1]());
      veil.replaceChildren(...(decor ? [decor, el] : [el]));
    } else {
      while (decor.nextSibling) decor.nextSibling.remove();
      veil.append(el);
    }
    veil.classList.toggle('same', screen === shown);
    shown = screen;
  };
  const undress = () => {
    clearInterval(timer);
    decor = null;
    key = '';
    shown = '';
  };
  wear();
  return { wear, dress, undress };
}
