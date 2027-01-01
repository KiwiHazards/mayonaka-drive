// The twenty-four capsule figures, each built from a few pieces: about 0.3 units across, standing on y = 0, facing +z.
import { THREE } from '../kit.js';

export function figure(kit, id) {
  const { mat, mesh, rod, G } = kit,
    g = new THREE.Group(),
    set = id.replace(/\d+$/, ''),
    i = +id.slice(set.length),
    gloss = (c, o = {}) => mat(c, { rough: 0.16, emit: 0.06, ...o }),
    gold = mat('#ffc23a', { metal: 0.9, rough: 0.18, emit: 0.06 }),
    dark = gloss('#17151f'),
    white = gloss('#f4efe6'),
    chrome = mat('#dfe4f2', { metal: 1, rough: 0.1 });
  const box = (w, h, d, c, x, y, z, rx = 0, ry = 0, rz = 0) => mesh(G.box(w, h, d), c, g, x, y, z, rx, ry, rz);
  const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const o = mesh(G.ball(r), c, g, x, y, z);
    o.scale.set(sx, sy, sz);
    return o;
  };

  if (set === 'cars') {
    const col = ['#c8202c', '#2458c8', '#f2c22a', '#2f6b52', '#f4efe6', '#14141c', '#f4efe6', '#ff7a1a'][i],
      paint = gloss(col, { rough: 0.1 }),
      glass = mat('#1a2a4a', { metal: 0.6, rough: 0.05, emit: 0.1 });
    // [body profile], [cabin profile]: side views, x forward
    const shapes = [
      [
        [-0.17, 0.035, -0.17, 0.085, -0.06, 0.1, 0.07, 0.095, 0.17, 0.07, 0.17, 0.035],
        [-0.11, 0.095, -0.06, 0.145, 0.02, 0.145, 0.08, 0.095],
      ],
      [
        [-0.17, 0.035, -0.17, 0.095, 0.02, 0.09, 0.18, 0.05, 0.18, 0.035],
        [-0.09, 0.09, -0.04, 0.135, 0.01, 0.135, 0.09, 0.075],
      ],
      [
        [-0.13, 0.035, -0.13, 0.1, 0.09, 0.1, 0.13, 0.075, 0.13, 0.035],
        [-0.125, 0.1, -0.12, 0.19, 0.04, 0.19, 0.08, 0.1],
      ],
      [
        [-0.17, 0.035, -0.17, 0.095, 0.17, 0.095, 0.175, 0.035],
        [-0.09, 0.095, -0.06, 0.155, 0.04, 0.155, 0.09, 0.095],
      ],
      [
        [-0.17, 0.035, -0.17, 0.075, 0.03, 0.075, 0.03, 0.11, 0.15, 0.09, 0.16, 0.035],
        [0.035, 0.1, 0.045, 0.18, 0.11, 0.18, 0.14, 0.095],
      ],
    ];
    const [b, c] = shapes[[0, 1, 2, 3, 4, 3, 3, 1][i]],
      pts = a => Array.from({ length: a.length / 2 }, (_, k) => [a[k * 2], a[k * 2 + 1]]),
      car = new THREE.Group();
    g.add(car);
    mesh(G.slab(pts(b), 0.15, 0.014), paint, car);
    mesh(G.slab(pts(c), 0.12, 0.01), i === 4 ? paint : glass, car);
    const roof = pts(c);
    mesh(G.box(roof[2][0] - roof[1][0] + 0.02, 0.012, 0.135), paint, car, (roof[1][0] + roof[2][0]) / 2, roof[1][1] + 0.01, 0);
    for (const x of [-0.105, 0.11])
      for (const z of [-0.083, 0.083]) {
        mesh(G.cyl(0.037, 0.037, 0.03, 20), dark, car, x, 0.037, z, Math.PI / 2);
        mesh(G.cyl(0.019, 0.019, 0.034, 10), chrome, car, x, 0.037, z, Math.PI / 2);
      }
    for (const z of [-0.048, 0.048]) {
      mesh(G.box(0.008, 0.018, 0.03), mat('#fff2c0', { emit: 2.4 }), car, b[b.length - 2] + 0.012, 0.065, z);
      mesh(G.box(0.008, 0.016, 0.034), mat('#ff2010', { emit: 2 }), car, b[0] - 0.012, 0.068, z);
    }
    if (i === 4) for (const x of [-0.12, -0.06]) for (const z of [-0.035, 0.035]) mesh(G.box(0.045, 0.04, 0.05), white, car, x, 0.097, z);
    if (i === 5) mesh(G.box(0.05, 0.028, 0.035), mat('#7fffc0', { emit: 1.6 }), car, -0.01, 0.178, 0);
    if (i === 6) {
      mesh(G.box(0.17, 0.056, 0.182), dark, car, 0, 0.06, 0);
      mesh(G.box(0.03, 0.022, 0.07), mat('#ff2418', { emit: 2.6 }), car, -0.01, 0.178, 0);
    }
    if (i === 7 || i === 1) {
      mesh(G.box(0.03, 0.01, 0.17), i === 7 ? white : dark, car, -0.165, 0.135, 0);
      for (const z of [-0.05, 0.05]) mesh(G.box(0.014, 0.04, 0.01), dark, car, -0.16, 0.11, z);
    }
    if (i === 7) mesh(G.box(0.34, 0.004, 0.03), white, car, 0, 0.114, 0);
    car.rotation.y = -Math.PI / 2;
    car.scale.setScalar(0.95);
  } else if (set === 'cats') {
    const col = ['#f4efe6', '#1b1822', '#ffc23a', '#f4efe6', '#d82a30', '#2a62d0', '#f1dcc0', '#f4efe6'][i],
      fur = i === 2 ? gold : gloss(col, { rough: 0.22 }),
      red = gloss('#d82430'),
      pink = gloss('#ff8aa0'),
      eye = i === 1 ? mat('#ffd84a', { emit: 1.2 }) : dark,
      sleep = i === 6;
    const head = new THREE.Group();
    const h = (r, c, x, y, z, s = [1, 1, 1]) => {
      const o = mesh(G.ball(r), c, head, x, y, z);
      o.scale.set(...s);
      return o;
    };
    if (sleep) {
      mesh(G.torus(0.085, 0.052, 32, 14, 5.2), fur, g, 0, 0.052, 0, -Math.PI / 2);
      ball(0.07, fur, 0, 0.05, -0.02, 1.3, 0.8, 1);
    } else {
      ball(0.092, fur, 0, 0.098, -0.01, 1, 1.12, 0.92);
      for (const s of [-1, 1]) ball(0.038, fur, s * 0.062, 0.03, 0.05, 1, 0.8, 1.25);
    }
    h(0.08, fur, 0, 0, 0, [1.08, 0.95, 0.96]);
    for (const s of [-1, 1]) {
      mesh(new THREE.ConeGeometry(0.03, 0.06, 4), fur, head, s * 0.052, 0.07, 0, 0, 0, -s * 0.4);
      mesh(new THREE.ConeGeometry(0.016, 0.034, 4), pink, head, s * 0.05, 0.068, 0.016, 0, 0, -s * 0.4);
      if (sleep) mesh(G.torus(0.016, 0.003, 10, 5, Math.PI), dark, head, s * 0.03, 0.012, 0.077, 0, 0, Math.PI);
      else h(0.011, eye, s * 0.03, 0.01, 0.074, [1, 1.3, 0.6]);
      for (const k of [-1, 1])
        mesh(G.box(0.04, 0.003, 0.003), i === 1 ? white : dark, head, s * 0.066, -0.01 + k * 0.009, 0.064, 0, 0, s * k * 0.16);
    }
    h(0.008, pink, 0, -0.008, 0.078);
    head.position.set(sleep ? 0.075 : 0, sleep ? 0.085 : 0.238, sleep ? 0.05 : 0.005);
    g.add(head);
    if (i === 3) {
      for (const [x, y, z, c, r] of [
        [-0.06, 0.14, 0.04, '#e87a18', 0.042],
        [0.07, 0.07, 0.03, '#1b1822', 0.044],
        [0.04, 0.29, 0.02, '#e87a18', 0.04],
      ])
        ball(r, gloss(c), x, y, z, 1, 0.85, 0.9);
    }
    if (!sleep) {
      mesh(G.torus(0.058, 0.011, 32, 8), i === 4 ? gold : red, g, 0, 0.168, 0.002, Math.PI / 2);
      ball(0.019, gold, 0, 0.15, 0.068);
      if (i === 7) {
        mesh(G.torus(0.05, 0.008, 28, 8), dark, g, 0, 0.095, 0.1);
        rod([-0.05, 0.095, 0.1], [0.05, 0.095, 0.1], 0.006, chrome, g);
        const cap = gloss('#2040a0');
        mesh(G.ball(0.07, 24, 12, 0, Math.PI / 2), cap, head, 0, 0.038, 0);
        mesh(G.box(0.09, 0.008, 0.05), dark, head, 0, 0.04, 0.075);
        for (const s of [-1, 1]) ball(0.03, fur, s * 0.06, 0.1, 0.085);
      } else {
        rod([-0.075, 0.13, 0.02], [-0.11, 0.235, 0.05], 0.027, fur, g);
        ball(0.033, fur, -0.112, 0.25, 0.052);
        ball(0.017, pink, -0.112, 0.248, 0.08, 1, 1, 0.5);
        mesh(
          G.slab(
            Array.from({ length: 16 }, (_, k) => [Math.cos((k / 8) * Math.PI) * 0.036, Math.sin((k / 8) * Math.PI) * 0.055]),
            0.01,
            0.006,
          ),
          gold,
          g,
          0.045,
          0.085,
          0.092,
          -0.1,
          0,
          -0.18,
        );
      }
    }
    g.scale.setScalar(0.98);
  } else {
    const rice = gloss('#f7f2e4', { rough: 0.45 }),
      nori = gloss('#10201a', { rough: 0.3 }),
      bun = gloss('#d8942c', { rough: 0.35 }),
      stick = gloss('#c9a066', { rough: 0.5 }),
      plate = gloss('#20306a', { rough: 0.08 }),
      egg = gloss('#ffb21a');
    if (i === 0) {
      const red = gloss('#c01c28', { rough: 0.08 });
      mesh(
        G.lathe([
          [0.001, 0.01],
          [0.06, 0.012],
          [0.06, 0.03],
          [0.11, 0.07],
          [0.135, 0.13],
          [0.128, 0.132],
          [0.104, 0.08],
          [0.001, 0.08],
        ]),
        red,
        g,
      );
      mesh(G.torus(0.131, 0.005, 48, 6), white, g, 0, 0.13, 0, Math.PI / 2);
      mesh(G.cyl(0.118, 0.118, 0.012), gloss('#e8a23a'), g, 0, 0.108, 0);
      for (let k = 0; k < 7; k++)
        mesh(
          G.torus(0.025 + (k % 3) * 0.012, 0.006, 20, 6, 4),
          gloss('#ffe27a'),
          g,
          -0.02 + (k % 3) * 0.02,
          0.116 + k * 0.001,
          -0.02 + (k % 2) * 0.04,
          -Math.PI / 2,
          0,
          k,
        );
      ball(0.032, white, 0.05, 0.12, 0.03, 1, 0.5, 1.2);
      ball(0.017, egg, 0.05, 0.134, 0.03, 1, 0.6, 1);
      mesh(G.box(0.07, 0.09, 0.006), nori, g, -0.05, 0.15, -0.07, -0.25);
      for (const s of [0, 0.022]) rod([-0.12 + s, 0.175, 0.06], [0.16 + s, 0.15, -0.02], 0.005, dark, g);
      mesh(G.cyl(0.028, 0.028, 0.008), white, g, -0.045, 0.117, 0.045);
      mesh(G.torus(0.012, 0.004, 16, 6), gloss('#ff4a80'), g, -0.045, 0.123, 0.045, Math.PI / 2);
    } else if (i === 1) {
      mesh(
        G.slab(
          [
            [-0.115, 0.04],
            [-0.03, 0.2],
            [0.03, 0.2],
            [0.115, 0.04],
            [0.09, 0.012],
            [-0.09, 0.012],
          ],
          0.07,
          0.024,
        ),
        rice,
        g,
      );
      mesh(G.box(0.085, 0.085, 0.122), nori, g, 0, 0.045, 0);
      for (const [x, y] of [
        [-0.02, 0.135],
        [0.025, 0.12],
        [0, 0.165],
      ])
        ball(0.006, dark, x, y, 0.062);
    } else if (i === 2) {
      const pts = [
        [-0.14, 0.1],
        [-0.06, 0.16],
        [0.05, 0.17],
        [0.12, 0.125],
        [0.135, 0.09],
        [0.11, 0.05],
        [0.03, 0.025],
        [-0.06, 0.05],
        [-0.14, 0.015],
        [-0.115, 0.06],
      ];
      mesh(G.slab(pts, 0.05, 0.022), bun, g);
      for (const s of [-1, 1]) {
        ball(0.012, dark, 0.085, 0.115, s * 0.048);
        for (let k = 0; k < 6; k++)
          mesh(
            G.torus(0.022, 0.004, 14, 5, Math.PI),
            gloss('#a05e14'),
            g,
            -0.05 + (k % 3) * 0.035,
            0.08 + ((k / 3) | 0) * 0.04,
            s * 0.048,
            0,
            0,
            -Math.PI / 2,
          );
      }
    } else if (i === 3) {
      rod([0, 0, 0], [0, 0.32, 0], 0.008, stick, g);
      ['#8fc95a', '#f7f2e4', '#ff8fb0'].forEach((c, k) => ball(0.052, gloss(c), 0, 0.11 + k * 0.09, 0));
    } else if (i === 4) {
      mesh(G.box(0.29, 0.03, 0.15), gloss('#b8863c'), g, 0, 0.03, 0);
      for (const s of [-1, 1]) mesh(G.box(0.025, 0.02, 0.13), stick, g, s * 0.1, 0.008, 0);
      for (const [x, c] of [
        [-0.065, '#ff6a4a'],
        [0.07, '#ffb23a'],
      ]) {
        ball(0.055, rice, x, 0.08, 0, 0.9, 0.62, 1.15);
        const top = ball(0.058, gloss(c, { rough: 0.1 }), x, 0.11, 0, 0.9, 0.42, 1.4);
        top.rotation.x = 0.06;
        for (const z of [-0.035, 0, 0.035]) mesh(G.box(0.07, 0.004, 0.006), white, g, x, 0.134, z, 0, 0.5);
      }
    } else if (i === 5) {
      mesh(G.cyl(0.155, 0.135, 0.022), plate, g, 0, 0.012, 0);
      for (let k = 0; k < 3; k++) {
        const x = (k - 1) * 0.075;
        const o = ball(0.062, gloss('#f1dca6', { rough: 0.4 }), x, 0.055, 0, 0.55, 0.75, 1.35);
        o.rotation.y = 0.25;
        mesh(G.torus(0.052, 0.009, 24, 6, Math.PI), bun, g, x, 0.066, 0, 0, Math.PI / 2 + 0.25);
      }
    } else if (i === 6) {
      mesh(G.cyl(0.075, 0.058, 0.18, 32), mat('#2fe07a', { rough: 0.05, emit: 0.55 }), g, 0, 0.1, 0);
      mesh(G.cyl(0.085, 0.066, 0.215, 32, true), mat('#cfe8ff', { glass: true, rough: 0.05, alpha: 0.1 }), g, 0, 0.115, 0);
      ball(0.06, rice, 0, 0.215, 0);
      ball(0.022, gloss('#e01830', { rough: 0.05 }), 0.035, 0.27, 0.025);
      rod([-0.03, 0.14, -0.02], [-0.075, 0.33, -0.02], 0.007, gloss('#ff4a80'), g);
    } else {
      mesh(G.box(0.3, 0.014, 0.13), plate, g, 0, 0.008, 0);
      for (const z of [-0.03, 0.035]) {
        rod([-0.16, 0.045, z], [0.15, 0.045, z], 0.006, stick, g);
        for (let k = 0; k < 4; k++)
          mesh(
            G.box(0.044, 0.044, 0.048),
            gloss(k % 2 ? '#7ab83a' : '#a84c14', { rough: 0.2 }),
            g,
            -0.07 + k * 0.055,
            0.045,
            z,
            0.2 * k,
            0,
            0.1,
          );
      }
    }
  }
  return g;
}
