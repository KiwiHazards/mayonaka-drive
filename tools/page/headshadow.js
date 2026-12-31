// PORT=8123 node tools/page.mjs OUT page/headshadow.js PART=shots|creep|rules ONLY=all SIDES=on|both
// (give every argument). Shadows from the player's headlamps (js/headshadow.js).
// shots: stills by name (ONLY=cars+rail; SIDES=both: each without them too) and what the map costs: draw calls and triangles of
// the whole frame without and with. creep: the car creeps 2 cm a frame, which pixels jump (more than without shadows is flicker).
// rules: off with the lamps, in a blackout, in the workshop, in casual mode and by the switch; a new size, nothing left behind.
const { U } = D,
  part = 'PART',
  only = 'ONLY',
  both = 'SIDES' === 'both',
  H = D.pipe.heads,
  out = [];
D.pipe.r.info.autoReset = false;
D.shot({ d: 1, s: 900 });
D.enter(4);
D.enter(3);
D.shot({ d: 1, s: 500 });
C.career.pickStarter('tsubame');
C.enterMode();
C.save = () => {};
C.E.pop = () => {};
S.run = true;
// name: what D.shot is told; free: the camera, metres right, up and on from the car, and what it looks at
const PLACES = {
    cars: { d: 1, s: 1210, free: [3.4, 3.4, 2, -3, 0.5, 26], fov: 62, traffic: [[13, -5.4, 1], [24, -2.1, 1, 'Dekotora'], [37, -5.4, 1], [30, 2.1, -1]] },
    tail: { d: 0, s: 900, free: [3, 2.6, 3, -2.6, 0.4, 22], traffic: [[11, -2.1, 1], [19, -5.4, 1], [26, 2.1, -1]] },
    walk: { d: 0, s: 640, lat: -5.4, free: [4.5, 2.4, 6, -3.5, 1, 24], traffic: [[60, 5.4, -1]] },
    hood: { d: 0, s: 640, lat: -5.4, cam: 'hood', traffic: [[14, -2.1, 1], [30, 2.1, -1], [34, -5.4, 1]] },
    town: { d: 3, road: 'yasukuni', s: 700, lat: -5.4, free: [4, 2.6, 4, -3.5, 1, 22], traffic: [[14, -2.1, 1], [28, -5.4, 1]] },
    dark: { d: 3, road: 'yasukuni', s: 700, lat: -5.4, free: [4, 2.6, 4, -3.5, 1, 22], traffic: [[14, -2.1, 1], [28, -5.4, 1]], out: true },
    rail: { d: 4, s: 900, lat: -2, cam: 'chase', traffic: [[16, -2, 1]] },
    bend: { d: 4, s: 905, lat: -2, free: [-1, 2.6, 6, 5, 0.6, 30], traffic: [[20, -2, 1]] },
    trees: { d: 4, s: 1400, lat: -2, cam: 'chase', traffic: [] },
    tunnel: { d: 0, s: 120, free: [2.5, 2.4, 0, -5, 0.8, 24], traffic: [[11, -5.4, 1], [25, -2.1, 1], [20, 2.1, -1]] },
  };
const list = Object.entries(PLACES).filter(([k]) => only === 'all' || only.split('+').includes(k));
const still = async (name, o, on) => {
  H.on = on;
  o.out ? C.blackout.cut('all', true) : C.blackout.clear();
  C.blackout.dark = o.out ? 1 : 0;
  const r = D.shot({ look: 'sharp', ...o });
  await save(name, r.url);
  return { calls: r.calls, tris: r.tris, own: [H.calls, H.tris] };
};
if (part === 'shots')
  for (const [k, o] of list) {
    D.shot({ d: o.d, road: o.road, s: o.s, traffic: [] });
    const a = both ? await still(k + '-off', o, false) : null,
      b = await still(k + '-on', o, true);
    out.push(`${k}: ${a ? `${a.calls} calls ${(a.tris / 1000) | 0}k -> ` : ''}${b.calls} calls ${(b.tris / 1000) | 0}k, the map ${b.own[0]} calls ${(b.own[1] / 1000) | 0}k`);
  }
