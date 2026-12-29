// PORT=8270 node tools/page.mjs OUT page/livery.js PART=stickers|designs|cars|kits|check
// stickers, designs, cars (a test pattern on all seven from five sides), kits (bought bodywork up to class X with a design):
// pictures to look at. check: ok and FAIL lines. A car without a design is drawn pixel for pixel as it was, before one was
// ever put on and after it is taken off; so is the casual coupe; a found car under dust and finished.
const L = await import('./js/livery.js'),
  { STICKERS, raster } = await import('./js/stickers.js'),
  part = 'PART';
await document.fonts.load('16px DotGothic16', '酒終電夜風真中ジャズ茶');
if (part === 'stickers') {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 1040;
  const g = c.getContext('2d');
  g.fillStyle = '#4a3d5c';
  g.fillRect(0, 0, c.width, c.height);
  STICKERS.forEach((s, i) => {
    const r = raster(i),
      x = (i % 8) * 160,
      y = Math.floor(i / 8) * 208,
      col = [null, L.COLOURS[s.m][1], '#f4efe4', L.INK, L.COLOURS[s.a][1], L.COLOURS[s.b][1]];
    const draw = (k, ox, oy) => {
      for (let j = 0; j < r.h; j++)
        for (let q = 0; q < r.w; q++)
          if (r.px[j * r.w + q]) {
            g.fillStyle = col[r.px[j * r.w + q]];
            g.fillRect(ox + q * k, oy + j * k, k, k);
          }
    };
    const k = Math.floor(Math.min(152 / r.w, 150 / r.h));
    draw(k, x + 80 - (r.w * k) / 2, y + 78 - (r.h * k) / 2);
    draw(1, x + 80 - r.w / 2, y + 156);
    g.fillStyle = '#fff';
    g.font = '12px monospace';
    g.fillText(i + ' ' + s.name, x + 4, y + 12);
  });
  await save('sheet', c.toDataURL('image/png'));
  return 'ok';
}
const { CAR_IDS } = await import('./js/career.js'),
  { LOT_IDS } = await import('./js/lot.js'),
  cars = 'CARS' === 'CA' + 'RS' ? [...CAR_IDS, ...LOT_IDS] : 'CARS'.split(',');
const LAT = -2.1,
  VIEW = {
    left: { e: [-5.2, 1.3, 0], t: [0, 0.6, 0], fov: 46 },
    right: { e: [5.2, 1.3, 0], t: [0, 0.6, 0], fov: 46 },
    top: { e: [0.01, 8, 0], t: [0, 0.3, 0], fov: 34 },
    front: { e: [-2.4, 1.9, -6.4], t: [0, 0.55, -1], fov: 30 },
    rear: { e: [2.4, 2.1, 6.4], t: [0, 0.6, 1], fov: 30 },
  };
const shot = (car, design, view, paintNo = 0) => {
  const c = VIEW[view],
    free = [LAT + c.e[0], c.e[1], -c.e[2], LAT + c.t[0], c.t[1], -c.t[2]];
  return D.shot({ d: 0, s: 690, lat: LAT, car, fit: { paint: paintNo }, parts: { design }, kmh: 0, traffic: [], cam: 'orbit', free, fov: c.fov, t: 5 })
    .url;
};
const image = url =>
  new Promise(k => {
    const im = new Image();
    im.onload = () => k(im);
    im.src = url;
  });
