// W=1280 H=720 PORT=8123 node tools/page.mjs OUT page/damagechart.js WHAT=rules|shots|sheet     (TOUCH=1 W=390 H=844 for a phone)
// The damage chart (js/damagechart.js) in the game, driven with made-up damage.
//   rules  casual mode has none; whom it is about: the car hit last, one that is out, one that is far, a rewind, a patrol; your own car; the
//          bars over the cars; all of it gone after 4 to 5 seconds; no chance drawn
//   shots  stills of the road with six states
//   sheet  every car of js/crash.js HULL that can carry it, whole and damaged, on one page: OUT-sheet.png
const what = 'WHAT';
const { createDamageChart } = await import('./js/damagechart.js'),
  { PARTS } = await import('./js/damageplan.js'),
  { HULL } = await import('./js/crash.js'),
  { RECORDS } = await import('./js/carlist.js');
const out = [];
let bad = 0;
const ok = (v, what) => (out.push((v ? 'ok   ' : 'FAIL ') + what), v || bad++);
const el = () => document.querySelector('.hud-harm:not(.own)'),
  mine = () => document.querySelector('.hud-harm.own'),
  bars = () => [...document.querySelectorAll('.harm-bar')].filter(e => !e.hidden);
for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title,#toast,#touch')) s.textContent = '#deck,#title,#toast{display:none!important}';
ok(!el() || el().hidden, 'casual mode shows none');
const harm = (o = {}) => ({ ...Object.fromEntries(PARTS.map(p => [p, 0])), out: false, hit: 0, ...o });
const STATES = {
  scratched: harm({ rear: 0.2, right: 0.12, frame: 0.05 }),
  side: harm({ left: 0.62, fl: 0.5, front: 0.3, frame: 0.3, engine: 0.1 }),
  engine: harm({ front: 0.95, engine: 0.82, frame: 0.45, fr: 0.3, right: 0.2 }),
  wheel: harm({ rl: 1, rear: 0.8, left: 0.55, frame: 0.5, engine: 0.06 }),
  wreck: harm({ front: 1, engine: 0.97, frame: 0.92, left: 0.9, fl: 1, right: 0.5, rear: 0.4, rr: 0.4 }),
  out: harm({ front: 1, engine: 1, frame: 0.95, left: 1, fl: 1, right: 0.6, rear: 0.7, rl: 0.8, out: true }),
};
if (what === 'sheet') {
  const ids = [...RECORDS.map(r => r.id), 'Patrol', 'Interceptor', 'Pursuit Special', 'Unmarked', 'Heavy unit', 'White bike', 'margrave', 'regent'],
    h = (tag, o = {}, ...c) => {
      const e = document.createElement(tag);
      for (const [k, v] of Object.entries(o)) k === 'class' ? (e.className = v) : k === 'text' ? (e.textContent = v) : k === 'hidden' ? (e.hidden = v) : e.setAttribute(k, v);
      e.append(...c);
      return e;
    },
    page = Object.assign(document.createElement('div'), { className: 'cm cm-hud' });
  page.dataset.look = 'city';
  page.style.cssText = 'position:fixed;inset:0;z-index:999;background:#20142c;display:grid;grid-template-columns:repeat(auto-fill,196px);gap:6px;align-content:start;padding:8px';
  document.body.append(page);
  const k = Object.values(STATES);
  ids.forEach((id, i) => {
    const c = createDamageChart({ h });
    c.el.style.cssText = 'position:relative;inset:auto';
    page.append(c.el);
    c.update({ key: c, name: id, id, size: null, harm: k[i % k.length] });
    for (const p of c.el.querySelectorAll('path')) if (/NaN|undefined/.test(p.getAttribute('d'))) ok(false, id + ' has a broken path');
    ok(HULL[id] && c.el.querySelectorAll('.dc-part').length >= 8, id + ' is drawn');
  });
  await new Promise(f => setTimeout(f, 600));
  await photo('sheet');
  return out.filter(l => l.startsWith('FAIL')).join('\n') + `\n${ids.length} cars, ${bad} failed`;
}
document.body.classList.add('driving', 'camp', 'ready'); // with the buttons of a phone
D.shot({ d: 0, s: 478 });
C.career.state.fans = 1e6;
C.career.pickStarter('tsubame');
for (const id of ['hello', 'clock1']) C.career.state.done[id] = { medal: 'gold', best: 1 };
C.E.shop = () => {};
C.enterMode();
S.run = true;
C.roam();
C.fit();
C.E.lesson = () => false;
const P = C.police,
  b = C.body,
  drive = () => (C.read = () => Object.assign(C.inp, { steer: Math.max(-1, Math.min(1, (-2.1 - b.lat) * 0.3 - Math.sin(b.psi) * 2)), gas: b.speed < 25 ? 0.8 : 0, brake: 0, hand: 0, nos: 0 })),
  chase = kinds => {
    C.roam();
    C.put(0, 700, -2.1, 25);
    drive();
    kinds.forEach((k, i) => P.sendOut(P.unit(k), C.road, b.s + (i ? -12 - 9 * i : 9), i % 2 ? -5.4 : i ? -2.1 : -5.4, 25, 1));
    P.start(2);
    step(0.3);
  },
  hud = () => D.menu().hud(C.hud()),
  busy = () => P.units.filter(u => u.busy).map(u => u.h),
  look = async () => {
    for (let i = 0; i < 3; i++) (hud(), await new Promise(f => setTimeout(f, 190)));
  };
