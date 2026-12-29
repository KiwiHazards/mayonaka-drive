// The dyno screen in Night Owl Tuning: a print-out of the car's power and torque against revs, and the four times (figures: dyno.js).
// The same car as it was when you last opened the dyno is drawn under it in red, or the car as built when there is nothing yet;
// kept for the visit only. Styles: dyno.css.
import { CAR_STATS, specOf } from './career.js';
import { figures, ROWS } from './dyno.js';

const SWEEP = 2000, // ms
  INK = '#241c30',
  RED = '#b4452c',
  DOT = '#b9ad93',
  PAPER = '#efe7d2';
const seen = new Map(); // car -> the figures last shown
let run = null; // {id, now, before, first, at}

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
};

/** Put the car on the rollers: called as the screen is opened */
export function dynoOpen(career, id) {
  const now = figures(career.spec(id)),
    last = seen.get(id);
  run = { id, now, before: last || figures(specOf(id, {})), first: !last, at: null };
  seen.set(id, now);
}
/** The visit is over */
export function dynoForget() {
  seen.clear();
  run = null;
}
const swept = () => (run?.at == null ? 0 : Math.min(1, (performance.now() - run.at) / SWEEP));
/** While the needle is going up, what the engine is heard to do: {rpm, redline, voice}, or null */
export function dynoRevs() {
  const k = swept();
  if (!run || k <= 0 || k >= 1 || !run.canvas?.isConnected) return null;
  return { rpm: 1100 + (run.now.redline - 1100) * k, redline: run.now.redline, voice: run.voice };
}

const value = (f, key, digits) => (f[key] == null ? '--' : f[key].toFixed(digits));
const peak = (f, k, unit) => `${Math.round(f[k][k])} ${unit} at ${(Math.round(f[k].rpm / 100) * 100).toLocaleString('en-US')} rpm`;

function draw(canvas, k) {
  const W = canvas.clientWidth,
    H = canvas.clientHeight,
    dpr = Math.min(2.5, window.devicePixelRatio || 1);
  if (!W || !H) return;
  if (canvas.width !== Math.round(W * dpr)) ((canvas.width = Math.round(W * dpr)), (canvas.height = Math.round(H * dpr)));
  const g = canvas.getContext('2d'),
    { now, before } = run,
    L = 34,
    R = W - 34,
    T = 40,
    B = H - 34,
    lo = 1000,
    hi = Math.ceil(Math.max(now.redline, before.redline) / 1000) * 1000,
    round = v => Math.ceil((v * 1.12) / 50) * 50,
    maxHp = round(Math.max(now.hp.hp, before.hp.hp)),
    maxNm = round(Math.max(now.nm.nm, before.nm.nm)),
    x = rpm => L + ((rpm - lo) / (hi - lo)) * (R - L),
    y = (v, max) => B - (v / max) * (B - T);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = PAPER;
  g.fillRect(0, 0, W, H);
  g.font = '11px ui-monospace, "Courier New", monospace';
  g.textBaseline = 'middle';
  // the dot grid and the figures round it
  g.fillStyle = DOT;
  for (let i = 0; i <= 40; i++) for (let j = 0; j <= 20; j++) g.fillRect(L + ((R - L) * i) / 40, T + ((B - T) * j) / 20, 1, 1);
  g.fillStyle = INK;
  for (let j = 0; j <= 4; j++) {
    const yy = B - ((B - T) * j) / 4;
    g.textAlign = 'right';
    g.fillText(String(Math.round((maxHp * j) / 4)), L - 4, yy);
    g.textAlign = 'left';
    g.fillText(String(Math.round((maxNm * j) / 4)), R + 4, yy);
  }
  g.textAlign = 'center';
  for (let r = 2000; r <= hi; r += hi > 8000 && W < 360 ? 2000 : 1000) g.fillText(String(r / 1000), x(r), B + 10);
  g.fillText('rpm x1000', (L + R) / 2, B + 24);
  g.strokeStyle = INK;
  g.lineWidth = 1;
  g.strokeRect(L + 0.5, T + 0.5, R - L - 1, B - T - 1);
  // the curves: power solid, torque dashed; before in red, under today's
  const upto = lo + (hi - lo) * k;
  const line = (f, key, max, colour, dash) => {
    g.beginPath();
    g.strokeStyle = colour;
    g.lineWidth = 1.4;
    g.setLineDash(dash);
    let on = false;
    for (const p of f.pts) {
      if (p.rpm > upto) break;
      g[on ? 'lineTo' : 'moveTo'](x(p.rpm), y(p[key], max));
      on = true;
    }
    g.stroke();
    g.setLineDash([]);
  };
  for (const [f, colour] of [
    [before, RED],
    [now, INK],
  ]) {
    line(f, 'hp', maxHp, colour, []);
    line(f, 'nm', maxNm, colour, [5, 3]);
  }
  g.textAlign = 'left';
  g.fillStyle = INK;
  g.fillText('hp ──', 6, 12);
  g.fillText('Nm ╌╌', 6, 26);
  g.fillStyle = RED;
  g.fillText('before', 58, 26);
  g.fillStyle = INK;
  g.fillText('now', 58, 12);
  // the needle: revs on the rollers
  const rpm = k >= 1 ? 0 : 1100 + (now.redline - 1100) * k,
    cx = W - 36,
    cy = 34,
    rad = 26,
    angle = r => Math.PI * (1.05 + 0.9 * (r / hi));
  g.fillStyle = PAPER;
  g.beginPath();
  g.arc(cx, cy, rad + 3, Math.PI, 0);
  g.fill();
  g.beginPath();
  g.arc(cx, cy, rad, angle(0), angle(hi));
  g.stroke();
  for (let r = 0; r <= hi; r += 1000) {
    const a = angle(r);
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * (rad - 4), cy + Math.sin(a) * (rad - 4));
    g.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    g.strokeStyle = r >= now.redline ? RED : INK;
    g.stroke();
  }
  const a = angle(Math.max(900, rpm));
  g.strokeStyle = RED;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(cx, cy);
  g.lineTo(cx + Math.cos(a) * (rad - 6), cy + Math.sin(a) * (rad - 6));
  g.stroke();
}

