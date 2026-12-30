// Where downtown's shops stand: the stretch of frontage each one takes. Pure data and maths, used by the block and street
// builders to leave room, and by shops.js to build them. The shops themselves (name, road, s) are SHOPS in career.js.
import { SHOPS } from '../../career.js';
import { ROAD } from '../../net.js';
import { WALK } from '../../road.js';

const FRONT = WALK + 0.2, // building fronts, as grid.js SET
  SIZE = { garage: { w: 13, d: 10.5 }, dealer: { w: 18, d: 12 } };

/** One lot per downtown garage or dealer (the bar is only a light at the kerb), on the left of its road as s grows (lat negative, where the marker is). face: the block side that looks at the road. */
export const LOTS = SHOPS.filter(q => q.road && !q.far && SIZE[q.kind]).map(shop => {
  const path = ROAD[shop.road].path,
    p = path.pos(shop.s, -FRONT),
    a = path.at(shop.s).a,
    face = Math.abs(Math.sin(a)) > 0.5 ? 's' : 'e';
  return { shop, ...SIZE[shop.kind], x: p.x, z: p.z, face };
});

/** The stretches of a block's face that shops take: [[from, to]] in world x or z */
export function shopSpans(block, face) {
  const along = face.side === 's' || face.side === 'n',
    lo = along ? block.x0 : block.z0,
    hi = along ? block.x1 : block.z1;
  return LOTS.filter(l => {
    const at = along ? l.x : l.z;
    return l.shop.road === face.road && l.face === face.side && at > lo && at < hi;
  }).map(l => {
    const at = along ? l.x : l.z;
    return [at - l.w / 2, at + l.w / 2];
  });
}

/** Is this part of a road's pavement in front of a shop? side as the sign of lat; pad: metres to spare along the road */
export const shopFront = (road, s, side, pad = 0) =>
  side < 0 && LOTS.some(l => l.shop.road === road && Math.abs(l.shop.s - s) < l.w / 2 + pad);
