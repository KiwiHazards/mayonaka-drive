// The police cars: a boxy black and white patrol saloon and a low interceptor. Built from the same shells, lamps and glow as the traffic in cars.js,
// which lends its tools as K. The two newer ones are in squad-fast.js, the heavy unit and the white bike in squad-heavy.js. Their red roof bars use the "indicator" lamp: update({siren}) lights the left half when below zero, the right half above.
import { lin } from './kit.js';
import { fast } from './squad-fast.js';
import { odd } from './squad-heavy.js';

const PI = Math.PI,
  RED = [1, 0.035, 0.03],
  STEEL = [0.55, 0.56, 0.6];

/** Two kinds like those of createTraffic: {name, length, width, kmh, make()} */
export function squad(K) {
  const { kind, sedan, Shell, smallCar, carGlow, pool, pad, panel, both, span, curve, A, atlas, LAMP, CHROME, WHITE, AMBER, RUB } = K;
  const { Atlas } = K,
    white = [lin('#eceae2'), 0, 0.85],
    black = [lin('#101116'), 0, 0.85],
    lamp = AMBER.map(v => v * 0.6);
  const word = atlas.draw(74, 34, g => {
      g.fillStyle = '#111217';
      g.fillRect(0, 0, 74, 34);
      Atlas.text(g, '警察', 5, 0, '#f4f1e6', 32);
    }),
    rear = atlas.draw(44, 20, g => {
      g.fillStyle = '#eceae2';
      g.fillRect(0, 0, 44, 20);
      Atlas.text(g, '警察', 6, 2, '#15161c', 16);
    });
  /** The bar across the roof: red domes at both ends, a white speaker in the middle */
  const bar = (m, y, z, w, h, d) => {
    m.set(CHROME, 0, 0.9, 14);
    m.box(0, y, z, w * 0.96, 0.03, d * 0.7, '');
    for (const s of [-1, 1]) {
      m.set([0.16, 0.006, 0.008], 0.1, 0.8);
      pad(m, s * w * 0.31, y + 0.03 + h / 2, z, w * 0.37, h, d, 0.03, 2);
      m.set(RED, 6, 0.4, 13);
      pad(m, s * w * 0.31, y + 0.03 + h / 2, z, w * 0.372, h * 0.82, d + 0.012, 0.03, 2);
    }
    m.set(lin('#d9d8d2'), 0, 0.6);
    pad(m, 0, y + 0.03 + h * 0.45, z, w * 0.24, h * 0.85, d * 0.86, 0.03, 1);
    m.set(RUB, 0, 0.3);
    m.box(0, y + 0.05, z - d * 0.44, w * 0.18, h * 0.5, 0.012, '');
  };
  /** Red light thrown on the road, only while the bar is lit */
  const wash = m => {
    m.set(RED, 0.34, 0, 13);
    pool(m, 0, 0.2, 4.2, 5.4, 0.026, 22);
  };

  // ---------- patrol: an upright four-door on steel wheels ----------
  const patrolS = sedan({
    ZF: -2.36,
    ZR: 2.34,
    twoTone: 0.66,
    W: [
      [-2.4, 0.81],
      [-1.2, 0.85],
      [1.2, 0.85],
      [2.4, 0.82],
    ],
    axles: [-1.43, 1.33],
  });
  const patrol = kind({
    name: 'Patrol',
    shell: patrolS,
    length: 4.9,
    width: 1.72,
    kmh: [38, 50],
    siren: true,
    paints: ['#ffffff'],
    wheel: [0.315, 0.18, [STEEL, 0, 0.6], 0.02],
    at: [
      [-0.75, -1.43],
      [0.75, -1.43],
      [-0.75, 1.33],
      [0.75, 1.33],
    ],
    body() {
      const S = patrolS,
        m = smallCar(S, A, {
          cuts: [-0.72, 0.3, 1.02],
          handles: [0.1, 0.92],
          hi: white,
          lo: black,
          plate: 1,
          mirrors: 'fender',
          bumper: { h: 0.15, y: 0.31, d: 0.11 },
          house: { pil: [0.05, [[0.46, 0.49]], 0.86] },
          plateY: [0.32, 0.6],
          plateZ: 0.03,
          tail: [
            [0.3, 0.92, 0.59, 0.79, [0.05, 0.003, 0.003], 0.2, 11, 0.008],
            [0.46, 0.68, 0.605, 0.775, RED, 1.1, 11],
            [0.49, 0.65, 0.625, 0.755, [1, 0.09, 0.05], 1.9, 11, 0.015],
            [0.7, 0.9, 0.605, 0.775, lamp, 0.7, 0],
            [0.32, 0.44, 0.605, 0.775, [0.24, 0.23, 0.25], 0.03, 0],
          ],
          nose: [
            [0, 0.36, 0.52, 0.74, [0.015, 0.015, 0.02], 0, 0, 0.01],
            ...[0.56, 0.6, 0.64, 0.68].map(y => [0, 0.36, y, y + 0.012, CHROME, 0, 14, 0.018]),
            [0.38, 0.76, 0.53, 0.72, CHROME, 0, 14, 0.008],
            [0.4, 0.56, 0.55, 0.7, LAMP, 1.4, 10, 0.014],
            [0.58, 0.74, 0.55, 0.7, LAMP, 5.5, 10, 0.014],
            [0.78, 0.92, 0.55, 0.7, lamp, 0.8, 0, 0.012],
            [0.2, 0.32, 0.58, 0.67, RED, 6, 13, 0.024],
          ],
        });
      m.set(WHITE, 0.3, 0.3, 1);
      for (const f of ['l', 'r']) panel(m, S, f, -0.62, 0.2, 0.27, 0.6, 0.012, word);
      panel(m, S, 'b', -0.23, 0.23, 0.8, 0.94, 0.012, rear);
      bar(m, 1.445, 0.16, 1.16, 0.115, 0.24);
      m.set(RUB, 0, 0.4);
      m.bar([0.5, 0.96, 1.95], [0.52, 1.75, 2.2], 0.012);
      return m;
    },
    glow: () => carGlow({ x: 0.66, y: 0.62, zf: -2.4, zr: 2.38, extra: wash }),
  });

  // ---------- interceptor: a wide fastback with a slim bar and a wing ----------
  const swiftS = new Shell({
    ZF: -2.2,
    ZR: 2.16,
    rc: 0.13,
    bowF: 0.05,
    bowR: 0.02,
    leanF: 0.12,
    leanR: 0.08,
    twoTone: 0.56,
    flare: 0.035,
    arch: 0.35,
    axles: [-1.32, 1.22],
    hub: 0.315,
    sill: 0.15,
    W: [
      [-2.2, 0.82],
      [-1.2, 0.875],
      [1.1, 0.885],
      [2.2, 0.85],
    ],
    Y: [
      [-2.2, 0.62],
      [-0.9, 0.835],
      [0.3, 0.86],
      [1.6, 0.9],
      [2.2, 0.885],
    ],
    C: [
      [-2.2, 0.55],
      [2.2, 0.74],
    ],
    crown: () => 0.03,
    g: {
      zb: [-0.82, 1.75],
      zt: [-0.1, 0.66],
      xb: curve([
        [-0.82, 0.74],
        [0.3, 0.755],
        [1.75, 0.67],
      ]),
      xt: curve([
        [-0.1, 0.58],
        [0.3, 0.59],
        [0.66, 0.57],
      ]),
      yt: curve([
        [-0.1, 1.215],
        [0.25, 1.235],
        [0.66, 1.21],
      ]),
      crownF: 0.025,
      crownM: 0.045,
      crownR: 0.025,
      bowB: 0.09,
      bowT: 0.05,
      bowBr: 0.05,
      bowTr: 0.04,
      belly: 0.014,
    },
  });
  const swift = kind({
    name: 'Interceptor',
    shell: swiftS,
    length: 4.6,
    width: 1.79,
    kmh: [50, 60],
    siren: true,
    paints: ['#ffffff'],
    wheel: [0.315, 0.225, [[0.62, 0.62, 0.66], 0, 0.9, 14], 0.05],
    at: [
      [-0.76, -1.32],
      [0.76, -1.32],
      [-0.77, 1.22],
      [0.77, 1.22],
    ],
    body() {
      const S = swiftS,
        m = smallCar(S, A, {
          cuts: [-0.64, 0.56],
          handles: [0.36],
          hi: white,
          lo: black,
          plate: 4,
          bumper: { st: black, h: 0.2, y: 0.22, d: 0.09, wrap: 0.3 },
          house: { pil: [0.05, [[0.47, 0.505]], 0.8] },
          plateY: [0.28, 0.34],
          mirrorSt: black,
          tail: [
            [0, 0.92, 0.6, 0.76, [0.03, 0.004, 0.006], 0, 0, 0.008],
            [0.34, 0.9, 0.615, 0.745, RED, 0.9, 11],
            ...[0.38, 0.62].map(x => [x, x + 0.17, 0.63, 0.73, [1, 0.09, 0.05], 2, 11, 0.016]),
          ],
          nose: [
            [0, 0.34, 0.46, 0.55, [0.02, 0.02, 0.025], 0, 0, 0.006],
            [0.38, 0.76, 0.47, 0.57, LAMP, 1.6, 10, 0.012],
            [0.54, 0.75, 0.48, 0.56, LAMP, 5.5, 10, 0.016],
            [0.8, 0.95, 0.47, 0.57, lamp, 0.8, 0, 0.012],
            [0.16, 0.3, 0.48, 0.53, RED, 6, 13, 0.02],
          ],
        });
      m.set(WHITE, 0.3, 0.3, 1);
      for (const f of ['l', 'r']) panel(m, S, f, -0.52, 0.22, 0.24, 0.54, 0.012, word);
      panel(m, S, 'b', -0.2, 0.2, 0.775, 0.875, 0.012, rear);
      bar(m, 1.25, 0.2, 1.04, 0.075, 0.2);
      m.set(...black);
      both(s => m.box(s * 0.56, 0.9, 1.95, 0.035, 0.17, 0.14, ''));
      pad(m, 0, 1.09, 1.97, 1.44, 0.035, 0.25, 0.015, 1);
      return m;
    },
    glow: () => carGlow({ x: 0.64, y: 0.52, zf: -2.24, zr: 2.2, extra: wash }),
  });
  // 0 patrol car, 1 interceptor, 2 pursuit special, 3 unmarked, 4 heavy unit, 5 white bike
  return [
    patrol,
    swift,
    ...fast(K, { RED, white, black, lamp, word, rear, wash }),
    ...odd(K, { RED, white, black, lamp, word, bar, wash }),
  ];
}
/** Where fx.js finds the wheels and lamps of each */
export const SQUAD_SPECS = {
  Patrol: spots(0.75, -1.43, 1.33, 0.57, 0.69, 2.38, 0.66, 0.62, -2.4),
  Interceptor: spots(0.77, -1.32, 1.22, 0.66, 0.68, 2.2, 0.64, 0.52, -2.24),
  'Pursuit Special': spots(0.8, -1.36, 1.24, 0.66, 0.65, 2.18, 0.7, 0.42, -2.34),
  Unmarked: spots(0.76, -1.43, 1.33, 0.64, 0.73, 2.38, 0.67, 0.62, -2.42),
  'Heavy unit': spots(0.8, -1.4, 1.42, 0.79, 0.95, 2.44, 0.64, 0.91, -2.34),
  'White bike': spots(0.02, -0.8, 0.72, 0.06, 0.75, 0.98, 0.03, 0.9, -0.86),
};
function spots(x, zf, zr, tx, ty, tz, hx, hy, hz) {
  return {
    tyreR: 0.315,
    wheels: [
      [-x, zf],
      [x, zf],
      [-x, zr],
      [x, zr],
    ],
    exhausts: [[-0.45, 0.24, tz]],
    tail: [
      [-tx, ty, tz],
      [tx, ty, tz],
    ],
    head: [
      [-hx, hy, hz],
      [hx, hy, hz],
    ],
  };
}
