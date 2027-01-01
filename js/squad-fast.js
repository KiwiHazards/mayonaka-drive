// The two newer police cars: the Pursuit Special, a low mid-engined wedge that keeps up with anything, and the unmarked saloon, which looks like
// anybody's until its red lamp comes up on the roof. Built like the other two in squad.js, which hands over its tools.
import { lin, THREE, Mesher, nightMaterial } from './kit.js';

export function fast(K, { RED, white, black, lamp, word, rear, wash }) {
  const { kind, sedan, Shell, smallCar, carGlow, pad, panel, both, span, curve, A, LAMP, CHROME, WHITE, AMBER, RUB } = K,
    DARK = [0.02, 0.02, 0.025],
    CARBON = [lin('#17181d'), 0, 0.55];

  // ---------- pursuit special ----------
  const S = new Shell({
    ZF: -2.28,
    ZR: 2.14,
    rc: 0.16,
    bowF: 0.1,
    bowR: 0.02,
    leanF: 0.2,
    leanR: 0.05,
    twoTone: 0.52,
    flare: 0.05,
    arch: 0.36,
    axles: [-1.36, 1.24],
    hub: 0.325,
    sill: 0.12,
    W: [
      [-2.28, 0.84],
      [-1.3, 0.91],
      [0, 0.885],
      [1.2, 0.945],
      [2.14, 0.91],
    ],
    Y: [
      [-2.28, 0.5],
      [-1.35, 0.72],
      [-0.6, 0.765],
      [0.6, 0.83],
      [1.4, 0.88],
      [2.14, 0.86],
    ],
    C: [
      [-2.28, 0.43],
      [2.14, 0.72],
    ],
    crown: () => 0.025,
    g: {
      zb: [-1.12, 1.5],
      zt: [-0.18, 0.42],
      xb: curve([
        [-1.12, 0.72],
        [0.1, 0.76],
        [1.5, 0.6],
      ]),
      xt: curve([
        [-0.18, 0.54],
        [0.1, 0.55],
        [0.42, 0.53],
      ]),
      yt: curve([
        [-0.18, 1.105],
        [0.1, 1.125],
        [0.42, 1.105],
      ]),
      crownF: 0.03,
      crownM: 0.045,
      crownR: 0.025,
      bowB: 0.12,
      bowT: 0.06,
      bowBr: 0.05,
      bowTr: 0.04,
      belly: 0.014,
    },
  });
  const special = kind({
    name: 'Pursuit Special',
    shell: S,
    length: 4.55,
    width: 1.9,
    kmh: [50, 60],
    siren: true,
    paints: ['#ffffff'],
    wheel: [0.325, 0.255, [[0.16, 0.16, 0.19], 0, 0.9, 14], 0.06],
    at: [
      [-0.79, -1.36],
      [0.79, -1.36],
      [-0.8, 1.24],
      [0.8, 1.24],
    ],
    body() {
      const m = smallCar(S, A, {
        cuts: [-0.78, 0.42],
        handles: [0.2],
        hi: white,
        lo: black,
        plate: 4,
        bumper: { st: black, h: 0.17, y: 0.19, d: 0.1, wrap: 0.34 },
        house: { pil: [0.05, [[0.5, 0.54]], 0.78] },
        plateY: [0.25, 0.32],
        mirrorSt: black,
        // one red line right across the tail, and the brake lamps in it
        tail: [
          [0, 0.95, 0.55, 0.77, DARK, 0, 0, 0.008],
          [0, 0.92, 0.7, 0.735, RED, 1.7, 11, 0.018],
          [0.5, 0.9, 0.6, 0.68, RED, 0.7, 11, 0.014],
          ...[0.52, 0.72].map(x => [x, x + 0.15, 0.61, 0.67, [1, 0.09, 0.05], 2.2, 11, 0.02]),
        ],
        // thin lamps under a dark brow, red ones beside the badge
        nose: [
          [0, 0.92, 0.33, 0.455, DARK, 0, 0, 0.006],
          [0.42, 0.9, 0.405, 0.435, LAMP, 4.2, 10, 0.016],
          [0.6, 0.86, 0.35, 0.39, LAMP, 6, 10, 0.016],
          [0.08, 0.2, 0.36, 0.41, RED, 6, 13, 0.02],
          [0.24, 0.36, 0.36, 0.41, RED, 6, 13, 0.02],
          [0.9, 0.97, 0.35, 0.43, lamp, 0.8, 0, 0.014],
        ],
      });
      m.set(WHITE, 0.3, 0.3, 1);
      for (const f of ['l', 'r']) panel(m, S, f, -0.5, 0.2, 0.22, 0.49, 0.012, word);
      panel(m, S, 'b', -0.18, 0.18, 0.79, 0.86, 0.012, rear);
      // a black tongue up the bonnet, with two vents
      const top = (x, z) => S.top(x, z) + 0.008;
      m.set(...black);
      for (const [z0, z1] of [
        [-2.05, -1.72],
        [-1.72, -1.4],
        [-1.4, -1.18],
      ])
        m.quad([-0.3, top(0.3, z0), z0], [0.3, top(0.3, z0), z0], [0.34, top(0.34, z1), z1], [-0.34, top(0.34, z1), z1]);
      m.set(DARK, 0, 0.2);
      both(s => {
        for (let i = 0; i < 3; i++) m.box(s * 0.52, S.top(0.52, -1.66 + i * 0.09) - 0.004, -1.66 + i * 0.09, 0.24, 0.014, 0.035, '');
      });
      // intakes behind the doors, skirts, a splitter and the fins of the diffuser
      both(s => {
        m.set(DARK, 0, 0.2);
        m.box(s * (S.W(0.72) + 0.005), 0.5, 0.72, 0.03, 0.17, 0.3, '');
        m.set(...black);
        m.box(s * (S.W(0.6) + 0.012), 0.48, 0.56, 0.05, 0.21, 0.035, '');
        m.set(...CARBON);
        m.box(s * 0.885, 0.1, -0.05, 0.08, 0.09, 1.75, '');
        m.set(RED, 5, 0.4, 13); // a red line along each skirt, lit with the bar
        m.box(s * 0.928, 0.135, -0.05, 0.012, 0.02, 1.4, '');
      });
      m.set(...CARBON);
      pad(m, 0, 0.125, -2.3, 1.62, 0.03, 0.26, 0.012, 1);
      for (const x of [-0.45, -0.15, 0.15, 0.45]) m.box(x, 0.12, 2.18, 0.02, 0.12, 0.2, '');
      // three low bars over the engine
      m.set(...black);
      for (let i = 0; i < 3; i++) m.box(0, 1.045 - i * 0.075, 0.66 + i * 0.24, 0.92 - i * 0.05, 0.022, 0.17, '');
      // the wing: a wide blade on two stays, with end plates
      m.set(...CARBON);
      both(s => m.box(s * 0.5, 0.86, 1.94, 0.035, 0.25, 0.16, ''));
      pad(m, 0, 1.115, 1.96, 1.72, 0.035, 0.3, 0.015, 1);
      both(s => m.box(s * 0.865, 1.03, 1.96, 0.025, 0.16, 0.34, ''));
      m.set(RED, 2.4, 0.6, 12);
      m.box(0, 1.1, 2.115, 0.7, 0.022, 0.012, '');
      // a bar as flat as a blade: dark glass with eight cells
      m.set([0.09, 0.01, 0.014], 0.05, 0.9);
      pad(m, 0, 1.165, 0.14, 1.12, 0.05, 0.19, 0.02, 2);
      m.set(RED, 7, 0.4, 13);
      both(s => {
        for (let i = 0; i < 4; i++) pad(m, s * (0.12 + i * 0.13), 1.168, 0.14, 0.1, 0.04, 0.205, 0.012, 1);
      });
      return m;
    },
    glow: () => carGlow({ x: 0.7, y: 0.42, zf: -2.34, zr: 2.18, extra: wash }),
  });

  // ---------- unmarked: somebody's saloon, washed a little too often ----------
  const U = sedan({
    ZF: -2.38,
    ZR: 2.34,
    twoTone: 0.5,
    W: [
      [-2.4, 0.82],
      [-1.2, 0.86],
      [1.2, 0.86],
      [2.4, 0.83],
    ],
    axles: [-1.43, 1.33],
  });
  const plain = kind({
    name: 'Unmarked',
    shell: U,
    length: 4.92,
    width: 1.74,
    kmh: [54, 66],
    siren: true,
    paints: ['#171c2b', '#2b2d33'],
    wheel: [0.315, 0.2, [[0.4, 0.4, 0.44], 0, 0.7], 0.03],
    at: [
      [-0.76, -1.43],
      [0.76, -1.43],
      [-0.76, 1.33],
      [0.76, 1.33],
    ],
    body() {
      const m = smallCar(U, A, {
        cuts: [-0.72, 0.3, 1.02],
        handles: [0.1, 0.92],
        plate: 1,
        bumper: { st: black, h: 0.17, y: 0.29, d: 0.11 },
        house: { pil: [0.05, [[0.46, 0.49]], 0.86] },
        plateY: [0.3, 0.6],
        plateZ: 0.03,
        tail: [
          [0.28, 0.93, 0.59, 0.79, [0.05, 0.003, 0.003], 0.2, 11, 0.008],
          [0.46, 0.91, 0.69, 0.775, RED, 1, 11],
          [0.5, 0.87, 0.705, 0.76, [1, 0.09, 0.05], 1.8, 11, 0.015],
          [0.46, 0.91, 0.605, 0.67, lamp, 0.6, 0],
        ],
        nose: [
          [0, 0.36, 0.52, 0.74, DARK, 0, 0, 0.01],
          ...[0.57, 0.63, 0.69].map(y => [0, 0.36, y, y + 0.01, CHROME, 0, 14, 0.018]),
          [0.38, 0.8, 0.54, 0.71, CHROME, 0, 14, 0.008],
          [0.4, 0.58, 0.56, 0.69, LAMP, 1.4, 10, 0.014],
          [0.6, 0.78, 0.56, 0.69, LAMP, 5.5, 10, 0.014],
          [0.81, 0.93, 0.56, 0.69, AMBER.map(v => v * 0.6), 0.8, 0, 0.012],
          [0.1, 0.24, 0.585, 0.625, RED, 6, 13, 0.02], // behind the grille: dark until it is wanted
        ],
      });
      both(s => {
        m.set(CHROME, 0, 0.9, 14);
        U.band(m, s, span(U.uz(-1.05), U.uz(0.95), 3), 0.775, 0.785, 0.01, { lid: false, caps: false });
      });
      // what gives it away: two aerials
      m.set(RUB, 0, 0.4);
      for (const x of [0.52, -0.3]) m.bar([x, 0.96, 1.95], [x + 0.02, 1.62, 2.16], 0.011);
      return m;
    },
    glow: () => carGlow({ x: 0.67, y: 0.62, zf: -2.42, zr: 2.38, extra: wash }),
  });
  // the lamp the second man puts on the roof
  let dome;
  const make = plain.make;
  plain.make = () => {
    const car = make(),
      set = car.update;
    if (!dome) {
      const m = new Mesher();
      m.set(RUB, 0, 0.3).cyl(0, 0, 0, 0.1, 0.1, 0.03, 12);
      m.set([0.35, 0.012, 0.01], 0.3, 0.8).cyl(0, 0.03, 0, 0.085, 0.06, 0.13, 12);
      m.set(RED, 7, 0.4, 13).cyl(0, 0.04, 0, 0.09, 0.066, 0.1, 12);
      dome = m.build();
    }
    const lampM = nightMaterial({ own: true }),
      glow = [1, 1, 0, 0],
      top = new THREE.Mesh(dome, lampM);
    lampM.uniforms.uGlow = { value: glow };
    top.position.set(-0.34, 1.435, 0.05);
    top.visible = false;
    car.group.add(top);
    car.update = p => {
      set(p);
      top.visible = !!p.siren;
      glow[3] = 0.25 + Math.abs(p.siren || 0);
    };
    return car;
  };
  return [special, plain];
}
/** A steel bar in front of the nose of the police car you drive: the ram bar of js/force.js. z: where the nose ends, y: how high it is */
export function ramBar(level) {
  const m = new Mesher(),
    TUBE = [lin('#8f95a3'), 0.03, 0.95],
    PLATE = [lin('#24262e'), 0.01, 0.6],
    BOLT = [lin('#c9ccd4'), 0.02, 0.9, 14],
    pipe = (...p) => {
      m.set(...TUBE);
      for (let i = 1; i < p.length; i++) m.bar(p[i - 1], p[i], 0.05, 12);
    };
  // two plates with rubber on their edge, and the tubes between them
  for (const s of [-1, 1]) {
    m.set(...PLATE).box(s * 0.34, 0.2, 0, 0.05, 0.4, 0.09, '');
    m.set(lin('#0c0c0f'), 0, 0.15).box(s * 0.34, 0.22, -0.06, 0.066, 0.36, 0.03, '');
    m.set(...BOLT);
    for (const y of [0.27, 0.43, 0.54]) m.box(s * 0.368, y, 0.0, 0.008, 0.022, 0.022, '');
    m.set(lin('#ff2a1e'), 0.5, 0.4).box(s * 0.34, 0.6, -0.02, 0.066, 0.03, 0.06, '');
  }
  pipe([-0.34, 0.565, -0.02], [0.34, 0.565, -0.02]);
  pipe([-0.34, 0.4, -0.02], [0.34, 0.4, -0.02]);
  if (level > 1)
    for (const s of [-1, 1]) {
      pipe(
        [s * 0.34, 0.565, -0.02],
        [s * 0.6, 0.55, 0.01],
        [s * 0.755, 0.47, 0.08],
        [s * 0.77, 0.3, 0.12],
        [s * 0.7, 0.235, 0.07],
        [s * 0.34, 0.24, -0.01],
      );
      pipe([s * 0.34, 0.4, -0.02], [s * 0.76, 0.4, 0.1]);
    }
  if (level > 2) {
    // a skid plate, hazard stripes, and two lamps of its own
    m.set(...BOLT).quad([0.36, 0.17, 0.02], [-0.36, 0.17, 0.02], [-0.33, 0.33, -0.075], [0.33, 0.33, -0.075]);
    m.set(...BOLT).box(0, 0.325, -0.06, 0.66, 0.02, 0.05, '');
    for (let i = 0; i < 6; i++) {
      const x = -0.29 + i * 0.105;
      m.set(lin(i % 2 ? '#15151a' : '#f0a81c'), 0.12, 0.3).box(x + 0.0265, 0.345, -0.085, 0.105, 0.05, 0.02, '');
    }
    for (const s of [-1, 1]) {
      m.set(...PLATE).box(s * 0.19, 0.6, -0.02, 0.17, 0.1, 0.07, '');
      m.set([1, 0.82, 0.45], 1.6, 0.8).box(s * 0.19, 0.612, -0.062, 0.146, 0.076, 0.016, '');
    }
  }
  return m.mesh(nightMaterial({ own: true }));
}
