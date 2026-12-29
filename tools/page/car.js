// PORT=8123 node tools/page.mjs OUT page/car.js [ID=tsubame] [PART=check|stills|memory|roof|sound] [VISITS=10]
// The one test in the game that knows what a whole car is (its Node half is tools/car.mjs). Without a car: every car that can be bought.
// check (the default): the model against its hitbox, as hero and as rival, and its roof spot against the record; bought parts on
//   and off again inside the hitbox (0 pixels may be left), the car book's frame, paint and a design, wear; from the seat (the eye
//   under the roof, the world in the windscreen); mirrors; the dealer's and the garage's cameras; a race in which everybody drives
//   one, and its film; and that it is let go again afterwards. Prints one table; a FAIL line makes page.mjs exit with 1.
// stills: four pictures of each car (stock, everything fitted, from the seat, as a rival), to compare two builds:
//   python3 tools/same.py A B counts the pixels that differ. Also runs on a build from before js/carlist.js.
// memory: geometries and textures at start-up, in the campaign, and inside and after 1 and VISITS visits to the dealer.
// roof: the roof spot of each model as measured, to paste into its record.
// sound: every engine voice (js/voices.js) as a sound file, with its level against the voices in use. Rename OUT-voice-*-wav.png to .wav.
const K = await import('./js/career.js'),
  T = D.THREE,
  list = await import('./js/carlist.js').catch(() => null),
  lot = await import('./js/lot.js').catch(() => null),
  every = list ? list.RECORDS.map(r => r.id) : [...Object.keys(K.CAR_STATS), ...(lot ? lot['LOT_I' + 'DS'] : [])],
  one = 'ID',
  ids = every.includes(one) ? [one] : every,
  out = [],
  r = D.pipe.r,
  mem = () => `${r.info.memory.geometries} geometries, ${r.info.memory.textures} textures`,
  wait = (ms = 300) => new Promise(k => setTimeout(k, ms));
let bad = 0;
const say = (ok, text) => {
  if (!ok) bad++;
  out.push(`${ok ? 'ok  ' : 'FAIL'} ${text}`);
};
const ALL = { engine: 3, turbo: 3, tyres: 3, suspension: 3, brakes: 3, weight: 3, aero: 3, nitro: 3 },
  car = C.career,
  ready0 = `ready after ${Math.round(performance.now())} ms: ${mem()}`;

/** The roof of a model, from its triangles: how high the top is where it is at least 0.5 m wide (an aerial or a rail does not count),
 *  the middle of that stretch along the car, and how far out the roof stays within 4 cm of that height there */
const roofOf = group => {
  const DX = 0.02,
    DZ = 0.04,
    NX = 60,
    NZ = 80, // x to 1.2 m either side, z to 3.2 m either way
    top = new Float32Array((2 * NX + 1) * (2 * NZ + 1)),
    at = (ix, iz) => (ix + NX) * (2 * NZ + 1) + iz + NZ,
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  group.updateMatrixWorld(true);
  const inv = new T.Matrix4().copy(group.matrixWorld).invert(),
    m = new T.Matrix4();
  group.traverse(o => {
    const P = o.geometry?.attributes.position,
      I = o.geometry?.index;
    if (!P || o.isInstancedMesh || P.count < 2000) return; // the body is one big mesh
    m.multiplyMatrices(inv, o.matrixWorld);
    const n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) {
      a.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(m);
      b.fromBufferAttribute(P, I ? I.getX(i + 1) : i + 1).applyMatrix4(m);
      c.fromBufferAttribute(P, I ? I.getX(i + 2) : i + 2).applyMatrix4(m);
      const d = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);
      if (Math.abs(d) < 1e-9) continue;
      const x0 = Math.max(-NX, Math.ceil(Math.min(a.x, b.x, c.x) / DX)),
        x1 = Math.min(NX, Math.floor(Math.max(a.x, b.x, c.x) / DX)),
        z0 = Math.max(-NZ, Math.ceil(Math.min(a.z, b.z, c.z) / DZ)),
        z1 = Math.min(NZ, Math.floor(Math.max(a.z, b.z, c.z) / DZ));
      for (let ix = x0; ix <= x1; ix++)
        for (let iz = z0; iz <= z1; iz++) {
          const x = ix * DX,
            z = iz * DZ,
            u = ((x - a.x) * (c.z - a.z) - (c.x - a.x) * (z - a.z)) / d,
            v = ((b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z)) / d;
          if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
          const y = a.y + u * (b.y - a.y) + v * (c.y - a.y);
          if (y > top[at(ix, iz)]) top[at(ix, iz)] = y;
        }
    }
  });
  // the lowest point across the middle half metre of each slice: what a bar 0.5 m wide would rest on
  const wide = iz => {
    let y = 9;
    for (let ix = -12; ix <= 12; ix++) y = Math.min(y, top[at(ix, iz)]);
    return y;
  };
  let y = 0;
  for (let iz = -NZ; iz <= NZ; iz++) y = Math.max(y, wide(iz));
  const on = [];
  for (let iz = -NZ; iz <= NZ; iz++) if (wide(iz) > y - 0.03) on.push(iz);
  const iz = Math.round((on[0] + on.at(-1)) / 2);
  let half = 0;
  for (let ix = 0; ix <= NX && Math.min(top[at(ix, iz)], top[at(-ix, iz)]) > y - 0.04; ix++) half = ix * DX;
  return { y: +y.toFixed(2), z: +(iz * DZ).toFixed(2), half: +half.toFixed(2) };
};
const still = h => {
  h.group.position.set(0, 0, 0);
  h.group.rotation.set(0, 0, 0);
  return h;
};

