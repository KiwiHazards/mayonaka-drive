// The cabins of the three cars on the second-hand lot (js/lot.js), made with the tools of js/interiors.js, which hands them over.
// Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward.
import { span, pad as rounded } from './cars.js';
import { S_BACK } from './lotcars.js';

const RAD = Math.PI / 180;
/** t: the helpers of js/interiors.js */
export const lotCabins = t => {
  const { BASE, BLACK, BRIGHT, CHROME, CX, GOLD, STACK } = t;
  return {
    // a van's face from inside: painted steel, a rubber mat, a bench that wipes clean
    hakobi: {
      trim: { VELOUR: '#39443f', VELOUR2: '#93a08a', DASH: '#8d9c8c', DASH2: '#728277' },
      hood: {
        shape: t.folded([
          [-0.212, BASE],
          [-0.204, 0.972],
          [0.204, 0.998],
          [0.212, BASE],
        ]),
        thick: 0.014,
        cup: [0.035, 0.035, 0.04],
      },
      radio: { ...STACK, rect: [-0.085, 0.253, 0.085, 0.297], z: 0.012 },
      front(k) {
        const { m, st, V } = k,
          cream = '#e6dcc2',
          red = [0.62, 0.035, 0.06];
        // no console: a rubber mat over the hump, a long lever straight out of the floor
        st('#1a1a1c', 0, 0.2);
        t.pad(m, 0, 0.3, 0.1, 0.34, 0.1, 1.1, 0.03);
        st('#0e0d10');
        t.turned(m, 0, 0.36, 0.1, [
          [0.05, 0],
          [0, 0.03],
        ]);
        t.lever(k, 0, 0.38, 0.04, 0.32, 0.01, CHROME, [cream, 0.12, 0.6], 0.024);
        t.handbrake(k, -0.09, 0.42, '#2a2a2e');
        const f = t.dashTop(k, {
          prof: [null, [0, 0.9], [-0.5, 0.902], [-0.4, 0.9], [-0.362, 0.896], [-0.35, 0.882], [-0.348, 0.862]],
          colour: V.DASH,
          gloss: 0.5,
          facet: true,
        });
        st(cream, 0.14, 0.4);
        t.edge(k, f, -0.71, -0.2, 5, 0.008, [0, 0, 0.004], 3, 6);
        t.edge(k, f, 0.62, 0.71, 5, 0.008, [0, 0, 0.004], 1, 6);
        t.face(k, f, V.DASH, V.DASH2);
        // the tray that holds a working day: slips on a clip, a pencil, a tin of tea
        st('#101210');
        m.box(-0.45, 0.745, -0.334, 0.48, 0.1, 0.006, '');
        st(V.DASH2, 0.1, 0.4);
        m.box(-0.45, 0.735, -0.3, 0.5, 0.012, 0.09, '');
        m.box(-0.45, 0.747, -0.258, 0.5, 0.022, 0.008, '');
        m.move(-0.56, 0.752, -0.3, 0.12);
        st('#7a4a24', 0.1);
        m.box(0, 0, 0, 0.13, 0.005, 0.07, '');
        st('#e8e2d2', 0.2);
        m.box(0, 0.006, 0.004, 0.115, 0.004, 0.06, '');
        st('#3a5a9a', 0.2);
        for (let i = 0; i < 3; i++) m.box(-0.01, 0.0102, -0.008 + i * 0.013, 0.08, 0.001, 0.003, '');
        st(BRIGHT, 0.1, 0.9);
        m.box(0, 0.007, -0.03, 0.04, 0.008, 0.012, '');
        m.pop();
        st('#2f7d4a', 0.18, 0.7);
        m.cyl(-0.31, 0.747, -0.29, 0.022, 0.022, 0.075, 12);
        st('#e8d9a0', 0.25, 0.6);
        m.cyl(-0.31, 0.768, -0.29, 0.0225, 0.0225, 0.022, 12);
        t.column(k, '#2a2c2c');
        t.binnacle(k, this.hood, { skin: V.DASH, lip: [cream, 0.16, 0.4], glow: [0.5, 0.9, 0.5] });
        // one box under the dash: a wireless, two heater levers, an ashtray
        t.stackAt(k, STACK, () => {
          st('#1c1e1e', 0.05, 0.4);
          m.box(0, 0.1, -0.06, 0.226, 0.215, 0.12, '');
          t.glass(k, this.radio.rect, [CHROME, 0.18, 0.9], 0.004);
          for (const s of [-1, 1]) t.knob(k, s * 0.072, 0.222, 0.004, 0.017, cream, 0.3);
          st('#0b080b');
          for (const y of [0.186, 0.166]) m.box(0, y, 0.006, 0.17, 0.006, 0.005, '');
          st(red, 0.5, 0.6);
          m.box(-0.045, 0.18, 0.012, 0.018, 0.016, 0.014, '');
          st([0.1, 0.25, 0.7], 0.5, 0.6);
          m.box(0.03, 0.16, 0.012, 0.018, 0.016, 0.014, '');
          st(CHROME, 0.1, 0.9);
          m.box(0, 0.112, 0.004, 0.12, 0.036, 0.008, '');
        });
        t.vent(k, 0.665, 0.79, 0.06, 0.04, 3, -0.3, '#cfc6ae', cream);
      },
      odds(k) {
        const { m, st, S, dy, dz, kx } = k,
          P = (a, h) => {
            const p = S.rear(a, h);
            return [p[0] / kx, p[1] - dy, p[2] - dz - 0.02];
          };
        t.demist(k, 3);
        // the back wall, close behind the seat: vinyl below, painted steel round the little window
        st('#39443f', 0.12);
        m.quad([-0.7, 0.05, 0.765], [0.7, 0.05, 0.765], P(0.99, 0), P(-0.99, 0));
        st('#a9a68f', 0.16, 0.2);
        for (const [a0, a1, h0, h1] of [
          [-1, 1, 0, 0.35],
          [-1, -0.59, 0.35, 1],
          [0.59, 1, 0.35, 1],
        ])
          m.quad(P(a0, h0), P(a1, h0), P(a1, h1), P(a0, h1));
        // a charm for safe roads, from Namiyoke in the market
        st('#c8303c', 0.3);
        m.box(0.05, 1.085, -0.215, 0.03, 0.045, 0.006, '');
        st('#f0d070', 0.4);
        m.box(0.05, 1.095, -0.2115, 0.012, 0.026, 0.002, '');
        m.bar([0.05, 1.13, -0.215], [0.012, 1.235, -0.215], 0.002, 4);
      },
      seat(k, x) {
        const { m, st, V } = k,
          s = Math.sign(x);
        // one bench in two halves, piped, upright, no headrest to speak of
        st('#232826');
        m.box(x, 0.3, 0.44, 0.6, 0.12, 0.5, '');
        st(V.VELOUR);
        t.pad(m, x - s * 0.02, 0.475, 0.43, 0.63, 0.13, 0.54, 0.045);
        m.move(x - s * 0.02, 0.5, 0.685, 0, 0.07);
        st(V.VELOUR);
        t.pad(m, 0, 0.3, 0, 0.63, 0.56, 0.11, 0.045);
        for (let i = 0; i < 5; i++) {
          st(V.VELOUR2, 0.12);
          t.pad(m, -0.2 + i * 0.1, 0.29, -0.052, 0.088, 0.42, 0.024, 0.01);
        }
        st('#e6dcc2', 0.14, 0.4);
        m.bar([-0.28, 0.555, -0.045], [0.28, 0.555, -0.045], 0.008, 5);
        // a towel over the driver's half
        if (s > 0) {
          st('#e4ded2', 0.12);
          rounded(m, 0, 0.5, -0.004, 0.34, 0.17, 0.136, 0.05, 2);
          st('#3a62a8', 0.16);
          m.box(0, 0.445, -0.0745, 0.33, 0.014, 0.003, '');
        }
        m.pop();
      },
      door(k, sx) {
        const { m, st, V } = k;
        t.lockKnob(k, sx, '#e6dcc2');
        st(V.DASH, 0.1, 0.5);
        t.onDoor(m, sx, 0.62, 0.17, -0.3, 0.42);
        // window winder and a strap
        st(CHROME, 0.14, 0.9);
        m.bar([sx * 0.632, 0.72, 0.02], [sx * 0.622, 0.66, -0.05], 0.011, 6);
        st('#e6dcc2', 0.12, 0.5);
        m.bar([sx * 0.622, 0.66, -0.05], [sx * 0.59, 0.66, -0.05], 0.017, 7);
        st('#17181a', 0.04);
        t.pad(m, sx * 0.635, 0.79, 0.16, 0.035, 0.03, 0.3, 0.012);
      },
      wheel: {
        R: 0.192,
        r: 0.0095,
        make(m, R, r) {
          t.rim(m, R, r, () => ['#1c1f1e', 0.04, 0.6]);
          m.set('#1c1f1e', 0.05, 0.5);
          for (const a of [-14, 194]) t.spoke(m, [0, -0.006], t.polar(a * RAD, R), 0.03, 0.016, -0.02);
          m.set(CHROME, 0.14, 0.95);
          m.tube(
            span(200 * RAD, 340 * RAD, 14).map(a => [Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66, 0.004]),
            0.0045,
            6,
          );
          t.boss(m, 0.04, ['#e6dcc2', 0.16, 0.5], 0.004);
          m.set([0.62, 0.035, 0.06], 0.5, 0.6);
          t.turned(m, 0, -0.006, 0.013, [
            [0.016, 0],
            [0, 0.004],
          ]);
        },
      },
    },

    // for the long way in the dark: grey cloth, a second set of dials for hills, skis in the back
    shirakaba: {
      hood: {
        shape: t.folded([
          [-0.232, BASE],
          [-0.226, 0.975],
          [-0.19, 0.996],
          [0.19, 0.996],
          [0.226, 0.975],
          [0.232, BASE],
        ]),
        thick: 0.02,
      },
      radio: { ...STACK, rect: [-0.084, 0.243, 0.084, 0.286], z: 0.012 },
      front(k) {
        const { m, st, V } = k,
          ice = [0.45, 0.8, 1],
          orange = [1, 0.34, 0.05];
        t.console_(k, 0.2, 0.17, V.DASH);
        t.lever(k, 0, 0.56, 0.02, 0.12, 0.004, '#17181c', ['#22252c', 0.06, 0.5], 0.026);
        // the short lever for the other two wheels
        t.lever(k, 0.05, 0.56, 0.13, 0.05, 0.004, CHROME, [orange, 0.35, 0.6], 0.014);
        t.handbrake(k, 0, 0.56, V.DASH2);
        const f = t.dashTop(k, {
          prof: [null, [0, 0.912], [-0.5, 0.914], [-0.4, 0.91], [-0.336, 0.9], [-0.316, 0.878], [-0.312, 0.852]],
          colour: V.DASH,
          facet: true,
        });
        t.face(k, f, V.DASH2, V.DASH);
        // cloth panel and a grab handle in front of the passenger
        st(V.VELOUR2, 0.1);
        t.pad(m, -0.45, 0.76, -0.325, 0.48, 0.085, 0.03, 0.012);
        st('#14161b', 0.05, 0.3);
        m.bar([-0.6, 0.83, -0.29], [-0.3, 0.83, -0.29], 0.022, 8);
        for (const x of [-0.6, -0.3]) m.bar([x, 0.83, -0.29], [x, 0.82, -0.34], 0.018, 6);
        t.column(k, V.DASH);
        t.binnacle(k, this.hood, { skin: V.DASH, lip: [V.DASH2, 0.12, 0.2], trim: [orange, 0.5, 0.5], glow: [1, 0.4, 0.1] });
        // height and tilt, in a box of their own on the dash
        m.move(-0.06, 0.898, -0.43, 0.22);
        st('#1c2029', 0.04, 0.2);
        t.pad(m, 0, 0.035, -0.02, 0.2, 0.08, 0.09, 0.016);
        m.pop();
        for (const [x, c] of [
          [-0.1, ice],
          [-0.012, orange],
        ]) {
          st(CHROME, 0.12, 0.9);
          t.turned(m, x, 0.934, -0.395 + (x + 0.06) * -0.22, [
            [0.036, 0],
            [0.034, 0.008],
            [0.03, 0.006],
          ]);
          st('#07080a', 0.1);
          t.turned(m, x, 0.934, -0.393 + (x + 0.06) * -0.22, [
            [0.031, 0.002],
            [0, 0.003],
          ]);
          st(c, 1.4);
          const z = -0.388 + (x + 0.06) * -0.22;
          m.bar([x, 0.934, z], [x + 0.014, 0.954, z], 0.003, 4);
          for (let i = 0; i < 5; i++) {
            const a = (200 - i * 55) * RAD;
            m.box(x + Math.cos(a) * 0.025, 0.933 + Math.sin(a) * 0.025, z, 0.003, 0.003, 0.002, '');
          }
        }
        t.vent(k, 0.66, 0.79, 0.075, 0.05, 4, -0.32, '#8f9bb0', '#6c778c');
        t.stackAt(k, STACK, () => {
          st(V.DASH2, 0.08);
          t.pad(m, 0, 0.15, -0.05, 0.35, 0.33, 0.11, 0.02);
          t.glass(k, this.radio.rect, [CHROME, 0.14, 0.9], 0.004);
          t.keys(k, -0.09, 0.09, 0.212, 0.008, 0.018, ['#20242c', '#20242c', '#20242c', '#20242c', '#20242c'], ice);
          t.keys(k, -0.09, 0.03, 0.182, 0.008, 0.02, ['#20242c', '#20242c', '#20242c'], orange);
          t.knob(k, 0.066, 0.186, 0.006, 0.016, orange, 0.5);
          for (const s of [-1, 1]) t.knob(k, s * 0.132, 0.262, 0.004, 0.018, BRIGHT, 0.2);
          t.vent_(k, 0, 0.085, 0.24, 0.05);
        });
        // a lift pass on its string
        st('#e8e2d2', 0.25, 0.4);
        m.move(-0.33, 0.914, -0.44, 0.35);
        m.box(0, 0, 0, 0.055, 0.003, 0.085, '');
        st([0.1, 0.35, 0.75], 0.4);
        m.box(0, 0.0032, -0.025, 0.055, 0.001, 0.02, '');
        st('#c8303c', 0.2);
        m.box(0, 0.0032, 0.02, 0.035, 0.001, 0.006, '');
        m.pop();
      },
      odds(k) {
        const { m, st, dy, dz, kx, S } = k;
        t.demist(k, 4);
        // behind the bench: the cover runs on to the tailgate, with two pairs of skis on it
        const y = 0.915,
          z1 = S_BACK - dz;
        st('#23262e', 0.12);
        m.quad([-0.8, y, z1], [0.8, y, z1], [0.66, y, 1.43], [-0.66, y, 1.43]);
        for (const [x, c, d] of [
          [-0.3, [0.75, 0.05, 0.08], '#e8e2d2'],
          [-0.19, [0.75, 0.05, 0.08], '#e8e2d2'],
          [0.12, [0.04, 0.3, 0.55], '#e8b23a'],
          [0.23, [0.04, 0.3, 0.55], '#e8b23a'],
        ]) {
          m.move(x / kx, y + 0.006 - dy * 0, 1.32, 0.05);
          st(c, 0.2, 0.7);
          m.box(0, 0, 0, 0.075, 0.014, 1.36, '');
          st(d, 0.2, 0.6);
          m.box(0, 0.0145, -0.1, 0.03, 0.002, 1.0, '');
          st('#101114', 0.05, 0.5);
          t.pad(m, 0, 0.03, 0.14, 0.055, 0.035, 0.22, 0.01);
          m.pop();
        }
      },
      seat(k, x) {
        const { V } = k;
        t.seatOf(k, x, {
          main: V.VELOUR,
          mid: V.VELOUR2,
          bolster: [0.08, 0.15],
          // a ski jumper: bands of little diamonds and trees
          mark(m, st) {
            for (const [y, c] of [
              [0.06, '#c8303c'],
              [0.2, '#e8e2d2'],
              [0.34, '#c8303c'],
            ]) {
              st('#2c3442', 0.12);
              m.box(0, y, -0.051, 0.29, 0.09, 0.008, '');
              st(c, 0.18);
              for (let i = 0; i < 5; i++) {
                const a = -0.112 + i * 0.056;
                m.box(a, y + 0.034, -0.0565, 0.034, 0.02, 0.004, '');
                m.box(a, y + 0.018, -0.0565, 0.016, 0.052, 0.004, '');
              }
              m.box(0, y + 0.002, -0.0565, 0.28, 0.006, 0.004, '');
              m.box(0, y + 0.08, -0.0565, 0.28, 0.006, 0.004, '');
            }
          },
        });
      },
      door(k, sx) {
        const { m, st, V } = k;
        t.lockKnob(k, sx);
        t.armrest(k, sx, '#1c2029', 0.6);
        st(V.VELOUR2, 0.1);
        t.onDoor(m, sx, 0.79, 0.045, -0.3, 0.55);
        t.speaker(k, sx, 0.54, -0.1, 0.075, [CHROME, 0.1, 0.9]);
      },
      wheel: {
        R: 0.186,
        r: 0.0135,
        make(m, R, r) {
          t.rim(m, R, r, () => ['#1a1c22', 0.04, 0.35]);
          m.set('#2b303b', 0.06, 0.25);
          for (const a of [12, 168, 236, 304]) t.spoke(m, [0, -0.012], t.polar(a * RAD, R), 0.05, 0.028);
          m.set('#22262f', 0.06, 0.25);
          t.pad(m, 0, -0.014, -0.004, 0.15, 0.085, 0.036, 0.016);
          m.set([1, 0.34, 0.05], 0.7, 0.4);
          m.box(0, 0.016, 0.0145, 0.11, 0.004, 0.002, '');
          // a snow crystal in the middle
          m.set('#dfe6f0', 0.35, 0.6);
          for (const a of [0, 60, 120]) {
            const [x, y] = t.polar(a * RAD, 0.016);
            m.bar([-x, -0.018 - y, 0.0155], [x, -0.018 + y, 0.0155], 0.0032, 4);
          }
        },
      },
    },

    // the future as it was in 1982: a slab, two pods of switches at the finger tips, one spoke
    shinkiro: {
      hood: {
        shape: t.folded([
          [-0.23, BASE],
          [-0.206, 0.999],
          [0.206, 0.999],
          [0.23, BASE],
        ]),
        thick: 0.015,
        cup: [0.015, 0.015, 0.02],
      },
      radio: { at: [-0.01, 0.615, -0.32], ry: 0.18, rx: -0.16, rect: [-0.085, 0.246, 0.085, 0.29], z: 0.012 },
      front(k) {
        const { m, st, V } = k,
          red = [1, 0.08, 0.04],
          sand = '#c8b48c';
        t.console_(k, 0.26, 0.2, V.DASH);
        // gate for the lever, cut in metal
        st(BRIGHT, 0.12, 0.95);
        m.box(0, 0.589, 0.04, 0.1, 0.005, 0.13, '');
        st('#050406');
        for (const x of [-0.028, 0, 0.028]) m.box(x, 0.5945, 0.04, 0.009, 0.001, 0.1, '');
        m.box(0, 0.5945, 0.04, 0.064, 0.001, 0.009, '');
        t.lever(k, 0, 0.59, 0.03, 0.1, 0.006, BRIGHT, ['#0c0b0e', 0.02, 0.9], 0.022);
        const f = t.dashTop(k, {
          prof: [null, [0, 0.905], [-0.5, 0.905], [-0.42, 0.895], [-0.33, 0.868], [-0.318, 0.852], [-0.316, 0.83]],
          colour: V.DASH,
          facet: true,
        });
        st(red, 0.7, 0.4);
        t.edge(k, f, -0.71, -0.2, 4.6, 0.0028, [0, 0.002, 0.004], 4, 4);
        t.edge(k, f, 0.62, 0.71, 4.6, 0.0028, [0, 0.002, 0.004], 1, 4);
        t.face(k, f, V.DASH2, V.DASH);
        // the passenger looks at a step of sand cloth and the car's name in steel
        st(sand, 0.1);
        m.quad([-0.7, 0.67, -0.322], [-0.2, 0.67, -0.322], [-0.2, 0.8, -0.332], [-0.7, 0.8, -0.332]);
        st(BRIGHT, 0.2, 0.95);
        m.box(-0.45, 0.806, -0.322, 0.5, 0.006, 0.01, '');
        t.column(k, V.DASH);
        t.binnacle(k, this.hood, { skin: '#26232a', lip: ['#38343c', 0.08, 0.3], trim: [red, 0.6, 0.4], glow: [1, 0.12, 0.06] });
        // the pods: rows of rocker switches standing out from the hood
        for (const s of [-1, 1]) {
          m.move(CX + s * 0.262, 0.85, -0.235, -s * 0.5, -0.1);
          st('#26232a', 0.05, 0.3);
          t.pad(m, 0, 0.03, -0.03, 0.062, 0.12, 0.09, 0.008);
          for (let i = 0; i < 4; i++) {
            st('#0b0a0d', 0, 0.5);
            m.box(0, -0.018 + i * 0.026, 0.0155, 0.046, 0.021, 0.006, '');
            st(i === 2 && s < 0 ? [0.3, 1, 0.4] : i === 3 ? sand : red, i === 3 ? 0.5 : 1.2);
            m.box(-0.012, -0.011 + i * 0.026, 0.019, 0.012, 0.006, 0.002, '');
          }
          m.pop();
        }
        t.vent(k, 0.665, 0.775, 0.07, 0.05, 6, -0.32, '#5a5247', '#8a7c60', true);
        t.stackAt(k, this.radio, () => {
          st('#2a272e', 0.06, 0.2);
          m.box(0, -0.02, -0.05, 0.33, 0.33, 0.11, '');
          t.glass(k, this.radio.rect, [red, 0.4, 0.5], 0.003);
          // a graphic equaliser, every one of its bars lit
          st('#060507', 0, 0.7);
          m.box(0, 0.172, 0.006, 0.2, 0.058, 0.004, '');
          for (let i = 0; i < 9; i++)
            for (let j = 0; j < [3, 5, 4, 2, 4, 5, 3, 2, 1][i]; j++) {
              st(j > 3 ? red : [1, 0.62, 0.2], 1.3);
              m.box(-0.08 + i * 0.02, 0.178 + j * 0.0095, 0.0105, 0.014, 0.005, 0.001, '');
            }
          for (const s of [-1, 1]) t.knob(k, s * 0.128, 0.268, 0.006, 0.017, sand, 0.3);
          t.vent_(k, 0, 0.07, 0.25, 0.05);
        });
        // sunglasses, folded, for reasons of style only
        m.move(-0.4, 0.888, -0.44, 0.3);
        st('#0a090c', 0.02, 0.95);
        for (const s of [-1, 1]) t.pad(m, s * 0.034, 0.014, 0, 0.056, 0.026, 0.008, 0.004);
        st(GOLD, 0.2, 0.9);
        m.bar([-0.062, 0.022, 0], [0.062, 0.022, 0], 0.004, 5);
        m.bar([-0.062, 0.02, 0], [-0.03, 0.004, -0.05], 0.003, 4);
        m.bar([0.062, 0.02, 0], [0.03, 0.004, -0.054], 0.003, 4);
        m.pop();
      },
      odds(k) {
        t.demist(k, 2);
        t.cassette(k, -0.6, 0.884, -0.45, 0.4, '#1c1a20', '#d8405a');
      },
      seat(k, x) {
        const { V } = k;
        t.seatOf(k, x, {
          main: V.VELOUR,
          mid: V.VELOUR2,
          bolster: [0.085, 0.17],
          head: 'tall',
          w: 0.48,
          // sand cloth cut into blocks, one of them red
          mark(m, st) {
            for (let i = 0; i < 5; i++) {
              st(i === 4 ? '#b02c30' : i % 2 ? '#a08e6a' : V.VELOUR2, 0.14);
              t.pad(m, 0, 0.075 + i * 0.094, -0.048, 0.27, 0.082, 0.022, 0.008);
            }
          },
        });
      },
      door(k, sx) {
        const { m, st, V } = k;
        t.lockKnob(k, sx);
        st(V.VELOUR2, 0.08);
        t.onDoor(m, sx, 0.66, 0.1, -0.3, 0.55);
        st([1, 0.08, 0.04], 0.9);
        m.box(sx * 0.641, 0.775, 0.12, 0.003, 0.004, 0.8, '');
        t.armrest(k, sx, '#1a181d', 0.44, 0.735, 0.04);
      },
      wheel: {
        R: 0.184,
        r: 0.0145,
        make(m, R, r) {
          t.rim(m, R, r, () => ['#141217', 0.03, 0.35]);
          t.band(m, R, r, 86 * RAD, 94 * RAD, [[1, 0.08, 0.04], 0.6, 0.5]);
          // one broad spoke straight down, and a pad like a letterbox
          m.set('#221f26', 0.05, 0.3);
          t.spoke(m, [0, 0.01], [0, -R], 0.11, 0.07);
          for (const s of [-1, 1]) t.spoke(m, [s * 0.04, 0.0], [s * R * 0.985, 0.012], 0.02, 0.014);
          t.pad(m, 0, 0.004, -0.002, 0.17, 0.05, 0.034, 0.01);
          m.set(BRIGHT, 0.2, 0.95);
          m.box(0, 0.001, 0.0155, 0.07, 0.006, 0.002, '');
          m.set(BLACK, 0, 0.5);
          t.holes(m, [0, 0], [0, -R], [0.5, 0.66], 0.013, 0.002);
        },
      },
    },
  };
};