/** A pattern that shows mirroring and stretching: round circles, half metre squares, letters, arrows to the nose */
function pattern(canvas) {
  const g = canvas.getContext('2d'),
    P = 102.4;
  g.clearRect(0, 0, 512, 512);
  const view = (w, h, base, name, set, nose) => {
    g.save();
    set();
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    for (let x = 0; x < w; x += P / 2) g.fillRect(x, 0, 2, h);
    for (let y = 0; y < h; y += P / 4) g.fillRect(0, y, w, 1);
    g.strokeStyle = '#ffe000';
    g.lineWidth = 3;
    g.font = 'bold 30px monospace';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    for (const [x, y] of nose) {
      g.beginPath();
      g.arc(x, y, 22, 0, 7);
      g.stroke();
      g.fillText(name, x, y);
    }
    g.restore();
  };
  const side = [
    [130, 75],
    [250, 75],
    [380, 75],
  ];
  view(512, 128, '#b01828', 'F', () => g.translate(0, 0), side);
  view(512, 128, '#1838b0', 'R', () => g.translate(0, 128), side);
  view(
    192,
    512,
    '#108040',
    'P',
    () => g.setTransform(0, -1, 1, 0, 0, 448),
    [
      [96, 60],
      [96, 250],
      [96, 450],
    ],
  );
  view(384, 64, '#702090', 'E', () => g.translate(0, 448), [
    [96, 36],
    [288, 36],
  ]);
}
if (part === 'cars') {
  const some = L.pack({ two: [0, 0], stripe: [1, 0], num: null, st: [] });
  for (const view of ['left', 'right', 'top', 'front', 'rear']) {
    const c = document.createElement('canvas'),
      g = c.getContext('2d');
    c.width = 1280;
    c.height = 360 * Math.ceil(cars.length / 2);
    for (const [i, id] of cars.entries()) {
      shot(id, some, view);
      const u = D.hero().parts.skin.uniforms.uDesign.value;
      pattern(u.image);
      u.needsUpdate = true;
      g.drawImage(await image(shot(id, some, view)), (i % 2) * 640, Math.floor(i / 2) * 360, 640, 360);
    }
    await save(view, c.toDataURL('image/png'));
  }
  return 'ok';
}
if (part === 'designs') {
  // every ready-made design: left side and a corner, on one car after another, with several paints
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = 1280;
  c.height = 240 * 12;
  VIEW.left.fov = 30;
  VIEW.quarter = { e: [-4.2, 2.3, -4.2], t: [0, 0.6, 0], fov: 32 };
  const paints = [0, 7, 1, 0, 2, 0, 7, 7, 0, 7, 5, 7];
  for (const [i, p] of L.PRESETS.entries()) {
    const car = 'CAR' === 'C' + 'AR' ? CAR_IDS[i % CAR_IDS.length] : 'CAR';
    for (const [j, view] of ['left', 'quarter'].entries()) {
      const im = await image(shot(car, p.d, view, paints[i]));
      g.drawImage(im, im.width * 0.12, im.height * 0.2, im.width * 0.76, im.height * 0.6, j * 640, i * 240, 640, 240);
    }
    g.fillStyle = '#fff';
    g.font = '18px monospace';
    g.fillText(p.name + ' · ' + car, 8, i * 240 + 20);
  }
  await save('designs', c.toDataURL('image/png'));
  return 'ok';
}
if (part === 'kits') {
  const full = level => Object.fromEntries(['engine', 'turbo', 'aero', 'weight', 'suspension', 'tyres', 'nitro'].map(k => [k, level]));
  VIEW.quarter = { e: [-4.6, 2.4, -4.6], t: [0, 0.6, 0], fov: 32 };
  VIEW.back = { e: [-4.6, 2.4, 4.6], t: [0, 0.6, 0], fov: 32 };
  for (const level of [3, 4]) {
    const c = document.createElement('canvas'),
      g = c.getContext('2d');
    c.width = 1280;
    c.height = 360 * cars.length;
    for (const [i, id] of cars.entries())
      for (const [j, view] of ['quarter', 'back'].entries()) {
        const d = L.PRESETS[[0, 2, 6, 7, 8, 11, 1][i % 7]].d,
          free = [LAT + VIEW[view].e[0], VIEW[view].e[1], -VIEW[view].e[2], LAT, 0.6, 0],
          url = D.shot({ d: 0, s: 690, lat: LAT, car: id, fit: { paint: 0 }, parts: { ...full(level), design: d }, kmh: 0, traffic: [], cam: 'orbit', free, fov: 32, t: 5 }).url;
        g.drawImage(await image(url), j * 640, i * 360, 640, 360);
      }
    await save('level' + level, c.toDataURL('image/png'));
  }
  return 'ok';
}
if (part === 'check') {
  const { FINDS } = await import('./js/finds.js'),
    out = [],
    say = (ok, text) => out.push(`${ok ? 'ok  ' : 'FAIL'} ${text}`),
    design = L.PRESETS[2].d;
  VIEW.quarter = { e: [-4.2, 2.3, -4.2], t: [0, 0.6, 0], fov: 32 };
  const at = (car, d, fit = { paint: 0 }) => {
    const free = [LAT + VIEW.quarter.e[0], VIEW.quarter.e[1], -VIEW.quarter.e[2], LAT, 0.6, 0];
    return D.shot({ d: 0, s: 690, lat: LAT, car, fit, parts: d ? { design: d } : {}, kmh: 0, traffic: [], cam: 'orbit', free, fov: 32, t: 5 }).url;
  };
  const pixels = async url => {
    const im = await image(url),
      c = document.createElement('canvas');
    c.width = im.width;
    c.height = im.height;
    const g = c.getContext('2d');
    g.drawImage(im, 0, 0);
    return g.getImageData(0, 0, c.width, c.height).data;
  };
  const differ = async (a, b) => {
    const x = await pixels(a),
      y = await pixels(b);
    let n = 0;
    for (let i = 0; i < x.length; i += 4) if (x[i] !== y[i] || x[i + 1] !== y[i + 1] || x[i + 2] !== y[i + 2]) n++;
    return n;
  };
  for (const id of CAR_IDS) {
    at(id);
    const before = at(id),
      again = at(id),
      patched = () => D.hero().parts.skin.fragmentShader.includes('designed(');
    const fresh = !patched();
    const on = at(id, design),
      off = at(id);
    const n = await differ(before, on);
    say(fresh && before === again, `${id}: without a design its paint shader is as built`);
    say(n > 1500, `${id}: a design shows (${n} pixels change)`);
    say((await differ(before, off)) === 0, `${id}: taken off again, ${await differ(before, off)} pixels differ`);
  }
  // the casual coupe is the royale model: it must lose whatever the campaign one wore
  at('royale', null, {});
  const plain = at('royale', null, {}),
    steady = await differ(plain, at('royale', null, {}));
  say(steady === 0, `casual coupe: the same still twice (${steady} pixels differ)`);
  at('royale', design, {});
  say((await differ(plain, at('royale', null, {}))) === 0, 'casual coupe after a design on the Royale: as before');
  for (const f of FINDS) {
    const dusty = at(f.car, null, { stage: 0 }),
      dustyOn = at(f.car, design, { stage: 0 }),
      done = at(f.car, null, {}),
      doneOn = at(f.car, design, {});
    const a = await differ(dusty, dustyOn),
      b = await differ(done, doneOn);
    say(b > 1500 && a < b, `${f.car}: a design on the finished car (${b} pixels), dust lies over it before (${a})`);
  }
  return out.join('\n');
}