D.shot({ d: 0, s: 478 });
car.pickStarter('tsubame');
car.state.cash = 9e8;
car.state.fans = 1e6;
for (const e of K.EVENTS) if (e.chapter < 5 && !e.beside) car.state.done[e.id] = { medal: 'gold', best: 90 };
const t1 = performance.now();
C.enterMode();
D.frame(0.016, true);
const entered = `campaign entered in ${Math.round(performance.now() - t1)} ms: ${mem()}`;
await document.fonts.ready;
const M = D.menu(),
  el = k => document.querySelector(`[data-k="${k}"]`);

// ================================================================ sound
if ('PART' === 'sound') {
  // every engine voice (js/voices.js) as a sound file of ten seconds: idle, three gears flat out, a lift, a gear held at the top,
  // then coasting down. No car is needed: a voice is a row of numbers
  const { default: Music } = await import('./js/music.js'),
    V = await import('./js/voices.js'),
    rate = 32000,
    SECS = 10,
    RED = { kei: 8200, four: 7200, six: 7400, rotary: 9000, vee: 9200, tonari: 7400, carb6: 7000, flat6: 7600, v8: 6000, v12: 8600, triple: 7800 };
  const revs = (t, red) => {
    if (t < 1.5) return { rpm: 900, load: 0.05 };
    if (t < 6.6) {
      const k = ((t - 1.5) / 1.7) % 1;
      return { rpm: red * (0.45 + 0.53 * k), load: k > 0.95 ? 0.1 : 1 };
    }
    if (t < 8) return { rpm: red * 0.96, load: 0.7 };
    return { rpm: red * Math.max(0.2, 0.96 - (t - 8) * 0.32), load: 0 };
  };
  const wav = async (name, buf) => {
    const L = buf.getChannelData(0),
      R = buf.getChannelData(1),
      bytes = new Uint8Array(44 + L.length * 4),
      v = new DataView(bytes.buffer),
      txt = (at, x) => [...x].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
    txt(0, 'RIFF');
    v.setUint32(4, 36 + L.length * 4, true);
    txt(8, 'WAVEfmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 2, true);
    v.setUint32(24, rate, true);
    v.setUint32(28, rate * 4, true);
    v.setUint16(32, 4, true);
    v.setUint16(34, 16, true);
    txt(36, 'data');
    v.setUint32(40, L.length * 4, true);
    for (let i = 0; i < L.length; i++) {
      v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
      v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true);
    }
    const url = await new Promise(k => {
      const f = new FileReader();
      f.onload = () => k(f.result);
      f.readAsDataURL(new Blob([bytes], { type: 'audio/wav' }));
    });
    await save(name + '-wav', url); // page.mjs names every file .png: rename it to .wav
  };
  const db = x => (20 * Math.log10(x + 1e-9)).toFixed(1);
  const levels = {};
  for (const name of Object.keys(V.VOICES)) {
    const ac = new OfflineAudioContext(2, rate * SECS, rate),
      b = Music.band(ac),
      rig = Music.engineRig(b);
    for (let t = 0; t < SECS; t += 1 / 40) rig.set({ on: true, voice: name, redline: RED[name] || 7500, ...revs(t, RED[name] || 7500) }, t + 0.01);
    const buf = await ac.startRendering(),
      d = buf.getChannelData(0);
    let sum = 0,
      pull = 0,
      idle = 0,
      peak = 0;
    for (let i = 0; i < d.length; i++) {
      sum += d[i] * d[i];
      if (i < rate * 1.5 && i > rate * 0.5) idle += d[i] * d[i];
      if (i > rate * 1.5 && i < rate * 6.6) pull += d[i] * d[i];
      peak = Math.max(peak, Math.abs(d[i]));
    }
    levels[name] = { all: Math.sqrt(sum / d.length), pull: Math.sqrt(pull / (rate * 5.1)), idle: Math.sqrt(idle / rate), peak };
    await wav('voice-' + name, buf);
  }
  const old = Object.keys(levels).filter(n => !V.UNHEARD.includes(n)),
    lo = Math.min(...old.map(n => levels[n].pull)),
    hi = Math.max(...old.map(n => levels[n].pull));
  out.push(`voice    ${'idle'.padStart(7)} ${'pulling'.padStart(8)} ${'whole'.padStart(7)} ${'peak'.padStart(6)}   (dB below full scale)`);
  for (const [name, l] of Object.entries(levels)) {
    const fresh = V.UNHEARD.includes(name),
      fits = !fresh || (l.pull > lo / 1.26 && l.pull < hi * 1.26 && l.peak < 1); // within 2 dB of the voices the game has
    if (!fits) bad++;
    out.push(`${name.padEnd(8)} ${db(l.idle).padStart(7)} ${db(l.pull).padStart(8)} ${db(l.all).padStart(7)} ${db(l.peak).padStart(6)}   ${fresh ? (fits ? 'new, as loud as the others' : 'FAIL new, not as loud as the others') : ''}`);
  }
  out.push(`the voices in use pull between ${db(lo)} and ${db(hi)} dB; ${bad} failed`);
  return out.join('\n');
}

