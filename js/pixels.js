// Small pixel drawings and lettering for the start-up screens, painted on canvases at one dot per pixel.
const FONT = {
  A: '01110 10001 10001 11111 10001 10001 10001',
  C: '01111 10000 10000 10000 10000 10000 01111',
  D: '11110 10001 10001 10001 10001 10001 11110',
  E: '11111 10000 10000 11110 10000 10000 11111',
  H: '10001 10001 10001 11111 10001 10001 10001',
  I: '11111 00100 00100 00100 00100 00100 11111',
  K: '10001 10010 10100 11000 10100 10010 10001',
  L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001',
  N: '10001 11001 10101 10101 10011 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000',
  R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110',
  T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100',
  Y: '10001 10001 01010 00100 00100 00100 00100',
  Z: '11111 00001 00010 00100 01000 10000 11111',
  ' ': '000 000 000 000 000 000 000',
};
export function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  return c;
}
/** Block lettering. scale: dots per font cell. lean: dots shifted per row. ink(x, y, h) gives a colour; edge and drop are outlines. */
export function letters(text, { scale = 2, lean = 0, ink, edge = null, drop = null, gap = 1 }) {
  const rows = [...text].map(k => FONT[k].split(' ')),
    H = 7 * scale,
    slide = Math.ceil(H * lean),
    W = rows.reduce((a, r) => a + (r[0].length + gap) * scale, 0) + slide + 6,
    dots = [];
  let x0 = 2;
  for (const r of rows) {
    r.forEach((line, y) =>
      [...line].forEach((on, x) => {
        if (on === '1')
          for (let j = 0; j < scale; j++)
            for (let i = 0; i < scale; i++) dots.push([x0 + x * scale + i + Math.round((H - 1 - y * scale - j) * lean), 2 + y * scale + j]);
      }),
    );
    x0 += (r[0].length + gap) * scale;
  }
  return canvas(W, H + 6, g => {
    if (drop) {
      g.fillStyle = drop;
      for (const [x, y] of dots) g.fillRect(x, y + 1, 3, 3);
    }
    if (edge) {
      g.fillStyle = edge;
      for (const [x, y] of dots) g.fillRect(x - 1, y - 1, 3, 3);
    }
    for (const [x, y] of dots) {
      g.fillStyle = ink(x, y - 2, H);
      g.fillRect(x, y, 1, 1);
    }
  });
}
const steps = (list, k) => list[Math.max(0, Math.min(list.length - 1, Math.floor(k * list.length)))];
export const gameName = () =>
  letters('MAYONAKA DRIVE', {
    scale: 4,
    lean: 0.28,
    edge: '#1b0f24',
    drop: '#c23a4c',
    ink: (x, y, h) => steps(['#ffffff', '#fff3d0', '#ffe0a0', '#ffc27a', '#6a2440', '#ff6a5e', '#ff8a6e', '#ffb09c', '#ffe6d0'], y / h),
  });
export const hazardName = () =>
  letters('HZRDS', { scale: 5, lean: 0.14, edge: '#000', ink: (x, y) => ((x + y) % 14 < 7 ? '#ffc81e' : '#f59a0c') });
export const smallName = (text, colour) => letters(text, { scale: 1, gap: 2, ink: () => colour });
export const campsName = () =>
  letters('CHAMELEON', {
    scale: 3,
    edge: '#0a1a14',
    drop: '#0e4a38',
    ink: (x, y, h) => steps(['#d8ffb0', '#a6f07a', '#6ee07a', '#3cc48a', '#2aa79a'], y / h),
  });
/** A warning triangle over a road, with hazard tape */
export const hazardSign = () =>
  canvas(56, 48, g => {
    for (let y = 0; y < 46; y++) {
      const w = Math.round(y * 0.58) + 1;
      g.fillStyle = '#ffc81e';
      g.fillRect(28 - w, y + 1, w * 2, 1);
      if (y > 9 && y < 41) {
        const q = Math.round((y - 9) * 0.55);
        g.fillStyle = '#15121a';
        g.fillRect(28 - q, y + 1, q * 2, 1);
      }
    }
    g.fillStyle = '#ffc81e'; // a bolt that is also an H
    for (const [x, y, w, h] of [
      [22, 22, 4, 16],
      [30, 22, 4, 16],
      [22, 28, 12, 4],
    ])
      g.fillRect(x, y, w, h);
    g.fillStyle = '#fff2b0';
    for (let y = 2; y < 40; y += 1) g.fillRect(28 - Math.round(y * 0.58), y + 1, 1, 1);
  });
