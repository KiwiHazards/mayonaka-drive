// The drive: districts, car, traffic, input, HUD and the frame loop.
import { THREE, U, V3, Atlas, Chunks, Path, nightMaterial, glowMaterial, lin, clamp, lerp, lean, rng, NL } from './kit.js';
import { roadMaterial, buildRoad, buildTunnels, lampPosts, light, LANES, TUN, HALF } from './road.js';
import { Pipeline, skyDome, rainField, tyreSpray, seasonField, SHED } from './render.js';
import { ORDER as SEASON_ORDER, SEASONS, noSeason, aside } from './seasons.js';
import { Rig, CAMS } from './cams.js';
import { createTraffic } from './cars.js';
import { createStorm } from './typhoon-look.js';
import { dress } from './squad-dress.js';
import { ramBar } from './squad-fast.js';
import { HEAVY } from './tactics.js';
import { HULL } from './crash.js';
import { buildCar, CARS, PAINTS, WHEELS, WINGS, GLOWS } from './fleet.js';
import { Campaign } from './campaign.js';
import { clearGhosts } from './ghost.js';
import * as LOD from './lod.js';
import { pack, packing, release, letGo } from './pack.js';
import { ROAD, ROADS, RING } from './net.js';
import { isFar, homeRoad } from './places.js';
import { createWorlds } from './worlds.js';
import { createShutdown } from './shutdown.js';
import buildDowntown, { buildForks } from './districts/downtown.js';
import buildPass from './districts/pass.js';
import { garageSteps } from './districts/garage.js';
import { buildWarehouse } from './districts/warehouse.js';
import { HALL } from './warehouse.js';
import { AT as MOUTH } from './garageroad.js';
import { SHOPS, CAR_STATS } from './career.js';
import { where as nightOf } from './again.js';
import { digits } from './myths.js';
import { BAR } from './story.js';
import { createSaves } from './saves.js';
import { createAccount, createCorner } from './account.js';
import { createRequest } from './request.js';
import { createLessons } from './lessons.js';
import { createThumbs } from './thumbs.js';
import { status, showStart } from './intro.js';
import { createTitle } from './title.js';
import { createMenu } from './menu.js';
import { createSpeedo } from './uilook.js';
import { update } from './update.js';
import { createGauges } from './gauges.js';
import { createGuide } from './guide.js';
import { createCockpit } from './cockpit.js';
import { look } from './damagelook.js';
import { createCabLaptop } from './laptopcab.js';
import { createFx } from './fx.js';
import { createChainShow } from './chain-ui.js';
import { Splash, SPRAY } from './splash.js';
import roppongi from './districts/roppongi.js';
import shinjuku from './districts/shinjuku.js';
import bay from './districts/bay.js';
import Music from './music.js';
import { createRadio, CASUAL_RADIO, CASUAL_TUNES, keyOf } from './radio.js';
import * as keys from './keys.js';
import { createMiniRadio, LONG } from './miniradio.js';
import { createRadioUI } from './radio-ui.js';
import { CLUB_STATIONS } from './club-ui.js';
import { NEED as CLUB_NEED } from './club.js';
import { hasSong } from './clubnights.js';
import { rulesOpen } from './rules-ui.js';
import { RACE } from './rules.js';
import { hang } from './sway.js';
import { Quality, apply as applyLevel, MODES } from './quality.js';
import { createSpeedTest } from './speedtest.js';

const $ = id => document.getElementById(id),
  P = Music.P,
  DEV = new URLSearchParams(location.search).has('dev'),
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = $('stage'),
  DEFS = [roppongi, shinjuku, bay],
  DOWN = DEFS.length,
  PASS = 4,
  GARAGE = 5,
  SWAP = TUN / 2;
const S = {
  di: 0,
  road: RING[0],
  s: SWAP,
  lat: LANES.ours[0],
  vl: 0,
  v: 0,
  cruise: 0,
  run: false,
  rain: 0,
  wantRain: false,
  paint: 0,
  clock: 7,
  t: 0,
  rpm: 900,
  gear: 1,
  steer: 0,
  brake: 0,
  load: 0,
  tun: 1,
  fade: 0,
  photo: false,
  ind: 0,
  pitch: 0,
  roll: 0,
  heave: 0,
  look: 'pixel',
  camp: false,
  yaw: 0,
  beta: 0,
  rush: 0,
};
const LOOKS = { pixel: 'Pixel', sharp: 'Sharp', tape: 'Tape' };
try {
  const o = JSON.parse(localStorage.mayonaka || '{}');
  S.paint = o.paint | 0;
  S.wantRain = !!o.rain;
  S.cam0 = o.cam | 0;
  S.zoom0 = o.zoom;
  if (LOOKS[o.look]) S.look = o.look;
  S.fps0 = !!o.fps;
  S.police0 = o.police !== false;
  if (o.vol >= 0 && o.vol <= 1) $('vol').value = o.vol * 100;
} catch {}
const save = () => {
  try {
    localStorage.mayonaka = JSON.stringify({
      paint: S.paint,
      rain: S.wantRain,
      vol: $('vol').value / 100,
      cam: S.show ? title.cam : rig.i,
      zoom: rig.kept,
      look: S.look,
      fps: corner.fps,
      police: camp ? camp.police.on : S.police0,
    });
  } catch {}
};

const thumbs = createThumbs();
const pipe = new Pipeline($('view')),
  scene = new THREE.Scene(),
  sky = skyDome(),
  rain = rainField(),
  spray = tyreSpray(),
  rig = new Rig();
for (const c of CAMS) if (S.zoom0?.[c.id] >= 0.45 && S.zoom0[c.id] <= 2.6) rig.kept[c.id] = S.zoom0[c.id];
scene.add(sky, rain);
const falling = aside(seasonField); // petals, leaves or snow, campaign only (js/seasons.js)
scene.add(falling);
pipe.look = S.look;
scene.matrixWorldAutoUpdate = true;
let typhoonLook = null; // js/typhoon-look.js, campaign only
const world = [],
  garage = {},
  fx = createFx(scene),
  splash = new Splash({ scene, fx, round: pipe.round }), // puddles, campaign only (js/puddles.js)
  quality = new Quality({ start: matchMedia('(hover: none)').matches ? 1 : 0 });
const setLevel = () => {
  applyLevel(pipe, quality.level);
  size();
};
let hero,
  types = [],
  traffic = [],
  forks = null,
  D;
/** Put the player in a car. look: {paint, wheels, wing, glow}; parts: {engine: 0 to 3, ...}, what of them shows */
let lent = null; // your own car while another is driven (js/jumpin-ui.js)
/** Another car in the hero's place: the camera, the sound and the lights follow h. null: your own again */
function lendHero(h) {
  document.body.classList.toggle('borrowed', !!h);
  if (h) {
    lent ||= hero;
    hero = h;
  } else if (lent) {
    hero = lent;
    lent = null;
    hero.group.visible = true;
  } else return;
  if (h) scene.add(h.group);
  hero.group.add(spray);
}
let unit = null; // a night patrol: the police car worn over the hero (js/patrol.js)
/** Dress the hero as a police car (kind: as in js/squad.js). Its own shape, of the car `seat`, stays for the view from the seat. bar 1 to 3: the ram
 *  bar of the police garage. null: take it off */
function squadHero(kind, seat = kind ? 'suisei' : 'royale', bar = 0) {
  if (unit) {
    for (const o of [...unit.own.children]) unit.hero.group.add(o);
    unit.hero.group.remove(unit.own, unit.o.group);
    unit = null;
  }
  if (kind == null) return;
  const h = useCar(seat, { paint: 0 }, {}),
    type = types.squad()[kind],
    o = ((garage.units ||= [])[kind] ||= dress(type.make(), type)),
    own = new THREE.Group();
  for (const c of [...h.group.children]) if (c !== spray) own.add(c);
  o.group.position.set(0, 0, 0);
  o.group.rotation.set(0, 0, 0);
  if (o.bar) {
    o.group.remove(o.bar);
    o.bar.geometry.dispose();
    o.bar.material.dispose();
    o.bar = null;
  }
  if (bar && kind !== HEAVY) {
    // the heavy unit has one of its own
    const [len, , off = 0] = HULL[type.name];
    o.group.add((o.bar = ramBar(bar)));
    o.bar.position.z = -len / 2 - off - 0.03;
  }
  setLayer(o.group, 1);
  h.group.add(own, o.group);
  unit = { hero: h, own, o, pose: {} };
}
function useCar(id, look, parts) {
  if (unit) squadHero(null);
  lendHero(null);
  const h = (garage[id] ||= (o => {
    setLayer(o.group, 1);
    scene.add(o.group);
    return o;
  })(buildCar(id)));
  if (hero && hero !== h) hero.group.visible = false;
  hero = h;
  h.group.visible = true;
  h.group.add(spray);
  if (look) {
    h.setLook(look);
    h.setParts(parts || {});
  }
  h.shown = ++shows;
  thin();
  return h;
}
let shows = 0,
  spareCars = 0; // how many cars not in use may stay built: a few while choosing in a shop, none on the road
/** A car not shown for a while is let go again (js/fleet.js): yours, the coupe and the last few looked at stay */
function thin() {
  const safe = [hero, lent, unit?.hero, garage.royale, garage[camp?.career.state.current]];
  Object.keys(garage)
    .filter(id => id !== 'units' && !safe.includes(garage[id]))
    .sort((a, b) => garage[b].shown - garage[a].shown)
    .slice(spareCars)
    .forEach(id => {
      garage[id].dispose();
      delete garage[id];
    });
}

// ---------- districts ----------
function buildDistrict(i) {
  if (world[i]) return world[i];
  const def = DEFS[i],
    path = new Path([[TUN + 30, 1 / 200], ...def.segs, [TUN + 30, 1 / 200]]),
    group = new THREE.Group(),
    atlas = new Atlas(def.atlas || 2048),
    mat = nightMaterial({ map: atlas.tex }),
    glow = glowMaterial(),
    lights = [];
  const median = new Chunks(90),
    ctx = {
      median,
      path,
      T0: TUN,
      T1: path.len - TUN,
      group,
      atlas,
      mat,
      glow,
      chunks: new Chunks(90),
      glows: new Chunks(90),
      lights,
      rand: rng(i * 77 + 5),
      addLight: (s, lat, y, o) => light(lights, path, s, lat, y, o),
    };
  const rm = roadMaterial(def, path, def.cross || [], ROADS[i].id);
  group.add(buildRoad(def, path, rm));
  buildTunnels(ctx);
  if (def.lamp) lampPosts(ctx, { from: TUN + (def.lamp.from ?? 16), to: path.len - TUN - (def.lamp.until ?? 8), ...def.lamp });
  const live = def.build(ctx) || {};
  ctx.chunks.addTo(group, mat);
  ctx.glows.addTo(group, glow, 10);
  const mid = median.addTo(new THREE.Group(), mat);
  group.add(mid);
  if (lightened) LOD.tag(group);
  release(group);
  lights.sort((a, b) => a.s - b.s);
  group.visible = false;
  scene.add(group);
  return (world[i] = { mid, def, path, group, rm, lights, live, sky: def.sky.map(lin), amb: def.amb.map(lin), mat });
}
let lightened = false;
/** The campaign's lighter districts: thinner lists, and no second copy in memory. Casual mode never needs them */
function lighten() {
  if (lightened) return;
  lightened = true;
  for (let i = 0; i < DOWN; i++) if (world[i]) LOD.tag(world[i].group);
  letGo();
}
/** Downtown and the tunnel forks: built when the campaign starts, never at casual boot */
function buildGrid() {
  if (world[DOWN]) return world[DOWN];
  const tools = { THREE, U },
    w = buildDowntown(tools);
  forks = buildForks(tools);
  LOD.tag(w.group);
  pack(w.group);
  release(w.group);
  release(forks.group);
  w.group.visible = false;
  scene.add(w.group, forks.group);
  return (world[DOWN] = w);
}
/** The mountain pass: the same */
function buildMountain() {
  if (world[PASS]) return world[PASS];
  const w = buildPass();
  LOD.tag(w.group);
  pack(w.group);
  release(w.group);
  w.group.visible = false;
  scene.add(w.group);
  return (world[PASS] = w);
}
/** The skill floor of Warehouse 88: made on the first visit, behind the fade */
function buildHall() {
  if (world[HALL]) return world[HALL];
  const w = buildWarehouse();
  release(w.group);
  w.group.visible = false;
  scene.add(w.group);
  return (world[HALL] = w);
}
/** Hoshimi Parking stands in downtown and is built when the player comes near it, a piece at a time: no frame waits for much */
let tower = null;
function* towerSteps() {
  const w = yield* garageSteps();
  for (const o of w.group.children) {
    LOD.tag(w.group, o);
    yield;
  }
  yield* packing(w.group);
  release(w.group);
  w.group.visible = false;
  scene.add(w.group);
  world[GARAGE] = w;
  yield;
  // its shaders are put together by the driver on the side: some time for that before anything is drawn with them
  pipe.r.setRenderTarget((warm.t ||= new THREE.WebGLRenderTarget(4, 4)));
  pipe.heads.ready(w.group, scene, rig.cam);
  pipe.r.compile(w.group, rig.cam, scene);
  pipe.r.setRenderTarget(null);
  for (let i = 0; i < 40; i++) yield;
  // each piece once onto the card, out of sight, so that nothing is left to load at the mouth
  for (const o of w.group.children) {
    warm(w, o);
    yield;
  }
}
function buildTower() {
  tower ||= towerSteps();
  while (!world[GARAGE]) tower.next();
  return world[GARAGE];
}
/** Is the parking garage to be drawn? From the street outside only near its mouth: the houses hide the rest of it */
const towerSeen = () => {
  const { x, y, z } = rig.cam.position;
  return S.di === GARAGE || (S.di === DOWN && Math.abs(x - MOUTH.x) < 45 && Math.abs(z - MOUTH.z) < (y > 8 ? 210 : 120));
};
function tendTower() {
  if (
    S.camp &&
    S.di === DOWN &&
    tower !== false &&
    (camp.mode === 'roam' || camp.mode === 'run') &&
    Math.hypot(hero.group.position.x - MOUTH.x, hero.group.position.z - MOUTH.z) < 420
  )
    if ((tower ||= towerSteps()).next().done) tower = false;
  const w = world[GARAGE];
  if (w && (w.group.visible = towerSeen())) w.look(rig.cam.position.y, S.di === GARAGE);
}
/** The places of the big map: built on the way there, taken down when far behind (js/worlds.js) */
const places = createWorlds({
  scene,
  world,
  dress: (di, w, all) => camp.fuel.raise(di, w, all), // a petrol station out there
  warm: (w, o) => warm(w, o),
  compile(w) {
    pipe.r.setRenderTarget((warm.t ||= new THREE.WebGLRenderTarget(4, 4)));
    pipe.heads.ready(w.group, scene, rig.cam);
    pipe.r.compile(w.group, rig.cam, scene);
    pipe.r.setRenderTarget(null);
  },
  draw(o) {
    const sc = new THREE.Scene();
    sc.add(o);
    pipe.r.setRenderTarget((warm.t ||= new THREE.WebGLRenderTarget(4, 4)));
    pipe.r.render(sc, new THREE.Camera());
    pipe.r.setRenderTarget(null);
  },
  now: () => ({ S, camp }),
  memory: () => ({ ...pipe.r.info.memory, programs: pipe.r.info.programs.length }),
});
/** Same world, another road of it */
function setRoad(road) {
  S.road = road;
  if (S.di >= DOWN) D.path = ROAD[road].path;
  else if (D.own || ROAD[road]?.ramp) {
    // a slip road beside the expressway, or back from one
    D.own ||= D.path;
    D.path = ROAD[road]?.ramp ? ROAD[road].path : D.own;
  }
}
/** Rolling from the street into the parking garage or out again: one city, so the picture stays as it is */
function roll(i, road) {
  S.di = i;
  D = i === GARAGE ? buildTower() : world[i];
  setRoad(road);
}
function enter(
  i,
  road = i === DOWN ? 'hibiya' : i === PASS ? 'pass' : i === GARAGE ? 'garage' : i === HALL ? 'warehouse' : RING[i] || homeRoad(i),
) {
  if (i === GARAGE) buildGrid();
  D =
    i === HALL
      ? buildHall()
      : i === DOWN
        ? buildGrid()
        : i === PASS
          ? buildMountain()
          : i === GARAGE
            ? buildTower()
            : isFar(i)
              ? places.build(i)
              : buildDistrict(i);
  world.forEach((w, k) => w && (w.group.visible = k === i || (k === DOWN && i === GARAGE)));
  S.di = i;
  setRoad(road);
  fx.setGround(D.ground);
  D.sky.forEach((c, k) => U.uSky.value[k].set(...c));
  U.uAmb.value[0].set(...D.amb[0]).multiplyScalar(0.8);
  U.uAmb.value[1].set(...D.amb[1]).multiplyScalar(0.7);
  U.uFog.value.set(...D.def.fog);
  if (D.def.moon) U.uMoon.value.set(...D.def.moon).normalize();
  pickLights(true);
}
const best = [],
  ahead = new THREE.Vector3();
