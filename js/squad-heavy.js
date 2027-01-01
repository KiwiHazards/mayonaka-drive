// The two police vehicles that are not cars like the others: the heavy unit, a tall 4x4 with a steel bar on its nose that comes at you head-on, and the
// white bike 白バイ with its rider. Built like the others in squad.js, which hands over its tools. What they do in a chase: js/tactics.js.
import { lin, THREE } from './kit.js';

export function odd(K, { RED, white, black, lamp, word, bar, wash }) {
  const { kind, sedan, smallCar, carGlow, pad, panel, both, curve, blob, limb, A, Atlas, atlas, LAMP, CHROME, WHITE, RUB } = K,
    DARK = [0.02, 0.02, 0.025],
    PIPE = [lin('#2b2d35'), 0, 0.85];

  // ---------- heavy unit: high, square and in no hurry to turn ----------
  const S = sedan({
    ZF: -2.2,
    ZR: 2.3,
    rc: 0.09,
    twoTone: 0.86,
    sill: 0.4,
    arch: 0.48,
    hub: 0.42,
    flare: 0.05,
    axles: [-1.4, 1.42],
    W: [
      [-2.3, 0.9],
      [-1.2, 0.93],
      [1.2, 0.94],
      [2.4, 0.92],
    ],
    Y: [
      [-2.3, 1.13],
      [-0.9, 1.2],
      [1.4, 1.22],
      [2.4, 1.21],
    ],
    C: [
      [-2.3, 1.02],
      [2.4, 1.05],
    ],
    g: {
      zb: [-0.84, 2.2],
      zt: [-0.56, 2.08],
      xb: curve([
        [-0.84, 0.82],
        [0.3, 0.83],
        [2.2, 0.8],
      ]),
      xt: curve([
        [-0.56, 0.72],
        [0.3, 0.735],
        [2.08, 0.715],
      ]),
      yt: curve([
        [-0.56, 1.84],
        [0.3, 1.88],
        [2.08, 1.86],
      ]),
      crownF: 0.02,
      crownM: 0.04,
      crownR: 0.02,
      bowB: 0.03,
      bowT: 0.02,
      bowBr: 0.02,
      bowTr: 0.02,
      belly: 0.01,
    },
  });
  const heavy = kind({
    name: 'Heavy unit',
    shell: S,
    length: 5.1,
    width: 2.04,
    kmh: [44, 54],
    siren: true,
    paints: ['#ffffff'],
    wheel: [0.42, 0.27, [[0.2, 0.2, 0.23], 0, 0.8, 14], 0.05],
    at: [
      [-0.8, -1.4],
      [0.8, -1.4],
      [-0.8, 1.42],
      [0.8, 1.42],
    ],
    body() {
      const m = smallCar(S, A, {
        cuts: [-0.72, 0.28, 1.12],
        handles: [0.06, 0.9],
        hi: white,
        lo: black,
        plate: 1,
        bumper: { st: black, h: 0.2, y: 0.46, d: 0.12, wrap: 0.3 },
        house: {
          pil: [
            0.05,
            [
              [0.34, 0.37],
              [0.64, 0.67],
            ],
            0.9,
          ],
        },
        plateY: [0.5, 0.49],
        mirrorSt: black,
        tail: [
          [0.66, 0.92, 0.72, 1.06, [0.05, 0.003, 0.003], 0.2, 11, 0.008],
          [0.68, 0.9, 0.86, 1.04, RED, 1.1, 11],
          [0.71, 0.87, 0.89, 1.01, [1, 0.09, 0.05], 1.9, 11, 0.015],
          [0.68, 0.9, 0.74, 0.84, lamp, 0.7, 0],
        ],
        nose: [
          [0, 0.88, 0.76, 1.06, DARK, 0, 0, 0.008],
          ...[0.8, 0.86, 0.92, 0.98].map(y => [0, 0.42, y, y + 0.018, CHROME, 0, 14, 0.016]),
          [0.48, 0.8, 0.79, 1.03, CHROME, 0, 14, 0.012],
          [0.52, 0.76, 0.82, 1.0, LAMP, 5.5, 10, 0.02],
          [0.82, 0.92, 0.8, 1.02, lamp, 0.8, 0, 0.014],
        ],
      });
      m.set(WHITE, 0.3, 0.3, 1);
      for (const f of ['l', 'r']) panel(m, S, f, -0.6, 0.5, 0.5, 0.84, 0.012, word);
      // arches and a step along the sill
      both(s => {
        m.set(...black);
        m.box(s * 0.95, 0.36, 0, 0.14, 0.06, 1.75, '');
        m.set(CHROME, 0, 0.6, 14);
        for (let i = 0; i < 5; i++) m.box(s * 0.96, 0.421, -0.6 + i * 0.3, 0.09, 0.006, 0.16, '');
      });
      // the bar on the nose: a ram of thick pipe, a steel plate under it, two red lamps on it
      const z = -2.5;
      m.set(...PIPE);
      both(s => {
        m.bar([s * 0.42, 0.36, z], [s * 0.42, 1.16, z + 0.06], 0.1, 8);
        m.bar([s * 0.42, 1.12, z + 0.05], [s * 0.88, 1.0, z + 0.14], 0.085, 8);
        m.bar([s * 0.88, 1.02, z + 0.14], [s * 0.9, 0.5, z + 0.12], 0.085, 8);
        m.bar([s * 0.9, 0.52, z + 0.12], [s * 0.42, 0.44, z], 0.085, 8);
        m.box(s * 0.42, 0.5, z + 0.16, 0.07, 0.12, 0.3, '');
        m.box(s * 0.42, 0.95, z + 0.16, 0.07, 0.07, 0.26, '');
      });
      m.bar([-0.44, 1.14, z + 0.05], [0.44, 1.14, z + 0.05], 0.1, 8);
      m.bar([-0.42, 0.78, z + 0.02], [0.42, 0.78, z + 0.02], 0.075, 8);
      m.set(lin('#9ea2ab'), 0, 0.8, 14);
      m.box(0, 0.36, z - 0.01, 1.5, 0.2, 0.04, '');
      m.set(lin('#d8b02a'), 0.1, 0.4);
      for (let i = -3; i <= 3; i++)
        m.move(i * 0.21, 0.46, z - 0.034, 0, 0, 0.6)
          .box(0, -0.09, 0, 0.07, 0.18, 0.006, '')
          .pop();
      m.set(RED, 6, 0.4, 13);
      both(s => m.box(s * 0.62, 0.62, z + 0.08, 0.2, 0.1, 0.05, ''));
      // four lamps along the edge of the roof, the bar behind them, a spare wheel and a ladder at the back
      m.set(RUB, 0, 0.4);
      m.box(0, 1.875, -0.42, 1.2, 0.04, 0.06, '');
      for (const x of [-0.48, -0.16, 0.16, 0.48]) {
        m.set(RUB, 0, 0.4);
        m.box(x, 1.9, -0.42, 0.24, 0.16, 0.09, '');
        m.set(LAMP, 7, 0.5, 10);
        m.box(x, 1.918, -0.468, 0.2, 0.124, 0.02, '');
      }
      bar(m, 1.915, 0.02, 1.3, 0.13, 0.26);
      m.set('#121116', 0, 0.25);
      m.move(-0.12, 1.06, 2.42, 0, Math.PI / 2)
        .cyl(0, -0.11, 0, 0.36, 0.36, 0.22, 18)
        .pop();
      m.set(...white);
      m.move(-0.12, 1.06, 2.535, 0, Math.PI / 2)
        .cyl(0, 0, 0, 0.27, 0.25, 0.02, 18)
        .pop();
      m.set(...PIPE);
      for (const x of [0.5, 0.74]) m.bar([x, 0.7, 2.36], [x - 0.02, 1.84, 2.2], 0.04);
      for (let i = 0; i < 5; i++) m.box(0.61, 0.78 + i * 0.24, 2.35 - i * 0.034, 0.24, 0.03, 0.03, '');
      m.set(RUB, 0, 0.4);
      m.bar([0.86, 1.2, -0.8], [0.9, 2.6, -0.62], 0.014);
      return m;
    },
    glow: () =>
      carGlow({
        x: 0.64,
        y: 0.91,
        zf: -2.34,
        zr: 2.44,
        w: 1.25,
        beam: 0.07,
        extra: wash,
      }),
  });

  // every lamp it has, straight at you: a glare that can be told from a hundred metres off. Only for who stands in front of it
  const make4 = heavy.make;
  let shine;
  heavy.make = () => {
    const o = make4(),
      light = o.group.children[2];
    if (!shine) {
      const m = new K.Mesher();
      m.set(LAMP, 2, 1, 10);
      both(s => glare(m, s * 0.64, 0.91, -2.56, 0.9, 0.9));
      glare(m, 0, 1.92, -0.56, 1.25, 0.6);
      m.set(RED, 3.4, 1, 13);
      glare(m, 0, 2.05, -0.2, 2.3, 1.1);
      shine = m.build();
    }
    const g = new THREE.Mesh(shine, light.material),
      at = new THREE.Vector3();
    g.renderOrder = light.renderOrder;
    g.onBeforeRender = (r, scene, camera) => {
      light.onBeforeRender();
      at.setFromMatrixPosition(camera.matrixWorld);
      shine.setDrawRange(0, g.worldToLocal(at).z < -2.6 ? Infinity : 0);
    };
    o.group.add(g);
    return o;
  };

  // ---------- white bike: a police motorcycle and the man on it ----------
  const box = atlas.draw(34, 16, g => {
      g.fillStyle = '#eceae2';
      g.fillRect(0, 0, 34, 16);
      Atlas.text(g, '警察', 3, 0, '#15161c', 14);
    }),
    BLUE = [lin('#2a4aa0'), 0.015, 0.25],
    NAVY = [lin('#1b2c5e'), 0.01, 0.2],
    BOOT = ['#0d0d12', 0, 0.75],
    PALE = [lin('#f1efe8'), 0.05, 0.75],
    ZA = -0.8,
    ZB = 0.72;
  const bike = kind({
    name: 'White bike',
    length: 2.2,
    width: 0.8,
    kmh: [40, 52],
    siren: true,
    paints: ['#ffffff'],
    wheel: [0.32, 0.12, [[0.62, 0.62, 0.66], 0, 0.9, 14], 0.025],
    // each wheel twice, back to back: a hub cap on both sides
    at: [
      [-0.004, ZA],
      [0.004, ZA],
      [-0.004, ZB],
      [0.004, ZB],
    ],
    body() {
      const m = new K.Mesher(),
        arc = (z, r, a0, a1, w) => {
          // a mudguard: a strip bent over the wheel
          const n = 7;
          for (let i = 0; i < n; i++) {
            const p = a => [z + Math.sin(a) * r, 0.32 + Math.cos(a) * r],
              a = p(a0 + ((a1 - a0) * i) / n),
              b = p(a0 + ((a1 - a0) * (i + 1)) / n);
            m.quad([-w, a[1], a[0]], [-w, b[1], b[0]], [w, b[1], b[0]], [w, a[1], a[0]]);
            m.quad([w, a[1], a[0]], [w, b[1], b[0]], [-w, b[1], b[0]], [-w, a[1], a[0]]);
          }
        };
      // the machine: frame, engine, pipes
      m.set([0.1, 0.1, 0.115], 0, 0.7, 14);
      pad(m, 0, 0.45, -0.02, 0.46, 0.34, 0.42, 0.05, 2);
      m.set([0.3, 0.3, 0.33], 0, 0.8, 14);
      for (let i = 0; i < 5; i++) m.box(0, 0.42 + i * 0.05, -0.17, 0.5, 0.018, 0.2, '');
      both(s => {
        m.set(...BOOT);
        m.bar([s * 0.12, 0.32, ZB], [s * 0.14, 0.42, 0.1], 0.06);
        m.bar([s * 0.13, 0.36, 0.62], [s * 0.15, 0.78, 0.5], 0.045);
        m.set(CHROME, 0, 0.95, 14);
        m.bar([s * 0.085, 0.32, ZA], [s * 0.1, 0.98, -0.56], 0.055, 8);
        m.tube(
          [
            [s * 0.14, 0.5, -0.26],
            [s * 0.17, 0.26, -0.22],
            [s * 0.2, 0.23, 0.16],
          ],
          0.028,
          6,
        );
        m.bar([s * 0.2, 0.23, 0.14], [s * 0.24, 0.32, 0.94], 0.1, 8);
        // crash bars, front and back
        m.tube(
          [
            [s * 0.12, 0.68, -0.34],
            [s * 0.37, 0.6, -0.33],
            [s * 0.37, 0.36, -0.29],
            [s * 0.14, 0.27, -0.24],
          ],
          0.02,
          6,
        );
      });
      m.set(...PALE);
      arc(ZA, 0.37, -1.1, 0.75, 0.075);
      arc(ZB, 0.38, -0.35, 1.5, 0.09);
      // tank, side covers, fairing
      blob(m, 0, 0.83, -0.2, 0.165, 0.145, 0.31, 14, 10);
      both(s => pad(m, s * 0.13, 0.66, 0.26, 0.05, 0.2, 0.3, 0.02, 2));
      blob(m, 0, 0.92, -0.66, 0.3, 0.2, 0.17, 16, 10);
      pad(m, 0, 0.88, -0.56, 0.56, 0.2, 0.16, 0.05, 2);
      both(s => pad(m, s * 0.24, 0.7, -0.5, 0.07, 0.3, 0.2, 0.03, 2));
      // a black band round the tank and the fairing, as on the cars
      m.set(...black);
      both(s => pad(m, s * 0.275, 0.84, -0.6, 0.025, 0.06, 0.24, 0.01, 1));
      // the screen, leaning back
      m.set([0.1, 0.13, 0.17], 0.02, 0.95);
      for (const f of [0, 1]) {
        const q = [
          [-0.23, 1.04, -0.72],
          [0.23, 1.04, -0.72],
          [0.17, 1.35, -0.55],
          [-0.17, 1.35, -0.55],
        ];
        m.quad(...(f ? q : [q[1], q[0], q[3], q[2]]));
      }
      // head lamp, red lamps beside it
      m.set(CHROME, 0, 0.9, 14);
      m.move(0, 0.9, -0.82, 0, -Math.PI / 2)
        .cyl(0, -0.05, 0, 0.105, 0.105, 0.06, 16)
        .pop();
      m.set(LAMP, 7, 0.5, 10);
      m.move(0, 0.9, -0.835, 0, -Math.PI / 2)
        .cyl(0, 0, 0, 0.088, 0.08, 0.012, 16)
        .pop();
      both(s => {
        m.set(CHROME, 0, 0.9, 14);
        m.bar([s * 0.24, 0.96, -0.62], [s * 0.33, 1.0, -0.66], 0.03);
        m.set([0.16, 0.006, 0.008], 0.1, 0.8);
        blob(m, s * 0.34, 1.02, -0.67, 0.07, 0.07, 0.08, 10, 6);
        m.set(RED, 7, 0.4, 13);
        blob(m, s * 0.34, 1.02, -0.68, 0.073, 0.062, 0.082, 10, 6);
        m.set(lamp, 0.8, 0.5, 0);
        pad(m, s * 0.24, 0.82, -0.74, 0.07, 0.05, 0.04, 0.015, 1);
        // mirrors
        m.set(RUB, 0, 0.4);
        m.bar([s * 0.2, 1.08, -0.56], [s * 0.36, 1.24, -0.5], 0.016);
        pad(m, s * 0.37, 1.27, -0.5, 0.13, 0.08, 0.025, 0.012, 1);
        // handlebar and grips
        m.set(CHROME, 0, 0.9, 14);
        m.bar([0, 1.02, -0.5], [s * 0.34, 1.03, -0.36], 0.025, 6);
        m.set(RUB, 0, 0.3);
        m.bar([s * 0.26, 1.025, -0.39], [s * 0.37, 1.03, -0.35], 0.04, 6);
      });
      // seat, the white boxes behind him, the radio on top, the tail and the lamp on its pole
      m.set(...BOOT);
      pad(m, 0, 0.8, 0.34, 0.28, 0.1, 0.62, 0.045, 2);
      both(s => {
        m.set(...PALE);
        pad(m, s * 0.29, 0.62, 0.66, 0.17, 0.32, 0.46, 0.04, 2);
        m.set(CHROME, 0, 0.8, 14);
        m.box(s * 0.378, 0.7, 0.66, 0.006, 0.014, 0.4, '');
        m.set(WHITE, 0.3, 0.3, 1);
        m.move(s * 0.379, 0.52, 0.66, (s * Math.PI) / 2)
          .sign(box, 0, 0, 0, 0.34)
          .pop();
      });
      m.set(...PALE);
      pad(m, 0, 0.93, 0.8, 0.34, 0.2, 0.28, 0.04, 2);
      m.set(WHITE, 0.3, 0.3, 1);
      m.sign(box, 0, 0.87, 0.944, 0.28);
      m.set([0.05, 0.003, 0.003], 0.2, 0.6);
      pad(m, 0, 0.75, 0.93, 0.3, 0.1, 0.08, 0.02, 1);
      m.set(RED, 1.5, 0.6, 11);
      m.box(0, 0.715, 0.972, 0.26, 0.07, 0.008, '');
      both(s => {
        m.set(lamp, 0.8, 0.5, 0);
        pad(m, s * 0.24, 0.78, 0.92, 0.08, 0.05, 0.05, 0.015, 1);
      });
      m.set(WHITE, 0.7, 0.1, 1);
      m.sign(A.plates[2], 0, 0.56, 0.985, 0.22);
      m.set(CHROME, 0, 0.9, 14);
      m.bar([-0.2, 0.8, 0.84], [-0.2, 1.36, 0.88], 0.024, 6);
      m.set([0.16, 0.006, 0.008], 0.1, 0.8);
      m.cyl(-0.2, 1.36, 0.88, 0.06, 0.05, 0.12, 12);
      for (const s of [-1, 1]) {
        // both halves of its glow: one lamp that turns, seen from either side
        m.set(RED, 6, 0.4, 13);
        m.box(-0.2 + s * 0.03, 1.375, 0.88, 0.062, 0.09, 0.124, s < 0 ? 'r' : 'l');
      }
      // the rider: blue, white helmet, belt and gloves, high black boots
      both(s => {
        m.set(...NAVY);
        m.bar([s * 0.1, 0.92, 0.36], [s * 0.26, 0.78, -0.1], 0.17, 9);
        m.set(...BOOT);
        m.bar([s * 0.27, 0.8, -0.1], [s * 0.25, 0.4, 0.14], 0.135, 9);
        pad(m, s * 0.25, 0.37, 0.07, 0.1, 0.1, 0.3, 0.04, 2);
        blob(m, s * 0.265, 0.79, -0.1, 0.085, 0.085, 0.085, 9, 6);
        m.set(...BLUE);
        m.bar([s * 0.2, 1.38, 0.15], [s * 0.33, 1.16, -0.08], 0.125, 9);
        blob(m, s * 0.2, 1.38, 0.15, 0.08, 0.08, 0.08, 9, 6);
        m.bar([s * 0.33, 1.17, -0.07], [s * 0.33, 1.07, -0.3], 0.1, 9);
        m.set(...PALE);
        pad(m, s * 0.325, 1.055, -0.35, 0.1, 0.09, 0.12, 0.035, 2);
        m.bar([s * 0.33, 1.1, -0.22], [s * 0.33, 1.075, -0.31], 0.115, 9);
      });
      m.set(...BLUE);
      limb(
        m,
        [
          [0, 0.84, 0.36, 0.18, 0.14],
          [0, 1.0, 0.33, 0.165, 0.125],
          [0, 1.2, 0.26, 0.2, 0.135],
          [0, 1.36, 0.18, 0.21, 0.12],
          [0, 1.45, 0.13, 0.1, 0.085],
          [0, 1.5, 0.11, 0.06, 0.06],
        ],
        14,
      );
      m.set(...PALE);
      limb(
        m,
        [
          [0, 0.93, 0.345, 0.183, 0.145],
          [0, 0.985, 0.335, 0.18, 0.142],
        ],
        14,
      );
      // the strap across his back
      m.quad([-0.17, 1.02, 0.47], [-0.11, 1.0, 0.475], [0.18, 1.36, 0.315], [0.12, 1.39, 0.31]);
      // helmet, visor and the dark band round it
      blob(m, 0, 1.6, 0.07, 0.135, 0.15, 0.16, 16, 12);
      m.set(...black);
      blob(m, 0, 1.6, 0.066, 0.138, 0.153, 0.163, 16, 12, 0.62, 0.72);
      m.set([0.03, 0.04, 0.06], 0.02, 0.98);
      blob(m, 0, 1.6, 0.03, 0.118, 0.085, 0.145, 14, 8);
      m.set(WHITE, 0.3, 0.3, 1);
      return m;
    },
    glow: () => carGlow({ x: 0.03, y: 0.9, zf: -0.88, zr: 0.98, w: 0.55, beam: 0.035, tail: 0.1, extra: wash }),
  });
  // it leans into a bend as a bicycle does, wheels and all, and stands with a foot down when it has stopped
  const make = bike.make;
  bike.make = () => {
    const o = make(),
      set = o.update,
      tilt = new THREE.Group(),
      [car, wheels] = o.group.children;
    tilt.add(car, wheels);
    o.group.add(tilt);
    let lean = 0;
    o.update = p => {
      const roll = p.roll,
        v = Math.abs(p.speed || 0),
        want = v < 1.2 ? 0.16 : -Math.atan((p.turn || 0) / 9.81) * Math.min(1, v / 5);
      p.roll = 0;
      set(p);
      p.roll = roll;
      lean += (Math.max(-0.8, Math.min(0.8, want)) - lean) * (1 - Math.exp(-(p.dt || 0) * 7));
      tilt.rotation.z = lean;
    };
    return o;
  };
  return [heavy, bike];
}
/** A round of light standing upright, bright in the middle and gone at the rim; seen from in front, not from the side */
function glare(m, x, y, z, rx, ry, seg = 14) {
  const c = m.vert(x, y, z, 0, 0, -1, 0.5, 1);
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * 2 * Math.PI;
    m.vert(x + Math.cos(a) * rx, y + Math.sin(a) * ry, z, 0, 0, -1, 0.5, 0);
    if (i) m.i.push(c, c + i + 1, c + i);
  }
}