if (what === 'rules') {
  chase([0, 1]);
  const [a, c] = busy();
  a.harm = harm();
  c.harm = harm();
  hud();
  ok(el().hidden, 'nobody damaged: none');
  a.harm = null;
  hud();
  ok(el().hidden, 'a car without harm: none');
  a.harm = harm({ hit: 1, front: 0.3 });
  hud();
  c.harm = harm({ hit: 1, left: 0.5, engine: 0.2 });
  const { random } = Math;
  let n = 0;
  Math.random = () => (n++, random());
  hud();
  Math.random = random;
  ok(!n, 'it draws no chance');
  const who = () => (el().hidden ? '' : el().querySelector('b').textContent);
  ok(who() === 'Interceptor', 'a blow: the car that took it, ' + who());
  a.harm.hit++;
  hud();
  ok(who() === 'Patrol car', 'a blow at the other: ' + who());
  ok(el().querySelectorAll('path[data-lv="1"]').length === 1, 'only its front is marked');
  a.harm.hit = 0;
  hud();
  ok(who() === 'Patrol car', 'a count that falls (a rewind) is no blow');
  a.harm.out = true;
  hud();
  ok(el().dataset.lv === '4' && /Out/.test(el().textContent), 'out: it says so');
  const later = t => ((S.t += t), hud());
  later(4);
  ok(who() === 'Patrol car' && bars().length === 2, 'four seconds later it is still there, and the bars of both');
  later(1);
  ok(!who() && !bars().length, 'after five it has gone, and the bar');
  later(5);
  ok(!who() && !bars().length, 'and does not come back for old damage');
  a.harm = harm({ front: 0.2, engine: 0.3, hit: 1 });
  hud();
  c.harm = harm({ hit: 5, rear: 0.5, frame: 0.6 });
  hud();
  const [bar] = bars();
  ok(bars().length === 2 && who() === 'Interceptor', 'two damaged: two bars, one chart');
  const w = bars().map(e => e.firstChild.style.width).sort();
  ok(w[0] === '40%' && w[1] === '70%', 'as long as what is left: ' + w);
  const q = bar.getBoundingClientRect();
  ok(q.width < 45 && q.height < 6, `a bar is ${q.width.toFixed(0)} by ${q.height.toFixed(0)} px`);
  later(5);
  a.harm = harm({ front: 0.4, engine: 0.35, hit: 1 });
  hud();
  ok(!who() && bars().length === 1, 'damage by somebody else: a bar, no chart');
  later(5);
  // your own car
  C.harm = harm();
  hud();
  ok(mine().hidden, 'your own car, whole: none');
  Object.assign(C.harm, { hit: 1, front: 0.4 });
  hud();
  ok(!mine().hidden && /Your car/.test(mine().textContent) && !who(), 'hit: its chart, and only that');
  later(4);
  ok(!mine().hidden, 'still there after four seconds');
  later(1);
  ok(mine().hidden, 'gone after five');
  C.harm.hit = 2;
  hud();
  Object.assign(C.harm, harm());
  hud();
  ok(mine().hidden, 'mended or gone back: gone at once');
  const real = C.harm;
  C.harm = null;
  hud();
  ok(mine().hidden, 'without any: none');
  C.harm = real;
  a.harm = harm({ front: 0.4, hit: 1 });
  a.o.group.visible = false;
  hud();
  ok(!who(), 'nobody who is not to be seen');
  C.roam();
  hud();
  ok(!who(), 'nothing left after a chase');
  C.start('race2');
  for (let i = 0; i < 12 && C.mode !== 'run'; i++) step(0.5);
  step(0.5);
  const r = C.rivals[0];
  if (r) {
    for (const x of C.rivals) x.harm = harm();
    hud();
    r.harm.hit = 1;
    r.harm.rear = 0.5;
    hud();
    ok(who() === r.r.name, 'a rival in a race: ' + who());
  } else ok(false, 'no rival');
  C.roam();
  C.start('patrol1');
  for (let i = 0; i < 12 && C.mode !== 'run'; i++) step(0.5);
  step(0.5, { up: true });
  const j = C.job?.cars.find(x => x.on);
  j.harm = harm();
  hud();
  j.harm.hit = 1;
  j.harm.rl = 0.8;
  hud();
  ok(/^[A-Z]/.test(who()), 'a runaway on a night patrol: ' + who());
}
if (what === 'shots') {
  const kinds = { scratched: 0, side: 1, engine: 2, wheel: 4, wreck: 3, out: 0 };
  const OWN = {
    scratched: harm({ front: 0.2, fl: 0.1 }),
    side: harm({ right: 0.4, fr: 0.2, frame: 0.1 }),
    engine: harm({ rear: 0.6, frame: 0.3 }),
    wheel: harm({ front: 0.9, engine: 0.5, fl: 0.4 }),
    wreck: harm({ front: 0.95, engine: 0.8, frame: 0.7, fr: 0.9 }),
    out: harm({ left: 0.7, rl: 0.6, frame: 0.4 }),
  };
  for (const [name, state] of Object.entries(STATES)) {
    chase([kinds[name], 0]);
    const h = busy().find(x => P.units.find(u => u.h === x).kind === kinds[name]);
    h.harm = harm();
    hud();
    h.harm = { ...state, hit: 1 };
    C.harm = harm();
    hud();
    C.harm = { ...OWN[name], hit: 1 };
    D.rig.snap = true;
    D.frame(0.016, true);
    hud();
    await look();
    await new Promise(f => setTimeout(f, 500));
    ok(!el().hidden && !el().classList.contains('no-room'), name + ' is on the screen');
    ok(!mine().hidden && !mine().classList.contains('no-room') && bars().length === 1, name + ': your own car and the bar too');
    await photo(name);
  }
  C.start('race2');
  for (let i = 0; i < 12 && C.mode !== 'run'; i++) step(0.5);
  step(3);
  const r = C.rivals.at(-1);
  r.harm = harm();
  hud();
  r.harm = { ...STATES.side, hit: 1 };
  D.rig.snap = true;
  D.frame(0.016, true);
  await look();
  await new Promise(f => setTimeout(f, 500));
  ok(!el().hidden && !el().classList.contains('no-room'), 'a racer is on the screen');
  await photo('racer');
}
return out.join('\n') + `\n${bad ? bad + ' FAILED' : 'damage chart: all right'}`;
