// PORT=8250 node tools/page.mjs OUT page/train.js PART=check|plan|drive|rules|shots ... : the last train (js/train.js, js/districts/tracks.js).
// plan: surveys the three ring districts and prints where the line can run beside them (paste into PLAN in tracks.js).
// check: every triangle of each district against the room the track, train and stations take, the whole way; the line against the other railways.
// drive: every line driven by the automatic driver in the stock car of its class. CRASH=1: it stops dead once. rules: doors, hold, rewind, leaving.
// shots: pictures from the driver's place (W, H from the environment). LINE=train2 AT=20,45 for one line at those seconds.
const what = 'PART';
const T = await import('./js/districts/tracks.js'),
  R = await import('./js/train.js'),
  N = await import('./js/net.js'),
  { EVENTS } = await import('./js/career.js');
const THREE = D.THREE,
  out = [];
const STEP = 4,
  G = 24;

/** World triangles of a district's solid things, given to fn as points at most `fine` apart, in road terms (s, lat, y) */
function survey(di, group, fine, fn) {
  const w = D.world[di],
    path = w.path,
    grid = new Map();
  for (let s = 0; s <= path.len; s += 1) {
    const p = path.at(s),
      k = Math.floor(p.x / G) + ',' + Math.floor(p.z / G);
    (grid.get(k) || grid.set(k, []).get(k)).push([p.x, p.z, p.a, s]);
  }
  const add = (x, y, z) => {
    if (y < -4 || y >= 22) return;
    const i = Math.floor(x / G),
      k = Math.floor(z / G);
    let best = 1600,
      q;
    for (let a = -2; a <= 2; a++)
      for (let b = -2; b <= 2; b++)
        for (const p of grid.get(i + a + ',' + (k + b)) || []) {
          const d = (p[0] - x) ** 2 + (p[1] - z) ** 2;
          if (d < best) {
            best = d;
            q = p;
          }
        }
    if (!q) return;
    const c = Math.cos(q[2]),
      n = Math.sin(q[2]),
      dx = x - q[0],
      dz = z - q[1];
    fn(q[3] + dx * n - dz * c, dx * c + dz * n, y);
  };
  group.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.material.blending === THREE.AdditiveBlending) return;
    o.updateMatrixWorld(true);
    const P = o.geometry.attributes.position,
      I = o.geometry.index,
      m = o.matrixWorld.elements,
      V = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i),
        y = P.getY(i),
        z = P.getZ(i);
      V[i * 3] = m[0] * x + m[4] * y + m[8] * z + m[12];
      V[i * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
      V[i * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    }
    const n = I ? I.count : P.count;
    for (let t = 0; t < n; t += 3) {
      const a = (I ? I.getX(t) : t) * 3,
        b = (I ? I.getX(t + 1) : t + 1) * 3,
        c = (I ? I.getX(t + 2) : t + 2) * 3,
        far = (p, q) => Math.hypot(V[p] - V[q], V[p + 1] - V[q + 1], V[p + 2] - V[q + 2]),
        e = Math.max(far(a, b), far(a, c), far(b, c));
      if (e > 900) continue;
      const k = Math.max(1, Math.ceil(e / fine));
      for (let u = 0; u <= k; u++)
        for (let v = 0; v <= k - u; v++) {
          const p = u / k,
            q = v / k,
            r = 1 - p - q;
          add(V[a] * r + V[b] * p + V[c] * q, V[a + 1] * r + V[b + 1] * p + V[c + 1] * q, V[a + 2] * r + V[b + 2] * p + V[c + 2] * q);
        }
    }
  });
}