// the car creeps on: a pixel that goes up and down again from one picture to the next flashes, one that goes on changing does not
const grab = async o => {
  const im = new Image();
  im.src = D.shot({ look: 'sharp', ...o }).url;
  await im.decode();
  const c = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }),
    g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data,
    l = new Float32Array(d.length / 4);
  for (let i = 0; i < l.length; i++) l[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
  return l;
};
if (part === 'creep')
  for (const [k, o] of list)
    for (const on of [false, true]) {
      H.on = on;
      const f = [];
      for (let i = 0; i < 6; i++) f.push(await grab({ ...o, s: o.s + i * 0.03 }));
      let sum = 0,
        jump = 0;
      for (let i = 0; i < f[0].length; i++)
        for (let j = 1; j < 5; j++) {
          const a = f[j][i] - f[j - 1][i],
            b = f[j + 1][i] - f[j][i],
            q = a * b < 0 ? Math.min(Math.abs(a), Math.abs(b)) : 0;
          sum += q;
          if (q > 16) jump++;
        }
      out.push(`${k} ${on ? 'with' : 'without'}: mean ${(sum / f[0].length / 4).toFixed(3)}, ${jump} pixels flash by more than 16 of 255`);
    }
// rules: when there is a map and when there is none
if (part === 'rules') {
  const P = D.pipe,
    ok = (t, x) => out.push((x ? 'ok   ' : 'BAD  ') + t),
    go = () => D.frame(0.016, true),
    world = D.world[0].mat; // Roppongi: shared with casual mode
  H.on = true;
  D.shot({ ...PLACES.tail, free: null });
  ok('lamps on: a map, and cars are lit', H.calls > 4 && U.uHsK.value.x > 0 && H.woken.size > 0);
  const hero = [];
  D.hero().group.traverse(o => o.material?.defines?.CUBE && hero.push(o.material.uniforms.uNoHead.value));
  ok('your own car is not lit by itself', hero.length && hero.every(x => x === 1));
  const n0 = P.r.info.memory.textures;
  for (let i = 0; i < 6; i++) {
    P.shadow = [1, 2, 0][i % 3];
    P.level = i % 3;
    P.resize(900 + i * 20, 500 + i * 10, 1);
    go();
  }
  ok('no map at the lowest levels', H.size < 200 && H.calls === 0 && U.uHsK.value.x === 0);
  P.shadow = 2;
  P.level = 0;
  P.resize(1280, 720, 1);
  go();
  go();
  ok(`the map comes back, nothing is left behind (${n0} textures, now ${P.r.info.memory.textures})`, H.map && P.r.info.memory.textures <= n0);
  C.blackout.lamps = false;
  go();
  ok('lamps switched off: no map', H.calls === 0 && U.uHsK.value.x === 0);
  C.blackout.lamps = true;
  C.house.force({ traffic: 'heavy' });
  const near = Array.from({ length: 13 }, (_, i) => [9 + i * 4.6, [-5.4, -2.1, 2.1, 5.4][i % 4], i % 4 < 2 ? 1 : -1]);
  const r = D.shot({ ...PLACES.tail, free: null, traffic: near });
  const all = H.cars.length;
  ok(`heavy traffic, ${all} cars in the beam: the map ${H.calls} calls ${(H.tris / 1000) | 0}k of ${r.calls} calls ${(r.tris / 1000) | 0}k`, H.calls < 60);
  C.house.force(null);
  const seed = Math.random;
  let drawn = 0;
  Math.random = () => (drawn++, seed());
  go();
  Math.random = seed;
  const with_ = drawn;
  H.on = false;
  drawn = 0;
  Math.random = () => (drawn++, seed());
  go();
  Math.random = seed;
  ok(`no chance numbers drawn (${with_} with, ${drawn} without)`, with_ === drawn);
  ok('switched off: shaders as before, cars as before', !world.defines.HEADSHADOW && !H.woken.size && !H.map);
  H.on = true;
  go();
  ok('and on again', world.defines.HEADSHADOW === 1);
  C.E.shop('garage');
  C.workshop.enter?.();
  go();
  ok('the workshop: no map', H.calls === 0);
  C.workshop.leave();
  C.leaveMode();
  go();
  ok('casual mode: shaders as before, no map', !world.defines.HEADSHADOW && H.calls === 0 && !H.map);
  P.r.getContext().getError() && out.push('BAD  a graphics error');
}
return out.join('\n');
