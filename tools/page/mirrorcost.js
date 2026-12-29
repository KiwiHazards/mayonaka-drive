// what the rear view costs: the pass into the small mirror picture against the whole frame, with a full chase on
const N = await import('./js/net.js'), r = D.pipe.r, draw = r.render, setT = r.setRenderTarget;
let target = null; const sum = { all: 0, back: 0, tall: 0, tback: 0 };
r.setRenderTarget = (t, ...a) => { target = t; return setT.call(r, t, ...a); };
r.render = (scene, cam) => { const i = r.info.render, c = i.calls; const t0 = performance.now(); draw.call(r, scene, cam); r.getContext().finish(); const ms = performance.now() - t0; sum.all += i.calls - c; sum.tall += ms; if (target === D.pipe.mirrorRT) { sum.back += i.calls - c; sum.tback += ms; } };
D.shot({ d: 0, s: 478 }); C.career.state.fans = 1e6; C.career.pickStarter('tsubame'); C.E.shop = () => {}; C.enterMode(); S.run = true; C.roam();
const P = C.police, out = [];
for (const [di, road, s] of [[3, 'hibiya', N.ROAD.hibiya.cross[0].s - 60], [3, 'chuo', 200], [2, 'bay', 1200], [1, 'shinjuku', 1300]]) {
  C.roam(); C.put(di, s, -2.1, 14, di === 3 ? road : undefined);
  const b = C.body; C.read = () => Object.assign(C.inp, { steer: 0, gas: b.speed < 14 ? 0.5 : 0, brake: 0, hand: 0, nos: 0 });
  for (let i = 0; i < 4; i++) P.sendOut(P.unit(i > 2 ? 1 : 0), C.road, b.s - 12 - i * 9, i % 2 ? -5.4 : -2.1, 14, 1);
  P.start(4); C.heli.call('player', 30);
  step(0.8);
  const line = [];
  for (const cam of [0, 'cockpit']) {
    D.rig.set(cam ? 2 : 0); D.rig.snap = true;
    D.frame(0.016, false); D.frame(0.016, false);
    sum.all = sum.back = sum.tall = sum.tback = 0;
    const t0 = performance.now();
    for (let k = 0; k < 8; k++) D.frame(0.016, false);
    const whole = (performance.now() - t0) / 8, m = { all: sum.all / 8, back: sum.back / 8, tall: sum.tall / 8, tback: sum.tback / 8 };
    line.push(`${cam || 'chase'}: ${m.all.toFixed(0)} calls a frame, scene passes ${m.tall.toFixed(0)} ms of ${whole.toFixed(0)} ms, back pass ${m.back.toFixed(0)} calls ${m.tback.toFixed(1)} ms`);
  }
  out.push(road + '  ' + line.join(' | ')); P.clear();
}
return out.join('\n');