/** The railways already there, which have trains of their own that no mesh shows standing: [lat, half width, y0, y1] at s */
const sm = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, t) => a + (b - a) * t;
function others(di, path) {
  if (di === 1) {
    const rlat = s => (s < 1300 ? mix(98, -17.2, sm(960, 1240, s)) : mix(-17.2, -105, sm(1455, 1690, s))),
      ryy = s => mix(10.9, 1.9, sm(1190, 1392, s)),
      cross = [
        [511, 1.28],
        [1651, -1.2],
      ].map(([s0, ang]) => ({ c: path.at(s0), h: path.at(s0).a + ang }));
    return (s, lat) => {
      const list = [];
      if (s >= 880 && s <= 1690) list.push([rlat(s), 5.6, ryy(s) - 1.5, ryy(s) + 5.5]);
      const p = path.pos(s, lat);
      for (const { c, h } of cross) if (Math.abs((p.x - c.x) * Math.cos(h) + (p.z - c.z) * Math.sin(h)) < 6) list.push([lat, 1, 6, 14]);
      return list;
    };
  }
  if (di === 2)
    return s => {
      if (s >= 832 && s <= 1756) return []; // below the deck
      if (s < 396 || s > 2196) return [];
      const [l, y] =
        s < 712
          ? [-15.6 - Math.max(0, 520 - s) * 0.24, -0.4]
          : s < 832
            ? [mix(-15.6, -12.5, sm(712, 830, s)), mix(-0.4, -7.7, sm(700, 832, s))]
            : [mix(15, 27, sm(1756, 1800, s)), mix(-7.7, 5.6, sm(1756, 1850, s))];
      return [[l, 3.8, y - 1.6, y + 4.5]];
    };
  return () => [];
}

const lats = [],
  ys = [];
for (let l = -20; l <= 6; l += 0.5) lats.push(l);
for (let y = 2; y <= 13; y += 0.5) ys.push(y);

if (what === 'plan') {
  const plan = [];
  for (let di = 0; di < 3; di++) {
    D.enter(di);
    const path = D.world[di].path,
      from = 302,
      n = Math.floor((path.len - 604) / STEP) + 1,
      NL = 128,
      occ = new Uint8Array(n * NL * 52);
    survey(di, D.world[di].group, 0.7, (s, lat, y) => {
      const i = Math.round((s - from) / STEP),
        j = Math.floor((lat + 32) * 2),
        h = Math.floor((y + 4) * 2);
      if (i >= 0 && i < n && j >= 0 && j < NL && h >= 0 && h < 52) occ[(i * NL + j) * 52 + h] = 1;
    });
    const rail = others(di, path),
      stops = T.STOPS[di],
      W = lats.length,
      H = ys.length;
    const any = (i, l0, l1, y0, y1) => {
      for (let j = Math.floor((l0 + 32) * 2); j <= Math.floor((l1 + 32) * 2); j++)
        for (let h = Math.max(0, Math.floor((y0 + 4) * 2)); h <= Math.min(51, Math.floor((y1 + 4) * 2)); h++)
          if (occ[(i * NL + j) * 52 + h]) return true;
      return false;
    };
    const cost = [],
      back = [];
    for (let i = 0; i < n; i++) {
      const s = from + i * STEP,
        here = new Float64Array(W * H),
        station = stops.some(st => s > st - 60 && s < st + 18);
      cost.push(here);
      for (let a = 0; a < W; a++)
        for (let b = 0; b < H; b++) {
          const lat = lats[a],
            y = ys[b],
            l0 = lat - (station ? 5 : 2),
            y1 = y + (station ? 4.6 : 3.9);
          let c = 0.04 * Math.abs(lat + 12) + 0.1 * Math.max(0, y - 3) + 0.2 * Math.max(0, -15 - lat) + (lat > -8 ? 0.35 : 0);
          if (lat > -9.5 && y < 7.5) c += 1000; // over the road: clear of the lorries
          if (any(i, l0, lat + 2, y - 0.9, y1)) c += 1000;
          for (const [rl, half, r0, r1] of rail(s, lat)) if (l0 < rl + half && lat + 2 > rl - half && y - 0.9 < r1 && y1 > r0) c += 1000;
          if (station) c += 0.5 * Math.max(0, y - 4);
          here[a * H + b] = c;
        }
    }
    const best = [Float64Array.from(cost[0])];
    for (let i = 1; i < n; i++) {
      const prev = best[i - 1],
        now = new Float64Array(W * H),
        from_ = new Int16Array(W * H);
      for (let a = 0; a < W; a++)
        for (let b = 0; b < H; b++) {
          let m = Infinity,
            k = 0;
          for (let da = -2; da <= 2; da++)
            for (let db = -1; db <= 1; db++) {
              const p = a + da,
                q = b + db;
              if (p < 0 || p >= W || q < 0 || q >= H) continue;
              const v = prev[p * H + q] + Math.abs(da) * 0.7 + Math.abs(db) * 0.8;
              if (v < m) {
                m = v;
                k = p * H + q;
              }
            }
          now[a * H + b] = m + cost[i][a * H + b];
          from_[a * H + b] = k;
        }
      best.push(now);
      back[i] = from_;
    }
    let k = 0;
    for (let q = 1; q < W * H; q++) if (best[n - 1][q] < best[n - 1][k]) k = q;
    const way = [];
    let bad = [];
    for (let i = n - 1; i >= 0; i--) {
      way[i] = [lats[Math.floor(k / H)], ys[k % H]];
      if (cost[i][k] >= 1000) bad.push(from + i * STEP);
      if (i) k = back[i][k];
    }
    // ease the corners, then keep every other place: 8 m
    const soft = way.map((_, i) => {
      let l = 0,
        y = 0,
        c = 0;
      for (let d = -2; d <= 2; d++) {
        const p = way[Math.max(0, Math.min(n - 1, i + d))];
        l += p[0];
        y += p[1];
        c++;
      }
      return [+(l / c).toFixed(1), +(y / c).toFixed(1)];
    });
    // columns where there is room for one from the ground to under the deck
    const columns = [];
    let last = -99;
    for (let i = 2; i < n - 2; i++) {
      const s = from + i * STEP,
        [lat, y] = soft[i];
      if (s - last < 24 || (Math.abs(lat) < 9 && s - last < 1e9) || stops.some(st => s > st - 6 && s < st + 6)) continue;
      if (any(i, lat - 0.7, lat + 0.7, -4, y - 1) || rail(s, lat).some(([rl, half]) => Math.abs(rl - lat) < half + 0.7)) continue;
      columns.push(s);
      last = s;
    }
    plan.push({ from, step: 8, way: soft.filter((_, i) => !(i & 1)).flat(), columns });
    out.push(`di ${di}: ${bad.length} of ${n} places blocked ${bad.slice(0, 30).join(' ')}`);
  }
  return out.join('\n') + '\nPLAN ' + JSON.stringify(plan);
}

