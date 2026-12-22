// Tunnel forks: overhead signs naming both ways; the lane you are in picks the way. The shapes are the same in every
// tunnel, so a district can still be swapped unseen; only the lettering differs.
import { THREE, Atlas, Mesher, nightMaterial } from '../kit.js';

/**
 * at: the swap point. toward: 1 when driving toward +s, -1 toward 0.
 * left {name, jp}: the way for the driver's kerb lane. right {name, jp}: the way for every other lane.
 * Past it hang the plain backs of the signs for drivers coming the other way: the next road's tunnel has the real ones there.
 * atlas, mat: share them between forks.
 */
export function buildFork(path, at, { toward = 1, left, right, atlas = new Atlas(512), mat = nightMaterial({ map: atlas.tex }) }) {
  const m = new Mesher(),
    HALF = 20;
  // one picture per board, arrow and lettering included: surfaces laid a centimetre apart would flicker at a distance.
  // Letters are struck twice a pixel apart, so thin strokes survive.
  const board = (way, w, h, turn) =>
    atlas.draw(w, h, c => {
      const say = (s, x, y, size) => [0, 1].forEach(k => Atlas.text(c, s, x + k, y, '#ffffff', size));
      c.fillStyle = '#d8e4e0';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#0c5038';
      c.fillRect(1, 1, w - 2, h - 2);
      c.save();
      c.translate(13, h / 2);
      c.rotate(turn);
      c.fillStyle = '#ffe070';
      c.fillRect(-2, -2, 4, 13);
      c.beginPath();
      c.moveTo(-7, -1);
      c.lineTo(7, -1);
      c.lineTo(0, -12);
      c.fill();
      c.restore();
      const middle = (s, size) => Math.round(24 + (w - 28 - Atlas.measure(s, size)) / 2);
      say(way.jp, middle(way.jp, 16), 3, 16);
      say(way.name, middle(way.name, 12), 22, 12);
    });
  const faces = [board(left, 102, 36, -Math.PI / 4), board(right, 192, 36, 0)];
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
      m.set('#2c3a38', 0.05).quad([x + w / 2, 5.2, -0.04], [x - w / 2, 5.2, -0.04], [x - w / 2, 6.4, -0.04], [x + w / 2, 6.4, -0.04]);
      for (const k of [-0.3, 0.3]) m.set('#2a2830').bar([x + k * w, 6.35, -0.08], [x + k * w, 6.6, -0.08], 0.08);
      // the face towards nobody is plain too
      if (way === toward) m.set('#ffffff', 1.1, 0, 1).sign(faces[i], x, 5.2, 0.04, w, 1.2);
      else m.set('#2c3a38', 0.05).quad([x - w / 2, 5.2, 0.04], [x + w / 2, 5.2, 0.04], [x + w / 2, 6.4, 0.04], [x - w / 2, 6.4, 0.04]);
    }
  }
  const group = new THREE.Group();
  group.add(m.mesh(mat));
  return group;
}
