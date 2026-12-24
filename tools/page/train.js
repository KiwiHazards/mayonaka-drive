// PORT=8250 node tools/page.mjs OUT page/train.js PART=check|plan|drive|rules|shots ... : the last train (js/train.js, js/districts/tracks.js).
// plan: surveys the three ring districts and prints where the line can run beside them (paste into PLAN in tracks.js).
// check: every triangle of each district against the room the track, train and stations take, the whole way; the line against the other railways.
// drive: every line driven by the automatic driver in the stock car of its class. CRASH=1: it stops dead once. rules: doors, hold, rewind, leaving.
// shots: pictures from the driver's place (W, H from the environment). ONLY=train2 TIMES='[20,45]' for one line at those seconds.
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
    for (let q = o; q && q !== group; q = q.parent) if (!q.visible) return; // the slip roads are shut in an event, and not drawn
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
      if (e > 900 || Math.max(V[a + 1], V[b + 1], V[c + 1]) < 1.4) continue; // the ground: under anything the line does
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
for (let l = -29.5; l <= 6; l += 0.5) lats.push(l);
for (let y = 2; y <= 13; y += 0.5) ys.push(y);

if (what === 'plan') {
  const plan = [];
  for (let di = 0; di < 3; di++) {
    if ('DIS' !== 'D' + 'IS' && +'DIS' !== di) {
      plan.push(null);
      continue;
    }
    D.enter(di);
    const path = D.world[di].path,
      from = 302,
      n = Math.floor((path.len - 604) / STEP) + 1,
      NL = 128,
      occ = new Uint8Array(n * NL * 52);
    survey(di, D.world[di].group, 0.45, (s, lat, y) => {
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
            l0 = lat - (station ? 5 : 1.7),
            y1 = y + (station ? 4.6 : 3.9);
          // Roppongi has no room beside the road: there the line runs over it, and as low as it can so that the train is seen
          let c =
            di === 0
              ? 0.05 * Math.abs(lat - 3.5) + 0.45 * Math.max(0, y - 8) // over the oncoming side: its windows show from our lane
              : 0.04 * Math.abs(lat + 12) + 0.1 * Math.max(0, y - 3) + 0.2 * Math.max(0, -15 - lat) + (lat > -8 ? 0.35 : 0);
          if (lat > -9.5 && y < 7.5) c += 1000; // over the road: clear of the lorries
          if (any(i, l0, lat + 1.7, y - 0.7, y1)) c += 1000;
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
    // the easing can cut a corner into something: there the line goes back to the way first found, which has room to spare
    const blocked = i => {
      const s = from + i * STEP,
        [l, y] = soft[i],
        st = stops.some(st => s > st - T.PLATFORM[0] - 2 && s < st + T.PLATFORM[1] + 2);
      return (l > -9.3 && y < 6.8) || any(i, l - (st ? T.PLATFORM[2] : 1.6), l + 1.6, y - 0.55, y + (st ? 4.3 : 3.75));
    };
    for (let pass = 0; pass < 4; pass++)
      for (let i = 0; i < n; i++)
        if (blocked(i)) for (let j = Math.max(0, i - 1 - pass * 2); j <= Math.min(n - 1, i + 1 + pass * 2); j++) soft[j] = [...way[j]];
    bad = [...Array(n).keys()].filter(blocked).map(i => from + i * STEP);
    // by hand, where the easing is not enough: [s, value, or null for what was found], straight between
    const HAND = {
      1: [
        [0, [[1166, null], [1178, -11.4], [1196, -11.4], [1210, -15], [1220, -15], [1230, -10.6], [1246, -10.4], [1334, -10.4], [1358, null]]],
        [0, [[2130, null], [2150, -11], [2170, -11], [2190, null]]],
        [1, [[1130, null], [1158, 2.4], [1240, 2.4], [1262, null]]],
      ],
    };
    for (const [k, pts] of HAND[di] || []) {
      const base = soft.map(v => [...v]),
        i0 = s => Math.floor((s - from) / STEP),
        val = (s, v) => v ?? base[i0(s)][k];
      pts.slice(1).forEach(([b, vb], n) => {
        const [a, va] = pts[n],
          x = val(a, va),
          y = val(b, vb);
        for (let i = 0; i < soft.length; i++) {
          const q = from + i * STEP;
          if (q >= from + i0(a) * STEP && q <= from + i0(b) * STEP) soft[i][k] = +(x + ((y - x) * (q - a)) / (b - a)).toFixed(2);
        }
      });
    }
    // columns where there is room for one from the ground to under the deck
    const columns = [];
    let last = -99;
    for (let i = 2; i < n - 2; i++) {
      const s = from + i * STEP,
        [lat, y] = soft[i];
      if ((di === 1 && s >= 1140 && s <= 1345) || s - last < 24 || (Math.abs(lat) < 9 && s - last < 1e9) || stops.some(st => s > st - 6 && s < st + 6)) continue;
      if (any(i, lat - 0.7, lat + 0.7, -4, y - 1) || rail(s, lat).some(([rl, half]) => Math.abs(rl - lat) < half + 0.7)) continue;
      columns.push(s);
      last = s;
    }
    // where it is over the road: a frame across, from kerb to kerb, wherever one fits
    const frames = [];
    let prev = -99;
    for (let i = 2; i < n - 2; i++) {
      const s = from + i * STEP,
        [lat, y] = soft[i];
      if (lat < -8 || s - prev < 36 || stops.some(st => s > st - 60 && s < st + 20)) continue;
      if (any(i, -8.3, -7.8, 0.5, y - 0.9) || any(i, 7.8, 8.3, 0.5, y - 0.9) || any(i, -8, 8, y - 1.1, y - 0.6)) continue;
      frames.push(s);
      prev = s;
    }
    plan.push({ from, step: STEP, way: soft.flat(), columns, frames });
    out.push(`di ${di}: ${bad.length} of ${n} places blocked ${bad.slice(0, 30).join(' ')}`);
  }
  return out.join('\n') + '\nPLAN ' + JSON.stringify(plan);
}

if (what === 'probe') {
  D.enter(1);
  const at_ = [1180, 1198, 1208, 1216, 1224, 1240, 1260, 1276], grid_ = at_.map(() => new Set());
  survey(1, D.world[1].group, 0.45, (s, lat, y) => at_.forEach((q, i) => Math.abs(s - q) < 3 && grid_[i].add(Math.round(lat) + ',' + Math.round(y))));
  at_.forEach((q, i) => {
    out.push(`s ${q}: across lat -22..0, up y 13..1`);
    for (let y = 13; y >= 1; y--) out.push(y.toString().padStart(2) + ' ' + Array.from({ length: 23 }, (_, k) => (grid_[i].has(k - 22 + ',' + y) ? '#' : '.')).join(''));
  });
  return out.join('\n');
}
if (what === 'check') {
  // our own gates and frames: what stands or hangs on or beside the road
  const scene = new THREE.Scene(),
    paths = [0, 1, 2].map(di => (D.enter(di), D.world[di].path)),
    rails = T.createRailway({ E: { scene, S: { di: 0, s: 1000 } } });
  for (let di = 0; di < 3; di++) {
    if ('DIS' !== 'D' + 'IS' && +'DIS' !== di) continue;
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
    const gates = Object.values(T.STATIONS).filter(q => q.di === di).map(q => q.s),
      frames = T.PLAN[di].frames || [],
      // where their posts stand and their beams hang
      posts = (s, lat, y) => {
        const x = Math.abs(lat);
        if (gates.some(g => Math.abs(s - g) < 0.6)) return (x > 7.75 && x < 8.25 && y < 6.6) || (x <= 7.75 && y > 3.9 && y < 6.2);
        return frames.some(f => Math.abs(s - f) < 0.6 && ((x > 7.8 && x < 8.3 && y < T.at(di, f)[1] - 0.55) || (x <= 7.8 && Math.abs(y - (T.at(di, f)[1] - 0.95)) < 0.3)));
      };
    survey(di, D.world[di].group, 0.45, (s, lat, y) => {
      if (room(s, lat, y)) hit.set(Math.round(s / 4) * 4, `${lat.toFixed(1)},${y.toFixed(1)}`);
      if (posts(s, lat, y)) hit.set(Math.round(s), `post or beam ${lat.toFixed(1)},${y.toFixed(1)}`);
    });
    // and the lowest thing of ours over the road itself (a lorry is under 3.6 m)
    D.enter(di);
    let low = 99,
      inner = 99;
    T.STOPS[di].forEach((_, n) => {
      const ids = Object.keys(T.STATIONS).filter(id => T.STATIONS[id].di === di);
      rails.show({ line: { stops: ids } });
      rails.draw({ E: { S: { di, s: 1000 } }, paths, g0: 0, off: R.OFF, loop: R.LAP, mode: 'run' }, 0, 0, n);
      const root = scene.children[0];
      root.updateMatrixWorld(true);
      survey(di, root, 0.3, (s, lat, y) => {
        if (s < 302 || s > path.len - 302) return;
        if (Math.abs(lat) < 7.75 && y > 1.4) low = Math.min(low, y);
        else if (y > 1.4) inner = Math.min(inner, Math.abs(lat));
      });
    });
    out.push(`di ${di}: ${gates.length} gates, ${frames.length} frames; lowest of ours over the road ${low.toFixed(2)} m, nearest beside it ${inner.toFixed(2)} m from the middle`);
    for (let s = 302; s <= path.len - 302; s += 2) {
      const [l, h] = T.at(di, s);
      for (const [rl, half, r0, r1] of rail(s, l))
        if (l - 1.6 < rl + half - 0.6 && l + 1.6 > rl - half + 0.6 && h - 0.55 < r1 && h + 3.75 > r0) hit.set(s, 'another railway');
      if (Math.abs(l) < 9.2 && h < 6.5) hit.set(s, 'low over the road');
    }
    out.push(
      `di ${di}: ${Math.round(path.len - 604)} m checked, ${hit.size} places touched ${[...hit].slice(0, 25).map(([s, v]) => s + ':' + v).join(' ')}`,
    );
  }
  return out.join('\n');
}
// ---------------------------------------------------------------- in the game
const { profile } = await import('./js/drive.js'),
  C2 = C;
window.D_ = D;
eval(PILOT);
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.career.state.fans = 1e6;
C.enterMode();
S.run = true;
C.save = () => {};
const pops = [];
C.E.pop = t => pops.push(t);
let res = null;
C.E.showResults = (e, r) => (res = r);
const read = C.read.bind(C),
  prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 }),
  trains = EVENTS.filter(e => e.type === 'train'),
  only = 'ONLY';
