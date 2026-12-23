// What stands beside the pass: lamps with moths round them, mirrors and signs at the bends, the closed tea house, a shrine gate up its
// steps, one row of vending machines, the rock shed and the lookout at the top. Uses the kit in js/kit.js; heights come from the road.
import { THREE, U, V3, Atlas, lin, rng } from '../kit.js';
import { TUN, light } from '../road.js';
import { path, half, HAIRPINS, PLACE } from '../passroad.js';
import { land, wall } from './passland.js';

const SODIUM = '#ff9a3c',
  { shed, tea, shrine, vending, park } = PLACE,
  M4 = () => new THREE.Matrix4();
/** The few lamps there are: [s, side] */
const LAMPS = [
  [352, 1],
  [640, 1],
  [936, 1],
  [1106, 1],
  [1277, -1],
  [1543, 1],
  [1764, -1],
  [1986, 1],
  [2146, 1],
  [2262, -1],
  [2470, 1],
  [2905, 1],
  [3118, 1],
];
export function buildPlaces(ctx, shine) {
  const { chunks, glows, lights, atlas } = ctx,
    r = rng(23),
    keep = [], // [x, z, metres] where nothing grows
    blocks = [], // boxes for the camera test: [x, z, radius, height, name]
    moths = [],
    /** Something at s, `out` metres beyond the edge of the road, whose +z looks at the road */
    by = (s, side, out, y = 0) => path.faceRoad(s, side * (half(s, side) + out), y),
    spot = (s, side, out, rad, h, name) => {
      const p = path.pos(s, side * (half(s, side) + out), 0);
      keep.push([p.x, p.z, rad + 2.4]);
      if (h) blocks.push([p.x, p.z, rad, p.y + h, name]);
      return p;
    };

  for (let s = 150; s < TUN; s += 8) {
    const p = path.at(s);
    keep.push([p.x, p.z, 14]); // no roots through the roof of the tunnel
  }
  // ---------- lamps ----------
  const bulb = lin(SODIUM);
  function lamp(s, side, { arm = 1.6, H = 6.2, out = 0.55, power = 2.5 } = {}) {
    const up = wall(s, side) > 1 ? wall(s, side) - 0.1 : 0,
      o = out + (up ? 0.4 : 0),
      m = chunks.at(s).at(by(s, side, o, up));
    H -= up;
    m.set('#4a3a34', 0, 0.05).cyl(0, -0.5, 0, 0.14, 0.1, H + 0.9, 7);
    m.set('#3a3842', 0, 0.2)
      .bar([0, H - 0.1, 0], [0, H + 0.12, arm], 0.06)
      .bar([0, H - 0.8, 0], [0, H, arm * 0.6], 0.04);
    m.set('#4b5a50', 0, 0.2).cyl(0, H - 0.02, arm, 0.34, 0.1, 0.24, 10);
    m.set(
      bulb.map(v => v * 0.8 + 0.2),
      7,
    ).cyl(0, H - 0.16, arm, 0.1, 0.13, 0.15, 8);
    m.quad([-0.13, H - 0.17, arm + 0.13], [-0.13, H - 0.17, arm - 0.13], [0.13, H - 0.17, arm - 0.13], [0.13, H - 0.17, arm + 0.13]);
    glows
      .at(s)
      .at(by(s, side, o, up))
      .set(bulb, 0.15, 1)
      .cyl(0, -up + 0.05, arm, 3.4, 0.2, H + up - 0.25, 14, false);
    light(lights, path, s, side * (half(s, side) + o - arm), H + up - 0.25, { color: SODIUM, reach: 30, power, down: 0.85 });
    const p = path.pos(s, side * (half(s, side) + o - arm), H + up - 0.2);
    for (let i = 0; i < 9; i++) moths.push(p.x, p.y, p.z, r());
  }
  LAMPS.forEach(([s, side]) => lamp(s, side));

  // ---------- poles and wires along the open stretches ----------
  for (const [a, b, side] of [
    [330, 880, -1],
    [2316, 2540, -1],
    [2700, 2880, -1],
    [980, 1100, 1],
  ]) {
    let was = null;
    for (let s = a; s <= b; s += 34) {
      const w = wall(s, side),
        p = path.pos(s, side * (half(s, side) + 2.1), 0),
        y = land(p.x, p.z)[0] - p.y,
        m = chunks.at(s).at(by(s, side, 2.1, y)),
        H = 8.2;
      if (w < 1) {
        was = null;
        continue;
      }
      m.set('#5a554f', 0, 0.05).cyl(0, -0.8, 0, 0.16, 0.11, H + 0.8, 7);
      m.set('#3b3a42').box(0, H - 0.8, 0, 0.1, 0.1, 1.7, '');
      m.set('#6a6d74', 0, 0.2)
        .box(0, H - 0.72, -0.75, 0.09, 0.18, 0.09, '')
        .box(0, H - 0.72, 0.75, 0.09, 0.18, 0.09, '');
      if ((s / 34) % 3 < 1) m.set('#3f444c', 0, 0.2).cyl(0, H - 2.3, 0.36, 0.24, 0.24, 0.8, 9);
      const end = [-0.75, 0.75].map(z => V3(0, H - 0.52, z).applyMatrix4(m.M));
      if (was) {
        const wire = chunks.at(s).at(M4()).set('#0b0b12');
        end.forEach((e, i) => {
          const f = was[i],
            pts = [];
          for (let t = 0; t <= 1.001; t += 0.2)
            pts.push([f.x + (e.x - f.x) * t, f.y + (e.y - f.y) * t - 4 * 0.7 * t * (1 - t), f.z + (e.z - f.z) * t]);
          wire.tube(pts, 0.018, 3);
        });
      }
      was = end;
    }
  }

  // ---------- bends: chevrons, numbers and mirrors ----------
  const chevron = dir =>
    atlas.draw(48, 48, g => {
      g.fillStyle = '#f6b81a';
      g.fillRect(0, 0, 48, 48);
      g.fillStyle = '#17120f';
      for (let y = 0; y < 48; y++) {
        const x = 24 - Math.abs(24 - y) + 6;
        g.fillRect(dir > 0 ? x : 48 - x - 15, y, 15, 1);
      }
    });
  const arrow = { 1: chevron(1), [-1]: chevron(-1) };
  const plate = (text, sub, bg, fg = '#f2f4ee', size = 48) => atlas.sign(text, { fg, bg, frame: fg, size, pad: 7, sub, subSize: 16 });
  HAIRPINS.forEach(([mid, dir, a, b], n) => {
    const side = -dir;
    for (let s = a - 4; s <= b + 4; s += 7.5) {
      if (Math.abs(s - mid) < 3) continue;
      const m = chunks.at(s).at(by(s, side, 0.62));
      m.set('#7b7f88', 0, 0.2).box(0, -0.4, 0, 0.08, 1.7, 0.06);
      m.set('#ffffff', 0.1, 0, 1).sign(arrow[side * dir > 0 ? 1 : -1], 0, 1.0, 0.06, 0.82);
      m.set('#5b5f68').box(0, 1.0, 0, 0.84, 0.82, 0.05, 'b');
    }
    // the mirror: you see round the bend in it, or at least that something is coming
    const m = chunks.at(mid).at(by(mid, side, 0.95));
    m.set('#e8641c', 0.03, 0.2).cyl(0, -0.4, 0, 0.055, 0.055, 3.3, 8);
    m.set('#e8641c', 0.06, 0.2);
    {
      m.move(0, 2.75, 0.12, 0, 0.12);
      m.push(M4().makeRotationX(Math.PI / 2))
        .cyl(0, -0.06, 0, 0.62, 0.58, 0.12, 20, true)
        .pop();
      m.set('#8fa0c8', 0.05, 0.95)
        .push(M4().makeRotationX(Math.PI / 2))
        .cyl(0, 0.06, 0, 0.53, 0.25, 0.09, 20, true)
        .pop();
      m.pop();
    }
    // the bends are named after the old syllable song, as on such roads
    const q = a - 30,
      sd = -1,
      k = chunks.at(q).at(by(q, sd, 0.75).multiply(M4().makeRotationY(1.15)));
    k.set('#80848c', 0, 0.2).box(0, -0.6, -0.05, 0.09, 2.5, 0.06);
    k.set('#ffffff', 0.13, 0, 1).sign(plate('いろはにほへ'[n], `${n + 1}/${HAIRPINS.length}`, '#174a7c'), 0, 1.5, 0, 0.95);
  });
  const board = (s, side, rect, w, y = 1.5, turn = 1.1, out = 0.8) => {
    const m = chunks.at(s).at(by(s, side, out).multiply(M4().makeRotationY(-side * turn)));
    const h = (w * rect.h) / rect.w;
    m.set('#80848c', 0, 0.2).box(0, -0.6, -0.05, 0.09, y + h + 0.5, 0.06);
    if (w > 1.6) m.box(-w * 0.35, -0.6, -0.05, 0.09, y + h + 0.5, 0.06).box(w * 0.35, -0.6, -0.05, 0.09, y + h + 0.5, 0.06);
    m.set('#ffffff', 0.13, 0, 1).sign(rect, 0, y, 0, w);
    m.set('#3c3f48').quad([w / 2, y, -0.02], [-w / 2, y, -0.02], [-w / 2, y + h, -0.02], [w / 2, y + h, -0.02]);
  };
  const diamond = paint =>
    atlas.draw(72, 72, g => {
      g.translate(36, 36);
      g.rotate(Math.PI / 4);
      g.fillStyle = '#1a1510';
      g.fillRect(-25, -25, 50, 50);
      g.fillStyle = '#f5bd1e';
      g.fillRect(-23, -23, 46, 46);
      g.rotate(-Math.PI / 4);
      g.fillStyle = g.strokeStyle = '#1a1510';
      paint(g);
    });
  const small = s => atlas.sign(s, { fg: '#1b1a20', bg: '#efece2', frame: '#1b1a20', size: 16, pad: 4 });
  const two = (s, rect, text, side = -1) => {
    board(s, side, rect, 1.15, 1.75);
    board(s, side, small(text), 1.05, 1.42);
  };
  two(
    TUN + 14,
    diamond(g => {
      for (const d of [-1, 1]) {
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(d * 13, 17);
        g.lineTo(d * 13, 5);
        g.lineTo(d * 6, -5);
        g.lineTo(d * 6, -17);
        g.stroke();
      }
    }),
    '幅員減少',
  );
  two(
    2486,
    diamond(g => {
      g.beginPath();
      g.moveTo(-17, 16);
      g.lineTo(-17, -16);
      g.lineTo(-6, -8);
      g.lineTo(2, 16);
      g.fill();
      for (const [x, y, q] of [
        [6, -9, 5],
        [11, 2, 6],
        [9, 12, 5],
      ])
        g.fillRect(x - q / 2, y - q / 2, q, q);
    }),
    '落石注意',
  );
  board(
    372,
    1,
    atlas.sign('月見峠', { fg: '#f2f4ee', bg: '#174a7c', frame: '#f2f4ee', size: 32, pad: 9, sub: 'TSUKIMI PASS', subSize: 16 }),
    2.6,
    1.9,
    0.75,
    1.5,
  );
  board(900, 1, atlas.sign('急カーブ', { fg: '#1a1510', bg: '#f5bd1e', frame: '#1a1510', size: 24, pad: 6 }), 1.7);
  board(2316, -1, small('スリップ注意'), 1.5);

  // ---------- the old plaque over the tunnel ----------
  {
    const m = chunks.at(TUN + 1).at(path.frame(TUN, 0, 0, Math.PI).multiply(M4()));
    m.set('#57545f').box(0, 7.35, 0.1, 6.4, 1.55, 0.3, '');
    m.set('#ffffff', 0.16, 0, 1).sign(
      atlas.sign('月見隧道', { fg: '#cfc6b0', bg: '#2c2a30', frame: '#8d8778', size: 32, pad: 8 }),
      0,
      7.45,
      0.27,
      5.2,
    );
    light(lights, path, TUN + 5, 0, 7.6, { color: '#ffae5a', reach: 20, power: 1.1 });
  }

  // ---------- the rock shed ----------
  {
    const H = 5.4; // the hill is on the left
    for (let s = shed[0]; s < shed[1]; s += 5) {
      const m = chunks.at(s).at(M4()),
        q = (x, y, at) => {
          const p = path.pos(at, x, y);
          return [p.x, p.y, p.z];
        },
        e = s + 5,
        l = -half(s, -1) - 0.4,
        rr = half(s, 1) + 1.5;
      m.set('#5c5960', 0, 0.05).quad(q(l, H, s), q(rr, H, s), q(rr, H, e), q(l, H, e)); // ceiling, seen from below
      m.set('#343a34').quad(q(l - 3, H + 0.95, s), q(l - 3, H + 0.95, e), q(rr + 0.4, H + 0.6, e), q(rr + 0.4, H + 0.6, s)); // roof
      m.set('#6d6a70')
        .quad(q(rr + 0.4, H - 0.35, s), q(rr + 0.4, H - 0.35, e), q(rr + 0.4, H + 0.6, e), q(rr + 0.4, H + 0.6, s))
        .quad(q(rr, H - 0.35, e), q(rr, H - 0.35, s), q(rr, H, s), q(rr, H, e))
        .quad(q(rr, H - 0.35, s), q(rr, H - 0.35, e), q(rr + 0.4, H - 0.35, e), q(rr + 0.4, H - 0.35, s));
      m.quad(q(l, 0, s), q(l, H, s), q(l, H, e), q(l, 0, e)); // back wall
      const c = chunks.at(s).at(path.frame(s, rr - 0.1, 0));
      c.set('#77747c', 0, 0.05).box(0, -1.2, 0, 0.55, H + 1, 0.62);
      c.set('#57545c').box(-(rr - l) / 2, H - 0.5, 0, rr - l, 0.5, 0.42, '');
      if ((s - shed[0]) % 20 === 10) {
        c.set('#2f2a2c')
          .box(-rr + 0.1 + 2.2, H - 0.72, 0, 0.34, 0.16, 1.4, '')
          .set(
            bulb.map(v => v * 0.8 + 0.2),
            6,
          )
          .box(-rr + 0.1 + 2.2, H - 0.78, 0, 0.22, 0.07, 1.2, '');
        light(lights, path, s, 2.2, H - 0.8, { color: SODIUM, reach: 24, power: 2.1, down: 0.4 });
      }
    }
    for (const [s, f] of [
      [shed[0], 1],
      [shed[1], -1],
    ]) {
      const w = half(s, 1) + 2.1,
        m = chunks.at(s).at(path.frame(s, 0, 0, f > 0 ? Math.PI : 0));
      // the front beam, striped where a tall lorry would find it
      m.set('#726f76').box((-f * (w - half(s, -1) - 3.2)) / 2, H - 0.1, 0.1, w + half(s, -1) + 3.2, 1.35, 0.7, '');
      for (let x = -4.6; x <= 4.6; x += 0.92)
        m.set(Math.round(x / 0.92) % 2 ? '#e8b01c' : '#1d1a1c', Math.round(x / 0.92) % 2 ? 0.05 : 0).quad(
          [x - 0.46, H - 0.08, 0.47],
          [x + 0.46, H - 0.08, 0.47],
          [x + 0.46, H + 0.24, 0.47],
          [x - 0.46, H + 0.24, 0.47],
        );
      m.set('#ffffff', 0.2, 0, 1).sign(
        atlas.sign('落石よけ', { fg: '#d8d2c2', bg: '#2b2a30', frame: '#8d8778', size: 24, pad: 6 }),
        0,
        H + 0.4,
        0.47,
        2.6,
      );
    }
  }

  // ---------- the tea house, closed for the night ----------
  {
    const { s, side } = tea,
      p = spot(s, side, 6.3, 6.5, 5.2, 'tea house'),
      m = chunks.at(s).at(by(s, side, 6.3)),
      W = 9.6,
      D = 5.4,
      f = D / 2,
      wood = '#4a3226',
      dark = '#2c1f1a';
    keep.push([p.x, p.z, 10]);
    m.set('#6b6660').box(0, -1.2, 0, W + 0.8, 1.45, D + 1.4);
    m.set(wood).box(0, 0.25, 0, W, 2.75, D);
    for (let i = 0; i < 6; i++) {
      // storm shutters
      const x = -W / 2 + 0.8 + i * 1.6;
      m.set(i % 2 ? '#5b4030' : '#543a2b').box(x, 0.3, f + 0.03, 1.5, 2.1, 0.08);
      m.set(dark);
      for (let k = 0; k < 4; k++) m.box(x - 0.56 + k * 0.37, 0.3, f + 0.09, 0.05, 2.1, 0.03);
      m.set(dark).box(x + 0.8, 0.25, f + 0.08, 0.12, 2.7, 0.14);
    }
    // plaster above, and a lattice window with a little light left on inside
    m.set('#8a8070').box(0, 2.45, f + 0.02, W, 0.5, 0.05);
    m.set('#ffb765', 0.9).box(-3.2, 1.05, f + 0.08, 1.1, 0.95, 0.02);
    m.set(dark);
    for (let k = 0; k <= 5; k++) m.box(-3.75 + k * 0.22, 1, f + 0.11, 0.04, 1.05, 0.04);
    m.box(-3.2, 1.5, f + 0.11, 1.2, 0.04, 0.04);
    // the roof: two slopes of tiles with a ridge, deep eaves over the bench
    const ridge = 5.0,
      eave = 2.75,
      R = f + 1.5;
    for (const d of [1, -1]) {
      const a = [d * (-W / 2 - 0.7), eave, d * R],
        b = [d * (W / 2 + 0.7), eave, d * R],
        c = [d * (W / 2 + 0.7), ridge, 0],
        e = [d * (-W / 2 - 0.7), ridge, 0];
      m.set('#3a3f4e', 0, 0.25).quad(a, b, c, e);
      m.set(dark).quad(b, a, [a[0], eave - 0.16, a[2]], [b[0], eave - 0.16, b[2]]);
      m.quad([a[0], eave - 0.16, a[2]], [a[0], ridge - 0.2, 0], [b[0], ridge - 0.2, 0], [b[0], eave - 0.16, b[2]]);
      m.set('#4b5162', 0, 0.3);
      for (let k = 0; k <= 26; k++) {
        const x = -W / 2 - 0.6 + (k * (W + 1.2)) / 26;
        m.bar([x, eave + 0.05, d * R], [x, ridge + 0.03, 0], 0.09);
      }
    }
    m.set('#565c6e', 0, 0.3).box(0, ridge - 0.02, 0, W + 1.6, 0.28, 0.42, '');
    m.set('#6a4a34');
    for (const d of [-1, 1]) m.tri([d * (W / 2), 2.95, d * f], [d * (W / 2), 2.95, -d * f], [d * (W / 2), ridge - 0.15, 0]);
    // the board over the door, its small lamp, a bench with a red cloth, crates, a barrel
    m.set('#ffffff', 0.35, 0, 1).sign(
      atlas.sign('峠の茶屋', { fg: '#f0e2c0', bg: '#33231a', frame: '#8a6a44', size: 32, pad: 8 }),
      0.8,
      3.0,
      R - 0.55,
      3.3,
    );
    m.set('#33231a').box(0.8, 2.98, R - 0.62, 3.4, 1.02, 0.08);
    m.set('#ffffff', 0.3, 0, 1).sign(
      atlas.sign('本日終了', { fg: '#2a1a14', bg: '#d9c9a4', frame: '#6a4a34', size: 16, pad: 5, vertical: true }),
      2.35,
      0.95,
      f + 0.14,
      0.42,
    );
    m.set('#ffd08a', 6).cyl(0.8, 2.52, R - 0.35, 0.07, 0.09, 0.16, 8);
    light(lights, path, s, side * (half(s, side) + 6.3 - R - 0.4), 2.45, { color: '#ffb45c', reach: 15, power: 1.5, down: 0.2 });
    m.set(dark).box(-1.6, 0, f + 1.35, 2.6, 0.42, 0.55);
    m.set('#a02a26', 0.02).box(-1.6, 0.42, f + 1.35, 2.64, 0.05, 0.6);
    m.set('#5c3e2a')
      .cyl(4.2, 0.2, f + 0.8, 0.36, 0.33, 0.8, 10)
      .set('#c9b28a')
      .cyl(4.2, 0.62, f + 0.8, 0.365, 0.355, 0.07, 10);
    m.set('#7c2b28', 0.02)
      .box(3.2, 0.2, f + 0.75, 0.55, 0.32, 0.4)
      .set('#7a5a2c')
      .box(3.2, 0.52, f + 0.75, 0.55, 0.32, 0.4);
    // a tall signboard by the road
    const b = chunks.at(s + 13).at(by(s + 13.5, side, 1.0).multiply(M4().makeRotationY(-side * 0.6)));
    b.set(dark).box(0, 0, -0.05, 0.14, 3.0, 0.1);
    b.set('#ffffff', 0.22, 0, 1).sign(
      atlas.sign('だんご', { fg: '#7a1c18', bg: '#e6d8b8', frame: '#7a1c18', size: 24, pad: 6, vertical: true }),
      0,
      0.9,
      0.06,
      0.75,
    );
  }

  // ---------- one row of vending machines, the brightest thing for a kilometre ----------
  {
    const { s, side } = vending,
      m = chunks.at(s).at(by(s, side, 1.7)),
      goods = [
        ['#d8262a', '#fff4e6', '峠サイダー'],
        ['#f3efe2', '#5a2a18', '深山コーヒー'],
        ['#1c4fa0', '#ffffff', 'つめたい'],
        ['#e58a1e', '#fff8ea', 'おしるこ'],
      ];
    spot(s, side, 1.7, 2.6, 2.7, 'vending machines');
    m.set('#5e5b62').box(0, -0.6, 0.1, 6.2, 0.68, 1.7);
    goods.forEach(([body, ink, text], i) => {
      const x = -2.1 + i * 1.38;
      m.set(body, 0.12, 0.2).box(x, 0.08, 0, 1.16, 1.95, 0.8);
      const face = atlas.draw(72, 118, (g, w, h) => {
        g.fillStyle = body;
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#f4fbff';
        g.fillRect(4, 20, w - 8, 52);
        for (let row = 0; row < 3; row++)
          for (let k = 0; k < 8; k++) {
            g.fillStyle = ['#c8262c', '#d9912a', '#2a62b0', '#2f8a4a', '#6a3a22', '#e8d9b0'][(k * 5 + row * 3 + i * 2) % 6];
            g.fillRect(7 + k * 7.5, 24 + row * 16, 5, 9);
            g.fillStyle = 'rgba(255,255,255,.75)';
            g.fillRect(7 + k * 7.5, 25 + row * 16, 2, 7);
            g.fillStyle = (k + i) % 3 ? '#2a62b0' : '#d8262a';
            g.fillRect(7 + k * 7.5, 35 + row * 16, 5, 2);
          }
        const tw = Atlas.measure(text, 12);
        Atlas.text(g, text, Math.round((w - tw) / 2), 4, ink, 12);
        g.fillStyle = '#23232c';
        g.fillRect(8, 90, 38, 15);
        g.fillStyle = '#c8ccd4';
        g.fillRect(52, 76, 13, 22);
        g.fillStyle = '#3cff8a';
        g.fillRect(54, 78, 9, 3);
      });
      m.set('#ffffff', 0.4, 0, 1).sign(face, x, 0.12, 0.42, 1.08, 1.86);
    });
    // a tin roof on posts, a bin, a crate of empties
    m.set('#3a3d46', 0, 0.15);
    for (const x of [-3, 3]) m.box(x, 0, -0.5, 0.09, 2.75, 0.09).box(x, 0, 0.75, 0.09, 2.5, 0.09);
    m.set('#4e6a78', 0, 0.2).quad([-3.3, 2.5, 1.1], [3.3, 2.5, 1.1], [3.3, 2.85, -0.8], [-3.3, 2.85, -0.8]);
    m.set('#c9cfd8', 0.1).quad([-3.3, 2.48, 1.1], [-3.3, 2.82, -0.8], [3.3, 2.82, -0.8], [3.3, 2.48, 1.1]);
    m.set('#2f6bb0', 0.03).cyl(3.75, 0, 0.2, 0.26, 0.28, 0.8, 10).set('#d9dde6').cyl(3.75, 0.8, 0.2, 0.28, 0.2, 0.12, 10);
    m.set('#a83a2c').box(-3.6, 0, 0.3, 0.5, 0.36, 0.4);
    for (const x of [-1.6, 1.6]) {
      const q = V3(x, 1.5, 1.2).applyMatrix4(m.M);
      lights.push({ s: s + x, x: q.x, y: q.y, z: q.z, r: 17, c: lin('#cfe6ff').map(v => v * 1.15), down: 0 });
    }
    glows.at(s).at(m.M.clone()).set('#a8cfff', 0.05, 0, 1).quad([-4.6, -0.6, 0.7], [4.6, -0.6, 0.7], [4.6, 3.6, 0.7], [-4.6, 3.6, 0.7]);
  }

  // ---------- the shrine: a gate by the road, steps with lanterns, a small hall in the dark above ----------
  {
    const { s, side } = shrine,
      red = '#b0331f',
      m = chunks.at(s).at(by(s, side, 2.1));
    spot(s, side, 2.1, 1.2, 0);
    // the gate, leaning posts and a double beam that rises at its ends
    for (const x of [-1.75, 1.75]) {
      m.set('#26222a').cyl(x * 1.02, -0.3, 0, 0.3, 0.27, 0.75, 10);
      m.set(red, 0.03, 0.12).bar([x * 1.02, 0.3, 0], [x * 0.9, 3.75, 0], 0.34, 9);
    }
    m.set(red, 0.03, 0.12).box(0, 2.85, 0, 4.0, 0.24, 0.2, '');
    for (const [w, y, h, d, c] of [
      [4.7, 3.62, 0.24, 0.3, red],
      [5.1, 3.86, 0.17, 0.42, '#231f28'],
    ]) {
      const n = 10;
      m.set(c, c === red ? 0.03 : 0, 0.15);
      for (let i = 0; i < n; i++) {
        const at = k => [(k / n - 0.5) * w, y + 0.34 * Math.pow(Math.abs(k / n - 0.5) * 2, 3)],
          [x0, y0] = at(i),
          [x1, y1] = at(i + 1);
        m.quad([x0, y0, d], [x1, y1, d], [x1, y1 + h, d], [x0, y0 + h, d])
          .quad([x1, y1, -d], [x0, y0, -d], [x0, y0 + h, -d], [x1, y1 + h, -d])
          .quad([x0, y0 + h, d], [x1, y1 + h, d], [x1, y1 + h, -d], [x0, y0 + h, -d])
          .quad([x0, y0, -d], [x1, y1, -d], [x1, y1, d], [x0, y0, d]);
      }
    }
    m.set('#ffffff', 0.4, 0, 1).sign(
      atlas.sign('月見神社', { fg: '#f3dfa0', bg: '#1c2a4a', frame: '#c69a3c', size: 16, pad: 5, vertical: true }),
      0,
      2.88,
      0.24,
      0.46,
    );
    // the rope with its paper
    const rope = [];
    for (let i = 0; i <= 8; i++) rope.push([-1.55 + i * 0.3875, 2.62 - 0.22 * Math.sin((i / 8) * Math.PI), 0.02]);
    m.set('#c9b27a').tube(rope, 0.055, 5);
    m.set('#f4f1e6', 0.12);
    for (const i of [2, 4, 6])
      m.quad(
        [rope[i][0] - 0.09, 1.98, 0.05],
        [rope[i][0] + 0.09, 1.98, 0.05],
        [rope[i][0] + 0.09, 2.36, 0.05],
        [rope[i][0] - 0.09, 2.36, 0.05],
      );
    const o = path.pos(s, 0, 0).y;
    let y = 0;
    for (let i = 0; i < 26; i++) {
      const out = 3.2 + i * 0.62,
        p = path.pos(s, side * (half(s, side) + out), 0);
      keep.push([p.x, p.z, 3.2]);
      y = Math.max(y, land(p.x, p.z)[0] - o + 0.34);
      const st = chunks.at(s).at(by(s, side, out));
      st.set(i % 2 ? '#6f6c72' : '#656269').box(0, y - 1.6, 0, 2.9, 1.6, 0.66);
      if (i % 6 === 2)
        for (const x of [-1.75, 1.75]) {
          // stone lanterns, lit
          st.set('#77747a')
            .cyl(x, y - 0.6, 0, 0.26, 0.22, 0.75, 6)
            .cyl(x, y + 0.15, 0, 0.1, 0.1, 0.6, 6)
            .cyl(x, y + 0.75, 0, 0.27, 0.24, 0.1, 6);
          st.set('#ffbe6a', 2.6).cyl(x, y + 0.85, 0, 0.16, 0.16, 0.26, 6);
          st.set('#6a676e').cyl(x, y + 1.11, 0, 0.42, 0.06, 0.24, 6);
        }
      if (i === 2 || i === 14) light(lights, path, s, side * (half(s, side) + out), y + 1.2, { color: '#ffa04a', reach: 14, power: 1.35 });
    }
    const h = chunks.at(s).at(by(s, side, 21, y));
    spot(s, side, 21, 2, 0);
    h.set('#5c5a60').box(0, -2, 0, 3.4, 2.3, 3);
    h.set('#4a2f22').box(0, 0.3, 0, 2, 1.7, 1.7);
    h.set('#ffb35a', 1.7).box(0, 0.75, 0.87, 0.9, 0.85, 0.02);
    h.set('#2c1c14').box(0, 0.7, 0.9, 0.05, 0.95, 0.04).box(0, 1.15, 0.9, 1, 0.05, 0.04);
    h.set('#39405a', 0, 0.2)
      .quad([-1.8, 1.95, 1.7], [1.8, 1.95, 1.7], [1.5, 3.1, 0], [-1.5, 3.1, 0])
      .quad([1.8, 1.95, -1.7], [-1.8, 1.95, -1.7], [-1.5, 3.1, 0], [1.5, 3.1, 0]);
    h.set('#2c1c14').quad([-1.8, 1.93, 1.7], [-1.5, 3.05, 0], [1.5, 3.05, 0], [1.8, 1.93, 1.7]);
    light(lights, path, s, side * (half(s, side) + 19), y + 1.6, { color: '#ffa04a', reach: 13, power: 1.4 });
  }

  // ---------- the lookout ----------
  {
    const [a, b] = park,
      R = s => half(s, 1),
      lampAt = (s, side) => lamp(s, side, { arm: 2.2, H: 7, power: 2.8 });
    lampAt(a + 34, 1);
    lampAt(b - 26, -1);
    lampAt(b - 40, 1);
    // the end: a low wall with a rail on it, and beyond it only air
    for (let x = -half(b, -1); x < R(b); x += 2) {
      const m = chunks.at(b).at(path.frame(b + 0.35, x + 1, 0));
      m.set('#6f6c74', 0, 0.05).box(0, -0.8, 0, 2.02, 1.35, 0.4);
      m.set('#8f97a6', 0, 0.3).box(0, 0.95, 0, 2.02, 0.07, 0.07, '').box(-0.95, 0.5, 0, 0.07, 0.5, 0.07);
      const g = shine.at(b).at(path.frame(b + 0.1, x + 1, 0));
      if (Math.round((x + 99) / 2) % 2)
        g.set('#ff9a30', 4).quad([-0.08, 0.3, 0.02], [0.08, 0.3, 0.02], [0.08, 0.42, 0.02], [-0.08, 0.42, 0.02]);
    }
    // the stone with the name, and the board with the height
    const st = chunks.at(b - 6).at(by(b - 8, 1, 1.8));
    spot(b - 8, 1, 1.8, 1.3, 2.4, 'stone');
    st.set('#6d6a72').box(0, -0.9, 0, 2.4, 1.2, 1.2);
    st.set('#7d7a82', 0, 0.1).surface(
      [0, 1, 2, 3].map(j =>
        [0, 1, 2, 3, 4, 5, 6, 7].map(i => {
          const t = -(i / 8) * Math.PI * 2,
            w = [0.8, 0.86, 0.7, 0.18][j] * (1 + 0.1 * Math.sin(i * 2.7 + j));
          return [Math.cos(t) * w, 0.3 + j * 0.68, Math.sin(t) * w * 0.42];
        }),
      ),
      true,
      true,
    );
    st.set('#ffffff', 0.25, 0, 8).sign(
      atlas.sign('月見峠', { fg: '#efe9da', bg: '#5a5760', frame: '#5a5760', size: 32, pad: 5, vertical: true }),
      0,
      0.5,
      0.4,
      0.55,
    );
    // coin telescopes along the city's side, benches between them
    for (const s of [b - 14, b - 22, b - 58]) {
      const m = chunks.at(s).at(by(s, 1, -0.35).multiply(M4().makeRotationY(Math.PI)));
      m.set('#8a8f9a', 0, 0.3).cyl(0, 0, 0, 0.17, 0.09, 1.15, 9);
      m.set('#b9bec8', 0, 0.4).box(0, 1.15, 0, 0.36, 0.3, 0.52, '');
      m.set('#1d1f28', 0, 0.6).cyl(-0.1, 1.2, 0.26, 0.09, 0.09, 0.01, 8).cyl(0.1, 1.2, 0.26, 0.09, 0.09, 0.01, 8);
      m.set('#d8a21c', 0.05).box(0, 0.7, 0.1, 0.16, 0.2, 0.08);
    }
    for (const s of [b - 18, b - 34, b - 50]) {
      const m = chunks.at(s).at(by(s, -1, 1.2));
      m.set('#6a4a34').box(0, 0.42, 0, 1.9, 0.07, 0.42, '').box(0, 0.72, -0.22, 1.9, 0.22, 0.05, '');
      m.set('#55525c').box(-0.7, 0, 0, 0.12, 0.42, 0.36).box(0.7, 0, 0, 0.12, 0.42, 0.36);
    }
    // a telephone box, green and always lit
    const at = a + 52,
      t = chunks.at(at).at(by(at, -1, 1.4));
    spot(at, -1, 1.4, 0.8, 2.5, 'telephone box');
    t.set('#d8dde0', 0.1, 0.2).box(0, 0, 0, 1, 0.12, 1).box(0, 2.2, 0, 1.04, 0.2, 1.04, '');
    for (const x of [-0.47, 0.47]) for (const z of [-0.47, 0.47]) t.box(x, 0.1, z, 0.07, 2.15, 0.07);
    t.set('#dff5ff', 0.35).box(0, 0.25, -0.46, 0.88, 1.95, 0.02);
    t.set('#eafcff', 2.4).box(0, 2.14, 0, 0.7, 0.05, 0.7, 't');
    t.set('#3f9a52', 0.35, 0.3).box(0, 1.05, -0.3, 0.42, 0.5, 0.24);
    t.set('#ffffff', 1.1, 0, 1).sign(
      atlas.sign('電話', { fg: '#f4fff6', bg: '#1f7a44', frame: '#f4fff6', size: 16, pad: 3 }),
      0,
      2.2,
      0.53,
      0.62,
    );
    light(lights, path, at, -half(at, -1) - 0.7, 1.9, { color: '#cfeeff', reach: 12, power: 1.3 });
    // the board by the way in
    board(
      a + 6,
      1,
      atlas.sign('月見峠 展望台', { fg: '#f2f4ee', bg: '#174a7c', frame: '#f2f4ee', size: 24, pad: 8, sub: '標高 512m', subSize: 16 }),
      3.2,
      1.8,
      0.7,
      1.7,
    );
  }
  return { keep, blocks, moths };
}

