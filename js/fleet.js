// The campaign garage: seven cars, their paints, wheels, wings and underglow. The coupe comes from cars.js; the other six are
// new shells and details hung on the same machinery (see createHero), so lamps, wheels, wipers, gauges and hands all behave alike.
// Car space as in cars.js: metres, origin on the ground under the middle, -z forward, +x right.
import { THREE, Mesher, Atlas, V3, glowMaterial, lin, clamp, lerp } from './kit.js';
import { findOf } from './finds.js';
import { dressFind } from './finds-look.js';
import { attach } from './livery.js';
import { mirrorShells, mirrorGlass } from './mirrors.js';
import { interiorOf } from './interiors.js';
import { podHinge, podLids, podWells, podMatrix, turnLids } from './popups.js';
import {
  createHero,
  setCoarse,
  Shell,
  patch,
  both,
  ribbon,
  lathe,
  pad,
  blob,
  limb,
  curve,
  span,
  cross,
  norm,
  LAMP,
  RED,
  AMBER,
  heroShell,
  heroBody,
  heroWheel,
  Gauges,
  newArt,
  carMaterial,
  carGlass,
  shadow,
  roadLight,
} from './cars.js';
import { fitted } from './fitted.js';
import { MYTH_DETAIL, mythArt, mythKit, mythPaint, mythSpecs } from './mythcars.js';
import { isMyth } from './myths.js';
import { EXTRA_IDS, FIRST_IDS, recordOf, rows, shapeOf } from './carlist.js';
const PI = Math.PI;

export const CARS = FIRST_IDS.map(id => ({ id, name: recordOf(id).stats.name, jp: recordOf(id).stats.jp })); // each in its own file (js/cars)
export const PAINTS = [
  { name: 'Pearl', jp: '真珠', hex: '#f0e6dc' },
  { name: 'Signal red', jp: '赤', hex: '#c81e28' },
  { name: 'Harbour blue', jp: '港の青', hex: '#1f4fc4' },
  { name: 'Lagoon', jp: '青緑', hex: '#1f8f93' },
  { name: 'Champagne', jp: '金', hex: '#d6aa62', lit: '#cdb086' },
  { name: 'Night plum', jp: '夜の紫', hex: '#5a2a8c' },
  { name: 'Lemon', jp: '檸檬', hex: '#f0c020' },
  { name: 'Graphite', jp: '黒鉛', hex: '#30343e' },
  { name: 'Night rain', jp: '夜雨', hex: '#0a1730', lit: '#0d2748' }, // a gift, never sold: GIFT_PAINT in story.js
  { name: 'Last count', jp: '集計緑', hex: '#0f4a3c', lit: '#16705a' }, // a prize: SHADOW_PAINT in shadow.js
  { name: 'Far roar', jp: '遠鳴り銀', hex: '#8e96b8', lit: '#b9c2e0' }, // a prize: PAINT in legend.js
  // the driving school's, for all gold in a licence: LICENCES in school.js
  { name: 'Young leaf', jp: '若葉', hex: '#7fb51e', lit: '#a3cf4a' },
  { name: 'First light', jp: '東雲', hex: '#e8785a', lit: '#f5a184' },
  { name: 'Daybreak', jp: '暁', hex: '#4a1030', lit: '#8a2450' },
  { name: 'Getaway', jp: '逃げ足', hex: '#e2600f', lit: '#f58a2e' }, // a prize: PAINT in wanted.js, for wanted level 5
  // prizes of your rise: PRIZE_PAINTS in rise.js
  { name: 'Old silver', jp: '燻し銀', hex: '#6f6a64', lit: '#a79f92' },
  { name: 'Edo purple', jp: '江戸紫', hex: '#5b2f8f', lit: '#8a55c8' },
  { name: 'Morning glow', jp: '朝焼け', hex: '#c4384f', lit: '#f0785f' },
  { name: 'Old gold', jp: '金茶', hex: '#a8651c', lit: '#d8973a' },
  { name: 'Fukubiki vermilion', jp: '福引朱', hex: '#d42a12', lit: '#ff5a2a' }, // prizes of Fukubiki Hall: PAINTS in luck.js
  { name: 'Lantern gold', jp: '提灯金', hex: '#c88a12', lit: '#ffc640' },
];
export const WHEELS = [
  { name: 'Stock', jp: '純正' },
  { name: 'Five-spoke', jp: '五本スポーク' },
  { name: 'Deep-dish mesh', jp: '深リムメッシュ' },
];
export const WINGS = [
  { name: 'Stock', jp: '純正' },
  { name: 'Ducktail lip', jp: 'ダックテール' },
  { name: 'Tall wing', jp: 'ウイング' },
];
export const GLOWS = [
  { name: 'None', jp: 'なし', hex: null },
  { name: 'Pink', jp: '桃', hex: '#ff3d9a' },
  { name: 'Cyan', jp: '水色', hex: '#25dcff' },
  { name: 'Violet', jp: '紫', hex: '#8a4bff' },
  { name: 'Amber', jp: '琥珀', hex: '#ff9a2a' },
  { name: 'Green', jp: '緑', hex: '#38ff7a' },
];

// ---------- shells ----------
const HI = [[1, 1, 1], 0, 0.85, 7],
  BLACK = [[0.012, 0.011, 0.014], 0, 0.6, 0],
  SMOKE = [[0.012, 0.003, 0.005], 0, 0.95, 0],
  CHR = [[0.42, 0.43, 0.47], 0, 0.95, 14],
  DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0];
