{
  const A = Art, { mk, R, hash, add, glow } = A, $ = id => document.getElementById(id), P = Music.P, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = $('road'), g = cv.getContext('2d'), [B, b] = mk(8, 8), [T, tg] = mk(210, 90), stage = $('stage');
  const PXK = 3.1, KERB = .8, ZLEN = 15500; // road pixels per second per km/h, roadside parallax, length of a district
  const ZONES = [
    { jp: '六本木', en: 'Roppongi', road: 'Gaien-Higashi Street', sky: [[0, '#0b0d2b'], [.35, '#1b1c4d'], [.62, '#4a2a62'], [.82, '#8f3f66'], [1, '#d9695c']], lamp: '#ffd79a', gap: 250, limit: 50 },
    { jp: '首都高 新宿', en: 'Shinjuku', road: 'Shuto Expressway Route 4', sky: [[0, '#08142f'], [.4, '#123258'], [.7, '#23607a'], [.88, '#5b8a8c'], [1, '#e0a878']], lamp: '#ffa23e', gap: 210, limit: 80 },
    { jp: 'レインボーブリッジ', en: 'Tokyo Bay', road: 'Rainbow Bridge, Route 11', sky: [[0, '#070d2a'], [.4, '#152a5c'], [.7, '#3a4c86'], [.88, '#9a6590'], [1, '#f29a86']], lamp: '#d8ffe6', gap: 240, limit: 80 }];
  const S = { D: 900, v: 0, target: 0, zone: 0, lane: 1, want: 1, ly: 1, run: false, rain: 0, wantRain: false, paint: 0, clock: 7, t: 0, sig: 0 };
  try { const o = JSON.parse(localStorage.mayonaka || '{}'); if (o.paint in A.PAINT) S.paint = o.paint; S.wantRain = !!o.rain; if (o.vol >= 0 && o.vol <= 1) $('vol').value = o.vol * 100; } catch { }
  const save = () => { try { localStorage.mayonaka = JSON.stringify({ paint: S.paint, rain: S.wantRain, vol: $('vol').value / 100 }); } catch { } };

  let W, H, yR, rh, tl, L = {}, skies = [], car, cars = [], traffic = [], drops = [], splash = [], tun, asphalt, wetN;
  const tunLen = () => Math.max(2500, W * 3.4), cyc = () => ZLEN + tunLen();
  const mod = (a, n) => ((a % n) + n) % n;

  function size() {
    const d = devicePixelRatio || 1, w = stage.clientWidth * d, h = stage.clientHeight * d; if (!w || !h) return;
    const s = Math.max(1, Math.round(Math.min(h / 262, w / 215))); W = Math.ceil(w / s); H = Math.ceil(h / s);
    if (cv.width === W && cv.height === H) return;
    cv.width = B.width = W; cv.height = B.height = H; cv.style.width = W * s / d + 'px'; cv.style.height = H * s / d + 'px'; g.imageSmoothingEnabled = b.imageSmoothingEnabled = false;
    rh = Math.round(Math.max(64, Math.min(120, 68 + (H - 265) * .3))); yR = H - rh; skies = []; L.tower = A.tokyoTower(L.th = Math.max(90, Math.min(200, yR - 46))); tun = tunnel(); road();
    drops = Array.from({ length: W * H / 900 | 0 }, () => [Math.random() * W * 1.3, Math.random() * H, .6 + Math.random() * .7]);
  }
  function sky(z) {
    if (skies[z]) return skies[z]; const [c, q] = mk(W, yR); A.grad(q, W, yR, ZONES[z].sky, 22); const r = A.rng(z * 7 + 3);
    for (let i = 0; i < W * yR / 1100; i++) { const y = r() ** 1.6 * yR * .6; R(q, r() * W, y, 1, 1, r() < .3 ? '#ffffff' : A.mix(ZONES[z].sky[1][1], '#ffffff', .45)); }
    const mx = W * (z === 0 ? .53 : z === 1 ? .2 : .3) | 0, my = Math.max(26, yR * (H > W ? .34 : .2)) | 0; add(q, glow(58, '#8a86c8', .42), mx, my); A.disc(q, mx, my, 13, '#fff1cf'); A.disc(q, mx - 3, my + 1, 10, '#ffe3ae'); for (const [x, y, w] of [[-6, -4, 5], [2, 3, 6], [-3, 6, 4], [4, -6, 3]]) R(q, mx + x, my + y, w, 2, '#efc793');
    for (let k = 0; k < 7; k++) { const cx = r() * W, cy = yR * (.12 + r() * .5), cw = 40 + r() * 90, col = A.mix(ZONES[z].sky[2][1], ZONES[z].sky[4][1], .12 + cy / yR * .4); for (let y = 0; y < 5; y++) for (let x = 0; x < cw; x++) { const e = 1 - Math.abs(x / cw * 2 - 1), v = e * (1 - Math.abs(y - 2) / 3.2) * 1.2; if (v > A.BAYER[(y & 3) * 4 + (x + (cx | 0) & 3)]) R(q, cx + x, cy + y, 1, 1, col); } }
    return skies[z] = c;
  }
  function road() {
    const w = 512; let q;[asphalt, q] = mk(w, rh); const r = A.rng(12), base = ['#1d1a30', '#24203a']; A.grad(q, w, rh, [[0, '#2b2643'], [.5, '#221e38'], [1, '#151225']], 8);
    for (let i = 0; i < w * rh / 26; i++) R(q, r() * w, r() * rh, 1 + r() * 2, 1, r() < .5 ? '#322c4c' : '#17142a');
    wetN = Array.from({ length: rh }, () => r());
  }
  function tunnel() {
    const [c, q] = mk(180, yR), y0 = yR - 92; A.grad(q, 180, yR, [[0, '#1c1214'], [Math.max(.02, (y0 - 14) / yR), '#5a2f1c'], [y0 / yR, '#a65c26'], [(y0 + 24) / yR, '#d98a3c'], [1, '#8a4c2c']], 16);
    for (let y = y0 + 22; y < yR - 10; y += 9) R(q, 0, y, 180, 1, '#9a5a2c'); for (let x = 0; x < 180; x += 15) R(q, x, y0 + 22, 1, yR, '#9a5a2c'); R(q, 0, y0 + 20, 180, 2, '#f8c070'); R(q, 0, yR - 14, 180, 14, '#4a2a26'); R(q, 0, yR - 14, 180, 2, '#c87c40'); R(q, 0, yR - 5, 180, 5, '#241722');
    for (const x of [18, 108]) { add(q, glow(46, '#ffb040', .8, .6), x + 17, y0 + 4); R(q, x, y0, 34, 5, '#fff4c8'); R(q, x, y0 - 2, 34, 2, '#5c3420'); } for (let x = 0; x < 180; x += 45) R(q, x, 0, 3, y0 - 12, '#2a1a18');
    R(q, 84, yR - 52, 18, 12, '#e8fff0'); R(q, 85, yR - 51, 16, 10, '#18a060'); R(q, 91, yR - 50, 2, 2, '#fff'); A.line(q, 91, yR - 47, 94, yR - 44, '#fff'); A.line(q, 91, yR - 47, 88, yR - 44, '#fff'); R(q, 90, yR - 48, 4, 1, '#fff'); return c;
  }
  function build() {
    const s = (w, h, seed, o) => A.skyline(w, h, seed, o);
    L.r0 = s(900, 110, 5, { w: [16, 38], h: [34, 104], walls: ['#3a3468', '#453a70', '#4b3a66'], haze: '#93456c', hz: .3, mist: .8, dens: .4, fade: .35, rim: '#ff9e7a' });
    L.r1 = s(1300, 138, 22, { w: [24, 52], h: [46, 130], walls: ['#2c2852', '#382a50', '#2a2f5a'], haze: '#7a3a60', hz: .1, mist: .6, dens: .5, gap: 26 }); L.street = A.street(2300, 210);
    L.s0 = s(900, 120, 9, { w: [14, 34], h: [30, 110], walls: ['#2b5570', '#32607a', '#3a5f78'], haze: '#5b8a8c', hz: .25, mist: .8, dens: .4, fade: .35 }); L.tocho = A.tocho(); L.cocoon = A.cocoon();
    L.s1 = s(1500, 138, 31, { w: [30, 64], h: [40, 128], walls: ['#1c3350', '#22304e', '#2a3a58', '#342f50'], haze: '#2f6478', hz: .06, mist: .55, dens: .5, gap: 34 });
    { const q = L.s1.c.getContext('2d'); for (const [x, y, t, fg, bg] of [[120, 46, '東京電子', '#ffffff', '#c8283c'], [470, 34, 'サウンド', '#ffe45e', '#1a4a9a'], [800, 52, '麦酒', '#fff2c8', '#b8641c'], [1130, 40, 'カメラ', '#ff6a5a', '#fff4dc']]) { const e = A.sign(q, x, y, t, { fg, bg, lit: 1, p: 6 }); add(q, glow(e.w * .9, bg, .4), x + e.w / 2, y + e.h / 2); for (let k = 6; k < e.w; k += 12) R(q, x + k, y + e.h, 1, 9, '#7a88a8'); } }
    L.b0 = s(1200, 78, 14, { w: [12, 30], h: [12, 76], walls: ['#2b3468', '#343a72', '#3c3a70'], haze: '#8a6090', hz: .22, mist: .6, dens: .55, fade: .25, shape: t => .45 + .55 * Math.abs(Math.sin(t * 9)) });
    L.miniTower = A.tokyoTower(74); L.train = A.train(); L.boat = A.boat(); L.gan = [['新宿', 'Shinjuku'], ['芝公園', 'Shibakoen'], ['銀座', 'Ginza'], ['渋谷', 'Shibuya']].map(x => A.hwSign(...x)); A.props();
    const tax = { hi: '#fff3b0', a: '#f4b83a', b: '#c97f30', c: '#7e4634', lo: '#46283a' }, blk = { hi: '#a8a4cc', a: '#3c3a5a', b: '#2a2744', c: '#1c1930', lo: '#120f22' };
    cars = [Object.assign(A.sedan(tax, { taxi: 1, stripe: '#d8322c' }), { v: [44, 62] }), Object.assign(A.sedan(blk), { v: [52, 76] }), Object.assign(A.kei(), { v: [40, 54] }), Object.assign(A.dekotora(), { v: [42, 56] }), Object.assign(A.coupe(A.PAINT[2]), { v: [60, 92] })];
    paint();
  }
  const paint = () => { car = A.coupe(A.PAINT[S.paint]); };

  const tile = (q, l, off, y) => { let x = -Math.round(mod(off, l.w)); for (; x < W; x += l.w) if (x + l.w > 0) q.drawImage(l.c, x, y - l.h); };
  function each(off, gap, pad, fn) { const a = Math.floor((off - pad) / gap), z = Math.ceil((off + W + pad) / gap); for (let i = a; i <= z; i++) fn(i, Math.round(i * gap - off)); }
  const beacon = (l, off, y) => { if (calm || S.t % 2 < 1) for (const [x, by] of l.beacons) { const sx = mod(x - off, l.w); if (sx < W) R(b, sx, y - l.h + by, 2, 2, '#ff4a4a'); } };

  function lampX(z, off) { const o = []; each(off, ZONES[z].gap, 80, (i, x) => o.push(x + 40)); return o; }
  function backdrop(z, loc) {
    const Z = ZONES[z], K = loc * KERB, base = yR - 7; b.drawImage(sky(z), 0, 0);
    { const px = mod(S.t * 7, W + 300) - 60, py = yR * .13; if (S.t % 1.4 < .2) R(b, px, py, 2, 1, '#ffffff'); if ((S.t + .7) % 1.4 < .2) R(b, px - 5, py, 1, 1, '#ff5a5a'); } // plane into Haneda
    if (z === 0) {
      tile(b, L.r0, loc * .025, base - 18); beacon(L.r0, loc * .025, base - 18);
      const tx = W * (W < 330 ? .56 : .74) - loc * .021, ty = base - 26; add(b, glow(104, '#ff7a36', .5), tx + 46, ty - 78); b.drawImage(L.tower, tx | 0, ty - L.th - 4); if (S.t % 2.4 < 1.2) R(b, (tx | 0) + 45, ty - L.th - 4, 3, 2, '#ff5a4a');
      tile(b, L.r1, loc * .1, base - 4 + 26); const so = loc * .42; tile(b, L.street, so, base);
      if (!calm) L.street.flick.forEach((f, i) => { const n = S.t * (7 + i) | 0; if (hash(n + i * 91) < .05 + (hash((S.t * .4 | 0) + i * 7) < .2 ? .4 : 0)) { const x = mod(f.x - so, L.street.w); if (x < W) { b.globalAlpha = .62; R(b, x + 1, base - 210 + f.y + 1, f.w - 2, f.h - 2, '#120a18'); b.globalAlpha = 1; } } });
      R(b, 0, base, W, 7, '#5a4a62'); R(b, 0, base, W, 1, '#8a7488'); R(b, 0, yR - 2, W, 2, '#a89aa4');
      each(K * .8, 97, 60, (i, x) => { const h = hash(i * 3.3), y = base + 4; if (h < .2) { add(b, glow(34, '#fff0c0', .4), x + 15, y - 14); b.drawImage(A_.vend, x, y - 34); } else if (h < .3) { add(b, glow(32, '#c8ffe0', .4), x + 10, y - 22); b.drawImage(A_.booth, x, y - 44); } else if (h < .55) b.drawImage(A_.tree, x, y - 74);
        const n = hash(i * 7.1) * 4 | 0; for (let k = 0; k < n; k++) { const s = hash(i * 13 + k), dir = s < .5 ? 1 : -1, pxx = x + 30 + k * 13 + mod(S.t * dir * (5 + s * 5), 60) | 0, step = S.t * 4 + k & 1, im = A_.people[(i * 5 + k * 3 & 7) % 6][calm ? 0 : step]; b.save(); if (dir < 0) { b.translate(pxx + 8, 0); b.scale(-1, 1); b.drawImage(im, 0, y - 23 + k % 3); } else b.drawImage(im, pxx, y - 23 + k % 3); b.restore(); if (S.rain > .3) b.drawImage(A_.umb[(i + k & 3)], pxx - 4, y - 31 + k % 3); } });
      each(K, 26, 30, (i, x) => { R(b, x, yR - 13, 2, 12, '#f1ece6'); R(b, x, yR - 13, 1, 12, '#a39cae'); R(b, x + 2, yR - 12, 24, 2, '#e4dde0'); R(b, x + 2, yR - 7, 24, 1, '#b4abba'); });
    } else if (z === 1) {
      tile(b, L.s0, loc * .025, base - 20); beacon(L.s0, loc * .025, base - 20); const tx = W * .62 - loc * .022; b.drawImage(L.cocoon, tx + 150 | 0, Math.max(12, base - 190)); add(b, glow(96, '#5c9ad8', .3), tx + 52, base - 110); const ty = Math.max(8, base - 182); b.drawImage(L.tocho, tx | 0, ty); if (S.t % 2 < 1) for (const k of [14, 40, 62, 88]) R(b, (tx | 0) + k, ty, 2, 2, '#ff4a4a');
      tile(b, L.s1, loc * .13, base + 4); beacon(L.s1, loc * .13, base + 4);
      const vy = base - 34, vo = loc * .3; R(b, 0, vy, W, 8, '#46546e'); R(b, 0, vy, W, 1, '#9fb4c4'); R(b, 0, vy + 8, W, 2, '#1a2438'); each(vo, 92, 40, (i, x) => { R(b, x, vy + 8, 13, 40, '#38445e'); R(b, x + 10, vy + 8, 3, 40, '#5c6c86'); R(b, x + 30, vy - 30, 1, 30, '#6d7f96'); R(b, x + 30, vy - 29, 14, 1, '#6d7f96'); }); R(b, 0, vy - 31, W, 1, '#33445c');
      const trx = mod(S.t * 105, 2600) - 720 - vo % 1; if (trx < W) { b.drawImage(L.train, trx | 0, vy - 28); for (let k = 0; k < 708; k += 59) add(b, glow(24, '#fff0b0', .22), trx + k + 30, vy - 15); }
      const by = yR - 26; R(b, 0, by, W, 26, '#77808f'); R(b, 0, by, W, 2, '#c4c6c4'); R(b, 0, by + 2, W, 1, '#4d566a'); R(b, 0, yR - 5, W, 5, '#474c62'); each(K, 48, 50, (i, x) => { R(b, x, by + 3, 1, 23, '#525b70'); R(b, x + 6, by + 14, 3, 3, '#ffb84a'); R(b, x + 24, by - 15, 1, 15, '#8a94a4'); }); R(b, 0, by - 15, W, 1, '#a4aeb8'); R(b, 0, by - 8, W, 1, '#76808f');
      for (const lx of lampX(1, K)) add(b, glow(74, '#ff9a34', .5, .5), lx + 16, yR - 15);
    } else {
      const hz = yR - 58, wo = loc * .02; tile(b, L.b0, wo, hz); beacon(L.b0, wo, hz); const mx = W * .52 - loc * .013; add(b, glow(50, '#ff7a36', .5), mx + 46, hz - 40); b.drawImage(L.miniTower, mx | 0, hz - 78);
      wheel(Math.max(W * .84, W * .52 + 128) - loc * .017 | 0, hz - 41, 37);
      R(b, 0, hz, W, 60, '#1a2450'); for (let y = 0; y < 52; y++) { const sy = hz - 1 - y * 2; if (sy < 0) break; b.globalAlpha = .62 - y * .006; b.drawImage(B, 0, sy, W, 1, Math.round(Math.sin(y * 1.1 + S.t * 2.2) * (1 + y * .07)), hz + y, W, 1); } b.globalAlpha = 1;
      for (let i = 0; i < W / 7; i++) { const y = hash(i * 3) * 50, x = mod(hash(i) * W * 2 - loc * (.02 + y * .003) + Math.sin(S.t + i) * 2, W); if (hash(i + (S.t * 3 | 0)) < .6) R(b, x, hz + 2 + y, 3 + y * .12, 1, i % 3 ? '#5a6aa8' : '#f0b0a0'); }
      for (let i = 0; i < 3; i++) { const p = .07 + i * .035, bx = mod(120 + i * 330 - loc * p + S.t * 3, 1100) - 90 | 0, y = hz + 12 + i * 9; add(b, glow(36, '#ff8a3a', .5, .5), bx + 34, y + 2); b.drawImage(L.boat, bx, y - 14); for (let k = 0; k < 7; k++) R(b, bx + 12 + k * 6 + Math.sin(S.t * 3 + k) * 1.5, y + 9 + (k % 3), 3, 1, '#ff9a5a'); }
      const TW = 1500, dk = yR - 13, H0 = Math.min(yR - 30, 190); // the bridge we are on
      each(K, TW, 80, (i, x) => { for (const o of [0, 32]) { R(b, x + o, 0, 13, dk + 6, o ? '#dfe6ea' : '#a8b3c8'); R(b, x + o, 0, 4, dk + 6, o ? '#a4b0c4' : '#76839f'); R(b, x + o + 12, 0, 1, dk + 6, '#ffffff'); } for (let y = dk - H0 + 20; y < dk; y += 62) { R(b, x + 13, y, 19, 12, '#b9c4d2'); R(b, x + 13, y, 19, 1, '#ffffff'); } add(b, glow(80, '#b8ffe0', .34), x + 22, dk - 60); });
      const cab = u => { const m = mod(u, TW) / TW * 2 - 1; return dk - 22 - m * m * H0; }; for (let x = -1; x < W; x++) { const y = cab(x + K), n = cab(x + 1 + K), u = Math.floor(x + K); R(b, x, Math.min(y, n), 1, Math.max(3, Math.abs(n - y) + 2), '#c3cedb'); if (mod(u, 26) === 0) { R(b, x, y, 1, dk - y, '#8d9ab4'); } if (mod(u, 13) === 0) { R(b, x, y - 2, 2, 2, '#f4fff6'); add(b, glow(7, '#a0ffd0', .7), x + 1, y - 1); } }
      R(b, 0, dk, W, 13, '#8c97ac'); R(b, 0, dk, W, 2, '#eef4f4'); R(b, 0, dk + 9, W, 4, '#4c5674'); each(K, 14, 20, (i, x) => R(b, x, dk + 2, 2, 8, '#5b6784'));
    }
    lamps(z, K);
    if (z === 1) each(K, 1700, 300, (i, x) => { const im = L.gan[mod(i, 4)], y = yR - 128; R(b, x, y - 8, 5, 134, '#8b97a4'); R(b, x + 4, y - 8, 1, 134, '#dbe4e8'); R(b, x - im.width - 6, y + 4, im.width + 12, 3, '#8b97a4'); b.drawImage(im, x - im.width - 4, y - 6); add(b, glow(60, '#50c090', .25), x - im.width / 2, y + 18); });
  }
  function wheel(x, y, r) { // big wheel on the far shore, lights chasing round
    if (x < -60 || x > W + 60) return; A.line(b, x, y, x - 17, y + r + 5, '#aab0d8'); A.line(b, x, y, x + 17, y + r + 5, '#aab0d8'); const a0 = S.t * .06, cols = ['#ff5a7e', '#ffd25e', '#6ff0d0', '#6fa8ff'], ph = S.t * 1.3 | 0; add(b, glow(r + 16, cols[ph & 3], .34), x, y);
    for (let i = 0; i < 20; i++) { const a = a0 + i * Math.PI / 10, c = Math.cos(a), s = Math.sin(a); if (i % 2 === 0) A.line(b, x + c * 5, y + s * 5, x + c * (r - 3), y + s * (r - 3), A.mix(cols[(i >> 1) + ph & 3], '#303a70', .5)); R(b, x + c * r - 1, y + s * r - 1, 3, 3, cols[i + ph & 3]); }
    for (let i = 0; i < 90; i++) { const a = i * Math.PI / 45; R(b, x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4), 1, 1, cols[(i / 6 | 0) + ph & 3]); } A.disc(b, x, y, 4, '#fff4d8');
  }
  function lamps(z, K) {
    const Z = ZONES[z], h = z === 0 ? 92 : 112; for (const x of lampX(z, K)) { const y = yR - h; R(b, x, y + 4, 3, h - 5, '#5b5872'); R(b, x + 2, y + 4, 1, h - 5, '#a7a3b8'); R(b, x - 1, yR - 14, 5, 12, '#4a465e'); R(b, x, y + 2, 22, 2, '#8d89a0'); R(b, x + 15, y + 3, 13, 3, '#fffbe8'); R(b, x + 14, y + 1, 15, 2, '#6b6782'); add(b, glow(52, Z.lamp, .8), x + 21, y + 5); }
  }

  function body(c, x, y, tint, lights, me) { // light a sprite with whatever is overhead
    tg.clearRect(0, 0, 210, 90); tg.globalCompositeOperation = 'source-over'; tg.drawImage(c.c, 0, 0); tg.globalCompositeOperation = 'source-atop'; tg.globalAlpha = .24; tg.fillStyle = tint; tg.fillRect(0, 0, 210, 90); tg.globalAlpha = 1;
    for (const [lx, col] of lights) { const d = lx - x; if (d > -70 && d < c.w + 70) { tg.globalAlpha = .75; const s = glow(64, col, .75, .8); tg.drawImage(s, Math.round(d - 64), -44); } } tg.globalAlpha = 1; tg.globalCompositeOperation = 'source-over';
    for (const wx of c.wx) { const f = calm ? 0 : Math.floor(S.roll + wx) & 3, w = A.wheel(c.r, f); tg.drawImage(w, wx - c.r, c.h - c.r * 2 - (me ? 0 : 1)); }
  }
  function vehicle(c, x, y, v, z, lights, me) {
    x = Math.round(x); y = Math.round(y); if (x > W + 90 || x < -c.w - 60) return; body(c, x, y, ZONES[z].sky[2][1], lights, me);
    g.globalAlpha = .26 + S.rain * .16; for (let i = 0; i < Math.min(c.h, H - y); i++) g.drawImage(T, 0, Math.max(0, c.h - 1 - i), c.w, 1, x + (S.rain > .2 ? Math.round(Math.sin(i * 1.4 + S.t * 7) * S.rain) : 0), y + i, c.w, 1); g.globalAlpha = .55;
    R(g, x + 5, y - 2, c.w - 10, 4, '#07050d'); g.globalAlpha = 1; g.drawImage(T, 0, 0, c.w, c.h, x, y - c.h, c.w, c.h);
    const [tx, ty] = c.tail, [hx, hy] = c.head, on = !me || S.run, brake = me ? S.braking : v.slow;
    add(g, glow(brake ? 30 : 17, '#ff2a38', brake ? .95 : .7), x + tx, y - c.h + ty); if (on) { add(g, glow(20, '#ffe9b0', .9), x + hx, y - c.h + hy); g.globalCompositeOperation = 'lighter'; g.drawImage(beam(), x + hx + 2, y - c.h + hy - 6); g.globalCompositeOperation = 'source-over'; add(g, glow(46, '#ffe2a0', .5, .22), x + hx + 60, y - 1); add(g, glow(26, '#ff2a38', .5, .3), x + tx - 6, y + 2); }
    if (c.lamps) c.lamps.forEach(([lx, ly], i) => { const col = ['#ffcf4a', '#ff5a7a', '#5ff0e0', '#ff9a3c'][(i + (S.t * 4 | 0)) & 3]; R(g, x + lx, y - c.h + ly, 2, 2, col); if (i % 3 === 0) add(g, glow(9, col, .6), x + lx, y - c.h + ly); });
    if (me && S.sig > 0 && S.sig % .7 < .38) for (const k of [9, 114]) { R(g, x + k, y - c.h + 21, 3, 4, '#ffd06a'); add(g, glow(16, '#ff9a2c', .95), x + k, y - c.h + 23); }
    if (S.rain > .3 && v.v > 25) for (const wx of c.wx) for (let i = 0; i < 6; i++) { g.globalAlpha = .5 * S.rain; const a = Math.random(); R(g, x + wx - 6 - a * v.v * .24, y - Math.random() * 7 * (1 - a) - 1, 2, 1, '#c8d0ee'); } g.globalAlpha = 1;
  }
  let bm; const beam = () => { if (bm) return bm; const [c, q] = mk(110, 44); for (let x = 0; x < 110; x++) for (let y = 0; y < 44; y++) { const lo = 6 - x * .02, hi = 9 + x * .33; if (y < lo || y > hi) continue; const v = (1 - x / 110) ** 1.6 * .62 * (1 - Math.abs((y - lo) / (hi - lo) * 2 - 1) * .5), k = v * 6, l = Math.floor(k) + (k % 1 > A.BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0); if (l) { q.globalAlpha = l / 6; R(q, x, y, 1, 1, '#ffe2a0'); } } return bm = c; };

  const laneY = l => yR + rh * (.33 + .44 * l), carX = () => Math.round(W * .43 - 63 - Math.min(0, W - 330) * -.05);
  function where() { const c = cyc(), T0 = tunLen(), d = S.D + T0 / 2, z = mod(Math.floor(d / c), 3), loc = mod(d, c) - T0 / 2; return { z, loc, T0 }; } // loc runs -T/2 .. ZLEN+T/2
  function frame(dt) {
    const { z, loc, T0 } = where(), K = loc * KERB, Z = ZONES[z]; S.zone = z;
    backdrop(z, loc);
    // tunnel: hides one district while the next one takes its place
    let inT = 0; const cover = (x0, x1) => { x0 = Math.round(x0); x1 = Math.round(x1); if (x1 < 0 || x0 > W) return; const a = Math.max(0, x0), e = Math.min(W, x1), im = tun; b.save(); b.beginPath(); b.rect(a, 0, e - a, yR); b.clip(); for (let x = -Math.round(mod(S.D * KERB, 180)); x < W; x += 180) b.drawImage(im, x, 0); b.restore();
      for (const [x, s] of [[x0, 1], [x1 - 22, 0]]) if (x > -24 && x < W) { R(b, x, 0, 22, yR, '#6d6470'); R(b, x + (s ? 0 : 18), 0, 4, yR, '#a89ea2'); for (let y = yR - 90; y < yR; y += 18) { R(b, x + 7, y, 8, 9, '#ffc23c'); R(b, x + 7, y + 9, 8, 9, '#221a28'); } } inT = Math.max(inT, Math.min(1, (Math.min(carX() + 160, e) - Math.max(carX() - 30, a)) / 190)); };
    const mid = carX() + 60; cover(mid - (loc + T0 / 2 + T0 / 2) * KERB, mid - loc * KERB); cover(mid + (ZLEN - loc) * KERB, mid + (ZLEN + T0 - loc) * KERB); inT = Math.max(0, inT); S.tun = inT;
    g.drawImage(B, 0, 0);
    // road, moving faster the closer it is
    for (let y = 0; y < rh; y += 2) { const o = Math.round(mod(S.D * (KERB + .45 * y / rh), 512)); g.drawImage(asphalt, o, y, Math.min(W, 512 - o), 2, 0, yR + y, Math.min(W, 512 - o), 2); for (let x = 512 - o; x < W; x += 512) g.drawImage(asphalt, 0, y, Math.min(512, W - x), 2, x, yR + y, Math.min(512, W - x), 2); }
    const wet = .3 + S.rain * .34; for (let y = 0; y < rh; y++) { const sy = yR - 1 - Math.round(y * 1.75); if (sy < 0) break; g.globalAlpha = wet * (1 - y / rh * .72) * (.72 + wetN[y] * .4); g.drawImage(B, 0, sy, W, 1, Math.round((wetN[(y * 7) % rh] - .5) * (3 + S.rain * 5) + Math.sin(S.t * 5 + y) * S.rain * 1.5), yR + y, W, 1); } g.globalAlpha = 1;
    R(g, 0, yR, W, 1, '#0c0916'); g.globalAlpha = .8; R(g, 0, yR + 5, W, 1, '#d8cfd4'); R(g, 0, H - 7, W, 2, '#d8cfd4'); const my = Math.round(yR + rh * .45); { const o = mod(S.D, 96); for (let x = -o; x < W; x += 96) { R(g, x, my, 46, 2, '#ece4e2'); } } g.globalAlpha = 1;
    // pools of light
    const lights = []; const lamp = inT > .5 ? '#ffa23e' : Z.lamp; if (inT > .5) { const o = mod(S.D * KERB, 180); for (let x = -o - 55; x < W + 100; x += 90) lights.push([x, lamp]); } else for (const x of lampX(z, K)) lights.push([x + 21, lamp]);
    for (const [x] of lights) add(g, glow(84, lamp, .5, .34), x + 6, yR + rh * .42);
    lights.push(...(z === 0 && !inT ? [[mod(-K * .5, 400) - 40, '#ff5a8a'], [mod(-K * .5 + 210, 400) - 40, '#5fe0e0']] : []));
    // cars, far lane first
    const me = { x: carX(), y: laneY(S.ly) + (S.v > 5 && !calm && hash(S.D / 70 | 0) < .14 ? -1 : 0) }, all = traffic.map(t => ({ t, y: laneY(t.lane) })); all.push({ me: 1, y: me.y }); all.sort((p, q) => p.y - q.y);
    for (const a of all) a.me ? vehicle(car, me.x, me.y, S, z, lights, 1) : vehicle(a.t.c, me.x + a.t.x, a.y, a.t, z, lights);
    // near kerb whips past
    each(S.D * 1.7, 340, 60, (i, x) => { if (hash(i) < .7) { R(g, x, H - 17, 5, 17, '#0b0813'); R(g, x + 1, H - 15, 3, 4, hash(i * 3) < .5 ? '#ff8a3a' : '#e8fff4'); add(g, glow(12, hash(i * 3) < .5 ? '#ff8a3a' : '#c8ffe8', .6), x + 2, H - 13); } }); R(g, 0, H - 4, W, 4, '#0b0813');
    if (S.rain > .02) weather(dt, inT);
  }
  function weather(dt, inT) {
    const n = drops.length * S.rain * (1 - inT) | 0, sl = 1 + S.v * .035; for (let i = 0; i < n; i++) { const d = drops[i]; d[1] += dt * 420 * d[2]; d[0] -= dt * (40 + S.v * 4.5) * d[2]; if (d[1] > H) { if (splash.length < 60) splash.push([d[0], yR + Math.random() * rh, .22]); d[1] = -8; d[0] = Math.random() * W * 1.4; } if (d[0] < -8) d[0] += W * 1.4; g.globalAlpha = .2 + d[2] * .22; const len = 3 + d[2] * 4 | 0; for (let k = 0; k < len; k += 2) R(g, d[0] + k * sl * .5, d[1] - k, 1, 2, '#c4d4f4'); }
    splash = splash.filter(s => (s[2] -= dt) > 0); g.globalAlpha = .55; for (const s of splash) { s[0] -= S.v * PXK * dt; const r = (1 - s[2] / .22) * 3; R(g, s[0] - r, s[1], 1, 1, '#c4d4f4'); R(g, s[0] + r, s[1], 1, 1, '#c4d4f4'); if (r < 1.5) R(g, s[0], s[1] - 1, 1, 1, '#e8f0ff'); } g.globalAlpha = 1;
  }

  // ---------- driving ----------
  const held = {}; let jump = null;
  function drive(dt) {
    if (S.run) { if (held.gas) S.target = Math.min(calm ? 60 : 140, S.target + 42 * dt); if (held.brake) S.target = Math.max(0, S.target - 70 * dt); S.clock += dt / 4; }
    let lim = S.target; const ahead = traffic.filter(t => t.lane === S.want || t.lane === S.lane).filter(t => t.x > 40).sort((a, c) => a.x - c.x)[0]; if (ahead && S.lane === ahead.lane) { const gap = ahead.x - 126; if (gap < 80) lim = Math.min(lim, Math.max(0, ahead.v + (gap - 34) * .5)); }
    S.braking = S.run && (held.brake || lim < S.v - 4); S.v += Math.max(-75 * dt, Math.min((S.v < 50 ? 20 : 13) * dt * (held.gas ? 1.7 : 1), lim - S.v)); S.D += S.v * PXK * dt; S.roll = (S.roll || 0) + S.v * PXK * dt / 6;
    if (S.want !== S.lane) { S.sig += dt; const clear = traffic.every(t => t.lane !== S.want || t.x > 126 + 14 || t.x + t.c.w < -14); if (clear && S.sig > .35) S.lane = S.want; } else if (Math.abs(S.ly - S.lane) < .03) S.sig = 0; else S.sig += dt;
    S.ly += (S.lane - S.ly) * Math.min(1, dt * (S.v > 8 ? 3.2 : .5));
    for (const t of traffic) { let v = t.own; for (const o of traffic) if (o !== t && o.lane === t.lane && o.x > t.x && o.x - t.x - t.c.w < 50) v = Math.min(v, o.v - 2); if ((S.lane === t.lane || S.want === t.lane) && t.x < 0 && -t.x - t.c.w < 60) v = Math.min(v, Math.max(0, S.v - 3)); t.slow = v < t.v - 3; t.v += Math.max(-60 * dt, Math.min(25 * dt, v - t.v)); t.x += (t.v - S.v) * PXK * dt; }
    traffic = traffic.filter(t => t.x > -W - 420 && t.x < W + 420);
    if (traffic.length < 4 && Math.random() < dt * .55) { const c = cars[Math.random() * cars.length | 0], own = c.v[0] + Math.random() * (c.v[1] - c.v[0]), lane = S.run && S.v > 20 ? Math.random() * 2 | 0 : 0, x = own > S.v ? -carX() - c.w - 90 : W - carX() + 100; if (!traffic.some(t => t.c === c || (t.lane === lane && x < t.x + t.c.w + 60 && x + c.w + 60 > t.x))) traffic.push({ c, x, lane, own, v: own }); }
    S.rain += ((S.wantRain ? 1 : 0) - S.rain) * Math.min(1, dt * .8); if (jump != null && S.tun > .97) { const { z } = where(); if (z !== jump) { S.D = jump * cyc() - tunLen() * .28; traffic = []; } jump = null; }
  }
  const go = z => { const w = where(); if (w.z === z && w.loc >= 0 && w.loc < ZLEN * .8) return; const c = cyc(); jump = z; if (S.tun < .97) { const base = Math.floor((S.D + tunLen() / 2) / c) * c; if (w.loc < ZLEN - W * 1.2) S.D = base + ZLEN - W * .8 / KERB; } S.target = Math.max(S.target, 70); start(); };

  // ---------- the deck ----------
  const eq = $('eq'), eg = eq.getContext('2d'), bins = new Uint8Array(128); let lastUi = 0, uiKey = '';
  function ui(now) {
    eg.clearRect(0, 0, 96, 24); if (P.an) P.an.getByteFrequencyData(bins); for (let i = 0; i < 16; i++) { const v = P.on ? bins[1 + Math.floor(i ** 1.55 * .95)] / 255 : 0, n = Math.max(1, Math.round(v * v * 1.25 * 8)); for (let k = 0; k < Math.min(8, n); k++) R(eg, i * 6, 21 - k * 3, 4, 2, k > 5 ? '#ff6a5e' : '#8ff5dc'); }
    if (now - lastUi < 90) return; lastUi = now; const Z = ZONES[S.zone], tr = Music.TRACKS[P.track], m = Math.floor(S.clock), tun = S.tun > .9; $('kmh').textContent = String(Math.round(S.v)).padStart(3, '\u2007'); $('clock').textContent = `AM ${Math.floor(m / 60) % 5}:${String(m % 60).padStart(2, '0')}`;
    const w = where(), pr = w.loc < 0 ? 0 : Math.min(1, w.loc / ZLEN); document.querySelectorAll('#route button').forEach((e, i) => { e.style.setProperty('--p', i === w.z ? pr : 0); e.setAttribute('aria-current', i === w.z ? 'true' : 'false'); });
    const key = [S.zone, tun, P.track, P.on, S.run, S.wantRain, S.paint].join(); if (key === uiKey) return; uiKey = key;
    $('place').textContent = tun ? 'トンネル' : Z.jp; $('street').textContent = tun ? 'Tunnel' : Z.road; $('tune').textContent = tr.title; $('tunejp').textContent = `FM ${tr.freq}  ${tr.jp}`; $('play').setAttribute('aria-label', P.on ? 'Pause music' : 'Play music'); $('play').classList.toggle('on', P.on); $('rain').setAttribute('aria-pressed', S.wantRain); $('paint').querySelector('i').style.background = A.PAINT[S.paint].a; $('paint').title = A.PAINT[S.paint].name;
  }
  function start() { if (S.run) return; S.run = true; S.target = calm ? 45 : 72; document.body.classList.add('driving'); P.volume($('vol').value / 100); P.start(); }
  const lane = () => { S.want = 1 - S.want; S.sig = .001; }, tune = d => { P.tune(P.track + d); if (!P.on) { P.volume($('vol').value / 100); P.start(); } }, play = () => P.on ? P.stop() : (P.volume($('vol').value / 100), P.start());
  const rain = () => { S.wantRain = !S.wantRain; save(); }, repaint = () => { S.paint = (S.paint + 1) % A.PAINT.length; paint(); save(); }, bare = on => { document.body.classList.toggle('bare', on); if (on) stage.requestFullscreen?.call(document.documentElement).catch(() => { }); else if (document.fullscreenElement) document.exitFullscreen(); };
  $('key').onclick = start; $('prev').onclick = () => tune(-1); $('next').onclick = () => tune(1); $('play').onclick = play; $('rain').onclick = rain; $('paint').onclick = repaint; $('lane').onclick = lane; $('full').onclick = () => bare(true); $('vol').oninput = e => { P.volume(e.target.value / 100); save(); };
  stage.addEventListener('click', e => { if (e.target.id !== 'key' && document.body.classList.contains('bare')) bare(false); }); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('bare'); });
  document.querySelectorAll('#route button').forEach((e, i) => e.onclick = () => go(i));
  for (const k of ['gas', 'brake']) { const e = $(k), up = () => held[k] = false; e.addEventListener('pointerdown', () => { start(); held[k] = true; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) e.addEventListener(n, up); e.addEventListener('contextmenu', x => x.preventDefault()); e.addEventListener('keydown', x => { if (x.key === ' ' || x.key === 'Enter') { start(); held[k] = true; } }); e.addEventListener('keyup', up); }
  const KEYS = { ArrowRight: 'gas', d: 'gas', ArrowLeft: 'brake', a: 'brake' }, TAP = { ArrowUp: () => S.want = 0, ArrowDown: () => S.want = 1, w: () => S.want = 0, s: () => S.want = 1, r: rain, c: repaint, n: () => tune(1), b: () => tune(-1), m: play, f: () => bare(!document.body.classList.contains('bare')), Escape: () => bare(false) };
  addEventListener('keydown', e => { if (e.target.id === 'vol' || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (KEYS[k]) { start(); held[KEYS[k]] = true; e.preventDefault(); } else if (TAP[k] && !e.repeat) { TAP[k](); e.preventDefault(); } else if (k === ' ' && !e.target.closest('button')) { start(); e.preventDefault(); } });
  addEventListener('keyup', e => { const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) held[k] = false; }); addEventListener('blur', () => { held.gas = held.brake = false; });

  let A_, last = 0, wl = 0; const loop = now => { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; S.t += dt; drive(dt); frame(dt); ui(now); if (now - wl > 120) { wl = now; P.world(S.v, S.rain, S.tun, S.run); } };
  const ready = async data => {
    try { await Promise.race([document.fonts.load('16px DotGothic16', '東京ジャズ喫茶'), new Promise(r => setTimeout(r, 3500))]); const all = '東京電子サウンド麦酒カメラ新宿芝公園銀座渋谷ジャズラーメンスナックレコードパチ寿司喫茶オケホテル薬局花コビニ深夜営業の蝶江戸前珈琲歌空室屋音楽男海道豆腐７！Ｐ・BLUE9LPShinjukubakoenGiy'; await Promise.race([document.fonts.load('16px DotGothic16', all), new Promise(r => setTimeout(r, 3500))]); } catch { }
    if (data?.D) { S.D = data.D; S.clock = data.clock; } build(); A_ = A.props(); size(); new ResizeObserver(size).observe(stage); document.body.classList.add('ready'); window.__drive = { // for poking at the world from the console
       S, frame, drive, where, cyc, tunLen, ZLEN, traffic: () => traffic }; requestAnimationFrame(loop);
  };
  const h = window.claude?.hot; try { h?.snapshot?.(() => ({ D: S.D, clock: S.clock })); } catch { }
  h?.ready ? h.ready(ready) : ready(h?.data ?? {});
}