/** The screen. kit: {career, panel, say}. calm: the reader asked for less movement */
export function dynoScreen({ career, panel, say }, id) {
  if (run?.id !== id) dynoOpen(career, id);
  const r = run,
    c = CAR_STATS[id],
    canvas = mk('canvas', { className: 'dy-chart' }),
    table = mk('div', { className: 'dy-figures' });
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `Power ${peak(r.now, 'hp', 'hp')}, torque ${peak(r.now, 'nm', 'Nm')}`);
  r.canvas = canvas;
  r.voice = career.spec(id).voice || 'four';
  const rows = done => [
    mk('span', { className: 'dy-head', textContent: '' }),
    mk('span', { className: 'dy-head', textContent: 'Now' }),
    mk('span', { className: 'dy-head dy-before', textContent: r.first ? 'As built' : 'Before' }),
    ...[
      ['Peak power', f => `${Math.round(f.hp.hp)} hp`],
      ['Peak torque', f => `${Math.round(f.nm.nm)} Nm`],
      ...ROWS.map(([label, key, unit, digits]) => [label, f => `${value(f, key, digits)} ${unit}`]),
    ].flatMap(([label, get]) => [
      mk('span', { textContent: label }),
      mk('b', { textContent: done ? get(r.now) : '...' }),
      mk('span', { className: 'dy-before', textContent: get(r.before) }),
    ]),
  ];
  table.append(...rows(false));
  const foot = mk('p', { className: 'dy-foot' });
  const finish = () => {
    table.replaceChildren(...rows(true));
    foot.textContent = `${peak(r.now, 'hp', 'hp')}. ${peak(r.now, 'nm', 'Nm')}. At the wheels, full boost, no nitro, dry and flat.`;
  };
  r.at ??= performance.now();
  let ran = false;
  const tick = () => {
    if (run !== r || r.canvas !== canvas) return;
    if (!canvas.isConnected) {
      if (ran) return; // the screen has gone
    } else {
      ran = true;
      const k = swept();
      draw(canvas, k);
      if (k >= 1) {
        finish();
        say(`Dyno run done. ${peak(r.now, 'hp', 'hp')}`);
        canvas.dataset.done = '1';
        return;
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  // a phone turned or a window resized: draw it again
  new ResizeObserver(() => canvas.isConnected && run === r && draw(canvas, swept())).observe(canvas);
  return panel(
    'side',
    'Dyno',
    '馬力測定',
    mk(
      'div',
      { className: 'dy-paper' },
      mk('div', { className: 'dy-title' }, mk('b', { textContent: 'Night Owl Tuning' }), mk('span', { textContent: c.name })),
      canvas,
      table,
      foot,
    ),
  );
}