const G = (o, xb, xt, yt) => ({
  belly: 0.01,
  crownF: 0.02,
  crownM: 0.035,
  crownR: 0.02,
  bowB: 0.08,
  bowT: 0.04,
  bowBr: 0.06,
  bowTr: 0.03,
  ...o,
  xb: curve(xb),
  xt: curve(xt),
  yt: curve(yt),
});
const SPEC = {
  // boxy kei hatch: upright, short, everything square
  momo: {
    L: 3.44,
    Wd: 1.5,
    tyre: 0.27,
    kw: 0.82,
    wx: [0.645, 0.65],
    plate: ['練馬50', 'も', '8-10', '#f2c81e', '#17130a'],
    stock: 'dish',
    shell: {
      ZF: -1.64,
      ZR: 1.64,
      rc: 0.1,
      bowF: 0.05,
      bowR: 0.03,
      sill: 0.18,
      leanF: 0.1,
      leanR: 0.05,
      flare: 0.03,
      arch: 0.305,
      axles: [-1.04, 1.06],
      hub: 0.27,
      lip: 0.03,
      roll: 0.035,
      sideLean: 0.12,
      underLean: 0.03,
      twoTone: 0.34,
      W: [
        [-1.64, 0.725],
        [-1, 0.738],
        [0, 0.742],
        [1.64, 0.73],
      ],
      Y: [
        [-1.64, 0.785],
        [-1.25, 0.84],
        [-0.85, 0.885],
        [0, 0.9],
        [1.64, 0.915],
      ],
      C: [
        [-1.64, 0.66],
        [1.64, 0.72],
      ],
      crown: [
        [-1.64, 0.015],
        [-0.95, 0.03],
        [-0.7, 0.012],
        [1.64, 0.01],
      ],
      g: G(
        { zb: [-0.86, 1.53], zt: [-0.44, 1.41], bowBr: 0.035 },
        [
          [-0.86, 0.655],
          [0.4, 0.665],
          [1.52, 0.645],
        ],
        [
          [-0.36, 0.575],
          [0.5, 0.585],
          [1.34, 0.57],
        ],
        [
          [-0.36, 1.315],
          [0.4, 1.34],
          [1.34, 1.325],
        ],
      ),
    },
    door: [-0.74, 0.38],
    pillars: [[0.52, 0.565, BLACK]],
    c: 0.87,
    belt: BLACK,
    trim: { VELOUR: '#25252d', VELOUR2: '#b02c36', DASH: '#46404a', DASH2: '#7e2e36' },
    exhaust: [[0.42, 0.205, 1.73, 0.032]],
  },
  // folded-paper fastback: wedge nose, pop-up lamps, black lower half, slats over the rear glass
  tsubame: {
    L: 4.28,
    Wd: 1.63,
    tyre: 0.3,
    kw: 0.92,
    wx: [0.7, 0.705],
    plate: ['横浜57', 'つ', '85-07'],
    stock: 'eight',
    shell: {
      ZF: -2.08,
      ZR: 2.08,
      rc: 0.08,
      bowF: 0.045,
      bowR: 0.025,
      sill: 0.18,
      leanF: 0.34,
      leanR: 0.1,
      flare: 0.012,
      arch: 0.34,
      axles: [-1.24, 1.17],
      hub: 0.3,
      lip: 0.022,
      roll: 0.025,
      sideLean: 0.22,
      underLean: 0.02,
      twoTone: 0.47,
      W: [
        [-2.08, 0.765],
        [-1.3, 0.8],
        [0, 0.81],
        [1.3, 0.806],
        [2.08, 0.78],
      ],
      Y: [
        [-2.08, 0.6],
        [-1.7, 0.69],
        [-1.1, 0.79],
        [-0.68, 0.85],
        [0.5, 0.885],
        [1.5, 0.912],
        [2.08, 0.93],
      ],
      C: [
        [-2.08, 0.53],
        [-1.3, 0.64],
        [0, 0.69],
        [2.08, 0.74],
      ],
      crown: [
        [-2.08, 0.008],
        [-0.95, 0.022],
        [-0.6, 0.01],
        [2.08, 0.008],
      ],
      g: G(
        {
          zb: [-0.6, 1.8],
          zt: [0.06, 0.84],
          crownF: 0.012,
          crownM: 0.02,
          crownR: 0.01,
          belly: 0.004,
          bowB: 0.05,
          bowT: 0.025,
          bowTr: 0.01,
          bowBr: 0.03,
        },
        [
          [-0.6, 0.69],
          [0.5, 0.705],
          [1.8, 0.65],
        ],
        [
          [0.06, 0.535],
          [0.5, 0.54],
          [0.84, 0.525],
        ],
        [
          [0.06, 1.268],
          [0.45, 1.285],
          [0.84, 1.268],
        ],
      ),
    },
    lo: [[0.012, 0.011, 0.014], 0, 0.28, 0],
    door: [-0.56, 0.62],
    pillars: [[0.475, 0.52, BLACK]],
    c: 0.76,
    ar: 0.9,
    belt: BLACK,
    pods: { x: 0.475, z: -1.595, w: 0.25, d: 0.25 },
    trim: { VELOUR: '#4a3222', VELOUR2: '#8a5a30', DASH: '#5c4128', DASH2: '#7c5632' },
    exhaust: [
      [0.5, 0.235, 2.12, 0.032],
      [0.42, 0.235, 2.12, 0.032],
    ],
    rear: 'hatch',
  },
  // slim smooth fastback with a long glass tail
  kagero: {
    L: 4.52,
    Wd: 1.7,
    tyre: 0.308,
    kw: 1,
    wx: [0.735, 0.74],
    plate: ['湘南33', 'か', '18-00'],
    stock: 'seven',
    shell: {
      ZF: -2.24,
      ZR: 2.24,
      rc: 0.24,
      bowF: 0.12,
      bowR: 0.07,
      sill: 0.16,
      leanF: 0.22,
      leanR: 0.08,
      flare: 0.018,
      arch: 0.348,
      axles: [-1.3, 1.2],
      hub: 0.308,
      lip: 0.05,
      roll: 0.06,
      soft: 9e-4,
      sideLean: 0.2,
      underLean: 0.05,
      twoTone: 0.35,
      W: [
        [-2.24, 0.77],
        [-1.3, 0.835],
        [-0.2, 0.838],
        [1.2, 0.85],
        [2.24, 0.79],
      ],
      Y: [
        [-2.24, 0.575],
        [-1.85, 0.665],
        [-1.3, 0.765],
        [-0.7, 0.84],
        [0.4, 0.872],
        [1.4, 0.905],
        [2.24, 0.9],
      ],
      C: [
        [-2.24, 0.5],
        [-1.3, 0.62],
        [0, 0.66],
        [2.24, 0.7],
      ],
      crown: [
        [-2.24, 0.02],
        [-1.1, 0.034],
        [-0.65, 0.012],
        [2.24, 0.02],
      ],
      g: G(
        {
          zb: [-0.68, 1.96],
          zt: [0.04, 0.74],
          crownF: 0.024,
          crownM: 0.042,
          crownR: 0.03,
          belly: 0.014,
          bellyR: 0.03,
          bowB: 0.13,
          bowT: 0.07,
          bowBr: 0.1,
          bowTr: 0.05,
        },
        [
          [-0.68, 0.71],
          [0.4, 0.725],
          [1.96, 0.6],
        ],
        [
          [0.04, 0.54],
          [0.4, 0.55],
          [0.74, 0.53],
        ],
        [
          [0.04, 1.232],
          [0.4, 1.25],
          [0.74, 1.232],
        ],
      ),
    },
    lo: [[0.34, 0.34, 0.38], 0, 0.55, 7],
    door: [-0.62, 0.58],
    pillars: [[0.455, 0.49, BLACK]],
    c: 0.72,
    ar: 0.93,
    belt: BLACK,
    pods: { x: 0.495, z: -1.695, w: 0.27, d: 0.26 },
    trim: { VELOUR: '#262a38', VELOUR2: '#46588c', DASH: '#35425e', DASH2: '#4a5e86' },
    exhaust: [[0.5, 0.22, 2.27, 0.042]],
    rear: 'hatch',
  },
  // low rounded sports car: fenders like waves, cabin like a drop
  suisei: {
    L: 4.3,
    Wd: 1.78,
    tyre: 0.315,
    kw: 1.12,
    wx: [0.75, 0.765],
    plate: ['足立33', 'す', '13-13'],
    stock: 'turbine',
    shell: {
      ZF: -2.12,
      ZR: 2.12,
      rc: 0.4,
      bowF: 0.17,
      bowR: 0.12,
      sill: 0.15,
      leanF: 0.3,
      leanR: 0.16,
      flare: 0.02,
      arch: 0.36,
      axles: [-1.22, 1.2],
      hub: 0.315,
      lip: 0.06,
      roll: 0.085,
      soft: 3e-3,
      sideLean: 0.3,
      underLean: 0.1,
      twoTone: 0.19,
      W: [
        [-2.12, 0.82],
        [-1.5, 0.86],
        [-1.22, 0.872],
        [-0.3, 0.825],
        [0.2, 0.825],
        [1.2, 0.888],
        [1.6, 0.875],
        [2.12, 0.81],
      ],
      Y: [
        [-2.12, 0.5],
        [-1.75, 0.625],
        [-1.3, 0.74],
        [-1.05, 0.75],
        [-0.4, 0.745],
        [0.2, 0.765],
        [1.1, 0.858],
        [1.5, 0.855],
        [2.12, 0.74],
      ],
      C: [
        [-2.12, 0.42],
        [0, 0.52],
        [2.12, 0.6],
      ],
      crown: [
        [-2.12, 0.03],
        [-1.2, 0.02],
        [-0.7, 0.02],
        [1.4, 0.02],
        [2.12, 0.045],
      ],
      bulge: (x, z) => {
        const s = t => {
            t = clamp(t, 0, 1);
            return t * t * (3 - 2 * t);
          },
          k = s((-0.55 - z) / 0.3) * s((z + 2) / 0.4);
        return k * (-0.05 * s((0.62 - Math.abs(x)) / 0.16) + 0.03 * s((0.24 - Math.abs(x)) / 0.1));
      },
      g: G(
        {
          zb: [-0.78, 1.52],
          zt: [-0.06, 0.56],
          crownF: 0.036,
          crownM: 0.055,
          crownR: 0.05,
          belly: 0.035,
          bellyR: 0.045,
          bowB: 0.17,
          bowT: 0.12,
          bowBr: 0.17,
          bowTr: 0.13,
        },
        [
          [-0.78, 0.64],
          [-0.1, 0.69],
          [0.5, 0.675],
          [1.52, 0.4],
        ],
        [
          [-0.06, 0.47],
          [0.25, 0.49],
          [0.56, 0.44],
        ],
        [
          [-0.06, 1.125],
          [0.2, 1.145],
          [0.56, 1.12],
        ],
      ),
    },
    door: [-0.66, 0.52],
    pillars: [[0.52, 0.56, BLACK]],
    c: 0.74,
    ar: 0.92,
    belt: BLACK,
    trim: { VELOUR: '#6e2418', VELOUR2: '#a03a28', DASH: '#5a2820', DASH2: '#7c3828' },
    exhaust: [[0.5, 0.22, 2.12, 0.055]],
    rear: 'hatch',
    fit: { pa: [0.965, 0.022, 0.03] },
  },
  // square shoulders, box flares, four round lamps
  raiden: {
    L: 4.6,
    Wd: 1.82,
    tyre: 0.325,
    kw: 1.18,
    wx: [0.775, 0.78],
    plate: ['多摩33', 'ら', '26-02'],
    stock: 'six',
    shell: {
      ZF: -2.26,
      ZR: 2.26,
      rc: 0.14,
      bowF: 0.07,
      bowR: 0.04,
      sill: 0.15,
      leanF: 0.08,
      leanR: 0.05,
      flare: 0.045,
      arch: 0.368,
      axles: [-1.36, 1.27],
      hub: 0.325,
      lip: 0.05,
      roll: 0.045,
      sideLean: 0.14,
      underLean: 0.02,
      twoTone: 0.22,
      W: [
        [-2.26, 0.835],
        [-1.36, 0.87],
        [-0.4, 0.862],
        [0.5, 0.866],
        [1.27, 0.885],
        [2.26, 0.86],
      ],
      Y: [
        [-2.26, 0.72],
        [-1.6, 0.81],
        [-0.8, 0.885],
        [0.3, 0.915],
        [1.4, 0.965],
        [2.26, 0.97],
      ],
      C: [
        [-2.26, 0.6],
        [-1.3, 0.7],
        [0, 0.76],
        [2.26, 0.8],
      ],
      crown: [
        [-2.26, 0.015],
        [-1, 0.035],
        [-0.65, 0.012],
        [2.26, 0.012],
      ],
      bulge: (x, z) => {
        const s = t => {
          t = clamp(t, 0, 1);
          return t * t * (3 - 2 * t);
        };
        return z < -0.75 ? 0.022 * s((0.5 - Math.abs(x)) / 0.05) * s((z + 2.2) / 0.4) : 0;
      },
      g: G(
        { zb: [-0.66, 1.5], zt: [0.02, 0.9], crownF: 0.026, crownM: 0.04, crownR: 0.026, bowB: 0.1, bowT: 0.05, bowBr: 0.07, bowTr: 0.04 },
        [
          [-0.66, 0.74],
          [0.4, 0.752],
          [1.5, 0.69],
        ],
        [
          [0.02, 0.575],
          [0.45, 0.585],
          [0.9, 0.56],
        ],
        [
          [0.02, 1.3],
          [0.45, 1.32],
          [0.9, 1.298],
        ],
      ),
    },
    door: [-0.6, 0.6],
    pillars: [[0.47, 0.515, BLACK]],
    c: 0.8,
    belt: BLACK,
    trim: { VELOUR: '#23252d', VELOUR2: '#4c505c', DASH: '#3e424e', DASH2: '#5a6070' },
    exhaust: [[0.52, 0.23, 2.3, 0.055]],
  },
  // mid-engined wedge: black canopy far forward, long flat tail
  gekko: {
    L: 4.46,
    Wd: 1.9,
    tyre: 0.325,
    kw: 1.25,
    wx: [0.8, 0.805],
    plate: ['品川33', 'け', '39-00'],
    stock: 'dial',
    shell: {
      ZF: -2.2,
      ZR: 2.2,
      rc: 0.2,
      bowF: 0.14,
      bowR: 0.06,
      sill: 0.13,
      leanF: 0.5,
      leanR: 0.12,
      flare: 0.02,
      arch: 0.368,
      axles: [-1.3, 1.24],
      hub: 0.325,
      lip: 0.035,
      roll: 0.045,
      soft: 2e-4,
      sideLean: 0.26,
      underLean: 0.06,
      twoTone: 0.2,
      W: [
        [-2.2, 0.84],
        [-1.3, 0.895],
        [-0.3, 0.885],
        [0.6, 0.915],
        [1.24, 0.935],
        [2.2, 0.9],
      ],
      Y: [
        [-2.2, 0.43],
        [-1.8, 0.55],
        [-1.3, 0.675],
        [-0.9, 0.705],
        [0, 0.755],
        [0.7, 0.84],
        [1.3, 0.875],
        [2.2, 0.87],
      ],
      C: [
        [-2.2, 0.37],
        [-1.3, 0.54],
        [0, 0.6],
        [2.2, 0.68],
      ],
      crown: [
        [-2.2, 0.01],
        [-1.3, 0.02],
        [2.2, 0.012],
      ],
      g: G(
        {
          zb: [-1.12, 1.3],
          zt: [-0.34, 0.36],
          crownF: 0.025,
          crownM: 0.035,
          crownR: 0.02,
          belly: 0.018,
          bellyR: 0.0,
          bowB: 0.14,
          bowT: 0.08,
          bowBr: 0.04,
          bowTr: 0.03,
        },
        [
          [-1.12, 0.7],
          [-0.2, 0.75],
          [0.5, 0.72],
          [1.3, 0.6],
        ],
        [
          [-0.34, 0.5],
          [0, 0.515],
          [0.36, 0.49],
        ],
        [
          [-0.34, 1.075],
          [0, 1.09],
          [0.36, 1.07],
        ],
      ),
    },
    door: [-0.86, 0.4],
    pillars: [],
    c: 0.62,
    ar: 0.9,
    belt: BLACK,
    roof: [[0.01, 0.01, 0.013], 0, 0.9, 0],
    trim: { VELOUR: '#8a6238', VELOUR2: '#b48450', DASH: '#74563a', DASH2: '#94724c' },
    exhaust: [
      [0.24, 0.27, 2.26, 0.05],
      [0.34, 0.27, 2.26, 0.05],
    ],
    rear: 'hatch',
    fit: { pa: [0.965, 0.022, 0.03] },
  },
};
// the three nobody sells (js/mythcars.js): rows of their own, built like the rest
Object.assign(SPEC, mythSpecs(G));
/** Marks what several cars share, so that letting one of them go leaves it alone */
const shared = v => {
  for (const x of v?.isBufferGeometry || v?.isMaterial ? [v] : v && typeof v === 'object' ? Object.values(v) : [])
    if (x?.isBufferGeometry || x?.isMaterial) x.userData.kept = true;
  return v;
};
const memo = new Map(),
  spares = new Map(),
  once = (key, make) => {
    const m = sparing && !memo.has(key) ? spares : memo;
    if (!m.has(key)) m.set(key, shared(make()));
    return m.get(key);
  };
// a car built as a spare (the ghost) takes what the game has made but adds nothing to it
let sparing = false;
const spared = f => {
  const was = sparing;
  sparing = true;
  try {
    return f();
  } finally {
    sparing = was;
  }
};
// a later car's body is in its own file (js/cars), drawn with these tools and made the first time that car is shown
const KIT = { clamp, lerp, Shell, patch, both, lathe, span, ribbon, pad, blob, limb, curve, cross, norm, LAMP, RED, AMBER, G },
  ownOf = id => (recordOf(id)?.body ? once('own ' + id, () => recordOf(id).body(KIT)) : null),
  /** The shell and what hangs on it: one of this file's, or the car's own */
  specOf = id => SPEC[id] || ownOf(id)?.spec;
const shellOf = id => once('shell ' + id, () => (id === 'royale' ? heroShell() : new Shell(specOf(id).shell)));
/** A car from above, for the damage chart (js/damageplan.js): its outline, axles, glass and where the engine is. null: not one of these */
export const planOf = id => {
  id = findOf(id)?.model || id;
  if (!recordOf(id)) return null;
  const shape = shapeOf(id),
    { ZF, ZR, W, axles, rc, bowF, bowR, g } = shellOf(shape),
    c = shape === 'royale' ? {} : specOf(shape),
    r = recordOf(id);
  return {
    ...{ ZF, ZR, W, axles, rc, bowF, bowR, zb: g.zb, zt: g.zt, xb: g.xb, xt: g.xt, open: !!c.open, bed: !!c.bed && !r.tall },
    engine: r.stats.rearward ? 'rear' : r.parts?.mid ? 'mid' : 'front',
  };
};
/** What js/sway.js wants to know of a shape: wheel, arch and where they are */
export const shapeFor = id => {
  const { arch, hub, axles } = shellOf(shapeOf(id)),
    { tyreR, wheels } = specsOf(shapeOf(id));
  return { arch, hub, axles, tyre: tyreR, half: -wheels[0][0] };
};
const artOf = () =>
  once('art', () => {
    const a = newArt();
    a.plates = {};
    // the lot's plates last, so that no other picture on the sheet moves
    const plate = id => {
      const [area, kana, no, bg = '#e9efe6', fg = '#0a4a2c'] = SPEC[id]?.plate || recordOf(id).tag;
      a.plates[id] = a.atlas.draw(66, 33, (g, w, h) => {
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
        g.strokeStyle = fg;
        g.strokeRect(1.5, 1.5, w - 3, h - 3);
        Atlas.text(g, area, 17, 1, fg, 10);
        Atlas.text(g, kana, 2, 16, fg, 10);
        Atlas.text(g, no, 12, 11, fg, 20);
      });
    };
    for (const id in SPEC) plate(id);
    a.myth = mythArt(a.atlas);
    a.turbo = a.atlas.draw(31, 7, g => {
      g.fillStyle = '#ffffff';
      [
        '11111010001011110011110001110',
        '00100010001010001010001010001',
        '00100010001010001010001010001',
        '00100010001011110011110010001',
        '00100010001010100010001010001',
        '00100010001010010010001010001',
        '00100001110010001011110001110',
      ].forEach((r, y) => [...r].forEach((c, x) => c === '1' && g.fillRect(x + 1, y, 1, 1)));
    });
    for (const id of EXTRA_IDS) if (recordOf(id).tag) plate(id);
    return a;
  });

