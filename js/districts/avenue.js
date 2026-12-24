// The ginkgo avenue on Yasukuni-dori, out in every season and only then (js/seasons.js): without a season the street is bare
// pavement, as it was. One set of trees: their colour, and in winter their bareness and snow, come from the world material
// (leaves carry a quarter on their mode, see kit.js). Nothing here lights a lamp.
import { THREE, V3, rng, lerp, pick } from '../kit.js';
import { TUN } from '../road.js';
import { makeLayer, SET } from './grid.js';
import { between } from './junction.js';
import { shopFront } from './quarters/shoplots.js';
import { atMouth } from './mouth.js';

const TAU = Math.PI * 2,
  UP = 0.16,
  LAT = 9.5,
  GAP = 13,
  LEAF = [0.62, 0.62, 0.62];

export function buildAvenue(grid) {
  const layer = makeLayer([], { atlas: 256, seed: 31 }),
    r = rng(3110),
    { atlas } = layer;
  const tiles = [0, 1, 2].map(() =>
    atlas.draw(56, 56, g => {
      for (let i = 0; i < 210; i++) {
        const a = r() * TAU,
          q = Math.sqrt(r()) * 25,
          x = 28 + Math.cos(a) * q,
          y = 28 + Math.sin(a) * q * 0.9;
        g.fillStyle = pick(r, y > 30 ? ['#ffd24a', '#ffb42a', '#ffe07a', '#f0982a'] : ['#e8a024', '#c87818', '#ffc238', '#a85a14']);
        g.fillRect(Math.round(x), Math.round(y), 3, 2);
        g.fillRect(Math.round(x) + 1, Math.round(y) - 1, 1, 4);
      }
    }),
  );
  const BLOB = new THREE.IcosahedronGeometry(1, 0);
  const tree = (m, h) => {
    m.set('#6a4c38', 0.14).cyl(0, UP, 0, 0.16, 0.08, h * 0.55, 6, false);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.6 + r();
      m.bar([0, h * (0.36 + i * 0.1), 0], [Math.cos(a), h * (0.52 + i * 0.1), Math.sin(a)], 0.06);
    }
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1,
        q = 0.45 - i * 0.12;
      m.set(['#b87818', '#d89426', '#c88822'][i], [0.34, 0.28, 0.2][i], 0, 0.25);
      m.geo(
        BLOB,
        new THREE.Matrix4().compose(
          V3(Math.cos(a) * q, h * (0.55 + i * 0.15), Math.sin(a) * q),
          new THREE.Quaternion(),
          V3(1.0 - i * 0.18, 0.8, 1.0 - i * 0.18),
        ),
      );
    }
    for (let i = 0; i < 11; i++) {
      const t = i / 10,
        a = i * 2.4,
        q = 1.3 * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.72)),
        s = 1.85 - t * 0.5;
      m.move(Math.cos(a) * q, h * lerp(0.44, 1, t) - s / 2, Math.sin(a) * q, Math.PI / 2 - a + (r() - 0.5), (r() - 0.5) * 0.7);
      m.set(LEAF, lerp(0.9, 0.3, t), 0, 1.25).sign(tiles[i % 3], 0, 0, 0, s, s, true);
      m.pop();
    }
  };
  const road = grid.ROADS.find(x => x.id === 'yasukuni');
  for (const { a, b } of between(grid, road, SET + 4)) {
    const lo = Math.max(a, TUN + 8),
      hi = Math.min(b, road.path.len - TUN - 8);
    for (const side of [-1, 1])
      for (let s = lo + (side > 0 ? 7 : 2); s < hi - 1; s += GAP) {
        if (shopFront(road.id, s, side, 3) || atMouth(road.id, s, side, 4)) continue;
        const p = road.path.pos(s, side * LAT),
          m = layer.solid(p.x, p.z).at(road.path.frame(s, side * LAT, 0));
        tree(m, 6.2 + r() * 1.4);
        const g = layer.haze(p.x, p.z).at(road.path.frame(s, side * LAT, 0));
        g.set('#ffb840', 0.22, 0, 1).quad([-2.2, UP + 0.03, 2.2], [2.2, UP + 0.03, 2.2], [2.2, UP + 0.03, -2.2], [-2.2, UP + 0.03, -2.2]);
      }
  }
  layer.finish();
  layer.group.visible = false;
  return layer;
}
