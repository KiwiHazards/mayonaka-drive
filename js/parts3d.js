// Parts as things you could pick up: every level of every part, modelled for the workshop's stand.
import { THREE, Mesher, nightMaterial } from './kit.js';
import { PART_IDS } from './career.js';

const made = new Map();
let mat = null;
/**
 * One part at one level (0 factory to 3), as named in PART_LEVELS. Made once and kept. Metres, true to size; origin under its middle on
 * the ground, y up, its best side to -z. userData.size is [width, height, depth].
 */
export function piece(part, level) {
  if (!PART_IDS.includes(part)) return null;
  const key = part + level;
  if (!made.has(key)) {
    mat ||= nightMaterial();
    const m = new Mesher(),
      h = 0.2 + 0.1 * level;
    m.set('#b9b3c4', 0.1, 0.6);
    m.box(0, 0, 0, 0.4, h, 0.4);
    const g = new THREE.Group();
    g.add(m.mesh(mat));
    g.userData.size = [0.4, h, 0.4];
    made.set(key, g);
  }
  return made.get(key);
}