// ---------- drawing tools that know the shell ----------
function tools(m, S) {
  const g = S.g,
    k = {
      m,
      S,
      g,
      st: s => m.set(...s),
      hi: () => m.set(...HI),
      blk: () => m.set(...BLACK),
      chrome: () => m.set(...CHR),
      uF: (a, b, n = 2) => span(S.uF(a), S.uF(b), n),
      uR: (a, b, n = 2) => span(S.uR(b), S.uR(a), n),
      uz: (a, b, n = 6) => span(S.uz(a), S.uz(b), n),
      /** strip on the skin; us from uF, uR or uz */
      band: (sx, us, a, b, off, o) => S.band(m, sx, us, a, b, off, o),
      face: (sx, us, a, b, off) => S.band(m, sx, us, a, b, off, { lid: false, caps: false }),
      /** lit cell with a hot middle */
      cell: (sx, us, c, d, col, e, mode, off = 0.014, hot = 0.5) => {
        m.set(
          col.map(v => v * 0.3 + 0.004),
          e,
          0.6,
          mode,
        );
        S.band(m, sx, us, c, d, off, { caps: false });
        if (hot) {
          m.set([col[0], col[1] + 0.085, col[2] + 0.045], e * 2.1, 0.4, mode);
          const a = us[0],
            b = us[us.length - 1],
            i = (b - a) * 0.2,
            j = (d - c) * 0.24;
          S.band(m, sx, [a + i, b - i], c + j, d - j, off + 0.003, { lid: false, caps: false });
        }
      },
      /** oval on the nose or tail: sf turns metres from the middle into u. t0 > 0 leaves a ring. e = squareness */
      oval: (sx, sf, s, y, rx, ry, off, { t0 = 0, e = 2, n = 20, dome = 0, slant = 0 } = {}) => {
        const mid = S.nrm(sf(s));
        patch(
          m,
          (a, t) => {
            const c = Math.cos(a),
              q = Math.sin(a),
              h = t / Math.pow(Math.abs(c) ** e + Math.abs(q) ** e, 1 / e),
              p = S.skin(sf(s + c * h * rx), y + q * h * ry + slant * c * h, off + dome * (1 - t * t));
            return [sx * p[0], p[1], p[2]];
          },
          s ? span(0, 2 * PI, n) : span(-PI / 2, PI / 2, n / 2),
          t0 ? [1, t0] : [1, 0.5, 0.02],
          [sx * mid[0], 0, mid[1]],
        );
      }, // on the middle line each side draws its half
      /** the same on top of the body, centre x z, half axes along and across, turned by rot */
      topOval: (sx, x, z, ra, rb, rot, dy, { e = 2, n = 18, t0 = 0, taper = 0 } = {}) =>
        patch(
          m,
          (a, t) => {
            const c = Math.cos(a),
              q = Math.sin(a),
              h = t / Math.pow(Math.abs(c) ** e + Math.abs(q) ** e, 1 / e),
              A = c * h * ra,
              B = q * h * rb * (1 - taper * c * h),
              X = x + A * Math.cos(rot) - B * Math.sin(rot),
              Z = z + A * Math.sin(rot) + B * Math.cos(rot);
            return [sx * X, S.top(X, Z) + dy, Z];
          },
          span(0, 2 * PI, n),
          t0 ? [1, t0] : [1, 0.5, 0.02],
          [0, 1, 0],
        ),
      top: (pts, w = 0.012, off = 0.004) =>
        ribbon(
          m,
          pts.map(([x, z]) => [x, S.top(x, z), z]),
          pts.map(() => [0, 1, 0]),
          w,
          off,
        ),
      sweep: (sx, us, prof, wrap = 0.2) => S.sweep(m, sx, us, prof, q => lerp(wrap, 1, q)),
      noseRound: (z = S.F.cz + 0.1, n = 5) => [...span(0, 1, n), ...span(1, 2, 6).slice(1), S.uz(z)],
      tailRound: (z = S.R.cz - 0.1, n = 5) => [...span(5, 4, n), ...span(4, 3, 6).slice(1), S.uz(z)].reverse(),
      sideF: sx => (s, h) => {
        const p = S.side(s, h);
        return [sx * p[0], p[1], p[2]];
      },
    };
  return k;
}
/** Where the flat of the bonnet or boot meets the rolled edge: z for a distance x from the middle */
function edge(S, front) {
  const us = front ? [...span(0, 1, 5), ...span(1, 2, 8).slice(1)] : [...span(5, 4, 5), ...span(4, 3, 8).slice(1)],
    P = [];
  for (const u of us) {
    const p = S.ring(u, 1.6);
    if (!P.length || p[0] > P[P.length - 1][0] + 1e-4) P.push([p[0], p[2]]);
  }
  return x => {
    x = Math.abs(x);
    if (x >= P[P.length - 1][0]) return P[P.length - 1][1];
    let i = 0;
    while (x > P[i + 1][0]) i++;
    return lerp(P[i][1], P[i + 1][1], (x - P[i][0]) / (P[i + 1][0] - P[i][0]));
  };
}

/** Where a door mirror stands on the right side, and the door's top edge beside it */
function mirrorAt(S, c) {
  const g = S.g;
  if (c?.wingMirror) {
    // an early car: on a stalk on the front wing, far ahead of the door, leaning out over the wing's edge so that the
    // glass sees past the body. wingMirror: z along the car
    const z = c.wingMirror,
      foot = S.W(z) - 0.08,
      by = S.top(foot, z);
    return { x: S.W(z) - 0.005, y: by + 0.115, z, bx: foot + 0.02, by: by + 0.03 };
  }
  const z = g.zb[0] + 0.15,
    bx = g.xb(g.zb[0]),
    by = S.top(bx, z);
  return { x: S.W(z) + 0.035, y: by + 0.07, z, bx, by };
}
/** Everything a car body has in common: skin, arches, bonnet, boot, roof, pillars, shut lines, mirrors, underside */
function coach(S, c, at, id, coarse) {
  const m = new Mesher(),
    k = tools(m, S),
    { g, hi, blk } = k,
    xb0 = g.xb(g.zb[0]),
    xb1 = g.xb(g.zb[1]),
    eF = edge(S, true),
    eR = edge(S, false),
    roof = c.roof || HI,
    ar = c.ar ?? 0.93,
    cp = c.c;
  S.drawSkin(m, c.lo || HI, HI, coarse ? { rows: (o, cr, t) => [S.twoTone, (S.twoTone + cr) / 2, cr, t] } : {});
  S.drawArches(m, [[0.5, 0.5, 0.5], 0, 0.6, 7], 0.05, c.wx[0] - 0.15);
  const scr = x => g.zb[0] - g.bowB * (1 - Math.min(1, Math.abs(x) / xb0) ** 2),
    bak = x => g.zb[1] + g.bowBr * (1 - Math.min(1, Math.abs(x) / xb1) ** 2);
  const plane =
      (z0, z1, dy = 0, w = 1) =>
      (a, b) => {
        let x = a * 0.7,
          z = 0;
        for (let i = 0; i < 4; i++) {
          z = lerp(z0(x), z1(x), b);
          x = a * S.xi(z) * w;
        }
        return [x, S.top(x, z) + dy, z];
      },
    fine = [
      -1, -0.97, -0.92, -0.84, -0.74, -0.66, -0.6, -0.55, -0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45, 0.55, 0.6, 0.66, 0.74, 0.84, 0.92, 0.97,
      1,
    ],
    A = [-1, -0.96, -0.88, -0.7, -0.4, 0, 0.4, 0.7, 0.88, 0.96, 1];
  hi();
  patch(
    m,
    plane(eF, x => scr(x) - (c.cowl || 0.085)),
    fine,
    span(0, 1, 14),
    [0, 1, 0],
  );
  // c.bed: an open bed instead of a boot, drawn with the rest of its car
  if (!c.bed)
    patch(
      m,
      plane(x => Math.min(bak(x) - 0.05, eR(x)), eR),
      A,
      span(0, 1, 6),
      [0, 1, 0],
    );
  blk();
  patch(
    m,
    plane(
      x => scr(x) - (c.cowl ? c.cowl + 0.015 : 0.1),
      x => scr(x) + 0.05,
      -0.012,
      0.99,
    ),
    A,
    [0, 1],
    [0, 1, 0],
  );
  hi();
  both(sx =>
    patch(
      m,
      (z, v) => {
        const x = lerp(S.xi(z) + 0.004, g.xb(z) - 0.05, v);
        return [sx * x, S.top(x, z) - 0.001, z];
      },
      span(g.zb[0] - 0.13, Math.min(g.zb[1] + 0.08, S.R.cz), 14),
      [0, 1],
      [0, 1, 0],
    ),
  );
  // roof, pillars, window trim
  m.set(...roof);
  // c.open: no roof, no glass behind the screen. What is left is the screen in its frame
  if (!c.open) patch(m, (a, b) => S.roof(a, b), A, span(0, 1, 8), [0, 1, 0]);
  both(sx => {
    const F = k.sideF(sx),
      out = (s, h) => {
        const p = F(s, h);
        p[0] += sx * 0.003;
        return p;
      };
    m.set(...roof);
    patch(m, F, [0, 0.022, 0.045], span(0, 1, 4), [sx, 0.3, 0]);
    if (!c.open) patch(m, F, span(cp, 1, 4), span(0, 1, 4), [sx, 0.3, 0]);
    patch(m, (a, h) => S.screen(sx * a, h), [0.955, 1], span(0, 1, 4), [0, 1, -1]);
    if (!c.open) patch(m, (a, h) => S.rear(sx * a, h), [ar, (1 + ar) / 2, 1], span(0, 1, 6), [0, 1, 1]);
    for (const [a, b, s] of c.pillars) {
      m.set(...s);
      patch(m, out, [a, b], span(0, 1, 4), [sx, 0.3, 0]);
    }
    m.set(...c.belt);
    const e = (s0, s1, h, n = 8) =>
      span(s0, s1, n).map(s => {
        const p = S.side(s, h);
        return [sx * (p[0] + 0.005), p[1], p[2]];
      });
    m.tube(e(0, cp, 0.015), 0.011, 4);
    if (!coarse) {
      if (!c.open) m.tube(e(0.03, cp, 0.985), 0.009, 4);
      if (!c.open)
        m.tube(
          span(0.02, 0.98, 3).map(h => {
            const p = S.side(cp, h);
            return [sx * (p[0] + 0.004), p[1], p[2]];
          }),
          0.008,
          4,
        );
      m.tube(
        span(0.02, 0.97, 3).map(h => {
          const p = S.side(0.048, h);
          return [sx * (p[0] + 0.003), p[1], p[2]];
        }),
        0.01,
        4,
      );
    }
  });
  blk();
  for (const [f, a0, h0, h1, w, up] of [
    [(a, h) => S.screen(a, h), 0.945, 0.015, 0.965, 0.03, -1],
    [(a, h) => S.rear(a, h), ar - 0.015, 0.02, 0.955, 0.034, 1],
  ].slice(0, c.open ? 1 : 2)) {
    const N = [[0, 1, up]];
    ribbon(
      m,
      span(-a0, a0, 12).map(a => f(a, h1)),
      N,
      w,
      0.004,
    );
    ribbon(
      m,
      span(-a0, a0, 12).map(a => f(a, h0)),
      N,
      w,
      0.004,
    );
    for (const s of [-1, 1])
      ribbon(
        m,
        span(h0, h1, 6).map(h => f(s * a0, h)),
        N,
        w,
        0.004,
      );
  }
  // shut lines
  m.set(...CUT);
  const yb = z => S.ring(S.uz(z), 0)[1],
    z0 = eF(0) + 0.015;
  if (!c.bed)
    k.top(
      span(-1, 1, 12).map(a => {
        const x = a * (S.xi(eF(0.4) + 0.3) - 0.05);
        return [x, eF(x) + 0.02];
      }),
    );
  both(sx => {
    if (!c.bed)
      k.top(
        span(eF(0.5) + 0.06, g.zb[0] - 0.1, 7).map(z => [
          sx * Math.min(S.xi(z) - 0.035, S.xi(eF(0.4) + 0.3) - 0.03 + Math.max(0, z - z0) * 0.04),
          z,
        ]),
      );
    const [a, b] = c.door;
    for (const z of c.bed ? [] : c.door) {
      S.line(
        m,
        sx,
        [
          [z, S.sill + 0.07],
          [z, 0.4],
          [z + 0.01, 0.55],
          [z + 0.02, 0.7],
          [z + 0.02, yb(z)],
        ].filter(p => p[1] <= yb(z)),
        0.013,
      );
      ribbon(
        m,
        [0, 0.5, 1, 2].map(t => {
          const p = S.ring(S.uz(z + 0.02), t);
          return [sx * p[0], p[1], p[2]];
        }),
        [
          [sx, 0.2, 0],
          [sx, 1, 0],
          [0, 1, 0],
          [0, 1, 0],
        ],
        0.013,
      );
    }
    if (!c.bed)
      S.line(
        m,
        sx,
        span(a, b, 6).map(z => [z, S.sill + 0.07]),
        0.012,
      );
    const hy = S.C(b) + 0.045;
    if (id !== 'gekko' && !isMyth(id)) {
      m.set(...DARK);
      k.face(sx, k.uz(b - 0.27, b - 0.08), hy - 0.022, hy + 0.024, 0.003);
      m.set(...(c.lo ? BLACK : HI));
      k.band(sx, k.uz(b - 0.255, b - 0.095), hy - 0.006, hy + 0.022, 0.014);
    }
  });
  mirrorShells(m, id, mirrorAt(S, c), c.lo || c.roof ? BLACK : HI, coarse);
  // under the car, plates, exhausts
  m.set('#0b0a0f');
  const w = c.wx[0] * 1.5,
    L = S.ZR - S.ZF;
  m.box(0, 0.15, (S.ZF + S.ZR) / 2, c.belly?.[0] ?? w, 0.05, c.belly?.[1] ?? L - 0.2, '');
  m.box(0, 0.19, S.axles[0], w * 0.9, S.Y(S.axles[0]) - 0.32, 0.8, '');
  m.box(0, 0.19, S.axles[1], w * 0.9, c.bed ? 0.2 : S.Y(S.axles[1]) - 0.36, 0.8, '');
  for (const [x, y, z, r] of c.exhaust)
    for (const s of c.exhaust[0][0] < 0.4 ? [-1, 1] : [id === 'raiden' || id === 'suisei' || id === 'kagero' ? 1 : -1]) {
      m.move(s * x, y, z - 0.15, -PI / 2);
      k.chrome();
      lathe(
        m,
        [
          [r, -0.12],
          [r + 0.001, 0.15],
          [r - 0.003, 0.156],
          [r - 0.008, 0.15],
        ],
        12,
      );
      m.set('#050406');
      lathe(
        m,
        [
          [r - 0.008, 0.15],
          [r - 0.01, 0.02],
          [0, 0.02],
        ],
        12,
      );
      m.pop();
    }
  k.plate = (y, off = 0, w = 0.33) => {
    const z = Math.max(S.skin(5, y - 0.02)[2], S.skin(5, y + w / 2 + 0.02)[2]) + 0.012 + off;
    blk();
    m.box(0, y - 0.01, z - 0.004, w + 0.03, w / 2 + 0.02, 0.012, '');
    m.set('#ffffff', 0.62, 0.1, 1);
    m.sign(at.plates[id], 0, y, z + 0.0095, w);
    m.set([1, 0.9, 0.7], 3, 0, 11);
    for (const s of [-1, 1]) m.box(s * w * 0.3, y + w / 2 + 0.012, z + 0.012, 0.045, 0.006, 0.02, 't');
  };
  k.plateF = (y, z) => {
    m.set('#ffffff', 0.1, 0.1, 1);
    m.move(0, 0, z, PI).sign(at.plates[id], 0, y, 0, 0.33).pop();
  };
  k.sideSign = (r, z, y, w, col, e = 0.15, off = 0.006, rows = [0, 1]) =>
    both(sx => {
      const h = (w * r.h) / r.w,
        [u0, v0, u1, v1] = r.uv;
      m.set(col, e, 0.2, 1);
      patch(
        m,
        (t, v) => {
          const p = S.skin(S.uz(z - sx * w * (t - 0.5)), y + h * v, off);
          return [sx * p[0], p[1], p[2]];
        },
        [0, 0.5, 1],
        rows,
        [sx, 0, 0],
        { uv: (t, v) => [lerp(u0, u1, t), lerp(v0, v1, v)], full: true },
      );
    });
  k.eF = eF;
  k.eR = eR;
  k.bak = bak;
  k.scr = scr;
  k.at = at;
  (DETAIL[id] || MYTH_DETAIL[id] || ownOf(id).detail)(k, S, c, at, coarse);
  if (c.pods) podWells(m, S, c.pods, id, coarse);
  return m;
}

