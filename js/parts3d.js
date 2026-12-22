// Parts as things you could pick up: every level of every part, modelled for the workshop's stand.
import { THREE, Mesher } from './kit.js';
import { PART_IDS } from './career.js';
import { material } from './parts3d/kit.js';
import { engine } from './parts3d/engine.js';
import { turbo, nitro } from './parts3d/boost.js';
import { gearbox, tyres } from './parts3d/driveline.js';
import { suspension, brakes } from './parts3d/chassis.js';
import { weight, aero } from './parts3d/body.js';

const BUILD = { engine, turbo, gearbox, tyres, suspension, brakes, weight, aero, nitro };
const made = new Map();
/**
 * One part at one level (0 factory to 3), as named in PART_LEVELS. Made once and kept. Metres, true to size; origin under its middle on
 * the ground, y up, its best side to -z. userData.size is [width, height, depth].
 */
export function piece(part, level) {
  if (!PART_IDS.includes(part)) return null;
  level = Math.max(0, Math.min(3, level | 0));
  const key = part + level;
  if (!made.has(key)) {
    const m = new Mesher();
    BUILD[part](m, level);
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