/** The chameleon on its branch, a tent and a camp fire behind */
export const chameleon = () =>
  canvas(96, 62, g => {
    const dot = (x, y, c) => ((g.fillStyle = c), g.fillRect(Math.round(x), Math.round(y), 1, 1)),
      blob = (cx, cy, rx, ry, f) => {
        for (let y = -ry; y <= ry; y++)
          for (let x = -rx; x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) dot(cx + x, cy + y, f(x / rx, y / ry, x, y));
      },
      skin = (u, v, x, y) => {
        const l = -v + (((x + y) & 1) - 0.5) * 0.35;
        return ((x + 40) % 9 < 3 && v < 0.55 && l > -0.6 ? ['#2c9a78', '#46c088', '#8cf0a0'] : ['#2a8a4a', '#58c85a', '#b4f27a'])[
          l < -0.25 ? 0 : l < 0.45 ? 1 : 2
        ];
      };
    for (let y = 0; y < 22; y++) {
      // tent
      const w = Math.round(y * 0.75);
      g.fillStyle = '#d8643c';
      g.fillRect(78 - w, 26 + y, w, 1);
      g.fillStyle = '#8a3048';
      g.fillRect(78, 26 + y, w, 1);
      if (y > 7) ((g.fillStyle = '#ffd27a'), g.fillRect(78 - Math.round((y - 7) * 0.4), 26 + y, Math.round((y - 7) * 0.4), 1));
    }
    g.fillStyle = '#6a4030'; // branch
    g.fillRect(2, 48, 92, 4);
    g.fillStyle = '#9a6444';
    g.fillRect(2, 48, 92, 1);
    g.fillStyle = '#3f2622';
    g.fillRect(2, 51, 92, 1);
    for (let a = 0; a < 13.5; a += 0.03) {
      // tail: a spiral that opens into the back
      const r = 1 + a * 0.82,
        t = a - 0.9,
        w = 1 + a * 0.1;
      for (let i = -w; i <= w; i += 0.7)
        dot(16 + Math.cos(t) * (r + i), 36 + Math.sin(t) * (r + i) * 0.95, i < -w * 0.3 ? '#2a8a4a' : i > w * 0.5 ? '#b4f27a' : '#58c85a');
    }
    blob(39, 31, 18, 11, skin);
    for (let x = 24; x < 56; x += 3) dot(x, 20 + Math.abs(x - 39) ** 2 / 34, '#e8ffb0'); // crest
    for (const [x, d] of [
      [29, -1],
      [47, 1],
    ]) {
      // legs hold the branch
      for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) dot(x + k + d * (i < 5 ? i : 9 - i) * 0.6, 39 + i, k ? '#46b058' : '#2a8a4a');
      g.fillStyle = '#58c85a';
      g.fillRect(x - 2, 47, 8, 3);
    }
    blob(59, 28, 10, 8, skin);
    for (let i = 0; i < 11; i++)
      ((g.fillStyle = i > 7 ? '#b4f27a' : '#58c85a'), g.fillRect(50 + i, 21 - Math.round(i * 0.1) - (i < 6 ? 6 - i : 0) + 2, 2, 6)); // casque
    g.fillStyle = '#1d5a3a';
    g.fillRect(59, 32, 10, 1);
    blob(60, 26, 4, 4, (u, v) => (u * u + v * v > 0.7 ? '#2a8a4a' : '#ffd27a'));
    g.fillStyle = '#160c18';
    g.fillRect(60, 25, 3, 3);
    g.fillStyle = '#fff';
    g.fillRect(61, 25, 1, 1);
  });
/** Memory card, for saving */
export const saveCard = () =>
  canvas(16, 18, g => {
    const r = (c, ...a) => ((g.fillStyle = c), g.fillRect(...a));
    r('#0a0612', 1, 0, 14, 18);
    r('#0a0612', 0, 1, 16, 16);
    r('#594b76', 1, 1, 14, 16);
    r('#8a78ac', 1, 1, 14, 1);
    r('#1b0f24', 3, 4, 10, 6);
    r('#8ff5dc', 4, 5, 8, 4);
    r('#1b0f24', 6, 6, 1, 2);
    r('#1b0f24', 9, 6, 1, 2);
    for (let x = 3; x < 13; x += 2) r('#ffd27a', x, 13, 1, 3);
  });