// ---------- what makes each car itself: nose, tail and flanks ----------
const DETAIL = {
  momo(k, S, c, at, coarse) {
    const { m, uF, uR, uz } = k,
      NR = k.noseRound(-1.4),
      TR = k.tailRound(1.42);
    both(sx => {
      // bumpers in body colour with a black insert
      for (const [us, y] of [
        [NR, -0.02],
        [TR, 0.01],
      ]) {
        const Y = a => a.map(([d, h]) => [d, h + y]);
        k.hi();
        k.sweep(
          sx,
          us,
          Y([
            [0, 0.22],
            [0.045, 0.225],
            [0.065, 0.25],
            [0.07, 0.33],
          ]),
        );
        k.sweep(
          sx,
          us,
          Y([
            [0.07, 0.4],
            [0.062, 0.455],
            [0.04, 0.475],
            [0, 0.48],
          ]),
        );
        k.blk();
        k.sweep(
          sx,
          us,
          Y([
            [0.07, 0.33],
            [0.076, 0.335],
            [0.076, 0.395],
            [0.07, 0.4],
          ]),
        );
      }
      // black face with square lamps
      m.set(...DARK);
      k.band(sx, [...span(0, 1, 4), ...uF(S.F.xc, 0.72, 5).slice(1)], 0.53, 0.7, 0.004);
      m.set([0.9, 0.06, 0.05], 0.5, 0.3);
      k.band(sx, uF(0, 0.4, 3), 0.535, 0.545, 0.009, { caps: false });
      m.set('#2a2932', 0, 0.5);
      for (let i = 0; i < 3; i++) k.band(sx, uF(0, 0.37, 3), 0.57 + i * 0.037, 0.586 + i * 0.037, 0.009, { caps: false });
      k.chrome();
      k.band(sx, uF(0.4, 0.6, 2), 0.54, 0.692, 0.01);
      m.set([0.35, 0.37, 0.42], 0, 1, 14);
      k.face(sx, uF(0.41, 0.59, 2), 0.55, 0.682, 0.0125);
      m.set(LAMP, 1.8, 0.9, 10);
      k.face(sx, uF(0.42, 0.58, 2), 0.56, 0.672, 0.014);
      m.set(LAMP, 5.5, 0.9, 10);
      k.face(sx, uF(0.452, 0.548, 1), 0.585, 0.65, 0.016);
      m.set(
        AMBER.map(v => v * 0.6),
        2.4,
        0.9,
        13,
      );
      k.band(sx, uF(0.618, 0.72, 4), 0.55, 0.682, 0.011);
      // round yellow driving lamps under the bumper line
      k.blk();
      k.oval(sx, s => S.uF(s), 0.3, 0.315, 0.058, 0.052, 0.077, { n: 14 });
      m.set([1, 0.72, 0.16], 2.8, 0.9, 10);
      k.oval(sx, s => S.uF(s), 0.3, 0.315, 0.045, 0.04, 0.08, { n: 14 });
      // upright corner lamps
      m.set(...DARK);
      k.band(sx, uR(0.525, 0.735, 5), 0.53, 0.875, 0.006);
      k.cell(sx, uR(0.54, 0.72, 4), 0.725, 0.862, RED, 1.2, 11);
      k.cell(sx, uR(0.54, 0.72, 4), 0.635, 0.713, AMBER, 2.4, 13);
      m.set([0.4, 0.4, 0.42], 0.1, 0.9);
      k.face(sx, uR(0.54, 0.72, 4), 0.59, 0.626, 0.014);
      k.cell(sx, uR(0.54, 0.72, 4), 0.543, 0.582, RED, 1.2, 12);
      // sill and side trim
      k.blk();
      k.band(sx, uz(-0.72, 0.74), 0.165, 0.215, 0.012);
      k.band(sx, uz(-0.7, 0.72), 0.41, 0.53, 0.014);
      m.set([0.85, 0.05, 0.06], 0.3, 0.4);
      k.face(sx, uz(-0.7, 0.72), 0.518, 0.528, 0.0155);
      k.face(sx, uz(-0.7, 0.72), 0.412, 0.42, 0.0155);
    });
    // bonnet scoop
    const sc = (a, v) => {
      const h = [
          [-1.36, 0.0],
          [-1.34, 0.055],
          [-1.28, 0.066],
          [-0.99, 0.02],
          [-0.96, 0],
        ],
        i = Math.min(3, Math.floor(v)),
        t = v - i,
        z = lerp(h[i][0], h[i + 1][0], t),
        x = a * lerp(0.23, 0.2, v / 4),
        e = Math.min(1, (1 - Math.abs(a)) * 7);
      return [x, S.top(x, z) + lerp(h[i][1], h[i + 1][1], t) * e, z];
    };
    k.hi();
    patch(m, sc, [-1, -0.95, -0.86, -0.4, 0, 0.4, 0.86, 0.95, 1], [1, 2, 2.5, 3, 3.5, 4], [0, 1, 0], { full: true });
    m.set('#030304');
    patch(m, sc, [-0.93, -0.86, 0, 0.86, 0.93], [0.02, 0.98], [0, 0, -1], { full: true });
    k.hi();
    m.box(0, S.top(0, -1.342) - 0.01, -1.342, 0.012, 0.058, 0.012, '');
    k.plate(0.545, 0, 0.3);
    k.plateF(0.285, -1.735);
    m.set(...CUT);
    k.S.line(
      m,
      1,
      [
        [1.2, 0.62],
        [1.2, 0.72],
        [1.32, 0.72],
        [1.32, 0.62],
        [1.2, 0.62],
      ],
      0.008,
    );
    m.set([0.8, 0.05, 0.06], 0.3, 0.4);
    m.box(0, 0.8, S.R.zE + 0.012, 0.3, 0.03, 0.006, '');
    k.sideSign(at.turbo, 0.42, 0.431, 0.36, [1, 1, 1], 0.4, 0.017);
    k.blk();
    m.bar([-0.1, 0.93, 1.555], [0.22, 1.0, 1.54], 0.013);
  },
  tsubame(k, S, c, at, coarse) {
    const { m, uF, uR, uz } = k,
      NR = k.noseRound(-1.72),
      TR = k.tailRound(1.78);
    both(sx => {
      k.blk(); // rubber-faced bumpers
      k.sweep(sx, NR, [
        [0, 0.19],
        [0.05, 0.2],
        [0.07, 0.24],
        [0.07, 0.33],
        [0.058, 0.345],
      ]);
      k.sweep(sx, NR, [
        [0.05, 0.36],
        [0.09, 0.365],
        [0.1, 0.385],
        [0.1, 0.425],
        [0.088, 0.445],
        [0.03, 0.45],
      ]);
      k.sweep(sx, TR, [
        [0, 0.24],
        [0.05, 0.25],
        [0.07, 0.29],
        [0.07, 0.43],
        [0.05, 0.45],
      ]);
      k.sweep(sx, TR, [
        [0.05, 0.455],
        [0.085, 0.46],
        [0.092, 0.48],
        [0.092, 0.525],
        [0.08, 0.545],
        [0, 0.55],
      ]);
      m.set([0.75, 0.74, 0.72], 0.02, 0.6);
      k.sweep(sx, NR, [
        [0.101, 0.398],
        [0.103, 0.399],
        [0.103, 0.41],
        [0.101, 0.411],
      ]);
      k.sweep(sx, TR, [
        [0.093, 0.496],
        [0.095, 0.497],
        [0.095, 0.508],
        [0.093, 0.509],
      ]);
      // slim nose lamps between the folds
      m.set(...DARK);
      k.band(sx, uF(0.0, 0.73, 7), 0.462, 0.535, 0.008);
      m.set(
        AMBER.map(v => v * 0.6),
        2.2,
        0.9,
        13,
      );
      k.band(sx, uF(0.44, 0.72, 5), 0.472, 0.525, 0.012);
      m.set([1, 0.8, 0.5], 1.1, 0.9, 10);
      k.band(sx, uF(0.33, 0.43, 2), 0.472, 0.525, 0.012);
      m.set([1, 0.85, 0.5], 2.4, 0.9, 10);
      k.sweep(sx, uF(0.34, 0.52, 2), [
        [0.071, 0.245],
        [0.073, 0.245],
        [0.073, 0.305],
        [0.071, 0.305],
      ]);
      // black tail panel, three blocks of lamps
      m.set(...DARK);
      k.band(sx, [...span(5, 4, 5), ...uR(S.R.xc, 0.765, 4).reverse().slice(1)].reverse(), 0.59, 0.845, 0.008);
      for (const [a, b, col, e, mode] of [
        [0.345, 0.47, RED, 1.2, 12],
        [0.485, 0.605, AMBER, 2.4, 13],
        [0.62, 0.755, RED, 1.25, 11],
      ])
        for (const [c0, d0] of [
          [0.605, 0.712],
          [0.722, 0.83],
        ])
          k.cell(sx, uR(a, b, 2), c0, d0, col, e, mode);
      k.cell(sx, uR(0.485, 0.605, 1), 0.722, 0.83, RED, 1.1, 11, 0.0145);
      m.set(
        RED.map(v => v * 0.4 + 0.006),
        0.5,
        0.9,
        11,
      );
      for (let i = 0; i < 3; i++) k.band(sx, uR(0, 0.33, 2), 0.735 + i * 0.03, 0.749 + i * 0.03, 0.012, { caps: false });
      // flank: rubbing strip and a thin line above the black
      k.blk();
      k.band(sx, uz(-0.86, 0.8), 0.165, 0.21, 0.01);
      k.band(sx, uz(-0.86, 0.8), 0.44, 0.485, 0.018);
      m.set([0.9, 0.6, 0.15], 0.12, 0.4);
      k.face(sx, uz(-0.86, 0.8), 0.497, 0.505, 0.003);
      k.face(sx, uz(1.55, 1.95), 0.497, 0.505, 0.003);
      k.face(sx, uz(-1.95, -1.6), 0.497, 0.505, 0.003);
      // louvres in the rear pillar
      k.blk();
      const F = k.sideF(sx);
      for (let i = 0; i < 5; i++) {
        const s = 0.795 + i * 0.026;
        patch(
          m,
          (q, h) => {
            const p = F(s + q * 0.014 + h * 0.012, h);
            p[0] += sx * (0.004 + q * 0.008);
            return p;
          },
          [0, 1],
          [0.16, 0.72 - i * 0.1],
          [sx, 0.3, 0],
        );
      }
    });
    // slats over the rear glass
    k.blk();
    for (let i = 0; i < 6; i++) {
      const h = 0.1 + i * 0.145;
      patch(
        m,
        (a, v) => {
          const p = S.rear(a, h + v * 0.1);
          p[1] += 0.012 + 0.03 * v;
          p[2] += 0.006;
          return p;
        },
        span(-0.86, 0.86, 6),
        [0, 1],
        [0, 1, 1],
      );
      patch(
        m,
        (a, v) => {
          const p = S.rear(a, h + 0.1);
          p[1] += 0.012 + 0.03 * v;
          p[2] += 0.006;
          return p;
        },
        span(-0.86, 0.86, 6),
        [0, 1],
        [0, 0, -1],
      );
    }
    both(sx =>
      m.bar(
        S.rear(sx * 0.86, 0.08).map((v, i) => v + (i === 1 ? 0.02 : 0)),
        S.rear(sx * 0.86, 0.97).map((v, i) => v + (i === 1 ? 0.025 : 0)),
        0.022,
      ),
    );
    k.plate(0.3, 0.068);
    k.plateF(0.235, -2.155);
    m.set(...DARK);
    both(sx => {
      for (let i = 0; i < 4; i++)
        k.top(
          [
            [sx * 0.21, -1.2 + i * 0.065],
            [sx * 0.37, -1.2 + i * 0.065],
          ],
          0.032,
          0.006,
        );
    });
  },
  kagero(k, S, c, at, coarse) {
    const { m, uF, uR, uz } = k,
      sF = s => S.uF(s),
      sR = s => S.uR(s),
      NR = k.noseRound(-1.72);
    both(sx => {
      // smooth nose: a thin slot above, a wide mouth below, clear corner lamps
      m.set(...DARK);
      k.oval(sx, sF, 0.0, 0.47, 0.3, 0.02, 0.004, { e: 5, n: 20 });
      k.oval(sx, sF, 0.0, 0.285, 0.42, 0.062, 0.005, { e: 4.5, n: 24 });
      m.set('#1c1b22', 0, 0.4);
      k.band(sx, uF(0, 0.4, 3), 0.28, 0.29, 0.009, { caps: false });
      m.set(...DARK);
      k.oval(sx, sF, 0.66, 0.4, 0.16, 0.036, 0.004, { e: 4, n: 18, slant: 0.012 });
      m.set(
        AMBER.map(v => v * 0.6),
        2.6,
        0.9,
        13,
      );
      k.oval(sx, sF, 0.71, 0.404, 0.1, 0.028, 0.007, { e: 4, n: 14, slant: 0.008 });
      m.set([1, 0.86, 0.6], 1.6, 0.9, 10);
      k.oval(sx, sF, 0.56, 0.393, 0.042, 0.026, 0.007, { e: 4, n: 12 });
      m.set([1, 0.8, 0.45], 2.6, 0.9, 10);
      k.oval(sx, sF, 0.55, 0.265, 0.05, 0.036, 0.006, { n: 14 });
      k.blk();
      k.sweep(sx, NR, [
        [-0.01, 0.165],
        [0.035, 0.16],
        [0.04, 0.175],
        [0.0, 0.19],
      ]);
      // one-piece smoked tail lamps with a double bar of light
      m.set(...SMOKE);
      k.oval(sx, sR, 0.575, 0.68, 0.27, 0.088, 0.007, { e: 5, n: 28 });
      for (const y of [0.655, 0.712]) {
        k.cell(sx, uR(0.46, 0.81, 6), y - 0.019, y + 0.019, RED, 1.25, 11, 0.011);
      }
      k.cell(sx, uR(0.335, 0.44, 2), 0.691, 0.731, AMBER, 2.4, 13, 0.011);
      k.cell(sx, uR(0.335, 0.44, 2), 0.636, 0.676, RED, 1.2, 12, 0.011);
      m.set(...SMOKE);
      k.band(sx, uR(0, 0.32, 3), 0.655, 0.705, 0.006);
      m.set(...CUT);
      k.sweep(sx, [...span(5, 4, 5), ...span(4, 3, 6).slice(1), S.uz(1.62)].reverse(), [
        [0.0, 0.553],
        [0.003, 0.553],
        [0.003, 0.565],
        [0, 0.565],
      ]);
      k.blk();
      k.band(sx, uz(-0.86, 0.78), 0.155, 0.2, 0.012);
      k.band(sx, uz(-0.86, 0.78), 0.445, 0.462, 0.008);
    });
    k.hi();
    deckLip(m, S, k.eR, { h: 0.024, d: 0.13, w: 0.93 });
    k.plate(0.375);
    k.plateF(0.27, S.F.zE - 0.04);
    k.blk();
    {
      const p = S.rear(0, 0.03),
        q = S.rear(0.32, 0.34);
      m.bar([p[0], p[1] + 0.02, p[2]], [q[0], q[1] + 0.014, q[2]], 0.012);
    }
  },
  suisei(k, S, c, at, coarse) {
    const { m, uR, uz } = k,
      sF = s => S.uF(s),
      sR = s => S.uR(s);
    both(sx => {
      // drop-shaped lamps let into the wings
      m.set(...SMOKE);
      m.col = [0.01, 0.01, 0.014];
      k.topOval(sx, 0.56, -1.72, 0.2, 0.082, 1.15, 0.006, { taper: 0.45, n: 22 });
      k.chrome();
      k.topOval(sx, 0.535, -1.77, 0.068, 0.06, 0, 0.01, { n: 16 });
      m.set(LAMP, 6, 0.9, 10);
      k.topOval(sx, 0.535, -1.77, 0.05, 0.044, 0, 0.013, { n: 14 });
      m.set(LAMP, 2.6, 0.9, 10);
      k.topOval(sx, 0.6, -1.63, 0.036, 0.032, 0, 0.011, { n: 12 });
      // oval mouth, side ducts, small lamps
      m.set(...DARK);
      k.oval(sx, sF, 0, 0.275, 0.36, 0.082, 0.005, { e: 2.6, n: 26 });
      k.oval(sx, sF, 0.62, 0.265, 0.14, 0.058, 0.005, { e: 2.4, n: 18, slant: 0.01 });
      k.blk();
      k.sweep(sx, k.noseRound(-1.62), [
        [-0.02, 0.16],
        [0.035, 0.15],
        [0.045, 0.165],
        [0.0, 0.185],
      ]);
      m.set(
        AMBER.map(v => v * 0.6),
        2.6,
        0.9,
        13,
      );
      k.oval(sx, sF, 0.66, 0.375, 0.085, 0.02, 0.006, { n: 14, slant: 0.01 });
      m.set([1, 0.85, 0.55], 2.6, 0.9, 10);
      k.oval(sx, sF, 0.6, 0.265, 0.032, 0.03, 0.01, { n: 12 });
      // oval tail lamps, one inside the other
      m.set(...SMOKE);
      k.oval(sx, sR, 0.6, 0.585, 0.235, 0.082, 0.006, { e: 2.3, n: 28, slant: 0.012 });
      m.set(
        RED.map(v => v * 0.3 + 0.004),
        1.5,
        0.6,
        11,
      );
      k.oval(sx, sR, 0.605, 0.585, 0.205, 0.062, 0.009, { e: 2.3, n: 26, t0: 0.7, slant: 0.01 });
      m.set([1, 0.1, 0.05], 2.6, 0.5, 11);
      k.oval(sx, sR, 0.7, 0.59, 0.05, 0.034, 0.01, { n: 14 });
      m.set(
        AMBER.map(v => v * 0.5),
        3,
        0.8,
        13,
      );
      k.oval(sx, sR, 0.575, 0.584, 0.05, 0.036, 0.01, { n: 14 });
      m.set(RED, 1.4, 0.6, 12);
      k.oval(sx, sR, 0.47, 0.58, 0.038, 0.03, 0.01, { n: 12 });
      // hip duct and sill
      m.set(...DARK);
      patch(
        m,
        (t, v) => {
          const a = Math.sin(v * PI) ** 0.7,
            p = S.skin(S.uz(0.6 + 0.1 * v + (t - 0.5) * 0.085 * a), lerp(0.32, 0.66, v), 0.003);
          return [sx * p[0], p[1], p[2]];
        },
        [0, 1],
        span(0, 1, 6),
        [sx, 0, 0],
      );
      m.set('#0a090d', 0, 0.4);
      k.band(sx, uz(-0.82, 0.8), 0.14, 0.178, 0.02);
    });
    // rear diffuser and centre lamp
    m.set(...DARK);
    both(sx => k.band(sx, uR(0, 0.5, 4), 0.16, 0.26, 0.006));
    k.plate(0.35);
    k.plateF(0.17, S.F.zE - 0.03);
    k.hi();
    deckLip(m, S, k.eR, { h: 0.02, d: 0.1, w: 0.84 });
  },
  raiden(k, S, c, at, coarse) {
    const { m, uF, uR, uz } = k,
      sR = s => S.uR(s),
      NR = k.noseRound(-1.8),
      TR = k.tailRound(1.8);
    both(sx => {
      // deep bumper with a big mouth
      k.hi();
      k.sweep(sx, NR, [
        [0, 0.185],
        [0.05, 0.19],
        [0.075, 0.23],
        [0.08, 0.36],
        [0.07, 0.47],
        [0.04, 0.5],
        [0, 0.505],
      ]);
      m.set(...DARK);
      k.sweep(sx, uF(0, 0.46, 4), [
        [0.082, 0.225],
        [0.084, 0.225],
        [0.084, 0.395],
        [0.082, 0.395],
      ]);
      m.set('#23222a', 0, 0.5);
      for (let i = 0; i < 3; i++)
        k.sweep(sx, uF(0, 0.45, 4), [
          [0.0845, 0.26 + i * 0.045],
          [0.088, 0.262 + i * 0.045],
          [0.088, 0.27 + i * 0.045],
          [0.0845, 0.272 + i * 0.045],
        ]);
      m.set(...DARK);
      k.sweep(sx, uF(0.52, 0.74, 3), [
        [0.078, 0.245],
        [0.084, 0.245],
        [0.084, 0.345],
        [0.078, 0.345],
      ]);
      m.set(
        AMBER.map(v => v * 0.6),
        2.6,
        0.9,
        13,
      );
      k.sweep(sx, uF(0.53, 0.73, 3), [
        [0.08, 0.405],
        [0.086, 0.405],
        [0.086, 0.445],
        [0.08, 0.445],
      ]);
      k.blk();
      k.sweep(sx, NR, [
        [0, 0.15],
        [0.1, 0.15],
        [0.115, 0.162],
        [0.1, 0.18],
        [0.03, 0.19],
      ]);
      // slim grille and rectangular lamps
      m.set(...DARK);
      k.band(sx, uF(0, 0.84, 9), 0.53, 0.66, 0.004);
      m.set('#2a2932', 0, 0.5);
      k.band(sx, uF(0, 0.4, 3), 0.585, 0.598, 0.01, { caps: false });
      k.chrome();
      k.band(sx, uF(0.42, 0.745, 4), 0.537, 0.653, 0.01);
      m.set([0.35, 0.37, 0.42], 0, 1, 14);
      k.face(sx, uF(0.43, 0.735, 4), 0.546, 0.645, 0.0125);
      m.set(LAMP, 1.5, 0.9, 10);
      k.face(sx, uF(0.44, 0.725, 4), 0.554, 0.637, 0.014);
      m.set(LAMP, 6, 0.9, 10);
      k.face(sx, uF(0.6, 0.7, 2), 0.568, 0.625, 0.016);
      k.face(sx, uF(0.47, 0.55, 2), 0.568, 0.625, 0.016);
      m.set(
        AMBER.map(v => v * 0.6),
        1.4,
        0.9,
        13,
      );
      k.band(sx, uF(0.757, 0.84, 3), 0.545, 0.647, 0.011);
      // four round lamps on a dark panel
      m.set(...DARK);
      k.band(sx, uR(0.34, 0.835, 6), 0.625, 0.84, 0.005);
      for (const [s, r, mode] of [
        [0.665, 0.092, 11],
        [0.45, 0.078, 11],
      ]) {
        k.chrome();
        k.oval(sx, sR, s, 0.732, r, r, 0.009, { t0: 0.88 });
        m.set(
          RED.map(v => v * 0.3 + 0.004),
          1.1,
          0.7,
          mode,
        );
        k.oval(sx, sR, s, 0.732, r * 0.88, r * 0.88, 0.009, { dome: 0.012 });
        m.set([1, 0.1, 0.05], 3, 0.5, mode);
        k.oval(sx, sR, s, 0.732, r * 0.82, r * 0.82, 0.021, { t0: 0.62 });
        m.set(s > 0.5 ? AMBER.map(v => v * 0.5) : RED, s > 0.5 ? 3.4 : 1.6, 0.7, s > 0.5 ? 13 : 12);
        k.oval(sx, sR, s, 0.732, r * 0.36, r * 0.36, 0.023);
      }
      k.hi();
      k.sweep(sx, TR, [
        [0, 0.2],
        [0.05, 0.21],
        [0.07, 0.25],
        [0.075, 0.4],
        [0.065, 0.5],
        [0.035, 0.535],
        [0, 0.54],
      ]);
      m.set(...DARK);
      k.sweep(sx, uR(0, 0.56, 4), [
        [0.074, 0.2],
        [0.078, 0.2],
        [0.078, 0.26],
        [0.074, 0.26],
      ]);
      m.set(...CUT);
      k.sweep(sx, TR, [
        [0.001, 0.548],
        [0.003, 0.548],
        [0.003, 0.56],
        [0.001, 0.56],
      ]);
      // skirts and wing vents
      k.hi();
      k.band(sx, uz(-0.9, 0.82), 0.15, 0.25, 0.03);
      m.set(...DARK);
      for (let i = 0; i < 3; i++) k.band(sx, uz(-0.9 + i * 0.05, -0.87 + i * 0.05, 1), 0.56, 0.68, 0.003);
    });
    // bonnet louvres
    m.set(...DARK);
    both(sx => {
      for (let i = 0; i < 4; i++)
        k.top(
          [
            [sx * 0.16, -1.42 + i * 0.07],
            [sx * 0.36, -1.4 + i * 0.07],
          ],
          0.034,
          0.006,
        );
    });
    k.plate(0.33, 0.075);
    k.plateF(0.41, -2.352);
    k.chrome();
    m.box(0, 0.565, S.F.zE - 0.012, 0.09, 0.06, 0.01, '');
    m.set([0.8, 0.05, 0.06], 0.5, 0.4);
    m.box(0, 0.58, S.F.zE - 0.018, 0.06, 0.03, 0.006, '');
  },
  gekko(k, S, c, at, coarse) {
    const { m, uF, uR, uz } = k,
      NR = k.noseRound(-1.7);
    both(sx => {
      // wedge nose: a slit of light above, black intakes below
      m.set(...SMOKE);
      m.col = [0.01, 0.01, 0.014];
      k.topOval(sx, 0.57, -1.86, 0.2, 0.05, 0.5, 0.006, { e: 3, n: 22, taper: -0.1 });
      m.set(LAMP, 6, 0.9, 10);
      k.topOval(sx, 0.54, -1.875, 0.11, 0.02, 0.5, 0.012, { e: 4, n: 14 });
      m.set([0.8, 0.9, 1], 2.4, 0.9, 10);
      k.topOval(sx, 0.685, -1.795, 0.05, 0.02, 0.5, 0.012, { e: 4, n: 12 });
      m.set('#050507', 0, 0.12);
      k.band(
        sx,
        [...span(0, 1, 5), ...span(1, 2, 7).slice(1), S.uz(-1.72)],
        0.13,
        u => lerp(0.275, 0.3, clamp((u - 0.8) / 0.5, 0, 1)),
        0.004,
      );
      k.hi();
      k.band(sx, uF(0.235, 0.262, 1), 0.13, 0.28, 0.012);
      m.set('#1e1d25', 0, 0.5);
      for (const y of [0.19, 0.235]) k.band(sx, uF(0.28, 0.7, 4), y, y + 0.008, 0.009, { caps: false });
      m.set(
        AMBER.map(v => v * 0.6),
        2.8,
        0.9,
        13,
      );
      k.band(sx, uF(0.6, 0.86, 6), 0.325, 0.347, 0.007);
      k.blk();
      k.sweep(sx, NR, [
        [0, 0.115],
        [0.07, 0.115],
        [0.085, 0.128],
        [0.07, 0.15],
        [-0.02, 0.172],
      ]);
      // side intake behind the door, black slash along the sill
      m.set('#030304', 0, 0.2);
      patch(
        m,
        (z, v) => {
          const lo = lerp(0.3, 0.36, (z - 0.42) / 0.4),
            hi = lerp(0.62, 0.735, (z - 0.42) / 0.4),
            p = S.skin(S.uz(z + (v - 0.5) * 0.12), lerp(lo, hi, v), 0.006);
          return [sx * p[0], p[1], p[2]];
        },
        span(0.42, 0.76, 4),
        span(0, 1, 12),
        [sx, 0, 0],
      );
      k.blk();
      k.band(sx, uz(-0.9, 0.84), 0.12, 0.19, 0.022);
      // full-width tail lamp over a black mesh panel
      const all = (b, n = 5) => [...span(5, 4, 5), ...uR(S.R.xc, b, n).reverse().slice(1)].reverse();
      m.set(...DARK);
      k.band(sx, all(0.86), 0.44, 0.765, 0.006);
      m.set('#1e1d25', 0, 0.5);
      for (let i = 0; i < 5; i++) k.band(sx, all(0.8), 0.455 + i * 0.032, 0.463 + i * 0.032, 0.011, { caps: false });
      m.set(...SMOKE);
      k.band(sx, all(0.875), 0.64, 0.745, 0.012);
      m.set(
        RED.map(v => v * 0.3 + 0.004),
        1.5,
        0.6,
        11,
      );
      k.band(sx, all(0.86), 0.668, 0.722, 0.016);
      m.set([1, 0.1, 0.055], 3.2, 0.5, 11);
      k.face(sx, all(0.85), 0.684, 0.706, 0.0175);
      k.cell(sx, uR(0.56, 0.84, 4), 0.652, 0.738, RED, 1.2, 12, 0.018);
      m.set(
        AMBER.map(v => v * 0.5),
        3,
        0.8,
        13,
      );
      k.band(sx, uR(0.66, 0.84, 3), 0.606, 0.632, 0.014);
      m.set(...DARK);
      k.band(sx, uR(0, 0.8, 5), 0.13, 0.33, 0.006);
      k.hi();
      for (const s of [0.18, 0.42, 0.62]) k.band(sx, uR(s, s + 0.014, 1), 0.13, 0.3, 0.03);
    });
    // engine lid louvres over the flat deck
    m.set('#040405', 0, 0.5);
    patch(
      m,
      (a, b) => {
        const z = lerp(1.42, 1.98, b),
          x = a * lerp(0.5, 0.56, b);
        return [x, S.top(x, z) + 0.004, z];
      },
      [-1, 0, 1],
      [0, 1],
      [0, 1, 0],
    );
    k.st([[0.02, 0.02, 0.025], 0, 0.7, 0]);
    for (let i = 0; i < 6; i++) {
      const z = 1.46 + i * 0.09;
      patch(
        m,
        (a, b) => {
          const x = a * (0.48 + i * 0.01),
            q = z + b * 0.07;
          return [x, S.top(x, q) + 0.006 + 0.022 * b, q];
        },
        [-1, 0, 1],
        [0, 1],
        [0, 1, -0.2],
      );
    }
    k.hi();
    deckLip(m, S, k.eR, { h: 0.03, d: 0.14, w: 0.97 });
    k.plate(0.47, 0.006);
    k.plateF(0.17, S.F.zE - 0.03);
  },
};
/** Lip along the trailing edge of the boot */
function deckLip(m, S, eR, { h = 0.05, d = 0.16, w = 0.92 }) {
  const Z = x => eR(x) + 0.05,
    xm = S.xi(S.R.cz - 0.05) * w,
    prof = [
      [-d, 0.002],
      [-d * 0.55, h * 0.35],
      [-0.035, h],
      [-0.012, h * 0.95],
      [-0.004, h * 0.6],
      [0.0, -0.01],
    ],
    f = (a, v) => {
      const i = Math.min(prof.length - 2, Math.floor(v)),
        t = v - i,
        x = a * xm,
        e = Math.min(1, (1 - Math.abs(a)) * 8 + 0.1),
        z = Z(x) + lerp(prof[i][0], prof[i + 1][0], t);
      return [x, S.top(x, Math.min(z, S.ZR - 0.02)) + lerp(prof[i][1], prof[i + 1][1], t) * e, z];
    },
    as = [-1, -0.98, -0.94, -0.88, -0.7, -0.4, 0, 0.4, 0.7, 0.88, 0.94, 0.98, 1];
  patch(m, f, as, [0, 1, 2, 2.99], [0, 1, 0], { full: true });
  patch(m, f, as, [3.01, 3.99, 4.99], [0, 0, 1], { full: true });
  return m;
}

