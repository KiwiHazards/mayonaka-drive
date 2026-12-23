// node tools/page.mjs OUT page/perf.js : what one frame costs, pass by pass, and what the geometry weighs. Run it on two builds to compare.
// Calls and triangles are per frame, the probe as the mean of its six faces. "ms" is software drawing time: a rough guide, not a frame rate.
const r = D.pipe.r,
  gl = r.getContext(),
  px = new Uint8Array(4),
  draw = r.render,
  out = [];
let by = {},
  stack = [];
const passOf = cam => {
  const t = r.getRenderTarget(),
    P = D.pipe;
  if (!t) return 'post';
  if (t === P.cube) return 'probe';
  if (t === P.refl) return 'mirror';
  if (t === P.main) return 'main';
  if (t === P.mirrorRT) return 'rear';
  return cam.isPerspectiveCamera ? 'water' : 'post';
};
r.info.autoReset = false;
const counted = (scene, cam) => {
  const i = r.info.render,
    k = passOf(cam),
    me = { c: 0, t: 0 },
    c = i.calls,
    t = i.triangles;
  stack.push(me);
  draw.call(r, scene, cam);
  stack.pop();
  const dc = i.calls - c,
    dt = i.triangles - t,
    up = stack.at(-1);
  if (up) (up.c += dc), (up.t += dt); // a picture drawn inside another is its own pass
  const b = (by[k] ||= [0, 0]);
  b[0] += dc - me.c;
  b[1] += dt - me.t;
};
const finish = () => {
  r.setRenderTarget(null);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
};
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.enterMode();
D.menu().close();
S.run = true;
const VIEWS = [
  ['roppongi chase', { d: 0, s: 690, cam: 'chase' }],
  ['roppongi cockpit', { d: 0, s: 690, cam: 'cockpit' }],
  ['roppongi low rain', { d: 0, s: 1100, cam: 'bumper', rain: 1 }],
  ['shinjuku', { d: 1, s: 1200, cam: 'chase' }],
  ['bay', { d: 2, s: 1000, cam: 'chase' }],
  ['chuo', { d: 3, road: 'chuo', s: 200, lat: -3.75, cam: 'chase' }],
  ['hibiya', { d: 3, road: 'hibiya', s: 800, lat: -3.75, cam: 'chase' }],
  ['pass low', { d: 4, s: 600, lat: -2.2, cam: 'chase' }],
  ['pass high', { d: 4, s: 1600, lat: -2.2, cam: 'chase' }],
  ['pass lookout', { d: 4, s: 1600, lat: -2.2, cam: 'drone' }],
];
for (const [name, o] of VIEWS) {
  D.shot({ ...o, kmh: 80 });
  D.frame(0.016, false);
  r.render = counted;
  by = {};
  for (let i = 0; i < 6; i++) D.frame(0.016, false);
  r.render = draw;
  let ms = 1e9;
  for (let i = 0; i < 4; i++) {
    finish();
    const t0 = performance.now();
    D.frame(0.016, false);
    finish();
    ms = Math.min(ms, performance.now() - t0);
  }
  const cell = k => (by[k] ? `${k} ${Math.round(by[k][0] / 6)}c ${Math.round(by[k][1] / 6000)}k` : '');
  const total = ['probe', 'mirror', 'water', 'rear', 'main'].reduce((a, k) => [a[0] + (by[k]?.[0] || 0), a[1] + (by[k]?.[1] || 0)], [0, 0]);
  out.push(
    `${name.padEnd(18)} ${['probe', 'mirror', 'water', 'rear', 'main'].map(cell).filter(Boolean).join('  ')}  | all ${Math.round(total[0] / 6)}c ${Math.round(total[1] / 6000)}k  | ${ms | 0} ms`,
  );
}
// geometry: what the graphics card holds, and what stays in the page's own memory
const seen = new Set();
let verts = 0,
  card = 0,
  page = 0;
const add = a => {
  if (!a || seen.has(a)) return;
  seen.add(a);
  card += a.count * a.itemSize * a.array.BYTES_PER_ELEMENT;
  page += a.array.byteLength;
};
const geo = g => {
  if (!g || seen.has(g)) return;
  seen.add(g);
  if (!seen.has(g.attributes.position)) verts += g.attributes.position?.count || 0;
  for (const a of Object.values(g.attributes)) add(a.isInterleavedBufferAttribute ? null : a);
  add(g.index);
};
D.scene.traverse(o => {
  geo(o.geometry);
  o.userData.lod?.forEach(geo);
});
const mb = v => (v / 1e6).toFixed(0) + ' MB';
out.push(`geometry: ${(verts / 1e6).toFixed(2)}M vertices, ${mb(card)} on the card, ${mb(page)} kept in the page`);
out.push(`js heap ${mb(performance.memory?.usedJSHeapSize || 0)} (with garbage not yet collected)`);
return out.join('\n');
