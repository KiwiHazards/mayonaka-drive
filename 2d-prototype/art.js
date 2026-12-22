// Pixel art kit. Everything is drawn by code, one hard-edged pixel at a time.
const Art = (() => {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return hex(a.map((v, i) => v + (b[i] - v) * t)); };
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const pick = (r, a) => a[r() * a.length | 0];

  function line(g, x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); g.fillStyle = c;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (;;) { g.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  function poly(g, pts, c) {
    g.fillStyle = c; const ys = pts.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
      const xs = [], yc = y + .5;
      pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if ((p[1] <= yc) !== (q[1] <= yc)) xs.push(p[0] + (yc - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); });
      xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) g.fillRect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1]) - Math.round(xs[i])), 1);
    }
  }
  function disc(g, cx, cy, r, c, y0 = -r, y1 = r) { g.fillStyle = c; for (let y = -Math.ceil(r); y <= r; y++) { if (y < y0 || y > y1) continue; const w = Math.sqrt(Math.max(0, r * r - y * y)); g.fillRect(Math.round(cx - w), cy + y, Math.round(w * 2), 1); } }
  function shade(g, w, h, fn) { const im = g.getImageData(0, 0, w, h), d = im.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i + 3] > 9) { const c = fn(x, y, d[i], d[i + 1], d[i + 2]); if (c) { const v = rgb(c); d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; } } } g.putImageData(im, 0, 0); }

  // Light in dithered rings, the way a 16-bit palette would do it
  const gc = {};
  function glow(r, color, k = 1, sq = 1) {
    r = Math.round(r); const key = r + color + k + sq; if (gc[key]) return gc[key];
    const h = Math.max(2, Math.round(r * 2 * sq)), [c, g] = mk(r * 2, h), im = g.createImageData(r * 2, h), [cr, cg, cb] = rgb(color), L = 7;
    for (let y = 0; y < h; y++) for (let x = 0; x < r * 2; x++) {
      const d = Math.hypot((x + .5 - r) / r, (y + .5 - h / 2) / (h / 2)); if (d >= 1) continue;
      const a = (1 - d) ** 2 * k * L, q = Math.floor(a) + (a % 1 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0), i = (y * r * 2 + x) * 4;
      im.data[i] = cr; im.data[i + 1] = cg; im.data[i + 2] = cb; im.data[i + 3] = Math.min(255, q / L * 255);
    }
    g.putImageData(im, 0, 0); return gc[key] = c;
  }
  const add = (g, img, x, y, a = 1) => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2)); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };

  function grad(g, w, h, stops, steps = 26) { // dithered vertical ramp
    const im = g.createImageData(w, h), cols = [];
    for (let i = 0; i <= steps; i++) { const t = i / steps; let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++; const [a, ca] = stops[k], [b, cb] = stops[k + 1]; cols.push(rgb(mix(ca, cb, Math.max(0, Math.min(1, (t - a) / (b - a)))))); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = y / h * steps, q = Math.min(steps, Math.floor(v) + (v % 1 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0)), c = cols[q], i = (y * w + x) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
  }
  function haze(g, w, y0, y1, color, max) { // dithered mist rising from the street, only over what is already drawn
    const [c, q] = mk(w, y1 - y0), im = q.createImageData(w, y1 - y0), [r, gg, b] = rgb(color);
    for (let y = 0; y < y1 - y0; y++) for (let x = 0; x < w; x++) { const v = y / (y1 - y0) * max * 6, l = Math.floor(v) + (v % 1 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0), i = (y * w + x) * 4; im.data[i] = r; im.data[i + 1] = gg; im.data[i + 2] = b; im.data[i + 3] = l / 6 * 255; }
    q.putImageData(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.drawImage(c, 0, y0); g.globalCompositeOperation = 'source-over';
  }

  // Lettering: DotGothic16 at its native 16px grid, thresholded back to hard pixels
  const tc = {};
  function text(s, color, vert, size = 16) {
    const key = s + color + !!vert + size; if (tc[key]) return tc[key];
    const [, m] = mk(1, 1), font = `${size}px DotGothic16, "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif`; m.font = font;
    const ch = [...s], w = vert ? size : Math.ceil(m.measureText(s).width), h = vert ? ch.length * size : size, [c, g] = mk(w, h);
    g.font = font; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; const b = Math.round(size * .86);
    if (vert) ch.forEach((x, i) => { if (x === 'ー') { g.fillRect(size / 2 - 1, i * size + 2, 2, size - 4); } else g.fillText(x, 0, i * size + b); }); else g.fillText(s, 0, b);
    const im = g.getImageData(0, 0, w, h), [r, gg, bb] = rgb(color); for (let i = 0; i < im.data.length; i += 4) { const on = im.data[i + 3] > 105; im.data[i] = r; im.data[i + 1] = gg; im.data[i + 2] = bb; im.data[i + 3] = on ? 255 : 0; }
    g.putImageData(im, 0, 0); return tc[key] = c;
  }
  function sign(g, x, y, s, o = {}) { // boxed neon or lightbox sign; returns its footprint
    const fg = o.fg || '#ff5a6e', bg = o.bg || '#1a0d18', t = text(s, fg, o.v), p = o.p ?? 3, w = t.width + p * 2, h = t.height + p * 2;
    if (!o.flat) R(g, x + 1, y + 1, w, h, '#0a0710');
    R(g, x, y, w, h, o.frame || mix(fg, '#ffffff', .25)); R(g, x + 1, y + 1, w - 2, h - 2, bg);
    if (o.lit) { R(g, x + 1, y + 1, w - 2, 1, mix(bg, '#ffffff', .5)); }
    g.drawImage(t, x + p, y + p); (o.glows || []).push([x + w / 2, y + h / 2, Math.max(w, h) * .95 + 10, o.lit ? bg : fg]);
    return { x, y, w, h };
  }

  // ---------- buildings ----------
  const LIT = [['#ffd98a', '#f7b65c', '#c98544'], ['#fff0c4', '#f0cf8c', '#b39364'], ['#cfe9e0', '#93c4c0', '#5d8c93'], ['#ffc27a', '#e8924f', '#9c5a3e']];
  function tower(g, r, x, base, w, h, o) {
    const top = base - h, wall = o.wall, sw = Math.max(2, w * .2 | 0), lit = pick(r, LIT).map(c => mix(c, wall, o.fade ?? .2)), off = mix(wall, '#000000', .28), dim = mix(lit[2], wall, .55);
    R(g, x, top, w, h, wall); R(g, x, top, sw, h, mix(wall, '#05060f', .38)); R(g, x + sw, top, w - sw, 1, mix(wall, '#ffffff', .22)); R(g, x + w - 1, top, 1, h, mix(wall, o.rim || '#ff9e7a', .3));
    const st = r() * 5 | 0, dens = o.dens ?? .45, x0 = x + sw + 1, x1 = x + w - 2;
    for (let y = top + 4; y < base - 3; y += st === 1 ? 4 : st === 4 ? 6 : 5) {
      const floor = r() < dens * .55 ? 1 : r() < .22 ? 0 : dens;
      if (st === 1) { R(g, x0, y, x1 - x0, 2, off); for (let k = x0; k < x1; k += 6) if (r() < floor) R(g, k, y, Math.min(6, x1 - k), 2, pick(r, lit)); }
      else if (st === 2) for (let k = x0; k < x1; k += 3) R(g, k, y, 1, 3, r() < floor ? pick(r, lit) : off);
      else for (let k = x0; k + 1 < x1; k += st === 3 ? 5 : 4) { const ww = st === 3 ? 3 : 2, c = r() < floor ? pick(r, lit) : r() < .2 ? dim : off; R(g, k, y, ww, st === 4 ? 4 : 3, c); if (st === 4 && c !== off) R(g, k, y + 3, ww, 1, mix(c, wall, .5)); }
      if (r() < .16) for (let k = x + 1; k < x + sw - 1; k += 3) R(g, k, y, 1, 2, dim);
    }
    const k = r(), mx = x + w * (.35 + r() * .35) | 0;
    if (k < .3) { R(g, mx, top - 5, 9, 5, mix(wall, '#000000', .2)); R(g, mx, top - 5, 9, 1, mix(wall, '#ffffff', .2)); }
    else if (k < .55) { R(g, mx, top - 14, 1, 14, mix(wall, '#ffffff', .12)); R(g, mx - 2, top - 9, 5, 1, mix(wall, '#ffffff', .12)); (o.beacons || []).push([mx, top - 15]); }
    else if (k < .7) { R(g, mx, top - 7, 7, 6, mix(wall, '#ffffff', .08)); R(g, mx + 1, top - 1, 1, 1, wall); R(g, mx + 5, top - 1, 1, 1, wall); R(g, mx, top - 8, 7, 1, mix(wall, '#ffffff', .25)); }
    return top;
  }
  function skyline(w, h, seed, o) {
    const [c, g] = mk(w, h), r = rng(seed), beacons = []; let x = -8;
    while (x < w) { const bw = o.w[0] + r() * (o.w[1] - o.w[0]) | 0, hh = (o.h[0] + r() ** 1.7 * (o.h[1] - o.h[0])) * (o.shape ? o.shape(x / w) : 1) | 0; tower(g, r, x, h, bw, hh, { ...o, wall: mix(pick(r, o.walls), o.haze, o.hz || 0), beacons }); x += bw - (r() < .5 ? r() * 6 | 0 : -(r() * (o.gap || 0)) | 0); }
    if (o.haze) haze(g, w, h * .35 | 0, h, o.haze, o.mist ?? .7);
    return { c, w, h, beacons };
  }

  function tokyoTower(H = 158) {
    const q = Math.min(1, H / 158), W = 92, [c, g] = mk(W, H + 6), cx = 46, half = t => t > .9 ? 1 : 1.3 + q * (38 * (1 - t) ** 2.55 + 4.6 * (1 - t)), Y = t => H + 4 - t * H;
    const O = ['#ffb35c', '#ff7e36', '#e4521f', '#a83217'], Wt = ['#fff3dc', '#ffd9ae', '#d99a72'];
    const band = t => (t > .52 && t < .6) || (t > .685 && t < .74) || (t > .8 && t < .84) || t > .95;
    for (let y = 0; y < H; y++) { const t = y / H, w = half(t), pal = band(t) ? Wt : O, yy = Math.round(Y(t)); // legs, lit from the right
      const lw = t < .3 ? 4 : t < .5 ? 3 : 2; if (t > .9) { R(g, cx, yy, t > .95 ? 1 : 2, 1, pal[1]); continue; }
      R(g, cx - w, yy, lw, 1, pal[pal.length - 1]); R(g, cx - w + lw - 1, yy, 1, 1, pal[1]); R(g, cx + w - lw, yy, lw, 1, pal[1]); R(g, cx + w - 1, yy, 1, 1, pal[0]);
      if (t > .16 && t < .44 && w > 6) { R(g, cx - w * .36, yy, 1, 1, pal[2]); R(g, cx + w * .36, yy, 1, 1, pal[1]); } }
    let t = .1, i = 0; while (t < .9) { const w = half(t), n = t + Math.max(.018, w / H * .82), w2 = half(n), pal = band(t) ? Wt : O;
      if (t > .13) { line(g, cx - w + 2, Y(t), cx + w2 - 2, Y(n), pal[2]); line(g, cx + w - 2, Y(t), cx - w2 + 2, Y(n), pal[1]); } R(g, cx - w, Y(t), w * 2, 1, pal[i++ % 2 ? 1 : 0]); t = n; }
    for (let a = -1; a < 1; a += .05) { const xx = cx + a * 27 * q; R(g, xx, Y(.115 * Math.sqrt(1 - a * a)), 2, 2, '#e4521f'); } // the arch at its feet
    const deck = (t, w, h) => { const y = Y(t) | 0; R(g, cx - w, y - h, w * 2, h, '#e8dfd4'); R(g, cx - w, y - h, w * .5, h, '#a99a9c'); R(g, cx - w - 1, y - h, w * 2 + 2, 1, '#fff8ea'); for (let k = cx - w + 1; k < cx + w - 1; k += 3) { R(g, k, y - h + 2, 2, 2, '#ffe08a'); if (h > 8) R(g, k, y - h + 6, 2, 2, '#ffc25c'); } R(g, cx - w, y - 1, w * 2, 1, '#7d3a2a'); };
    deck(.445, Math.round(13 * q), q < .7 ? 5 : 10); deck(.73, Math.max(3, Math.round(5 * q)), q < .7 ? 4 : 6); return c;
  }
  function tocho() { // twin-towered city hall
    const [c, g] = mk(104, 168), r = rng(8), wall = '#39406a', d = '#232849', hi = '#7480ad';
    const col = (x, y, w, h) => { R(g, x, y, w, h, wall); R(g, x, y, w * .28, h, d); R(g, x, y, w, 1, hi); for (let yy = y + 3; yy < y + h - 2; yy += 4) for (let k = x + 2; k < x + w - 2; k += 3) R(g, k, yy, 2, 2, r() < .34 ? pick(r, ['#ffe0a0', '#e9b877', '#a7c9d4']) : '#1c2040'); };
    col(0, 92, 104, 76); col(8, 48, 40, 60); col(56, 48, 40, 60); for (const x of [8, 56]) { col(x, 8, 15, 44); col(x + 25, 8, 15, 44); R(g, x + 15, 30, 10, 20, '#171a36'); R(g, x + 6, 2, 2, 6, hi); R(g, x + 32, 2, 2, 6, hi); R(g, x, 26, 40, 2, '#8bb4ff'); R(g, x, 46, 40, 1, hi); } return c;
  }
  function cocoon() { const [c, g] = mk(40, 176); for (let y = 0; y < 176; y++) { const t = y / 176, w = 19 * Math.sin(Math.min(1, t * 1.25 + .1) * Math.PI / 2) ** .75 * (t > .8 ? 1 - (t - .8) * .7 : 1); for (let x = -w | 0; x < w; x++) { const a = (x / w * 9 + y * .22), b = (x / w * 9 - y * .22), on = Math.abs(a % 4) < .8 || Math.abs(b % 4) < .8; R(g, 20 + x, y, 1, 1, on ? (x > w * .3 ? '#c9d6ee' : '#8c9cc9') : (y % 4 < 2 && hash(y * 40 + x >> 1) < .3 ? '#ffdf9b' : x < -w * .4 ? '#1b2146' : '#2a3263')); } } return c; }

  // ---------- Roppongi street ----------
  function people(g, r, x, y, k) { const coat = pick(r, ['#2b2440', '#5a2436', '#27405a', '#6d5a48', '#c7b8a4']), y0 = y - 22; R(g, x + 1, y0, 4, 5, '#1b1424'); R(g, x + 3, y0 + 2, 2, 3, '#d99a78'); R(g, x, y0 + 5, 6, 9, coat); R(g, x + 5, y0 + 5, 1, 9, mix(coat, '#ffb070', .5)); R(g, x + 1, y0 + 14, 2, 8, '#17131f'); R(g, x + 3 + (k ? 1 : 0), y0 + 14, 2, 8, '#211b2c'); }
  function street(w, h) {
    const [c, g] = mk(w, h), r = rng(41), glows = [], flick = []; let x = 0, i = 0;
    const kinds = ['jazz', 'ramen', 'konbini', 'bar', 'record', 'pachinko', 'sushi', 'gap', 'kissa', 'karaoke', 'hotel', 'flower'];
    const V = { jazz: ['ジャズ', '#ffd36b'], ramen: ['ラーメン', '#ff6a4a'], bar: ['スナック', '#ff7eb0'], record: ['レコード', '#7fe0d8'], pachinko: ['パチンコ', '#ffe45e'], sushi: ['寿司', '#ffffff'], kissa: ['喫茶', '#ffb765'], karaoke: ['カラオケ', '#ff5d8a'], hotel: ['ホテル', '#8fd0ff'], konbini: ['薬局', '#7af0b0'], flower: ['花', '#ffa0c0'] };
    while (x < w - 50) {
      const kind = kinds[i % kinds.length], last = w - x < 150, bw = last ? w - x : kind === 'gap' ? 74 : kind === 'pachinko' || kind === 'konbini' ? 104 + r() * 16 | 0 : 66 + r() * 26 | 0; i++;
      if (kind === 'gap') { // parking lot: a window onto the skyline
        R(g, x, h - 15, bw, 15, '#241c33'); for (let k = x; k < x + bw; k += 5) R(g, k, h - 22, 1, 14, '#4a4260'); R(g, x, h - 22, bw, 1, '#6a6088'); sign(g, x + 26, h - 64, 'Ｐ', { fg: '#ffffff', bg: '#2464c8', lit: 1, glows }); R(g, x + 36, h - 42, 2, 28, '#7a7394'); x += bw; continue; }
      const bh = 66 + r() * 62 | 0, top = h - bh, wall = pick(r, ['#3a2a48', '#46303f', '#2c3150', '#4c3a42', '#33304e', '#523644']), sh = h - 38, sd = mix(wall, '#05040c', .4), hi = mix(wall, '#ffffff', .18), lw = 8;
      R(g, x, top, bw, bh, wall); R(g, x, top, lw, bh, sd); R(g, x, top, bw, 2, hi); R(g, x + bw - 1, top, 1, bh, mix(wall, '#ff9c6e', .4));
      if (r() < .5) for (let yy = top + 5; yy < sh; yy += 3) for (let k = x + lw + (yy % 2 ? 2 : 0); k < x + bw - 2; k += 5) R(g, k, yy, 3, 1, mix(wall, '#000000', .1)); // tile
      for (let yy = top + 8; yy < sh - 16; yy += 19) { const lit = r() < .8; for (let k = x + lw + 6; k < x + bw - 12; k += 15) { const on = lit && r() < .66, a = on ? pick(r, ['#ffcf7d', '#ffb562', '#ffe6b0', '#f59a78', '#a9d8d0']) : '#17142a';
        R(g, k - 1, yy - 1, 12, 13, sd); R(g, k, yy, 10, 11, a); if (on) { R(g, k, yy, 10, 2, mix(a, '#ffffff', .4)); if (r() < .4) { R(g, k + 2, yy + 5, 3, 6, mix(a, '#40202c', .7)); R(g, k + 3, yy + 3, 2, 2, mix(a, '#40202c', .7)); } else if (r() < .5) for (let b = 1; b < 9; b += 2) R(g, k, yy + b, 10, 1, mix(a, '#7a4030', .35)); } else R(g, k + 6, yy + 1, 1, 8, '#2d2a4a'); R(g, k + 5, yy, 1, 11, sd); R(g, k - 1, yy + 11, 12, 1, hi);
        if (r() < .3) { R(g, k + 1, yy + 12, 8, 5, '#8b8799'); R(g, k + 1, yy + 12, 8, 1, '#bdb8c8'); R(g, k + 3, yy + 14, 3, 2, '#4a465c'); } } }
      R(g, x + lw - 3, top + 4, 1, bh - 42, '#6b617e'); // drainpipe
      // ground floor
      const sx = x + 3, W = bw - 6; const base = (a, b) => { R(g, sx, sh, W, 38, a); R(g, sx, sh, W, 2, b); };
      if (kind === 'konbini') { base('#fff3d2', '#ffffff'); R(g, sx, sh, W, 9, '#f4f4ea'); R(g, sx, sh + 2, W, 2, '#18a878'); R(g, sx, sh + 5, W, 2, '#f06a3c'); for (let k = sx + 4; k < sx + W - 30; k += 13) { R(g, k, sh + 12, 11, 22, '#d9efe6'); for (let s = 0; s < 4; s++) for (let q = 0; q < 5; q++) R(g, k + q * 2, sh + 13 + s * 5, 1 + (q & 1), 4, pick(r, ['#e85b4a', '#f4b63f', '#4a9ad8', '#58b070', '#ffffff'])); R(g, k + 11, sh + 9, 1, 27, '#8fa8a8'); } R(g, sx + W - 25, sh + 10, 20, 28, '#bfe8e0'); R(g, sx + W - 15, sh + 10, 1, 28, '#5f8088'); R(g, sx + W - 23, sh + 11, 3, 14, '#f2fffa'); sign(g, sx + (W / 2 - 38 | 0), sh - 21, 'コンビニ', { fg: '#0f7d5b', bg: '#fdfbea', lit: 1, glows }); glows.push([sx + W / 2, sh + 20, 74, '#ffe9b0']); }
      else if (kind === 'ramen') { base('#5a2b20', '#a3502e'); R(g, sx + 6, sh + 10, W - 12, 28, '#ffc36a'); R(g, sx + 6, sh + 26, W - 12, 3, '#7c3f22'); for (let k = sx + 10; k < sx + W - 14; k += 14) { R(g, k, sh + 19, 6, 9, '#3a1d26'); R(g, k + 1, sh + 14, 4, 5, '#281520'); } R(g, sx + 4, sh + 6, W - 8, 9, '#c8322a'); for (let k = sx + 12; k < sx + W - 6; k += 10) R(g, k, sh + 6, 1, 9, '#7e1a1c'); for (let k = sx + 8; k < sx + W - 8; k += 10) { R(g, k, sh + 9, 1, 3, '#ffe9c4'); R(g, k - 1, sh + 10, 3, 1, '#ffe9c4'); } for (const k of [sx, sx + W - 9]) { R(g, k + 1, sh + 9, 8, 13, '#ff4b34'); R(g, k + 2, sh + 8, 6, 15, '#ff4b34'); R(g, k + 2, sh + 11, 5, 9, '#ff8a58'); R(g, k + 3, sh + 7, 4, 1, '#1d1018'); glows.push([k + 5, sh + 15, 22, '#ff4b34']); } glows.push([sx + W / 2, sh + 18, 46, '#ff9a4a']); }
      else if (kind === 'pachinko') { base('#7a1d4c', '#ff7ab0'); for (let k = sx; k < sx + W; k += 4) R(g, k, sh + 1, 2, 2, (k >> 2) % 2 ? '#ffe45e' : '#ff5d8a'); R(g, sx + 6, sh + 8, W - 12, 30, '#ffe7f2'); for (let k = sx + 9; k < sx + W - 14; k += 9) { R(g, k, sh + 12, 7, 15, pick(r, ['#48c8e8', '#ff6a8c', '#ffd23f', '#9a6ae8'])); disc(g, k + 3.5, sh + 18, 2, '#ffffff'); R(g, k, sh + 27, 7, 11, '#6d3a58'); } sign(g, sx + (W / 2 - 35 | 0), sh - 24, '７７７！', { fg: '#ffe45e', bg: '#c01848', glows }); glows.push([sx + W / 2, sh + 18, 70, '#ff7ab0']); }
      else if (kind === 'record') { base('#18383e', '#4fb0a8'); R(g, sx + 5, sh + 8, W - 26, 26, '#bfeee2'); for (let k = sx + 8; k < sx + W - 32; k += 11) for (let s = 0; s < 2; s++) { R(g, k, sh + 10 + s * 12, 9, 9, pick(r, ['#f06a5a', '#f5c24a', '#3f7fb8', '#e8e2d0', '#d05a90'])); disc(g, k + 4.5, sh + 14 + s * 12, 2, '#12161f'); } R(g, sx + W - 18, sh + 8, 13, 30, '#0f2229'); R(g, sx + W - 16, sh + 10, 9, 18, '#8fd8cc'); glows.push([sx + W / 2, sh + 18, 44, '#8fe8d8']); }
      else if (kind === 'flower') { base('#2c4038', '#6a9a78'); R(g, sx + 4, sh + 8, W - 8, 24, '#fff0c8'); for (let k = 0; k < 90; k++) R(g, sx + 5 + r() * (W - 12), sh + 17 + r() * 17, 2, 2, pick(r, ['#ff7a9c', '#ffd35a', '#fff6f0', '#4f9a5c', '#3a7a4c', '#e84a5a'])); for (let k = 0; k < W; k += 6) R(g, sx + k, sh + 3, 3, 5, '#f8f0e0'); glows.push([sx + W / 2, sh + 18, 42, '#ffe0a0']); }
      else { const warm = { jazz: '#ffb04e', bar: '#ff86a4', sushi: '#ffe2a8', kissa: '#ffbf72', karaoke: '#ff88b8', hotel: '#a8d4ff' }[kind] || '#ffb765'; base(mix(sd, '#3a1c18', .5), hi); const ww = W - 28; R(g, sx + 4, sh + 9, ww, 20, warm); R(g, sx + 4, sh + 9, ww, 3, mix(warm, '#ffffff', .45)); R(g, sx + 4, sh + 24, ww, 5, mix(warm, '#5a2420', .55)); for (let k = sx + 4; k < sx + 4 + ww; k += 9) R(g, k, sh + 9, 1, 20, mix(warm, '#3a1820', .7));
        for (let k = sx + 9; k < sx + ww - 5; k += 15) { R(g, k, sh + 17, 6, 8, '#46202a'); R(g, k + 1, sh + 13, 4, 4, '#331822'); } if (kind === 'jazz') { const k = sx + ww - 12; R(g, k, sh + 14, 2, 12, '#3a1a14'); R(g, k - 3, sh + 20, 7, 6, '#7a3a1c'); } // upright bass by the window
        R(g, sx + W - 20, sh + 8, 15, 30, '#2a1418'); R(g, sx + W - 18, sh + 10, 11, 17, mix(warm, '#a84828', .35)); R(g, sx + W - 9, sh + 28, 1, 3, '#ffd98a'); const aw = pick(r, ['#a02c3c', '#20606a', '#c06a2c']); for (let k = 0; k < W; k += 5) R(g, sx + k, sh + 2, 5, 6, k % 10 ? '#f0e2cc' : aw); glows.push([sx + ww / 2, sh + 18, 40, warm]); }
      R(g, sx, h - 2, W, 2, '#1c1626');
      // signs
      const [s, col] = V[kind], n = [...s].length; let sy = sh - 8 - n * 16; if (kind !== 'pachinko' && kind !== 'konbini') { const b = sign(g, x + bw - 25, Math.max(top - 6, sy), s, { v: 1, fg: kind === 'sushi' ? '#c8261e' : col, bg: kind === 'sushi' ? '#fff4dc' : mix(col, '#12081a', .84), lit: kind === 'sushi', glows }); if (i % 4 === 1) flick.push(b); }
      if (r() < .7 && kind !== 'konbini' && kind !== 'pachinko') { const b = sign(g, x + lw + 4, sh - 24, { jazz: 'BLUE 9', ramen: '深夜営業', bar: '夜の蝶', record: 'LP・EP', sushi: '江戸前', kissa: '珈琲', karaoke: '歌', hotel: '空室', flower: '花屋' }[kind], { fg: pick(r, ['#ffe9b8', '#ff8f7a', '#8fe8e0', '#ffc0d4']), bg: '#1c1024', p: 2, glows }); }
      if (kind === 'pachinko') sign(g, x + bw - 26, top - 10, s, { v: 1, fg: col, bg: '#8a1040', glows }), flick.push({ x: x + bw - 26, y: top - 10, w: 22, h: 70 });
      if (r() < .45) { const t = pick(r, ['東京', '酒', '音楽', '夜']), b = sign(g, x + 14, top - 27, t, { fg: pick(r, ['#ff5a6e', '#6fe8e0', '#ffd36b']), bg: '#140c1e', p: 3, glows }); R(g, b.x + 4, b.y + b.h, 1, 5, '#6b617e'); R(g, b.x + b.w - 5, b.y + b.h, 1, 5, '#6b617e'); }
      x += bw;
    }
    for (let k = 0; k < w; k += 260) for (let q = 0; q < 260; q += 2) { const yy = h - 98 + 14 * (1 - ((q - 130) / 130) ** 2); g.fillStyle = '#120e1c'; g.fillRect(k + q, yy, 2, 1); g.fillRect(k + q, yy + 7, 2, 1); }
    for (const [gx, gy, gr, gc2] of glows) add(g, glow(Math.min(gr, 80), gc2, .34), gx, gy);
    // glow spill only lives on this layer; keep the empty sky clean-edged by leaving it dithered
    return { c, w, h, flick };
  }
  const prop = {};
  function props() {
    let c, g; const r = rng(5);
    [c, g] = mk(30, 34); for (const [x, col] of [[0, '#d8322c'], [15, '#f1f1ee']]) { R(g, x, 2, 14, 32, col); R(g, x, 2, 3, 32, mix(col, '#1a1020', .45)); R(g, x + 3, 2, 11, 1, '#ffffff'); R(g, x + 3, 5, 9, 14, '#fffbe6'); for (let s = 0; s < 3; s++) for (let k = 0; k < 4; k++) R(g, x + 4 + k * 2, 6 + s * 4, 1, 3, pick(r, ['#e85040', '#3f8ad0', '#f0b030', '#38a068'])); R(g, x + 3, 21, 9, 4, mix(col, '#000000', .3)); R(g, x + 10, 21, 2, 2, '#ffe26a'); R(g, x + 4, 27, 7, 4, '#1c1622'); } prop.vend = c;
    [c, g] = mk(20, 44); R(g, 0, 0, 20, 4, '#2c8a6c'); R(g, 0, 0, 20, 1, '#8fe8c4'); R(g, 1, 4, 18, 40, '#dff5e4'); R(g, 1, 4, 18, 3, '#ffffff'); for (const x of [1, 9, 18]) R(g, x, 4, 1, 40, '#4c7a70'); R(g, 1, 24, 18, 1, '#4c7a70'); R(g, 5, 16, 7, 10, '#3aa84c'); R(g, 6, 17, 4, 3, '#dff5e4'); R(g, 4, 28, 9, 2, '#7a8a86'); R(g, 1, 42, 18, 2, '#3a5a54'); prop.booth = c;
    [c, g] = mk(46, 74); R(g, 21, 34, 4, 40, '#3a2630'); R(g, 24, 34, 1, 40, '#7a4c40'); for (let i = 0; i < 520; i++) { const a = r() * 6.28, d = Math.sqrt(r()), x = 22 + Math.cos(a) * d * 21, y = 21 + Math.sin(a) * d * 20; R(g, x, y, 3, 2, x + y * .3 > 32 ? pick(r, ['#ffd060', '#f0a83c']) : y > 24 ? pick(r, ['#d08a34', '#a8622c']) : pick(r, ['#9a5a30', '#6e3c30'])); } prop.tree = c;
    prop.people = [0, 1, 2, 3, 4, 5].map(i => [0, 1].map(k => { const [c, g] = mk(8, 24); people(g, rng(i * 9 + 2), 1, 24, k); return c; }));
    prop.umb = ['#e84a5a', '#e9eef2', '#f3c14b', '#3f8ab0'].map(col => { const [c, g] = mk(16, 9); disc(g, 8, 8, 8, col, -8, -1); for (let x = 0; x < 16; x += 4) R(g, x, 7, 2, 2, mix(col, '#000000', .35)); R(g, 9, 2, 4, 1, mix(col, '#ffffff', .6)); return c; });
    return prop;
  }

  // ---------- cars ----------
  const PAINT = [
    { name: 'Pearl', hi: '#ffffff', a: '#f0e6dc', b: '#c9b6bd', c: '#83728c', lo: '#4b4262' }, { name: 'Wine', hi: '#ff9c86', a: '#d8323a', b: '#9c1c38', c: '#611233', lo: '#360c28' },
    { name: 'Lagoon', hi: '#b4fff0', a: '#2fa8a8', b: '#1b7486', c: '#164a68', lo: '#122a48' }, { name: 'Champagne', hi: '#fff2c4', a: '#e0b670', b: '#ac7f50', c: '#6e4b44', lo: '#3e2a38' }];
  const wheels = {};
  function wheel(r, f) { const k = r + '_' + f; if (wheels[k]) return wheels[k]; const s = r * 2 + 1, [c, g] = mk(s, s); disc(g, r + .5, r, r, '#0c0a12'); disc(g, r + .5, r, r - 2.6, '#8e8a9c'); disc(g, r + .5, r, r - 3.6, '#3a3648'); for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + f * Math.PI * .4 / 4; line(g, r, r, r + Math.cos(a) * (r - 3.4), r + Math.sin(a) * (r - 3.4), '#dcd8e6'); } R(g, r - 1, r - 1, 3, 3, '#f6f2ff'); R(g, r - 3, 1, 6, 1, '#2e2a38'); return wheels[k] = c; }
  const eyes = (g, w, h, P, rows) => shade(g, w, h, (x, y) => { for (const [to, k] of rows) if (y < to) return P[k]; });
  function coupe(P) {
    const [c, g] = mk(126, 40), W = 126, H = 40;
    poly(g, [[3, 17], [25, 16], [85, 17], [112, 19], [120, 21], [123, 24], [124, 29], [121, 33], [4, 33], [1, 29], [1, 20]], '#ffffff');
    eyes(g, W, H, P, [[18, 'hi'], [22, 'a'], [23, 'hi'], [25, 'a'], [28, 'b'], [29, 'lo'], [31, 'c'], [40, 'lo']]);
    poly(g, [[24, 17], [40, 5], [45, 3], [64, 3], [68, 5], [86, 18], [24, 18]], P.a); poly(g, [[24, 17], [40, 5], [45, 3], [47, 3], [33, 17]], P.b); // roof and pillars
    R(g, 44, 3, 21, 1, P.hi); line(g, 68, 5, 85, 17, '#1a1626'); line(g, 67, 5, 84, 17, P.hi);
    poly(g, [[27, 17], [40, 7], [43, 7], [36, 17]], '#241c38'); // rear glass
    poly(g, [[37, 16], [45, 6], [50, 6], [50, 16]], '#1d1830'); poly(g, [[53, 16], [53, 6], [64, 6], [78, 16]], '#1d1830');
    poly(g, [[69, 8], [71, 9], [82, 17], [80, 17]], '#56607e');
    R(g, 53, 14, 24, 2, '#3a2434'); // sill in dash light
    R(g, 57, 8, 5, 6, '#0e0a16'); R(g, 61, 10, 1, 3, '#e09a6c'); R(g, 55, 13, 8, 3, '#0e0a16'); R(g, 62, 14, 5, 1, '#0e0a16'); // driver
    R(g, 46, 8, 3, 8, '#120d1c'); line(g, 68, 16, 71, 13, '#0e0a16'); R(g, 72, 15, 4, 1, '#ff9a4e'); // headrest, wheel, dash
    line(g, 39, 14, 45, 7, '#6d6c96'); line(g, 66, 9, 70, 13, '#6d6c96');
    R(g, 36, 16, 49, 1, '#171222'); R(g, 51, 17, 1, 14, P.lo); R(g, 82, 18, 1, 12, P.lo); R(g, 55, 20, 6, 2, P.lo); R(g, 55, 20, 6, 1, '#fff6e6'); // door, handle
    R(g, 80, 13, 5, 4, P.b); R(g, 80, 13, 5, 1, P.hi);
    R(g, 14, 28, 96, 1, '#171222'); R(g, 14, 27, 96, 1, P.hi); // side moulding
    R(g, 1, 20, 7, 5, '#c01c28'); R(g, 1, 20, 7, 1, '#ff6a58'); R(g, 8, 20, 3, 5, '#ff9a3c'); R(g, 0, 27, 6, 5, P.c); R(g, 0, 27, 6, 1, P.hi); // tail
    R(g, 116, 21, 6, 4, '#fff6d4'); R(g, 112, 21, 4, 4, '#ff9a3c'); R(g, 118, 27, 7, 4, P.c); R(g, 118, 27, 7, 1, P.hi); R(g, 106, 31, 12, 2, '#ffcf6a'); // nose, fog lamp
    line(g, 20, 16, 14, 2, '#8a86a0'); R(g, 6, 14, 15, 1, P.b); R(g, 5, 13, 15, 1, P.hi); R(g, 9, 15, 2, 2, P.c);
    for (const x of [26, 100]) { disc(g, x + .5, 30, 11.4, '#0d0914', -11.4, 3); }
    return { c, w: 126, h: 40, wx: [26, 100], r: 9, tail: [3, 22], head: [122, 23] };
  }
  function sedan(P, o = {}) {
    const [c, g] = mk(116, 42);
    poly(g, [[3, 19], [26, 18], [84, 18], [110, 20], [114, 23], [115, 31], [112, 35], [4, 35], [1, 31], [1, 22]], '#ffffff'); eyes(g, 116, 42, P, [[20, 'hi'], [25, 'a'], [29, 'b'], [30, 'hi'], [32, 'c'], [42, 'lo']]);
    poly(g, [[22, 19], [32, 6], [36, 5], [70, 5], [73, 6], [88, 19]], P.a); R(g, 35, 5, 36, 1, P.hi);
    poly(g, [[27, 18], [35, 8], [44, 8], [44, 18]], '#1d1830'); poly(g, [[47, 18], [47, 8], [58, 8], [58, 18]], '#1d1830'); poly(g, [[61, 18], [61, 8], [70, 8], [82, 18]], '#1d1830');
    R(g, 63, 10, 5, 8, '#0c0914'); R(g, 49, 11, 4, 7, '#120d1c'); line(g, 30, 16, 36, 9, '#66648c'); if (o.stripe) { R(g, 2, 24, 112, 3, o.stripe); }
    for (const x of [45, 59]) R(g, x, 19, 1, 14, P.lo); R(g, 49, 22, 5, 1, '#fff'); R(g, 63, 22, 5, 1, '#fff'); R(g, 1, 22, 5, 7, '#c01c28'); R(g, 109, 22, 5, 5, '#fff2c8');
    if (o.taxi) { R(g, 47, 0, 13, 5, '#fff3b0'); R(g, 47, 0, 13, 1, '#ffffff'); R(g, 50, 2, 7, 1, '#d8322c'); R(g, 72, 13, 4, 2, '#ff4a3c'); }
    for (const x of [25, 93]) disc(g, x + .5, 32, 11, '#0d0914', -11, 3); return { c, w: 116, h: 42, wx: [25, 93], r: 9, tail: [2, 25], head: [114, 24] };
  }
  function kei() {
    const P = { hi: '#ffffff', a: '#dfe4e6', b: '#aab2c0', c: '#747a94', lo: '#40425c' }, [c, g] = mk(88, 52);
    poly(g, [[3, 5], [6, 2], [68, 2], [73, 4], [84, 23], [86, 26], [86, 43], [83, 45], [3, 45], [1, 42], [1, 8]], '#fff'); eyes(g, 88, 52, P, [[3, 'hi'], [26, 'a'], [27, 'hi'], [36, 'b'], [42, 'c'], [52, 'lo']]);
    poly(g, [[56, 22], [56, 7], [69, 7], [79, 22]], '#1d1830'); R(g, 61, 13, 5, 9, '#0c0914'); line(g, 58, 19, 66, 9, '#66648c'); R(g, 53, 6, 1, 38, P.lo); R(g, 30, 6, 1, 38, P.c); R(g, 1, 24, 3, 9, '#c01c28'); R(g, 82, 28, 4, 6, '#fff2c8');
    const t = text('豆腐', '#23506e'); g.drawImage(t, 12, 8); for (const x of [18, 69]) disc(g, x + .5, 43, 9.4, '#0d0914', -10, 3); return { c, w: 88, h: 52, wx: [18, 69], r: 7, tail: [1, 28], head: [86, 31] };
  }
  function dekotora() { // decorated long-haul truck
    const [c, g] = mk(196, 78), r = rng(3), L = [];
    R(g, 2, 6, 138, 54, '#25336e'); R(g, 2, 6, 138, 2, '#8a9af0'); R(g, 6, 11, 130, 44, '#132050'); // painted box: moon, wave, crane
    disc(g, 104, 29, 13, '#ffe6a8'); for (let k = 0; k < 130; k++) { const y = 47 - Math.abs(Math.sin(k * .09)) * 11; R(g, 6 + k, y, 1, 55 - y, '#2f7fae'); R(g, 6 + k, y, 1, 2, '#e8f8ff'); if (k % 3 === 0) R(g, 6 + k, y + 5, 1, 1, '#9fdcf0'); }
    g.drawImage(text('男の海道', '#ff6a4a'), 20, 14); R(g, 0, 60, 192, 6, '#8d90ac'); R(g, 0, 60, 192, 1, '#f4f4ff');
    poly(g, [[144, 14], [180, 14], [190, 36], [193, 40], [193, 64], [144, 64]], '#d83a48'); R(g, 144, 14, 36, 2, '#ffa090'); R(g, 144, 40, 49, 2, '#ffe9c0'); R(g, 144, 50, 49, 14, '#8a1c3c'); poly(g, [[156, 34], [156, 19], [178, 19], [185, 34]], '#1d1830'); R(g, 164, 25, 6, 9, '#0c0914'); R(g, 150, 14, 1, 50, '#6a1430');
    R(g, 146, 2, 38, 11, '#f0e6c8'); R(g, 146, 2, 38, 1, '#ffffff'); R(g, 148, 4, 34, 7, '#ff9a3c'); R(g, 189, 44, 5, 6, '#fff2c8'); R(g, 188, 58, 8, 8, '#d8dae8'); R(g, 0, 54, 3, 6, '#ff3a3a');
    for (let x = 4; x < 140; x += 8) L.push([x, 4], [x, 62]); for (let x = 148; x < 184; x += 6) L.push([x, 0]); for (let y = 12; y < 58; y += 8) L.push([141, y]);
    for (const x of [28, 50, 170]) disc(g, x + .5, 65, 12.4, '#0d0914', -12.4, 3); return { c, w: 196, h: 78, wx: [28, 50, 170], r: 10, tail: [2, 57], head: [194, 47], lamps: L };
  }
  function train() { const cw = 118, n = 6, [c, g] = mk(cw * n, 30), r = rng(77); for (let i = 0; i < n; i++) { const x = i * cw; R(g, x, 2, cw - 2, 26, '#c6cad6'); R(g, x, 2, cw - 2, 1, '#ffffff'); R(g, x, 6, cw - 2, 2, '#58c04a'); R(g, x, 21, cw - 2, 3, '#58c04a'); R(g, x, 24, cw - 2, 4, '#6a6e86'); for (let k = 6; k < cw - 12; k += 14) { const door = (k - 6) / 14 % 3 === 1; R(g, x + k, 9, door ? 10 : 12, door ? 15 : 9, door ? '#a4a9ba' : '#fff0b8'); if (door) { R(g, x + k + 1, 10, 3, 8, '#fff0b8'); R(g, x + k + 6, 10, 3, 8, '#fff0b8'); R(g, x + k + 5, 9, 1, 15, '#5a5e76'); } else for (let p = 0; p < 3; p++) if (r() < .6) { R(g, x + k + 1 + p * 4, 12, 3, 6, '#5a3c46'); R(g, x + k + 2 + p * 4, 11, 2, 2, '#38242e'); } } R(g, x + cw - 2, 10, 2, 14, '#23202f'); } return c; }
  function boat() { const [c, g] = mk(70, 24); poly(g, [[0, 15], [70, 13], [62, 22], [7, 22]], '#3a2030'); R(g, 1, 15, 68, 1, '#a86a4a'); R(g, 10, 5, 46, 2, '#5a2c30'); R(g, 7, 7, 52, 1, '#c87848'); R(g, 11, 8, 44, 7, '#ffd07a'); for (let x = 11; x < 55; x += 6) R(g, x, 8, 1, 7, '#6a3428'); for (let x = 13; x < 54; x += 6) { R(g, x, 9, 3, 4, '#ff5236'); R(g, x + 1, 10, 1, 2, '#ffb070'); } return c; }
  function hwSign(jp, en, no) { // expressway gantry sign
    const a = text(jp, '#ffffff'), b = text(en, '#e8fff2', 0, 16), w = Math.max(a.width, b.width) + 30, [c, g] = mk(w, 48); R(g, 0, 0, w, 48, '#d9efe2'); R(g, 1, 1, w - 2, 46, '#0f6b4c'); R(g, 1, 1, w - 2, 2, '#2c9670'); g.drawImage(a, 6, 5); g.drawImage(b, 6, 25);
    const x = w - 15; R(g, x, 10, 3, 27, '#fff'); poly(g, [[x + 1.5, 5], [x + 8, 14], [x - 5, 14]], '#fff'); return c; }
  return { mk, mix, rng, hash, R, line, poly, disc, glow, add, grad, haze, text, sign, tower, skyline, tokyoTower, tocho, cocoon, street, props, PAINT, wheel, coupe, sedan, kei, dekotora, train, boat, hwSign, BAYER };
})();
