// Map and GPS helpers inside the game, and a check that the car's dot lies on the road everywhere.
// node tools/page.mjs tools/out/gps page/gps.js [COUNT=1000]
const net = await import('./js/net.js'),
  menu = D.menu() || (await D.startCampaign(), D.menu()),
  gps = menu.gps,
  cv = document.createElement('canvas'),
  out = {};
menu.close();
gps.hud({ mode: 'roam', map: { blips: [] } });
const rgb = d => (d[0] << 16) | (d[1] << 8) | d[2];
const N = +'COUNT' || 1000;
for (const size of ['near', 'wide']) {
  gps.setSize(size);
  for (const R of net.ROADS) {
    let off = 0,
      wrong = 0;
    for (let i = 0; i < N; i++) {
      const car = {
          road: R.id,
          s: R.from + Math.random() * (R.to - R.from),
          lat: Math.random() * 10.8 - 5.4,
          psi: Math.random() * 6.28 - 3.14,
          v: 20,
        },
        me = gps.locate(car),
        n = net.nearest(me.x, me.y);
      off = Math.max(off, n.d - Math.abs(car.lat));
      // the picture: roads alone, the pixel under the car's dot must be road
      const at = gps.mini(cv, car, { bare: true }),
        c = rgb(cv.getContext('2d', { willReadFrequently: true }).getImageData(at.x, at.y, 1, 1).data);
      // road fill, its edge, or a blend of the two (the dashed centre line in tunnels is one pixel wide)
      const road = [0, 0.2, 0.4, 0.5, 0.6, 0.8, 1].some(f => near(c, mix(0x2d2542, 0x77659c, f)) || near(c, mix(0x2d2542, 0x4a3f66, f)));
      if (!road) wrong++;
    }
    out[size + ' ' + R.id] = { offPlan: +off.toFixed(2), notRoad: wrong };
  }
}
function mix(a, b, f) {
  return [16, 8, 0].reduce((v, n) => v | (Math.round(((a >> n) & 255) * (1 - f) + ((b >> n) & 255) * f) << n), 0);
}
function near(a, b) {
  return Math.abs((a >> 16) - (b >> 16)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255)) < 24;
}
return JSON.stringify(out);
