// PORT=8123 node tools/page.mjs OUT page/headshadow.js PART=shots|creep|rules ONLY=all SIDES=on|both
// (give every argument). Shadows from the player's headlamps (js/headshadow.js).
// shots: stills by name (ONLY=cars+rail; SIDES=both: each without them too) and what the map costs: draw calls and triangles of
// the whole frame without and with. creep: the car creeps 2 cm a frame, which pixels jump (more than without shadows is flicker).
// rules: off with the lamps, in a blackout, in the workshop, in casual mode and by the switch; a new size, nothing left behind.
const part = 'PART', // which
 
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
const PLACES = {
  // name: what D.shot is told
  cars: { d: 1, s: 1210, cam: 'chase', traffic: [[13, -5.4, 1], [24, -2.1, 1, 'Dekotora'], [37, -5.4, 1], [30, 2.1, -1]] },
  tail: { d: 0, s: 900, cam: 'chase', traffic: [[11, -2.1, 1], [19, -5.4, 1], [26, 2.1, -1]] },
  walk: { d: 0, s: 640, lat: -5.4, cam: 'chase', traffic: [[60, 5.4, -1]] },
  town: { d: 3, road: 'yasukuni', s: 700, lat: -5.4, cam: 'chase', traffic: [[14, -2.1, 1], [28, -5.4, 1]] },
  dark: { d: 3, road: 'yasukuni', s: 700, lat: -5.4, cam: 'chase', traffic: [[14, -2.1, 1], [28, -5.4, 1]], out: true },
  rail: { d: 4, s: 900, lat: -2, cam: 'chase', traffic: [[16, -2, 1]] },
  trees: { d: 4, s: 1400, lat: -2, cam: 'chase', traffic: [] },
  hood: { d: 0, s: 640, lat: -5.4, cam: 'hood', traffic: [[14, -2.1, 1], [30, 2.1, -1], [34, -5.4, 1]] },
  bend: { d: 4, s: 905, lat: -2, cam: 'hood', traffic: [[20, -2, 1]] },
  tunnel: { d: 0, s: 120, cam: 'chase', traffic: [[14, -5.4, 1], [25, -2.1, 1], [20, 2.1, -1]] },
};
const list = Object.entries(PLACES).filter(([k]) => only === 'all' || only.split('+').includes(k));
const still = async (name, o, on) => {
  H.on = on;
  if (o.out) C.blackout.cut?.();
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
return out.join('\n');