/** A place with its own camera, lamps and floor, if we are in one */
const indoors = () =>
  camp?.meet.on
    ? camp.meet
    : camp?.workshop.on
      ? camp.workshop
      : camp?.depot.on
        ? camp.depot
        : camp?.den?.on
          ? camp.den
          : camp?.live.on
            ? camp.live
            : camp?.luck?.on
              ? camp.luck
              : null;
function pickLights() {
  if (indoors()) return indoors().lamps();
  // the nearest dozen lamps, fading in at the edge so none pops
  if (D.near || camp?.ramps.on) return pickAround();
  const c = rig.cam.position,
    L = D.lights,
    f = S.camp && Math.cos(S.yaw) < 0 ? -1 : 1,
    spur = S.camp && ROAD[S.road]?.far?.spur, // a side road: its lamps are counted where it leaves (js/turnoff.js)
    here = camp?.ramps.on ? camp.ramps.ringS : spur ? camp.mainS : S.s,
    s0 = here - (f > 0 && !spur ? 60 : 190),
    s1 = here + (f > 0 || spur ? 190 : 60);
  best.length = 0;
  let a = 0,
    b = L.length;
  while (a < b) {
    const m = (a + b) >> 1;
    L[m].s < s0 ? (a = m + 1) : (b = m);
  }
  for (; a < L.length && L[a].s < s1; a++) {
    const l = L[a],
      q = Math.hypot(l.x - c.x, l.y - c.y, l.z - c.z) - l.r * 0.5 + (spur ? 0 : clamp((-(l.s - here) * f - 4) * 2.75, 0, 22)); // eased in, so no lamp is dropped at a stroke
    best.push([q, l]);
  }
  setLamps();
}
const both = [];
/** The lamps round a place. About the mouth of the parking garage those of the street and those inside, on whichever side of it one is */
function lampsNear(x, z, r, y = 0) {
  if (S.di === PASS || !world[GARAGE] || !world[DOWN] || Math.hypot(x - MOUTH.x, z - MOUTH.z) > 260) return D.near(x, z, r, y);
  both.length = 0;
  for (const w of [world[DOWN], world[GARAGE]]) for (const l of w.near(x, z, r, y)) both.push(l);
  return both;
}
/** Downtown: lamps by place, whichever road they stand on. Those behind the view count for a little less, more and more as they fall behind. */
function pickAround() {
  const c = rig.cam.position,
    R = 200;
  rig.cam.getWorldDirection(ahead);
  const k = Math.hypot(ahead.x, ahead.z) || 1,
    fx = ahead.x / k,
    fz = ahead.z / k;
  best.length = 0;
  if (S.camp) camp.ramps.lamps(best, rig.cam);
  for (const l of D.near ? lampsNear(c.x, c.z, R, c.y) : camp.ramps.ringLamps(c, R)) {
    const dx = l.x - c.x,
      dz = l.z - c.z,
      q = Math.hypot(dx, l.y - c.y, dz) - l.r * 0.5 + clamp((-dx * fx - dz * fz - 2) * 1.5, 0, 22);
    best.push([q, l, clamp((R - Math.hypot(dx, dz)) / 40, 0, 1)]);
  }
  setLamps();
}
function setLamps() {
  if (S.camp) camp.fuel.lamps(best, rig.cam); // under the roofs of the petrol stations
  if (S.camp) camp.blackout.light(best, rig.cam); // street lamps without power, and headlamps in their place
  if (S.camp) camp.heli.light(best, rig.cam);
  const blue = S.camp && camp.police.lamp; // the nearest police car's roof bar
  if (blue?.on) best.push([Math.hypot(blue.x - rig.cam.position.x, blue.z - rig.cam.position.z) - 14, blue]);
  best.sort((x, y) => x[0] - y[0]);
  const lim = best[NL] ? best[NL][0] : 1e9;
  for (let i = 0; i < NL; i++) {
    const e = best[i],
      p = U.uLamp.value[i],
      q = U.uLampCol.value[i];
    if (!e) {
      p.set(0, -99, 0, 0.1);
      q.set(0, 0, 0, 0);
      continue;
    }
    const l = e[1],
      f = clamp((lim - e[0]) / 14, 0, 1) * (e[2] ?? 1);
    p.set(l.x, l.y, l.z, l.r);
    q.set(l.c[0] * f, l.c[1] * f, l.c[2] * f, l.down);
  }
}

// ---------- traffic ----------
const setLayer = (o, n) => o.traverse(x => x.layers.set(n));
function spawnPool() {
  let i = 0;
  for (let k = 0; k < 13; k++) {
    const ty = types[i++ % types.length],
      o = ty.make(k);
    setLayer(o.group, 1);
    o.group.visible = false;
    scene.add(o.group);
    traffic.push({ ty, o, on: false, s: 0, lat: 0, v: 0, dir: 1, len: ty.length });
  }
}
function place(t, near) {
  const theirs = traffic.indexOf(t) % 2 === 0,
    lanes = theirs ? LANES.theirs : LANES.ours,
    lat = lanes[(Math.random() * 2) | 0],
    own = (t.ty.kmh[0] + Math.random() * (t.ty.kmh[1] - t.ty.kmh[0])) / 3.6 + (lat === LANES.ours[1] ? 5.5 : 0);
  let s = S.s + (theirs || own < S.v ? 150 + Math.random() * 140 : -45 - Math.random() * 40);
  if (near) s = S.s + 25 + Math.random() * 230;
  if (s < 4 || s > D.path.len - 4) return;
  if (traffic.some(o => o !== t && o.on && Math.abs(o.lat - lat) < 1.5 && Math.abs(o.s - s) < 22)) return;
  Object.assign(t, { on: true, s, lat, own, v: own, dir: theirs ? -1 : 1, near: false, brake: 0 });
  t.o.group.visible = true;
}
function moveTraffic(dt) {
  for (const t of traffic) {
    if (!t.on) {
      if (Math.random() < dt * 1.4) place(t);
      if (!t.on) continue;
    }
    let v = t.own;
    const ahead = (s, l, len, ov) => {
      if (Math.abs(l - t.lat) > 1.9) return;
      const gap = (s - t.s) * t.dir - (len + t.len) / 2;
      if (gap > -2 && gap < 9 + t.v * 0.55) v = Math.min(v, Math.max(0, ov + (gap - 5) * 0.5));
    };
    for (const o of traffic) if (o !== t && o.on && o.dir === t.dir) ahead(o.s, o.lat, o.len, o.v);
    if (t.dir > 0) {
      ahead(S.s, S.lat, hero.length, S.v);
      if (Math.abs(t.lat - S.lat) < 1.7 && t.lat > -3 && t.s > S.s && t.s - S.s < 34) t.own = Math.min(34, Math.max(t.own, S.v) + 1.6 * dt);
    } /* the passing lane makes way */
    t.brake = v < t.v - 0.8 ? 1 : 0;
    t.v += clamp(v - t.v, -9 * dt, 3 * dt);
    const was = t.s - S.s;
    t.s += t.v * t.dir * dt;
    const d = t.s - S.s;
    if (was > 0 && d <= 0 && t.dir < 0 && S.run) P.whoosh?.(0.8, 0.5 + S.v / 40);
    if (d < -110 || d > 300 || t.s < 2 || t.s > D.path.len - 2) {
      t.on = false;
      t.o.group.visible = false;
      continue;
    }
    poseTraffic(t, dt);
  }
}
function poseTraffic(t, dt) {
  const p = D.path.at(t.s),
    g = t.o.group;
  g.position.set(p.x + Math.cos(p.a) * t.lat, p.y, p.z + Math.sin(p.a) * t.lat);
  g.rotation.set(0, -p.a + (t.dir < 0 ? Math.PI : 0), 0);
  lean(g, D.path, t.s, t.lat, t.dir < 0 ? Math.PI : 0);
  t.o.update({ dt, speed: t.v, brake: t.brake, t: S.t, rain: S.rain });
  const c = rig.cam.position;
  g.visible =
    t.on &&
    !((rig.id === 'side' || rig.id === 'cine') && t.dir < 0 && Math.hypot(g.position.x - c.x, g.position.z - c.z) < t.len / 2 + 2.6);
}

// ---------- driving ----------
const held = {},
  GEARS = [0, 9, 17, 26, 36, 52];
// Left alone, the car signals and passes slower traffic when the other lane is open
function overtake(dt) {
  const same = traffic.filter(t => t.on && t.dir > 0),
    gap = t => t.s - S.s - (t.len + hero.length) / 2,
    inLane = (t, l) => Math.abs(t.lat - l) < 1.7,
    slow = same.some(t => inLane(t, S.lane) && gap(t) > -1 && gap(t) < 14 + S.v * 1.3 && t.v < (held.gas ? 36 : S.cruise - 1.5));
  S.blocked = slow && S.v > 4 ? (S.blocked || 0) + dt : 0;
  if (S.blocked < 0.9) return;
  const other = LANES.ours.find(l => l !== S.lane),
    clear = same.every(
      t =>
        !inLane(t, other) || gap(t) > 16 + Math.max(0, S.v - t.v) * 2.2 || gap(t) < -(t.len + hero.length) - 5 - Math.max(0, t.v - S.v) * 2,
    );
  if (clear) {
    S.lane = other;
    S.blocked = 0;
    S.sig = 2.4 * Math.sign(other - S.lat);
  }
}
function drive(dt) {
  const inp = (held.right ? 1 : 0) - (held.left ? 1 : 0),
    top = calm ? 17 : 45;
  let want = S.cruise,
    acc = 3.2;
  if (S.run) {
    if (held.gas) {
      want = top;
      acc = S.v < 15 ? 6.5 : 4.6;
      if (S.v > S.cruise) S.cruise = Math.min(S.v, 25);
    }
    if (held.brake) {
      want = 0;
      acc = 0;
      S.cruise = Math.max(0, Math.min(S.cruise, S.v));
    }
    S.clock += dt / 4;
  }
  for (const t of traffic)
    if (t.on && t.dir > 0 && Math.abs(t.lat - S.lat) < 1.85) {
      const gap = t.s - S.s - (t.len + hero.length) / 2;
      if (gap > -3 && gap < 7 + S.v * 0.7) want = Math.min(want, Math.max(0, t.v + (gap - 6) * 0.55));
      if (gap > -4 && gap < 0.3) {
        S.v = Math.min(S.v, t.v);
        rig.shake = Math.max(rig.shake, 0.04);
      }
    }
  const v0 = S.v;
  S.v += clamp(want - S.v, -(held.brake ? 13 : want < S.v - 3 && want < S.cruise ? 9 : 3) * dt, acc * (1 - S.v / 60) * dt);
  S.brake = S.run && (held.brake || S.v < v0 - 5 * dt) ? 1 : 0;
  S.load = lerp(S.load, S.v > v0 + 0.5 * dt ? (held.gas ? 1 : 0.5) : 0, 1 - Math.exp(-dt * 6));
  let vl;
  if (inp && S.v > 0.5) {
    vl = inp * Math.min(S.v * 0.3, 4.6);
    S.free = 1.1;
  } else {
    S.free = Math.max(0, (S.free || 0) - dt);
    if (S.free > 0 || S.lane == null) S.lane = LANES.ours.reduce((a, b) => (Math.abs(b - S.lat) < Math.abs(a - S.lat) ? b : a));
    overtake(dt);
    const lane = S.lane;
    vl = S.free ? 0 : clamp((lane - S.lat) * 0.9, -1.4, 1.4) * clamp(S.v / 8, 0, 1);
  }
  const c = D.path.curve(S.s),
    al = c * S.v * S.v;
  S.vl += (vl - S.vl) * (1 - Math.exp(-dt * 5));
  S.lat += S.vl * dt;
  const lo = -HALF + 1.05,
    hi = -1.2;
  if (S.lat < lo || S.lat > hi) {
    S.lat = clamp(S.lat, lo, hi);
    if (Math.abs(S.vl) > 1.2) rig.shake = 0.05;
    S.vl = 0;
  }
  S.steer = lerp(S.steer, clamp(inp * 0.7 + S.vl * 0.1 + c * 34, -1, 1), 1 - Math.exp(-dt * 6));
  S.sig = Math.abs(S.sig || 0) > dt ? S.sig - Math.sign(S.sig) * dt : 0;
  S.ind = inp ? Math.min(3, (S.ind > 0 === inp > 0 ? Math.abs(S.ind) : 0) + dt) * inp : S.ind * Math.exp(-dt * 1.5);
  S.s += S.v * dt;
  let g = 1;
  while (g < 5 && S.v > GEARS[g] * (S.load > 0.7 ? 1 : 0.82)) g++;
  if (g !== S.gear) {
    S.gear = g;
    S.shift = 0.16;
  }
  S.shift = Math.max(0, (S.shift || 0) - dt);
  const rp = S.run ? 950 + ((S.v - (g > 1 ? GEARS[g - 1] * 0.25 : 0)) / GEARS[g]) * 5600 + S.load * 350 : 0;
  S.rpm += (clamp(S.shift ? rp * 0.8 : rp, S.run ? 900 : 0, 7400) - S.rpm) * (1 - Math.exp(-dt * 9));
  const ax = (S.v - v0) / Math.max(dt, 0.001);
  S.pitch += (clamp(ax * 0.0042, -0.035, 0.024) - S.pitch) * (1 - Math.exp(-dt * 5));
  S.roll += (clamp((al + S.vl * 0.9) * 0.007, -0.045, 0.045) - S.roll) * (1 - Math.exp(-dt * 4));
  if (S.s >= D.path.len - SWAP) {
    const ds = D.path.len - 2 * SWAP;
    S.s -= ds;
    for (const t of traffic) t.s -= ds;
    enter((S.di + 1) % 3);
    for (const t of traffic)
      if (t.on && (t.s < 2 || t.s > D.path.len)) {
        t.on = false;
        t.o.group.visible = false;
      } else if (t.on) poseTraffic(t, 0);
    rig.snap = true;
  }
  const L = D.path.len;
  S.tun = Math.max(1 - clamp((S.s - TUN + 24) / 30, 0, 1), clamp((S.s - (L - TUN) + 6) / 30, 0, 1));
}
function poseHero(dt) {
  const p = D.path.at(S.s),
    g = hero.group,
    bump = calm || S.camp ? 0 : Math.sin(S.s * 1.7) * Math.sin(S.s * 0.43) * 0.006 * Math.min(1, S.v / 12);
  g.position.set(p.x + Math.cos(p.a) * S.lat, p.y + bump + (D.path.tilt ? D.path.tilt(S.s) * S.lat : 0), p.z + Math.sin(p.a) * S.lat);
  const hung = S.camp ? hang(S.air) : 0; // the wheels hang down before they leave the road (js/sway.js)
  const yaw = S.camp ? S.yaw : Math.atan2(S.vl, Math.max(S.v, 3)) * 1.25;
  g.rotation.order = 'YXZ';
  g.rotation.set(0, -p.a - yaw, 0);
  lean(g, D.path, S.s, S.lat, yaw);
  if (S.camp && S.kerb) g.position.y += S.kerb; // up on the pavement, in a hiding place (js/hideouts-world.js)
  if (S.camp && (S.air || S.nose)) {
    // on the ramp of a raised bridge, or past the end of it (js/leap.js)
    g.position.y += S.air - hung;
    g.rotateX(S.nose);
  }
  if (hero.shade) {
    hero.shade.position.y = -(S.under || 0);
    hero.shade.visible = !(S.under > 9);
  }
  U.uTilt.value = D.path.slope(S.s) * Math.cos(yaw);
  g.userData.roll = S.roll;
  g.userData.pitch = S.pitch;
  hero.update({
    dt,
    t: S.t,
    speed: S.v,
    kmh: S.v * 3.6,
    rpm: S.rpm,
    steer: S.steer,
    brake: S.brake,
    indicator: S.sig ? Math.sign(S.sig) : Math.abs(S.ind) > 0.25 ? Math.sign(S.ind) : 0,
    lights:
      (S.run || S.show) &&
      !camp?.workshop.on &&
      !camp?.depot.on &&
      !camp?.den?.on &&
      !camp?.live.on &&
      !camp?.luck?.on &&
      !(S.camp && !camp.blackout.lamps), // off in the shop, so pop-up lamps are down
    rain: S.rain,
    pitch: S.pitch,
    roll: S.roll,
    heave: S.camp ? S.heave + hung : 0,
    beam: S.camp ? S.pitch : 0,
    camp: S.camp,
    cam: rig.id,
    clock: `${Math.floor(S.clock / 60) % 5}:${String(Math.floor(S.clock) % 60).padStart(2, '0')}`,
    freq: S.camp ? radio.now().freq : Music.TRACKS[P.track].freq,
  });
  if (unit) {
    const { pose } = unit;
    pose.dt = dt;
    pose.t = S.t;
    pose.speed = S.v;
    pose.brake = S.brake;
    pose.siren = (camp.job?.bar || 0) * (S.run ? 1 : 0);
    pose.pitch = S.pitch;
    pose.roll = S.roll;
    pose.heave = S.heave + hung;
    unit.o.update(pose);
  }
  if (S.camp) camp.replay.pose(g); // records, or poses from the film
  g.updateMatrixWorld(true);
  if (S.camp) {
    camp.dents.frame(dt);
    camp.sway.frame(dt);
    camp.feel.frame(dt); // hot brakes, js/real-ui.js
  } else if (camp) {
    camp.dents.clear();
    camp.sway.clear();
    camp.feel.clear();
  }
  const lampZ = Math.max(-2.3, hero.specs?.head?.[0][2] ?? -2.3),
    nose = S.camp ? S.pitch : 0; // the beams go up and down with it
  U.uHead.value.set(0, 0.62 - (S.camp ? nose * lampZ - S.heave : 0), lampZ).applyMatrix4(g.matrixWorld);
  U.uHeadDir.value.set(0, -0.035 + nose, -1).transformDirection(g.matrixWorld);
  const h = !(S.run || S.show) || (S.camp && !camp.blackout.lamps) ? 0 : S.flash > 0 && ((S.flash * 8) | 0) % 2 ? 9 : 2.6; // two quick flashes of high beam
  const eye = S.camp ? h * (1 + 2.6 * camp.blackout.dark) * (S.run && camp.harm.dark ? 0.3 : 1) : h; // without street lamps the eye opens up
  U.uHeadCol.value.set(eye, eye * 0.86, eye * 0.62);
}

