// Parts as things you could pick up: every level of every part, modelled for the workshop's stand.
import { THREE, Mesher } from './kit.js';
import { PART_IDS } from './career.js';
import { FINISH, material } from './parts3d/kit.js';
import { engine } from './parts3d/engine.js';
import { turbo, nitro } from './parts3d/boost.js';
import { gearbox, tyres } from './parts3d/driveline.js';
import { suspension, brakes } from './parts3d/chassis.js';
import { weight, aero } from './parts3d/body.js';

const BUILD = { engine, turbo, gearbox, tyres, suspension, brakes, weight, aero, nitro };
const made = new Map();
// A prototype is the race part in other metal: violet anodising for the gold and red, bare pale castings for the black ones
const VIOLET = [[0.26, 0.07, 0.62], 0.05, 0.9, 14],
  PALE = ['#c9c4d6', 0, 0.6, 0],
  METAL = new Map([
    [FINISH.gold[0], VIOLET],
    [FINISH.brass[0], VIOLET],
    [FINISH.red[0], VIOLET],
    [FINISH.anoRed[0], VIOLET],
    [FINISH.yellow[0], VIOLET],
    [FINISH.anoBlue[0], FINISH.titan],
    [FINISH.black[0], PALE],
    ['#4a4a55', VIOLET], // the barrel and spokes of the race wheel
    ['#26252d', VIOLET],
  ]);
function prototype(m, build) {
  const set = m.set;
  m.set = (c, ...more) => set.apply(m, METAL.get(c) || [c, ...more]);
  build();
  delete m.set;
}
/**
 * One part at one level (0 factory to 3, 4 the prototype), as named in PART_LEVELS. Made once and kept. Metres, true to size; origin under its middle on
 * the ground, y up, its best side to -z. userData.size is [width, height, depth].
 */
export function piece(part, level) {
  if (!PART_IDS.includes(part)) return null;
  level = Math.max(0, Math.min(4, level | 0));
  const key = part + level;
  if (!made.has(key)) {
    const m = new Mesher();
    if (level === 4) prototype(m, () => BUILD[part](m, 3));
    else BUILD[part](m, level);
    const mesh = m.mesh(material());
    const g = mesh.geometry;
    g.computeBoundingBox();
    const b = g.boundingBox,
      size = b.getSize(new THREE.Vector3());
    // stand it on the ground with its middle over the origin
    g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const group = new THREE.Group();
    // like the cars, a piece is on layer 1: the reflection probe must not see what reads it
    mesh.layers.set(1);
    group.add(mesh);
    group.name = `${part} ${level}`;
    group.userData.size = [size.x, size.y, size.z];
    made.set(key, group);
  }
  return made.get(key);
}
