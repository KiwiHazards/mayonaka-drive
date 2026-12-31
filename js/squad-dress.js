// What a police car wears when you stand next to it: finer wheels, doors that shut, wipers, rubber round the glass, ribs in the lamps of the bar, a gold star, a number
// on the roof. The cars of a chase go without (js/squad.js): only the one you drive on night patrol and those in the police garage (js/depot.js) are dressed.
import { THREE, Mesher, Atlas, lin, clamp } from './kit.js';
import { carMaterial, patch, both, ribbon, lathe, panel, pad, span, norm, cross, LAMP } from './cars.js';
import { wheelShape } from './fleet.js';

const PI = Math.PI,
  CHROME = [[0.42, 0.43, 0.47], 0, 0.95, 14],
  DARK = ['#07070a', 0, 0.35],
  RUBBER = ['#100f14', 0, 0.3],
  BLACK = [lin('#101116'), 0, 0.85],
  GOLD = [[0.78, 0.52, 0.16], 0.05, 0.95, 14],
  RED = [1, 0.035, 0.03],
  AMBER = [1, 0.34, 0.02];

/**
 * By name of the model. wheel: style of js/fleet.js, radius, width. track: [x, z front, z rear]. cuts: shut lines of the doors from front to back.
 * bar: the light bar's [y, z, width, height, depth] as in js/squad.js. plate: [y front, z front, y rear, z rear]. word: the doors' lettering [z, z, y, y].
 */
const FINE = {
  Patrol: {
    wheel: ['dish', 0.315, 0.185],
    track: [0.75, -1.43, 1.33],
    cuts: [-0.72, 0.3, 1.02],
    bar: [1.445, 0.16, 1.16, 0.115, 0.24],
    word: [-0.64, 0.22, 0.262, 0.608],
    number: '107',
    roof: [0.62, 0.95],
    star: 0.63,
    trim: 0.664,
    spot: true,
    pipes: [[-0.45, 0.235, 2.36]],
    flaps: true,
    aerial: [[-0.42, 1.36, 0.8]],
  },
  Interceptor: {
    wheel: ['seven', 0.315, 0.225],
    track: [0.765, -1.32, 1.22],
    cuts: [-0.64, 0.56],
    bar: [1.25, 0.2, 1.04, 0.075, 0.2],
    word: [-0.54, 0.24, 0.232, 0.548],
    number: '21',
    roof: [0.56, 0.95],
    star: 0.505,
    trim: 0.562,
    vents: [-1.55, 0.36],
    pipes: [
      [-0.56, 0.185, 2.2],
      [-0.45, 0.185, 2.2],
    ],
    lip: true,
  },
  'Pursuit Special': {
    wheel: ['turbine', 0.325, 0.255],
    track: [0.795, -1.36, 1.24],
    cuts: [-0.78, 0.42],
    word: [-0.52, 0.22, 0.212, 0.498],
    number: '01',
    star: 0,
    trim: 0.522,
    pipes: [
      [-0.32, 0.215, 2.2],
      [-0.2, 0.215, 2.2],
      [0.2, 0.215, 2.2],
      [0.32, 0.215, 2.2],
    ],
  },
  Unmarked: {
    wheel: ['dial', 0.315, 0.2],
    track: [0.76, -1.43, 1.33],
    cuts: [-0.72, 0.3, 1.02],
    pipes: [
      [-0.5, 0.235, 2.38],
      [-0.4, 0.235, 2.38],
    ],
  },
  'Heavy unit': {
    wheel: ['eight', 0.42, 0.27],
    track: [0.8, -1.4, 1.42],
    cuts: [-0.72, 0.28, 1.12],
    bar: [1.915, 0.02, 1.3, 0.13, 0.26],
    word: [-0.62, 0.52, 0.492, 0.848],
    number: '9',
    roof: [0.42, 0.8],
    star: 0.9,
    flares: true,
    flaps: true,
    pipes: [[0.62, 0.3, 2.44]],
  },
};

let atlas = null,
  mat = null;
