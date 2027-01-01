// Everything flat in your own garage, painted on one sheet: bricks, tiles and boards for its walls, signs, posters, the street over the way.
import { Atlas, rng } from '../kit.js';
import { SIGNS } from '../home.js';

const T = 128, // a wall tile in pixels: 1.6 m of wall
  PAD = 4;
export const TILE = 1.6;
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)),
  hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)),
  css = c => `rgb(${c[0]},${c[1]},${c[2]})`;

export function paintHome() {
  const atlas = new Atlas(1024),
    r = rng(404),
    P = { atlas };
  /** A picture that repeats: painted a little over its edges, so that no seam shows from far off. fn(px, x, y) paints it once, at an offset */
  const tile = fn => {
    const big = atlas.draw(T + PAD * 2, T + PAD * 2, g => {
        const one = document.createElement('canvas');
        one.width = one.height = T;
        fn(one.getContext('2d', { willReadFrequently: true }));
        for (const x of [-T, 0, T]) for (const y of [-T, 0, T]) g.drawImage(one, x + PAD, y + PAD);
      }),
      S = atlas.size;
    return { uv: [(big.x + PAD) / S, 1 - (big.y + PAD + T) / S, (big.x + PAD + T) / S, 1 - (big.y + PAD) / S], w: T, h: T };
  };
  /** Dirt that runs down and lies about: a few hundred faint pixels */
  const age = (g, n, k = 0.12, col = '10,6,12') => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(${col},${(r() * k).toFixed(3)})`;
      const w = 1 + ((r() * 5) | 0);
      g.fillRect((r() * T) | 0, (r() * T) | 0, w, r() < 0.3 ? 3 + r() * 14 : w);
    }
  };
  const bricks = (g, cols, joint, bw = 16, bh = 8, off = true, lift = 0) => {
    g.fillStyle = joint;
    g.fillRect(0, 0, T, T);
    for (let y = 0, j = 0; y < T; y += bh, j++)
      for (let x = 0; x < T; x += bw) {
        const c = mix(hex(cols[(r() * cols.length) | 0]), [0, 0, 0], r() * 0.16),
          X = x + (off && j % 2 ? bw / 2 : 0);
        for (const q of X + bw > T ? [X, X - T] : [X]) {
          g.fillStyle = css(c);
          g.fillRect(q, y, bw - 1, bh - 1);
          g.fillStyle = css(mix(c, [255, 235, 210], 0.14 + lift));
          g.fillRect(q, y, bw - 1, 1);
          if (r() < 0.2) {
            g.fillStyle = css(mix(c, [0, 0, 0], 0.3));
            g.fillRect(q + 2 + r() * 8, y + 2, 2 + r() * 4, 2);
          }
        }
      }
  };
  const RED = ['#9a4a35', '#a4523a', '#8a3f30', '#b0603f', '#7c3a30', '#94503f'];
  // upper and lower half of each wall, and what the vaults are made of
  P.walls = [
    {
      up: tile(g => (bricks(g, RED, '#3e2a28'), age(g, 260, 0.3))),
      low: tile(g => (bricks(g, ['#7e3f32', '#8a4636', '#6c3630', '#5f3430'], '#2c2024'), age(g, 420, 0.42))),
      vault: tile(g => (bricks(g, ['#80402f', '#8c4834', '#6e362c', '#98553a'], '#33221f', 8, 16), age(g, 300, 0.4))),
      trim: ['#4a3a38', 0.15],
      gloss: 0.12,
    },
    {
      up: tile(g => (bricks(g, ['#d6cfc0', '#dcd5c8', '#cdc5b4', '#d9d0bd'], '#a89f90'), age(g, 200, 0.16, '80,50,30'))),
      low: tile(g => (bricks(g, ['#2f6a5c', '#2b6255', '#33705f', '#285a4f'], '#1c423c'), age(g, 200, 0.2))),
      vault: tile(g => (bricks(g, ['#c4bcae', '#cbc3b4', '#b9b0a0'], '#8f8678', 8, 16), age(g, 260, 0.2, '70,40,24'))),
      trim: ['#c9762f', 0.4],
      gloss: 0.2,
    },
    {
      up: tile(g => bricks(g, ['#efe6cf', '#e9dfc5', '#f3ebd8', '#e4d9bd'], '#8d8672', 16, 8, true, 0.3)),
      low: tile(g => {
        bricks(g, ['#1f5a45', '#1a5040', '#24634c', '#174838'], '#0e2c24', 16, 16, false, 0.12);
        g.fillStyle = '#e9c25a';
        g.fillRect(0, 0, T, 3);
      }),
      vault: tile(g => bricks(g, ['#e2d8c0', '#dacfb4', '#e8dfca'], '#a39a84', 16, 8, true, 0.2)),
      trim: ['#15392f', 0.7],
      gloss: 0.55,
    },
    {
      up: tile(g => {
        for (let x = 0; x < T; x += 16) {
          const c = mix(hex(['#8a5230', '#94592f', '#7d4828', '#9c6338'][(r() * 4) | 0]), [0, 0, 0], r() * 0.14);
          g.fillStyle = css(c);
          g.fillRect(x, 0, 16, T);
          for (let i = 0; i < 9; i++) {
            g.fillStyle = `rgba(40,16,6,${(0.12 + r() * 0.2).toFixed(2)})`;
            g.fillRect(x + 1 + ((r() * 13) | 0), 0, 1, T);
          }
          if (r() < 0.6) {
            const y = 12 + r() * 100;
            g.fillStyle = 'rgba(40,14,4,.55)';
            g.fillRect(x + 5, y, 5, 7);
            g.fillStyle = 'rgba(20,6,2,.6)';
            g.fillRect(x + 6, y + 2, 3, 3);
          }
          g.fillStyle = '#2a1408';
          g.fillRect(x, 0, 2, T);
          g.fillStyle = css(mix(c, [255, 210, 150], 0.3));
          g.fillRect(x + 2, 0, 1, T);
        }
      }),
      low: tile(g => {
        g.fillStyle = '#2b1a14';
        g.fillRect(0, 0, T, T);
        for (let x = 0; x < T; x += 64) {
          g.fillStyle = '#3a241a';
          g.fillRect(x + 5, 8, 54, 112);
          g.fillStyle = '#4c3022';
          g.fillRect(x + 5, 8, 54, 2);
          g.fillRect(x + 5, 8, 2, 112);
          g.fillStyle = '#1b0f0b';
          g.fillRect(x + 5, 118, 54, 2);
          g.fillRect(x + 57, 8, 2, 112);
        }
        age(g, 120, 0.2);
      }),
      vault: tile(g => {
        for (let y = 0; y < T; y += 16) {
          g.fillStyle = css(mix(hex('#5c3622'), [0, 0, 0], r() * 0.25));
          g.fillRect(0, y, T, 16);
          g.fillStyle = '#1e0f08';
          g.fillRect(0, y, T, 2);
        }
        age(g, 160, 0.2);
      }),
      trim: ['#c98a45', 0.7],
      gloss: 0.4,
    },
    {
      up: tile(g => {
        g.fillStyle = '#131a38';
        g.fillRect(0, 0, T, T);
        // sea waves, in lacquer a little lighter than its ground
        for (let j = 0; j < 9; j++)
          for (let i = -1; i < 5; i++) {
            const x = i * 32 + (j % 2 ? 16 : 0) + 16,
              y = j * 16 + 16;
            g.fillStyle = '#131a38';
            g.beginPath();
            g.arc(x, y, 16, 0, 7);
            g.fill();
            for (const q of [15, 10, 5]) {
              g.strokeStyle = '#26356b';
              g.lineWidth = 1.6;
              g.beginPath();
              g.arc(x, y, q, Math.PI, 2 * Math.PI);
              g.stroke();
            }
          }
      }),
      low: tile(g => {
        g.fillStyle = '#0a0b16';
        g.fillRect(0, 0, T, T);
        for (const [a, c] of [
          [6, '#c79a3f'],
          [10, '#3c2f1c'],
        ]) {
          g.strokeStyle = c;
          g.lineWidth = 1.5;
          g.strokeRect(a, a, T - a * 2, T - a * 2);
        }
      }),
      vault: tile(g => {
        g.fillStyle = '#0d1228';
        g.fillRect(0, 0, T, T);
        g.fillStyle = '#070a18';
        for (let i = 0; i < T; i += 32) (g.fillRect(i, 0, 1, T), g.fillRect(0, i, T, 1));
        for (let i = 0; i < 16; i++) {
          g.fillStyle = r() < 0.3 ? '#ffe9b0' : '#6f7fc0';
          g.fillRect((r() * T) | 0, (r() * T) | 0, 1, 1);
        }
      }),
      trim: ['#d8a94a', 0.9],
      gloss: 0.75,
    },
  ];

  // ---------- lettering. None has a ground of its own unless it says so
  const text = (s, size, color, pad = 3, bg = null) =>
      atlas.draw(Atlas.measure(s, size) + pad * 2, size + pad * 2, (c, w, h) => {
        if (bg) ((c.fillStyle = bg), c.fillRect(0, 0, w, h));
        Atlas.text(c, s, pad, pad, color, size);
      }),
    sign = (s, fg, bg, size, o = {}) => atlas.sign(s, { fg, bg, size, pad: 6, ...o });
  P.text = text;
  P.signs = SIGNS.map(([jp, en]) => ({ jp: text(jp, 56, '#ffffff', 5), en: text(en, 22, '#ffffff', 3) }));
  P.rent = sign('貸', '#fff6e0', '#c4281c', 64, { sub: 'TO LET', subSize: 14 });
  P.no = [1, 2, 3, 4, 5].map(n => text(String(n), 72, '#e9e2d2', 4));
  P.fire = sign('火気注意', '#fff4e4', '#c02a2a', 20);
  P.quiet = sign('頭上注意', '#201808', '#f0b82c', 20, { sub: 'MIND YOUR HEAD' });
  P.name = sign('猫', '#ffd8b0', '#5a2c1c', 22);
  P.cold = text('つめた〜い', 18, '#ffffff');
  P.warm = text('あったか〜い', 18, '#ffffff');
  P.jazz = text('ジャズ 歌謡曲', 18, '#ffe9b8');
  P.sim = text('湾岸レーサー', 24, '#ffffff', 4);
  P.map = text('東京', 40, '#ffd9a0', 4);
  P.bar = text('本日の一杯', 20, '#f4e8cc', 3);
  P.crew = text('仲間', 40, '#ffb35c', 4);
  // over the way
  P.street = [
    sign('居酒屋', '#ffd070', '#5a140e', 30, { vertical: true }),
    sign('スナック 舞', '#ff9ad0', '#3a0a2a', 26),
    sign('ラーメン', '#fff0c0', '#b0261a', 32),
    sign('喫茶 月', '#9af5e0', '#0a2a30', 28),
    sign('質', '#ffffff', '#1c3a9a', 44),
    sign('麻雀', '#b8ffb0', '#0c3a1c', 34, { vertical: true }),
    sign('やきとり', '#ffe0a0', '#7a1c10', 28, { vertical: true }),
    sign('HOTEL', '#a8c8ff', '#101440', 24),
  ];
  const card = (w, h, bg, fn) => atlas.draw(w, h, g => ((g.fillStyle = bg), g.fillRect(0, 0, w, h), fn(g))),
    centre = (g, s, w, y, c, size) => Atlas.text(g, s, Math.round((w - Atlas.measure(s, size)) / 2), y, c, size);
  // a lit shop window with a few heads in it, and a curtain over a door
  P.shop = ['#ffc070', '#ff9a58', '#ffe0a8'].map((c, k) =>
    card(96, 64, '#1c0f0c', g => {
      for (let i = 0; i < 4; i++) {
        g.fillStyle = css(mix(hex(c), [60, 20, 10], r() * 0.35));
        g.fillRect(3 + i * 23, 4, 21, 56);
        g.fillStyle = 'rgba(60,20,10,.55)';
        g.fillRect(3 + i * 23, 40 + r() * 8, 21, 20);
        if ((i + k) % 2) {
          g.fillStyle = '#2a120e';
          g.beginPath();
          g.arc(13 + i * 23, 34, 5, 0, 7);
          g.fill();
          g.fillRect(6 + i * 23, 39, 15, 21);
        }
      }
      g.fillStyle = '#ffffff';
      g.globalAlpha = 0.25;
      g.fillRect(3, 6, 90, 4);
    }),
  );
  P.noren = card(72, 28, '#24407a', g => {
    g.fillStyle = '#f4ead2';
    for (let i = 1; i < 4; i++) g.fillRect(i * 18 - 1, 8, 1, 20);
    centre(g, 'めし', 72, 5, '#f4ead2', 20);
  });
  // posters for bare places on a wall
  P.posters = [
    card(72, 100, '#12204a', g => {
      g.fillStyle = '#ffcf6a';
      g.beginPath();
      g.arc(48, 34, 15, 0, 7);
      g.fill();
      g.fillStyle = '#0a1028';
      for (let i = 0; i < 8; i++) g.fillRect(i * 9, 62 - ((i * 37) % 23), 8, 40);
      g.fillStyle = '#ff5a86';
      g.fillRect(0, 74, 72, 2);
      centre(g, '真夜中', 72, 6, '#fff4e2', 16);
      centre(g, 'MIDNIGHT', 72, 82, '#7fe9ff', 11);
    }),
    card(72, 100, '#e9dcc0', g => {
      g.fillStyle = '#c4382c';
      g.fillRect(0, 0, 72, 34);
      g.fillStyle = '#20202c';
      g.fillRect(12, 52, 48, 10);
      g.fillRect(22, 43, 26, 10);
      g.fillRect(16, 60, 10, 7);
      g.fillRect(46, 60, 10, 7);
      centre(g, '湾岸', 72, 8, '#fff4e2', 20);
      centre(g, 'WANGAN 24', 72, 78, '#20202c', 11);
    }),
    card(72, 100, '#0c3a3a', g => {
      g.fillStyle = '#ffb35c';
      for (let i = 0; i < 6; i++) g.fillRect(10 + i * 9, 76 - i * 8, 6, 14 + i * 8);
      centre(g, '夏祭り', 72, 6, '#ffe9b8', 18);
      centre(g, '川の夜', 72, 28, '#8ff5e0', 14);
    }),
  ];
  // the picture tube of the racing cabinet, and Tokyo under glass
  P.screen = card(96, 72, '#120a2a', g => {
    const sky = g.createLinearGradient(0, 0, 0, 40);
    sky.addColorStop(0, '#2a1060');
    sky.addColorStop(1, '#ff5a86');
    g.fillStyle = sky;
    g.fillRect(0, 0, 96, 38);
    g.fillStyle = '#ffe28a';
    g.beginPath();
    g.arc(48, 34, 11, 0, 7);
    g.fill();
    g.fillStyle = '#1a0c34';
    for (let i = 0; i < 12; i++) g.fillRect(i * 8, 38 - ((i * 29) % 17), 7, 20);
    g.fillStyle = '#22243c';
    g.beginPath();
    g.moveTo(42, 38);
    g.lineTo(54, 38);
    g.lineTo(96, 72);
    g.lineTo(0, 72);
    g.fill();
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) g.fillRect(48 - i * 0.6, 42 + i * i * 1.7, 1 + i, 2 + i);
    g.fillStyle = '#ff3b30';
    g.fillRect(36, 54, 24, 9);
    g.fillStyle = '#ffd0c0';
    g.fillRect(40, 49, 16, 6);
    Atlas.text(g, '248', 4, 3, '#7fffa8', 14);
  });
  P.tokyo = card(128, 80, '#07131f', g => {
    g.fillStyle = '#0c2c44';
    g.beginPath();
    g.moveTo(70, 80);
    g.quadraticCurveTo(76, 50, 104, 46);
    g.lineTo(128, 52);
    g.lineTo(128, 80);
    g.fill();
    g.strokeStyle = '#2f5f7a';
    g.lineWidth = 1;
    for (let i = 0; i < 26; i++) {
      g.beginPath();
      g.moveTo(r() * 128, r() * 60);
      g.lineTo(r() * 128, r() * 60);
      g.stroke();
    }
    g.strokeStyle = '#ffb04a';
    g.lineWidth = 2.4;
    g.beginPath();
    g.ellipse(58, 34, 34, 20, 0.2, 0, 7);
    g.stroke();
    g.strokeStyle = '#ff5a86';
    g.beginPath();
    g.moveTo(0, 26);
    g.lineTo(30, 32);
    g.moveTo(82, 46);
    g.lineTo(100, 60);
    g.lineTo(128, 68);
    g.stroke();
    g.fillStyle = '#7fffc0';
    for (let i = 0; i < 9; i++) g.fillRect(16 + r() * 86, 8 + r() * 46, 3, 3);
  });
  // a clock face without its hands
  P.dial = card(96, 96, '#f6f0dc', g => {
    g.fillStyle = '#17141c';
    for (let i = 0; i < 60; i++) {
      g.save();
      g.translate(48, 48);
      g.rotate((i * Math.PI) / 30);
      g.fillRect(i % 5 ? -0.5 : -2, -44, i % 5 ? 1 : 4, i % 5 ? 4 : 10);
      g.restore();
    }
    centre(g, '有楽町', 96, 58, '#8a2a22', 12);
  });
  return P;
}
/** What the trophy wall has to write and show, on a sheet of its own that is painted again on every visit */
export const board = () => new Atlas(512);
export { Atlas };
