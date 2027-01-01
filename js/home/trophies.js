// The trophy wall of your own garage: everything on it comes from what is in the save already, nothing is kept for it. Pure (Node) but for `hang`.
import { EVENTS, RIVALS } from '../career.js';
import { CUPS, wins } from '../cups.js';
import { LICENCES, gradeOf } from '../school.js';
import { MYTHS } from '../myths.js';
import * as turf from '../turf.js';
import * as mastery from '../mastery.js';

const METAL = { gold: '#ffc23a', silver: '#d4dcea', bronze: '#d07a3a' };
/** What hangs there: medals counted, the five bosses, cups, licences, cars you know well, areas, cars nobody sells */
export function trophies(state) {
  const medals = { gold: 0, silver: 0, bronze: 0 },
    list = [];
  for (const e of EVENTS) {
    const m = state.done?.[e.id]?.medal;
    if (METAL[m]) {
      medals[m]++;
      list.push(m);
    }
  }
  const order = ['gold', 'silver', 'bronze'];
  list.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return {
    medals,
    list,
    events: EVENTS.length,
    bosses: EVENTS.filter(e => e.boss).map(e => ({
      id: e.rivals[0],
      name: RIVALS[e.rivals[0]].name,
      event: e.name,
      won: !!state.done?.[e.id],
    })),
    cups: wins(state).map(c => ({ id: c.id, name: c.name, color: c.color })),
    cupsAll: CUPS.length,
    licences: LICENCES.map(l => ({ id: l.id, name: l.name, grade: gradeOf(state, l.id) })),
    masters: Object.keys(state.cars || {})
      .map(id => ({ id, level: mastery.levelOf(state, id) || 0 }))
      .filter(c => c.level >= 5)
      .sort((a, b) => b.level - a.level),
    areas: (turf.owned(state) || []).slice(),
    areaNames: (turf.owned(state) || []).map(id => turf.AREAS?.[id]?.name || String(id)),
    myths: MYTHS.filter(m => state.done?.[m.event]).map(m => m.id),
  };
}
/** How many things hang there, for the line on the screen */
export const total = t =>
  t.list.length +
  t.bosses.filter(b => b.won).length +
  t.cups.length +
  t.licences.filter(l => l.grade).length +
  t.masters.length +
  t.areas.length;

