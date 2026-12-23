// Map and navigation: the minimap, the next-turn card and the full map. Roads come only from js/net.js. Styles: gps.css.
import { ROAD, ROADS, RING, LINES, JUNCTIONS, TUN, plan, nearest, route, quarter } from './net.js';
import { EVENTS, SHOPS, TRAPS, DISTRICTS } from './career.js';
import { areas as rumours } from './finds.js';
import { areas as tips } from './stash.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FONT = "DotGothic16, 'MS Gothic', monospace";
/** Road id of a thing on the map (events, shops, traps, the player) */
const roadOf = x => x.road || RING[x.di];
const COL = {
  bg: '#171126',
  edge: '#77659c',
  road: '#2d2542',
  tunnel: '#4a3f66',
  route: '#8ff5dc',
  driven: '#3f7d74',
  preview: '#ffd27a',
  ink: '#f7ead8',
  dark: '#0a0612',
  red: '#ff6a5e',
  rival: '#ff6a5e',
  police: '#4f9dff',
  traffic: '#a99bc4',
  event: '#ffd9a0',
  trap: '#8ff5dc',
  shop: '#7fd3ff',
  bar: '#ff9ec4',
  friend: '#ffd27a',
};
const USUAL = { ...COL };
const colourOf = kind =>
  ({
    trap: COL.trap,
    garage: COL.shop,
    dealer: COL.shop,
    meet: COL.event,
    bar: COL.bar,
    shop: COL.shop,
    rival: COL.rival,
    traffic: COL.traffic,
  })[kind] || COL.event;
// downtown quarters in plan metres: x0, y0, x1, y1
const QUARTERS = [
  [-370, -350, -5, 5, 'rgba(120,190,150,.13)'],
  [-5, -350, 350, 5, 'rgba(110,160,255,.14)'],
  [-370, 5, -5, 370, 'rgba(255,140,90,.13)'],
  [-5, 5, 350, 370, 'rgba(255,215,130,.13)'],
];
const ARROW = {
  // 8x8 pixel arrows for the card
  left: 'M2 1h1v1h4v5H5V4H3v1H2V4H1V3H0V3h1V2h1z',
  right: 'M5 1h1v1h1v1h1v0H7v1H6v1H5V4H3v3H1V2h4z',
  straight: 'M3 0h2v1h1v1h1v1H5v5H3V3H1V2h1V1h1z',
  branch: 'M0 1h4v1H3v1h1v1h1v4H3V4H2V4H1v1H0zM6 0h2v8H6z',
  stay: 'M4 1h1V0h2v1h1v1H7v6H5V2H4zM1 0h2v8H1z',
  back: 'M2 0h4v1h1v1h1v6H6V2H2v3h2v1H3v1H1V6H0V5h1V1h1z',
  flag: 'M1 0h1v8H1zM2 0h6v5H2z',
};
const roundDist = m =>
  m < 30 ? 'Now' : m < 95 ? Math.round(m / 10) * 10 + ' m' : m < 975 ? Math.round(m / 50) * 50 + ' m' : (m / 1000).toFixed(1) + ' km';
const distText = m => (m < 975 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(1) + ' km');
const timeText = (len, turns = 0) => {
  const t = len / 19 + turns * 3; // about 70 km/h, with a little for each turn
  return t < 55 ? `about ${Math.max(10, Math.round(t / 10) * 10)} s` : `about ${Math.round(t / 60)} min`;
};

// ---------------------------------------------------------------- shapes built once from the net
const SHAPES = LINES.map(({ id, pts }) => {
  const R = ROAD[id],
    open = [],
    dark = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const inside = R.gated && (pts[i + 1][2] <= TUN + 0.1 || pts[i][2] >= R.mouth - 0.1),
      list = inside ? dark : open,
      last = list[list.length - 1];
    if (last && last[last.length - 1] === pts[i]) last.push(pts[i + 1]);
    else list.push([pts[i], pts[i + 1]]);
  }
  return { id, pts, open, dark };
});
const BOUNDS = (() => {
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const { pts } of LINES)
    for (const [x, y] of pts) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  return { x0, y0, x1, y1 };
})();
/** A route as a line of points on the plan, taken from LINES */
export function routeLine(r) {
  const out = [];
  for (const { road, a, b } of r.legs) {
    const lo = Math.min(a, b),
      hi = Math.max(a, b),
      mid = LINES.find(l => l.id === road).pts.filter(p => p[2] > lo && p[2] < hi),
      p = plan(road, a),
      q = plan(road, b);
    if (b < a) mid.reverse();
    out.push([p.x, p.y], ...mid.map(m => [m[0], m[1]]), [q.x, q.y]);
  }
  return out;
}
/** The place `d` metres past a loop event's start line, driving the way the ring runs */
export function coursePlace(c, d) {
  let i = c.di,
    s = c.s;
  for (;;) {
    const R = ROAD[RING[i]];
    if (d <= R.to - s) return { road: R.id, s: s + d };
    d -= R.to - s;
    i = (i + 1) % RING.length;
    s = ROAD[RING[i]].from;
  }
}
const lapLength = RING.reduce((n, id) => n + ROAD[id].to - ROAD[id].from, 0);
/** The way a loop event goes from metre a to metre b, as the legs of a route */
export function courseLegs(c, a, b) {
  const legs = [];
  let { road, s } = coursePlace(c, a),
    left = b - a;
  while (left > 0.01) {
    const R = ROAD[road],
      n = Math.min(left, R.to - s);
    if (n > 0.01) legs.push({ road, a: s, b: s + n });
    left -= n;
    road = RING[(RING.indexOf(road) + 1) % RING.length];
    s = ROAD[road].from;
  }
  return legs;
}
/** A loop event's way as lines on the plan: what is still to drive (a lap of it at most) and what is behind */
export function courseLines(c) {
  const line = (a, b) => {
    const legs = courseLegs(c, a, b);
    return legs.length ? routeLine({ legs }) : [];
  };
  const gone = clamp(c.gone, 0, c.dist),
    end = Math.min(c.dist, gone + lapLength);
  return {
    ahead: line(gone, end),
    behind: line(Math.max(0, end - lapLength), gone),
    finish: coursePlace(c, c.dist),
    left: c.dist - gone,
  };
}
/** Where a road place is, in words */
function areaName(road, s) {
  const R = ROAD[road];
  if (R.ring) return DISTRICTS[R.di].name;
  if (R.path.dead || R.id === 'garage') return R.name;
  const p = plan(road, s);
  if (R.gated && (s < TUN || s > R.mouth)) return 'City tunnel';
  return quarter(p.x, p.y).name;
}

/** Search areas: of rumoured cars and of hidden parts */
const areas = (s, at) => [...rumours(s, at), ...tips(s, at)];
/** A rumour's search area: a soft disc with a broken edge. strong: for one drawn very small */
function softCircle(g, x, y, r, strong, rgb = '255,210,122') {
  if (!(r > 0)) return;
  const fill = g.createRadialGradient(x, y, 0, x, y, r);
  fill.addColorStop(0, `rgba(${rgb},${0.2 * strong})`);
  fill.addColorStop(0.75, `rgba(${rgb},${0.14 * strong})`);
  fill.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, r, 0, 2 * Math.PI);
  g.fill();
  g.strokeStyle = `rgba(${rgb},${0.5 * strong})`;
  g.lineWidth = 1;
  g.setLineDash([3, 4]);
  g.beginPath();
  g.arc(x, y, r * 0.9, 0, 2 * Math.PI);
  g.stroke();
  g.setLineDash([]);
}

