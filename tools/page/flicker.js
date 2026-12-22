// PORT=8630 node tools/page.mjs OUT page/flicker.js PLACES='[{"d":1,"s":700}]' FRAMES=30
// Flashing lights, measured. At each place (options as for shot() in main.js, plus "name") it draws N frames twice:
// 'time': the car stands and only the clock runs (0.1 s a frame). 'creep': the clock stands and the car creeps 1 cm a frame,
// which catches shimmering textures and single bright pixels in the glow (thin moving edges count too);
// 'depth': one frame as the game draws it against one with a far more precise depth buffer (near plane 1.5 m): what differs
// is surfaces fighting for depth (here flash = jumps). Only for cameras with nothing closer than 1.5 m; a place may
// give rows: 0.6 to count only the top of the picture (bumper camera, where the road is nearer than that).
// jumps: pixels per frame whose brightness changes by more than T (of 255). flash: pixels that go there and back at least once.
// Saves OUT-name-mode.png: the last frame, dimmed, with flashing pixels in red.
const places = PLACES,
  N = FRAMES,
  T = 40;
const view = document.getElementById('view'),
  cv = document.createElement('canvas'),
  g = cv.getContext('2d', { willReadFrequently: true }),
  out = [];
if (places.some(p => p.d === 3)) {
  D.shot({ d: 0, s: 478 });
  C.career.state.cash = 1e9;
  C.career.pickStarter('tsubame');
  C.enterMode();
}
let farNear = false;
const draw = D.pipe.render;
D.pipe.render = function (scene, cam, o) {
  const near = cam.near;
  if (farNear) {
    cam.near = 1.5;
    cam.updateProjectionMatrix();
  }
  draw.call(this, scene, cam, o);
  cam.near = near; // put back: an older build never sets it again
  cam.updateProjectionMatrix();
};
for (const p of places) {
  for (const mode of p.modes || ['time', 'creep', 'depth']) {
    const o = { kmh: 0, traffic: [], t: 5, ...p };
    D.shot(o);
    const s0 = S.s;
    for (let i = 0; i < 6; i++) D.frame(0.016, false);
    let prev, flash, dir, jumps, w, h, last;
    const frames = mode === 'depth' ? 2 : N;
    for (let f = 0; f < frames; f++) {
      if (mode === 'time') S.t += 0.1;
      else if (mode === 'creep') S.s = s0 + 0.01 * f;
      // the camera sets its own near plane every frame, so the far one goes in just before drawing
      farNear = mode === 'depth' && f > 0;
      D.rig.snap = true;
      D.frame(1 / 60, false);
      w = cv.width = view.width;
      h = cv.height = view.height;
      g.drawImage(view, 0, 0);
      last = g.getImageData(0, 0, w, h);
      const d = last.data,
        lum = new Float32Array(w * h);
      for (let i = 0; i < w * h; i++) lum[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
      if (prev) {
        for (let i = 0; i < w * h * (p.rows || 1); i++) {
          const x = lum[i] - prev[i];
          if (Math.abs(x) <= T) continue;
          jumps++;
          const way = x > 0 ? 1 : -1;
          if (mode === 'depth' || (dir[i] && dir[i] !== way)) flash[i]++;
          dir[i] = way;
        }
      } else {
        flash = new Uint16Array(w * h);
        dir = new Int8Array(w * h);
        jumps = 0;
      }
      prev = lum;
    }
    farNear = false;
    let n = 0;
    const tiles = {};
    for (let i = 0; i < w * h; i++) {
      const d = last.data,
        k = i * 4;
      if (flash[i]) {
        n++;
        const key = `${(((i % w) / 40) | 0) * 40},${((i / w / 40) | 0) * 40}`;
        tiles[key] = (tiles[key] || 0) + 1;
        d[k] = 255;
        d[k + 1] = d[k + 2] = 0;
      } else {
        d[k] *= 0.6;
        d[k + 1] *= 0.6;
        d[k + 2] *= 0.6;
      }
    }
    g.putImageData(last, 0, 0);
    const name = `${p.name || `d${p.d}-${p.s}`}-${mode}`;
    await save(name, cv.toDataURL('image/png'));
    const worst = Object.entries(tiles)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([k, v]) => `${k}:${v}`)
      .join(' ');
    out.push(`${name.padEnd(22)} jumps/frame ${(jumps / (frames - 1)).toFixed(1).padStart(7)}  flash ${String(n).padStart(5)}  worst ${worst}`);
  }
}
return out.join('\n');
