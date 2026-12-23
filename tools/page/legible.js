// PORT=8123 node tools/page.mjs OUT page/legible.js [ONLY_ARG=signs or ONLY_ARG=glow]
// Downtown's lettering and glow, measured on fixed stills (OUT-*.png).
// Signs: each is seen from the lane at 40, 80 and 150 m. The face as painted is rebuilt from the world's own triangles,
// so the same numbers can be had from an older build. ink: rendered brightness of letter pixels less that of the board
// (of 255); contrast: that over their sum; match: how well the picture follows the lettering, -1 to 1.
// Glow: Ginza and Akihabara up close and from afar, clear, in rain and in fog. white: share of pixels with every channel
// at 232 or over; hot: with luminance over 205; flat: hot pixels whose four neighbours are the same within 6.
const ONLY_ = 'ONLY_ARG',
  N = await import('./js/net.js'),
  THREE = D.THREE,
  view = document.getElementById('view'),
  cv = document.createElement('canvas'),
  g = cv.getContext('2d', { willReadFrequently: true }),
  out = [];
const lum = (r, gg, b) => 0.3 * r + 0.59 * gg + 0.11 * b;
D.shot({ d: 3, road: 'chuo', s: 300 });
// A second downtown that is never drawn: the game's own copy drops its texture places and colours once it is on screen
const { default: buildDowntown } = await import('./js/districts/downtown.js'),
  world = buildDowntown();
world.group.updateMatrixWorld(true);

/** One still from a free camera: eye and aim as [lat, height, s] on the road */
function still(road, eye, aim, o = {}) {
  // our own car stands well behind the camera
  D.shot({ d: 3, road, s: Math.max(eye[2] - 25, 4), kmh: 0, traffic: [], t: 5, night: 'clear', ...o, free: [eye[0], eye[1], eye[2] - Math.max(eye[2] - 25, 4), aim[0], aim[1], aim[2] - Math.max(eye[2] - 25, 4)] });
  const w = (cv.width = view.width),
    h = (cv.height = view.height);
  g.drawImage(view, 0, 0);
  return { w, h, d: g.getImageData(0, 0, w, h).data };
}

