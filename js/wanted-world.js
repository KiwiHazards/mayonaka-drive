// The two police boxes downtown and the notice board beside each (campaign only): from wanted level 3 the board shows
// your car's shape and colour. One picture drawn on a canvas, not a model, and painted again only when your car, its
// paint, your level or your sum changes. Built once, the first time downtown stands; one draw call each, and none when
// the box is far away. Nothing here flashes: the red lamp over the door is steady. Where they stand: BOXES in js/wanted.js.
import { THREE, Mesher, Atlas, nightMaterial } from './kit.js';
import { ROAD, DOWN } from './net.js';
import { aside } from './seasons.js';
import { BOXES, hasPoster } from './wanted.js';

const SEEN = 260, // metres: further off a box is not drawn
  BW = 192, // the board's picture, pixels
  BH = 160;

/** One box with its notice board. x: along the kerb, y up, +z towards the road; the middle of its floor is at 0 */
function build(m, sign, board) {
  const WALL = '#d6d0c2',
    TRIM = '#39404e',
    wall = (x0, x1, y0, y1) => m.box((x0 + x1) / 2, y0, 0.92, x1 - x0, y1 - y0, 0.16);
  m.set('#4a4c58', 0, 0.1).box(0, 0, 0, 3.1, 0.12, 2.1);
  // three walls, and the front in pieces round the window and the door
  m.set(WALL, 0.02, 0.15).box(0, 0.12, -0.9, 3, 2.5, 0.2).box(-1.4, 0.12, 0.02, 0.2, 2.5, 1.64).box(1.4, 0.12, 0.02, 0.2, 2.5, 1.64);
  wall(-1.5, -1.3, 0.46, 2.62);
  wall(-1.3, -0.4, 0.46, 1);
  wall(-1.3, -0.4, 1.85, 2.62);
  wall(-0.4, -0.2, 0.46, 2.62);
  wall(1.1, 1.5, 0.46, 2.62);
  // a skirt of dark tiles under the front, a little proud of the wall: it is the wall there, nothing lies behind it
  m.set('#3a4258', 0, 0.35).box(-0.85, 0.12, 0.94, 1.3, 0.34, 0.2).box(1.3, 0.12, 0.94, 0.4, 0.34, 0.2);
  m.set(WALL, 0.02, 0.15);
  // over the door: its front is the sign, one picture
  m.box(0.45, 2.17, 0.92, 1.3, 0.45, 0.16, 'b');
  m.set([1, 1, 1], 0.8, 0, 1, 0).quad([-0.2, 2.17, 1], [1.1, 2.17, 1], [1.1, 2.62, 1], [-0.2, 2.62, 1], sign.uv);
  // the lit room: its three walls from inside, the window, a desk
  m.set('#f1dfb4', 0.5)
    .quad([-1.28, 0.12, -0.78], [1.28, 0.12, -0.78], [1.28, 2.5, -0.78], [-1.28, 2.5, -0.78])
    .quad([-1.28, 0.12, 0.84], [-1.28, 0.12, -0.78], [-1.28, 2.5, -0.78], [-1.28, 2.5, 0.84])
    .quad([1.28, 0.12, -0.78], [1.28, 0.12, 0.84], [1.28, 2.5, 0.84], [1.28, 2.5, -0.78]);
  m.set('#ffe9b8', 0.85).quad([-1.3, 1, 0.92], [-0.4, 1, 0.92], [-0.4, 1.85, 0.92], [-1.3, 1.85, 0.92]);
  m.set(TRIM, 0, 0.2).box(-0.85, 1.4, 0.93, 0.9, 0.05, 0.05).box(-0.85, 1, 0.93, 0.05, 0.85, 0.05);
  m.set('#9a7448', 0.16).box(0.5, 0.12, -0.3, 1.1, 0.72, 0.5);
  m.set('#33415f', 0.1).box(0.5, 0.12, -0.7, 0.44, 1.08, 0.1);
  // the flat roof and the red lamp on its edge, over the door
  m.set(TRIM, 0, 0.2).box(0, 2.62, 0.1, 3.4, 0.16, 2.5);
  m.set('#20222c', 0, 0.3).box(0.45, 2.78, 1.16, 0.22, 0.06, 0.22);
  m.set('#ff2a1c', 2.6).cyl(0.45, 2.84, 1.16, 0.11, 0.09, 0.2, 10);
  // the notice board on its two posts, with a small roof and a lamp under it. Its face is one picture
  const bx = 2.52;
  m.set('#6f7884', 0.02, 0.5)
    .box(bx - 0.7, 0, 0.85, 0.08, 2.16, 0.08)
    .box(bx + 0.7, 0, 0.85, 0.08, 2.16, 0.08);
  m.set('#27332f', 0, 0.1).box(bx, 0.85, 0.85, 1.5, 1.25, 0.08, 'b');
  m.set(TRIM, 0, 0.2).box(bx, 2.1, 0.92, 1.66, 0.06, 0.34);
  m.set('#fff0c8', 2).box(bx, 2.05, 1.04, 1.1, 0.04, 0.05);
  m.set([1, 1, 1], 0.6, 0, 1, 0).quad(
    [bx - 0.75, 0.85, 0.89],
    [bx + 0.75, 0.85, 0.89],
    [bx + 0.75, 2.1, 0.89],
    [bx - 0.75, 2.1, 0.89],
    board.uv,
  );
}

