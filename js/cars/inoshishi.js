// Tekkotsu Inoshishi: the one for ramming. A boar: a short cab behind a long, blunt nose, a steel deck over the bed, two tusks, and
// between them a snout of plate as thick as a thumb. What it drives into takes nearly twice the blow it would from any other car.
// Everything that is this car alone; what the six share is in js/cars/armour.js. Listed in js/cars/index.js.
import { BLACK, DARK, HOLE, CUT, MATT, TUBE, STEEL, BOLT, HOOK, BRIGHT, PALE, dim, forge, steelWheel, cabin } from './armour.js';
export default {
  id: 'inoshishi',
  /** Its place in every list. A new car takes the next number */
  no: 25,
  /** Where Harbour Motors lists it */
  group: 'armour',
  /** The chapter from which it stands there */
  from: 2,
  /** What the dealer has to say about it */
  says: 'A boar runs straight. It does not go round things. We asked for the brakes to be improved and they sent us a thicker nose.',
  /** Built to be hit (js/guard.js): hardly anything gets in through the nose, and what it hits knows about it */
  armour: {
    job: 'Ramming',
    all: 0.4,
    keeps: { front: 0.5, cooler: 0.3, engine: 0.7, steering: 0.7 },
    skin: 3,
    most: 0.6,
    nose: 0.3,
    ram: 1.9,
  },
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Tekkotsu Inoshishi',
    jp: '鉄骨イノシシ',
    cls: 'C',
    price: 4100000,
    kw: 262,
    kg: 2240,
    grip: 1.07,
    drive: 'awd',
    top: 214,
    drag: 0.42,
    aero: 0,
    brake: 1.02,
    steer: 0.88,
    slide: 0.55,
    turbo: 0.1,
    redline: 6000,
    speeds: 5,
    voice: 'v8',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Tugboat eight',
    jp: 'タグボートのV8',
    price: 8800000,
    desc: 'It used to push tankers sideways in Tokyo Bay. It has not been told that anything has changed.',
    stats: { kw: 452, kg: 2290, grip: 1.19, top: 256, aero: 0.3, brake: 1.24, turbo: 0.3, redline: 6400, speeds: 6, voice: 'v8' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 50],
    ['battle', 6],
    ['tofu', 1],
    ['clock', 2],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev, SHAKE }) => [
    ev(
      2,
      'inoshishi1',
      'shake',
      'r6',
      SHAKE(3, 'roppongi', 3, 100, 160, 300),
      null,
      'Boar hunt',
      '猪狩り',
      'Three groups of them have come out to hunt a boar. Turn round and show them which end has the tusks.',
      [],
      0.3,
      1100000,
      1000,
      { only: 'inoshishi' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [5.2, 1.95, 0.03],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js) */
  roof: { y: 1.77, z: 0.08, half: 0.72 },
  /** How much higher the outside cameras look, for a car this tall (js/main.js) */
  tall: 0.34,
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 38, fd: 4.1, diffPower: 45, split: 40, camberF: -0.4, camberR: 0, springF: 118, springR: 122, arbF: 5, arbR: 4 },
  /** How it rides for a passenger (js/taxi.js) */
  comfort: 104,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.96,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.66, 0.44],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.17, h: 0.22, d: 0.08, n: 5, nose: [0.006, -0.004], toe: 0.1, lift: 0.07, out: 0.04, arms: 2, thick: [0.014, 0.018] },
  /** Where bought parts go (js/fitted.js) */
  parts: {
    front: [0.44, 0.1],
    rear: [0.48, 0.05],
    core: [
      [0.5, 0.03, 0, 0.3, 0.03, 0.03, 0.03],
      [0.5, 0.036, 0, 0.34, 0.03, 0.03, 0.03],
    ],
    pipe: 2.46,
    plate: [0.66, 0.02],
  },
  /** Wings (js/fleet.js): tall is the height of the big one */
  wing: { tall: 0.3 },
  /** The number plate: area, kana, number */
  tag: ['多摩11', 'い', '41-29'],
  /** The body, drawn with the tools js/fleet.js hands over */
  body: kit => {
    const { clamp, lerp, patch, both, lathe, span, AMBER, RED, LAMP, G } = kit;
    return {
      spec: {
        L: 4.9,
        Wd: 1.96,
        tyre: 0.41,
        kw: 1.3,
        wx: [0.8, 0.805],
        stock: 'hog',
        shell: {
          ZF: -2.3,
          ZR: 2.38,
          rc: 0.1,
          bowF: 0.05,
          bowR: 0.015,
          sill: 0.4,
          leanF: 0.03,
          leanR: 0.02,
          flare: 0,
          arch: 0.465,
          axles: [-1.48, 1.5],
          hub: 0.41,
          lip: 0.04,
          roll: 0.05,
          sideLean: 0.06,
          underLean: 0.03,
          twoTone: 0.6,
          W: [
            [-2.3, 0.85],
            [-1.4, 0.89],
            [0, 0.895],
            [2.38, 0.89],
          ],
          Y: [
            [-2.3, 1.03],
            [-0.8, 1.09],
            [0, 1.1],
            [0.7, 1.1],
            [2.38, 1.1],
          ],
          C: [
            [-2.3, 0.88],
            [2.38, 0.92],
          ],
          crown: [
            [-2.3, 0.015],
            [-1.2, 0.03],
            [-0.6, 0.012],
            [0.6, 0],
            [2.38, 0],
          ],
          // a ridge along the back of the boar: the bonnet is raised in the middle
          bulge: (x, z) => {
            const s = t => {
              t = clamp(t, 0, 1);
              return t * t * (3 - 2 * t);
            };
            return 0.055 * s((0.4 - Math.abs(x)) / 0.06) * s((z + 2.2) / 0.3) * s((-0.72 - z) / 0.08);
          },
          g: G(
            { zb: [-0.7, 0.6], zt: [-0.34, 0.5], crownM: 0.028, bowB: 0.05, bowT: 0.03, bowBr: 0.012, bowTr: 0.01, belly: 0.006 },
            [
              [-0.7, 0.8],
              [0, 0.815],
              [0.6, 0.805],
            ],
            [
              [-0.34, 0.69],
              [0.1, 0.705],
              [0.5, 0.695],
            ],
            [
              [-0.34, 1.715],
              [0.1, 1.74],
              [0.5, 1.725],
            ],
          ),
        },
        lo: MATT,
        door: [-0.66, 0.44],
        pillars: [],
        c: 0.88,
        ar: 0.62,
        belt: BLACK,
        belly: [1.1, 4.3],
        trim: { VELOUR: '#3a2a20', VELOUR2: '#5a3c28', DASH: '#38312c', DASH2: '#241f1c' },
        exhaust: [[0.56, 0.42, 2.38, 0.045]],
        rear: 'cab',
        tail: { s: 0.72, y: 0.7 },
        lamps: { head: [0.67, 0.84], tail: [0.78, 0.86] },
      },
      detail(k, S, c, at, coarse) {
        const { m, uF, uR, uz } = k,
          f = forge(kit, k, S, coarse),
          F = S.F.zE,
          R = S.R.zE;
        both(sx => {
          f.arches(sx, { w: 0.62, h: 0.6, off: 0.06, n: 6 }, MATT);
          // small deep eyes under a brow
          m.set(...DARK);
          k.band(sx, uF(0, 0.82, 6), 0.68, 0.95, 0.005);
          m.set(...STEEL);
          k.band(sx, uF(0.5, 0.86, 5), 0.925, 0.965, 0.05);
          k.chrome();
          const eye = (r, off, o) => k.oval(sx, q => S.uF(q), 0.67, 0.83, r, r * 0.8, off, { n: coarse ? 10 : 20, e: 2.6, ...o });
          eye(0.105, 0.012, { t0: 0.84 });
          m.set(LAMP, 1.7, 0.9, 10);
          eye(0.09, 0.011, { dome: 0.01 });
          m.set(LAMP, 5.6, 0.9, 10);
          eye(0.045, 0.024);
          m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
          k.band(sx, uF(0.58, 0.78, 3), 0.69, 0.725, 0.012);
          // bars down the face
          m.set(...STEEL);
          for (let i = 0; i < 4; i++) k.band(sx, uF(0.05 + i * 0.12, 0.095 + i * 0.12, 1), 0.7, 0.93, 0.02);
          // the beam it all hangs on, and the one at the back
          m.set(...TUBE);
          for (const [us, y] of [
            [k.noseRound(-2.1), 0.46],
            [k.tailRound(2.2), 0.5],
          ])
            k.sweep(sx, us, [
              [0, y],
              [0.09, y],
              [0.11, y + 0.02],
              [0.11, y + 0.17],
              [0.09, y + 0.19],
              [0, y + 0.19],
            ]);
          // the tusks: out of the corners of the mouth, forward, then up
          const tusk = [
            [0.5, 0.58, -0.08, 0.06],
            [0.57, 0.62, -0.19, 0.058],
            [0.62, 0.72, -0.27, 0.05],
            [0.635, 0.85, -0.3, 0.04],
            [0.62, 0.98, -0.28, 0.026],
            [0.595, 1.07, -0.24, 0.01],
          ];
          m.set([0.86, 0.8, 0.66], 0.05, 0.6, 0);
          const n = coarse ? 6 : 10;
          patch(
            m,
            (a, t) => {
              const i = Math.min(tusk.length - 2, Math.floor(t)),
                q = tusk[i].map((v, j) => lerp(v, tusk[i + 1][j], t - i));
              return [sx * (q[0] + Math.cos(a) * q[3]), q[1] + Math.sin(a) * q[3] * 0.55, F + q[2] + Math.sin(a) * q[3] * 0.8];
            },
            span(0, 2 * Math.PI, n),
            span(0, tusk.length - 1, coarse ? 5 : 10),
            [sx, 0, 0],
            { full: true },
          );
          m.set(...MATT);
          m.bar([sx * 0.49, 0.57, F - 0.06], [sx * 0.535, 0.6, F - 0.14], 0.15, coarse ? 6 : 10);
          // the flank: plates over the doors, riveted, a step of tube under them
          f.plate(sx, -0.8, 0.84, 0.62, 0.78, 0.014, MATT, 0.2);
          m.set(...TUBE);
          f.hoop(
            [
              [sx * 0.78, 0.4, -0.82],
              [sx * 0.94, 0.4, -0.74],
              [sx * 0.94, 0.4, 0.78],
              [sx * 0.78, 0.4, 0.86],
            ],
            0.036,
          );
          // behind the cab: two stacks, as tall as the roof
          m.set(...MATT);
          m.cyl(sx * 0.77, 1.1, 0.78, 0.062, 0.062, 0.3, coarse ? 8 : 14);
          k.chrome();
          m.cyl(sx * 0.77, 1.4, 0.78, 0.046, 0.046, 0.34, coarse ? 8 : 14);
          m.bar([sx * 0.77, 1.73, 0.775], [sx * 0.77, 1.83, 0.86], 0.092, coarse ? 8 : 12);
          m.set(...HOLE);
          m.bar([sx * 0.77, 1.826, 0.857], [sx * 0.77, 1.834, 0.863], 0.07, coarse ? 8 : 12);
          // the deck over the bed: ribs pressed into it, and a rail along each side
          m.set(...STEEL);
          for (const x of [0.16, 0.48]) m.box(sx * x, 1.1, 1.62, 0.14, 0.022, 1.3, 'd');
          m.set(...TUBE);
          f.hoop(
            [
              [sx * 0.7, 1.1, 1.02],
              [sx * 0.7, 1.19, 1.06],
              [sx * 0.7, 1.19, 2.2],
              [sx * 0.7, 1.1, 2.26],
            ],
            0.022,
          );
          // the tail: a tall lamp at each corner behind a guard
          m.set(...DARK);
          k.band(sx, uR(0.68, 0.87, 3), 0.74, 1.03, 0.005);
          k.cell(sx, uR(0.7, 0.85, 2), 0.89, 1.015, RED, 1.4, 11, 0.012);
          k.cell(sx, uR(0.7, 0.85, 2), 0.755, 0.865, AMBER, 2.3, 13, 0.012);
          m.set(...TUBE);
          for (const y of [0.82, 0.95]) k.band(sx, uR(0.68, 0.87, 2), y, y + 0.014, 0.04);
          m.set(...CUT);
          k.band(sx, uR(0, 0.64, 3), 0.985, 0.995, 0.003, { lid: false, caps: false });
          f.hook(sx * 0.4, 0.56, R + 0.12, 1);
          // four lamps on the roof
          for (const x of [0.16, 0.44]) f.lamp(sx * x, 1.79, -0.2, 0.072, { glow: 1.3, core: 3.6, col: [1, 0.8, 0.35] });
        });
        // the snout: a thick oval of plate with two nostrils, through which the radiator breathes
        const N = coarse ? 14 : 28,
          disc = (w, h, z, col, o = 0) => {
            m.set(...col);
            patch(
              m,
              (a, t) => {
                const q = 1 / Math.pow(Math.abs(Math.cos(a)) ** 3 + Math.abs(Math.sin(a)) ** 3, 1 / 3);
                return [o + Math.cos(a) * q * w * t, 0.7 + Math.sin(a) * q * h * t, z];
              },
              span(0, 2 * Math.PI, N),
              [1, 0.02],
              [0, 0, -1],
              { full: true },
            );
          };
        m.set(...STEEL);
        patch(
          m,
          (a, v) => {
            const q = 1 / Math.pow(Math.abs(Math.cos(a)) ** 3 + Math.abs(Math.sin(a)) ** 3, 1 / 3),
              w = lerp(0.37, 0.34, v);
            return [Math.cos(a) * q * w, 0.7 + Math.sin(a) * q * (w - 0.18), lerp(F + 0.0, F - 0.23, v)];
          },
          span(0, 2 * Math.PI, N),
          [0, 1],
          [1, 0, 0],
          { full: true },
        );
        disc(0.34, 0.16, F - 0.23, STEEL);
        for (const s of [-1, 1]) disc(0.085, 0.085, F - 0.233, HOLE, s * 0.14);
        if (!coarse) {
          m.set(...BOLT);
          for (const a of span(0, 2 * Math.PI, 12).slice(1))
            m.box(Math.cos(a) * 0.3, 0.69 + Math.sin(a) * 0.13, F - 0.235, 0.02, 0.02, 0.01, '');
        }
        f.skid(0.6, 0.46, F - 0.06, 0.3, F + 0.4);
        // a hoop behind the cab, and a spare wheel lying on the deck
        m.set(...TUBE);
        f.hoop(
          [
            [-0.72, 1.1, 0.94],
            [-0.68, 1.68, 0.84],
            [0.68, 1.68, 0.84],
            [0.72, 1.1, 0.94],
          ],
          0.036,
        );
        m.bar([-0.7, 1.42, 0.885], [0.7, 1.42, 0.885], 0.05, 8);
        m.set('#121116', 0, 0.22);
        m.move(0, 1.125, 1.72, 0, 0, Math.PI / 2);
        lathe(
          m,
          [
            [0.2, 0],
            [0.37, 0.01],
            [0.395, 0.05],
            [0.395, 0.16],
            [0.37, 0.2],
            [0.22, 0.2],
          ],
          coarse ? 14 : 26,
        );
        m.set(...PALE);
        lathe(
          m,
          [
            [0.22, 0.19],
            [0.16, 0.15],
            [0, 0.15],
          ],
          coarse ? 12 : 22,
        );
        m.pop();
        m.set(...HOOK);
        m.box(0, 1.322, 1.72, 0.05, 0.008, 0.86, '');
        // the bar the roof lamps stand on
        m.set(...MATT);
        m.box(0, 1.705, -0.19, 1.16, 0.022, 0.06, '');
        k.plate(0.7, 0.03);
        k.plateF(0.36, F - 0.12);
      },
      wheels: { hog: { sp: [[0.2, 0.2, 0.23], 0, 0.6, 14], lip: BRIGHT } },
      wheel: steelWheel(kit, { holes: 8, r: 0.028, ring: [[0.95, 0.6, 0.03], 0.1, 0.5, 0] }),
    };
  },
  /** The cabin from the seat */
  cabin: t =>
    cabin(t, {
      skin2: '#241f1c',
      belt: '#7a1c14',
      dials: [
        [-0.055, 0.03, 0.045, [1, 0.55, 0.12], 2.1],
        [0.055, 0.03, 0.045, [0.85, 0.06, 0.05], 0.8],
      ],
      lever: [0.05, 0.34],
      knob: '#d8c8a0',
      wheel: { R: 0.198, r: 0.021, spokes: [30, 150, 270], mark: null },
      // a charm against accidents (交通安全), hung where the mirror would be in a car that looks behind it
      extra({ m, st }) {
        st('#b01818', 0.2, 0.3);
        m.box(-0.2, 1.0, -0.3, 0.05, 0.08, 0.006, '');
        st([0.62, 0.42, 0.14], 0.3, 0.6);
        m.box(-0.2, 1.02, -0.296, 0.024, 0.045, 0.003, '');
        st('#d9d8dc', 0.1, 0.2);
        m.bar([-0.2, 1.08, -0.3], [-0.2, 1.2, -0.28], 0.004, 4);
      },
      charm({ m, st }) {
        // a chain on the floor
        st('#6a6a72', 0.05, 0.8);
        for (let i = 0; i < 7; i++) m.box(-0.5 + i * 0.045, 0.43, 0.25 + Math.sin(i * 1.4) * 0.04, 0.05, 0.016, 0.026, '');
      },
    }),
};