// ---------- frame ----------
/** How much of the mirror in the road to show: it is level, so on the pass only the start of the tunnel at its foot has one,
 *  in the parking garage the first metres off the street, and on a slip road what is level with the others */
const mirrored = () =>
  S.di === GARAGE
    ? 1 - clamp((S.s - 9) / 14, 0, 1)
    : ROAD[S.road]?.far?.spur
      ? 0
      : ROAD[S.road]?.ramp
        ? 1 - clamp(Math.abs(D.path.y(S.s)) / 0.5, 0, 1)
        : D.mirror
          ? D.mirror(S.s)
          : S.di === DOWN
            ? clamp(1 + D.path.y(S.s) / 0.8, 0, 1) // the road's own shader takes it away where it climbs
            : D.path.hs
              ? 1 - clamp((S.s - 158) / 24, 0, 1)
              : 1;
const tmpV = new THREE.Vector3(),
  info = {},
  roads = [];
/** The materials that show the mirror in the road */
const surfaces = () => {
  if (S.di < DOWN || S.di === PASS || S.di === HALL || isFar(S.di) || !world[GARAGE]) return D.rms || [D.rm];
  roads.length = 0;
  for (const w of [world[DOWN], world[GARAGE]]) for (const m of w.rms) roads.push(m);
  return roads;
};
function frame(dt, full) {
  U.uTime.value = S.t;
  U.uTun.value = S.tun;
  U.uRain.value = S.rain;
  conduct();
  U.uBeat.value = (P.beat || 0) * (S.camp ? camp.groove.leader.breath : 1);
  U.uPx.value = pipe.look !== 'sharp' ? 2.2 : 1;
  poseHero(dt);
  rig.cam.aspect = pipe.W / pipe.H;
  const cam = rig.update({
    path: D.path,
    s: S.s,
    lat: S.lat,
    v: S.v,
    dt,
    t: S.t,
    hero,
    road: S.road,
    bar: P.on && P.step ? P.step / 16 : undefined,
    wide: D.def.kind === 'street' ? 11.4 : D.def.kind === 'express' ? 8.2 : 13,
    frozen: S.photo,
    yaw: S.camp ? S.yaw + S.beta * 0.6 : 0,
    fast: S.camp,
    up: (S.camp && S.air) || 0,
    nos: (S.camp && S.nos) || 0,
    calm,
    film: S.camp && !S.photo ? camp.replay.film || camp.takedown.film || camp.jump.film : null,
    big: S.camp ? camp.jump.big : 0,
    tall: S.camp ? camp.jump.tall || hero.tall || 0 : 0,
    door: S.camp && camp.door.open,
  });
  tendTower();
  places.tend(dt);
  indoors()?.aim(cam, dt, stage.clientWidth, stage.clientHeight);
  pickLights();
  if (S.camp) camp.finds.frame(cam); // the barn find scene has its own camera and lamps
  if (S.camp) camp.stash.frame();
  camp?.nights.frame(cam);
  if (S.camp) camp.seasons.frame(cam, falling, pipe.level);
  else noSeason(falling);
  if (S.camp) (typhoonLook ||= createStorm({ scene, camp, rain, traffic: () => traffic })).frame(dt, cam, pipe.level);
  else typhoonLook?.off();
  camp?.ending.frame(cam);
  for (const t of traffic)
    if (t.on) {
      const g = t.o.group;
      g.updateMatrixWorld();
      const p = g.worldToLocal(tmpV.copy(cam.position));
      g.visible = Math.abs(p.x) > 1.6 || Math.abs(p.z) > t.len / 2 + 0.5 || p.y > 3.6;
    } // never look out from inside another car
  const inside = rig.id === 'cockpit' && !camp?.takedown.film;
  hero.group.traverse(o => {
    if (o.userData.hideInside) o.visible = !inside;
  });
  if (unit) {
    unit.own.visible = ['cockpit', 'hood', 'bumper'].includes(rig.id);
    unit.o.group.visible = !unit.own.visible;
  }
  rain.visible = S.rain > 0.02;
  camp?.fuel.shelter(SHED, cam);
  spray.visible = (rain.visible && !rig.inside()) || (rain.visible && rig.id === 'wheel');
  spray.material.uniforms.uSpeed.value = S.v;
  if (S.camp) splash.begin(dt, camp, SPRAY[pipe.level] ?? 1);
  if (S.camp) camp.club.frame(dt, !menu.isOpen && camp.mode !== 'show');
  if (S.camp && camp.mode !== 'show') camp.replay.on ? camp.replay.fx(dt) : fxCar(dt);
  if (S.camp)
    camp.chain.frame(dt, hero.group.matrixWorld, !menu.isOpen && !camp.replay.on && (camp.mode === 'roam' || camp.mode === 'run'));
  if (S.camp) splash.frame(dt, rig, hero);
  fx.update(dt, cam, S.t);
  rain.material.uniforms.uVel.value.copy(V3(0, 0, -S.v).transformDirection(hero.group.matrixWorld)).multiplyScalar(S.photo ? 0 : S.v);
  info.s = S.s;
  info.lat = S.lat;
  info.rain = S.rain;
  info.beat = P.beat || 0;
  info.cam = cam;
  // under the floors of the parking garage the houses next door hide what is far off; the higher up, the less
  info.far = S.di === GARAGE ? clamp(340 + (cam.position.y - 9) * 17, 340, 640) : 640;
  D.live.update?.(dt, S.t, info);
  if (S.di === GARAGE) world[DOWN].live.update(dt, S.t, info);
  const back =
    inside && hero.mirror
      ? {
          mesh: hero.mirror,
          setup: m => {
            m.position.copy(V3(0, 1.12, 2.0).applyMatrix4(hero.group.matrixWorld));
            // it goes with the cabin, gently
            m.lookAt(V3(0, S.camp ? 0.95 - 13 * S.pitch : 0.95, 30).applyMatrix4(hero.group.matrixWorld));
            if (S.camp) m.rotateZ(-0.45 * S.roll);
          },
        }
      : null;
  if (hero.mirror?.material.uniforms) hero.mirror.material.uniforms.uTex.value = pipe.mirrorRT.texture;
  hero.campaign?.(S.camp);
  for (const t of types) t.campaign(S.camp);
  (cockpit ||= createCockpit(setLayer)).update(hero, S.camp ? gauges?.one : null);
  (cabtop ||= createCabLaptop(setLayer)).update(hero, S.camp && inside && hasLaptop() ? menu.laptop : null);
  if (hero.pane) {
    const u = hero.pane.material.uniforms;
    u.uBack.value = pipe.mirrorRT.texture;
    u.uBackM.value = pipe.backM;
    u.uLive.value = back ? 1 : 0;
  }
  pipe.render(scene, cam, {
    roads: indoors()?.roads || surfaces(),
    probeAt: V3(0, 1.3, 0).applyMatrix4(hero.group.matrixWorld),
    fade: S.fade,
    flare: S.camp ? 1.9 : 0.55,
    rush: S.camp && !S.photo ? S.rush * (['cockpit', 'wheel'].includes(rig.id) ? 0.3 : 1) : 0,
    wetLens: rig.id === 'hood' || rig.id === 'bumper' ? Math.max(S.rain * (1 - S.tun), S.camp ? splash.lens : 0) : 0,
    expo: 1,
    back,
    full,
    campaign: S.camp,
    club: S.camp ? camp.club.look : null, // house mode
    mirror: mirrored(),
    own: hero.group,
  });
}

// ---------- input and HUD ----------
const vol = () => P.volume($('vol').value / 100);
function start() {
  if (S.run || !document.body.classList.contains('ready')) return;
  S.run = true;
  S.cruise = calm ? 12 : 20;
  document.body.classList.add('driving');
  vol();
  P.hush(false); // the start screen may have had the player's own music on
  P.start();
}
const toast = s => {
  const e = $('toast');
  e.textContent = s;
  e.classList.remove('on');
  void e.offsetWidth;
  e.classList.add('on');
};
const setCam = i => {
  if (S.camp && camp.jump.lent) i = camp.jump.cam(i); // only the ones that work in another's car
  rig.set(i);
  $('camname').textContent = CAMS[rig.i].name;
  document.querySelectorAll('#cams button').forEach((b, k) => b.setAttribute('aria-pressed', k === rig.i));
  toast(CAMS[rig.i].name);
  save();
};
const doRain = () => {
    if (S.camp && camp.ev) return;
    S.wantRain = !S.wantRain;
    save();
  },
  doPaint = () => {
    if (S.camp) return;
    S.paint = (S.paint + 1) % hero.paints.length;
    hero.setPaint(S.paint);
    toast(hero.paints[S.paint].name);
    save();
  },
  doLook = () => {
    const k = Object.keys(LOOKS);
    S.look = pipe.look = k[(k.indexOf(S.look) + 1) % 3];
    quality.restart(0);
    setLevel();
    toast(LOOKS[S.look] + ' look');
    save();
  };
const tune = d => {
    if (S.camp && !P.on) play(); // first: a tune put on while the music is off stays silent
    if (S.camp || CASUAL_RADIO) radio.station(d);
    else P.tune(((P.track < CASUAL_TUNES ? P.track : 0) + d + CASUAL_TUNES) % CASUAL_TUNES);
    if (!P.on) {
      vol();
      P.start();
    }
  },
  play = () => (P.on ? P.stop() : (vol(), S.camp && radio.state.own ? radio.own(false) : P.start()));
const photo = on => {
  S.photo = on;
  document.body.classList.toggle('photo', on);
  if (on) {
    S.camWas = rig.i;
    if (rig.inside() || rig.id === 'cine') {
      rig.set(9);
      rig.drag.x = 0.2;
    }
    toast('Photo mode: drag to look, scroll to zoom');
  } else if (S.camWas !== rig.i) setCam(S.camWas);
};
const bare = on => {
  document.body.classList.toggle('bare', on);
  if (on) document.documentElement.requestFullscreen?.().catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen();
};
let hop = null;
const fade = fn => {
    if (hop) {
      fn();
      return;
    }
    hop = { t: 0, fn };
  },
  go = i => {
    if (hop || S.camp) return;
    start();
    fade(() => {
      enter(i);
      S.s = TUN - 40;
      S.blocked = 0;
      traffic.forEach(t => {
        t.on = false;
        t.o.group.visible = false;
      });
      traffic.slice(0, 8).forEach(t => place(t, true));
      rig.snap = true;
      S.v = Math.max(S.v, 17);
      S.cruise = Math.max(S.cruise, 17);
    });
  };

// ---------- campaign ----------
let camp, menu;
const fxs = {},
  saves = createSaves(),
  corner = createCorner(stage, saves, save);
let title, account, request, lessons, gauges, guide, cockpit, cabtop;
/** Is the onboard computer (js/laptop.js) in this car? Not in a borrowed one */
const hasLaptop = () => look.pc !== 'off' && !(camp.jump.on || camp.tdrive.on || camp.school.on),
  /** and can it be seen? A phone held upright has it outside the picture */
  seesLaptop = () => rig.id === 'cockpit' && hasLaptop() && !!hero.cabin && stage.clientWidth > stage.clientHeight * 1.25;
