// Map and navigation: the minimap, the next-turn card and the full map. Roads come only from js/net.js. Styles: gps.css.
import { ROAD, ROADS, RING, LINES, JUNCTIONS, TUN, plan, nearest, route, quarter } from './net.js';
import { EVENTS, SHOPS, TRAPS, DISTRICTS } from './career.js';
import { areas as rumours } from './finds.js';
import { areas as tips } from './stash.js';
import { pawNear, onMap as catsOnMap, has as hasCat } from './cats.js';
import { onMap as hideoutsOnMap } from './hideouts.js';
import { onMap as baysOnMap, guide as bayGuide } from './bays.js';
import { ZONES, gates, starsOf, unit } from './zones.js';
import { STATIONS, CHAINS, guide as fuelGuide, onMap as pumpsOnMap, nearest as nearestPump } from './fuel.js';
import { createTurn, createMapLine } from './leadline.js';
import { isFar } from './places.js';
import { gather, DOT } from './pins.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FONT = "DotGothic16, 'MS Gothic', monospace";
/** The full map's lettering follows the look of the menus (js/uilook.js) */
const lettering = px => (document.body.dataset.menus === 'sleeve' ? `700 ${px}px 'Zen Kaku Gothic New', sans-serif` : `${px}px ${FONT}`);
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
  // drawn on 24 by 24
  left: 'M19 21V12a5 5 0 0 0-5-5h-4V2L2 9l8 7v-5h4a1 1 0 0 1 1 1v9z',
  right: 'M5 21V12a5 5 0 0 1 5-5h4V2l8 7-8 7v-5h-4a1 1 0 0 0-1 1v9z',
  straight: 'M12 2l8 9.500h-5.500V22h-5V11.500H4z',
  branch: 'M2 3h9L8 6l5 6v10H9v-8.500L5 9l-3 3zM17 2h4v20h-4z',
  stay: 'M14.500 2L22 10.500h-5V22h-5V10.500H7zM2 3h3.500v19H2z',
  back: 'M5 22V9a6 6 0 0 1 12 0v4h4.500L15 21l-6.500-8H13V9a2 2 0 0 0-4 0v13z',
  flag: 'M4 2h3v20H4zM8 3h13l-3.500 5L21 13H8z',
};
const roundDist = m =>
  m < 30 ? 'Now' : m < 95 ? Math.round(m / 10) * 10 + ' m' : m < 975 ? Math.round(m / 50) * 50 + ' m' : (m / 1000).toFixed(1) + ' km';
const distText = m => (m < 975 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(1) + ' km');
const timeText = (len, turns = 0) => {
  const t = Math.min(len, 2000) / 19 + Math.max(0, len - 2000) / 36 + turns * 3; // about 70 km/h in town, 130 on a long way, a little for each turn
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
const boundsOf = (keep, from = -Infinity, to = Infinity) => {
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const { id, pts } of LINES)
    if (keep(id))
      for (const [x, y, s] of pts) {
        if (s < from || s > to) continue;
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
  return { x0, y0, x1, y1 };
};
/** Is this road out on the big map? The slip roads of a far place are, too, though they are no far road themselves */
const outside = id => !!ROAD[id] && (!!ROAD[id].far || isFar(ROAD[id].di));
const TOWN = boundsOf(id => !outside(id)), // the city, the ring and the pass: what the map has always shown
  BOUNDS = boundsOf(() => true), // with the roads of the big map
  // a far road in stretches: the minimap keeps a picture of the one the car is on
  STRETCH = 1400,
  PIECES = ROADS.filter(R => R.far).flatMap(R => {
    const list = [];
    for (let a = R.from; a < R.to; a += STRETCH)
      list.push({ key: `${R.id}:${a}`, ...boundsOf(id => id === R.id, a - 100, a + STRETCH + 100) });
    return list;
  });
/** Every district glows a little in its own colour */
const GLOW = {
  roppongi: '#c0407a',
  shinjuku: '#7a4fd0',
  bay: '#2a74b8',
  pass: '#3c8a5c',
};
const CITY = LINES.filter(l => ROAD[l.id].di === 3 && !ROAD[l.id].gated && !ROAD[l.id].ramp).map(l => l.id);
/** The plan without anything on it: land, district glow, blocks and roads. g: a context whose units are plan metres times u (pixels), X and Y
 *  place a plan point. w: how wide a road is in pixels */
function paintPlan(g, X, Y, u, w) {
  g.lineJoin = g.lineCap = 'round';
  const line = (lists, width, colour, alpha = 1, dash = []) => {
    g.lineWidth = width;
    g.strokeStyle = colour;
    g.globalAlpha = alpha;
    g.setLineDash(dash);
    g.beginPath();
    for (const l of lists) l.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
    g.stroke();
    g.setLineDash([]);
    g.globalAlpha = 1;
  };
  for (const q of SHAPES)
    if (GLOW[q.id])
      for (const [m, a] of [
        [230, 0.07],
        [130, 0.09],
        [60, 0.1],
      ])
        line(q.open, m * u, GLOW[q.id], a);
  for (const [x0, y0, x1, y1, c] of QUARTERS) {
    g.fillStyle = c;
    g.fillRect(X(x0), Y(y0), (x1 - x0) * u, (y1 - y0) * u);
  }
  const open = SHAPES.flatMap(q => q.open),
    dark = SHAPES.flatMap(q => q.dark),
    ring = SHAPES.filter(q => !CITY.includes(q.id)).flatMap(q => q.open);
  // a dark bed cuts the blocks apart, then the road, brighter in its middle
  line(open, w * 2, COL.bg, 0.9);
  line(dark, w * 0.9, COL.tunnel, 0.72);
  line(dark, w * 0.5, COL.edge, 0.8, [w * 0.7, w * 1.5]);
  line(open, w * 1.1, COL.edge);
  line(ring, w * 0.42, COL.road, 0.75);
}
/** The line to follow: a wide soft edge under a bright core */
const GUIDE = [
  [2.1, 0.22],
  [1, 1],
];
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
  if (R.far) return s > R.mouth && !R.far.main ? 'City tunnel' : R.name;
  const p = plan(road, s);
  if (R.gated && (s < TUN || s > R.mouth)) return 'City tunnel';
  return quarter(p.x, p.y).name;
}

/** A cat's paw: a pad and three toes, on a dark disc of radius r */
function paw(g, x, y, r) {
  const dot = (dx, dy, k, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x + dx * r, y + dy * r, k * r, 0, 2 * Math.PI);
    g.fill();
  };
  dot(0, 0, 1.2, '#1a0e1c');
  dot(0, 0, 1, '#ffd27a');
  dot(0, 0.2, 0.36, '#7a2430');
  for (const [dx, dy] of [
    [-0.46, -0.24],
    [0, -0.5],
    [0.46, -0.24],
  ])
    dot(dx, dy, 0.19, '#7a2430');
}

