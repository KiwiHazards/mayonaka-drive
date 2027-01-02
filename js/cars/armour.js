// What the six cars of Tekkotsu Works (鉄骨工房) have in common. They are built to be hit: a frame of thick tube, plates riveted over it,
// and everything that can break moved a hand's breadth further in. Here are their finishes, the steelwork drawn on their bodies, the
// plain steel wheel and the cabin, which is one sheet of folded steel in all six. Not a car and not in js/cars/index.js.
// How much of a blow each of them lets through is in its own record (`armour`) and read by js/guard.js. No imports, as in every file here.
const PI = Math.PI,
  RAD = PI / 180;
// ---------- finishes: [colour, glow, gloss, mode] ----------
export const BLACK = [[0.012, 0.011, 0.014], 0, 0.6, 0],
  DARK = ['#08070b', 0, 0.4, 0],
  HOLE = ['#030304', 0, 0.2, 0],
  CUT = ['#060509', 0, 0.1, 0],
  MATT = [[0.03, 0.029, 0.034], 0, 0.25, 0],
  TUBE = [[0.05, 0.05, 0.057], 0.01, 0.55, 14], // the bars: black, but with an edge of light on them
  STEEL = [[0.3, 0.3, 0.33], 0.01, 0.7, 14], // bare plate
  BOLT = [[0.5, 0.5, 0.55], 0.03, 0.8, 14],
  HOOK = [[0.95, 0.6, 0.03], 0.16, 0.4, 0],
  BRIGHT = [[0.72, 0.73, 0.78], 0.04, 1, 14],
  PALE = ['#d9d8dc', 0, 0.7, 0];
export const dim = (c, k) => c.map(v => v * k);

