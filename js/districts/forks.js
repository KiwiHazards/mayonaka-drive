// Tunnel forks: a lit divider at lat ±3.75 and overhead signs naming both ways. The shapes are the same in every
// tunnel, so a district can still be swapped unseen; only the lettering differs.
import { THREE, Atlas, Mesher, nightMaterial, glowMaterial } from '../kit.js';

/**
 * at: where the dividers are centred (the swap point). toward: 1 when driving toward +s, -1 toward 0.
 * left {name, jp}: the way for the driver's kerb lane. right {name, jp}: the way for every other lane.
 * Past the dividers hang the plain backs of the signs for drivers coming the other way: the next road's tunnel has the real ones there.
 * atlas, mat: share them between forks.
 */
export function buildFork(path, at, { toward = 1, left, right, atlas = new Atlas(512), mat = nightMaterial({ map: atlas.tex }) }) {
  const m = new Mesher(),
    g = new Mesher(),
    HALF = 20;
  for (const lat of [-3.75, 3.75]) {
    for (let k = -HALF; k < HALF; k += 4) {
      m.at(path.frame(at + k + 2, lat, 0));
      m.set('#6e6670', 0.04, 0.2).box(0, 0, 0, 0.5, 0.7, 4.02, 'd');
      m.set('#ffb040', 2.6).box(0, 0.7, 0, 0.12, 0.08, 3.2);
      for (const sd of [-1, 1]) {
        m.set('#ffc23c', 1.1).box(sd * 0.255, 0.28, -1, 0.02, 0.2, 0.9, '');
        m.set('#ffc23c', 1.1).box(sd * 0.255, 0.28, 1, 0.02, 0.2, 0.9, '');
      }
      g.at(path.frame(at + k + 2, lat, 0))
        .set('#ff9a30', 0.22, 0, 1)
        .quad([-0.9, 0.03, 2], [0.9, 0.03, 2], [0.9, 0.03, -2], [-0.9, 0.03, -2]);
    }
    for (const e of [-1, 1]) {
      // the nose: black and yellow bands and a flashing lamp
      m.at(path.frame(at + e * (HALF + 0.3), lat, 0, e > 0 ? Math.PI : 0));
      for (let i = 0; i < 5; i++) m.set(i % 2 ? '#18141c' : '#ffc23c', i % 2 ? 0 : 1.2).box(0, i * 0.22, 0, 0.62, 0.22, 0.6);
      m.set('#ff8a10', 4, 0, 4, lat > 0 ? 0.5 : 0).box(0, 1.1, 0, 0.3, 0.24, 0.3);
    }
  }
  // struck twice a pixel apart, so thin strokes survive distance
  const text = (s, color, size) =>
    atlas.draw(Atlas.measure(s, size) + 3, size + 3, c => {
      Atlas.text(c, s, 1, 1, color, size);
      Atlas.text(c, s, 2, 1, color, size);
    });
  const names = [left, right].map(w => [text(w.jp, '#ffffff', 16), text(w.name, '#ffffff', 12)]);
  const signs = [70, 40].flatMap(back => [
    [back, toward],
    [back, -toward],
  ]);
  for (const [back, way] of signs) {
    // local +x is the driver's right, +z faces the driver
    m.at(path.frame(at - way * (HALF + back), 0, 0, way > 0 ? 0 : Math.PI));
    for (const [i, x, w] of [
      [0, -4.9, 3.4],
      [1, 1.6, 6.4],
    ]) {
      m.set('#d8dce0', 0.5).box(x, 5.2, 0, w, 1.2, 0.08, '');
      m.set('#2a2830').bar([x, 6.4, -0.02], [x, 6.6, -0.02], 0.08);
      if (way !== toward) continue;
      m.set('#14684a', 0.55).quad(
        [x - w / 2 + 0.05, 5.25, 0.05],
        [x + w / 2 - 0.05, 5.25, 0.05],
        [x + w / 2 - 0.05, 6.35, 0.05],
        [x - w / 2 + 0.05, 6.35, 0.05],
      );
      const [jp, en] = names[i],
        cx = x + 0.3;
      m.set('#ffffff', 1.2, 0, 1);
      m.sign(jp, cx, 5.63, 0.07, Math.min(w - 0.9, (0.74 * jp.w) / jp.h), 0.74);
      m.sign(en, cx, 5.24, 0.07, Math.min(w - 0.9, (0.42 * en.w) / en.h), 0.42);
      m.set('#ffe070', 1.6);
      m.move(x - w / 2 + 0.42, 5.7, 0.07, 0, 0, i ? 0 : (3 * Math.PI) / 4);
      m.quad([-0.07, -0.3, 0], [0.07, -0.3, 0], [0.07, 0.08, 0], [-0.07, 0.08, 0]).tri([-0.2, 0.05, 0], [0.2, 0.05, 0], [0, 0.34, 0]);
      m.pop();
    }
  }
  const group = new THREE.Group();
  group.add(m.mesh(mat));
  const glow = g.mesh(glowMaterial());
  glow.renderOrder = 10;
  group.add(glow);
  return group;
}
