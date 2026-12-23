// node tools/page.mjs OUT page/pursuitcost.js : draw calls and triangles of a whole frame with four police cars and the helicopter about, against
// the same street with none of it, lit and in a blackout. The four heaviest views of downtown are those of passes.js.
const N = await import('./js/net.js'),
  r = D.pipe.r,
  draw = r.render,
  sum = [0, 0],
  out = [];
r.render = (scene, cam) => {
  const i = r.info.render,
    c = i.calls,
    t = i.triangles;
  draw.call(r, scene, cam);
  sum[0] += i.calls - c;
  sum[1] += i.triangles - t;
};
D.shot({ d: 0, s: 478 });
C.career.state.fans = 1e6;
C.career.pickStarter('tsubame');
C.E.shop = () => {};
C.enterMode();
S.run = true;
C.roam();
const P = C.police;
const frame = () => {
  D.frame(0.016, false);
  sum[0] = sum[1] = 0;
  D.frame(0.016, false);
  return `${sum[0]} calls ${(sum[1] / 1000) | 0}k`;
};
for (const [road, s] of [
  ['hibiya', N.ROAD.hibiya.cross[0].s - 60],
  ['chuo', 200],
  ['yasukuni', N.ROAD.yasukuni.cross[1].s - 60],
]) {
  const line = [];
  for (const dark of [false, true])
    for (const police of [false, true]) {
      C.roam();
      C.put(3, s, -2.1, 14, road);
      C.nights.choose(dark ? 'dark' : 'clear');
      if (dark) C.blackout.cut('all', true);
      C.read = () => Object.assign(C.inp, { steer: 0, gas: b.speed < 14 ? 0.5 : 0, brake: 0, hand: 0, nos: 0 });
      const b = C.body;
      if (police) {
        for (let i = 0; i < 4; i++) P.sendOut(P.unit(i > 2 ? 1 : 0), road, s + 22 + i * 9, i % 2 ? -5.4 : -2.1, 14, 1);
        P.start(4);
        C.heli.call('player', 30);
        C.heli.rest = 0;
      }
      step(0.8);
      line.push(`${dark ? 'dark' : 'lit'}${police ? ' + ' + P.units.filter(u => u.busy).length + ' police' + (C.heli.on ? ', helicopter' : '') : ''}: ${frame()}`);
      if (police) await snap(`${road}-${dark ? 'dark' : 'lit'}`);
      P.clear();
    }
  out.push(`${road}  ${line.join(' | ')}`);
}
return out.join('\n');