function fxCar(dt) {
  const b = camp.body,
    i = camp.inp;
  Object.assign(fxs, {
    m: hero.group.matrixWorld,
    specs: hero.specs,
    speed: b.speed,
    slip: b.slip,
    lock: b.lock,
    throttle: i.gas,
    brake: S.brake,
    nitro: b.burning,
    roar: 1.7, // your own flames are bigger than the others'
    up: S.air || 0,
    shift: b.shifted > 0,
    rain: S.rain,
    tun: S.tun,
    unlit: !camp.blackout.lamps,
    player: true,
    tint: camp.slideboost.tint, // the step a slide has stored, js/slideboost.js
    trail: camp.club.trail.k > (camp.chain?.trail.k || 0) ? camp.club.trail : camp.chain?.trail, // the colour of the skill chain, js/chain-ui.js
    rave: camp.club.trip, // house mode: nitro burns in all colours
    four: camp.feel.four, // each wheel by itself, with real handling
    embers: camp.feel.hot,
  });
  fx.car('me', fxs, dt);
}
function makeCampaign(saved) {
  saved ||= saves.local;
  camp = new Campaign(
    {
      S,
      U,
      rig,
      seat: () => setCam(CAMS.findIndex(c => c.id === 'cockpit')),
      held,
      thumbs,
      traffic,
      P,
      fx,
      scene,
      defs: DEFS,
      enter,
      district: () => D,
      photo: on => photo(on),
      roll,
      lampsNear,
      lighten,
      pickLights,
      poseTraffic,
      tracks: Music.TRACKS,
      setRoad,
      get forks() {
        return forks;
      },
      worlds: () => world,
      places,
      useCar,
      lend: lendHero,
      squadHero,
      buildCar,
      squad: () => types.squad(),
      renderer: () => pipe.r,
      haulers: () => types.night(),
      setLayer,
      hero: () => hero,
      badge: () => unit?.o, // the police car worn over it
      /** A screen of the menu, with the keys let go */
      screen: (name, arg) => {
        for (const k in held) held[k] = false;
        menu.open(name, arg);
      },
      busy: () => menu.isOpen || !!hop || S.photo || lessons?.running >= 0,
      /** One of the black cars, 'margrave' or 'regent' (blackcars.js) */
      black: id => {
        const o = types.black()[id]();
        setLayer(o.group, 1);
        scene.add(o.group);
        return o;
      },
      shutdown: createShutdown(scene),
      rain: on => {
        S.wantRain = on;
      },
      toast,
      dev: DEV,
      calm,
      newcomer: () => !!lessons?.due,
      lesson: () => lessons?.running >= 0,
      save: () => {
        if (camp.career.state.current) saves.put(camp.career.state);
      },
      pop: (t, k) => menu.pop(t, k),
      flush: () => saves.flush(),
      slipCard: id => menu.slipCard(id),
      lesson: () => lessons?.running >= 0,
      towed: o => {
        for (const k in held) held[k] = false;
        const p = o.shop;
        fade(() => {
          camp.towing = false;
          camp.stop = p;
          camp.put(p.di, p.s, p.far ? -2.1 : -5.4, 0, p.road);
          camp.unstow(camp.career.state.current);
          showroom('garage');
          menu.open('towed', o);
        });
      },
      pulled: o => {
        for (const k in held) held[k] = false;
        menu.open('pulled', o);
      },
      shop,
      fade,
      held,
      stage,
      sfx: n => P.sfx?.(n),
      state: o => {
        o.menu = menu.isOpen;
        o.photo = S.photo;
        o.fade = S.fade > 0;
        o.lesson = lessons.running >= 0;
        return o;
      },
      /** Out of the dealer's for a test drive (js/testdrive.js). Where to start: outside, where the cars stand */
      driveOut: stop => {
        menu.close();
        leaveShow();
        raceMusic(false);
        return stop?.kind === 'dealer' && stop.road ? { di: stop.di, road: stop.road, s: stop.s, lat: -5.4 } : SHOW.dealer;
      },
      /** And back to the screen, on the car just driven, with what the salesman says */
      driveBack: (id, said, after) => {
        showroom('dealer');
        after();
        menu.driven(id, said);
      },
      meet: () =>
        fade(() => {
          camp.meet.enter();
          for (const k in held) held[k] = false;
          if (camp.camWas == null) camp.camWas = rig.i;
          rig.set(CAMS.findIndex(c => c.id === 'orbit'));
          raceMusic(false, null, true);
          menu.open('meet');
        }),
      card: id => {
        for (const k in held) held[k] = false;
        menu.event(id);
      },
      /** A night's record goes on, from its start; null: back to the player's own */
      goal: () => menu.gps.following && menu.gps.target, // where the guidance leads, for js/flow.js
      touch: () => matchMedia('(hover: none)').matches,
      gigTune,
      floorTune: title => (P.on || !title) && gigTune(title), // the skill floor: silence stays silence
      gigDone: () => {
        for (const k in held) held[k] = false;
        menu.open('clubresult');
      },
      showResults: (ev, r) => {
        P.sfx?.('unlock', r.unlocked?.length ? 1 : 0);
        menu.results(ev, r);
      },
    },
    saved,
  );
  camp.splash = splash; // the water that wheels throw (js/splash.js)
  camp.resume = then => resume(then);
  const resume = then => {
    menu.close();
    if (camp.mode === 'show' || camp.mode === 'done')
      fade(() => {
        const r = camp.ret;
        camp.ret = null;
        leaveShow();
        if (r) camp.put(r.di, r.s, r.lat, 0, r.road);
        if (r?.psi) camp.body.psi = r.psi; // out of a downtown shop, facing the way you came in
        if (camp.career.state.current) camp.fit();
        camp.roam();
        if (!r) {
          camp.put(SHOPS[0].di, SHOPS[0].s + 30, -5.4, 0, SHOPS[0].road);
          hint();
        }
        then?.();
      });
    raceMusic(!!camp.ev, camp.ev?.id);
  };
  camp.police.gentle = calm;
  camp.police.on = S.police0 !== false;
  camp.chain = createChainShow({ camp, scene, stage, sfx: (n, v) => P.sfx?.(n, v) }); // the skill chain on the road
  menu = createMenu($('menus'), {
    career: camp.career,
    lists: { CARS, PAINTS, WHEELS, WINGS, GLOWS },
    sound: n => P.sfx?.(n),
    actions: {
      patch: () => camp.patch(), // a finger on the repair kit
      covered: () => radioUI.isOpen, // the radio panel counts as a menu
      school: () => camp.school,
      house: () => camp.house,
      club: () => camp.club,
      gig: () => camp.gig,
      clubNight,
      floorGo,
      listening: () => (P.on && !radio.over ? radio.now().station.id : null),
      hifi: () => ({ bins: P.on ? ui.b : null, clock: $('clock').textContent.replace('AM ', '') }), // for the stereo's window in the pause menu
      clubTune,
      blind: () => camp.house.blind,
      jumped: () => camp.jump.on,
      listen: () => camp.legend.call(),
      written: () => camp.written(),
      testing: () => camp.tdrive.on,
      testQuit: () => camp.tdrive.finish(),
      testWhy: () => camp.tdrive.why(),
      testDrive: id => !camp.tdrive.why() && fade(() => camp.tdrive.start(id)),
      jumpQuit: () => camp.jump.quit(),
      radio: () => openRadio(true),
      where: () => ({ di: S.di, s: S.s, road: S.road }),
      storm: () => (camp.storm.mapped ? camp.storm.mark() : null), // the typhoon on the map
      replay: () => camp.replay,
      racing: () => (camp.mode === 'run' && !camp.ev.slip && !camp.ev.mail && !camp.ev.rise && !camp.ev.cup ? camp.ev.id : null),
      rematchOn: () => (camp.mail.on && camp.mode !== 'done' ? camp.ev.rivals[0] : null),
      rematchBusy: () => (camp.slips.on ? 'Finish the pink slip race first' : camp.battle.on ? 'Finish the battle first' : null),
      rematch: id =>
        !camp.slips.on &&
        !chased() &&
        fade(() => {
          menu.close();
          leaveShow();
          raceMusic(true, 'rematch-duel');
          if (!camp.mail.start(id)) camp.roam();
        }),
      camp: () => camp,
      riseOn: () => (camp.rise.on && camp.mode !== 'done' ? camp.ev : null),
      riseBusy: () =>
        camp.slips.on
          ? 'Finish the pink slip race first'
          : camp.battle.on
            ? 'Finish the battle first'
            : camp.mode === 'run' && !camp.rise.on
              ? 'Finish the event first'
              : chased()
                ? 'Lose the police first'
                : null,
      riseStart: ev =>
        !camp.slips.on &&
        !camp.battle.on &&
        !chased() &&
        fade(() => {
          menu.close();
          leaveShow();
          raceMusic(true, 'rematch-duel');
          camp.start(ev);
        }),
      saveNow: () => camp.save(),
      busy,
      takeSave: o => loadSave(o), // a copy kept by js/again-ui.js
      cupOn: () => (camp.cup.on ? { live: camp.cup.live } : null),
      cupHarm: () => camp.damageMode === 'full', // does damage stay on the car of a cup?
      cupBusy: () => (camp.slips.on ? 'Finish the pink slip race first' : camp.battle.on ? 'Finish the battle first' : null),
      cupRound: () =>
        !camp.slips.on &&
        !camp.battle.on &&
        !chased() &&
        fade(() => {
          menu.close();
          leaveShow();
          if (camp.cup.start()) raceMusic(true, camp.ev.id);
          else camp.roam();
        }),
      slipRace: () => (camp.slips.on ? { live: camp.slips.live } : null),
      startSlip: (rival, car) =>
        fade(() => {
          menu.close();
          leaveShow();
          raceMusic(true, 'slip');
          if (!camp.slips.start(rival, car)) camp.roam();
        }),
      battling: () => camp.battle.on,
      shop: kind => shop(kind),
      chased: () => camp.mode === 'roam' && camp.police.busy,
      driftLog: () => camp.log,
      meet: () => camp.meet,
      drag: () => rig.drag,
      mapState: () => camp.mapState(),
      night: () => camp.nights.badge(),
      quit: () => {
        const out = () => {
          camp.ret = null;
          camp.roam();
          raceMusic(false);
        };
        if (camp.nights.night === 'clear') out();
        else fade(out); // the night comes back unseen
      },
      focus: (what, level) => camp.workshop.focus(what, level),
      /** The police garage (js/depot.js): gone into the first time its screen is drawn, then told what to show */
      depot: o => {
        if (menu.screen !== 'force') return;
        if (camp.mode !== 'show' || camp.showing !== 'police') showroom('police');
        camp.depot.show(o);
      },
      depotPhoto: key => camp.depot.photo(key),
      /** The fan club's live house (js/fanhouse.js): as the police garage, from the road only */
      house: o => {
        if (menu.screen !== 'fans' || (camp.mode !== 'roam' && camp.mode !== 'show')) return;
        if (camp.mode !== 'show' || camp.showing !== 'club') showroom('club');
        camp.live.show(o);
      },
      /** Fukubiki Hall (js/luck-ui.js), the same way */
      luck: o => {
        if (menu.screen !== 'luck') return;
        if (camp.mode !== 'show' || camp.showing !== 'luck') showroom('luck');
        camp.luck.look(o.view);
      },
      hall: () => camp.luck,
      /** Your own garage (js/home/den.js), the same way. car: one to stand in the player's place */
      den: ({ car, ...o }) => {
        if (menu.screen !== 'home') return;
        if (camp.mode !== 'show' || camp.showing !== 'home') showroom('home');
        if (car && (car !== hero.id || !camp.den.dressed)) {
          camp.unstow(car);
          useCar(car, camp.career.state.cars[car].look || {}, camp.career.worn(car));
          camp.den.dressed = true;
        }
        camp.den.show(o);
      },
      paintKit: () => ({ THREE, hero: () => hero, camera: rig.cam, canvas: $('view') }),
      preview: (id, look, parts) => {
        if (camp.mode !== 'show') {
          if (
            !['garage', 'dealer', 'tune', 'look', 'gauges', 'gps', 'setup', 'mods', 'livery', 'legends', 'dyno', 'mechanic'].includes(
              menu.screen,
            )
          )
            return;
          if (menu.screen === 'setup' && (camp.mode !== 'roam' || camp.battle.on)) return; // a setup may be changed in the middle of a race
          showroom(menu.screen);
        } else if (menu.screen === 'dealer' ? camp.showing !== 'dealer' : camp.showing !== 'garage') showroom(menu.screen);
        camp.unstow(id); // each car with its own dents, and without what has just been repaired
        useCar(id, look || camp.career.state.cars[id]?.look || {}, camp.career.worn(id, parts || camp.career.state.cars[id]?.parts));
      },
      previewEnd: () => {
        if (camp.career.state.current) camp.fit();
      },
      startEvent: id =>
        !camp.slips.on &&
        !chased() &&
        fade(() => {
          menu.close();
          leaveShow();
          raceMusic(true, id);
          camp.start(id);
        }),
      travel: id =>
        !camp.slips.on &&
        !chased() &&
        fade(() => {
          const e = camp.spotOf(id);
          camp.ret = null; // the place left for a shop is not where to go back to any more
          camp.wanted = id;
          menu.close();
          leaveShow();
          camp.roam();
          if (e.stars && e.s0 != null)
            camp.zones.travel(e); // a speed or drift zone
          else camp.put(e.di, e.s - 34, -5.4, 0, e.road);
          if (camp.career.state.current) camp.fit();
        }),
      resume,
      openMap: () => openMap(),
      // the ending, from the results of the finale or from the menu
      canEnding: () => camp.ending.can(),
      offeredEnding: () => camp.ending.offered(),
      ending: () => {
        const play = () => {
          raceMusic(false); // the finale's tune is over
          camp.ending.play();
        };
        if (camp.mode !== 'roam') return resume(play);
        menu.close();
        fade(play);
      },
      toTitle: () => fade(() => toTitle()),
      casual: () => fade(casual),
      account: () => account.open(),
      request: () => request.open(),
      save: () => camp.save(), // the stamp book: something shown or paid, and no car to fit again
      changed: () => {
        camp.save();
        if (camp.career.state.current && camp.mode !== 'show') camp.fit();
      },
    },
  });
}
function settings() {
  // inside the campaign menu
  const el = menu.settingsSlot,
    mk = (tag, o, ...c) => {
      const e = Object.assign(document.createElement(tag), o);
      e.append(...c);
      return e;
    },
    // how hard it is and what that pays, gears, slide boost and police with it: js/rules-ui.js
    house = mk('button', {
      type: 'button',
      className: 'cm-btn cm-primary',
      onclick: () => {
        rulesOpen();
        menu.go('rules');
      },
    }),
    club = mk('button', { type: 'button', className: 'cm-btn', onclick: () => menu.go('club') }),
    wipe = mk('button', { type: 'button', className: 'cm-btn', textContent: 'Start the campaign over' }),
    band = mk('button', { type: 'button', className: 'cm-btn' }),
    dare = mk('button', { type: 'button', className: 'cm-btn' }),
    shot = mk('button', { type: 'button', className: 'cm-btn' }),
    seen = mk('button', { type: 'button', className: 'cm-btn' }),
    scan = mk('button', { type: 'button', className: 'cm-btn' });
  const sayHouse = () => (house.textContent = `House rules: pay rate ${camp.house.rate(RACE)}%`);
  house.dataset.k = 'rules';
  sayHouse();
  const sayClub = () => {
    const c = camp.club.now;
    club.textContent = 'House mode: ' + (!c.open ? `${camp.club.medals} of ${CLUB_NEED} medals` : c.on ? 'on' : 'off');
  };
  club.dataset.k = 'club';
  sayClub();
  addEventListener('club-changed', sayClub);
  addEventListener('rules-changed', () => {
    sayHouse();
    save(); // the police switch is kept with these settings
  });
  const say = () => {
    const td = camp.takedown;
    scan.textContent = camp.chase.radio ? 'Police radio: on' : 'Police radio: off';
    dare.textContent = camp.dares.on ? 'Dares: on' : 'Dares: off';
    seen.textContent = camp.career.state.legend?.show ? 'Show sounds: on' : 'Show sounds: off';
    shot.textContent = 'Takedown slow shot: ' + (td.calm ? 'off, reduced motion' : td.shots ? 'on' : 'off');
    band.textContent = radio.state.follow ? 'Music follows your driving: on' : 'Music follows your driving: off';
  };
  say();
  band.onclick = () => {
    radio.set('follow', !radio.state.follow);
    say();
  };
  dare.onclick = () => {
    camp.dares.set(!camp.dares.on);
    say();
  };
  shot.onclick = () => {
    camp.takedown.set(!camp.takedown.shots);
    say();
  };
  seen.onclick = () => {
    const l = (camp.career.state.legend ||= {});
    l.asked = 1;
    if (l.show) delete l.show;
    else l.show = 1;
    save();
    say();
  };
  scan.onclick = () => {
    camp.chase.set(!camp.chase.radio);
    say();
  };
  let sure = 0;
  wipe.onclick = () => {
    if (!sure) {
      sure = 1;
      wipe.textContent = 'Erase cars, money and medals? Press again';
      setTimeout(() => {
        sure = 0;
        wipe.textContent = 'Start the campaign over';
      }, 4000);
      return;
    }
    sure = 0;
    camp.career.replace();
    camp.harmed = null; // another save, another car's damage
    clearGhosts();
    saves.put(camp.career.state);
    menu.gps.clear();
    wipe.textContent = 'Start the campaign over';
    fade(toTitle);
  };
  const dl = mk('dl', { className: 'cm-facts' });
  const facts = () => {
    const k = keys.nameOf;
    const drive = keys.isStandard('gas', 'brake', 'left', 'right')
      ? 'Arrow keys or WASD'
      : `Left ${keys.namesOf('left')}, right ${keys.namesOf('right')}, gas ${keys.namesOf('gas')}, brake ${keys.namesOf('brake')}`;
    dl.replaceChildren(
      ...[
        ['Steer, gas, brake', drive],
        ['Slide', k('hand')],
        ['Nitro', `${k('nos')}, once fitted`],
        ['Start an event, enter a shop', k('go')],
        ['Put the car back on the road', k('recover')],
        ['Camera, look behind', `${k('cam')}, ${k('rear')}`],
        ['Full map, minimap size', `${k('map')}, ${k('mini')}`],
        ['Radio, camera and view', k('panel')],
        ['Manual gears on or off', k('manual')],
        ['FPS counter', k('fps')],
        ['Flash the lights', k('flash')],
        ['Lights on or off', k('lamps')],
        ['Use a tool, hold to change', k('tool')],
        ['Call your crew, hold to change', k('crew')],
        ['Repair kit', k('kit')],
        ['Onboard computer', k('pc')],
        [
          'Gamepad',
          'Triggers, left stick, A slide, B nitro, Y flash, D-pad up tool, left flow state, down lights, right repair kit, right stick pressed crew',
        ],
      ].map(([a, c]) => mk('div', {}, mk('dt', { textContent: a }), mk('dd', { textContent: c }))),
    );
  };
  facts();
  const harms = mk('button', { type: 'button', className: 'cm-btn', textContent: 'Damage display', onclick: () => menu.go('damage') });
  harms.dataset.k = 'damage';
  const looks = mk('button', { type: 'button', className: 'cm-btn', textContent: 'Menu look', onclick: () => menu.go('uilook') });
  looks.dataset.k = 'uilook';
  // a phone has no keys to change
  const keyb = mk('button', { type: 'button', className: 'cm-btn', textContent: 'Keys', onclick: () => menu.go('keys') });
  keyb.dataset.k = 'keys';
  keyb.hidden = matchMedia('(hover: none)').matches;
  addEventListener('keys-changed', () => {
    facts();
    say();
  });
  const acc = mk('button', { type: 'button', className: 'cm-btn', textContent: 'Save account', onclick: () => account.open() }),
    fps = mk('button', { type: 'button', className: 'cm-btn' }),
    sayFps = () => (fps.textContent = corner.fps ? 'FPS counter: on' : 'FPS counter: off');
  fps.onclick = () => {
    showFps(!corner.fps);
    sayFps();
  };
  addEventListener('fps-changed', sayFps);
  sayFps();
  const how = mk('button', { type: 'button', className: 'cm-btn', textContent: 'How to play', onclick: () => lessons.open() });
  const nights = mk('button', { type: 'button', className: 'cm-btn' }),
    sayNights = () => (nights.textContent = camp.nights.off ? 'Nights: always clear' : 'Nights: changing');
  const season = mk('button', { type: 'button', className: 'cm-btn' }),
    saySeason = () => {
      const s = camp.seasons,
        now = s.now ? SEASONS[s.now].name.toLowerCase() : '';
      season.textContent =
        s.choice && s.choice !== 'date'
          ? 'Season: always ' + s.choice
          : `Season: ${s.choice ? 'by the date' : 'changing'}` + (now && `, ${now} now`);
    };
  season.onclick = () => {
    const s = camp.seasons;
    const all = [null, 'date', ...SEASON_ORDER];
    s.choice = all[(all.indexOf(s.choice) + 1) % all.length];
    camp.save();
    saySeason();
  };
  saySeason();
  nights.onclick = () => {
    camp.nights.off = !camp.nights.off;
    camp.save();
    sayNights();
  };
  sayNights();
  // a typhoon for those who do not want to wait for one
  const gale = mk('button', { type: 'button', className: 'cm-btn' }),
    sayGale = () => (gale.textContent = camp.nights.night === 'typhoon' && !camp.nights.off ? 'Typhoon: on its way' : 'Typhoon: call one');
  gale.dataset.k = 'typhoon';
  gale.onclick = () => {
    if (camp.nights.night === 'typhoon' && !camp.nights.off) camp.nights.choose('clear');
    else {
      camp.nights.off = false;
      camp.nights.choose('typhoon');
    }
    camp.save();
    sayNights();
    sayGale();
  };
  sayGale();
  const qual = mk('button', { type: 'button', className: 'cm-btn', onclick: nextQuality }),
    saver = mk('button', { type: 'button', className: 'cm-btn', onclick: flipSaver }),
    sayBoth = () => {
      qual.textContent = 'Quality: ' + quality.mode;
      saver.textContent = 'Battery saver: ' + (quality.saver ? 'on' : 'off');
    };
  addEventListener('quality-changed', sayBoth);
  sayBoth();
  const heads = mk('button', { type: 'button', className: 'cm-btn' }),
    sayHeads = () => (heads.textContent = 'Headlamp shadows: ' + (pipe.heads.on ? 'on' : 'off'));
  heads.dataset.k = 'heads';
  heads.onclick = () => {
    pipe.heads.set(!pipe.heads.on);
    sayHeads();
  };
  sayHeads();
  addEventListener('radio-closed', say); // the panel has the same switch
  el.replaceChildren(
    house,
    club,
    ...thumbs.rows(mk),
    how,
    keyb,
    looks,
    harms,
    acc,
    fps,
    qual,
    saver,
    heads,
    scan,
    nights,
    season,
    gale,
    dare,
    band,
    shot,
    seen,
    dl,
    wipe,
  );
}
/** The car stands on the street outside the shop while you choose */
const SHOW = {
  garage: { di: 0, s: 448, lat: -5.4 },
  dealer: { di: 2, s: 1985, lat: -5.4 },
  bar: { di: BAR.di, road: BAR.road, s: BAR.s, lat: -5.4 },
};
function showroom(kind) {
  const at = camp.stop?.road && camp.stop.kind === kind ? camp.stop : null, // stopped at a shop downtown
    p = at ? { di: at.di, road: at.road, s: at.s, lat: -5.4 } : SHOW[kind] || SHOW.garage;
  camp.showing = ['dealer', 'police', 'home', 'club', 'luck'].includes(kind) ? kind : 'garage';
  spareCars = 3;
  if (camp.mode === 'roam') camp.stow();
  else camp.harmed = null; // what an event did stays there
  if (camp.mode === 'roam') camp.ret = { di: S.di, road: S.road, s: S.s, lat: camp.body.lat, psi: at ? camp.body.psi : 0 };
  camp.clearRivals();
  camp.ev = null;
  camp.finish = null;
  camp.mode = 'show';
  camp.nights.sync(); // tonight's sky goes before the workshop puts up its own
  fx.clearMarkers();
  camp.workshop.leave();
  camp.depot.leave();
  camp.den.leave();
  camp.live.leave();
  camp.luck.leave();
  if (camp.showing === 'garage') camp.workshop.enter();
  else if (camp.showing === 'police') camp.depot.enter();
  else if (camp.showing === 'home') camp.den.enter();
  else if (camp.showing === 'club') camp.live.enter();
  else if (camp.showing === 'luck') camp.luck.enter();
  else {
    camp.put(p.di, p.s, p.lat, 0, p.road);
    if (at) camp.clearTraffic(60);
  }
  document.body.classList.toggle('inshop', camp.workshop.on || camp.depot.on || camp.den.on || camp.live.on || camp.luck.on);
  S.wantRain = false;
  if (camp.camWas == null) camp.camWas = rig.i;
  rig.set(CAMS.findIndex(c => c.id === 'orbit'));
  rig.drag.x = 1.5;
  rig.drag.zoom = 1.08;
  if (at && !camp.workshop.on && !camp.depot.on && !camp.den.on && !camp.live.on && !camp.luck.on)
    Object.assign(rig.drag, { x: 0.95, t: 8 }); // side on, the shop behind the car, before it turns
  rig.shift = innerWidth > 760 ? -0.38 : 0;
  rig.lift = innerWidth > 760 ? 0 : -0.56;
  if (innerWidth <= 760) rig.drag.zoom = 1.5;
  raceMusic(false, null, true);
}
const leaveShow = () => {
  spareCars = 0;
  camp.meet.leave();
  camp.workshop.leave();
  camp.depot.leave();
  camp.den.leave();
  camp.live.leave();
  camp.luck.leave();
  document.body.classList.remove('inshop');
  rig.shift = rig.lift = 0;
  if (camp.camWas != null) {
    rig.set(camp.camWas);
    camp.camWas = null;
  }
};
/** No shops, events or travel with the police behind you */
const chased = () => {
  if (camp.mode !== 'roam' || !camp.police.busy) return false;
  P.sfx?.('deny');
  menu.pop('Lose the police first', 'warn');
  return true;
};
const shop = kind =>
  fade(() => {
    showroom(kind);
    menu.open(kind);
  });