/** Steelwork for one body. kit: the tools of js/fleet.js (`KIT`), k: those that know the shell, S: the shell */
export const forge = ({ lerp, patch, lathe, span, LAMP }, k, S, coarse) => {
  const { m, uz } = k;
  const f = {
    /** A point on the flank */
    at: (sx, z, y, off = 0) => {
      const p = S.skin(S.uz(z), y, off);
      return [sx * p[0], p[1], p[2]];
    },
    /** A flat plate of corners, seen from both sides */
    card: (a, b, c, d) => m.quad(a, b, c, d).quad(d, c, b, a),
    /** A tube through points, its corners rounded off */
    hoop(pts, r, seg = 8) {
      const P = [pts[0]];
      for (let i = 1; i < pts.length - 1; i++) {
        const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]],
          cut = (p, q) => {
            const d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]),
              t = Math.min(0.5, (r * 2.4) / d);
            return p.map((v, j) => lerp(v, q[j], t));
          },
          s = cut(b, a),
          e = cut(b, c);
        for (const t of coarse ? [0, 1] : [0, 0.33, 0.67, 1])
          P.push(s.map((v, j) => (1 - t) ** 2 * v + 2 * t * (1 - t) * b[j] + t * t * e[j]));
      }
      P.push(pts[pts.length - 1]);
      m.tube(P, r, coarse ? 5 : seg);
    },
    /** A heavy square box over each wheel: half width w, height h over the hub, standing off the flank */
    arches(sx, { w, h, off, n = 7 }, col) {
      const rad = t => 1 / Math.pow((Math.abs(Math.cos(t)) / w) ** n + (Math.sin(t) / h) ** n, 1 / n),
        T = span(0, PI, coarse ? 6 : 18);
      for (const q of S.axles) {
        const P = (t, r, o) => f.at(sx, q - Math.cos(t) * r, S.hub + Math.sin(t) * r, o),
          paint = () => (col ? m.set(...col) : k.hi());
        paint();
        patch(m, (t, v) => P(t, lerp(S.arch + 0.004, rad(t), v), off), T, [0, 0.5, 1], [sx, 0, 0]);
        patch(m, (t, v) => P(t, rad(t), lerp(off, -0.002, v)), T, [0, 1], [0, 1, 0]);
        m.set([0.5, 0.5, 0.5], 0, 0.6, 7);
        patch(m, (t, v) => P(t, S.arch + 0.004, lerp(off, 0, v)), T, [0, 1], [0, -1, 0]);
        paint();
        k.band(sx, uz(q - w, q - S.arch - 0.004, 1), S.sill + 0.012, S.hub, off);
        k.band(sx, uz(q + S.arch + 0.004, q + w, 1), S.sill + 0.012, S.hub, off);
        // bolted on, and the bolts left to be seen
        if (coarse) continue;
        m.set(...BOLT);
        for (const t of span(0.12 * PI, 0.88 * PI, 6)) {
          const p = P(t, (rad(t) + S.arch) / 2, off);
          m.box(p[0], p[1] - 0.009, p[2], 0.012, 0.018, 0.018, '');
        }
      }
    },
    /** A plate on the flank from z0 to z1, y0 to y1, with a row of rivets along its edges */
    plate(sx, z0, z1, y0, y1, off, st, step = 0.16) {
      st ? m.set(...st) : k.hi();
      k.band(sx, uz(z0, z1, 4), y0, y1, off);
      if (coarse) return;
      m.set(...BOLT);
      const n = Math.max(1, Math.round((z1 - z0 - 0.07) / step));
      for (const z of span(z0 + 0.035, z1 - 0.035, n))
        for (const y of [y0 + 0.028, y1 - 0.028]) {
          const p = f.at(sx, z, y, off);
          m.box(p[0], p[1] - 0.007, p[2], 0.01, 0.014, 0.014, '');
        }
    },
    /** A round lamp looking forward: a deep black can, the glass, the hot middle */
    lamp(x, y, z, r, { glow = 1.6, core = 4.6, col = LAMP, mode = 10, back = 0.07 } = {}) {
      const n = coarse ? 10 : 18;
      m.move(x, y, z, PI / 2);
      m.set(...MATT);
      lathe(
        m,
        [
          [0, -back],
          [r * 0.7, -back],
          [r, -back * 0.4],
          [r, 0.006],
          [r * 0.88, 0.006],
        ],
        n,
      );
      m.set(col, glow, 0.9, mode);
      lathe(
        m,
        [
          [r * 0.88, 0.001],
          [0, 0.004],
        ],
        n,
      );
      m.set(col, core, 0.9, mode);
      lathe(
        m,
        [
          [r * 0.42, 0.007],
          [0, 0.009],
        ],
        n,
      );
      m.pop();
    },
    /** An eye to tow it by */
    hook(x, y, z, way = -1) {
      m.set(...HOOK);
      m.tube(
        span(-0.5 * PI, 0.5 * PI, coarse ? 3 : 6).map(a => [x + Math.sin(a) * 0.04, y, z + way * Math.cos(a) * 0.06]),
        0.013,
        5,
      );
    },
    /** Steel louvres over the back window, h0 to h1 of its height */
    louvres(n, h0, h1, w, st = MATT) {
      m.set(...st);
      for (let i = 0; i < n; i++) {
        const h = lerp(h0, h1, (i + 0.5) / n),
          e = ((h1 - h0) / n) * 0.3;
        patch(
          m,
          (a, v) => {
            const p = S.rear(a * w, h + (v - 0.5) * 2 * e);
            return [p[0], p[1] + 0.02 + 0.012 * v, p[2] + 0.018];
          },
          span(-1, 1, coarse ? 2 : 6),
          [0, 1],
          [0, 1, 0.6],
          { full: true },
        );
      }
    },
    /** A plate under the nose or the tail, leaning back to the underside. z0: its front edge, z1 where it meets the floor */
    skid(w, y0, z0, y1, z1, st = STEEL) {
      m.set(...st);
      f.card([-w, y1, z1], [w, y1, z1], [w * 0.86, y0, z0], [-w * 0.86, y0, z0]);
      m.set(...CUT);
      for (const x of [-0.5, -0.17, 0.17, 0.5])
        m.bar(
          [x * w, lerp(y0, y1, 0.3) + 0.002, lerp(z0, z1, 0.3) - Math.sign(z1 - z0) * 0.006],
          [x * w, lerp(y0, y1, 0.7) + 0.002, lerp(z0, z1, 0.7) - Math.sign(z1 - z0) * 0.006],
          0.03,
          4,
        );
    },
  };
  return f;
};

/** The face of a pressed steel wheel. holes: how many round its middle, ring: a bolted ring over the edge of the tyre */
export const steelWheel = ({ lathe, patch, span, lerp }, { holes = 8, ring = BRIGHT, r = 0.026 } = {}) =>
  function (m, style, { q, coarse, X }) {
    lathe(
      m,
      [
        [0.202, X - 0.006],
        [0.186, X + 0.012],
        [0.15, X + 0.004],
        [0.11, 0.058],
        [0.05, 0.05],
      ],
      coarse ? 14 : 28,
    );
    const round = (a, d, rr, x, st) => {
      m.set(...st);
      const c = q(d, a, x);
      patch(
        m,
        (b, t) => [x, c[1] + Math.cos(b) * rr * t, c[2] + Math.sin(b) * rr * t],
        span(0, 2 * PI, coarse ? 6 : 10),
        [1, 0.02],
        [1, 0, 0],
      );
    };
    for (let i = 0; i < holes; i++) round((i / holes) * 2 * PI, 0.132, r, X + 0.006, HOLE);
    if (!ring) return;
    m.set(...ring);
    lathe(
      m,
      [
        [0.222, X - 0.004],
        [0.22, X + 0.016],
        [0.194, X + 0.02],
        [0.19, X + 0.004],
      ],
      coarse ? 16 : 32,
    );
    if (!coarse)
      for (let i = 0; i < 12; i++) {
        m.set(...CUT);
        const a = ((i + 0.5) / 12) * 2 * PI;
        m.bar(q(0.207, a, X + 0.012), q(0.207, a, X + 0.026), 0.013, 5);
      }
  };

