// node tools/page.mjs OUT page/paintwear.js : custom paint and wear on one car, whichever came first, and each taken off again.
// Both teach the same paint shader. OUT-<id>.png: a design, the same worn. FAIL lines when the order changes a pixel.
const K = await import('./js/career.js'),
  { PRESETS } = await import('./js/livery.js'),
  H = await import('./js/history.js'),
  out = [],
  say = (ok, t) => out.push(`${ok ? 'ok  ' : 'FAIL'} ${t}`);
const WORN = { chips: 0.85, sill: 0.9, scuff: 0.8, panels: H.PANELS.doorL, seed: 41 };
const pixels = url =>
  new Promise(k => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas');
      c.width = im.width;
      c.height = im.height;
      const g = c.getContext('2d');
      g.drawImage(im, 0, 0);
      k({ im, d: g.getImageData(0, 0, c.width, c.height).data });
    };
    im.src = url;
  });
const differ = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.d.length; i += 4) if (Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]) > 6) n++;
  return n;
};
const kits = PRESETS.map(k => k.design || k.d || k.code || k[1]);
for (const [i, id] of ['suisei', 'momo', 'royale', 'gekko', 'hakobi', 'shirakaba', 'shinkiro'].entries()) {
  const design = kits[(i * 2 + 1) % kits.length],
    see = parts =>
      pixels(
        D.shot({ d: 0, s: 690, car: id, fit: { paint: 0 }, parts, kmh: 0, traffic: [], cam: 'orbit', free: [-5.8, 1.25, 3.6, -2.4, 0.45, 1.0], fov: 32, t: 5 }).url,
      );
  // odd cars learn wear first, even ones paint
  const first = i % 2 ? { wear: WORN } : { design },
    plain = await see({});
  const one = await see(first),
    both = await see({ design, wear: WORN }),
    paint = await see({ design }),
    wear = await see({ wear: WORN }),
    again = await see({ design, wear: WORN }),
    bare = await see({});
  say(differ(plain, one) > 200, `${id}: ${i % 2 ? 'wear' : 'paint'} first shows (${differ(plain, one)} pixels)`);
  say(differ(paint, both) > 100, `${id}: wear shows on top of paint (${differ(paint, both)})`);
  say(differ(wear, both) > 200, `${id}: paint shows under wear (${differ(wear, both)})`);
  say(differ(both, again) === 0, `${id}: the same again (${differ(both, again)})`);
  say(differ(plain, bare) === 0, `${id}: as built when both are off (${differ(plain, bare)})`);
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = both.im.width * 2;
  c.height = both.im.height;
  g.drawImage(paint.im, 0, 0);
  g.drawImage(both.im, both.im.width, 0);
  await save(id, c.toDataURL('image/png'));
}
return out.join('\n');