/** Road safety week: what hangs there for a driver nobody is looking for */
function notice(g) {
  g.fillStyle = '#efe6cf';
  g.fillRect(0, 0, BW, BH);
  g.fillStyle = '#1f4fa8';
  g.fillRect(0, 0, BW, 40);
  Atlas.text(g, '交通安全', (BW - Atlas.measure('交通安全', 28)) >> 1, 6, '#f6f1e2', 28);
  // a crossing and a green lamp
  g.fillStyle = '#39404e';
  g.fillRect(24, 62, 144, 46);
  g.fillStyle = '#f6f1e2';
  for (let i = 0; i < 7; i++) g.fillRect(34 + i * 19, 68, 10, 34);
  g.fillStyle = '#2f9e52';
  g.fillRect(84, 46, 24, 12);
  Atlas.text(g, 'Drive safely', (BW - Atlas.measure('Drive safely', 16)) >> 1, 118, '#1f2a44', 16);
  Atlas.text(g, 'ゆっくり走ろう', (BW - Atlas.measure('ゆっくり走ろう', 14)) >> 1, 138, '#1f4fa8', 14);
}
/** The wanted notice. S: the car's Shell (js/cars.js), paint: its colour, words: "white Tsubame", sum: the bounty in all */
function poster(g, S, paint, words, sum) {
  g.fillStyle = '#efe6cf';
  g.fillRect(0, 0, BW, BH);
  g.fillStyle = '#b01c22';
  g.fillRect(0, 0, BW, 38);
  Atlas.text(g, '手配車両', (BW - Atlas.measure('手配車両', 28)) >> 1, 5, '#f6f1e2', 28);
  // the car from the side, as long as the paper allows: nose to the left
  const k = 168 / (S.ZR - S.ZF),
    G = S.g,
    X = z => 12 + (z - S.ZF) * k,
    Y = y => 106 - y * k,
    mix = (a, b, t) => a + (b - a) * t,
    // the body's top, with the roof over it
    top = z =>
      z <= G.zb[0] || z >= G.zb[1]
        ? S.Y(z)
        : z < G.zt[0]
          ? mix(S.Y(G.zb[0]), G.yt(G.zt[0]), (z - G.zb[0]) / (G.zt[0] - G.zb[0]))
          : z <= G.zt[1]
            ? G.yt(z)
            : mix(G.yt(G.zt[1]), S.Y(G.zb[1]), (z - G.zt[1]) / (G.zb[1] - G.zt[1])),
    body = new Path2D();
  body.moveTo(X(S.ZF), Y(S.sill));
  for (let i = 0; i <= 84; i++) {
    const z = mix(S.ZF, S.ZR, i / 84);
    body.lineTo(X(z), Y(top(z)));
  }
  body.lineTo(X(S.ZR), Y(S.sill));
  for (const q of [...S.axles].sort((a, b) => b - a)) {
    body.lineTo(X(q + S.arch), Y(S.sill));
    body.arc(X(q), Y(S.hub), S.arch * k, 0, Math.PI, true);
    body.lineTo(X(q - S.arch), Y(S.sill));
  }
  body.closePath();
  g.lineJoin = 'round';
  g.strokeStyle = '#1a1620';
  g.lineWidth = 4;
  g.stroke(body);
  g.fillStyle = paint;
  g.fill(body);
  // the side glass, a little inside the roof's line
  g.fillStyle = '#1b2233';
  g.beginPath();
  g.moveTo(X(G.zb[0]) + 5, Y(S.Y(G.zb[0])) - 1);
  g.lineTo(X(G.zt[0]) + 3, Y(G.yt(G.zt[0])) + 3);
  g.lineTo(X(G.zt[1]) - 3, Y(G.yt(G.zt[1])) + 3);
  g.lineTo(X(G.zb[1]) - 5, Y(S.Y(G.zb[1])) - 1);
  g.fill();
  for (const [r, colour] of [
    [S.hub * k, '#1a1620'],
    [S.hub * k * 0.5, '#9aa3ad'],
  ]) {
    g.fillStyle = colour;
    for (const q of S.axles) {
      g.beginPath();
      g.arc(X(q), Y(S.hub), r, 0, Math.PI * 2);
      g.fill();
    }
  }
  const name = words.toUpperCase(),
    size = Atlas.measure(name, 16) > BW - 12 ? 12 : 16;
  Atlas.text(g, name, (BW - Atlas.measure(name, size)) >> 1, 114, '#1a1620', size);
  const yen = '¥' + sum.toLocaleString('en'),
    w = Atlas.measure('懸賞金', 16) + 8 + Atlas.measure(yen, 16);
  Atlas.text(g, '懸賞金', (BW - w) >> 1, 136, '#b01c22', 16);
  Atlas.text(g, yen, ((BW - w) >> 1) + Atlas.measure('懸賞金', 16) + 8, 136, '#b01c22', 16);
}