/**
 * The cabin from the seat. t: the helpers of js/interiors.js. One shape for all six: a dashboard folded from one sheet of steel, its
 * rivets bright, tubes up both screen pillars, belts like a climber's. What differs is in o:
 *   skin, skin2   the sheet, and what is laid on it          glow     the light in the gauges
 *   belt          the harness                                 wheel    { R, r, col, spokes: angles, mark, wood }
 *   dials         [x, y, r, colour, needle], the small gauges in the middle
 *   lever         [lean, length], null: a selector           extra(k, t)  what stands on the dashboard, its own
 *   charm(k, t)   what was left lying about
 */
export const cabin = (t, o) => {
  const { BASE, BRIGHT: SHINE, CHROME } = t,
    green = [0.3, 1, 0.45],
    amber = [1, 0.55, 0.12],
    red = [0.85, 0.06, 0.05];
  return {
    hood: {
      shape: t.folded([
        [-0.24, BASE],
        [-0.24, 0.95],
        [-0.2, 0.996],
        [0.2, 0.996],
        [0.24, 0.95],
        [0.24, BASE],
      ]),
      thick: 0.016,
      cup: [0.03, 0.035, 0.03],
    },
    radio: { at: [-0.01, 0.6, -0.31], ry: 0.14, rx: -0.22, rect: [-0.08, 0.2, 0.08, 0.236], z: 0.012 },
    front(k) {
      const { m, st, V } = k;
      t.console_(k, 0.16, 0.13, o.skin2);
      if (o.lever) t.lever(k, 0.02, 0.52, 0.02, o.lever[1], o.lever[0], CHROME, [o.knob || '#0c0b0e', 0.05, 0.6], 0.026);
      else {
        // a selector as on a ship: a plate with a slot, a fat handle across it
        st('#0c0b0e', 0.05, 0.5);
        m.box(0.02, 0.52, 0.02, 0.1, 0.016, 0.2, '');
        st(CHROME, 0.08, 0.9);
        m.bar([0.02, 0.53, 0.02], [0.02, 0.62, 0.01], 0.014, 6);
        st(o.knob || '#0c0b0e', 0.05, 0.6);
        m.bar([-0.025, 0.63, 0.01], [0.065, 0.63, 0.01], 0.03, 8);
      }
      const d = t.dashTop(k, {
        prof: [null, [0, 0.9], [-0.5, 0.904], [-0.4, 0.906], [-0.34, 0.9], [-0.328, 0.88], [-0.326, 0.85]],
        colour: V.DASH,
        facet: true,
      });
      t.face(k, d, V.DASH, V.DASH);
      // a plate over the passenger's side, and rivets round it
      st(o.skin2, 0.05, 0.3);
      m.box(-0.47, 0.72, -0.325, 0.44, 0.13, 0.012, '');
      st(SHINE, 0.14, 0.95);
      for (let i = 0; i < 7; i++) for (const y of [0.732, 0.832]) m.box(-0.67 + i * 0.067, y, -0.317, 0.008, 0.008, 0.003, '');
      t.column(k, o.skin2);
      t.binnacle(k, this.hood, { skin: o.skin2, lip: ['#3a3a42', 0.1, 0.5], trim: null, glow: o.glow || amber });
      // small gauges in the middle, turned to the driver
      m.move(-0.02, 0.8, -0.3, 0.16);
      st(o.skin2, 0.05, 0.3);
      t.pad(m, 0, 0.02, -0.02, 0.22, 0.17, 0.06, 0.008);
      for (const [x, y, r, col, a] of o.dials) {
        st(SHINE, 0.14, 0.95);
        t.turned(m, x, y, 0.01, [
          [r, 0],
          [r + 0.004, 0.01],
          [r - 0.004, 0.014],
        ]);
        st('#050506', 0.05, 0.6);
        t.turned(m, x, y, 0.01, [
          [r - 0.004, 0.01],
          [0, 0.01],
        ]);
        st(col, 1.3);
        m.bar([x, y, 0.022], [x + r * 0.7 * Math.cos(a), y + r * 0.7 * Math.sin(a), 0.022], 0.003, 4);
      }
      m.pop();
      // switches under guards
      for (let i = 0; i < 4; i++) {
        const x = -0.19 - i * 0.045;
        st(red, 0.3, 0.5);
        m.box(x, 0.86, -0.322, 0.026, 0.012, 0.02, '');
        st(i % 2 ? green : amber, 1.1);
        m.box(x, 0.876, -0.3225, 0.012, 0.005, 0.002, '');
      }
      t.eyeVent(k, -0.66, 0.872, 0.02, '#2a2a31');
      t.eyeVent(k, 0.68, 0.862, 0.024, '#2a2a31');
      t.stackAt(k, this.radio, () => {
        st(o.skin2, 0.05, 0.2);
        m.box(0, 0.06, -0.05, 0.26, 0.2, 0.11, '');
        t.glass(k, this.radio.rect, [SHINE, 0.14, 0.9], 0.003);
        // the maker's plate, riveted on
        st([0.62, 0.42, 0.14], 0.12, 0.8);
        m.box(0, 0.11, 0.006, 0.13, 0.05, 0.003, '');
        st('#050506', 0.02, 0.3);
        for (const [x, w] of [
          [-0.03, 0.05],
          [0.03, 0.03],
        ])
          m.box(x, 0.13, 0.008, w, 0.012, 0.002, '');
      });
      // the frame it is all hung on: a tube up each screen pillar, as thick as a wrist
      st(o.cage || '#77777f', 0.08, 0.7);
      for (const s of [-1, 1]) {
        m.bar([s * 0.7, 0.86, -0.42], [s * 0.61, 1.235, -0.03], 0.026, 8);
        m.bar([s * 0.61, 1.235, -0.03], [s * 0.61, 1.25, 0.6], 0.026, 8);
      }
      o.extra?.(k, t);
    },
    odds(k) {
      t.demist(k, 2);
      const { m, st } = k;
      st(red, 0.25, 0.6);
      m.bar([-0.5, 0.44, -0.1], [-0.24, 0.44, -0.1], 0.045, 8);
      st(CHROME, 0.1, 0.9);
      m.bar([-0.24, 0.44, -0.1], [-0.2, 0.46, -0.1], 0.02, 6);
      o.charm?.(k, t);
    },
    seat(k, x) {
      const { V } = k;
      t.seatOf(k, x, {
        main: V.VELOUR,
        mid: V.VELOUR2,
        bolster: [0.1, 0.18],
        head: 'tall',
        w: 0.48,
        mark(m, st) {
          st(o.belt, 0.16);
          for (const s of [-0.085, 0.085]) m.box(s, 0.26, -0.053, 0.06, 0.46, 0.004, '');
          m.box(0, 0.09, -0.054, 0.3, 0.05, 0.004, '');
          st('#b8b8c0', 0.2, 0.9);
          m.box(0, 0.085, -0.057, 0.07, 0.06, 0.006, '');
        },
      });
    },
    door(k, sx) {
      const { m, st, V } = k;
      // one sheet, a handle like a crowbar, rivets along the top
      st(V.DASH, 0.04);
      t.onDoor(m, sx, 0.62, 0.2, -0.3, 0.55);
      st(o.skin2, 0.04, 0.3);
      t.onDoor(m, sx, 0.46, 0.12, -0.28, 0.5);
      st(SHINE, 0.12, 0.9);
      for (let i = 0; i < 6; i++) m.box(sx * 0.632, 0.79, -0.22 + i * 0.14, 0.006, 0.01, 0.01, '');
      st(HOOK[0], 0.2, 0.4);
      m.bar([sx * 0.615, 0.73, 0.02], [sx * 0.615, 0.73, 0.22], 0.022, 6);
    },
    wheel: {
      R: o.wheel.R ?? 0.188,
      r: o.wheel.r ?? 0.018,
      make(m, R, r) {
        t.rim(m, R, r, () => [o.wheel.col || '#111014', 0.03, o.wheel.gloss ?? 0.3]);
        if (o.wheel.mark) t.band(m, R, r, 84 * RAD, 96 * RAD, [o.wheel.mark, 0.5, 0.5]);
        m.set('#2a2a30', 0.06, 0.6);
        for (const a of o.wheel.spokes) t.spoke(m, t.polar(a * RAD, 0.035), t.polar(a * RAD, R * 0.97), 0.05, 0.034, -0.02);
        m.set('#050406', 0, 0.5);
        for (const a of o.wheel.spokes) t.holes(m, t.polar(a * RAD, 0), t.polar(a * RAD, R), [0.5, 0.7], 0.009, -0.01);
        t.boss(m, 0.045, ['#1c1c21', 0.04, 0.4], 0);
        for (let i = 0; i < 6; i++) {
          m.set(...BOLT);
          const p = t.polar((i * 60 + 30) * RAD, 0.033);
          m.box(p[0], p[1] - 0.004, 0.022, 0.008, 0.008, 0.005, '');
        }
      },
    },
  };
};