// ---------- signs ----------
// road, s of the face, lat and height of its middle, size; every one faces a driver coming along +s
const SIGNS = [
  { name: 'board-chuo', road: 'chuo', s: 456.4, lat: -4.2, y: 7, w: 5.88, h: 2.86 },
  { name: 'board-harumi', road: 'harumi', s: 206.4, lat: -4.2, y: 7, w: 5.88, h: 2.86 },
  { name: 'blade-chuo', road: 'chuo', s: 608.1, lat: 11.5, y: 14.5, w: 1.3, h: 5.9 },
  { name: 'blade-kuramae', road: 'kuramae', s: 546.3, lat: 11.5, y: 15.3, w: 1.4, h: 5.8 },
  { name: 'blade-harumi', road: 'harumi', s: 349.6, lat: 11.5, y: 8.5, w: 1.3, h: 5.8 },
];
const meshes = [];
world.group.traverse(o => o.isMesh && !o.isInstancedMesh && !o.material.transparent && o.geometry.attributes.fx && meshes.push(o));
const basis = road => {
  const p = N.ROAD[road].path,
    a = p.at(0);
  return { p, f: new THREE.Vector3(Math.sin(a.a), 0, -Math.cos(a.a)), r: new THREE.Vector3(Math.cos(a.a), 0, Math.sin(a.a)), o: new THREE.Vector3(a.x, 0, a.z) };
};
const PPM = 48;
/** The face as painted, seen square on: every triangle within a quarter metre of it, the farthest first */
function face(S0, B) {
  const c = document.createElement('canvas'),
    W = (c.width = Math.round(S0.w * PPM)),
    H = (c.height = Math.round(S0.h * PPM)),
    x = c.getContext('2d', { willReadFrequently: true }),
    tris = [],
    v = new THREE.Vector3(),
    col = new THREE.Color();
  x.imageSmoothingEnabled = false;
  for (const m of meshes) {
    const geo = m.geometry,
      P = geo.attributes.position,
      I = geo.index,
      U = geo.attributes.uv,
      F = geo.attributes.fx,
      C = geo.attributes.tint;
    for (let t = 0; t < I.count; t += 3) {
      const id = [I.getX(t), I.getX(t + 1), I.getX(t + 2)],
        q = id.map(i => {
          v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).sub(B.o);
          return { s: v.dot(B.f), x: (v.dot(B.r) - S0.lat + S0.w / 2) * PPM, y: (S0.y + S0.h / 2 - v.y) * PPM, u: U.getX(i), v: U.getY(i) };
        });
      if (q.some(p => Math.abs(p.s - S0.s) > 0.12) || Math.max(...q.map(p => p.s)) - Math.min(...q.map(p => p.s)) > 0.02) continue;
      if (q.every(p => p.x < 0) || q.every(p => p.x > W) || q.every(p => p.y < 0) || q.every(p => p.y > H)) continue;
      // facing the driver
      if ((q[1].x - q[0].x) * (q[2].y - q[0].y) - (q[1].y - q[0].y) * (q[2].x - q[0].x) > 0) continue;
      const mode = F.getZ(id[0]);
      col.setRGB(C.getX(id[0]), C.getY(id[0]), C.getZ(id[0])).convertLinearToSRGB();
      tris.push({ q, s: q[0].s, tex: mode === 1 || mode === 5 || mode === 8, map: m.material.uniforms?.uMap?.value?.image, css: `#${col.getHexString(THREE.LinearSRGBColorSpace)}` });
    }
  }
  tris.sort((a, b) => b.s - a.s);
  for (const { q, tex, map, css } of tris) {
    x.save();
    x.beginPath();
    q.forEach((p, i) => (i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)));
    x.closePath();
    if (!tex || !map) {
      x.fillStyle = css;
      x.fill();
    } else {
      x.clip();
      // atlas pixels to face pixels
      const a = q.map(p => [p.u * map.width, (1 - p.v) * map.height]),
        d1 = [a[1][0] - a[0][0], a[1][1] - a[0][1]],
        d2 = [a[2][0] - a[0][0], a[2][1] - a[0][1]],
        det = d1[0] * d2[1] - d2[0] * d1[1];
      if (Math.abs(det) > 1e-6) {
        const e1 = [q[1].x - q[0].x, q[1].y - q[0].y],
          e2 = [q[2].x - q[0].x, q[2].y - q[0].y],
          m11 = (e1[0] * d2[1] - e2[0] * d1[1]) / det,
          m21 = (e2[0] * d1[0] - e1[0] * d2[0]) / det,
          m12 = (e1[1] * d2[1] - e2[1] * d1[1]) / det,
          m22 = (e2[1] * d1[0] - e1[1] * d2[0]) / det;
        x.setTransform(m11, m12, m21, m22, q[0].x - m11 * a[0][0] - m21 * a[0][1], q[0].y - m12 * a[0][0] - m22 * a[0][1]);
        x.drawImage(map, 0, 0);
      }
    }
    x.restore();
  }
  const d = x.getImageData(0, 0, W, H).data,
    L = new Float32Array(W * H).map((_, i) => lum(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])),
    edge = Math.round(0.14 * PPM),
    inner = [];
  for (let y = edge; y < H - edge; y++) for (let k = edge; k < W - edge; k++) inner.push(L[y * W + k]);
  const board = inner.sort((a, b) => a - b)[inner.length >> 1]; // the commonest tone is the board's
  return { W, H, c, edge, ink: L.map(l => (Math.abs(l - board) > 40 ? Math.sign(l - board) : 0)) };
}
async function signs() {
  for (const S0 of SIGNS) {
    const B = basis(S0.road),
      at = S0,
      F = face(at, B);
    for (const dist of [40, 80, 150]) {
      const im = still(S0.road, [-2.1, 1.5, at.s - dist], [at.lat, at.y, at.s]),
        cam = D.rig.cam,
        ray = new THREE.Raycaster(),
        fg = [],
        bg = [],
        pts = [];
      // where the face falls on screen
      let x0 = 1e9,
        x1 = -1e9,
        y0 = 1e9,
        y1 = -1e9;
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = B.o.clone().addScaledVector(B.f, at.s).addScaledVector(B.r, at.lat + (i * at.w) / 2);
        p.y = at.y + (j * at.h) / 2;
        p.project(cam);
        const x = ((p.x + 1) / 2) * im.w,
          y = ((1 - p.y) / 2) * im.h;
        ((x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y)));
      }
      const eye = cam.position.clone().sub(B.o),
        dir = new THREE.Vector3();
      for (let py = Math.floor(y0); py < y1; py++)
        for (let px = Math.floor(x0); px < x1; px++) {
          if (px < 0 || py < 0 || px >= im.w || py >= im.h) continue;
          let cov = 0,
            sum = 0,
            n = 0;
          for (let a = 0; a < 4; a++)
            for (let b = 0; b < 4; b++) {
              ray.setFromCamera({ x: ((px + (a + 0.5) / 4) / im.w) * 2 - 1, y: 1 - ((py + (b + 0.5) / 4) / im.h) * 2 }, cam);
              dir.copy(ray.ray.direction);
              const t = (at.s - eye.dot(B.f)) / dir.dot(B.f),
                fx = ((eye.dot(B.r) + dir.dot(B.r) * t - at.lat + at.w / 2) * PPM) | 0,
                fy = ((at.y + at.h / 2 - (cam.position.y + dir.y * t)) * PPM) | 0;
              if (fx < F.edge || fy < F.edge || fx >= F.W - F.edge || fy >= F.H - F.edge) continue;
              const v = F.ink[fy * F.W + fx];
              ((cov += v ? 1 : 0), (sum += v), n++);
            }
          if (n < 12) continue;
          const k = (py * im.w + px) * 4,
            l = lum(im.d[k], im.d[k + 1], im.d[k + 2]);
          pts.push([sum / n, l]);
          if (cov / n > 0.55) fg.push(l);
          else if (cov / n < 0.1) bg.push(l);
        }
      const mean = a => a.reduce((t, x) => t + x, 0) / (a.length || 1),
        mx = mean(pts.map(p => p[0])),
        my = mean(pts.map(p => p[1]));
      let sxy = 0,
        sxx = 0,
        syy = 0;
      for (const [x, y] of pts) ((sxy += (x - mx) * (y - my)), (sxx += (x - mx) ** 2), (syy += (y - my) ** 2));
      const ink = Math.abs(mean(fg) - mean(bg)),
        match = sxy / Math.sqrt(sxx * syy || 1);
      out.push(`${S0.name.padEnd(15)} ${String(dist).padStart(3)} m  px ${String(pts.length).padStart(4)}  ink ${ink.toFixed(0).padStart(3)}  contrast ${(ink / (mean(fg) + mean(bg) || 1)).toFixed(2)}  match ${match.toFixed(2)}`);
      await save(`${S0.name}-${dist}`, view.toDataURL('image/png'));
    }
    await save(`${S0.name}-face`, F.c.toDataURL('image/png'));
  }
}