export function createGps(kit) {
  const { h, icon, button, panel, career, act, sound, say } = kit;
  let target = null,
    nav = null, // the route being followed: {r, dir, i, base, line}
    mode = 'roam',
    rivals = [],
    course = null, // a loop event under way: {di, s, dist, gone}
    courseWas = null, // its lines, made again every few metres
    courseKey = '',
    canvas = null,
    size = 'near',
    last = null, // the latest car
    lastUpdate = -1e9,
    lastHud = 0,
    range = 0,
    stretch = 1,
    places = null,
    placesAt = -1e9,
    turnedFor = 0,
    wait = 0,
    chimed = null;
  const stats = { routes: 0, arrivals: 0 };

  // ------------------------------------------------------------ places
  function placeList() {
    const spots = new Map(),
      order = { open: 0, done: 1, locked: 2 };
    for (const e of EVENTS) {
      const st = career.status(e.id),
        o = spots.get(e.spot);
      if (!o || order[st.status] < order[o.st.status] || (st.status === o.st.status && st.status !== 'locked'))
        spots.set(e.spot, { e, st });
    }
    return [...spots.values()];
  }
  const at = (x, key, kind, name) => {
    const road = roadOf(x),
      p = plan(road, x.s);
    return { key, kind, name, jp: x.jp, road, s: x.s, x: p.x, y: p.y };
  };
  function miniPlaces() {
    const now = performance.now();
    if (!places || now - placesAt > 1000) {
      placesAt = now;
      places = [
        ...placeList()
          .filter(q => q.st.status !== 'locked')
          .map(q => at(q.e, q.e.id, q.e.type, q.e.name)),
        ...SHOPS.filter(p => career.welcome(p)).map(p => at(p, p.id, p.kind, p.name)),
        ...TRAPS.map(t => at(t, t.id, 'trap', t.name)),
      ];
    }
    return places;
  }

  let circles = [],
    circlesAt = -1e9;
  function miniAreas() {
    const now = performance.now();
    if (now - circlesAt > 1000) {
      circlesAt = now;
      circles = areas(career.state, plan);
    }
    return circles;
  }

  // ------------------------------------------------------------ destination and route
  function setTarget(t) {
    if (typeof t === 'string') {
      const x = [...EVENTS, ...SHOPS, ...TRAPS].find(e => e.id === t);
      if (!x) return false;
      t = { road: roadOf(x), s: x.s, name: x.name, jp: x.jp, key: x.id };
    }
    if (!t || !ROAD[t.road]) return false;
    const R = ROAD[t.road],
      s = clamp(t.s, R.from, R.to);
    const next = { road: t.road, s, name: t.name || R.name, jp: t.jp ?? (t.name ? undefined : R.jp), key: t.key || null };
    if (errand && next.key !== 'finish') {
      own = next; // chosen during a run: it waits until the run is over
      return true;
    }
    target = next;
    nav = null;
    wait = 0;
    chimed = null;
    return true;
  }
  function clear() {
    if (errand) return void (own = null);
    target = nav = null;
    chimed = null;
    showCard(null);
  }
  /** During a run to a place the guidance leads there. Your own destination comes back afterwards. */
  let errand = null,
    tandem = false,
    own = null;
  const guiding = () => mode === 'roam' || !!errand;
  function follows(goal) {
    if (goal === errand) return;
    if (!errand) own = target;
    errand = goal;
    if (goal) setTarget({ ...goal, key: 'finish' });
    else if (own) setTarget(own);
    else clear();
    if (!goal) own = null;
  }
  const dirOf = car => (Math.cos(car.psi) >= 0 ? 1 : -1);
  function compute(car) {
    const from = { road: car.road, s: car.s, dir: dirOf(car) },
      r = route(from, { road: target.road, s: target.s });
    stats.routes++;
    turnedFor = 0;
    wait = 0.5;
    if (!r) return (nav = null);
    const base = [];
    let len = 0;
    for (const l of r.legs) {
      base.push(len);
      len += Math.abs(l.b - l.a);
    }
    nav = { r, from, dir: from.dir, i: 0, base, line: routeLine(r), done: 0 };
  }
  /** Metres driven along the route, or null when the car has left it */
  function progress(car) {
    const { legs } = nav.r,
      facing = dirOf(car);
    let best = null;
    for (let i = nav.i; i < Math.min(legs.length, nav.i + 3); i++) {
      const l = legs[i];
      if (l.road !== car.road) continue;
      const sg = Math.sign(l.b - l.a) || nav.dir,
        d = (car.s - l.a) * sg,
        n = Math.abs(l.b - l.a),
        expect = i ? sg : nav.dir;
      if (d < -20 || d > n + 20) continue;
      // where the route doubles back, two legs hold this place: take the one that runs the way the car faces
      if (!best || (best.expect !== facing && expect === facing)) best = { i, expect, done: nav.base[i] + clamp(d, 0, n) };
    }
    if (!best) return null;
    nav.i = best.i;
    nav.expect = best.expect;
    return best.done;
  }
  function arrived(car) {
    if (car.road === target.road && Math.abs(car.s - target.s) < 25) return true;
    if (car.road === 'garage') return false; // floors over floors
    const a = plan(car.road, car.s),
      b = plan(target.road, target.s);
    return Math.hypot(a.x - b.x, a.y - b.y) < 14;
  }
  function follow(dt, car) {
    if (course?.city) return courseCard(car);
    if (!target || !guiding()) return showCard(null);
    if (!errand && arrived(car)) {
      kit.pop(`Arrived: ${target.name}`);
      say(`Arrived at ${target.name}`);
      sound('bank');
      stats.arrivals++;
      return clear();
    }
    wait -= dt;
    if (!nav) compute(car);
    if (!nav) return showCard(null);
    let done = progress(car);
    if (done != null) {
      const turned = dirOf(car) !== nav.expect && Math.abs(Math.cos(car.psi)) > 0.3;
      turnedFor = turned ? turnedFor + dt : 0;
    }
    if ((done == null || turnedFor > 0.6) && wait <= 0) {
      compute(car);
      if (!nav) return showCard(null);
      done = progress(car);
    }
    if (done != null) nav.done = done;
    // up or down the garage there is only one way, and with someone sliding in front of you nobody reads a card
    showCard(errand && (tandem || (car.road === 'garage' && nav.r.legs.length === 1)) ? null : car);
  }

  // ------------------------------------------------------------ the next-turn card
  const svg = (d, cls) => {
    const v = document.createElementNS(SVGNS, 'svg');
    v.setAttribute('viewBox', '0 0 8 8');
    v.setAttribute('class', cls);
    v.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', d);
    v.append(p);
    return v;
  };
  const C = {};
  const card = h(
    'div',
    { class: 'gps-card', role: 'group', 'aria-label': 'Route guidance', hidden: true },
    (C.arrow = svg(ARROW.straight, 'gps-arrow')),
    h(
      'div',
      { class: 'gps-next' },
      (C.dist = h('b', { class: 'gps-dist' })),
      (C.what = h('span', { class: 'gps-what' })),
      h('span', { class: 'gps-road' }, (C.road = h('span')), (C.jp = h('small', { lang: 'ja' }))),
    ),
    (C.left = h('small', { class: 'gps-left' })),
  );
  const put = (el, v) => {
    if (el.textContent !== v) el.textContent = v;
  };
  /** A race on the streets: the same card reads its course, or the way back to it */
  function courseCard(car) {
    const back = course.back;
    showCard(
      car,
      back ? { r: back, done: 0, i: 0, dir: dirOf(car) } : { r: { len: course.dist, turns: course.turns }, done: course.at, i: 1 },
      back ? { name: 'the course', jp: 'コース', race: true } : { name: 'Finish', jp: 'ゴール', race: true },
    );
  }
  function showCard(car, nav_ = nav, to = target) {
    if (!car || !nav_) {
      if (!card.hidden) card.hidden = true;
      return;
    }
    const { r } = nav_,
      left = Math.max(0, r.len - nav_.done),
      turn = r.turns.find(t => t.at > nav_.done - 8);
    // route() turns round at a junction as two turns at one place
    const uturn = turn && r.turns.some(t => t !== turn && Math.abs(t.at - turn.at) < 1);
    let arrow = 'straight',
      what = 'Head to',
      name = to.name,
      jp = to.jp || '',
      dist = left;
    if (r.back && nav_.i === 0 && dirOf(car) === nav_.dir) {
      arrow = 'back';
      what = 'Turn round';
    } else if (uturn) {
      dist = Math.max(0, turn.at - nav_.done);
      arrow = 'back';
      what = 'Turn round at the junction';
      name = jp = '';
    } else if (turn) {
      dist = Math.max(0, turn.at - nav_.done);
      name = turn.name;
      jp = turn.jp;
      arrow = turn.kind === 'straight' ? 'stay' : turn.kind;
      what = { left: 'Turn left for', right: 'Turn right for', branch: 'Lane left for', straight: 'Right lane for' }[turn.kind];
      const key = `${turn.road}:${Math.round(turn.s)}:${turn.kind}:${course?.city ? Math.round(turn.at) : ''}`; // every lap chimes
      if (chimed !== key && dist < (turn.kind === 'left' || turn.kind === 'right' ? 160 : 260)) {
        chimed = key;
        sound('ok');
      }
    } else arrow = 'flag';
    if (card.dataset.arrow !== arrow) {
      card.dataset.arrow = arrow;
      C.arrow.firstChild.setAttribute('d', ARROW[arrow]);
    }
    put(C.dist, arrow === 'back' && !uturn ? '' : roundDist(dist));
    put(C.what, what);
    put(C.road, arrow === 'back' ? '' : name);
    put(C.jp, arrow === 'back' ? '' : jp);
    // a race has its own clock: no guess at the time
    const eta = to.race ? '' : ` · ${timeText(left, r.turns.filter(t => t.at > nav_.done).length)}`;
    put(C.left, `${distText(left)} left${eta}`);
    if (card.hidden) card.hidden = false;
  }

  // ------------------------------------------------------------ the way a loop event goes
  function courseNow() {
    if (!course) return null;
    const key = course.city
      ? `${course.key}:${course.back?.len | 0}`
      : [course.di, course.s, course.dist, Math.round(course.gone / 8)].join();
    if (key !== courseKey) {
      courseKey = key;
      const line = legs => routeLine({ legs });
      courseWas = course.city
        ? {
            ahead: line(course.ahead),
            behind: line(course.behind),
            finish: course.finish,
            left: course.left,
            back: course.back && line(course.back.legs),
          }
        : courseLines(course);
    }
    return courseWas;
  }

  // ------------------------------------------------------------ minimap
  // Stroking the city every frame costs too much, so it is painted once for each size and then only turned and scaled.
  const sheets = {};
  function sheet(name) {
    if (sheets[name]) return sheets[name];
    const k = (name === 'wide' ? 64 : 48) / RANGE[name][0], // pixels per metre with the car at rest
      pad = 40,
      x = BOUNDS.x0 - pad,
      y = BOUNDS.y0 - pad,
      img = document.createElement('canvas');
    img.width = Math.ceil((BOUNDS.x1 - BOUNDS.x0 + 2 * pad) * k);
    img.height = Math.ceil((BOUNDS.y1 - BOUNDS.y0 + 2 * pad) * k);
    const g = img.getContext('2d');
    g.fillStyle = COL.bg;
    g.fillRect(0, 0, img.width, img.height);
    g.setTransform(k, 0, 0, k, -x * k, -y * k);
    for (const [x0, y0, x1, y1, c] of QUARTERS) {
      g.fillStyle = c;
      g.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    g.lineJoin = g.lineCap = 'round';
    const lines = (lists, w, c, dash) => {
      g.lineWidth = w / k;
      g.strokeStyle = c;
      g.setLineDash(dash ? [3 / k, 4 / k] : []);
      g.beginPath();
      for (const l of lists) l.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
      g.stroke();
    };
    const open = SHAPES.flatMap(q => q.open),
      dark = SHAPES.flatMap(q => q.dark);
    lines(dark, 9, COL.tunnel);
    lines(open, 9, COL.edge);
    lines(open, 6, COL.road);
    lines(dark, 6, COL.road);
    lines(dark, 1, COL.edge, true);
    return (sheets[name] = { img, x, y, k });
  }
  const RANGE = { near: [165, 110], wide: [430, 220] }; // metres from the car to the side, at rest and added at speed
  /** The place and heading on the plan */
  const locate = car => {
    const p = plan(car.road, car.s, car.lat);
    return { x: p.x, y: p.y, a: p.a + car.psi };
  };
  /** How far the plan moves per metre of road here: tunnels are drawn stretched */
  const stretchAt = car => {
    const R = ROAD[car.road];
    if (!R.gated) return 1;
    const a = plan(car.road, clamp(car.s - 3, R.from, R.to - 6)),
      b = plan(car.road, clamp(car.s + 3, R.from + 6, R.to));
    return clamp(Math.hypot(b.x - a.x, b.y - a.y) / 6, 1, 5);
  };
  function mini(cv, car, opts = {}) {
    const W = size === 'wide' ? 128 : 96;
    if (cv.width !== W) cv.width = cv.height = W;
    const g = cv.getContext('2d');
    const me = locate(car),
      cx = W / 2,
      cy = Math.round(W * 0.62),
      R = range || RANGE[size === 'wide' ? 'wide' : 'near'][0],
      k = W / 2 / R,
      cs = Math.cos(me.a),
      sn = Math.sin(me.a),
      A = k * cs,
      B = -k * sn,
      C_ = k * sn,
      D = k * cs,
      E = cx - (A * me.x + C_ * me.y),
      F = cy - (B * me.x + D * me.y),
      X = (x, y) => A * x + C_ * y + E,
      Y = (x, y) => B * x + D * y + F;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = COL.bg;
    g.fillRect(0, 0, W, W);
    g.setTransform(A, B, C_, D, E, F);
    const bg = sheet(size === 'wide' ? 'wide' : 'near');
    g.drawImage(bg.img, bg.x, bg.y, bg.img.width / bg.k, bg.img.height / bg.k);
    const trace = (l, colour) => {
      // only the stretches of the route that can be seen
      const reach = R * 1.8;
      g.lineJoin = g.lineCap = 'round';
      g.lineWidth = 3 / k;
      g.strokeStyle = colour;
      g.beginPath();
      let pen = false;
      for (let i = 1; i < l.length; i++) {
        const [x0, y0] = l[i - 1],
          [x1, y1] = l[i];
        if (
          Math.min(x0, x1) > me.x + reach ||
          Math.max(x0, x1) < me.x - reach ||
          Math.min(y0, y1) > me.y + reach ||
          Math.max(y0, y1) < me.y - reach
        ) {
          pen = false;
          continue;
        }
        if (!pen) g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        pen = true;
      }
      g.stroke();
    };
    const way = opts.bare ? null : courseNow();
    if (way) {
      trace(way.behind, COL.driven);
      trace(way.ahead, COL.route);
      if (way.back) trace(way.back, COL.route);
    } else if (nav && target && guiding()) trace(nav.line, COL.route);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const rim = 6,
      held = (x, y) => [Math.round(clamp(x, rim, W - rim)), Math.round(clamp(y, rim, W - rim))];
    // a thing off the map is held on the rim in its true direction from the car, inside the map's cut corners (campaign.css)
    const edge = (x, y) => {
      const dx = x - cx,
        dy = y - cy,
        half = W / 2 - rim,
        corner = W * 0.72 - rim * 1.5;
      let f = 1;
      for (const [u, v, most] of [
        [1, 0, half],
        [-1, 0, half],
        [0, 1, half],
        [0, -1, half],
        [1, 1, corner],
        [1, -1, corner],
        [-1, 1, corner],
        [-1, -1, corner],
      ]) {
        const grows = u * dx + v * dy;
        if (grows > 0) f = Math.min(f, (most - u * (cx - W / 2) - v * (cy - W / 2)) / grows);
      }
      return { x: Math.round(cx + dx * f), y: Math.round(cy + dy * f), off: f < 1 };
    };
    const pin = (x, y, kind) => {
      g.fillStyle = COL.dark;
      g.fillRect(x - 4, y - 4, 8, 8);
      g.fillStyle = colourOf(kind);
      if (kind === 'shop' || kind === 'garage' || kind === 'dealer' || kind === 'bar') {
        g.fillRect(x - 3, y - 1, 6, 2);
        g.fillRect(x - 1, y - 3, 2, 6);
      } else if (kind === 'trap') {
        g.fillRect(x - 1, y - 3, 2, 3);
        g.fillRect(x - 1, y + 1, 2, 2);
      } else g.fillRect(x - 3, y - 3, 6, 6);
    };
    if (opts.bare) return { x: cx, y: cy, k };
    // rumours: a soft circle to search, never a pin
    for (const a of miniAreas()) {
      const x = X(a.x, a.y),
        y = Y(a.x, a.y);
      if (Math.hypot(x - W / 2, y - W / 2) - a.r * k < W / 2 - rim) softCircle(g, x, y, a.r * k, 1, a.rgb);
      else if (!a.quiet) {
        // none of it on the map: a small round mark on the rim, the way to it
        const at = edge(x, y);
        softCircle(g, at.x, at.y, 6, 2);
      }
    }
    if (mode === 'roam') {
      const reach = Math.max(520, R * 2.4);
      for (const p of miniPlaces()) {
        if (Math.abs(p.x - me.x) > reach || Math.abs(p.y - me.y) > reach) continue;
        pin(...held(X(p.x, p.y), Y(p.x, p.y)), p.kind);
      }
    }
    if (way) {
      const p = plan(way.finish.road, way.finish.s),
        { x, y } = edge(X(p.x, p.y), Y(p.x, p.y));
      g.fillStyle = COL.dark;
      g.fillRect(x - 5, y - 5, 10, 10);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          g.fillStyle = (i + j) % 2 ? COL.dark : COL.ink;
          g.fillRect(x - 4 + i * 2, y - 4 + j * 2, 2, 2);
        }
    }
    if (target && guiding()) {
      const t = plan(target.road, target.s),
        { x, y } = edge(X(t.x, t.y), Y(t.x, t.y));
      g.fillStyle = COL.dark;
      g.fillRect(x - 3, y - 8, 10, 10);
      g.fillStyle = COL.ink;
      g.fillRect(x - 2, y - 7, 2, 8);
      g.fillStyle = COL.red;
      g.fillRect(x, y - 7, 6, 5);
    }
    // north, on the rim
    const nx = -sn,
      ny = -cs,
      nk = (W / 2 - 9) / Math.max(Math.abs(nx), Math.abs(ny));
    g.fillStyle = COL.dark;
    g.fillRect(Math.round(W / 2 + nx * nk) - 5, Math.round(W / 2 + ny * nk) - 5, 10, 11);
    g.fillStyle = COL.ink;
    for (const [u, v, w, ht] of [
      [-3, -3, 2, 7],
      [2, -3, 2, 7],
      [-1, -2, 1, 2],
      [0, -1, 1, 2],
      [1, 0, 1, 2],
    ])
      g.fillRect(Math.round(W / 2 + nx * nk) + u, Math.round(W / 2 + ny * nk) + v, w, ht);
    if (opts.car !== false) {
      const x = cx - 6,
        y = cy - 8;
      g.fillStyle = COL.dark;
      for (const [u, v, w] of [
        [4, 0, 4],
        [2, 4, 8],
        [0, 8, 12],
      ])
        g.fillRect(x + u, y + v, w, 5);
      g.fillStyle = COL.route;
      for (const [u, v, w] of [
        [5, 1, 2],
        [4, 4, 4],
        [3, 7, 6],
        [1, 10, 3],
        [8, 10, 3],
      ])
        g.fillRect(x + u, y + v, w, 3);
    }
    // the other cars that matter, each at its own place on the road: a red diamond, yellow for a friend or a stop; hollow when held on the rim
    const opps = rivals.map(o => {
      const p = plan(o.road, o.s, o.lat),
        at = edge(X(p.x, p.y), Y(p.x, p.y));
      const diamond = (r, colour) => {
        g.fillStyle = colour;
        for (let v = -r; v <= r; v++) g.fillRect(at.x - (r - Math.abs(v)), at.y + v, 2 * (r - Math.abs(v)) + 1, 1);
      };
      if (o.police) {
        // a blue square, dark in the middle when held on the rim
        for (const [r, colour] of [
          [5, COL.dark],
          [4, COL.police],
          [at.off ? 2 : 1, at.off ? COL.dark : COL.ink],
        ]) {
          g.fillStyle = colour;
          g.fillRect(at.x - r, at.y - r, 2 * r + 1, 2 * r + 1);
        }
        return at;
      }
      diamond(5, COL.dark);
      diamond(4, o.friend ? COL.friend : COL.rival);
      if (at.off) diamond(2, COL.dark);
      else diamond(1, COL.ink);
      return at;
    });
    return { x: cx, y: cy, k, opps };
  }
  function offFace(cv) {
    if (cv.width !== 64) {
      cv.width = 64;
      cv.height = 32;
    } else if (cv.height === 32 && cv.dataset.off) return;
    cv.dataset.off = '1';
    const g = cv.getContext('2d');
    g.fillStyle = COL.bg;
    g.fillRect(0, 0, 64, 32);
    g.fillStyle = COL.ink;
    g.font = `16px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('地図', 32, 17);
  }
  function setSize(v) {
    size = v;
    range = 0;
    if (canvas) {
      delete canvas.dataset.off;
      canvas.dataset.size = size;
      if (size === 'off') offFace(canvas);
      else {
        canvas.width = canvas.height = size === 'wide' ? 128 : 96;
        if (last) mini(canvas, last);
      }
    }
    return size;
  }
  function cycle() {
    sound('move');
    return setSize({ near: 'wide', wide: 'off', off: 'near' }[size]);
  }
  /** A tap or click: small, large, then the full map. K also has 'off', and a tap brings it back from there */
  function tap() {
    if (size !== 'wide') return size === 'off' ? cycle() : (sound('move'), setSize('wide'));
    setSize('near');
    act('openMap');
  }
  /** The minimap canvas of the HUD */
  function attach(cv) {
    canvas = cv;
    cv.dataset.size = size;
    cv.setAttribute('role', 'button');
    cv.setAttribute('tabindex', '-1');
    cv.setAttribute('aria-label', 'Minimap. Press for a larger one, press again for the full map');
    cv.addEventListener('click', tap);
    cv.hidden = true;
  }

  // ------------------------------------------------------------ every frame, and from the HUD
  function run(dt, car) {
    last = car;
    follow(dt, car);
    stretch += (stretchAt(car) - stretch) * Math.min(1, dt * 1.5);
    if (!canvas) return;
    if (canvas.hidden) canvas.hidden = false;
    if (size === 'off') return offFace(canvas);
    const [base, fast] = RANGE[size],
      want = (base + fast * clamp(Math.abs(car.v) / 60, 0, 1)) * (1 + (stretch - 1) * 0.6);
    range = range ? range + (want - range) * (1 - Math.exp(-dt * 1.6)) : want;
    mini(canvas, car);
  }
  /** Called once a frame with camp.hud().car or null */
  function update(dt, car) {
    lastUpdate = performance.now();
    if (car) run(dt, car);
  }
  /** Called by the menu with each HUD state. It also drives the map while nothing calls update(). */
  function hud(st) {
    const now = performance.now(),
      dt = Math.min(0.25, (now - lastHud) / 1000);
    lastHud = now;
    if (!st) return;
    mode = st.mode;
    rivals = st.map?.rivals || [];
    course = st.map?.course || null;
    tandem = !!st.duel && st.type === 'drift';
    follows(st.goal || null);
    if (!guiding()) showCard(null);
    if (st.car && now - lastUpdate > 250) run(dt, st.car);
  }

  // ------------------------------------------------------------ full map
  let filter = 'all',
    pick = null,
    point = null, // a picked place on a road
    view = null, // {x, y, z}: plan metres at the middle, and pixels per metre
    grab = false,
    board = null,
    observer = null,
    draw = () => {};
  const deselect = () => {
    pick = point = null;
    grab = false;
  };
  const reset = () => {
    deselect();
    view = null;
  };
  /** Back on a narrow screen: from the details to the list */
  function unpick() {
    if (!pick || !matchMedia('(max-width: 1099px)').matches) return false;
    kit.focusNext(pick === 'point' ? 'pan' : 'ev-' + pick);
    deselect();
    kit.render();
    return true;
  }
  /** Where the player is, for the full map */
  function here() {
    const w = act('where');
    if (!w) return last;
    const road = roadOf(w);
    if (last && last.road === road && Math.abs(last.s - w.s) < 60) return last;
    return { road, s: w.s, lat: 0, psi: 0, v: 0, any: true };
  }
  const routeTo = t => {
    const c = here();
    return c && route({ road: c.road, s: c.s, dir: c.any ? undefined : dirOf(c) }, { road: t.road, s: t.s });
  };
  /** The part of the board the controls take: at the right when they stand in a column, else at the bottom */
  const taken = () => {
    const t = board?.querySelector('.gps-tools');
    if (!t?.offsetWidth) return [0, 0];
    return t.offsetWidth < board.clientWidth * 0.5 ? [t.offsetWidth + 6, 0] : [0, t.offsetHeight + 6];
  };
  const fitZoom = (w, ht) => {
    const [r, b] = taken();
    return Math.min((w - r - 28) / (BOUNDS.x1 - BOUNDS.x0), (ht - b - 28) / (BOUNDS.y1 - BOUNDS.y0));
  };
  function zoomBy(f, px, py) {
    if (!view || !board) return;
    const w = board.clientWidth,
      ht = board.clientHeight,
      z = clamp(view.z * f, fitZoom(w, ht) * 0.9, 1.6),
      dx = (px ?? w / 2) - w / 2,
      dy = (py ?? ht / 2) - ht / 2;
    view.x += dx / view.z - dx / z;
    view.y += dy / view.z - dy / z;
    view.z = z;
    draw();
  }
  function panBy(dx, dy) {
    if (!view) return;
    view.x = clamp(view.x + dx / view.z, BOUNDS.x0, BOUNDS.x1);
    view.y = clamp(view.y + dy / view.z, BOUNDS.y0, BOUNDS.y1);
    draw();
  }

  function screen() {
    // the game is paused under the map: ask for the race as it is now
    const now = act('mapState');
    if (now) ({ rivals, course } = now);
    const way = courseNow(),
      dest = course ? null : target; // your own destination waits while a loop event runs
    const events = EVENTS.map((e, i) => ({ key: e.id, kind: e.type, e, st: career.status(e.id), i })).sort(
      (a, b) => ({ open: 0, done: 1, locked: 2 })[a.st.status] - { open: 0, done: 1, locked: 2 }[b.st.status] || a.i - b.i,
    );
    const shops = SHOPS.filter(p => career.welcome(p));
    const places = [...shops.map(p => ({ key: p.id, kind: p.kind, shop: p })), ...TRAPS.map(t => ({ key: t.id, kind: 'trap', trap: t }))];
    const FILTERS = [
      ['all', 'All'],
      ['race', 'Race'],
      ['time', 'Time'],
      ['drift', 'Drift'],
      ['tofu', 'Tofu'],
      ['duel', 'Duel'],
      ['shake', 'Shake them'],
      ['patrol', 'Patrol'],
      ['jump', 'Jump'],
      ['places', 'Places'],
    ];
    const shown = [...events, ...places].filter(x => filter === 'all' || (filter === 'places' ? !x.e : x.kind === filter));
    const areaOf = x => areaName(roadOf(x), x.s);
    const chosen = [...events, ...places].find(x => x.key === pick);
    const spot = pick === 'point' ? point : chosen ? chosen.e || chosen.shop || chosen.trap : null;
    const goal = spot && {
      road: roadOf(spot),
      s: spot.s,
      name: spot.name,
      jp: spot.jp,
      key: pick === 'point' ? null : pick,
    };
    const isTarget = !!(goal && target && goal.road === target.road && Math.abs(goal.s - target.s) < 1);
    const mine = target && routeTo(target),
      preview = goal && !isTarget ? routeTo(goal) : null;

    const centre = t => {
      // bring a chosen place into view
      if (!view || !board?.clientWidth) return;
      const p = plan(t.road, t.s);
      if (Math.abs(p.x - view.x) * view.z > board.clientWidth * 0.4 || Math.abs(p.y - view.y) * view.z > board.clientHeight * 0.4) {
        view.x = p.x;
        view.y = p.y;
      }
    };
    const choose = key => {
      sound('ok');
      pick = key;
      point = null;
      const x = [...events, ...places].find(q => q.key === key),
        o = x.e || x.shop || x.trap;
      centre({ road: roadOf(o), s: o.s });
      kit.focusNext('start');
      kit.render();
    };
    const choosePoint = (px, py, limit) => {
      const w = board.clientWidth,
        ht = board.clientHeight,
        n = nearest(view.x + (px - w / 2) / view.z, view.y + (py - ht / 2) / view.z);
      if (n.d * view.z > limit) return false;
      sound('ok');
      pick = 'point';
      point = { road: n.road, s: n.s, name: ROAD[n.road].name, jp: ROAD[n.road].jp };
      kit.focusNext('dest');
      kit.render();
      return true;
    };

    // the board: a canvas with pins on top
    const cv = h('canvas', {
      class: 'gps-canvas',
      role: 'img',
      'aria-label': 'City map: Roppongi, Shinjuku and Tokyo Bay around the city centre, joined by tunnels',
    });
    const el = h('div', { class: 'cm-board gps-board' + (grab ? ' grab' : '') }, cv);
    board = el;
    const pins = [];
    const pts = new Map();
    let moved = 0,
      span = 0;
    const pin = (x, cls, ico, key, label, aside) => {
      const b = h(
        'button',
        {
          type: 'button',
          tabindex: '-1',
          class: `cm-pin ${cls}${pick === key ? ' sel' : ''}`,
          title: label,
          'aria-label': label,
          'data-pin': key,
          // a drag that started on the pin moves the map and picks nothing
          onclick: e => (e.detail && moved > 6 ? null : choose(key)),
        },
        icon(ico),
      );
      const road = roadOf(x),
        p = plan(road, x.s);
      pins.push({ b, key, x: p.x, y: p.y, a: p.a, aside });
      el.append(b);
    };
    for (const t of TRAPS) pin(t, 'trap', 'trap', t.id, t.name, true);
    for (const p of shops) pin(p, p.kind === 'bar' ? 'shop bar' : 'shop', p.kind, p.id, p.name, true);
    for (const { e, st } of placeList()) {
      const shownHere = chosen?.e?.spot === e.spot ? chosen : null,
        v = shownHere ? shownHere.e : e,
        vs = shownHere ? shownHere.st : st;
      pin(v, vs.status, vs.status === 'locked' ? 'lock' : v.type, v.id, v.name);
    }
    const c = here();
    const you = c && h('span', { class: 'cm-you', role: 'img', 'aria-label': 'You are here' }, icon('player'));
    if (you) el.append(you);
    const flag = dest && h('span', { class: 'gps-flag', role: 'img', 'aria-label': 'Destination: ' + dest.name }, svg(ARROW.flag, ''));
    if (flag) el.append(flag);
    const finish = way && h('span', { class: 'gps-finish', role: 'img', 'aria-label': 'Race finish' });
    if (finish) el.append(finish);
    const foes = rivals.map(o =>
      h('span', {
        class: 'gps-foe' + (o.police ? ' police' : o.friend ? ' friend' : ''),
        role: 'img',
        'aria-label': o.police ? 'Police' : o.name || 'Opponent',
      }),
    );
    el.append(...foes);
    const shownRoute = preview || (course ? null : mine);
    const chip =
      (shownRoute || way) &&
      h('div', {
        class: 'gps-chip' + (preview ? ' preview' : ''),
        text: shownRoute
          ? `${preview ? 'Way there' : 'Route'} ${distText(shownRoute.len)} · ${timeText(shownRoute.len, shownRoute.turns.length)}`
          : `Race route ${distText(way.left)} to go`,
      });
    if (chip) el.append(chip);
    const tool = (label, name, key, fn, props = {}) =>
      button(label, fn, { class: 'gps-tool', 'data-k': key, 'aria-label': name, title: name, ...props });
    const tools = h(
      'div',
      { class: 'gps-tools', role: 'group', 'aria-label': 'Map controls' },
      tool(
        'Move',
        'Move the map with the arrow keys',
        'pan',
        () => {
          grab = !grab;
          sound(grab ? 'ok' : 'back');
          el.classList.toggle('grab', grab);
          tools.querySelector('[data-k="pan"]').setAttribute('aria-pressed', String(grab));
          say(grab ? 'Arrows move the map, Enter picks the middle, Escape stops' : 'Map released');
          draw();
        },
        { 'aria-pressed': String(grab) },
      ),
      tool('+', 'Zoom in', 'zin', () => zoomBy(1.6)),
      tool('−', 'Zoom out', 'zout', () => zoomBy(1 / 1.6)),
      tool('All', 'Show the whole city', 'fit', () => {
        view = null;
        draw();
      }),
      c &&
        tool('Me', 'Centre on your car', 'me', () => {
          const p = plan(c.road, c.s);
          if (view) Object.assign(view, { x: p.x, y: p.y, z: Math.max(view.z, 0.45) });
          draw();
        }),
      dest &&
        tool('Clear', 'Clear destination', 'clear', () => {
          sound('back');
          say('Destination cleared');
          clear();
          kit.focusNext('pan');
          kit.render();
        }),
    );
    el.append(tools, h('p', { class: 'gps-hint', text: 'Arrows move · Enter picks the cross · Esc stops' }));

    draw = () => {
      const w = el.clientWidth,
        ht = el.clientHeight;
      if (!w || !ht || !el.isConnected) return;
      el.style.setProperty('--pin', clamp(Math.round(Math.min(w, ht) / 16), 15, 24) + 'px');
      if (!view) {
        const z = fitZoom(w, ht),
          [r, b] = taken();
        view = { x: (BOUNDS.x0 + BOUNDS.x1) / 2 + r / 2 / z, y: (BOUNDS.y0 + BOUNDS.y1) / 2 + b / 2 / z, z };
      }
      if (cv.width !== w || cv.height !== ht) {
        cv.width = w;
        cv.height = ht;
      }
      const g = cv.getContext('2d'),
        { z } = view,
        X = x => (x - view.x) * z + w / 2,
        Y = y => (y - view.y) * z + ht / 2;
      g.fillStyle = COL.bg;
      g.fillRect(0, 0, w, ht);
      for (const [x0, y0, x1, y1, col] of QUARTERS) {
        g.fillStyle = col;
        g.fillRect(X(x0), Y(y0), (x1 - x0) * z, (y1 - y0) * z);
      }
      const lines = (lists, lw, col, dash) => {
        g.lineWidth = lw;
        g.strokeStyle = col;
        g.setLineDash(dash || []);
        g.beginPath();
        for (const l of lists) l.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
        g.stroke();
      };
      g.lineJoin = g.lineCap = 'round';
      const rw = clamp(z * 22, 5, 16),
        open = SHAPES.flatMap(q => q.open),
        dark = SHAPES.flatMap(q => q.dark);
      lines(dark, rw + 3, COL.tunnel);
      lines(open, rw + 3, COL.edge);
      lines(open, rw, COL.road);
      lines(dark, rw, COL.road);
      lines(dark, 1, COL.edge, [3, 5]);
      g.setLineDash([]);
      if (way) {
        lines([way.behind], Math.max(3, rw * 0.6), COL.driven);
        lines([way.ahead], Math.max(3, rw * 0.6), COL.route);
        if (way.back) lines([way.back], Math.max(3, rw * 0.6), COL.route);
      } else if (mine) lines([routeLine(mine)], Math.max(3, rw * 0.6), COL.route);
      if (preview) lines([routeLine(preview)], 3, COL.preview, [7, 5]);
      g.setLineDash([]);
      for (const a of areas(career.state, plan)) softCircle(g, X(a.x), Y(a.y), a.r * z, 1.9, a.rgb);

      // things on the map, then labels that keep clear of them and of each other
      const ps = el.querySelector('.cm-pin')?.offsetWidth || 24,
        boxes = [];
      const block = (x, y, bw, bh) => boxes.push([x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2]);
      for (const p of pins) {
        let x = X(p.x),
          y = Y(p.y);
        if (p.aside) {
          // shops and traps sit beside the road, on the side towards the middle of town
          let nx = Math.cos(p.a),
            ny = Math.sin(p.a);
          if (nx * p.x + ny * p.y > 0) ((nx = -nx), (ny = -ny));
          x += nx * ps * 0.8;
          y += ny * ps * 0.8;
        }
        const on = x > 4 && x < w - 4 && y > 4 && y < ht - 4;
        p.b.hidden = !on;
        p.b.style.left = x + 'px';
        p.b.style.top = y + 'px';
        if (on) block(x, y, ps, ps);
      }
      const mark = (node, place, dy = 0) => {
        if (!node) return;
        const p = plan(place.road, place.s, place.lat),
          x = clamp(X(p.x), 14, w - 14),
          y = clamp(Y(p.y) + dy, 14, ht - 14);
        node.style.left = x + 'px';
        node.style.top = y + 'px';
        block(x, y, 22, 22);
      };
      mark(you, c, -10);
      mark(flag, dest, -14);
      mark(finish, way?.finish);
      foes.forEach((node, i) => mark(node, rivals[i]));
      for (const node of [chip, tools]) {
        if (!node) continue;
        const r = node.getBoundingClientRect(),
          o = el.getBoundingClientRect();
        boxes.push([r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]);
      }
      const labels = [];
      const label = (text, x, y, px, col, tries = [[0, 0]]) => {
        g.font = `${px}px ${FONT}`;
        const tw = g.measureText(text).width + 6,
          th = px + 4;
        for (const [ox, oy] of tries) {
          const b = [x + ox - tw / 2, y + oy - th / 2, x + ox + tw / 2, y + oy + th / 2];
          if (b[0] < 2 || b[2] > w - 2 || b[1] < 2 || b[3] > ht - 2) continue;
          if (boxes.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) continue;
          boxes.push(b);
          labels.push({ text, x: x + ox, y: y + oy, b });
          g.fillStyle = 'rgba(10,6,18,.82)';
          g.fillRect(b[0], b[1], tw, th);
          g.fillStyle = col;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(text, x + ox, y + oy + 1);
          return true;
        }
        return false;
      };
      const around = d => [
        [0, -d],
        [0, d],
        [d * 2.4, 0],
        [-d * 2.4, 0],
        [0, -d * 1.8],
        [0, d * 1.8],
        [d * 2.4, -d],
        [-d * 2.4, d],
        [d * 2.4, d],
        [-d * 2.4, -d],
      ];
      if (grab) block(w / 2, ht / 2, 30, 30); // the cross
      if (goal) {
        const p = plan(goal.road, goal.s);
        label(goal.name, X(p.x), Y(p.y), 14, COL.ink, around(ps));
      }
      // the ring's names go outside the ring's side of the road, never over the city grid
      const city = [X(-378), Y(-358), X(358), Y(378)];
      boxes.push(city);
      for (const id of RING) {
        const R = ROAD[id],
          px = w < 420 ? 13 : 15;
        for (const f of [0.5, 0.35, 0.65, 0.22, 0.78]) {
          const p = plan(id, R.len * f),
            out = around(px + 6).filter(([ox, oy]) => ox * p.x + oy * p.y > 0);
          if (label(R.name, X(p.x), Y(p.y), px, COL.event, out)) {
            const b = labels[labels.length - 1];
            label(R.jp, b.x, b.y + px + 4, px - 2, '#ffb48a', [
              [0, 0],
              [0, -2 * px - 8],
            ]);
            break;
          }
        }
      }
      boxes.splice(boxes.indexOf(city), 1);
      const Q = [
        ['Jimbocho', '神保町', -190, -175],
        ['Akihabara', '秋葉原', 170, -175],
        ['Shimbashi', '新橋', -190, 190],
        ['Ginza', '銀座', 170, 190],
      ];
      const small = (BOUNDS.x1 - BOUNDS.x0) * z < 300;
      if (small) label('都心', X(0), Y(0), 13, COL.ink, [[0, 0]]);
      else for (const [name, jp, x, y] of Q) label(350 * z > 90 ? name : jp, X(x), Y(y), 13, COL.ink, around(12));
      if (z > 0.35)
        for (const R of ROADS)
          if (!R.ring) {
            // as near the middle of what is shown as the road comes
            const seen = SHAPES.find(q => q.id === R.id)
              .pts.filter((p, i) => i % 5 === 2)
              .map(p => [X(p[0]), Y(p[1])])
              .filter(([x, y]) => x > 0 && x < w && y > 0 && y < ht)
              .sort((a, b) => Math.hypot(a[0] - w / 2, a[1] - ht / 2) - Math.hypot(b[0] - w / 2, b[1] - ht / 2));
            for (const [x, y] of seen) if (label(z > 0.6 ? `${R.name} ${R.jp}` : R.jp, x, y, 12, '#c9a7b0')) break;
          }
      if (z > 0.7) for (const J of JUNCTIONS) label(J.jp, X(J.x), Y(J.z), 12, COL.route, [[0, 16]]);
      if (grab) {
        g.fillStyle = COL.dark;
        g.fillRect(w / 2 - 13, ht / 2 - 3, 26, 6);
        g.fillRect(w / 2 - 3, ht / 2 - 13, 6, 26);
        g.fillStyle = COL.route;
        g.fillRect(w / 2 - 12, ht / 2 - 1, 24, 2);
        g.fillRect(w / 2 - 1, ht / 2 - 12, 2, 24);
      }
      el.dataset.labels = JSON.stringify(labels.map(l => l.b.map(Math.round)));
    };

    // drag, pinch, wheel and tap
    const local = e => {
      const r = cv.getBoundingClientRect();
      return [((e.clientX - r.left) * cv.width) / r.width, ((e.clientY - r.top) * cv.height) / r.height];
    };
    el.addEventListener('pointerdown', e => {
      if (tools.contains(e.target)) return;
      if (!pts.size) moved = 0;
      pts.set(e.pointerId, local(e));
    });
    el.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const q = local(e);
      pts.set(e.pointerId, q);
      if (pts.size > 1) {
        const [a, b] = [...pts.values()],
          d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (span) zoomBy(d / span, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        span = d;
        moved = 99;
        return;
      }
      moved += Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]);
      if (moved > 6) {
        el.setPointerCapture?.(e.pointerId);
        panBy(p[0] - q[0], p[1] - q[1]);
      }
    });
    const up = e => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      pts.delete(e.pointerId);
      span = 0;
      if (e.type === 'pointerup' && e.target === cv && !pts.size && moved <= 6) choosePoint(...p, e.pointerType === 'mouse' ? 16 : 28);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        zoomBy(Math.exp(-e.deltaY * 0.0015), ...local(e));
      },
      { passive: false },
    );
    el.gpsPick = () => {
      const w = el.clientWidth / 2,
        ht = el.clientHeight / 2,
        o = el.getBoundingClientRect();
      // a pin under the cross wins over the road under it
      let best = null,
        d = 20;
      for (const p of pins) {
        const r = p.b.getBoundingClientRect(),
          v = p.b.hidden ? d : Math.hypot((r.left + r.right) / 2 - o.left - w, (r.top + r.bottom) / 2 - o.top - ht);
        if (v < d) {
          d = v;
          best = p.key;
        }
      }
      grab = false;
      if (best) choose(best);
      else if (!choosePoint(w, ht, 45)) {
        grab = true;
        sound('deny');
        say('No road here');
      }
    };
    observer?.disconnect();
    observer = new ResizeObserver(() => draw());
    observer.observe(el);
    queueMicrotask(draw);

    const chips = h(
      'div',
      { class: 'cm-filters', role: 'group', 'aria-label': 'Filter' },
      FILTERS.map(([k, label]) =>
        button(
          label,
          () => {
            filter = k;
            sound('ok');
            kit.render();
          },
          { 'aria-pressed': String(filter === k), 'data-k': 'f-' + k },
        ),
      ),
    );
    const list = h(
      'div',
      { class: 'cm-events' },
      shown.map((x, n) => {
        const status = x.e ? x.st.status : '';
        const title = x.e ? x.e.name : x.shop ? x.shop.name : x.trap.name;
        const sub = x.e
          ? `${x.e.boss ? 'Boss duel' : kit.typeName(x.e)} · ${areaOf(x.e)}`
          : x.shop
            ? `${{ garage: 'Tuning shop', dealer: 'Car dealer', bar: 'Jazz bar', meet: 'Car meet' }[x.shop.kind]} · ${areaOf(x.shop)}`
            : `Speed trap · ${areaOf(x.trap)}`;
        const right = x.e
          ? status === 'done'
            ? kit.medalIcon(career.state.done[x.e.id].medal)
            : status === 'locked'
              ? icon('lock')
              : h('em', { text: 'Open' })
          : x.trap
            ? kit.stars(x.trap.stars.filter(v => (career.state.traps[x.trap.id] || 0) >= v).length)
            : null;
        return h(
          'button',
          {
            type: 'button',
            class: 'cm-row ' + status,
            'data-k': 'ev-' + x.key,
            'data-first': n === 0 ? true : null,
            'aria-current': pick === x.key ? 'true' : null,
            onclick: () => choose(x.key),
          },
          icon(x.e ? x.e.type : x.kind),
          h('span', {}, h('b', { text: title }), h('small', { text: sub })),
          right,
        );
      }),
    );

    const destButton = () =>
      button(
        isTarget ? 'Clear destination' : 'Set destination',
        () => {
          if (isTarget) {
            sound('back');
            clear();
            say('Destination cleared');
          } else {
            sound('ok');
            setTarget(goal);
            say(`Destination set: ${goal.name}`);
          }
          kit.focusNext('dest');
          kit.render();
        },
        { 'data-k': 'dest', class: pick === 'point' ? 'cm-primary' : '' },
      );
    let detail;
    if (!spot)
      detail = h(
        'div',
        { class: 'cm-info empty' },
        h('p', { class: 'cm-note', text: 'Pick a pin, an event or any point on a road.' }),
        target ? h('p', { text: `Destination: ${target.name}${mine ? ', ' + distText(mine.len) : ''}` }) : null,
      );
    else {
      const x = chosen,
        travel = () => {
          sound('ok');
          kit.close();
          act('travel', x.key);
        };
      const way = isTarget ? mine : preview;
      const far = way
        ? h('p', {
            class: 'gps-far',
            text: `${distText(way.len)} by road, ${timeText(way.len, way.turns.length)}${isTarget ? ' · your destination' : ''}`,
          })
        : null;
      const can = x?.e ? career.eligible(x.e.id) : null;
      const body = !x
        ? [
            h('h3', {}, point.name, ' ', h('small', { lang: 'ja', text: point.jp })),
            h('p', { class: 'cm-meta', text: areaName(point.road, point.s) }),
            far,
          ]
        : x.e
          ? [h('h3', {}, x.e.name, ' ', h('small', { lang: 'ja', text: x.e.jp })), ...kit.eventDetail(x.e, x.st, false), far]
          : x.shop
            ? [
                h('h3', {}, x.shop.name, ' ', h('small', { lang: 'ja', text: x.shop.jp })),
                h('p', {
                  text:
                    x.shop.note ||
                    {
                      garage: 'Parts and paint. The kettle is always on.',
                      dealer: 'Seven cars under one sodium lamp.',
                      meet: 'Engines off, lights on. A place to look, talk and find someone to race.',
                      bar: 'Records, coffee and favours. Drive up to the light to go in.',
                    }[x.shop.kind],
                }),
                h('p', { class: 'cm-meta', text: areaOf(x.shop) }),
                far,
              ]
            : [
                h('h3', { text: x.trap.name }),
                h('p', { text: 'Go through as fast as you dare.' }),
                h(
                  'dl',
                  { class: 'cm-facts' },
                  h('div', {}, h('dt', { text: 'Stars at' }), h('dd', { text: x.trap.stars.join(', ') + ' km/h' })),
                  h(
                    'div',
                    {},
                    h('dt', { text: 'Best' }),
                    h('dd', { text: career.state.traps[x.trap.id] ? career.state.traps[x.trap.id] + ' km/h' : 'Not yet' }),
                  ),
                ),
                far,
              ];
      const buttons = [
        x?.e
          ? button('Start', () => kit.go('event', x.e.id), {
              class: 'cm-primary',
              'data-k': 'start',
              'aria-disabled': x.st.status === 'locked' ? 'true' : null,
              why: x.st.reason || can.why,
            })
          : null,
        x?.shop && x.shop.kind !== 'meet' && x.shop.kind !== 'bar' // these are only entered by being there
          ? button(x.shop.kind === 'garage' ? 'Open garage' : 'Open dealer', () => kit.go(x.shop.kind), {
              class: 'cm-primary',
              'data-k': 'start',
            })
          : null,
        x
          ? button('Drive there', travel, {
              'data-k': x.trap || x.kind === 'bar' ? 'start' : 'travel',
              class: x.trap || x.kind === 'bar' ? 'cm-primary' : '',
            })
          : null,
        destButton(),
      ];
      detail = h(
        'div',
        { class: 'cm-info' },
        h(
          'div',
          { class: 'cm-scroll' },
          button(
            'List',
            () => {
              sound('back');
              kit.focusNext(pick === 'point' ? 'pan' : 'ev-' + pick);
              deselect();
              kit.render();
            },
            { class: 'cm-tolist', 'data-k': 'tolist' },
          ),
          body,
        ),
        h('div', { class: 'cm-actions gps-actions' }, buttons),
      );
    }
    return panel(
      'full',
      'Map',
      '地図',
      h('div', { class: 'cm-map' + (spot ? ' picked' : '') }, el, h('div', { class: 'cm-side' }, chips, list), detail),
    );
  }
  /** Keys on the map screen. True when the key was used. */
  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || !board?.isConnected) return false;
    const zoom = e.key === '+' || e.key === '=' ? 1.6 : e.key === '-' ? 1 / 1.6 : 0;
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (zoom) zoomBy(zoom);
    else if (!grab) return false;
    else if (d) panBy(d[0] * 48, d[1] * 48);
    else if (e.key === 'Enter' || e.key === ' ') {
      if (!e.repeat) board.gpsPick();
    } else if (e.key === 'Escape' || e.key === 'Backspace') {
      grab = false;
      sound('back');
      board.classList.remove('grab');
      board.querySelector('[data-k="pan"]').setAttribute('aria-pressed', 'false');
      draw();
    } else if (e.key === 'Tab') {
      grab = false;
      board.classList.remove('grab');
      draw();
      return false;
    } else return false;
    e.preventDefault();
    e.stopImmediatePropagation();
    return true;
  }

  /** Other colours for the map and the minimap, or none for the usual ones (js/styles.js) */
  const tint = c => {
    Object.assign(COL, USUAL, c);
    for (const k in sheets) delete sheets[k];
  };

  return {
    tint,
    setTarget,
    clear,
    get target() {
      return target;
    },
    mini,
    screen,
    update,
    // used by the menu
    hud,
    attach,
    card,
    key,
    reset,
    deselect,
    unpick,
    // the minimap size: 'near', 'wide' or 'off'
    cycle,
    setSize,
    get size() {
      return size;
    },
    // for tests
    locate,
    stats,
    get nav() {
      return nav;
    },
    /** The route being followed, or null when nothing is guided: for the line on the road (js/guide.js) */
    get following() {
      return target && nav && guiding() ? nav : null;
    },
    get view() {
      return view;
    },
    get range() {
      return range;
    },
  };
}