let ownTune = 0,
  ran = null; // the event whose music was put on last
/** Race and menu music over the player's own station, and that station back afterwards */
function raceMusic(race, id, lounge) {
  if ((camp.gig?.on || camp.school?.floor.on) && !race && !lounge) return; // a menu closed in the middle of a house night, or on the skill floor
  const T = Music.TRACKS,
    cur = T[P.track];
  if (!radio.over) ownTune = P.track;
  const again = race && ran === id;
  if (!lounge) ran = race ? id : null;
  if (!again && !lounge) radio.picked = false;
  else if (again && radio.picked) race = false; // the same event once more: the song chosen in it stays
  const want = lounge ? 'menu' : race ? 'race' : null;
  if (!want) {
    if (radio.over) {
      radio.over = false;
      P.tune(ownTune);
    }
    return;
  }
  if (race && !radio.state.race) return;
  if (camp.club.now.on) {
    // house mode: a house station plays on, and any other makes room for one
    if (cur.mode === 'house') return;
    const songs = race
        ? CLUB_STATIONS.filter(s => s.id !== 'deep').flatMap(s => radio.list(s.id))
        : CLUB_STATIONS.find(s => s.id === 'deep').songs,
      i = lounge ? 0 : [...(id || '')].reduce((n, c) => n + c.charCodeAt(0), 0) % songs.length;
    radio.over = true;
    return P.tune(T.findIndex(t => t.title === songs[i]));
  }
  if (cur.mode === want && !race) return;
  const L = T.map((t, i) => (t.mode === want && !t.extra ? i : -1)).filter(i => i >= 0);
  if (L.length) {
    radio.over = true;
    P.tune(L[race && /duel|boss/.test(id || '') ? L.length - 1 : 0]);
  }
}
/** House mode's music. id: a station; true: the one that was on last if it is a house station, or the first; false: back to what was on before */
let beforeClub = null;
function clubTune(id, title) {
  const { state } = radio,
    club = s => CLUB_STATIONS.some(c => c.id === s);
  if (id === true && state.own) return; // the player listens to another app
  if (id === false) {
    if (club(state.station)) radio.choose(beforeClub || 'city');
  } else if (title || id !== true || !club(state.station)) {
    if (!P.on) play(); // a tune put on while the music is off stays silent
    if (!club(state.station)) beforeClub = state.station;
    radio.choose(id === true ? 'deep' : id, title);
  }
  ownTune = P.track;
}
function gigTune(title) {
  if (!title) return raceMusic(false);
  if (radio.state.own) return; // the player listens to another app
  if (!P.on) play();
  if (!radio.over) ownTune = P.track;
  radio.over = true;
  const i = Music.TRACKS.findIndex(t => t.title === title);
  if (i >= 0) P.tune(i);
}
/** A night of the house campaign from its screen, wherever that was opened. Says why not, or '' */
function clubNight(id) {
  const why = camp.gig.why();
  if (why) return why;
  if (camp.mode === 'show' || camp.mode === 'done') camp.resume(() => camp.gig.start(id));
  else {
    camp.resume();
    camp.gig.start(id);
  }
  return '';
}
/** To the skill floor from its screen, or to another move in there. id: a move, '' for the next one */
function floorGo(id) {
  const { floor } = camp.school;
  if (floor.why()) return;
  if (camp.mode === 'show' || camp.mode === 'done') camp.resume(() => floor.begin(id));
  else {
    camp.resume();
    floor.begin(id);
  }
}
/** Let the button show its new text before the page is busy for a moment */
const painted = () =>
  new Promise(r => {
    requestAnimationFrame(() => setTimeout(r, 0));
    setTimeout(r, 120);
  });
/** Take the stored copy if it is newer than this browser's */
async function syncSave() {
  const s = await saves.best();
  if (s && s !== saves.local && !S.run) {
    camp.career.replace(s);
    camp.harmed = null;
  }
  await account?.ready(); // the repository, if the owner set one up (js/sync.js)
}
const showFps = on => {
  corner.setFps(on);
  $('fpsb').textContent = on ? 'FPS: on' : 'FPS: off';
  $('fpsb').setAttribute('aria-pressed', on);
};
// ---------- picture quality and the speed test ----------
const sayQuality = () => {
    $('qmode').textContent = quality.mode;
    $('saver').setAttribute('aria-pressed', quality.saver);
    dispatchEvent(new Event('quality-changed'));
  },
  nextQuality = () => {
    quality.set(MODES[(MODES.indexOf(quality.mode) + 1) % 3]);
    setLevel();
    sayQuality();
    toast('Quality: ' + quality.mode);
  },
  flipSaver = () => {
    quality.setSaver(!quality.saver);
    sayQuality();
    toast('Battery saver: ' + (quality.saver ? 'on, 30 frames a second' : 'off'));
  };
