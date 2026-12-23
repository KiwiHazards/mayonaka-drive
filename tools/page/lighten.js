// PORT=8123 node tools/page.mjs OUT page/lighten.js : casual mode keeps every district as it was built; the campaign's first start makes them lighter.
const out = [];
const weigh = () => {
  let n = 0,
    thin = 0;
  const seen = new Set();
  D.world.slice(0, 3).forEach(w =>
    w?.group.traverse(o => {
      if (o.userData.lod) thin++;
      for (const g of [...(o.userData.lod || []), o.geometry])
        for (const a of Object.values(g?.attributes || {}))
          if (a.array && !seen.has(a)) {
            seen.add(a);
            n += a.array.byteLength;
          }
    }),
  );
  return [Math.round(n / 1e6), thin];
};
const all = () => {
  for (const i of [1, 2, 0]) {
    D.enter(i);
    D.world[i].group.traverse(o => (o.frustumCulled = false)); // so that every part gets to the card
    D.frame(0, true);
  }
};
all();
const before = weigh();
out.push(`casual: ${before[0]} MB in the page, ${before[1]} thinner lists`);
C.career.pickStarter('tsubame');
const t = performance.now();
C.enterMode();
out.push(`the campaign starts: ${(performance.now() - t) | 0} ms`);
const after = weigh();
out.push(`campaign: ${after[0]} MB, ${after[1]} thinner lists`);
C.leaveMode();
all();
out.push(before[1] === 0 && after[1] > 50 && after[0] < before[0] / 2 ? 'all good' : 'FAILED');
return out.join('\n');