/** Moths round the lamps: a few pale points on their own little orbits */
export function mothPoints(list) {
  const g = new THREE.BufferGeometry(),
    P = [],
    K = [];
  for (let i = 0; i < list.length; i += 4) (P.push(list[i], list[i + 1], list[i + 2]), K.push(list[i + 3]));
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('k', new THREE.Float32BufferAttribute(K, 1));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...U },
      vertexShader: `attribute float k; uniform float uTime,uPx; varying float a; void main(){ float t=uTime*(1.1+k*1.7)+k*90.; float r=.35+.75*fract(k*7.3); vec3 p=position+vec3(cos(t)*r,sin(t*1.37+k*20.)*.34-.12,sin(t*.83+k*9.)*r); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float d=-v.z; gl_PointSize=clamp(34./d,1.4,4.)*(uPx>1.5?1.:1.7); a=(1.-smoothstep(25.,60.,d))*step(.5,d); }`,
      fragmentShader: `precision highp float; varying float a; uniform float uMirror; void main(){ if(uMirror>.5||a<.01) discard; float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.72,.42)*a*(1.-smoothstep(.5,1.,r))*.8,1.); }`,
    }),
  );
  m.frustumCulled = false;
  m.layers.set(1);
  m.renderOrder = 12;
  return m;
}
/** clear(x, z): whether something built stands here */
export const clearOf = keep => (x, z) => keep.every(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 > r * r);
