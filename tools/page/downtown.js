// node tools/page.mjs OUT page/downtown.js : downtown's build time, and triangles and draw calls at all 16 junctions looking all four ways.
// "main" is the view alone; "frame" is everything drawn for one frame (reflection cube face, road mirror, view, post).
const r = D.pipe.r,
  draw = r.render;
let main;
r.render = (scene, cam) => {
  const i = r.info.render,
    c = i.calls,
    t = i.triangles;
  draw.call(r, scene, cam);
  if (r.getRenderTarget() === D.pipe.main) main = { c: r.info.render.calls - c, t: r.info.render.triangles - t };
};
const casualWorlds = D.world.length,
  casualForks = D.forks();
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
const t0 = performance.now();
D.enter(3, 'chuo');
const build = performance.now() - t0;
const { JUNCTIONS, ROAD } = await import('/js/net.js');
const peak = { mc: [0, ''], mt: [0, ''], fc: [0, ''], ft: [0, ''] },
  note = (k, v, at) => v > peak[k][0] && (peak[k] = [v, at]);
let views = 0;
for (const J of JUNCTIONS)
  for (const q of J.roads)
    for (const dir of [1, -1]) {
      const s = Math.max(1, Math.min(ROAD[q.road].len - 1, q.s - dir * 25));
      D.shot({ d: 3, road: q.road, s, lat: -3.75 * dir, forks: true });
      S.yaw = dir > 0 ? 0 : Math.PI;
      D.rig.snap = true;
      D.frame(0.016, false);
      D.frame(0.016, false);
      const at = `${J.id} ${q.road}${dir > 0 ? '+' : '-'}`;
      note('mc', main.c, at);
      note('mt', main.t, at);
      note('fc', r.info.render.calls, at);
      note('ft', r.info.render.triangles, at);
      views++;
    }
S.yaw = 0;
r.render = draw;
let bad = 0;
const W = D.world[3];
for (const l of W.lights) if (![l.x, l.y, l.z, l.r].every(Number.isFinite)) bad++;
const t1 = performance.now();
for (let i = 0; i < 1000; i++) W.live.update(1 / 60, S.t + i / 60, { cam: D.rig.cam });
const live = (performance.now() - t1) / 1000;
// back to the title: the casual place is on the ring and nothing of the forks is left showing
S.casual = { di: 0, s: 700, lat: -5.4 };
D.toTitle();
const after = `after title di ${S.di} road ${S.road} forks shown ${D.forks().group.children.filter(o => o.visible).length}`;
return [
  `at boot: worlds ${casualWorlds}, forks ${casualForks}`,
  `build world[3] ${build.toFixed(0)} ms, lamps ${W.lights.length} (bad ${bad}), live.update ${live.toFixed(3)} ms`,
  `${views} views. main: ${peak.mc[0]} calls (${peak.mc[1]}), ${(peak.mt[0] / 1e6).toFixed(2)}M tris (${peak.mt[1]})`,
  `frame: ${peak.fc[0]} calls (${peak.fc[1]}), ${(peak.ft[0] / 1e6).toFixed(2)}M tris (${peak.ft[1]})`,
  after,
  peak.fc[0] < 300 && peak.ft[0] < 1.2e6 ? 'PASS' : 'OVER BUDGET',
].join('\n');