if (what === 'check') {
  for (let di = 0; di < 3; di++) {
    D.enter(di);
    const path = D.world[di].path,
      rail = others(di, path),
      hit = new Map(),
      // a place is within the room if it is within the train, the deck or a platform there
      room = (s, lat, y) => {
        if (s < 302 || s > path.len - 302) return false; // inside the portals
        const [l, h] = T.at(di, s),
          station = T.STOPS[di].some(st => s > st - T.PLATFORM[0] && s < st + T.PLATFORM[1]);
        return lat > l - (station ? T.PLATFORM[2] : 1.6) && lat < l + 1.6 && y > h - 0.55 && y < h + (station ? 4.3 : 3.75);
      };
    survey(di, D.world[di].group, 0.35, (s, lat, y) => {
      if (room(s, lat, y)) hit.set(Math.round(s / 4) * 4, `${lat.toFixed(1)},${y.toFixed(1)}`);
    });
    for (let s = 302; s <= path.len - 302; s += 2) {
      const [l, h] = T.at(di, s);
      for (const [rl, half, r0, r1] of rail(s, l))
        if (l - 1.6 < rl + half - 0.6 && l + 1.6 > rl - half + 0.6 && h - 0.55 < r1 && h + 3.75 > r0) hit.set(s, 'another railway');
      if (Math.abs(l) < 9.6 && h < 6.5) hit.set(s, 'low over the road');
    }
    out.push(
      `di ${di}: ${Math.round(path.len - 604)} m checked, ${hit.size} places touched ${[...hit].slice(0, 25).map(([s, v]) => s + ':' + v).join(' ')}`,
    );
  }
  return out.join('\n');
}
return 'PART=?';