/** The mark of a hiding place: its green lantern */
function lamp(g, x, y, r) {
  const bar = (dy, w, h, c) => ((g.fillStyle = c), g.fillRect(x - w * r, y + (dy - h) * r, 2 * w * r, 2 * h * r));
  bar(0, 0.95, 1.35, '#0c1a1c');
  bar(0, 0.6, 0.75, '#4ce8c4');
  bar(0, 0.12, 0.75, '#d8fff4');
  bar(-0.95, 0.8, 0.16, '#2f8f7c');
  bar(0.95, 0.8, 0.16, '#2f8f7c');
}

/** A repair bay (js/bays.js): a green cross on a dark square */
function cross(g, x, y, r) {
  const box = (w, h, c) => ((g.fillStyle = c), g.fillRect(x - w * r, y - h * r, 2 * w * r, 2 * h * r));
  box(1.1, 1.1, '#0b1a16');
  box(0.92, 0.92, '#59e0a0');
  box(0.66, 0.24, '#0b1a16');
  box(0.24, 0.66, '#0b1a16');
}

/** A petrol pump (js/fuel.js) on a dark square, in the colour of its chain */
function pump(g, x, y, r, low) {
  const box = (dx, dy, w, h, c) => ((g.fillStyle = c), g.fillRect(x + dx * r, y + dy * r, w * r, h * r));
  box(-1.1, -1.1, 2.2, 2.2, low ? '#ffb52a' : '#0b1a1e');
  const c = low ? '#2a1608' : '#6ff0dc';
  box(-0.7, -0.8, 1, 1.6, c);
  box(-0.48, -0.56, 0.56, 0.5, low ? '#ffb52a' : '#0b1a1e');
  box(0.42, -0.5, 0.2, 1.1, c);
  box(0.3, 0.4, 0.3, 0.2, c);
}