/** camp: the Campaign. car: { paint(): '#hex', words(): 'white Tsubame' } of the car in the save */
export function createWantedWorld(camp, car) {
  const { E } = camp,
    here = new THREE.Vector3(),
    shown = { on: null, car: '', paint: '', sum: 0 }; // what the board shows
  let atlas = null,
    rect = null,
    boxes = null,
    tick = 0;
  function raise(world) {
    aside(() => {
      atlas = new Atlas(256);
      rect = atlas.draw(BW, BH, notice);
      const sign = atlas.draw(104, 36, g => {
          g.fillStyle = '#16244e';
          g.fillRect(0, 0, 104, 36);
          Atlas.text(g, '交番', 8, 6, '#f6f1e2', 24);
          Atlas.text(g, 'KOBAN', 60, 13, '#f2c84a', 12);
        }),
        mat = nightMaterial({ map: atlas.tex });
      boxes = BOXES.map(b => {
        const m = new Mesher(),
          R = ROAD[b.road],
          tilt = Math.abs(R.path.slope(b.s)) * 1.55; // on a hill it stands level on a stone foot
        build(m, sign, rect);
        if (tilt > 0.01) m.set('#4a4c58', 0, 0.1).box(0, -2 * tilt - 0.05, 0, 3.1, 2 * tilt + 0.05, 2.1);
        const mesh = m.mesh(mat);
        mesh.name = b.id;
        mesh.matrixAutoUpdate = false;
        mesh.matrix.copy(R.path.faceRoad(b.s, b.lat, tilt > 0.01 ? tilt * 0.8 : 0));
        world.group.add(mesh);
        mesh.updateMatrixWorld(true);
        const p = R.path.pos(b.s, b.lat);
        return { mesh, x: p.x, z: p.z };
      });
    });
  }
  /** The board's picture again, when what it shows is no longer true */
  function paint() {
    const state = camp.career.state,
      on = hasPoster(state),
      hex = on ? car.paint() : '',
      sum = on ? state.wanted.total : 0;
    if (on === shown.on && (!on || (state.current === shown.car && hex === shown.paint && sum === shown.sum))) return;
    const S = on && E.hero()?.parts?.S;
    if (on && !S) return;
    Object.assign(shown, { on, car: on ? state.current : '', paint: hex, sum });
    const g = atlas.g;
    g.save();
    g.translate(rect.x, rect.y);
    g.beginPath();
    g.rect(0, 0, BW, BH);
    g.clip();
    g.imageSmoothingEnabled = false;
    if (on) poster(g, S, hex, car.words(), sum);
    else notice(g);
    g.restore();
    atlas.tex.needsUpdate = true;
  }
  return {
    /** Builds them, if downtown stands and they do not yet (a test calls it; the game does when you first drive there) */
    raise() {
      const world = E.worlds()[DOWN];
      if (world && !boxes) raise(world);
      return !!boxes;
    },
    /** Twice a second while you are downtown: nothing is made but for a new picture */
    step(dt) {
      if ((tick -= dt) > 0) return;
      tick = 0.5;
      if (E.S.di !== DOWN || !this.raise()) return;
      const b = camp.body;
      camp.path.pos(b.s, b.lat, 0, here);
      let near = false;
      for (const k of boxes) {
        k.mesh.visible = Math.hypot(k.x - here.x, k.z - here.z) < SEEN;
        near ||= k.mesh.visible;
      }
      // your own car is in the hero's place: not a borrowed one, a police car or the school's
      if (near && camp.mode === 'roam' && !camp.ev && !camp.jump.on && !camp.tdrive.on && !camp.school.on) paint();
    },
    get boxes() {
      return boxes;
    },
    /** What the board shows: null before it is drawn, false the road safety notice, true your car */
    get shows() {
      return shown.on;
    },
    /** For a test: the board as a picture */
    picture() {
      if (!atlas) return null;
      const c = document.createElement('canvas');
      c.width = BW;
      c.height = BH;
      c.getContext('2d').drawImage(atlas.cv, rect.x, rect.y, BW, BH, 0, 0, BW, BH);
      return c;
    },
  };
}
