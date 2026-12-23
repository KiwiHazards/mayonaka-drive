// node tools/page.mjs OUT page/lod.js AREAS='[0,1,2,3]' SAVE=0 DRIVE=0 (all three must be given) : what pipe.lod and pipe.reflect change in the picture.
// Every view is drawn with both off and both on from the same state: chase, cockpit and bumper cameras; dry, rain, fog.
// With DRIVE=1 it creeps 60 m through each area in 2 m steps instead: what appears all at once would show as one bad step.
// Prints the share of pixels that differ by more than a step or two of the pixel look, and ends with a count of views over the limit.
const WHERE = [
    ['roppongi', { d: 0, s: 690 }],
    ['shinjuku', { d: 1, s: 1200 }],
    ['bay', { d: 2, s: 1000 }],
    ['downtown', { d: 3, road: 'chuo', s: 200, lat: -3.75 }],
  ],
  CAMS = ['chase', 'cockpit', 'bumper'],
  WEATHER = ['clear', 'rain', 'fog'],
  c = document.createElement('canvas'),
  g = c.getContext('2d', { willReadFrequently: true }),
  out = [];
// drawn again with no time passing, so that wipers and the like stand still between the two
const grab = async () => {
  D.frame(0, true);
  const im = new Image(),
    url = document.getElementById('view').toDataURL('image/png'); // in the same step: afterwards the canvas is empty
  im.src = url;
  await im.decode();
  c.width = im.width;
  c.height = im.height;
  g.drawImage(im, 0, 0);
  return { url, data: g.getImageData(0, 0, c.width, c.height).data };
};
const both = async o => {
  D.shot(o);
  D.pipe.lod = D.pipe.reflect = 0;
  const a = await grab();
  D.pipe.lod = D.pipe.reflect = 1;
  const b = await grab();
  let sum = 0,
    some = 0,
    much = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    const d = Math.max(
      Math.abs(a.data[i] - b.data[i]),
      Math.abs(a.data[i + 1] - b.data[i + 1]),
      Math.abs(a.data[i + 2] - b.data[i + 2]),
    );
    sum += d;
    if (d > 20) some++;
    if (d > 48) much++;
  }
  const n = a.data.length / 4;
  return { mean: sum / n, some: (some / n) * 100, much: (much / n) * 100, urlA: a.url, urlB: b.url };
};
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.enterMode();
D.menu().close();
let over = 0,
  views = 0;
for (const i of AREAS) {
  const [name, at] = WHERE[i];
  if (DRIVE) {
    let some = 0,
      much = 0;
    for (let k = 0; k < 30; k++) {
      const r = await both({ ...at, s: at.s + k * 2, cam: 'chase', night: 'clear', kmh: 80 });
      some = Math.max(some, r.some);
      much = Math.max(much, r.much);
    }
    views++;
    if (some > 1.5 || much > 0.3) over++;
    out.push(`${name} drive of 60 m: worst step ${some.toFixed(2)}% differ by over 20, ${much.toFixed(3)}% by over 48`);
    continue;
  }
  for (const night of WEATHER)
    for (const cam of CAMS) {
      const r = await both({ ...at, cam, night, kmh: 80 });
      views++;
      if (r.some > 1.5 || r.much > 0.3) over++;
      out.push(
        `${name} ${cam} ${night}: mean ${r.mean.toFixed(2)}, ${r.some.toFixed(2)}% differ by over 20, ${r.much.toFixed(3)}% by over 48`,
      );
      if (SAVE) {
        await save(`${name}-${cam}-${night}-off`, r.urlA);
        await save(`${name}-${cam}-${night}-on`, r.urlB);
      }
    }
}
return out.join('\n') + `\n${over} of ${views} views over the limit`;