const art = {};
/** The lettering, drawn far finer than the cars on the road have it */
const picture = (key, w, h, fn) => (art[key] ||= (atlas ||= new Atlas(1024)).draw(w, h, fn));
const doorArt = no =>
  picture('door' + no, 420, 170, (g, w, h) => {
    g.fillStyle = '#101116';
    g.fillRect(0, 0, w, h);
    Atlas.text(g, '警察', 34, 8, '#f4f1e6', 112);
    g.fillStyle = '#c9a24a';
    g.fillRect(36, 128, 224, 3);
    Atlas.text(g, 'KEISATSU', 38, 136, '#d9d6cc', 24);
    Atlas.text(g, 'No.', 292, 40, '#c9a24a', 24);
    Atlas.text(g, no, 290, 66, '#f4f1e6', no.length > 2 ? 60 : 78);
  });
const roofArt = no =>
  picture('roof' + no, 170, 120, (g, w, h) => {
    g.fillStyle = '#e6e4dc';
    g.fillRect(0, 0, w, h);
    const s = 108,
      n = Atlas.measure(no, s);
    Atlas.text(g, no, (w - n) / 2, 8, '#15161c', s);
  });

/** A gold star with five raised points, flat side on the plane of n; up: which way its first point looks */
function star(m, c, n, up, r) {
  n = norm(n);
  const side = norm(cross(up, n)),
    top = cross(n, side),
    at = (a, q, h) => [0, 1, 2].map(i => c[i] + (side[i] * Math.sin(a) + top[i] * Math.cos(a)) * q + n[i] * h);
  m.set(...GOLD);
  const tip = at(0, 0, r * 0.34);
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5,
      b = ((i + 1) * PI) / 5,
      p = at(a, i % 2 ? r * 0.42 : r, 0.003),
      q = at(b, i % 2 ? r : r * 0.42, 0.003);
    m.tri(tip, q, p);
    m.tri(tip, p, q); // whichever way the plane is turned
  }
}

