// The single-track railway along the alley line at x = -5, between Shimbashi and Ginza, and its train.
import { THREE, Mesher } from '../kit.js';
import { ZS } from './grid.js';

/** Footprint: x from -7.2 to -2.8, the whole way from z0 to z1; underside at 6.4 m */
export const VIA = { x: -5, half: 2.2, z0: -560, z1: 580, under: 6.4 };

export function buildViaduct(layer, say) {
  const { x, half, z0, z1, under } = VIA,
    top = under + 1,
    near = z => ZS.find(q => Math.abs(z - q) < 14);
  for (let z = z0; z < z1; z += 10) {
    const m = layer.solid(x, z + 5).at(new THREE.Matrix4().makeTranslation(x, 0, z + 5)),
      over = near(z + 5) !== undefined,
      steel = over ? '#2f5c50' : '#565064';
    m.set('#3a3644').box(0, under + 0.45, 0, half * 2 - 0.2, 0.5, 10, 'fb');
    for (const sd of [-1, 1]) {
      m.set(steel, 0.08, 0.3).box(sd * (half - 0.12), under, 0, 0.24, over ? 1.35 : 1.0, 10, 'fb');
      m.set(steel, 0.06).box(sd * half - sd * 0.02, under, 0, 0.06, 0.14, 10, 'fb');
      for (let k = -4; k <= 4; k += 2) m.box(sd * (half - 0.01), under + 0.14, k, 0.05, over ? 1.15 : 0.85, 0.16, '');
      m.set('#6a6478', 0.05).box(sd * (half - 0.08), top + (over ? 0.35 : 0), 0, 0.12, over ? 0.6 : 0.85, 10, '');
      m.set('#8a8694', 0.1, 0.6).box(sd * 0.72, top, 0, 0.09, 0.12, 10, 'fbd');
    }
  }
  // columns in the alley and at the back of each pavement, never in a carriageway
  const posts = [];
  for (let z = z0 + 6; z < z1; z += 16) if (near(z) === undefined) posts.push(z);
  for (const q of ZS) posts.push(q - 11.3, q + 11.3);
  for (const z of posts) {
    const m = layer.solid(x, z).at(new THREE.Matrix4().makeTranslation(x, 0, z));
    m.set('#4a4456', 0.05);
    for (const sd of [-1, 1]) m.box(sd * (half - 0.35), 0, 0, 0.55, under, 0.7);
    m.box(0, under - 0.5, 0, half * 2, 0.5, 0.8, '');
    if (near(z) !== undefined) {
      m.set('#e8b020', 0.35);
      for (const sd of [-1, 1]) for (let y = 0.4; y < 2.2; y += 0.6) m.box(sd * (half - 0.35), y, 0, 0.58, 0.3, 0.73, '');
    }
  }
  // over every street: height limit and an advertisement on the girder, lamps underneath
  ZS.forEach((q, i) => {
    for (const sd of [-1, 1]) {
      const m = layer.solid(x, q).at(new THREE.Matrix4().makeRotationY((sd * Math.PI) / 2).setPosition(x + sd * (half + 0.04), 0, q));
      const [ad, c] = [
        ['まどろみ珈琲', '#ffc870'],
        ['夜鳴き堂の胃腸薬', '#ff6a8a'],
        ['しおさい不動産', '#70d8ff'],
        ['こがね湯', '#ffe080'],
      ][(i + (sd > 0 ? 2 : 0)) % 4];
      // driving on the left, the sign to read is left of centre
      m.set('#10101c', 0.15).box(-3.8, under + 0.1, 0, 6.8, 1.2, 0.06, '');
      say(m, ad, -3.8, under + 0.22, 0.05, 0.96, c, { emit: 1.9 });
      m.set('#f0d030', 0.5).box(2.6, under + 0.22, 0, 3.7, 0.95, 0.05, '');
      say(m, '制限高 4.7m', 2.6, under + 0.34, 0.04, 0.72, '#181410', { emit: 0.4 });
    }
    for (const dz of [-4, 4]) {
      const m = layer.solid(x, q + dz).at(new THREE.Matrix4().makeTranslation(x, 0, q + dz));
      m.set('#ffb060', 4).box(0, under + 0.32, 0, 1.4, 0.1, 0.28, 't');
      layer.lamp(x, under, q + dz, { color: '#ff9a4a', reach: 16, power: 1.3, down: 0.6 });
    }
  });
  // catenary masts and wire
  for (let z = z0 + 10; z < z1; z += 36) {
    const m = layer.solid(x, z).at(new THREE.Matrix4().makeTranslation(x, 0, z));
    m.set('#4a4858', 0.05)
      .box(half - 0.25, top, 0, 0.16, 5, 0.16)
      .bar([half - 0.25, top + 4.8, 0], [-0.3, top + 4.8, 0], 0.09);
    m.set('#0c0a10').bar([0, top + 4.6, 0], [0, top + 4.6, 36], 0.03);
  }

  // the train: four cars in one mesh that slides along the line
  const t = new Mesher(),
    LEN = 17;
  for (let i = 0; i < 4; i++) {
    const c = (i - 1.5) * (LEN + 0.6);
    t.set('#b8bcc8', 0.14, 0.7).box(0, 0.55, c, 2.8, 2.75, LEN, '');
    t.set('#2a8a58', 0.5).box(0, 1.25, c, 2.83, 0.28, LEN + 0.02, 'fb');
    t.set('#6a6e7a', 0.1).box(0, 3.3, c, 2.3, 0.22, LEN - 0.6, '');
    t.set('#14121a')
      .box(0, 0, c - 5.5, 2.3, 0.55, 3, '')
      .box(0, 0, c + 5.5, 2.3, 0.55, 3, '');
    for (const sd of [-1, 1])
      for (let k = 0; k < 7; k++) {
        const z = c - 6.9 + k * 2.3,
          door = k % 3 === 1;
        t.set('#ffe8b0', 1.5).box(sd * 1.41, door ? 1.7 : 1.75, z, 0.03, door ? 1.1 : 0.95, door ? 1.0 : 1.7, 'fbtd');
        t.set('#3a3040', 0.2);
        if (!door && (k * 7 + i * 3) % 5 < 3) t.box(sd * 1.43, 1.75, z + ((k + i) % 3) * 0.3 - 0.3, 0.02, 0.55, 0.34, 'fbtd');
      }
  }
  for (const sd of [-1, 1]) {
    const e = sd * (2 * (LEN + 0.6) - 0.3);
    t.set('#14182a', 0.1).box(0, 1.7, e, 2.3, 1.1, 0.05, '');
    for (const q of [-0.8, 0.8]) t.set(sd > 0 ? '#ff3020' : '#fff4d0', 4).box(q, 1.0, e + sd * 0.03, 0.3, 0.18, 0.04, '');
  }
  const train = t.mesh(layer.mat);
  train.position.set(x, top + 0.1, 0);
  layer.group.add(train);
  const PERIOD = 46,
    SPEED = 24;
  return time => {
    const u = (((time + 20) % PERIOD) + PERIOD) % PERIOD,
      dir = Math.floor((time + 20) / PERIOD) % 2 ? -1 : 1,
      d = -500 + u * SPEED;
    train.visible = d < 540;
    train.position.z = 5 + d * dir;
    train.rotation.y = dir > 0 ? Math.PI : 0; // white lamps lead
  };
}