// ---------- parts from the shop ----------
/** wing 0 stock (only the raiden has one), 1 ducktail lip, 2 tall wing. Null when there is nothing to fit */
function wingMesh(id, i) {
  const S = shellOf(id),
    m = new Mesher(),
    eR = edge(S, false),
    hatch = !!recordOf(id)?.wing?.hatch,
    blade = (y, z, w, ch, { drop = 0.012, plate = 0.1, tilt = 0.1, col = HI } = {}) => {
      m.set(...col);
      const P = [
          [0, 0],
          [0.06, 0.018],
          [0.3, 0.026],
          [0.75, 0.012],
          [1, 0],
        ],
        f = sgn => (a, v) => {
          const j = Math.min(3, Math.floor(v)),
            t = v - j,
            q = lerp(P[j][0], P[j + 1][0], t),
            th = lerp(P[j][1], P[j + 1][1], t);
          return [a * w, y + sgn * th * (sgn < 0 ? 0.5 : 1) + q * tilt * ch - drop * a * a, z + (q - 0.5) * ch];
        };
      patch(m, f(1), span(-1, 1, 6), [0, 1, 2, 3, 4], [0, 1, 0], { full: true });
      patch(m, f(-1), span(-1, 1, 6), [0, 1, 2, 3, 4], [0, -1, 0], { full: true });
      if (plate)
        both(sx => {
          m.set(...col);
          m.box(sx * (w + 0.006), y - plate * 0.62 - drop, z, 0.014, plate, ch * 1.08, '');
        });
    };
  if (hatch) {
    if (!i) return null;
    const f = (a, d, h) => {
        const p = S.roof(a, 1);
        return [p[0], p[1] + h, p[2] + d];
      },
      D =
        i === 1
          ? [
              [-0.12, 0.004],
              [0.04, 0.02],
              [0.13, 0.032],
              [0.135, 0.02],
            ]
          : null;
    if (D) {
      m.set(...HI);
      patch(
        m,
        (a, v) => {
          const j = Math.min(2, Math.floor(v)),
            t = v - j;
          return f(a * 0.97, lerp(D[j][0], D[j + 1][0], t), lerp(D[j][1], D[j + 1][1], t));
        },
        span(-1, 1, 10),
        [0, 1, 2, 3],
        [0, 1, 0.2],
        { full: true },
      );
      patch(m, (a, v) => f(a * 0.97, lerp(0.135, -0.01, v), lerp(0.02, -0.012, v)), span(-1, 1, 10), [0, 1], [0, -1, 0.3], { full: true });
      m.set([0.25, 0.01, 0.01], 0.9, 0.6, 11);
      {
        const p = f(0, 0.137, 0.008);
        m.box(0, p[1], p[2], 0.3, 0.014, 0.006, '');
      }
      return m;
    }
    const p = f(0, 0, 0);
    blade(p[1] + 0.1, p[2] + 0.02, 0.56, 0.2, { plate: 0.12, tilt: 0.16 });
    m.set(...BLACK);
    both(sx => m.bar([sx * 0.34, p[1] - 0.02, p[2] - 0.06], [sx * 0.34, p[1] + 0.1, p[2] + 0.01], 0.022));
    return m;
  }
  const z = eR(0.3),
    y = S.top(0.3, z),
    W = S.xi(z) * (id === 'suisei' ? 1.02 : 1.04);
  if (i === 1) {
    m.set(...HI);
    return deckLip(m, S, eR, { h: id === 'gekko' ? 0.085 : id === 'royale' ? 0.075 : 0.078, d: 0.24, w: id === 'suisei' ? 0.9 : 0.96 });
  }
  if (!i) {
    if (id !== 'raiden') return null;
    blade(y + 0.2, z - 0.1, W * 0.98, 0.2, { plate: 0.15, tilt: 0.12 });
    m.set(...HI);
    both(sx => {
      m.push(new THREE.Matrix4().setPosition(sx * W * 0.72, y - 0.01, z - 0.1));
      pad(m, 0, 0.1, 0.02, 0.034, 0.22, 0.13, 0.014);
      m.pop();
    });
    m.set([0.25, 0.01, 0.01], 1, 0.6, 11);
    m.box(0, y + 0.206, z + 0.004, 0.3, 0.012, 0.006, '');
    return m;
  }
  const H = recordOf(id)?.wing?.tall;
  blade(y + H, z - 0.02, W * 1.02, 0.25, {
    plate: 0.165,
    tilt: 0.2,
    col: id === 'raiden' || id === 'gekko' ? [[0.02, 0.02, 0.024], 0, 0.8, 0] : HI,
  });
  if (id === 'raiden' || id === 'gekko')
    blade(y + H - 0.085, z - 0.1, W * 0.98, 0.1, { plate: 0, tilt: 0.3, col: [[0.02, 0.02, 0.024], 0, 0.8, 0] });
  m.set(...BLACK);
  both(sx => {
    m.bar([sx * W * 0.55, y - 0.02, z - 0.14], [sx * W * 0.55, y + H, z - 0.05], 0.026);
    m.bar([sx * W * 0.55, y - 0.02, z - 0.02], [sx * W * 0.55, y + H, z + 0.02], 0.026);
  });
  return m;
}
/** Wheels, outer face to +x, all drawn for a .31 m tyre and scaled. Returns [tyre and rim, spokes blurred by speed] */
function wheelMesh(style, coarse, own) {
  const m = new Mesher(),
    seg = 28,
    q = (r, a, x, w = 0) => [x, Math.cos(a) * r - Math.sin(a) * w, Math.sin(a) * r + Math.cos(a) * w],
    quad = (P, ref) => {
      const n = cross(
        [0, 1, 2].map(i => P[1][i] - P[0][i]),
        [0, 1, 2].map(i => P[3][i] - P[0][i]),
      );
      m.quad(...(n[0] * ref[0] + n[1] * ref[1] + n[2] * ref[2] < 0 ? [P[1], P[0], P[3], P[2]] : P));
    };
  const dish = style === 'deep' || style === 'oni' ? 0.012 : 0.05,
    SIL = [[0.6, 0.61, 0.66], 0, 1, 14],
    GUN = [[0.16, 0.16, 0.19], 0, 0.9, 14],
    BRZ = [[0.5, 0.3, 0.12], 0, 0.85, 14],
    GOLD = [[0.62, 0.45, 0.2], 0, 0.8, 14],
    WHT = ['#d9d8dc', 0, 0.7, 0],
    INK = [[0.05, 0.05, 0.062], 0.03, 0.9, 14],
    sp =
      {
        oni: INK,
        claw: INK,
        moon: [[0.62, 0.66, 0.78], 0.05, 0.95, 14],
        dish: WHT,
        eight: GUN,
        seven: SIL,
        turbine: SIL,
        six: BRZ,
        dial: SIL,
        five: SIL,
        deep: GOLD,
      }[style] || own.wheels[style].sp,
    lipC = own
      ? own.wheels[style].lip
      : style === 'dish'
        ? WHT
        : style === 'oni' || style === 'claw'
          ? [[0.78, 0.5, 0.14], 0.1, 0.95, 14]
          : SIL;
  m.set('#121116', 0, 0.22);
  lathe(
    m,
    [
      [0.215, -0.09],
      [0.27, -0.1],
      [0.303, -0.08],
      [0.31, -0.05],
      [0.31, 0.05],
      [0.302, 0.082],
      [0.28, 0.096],
      [0.25, 0.098],
      [0.222, 0.088],
      [0.212, 0.062],
    ],
    seg,
    false,
  );
  m.set(...lipC);
  lathe(
    m,
    [
      [0.212, 0.062],
      [0.22, 0.092],
      [0.212, 0.097],
      [0.204, 0.09],
      [0.198, dish + 0.012],
      [0.188, dish - 0.01],
    ],
    seg,
  );
  m.set('#0b0a0e');
  lathe(
    m,
    [
      [0.19, dish - 0.01],
      [0.18, -0.06],
      [0, -0.06],
    ],
    14,
  );
  m.set([0.3, 0.29, 0.3], 0, 0.7, 14);
  if (!coarse)
    lathe(
      m,
      [
        [0.135, -0.02],
        [0.135, -0.012],
        [0.05, -0.012],
      ],
      20,
    );
  // tapered bar from r0 to r1 with half widths w0 w1; tw leans it round the wheel
  const spoke = (a, r0, r1, w0, w1, x0, x1, tw = 0, th = 0.03) => {
    const f = (r, b, w, x) => q(r, a + b, x, w),
      A = f(r0, 0, -w0, x0),
      B = f(r0, 0, w0, x0),
      C = f(r1, tw, w1, x1),
      D = f(r1, tw, -w1, x1),
      back = p => [p[0] - th, p[1], p[2]],
      side = [0, -Math.sin(a), Math.cos(a)];
    quad([A, B, C, D], [1, 0, 0]);
    if (coarse) return;
    quad([B, C, back(C), back(B)], side);
    quad(
      [A, D, back(D), back(A)],
      side.map(v => -v),
    );
  };
  const N = { oni: 5, claw: 9, moon: 1, dish: 8, eight: 8, seven: 7, turbine: 10, six: 6, dial: 5, five: 5, deep: coarse ? 10 : 12 }[style];
  m.set(...sp);
  const X = dish;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 2 * PI + 0.1;
    if (style === 'five') spoke(a, 0.03, 0.2, 0.034, 0.022, 0.078, X + 0.008);
    else if (style === 'oni') {
      spoke(a, 0.03, 0.2, 0.05, 0.036, 0.05, X + 0.012);
      for (const d of [-0.42, 0.42]) spoke(a + d, 0.06, 0.196, 0.006, 0.006, 0.03, X + 0.004, 0, 0.02);
    } else if (style === 'claw') {
      spoke(a, 0.035, 0.13, 0.017, 0.022, 0.075, 0.066, 0.45);
      spoke(a + 0.45, 0.13, 0.2, 0.022, 0.006, 0.066, X + 0.01, 0.5);
    } else if (style === 'six') {
      spoke(a, 0.03, 0.2, 0.022, 0.019, 0.075, X + 0.006);
    } else if (style === 'eight') spoke(a, 0.03, 0.2, 0.015, 0.013, 0.05, X);
    else if (style === 'seven') spoke(a, 0.03, 0.2, 0.013, 0.017, 0.07, X + 0.008);
    else if (style === 'turbine') spoke(a, 0.035, 0.2, 0.013, 0.012, 0.072, X + 0.01, 0.5);
    else if (style === 'deep')
      for (const d of [-1, 1]) {
        spoke(a, 0.04, 0.125, 0.008, 0.006, 0.045, 0.03, d * 0.13, 0.02);
        spoke(a + d * 0.13, 0.125, 0.195, 0.006, 0.006, 0.03, X, d * 0.13, 0.02);
      }
  }
  if (style === 'dish' || style === 'dial') {
    const n = style === 'dish' ? 40 : 60,
      open = a =>
        style === 'dish'
          ? Math.max(0, 1 - (((((((a / (2 * PI)) * N) % 1) + 1) % 1) - 0.5) / 0.3) ** 2)
          : Math.max(0, 1 - (((((((a / (2 * PI)) * N) % 1) + 1) % 1) - 0.5) / 0.3) ** 4),
      rm = style === 'dish' ? 0.14 : 0.13,
      hh = style === 'dish' ? 0.032 : 0.045,
      x = r => lerp(0.075, X + 0.006, (r / 0.2) ** 2);
    for (const [r0, r1, s] of [
      [0.03, 0, -1],
      [0.2, 0, 1],
    ])
      patch(
        m,
        (a, v) => {
          const r = lerp(r0, rm + s * hh * Math.sqrt(open(a)), v);
          return q(r, a, x(r));
        },
        span(0, 2 * PI, coarse ? n / 2 : n),
        [0, 1],
        [1, 0, 0],
        { full: true },
      );
  }
  if (style === 'moon') {
    // a closed disc, a ring of cold light let into it
    const on = r => 0.084 - 0.02 * (r / 0.2) ** 2;
    lathe(
      m,
      [
        [0.2, on(0.2) - 0.004],
        [0.16, on(0.16)],
        [0.156, on(0.156) - 0.006],
      ],
      coarse ? 18 : 40,
    );
    lathe(
      m,
      [
        [0.142, on(0.142) - 0.006],
        [0.138, on(0.138)],
        [0.05, on(0.05)],
      ],
      coarse ? 18 : 40,
    );
    m.set([0.42, 0.72, 1], 1.9, 0.3, 0);
    lathe(
      m,
      [
        [0.156, on(0.15) - 0.006],
        [0.142, on(0.15) - 0.006],
      ],
      coarse ? 18 : 40,
    );
    // three notches, so that it can be seen to turn
    m.set('#0b0a0e');
    for (let i = 0; i < 3; i++) spoke((i / 3) * 2 * PI, 0.07, 0.125, 0.006, 0.009, on(0.07) + 0.002, on(0.125) + 0.002, 0.25, 0.002);
  }
  if (own) own.wheel(m, style, { q, spoke, coarse, X });
  m.set(...(style === 'deep' ? SIL : style === 'oni' || style === 'claw' ? lipC : sp));
  lathe(
    m,
    [
      [0.05, 0.03],
      [0.047, 0.08],
      [0.036, 0.086],
      [0.0, 0.088],
    ],
    12,
  );
  if (coarse) return [m.build()];
  if (style !== 'deep')
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 2 * PI;
      m.set('#1a1820', 0, 0.4);
      m.bar(q(0.06, a, 0.06), q(0.06, a, 0.082), 0.009);
    }
  const b = new Mesher(),
    c = typeof sp[0] === 'string' ? lin(sp[0]) : sp[0];
  for (const [r0, r1, v] of [
    [0.05, 0.09, 0.62],
    [0.09, 0.14, 0.45],
    [0.14, 0.196, 0.36],
  ]) {
    b.set(
      c.map(x => x * v),
      0,
      0.5,
    );
    lathe(
      b,
      [
        [r1, X + 0.016],
        [r0, 0.076],
      ],
      28,
    );
  }
  return [m.build(), b.build()];
}
/** One wheel by the name of its style, outer face to +x, for a tyre of .31 m: for the police cars (js/squad-dress.js) */
export function wheelShape(style) {
  const [whole, blur] = wheelMesh(style, false);
  blur.dispose();
  return whole;
}
const wheelGeo = (id, i, coarse) => {
  const style = i === 1 ? 'five' : i === 2 ? 'deep' : id === 'royale' ? 'royale' : specOf(id).stock,
    own = ownOf(id)?.wheels?.[style] ? ownOf(id) : null; // a wheel of the car's own (js/cars)
  // a wheel of its own goes when the last car of that shape does (letGo)
  return once(`${own ? 'ownwheel ' + id : 'wheel'} ${style} ${!!coarse}`, () =>
    style === 'royale'
      ? coarse
        ? wheelMesh('deep', true)
        : (W => {
            return [W.t.build(), W.s.build(), W.b.build()];
          })(heroWheel())
      : wheelMesh(style, coarse, own),
  );
};