/** Why the speed test may not start now, or nothing */
function speedBlocked() {
  if (hop || camp.opening) return 'Wait a moment, then try again.';
  if (!S.camp) return null;
  if (camp.slips.on) return 'Finish the pink slip race first.';
  if (camp.cup.on) return 'Finish the round first.';
  if (camp.meet.on) return 'Leave the car meet first.';
  if (camp.workshop.on || camp.depot.on || camp.den.on || camp.live.on || camp.luck.on) return 'Leave the garage first.';
  if (camp.mode === 'show') return 'Leave the shop first.';
  if (camp.battle.on) return 'Finish the battle first.';
  if (camp.mode !== 'roam') return 'Finish the event first.';
  if (lessons.running >= 0) return 'Finish the lesson first.';
  return camp.idle ? null : 'Not now. Try again in free roam.';
}
const casualCar = () => {
  useCar('royale', {});
  hero.setPaint(S.paint);
};
/** The player's car as it stands in the garage, or the casual one before there is any */
function ownCar() {
  const st = camp.career.state,
    mine = st.cars[st.current];
  mine ? useCar(st.current, mine.look || {}, camp.career.worn(st.current, mine.parts)) : casualCar();
}
/** Other cars, but only new ones: for a jump to another place */
function clearRoad() {
  traffic.forEach(t => {
    t.on = false;
    t.o.group.visible = false;
  });
  traffic.slice(0, 7).forEach(t => place(t, true));
}
const speed = createSpeedTest({
  S,
  U,
  pipe,
  rig,
  scene,
  sky,
  rain,
  world,
  fx,
  quality,
  cams: CAMS,
  frame,
  enter,
  poseTraffic,
  painted,
  blocked: speedBlocked,
  traffic: () => traffic,
  hero: () => hero,
  camp: () => camp,
  buildGrid() {
    if (world[DOWN]) return;
    buildGrid();
    forks.show(null); // casual mode never shows them
  },
  /** true: the car every test is driven in. Otherwise: how to get the player's own back */
  car(test) {
    if (test) {
      useCar('royale', {});
      return hero.setPaint(0);
    }
    const st = S.camp && camp.career.state,
      mine = st && st.cars[st.current];
    return mine ? ownCar : casualCar;
  },
  /** Put the game's own controls down before the card opens */
  pause() {
    panel(false);
    if (S.photo) photo(false);
    for (const k in held) held[k] = false;
    rig.back = false;
    P.engine?.({ on: false });
    P.wreck?.(0, { on: false });
    P.wreck?.(1, { on: false });
    P.real?.({ on: false });
    P.pump?.({ on: false, hush: true });
    P.skid?.(0);
  },
});
/** Everything only the campaign drives through. say(k, words): how far it is, 0 to 1 */
async function buildCampaign(say = () => {}) {
  if (world[PASS]) return;
  // the ring's road with puddles, put together now and not at the first metre; casual mode and the start screen have none
  splash.live(true);
  for (const w of world.slice(0, 3)) if (w) warm(w);
  splash.live(S.camp);
  const steps = [
    ['Opening downtown', () => warm(buildGrid())],
    ['Climbing the pass', () => warm(buildMountain())],
  ];
  for (const [i, [words, f]] of steps.entries()) {
    say(i / 3, words);
    await tick();
    f();
  }
  say(2 / 3, 'Joining the roads');
  await tick();
  camp.fuel.prepare(); // the petrol stations: before the slip roads, which cut the same meshes
  for (const w of camp.ramps.prepare()) {
    warm(w);
    await tick();
  }
  places.prime();
  lighten();
  {
    // the shader of a damaged police car, put together now and not in the first crash (js/dents.js)
    const o = types.squad()[0].make();
    const d = camp.dents.ready(o);
    d.loose({ front: 0.6, rear: 0.6 }, true, 0, 0, 0, 0); // and what is behind a bumper
    pipe.r.setRenderTarget((warm.t ||= new THREE.WebGLRenderTarget(4, 4)));
    pipe.r.compile(o.group, rig.cam, scene);
    pipe.r.setRenderTarget(null);
    d.pieces.forEach(p => p.close());
  }
  // the ring and the cars once more, with the headlamps' shadows (casual mode keeps its own shaders)
  pipe.r.setRenderTarget(warm.t);
  for (const w of world.slice(0, GARAGE)) if (w) pipe.heads.ready(w.group, scene, rig.cam);
  for (const o of [hero, ...traffic.map(t => t.o)]) pipe.heads.ready(o.group, scene, rig.cam);
  pipe.r.setRenderTarget(null);
  say(5 / 6, 'Hanging up the lanterns');
  await tick();
  camp.hideouts.prepare();
  forks?.show(null); // the start screen and casual mode never show them
}
async function startCampaign() {
  if (S.run || camp.opening || !document.body.classList.contains('ready')) return;
  vol();
  radio.enter();
  P.start();
  if (!world[PASS]) {
    // only when the start-up was skipped (?dev, ?speed)
    camp.opening = true;
    await syncSave();
    await buildCampaign();
    camp.opening = false;
    if (S.run) return;
  }
  title.off();
  S.run = true;
  document.body.classList.add('driving', 'camp');
  camp.enterMode();
  rain.visible = false;
  if (!camp.career.state.current) {
    showroom('garage');
    menu.open('starter');
  } else {
    camp.roam();
    camp.put(SHOPS[0].di, SHOPS[0].s + 30, -5.4, 0, SHOPS[0].road);
    hint();
    const news = camp.slips.news();
    if (news) toast(news);
    const cup = camp.cup.news();
    if (cup) toast(cup);
  }
}
const hint = () => {
  if (lessons.due) return;
  if (camp.career.state.stats.km < 1)
    setTimeout(
      () =>
        toast(
          matchMedia('(hover: none)').matches
            ? 'Drive to a light on the road, or pick from the map in the menu'
            : `${keys.nameOf('hand')} slides, ${keys.nameOf('nos')} burns nitro, ${keys.nameOf('go')} starts events, Esc opens the menu`,
        ),
      900,
    );
};
/** Back to nothing: neither mode runs */
function leaveMode() {
  if (S.run && !S.camp) S.casual = { di: S.di, s: S.s, lat: S.lat };
  if (S.camp) {
    camp.save();
    camp.leaveMode();
    camp.ret = camp.stop = null;
    forks?.show(null);
    leaveShow();
    menu.close();
    raceMusic(false);
    radio.leave();
    casualCar();
    S.wantRain = false;
    const c = S.casual || { di: 0, s: D.def.startAt ?? TUN + 90, lat: LANES.ours[0] };
    enter(c.di);
    S.s = c.s;
    S.lat = c.lat;
    clearRoad();
  }
  lessons?.stop();
  gauges.off();
  guide.off();
  S.run = false;
  S.v = S.cruise = S.vl = S.pitch = S.roll = S.heave = S.rush = 0;
  S.lane = null;
  if (P.on) P.stop();
  mini.hide(true);
  document.body.classList.remove('driving', 'camp', 'bare', 'menu');
  menu.hud(null);
  menu.unstack();
  rig.snap = true;
  account?.home();
}
/** The start screen again, or the whole start-up with its logos */
function toTitle(logos) {
  leaveMode();
  title.on();
  showStart(logos === true);
}
/** The casual drive, from the campaign's menu */
function casual() {
  leaveMode();
  start();
}
/** Another save in place of this one: the campaign begins again from it */
function loadSave(o) {
  const on = S.camp;
  if (on) leaveMode();
  camp.career.replace(o);
  camp.harmed = null;
  camp.slips.replaced();
  camp.cup.replaced();
  saves.put(camp.career.state);
  if (on) startCampaign();
}
/** An event, a chase or a stake is on: not the moment to change saves */
const busy = () =>
  S.camp &&
  (camp.jump.on ||
    camp.tdrive.on ||
    camp.school.on ||
    !!camp.ev ||
    !!camp.battle.on ||
    !!camp.slips.on ||
    !['roam', 'show'].includes(camp.mode) ||
    chased());
/** The speed as the look of the road has it (js/uilook.js), made on first use: casual mode never has one */
const speedo = (...a) => (ui.speed ||= createSpeedo($('dash')))(...a);
function ui(now) {
  if (now - (ui.t || 0) < 60) return;
  ui.was = ui.t || now;
  ui.t = now;
  const g = (ui.g ||= $('tach').getContext('2d')),
    k = clamp(S.rpm / 8000, 0, 1);
  g.clearRect(0, 0, 132, 26);
  for (let i = 0; i < 26; i++) {
    const h = (6 + i * 0.75) | 0;
    g.fillStyle = i / 26 < k ? (i > 21 ? '#ff6a5e' : i > 17 ? '#ffd27a' : '#8ff5dc') : 'rgba(143,245,220,.18)';
    g.fillRect(i * 5, 26 - h, 3, h);
  }
  const tuned = $('tune').textContent;
  if (S.run && P.on && tuned !== ui.tuned) {
    ui.tuned = tuned;
    const jp = document.createElement('small');
    jp.lang = 'ja';
    jp.textContent = $('tunejp').textContent;
    $('now').replaceChildren(tuned, jp);
    ui.tunedTill = now + 4200;
    if (S.camp && laptop.matches && !menu.isOpen && camp.mode !== 'show') mini.show();
  }
  $('now').classList.toggle('on', now < (ui.tunedTill || 0));
  $('kmh').textContent = Math.round(S.v * 3.6);
  $('gear').textContent = S.run ? (S.v < 0.4 && !S.camp ? 'N' : S.gear) : 'P';
  if (S.camp) {
    speedo(Math.round(S.v * 3.6), S.run ? S.gear : 'P', k);
    lessons.update(Math.min(0.2, (now - (ui.was || now)) / 1000));
    menu.hud(
      menu.isOpen || camp.mode === 'show' || camp.mode === 'ending' || camp.mode === 'replay' || S.photo
        ? null
        : camp.school.dress(camp.tdrive.dress(camp.jump.dress(camp.hud()))),
    );
    document.body.classList.toggle('menu', menu.isOpen);
    if (update.found && !ui.told && camp.idle && !busy()) {
      ui.told = true; // once; the button is in the pause menu
      menu.pop('Update available. Open the menu to reload', 'good', 6000);
    }
  }
  const e = (ui.e ||= $('eq').getContext('2d')),
    b = (ui.b ||= new Uint8Array(128));
  e.clearRect(0, 0, 64, 24);
  if (P.an) P.an.getByteFrequencyData(b);
  for (let i = 0; i < 11; i++) {
    const v = P.on ? b[1 + Math.floor(i ** 1.7)] / 255 : 0,
      n = Math.max(1, Math.min(8, Math.round(v * v * 10)));
    for (let q = 0; q < n; q++) {
      e.fillStyle = q > 5 ? '#ff6a5e' : '#8ff5dc';
      e.fillRect(i * 6, 21 - q * 3, 4, 2);
    }
  }
  const m = Math.floor(S.clock),
    tr = Music.TRACKS[P.track],
    tun = S.tun > 0.9,
    pr = clamp((S.s - SWAP) / (D.path.len - 2 * SWAP), 0, 1);
  $('clock').textContent = `AM ${Math.floor(m / 60) % 5}:${String(m % 60).padStart(2, '0')}`;
  document.querySelectorAll('#route button').forEach((x, i) => {
    x.style.setProperty('--p', i === S.di ? pr : 0);
    x.setAttribute('aria-current', i === S.di);
  });
  const key = [S.di, S.road, tun, P.track, P.on, P.quiet, S.wantRain, S.paint, S.look, S.photo, S.camp].join();
  if (key === ui.k) return;
  ui.k = key;
  const here = S.di >= DOWN ? ROAD[S.road] : null;
  $('place').textContent = tun ? 'トンネル' : here ? here.jp : D.def.jp;
  $('street').textContent = tun ? 'Tunnel' : here ? here.name : D.def.road;
  $('tune').textContent = P.quiet ? 'My own music' : tr.title;
  $('tunejp').textContent = P.quiet ? 'AUX  外部入力' : `FM ${S.camp ? radio.now().freq : tr.freq}  ${tr.jp}`;
  $('play').classList.toggle('on', P.on);
  $('play').setAttribute('aria-label', P.on ? 'Pause music' : 'Play music');
  $('rain').setAttribute('aria-pressed', S.wantRain);
  $('photo').setAttribute('aria-pressed', S.photo);
  $('look').textContent = 'Look: ' + LOOKS[S.look].toLowerCase();
  $('paint').querySelector('i').style.background = hero.paints[S.paint].hex;
}
const openMap = () => {
  if (hop || menu.isOpen || camp.mode === 'grid' || camp.mode === 'done' || camp.mode === 'show') return;
  if (S.photo) photo(false); // fades stand still in a photo
  for (const k in held) held[k] = false;
  menu.open('map');
};
let panel = () => {};
// ---------- the radio (js/radio.js, js/radio-ui.js) ----------
let stored = null;
try {
  stored = window.localStorage;
} catch {} // no storage in this frame
const radio = createRadio({
  P,
  tracks: Music.TRACKS,
  store: stored,
  club: () => !!camp?.club.now.open,
  has: t => !camp || hasSong(camp.career.state, t),
});
P.tracks = Music.TRACKS;
P.hush(radio.state.own);
P.turn = n => radio.turn(n);
const radioUI = createRadioUI(document.body, {
  radio,
  P,
  volume: $('vol'),
  play,
  paused: () => S.camp,
  // closed again over the pause menu: back to its button
  // over the pause menu: back to its button
  closed: () => {
    dispatchEvent(new Event('radio-closed'));
    if (S.camp && menu.screen === 'hub') document.querySelector('.cm [data-k="radio"]')?.focus({ preventScroll: true });
  },
});
/** The band follows your driving (js/bandleader.js): campaign only, and the whole band while you choose a song */
function conduct() {
  const g = S.camp && camp.groove;
  if (!g) return void (P.band = null);
  g.on = radio.state.follow && ['roam', 'grid', 'run', 'done'].includes(camp.mode);
  g.leader.free = !g.on || radioUI.isOpen;
  P.band = g.leader;
}
const openRadio = fromMenu => {
  if (!(S.camp || CASUAL_RADIO) || S.fade > 0 || radioUI.isOpen || document.body.classList.contains('intro')) return;
  if (S.camp && ((menu.isOpen && fromMenu !== true) || camp.mode === 'done' || camp.mode === 'ending')) return;
  if (S.photo) photo(false);
  panel(false);
  for (const k in held) held[k] = false;
  rig.back = false;
  mini.hide(true);
  radioUI.open();
};
// the small one beside the minimap, for a keyboard: the game goes on
const laptop = matchMedia('(hover: hover)'),
  mini = createMiniRadio(stage, {
    radio,
    P,
    run: {
      song: d => {
        if (!P.on) play();
        radio.skip(d);
      },
      play: () => play(),
      open: () => openRadio(),
    },
  });
