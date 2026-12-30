// Downtown (di 3): joins the streets, the city blocks and the lamps into one world for main.js, and puts the forks in every tunnel.
// Roads, names and signals come from net.js, plots and sky from grid.js. World x, z are the plan's x, y.
import { THREE, Atlas, nightMaterial, lin } from '../kit.js';
import { ROAD, ROADS, SWAP, exits, exitName } from '../net.js';
import { makeGrid, makeLayer, LOOK } from './grid.js';
import { buildStreets } from './streets.js';
import { buildBlocks } from './blocks.js';
import { buildFork } from './forks.js';
import { buildShops } from './quarters/shops.js';
import { buildAvenue } from './avenue.js';
import { aside } from '../seasons.js';
import { hill, level } from '../hills.js';

const DEF = { ...LOOK, road: 'City centre', moon: [-0.5, 0.42, -0.76] };

/** The lamps by 50 m square: near(x, z, r) gives those within r metres. The array is reused. */
function lampGrid(lights, size = 50) {
  const cells = new Map(),
    key = (i, k) => i * 4096 + k,
    out = [];
  for (const l of lights) {
    const k = key(Math.floor(l.x / size), Math.floor(l.z / size));
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(l);
  }
  return (x, z, r) => {
    out.length = 0;
    for (let i = Math.floor((x - r) / size); i <= Math.floor((x + r) / size); i++)
      for (let k = Math.floor((z - r) / size); k <= Math.floor((z + r) / size); k++)
        for (const l of cells.get(key(i, k)) || []) if ((l.x - x) ** 2 + (l.z - z) ** 2 < r * r) out.push(l);
    return out;
  };
}

/** Everything is placed as if the city were level, and lifted on to its hills point by point as it is drawn (js/hills.js, Lifted in grid.js) */
export default () => level(build);

function build() {
  const group = new THREE.Group(),
    mid = new THREE.Group(), // main.js hides a centre barrier here: downtown has none
    grid = makeGrid(),
    lights = [],
    layers = [makeLayer(lights, { atlas: 2048, seed: 539, soft: true }), makeLayer(lights, { atlas: 2048, seed: 462 })],
    streets = buildStreets(layers[0], grid),
    blocks = buildBlocks(layers[1], grid.BLOCKS, grid),
    shops = buildShops(lights);
  for (const l of layers) {
    l.finish();
    group.add(l.group);
  }
  const avenue = aside(() => buildAvenue(grid)); // trees for the seasons, hidden without one
  group.add(shops.group, avenue.group, mid);
  return {
    mid,
    def: DEF,
    path: ROAD.hibiya.path,
    ground: hill, // for smoke, tyre marks and light on the road
    group,
    low: layers[0].group, // the street level: the roof meet leaves it out
    trees: avenue.group,
    rm: streets.roads[0],
    rms: streets.roads,
    lights,
    near: lampGrid(lights),
    live: {
      update(dt, t, info) {
        for (const l of layers) l.hide(info.cam.position, info.far);
        if (avenue.group.visible) avenue.hide(info.cam.position, info.far);
        streets.update(dt, t, info);
        blocks.update(dt, t, info);
        shops.update(info.cam.position);
      },
    },
    sky: DEF.sky.map(lin),
    amb: DEF.amb.map(lin),
    mat: layers[1].mat,
  };
}

/** Dividers and overhead signs in the tunnels at both ends of every road that has them. show(road) shows one road's, show(null) none. */
export function buildForks() {
  const group = new THREE.Group(),
    atlas = new Atlas(1024),
    mat = nightMaterial({ map: atlas.tex, town: true }),
    sets = {};
  for (const R of ROADS) {
    if (R.path.open) continue;
    const set = (sets[R.id] = new THREE.Group());
    set.visible = false;
    group.add(set);
    for (const [at, toward] of [
      [SWAP, -1],
      [R.len - SWAP, 1],
    ]) {
      const [main, branch = main] = exits(R.id, toward);
      if (!main) continue; // a dead end
      set.add(buildFork(R.path, at, { toward, left: exitName(branch), right: exitName(main), atlas, mat }));
    }
  }
  return {
    group,
    show(road) {
      for (const [id, set] of Object.entries(sets)) set.visible = id === road;
    },
  };
}
