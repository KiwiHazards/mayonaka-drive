// The Yosame-kai's cars: an enforcer saloon and a long limousine, on the traffic models' machinery (createTraffic in cars.js hands over its tools).
// Nothing is built until a job asks for one.

export const BLACK = {
  margrave: { name: 'Kitano Margrave', jp: '北野マーグレイヴ' },
  regent: { name: 'Ginza Regent long body', jp: '銀座リージェント' },
};
/** What fx.js wants to know about a car: wheels, lamps, exhausts */
const specs = (r, x, zf, zr, front, back, lampX, tailX, y) => ({
  tyreR: r,
  wheels: [
    [-x, zf],
    [x, zf],
    [-x, zr],
    [x, zr],
  ],
  exhausts: [
    [-0.5, 0.22, back],
    [0.5, 0.22, back],
  ],
  tail: [
    [-tailX, y + 0.05, back + 0.02],
    [tailX, y + 0.05, back + 0.02],
  ],
  head: [
    [-lampX, y, front],
    [lampX, y, front],
  ],
});
const MARGRAVE = specs(0.32, 0.77, -1.48, 1.36, -2.46, 2.44, 0.66, 0.6, 0.6),
  REGENT = specs(0.325, 0.79, -2.12, 2.1, -3.2, 3.2, 0.68, 0.62, 0.64);

