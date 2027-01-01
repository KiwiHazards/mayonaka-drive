// The three machines of Fukubiki Hall and the case the figures stand in. Each is built round its own origin on the floor, facing +z,
// and hands back the pieces that move. Their look only: js/luck-ui.js moves them, js/luck.js decides what comes out.
import { THREE } from '../kit.js';
import { WHEEL, BALLS, SETS, BASE, FANS, odds } from '../luck.js';
import { figure } from './figures.js';
import { FONT } from './make.js';

export const WHEEL_Y = 2.3,
  BULBS = 48;
export const BALL_HEX = { white: '#f4f1ea', green: '#1fc86a', blue: '#2470ff', red: '#ff2838', gold: '#ffc63a' };
const TAU = Math.PI * 2;

/** A soft round light, painted once: halos, smoke, rays */
const softDot = kit =>
  kit.paint(128, 128, g => {
    const r = g.createRadialGradient(64, 64, 2, 64, 64, 63);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.45, 'rgba(255,255,255,.35)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
export function halo(kit, parent, x, y, z, w, h, color, k) {
  kit.dot ||= softDot(kit);
  const m = kit.light({
    map: kit.dot,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 1,
  });
  m.color.set(color).multiplyScalar(k);
  const o = kit.mesh(kit.G.box(w, h, 0.001).deleteAttribute('normal'), m, parent, x, y, z);
  o.geometry.dispose();
  o.geometry = kit.keep(new THREE.PlaneGeometry(w, h));
  o.renderOrder = 8;
  return o;
}
/** Writing with a dark edge */
function words(g, s, x, y, size, color, edge = 'rgba(20,6,20,.85)', max) {
  g.font = `${size}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = size * 0.18;
  g.strokeStyle = edge;
  g.strokeText(s, x, y, max);
  g.fillStyle = color;
  g.fillText(s, x, y, max);
}
const short = n => (n >= 1e6 ? `¥${+(n / 1e6).toFixed(1)}M` : `¥${Math.round(n / 1000)}K`);

function icon(g, kind, s) {
  g.lineWidth = s * 0.07;
  g.strokeStyle = '#2a0e18';
  g.lineJoin = 'round';
  const fill = c => {
    g.fillStyle = c;
    g.fill();
    g.stroke();
  };
  const poly = pts => {
    g.beginPath();
    pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * s, y * s));
    g.closePath();
  };
  const star = (n, r0, r1) =>
    poly(
      Array.from({ length: n * 2 }, (_, i) => [
        Math.sin((i / n) * Math.PI) * (i % 2 ? r1 : r0),
        -Math.cos((i / n) * Math.PI) * (i % 2 ? r1 : r0),
      ]),
    );
  if (kind === 'cash') {
    for (const [dx, dy] of [
      [-0.22, 0.16],
      [0.08, -0.06],
    ]) {
      g.beginPath();
      g.arc(dx * s, dy * s, s * 0.36, 0, TAU);
      fill('#ffcf4a');
      words(g, '¥', dx * s, dy * s + 2, s * 0.46, '#7a3a00', '#ffe9a0');
    }
  } else if (kind === 'fans') {
    g.beginPath();
    g.moveTo(0, s * 0.42);
    g.bezierCurveTo(-s * 0.7, -s * 0.02, -s * 0.36, -s * 0.56, 0, -s * 0.22);
    g.bezierCurveTo(s * 0.36, -s * 0.56, s * 0.7, -s * 0.02, 0, s * 0.42);
    fill('#ff5c92');
  } else if (kind === 'tickets') {
    g.rotate(-0.22);
    poly([
      [-0.52, -0.3],
      [0.52, -0.3],
      [0.52, -0.08],
      [0.43, 0],
      [0.52, 0.08],
      [0.52, 0.3],
      [-0.52, 0.3],
      [-0.52, 0.08],
      [-0.43, 0],
      [-0.52, -0.08],
    ]);
    fill('#fff2d0');
    words(g, '福', 0, 2, s * 0.44, '#c8182c', '#fff2d0');
  } else if (kind === 'figure') {
    g.beginPath();
    g.arc(0, 0, s * 0.42, Math.PI, TAU);
    fill('#dff2ff');
    g.beginPath();
    g.arc(0, 0, s * 0.42, 0, Math.PI);
    fill('#ff4a78');
  } else if (kind === 'paint') {
    g.beginPath();
    g.moveTo(0, -s * 0.52);
    g.bezierCurveTo(s * 0.12, -s * 0.24, s * 0.38, -s * 0.06, s * 0.38, s * 0.16);
    g.arc(0, s * 0.16, s * 0.38, 0, Math.PI);
    g.bezierCurveTo(-s * 0.38, -s * 0.06, -s * 0.12, -s * 0.24, 0, -s * 0.52);
    fill('#ff7a2a');
  } else if (kind === 'token') {
    star(6, 0.5, 0.44);
    fill('#b878ff');
    words(g, 'X', 0, 3, s * 0.52, '#fff', '#4a1a80');
  } else {
    star(12, 0.6, 0.36);
    fill('#fff0a0');
    words(g, '大', 0, 3, s * 0.4, '#c8182c', '#fff0a0');
  }
}

// ---------------------------------------------------------------- the midnight wheel
const PLATE = {
  cash: ['#c9781a', '#8a3c06', '賞金'],
  fans: ['#d4246a', '#780c44', 'ファン'],
  tickets: ['#0f9a94', '#05505e', '福引券'],
  figure: ['#5a48d0', '#241a72', '景品'],
  paint: ['#d8391c', '#7a1004', '限定色'],
  token: ['#7a26c8', '#2a0660', '試作券'],
  jackpot: ['#f0b21e', '#a85a04', '大当たり'],
};
export function faceArt(g, size, chapter) {
  const c = Math.max(0, Math.min(4, chapter - 1)),
    R = size / 2,
    step = TAU / WHEEL.length;
  g.clearRect(0, 0, size, size);
  g.save();
  g.translate(R, R);
  WHEEL.forEach((q, i) => {
    const kind = q.jackpot ? 'jackpot' : q.kind,
      [hi, lo, jp] = PLATE[kind],
      a = -Math.PI / 2 + i * step,
      grad = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R);
    grad.addColorStop(0, lo);
    grad.addColorStop(1, hi);
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, R * 0.985, a - step / 2, a + step / 2);
    g.closePath();
    g.fillStyle = grad;
    g.fill();
    g.save();
    g.rotate(i * step);
    // sunray enamel
    g.globalAlpha = 0.09;
    g.fillStyle = '#fff';
    for (let k = -2; k <= 2; k += 2) {
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, R * 0.96, -Math.PI / 2 + (k * step) / 11 - 0.018, -Math.PI / 2 + (k * step) / 11 + 0.018);
      g.fill();
    }
    g.globalAlpha = 1;
    const big =
      q.kind === 'cash'
        ? short(BASE[c] * q.n)
        : q.kind === 'fans'
          ? (FANS[c] * q.n).toLocaleString('en-US')
          : q.kind === 'tickets'
            ? `×${q.n}`
            : q.kind === 'token'
              ? 'TOKEN'
              : q.kind === 'paint'
                ? 'PAINT'
                : 'FIGURE';
    words(g, jp, 0, -R * 0.875, size * 0.032, '#fff3d6', undefined, R * 0.42);
    words(g, big, 0, -R * 0.765, size * 0.052, '#ffffff', undefined, R * 0.37);
    g.save();
    g.translate(0, -R * 0.565);
    icon(g, kind, size * 0.092);
    g.restore();
    g.restore();
    // a thin gold line and its shadow between the plates
    g.save();
    g.rotate(i * step + step / 2);
    g.fillStyle = 'rgba(0,0,0,.45)';
    g.fillRect(-9, -R, 18, R);
    g.fillStyle = '#ffd470';
    g.fillRect(-4, -R, 8, R);
    g.restore();
  });
  for (const [r, w, col] of [
    [0.965, 0.03, '#ffd470'],
    [0.925, 0.006, '#fff0c0'],
    [0.4, 0.02, '#ffd470'],
  ]) {
    g.beginPath();
    g.arc(0, 0, R * r, 0, TAU);
    g.lineWidth = R * w;
    g.strokeStyle = col;
    g.stroke();
  }
  g.restore();
}

export function buildWheel(kit, chapter) {
  const { mat, mesh, rod, many, G, light } = kit,
    group = new THREE.Group(),
    spin = new THREE.Group(),
    chrome = mat('#eef1fa', { metal: 1, rough: 0.07 }),
    satin = mat('#9aa2b8', { metal: 1, rough: 0.28 }),
    brass = mat('#ffc04a', { metal: 1, rough: 0.16, emit: 0.04 }),
    rubber = mat('#181820', { rough: 0.6 }),
    red = mat('#a80f22', { rough: 0.08, emit: 0.1 }),
    black = mat('#14121c', { rough: 0.12 });
  spin.position.y = group.userData.y = WHEEL_Y;
  group.add(spin);

  // the face: twelve enamel plates
  const face = kit.paint(2048, 2048, (g, w) => faceArt(g, w, chapter)),
    faceMat = mat('#ffffff', { map: face, rough: 0.24, emit: 0.25, own: true });
  mesh(new THREE.CircleGeometry(1.38, 96), faceMat, spin, 0, 0, 0.02);
  // the spokes that part them, dished: high at the hub
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * TAU,
      s = Math.sin(a),
      c = Math.cos(a);
    rod([s * 0.3, c * 0.3, 0.2], [s * 1.34, c * 1.34, 0.075], 0.022, chrome, spin);
    rod([s * 0.3, c * 0.3, 0.14], [s * 0.7, c * 0.7, 0.085], 0.034, satin, spin);
  }
  // hub: a chrome dome, five wheel nuts, the emblem
  mesh(G.cyl(0.38, 0.42, 0.14, 48), satin, spin, 0, 0, 0.09, Math.PI / 2);
  mesh(G.torus(0.38, 0.028, 64), chrome, spin, 0, 0, 0.165);
  const dome = mesh(G.ball(0.3, 40, 20), chrome, spin, 0, 0, 0.14);
  dome.scale.z = 0.5;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    mesh(G.cyl(0.035, 0.035, 0.09, 6), brass, spin, Math.sin(a) * 0.335, Math.cos(a) * 0.335, 0.2, Math.PI / 2);
  }
  const emblem = kit.paint(256, 256, g => {
    g.beginPath();
    g.arc(128, 128, 122, 0, TAU);
    g.fillStyle = '#b01024';
    g.fill();
    g.lineWidth = 12;
    g.strokeStyle = '#ffd470';
    g.stroke();
    words(g, '福', 128, 136, 150, '#fff0c0');
  });
  mesh(new THREE.CircleGeometry(0.19, 48), mat('#ffffff', { map: emblem, rough: 0.05, emit: 0.3 }), spin, 0, 0, 0.292);
  // the barrel and its lip: deep dish
  mesh(G.cyl(1.42, 1.42, 0.34, 96, true), chrome, spin, 0, 0, 0.1, Math.PI / 2);
  mesh(G.torus(1.43, 0.05, 128), chrome, spin, 0, 0, 0.27);
  mesh(G.torus(1.36, 0.016, 128), brass, spin, 0, 0, 0.29);
  many(G.ball(0.017, 10, 8), chrome, 36, spin, (d, i) =>
    d.position.set(Math.sin((i / 36) * TAU) * 1.43, Math.cos((i / 36) * TAU) * 1.43, 0.32),
  );
  // the studs the pointer clicks over
  many(G.cyl(0.022, 0.028, 0.1, 10), brass, 24, spin, (d, i) => {
    d.position.set(Math.sin((i / 24) * TAU) * 1.27, Math.cos((i / 24) * TAU) * 1.27, 0.09);
    d.rotation.x = Math.PI / 2;
  });
  // the tyre, its tread and its lettering
  const tyre = mesh(G.torus(1.63, 0.19, 128, 24), rubber, spin, 0, 0, 0.02);
  tyre.scale.z = 1.15;
  many(G.box(0.075, 0.07, 0.3), rubber, 96, spin, (d, i) => {
    const a = (i / 96) * TAU;
    d.position.set(Math.sin(a) * 1.805, Math.cos(a) * 1.805, 0.02);
    d.rotation.z = -a + 0.25;
  });
  const letters = kit.paint(1024, 1024, g => {
    g.translate(512, 512);
    const ring = (s, from, size, color) => {
      let a = from;
      g.font = `${size}px ${FONT}`;
      for (const ch of s) {
        const w = g.measureText(ch).width + 7;
        a += w / 900;
        g.save();
        g.rotate(a);
        words(g, ch, 0, -464, size, color, 'rgba(0,0,0,0)');
        g.restore();
        a += w / 900;
      }
    };
    ring('MAYONAKA RADIAL', -1.0, 50, '#f4efe2');
    ring('真夜中 福引タイヤ', 2.35, 46, '#f4efe2');
    ring('◆◆◆', 1.35, 30, '#ffb02a');
    ring('◆◆◆', -1.75, 30, '#ffb02a');
  });
  mesh(G.torus(1.52, 0.006, 128, 8), mat('#e8e2d2', { rough: 0.5, emit: 0.15 }), spin, 0, 0, 0.232);
  mesh(new THREE.RingGeometry(1.5, 1.76, 128), mat('#ffffff', { map: letters, rough: 0.5, emit: 0.25 }), spin, 0, 0, 0.245);

  // the frame of bulbs, which stands still
  mesh(G.torus(2.0, 0.085, 160), red, group, 0, WHEEL_Y, -0.04);
  mesh(G.torus(1.905, 0.022, 160), brass, group, 0, WHEEL_Y, 0.02);
  mesh(G.torus(2.095, 0.022, 160), brass, group, 0, WHEEL_Y, 0.0);
  const at = (d, i, r, z) => d.position.set(Math.sin((i / BULBS) * TAU) * r, WHEEL_Y + Math.cos((i / BULBS) * TAU) * r, z);
  many(G.cyl(0.05, 0.05, 0.05, 14), chrome, BULBS, group, (d, i) => {
    at(d, i, 2.0, 0.045);
    d.rotation.x = Math.PI / 2;
  });
  const bulbs = many(
      G.ball(0.042, 12, 10),
      light(),
      BULBS,
      group,
      (d, i) => at(d, i, 2.0, 0.085),
      () => '#ffffff',
    ),
    halos = [];
  for (let i = 0; i < BULBS; i++) {
    const a = (i / BULBS) * TAU;
    halos.push(halo(kit, group, Math.sin(a) * 2.0, WHEEL_Y + Math.cos(a) * 2.0, 0.12, 0.34, 0.34, '#ffb45a', 0.4));
  }
  halo(kit, group, 0, WHEEL_Y, -0.35, 6.4, 6.4, '#ff3a78', 0.16);

  // the pointer: chrome, hung at the top
  const pointer = new THREE.Group();
  pointer.position.set(0, WHEEL_Y + 2.06, 0.4);
  mesh(
    G.slab(
      [
        [-0.13, 0],
        [-0.03, -0.7],
        [0, -0.77],
        [0.03, -0.7],
        [0.13, 0],
        [0.09, 0.1],
        [-0.09, 0.1],
      ],
      0.05,
    ),
    chrome,
    pointer,
  );
  mesh(
    G.slab(
      [
        [-0.06, -0.05],
        [0, -0.55],
        [0.06, -0.05],
      ],
      0.07,
      0.006,
    ),
    mat('#ff2a3a', { rough: 0.05, emit: 0.7 }),
    pointer,
  );
  mesh(G.cyl(0.075, 0.075, 0.12, 24), brass, pointer, 0, 0, 0, Math.PI / 2);
  group.add(pointer);
  mesh(G.box(0.4, 0.2, 0.42), black, group, 0, WHEEL_Y + 2.16, 0.17);

  // the stand: two legs and a plinth
  for (const s of [-1, 1]) {
    rod([s * 1.9, 0.18, -0.28], [s * 0.4, WHEEL_Y, -0.3], 0.085, satin, group);
    rod([s * 1.9, 0.18, -0.28], [s * 1.5, 1.05, -0.28], 0.11, red, group);
    mesh(G.cyl(0.17, 0.22, 0.1, 24), chrome, group, s * 1.9, 0.18, -0.28);
  }
  mesh(G.cyl(0.18, 0.18, 0.3, 24), satin, group, 0, WHEEL_Y, -0.3, Math.PI / 2);
  mesh(G.box(4.6, 0.14, 1.2), black, group, 0, 0.07, -0.15);
  mesh(G.box(4.64, 0.028, 1.24), brass, group, 0, 0.15, -0.15);
  for (let i = 0; i < 15; i++) halo(kit, group, -2.1 + i * 0.3, 0.085, 0.47, 0.14, 0.09, i % 2 ? '#ff5aa0' : '#5ad8ff', 2.4);

  const bulbColor = new THREE.Color();
  return {
    group,
    spin,
    pointer,
    redraw(ch) {
      faceArt(face.image.getContext('2d'), 2048, ch);
      face.needsUpdate = true;
    },
    faceMat,
    /** t: seconds, mode: 'idle', 'run' or 'win' */
    shine(t, mode) {
      for (let i = 0; i < BULBS; i++) {
        let k;
        if (mode === 'win') k = Math.floor(t * 7) % 2 === i % 2 ? 1 : 0.18;
        else {
          const run = (i - t * (mode === 'run' ? 30 : 7) + 480) % 6;
          k = run < 1 ? 1 : run < 2 ? 0.55 : 0.22;
        }
        const hue = mode === 'win' && i % 4 < 2 ? [1, 0.25, 0.55] : [1, 0.66, 0.28];
        bulbs.setColorAt(i, bulbColor.setRGB(hue[0] * k * 5, hue[1] * k * 5, hue[2] * k * 5));
        halos[i].material.color.setRGB(hue[0] * k * k * 0.55, hue[1] * k * k * 0.45, hue[2] * k * k * 0.4);
      }
      bulbs.instanceColor.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------- the drum
const wood = (kit, w, h, base, dark) =>
  kit.paint(w, h, g => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = dark;
    for (let i = 0; i < 70; i++) {
      const y = (i * 53.7) % h;
      g.globalAlpha = 0.18 + ((i * 7) % 10) / 30;
      g.lineWidth = 1 + (i % 4);
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y + ((i * 13) % 30) - 15, w * 0.6, y - ((i * 11) % 30) + 15, w, y + ((i * 5) % 20) - 10);
      g.stroke();
    }
  });

export const DRUM_Y = 1.72;
export function buildDrum(kit) {
  const { mat, mesh, rod, G } = kit,
    group = new THREE.Group(),
    drum = new THREE.Group(),
    grain = wood(kit, 512, 512, '#b4692c', '#43200a'),
    oak = mat('#ffffff', { map: grain, rough: 0.28, emit: 0.08 }),
    dark = mat('#8a5a3a', { map: grain, rough: 0.3 }),
    brass = mat('#ffc04a', { metal: 1, rough: 0.14, emit: 0.05 }),
    chrome = mat('#eef1fa', { metal: 1, rough: 0.08 }),
    red = mat('#b8101e', { rough: 0.1, emit: 0.06 }),
    black = mat('#14121c', { rough: 0.15 });
  const front = kit.paint(512, 512, g => {
    g.drawImage(grain.image, 0, 0);
    g.translate(256, 256);
    for (const [r, w, c] of [
      [236, 18, '#5a2a0c'],
      [206, 5, '#ffd470'],
      [120, 8, '#ffd470'],
    ]) {
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.lineWidth = w;
      g.strokeStyle = c;
      g.stroke();
    }
    g.beginPath();
    g.arc(0, 0, 112, 0, TAU);
    g.fillStyle = '#a80f22';
    g.fill();
    words(g, '福', 0, 8, 150, '#fff0c0');
    words(g, 'ガラポン', 0, -162, 46, '#fff0c0');
    words(g, '抽選器', 0, 166, 40, '#fff0c0');
  });
  drum.position.set(0, DRUM_Y, 0);
  group.add(drum);
  mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 8, 1), oak, drum, 0, 0, 0, Math.PI / 2, Math.PI / 8);
  mesh(new THREE.CircleGeometry(0.575, 8, Math.PI / 8), mat('#ffffff', { map: front, rough: 0.22, emit: 0.12 }), drum, 0, 0, 0.253);
  for (const z of [-0.25, 0.25]) {
    mesh(new THREE.TorusGeometry(0.62, 0.028, 8, 8), brass, drum, 0, 0, z, 0, 0, Math.PI / 8);
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU;
    rod([Math.cos(a) * 0.62, Math.sin(a) * 0.62, -0.25], [Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.25], 0.022, brass, drum);
    mesh(G.ball(0.03, 10, 8), chrome, drum, Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.262);
  }
  // the mouth the ball comes out of, at the bottom of the front
  mesh(G.cyl(0.115, 0.115, 0.08, 24, true), brass, drum, 0, -0.43, 0.29, Math.PI / 2);
  mesh(new THREE.CircleGeometry(0.105, 24), black, drum, 0, -0.43, 0.262);
  mesh(G.torus(0.115, 0.014, 32, 8), brass, drum, 0, -0.43, 0.33);
  // the crank
  const crank = new THREE.Group();
  crank.position.z = 0.36;
  drum.add(crank);
  mesh(G.cyl(0.07, 0.085, 0.14, 24), chrome, crank, 0, 0, -0.04, Math.PI / 2);
  rod([0, 0, 0.02], [0.3, 0.2, 0.02], 0.028, chrome, crank);
  rod([0.3, 0.2, 0], [0.3, 0.2, 0.18], 0.02, chrome, crank);
  mesh(G.cyl(0.042, 0.042, 0.13, 16), red, crank, 0.3, 0.2, 0.14, Math.PI / 2);
  mesh(G.ball(0.045, 14, 10), brass, crank, 0, 0, 0.05);
  // its wooden frame behind
  for (const s of [-1, 1]) rod([s * 0.62, 0.9, -0.36], [s * 0.05, DRUM_Y + 0.04, -0.36], 0.065, dark, group);
  mesh(G.box(1.5, 0.12, 0.22), dark, group, 0, 0.96, -0.36);
  rod([0, DRUM_Y, -0.42], [0, DRUM_Y, -0.24], 0.07, brass, group);

  // the counter: red cloth with the hall's name, gold fringe
  const cloth = kit.paint(1024, 340, g => {
    g.fillStyle = '#b30f20';
    g.fillRect(0, 0, 1024, 340);
    for (let x = 0; x < 1024; x += 64) {
      g.fillStyle = 'rgba(0,0,0,.18)';
      g.fillRect(x, 0, 26, 340);
    }
    for (let i = 0; i < 16; i++) {
      g.beginPath();
      g.arc(32 + i * 64, 0, 34, 0, Math.PI);
      g.fillStyle = i % 2 ? '#f6eee0' : '#ffb52a';
      g.fill();
    }
    words(g, '福引大会', 512, 178, 130, '#fff3d6');
    words(g, 'GRAND DRAW EVERY NIGHT', 512, 290, 40, '#ffd470');
  });
  mesh(G.box(2.75, 0.86, 1.25), red, group, 0, 0.43, 0.18);
  mesh(new THREE.PlaneGeometry(2.75, 0.86), mat('#ffffff', { map: cloth, rough: 0.6, emit: 0.2 }), group, 0, 0.43, 0.812);
  mesh(G.box(2.85, 0.07, 1.33), dark, group, 0, 0.895, 0.18);
  mesh(G.box(2.86, 0.018, 1.34), brass, group, 0, 0.855, 0.18);
  // the red tray
  mesh(G.box(0.98, 0.035, 0.52), red, group, 0, 0.95, 0.52);
  for (const [w, d, x, z] of [
    [1.02, 0.045, 0, 0.26],
    [1.02, 0.045, 0, 0.78],
    [0.045, 0.52, -0.49, 0.52],
    [0.045, 0.52, 0.49, 0.52],
  ])
    mesh(G.box(w, 0.1, d), red, group, x, 0.985, z);
  mesh(G.box(0.88, 0.006, 0.42), mat('#f6eee0', { rough: 0.8, emit: 0.16 }), group, 0, 0.972, 0.52);
  const ball = mesh(G.ball(0.088, 28, 20), mat('#ffffff', { rough: 0.06, emit: 0.5, own: true }), group);
  ball.visible = false;
  const glow = halo(kit, group, 0, 1.06, 0.6, 0.7, 0.7, '#ffffff', 0);
  // the hand bell on its stand
  rod([1.14, 0.93, 0.34], [1.14, 1.72, 0.34], 0.026, brass, group);
  rod([1.14, 1.72, 0.34], [0.94, 1.72, 0.34], 0.022, brass, group);
  const bell = new THREE.Group();
  bell.position.set(0.94, 1.7, 0.34);
  group.add(bell);
  mesh(G.cyl(0.035, 0.028, 0.2, 14), dark, bell, 0, -0.12, 0);
  mesh(
    G.lathe([
      [0.001, -0.22],
      [0.075, -0.24],
      [0.1, -0.34],
      [0.115, -0.43],
      [0.17, -0.49],
      [0.155, -0.5],
      [0.001, -0.47],
    ]),
    brass,
    bell,
  );
  mesh(G.ball(0.034, 12, 10), black, bell, 0, -0.52, 0);
  // some balls in a dish, for show
  mesh(G.cyl(0.26, 0.2, 0.08, 32), black, group, -1.05, 0.96, 0.45);
  Object.values(BALL_HEX).forEach((c, i) =>
    mesh(
      G.ball(0.07, 20, 14),
      mat(c, { rough: 0.07, emit: 0.2 }),
      group,
      -1.05 + Math.sin((i / 5) * TAU) * 0.13,
      1.045,
      0.45 + Math.cos((i / 5) * TAU) * 0.13,
    ),
  );
  // paper lanterns overhead
  const paper = kit.paint(512, 256, g => {
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#7a0a10');
    grad.addColorStop(0.5, '#ff4a2a');
    grad.addColorStop(1, '#7a0a10');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = 'rgba(0,0,0,.25)';
    for (let y = 18; y < 256; y += 24) g.fillRect(0, y, 512, 3);
    for (const x of [128, 384]) words(g, '福引', x, 130, 76, '#fff3d6');
  });
  const lantern = mat('#ffffff', { map: paper, rough: 0.7, emit: 1.0 });
  for (const [x, y] of [
    [-1.35, 2.86],
    [0, 3.08],
    [1.35, 2.86],
  ]) {
    const o = mesh(G.ball(0.27, 32, 20), lantern, group, x, y, -0.15, 0, -Math.PI / 2);
    o.scale.y = 1.25;
    for (const s of [-1, 1]) mesh(G.cyl(0.13, 0.13, 0.07, 20), black, group, x, y + s * 0.34, -0.15);
    rod([x, y + 0.36, -0.15], [x, 5, -0.15], 0.008, black, group);
    halo(kit, group, x, y, 0.16, 1.4, 1.4, '#ff6a30', 0.3);
  }
  return { group, drum, ball, bell, glow, crank };
}

/** The board of colours and what they give, redrawn when the chapter moves on */
export function boardArt(g, w, h, prize) {
  g.fillStyle = '#cdbf9e';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#b30f20';
  g.fillRect(0, 0, w, 110);
  words(g, '景品表  PRIZES', w / 2, 58, 50, '#fff3d6', undefined, w - 30);
  BALLS.forEach((q, i) => {
    const y = 172 + i * 88;
    g.beginPath();
    g.arc(64, y, 30, 0, TAU);
    g.fillStyle = BALL_HEX[q.ball];
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = '#3a1a10';
    g.stroke();
    words(g, prize(q), 300, y - 14, 44, '#120604', 'rgba(0,0,0,0)', 370);
    words(g, odds(BALLS, q), 300, y + 28, 34, '#8a0414', 'rgba(0,0,0,0)');
  });
}

// ---------------------------------------------------------------- the capsule machines
const MACHINE_HEX = { cars: '#1e54d8', cats: '#d8245c', food: '#eaa014' };
export const CAPSULE_X = { cars: -1.12, cats: 0, food: 1.12 };
/** A capsule: two halves that come apart. top: its colour */
export function capsule(kit, top, r = 0.09) {
  const { mat, mesh, G } = kit,
    o = new THREE.Group(),
    up = new THREE.Group(),
    low = new THREE.Group();
  o.add(up, low);
  mesh(G.ball(r, 28, 14, 0, Math.PI / 2), mat('#dff0ff', { glass: true, rough: 0.04, alpha: 0.22 }), up);
  mesh(G.ball(r, 28, 14, Math.PI / 2, Math.PI / 2), mat(top, { rough: 0.08, emit: 0.22 }), low);
  mesh(G.torus(r, r * 0.07, 32, 8), mat('#f4f1ea', { rough: 0.2, emit: 0.2 }), low, 0, 0, 0, Math.PI / 2);
  return { o, up, low };
}
export function buildCapsules(kit) {
  const { mat, mesh, rod, many, G } = kit,
    group = new THREE.Group(),
    chrome = mat('#eef1fa', { metal: 1, rough: 0.08 }),
    black = mat('#12101a', { rough: 0.15 }),
    brass = mat('#ffc04a', { metal: 1, rough: 0.15 }),
    glass = mat('#cfe4ff', { glass: true, rough: 0.03, alpha: 0.07 }),
    knobs = {};
  let seed = 5;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const set of SETS) {
    const m = new THREE.Group(),
      col = mat(MACHINE_HEX[set.id], { rough: 0.07, emit: 0.07 });
    m.position.x = CAPSULE_X[set.id];
    group.add(m);
    const round = (w, h, d, material, y) =>
      mesh(
        G.slab(
          [
            [-w / 2, -h / 2],
            [w / 2, -h / 2],
            [w / 2, h / 2],
            [-w / 2, h / 2],
          ],
          d - 0.08,
          0.04,
        ),
        material,
        m,
        0,
        y,
        0,
      );
    round(0.88, 0.86, 0.76, col, 0.55);
    round(0.94, 0.06, 0.82, chrome, 0.08);
    round(0.94, 0.05, 0.82, chrome, 1.03);
    // the coin plate and the knob
    mesh(G.box(0.46, 0.4, 0.04), chrome, m, 0, 0.72, 0.395);
    mesh(G.box(0.02, 0.09, 0.02), black, m, 0.16, 0.83, 0.42);
    const knob = new THREE.Group();
    knob.position.set(-0.03, 0.7, 0.43);
    m.add(knob);
    mesh(G.cyl(0.115, 0.125, 0.07, 32), chrome, knob, 0, 0, 0, Math.PI / 2);
    mesh(G.box(0.21, 0.052, 0.07), brass, knob, 0, 0, 0.055);
    knobs[set.id] = knob;
    // where it comes out
    mesh(G.box(0.34, 0.24, 0.04), black, m, 0, 0.3, 0.395);
    mesh(G.torus(0.13, 0.018, 32, 8, Math.PI), chrome, m, 0, 0.3, 0.425);
    // price card
    const price = kit.paint(256, 128, g => {
      g.fillStyle = '#fff6dc';
      g.fillRect(0, 0, 256, 128);
      words(g, '福引券 1枚', 128, 46, 38, '#b30f20', '#fff6dc', 240);
      words(g, 'ONE TICKET', 128, 96, 28, '#1a1020', '#fff6dc', 240);
    });
    mesh(new THREE.PlaneGeometry(0.34, 0.17), mat('#ffffff', { map: price, rough: 0.4, emit: 0.2 }), m, 0, 0.99, 0.45);
    // the window full of capsules
    for (const x of [-0.41, 0.41]) for (const z of [-0.35, 0.35]) rod([x, 1.05, z], [x, 1.86, z], 0.028, chrome, m);
    mesh(G.box(0.8, 0.78, 0.68), glass, m, 0, 1.45, 0).renderOrder = 3;
    mesh(G.box(0.8, 0.78, 0.01), mat('#8a78b0', { rough: 0.5, emit: 0.2 }), m, 0, 1.45, -0.34);
    const cols = ['#ff3a5a', '#3a8aff', '#ffc62a', '#2ad87a', '#b05aff', '#ff8a2a'],
      places = [];
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 5; x++)
        for (let z = 0; z < 4; z++)
          if (y < 4 || r() < 0.4)
            places.push([
              -0.3 + x * 0.15 + (r() - 0.5) * 0.05,
              1.145 + y * 0.125 + (r() - 0.5) * 0.04,
              -0.23 + z * 0.15 + (r() - 0.5) * 0.04,
              r(),
              r(),
            ]);
    const halfs = (from, material, colour) =>
      many(
        G.ball(0.076, 16, 8, from, Math.PI / 2),
        material,
        places.length,
        m,
        (d, i) => {
          const p = places[i];
          d.position.set(p[0], p[1], p[2]);
          d.rotation.set(p[3] * 3 - 1.5, p[4] * 6, p[3] * 2 - 1);
        },
        colour,
      );
    halfs(0, mat('#b8c4dc', { rough: 0.08, emit: 0.04 }));
    halfs(Math.PI / 2, mat('#d8d4dc', { rough: 0.1, emit: 0.07 }), i => cols[(i * 7 + ((places[i][3] * 6) | 0)) % 6]);
    // the sign on top, with one of the set beside its name
    round(0.94, 0.4, 0.62, col, 2.08);
    const sign = kit.paint(512, 200, g => {
      g.fillStyle = '#140a1e';
      g.fillRect(0, 0, 512, 200);
      g.strokeStyle = MACHINE_HEX[set.id];
      g.lineWidth = 14;
      g.strokeRect(12, 12, 488, 176);
      words(g, set.jp, 256, 76, 84, '#fff3d6', undefined, 440);
      words(g, set.name.toUpperCase(), 256, 152, 46, '#ffd470', undefined, 440);
    });
    mesh(new THREE.PlaneGeometry(0.84, 0.33), mat('#ffffff', { map: sign, rough: 0.2, emit: 0.72 }), m, 0, 2.08, 0.322);
    halo(kit, m, 0, 2.1, 0.42, 1.25, 0.75, MACHINE_HEX[set.id], 0.11);
    const mascot = figure(kit, set.id + (set.id === 'cats' ? 2 : 0));
    mascot.position.set(0, 2.3, 0.05);
    mascot.scale.multiplyScalar(1.15);
    mascot.rotation.y = set.id === 'cars' ? 0.6 : 0;
    m.add(mascot);
    halo(kit, m, 0, 0.3, 0.44, 0.5, 0.32, MACHINE_HEX[set.id], 0.7);
  }
  // the one that drops, and what is in it
  const drop = capsule(kit, '#ff3a5a', 0.16);
  drop.o.visible = false;
  group.add(drop.o);
  const prize = new THREE.Group();
  prize.visible = false;
  group.add(prize);
  const rays = kit.paint(512, 512, g => {
    g.translate(256, 256);
    for (let i = 0; i < 16; i++) {
      const grad = g.createRadialGradient(0, 0, 20, 0, 0, 250);
      grad.addColorStop(0, 'rgba(255,240,200,.9)');
      grad.addColorStop(1, 'rgba(255,190,90,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 250, (i / 16) * TAU, ((i + 0.45) / 16) * TAU);
      g.fill();
    }
  });
  const ray = kit.mesh(
    new THREE.PlaneGeometry(2.2, 2.2),
    kit.light({ map: rays, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    group,
  );
  ray.visible = false;
  ray.renderOrder = 9;
  return { group, knobs, drop, prize, ray };
}

// ---------------------------------------------------------------- the case of figures
export function buildShelf(kit, have) {
  const { mat, mesh, G } = kit,
    group = new THREE.Group(),
    walnut = mat('#8a5230', { map: wood(kit, 256, 256, '#9a6038', '#2e1206'), rough: 0.2, emit: 0.05 }),
    brass = mat('#ffc04a', { metal: 1, rough: 0.15 }),
    unknown = mat('#251d3c', { rough: 0.5, emit: 0.1 }),
    W = 4.4;
  const mark = kit.paint(128, 128, g => words(g, '?', 64, 70, 100, '#8a7ac0', '#1a1230'));
  const markMat = mat('#ffffff', { map: mark, rough: 0.6, emit: 0.7 });
  mesh(G.box(W + 0.12, 3.0, 0.1), walnut, group, 0, 1.9, -0.22);
  for (const x of [-W / 2 - 0.06, W / 2 + 0.06]) mesh(G.box(0.1, 3.0, 0.5), walnut, group, x, 1.9, 0);
  mesh(G.box(W + 0.34, 0.14, 0.6), walnut, group, 0, 3.47, 0.02);
  mesh(G.box(W + 0.36, 0.025, 0.62), brass, group, 0, 3.4, 0.02);
  mesh(G.box(W + 0.3, 0.42, 0.56), walnut, group, 0, 0.21, 0);
  const stand = [];
  SETS.forEach((set, row) => {
    const y = 2.44 - row * 0.97;
    mesh(G.box(W, 0.07, 0.48), walnut, group, 0, y - 0.035, 0);
    mesh(G.box(W, 0.015, 0.015), brass, group, 0, y, 0.24);
    mesh(
      new THREE.PlaneGeometry(W, 0.72),
      mat(['#1a2a6a', '#5a1440', '#6a3a08'][row], { rough: 0.7, emit: 0.7 }),
      group,
      0,
      y + 0.43,
      -0.165,
    );
    const label = kit.paint(512, 64, g => {
      g.fillStyle = '#140a1e';
      g.fillRect(0, 0, 512, 64);
      words(g, `${set.jp}  ${set.name}`, 256, 34, 34, '#ffd470', '#140a1e', 490);
    });
    mesh(new THREE.PlaneGeometry(1.5, 0.19), mat('#ffffff', { map: label, rough: 0.3, emit: 0.9 }), group, 0, y - 0.13, 0.252);
    halo(kit, group, 0, y + 0.72, 0.16, W * 1.1, 0.32, '#ffd9a0', 0.5);
    set.figures.forEach((_, i) => {
      const x = -W / 2 + 0.31 + i * ((W - 0.62) / 7),
        id = set.id + i;
      mesh(G.cyl(0.19, 0.2, 0.035, 24), brass, group, x, y + 0.018, 0.02);
      if (have.includes(id)) {
        const f = figure(kit, id);
        f.position.set(x, y + 0.035, 0.02);
        f.scale.multiplyScalar(1.22);
        group.add(f);
        stand.push({ f, turn: set.id === 'cars' ? 0.65 : 0 });
      } else {
        const b = mesh(G.ball(0.13, 20, 14), unknown, group, x, y + 0.17, -0.02);
        b.scale.z = 0.55;
        mesh(new THREE.PlaneGeometry(0.2, 0.2), markMat, group, x, y + 0.17, 0.09);
      }
    });
  });
  return { group, stand };
}