/** Pool of coloured light under the car, and the same light on the sills. Colour comes from the uCol uniform */
const underMat = () => {
  const m = glowMaterial({ own: true });
  m.fragmentShader = m.fragmentShader
    .replace('varying vec3 vP', 'uniform vec3 uCol; varying vec3 vP')
    .replace('vec4(vC*a', 'vec4(uCol*vC*a');
  if (!m.fragmentShader.includes('uCol*vC')) throw new Error('underglow patch no longer matches kit.js');
  m.uniforms.uCol = { value: V3(0, 0, 0) };
  return m;
};
function underMesh(id) {
  const S = shellOf(id),
    m = new Mesher(),
    hx = S.W(0) + 0.02,
    hz = (S.ZR - S.ZF) / 2 + 0.02,
    zc = (S.ZF + S.ZR) / 2,
    P = (a, t) => {
      const c = Math.cos(a),
        s = Math.sin(a),
        k = Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, -0.2),
        i = Math.min(1, t),
        o = Math.max(0, t - 1),
        n = norm([c * Math.abs(c) ** 1.5, 0, s * Math.abs(s) ** 1.5]);
      return [c * k * hx * i + n[0] * o, 0.022, zc + s * k * hz * i + n[2] * o];
    },
    V = curve([
      [0, 0.5],
      [0.8, 0.8],
      [1, 1],
      [1.2, 0.72],
      [1.5, 0.4],
      [1.95, 0],
    ]);
  m.set([1, 1, 1], 0.6, 0);
  patch(m, P, span(0, 2 * PI, 28), [0.01, 0.8, 1, 1.2, 1.5, 1.95], [0, 1, 0], { uv: (a, t) => [0.5, V(t)], full: true });
  m.set([1, 1, 1], 0.4, 0);
  const us = [
    ...span(0, 2, 8),
    ...S.cols(0.5)
      .map(o => o.u)
      .filter(u => u > 2 && u < 3),
    ...span(3, 5, 8),
  ]
    .sort((a, b) => a - b)
    .filter((u, i, a) => !i || u > a[i - 1] + 1e-4);
  both(sx =>
    patch(
      m,
      (u, v) => {
        const lo = S.low(u),
          p = S.skin(u, Math.max(lo, lerp(lo, 0.46, v)), 0.02);
        return [sx * p[0], p[1], p[2]];
      },
      us,
      [0, 0.3, 0.6, 1],
      [sx, 0, 0],
      { uv: (u, v) => [0.5, clamp(1 - (Math.max(S.low(u), lerp(S.low(u), 0.46, v)) - 0.16) / 0.3, 0, 1)], full: true },
    ),
  );
  return m;
}