/** Hangs it all: m solid, g light, B the sheet its pictures are painted on. x along the wall (4.9 m), y up, z into the room */
export function hang({ m, g, B, Atlas, t, face, shelf, state }) {
  const W = 4.6,
    gold = k => m.set('#d8a94a', k, 0.9);
  // a dark board with a brass edge and a strip of light over it
  m.set('#2a1420', 0.03, 0.25).box(0, 0.78, 0.03, W, 1.62, 0.05, '');
  gold(0.12);
  m.box(0, 0.76, 0.045, W + 0.05, 0.03, 0.06, '').box(0, 2.39, 0.045, W + 0.05, 0.03, 0.06, '');
  for (const s of [-1, 1]) m.box(s * (W / 2 + 0.01), 0.76, 0.045, 0.03, 1.66, 0.06, '');
  m.set('#1a1218', 0.02, 0.5).box(0, 2.42, 0.13, W - 0.4, 0.05, 0.14, '');
  m.set('#ffe2b0', 3).box(0, 2.412, 0.15, W - 0.5, 0.01, 0.05, '');
  g.set('#ffcf90', 0.2, 0, 1).quad([-2.9, 0.3, 0.08], [2.9, 0.3, 0.08], [2.9, 3.0, 0.08], [-2.9, 3.0, 0.08]);

  const label = (s, x, y, w, size = 20, color = '#ffe2b0') => {
    const r = B.draw(Atlas.measure(s, size) + 6, size + 6, c => Atlas.text(c, s, 3, 3, color, size)),
      h = 0.1 * (size / 20),
      w2 = Math.min(w, (h * r.w) / r.h);
    m.set('#ffffff', 0.75, 0, 1).sign(r, x, y, 0.062, w2, h);
  };
  // ---------- medals on velvet: one for each event, gold first ----------
  const MX = -1.32,
    cols = 12;
  m.set('#17305a', 0.03, 0.08).box(MX, 0.86, 0.06, 1.72, 1.22, 0.02, '');
  const n = Math.min(t.list.length, cols * 8),
    step = 0.137;
  for (let i = 0; i < n; i++) {
    const x = MX - 0.755 + (i % cols) * step,
      y = 1.98 - Math.floor(i / cols) * 0.147,
      c = METAL[t.list[i]];
    m.set('#c8242c', 0.05, 0.2).box(x, y + 0.012, 0.072, 0.026, 0.05, 0.004, '');
    m.set(c, 0.2, 1);
    m.move(x, y - 0.02, 0.073, 0, Math.PI / 2);
    m.cyl(0, 0, 0, 0.045, 0.045, 0.014, 12);
    m.pop();
  }
  if (!n) label('ここから始まる', MX, 1.42, 1.2, 20, '#8fa8d8');
  label(`${t.medals.gold} gold  ${t.medals.silver} silver  ${t.medals.bronze} bronze`, MX, 2.16, 1.7, 20);

  // ---------- the five you had to beat ----------
  t.bosses.forEach((b, i) => {
    const x = -0.12 + i * 0.47,
      r = B.draw(64, 76, c => {
        c.fillStyle = b.won ? '#2c1a30' : '#120e1a';
        c.fillRect(0, 0, 64, 76);
        const f = face(b.id);
        if (f) {
          c.imageSmoothingEnabled = false;
          c.drawImage(f, 0, 0, f.width, f.height, 2, 2, 60, 72);
          if (!b.won) {
            c.fillStyle = 'rgba(8,6,16,.86)';
            c.fillRect(0, 0, 64, 76);
            Atlas.text(c, '?', 24, 24, '#6a5a80', 30);
          }
        }
      });
    m.set(b.won ? '#d8a94a' : '#4a3a34', b.won ? 0.2 : 0.02, 0.8).box(x, 1.58, 0.07, 0.42, 0.5, 0.03, '');
    m.set('#ffffff', b.won ? 0.62 : 0.3, 0.2, 1).sign(r, x, 1.605, 0.087, 0.375, 0.45);
    label(b.won ? b.name.split(' ').pop() : '？？？', x, 1.46, 0.44, 18, b.won ? '#ffe2b0' : '#7a6a80');
  });
  label('五人の壁', 0.82, 2.16, 1.6, 20);

  // ---------- licences, cars you know by heart, areas ----------
  const badge = (x, y, c, text, small, lit) => {
    m.set(lit ? c : '#2c2630', lit ? 0.25 : 0.02, 0.8).box(x, y, 0.072, 0.27, 0.34, 0.03, '');
    const r = B.draw(48, 60, q => {
      q.fillStyle = lit ? '#20131c' : '#141018';
      q.fillRect(0, 0, 48, 60);
      const s = Atlas.measure(text, 30);
      Atlas.text(q, text, (48 - s) / 2, 6, lit ? c : '#4a4250', 30);
      const w = Atlas.measure(small, 12);
      Atlas.text(q, small, Math.max(1, (48 - w) / 2), 42, lit ? '#ffe9c8' : '#4a4250', 12);
    });
    m.set('#ffffff', lit ? 0.7 : 0.3, 0.2, 1).sign(r, x, y + 0.02, 0.089, 0.235, 0.3);
  };
  const row = [
    ...t.licences.map(l => [
      [null, METAL.bronze, METAL.silver, METAL.gold][l.grade] || '#888',
      l.id.toUpperCase(),
      l.grade ? 'LICENCE' : '未',
      !!l.grade,
    ]),
    ...t.masters.slice(0, 3).map(c => ['#8fe0ff', String(c.level), c.id.slice(0, 7).toUpperCase(), true]),
  ];
  row.slice(0, 6).forEach(([c, a, b, lit], i) => badge(-0.18 + i * 0.32, 0.98, c, a, b, lit));
  if (t.areas.length) {
    // one pennant for each area, on a line under the vault
    m.set('#17131c', 0.02).bar([-W / 2, 2.98, 0.1], [W / 2, 2.98, 0.1], 0.012);
    t.areas.slice(0, 12).forEach((id, i, a) => {
      const x = ((i + 0.5) / a.length - 0.5) * (W - 0.4),
        c = ['#ff4a98', '#38d0ff', '#ffb040', '#7affa0', '#b070ff'][i % 5];
      m.set(c, 0.35, 0.2)
        .tri([x - 0.11, 2.97, 0.1], [x, 2.62, 0.12], [x + 0.11, 2.97, 0.1])
        .tri([x + 0.11, 2.97, 0.1], [x, 2.62, 0.12], [x - 0.11, 2.97, 0.1]);
    });
  }
  // ---------- cups on their own shelf ----------
  if (shelf && t.cups.length) return shelf(state, { x: 1.62, y: t.areas.length ? 3.02 : 2.52, z: 0 });
  return null;
}