const drive = () => {
  if ('THIN' === '0') for (const t of D.traffic()) t.on = false;
  window.pilot(C, S, { prof, k: +'KK' || 0.9 });
};
/** A stock car of the class the line's timetable is set for */
const car = e => {
  const id = { B: 'suisei', A: 'raiden', S: 'gekko' }[R.LINES[e.line].cls];
  C.career.owns(id) || C.career.addCar(id);
  C.career.state.current = id;
  return id;
};
const begin = e => {
  delete C.read;
  C.roam();
  res = null;
  const id = car(e);
  C.fit();
  C.start(e.id);
  C._pf = null;
  return id;
};
const run = (sec, f) => step(sec, {}, () => (C.mode !== 'done' && drive(), f?.()));
if (what === 'pace') {
  // no doors: when the automatic driver gets to each station, against the reference time the doors are made from
  for (const e of trains) {
    const par = R.distances({ line: e.line, di: e.di, s: e.s }).map((d, i) => C.career.parFn({ ...e, id: `${e.id}:${i}`, dist: d }, R.LINES[e.line].cls));
    for (const nos of [false]) {
      const id = begin(e);
      C.train.run.legs = par.map(() => 1e9);
      let t = 0;
      const made = [];
      while (!res && t < 300 && C.train) {
        step(1, {}, () => C.mode !== 'done' && (drive(), C.train && made.splice(0, 9, ...C.train.run.made)));
        t++;
      }
      out.push(`${e.id} ${id} par ${par.map(v => v.toFixed(1)).join(' ')}\n  reached ${made.map(v => v.toFixed(1)).join(' ')}\n  ratio ${made.map((v, i) => (v / par[i]).toFixed(3)).join(' ')}`);
    }
  }
  return out.join('\n');
}
if (what === 'drive') {
  for (const e of trains) {
    if (only !== 'ON' + 'LY' && only !== e.id) continue;
    const id = begin(e),
      T0 = () => C.train.run.d.map((_, i) => +C.train.run.close(i).toFixed(1)),
      dist = C.train.run.d;
    let t = 0,
      crashed = false,
      worst = 1e9,
      gaps = [];
    while (!res && t < 300) {
      run(1, () => {
        if ('CRASH' === '1' && !crashed && C.mode === 'run' && C.time > 30) {
          crashed = true;
          C.body.u = 0; // as into a wall: stopped dead
          C.body.w = 0;
        }
      });
      t++;
      if (C.train && C.mode === 'run') gaps.push(Math.round(C.train.run.nose(C.time) - C.gone));
    }
    const made = C.train.run.made;
    out.push(
      `${e.id} ${id} ${res?.medal ?? 'none'} score ${res?.score} time ${C.time.toFixed(1)} made ${made.length}/${dist.length}${res?.why ? ' (' + res.why + ')' : ''}\n  doors ${T0().join(" ")}\n  reached ${made.map(x => x.toFixed(1)).join(' ')}\n  spare ${made.map((x, i) => C.train.run.spare(i).toFixed(1)).join(' ')}\n  train ahead by (every 5 s) ${gaps.filter((_, i) => i % 5 === 4).join(' ')}`,
    );
  }
  return out.join('\n');
}
if (what === 'record') {
  // careful: takes bends at the speed their real curve allows, as somebody who does not use the whole road does
  const careful = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95, line: 1 });
  // how far the car has got, twice a second, with the doors left open for ever: tools/train-fit.mjs works out doors and train from it.
  // KS='[0.85,0.9]' paces, SEEDS='[1,2,3,4]', THIN=1 with traffic, DRIVER=racer or pilot
  eval(RACER);
  const rows = [];
  for (const e of trains) {
    if (only !== 'ON' + 'LY' && only !== e.id) continue;
    for (const k of JSON.parse('KS'))
      for (const seed of JSON.parse('SEEDS')) {
        let n = seed * 7919 + e.chapter;
        Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
        begin(e);
        C.train.run.step = () => null;
        const d = C.train.run.d,
          gone = [],
          made = [];
        let i = 0,
          still = 0,
          back = 0,
          backed = 0;
        while (C.mode !== 'done' && made.length < d.length && i < 24000) {
          step(1 / 60, {}, () => {
            if ('THIN' === '0') for (const t of D.traffic()) t.on = false;
            window['DRIVER'](C, S, { prof: careful, k, lane: l => Math.min(l, -1.6) }); // careful: keeps to our own lanes
            // the driver has no reverse of its own: stood against something, it backs off as anybody would
            still = C.mode === 'run' && C.body.speed < 3 && !back ? still + 1 / 60 : 0;
            if (still > 1.5) ((back = 1.6), (still = 0), backed++);
            if (back > 0) {
              back = Math.max(0, back - 1 / 60);
              const i_ = C.inp;
              C.read = () => Object.assign(i_, { steer: Math.max(-1, Math.min(1, C.body.psi * 2)), gas: 0, brake: 1, hand: 0, up: 0, down: 0, nos: 0 });
            }
          });
          if (C.mode !== 'run') continue;
          if (C.gone >= d[made.length]) made.push(+C.time.toFixed(2));
          if (i++ % 30 === 0) gone.push(Math.round(C.gone));
          if ('SLOWLOG' === '1' && i % 60 === 1 && C.time > 8 && C.body.speed < 14) {
            const b = C.body;
            out.push(`${C.time.toFixed(0)} v ${b.speed.toFixed(0)} di ${S.di} s ${b.s.toFixed(0)} lat ${b.lat.toFixed(1)} psi ${b.psi.toFixed(2)} | ${D.traffic().filter(t => t.on && Math.abs(t.s - b.s) < 30).map(t => `[${(t.s - b.s).toFixed(0)} ${t.lat.toFixed(1)} v${t.v.toFixed(0)} len${t.len.toFixed(0)}]`).join('')}`);
          }
        }
        const par = d.map((dist, j) => +C.career.parFn({ ...e, id: `${e.id}:${j}`, dist }, R.LINES[e.line].cls).toFixed(1));
        rows.push({ id: e.id, k, seed, thin: 'THIN' === '0' ? 0 : 1, driver: 'DRIVER', par, made, gone, backed });
        delete C.read;
      }
  }
  return out.join('\n') + '\nREC ' + JSON.stringify(rows);
}
if (what === 'rules') {
  // rewind takes the train back with the clock, forgets a station, and it can be made again; quitting leaves nothing behind
  const ok = (v, what_) => out.push(`${v ? 'ok  ' : 'FAIL'} ${what_}`),
    e = trains[0];
  begin(e);
  const nose = () => C.train.run.nose(C.time);
  // to just before the first station, then over it
  while (C.mode !== 'done' && C.gone < C.train.run.d[0] - 120) run(0.2);
  const before = { t: C.time, gone: C.gone, nose: nose() };
  while (C.mode === 'run' && !C.train.run.made.length) run(0.2);
  ok(C.train.run.made.length === 1, `station 1 made at ${C.train.run.made[0]?.toFixed(2)}`);
  run(1);
  const R_ = C.rewind,
    score = C.score;
  delete C.read;
  C.read = read;
  D.held.rew = true;
  for (let i = 0; i < 600 && C.time > before.t - 0.5; i++) step(1 / 60);
  D.held.rew = false;
  step(2);
  ok(C.time < before.t + 2.5 && C.train.run.made.length === 0, `after rewinding to ${C.time.toFixed(2)} the station is forgotten, score ${score.toFixed(1)} to ${C.score.toFixed(1)}`);
  ok(Math.abs(nose() - C.train.run.nose(C.time)) < 0.01 && C.score === 0, 'the train is where the clock says and nothing is scored');
  while (C.mode === 'run' && !C.train.run.made.length) run(0.2);
  ok(C.train.run.made.length === 1 && R_.uses > 0, `made again at ${C.train.run.made[0]?.toFixed(2)}, rewinds left ${R_.uses}`);
  const scene = () => {
    let n = 0;
    D.S.camp && C.E.scene.traverse(o => o.visible && o.isInstancedMesh && o.count === 7 && n++);
    return n;
  };
  const rootShown = () => C.E.scene.children.filter(o => o.visible && o.children.some(c => c.isInstancedMesh && c.count === 84)).length;
  ok(rootShown() === 1, 'the train is in the scene');
  delete C.read;
  C.roam();
  ok(!C.train && rootShown() === 0 && !C.hud().train, 'after leaving: no train, no line of stations');
  begin(e);
  ok(C.train.run.made.length === 0 && rootShown() === 1, 'starting again starts clean');
  return out.join('\n');
}
if (what === 'way') {
  // the whole way in pictures: the player put every STEPM metres, the train beside, from behind the car
  window.keepui = false;
  const e = trains[2];
  begin(e);
  while (C.mode === 'grid') run(0.2);
  for (let di = 0; di < 3; di++) {
    const len = [2220, 2520, 2580][di];
    for (let s = 400; s < len - 340; s += 200) {
      C.E.enter(di);
      C.body.place(s, -2.1, 0);
      C.train.run.nose = () => (((C.G(di, s + 70) - C.g0) % C.loop) + C.loop) % C.loop;
      C.sync(0);
      for (let i = 0; i < 20; i++) D.pose(1 / 30);
      C.train.draw();
      D.frame(0.016, true);
      await snap(`way-${di}-${String(s).padStart(4, '0')}`);
      out.push(`${di}:${s}`);
    }
  }
  return out.join(' ');
}
if (what === 'station') {
  // each station from the car, coming up to it
  window.keepui = false;
  const e = trains[2];
  begin(e);
  while (C.mode === 'grid') run(0.2);
  const line = R.LINES[e.line].stops;
  for (const id of line) {
    const q = R.STATIONS[id];
    C.E.enter(q.di);
    C.body.place(q.s - 45, -4, 0);
    C.train.run.made = Array(line.indexOf(id)).fill(0);
    C.train.run.nose = () => (((C.G(q.di, q.s + 14) - C.g0) % C.loop) + C.loop) % C.loop;
    C.train.run.doors = () => 1;
    C.sync(0);
    for (let i = 0; i < 20; i++) D.pose(1 / 30);
    C.train.draw();
    D.frame(0.016, true);
    await snap(`stop-${id}`);
    const root = C.E.scene.children.find(o => o.children.some(c => c.isInstancedMesh && c.count === 84));
    const THREE = await import('./vendor/three.module.min.js').catch(() => null);
    out.push(
      `${id} car ${D.S.s.toFixed(0)} di ${D.S.di} root ${root?.visible} ` +
        root.children
          .filter(o => o.type === 'Group')
          .map(o => `${o.visible ? '+' : '-'}${o.children.map(c => `${c.type}:${c.geometry?.attributes.position.count ?? c.children?.length}${c.geometry ? (c.geometry.computeBoundingBox(), '@' + c.geometry.boundingBox.min.toArray().map(Math.round) + '/' + C.path.pos(q.s, -14).toArray?.().map(Math.round)) : ''}`).join(' ')}`)
          .join(' | ') + '\n',
    );
  }
  return out.join(' ');
}
if (what === 'shots') {
  window.keepui = false;
  const e = trains.find(q => q.id === (only === 'ON' + 'LY' ? 'train2' : only));
  begin(e);
  const at = JSON.parse('TIMES');
  for (const t of at) {
    while (C.mode === 'grid' && t > 0) run(0.2);
    while (C.mode === 'run' && C.time < t) run(0.2);
    D.menu().hud(C.hud());
    D.frame(0.016, true);
    await photo(`${e.id}-${t}`);
    out.push(`${e.id} t ${t}: di ${S.di} s ${S.s.toFixed(0)} mode ${C.mode} train nose-you ${(C.train.run.nose(Math.max(0, C.train.time)) - C.gone).toFixed(0)}`);
  }
  return out.join('\n');
}
return 'PART=?';