if ('PART' === 'roof') {
  const o = {};
  for (const id of ids) o[id] = roofOf(still(C.E.buildCar(id, {})).group);
  return JSON.stringify(o);
}

if ('PART' === 'memory') {
  out.push(ready0, entered);
  // the loop is off under ?dev, so the game's first fade never ends and every later one happens at once
  C.E.shop('garage');
  C.roam();
  M.close();
  S.run = true;
  D.frame(0.016, true);
  out.push(`on the road: ${mem()}`);
  const n = +'VISITS' || 10;
  for (let v = 1; v <= n; v++) {
    C.E.shop('dealer');
    for (const id of every) {
      if (!el('row-' + id)) el('group-' + list?.groupOf(id).id)?.click(); // the dealer shows one group at a time (js/dealer.js)
      el('row-' + id)?.click();
      D.frame(0.016, true);
    }
    const inside = mem();
    for (let i = 0; i < 5 && M.isOpen; i++) el('back')?.click();
    D.frame(0.016, true);
    if (v === 1 || v === n)
      out.push(
        `visit ${v} to the dealer, ${every.length} cars looked at: ${inside} inside; back on the road (${C.mode}) ${mem()}, ${D.scene.children.length} in the scene`,
      );
  }
  return out.join('\n');
}

if ('PART' === 'stills') {
  const none = { traffic: [] };
  for (const id of ids) {
    D.shot({ ...none, d: 0, s: 478, car: id, fit: { paint: 1 }, parts: {}, cam: 'orbit', dx: 0.9, zoom: 1.1 });
    await snap(id + '-stock');
    D.shot({ ...none, d: 0, s: 478, car: id, fit: { paint: 2, wheels: 2, wing: 2, glow: 1 }, parts: { ...ALL, frame: 1 }, cam: 'orbit', dx: 3.9, zoom: 1.1 });
    await snap(id + '-fitted');
    D.shot({ ...none, d: 0, s: 478, car: id, fit: { paint: 3, wheels: 1, wing: 1 }, parts: {}, cam: 'cockpit' });
    await snap(id + '-seat');
    // as rivals see it: the light build, beside the player's own car
    const o = C.E.buildCar(id, { detail: 'rival' }),
      g = D.hero().group;
    C.E.setLayer(o.group, 1);
    D.scene.add(o.group);
    o.setLook({ paint: 5, wheels: 1, wing: 2 });
    o.setParts({ aero: 2, turbo: 3, brakes: 2 });
    D.shot({ ...none, d: 0, s: 478, car: 'royale', fit: { paint: 0 }, parts: {}, cam: 'orbit', dx: 0.6, zoom: 0.8 });
    o.group.position.copy(g.position);
    o.group.rotation.copy(g.rotation);
    o.group.translateX(-3.4);
    o.group.translateZ(-2.2);
    o.update({ dt: 0.016, t: 5 });
    await snap(id + '-rival');
    D.scene.remove(o.group);
  }
  return ids.length * 4 + ' stills';
}