/** Search areas: of rumoured cars and of hidden parts */
const areas = (s, at) => [...rumours(s, at), ...tips(s, at)];
/** The typhoon as the weather map shows it: a turning swirl, its eye open in the middle. r: how far its arms reach */
function swirl(g, x, y, r, turn = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(-turn);
  g.lineCap = 'round';
  for (const [c, w] of [
    ['#0a0612', 0.44],
    ['#ff5a6e', 0.24],
  ]) {
    g.strokeStyle = c;
    g.lineWidth = r * w;
    g.beginPath();
    g.arc(0, 0, r * 0.46, 0, 2 * Math.PI);
    for (const a of [0, Math.PI]) {
      g.moveTo(Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.46);
      g.quadraticCurveTo(Math.cos(a - 0.5) * r * 0.95, Math.sin(a - 0.5) * r * 0.95, Math.cos(a - 1.25) * r, Math.sin(a - 1.25) * r);
    }
    g.stroke();
  }
  g.restore();
}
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
    chimed = null,
    rest = 0; // before the minimap is painted again
  const stats = { routes: 0, arrivals: 0 },
    round = createTurn(), // turning round: one and the same for the card, the maps and the line on the road
    ways = createMapLine();

  // ------------------------------------------------------------ places
  function placeList() {
    const spots = new Map(),
      order = { open: 0, done: 1, locked: 2 };
    for (const e of EVENTS) {
      const st = career.status(e.id),
        o = spots.get(e.spot);
      if (e.secret && st.status === 'locked') continue;
      // class X and the duels already won (js/myths.js) share a spot, and never hide what was there
      if ((e.least || (e.myth && st.status === 'done')) && o && st.status === o.st.status) continue;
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
          .map(q => at(q.e, q.e.id, q.e.hot ? 'hot' : q.e.type, q.e.name)),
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
    jammed = false, // your map is dead for some seconds
    drift = 0,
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
    const from = { road: car.road, s: car.s, lat: car.lat, dir: dirOf(car) },
      r = route(from, { road: target.road, s: target.s });
    stats.routes++;
    turnedFor = 0;
    wait = 0.5;
    if (!r) return (nav = null);
    const base = [],
      starts = [],
      line = [];
    let len = 0;
    for (const l of r.legs) {
      base.push(len);
      len += Math.abs(l.b - l.a);
      starts.push(line.length); // where on the line each leg begins
      line.push(...routeLine({ legs: [l] }));
    }
    nav = { r, from, dir: from.dir, i: 0, base, line, starts, done: 0 };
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
  /** Must he turn round? On the leg of the way he is on */
  function heading(car) {
    if (round.fed) return void (round.fed = false); // the line on the road has seen to it
    let dir = 0;
    if (course && !course.city) dir = 1;
    else {
      const legs = course ? (course.back ? course.back.legs : course.ahead) : guiding() && target && nav ? nav.r.legs : null,
        i = course ? 0 : nav?.i,
        l = legs?.[i]?.road === car.road ? legs[i] : legs?.[i + 1]?.road === car.road ? legs[i + 1] : null;
      if (l) dir = Math.sign(l.b - l.a) || (course ? 0 : nav.dir);
    }
    round.update(car, dir);
  }
  function follow(dt, car) {
    if (course) heading(car);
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
    if (!course) heading(car);
    // up or down the garage there is only one way, and with someone sliding in front of you nobody reads a card
    showCard(errand && (tandem || (car.road === 'garage' && nav.r.legs.length === 1)) ? null : car);
  }

  // ------------------------------------------------------------ the next-turn card
  /** You on the full map: the arrow of the minimap, half in shade */
  const youMark = () => {
    const v = document.createElementNS(SVGNS, 'svg');
    v.setAttribute('viewBox', '-9 -10 18 18');
    v.setAttribute('aria-hidden', 'true');
    for (const [d, cls] of [
      ['M0 -8.5L6.5 6L0 2.8L-6.5 6Z', 'rim'],
      ['M0 -8.5L0 2.8L-6.5 6Z', 'lit'],
      ['M0 -8.5L6.5 6L0 2.8Z', 'shade'],
    ]) {
      const p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('class', cls);
      v.append(p);
    }
    return v;
  };
  const svg = (d, cls) => {
    const v = document.createElementNS(SVGNS, 'svg');
    v.setAttribute('viewBox', '0 0 24 24');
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
      back ? { name: 'the course', jp: 'コース', race: true } : { name: course.name || 'Finish', jp: course.jp || 'ゴール', race: true },
    );
  }
  function showCard(car, nav_ = nav, to = target) {
    if (!car || !nav_ || act('blind')) {
      if (!card.hidden) card.hidden = true;
      return;
    }
    const { r } = nav_,
      left = Math.max(0, r.len - nav_.done),
      turn = r.turns.find(t => t.at > nav_.done - 8);
    // route() turns round at a junction as two turns at one place
    const uturn = turn && r.turns.some(t => t !== turn && Math.abs(t.at - turn.at) < 1),
      // or on the open road, where a slip road comes out the wrong way
      next = nav_.base ? r.legs.findIndex((l, i) => i > nav_.i && l.road === r.legs[i - 1].road) : -1,
      double = next > 0 && !(turn && turn.at < nav_.base[next] - 1);
    let arrow = 'straight',
      what = 'Head to',
      name = to.name,
      jp = to.jp || '',
      dist = left;
    if (round.on) {
      arrow = 'back';
      what = 'Turn round';
      dist = round.ahead;
      name = jp = '';
    } else if (uturn) {
      dist = Math.max(0, turn.at - nav_.done);
      arrow = 'back';
      what = 'Turn round at the junction';
      name = jp = '';
    } else if (double) {
      dist = Math.max(0, nav_.base[next] - nav_.done);
      arrow = 'back';
      what = 'Turn round';
      name = jp = '';
    } else if (turn) {
      dist = Math.max(0, turn.at - nav_.done);
      name = turn.name;
      jp = turn.jp;
      const off = turn.kind === 'exit' && ROAD[turn.road].ring; // a slip road: down from the expressway, or up to it
      arrow = turn.kind === 'straight' ? 'stay' : turn.kind === 'exit' ? (off ? 'branch' : 'straight') : turn.kind;
      what = {
        left: 'Turn left for',
        right: 'Turn right for',
        branch: 'Lane left for',
        straight: 'Right lane for',
        exit: off ? 'Exit to' : 'On-ramp to',
      }[turn.kind];
      const key = `${turn.road}:${Math.round(turn.s)}:${turn.kind}:${course?.city && !course.open ? Math.round(turn.at) : ''}`; // every lap chimes
      if (chimed !== key && dist < (turn.kind === 'left' || turn.kind === 'right' ? 160 : 260)) {
        chimed = key;
        sound('ok');
      }
    } else arrow = 'flag';
    if (card.dataset.arrow !== arrow) {
      card.dataset.arrow = arrow;
      C.arrow.firstChild.setAttribute('d', ARROW[arrow]);
    }
    put(C.dist, roundDist(dist));
    put(C.what, what);
    put(C.road, name);
    put(C.jp, jp);
    // a race has its own clock: no guess at the time
    const eta = to.race ? '' : ` · ${timeText(left, r.turns.filter(t => t.at > nav_.done).length)}`;
    put(C.left, `${distText(left)} left${eta}`);
    // the last stretch before a turn fills up
    const near = turn || arrow === 'flag' ? Math.round(clamp(1 - dist / 200, 0, 1) * 25) / 25 : 0;
    if (near !== C.near) card.style.setProperty('--near', (C.near = near));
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

  /** The way to follow from the point of the car's arrow, on a map whose pixels are m metres of the plan. u: pixels of g for one of its units */
  function leadLine(g, line, i0, i1, x, y, a, m, stroke, turn, tip, reach = 1e9) {
    const from = ways.lead(line, i0, i1, x, y, a, m, tip, turn),
      { P } = ways;
    g.lineJoin = g.lineCap = 'round';
    g.beginPath();
    if (from) {
      let pen = 0;
      g.moveTo(P.x[0] * m, P.z[0] * m);
      for (let i = 1; i < P.n; i++) {
        // not every pixel where it is straight
        if (Math.abs(P.h[i] - P.h[pen]) < 0.05 && i - pen < 5 && i !== P.join && i + 1 < P.n) continue;
        g.lineTo(P.x[i] * m, P.z[i] * m);
        pen = i;
      }
      let [px, py] = [P.x[P.n - 1] * m, P.z[P.n - 1] * m],
        on = true;
      for (let i = ways.next; i < line.length; i++) {
        const [qx, qy] = line[i];
        // only what can be seen of the rest
        const out =
          Math.min(px, qx) > x + reach || Math.max(px, qx) < x - reach || Math.min(py, qy) > y + reach || Math.max(py, qy) < y - reach;
        if (!out) {
          if (!on) g.moveTo(px, py);
          g.lineTo(qx, qy);
        }
        on = !out;
        px = qx;
        py = qy;
      }
    } else line.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
    stroke();
    if (from && ways.arrow) {
      // which way round: an arrowhead on the way back
      const i = Math.min(P.n - 1, ways.arrow + 3),
        px = P.x[i] * m,
        py = P.z[i] * m,
        c = Math.cos(P.h[i]) * m,
        s = Math.sin(P.h[i]) * m;
      g.setLineDash([]);
      g.globalAlpha = 1;
      for (const [r, colour] of [
        [6.4, COL.dark],
        [4.6, COL.route],
      ]) {
        g.fillStyle = colour;
        g.beginPath();
        g.moveTo(px + s * r * 1.1, py - c * r * 1.1);
        g.lineTo(px + c * r - s * r * 0.7, py + s * r + c * r * 0.7);
        g.lineTo(px - c * r - s * r * 0.7, py - s * r + c * r * 0.7);
        g.closePath();
        g.fill();
      }
    }
  }
  /** Which pieces of the followed route the car can be on */
  const legNow = () => [nav.starts[nav.i], nav.starts[nav.i + 2] ?? nav.line.length];

  // ------------------------------------------------------------ minimap
  // Stroking the city every frame costs too much, so it is painted once for each size and then only turned and scaled.
  // The city is one picture, as ever. Out on a road of the big map it is a picture of the stretch the car is on, and only
  // one of those is kept.
  const sheets = {},
    away = {};
  function sheet(name, me) {
    const reach = RANGE[name][0] + RANGE[name][1],
      inside = (B, pad) => Math.min(me.x - B.x0, B.x1 - me.x, me.y - B.y0, B.y1 - me.y) + pad;
    let B = TOWN,
      pad = 130,
      key = name;
    if (me && PIECES.length && inside(TOWN, 130) < reach) {
      // near the edge of the city's picture: is there a stretch that shows all that is round the car?
      let best = 0;
      for (const P of PIECES) {
        const m = inside(P, reach + 60) - reach;
        if (m > best) ((best = m), (B = P), (pad = reach + 60), (key = name + P.key));
      }
    }
    if (sheets[key]) return sheets[key];
    if (B !== TOWN) {
      if (away[name]?.key === key) return away[name].sheet;
      if (away[name]) away[name].sheet.img.width = 0; // gives its memory back
    }
    const k = Math.min(0.62, ((name === 'wide' ? 64 : 48) * SHARP) / RANGE[name][0]), // pixels per metre
      x = B.x0 - pad,
      y = B.y0 - pad,
      img = document.createElement('canvas');
    img.width = Math.ceil((B.x1 - B.x0 + 2 * pad) * k);
    img.height = Math.ceil((B.y1 - B.y0 + 2 * pad) * k);
    const g = img.getContext('2d');
    g.fillStyle = COL.bg;
    g.fillRect(0, 0, img.width, img.height);
    paintPlan(
      g,
      px => (px - x) * k,
      py => (py - y) * k,
      k,
      ((name === 'wide' ? 4.6 : 6) * k * RANGE[name][0]) / (name === 'wide' ? 64 : 48),
    );
    const made = { img, x, y, k };
    if (B === TOWN) sheets[key] = made;
    else away[name] = { key, sheet: made };
    return made;
  }
  const SHARP = 3, // pixels for each unit the minimap is laid out in
    RANGE = { near: [165, 110], wide: [430, 220] }; // metres from the car to the side, at rest and added at speed
  // painted once: the darker rim and the light of the headlamps
  const once = {},
    picture = (key, w, h, paint) => {
      if (once[key]) return once[key];
      const c = document.createElement('canvas');
      c.width = w * SHARP;
      c.height = h * SHARP;
      const g = c.getContext('2d');
      g.scale(SHARP, SHARP);
      paint(g);
      return (once[key] = c);
    },
    shadeOf = W =>
      picture('shade' + W, W, W, g => {
        const f = g.createRadialGradient(W / 2, W / 2, W * 0.3, W / 2, W / 2, W / 2);
        f.addColorStop(0, 'rgba(6,4,12,0)');
        f.addColorStop(1, 'rgba(6,4,12,.55)');
        g.fillStyle = f;
        g.fillRect(0, 0, W, W);
      }),
    beam = () =>
      picture('beam', 28, 26, g => {
        const f = g.createRadialGradient(14, 26, 2, 14, 26, 26);
        f.addColorStop(0, 'rgba(255,240,205,.42)');
        f.addColorStop(1, 'rgba(255,240,205,0)');
        g.fillStyle = f;
        g.beginPath();
        g.moveTo(14, 26);
        g.arc(14, 26, 26, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
        g.closePath();
        g.fill();
      });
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
  /** A runaway is jamming you (js/tools.js): slow grey snow, no flashing, and a word for it */
  function snow(g, W, cx, cy, k) {
    const q = 4;
    drift += 0.35;
    for (let y = 0; y < W; y += q)
      for (let x = 0; x < W; x += q) {
        const n = Math.sin(x * 12.9898 + (y + Math.floor(drift) * q) * 78.233) * 43758.5453,
          v = 24 + (n - Math.floor(n)) * 34;
        g.fillStyle = `rgb(${v | 0},${v | 0},${(v * 1.3) | 0})`;
        g.fillRect(x, y, q, q);
      }
    g.fillStyle = COL.bg;
    g.fillRect(cx - 27, W / 2 - 13, 54, 26);
    g.fillStyle = COL.ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `16px ${FONT}`;
    g.fillText('圏外', cx, W / 2 + 1);
    return { x: cx, y: cy, k, opps: [], W, q: SHARP };
  }
  function mini(cv, car, opts = {}) {
    const W = size === 'wide' ? 128 : 96;
    if (cv.width !== W * SHARP) cv.width = cv.height = W * SHARP;
    const g = cv.getContext('2d'),
      place = (a, b, c, d, e, f) => g.setTransform(a * SHARP, b * SHARP, c * SHARP, d * SHARP, e * SHARP, f * SHARP);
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
    place(1, 0, 0, 1, 0, 0);
    if (jammed) return snow(g, W, cx, cy, k);
    g.fillStyle = COL.bg;
    g.fillRect(0, 0, W, W);
    place(A, B, C_, D, E, F);
    const bg = sheet(size === 'wide' ? 'wide' : 'near', me);
    g.drawImage(bg.img, bg.x, bg.y, bg.img.width / bg.k, bg.img.height / bg.k);
    const trace = (l, colour) => {
      // only the stretches of the route that can be seen
      const reach = R * 1.8;
      g.lineJoin = g.lineCap = 'round';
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
      bold(colour);
    };
    const bold = colour => {
        g.strokeStyle = colour;
        for (const [w, a] of GUIDE) {
          g.lineWidth = (4 * w) / k;
          g.globalAlpha = a;
          g.stroke();
        }
        g.globalAlpha = 1;
      },
      route = () => bold(COL.route),
      lead = (line, i0, i1) => leadLine(g, line, i0, i1, me.x, me.y, me.a, 1 / k, route, round, undefined, R * 1.8);
    const way = opts.bare ? null : courseNow();
    if (way) {
      trace(way.behind, COL.driven);
      if (way.back) (trace(way.ahead, COL.route), lead(way.back, 0, 12));
      else lead(way.ahead, 0, 12);
    } else if (nav && target && guiding()) lead(nav.line, ...legNow());
    place(1, 0, 0, 1, 0, 0);
    const rim = 7,
      half = W / 2 - rim;
    // a thing off the map is held on the rim of the round map, in its true direction from the car
    const edge = (x, y) => {
      const dx = x - cx,
        dy = y - cy,
        oy = cy - W / 2;
      if (Math.hypot(dx, dy + oy) <= half) return { x, y, off: false };
      const a = dx * dx + dy * dy,
        b = dy * oy,
        f = (-b + Math.sqrt(b * b - a * (oy * oy - half * half))) / a;
      return { x: cx + dx * f, y: cy + dy * f, off: true };
    };
    const disc = (x, y, r, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, 2 * Math.PI);
      g.fill();
    };
    const pin = (x, y, kind) => {
      const at = edge(x, y),
        colour = colourOf(kind);
      if (at.off) {
        // a small light on the rim, the way to it. Speed traps wait until they are in sight
        if (kind === 'trap') return;
        disc(at.x, at.y, 2.6, COL.dark);
        return disc(at.x, at.y, 1.6, colour);
      }
      if (kind === 'trap') {
        disc(x, y, 3.2, COL.dark);
        disc(x, y, 2.2, colour);
        return disc(x, y, 1, COL.dark);
      }
      disc(x, y, 5.2, COL.dark);
      disc(x, y, 4.1, colour);
      g.fillStyle = COL.dark;
      if (kind === 'shop' || kind === 'garage' || kind === 'dealer' || kind === 'bar') {
        g.fillRect(x - 2.2, y - 0.7, 4.4, 1.4);
        g.fillRect(x - 0.7, y - 2.2, 1.4, 4.4);
      } else disc(x, y, 1.5, COL.dark);
    };
    if (opts.bare) return { x: cx, y: cy, k, W, q: SHARP };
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
        pin(X(p.x, p.y), Y(p.x, p.y), p.kind);
      }
    }
    if (way) {
      const p = plan(way.finish.road, way.finish.s),
        { x, y } = edge(X(p.x, p.y), Y(p.x, p.y));
      disc(x, y, 6, COL.dark);
      disc(x, y, 5, COL.ink);
      g.fillStyle = COL.dark;
      for (const [u, v] of [
        [-3, -3],
        [0, -3],
        [-1.5, -1.5],
        [1.5, -1.5],
        [-3, 0],
        [0, 0],
        [-1.5, 1.5],
        [1.5, 1.5],
      ])
        g.fillRect(x + u, y + v, 1.5, 1.5);
    }
    if (target && guiding()) {
      const t = plan(target.road, target.s),
        { x, y } = edge(X(t.x, t.y), Y(t.x, t.y));
      // a map needle with its point on the place
      const drop = (r, c) => {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(x, y + r * 0.35);
        g.lineTo(x - r * 0.8, y - 7 + r * 0.45);
        g.arc(x, y - 7, r, Math.PI * 0.85, Math.PI * 0.15);
        g.closePath();
        g.fill();
      };
      drop(5.6, COL.dark);
      drop(4.5, COL.red);
      disc(x, y - 7, 1.7, COL.ink);
    }
    // the eye of the typhoon: the calm inside its wall, and the swirl, on the rim while it is further off
    const gale = mode === 'roam' && act('storm');
    if (gale) {
      const x = X(gale.x, gale.y),
        y = Y(gale.x, gale.y),
        spin = performance.now() / 700;
      if (Math.hypot(x - W / 2, y - W / 2) - gale.r * k < W / 2 - rim) softCircle(g, x, y, gale.r * k, 1.6, '150,240,255');
      const at = edge(x, y);
      swirl(g, at.x, at.y, at.off ? 7 : 9, spin);
    }
    // darker towards the rim, so that the middle is what you read
    g.drawImage(shadeOf(W), 0, 0, W, W);
    // a lucky cat close by and not yet found: a small paw on the rim, the way to it and nothing more
    const cat = mode === 'roam' && pawNear(career.state, car.road, me.x, me.y);
    if (cat) {
      const dx = X(cat.x, cat.y) - cx,
        dy = Y(cat.x, cat.y) - cy,
        d = Math.hypot(dx, dy) || 1,
        at = edge(cx + (dx / d) * W, cy + (dy / d) * W);
      paw(g, at.x, at.y, 6);
    }
    // a repair bay ahead, while the car needs one: a green cross where it is, or on the rim
    if (mode === 'roam' && bayGuide.at) {
      const x = X(bayGuide.at.x, bayGuide.at.y),
        y = Y(bayGuide.at.x, bayGuide.at.y),
        d = Math.hypot(x - cx, y - cy),
        at = d < W / 2 - 14 ? { x, y } : edge(cx + ((x - cx) / d) * W, cy + ((y - cy) / d) * W);
      cross(g, at.x, at.y, 5.5);
    }
    // petrol stations, while fuel counts: those on the piece of map shown, and with little left the nearest one on the rim
    if (mode === 'roam' && fuelGuide.on)
      for (const p of pumpsOnMap()) {
        const x = X(p.x, p.y),
          y = Y(p.x, p.y),
          d = Math.hypot(x - cx, y - cy),
          on = d < W / 2 - 14,
          next = fuelGuide.low && fuelGuide.next === p.P;
        if (!on && !next) continue;
        const at = on ? { x, y } : edge(cx + ((x - cx) / d) * W, cy + ((y - cy) / d) * W);
        pump(g, at.x, at.y, 6, next);
      }
    // north, on the rim
    const nx = W / 2 - sn * (W / 2 - 7),
      ny = W / 2 - cs * (W / 2 - 7);
    disc(nx, ny, 5.4, COL.dark);
    g.fillStyle = COL.ink;
    g.font = `9px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('N', nx + 0.3, ny + 0.6);
    if (opts.car !== false) {
      // the light of the headlamps, and the car as an arrow
      g.drawImage(beam(), cx - 14, cy - 26, 28, 26);
      const arrow = (r, c) => {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(cx, cy - 7.5 - r);
        g.lineTo(cx + 5.5 + r, cy + 5.5 + r);
        g.lineTo(cx, cy + 2.6 + r * 0.6);
        g.lineTo(cx - 5.5 - r, cy + 5.5 + r);
        g.closePath();
        g.fill();
      };
      arrow(1.9, COL.dark);
      arrow(0, COL.ink);
      g.fillStyle = COL.route;
      g.beginPath();
      g.moveTo(cx, cy - 7.5);
      g.lineTo(cx + 5.5, cy + 5.5);
      g.lineTo(cx, cy + 2.6);
      g.closePath();
      g.fill();
    }
    // the other cars that matter, each at its own place on the road: red, yellow for a friend or a stop, blue for the police; hollow when held on the rim
    const opps = rivals.map(o => {
      const p = plan(o.road, o.s, o.lat),
        at = edge(X(p.x, p.y), Y(p.x, p.y));
      const colour = o.police ? COL.police : o.friend ? COL.friend : COL.rival;
      disc(at.x, at.y, 5, COL.dark);
      disc(at.x, at.y, 3.9, colour);
      disc(at.x, at.y, at.off ? 2 : 1.3, at.off ? COL.dark : COL.ink); // hollow when held on the rim
      return at;
    });
    return { x: cx, y: cy, k, opps, W, q: SHARP };
  }
  function offFace(cv) {
    if (cv.dataset.off) return;
    cv.dataset.off = '1';
    cv.width = 64 * SHARP;
    cv.height = 32 * SHARP;
    const g = cv.getContext('2d');
    g.scale(SHARP, SHARP);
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
        if (last) mini(canvas, last);
      }
    }
    return size;
  }
  function cycle() {
    if (act('blind')) return size;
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
    const blind = !!act('blind'); // hidden by the house rules
    if (canvas.hidden !== blind) canvas.hidden = blind;
    if (blind) return;
    if (size === 'off') return offFace(canvas);
    const [base, fast] = RANGE[size],
      want = (base + fast * clamp(Math.abs(car.v) / 60, 0, 1)) * (1 + (stretch - 1) * 0.6);
    range = range ? range + (want - range) * (1 - Math.exp(-dt * 1.6)) : want;
    // thirty pictures a second are plenty for a map this size
    if ((rest -= dt) > 0 && rest < 0.04) return;
    rest = rest < -0.03 ? 0.03 : rest + 0.03;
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
    jammed = !!st.jammed;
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
    if (!pick || !matchMedia('(max-width: 1699px)').matches) return false;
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
  // The map opens on the city, as it always has; from a road of the big map, and by zooming out, on the whole region
  const fitZoom = (w, ht, B = TOWN) => {
    const [r, b] = taken();
    return Math.min((w - r - 28) / (B.x1 - B.x0), (ht - b - 28) / (B.y1 - B.y0));
  };
  const NEAREST = 2.4; // pixels for a metre
  function zoomBy(f, px, py) {
    if (!view || !board) return;
    const w = board.clientWidth,
      ht = board.clientHeight,
      z = clamp(view.z * f, fitZoom(w, ht, BOUNDS) * 0.9, NEAREST),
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
    const events = EVENTS.filter(e => !e.season || e.season === career.season)
      .map((e, i) => ({ key: e.id, kind: e.hot ? 'hot' : e.type, e, st: career.status(e.id), i }))
      .filter(q => !(q.e.secret && q.st.status === 'locked'))
      .sort((a, b) => ({ open: 0, done: 1, locked: 2 })[a.st.status] - { open: 0, done: 1, locked: 2 }[b.st.status] || a.i - b.i);
    const shops = SHOPS.filter(p => career.welcome(p));
    // speed and drift zones are on the map once one has been driven through, each at its first gate
    const zoned = career.state.zones;
    const zones = !zoned
      ? []
      : ZONES.map(z => {
          const g = gates(z)[0];
          return { key: z.id, kind: 'zone', zone: z, at: { road: g.road, di: z.di, s: g.s, name: z.name, jp: z.jp } };
        });
    // petrol stations, while the house rule lets the tank run down
    const pumps = !kit.fuel?.()
      ? []
      : STATIONS.map(P => ({
          key: P.id,
          kind: 'fuel',
          pump: P,
          at: { road: P.road, di: ROAD[P.road].di, s: P.s, name: P.name, jp: P.jp },
        }));
    const places = [
      ...shops.map(p => ({ key: p.id, kind: p.kind, shop: p })),
      ...TRAPS.map(t => ({ key: t.id, kind: 'trap', trap: t })),
      ...zones,
      ...pumps,
    ];
    const zoneIcon = z => (z.kind === 'drift' ? 'drift' : 'trap');
    const zoneBest = z => (zoned[z.id] ? `${zoned[z.id].toLocaleString('en-GB')}${unit(z)}` : 'Not yet');
    const FILTERS = [
      ['all', 'All'],
      ['race', 'Race'],
      ['hot', 'Hot pursuit'],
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
    const spot = pick === 'point' ? point : chosen ? chosen.e || chosen.shop || chosen.trap || chosen.at : null;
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

    /** Bring a chosen place into view, with the whole way there from the car */
    const centre = t => {
      if (!view || !board?.clientWidth) return;
      const r = routeTo(t),
        w = board.clientWidth,
        ht = board.clientHeight,
        p = plan(t.road, t.s),
        pts = [[p.x, p.y]];
      if (r) for (const q of routeLine(r)) pts.push([q[0], q[1]]);
      const xs = pts.map(q => q[0]),
        ys = pts.map(q => q[1]),
        B = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) },
        [, below] = taken();
      if (r)
        view.z = clamp(Math.min((w - 90) / (B.x1 - B.x0 + 1), (ht - below - 110) / (B.y1 - B.y0 + 1)), fitZoom(w, ht, BOUNDS) * 0.9, 0.9);
      view.x = (B.x0 + B.x1) / 2;
      view.y = (B.y0 + B.y1) / 2 + (below - 30) / 2 / view.z;
    };
    const choose = key => {
      sound('ok');
      pick = key;
      point = null;
      const x = [...events, ...places].find(q => q.key === key),
        o = x.e || x.shop || x.trap || x.at;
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
          onclick: e => {
            if (e.detail && moved > 6) return;
            const it = pins.find(q => q.b === b);
            // one that stands for several: nearer first, until they come apart
            if (it.n > 1 && view.z < NEAREST * 0.95) {
              sound('move');
              view.x = it.x;
              view.y = it.y;
              zoomBy(2.2);
            } else choose(key);
          },
        },
        icon(ico),
      );
      const road = roadOf(x),
        p = plan(road, x.s);
      const dot = pick !== key && /^(locked|trap|zone)/.test(cls);
      b.classList.toggle('dot', dot);
      pins.push({
        b,
        key,
        x: p.x,
        y: p.y,
        a: p.a,
        aside,
        dot,
        rank: pick === key ? 0 : cls === 'open' ? 1 : dot ? 4 : cls === 'done' ? 3 : 2,
      });
      el.append(b);
    };
    for (const t of TRAPS) pin(t, 'trap', 'trap', t.id, t.name, true);
    for (const z of zones) pin(z.at, `zone ${z.zone.kind}`, zoneIcon(z.zone), z.key, z.at.name, true);
    for (const p of pumps) pin(p.at, 'fuel', 'fuel', p.key, p.at.name, true);
    for (const p of shops) pin(p, p.kind === 'bar' ? 'shop bar' : 'shop', p.kind, p.id, p.name, true);
    for (const { e, st } of placeList()) {
      const shownHere = chosen?.e?.spot === e.spot ? chosen : null,
        v = shownHere ? shownHere.e : e,
        vs = shownHere ? shownHere.st : st;
      pin(v, vs.status, vs.status === 'locked' ? 'lock' : v.type, v.id, v.name);
    }
    const c = here();
    const you = c && h('span', { class: 'cm-you' + (c.any ? ' still' : ''), role: 'img', 'aria-label': 'You are here' }, youMark());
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
        const B = c && outside(c.road) ? BOUNDS : TOWN,
          z = fitZoom(w, ht, B),
          [r, b] = taken();
        view = { x: (B.x0 + B.x1) / 2 + r / 2 / z, y: (B.y0 + B.y1) / 2 + b / 2 / z, z };
      }
      const px = clamp(devicePixelRatio || 1, 1, 2);
      if (cv.width !== Math.round(w * px) || cv.height !== Math.round(ht * px)) {
        cv.width = Math.round(w * px);
        cv.height = Math.round(ht * px);
      }
      const g = cv.getContext('2d'),
        { z } = view,
        X = x => (x - view.x) * z + w / 2,
        Y = y => (y - view.y) * z + ht / 2;
      g.setTransform(px, 0, 0, px, 0, 0);
      g.fillStyle = COL.bg;
      g.fillRect(0, 0, w, ht);
      const lines = (lists, lw, col, dash) => {
        g.lineWidth = lw;
        g.strokeStyle = col;
        g.setLineDash(dash || []);
        g.beginPath();
        for (const l of lists) l.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
        g.stroke();
      };
      g.lineJoin = g.lineCap = 'round';
      const rw = clamp(z * 16, 3, 13),
        guide = (l, col) => {
          for (const [k, a] of GUIDE) {
            g.globalAlpha = a;
            lines([l], Math.max(3.4, rw * 0.8) * k, col);
          }
          g.globalAlpha = 1;
        };
      paintPlan(g, X, Y, z, rw);
      const me = c && locate(c),
        // from the point of the car's arrow
        lead = (line, main) => {
          if (!me || c.any) return main ? guide(line, COL.route) : lines([line], 3, COL.preview, [7, 5]);
          g.save();
          g.transform(z, 0, 0, z, w / 2 - view.x * z, ht / 2 - view.y * z);
          leadLine(
            g,
            line,
            0,
            12,
            me.x,
            me.y,
            me.a,
            1 / z,
            () => {
              g.strokeStyle = main ? COL.route : COL.preview;
              if (!main) g.setLineDash([7 / z, 5 / z]);
              for (const [k, a] of main ? GUIDE : [[1, 1]]) {
                g.globalAlpha = a;
                g.lineWidth = ((main ? Math.max(3.4, rw * 0.8) : 3) * k) / z;
                g.stroke();
              }
            },
            main ? round : null,
            10,
          );
          g.restore();
        };
      if (way) {
        guide(way.behind, COL.driven);
        if (way.back) (guide(way.ahead, COL.route), lead(way.back, true));
        else lead(way.ahead, true);
      } else if (mine) lead(routeLine(mine), true);
      if (preview) lead(routeLine(preview), false);
      g.setLineDash([]);
      g.globalAlpha = 1;
      for (const a of areas(career.state, plan)) softCircle(g, X(a.x), Y(a.y), a.r * z, 1.9, a.rgb);
      // the typhoon as on a weather map: its eye, where it will be in two and four minutes, and the strip it goes over
      const gale = act('storm');
      if (gale) {
        g.lineWidth = 1.5;
        g.setLineDash([5, 5]);
        g.strokeStyle = 'rgba(247,234,216,.8)';
        let from = gale;
        for (const q of gale.ahead) {
          const a = Math.atan2(q.y - from.y, q.x - from.x) + Math.PI / 2,
            ox = Math.cos(a),
            oy = Math.sin(a);
          g.beginPath();
          for (const f of [-1, 1]) {
            g.moveTo(X(from.x + ox * from.r * f), Y(from.y + oy * from.r * f));
            g.lineTo(X(q.x + ox * q.r * f), Y(q.y + oy * q.r * f));
          }
          g.moveTo(X(q.x) + q.r * z, Y(q.y));
          g.arc(X(q.x), Y(q.y), q.r * z, 0, 2 * Math.PI);
          g.stroke();
          from = q;
        }
        g.setLineDash([]);
        softCircle(g, X(gale.x), Y(gale.y), gale.r * z, 1.6, '150,240,255');
        swirl(g, X(gale.x), Y(gale.y), w < 420 ? 10 : 13);
      }
      for (const p of baysOnMap()) cross(g, X(p.x), Y(p.y), w < 420 ? 3.5 : 4.5);
      // lucky cats already found
      for (const p of catsOnMap()) if (hasCat(career.state, p.cat.id)) paw(g, X(p.x), Y(p.y), w < 420 ? 4.5 : 5.5);
      // places you have hidden in
      for (const p of hideoutsOnMap(career.state)) lamp(g, X(p.x), Y(p.y), w < 420 ? 4.5 : 5.5);

      // things on the map, then labels that keep clear of them and of each other
      const ps = el.querySelector('.cm-pin:not(.dot)')?.offsetWidth || 24,
        boxes = [];
      const block = (x, y, bw, bh) => boxes.push([x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2]);
      const mark = (node, place, dy = 0) => {
        if (!node) return;
        const p = plan(place.road, place.s, place.lat),
          x = clamp(X(p.x), 14, w - 14),
          y = clamp(Y(p.y) + dy, 14, ht - 14);
        node.style.left = x + 'px';
        node.style.top = y + 'px';
        block(x, y, 22, 22);
      };
      mark(you, c);
      if (you) you.style.rotate = c.any ? '' : me.a + 'rad';
      mark(flag, dest, -14);
      mark(finish, way?.finish);
      foes.forEach((node, i) => mark(node, rivals[i]));
      for (const node of [chip, tools]) {
        if (!node) continue;
        const r = node.getBoundingClientRect(),
          o = el.getBoundingClientRect();
        boxes.push([r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]);
      }
      const spots = pins.map(p => {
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
          return { x, y, rank: p.rank, dot: p.dot };
        }),
        put = gather(spots, ps, { w, h: ht });
      pins.forEach((p, i) => {
        const o = put[i];
        p.n = o.n;
        p.b.hidden = o.off;
        if (o.off) return;
        p.b.style.left = o.x + 'px';
        p.b.style.top = o.y + 'px';
        p.b.classList.toggle('many', o.n > 1);
        if (o.n > 1) p.b.dataset.n = o.n;
        else delete p.b.dataset.n;
        block(o.x, o.y, o.dot ? DOT : ps, o.dot ? DOT : ps);
        if (o.n > 1) block(o.x + ps / 2, o.y - ps / 2, 18, 16);
      });
      const labels = [];
      const label = (text, x, y, px, col, tries = [[0, 0]]) => {
        g.font = lettering(px);
        const tw = g.measureText(text).width + 6,
          th = px + 4;
        for (const [ox, oy] of tries) {
          const b = [x + ox - tw / 2, y + oy - th / 2, x + ox + tw / 2, y + oy + th / 2];
          if (b[0] < 2 || b[2] > w - 2 || b[1] < 2 || b[3] > ht - 2) continue;
          if (boxes.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) continue;
          boxes.push(b);
          labels.push({ text, x: x + ox, y: y + oy, b });
          g.lineWidth = 4;
          g.strokeStyle = COL.dark;
          g.globalAlpha = 0.85;
          g.fillStyle = col;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.strokeText(text, x + ox, y + oy + 1);
          g.globalAlpha = 1;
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
      for (const R of ROADS) {
        if ((!R.ring && !R.far) || R.far?.main) continue; // the roads of the big map are named as the ring is, side roads are not
        const id = R.id,
          px = w < 420 ? 13 : 15;
        for (const f of [0.5, 0.35, 0.65, 0.22, 0.78]) {
          const p = plan(id, R.len * f),
            brim = R.far && X(p.x) < 60, // at the left edge of the map: the name goes to the right of the road
            out = around(px + 6).filter(([ox, oy]) => (brim ? ox > 0 : ox * p.x + oy * p.y > 0));
          if (R.far && (X(p.x) < 24 || X(p.x) > w - 60 || Y(p.y) < 30 || Y(p.y) > ht - 30)) continue; // only where it is on the map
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
      const small = (TOWN.x1 - TOWN.x0) * z < 300;
      if (small) label('都心', X(0), Y(0), 13, COL.ink, [[0, 0]]);
      else for (const [name, jp, x, y] of Q) label(350 * z > 90 ? name : jp, X(x), Y(y), 13, COL.ink, around(12));
      if (z > 0.35)
        for (const R of ROADS)
          if (!R.ring && !R.far && !(R.ramp && (z < 0.6 || R.end === 'c'))) {
            // as near the middle of what is shown as the road comes
            const seen = SHAPES.find(q => q.id === R.id)
              .pts.filter((p, i) => i % 5 === 2)
              .map(p => [X(p[0]), Y(p[1])])
              .filter(([x, y]) => x > 0 && x < w && y > 0 && y < ht)
              .sort((a, b) => Math.hypot(a[0] - w / 2, a[1] - ht / 2) - Math.hypot(b[0] - w / 2, b[1] - ht / 2));
            for (const [x, y] of seen) if (label(R.ramp ? R.name : z > 0.6 ? `${R.name} ${R.jp}` : R.jp, x, y, 12, '#c9a7b0')) break;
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
      return [((e.clientX - r.left) * cv.clientWidth) / r.width, ((e.clientY - r.top) * cv.clientHeight) / r.height];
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
    /** The first row of the list while fuel counts: the way to the nearest station, with one press */
    const nextPump = () => {
      if (!pumps.length || course) return null;
      const car = here(),
        next = car && nearestPump(P => routeTo({ road: P.road, s: P.s })?.len ?? null);
      return (
        next &&
        h(
          'button',
          {
            type: 'button',
            class: 'cm-row',
            'data-k': 'pump',
            onclick: () => {
              const { P } = next;
              setTarget({ road: P.road, s: P.s, name: P.name, jp: P.jp, key: P.id });
              say(`Destination set: ${P.name}`);
              choose(P.id);
            },
          },
          icon('fuel'),
          h('span', {}, h('b', { text: 'Nearest petrol station' }), h('small', { text: `${next.P.name} · ${distText(next.d)}` })),
          null,
        )
      );
    };
    const list = h(
      'div',
      { class: 'cm-events' },
      nextPump(),
      shown.map((x, n) => {
        const status = x.e ? x.st.status : '';
        const title = x.e ? x.e.name : x.shop ? x.shop.name : (x.trap || x.zone || x.pump).name;
        const sub = x.e
          ? `${x.e.boss ? 'Boss duel' : kit.typeName(x.e)} · ${areaOf(x.e)}`
          : x.shop
            ? `${{ garage: 'Tuning shop', dealer: 'Car dealer', bar: 'Jazz bar', meet: 'Car meet', school: 'Driving school' }[x.shop.kind]} · ${areaOf(x.shop)}`
            : x.zone
              ? `${x.zone.kind === 'drift' ? 'Drift' : 'Speed'} zone · ${areaOf(x.at)}`
              : x.pump
                ? `Petrol station · ${areaOf(x.at)}`
                : `Speed trap · ${areaOf(x.trap)}`;
        const right = x.e
          ? status === 'done'
            ? kit.medalIcon(career.now(x.e.id).medal)
            : status === 'locked'
              ? icon('lock')
              : h('em', { text: 'Open' })
          : x.trap
            ? kit.stars(x.trap.stars.filter(v => (career.state.traps[x.trap.id] || 0) >= v).length)
            : x.zone
              ? kit.stars(starsOf(x.zone, zoned[x.zone.id]))
              : x.pump
                ? h('em', { text: `¥${x.pump.yen}` })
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
          icon(x.e ? x.kind : x.zone ? zoneIcon(x.zone) : x.kind),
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
        { 'data-k': 'dest', class: pick === 'point' || chosen?.pump ? 'cm-primary' : '' },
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
                      dealer: 'Seven cars under one sodium lamp, and a few with a past behind them.',
                      meet: 'Engines off, lights on. A place to look, talk and find someone to race.',
                      bar: 'Records, coffee and favours. Drive up to the light to go in.',
                    }[x.shop.kind],
                }),
                h('p', { class: 'cm-meta', text: areaOf(x.shop) }),
                far,
              ]
            : x.pump
              ? [
                  h('h3', {}, x.pump.name, ' ', h('small', { lang: 'ja', text: x.pump.jp })),
                  h('p', { text: 'Stop under the roof. They fill the tank, wipe the glass and wave you out.' }),
                  h(
                    'dl',
                    { class: 'cm-facts' },
                    h('div', {}, h('dt', { text: 'Chain' }), h('dd', { lang: 'ja', text: CHAINS[x.pump.chain].jp })),
                    h('div', {}, h('dt', { text: 'Regular' }), h('dd', { text: `¥${x.pump.yen} a litre` })),
                    h('div', {}, h('dt', { text: 'High octane' }), h('dd', { text: `¥${x.pump.yen + 18} a litre` })),
                  ),
                  far,
                ]
              : x.zone
                ? [
                    h('h3', {}, x.zone.name, ' ', h('small', { lang: 'ja', text: x.zone.jp })),
                    h('p', {
                      text:
                        x.zone.kind === 'drift'
                          ? 'Slide from one gate to the other. Points count the way they do in drift events.'
                          : 'Your average speed from one gate to the other.',
                    }),
                    h(
                      'dl',
                      { class: 'cm-facts' },
                      h(
                        'div',
                        {},
                        h('dt', { text: 'Stars at' }),
                        h('dd', { text: x.zone.stars.map(v => v.toLocaleString('en-GB')).join(', ') + unit(x.zone) }),
                      ),
                      h('div', {}, h('dt', { text: 'Best' }), h('dd', { text: zoneBest(x.zone) })),
                    ),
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
        x && !x.pump
          ? button('Drive there', travel, {
              'data-k': x.trap || x.zone || x.kind === 'bar' ? 'start' : 'travel',
              class: x.trap || x.zone || x.kind === 'bar' ? 'cm-primary' : '',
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

  return {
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
    /** Turning round (js/leadline.js): the line on the road keeps to the same */
    turn: round,
    get view() {
      return view;
    },
    get range() {
      return range;
    },
  };
}