function build(name, number) {
  const F = { ...FINE[name], number },
    S = F.shell,
    m = new Mesher(),
    belt = z => S.Y(z) - S.lip - 0.004,
    foot = z => {
      let y = S.sill + 0.075;
      for (const q of S.axles) {
        const d = Math.abs(z - q),
          r = S.arch + 0.05;
        if (d < r) y = Math.max(y, S.hub + Math.sqrt(r * r - d * d));
      }
      return Math.min(y, belt(z) - 0.03);
    };
  // ---------- doors: one line round each, with the light catching its edge ----------
  both(sx => {
    for (let i = 0; i + 1 < F.cuts.length; i++) {
      const a = F.cuts[i],
        b = F.cuts[i + 1],
        up = z => span(foot(z), belt(z), 9).map(y => [z, y]);
      m.set('#050408');
      S.line(m, sx, up(a), 0.013, 0.0062);
      S.line(m, sx, up(b), 0.013, 0.0062);
      S.line(
        m,
        sx,
        span(a, b, 14).map(z => [z, foot(z)]),
        0.012,
        0.0062,
      );
      // the hinge side turns into the door: a hair of light
      m.set([0.3, 0.31, 0.36], 0, 0.9, 14);
      S.line(
        m,
        sx,
        up(a + 0.012).map(([z, y]) => [z, clamp(y, foot(z) + 0.012, belt(z))]),
        0.004,
        0.0066,
      );
      // lock under the handle
      m.set(...CHROME);
      const z = b - 0.09,
        y = S.Y(z) - 0.19,
        p = S.skin(S.uz(z), y, 0.004);
      m.move(sx * p[0], p[1], p[2], 0, 0, (sx * PI) / 2)
        .cyl(0, -0.004, 0, 0.012, 0.012, 0.01, 10)
        .pop();
    }
    // a bright strip where black meets white
    if (F.trim) {
      m.set(...CHROME);
      const a = S.axles[0] + S.arch + 0.02,
        b = S.axles[1] - S.arch - 0.02;
      if (F.trim > S.hub + S.arch)
        S.band(m, sx, span(S.uz(S.ZF + 0.35), S.uz(S.ZR - 0.3), 16), F.trim - 0.006, F.trim + 0.006, 0.007, { lid: false });
      else S.band(m, sx, span(S.uz(a), S.uz(b), 8), F.trim - 0.006, F.trim + 0.006, 0.007, { lid: false });
    }
    // the flap over the filler
    if (sx < 0) {
      const z = S.axles[1] + 0.06,
        y = Math.min(belt(z) - 0.03, S.hub + S.arch + 0.16);
      m.set('#050408');
      S.line(
        m,
        sx,
        [
          [z - 0.075, y - 0.07],
          [z + 0.075, y - 0.07],
          [z + 0.075, y + 0.06],
          [z - 0.075, y + 0.06],
          [z - 0.075, y - 0.07],
        ],
        0.007,
        0.006,
      );
    }
  });
  // ---------- glass: rubber round it, wipers, the wires in the rear window ----------
  const edge = (f, ref, a, h0, h1, w) => {
    const P = [],
      N = [],
      e = 0.01,
      put = (x, h) => {
        P.push(f(x, h));
        const u = f(x + e, h).map((v, i) => v - f(x - e, h)[i]),
          v = f(x, h + e).map((q, i) => q - f(x, h - e)[i]);
        let n = norm(cross(u, v));
        if (n[2] * ref < 0) n = n.map(q => -q);
        N.push(n);
      };
    for (const x of span(-a, a, 12)) put(x, h0);
    for (const h of span(h0, h1, 6).slice(1)) put(a, h);
    for (const x of span(a, -a, 12).slice(1)) put(x, h1);
    for (const h of span(h1, h0, 6).slice(1)) put(-a, h);
    ribbon(m, P, N, w, 0.007);
    return N[0];
  };
  const screen = (a, h) => S.screen(a, h),
    rear = (a, h) => S.rear(a, h);
  m.set(...RUBBER);
  const nf = edge(screen, -1, 0.965, 0.035, 0.955, 0.024);
  edge(rear, 1, 0.955, 0.04, 0.95, 0.022);
  const on = (p, n, k) => p.map((v, i) => v + n[i] * k);
  for (const [a, b] of [
    [-0.12, -0.84],
    [0.62, -0.06],
  ]) {
    const n = [0, nf[1], nf[2]],
      p = screen(a, 0.02),
      q = screen(b, 0.13),
      mid = screen((a + b) / 2, 0.085),
      s = screen(a + (b - a) * 0.08, 0.075);
    m.set(...RUBBER);
    m.bar(on(p, n, 0.012), on(mid, n, 0.034), 0.014);
    m.set('#060508', 0, 0.2);
    m.bar(on(s, n, 0.018), on(q, n, 0.018), 0.012);
    m.set(...CHROME);
    m.box(p[0], p[1] - 0.004, p[2] - 0.012, 0.034, 0.022, 0.034, '');
  }
  m.set([0.28, 0.12, 0.05], 0, 0.5);
  if (name !== 'Pursuit Special')
    for (let i = 0; i < 7; i++) {
      const h = 0.2 + i * 0.095,
        P = span(-0.8, 0.8, 8).map(a => rear(a, h));
      ribbon(
        m,
        P,
        P.map(() => [0, 0.5, 1]),
        0.0045,
        0.008,
      );
    }
  // ---------- the bar on the roof: ribs in the domes, feet, lamps at its ends, a sign to the back ----------
  if (F.bar) {
    const [y, z, w, h, d] = F.bar,
      y0 = y + 0.03;
    for (const s of [-1, 1]) {
      m.set([0.32, 0.01, 0.012], 0.02, 0.9);
      for (let i = 0; i < 9; i++) m.box(s * w * (0.145 + i * 0.0415), y0 + h * 0.1, z, 0.006, h * 0.83, d + 0.022, '');
      // the reflectors that turn behind the ribs
      m.set(RED, 9, 0.4, 13);
      for (const k of [0.225, 0.4]) {
        m.box(s * w * k, y0 + h * 0.3, z - d / 2 - 0.008, w * 0.055, h * 0.42, 0.008, '');
        m.box(s * w * k, y0 + h * 0.3, z + d / 2 + 0.008, w * 0.055, h * 0.42, 0.008, '');
      }
      m.set(...CHROME);
      pad(m, s * (w * 0.5 + 0.008), y0 + h * 0.46, z, 0.022, h * 0.82, d * 0.9, 0.01, 1);
      m.set(LAMP, 2.2, 0.8, 10);
      m.box(s * (w * 0.5 + 0.021), y0 + h * 0.28, z, 0.008, h * 0.4, d * 0.46, '');
      // feet with their hooks
      m.set(...RUBBER);
      m.box(s * w * 0.4, y - 0.045, z, 0.07, 0.06, d * 0.62, '');
      m.set(...CHROME);
      m.bar([s * w * 0.44, y, z], [s * (S.g.xt(z) + 0.012), y - 0.05, z], 0.014);
    }
    m.set(...CHROME);
    m.box(0, y0 + h * 0.86, z, w * 0.17, 0.008, d * 0.62, '');
    m.set('#0a0a0e', 0, 0.4);
    for (let i = 0; i < 5; i++) m.box(0, y0 + h * (0.16 + i * 0.13), z - d * 0.44, w * 0.18, h * 0.05, 0.014, '');
    m.set(AMBER, 2.2, 0.5, 13);
    for (let i = -2; i <= 2; i++) m.box(i * w * 0.036, y0 + h * 0.3, z + d * 0.44, w * 0.024, h * 0.34, 0.01, '');
  }
  if (name === 'Pursuit Special') {
    m.set(...CHROME);
    both(s => m.box(s * 0.565, 1.143, 0.14, 0.014, 0.05, 0.2, ''));
    m.set(...RUBBER);
    both(s => m.box(s * 0.42, 1.1, 0.14, 0.06, 0.05, 0.12, ''));
    // red cells along the edge of the wing and a brake lamp of its own on the tail
    m.set(RED, 5, 0.4, 13);
    both(s => {
      for (let i = 0; i < 4; i++) m.box(s * (0.42 + i * 0.09), 1.092, 1.808, 0.05, 0.02, 0.012, '');
    });
  }
  // ---------- badges, numbers, plates ----------
  if (F.word) {
    m.set('#ffffff', 0.34, 0.45, 1);
    const [a, b, y0, y1] = F.word;
    for (const f of ['l', 'r']) panel(m, S, f, a, b, y0, y1, 0.02, doorArt(F.number), 5);
  }
  if (F.roof) {
    const [u0, v0, u1, v1] = roofArt(F.number).uv,
      [b0, b1] = F.roof;
    m.set('#ffffff', 0.12, 0.7, 1);
    patch(
      m,
      (a, b) => {
        const p = S.roof(a, b);
        p[1] += 0.009;
        return p;
      },
      span(-0.62, 0.62, 8),
      span(b0, b1, 5),
      [0, 1, 0],
      { uv: (a, b) => [u0 + ((u1 - u0) * (a + 0.62)) / 1.24, v1 + ((v0 - v1) * (b - b0)) / (b1 - b0)] },
    );
  }
  if (F.star != null) {
    // one on the nose, one on the lid behind it
    if (F.star) {
      const p = S.skin(0, F.star, 0.05);
      m.set(...CHROME);
      m.move(0, p[1], p[2] + 0.012, 0, PI / 2)
        .cyl(0, 0, 0, 0.062, 0.062, 0.014, 20)
        .pop();
      star(m, [0, p[1], p[2] - 0.002], [0, 0, -1], [0, 1, 0], 0.052);
    } else {
      const z = S.ZF + 0.28;
      star(m, [0, S.top(0, z) + 0.014, z], [0, 1, -0.12], [0, 0.12, 1], 0.06);
    }
  }
  // ---------- underneath: pipes, flaps ----------
  for (const [x, y, z] of F.pipes) {
    m.move(x, y, z, PI / 2);
    m.set([0.27, 0.26, 0.27], 0, 0.9, 14);
    lathe(
      m,
      [
        [0.036, 0.4],
        [0.04, -0.005],
        [0.044, -0.012],
        [0.036, -0.012],
        [0.034, 0.1],
      ],
      18,
      false,
    );
    m.set('#040405');
    lathe(
      m,
      [
        [0.034, 0.03],
        [0.001, 0.03],
      ],
      14,
    );
    m.pop();
  }
  if (F.flaps)
    both(s => {
      m.set(...RUBBER);
      const [x, zf, zr] = F.track;
      for (const z of [zf, zr]) m.box(s * (x - 0.01), 0.11, z + S.arch + 0.055, 0.2, S.sill + 0.08, 0.012, '');
    });
  if (F.spot)
    both(s => {
      // a hand lamp on each pillar
      const g = S.side(0.02, 0.12),
        x = s * (g[0] + 0.07),
        [, y, z] = g;
      m.set(...CHROME);
      m.bar([s * g[0], y - 0.02, z], [x, y + 0.03, z - 0.02], 0.014);
      m.move(x, y + 0.05, z - 0.02, 0, -PI / 2);
      m.cyl(0, -0.03, 0, 0.03, 0.056, 0.08, 18);
      m.set(LAMP, 0.9, 0.9, 10).cyl(0, 0.047, 0, 0.049, 0.047, 0.01, 18);
      m.pop();
    });
  if (F.vents)
    both(s => {
      const [z, x] = F.vents;
      for (let i = 0; i < 5; i++) {
        const q = z + i * 0.075,
          y = S.top(x, q);
        m.set(...DARK);
        m.box(s * x, y - 0.004, q, 0.26, 0.012, 0.04, '');
        m.set(...CHROME);
        m.bar([s * (x - 0.13), y + 0.011, q - 0.022], [s * (x + 0.13), y + 0.009, q - 0.022], 0.006);
      }
    });
  if (F.lip) {
    m.set(...BLACK);
    pad(m, 0, 0.175, S.ZF + 0.075, 1.34, 0.035, 0.22, 0.012, 1);
    both(s => m.box(s * (S.W(0) - 0.01), 0.12, -0.05, 0.05, 0.075, 1.7, ''));
  }
  if (F.flares)
    both(s => {
      m.set('#17171c', 0, 0.35);
      for (const q of S.axles) {
        const R = S.arch,
          k = 18,
          P = (i, r, off) => {
            const t = (PI * i) / k,
              z = q - Math.cos(t) * r,
              y = Math.max(S.hub + Math.sin(t) * r, S.sill),
              p = S.skin(S.uz(z), Math.min(y, belt(z)), off);
            return [s * p[0], p[1], p[2]];
          };
        const I = span(0, k, k);
        patch(m, (i, v) => P(i, R + 0.01 + v * 0.085, 0.055 - v * 0.035), I, [0, 1], [s, 0, 0]);
        patch(m, (i, v) => P(i, R + 0.01, 0.055 * (1 - v)), I, [0, 1], [0, -1, 0]);
        patch(m, (i, v) => P(i, R + 0.095, 0.02 * v), I, [0, 1], [0, 1, 0]);
        m.set(...CHROME);
        for (let i = 2; i < k; i += 4) {
          const p = P(i, R + 0.055, 0.04);
          m.box(p[0], p[1], p[2], 0.012, 0.014, 0.014, '');
        }
        m.set('#17171c', 0, 0.35);
      }
    });
  for (const [x, y, z] of F.aerial || []) {
    m.set(...RUBBER);
    m.cyl(x, y + 0.03, z, 0.02, 0.014, 0.05, 10);
    m.bar([x, y + 0.07, z], [x - 0.02, y + 0.52, z + 0.22], 0.006);
  }
  // ---------- brakes behind the spokes: they do not turn with the wheel ----------
  const [x, zf, zr] = F.track,
    R = F.wheel[1];
  both(s => {
    for (const z of [zf, zr]) {
      m.move(s * (x - 0.015), R, z, s < 0 ? PI : 0);
      m.set([0.36, 0.36, 0.4], 0, 0.8, 14);
      lathe(
        m,
        [
          [R * 0.3, 0.012],
          [R * 0.62, 0.012],
          [R * 0.62, -0.012],
        ],
        26,
      );
      if (name !== 'Unmarked' && name !== 'Patrol') {
        m.set('#c4141e', 0, 0.7);
        pad(m, 0.012, 0, z < 0 ? R * 0.52 : -R * 0.52, 0.05, R * 0.44, R * 0.24, 0.012, 1);
      }
      m.pop();
    }
  });
  return m.build();
}

const made = new Map();
/** Dress one car (what make() of js/squad.js gave) of the model `type`; no: another number on its doors. Looks only: nothing of its size or its lamps' timing changes */
export function dress(o, type, no) {
  const F = FINE[type.name];
  if (!F || o.dress) return o;
  F.shell = type.shell;
  const key = type.name + (no || '');
  let g = made.get(key);
  if (!g) {
    const [style, R, w] = F.wheel,
      wheel = wheelShape(style).scale(w / 0.2, R / 0.31, R / 0.31);
    g = { body: build(type.name, no || F.number), wheel };
    mat ||= carMaterial({ map: atlas ? atlas.tex : null }, 1.7);
    made.set(key, g);
  }
  const { car, wheels, glow } = o.fine;
  wheels.geometry = g.wheel;
  o.dress = new THREE.Mesh(g.body, mat);
  o.dress.onBeforeRender = () => {
    mat.uniforms.uMap.value = atlas?.tex || null;
    mat.uniforms.uGlow.value = glow;
    mat.uniformsNeedUpdate = true;
  };
  car.add(o.dress);
  return o;
}