/** A radio key on the road. True when it was one */
const radioKey = (e, k) => {
  if (!S.camp || !laptop.matches) return false;
  const song = keyOf(e);
  if (song) {
    if (e.repeat) return true;
    if (!P.on) play(); // before the song, as in tune()
    radio.skip(song === 'next' ? 1 : -1);
    mini.show(undefined, song);
  } else if (k === 'play' || k === 'stationNext' || k === 'stationPrev') {
    if (e.repeat) return true;
    k === 'play' ? play() : tune(k === 'stationNext' ? 1 : -1);
    mini.show(undefined, k === 'play' ? 'play' : '');
  } else if (k === 'radio') {
    if (e.repeat) return true;
    mini.on ? openRadio() : mini.show(LONG);
  } else return false;
  return true;
};
const openHub = () => {
  if (hop || camp.mode === 'grid' || camp.mode === 'done' || camp.mode === 'show') return;
  if (S.photo) photo(false);
  for (const k in held) held[k] = false;
  menu.open('hub');
};
function bind() {
  $('cams').innerHTML = CAMS.map((c, i) => `<button type="button"><b>${(i + 1) % 10}</b>${c.name}</button>`).join('');
  document.querySelectorAll('#cams button').forEach((b, i) => (b.onclick = () => setCam(i)));
  const camMenu = on => {
    document.body.classList.toggle('camopen', on);
    $('cam').setAttribute('aria-expanded', on);
  };
  $('home').onclick = () => fade(toTitle);
  $('hub').onclick = () => openHub();
  // the same as the key: a tap for the next colour, held for the next light show
  $('clubb').onpointerdown = () => camp.club.down();
  $('clubb').onpointerup = $('clubb').onpointercancel = () => camp.club.up();
  $('clubb').onclick = e => e.detail || camp.club.turn('tint');
  addEventListener('club-changed', () => ($('clubb').hidden = !camp?.club.now.open));
  $('radiob').onclick = openRadio;
  if (CASUAL_RADIO) $('radiob').classList.remove('c');
  $('glass').onclick = openRadio;
  $('prev').onclick = () => tune(-1);
  $('next').onclick = () => tune(1);
  $('play').onclick = play;
  $('rain').onclick = doRain;
  $('paint').onclick = doPaint;
  $('look').onclick = doLook;
  $('quality').onclick = nextQuality;
  $('saver').onclick = flipSaver;
  $('speedb').onclick = () => speed.open();
  $('photo').onclick = () => {
    camMenu(false);
    photo(!S.photo);
  };
  $('full').onclick = () => bare(!document.body.classList.contains('bare'));
  // the panel closes by itself when nobody uses it
  let away = 0;
  const deck = $('deck'),
    stay = () => {
      clearTimeout(away);
      away = setTimeout(
        () => (deck.matches(':hover, :focus-within') || document.body.classList.contains('camopen') ? stay() : panel(false)),
        7000,
      );
    };
  panel = on => {
    document.body.classList.toggle('panel', on);
    $('more').setAttribute('aria-expanded', on);
    clearTimeout(away);
    if (!on) return camMenu(false);
    stage.style.setProperty('--deck-h', deck.offsetHeight + 'px');
    stay();
  };
  deck.addEventListener('pointerdown', stay);
  $('more').onclick = () => panel(!document.body.classList.contains('panel'));
  $('view').addEventListener('pointerdown', () => panel(false));
  for (const id of ['hub', 'home', 'photo', 'full']) $(id).addEventListener('click', () => panel(false));
  $('cam').onclick = () => camMenu(!document.body.classList.contains('camopen'));
  $('vol').oninput = () => {
    vol();
    save();
  };
  document.querySelectorAll('#route button').forEach((e, i) => (e.onclick = () => go(i)));
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) document.body.classList.remove('bare');
  });
  const fingers = new Map(), // finger: the buttons it holds
    pedals = [...document.querySelectorAll('[data-hold]')];
  // in the campaign a thumb may slide from one button to the next; from the gas on to drift or nitro it holds both
  const SOLO = new Set(['tool', 'lamps']); // these are tapped, never slid onto
  const slid = (keys, to) => {
    const side = k => (k === 'left' || k === 'right' ? 1 : 0);
    if (!to || side(to) !== side(keys[0]) || SOLO.has(to) || SOLO.has(keys[0])) return keys;
    return (to === 'hand' || to === 'nos') && (keys.includes('gas') || to === keys[0])
      ? [...new Set(keys.includes('gas') ? ['gas', to] : [to])]
      : [to];
  };
  const press = () => {
    const now = menu?.isOpen ? new Set() : new Set([...fingers.values()].flat());
    for (const e of pedals) {
      held[e.dataset.hold] = now.has(e.dataset.hold);
      e.classList.toggle('on', now.has(e.dataset.hold));
    }
  };
  for (const e of pedals) {
    const up = x => {
      if (fingers.delete(x.pointerId)) press();
    };
    e.addEventListener('pointerdown', x => {
      x.preventDefault();
      e.setPointerCapture?.(x.pointerId);
      if (!S.camp) start();
      fingers.set(x.pointerId, [e.dataset.hold]);
      press();
    });
    e.addEventListener('pointermove', x => {
      const was = fingers.get(x.pointerId);
      if (!S.camp || !was) return;
      const now = slid(was, document.elementFromPoint(x.clientX, x.clientY)?.closest('[data-hold]')?.dataset.hold);
      if (now.join() === was.join()) return;
      fingers.set(x.pointerId, now);
      press();
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, up);
    e.addEventListener('contextmenu', x => x.preventDefault());
  }
  // keys are known by what they do (js/keys.js). Escape and Tab are never anything else
  const KEY = { gas: 'gas', brake: 'brake', left: 'left', right: 'right' },
    TAP = {
      cam: () => setCam(rig.i + 1),
      camBack: () => setCam(rig.i - 1),
      rain: doRain,
      paint: doPaint,
      look: doLook,
      photo: () => photo(!S.photo),
      fps: () => {
        showFps(!corner.fps);
        dispatchEvent(new Event('fps-changed'));
      },
      stationNext: () => tune(1),
      stationPrev: () => tune(-1),
      play,
      panel: () => $('more').click(),
      radio: openRadio,
      horn: () => (P.horn?.(S.camp ? camp.rise.parts.mastery.horn?.() : undefined), camp?.fanclub.horned()), // a car you know has its own
      full: () => bare(!document.body.classList.contains('bare')),
      Escape: () => {
        const c = document.body.classList;
        if (!S.camp && !c.contains('photo') && !c.contains('bare')) panel(!c.contains('panel'));
        else panel(false);
        photo(false);
        bare(false);
      },
    };
  const nk = e =>
      e.key === 'Escape' || e.key === 'Tab'
        ? e.key
        : keys.actionOf(keys.codeOf(e), S.camp ? 'camp' : 'casual') || (e.key.length === 1 ? e.key.toLowerCase() : e.key),
    CK = {
      hand: 'hand',
      nos: 'nos',
      up: 'up',
      down: 'down',
      clutch: 'clutch',
      fine: 'fine',
      tool: 'tool',
      rew: 'rew',
      jump: 'jump',
      crew: 'crew',
    },
    CT = {
      go: () => camp.action(),
      recover: () => {
        if (camp.mode === 'run' || camp.mode === 'roam') camp.recover();
      },
      manual: () => {
        camp.manual = !camp.manual;
        toast(camp.manual ? `Manual gears: ${keys.nameOf('down')} and ${keys.nameOf('up')}` : 'Automatic gears');
      },
      Escape: () => (S.photo || document.body.classList.contains('bare') ? TAP.Escape() : openHub()),
      Tab: () => openHub(),
      map: () => openMap(),
      mini: () => S.photo || menu.gps.cycle(),
      flash: () => camp.flash(),
      lamps: () => camp.blackout.toggle(),
      tint: () => camp.club.down(),
      flow: () => camp.flow.press(),
      kit: () => camp.patch(),
      pc: () => menu.laptop.press(seesLaptop()),
    };
  addEventListener('keydown', e => {
    if (e.target.id === 'vol' || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = nk(e);
    if (S.camp) {
      if (menu.isOpen) return;
      const c = KEY[k] || CK[k];
      if (c) {
        const a = document.activeElement;
        if (a && a !== document.body) a.blur();
        held[c] = true;
        e.preventDefault();
        return;
      }
      if (CT[k]) {
        if (!e.repeat && !hop) CT[k]();
        e.preventDefault();
        return;
      }
    } else if (document.body.classList.contains('driving') === false && e.key === 'Enter') return;
    if (radioKey(e, k)) return e.preventDefault();
    if (KEY[k]) {
      start();
      held[KEY[k]] = true;
      e.preventDefault();
    } else if (k === 'rear') rig.back = true;
    else if (/^\d$/.test(k)) setCam((+k + 9) % 10);
    else if (TAP[k] && !e.repeat) {
      TAP[k]();
      e.preventDefault();
    } else if (k === ' ' && !e.target.closest('button')) {
      start();
      e.preventDefault();
    }
  });
  addEventListener('keyup', e => {
    const code = keys.codeOf(e);
    for (const id of keys.HELD) if (keys.has(id, code)) held[id] = false;
    if (keys.has('rear', code)) rig.back = false;
    if (S.camp && keys.has('tint', code)) camp.club.up();
  });
  addEventListener('blur', () => {
    for (const k in held) held[k] = false;
    rig.back = false;
  });
  const pts = new Map(),
    d = () => rig.drag,
    zoom = f => rig.zoom(f, S.camp && !S.photo && !menu.isOpen && (camp.mode === 'roam' || camp.mode === 'run'));
  const cv = $('view');
  let pinch = 0;
  cv.addEventListener('pointerdown', e => {
    camMenu(false);
    if (document.body.classList.contains('bare') && !S.photo && e.pointerType !== 'mouse') {
    }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    cv.setPointerCapture(e.pointerId);
    d().on = true;
  });
  cv.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p[0],
      dy = e.clientY - p[1];
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size > 1) {
      const [a, b] = [...pts.values()],
        q = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoom(pinch / q);
      pinch = q;
      return;
    }
    d().x -= dx * 0.006;
    d().y = clamp(d().y + dy * 0.004, -0.9, 1.2);
  });
  const end = e => {
    pts.delete(e.pointerId);
    pinch = 0;
    if (!pts.size) {
      d().on = false;
      d().t = 2.2;
      save(); // a pinch may have zoomed
    }
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  cv.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      zoom(Math.exp(e.deltaY * 0.0012));
      d().t = 2.2;
      save();
    },
    { passive: false },
  );
  cv.addEventListener('dblclick', () => document.body.classList.contains('bare') && bare(false));
}
const size = () => {
  pipe.resize(stage.clientWidth, stage.clientHeight, Math.min(devicePixelRatio || 1, 2));
};

let last = 0;
function loop(now) {
  requestAnimationFrame(loop);
  quality.beat(now - loop.beat);
  loop.beat = now;
  if (speed.isOpen) {
    guide.hide();
    speed.tick(now);
    quality.hold(1);
    last = now;
    return;
  }
  if (quality.skip(now - last)) return; // the battery saver: the next frame drawn covers the whole time
  corner.frame((now - last) / 1000);
  const raw = (now - last) / 1000 || 0.016,
    dt = Math.min(0.05, raw) * (S.camp ? camp.pace : 1);
  if (S.camp) camp.takedown.tick(raw); // the slow shot is short by the clock too
  last = now;
  const idle = document.hidden || menu.isOpen || S.photo || !!hop || document.body.classList.contains('intro');
  if (quality.frame(raw, { idle, camp: S.camp })) setLevel();
  if (!S.photo) {
    S.t += dt;
    S.rain += ((S.wantRain ? 1 : 0) - S.rain) * Math.min(1, dt * 0.9);
    title.update(dt);
    if (S.camp) camp.update(menu.isOpen && camp.mode !== 'show' ? 0 : dt);
    else {
      drive(dt);
      moveTraffic(dt);
    }
    if (hop) {
      hop.t += dt;
      S.fade = clamp(hop.t < 0.55 ? hop.t / 0.5 : (1.15 - hop.t) / 0.5, 0, 1);
      if (hop.t >= 0.55 && !hop.done) {
        hop.done = true;
        hop.fn();
      }
      if (hop.t > 1.15) {
        hop = null;
        S.fade = 0;
      }
    }
  }
  if (S.camp) guide.update(dt, !menu.isOpen && camp.mode !== 'replay' && !camp.tdrive.on);
  frame(S.photo ? 0 : S.camp && camp.replay.on ? camp.replay.dt : dt);
  if (S.camp) {
    const b = camp.body,
      live = !menu.isOpen && camp.mode !== 'show' && camp.mode !== 'ending' && camp.mode !== 'replay';
    menu.gps.update(dt, live && !S.photo ? { road: S.road, s: b.s, lat: b.lat, psi: b.psi, v: b.speed } : null);
    P.engine?.({
      voice: b.spec.voice || 'four',
      rpm: b.rpm,
      redline: b.spec.redline,
      load: b.rev ? camp.inp.brake : camp.inp.gas,
      turbo: b.boost * b.spec.turbo,
      nitro: b.burning,
      inside: rig.id === 'cockpit' ? 1 : 0,
      on: live && !S.photo && !camp.harm.out && !camp.fuel.empty, // a wreck has no engine, and a dry tank none that runs
      shift: b.shifted,
      room: camp.legend.room(camp.inp.gas),
      rough: camp.dents.rough,
      ...(menu.revs && !S.photo ? { ...menu.revs, load: 1, turbo: 0, nitro: false, shift: false, on: true } : null), // on the dyno
    });
    if (camp.jump.lent || camp.tdrive.on || camp.school.on)
      gauges.off(); // the plain ones in another's car
    else gauges.tick(dt, b, camp.mode, live && !S.photo);
    menu.laptop.tick(dt, camp, live && !S.photo, seesLaptop());
    if (b.shifted > 0 && live) P.sfx?.(b.spec.turbo > 0.3 ? 'blowoff' : 'shift', 0.7);
    camp.police.sound(live && !S.photo);
    camp.legend.sound(live && !S.photo);
    camp.dents.sound(live && !S.photo);
    splash.sound(live && !S.photo, P, rig.id === 'cockpit' ? 1 : 0);
    camp.feel.sound(live && !S.photo);
    camp.fuel.sound(live && !S.photo);
    camp.heli.sound(live && !S.photo);
    P.skid?.(live && !S.photo ? clamp((b.slip - 0.22) * 1.2 + b.lock * 0.5, 0, 1) * clamp(b.speed / 10, 0, 1) : 0, S.rain);
  }
  thumbs.extra(S.camp && !menu.isOpen && camp.mode !== 'replay' ? camp : null);
  ui(now);
  if (now - (loop.w || 0) > 110) {
    loop.w = now;
    P.world(S.v * 3.6, S.rain, S.tun, S.run, S.rpm, S.load, rig.id === 'cockpit' ? 1 : 0);
  }
}
const tick = () => new Promise(r => setTimeout(r, 0)),
  /** What the start screen says while it waits */
  bar = (p, s) => {
    status.p = p;
    status.word = s;
  };