// ================================================================ check
const { HULL } = await import('./js/crash.js'),
  fleet = await import('./js/fleet.js'),
  inner = await import('./js/interiors.js'),
  L = await import('./js/livery.js'),
  view = document.getElementById('view'),
  pad = document.createElement('canvas'),
  g2 = pad.getContext('2d', { willReadFrequently: true }),
  table = [],
  v3 = new T.Vector3();
pad.width = 320;
pad.height = 180;
/** One still of a car standing, small: the place and camera of page/paintwear.js, close on the car. (From further off, at s 478, one to three
 *  pixels of the street moved between two stills of the same car now and then.) */
const see = (id, fit, parts, o) => {
  D.shot({ d: 0, s: 690, car: id, fit, parts, kmh: 0, traffic: [], cam: 'orbit', free: [-5.8, 1.25, 3.6, -2.4, 0.45, 1.0], fov: 32, t: 5, ...o });
  g2.drawImage(view, 0, 0, pad.width, pad.height);
  return g2.getImageData(0, 0, pad.width, pad.height).data;
};
const differ = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) n++;
  return n;
};
/** Where the model ends: z from nose to tail, half width between sill and waist (as page/hull.js), and how many triangles show */
const extent = group => {
  group.updateMatrixWorld(true);
  const inv = new T.Matrix4().copy(group.matrixWorld).invert(),
    m = new T.Matrix4();
  let z0 = 99,
    z1 = -99,
    x1 = 0,
    all = 0,
    tris = 0;
  group.traverse(o => {
    const P = o.geometry?.attributes.position;
    if (!P || !o.visible) return;
    tris += (o.geometry.index ? o.geometry.index.count : P.count) / 3;
    if (o.isInstancedMesh || P.count < 2000) return;
    m.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < P.count; i++) {
      v3.fromBufferAttribute(P, i).applyMatrix4(m);
      z0 = Math.min(z0, v3.z);
      z1 = Math.max(z1, v3.z);
      all = Math.max(all, Math.abs(v3.x));
      if (v3.y > 0.15 && v3.y < 0.62) x1 = Math.max(x1, Math.abs(v3.x));
    }
  });
  return { z0, z1, x1, all, tris };
};
/** Bought parts as one mesh of the body: its ends */
const partsBox = h => {
  let z0 = 99,
    z1 = -99,
    x = 0;
  h.parts.body.updateMatrixWorld(true);
  for (const o of h.parts.body.children) {
    const P = o.geometry?.attributes.position;
    if (!P || !o.visible || !o.geometry.userData.kept) continue; // the merged bodywork of js/fitted.js
    for (let i = 0; i < P.count; i++) {
      v3.fromBufferAttribute(P, i);
      z0 = Math.min(z0, v3.z);
      z1 = Math.max(z1, v3.z);
      x = Math.max(x, Math.abs(v3.x));
    }
  }
  return { z0, z1, x };
};
/** The car's box on the screen: how much of the picture's width it takes, and whether all of it is in the picture */
const onScreen = (h, id) => {
  const [len, wid, off] = HULL[id],
    cam = D.rig.cam,
    top = list.recordOf(id).roof.y;
  let x0 = 9,
    x1 = -9,
    inside = true;
  h.group.updateMatrixWorld(true);
  cam.updateMatrixWorld(true);
  for (const x of [-wid / 2, wid / 2])
    for (const y of [0, top])
      for (const z of [-len / 2 - off, len / 2 - off]) {
        v3.set(x, y, z).applyMatrix4(h.group.matrixWorld).project(cam);
        x0 = Math.min(x0, v3.x);
        x1 = Math.max(x1, v3.x);
        inside &&= Math.abs(v3.x) < 1.02 && Math.abs(v3.y) < 1.02 && v3.z < 1;
      }
  return { wide: (x1 - x0) / 2, inside };
};