// ---------- glow ----------
const GLOW = [
  ['ginza-kerb', 'chuo', [-5.4, 1.3, 120], [-9, 4, 150]],
  ['ginza-front', 'chuo', [-5.4, 1.6, 140], [-16, 6, 152]],
  ['ginza-corner', 'harumi', [-5.4, 1.6, 462], [-14, 8, 486]],
  ['ginza-far', 'chuo', [-2.1, 3, 390], [0, 7, 150]],
  ['akiba-kerb', 'chuo', [-5.4, 1.3, 560], [-9, 4, 590]],
  ['akiba-front', 'chuo', [-5.4, 1.6, 600], [-16, 6, 612]],
  ['akiba-corner', 'chuo', [-5.4, 1.6, 462], [-14, 9, 490]],
  ['akiba-far', 'chuo', [-2.1, 3, 340], [0, 7, 640]],
  // the shops' own neon, from the lane
  ['shop-yasukuni', 'yasukuni', [-2.1, 1.6, 1024], [-12, 4.5, 1048]],
  ['shop-harumi', 'harumi', [-2.1, 1.6, 146], [-12, 4.5, 170]],
  ['shop-chuo', 'chuo', [-2.1, 1.6, 104], [-12, 4.5, 128]],
];
async function glow() {
  for (const night of ['clear', 'rain', 'fog']) {
    const all = [0, 0, 0];
    for (const [name, road, eye, aim] of GLOW) {
      const { w, h, d } = still(road, eye, aim, { night });
      let white = 0,
        hot = 0,
        flat = 0;
      const L = i => lum(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
      for (let y = 1; y < h - 1; y++)
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x,
            k = i * 4,
            l = L(i);
          if (Math.min(d[k], d[k + 1], d[k + 2]) >= 232) white++;
          if (l <= 205) continue;
          hot++;
          if ([-1, 1, -w, w].every(j => Math.abs(L(i + j) - l) < 6)) flat++;
        }
      const n = (w - 2) * (h - 2),
        pc = v => ((100 * v) / n).toFixed(2).padStart(6);
      out.push(`${name.padEnd(13)} ${night.padEnd(5)} white ${pc(white)}%  hot ${pc(hot)}%  flat ${pc(flat)}%`);
      (all[0] += white / n, all[1] += hot / n, all[2] += flat / n);
      await save(`${name}-${night}`, view.toDataURL('image/png'));
    }
    out.push(`all           ${night.padEnd(5)} ` + ['white', 'hot', 'flat'].map((k, i) => `${k} ${((100 * all[i]) / GLOW.length).toFixed(2)}%`).join('  '));
  }
}
if (ONLY_ !== 'glow') await signs();
if (ONLY_ !== 'signs') await glow();
return out.join('\n');