/** Under the name: whose drive it is */
const whose = () => {
  const c = camp.career,
    s = c.state;
  if (!s.current) return '';
  const r = c.rating();
  return [saves.name, 'Chapter ' + nightOf(s, c.storyChapter()), `${CAR_STATS[s.current].name} ${r.class} ${digits(r.pi)}`]
    .filter(Boolean)
    .join(' · ');
};
// the start screen opens into the campaign under its flash
addEventListener('intro-go', () => {
  vol();
  P.hush(radio.state.own);
  P.start(); // in the press itself, or a phone keeps it silent
});
addEventListener('intro-cut', startCampaign);
addEventListener('intro-over', () => menu.isOpen && menu.focus());
addEventListener('update-news', () => menu?.screen === 'hub' && menu.refresh());
async function boot(data) {
  bar(0.1, 'Warming up');
  await tick();
  const jp =
    '触寧続柔縫章匙札聞導友栄休作寝床感憩接杉柱棚槽漆煉瓦鈑鋼陣未倍往択排束病縁羊軌達遣針顔験鴎供唱尋捕暗沸知良要退値学拳瓶盾矢級赦隙余剛崩幽弾忍怖攻法獄耳胸腕親霊韻魅係反掃残溶組費距軒遅鐘離燻判評成張縄刷干引搬枚球箔紋鮮低静笛鍛防系駆継芯丈厚屈甲皮臓裸返頑骨災厳埠拭挑暖敵実助衝撃故障漏大破案交通街運転極破却操舵晶液示掟相損傷参奇役欅玄表修容竜脇蒼途鍵雑題鹸圏埼昇梨楔療診降院監補視元七殻氷漁磯腰製越辺便好扱読垣置待異候息浅頂共凍射強景浴温的結渓湖畔縦貯踏奥期髪女梅城屯積草狭緊左俊来椎畑里方頭懸配両延伸害被額以問失応援至解右近仮別変字許開区布庁濠試壁楼蜃築伊土帰清献米鬼説改造魔仏双怨樽睨突竹糸翼般莱蓬貝輝輪鉄鉢鼠並吹杏舞冬由爺遠面封鎖独記録教習我雄式、。〜ぁあぃいぅうぇえぉおかがきぎくぐけげこごさざしじすずせぜそぞただちぢっつづてでとどなにぬねのはばぱひびぴふぶぷへべぺほぼぽまみむめもゃやゅゆょよらりるれろゎわゐゑをんァアィイゥウェエォオカガキギクグケゲコゴサザシジスズセゼソゾタダチヂッツヅテデトドナニヌネノハバパヒビピフブプヘベペホボポマミムメモャヤュユョヨラリルレロヮワヰヱヲンヴヵヶヷヸヹヺ・ー一丁三下不丑中串丸丹主乃也乱予二五井交京人今会価倉倶健備先光入全八公六兵円冴冷処出分切列初制刺刻前劇力動勝北千午半南占印原取口古台司名呑周味咲品員哲唄唐喫営噌四回団囲図国園地堂場塔塗塩士声売夏多夜夢大天太夫央奏奴姫子安定宝室宮宵宿寄富対寿将小局居屋山岸島川工差巳市席帯常平底店度座庫康彗影後心必急恋想意慎戸所手打拍揚摩放整文料新旅日明星映春時曜曲書替最月有朝木本杯東板枝校根桃桜棋森業極楽横樺橋橘機檬檸次歌歓止正武歩歯水永求汐江池決河油泉注洋浜浦海深渋港湘湯湾満源溜滑滞演漬潮瀬灯炉炒点烏焼煎煙煮熟熱燗牡物特状猫玉王珀珈珠理琥琲環生産田男町画番白百盛盤目直看真石碁確社祭禁福秀科穴空立端第筏管篠紅純紫絵絹緑線練美羽老職肉肌胃腐腸舗舟航船色芝花苑英茜茶荒荘華落葉蔵薇薔薫薬藤蘭虫蛸行街衛衣装西見覧観計記設話謡谷豆負貨販貸賊質赤走足路身車転輸辛辰込迎送逆通速運道邪部都酒醤野金鉛銀錨録長門閉間闘陸階際雀雨雪雫雲電青非靴鞄音風飛食飯餃館首馬駅駐高魚鮑鮨鮪鯛鰹鳥麦麺麻黒龍－２４万亭保免具内凪化卓合呉命和器型堀夕外婦家屑属岩嵐嶺帆年広廊弦徒御房技数斗昭晴服末村松柳栗比気汽波流火焙無版留発發神秋税筆粧紳絶翠自菓葵藍虎虹衆術譜貴賞超遊銘限雅霧露靖響須飲飾香鳳鳴鶏鶴巻政磁勤断早稽終角賃連蛍測橙始過給圧警告追加照号商噂師律暁材架洗艇調資騒豪上彩林緒袋軽集検証鷹稲妻付受性能省代沈沢濡起久九事仕住囮圭坂尾峰帳旧昔智桟渡礼筒簿署翔者若誠護郎振総停令跡察峠隧登遥麓幅減少標展望了段折体像基利敗傍溝灰燃用競箱裏伝再守戦言愛信跳躍建旋渦螺同岡巡斉査消紛締闇戻曙十崎机窓境奈季零雷格規載弁当炎燕陽鼓写哀愁激眠迷招頁澪履歴乗換誰颯恩扉スタンプ帳始賞金旅速撮一着勝大将制覇計時直線滑り舞弧華双連街豆腐辻道乗三夜峠月下り峰溝匠更逃影番客闇終電人競集酒頼文賭車二台全蔵整極彩収拾蒐宝遠暁秘密音鏡鬼明超済粁勲向易貿忘群様紙肩重覆関隊疾抜幻側選希吾寺提世仲佃傘奉帽形扇染桐椿民涼燈甘甚笥箪節納肴舎芸蓮釜隅餅駄駒鰻専徐持救進投押蓄拠券朱等泊俵毎晩抽種祝願致撲洞漠狩猪砂綱猛態耐尻背';
  try {
    await Promise.race([document.fonts.load('16px DotGothic16', jp), new Promise(r => setTimeout(r, 4000))]);
  } catch {}
  bar(0.3, 'Fuelling the car');
  await tick();
  setLayer(spray, 1);
  useCar('royale');
  S.paint %= hero.paints.length;
  hero.setPaint(S.paint);
  types = createTraffic();
  spawnPool();
  const di = clamp(data?.di | 0, 0, 2);
  bar(0.5, ['Lighting Roppongi', 'Lighting Shinjuku', 'Raising the bridge'][di]);
  await tick();
  size();
  enter(di);
  S.s = data?.s ? clamp(data.s, SWAP, D.path.len - SWAP) : (D.def.startAt ?? TUN + 90);
  if (data?.clock) S.clock = data.clock;
  S.tun = 0;
  bind();
  makeCampaign(data?.camp);
  guide = createGuide({ scene, S, camp: () => camp, gps: () => menu.gps, setLayer });
  gauges = createGauges({ dash: $('dash'), stage, career: () => camp.career, sfx: n => P.sfx?.(n) });
  account = createAccount({
    saves,
    career: () => camp.career,
    playing: () => S.run,
    busy,
    sync: syncSave,
    load: loadSave,
    // another device's save (js/sync.js). keep() writes it to this browser
    apply: keep => {
      const on = S.camp;
      if (on) leaveMode(); // which saves what was here: before the other is written
      const done = keep();
      if (done) {
        camp.career.replace(saves.local);
        camp.slips.replaced();
        camp.cup.replaced();
      }
      if (on) startCampaign();
      else if (done && S.show) {
        title.on(); // the other save's car on the start screen
        const who = document.querySelector('#intro .in-who');
        if (who?.textContent) who.textContent = whose();
      }
      return done;
    },
    fresh: () => S.run && S.camp && camp.save(),
  });
  account.begin();
  request = createRequest({
    facts: () => [
      D.def.name,
      CAR_STATS[camp.career.state.current]?.name,
      `${innerWidth} x ${innerHeight}`,
      'build of ' + new Date(document.lastModified).toISOString().slice(0, 16).replace('T', ' '),
    ],
  });
  settings();
  showFps(S.fps0);
  lessons = createLessons({
    stage,
    driving: () => S.run && S.camp,
    state: () => ({
      b: camp.body,
      road: S.road,
      cam: rig.i,
      target: menu.gps.target,
      roam: S.run && S.camp && camp.mode === 'roam' && !menu.isOpen && !S.fade && !camp.school.floor.on,
      racing: camp.mode === 'grid' || camp.mode === 'run',
    }),
    sfx: n => P.sfx?.(n),
    resume: () => menu.isOpen && camp.mode !== 'show' && menu.close(),
    startCampaign,
    busy,
    replay: () => fade(() => toTitle(true)),
    floor: () => S.run && S.camp && menu.open('skillfloor'),
  });
  $('fpsb').onclick = () => showFps(!corner.fps);
  rig.set(S.cam0 || 0);
  $('camname').textContent = CAMS[rig.i].name;
  document.querySelectorAll('#cams button')[rig.i].setAttribute('aria-pressed', true);
  S.t = 1;
  S.casual = { di: S.di, s: S.s, lat: S.lat };
  title = createTitle({
    S,
    rig,
    cine: CAMS.findIndex(c => c.id === 'cine'),
    speed: calm ? 12 : 19,
    car: ownCar,
    go(di, at) {
      enter(di);
      S.s = lerp(SWAP, D.path.len - SWAP, at);
      S.lat = LANES.ours[0];
      clearRoad();
    },
  });
  traffic.slice(0, 7).forEach(t => place(t, true));
  if (!DEV) {
    let n = 0;
    for (let i = 0; i < 3; i++)
      if (!world[i]) {
        bar(0.55 + 0.1 * n++, ['Lighting Roppongi', 'Lighting Shinjuku', 'Raising the bridge'][i]);
        await tick();
        warm(buildDistrict(i));
      }
    await buildCampaign((k, words) => bar(0.75 + 0.2 * k, words));
    bar(0.95, 'Finding your car');
    await syncSave(); // asked for since the page opened. Its patience starts here: a busy page must not be taken for an account that is silent
  }
  /* all built now, so nothing stutters on the road */ bar(0.94, 'Turning the key');
  await tick();
  frame(0, true);
  bar(1, 'Ready');
  setLevel(); // a touch screen starts a level down, unless the player has chosen
  sayQuality();
  status.line = whose;
  if (document.body.classList.contains('intro')) title.on();
  document.body.classList.add('ready');
  new ResizeObserver(size).observe(stage);
  addEventListener('click', e => {
    if (e.detail) e.target.closest?.('button')?.blur();
  }); /* a mouse click hands the keyboard back to the car */
  if (!DEV) requestAnimationFrame(loop);
  if (new URLSearchParams(location.search).has('speed')) {
    speed.open();
    const wait = setInterval(() => {
      if (speed.isOpen) return;
      clearInterval(wait);
      if (!S.run) toTitle();
    }, 300);
  }
}
/** one: only this piece of it */
function warm(w, one) {
  const t = (warm.t ||= new THREE.WebGLRenderTarget(4, 4)),
    vis = world.map(x => x && x.group.visible),
    c = new THREE.Camera();
  world.forEach(x => x && (x.group.visible = x === w));
  const off = [],
    mine = hero.group.visible,
    rest = one ? w.group.children.map(o => o.visible) : null;
  if (one) {
    w.look?.(0, true);
    for (const o of w.group.children) o.visible = o === one;
  }
  (one || w.group).traverse(o => {
    if (o.frustumCulled) {
      off.push(o);
      o.frustumCulled = false;
    }
  });
  hero.group.visible = false;
  // for one piece nobody has to work out where everything else stands: it only has to get onto the card. The next frame does it anyway
  scene.matrixWorldAutoUpdate = !one;
  (w.rms || [w.rm]).forEach(m => (m.uniforms.uRefl.value = null));
  pipe.r.setRenderTarget(t);
  pipe.r.render(scene, c);
  scene.matrixWorldAutoUpdate = true;
  pipe.r.setRenderTarget(null);
  off.forEach(o => (o.frustumCulled = true));
  hero.group.visible = mine;
  if (one) w.group.children.forEach((o, i) => (o.visible = rest[i]));
  world.forEach((x, i) => x && (x.group.visible = vis[i]));
}

/** Test hook: draw one still. {d: district 0-4, road (downtown), forks: show the signs, s, lat, cam: id, rain, kmh, dx, dy, zoom, traffic: [[ds, lat, dir, type index or name]], t, steer, brake, look, car, fit: its look, parts} */
function shot(o = {}) {
  if (o.car || o.fit || o.parts) useCar(o.car || hero.id, o.fit || {}, o.parts);
  if (o.look) pipe.look = S.look = o.look;
  size();
  if (o.d != null && (!D || S.di !== o.d)) enter(o.d, o.road);
  else if (!D) enter(0);
  else if (o.road) setRoad(o.road);
  if (o.forks) buildGrid();
  forks?.show(o.forks ? S.road : null);
  S.run = o.off ? false : true;
  S.t = o.t ?? 5;
  S.s = o.s ?? S.s;
  S.lat = o.lat ?? LANES.ours[1];
  S.v = (o.kmh ?? 70) / 3.6;
  S.rpm = o.rpm ?? 3400;
  S.rain = o.rain ?? 0;
  S.wantRain = S.rain > 0;
  if ('night' in o) {
    camp.nights.force(o.night);
    S.rain = o.rain ?? (o.night === 'rain' ? 1 : 0);
    S.wantRain = S.rain > 0;
  }
  if ('season' in o) camp.seasons.force(o.season);
  S.steer = o.steer || 0;
  S.brake = o.brake || 0;
  S.vl = 0;
  S.pitch = o.pitch || 0;
  S.roll = o.roll || 0;
  S.heave = o.heave || 0;
  S.ind = o.ind || 0;
  if (o.paint != null) hero.setPaint((S.paint = o.paint));
  const L = D.path.len;
  S.tun = D.path.open ? 0 : Math.max(1 - clamp((S.s - TUN + 24) / 30, 0, 1), D.path.dead ? 0 : clamp((S.s - (L - TUN) + 6) / 30, 0, 1));
  camp.mix.plain();
  traffic.forEach(t => {
    t.on = false;
    t.o.group.visible = false;
  });
  (
    o.traffic || [
      [18, LANES.ours[0], 1],
      [34, LANES.ours[1], 1],
      [26, LANES.theirs[0], -1],
      [60, LANES.theirs[1], -1],
    ]
  ).forEach(([ds, lat, dir, ty], i) => {
    const t = ty == null || typeof ty === 'string' ? traffic[i] : traffic.find(x => !x.on && x.ty === types[ty]) || traffic[i];
    if (typeof ty === 'string') (camp.mix.ready(), camp.mix.dress(t, ty)); // one of js/haulers.js by its name
    Object.assign(t, { on: true, s: S.s + ds, lat, dir, v: 15, own: 15, brake: 0 });
    t.o.group.visible = true;
  });
  rig.i = Math.max(
    0,
    CAMS.findIndex(c => c.id === (o.cam || 'chase')),
  );
  rig.snap = true;
  rig.shot = null;
  rig.back = !!o.back;
  Object.assign(rig.drag, { x: o.dx || 0, y: o.dy || 0, t: 9, zoom: o.zoom || 1 });
  poseHero(0.016);
  rig.update({ path: D.path, road: S.road, s: S.s, lat: S.lat, v: S.v, dt: 0.016, t: S.t, hero, wide: 40 });
  traffic.forEach(t => t.on && poseTraffic(t, 0.016));
  rig.snap = true;
  frame(0.016, true);
  if (o.free) {
    const c = rig.cam,
      [px, py, pz, lx, ly, lz] = o.free;
    const a = D.path.pos(S.s + pz, px, py),
      b = D.path.pos(S.s + lz, lx, ly);
    c.position.copy(a);
    c.up.set(0, 1, 0);
    c.lookAt(b);
    c.fov = o.fov || 55;
    c.updateProjectionMatrix();
    pickLights();
    pipe.render(scene, c, {
      roads: D.rms || [D.rm],
      probeAt: V3(0, 1.3, 0).applyMatrix4(hero.group.matrixWorld),
      full: true,
      campaign: S.camp,
      mirror: mirrored(),
      own: hero.group,
    });
  }
  return { url: $('view').toDataURL('image/png'), calls: pipe.calls, tris: pipe.tris, W: pipe.W, H: pipe.H, len: D.path.len };
}
/** Test hook: run the driving logic only, fast. keys: held keys; watch(S, traffic) is called every step */
function sim(sec, keys = {}, watch) {
  Object.assign(held, keys);
  for (let t = 0; t < sec; t += 1 / 30) {
    S.t += 1 / 30;
    drive(1 / 30);
    poseHero(1 / 30);
    moveTraffic(1 / 30);
    D.live.update?.(1 / 30, S.t, { s: S.s, lat: S.lat, rain: S.rain, beat: 0, cam: rig.cam });
    watch?.(S, traffic);
  }
  for (const k in keys) held[k] = false;
}
window.__drive = {
  rig,
  setLook: l => {
    S.look = pipe.look = l;
    quality.restart(0);
    pipe.level = 0;
    size();
  },
  THREE,
  U,
  scene,
  fx,
  useCar,
  CARS,
  sim,
  start,
  enter,
  setRoad,
  thumbs,
  forks: () => forks,
  places,
  frame,
  camp: () => camp,
  menu: () => menu,
  speedo,
  gauges: () => gauges,
  guide: () => guide,
  typhoon: () => typhoonLook,
  held,
  pose: dt => {
    poseHero(dt);
    fxCar(dt);
  },
  startCampaign,
  radio,
  raceMusic,
  showroom,
  toTitle,
  title: () => title,
  casual,
  speed,
  quality,
  cutTo: id => {
    rig.set(CAMS.findIndex(c => c.id === id));
  },
  S,
  rig,
  pipe,
  shot,
  world,
  traffic: () => traffic,
  hero: () => hero,
  go,
  ready: false,
};
const hot = window.claude?.hot;
try {
  hot?.snapshot?.(() => {
    const p = S.di < DOWN ? S : S.casual; // the saved place is always on the ring
    return { di: p.di, s: p === S && camp?.ramps.on ? camp.ramps.ringS : p.s, clock: S.clock, camp: camp?.career };
  });
} catch {}
const fail = e => {
  console.error(e);
  bar(1, 'Could not start 3D');
  status.line = () => 'This browser could not start WebGL 2. Try a recent Chrome, Edge, Firefox or Safari with graphics acceleration on.';
};
const begin = d =>
  boot(d)
    .then(() => (window.__drive.ready = true))
    .catch(fail);
hot?.ready ? hot.ready(begin) : begin(hot?.data ?? {});