/** The bright breath of the tail lamps on the bumper, and the light over the number plate */
function hazeMesh(S, c) {
  const m = new Mesher(),
    T = TAIL[c.id] || c.tail,
    us = span(S.uR(T.s), 5, 12);
  m.set(RED, 0.4, 0, 11);
  both(sx => {
    const s = m.p.length / 3;
    us.forEach((u, i) => {
      for (const [y, o, v] of [
        [T.y, 0.012, 1],
        [T.y - 0.1, 0.03, 0],
      ]) {
        const p = S.skin(u, y, o);
        m.vert(sx * p[0], p[1], p[2], 0, 1, 0, 0.5, v);
      }
      if (i) {
        const a = s + i * 2 - 2;
        m.i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    });
  });
  return m;
}
const TAIL = rows('tail'), // each car's are in its own file (js/cars)
  LAMPS = rows('lamps');
/** Wheel positions, tyre radius, exhausts and lamps in car space, for smoke, sparks and light trails */
function specsOf(id) {
  const S = shellOf(id),
    c = specOf(id),
    l = LAMPS[id] || c.lamps,
    r = c?.tyre || 0.31,
    wx = c?.wx || [0.728, 0.728],
    [zf, zr] = S.axles,
    zh = c?.pods ? c.pods.z - c.pods.d / 2 : id === 'suisei' ? -1.8 : id === 'gekko' ? -1.9 : S.ZF - 0.02,
    zt = Math.round(S.skin(S.uR(l.tail[0]), l.tail[1])[2] * 100 + 2) / 100;
  return {
    tyreR: r,
    wheels: [
      [-wx[0], zf],
      [wx[0], zf],
      [-wx[1], zr],
      [wx[1], zr],
    ],
    exhausts: c?.pipes
      ? c.pipes.map(p => [...p])
      : c
        ? c.exhaust[0][0] < 0.4
          ? c.exhaust.flatMap(([x, y, z]) => [
              [-x, y, z],
              [x, y, z],
            ])
          : c.exhaust.map(([x, y, z]) => [(['raiden', 'suisei', 'kagero'].includes(id) ? 1 : -1) * x, y, z])
        : [
            [-0.47, 0.232, 2.29],
            [0.47, 0.232, 2.29],
          ],
    tail: [
      [-l.tail[0], l.tail[1], zt],
      [l.tail[0], l.tail[1], zt],
    ],
    head: [
      [-l.head[0], l.head[1], zh],
      [l.head[0], l.head[1], zh],
    ],
  };
}

const setPaintOf = (skin, p) => skin.uniforms.uPaint.value.set(...lin(p.lit || p.hex).map(v => v * (1 - 0.3 * v)));
/** Shop parts shared by both builds: wing, underglow. swap(geos) puts wheels on */
function dress(id, group, body, skin, swap, coarse) {
  let wing = null,
    glow = null,
    mat = null;
  return ({ paint = 0, wheels = 0, wing: w = 0, glow: gl = 0, veil = 0 } = {}) => {
    // veil: a car nobody has told you about yet, a shape with its lamps lit
    setPaintOf(skin, veil ? { hex: '#010103' } : (!paint && mythPaint(id)) || PAINTS[paint % PAINTS.length]);
    swap(wheelGeo(id, wheels, coarse), wheels);
    const g = isMyth(id) ? null : once(`wing ${id} ${w}`, () => wingMesh(id, w)?.build() || null);
    if (g) {
      if (!wing) {
        wing = new THREE.Mesh(g, skin);
        wing.layers.mask = group.layers.mask;
        body.add(wing);
      }
      wing.geometry = g;
    }
    if (wing) wing.visible = !!g;
    const hex = GLOWS[gl]?.hex;
    if (hex) {
      if (!glow) {
        mat = underMat();
        glow = new THREE.Mesh(
          once(`under ${id}`, () => underMesh(id).build()),
          mat,
        );
        glow.renderOrder = 2;
        glow.layers.mask = group.layers.mask;
        group.add(glow);
      }
      mat.uniforms.uCol.value.set(...lin(hex));
    }
    if (glow) glow.visible = !!hex;
  };
}

// ---------- a car is made when it is first shown, and let go when it has not been for a while ----------
const live = new Map(); // by shape: how many cars of it stand built
const standing = new Map(), // the same by shape and kind (hero or rival), and the most there ever were at once
  most = new Map();
/** A car built in place of one let go draws no chance: three.js names what it makes from Math.random, and the traffic's numbers
 *  must be the ones they would be had no car ever been let go */
function apart(make) {
  const theirs = Math.random;
  let s = 1;
  Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  try {
    return make();
  } finally {
    Math.random = theirs;
  }
}
/** What is kept for all cars of one shape: its rival body, wings, underglow, wheels of its own */
const ofShape = (key, id) => {
  const [kind, who] = key.split(' ');
  return who === id && ['rival', 'wing', 'under', 'ownwheel'].includes(kind);
};
/** Gives h.dispose(): the car leaves the scene, and its geometry, materials and painted design leave the graphics card. What it
 *  shares with others of its shape goes with the last of them. Whoever built it must not use it again */
function mortal(h, id) {
  live.set(id, (live.get(id) || 0) + 1);
  h.dispose = () => {
    if (h.gone) return;
    h.gone = true;
    h.release?.(); // bought parts' bodywork, counted by js/fitted.js
    let top = h.group;
    while (top.parent) top = top.parent;
    h.group.removeFromParent();
    const mats = new Set(),
      guests = [],
      used = new Set(); // what something else in the scene draws with too, such as the shadow under every car
    h.group.traverse(o => o.userData.guest && guests.push(o)); // not the car's own: the gauges on the dashboard go from car to car
    for (const o of guests) o.removeFromParent();
    if (top !== h.group)
      top.traverse(o => {
        if (o.geometry) used.add(o.geometry);
        for (const m of [].concat(o.material || [])) used.add(m);
      });
    h.group.traverse(o => {
      if (o.geometry && !o.geometry.userData.kept && !used.has(o.geometry)) o.geometry.dispose();
      for (const m of [].concat(o.material || [])) if (!m.userData.kept && !used.has(m)) mats.add(m);
    });
    for (const m of mats) {
      m.uniforms?.uDesign?.value.dispose(); // custom paint (js/livery.js): the one picture a car has of its own
      m.dispose();
    }
    standing.set(h.kind, standing.get(h.kind) - 1);
    live.set(id, live.get(id) - 1);
    if (live.get(id)) return;
    for (const map of [memo, spares])
      for (const [key, v] of map)
        if (ofShape(key, id)) {
          for (const g of v?.isBufferGeometry ? [v] : Object.values(v || {})) if (g?.isBufferGeometry) g.dispose();
          map.delete(key);
        }
  };
  return h;
}
/** How many cars stand built, by shape (for the checks) */
export const built = () => Object.fromEntries([...live].filter(([, n]) => n));
/** The names of what is kept to be shared (for the checks) */
export const kept = () => [...memo.keys(), ...spares.keys()];

export function buildCar(id, { detail = 'hero', spare = false } = {}) {
  if (!spare) {
    const found = findOf(id); // a found car is its model, dressed as itself
    if (found) return dressFind(buildCar(found.model, { detail }), found);
    const shape = shapeOf(id), // whose body it wears: its own, but for a record that names another's
      kind = shape + (detail === 'rival' ? ' rival' : ' hero'),
      make = () => (detail === 'rival' ? buildRival(shape, id) : buildHero(shape, id)),
      n = (standing.get(kind) || 0) + 1,
      again = n <= (most.get(kind) || 0); // it only takes the place of one let go earlier
    standing.set(kind, n);
    most.set(kind, Math.max(n, most.get(kind) || 0));
    const h = mortal(again ? apart(make) : make(), shape);
    h.kind = kind;
    return h;
  }
  return spared(() => {
    const h = buildCar(id, { detail }),
      look = h.setLook;
    h.setLook = o => spared(() => look(o));
    return h;
  });
}

/** id: the shape to build. as: the car it is, for its own figures */
function buildHero(id, as = id) {
  const S = shellOf(id),
    specs = specsOf(id);
  let h,
    pods = null;
  if (id === 'royale') h = createHero();
  else {
    const c = { ...specOf(id), id },
      g = S.g,
      art = artOf(),
      ly = g.yt(g.zt[0]) - 1.288,
      lz = g.zt[0] + 0.06,
      fit = {
        dy: ly,
        dz: lz,
        kx: g.xb(-0.3 + lz) / 0.735,
        pb: c.pillars[0] ? c.pillars[0].slice(0, 2) : null,
        pc: c.c,
        rear: c.rear || 'bench',
        trim: c.trim,
        ...c.fit,
      };
    fit.front = g.zb[0] - g.bowB - 0.02 - fit.dz;
    const l = LAMPS[id] || c.lamps,
      zc = specs.head[0][2],
      k = c.tyre / 0.31,
      W = wheelGeo(id, 0);
    h = createHero({
      S,
      art,
      body: coach(S, c, art, id),
      gauges: once('gauges', () => new Gauges()),
      inside: interiorOf(c.cabin || id),
      glass: { ar: c.ar ?? 0.93, s1: c.c + 0.002 },
      open: !!c.open,
      fit,
      wheels: specs.wheels,
      tyreR: c.tyre,
      wheelGeo: W,
      shadow: [c.Wd - 0.02, c.L - 0.06],
      lamps: [l.head[0], l.head[1], zc, S.ZR + 0.5],
      haze: hazeMesh(S, c),
      hood: c.hood || [0, S.top(0, g.zb[0] - g.bowB) + 0.2, g.zb[0] - 0.02],
      bumper: [0, 0.5, S.ZF - 0.2],
      wheelCam: [-(c.Wd / 2 + 0.42), 0.4, S.axles[1] + 0.76],
      length: c.L,
      width: c.Wd,
    });
    for (const w of h.parts.wheels) w.r.scale.set(c.kw, k, k);
    if (c.pods) {
      const H = podHinge(S, c.pods),
        lids = podLids(new Mesher(), S, c.pods, id).mesh(h.parts.skin);
      h.parts.body.add(lids);
      let up = null,
        hold = null;
      /** For pictures and tests: 0 shut to 1 open, null to follow the lights again */
      h.popUp = v => (hold = v);
      pods = (lights, dt, snap) => {
        const to = hold ?? (lights ? 1 : 0);
        up = up == null || snap || hold != null ? to : clamp(to, up - dt * 2.6, up + dt * 2.6);
        turnLids(lids, H, up * up * (3 - 2 * up) * H.open);
      };
      pods(true, 0, true);
    }
  }
  const { skin, body, wheels, blurM } = h.parts,
    base = wheels.map(w => [w.r.scale.x, w.r.scale.y]),
    swap = geos =>
      wheels.forEach((w, i) => {
        const M = w.spin.children,
          last = geos.length - 1;
        if (geos.length === 3) {
          if (!M[1]) w.spin.add(new THREE.Mesh(geos[1], skin));
          M[0].geometry = geos[0];
          M[1].geometry = geos[1];
          M[1].visible = true;
        } else {
          M[0].geometry = geos[0];
          if (M[1]) M[1].visible = false;
        }
        w.r.children.find(o => o.material === blurM).geometry = geos[last];
      });
  {
    const at = mirrorAt(S, specOf(id)),
      eye = h.anchors.cockpit,
      pane = mirrorGlass(id, at, eye),
      doors = [pane];
    if (id === 'royale') doors.push(mirrorShells(new Mesher(), id, at, HI).mesh(h.parts.skin));
    h.parts.body.add(...doors);
    h.pane = pane;
    // a cabin of its own in the campaign (js/interiors.js)
    const cabin = id === 'royale' ? h.furnish(interiorOf(id)) : null;
    /** The coupe is also the car of casual mode, where it stays exactly as it was */
    h.campaign = on => {
      if (!h.plainMirrors) return;
      h.plainMirrors.visible = !on;
      for (const o of doors) o.visible = on;
      cabin(on);
    };
    h.campaign(false);
  }
  h.id = as;
  h.tall = recordOf(id)?.tall || 0; // a tall car: the outside cameras look higher (js/main.js)
  h.specs = specs;
  h.setLook = dress(id, h.group, body, skin, swap, false);
  h.setParts = (isMyth(id) ? mythKit : fitted)(as, {
    group: h.group,
    body,
    skin,
    S,
    specs,
    wheels,
    coarse: false,
    car: h,
    edge: front => edge(S, front),
    pods: specOf(id)?.pods,
  });
  if (id !== 'royale') {
    h.paints = PAINTS;
    h.setPaint = i => setPaintOf(skin, PAINTS[i % PAINTS.length]);
    h.setLook({});
  }
  attach(THREE, h);
  const fit = h.setParts;
  h.release = fit.free;
  h.setParts = parts => {
    fit(parts);
    h.setDesign(parts?.design); // custom paint comes with the parts (career.worn)
  };
  if (pods) {
    const up = h.update;
    h.update = o => {
      up(o);
      pods(o.lights ?? true, o.dt || 0, o.t === 5);
    };
  }
  return h;
}

// ---------- rivals: the outside only, light enough for six at once ----------
function rivalParts(id) {
  return once('rival ' + id, () => {
    setCoarse(true);
    try {
      const S = shellOf(id),
        art = artOf(),
        g = S.g,
        c = id === 'royale' ? { L: 4.65, Wd: 1.69, tyre: 0.31, kw: 1, wx: [0.728, 0.728], c: 0.835, ar: 0.93 } : { ...specOf(id), id },
        m = id === 'royale' ? mirrorShells(heroBody(S, { ...art.at, ...art.ca }), id, mirrorAt(S), HI, true) : coach(S, c, art, id, true),
        specs = specsOf(id);
      if (c.pods) {
        const H = podHinge(S, c.pods);
        m.push(podMatrix(H, H.open));
        podLids(m, S, c.pods, id, true);
        m.pop();
      }
      // dark tub and one driver. With the roof down both are in plain sight: a deeper tub, seats in the car's own cloth
      // and a driver in a pale jacket (c.open)
      const ly = g.yt(g.zt[0]) - 1.288,
        lz = g.zt[0] + 0.06,
        y0 = S.top(0, g.zb[0]) - (c.open ? 0.3 : 0.12),
        x = (0.36 * g.xb(0)) / 0.735;
      m.set('#0a090c');
      m.quad(
        [-g.xb(g.zb[0]), y0, g.zb[1]],
        [g.xb(g.zb[0]), y0, g.zb[1]],
        [g.xb(g.zb[0]), y0, g.zb[0] - 0.05],
        [-g.xb(g.zb[0]), y0, g.zb[0] - 0.05],
      );
      m.set(c.open ? '#d9cbb0' : '#1b1a22', 0.04);
      limb(
        m,
        [
          [x, 0.62 + ly, 0.62 + lz, 0.17, 0.11],
          [x, 0.86 + ly, 0.63 + lz, 0.2, 0.1],
          [x, 0.96 + ly, 0.625 + lz, 0.12, 0.07],
          [x, 1.0 + ly, 0.62 + lz, 0.05, 0.05],
        ],
        8,
      );
      m.set(c.open ? '#b57d5e' : '#3a2c2a', 0.06);
      blob(m, x, 1.115 + ly, 0.6 + lz, 0.085, 0.105, 0.1, 8, 6);
      if (c.open) {
        m.set('#1c1518', 0.06, 0.12);
        blob(m, x, 1.15 + ly, 0.625 + lz, 0.088, 0.085, 0.095, 8, 6, 0, 0.56);
        blob(m, x, 1.115 + ly, 0.65 + lz, 0.082, 0.09, 0.07, 8, 6);
      }
      m.set(c.open ? c.trim?.VELOUR || '#15141a' : '#15141a', 0.02);
      pad(m, -x, 0.86 + ly, 0.74 + lz, 0.44, 0.5, 0.1, 0.04, 1);
      pad(m, x, 0.86 + ly, 0.76 + lz, 0.46, 0.5, 0.1, 0.04, 1);
      m.set('#17161c', 0.02);
      pad(m, 0, 0.86 + ly, -0.45 + lz, 1.2, 0.1, 0.2, 0.03, 1);
      const w = new Mesher();
      w.set('#fff');
      patch(w, (a, h) => S.screen(a, h), span(-0.95, 0.95, 8), span(0.005, 0.985, 4), [0, 1, -1]);
      if (!c.open) patch(w, (a, h) => S.rear(a, h), span(-(c.ar ?? 0.93), c.ar ?? 0.93, 8), span(0.01, 0.98, 4), [0, 1, 1]);
      both(
        sx =>
          c.open ||
          patch(
            w,
            (s, h) => {
              const p = S.side(s, h);
              return [sx * p[0], p[1], p[2]];
            },
            span(0.045, c.c, 8),
            [0, 0.5, 0.98],
            [sx, 0.3, 0],
          ),
      );
      const l = LAMPS[id] || c.lamps,
        light = roadLight(l.head[0], l.head[1], specs.head[0][2], S.ZR + 0.5);
      return { c, S, specs, body: m.build(), glass: w.build(), light: light.build() };
    } finally {
      setCoarse(false);
    }
  });
}
function buildRival(id, as = id) {
  const { c, S, specs, body: bg, glass, light } = rivalParts(id),
    art = artOf(),
    group = new THREE.Group(),
    body = new THREE.Group(),
    skin = carMaterial({ map: art.atlas.tex }),
    glowM = glowMaterial({ own: true });
  group.add(body);
  body.add(new THREE.Mesh(bg, skin));
  body.add(
    new THREE.Mesh(
      glass,
      once('rival glass', () => carGlass({ alpha: 0.62, tint: [0.01, 0.013, 0.02] })),
    ),
  );
  const shade = shadow(c.Wd - 0.02, c.L - 0.06);
  group.add(shade);
  group.add(new THREE.Mesh(light, glowM));
  glowM.uniforms.uGlow.value = skin.uniforms.uGlow.value;
  const W = new THREE.InstancedMesh(wheelGeo(id, 0, true)[0], skin, 4),
    M = new THREE.Matrix4(),
    R = new THREE.Matrix4(),
    k = c.tyre / 0.31;
  W.frustumCulled = false;
  group.add(W);
  let roll = 0,
    tail = 1;
  const pose = steer => {
    specs.wheels.forEach(([x, z], i) => {
      M.makeRotationY((x < 0 ? PI : 0) + (i < 2 ? -steer * 0.42 : 0));
      const { camber = 0, wide = 1 } = W.userData; // set by the bought parts (fitted.js)
      if (camber) M.multiply(R.makeRotationZ(camber));
      M.multiply(R.makeScale(c.kw * wide, k, k))
        .multiply(R.makeRotationX(-roll * Math.sign(x)))
        .setPosition(x, c.tyre, z);
      W.setMatrixAt(i, M);
    });
    W.instanceMatrix.needsUpdate = true;
  };
  pose(0);
  const seat = {
      cockpit: V3(0.36, 1.1, 0.1),
      hood: V3(0, S.top(0, S.g.zb[0]) + 0.2, S.g.zb[0]),
      bumper: V3(0, 0.5, S.ZF - 0.2),
      wheel: V3(-c.Wd / 2 - 0.42, 0.4, S.axles[1] + 0.76),
    },
    h = {
      group,
      id: as,
      specs,
      anchors: seat,
      paints: PAINTS,
      shade,
      mirror: null,
      length: c.L,
      width: c.Wd,
      parts: { S, body, skin, glowM },
      sway: { on: false, pitch: 0, roll: 0, heave: 0 }, // js/sway.js
      setPaint: i => setPaintOf(skin, PAINTS[i % PAINTS.length]),
      setLook: dress(
        id,
        group,
        body,
        skin,
        geos => {
          W.geometry = geos[0];
        },
        true,
      ),
      update({ dt = 0, t = 0, speed = 0, steer = 0, brake = 0, indicator = 0, lights = true, pitch = 0, roll: lean = 0 }) {
        const { sway } = h;
        pitch += sway.pitch;
        lean += sway.roll;
        body.rotation.set(pitch, 0, lean);
        body.position.set(lean * 0.35, sway.heave, 0);
        roll = (roll + (speed / c.tyre) * dt) % (2 * PI);
        pose(steer);
        const g = skin.uniforms.uGlow.value,
          L = lights ? 1 : 0;
        tail += (L + brake * 2 - tail) * (1 - Math.exp(-dt * 26));
        g[0] = L;
        g[1] = tail;
        g[2] = brake * 4;
        g[3] = indicator && (t * 1.45) % 1 < 0.55 ? (skin.sided ? indicator : 1) : 0;
      },
    };
  h.setLook({});
  h.setParts = (isMyth(id) ? mythKit : fitted)(as, {
    group,
    body,
    skin,
    S,
    specs,
    wheels: W,
    coarse: true,
    car: h,
    edge: front => edge(S, front),
    pods: c.pods,
    kw: c.kw,
  });
  h.release = h.setParts.free;
  return h;
}
