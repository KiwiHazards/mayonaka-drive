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
        c = rgb(cv.getContext('2d', { willReadFrequently: true }).getImageData(at.x * at.q, at.y * at.q, 1, 1).data);
      // land is dark, also where a district glows on it; every road and tunnel is lighter
      const road = (c >> 16) + ((c >> 8) & 255) + (c & 255) > 165;
      if (!road) wrong++;
    }
    out[size + ' ' + R.id] = { offPlan: +off.toFixed(2), notRoad: wrong };
  }
}
return JSON.stringify(out);
