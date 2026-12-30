// PORT=8123 node tools/page.mjs tools/out/units page/units.js ONLY=all   (W, H, TOUCH from the environment)
// Stills of the police's odd two and of what they do together (js/tactics.js), with the real HUD and the radio's line: ONLY=head|bike|roll|corner|drop|all.
// bike: 20 m and 60 m ahead from the chase camera, leaning, beside you, at the kerb. How they play is in tools/page/police.js WHAT=units.
const only = 'ONLY',
  N = await import('./js/net.js'),
  out = [],
  size = `${innerWidth}`,
  $ = id => document.getElementById(id);
for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title,#toast,#touch')) s.textContent = '#deck,#title,#toast{display:none!important}';
document.body.classList.remove('hud-off');
D.shot({ d: 0, s: 478 });
C.career.state.fans = 1e6;
C.career.pickStarter('tsubame');
C.career.addCar('kagero');
C.career.state.current = 'kagero';
for (const id of ['hello', 'clock1']) C.career.state.done[id] = { medal: 'gold', best: 1 };
C.E.shop = () => {};
C.enterMode();
S.run = true;
C.roam();
C.fit();
C.E.lesson = () => false;
const P = C.police,
  X = P.tactics,
  b = C.body,
  drive = { kmh: 110, lat: -2.1, more: null };
C.read = () => {
  const p = C.path,
    k = p.open ? 0 : p.curve(b.s + 6);
  Object.assign(C.inp, {
    steer: Math.max(-1, Math.min(1, (drive.lat - b.lat) * 0.26 - b.psi * 3.4 + k * 60)),
    gas: b.speed * 3.6 < drive.kmh ? 1 : 0,
    brake: b.speed * 3.6 > drive.kmh + 8 ? 0.7 : 0,
    hand: 0,
    nos: 0,
  });
  drive.more?.(C.inp);
  return C.inp;
};
const one = () => step(1 / 90, {}),
  // nobody else on this side of the road: the heavy unit comes only down a clear lane
  alone = () => {
    for (const q of C.E.traffic) if (q.lat < 0) C.drop(q);
  },
  until = (sec, f) => {
    for (let i = 0; i < sec * 60; i++) {
      one();
      if (f()) return true;
    }
    return false;
  },
  shot = async (name, snap) => {
    D.menu().hud(C.hud());
    if (snap) D.rig.snap = true;
    D.frame(0.016, true);
    await photo(`${name}-${size}`);
    const r = $('policeradio');
    out.push(`${name}: ${r && !r.hidden ? r.textContent : '(radio quiet)'} | ${$('hud-law')?.textContent ?? document.querySelector('.hud-law')?.innerText?.replace(/\n/g, ' / ')}`);
  },
  stage = (di, s, level, which, back = 30, kind = 0) => {
    P.clear();
    C.heli.clear();
    C.tools.reset();
    Object.assign(drive, { kmh: di === 3 ? 60 : 118, lat: -2.1, more: null });
    C.put(di, s, -2.1, drive.kmh / 3.6, di === 3 ? 'chuo' : N.RING[di]);
    for (const q of C.E.traffic) if (di < 3 && Math.abs(q.lat + 3.75) < 2.5) C.drop(q);
    const u = P.unit(kind);
    P.sendOut(u, C.road, b.s - back, -2.1, b.speed, 1);
    P.start(level);
    P.call = P.blockT = 1e9;
    C.heli.rest = C.tools.wait = 1e9;
    X.rest = 0;
    for (const k in X.wait) X.wait[k] = k === which ? 0.1 : 1e9;
    return u;
  },
  all = only === 'all';
if (all || only === 'head') {
  stage(1, 900, 4, 'head');
  until(14, () => X.what === 'head' || alone());
  for (let i = 0; i < 40; i++) one();
  await shot('head-called', true);
  until(14, () => X.near < 62);
  await shot('head-now', true);
  until(14, () => X.near < 26);
  await shot('head-on', true);
  stage(1, 900, 4, 'head');
  until(14, () => (X.what === 'head' ? X.near < 105 : alone()));
  drive.lat = -5.4;
  until(14, () => X.near < 9);
  await shot('head-past', true);
}
if (all || only === 'bike') {
  const u = stage(3, 420, 2, '', 20, 5),
    h = u.h;
  for (let i = 0; i < 20; i++) one();
  for (const [d, lat, name] of [
    [20, -2.6, 'bike-20'],
    [60, -2.6, 'bike-60'],
    [9, 1.0, 'bike-beside'],
  ]) {
    for (let i = 0; i < 30; i++) {
      one();
      h.place(b.s + d, lat, b.speed, 0);
      h.hit = { v: 0, by: '' };
      h.locate();
      h.pose(1 / 60);
    }
    await shot(name, true);
  }
  // in a bend: what it does at a crossing at 40 km/h
  for (let i = 0; i < 40; i++) {
    one();
    h.place(b.s + 14, -1.5, 11, 0.5);
    h.hit = { v: 0, by: '' };
    h.r = 0.62;
    h.locate();
    h.pose(1 / 60);
  }
  await shot('bike-lean', true);
  h.place(b.s + 16, -4.4, b.speed, 0);
  h.hit = { v: 0, by: '' };
  h.knock(3, 'player');
  drive.kmh = 20;
  until(6, () => h.speed < 0.2);
  for (let i = 0; i < 60; i++) {
    one();
    if (b.s > h.s - 8) drive.kmh = 0;
  }
  b.place(h.s - 9, -3.2, 0, 0);
  one();
  await shot('bike-out', true);
}
if (all || only === 'roll') {
  stage(1, 700, 3, 'roll');
  until(14, () => X.what === 'roll');
  for (let i = 0; i < 40; i++) one();
  await shot('roll-called', true);
  drive.more = () => {
    drive.kmh = X.near < 45 ? Math.min(118, (X.a.h.speed + X.near * 0.3) * 3.6) : 118;
  };
  until(20, () => X.near < 14);
  await shot('roll', true);
}
if (all || only === 'corner') {
  stage(2, 800, 3, 'corner', 15, 1);
  until(14, () => X.what === 'corner' && X.hold > 0.6);
  await shot('corner', true);
  drive.more = o => X.shove > 0 && (o.steer = 0);
  until(8, () => X.shove > 0 && X.shove < 0.62);
  await shot('corner-pushed', true);
}
if (all || only === 'drop') {
  stage(0, 560, 5, '');
  drive.kmh = 85;
  C.heli.rest = 0;
  C.heli.call('player');
  until(40, () => X.lamp && b.s > 640);
  X.wait.drop = 0;
  until(8, () => X.what === 'drop' && X.t > 0.9);
  await shot('drop-called', true);
  let o = null;
  until(8, () => (o = C.tools.strips.find(x => x.on && x.by === 'heli')) && o.s - b.s < 15);
  await shot('drop', true);
}
return out.join('\n');
