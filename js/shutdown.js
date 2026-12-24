// Street shutdowns: striped fences, cones and a sign across every side road that an event closes.
// The walls themselves are `streets` in net.js; this is only what you see. Built when such an event starts, thrown away after it.
import { Atlas, Mesher, nightMaterial } from './kit.js';
import { ROAD, DOWN, RING, courseOpen, fences } from './net.js';
import { STREETS } from './districts/roppongi.js';

export function createShutdown(scene) {
  let mat, face, mesh, home;
  /** A row of fences w metres wide across local x, looking at +z */
  function row(m, w) {
    const n = Math.max(2, Math.round(w / 2.5)),
      one = w / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * one - w / 2,
        b = one - 0.24;
      for (const y of [0.42, 0.82])
        for (let k = 0; k < 6; k++)
          m.set(k % 2 ? '#e8e0d4' : '#e02818', k % 2 ? 0.35 : 0.6, 0.2).box(x + (k - 2.5) * (b / 6), y, 0, b / 6, 0.24, 0.07, '');
      for (const e of [-1, 1]) {
        m.set('#4a4650', 0.05, 0.3)
          .bar([x + e * b * 0.42, 0, 0.3], [x + e * b * 0.42, 1.1, 0], 0.06)
          .bar([x + e * b * 0.42, 0, -0.3], [x + e * b * 0.42, 1.1, 0], 0.06);
      }
      m.set('#ffa020', 3).box(x, 1.1, 0, 0.16, 0.18, 0.16);
    }
    for (let x = -w / 2 + 0.6; x < w / 2; x += 1.9) {
      m.move(x, 0, 1.25);
      m.set('#20202a', 0.02).box(0, 0, 0, 0.42, 0.05, 0.42);
      m.set('#ff5a18', 0.5).cyl(0, 0.05, 0, 0.16, 0.1, 0.3, 6);
      m.set('#f4ece0', 0.6).cyl(0, 0.35, 0, 0.1, 0.07, 0.16, 6);
      m.set('#ff5a18', 0.5).cyl(0, 0.51, 0, 0.07, 0.03, 0.18, 6);
      m.pop();
    }
    const board = Math.min(3, w * 0.62);
    m.set('#3a3640', 0.05).box(0, 1.28, -0.3, board + 0.14, board * 0.36 + 0.14, 0.08, '');
    for (const e of [-1, 1]) m.bar([e * board * 0.4, 0, -0.3], [e * board * 0.4, 1.4, -0.3], 0.08);
    m.set('#ffffff', 1, 0, 1).sign(face, 0, 1.35, -0.2, board);
  }
  const show = ev => {
    if (mesh) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh = null;
    }
    if (!ev) return;
    if (!mat) {
      const atlas = new Atlas(256);
      face = atlas.draw(100, 36, c => {
        c.fillStyle = '#f4ece0';
        c.fillRect(0, 0, 100, 36);
        c.fillStyle = '#c81e14';
        c.fillRect(2, 2, 96, 32);
        const w = Atlas.measure('全面通行止', 16);
        for (const k of [0, 1]) Atlas.text(c, '全面通行止', Math.round((100 - w) / 2) + k, 10, '#ffffff', 16);
      });
      mat = nightMaterial({ map: atlas.tex, own: true });
    }
    const m = new Mesher();
    if (ev.course || ev.open)
      for (const f of fences(courseOpen(ev))) {
        m.at(ROAD[f.road].path.frame(f.s + f.dir * 8.7, 0, 0, f.dir > 0 ? 0 : Math.PI));
        row(m, 15.4);
      }
    else
      for (const side of [-1, 1])
        for (const s of STREETS[side])
          if (typeof s === 'number') {
            m.at(ROAD[RING[0]].path.faceRoad(s, side * 11.9, 0.16));
            row(m, 5.8);
          }
    mesh = m.mesh(mat);
    home = ev.course || ev.open ? DOWN : 0;
    scene.add(mesh);
  };
  return {
    show,
    /** All districts share one place in the world: the fences show only in theirs */
    at(di) {
      if (mesh) mesh.visible = di === home;
    },
  };
}