export function blackCars({ kind, smallCar, sedan, carGlow, A, atlas, span, both, pad, pool, CHROME, RUB, LAMP, RED, AMBER }) {
  const at = s => s.wheels,
    steel = [CHROME, 0, 0.95, 14],
    dark = [[0.012, 0.012, 0.016], 0, 0.95, 14],
    gold = [[0.75, 0.5, 0.16], 0.12, 0.9, 14],
    smoke = { bg: '#07080d' };
  // windows like black glass, with only the street in them
  const tinted = atlas.draw(64, 30, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#141a2c');
      q.addColorStop(0.5, smoke.bg);
      q.addColorStop(1, '#030306');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(120,150,210,.16)';
      for (let y = 0; y < h; y++) g.fillRect(8 + ((h - y) >> 1), y, 7, 1);
    }),
    // the house's umbrella, in gold on black
    badge = atlas.draw(16, 16, g => {
      g.fillStyle = '#0a090c';
      g.fillRect(0, 0, 16, 16);
      g.fillStyle = '#ffce6a';
      for (let x = -6; x <= 6; x++) {
        const h = Math.round(Math.sqrt(Math.max(0, 36 - x * x)) * 0.8);
        g.fillRect(8 + x, 8 - h, 1, h);
      }
      g.fillRect(8, 2, 1, 12);
      g.fillRect(9, 13, 2, 1);
    }),
    curtain = (posts, len) =>
      atlas.draw(128, 24, (g, w, h) => {
        const q = g.createLinearGradient(0, 0, 0, h);
        q.addColorStop(0, '#1a2032');
        q.addColorStop(1, '#08080e');
        g.fillStyle = q;
        g.fillRect(0, 0, w, h);
        // pleated curtains behind the rear windows, drawn back a hand's width, with a warm lamp inside
        for (const [a, b] of len) {
          for (let x = a; x < b; x++) {
            const d = Math.min(x - a, b - x - 1),
              open = d > (b - a) * 0.3;
            if (open) {
              g.fillStyle = `rgba(255,190,110,${0.16 + 0.1 * Math.sin(x)})`;
              g.fillRect(x, 5, 1, h);
            } else {
              g.fillStyle = x % 3 ? '#c8bda8' : '#7c7264';
              g.fillRect(x, 0, 1, h);
            }
          }
          g.fillStyle = '#e6dcc6';
          g.fillRect(a, 0, b - a, 3);
        }
        for (const x of posts) {
          g.fillStyle = '#07070b';
          g.fillRect(x, 0, 2, h);
        }
      });

  const low = sedan({
    ZF: -2.4,
    ZR: 2.38,
    rc: 0.09,
    twoTone: 0.36,
    arch: 0.355,
    axles: [MARGRAVE.wheels[0][1], MARGRAVE.wheels[2][1]],
    sill: 0.155,
    W: [
      [-2.45, 0.83],
      [-1.2, 0.87],
      [1.2, 0.87],
      [2.45, 0.84],
    ],
    Y: [
      [-2.45, 0.76],
      [-0.9, 0.875],
      [1.4, 0.92],
      [2.45, 0.91],
    ],
    C: [
      [-2.45, 0.66],
      [2.45, 0.74],
    ],
    g: {
      ...sedan().g,
      zb: [-0.78, 1.56],
      zt: [-0.12, 1.0],
      xb: z => 0.755 - 0.02 * Math.abs(z),
      xt: z => 0.6 - 0.012 * Math.abs(z),
      yt: z => 1.335 - 0.05 * (z - 0.4) ** 2,
    },
  });
  const margrave = kind({
    name: 'Margrave',
    length: 5.02,
    width: 1.76,
    kmh: [0, 0],
    paints: ['#07070a'],
    wheel: [0.32, 0.2, [[0.62, 0.5, 0.3], 0, 0.9, 14], 0.045],
    at: at(MARGRAVE),
    body() {
      const S = low,
        m = smallCar(
          S,
          { ...A, screen: tinted, rear: tinted, flank: tinted },
          {
            cuts: [-0.64, 0.36, 1.08],
            handles: [0.14, 0.96],
            plate: 3,
            bumper: { h: 0.2, y: 0.2, d: 0.13, st: dark },
            house: { pil: [0.05, [[0.47, 0.5]], 0.84], trim: [0.05, 0.05, 0.06] },
            strip: { st: gold, y0: 0.35, y1: 0.362 },
            plateY: [0.3, 0.52],
            plateZ: 0.03,
            tail: [
              [0, 0.93, 0.55, 0.75, [0.03, 0.002, 0.003], 0.1, 11, 0.008],
              [0.03, 0.9, 0.655, 0.705, RED, 0.85, 11],
              [0.05, 0.88, 0.668, 0.692, [1, 0.08, 0.04], 1.9, 11, 0.015],
              [0.62, 0.9, 0.575, 0.625, AMBER.map(v => v * 0.4), 3, 13],
              [0.34, 0.9, 0.755, 0.762, gold[0], 0.1, 14, 0.016],
            ],
            nose: [
              [0, 0.42, 0.46, 0.68, [0.02, 0.02, 0.026], 0, 14, 0.026],
              ...[0.485, 0.525, 0.565, 0.605, 0.645].map(y => [0, 0.39, y, y + 0.013, CHROME, 0, 14, 0.036]),
              [0.44, 0.84, 0.49, 0.665, [0.05, 0.05, 0.06], 0, 14, 0.008],
              [0.46, 0.63, 0.51, 0.645, LAMP, 2.2, 10, 0.014],
              [0.65, 0.82, 0.51, 0.645, LAMP, 5.5, 10, 0.014],
              [0.85, 0.96, 0.5, 0.655, AMBER.map(v => v * 0.6), 1.4, 10, 0.012],
            ],
          },
        );
      both(sx => {
        // yellow fog lamps under the bumper, a deep chin, side skirts
        m.set([1, 0.62, 0.12], 3.2, 0.6, 10);
        pad(m, sx * 0.56, 0.255, S.ZF - 0.15, 0.17, 0.075, 0.04, 0.015, 1);
        m.set(...dark);
        S.sweep(
          m,
          sx,
          [0, 1, 1.4, 1.8, 2, S.uz(S.axles[0] - S.arch - 0.06)],
          [
            [0, 0.11],
            [0.1, 0.12],
            [0.11, 0.19],
            [0, 0.2],
          ],
          q => 0.3 + 0.7 * q,
        );
      });
      m.set('#ffffff', 0.5, 0.4, 1);
      m.move(0, 0, S.ZF - 0.045, Math.PI)
        .sign(badge, 0, 0.57, 0, 0.13)
        .pop();
      // the boomerang aerial on the boot
      m.set(RUB, 0, 0.6);
      m.bar([0, 0.9, 1.98], [0, 1.06, 2.02], 0.014);
      m.bar([0, 1.06, 2.02], [-0.3, 1.13, 2.12], 0.016);
      m.bar([0, 1.06, 2.02], [0.3, 1.13, 2.12], 0.016);
      return m;
    },
    glow: () => carGlow({ x: 0.66, y: 0.58, zf: -2.46, zr: 2.42 }),
  });

  const long = sedan({
    ZF: -3.16,
    ZR: 3.14,
    twoTone: 0.42,
    arch: 0.35,
    axles: [REGENT.wheels[0][1], REGENT.wheels[2][1]],
    W: [
      [-3.2, 0.85],
      [-2, 0.89],
      [2, 0.89],
      [3.2, 0.86],
    ],
    Y: [
      [-3.2, 0.86],
      [-1.6, 0.965],
      [2.1, 0.99],
      [3.2, 0.975],
    ],
    C: [
      [-3.2, 0.75],
      [3.2, 0.81],
    ],
    g: {
      ...sedan().g,
      zb: [-1.6, 2.22],
      zt: [-1.04, 1.78],
      xb: z => 0.785 - 0.012 * Math.abs(z),
      xt: z => 0.655 - 0.008 * Math.abs(z),
      yt: z => 1.485 - 0.018 * (z - 0.3) ** 2,
    },
  });
  const sideGlass = curtain(
    [28, 62, 94],
    [
      [64, 94],
      [96, 124],
    ],
  );
  const regent = kind({
    name: 'Regent',
    length: 6.55,
    width: 1.8,
    kmh: [0, 0],
    paints: ['#08080c'],
    wheel: [0.325, 0.18, steel, 0.02],
    at: at(REGENT),
    body() {
      const S = long,
        m = smallCar(
          S,
          { ...A, flankLace: sideGlass },
          {
            cuts: [-1.44, -0.42, 0.72, 1.74],
            handles: [-0.64, 1.5],
            plate: 1,
            mirrors: 'fender',
            bumper: { h: 0.17, y: 0.32, d: 0.13 },
            decks: {},
            house: {
              pil: [
                0.05,
                [
                  [0.265, 0.285],
                  [0.545, 0.565],
                ],
                0.9,
              ],
              lace: true,
              roof: [[0.028, 0.026, 0.03], 0, 0.35],
            },
            strip: { st: steel, y0: 0.42, y1: 0.45 },
            plateY: [0.33, 0.62],
            plateZ: 0.03,
            tail: [
              [0.24, 0.94, 0.6, 0.82, [0.05, 0.003, 0.003], 0.2, 11, 0.008],
              ...[0.27, 0.49, 0.71].flatMap(x => [
                [x, x + 0.19, 0.625, 0.8, RED, 0.8, 11],
                [x + 0.03, x + 0.16, 0.65, 0.775, [1, 0.09, 0.05], 1.7, 11, 0.015],
              ]),
              [0, 0.95, 0.825, 0.84, CHROME, 0, 14, 0.018],
              [0.24, 0.95, 0.585, 0.6, CHROME, 0, 14, 0.018],
            ],
            nose: [
              [0, 0.3, 0.5, 0.84, CHROME, 0, 14, 0.05],
              [0, 0.27, 0.52, 0.81, [0.015, 0.015, 0.02], 0, 0, 0.054],
              ...[0, 0.045, 0.09, 0.135, 0.18, 0.225].map(x => [x, x + 0.016, 0.52, 0.81, CHROME, 0, 14, 0.064]),
              [0.36, 0.84, 0.55, 0.75, CHROME, 0, 14, 0.008],
              [0.39, 0.58, 0.575, 0.725, LAMP, 1.6, 10, 0.016],
              [0.62, 0.81, 0.575, 0.725, LAMP, 5.5, 10, 0.016],
              [0.86, 0.97, 0.56, 0.74, AMBER.map(v => v * 0.6), 1.4, 10, 0.012],
            ],
          },
        );
      both(sx => {
        m.set(...steel);
        S.band(m, sx, span(S.uz(-1.85), S.uz(1.7), 5), 0.805, 0.818, 0.01, { lid: false, caps: false });
        S.band(m, sx, span(S.uz(-1.7), S.uz(1.68), 5), 0.2, 0.245, 0.01, { lid: false, caps: false });
        // a small flag on each wing
        m.bar([sx * 0.76, 0.86, -2.98], [sx * 0.76, 1.13, -2.96], 0.008);
      });
      m.set(...steel);
      m.box(0, 0.88, -3.08, 0.02, 0.1, 0.05, '');
      m.set([1, 0.7, 0.36], 1.1);
      m.box(0, 1.33, 1.93, 0.34, 0.03, 0.02, ''); // the reading lamp
      return m;
    },
    glow: () =>
      carGlow({
        x: 0.68,
        y: 0.65,
        zf: -3.2,
        zr: 3.18,
        w: 1.1,
        extra: m => {
          m.set([1, 0.75, 0.42], 0.07, 0);
          for (const s of [-1, 1]) pool(m, s * 1.5, 0.9, 0.7, 1.2, 0.024, 12);
        },
      }),
  });
  const wrap = (ty, sp) => () => {
    const o = ty.make();
    o.group.userData.ty = ty;
    return { group: o.group, update: o.update, specs: sp };
  };
  return { margrave: wrap(margrave, MARGRAVE), regent: wrap(regent, REGENT) };
}