car.state.nights = { off: true };
C.E.shop('garage');
C.roam();
M.close();
S.run = true;
C.E.pop = () => {};
C.save = () => {};
let results = null;
C.E.showResults = (ev, res) => (results = { ev, res });
const base = fleet.built(),
  race = K.EVENTS.find(e => e.type === 'race' && !e.drag && !e.road && !e.late),
  none = { traffic: [] };

for (const id of ids) {
  const rec = list.recordOf(id),
    shape = list.shapeOf(id),
    [len, wid, off] = HULL[id],
    row = (what, ok, text = '') => {
      if (!ok) bad++;
      table.push([id, what, ok ? 'ok' : 'FAIL', text]);
    };
  car.owns(id) || car.addCar(id);
  D.shot({ ...none, d: 0, s: 478, car: id, fit: { paint: 1 }, parts: {}, cam: 'orbit', dx: 0.9, zoom: 1.1 });
  const h = D.hero();
  h.group.updateMatrixWorld(true);

  // ---------- the model against its figures ----------
  const e0 = extent(h.group);
  row(
    'model and hitbox',
    h.id === id && Math.abs(e0.z1 - e0.z0 - len) < 0.03 && Math.abs(2 * e0.x1 - wid) < 0.03 && Math.abs(-(e0.z0 + e0.z1) / 2 - off) < 0.02,
    `model ${(e0.z1 - e0.z0).toFixed(2)} x ${(2 * e0.x1).toFixed(2)}, middle ${(-(e0.z0 + e0.z1) / 2).toFixed(2)} ahead; hitbox ${len} x ${wid}, ${off}; ${Math.round(e0.tris / 1000)}k triangles`,
  );
  const o = C.E.buildCar(id, { detail: 'rival' }),
    er = extent(o.group);
  row('as a rival', o.id === id && Math.abs(er.z1 - er.z0 - len) < 0.06 && Math.abs(2 * er.x1 - wid) < 0.06, `${(er.z1 - er.z0).toFixed(2)} x ${(2 * er.x1).toFixed(2)}, ${Math.round(er.tris / 1000)}k triangles`);
  o.dispose();
  const roof = roofOf(h.group),
    want = rec.roof;
  row(
    'roof spot',
    Math.abs(roof.y - want.y) < 0.015 && Math.abs(roof.z - want.z) < 0.05 && Math.abs(roof.half - want.half) < 0.03,
    `measured ${roof.y} up, ${roof.z} back, ${roof.half} either side; the record says ${want.y}, ${want.z}, ${want.half}`,
  );

  // ---------- bought parts on, and off again; paint, a design, wear ----------
  const P1 = { paint: 1 },
    stock = see(id, P1, {}),
    fitted = see(id, { paint: 1, wheels: 2, wing: 2, glow: 1 }, { ...ALL, frame: 1 }),
    box = partsBox(h),
    frame = h.parts.body.children.find(c => c.name === 'book-frame');
  row(
    'parts fitted',
    differ(stock, fitted) > 200 && box.x < wid / 2 + 0.06 && box.z0 > -(len / 2 + off) - 0.06 && box.z1 < len / 2 - off + 0.06,
    `${differ(stock, fitted)} pixels change; they reach ${(-box.z0).toFixed(2)} ahead, ${box.z1.toFixed(2)} behind, ${box.x.toFixed(2)} out`,
  );
  row('book frame', !!frame?.visible, frame ? 'on the plate' : 'none');
  const again = see(id, P1, {});
  row('back to stock', differ(stock, again) === 0 && extent(h.group).tris === e0.tris, `${differ(stock, again)} pixels differ from the car as built`);
  const blue = see(id, { paint: 2 }, {}),
    striped = see(id, { paint: 2 }, { design: L.pack({ ...L.blank(), two: [1, 10], stripe: [5, 12] }) }),
    worn = see(id, { paint: 2 }, { wear: { chips: 1, sill: 1, scuff: 1, panels: 5, seed: 7 } }),
    clean = see(id, P1, {});
  row('paint and a design', differ(stock, blue) > 200 && differ(blue, striped) > 100, `paint ${differ(stock, blue)} pixels, a design ${differ(blue, striped)}`);
  row('wear', differ(blue, worn) > 30 && differ(stock, clean) === 0, `${differ(blue, worn)} pixels of marks, ${differ(stock, clean)} left when all is taken off`);

  // ---------- from the seat ----------
  const cabin = inner.interiorOf(shape),
    eye = h.anchors.cockpit;
  const seat = see(id, P1, {}, { cam: 'cockpit', free: null, fov: null });
  let lit = 0,
    low = 0;
  for (let y = 0; y < pad.height; y++)
    for (let x = 0; x < pad.width; x++) {
      const i = (y * pad.width + x) * 4,
        on = seat[i] + seat[i + 1] + seat[i + 2] > 90;
      if (y < pad.height * 0.45) lit += on;
      else low += on;
    }
  const sky = lit / (pad.width * pad.height * 0.45);
  row(
    'cabin',
    !!cabin && typeof cabin.front === 'function' && Math.abs(eye.x) < wid / 2 && eye.y > 0.7 && eye.y < rec.roof.y && Math.abs(eye.z) < len / 2 && sky > 0.2,
    `eye ${eye.y.toFixed(2)} m up under a roof at ${rec.roof.y}; ${Math.round(sky * 100)}% of the upper picture is the world outside`,
  );
  const pane = h.pane;
  let px = 0;
  pane?.updateMatrixWorld(true);
  pane?.traverse(c => {
    const P = c.geometry?.attributes.position;
    if (P) for (let i = 0; i < P.count; i++) px = Math.max(px, Math.abs(v3.fromBufferAttribute(P, i).applyMatrix4(c.matrixWorld).applyMatrix4(new T.Matrix4().copy(h.group.matrixWorld).invert()).x));
  });
  row('mirrors', !!pane && pane.visible !== false && px > wid / 2 && px < wid / 2 + 0.32, `glass out to ${px.toFixed(2)} m, the body to ${(wid / 2).toFixed(2)}`);

}
// the pictures come first for every car: a race leaves weather and lamps that would move them
for (const id of ids) {
  const rec = list.recordOf(id),
    shape = list.shapeOf(id),
    [len, wid, off] = HULL[id],
    row = (what, ok, text = '') => {
      if (!ok) bad++;
      table.push([id, what, ok ? 'ok' : 'FAIL', text]);
    };
  car.select(id);
  C.fit();
  const h = D.hero();

  // ---------- the dealer's and the garage's cameras ----------
  for (const shop of ['dealer', 'garage']) {
    C.E.shop(shop);
    if (!el('row-' + id)) el('group-' + list.groupOf(id).id)?.click(); // the dealer shows one group at a time (js/dealer.js)
    el('row-' + id)?.click();
    D.frame(0.05, true);
    D.frame(0.05, true);
    const s = onScreen(D.hero(), id);
    row2(shop);
    function row2(kind) {
      const there = !!document.querySelector(`[data-k="row-${id}"]`);
      table.push([id, kind + ' camera', there && s.inside && s.wide > 0.2 && D.hero().id === id ? 'ok' : 'FAIL', `in its list: ${there}; the car takes ${Math.round(s.wide * 100)}% of the picture's width, all of it in view: ${s.inside}`]);
      if (!(there && s.inside && s.wide > 0.2 && D.hero().id === id)) bad++;
    }
    for (let i = 0; i < 5 && M.isOpen; i++) document.querySelector('[data-k="back"]')?.click();
  }

  // ---------- a race in which everybody drives one, and its film ----------
  C.roam();
  results = null;
  C.start({ ...race, fleet: id });
  let seen = true,
    moved = 0;
  const b = C.body,
    s0 = b.s;
  for (let t = 0; t < 14; t += 1 / 60) {
    D.held.gas = true;
    D.held.left = b.lat > -3.4 && Math.sin(b.psi) > -0.05;
    D.held.right = b.lat < -4.1 && Math.sin(b.psi) < 0.05;
    S.t += 1 / 60;
    C.update(1 / 60);
    D.pose(1 / 60);
    if (C.mode === 'run') seen &&= C.rivals.every(x => x.o.id === id && x.o.group.visible && x.o.group.parent === D.scene && Number.isFinite(x.o.group.position.x));
  }
  moved = b.s - s0;
  const field = C.rivals.length;
  row('a race', C.mode === 'run' && field > 0 && seen && D.hero().id === id && moved > 30, `${field} rivals in the same car, all in the scene; ${Math.round(moved)} m driven in ${C.time.toFixed(1)} s`);
  C.end(true);
  for (let t = 0; t < 12 && !results; t += 1 / 60) {
    S.t += 1 / 60;
    C.update(1 / 60);
    D.pose(1 / 60);
  }
  for (const k in D.held) D.held[k] = false;
  const R = C.replay;
  let film = R.ready,
    shown = 0;
  if (film) {
    R.start(() => {});
    for (const k of [0.3, 0.6, 0.9]) {
      R.t = R.tape.time(Math.floor((R.tape.n - 1) * k));
      R.show(0);
      D.pose(0);
      const cars = [C.E.hero().group, ...C.rivals.map(x => x.o.group)];
      film &&= cars.every(c => c.parent === D.scene && Number.isFinite(c.position.x)) && C.rivals.some(x => x.o.group.visible);
      shown++;
    }
    D.frame(0.016, true);
    R.leave();
  }
  row('its film', film && shown === 3, film ? `${(R.tape.n / 10).toFixed(0)} s on tape, three moments shown with every car there` : 'no film');

  // ---------- and it goes again ----------
  C.roam();
  // into another car: it must be owned first, or select() refuses and the car under test stays yours, which is never let go
  const other = id === 'tsubame' ? 'momo' : 'tsubame';
  car.owns(other) || car.addCar(other);
  const changed = car.select(other).ok && car.state.current === other;
  C.fit();
  C.thin(0);
  D.frame(0.016, true);
  const left = fleet.built()[shape] || 0;
  const coupe = id === 'royale'; // casual mode's car: built at the start and never let go
  row(
    'freed again',
    changed && D.hero().id === other && left <= (base[shape] || 0) && (coupe ? !h.gone : h.gone && !h.group.parent),
    !changed
      ? 'the test could not change into another car'
      : coupe
        ? 'kept: casual mode drives it'
        : `you drive the ${other} now; ${left} of its shape still built (${base[shape] || 0} before the test), its own model ${h.gone ? 'let go' : 'still kept'} and ${h.group.parent ? 'in' : 'out of'} the scene`,
  );
  // built once more in the place of one let go: no chance number may be drawn, or traffic would differ from a game that kept it
  const theirs = Math.random;
  let drawn = 0;
  Math.random = () => (drawn++, theirs());
  const t0 = performance.now(),
    rival = C.poolCar(id),
    t1 = performance.now(),
    mine = coupe ? null : C.E.buildCar(id), // the coupe was never let go: another one would be a new car
    t2 = performance.now();
  Math.random = theirs;
  mine?.dispose();
  C.thin(0);
  row(
    'built again',
    rival.id === id && drawn === 0 && rival.gone && (!mine || (mine.id === id && mine.gone)) && (fleet.built()[shape] || 0) === left,
    `${drawn} chance numbers drawn; as a rival in ${Math.round(t1 - t0)} ms${mine ? `, as yours in ${Math.round(t2 - t1)} ms` : ''} (this machine, no graphics card)`,
  );
}
const w = [0, 1, 2].map(i => Math.max(...table.map(t => t[i].length)));
let last = '';
table.sort((a, b) => ids.indexOf(a[0]) - ids.indexOf(b[0]));
for (const t of table) {
  if (t[0] !== last && last) out.push('');
  last = t[0];
  out.push(`${t[0].padEnd(w[0])}  ${t[1].padEnd(w[1])}  ${t[2].padEnd(4)}  ${t[3]}`);
}
out.push('', `${ids.length} car${ids.length > 1 ? 's' : ''}, ${table.length} checks, ${bad} failed`, mem());
return out.join('\n');
