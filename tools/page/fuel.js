// Petrol stations in the game. PART=shots ONLY=all SHOTS=road+in   (stills of every station, dry and in rain; ONLY=tower+pier, RAINY=0|1|2)
// PART=fill: in, filled up, waved out, empty, the can, with stills.
// PART=roof: nothing falls under a roof, each station with and without it (RAINY=1 rain, 2 snow). PART=sound: the pump as a sound file.
// PART=dry: the reserve, the laptop on it, the engine off, no way back or forth, the can wherever it stands (stills dry-reserve, dry-empty).
// Give all the arguments: PART, ONLY, SHOTS, RAINY.
const { STATIONS, kerb } = await import('./js/fuel.js');
await D.startCampaign();
C.career.pickStarter('tsubame');
D.menu().close();
C.workshop.leave();
C.career.state.nights = { off: true };
C.career.state.rules = { fuel: 'on' };
C.legend.step = () => {};
C.police.step = () => {};
S.run = true;
C.roam();
D.places.prime();
C.E.fade = f => f();
const out = [],
  only = 'ONLY',
  shots = 'SHOTS'.split('+'),
  T = D.THREE;
const list = STATIONS.filter(P => only === 'all' || only.split('+').some(x => P.id.endsWith(x)));
if ('PART' === 'shots')
  for (const P of list) {
    const { ROAD } = await import('./js/net.js'),
      { di } = ROAD[P.road],
      id = P.id.slice(5),
      q = P.side,
      k = kerb(P);
    if (di > 5 && !D.world[di]) D.places.build(di);
    C.put(di, P.s - 30, -2.1, 0, P.road);
    for (let i = 0; i < 60000 && D.places.busy; i++) D.places.tend(1 / 60);
    if (!C.fuel.sets[di]) out.push(`BAD ${P.id} was not built`);
    for (const rain of RAINY === 2 ? [0, 1] : [RAINY]) {
      const views = {
        road: { s: P.s - 34 * q, lat: q * 2.1, free: [q * 0.6, 2, 0, q * (k - 0.5), 2.9, 34 * q], fov: 58 },
        side: { s: P.s, lat: q * (k + 5.4), free: [q * -5.2, 2.5, -15 * q, q * (k + 5.5), 2.6, 1 * q], fov: 62 },
        in: { s: P.s + 4.7 * q, lat: q * (k + 5.6), free: [q * (k + 1.4), 1.5, -8.5 * q, q * (k + 7.5), 2.2, 6 * q], fov: 66 },
        far: { s: P.s, lat: q * (k + 5.4), free: [q * -6.6, 3.4, -36 * q, q * (k + 4), 3.6, 0], fov: 44 },
        front: { s: P.s + 4.7 * q, lat: q * (k + 5.6), free: [q * -7, 2.4, 0, q * (k + 8), 3.2, 0], fov: 78 },
        back: { s: P.s - 4.7 * q, lat: q * (k + 5.6), free: [q * (k + 9.6), 2.1, 10.6 * q, q * (k + 1), 1.7, -4 * q], fov: 70 },
        up: { s: P.s, lat: q * 2, free: [q * -6, 11, -17 * q, q * (k + 6.5), 1, 0], fov: 68 },
      };
      for (const v of shots) {
        const o = views[v];
        C.body.place(o.s, o.lat, 0);
        C.seasons.force(null);
        S.rain = rain;
        S.wantRain = !!rain;
        C.fuel.step(1 / 60);
        for (let i = 0; i < 40; i++) C.fuel.step(1 / 60);
        const r = D.shot({ d: di, road: P.road, traffic: [], rain, kmh: 0, ...o });
        await save(`${id}-${v}${rain ? '-rain' : ''}`, r.url);
      }
    }
    out.push(`${P.id} di ${di} s ${P.s}`);
  }
if ('PART' === 'fill') {
  // driven in, filled up, waved out; empty, limping, the can
  const { ROAD } = await import('./js/net.js');
  for (const P of list) {
    const { di } = ROAD[P.road],
      q = P.side,
      k = kerb(P),
      b = C.body,
      note = [];
    C.put(di, P.s - 30 * q, q * 2.1, 0, P.road);
    for (let i = 0; i < 60000 && D.places.busy; i++) D.places.tend(1 / 60);
    C.clearTraffic?.();
    C.fuel.level = 0.3;
    C.career.state.cash = 100000;
    const look = async (n, free, fov = 60) => {
      const r = D.shot({ d: di, road: P.road, traffic: [], rain: RAINY, kmh: 0, s: b.s, lat: b.lat, free, fov });
      await save(`${P.id.slice(5)}-${n}`, r.url);
    };
    b.place(P.s - 16 * q, q * 5, 9);
    step(0.4);
    await look('wave', [q * (k - 1), 2, 0, q * (k + 9.6), 1.6, 14 * q], 46);
    const heard = [],
      { pump } = C.E.P;
    C.E.P.pump = x => heard.push({ ...x });
    b.place(P.s - 4.7 * q, q * (k + 5.2), 0);
    step(1.2);
    note.push(`zone at ${C.fuel.station?.id} serving ${!!C.fuel.serving}`);
    let t = 0;
    while (t < 5 && C.fuel.crew?.[0].act !== 'pump') (step(0.2), (t += 0.2));
    step(1);
    await look('pump', [q * (k + 1.7), 1.9, 5.4 * q, q * (k + 6.4), 1.2, -1.4 * q], 62);
    await look('wipe', [q * (k + 9), 1.9, 5.2 * q, q * (k + 4.4), 1.1, 0], 62);
    t = 0;
    while (t < 14 && C.fuel.serving) (step(0.2), C.fuel.sound(true), (t += 0.2));
    C.fuel.sound(true);
    C.E.P.pump = pump;
    const runs = heard.filter(x => x.on);
    note.push(`${runs.length > 12 && runs.every((x, i) => !i || x.litres >= runs[i - 1].litres) && !heard.at(-1).on ? 'pump heard' : 'BAD pump'} ${runs.length} of ${heard.length}, up to ${runs.at(-1)?.litres.toFixed(1)} l, pan ${runs[0]?.pan.toFixed(2)}, vol ${runs[0]?.vol.toFixed(2)}`);
    note.push(`full ${C.fuel.level} after ${t.toFixed(1)} s, paid ${100000 - C.career.state.cash}`);
    step(2.6);
    await look('bow', [q * (k + 3.6), 1.7, 3 * q, q * (k + 9.6), 1.3, 1.6 * q], 60);
    C.fuel.level = 0;
    b.place(P.s - 60 * q, q * 5, 0);
    step(0.1);
    note.push('prompt ' + C.fuel.prompt()?.text);
    C.action();
    step(5.5);
    await look('can', [q * 1.4, 1.7, -6.5 * q, q * 6, 1, -1 * q], 58);
    step(9);
    note.push(`with the can ${C.fuel.level}, paid ${100000 - C.career.state.cash}`);
    out.push(P.id + ': ' + note.join('; '));
  }
}
if ('PART' === 'dry') {
  const { RESERVE, CAN } = await import('./js/fuel.js'),
    { choose } = await import('./js/damagelook.js'),
    { whole } = await import('./js/harm.js'),
    b = C.body,
    pc = D.menu().laptop,
    ok = (x, what) => out.push((x ? 'ok   ' : 'BAD  ') + what);
  let beats = 0,
    was = false,
    lane = true; // nobody steers: held in its lane, or it runs into something and the laptop has more to say
  const tick = () => {
      pc.tick(1 / 60, C, true, false);
      if (pc.state.beat !== was) beats++;
      was = pc.state.beat;
    },
    go = (sec, keys) => step(sec, keys, () => {
      C.clearTraffic(1);
      if (lane) ((b.lat = -2.1), (b.psi = b.w = b.r = 0));
      tick();
    }),
    top = () => pc.state.wins.at(-1),
    page = async n => {
      D.frame(0.016, true);
      await photo(n);
    },
    at = (di, s, lat, psi, road, u = 0) => {
      C.put(di, s, lat, psi, road);
      b.place(s, lat, u, psi);
    };
  choose('pc', 'hit');
  C.career.state.cash = 100000;
  at(0, 300, -2.1, 0, 'roppongi', 30);
  go(6);
  ok(!pc.open, 'a full tank: the laptop is shut');
  C.fuel.level = RESERVE + 0.0005;
  let t = 0;
  while (C.fuel.reserve === null && t < 5) (go(0.1, { gas: true }), (t += 0.1));
  go(0.1);
  ok(pc.open && top()?.key === 'fuel' && top().v > 0.9, 'on the reserve it opens: ' + top()?.text);
  beats = 0;
  at(0, 300, -2.1, 0, 'roppongi', 10);
  const v0 = b.u;
  go(12, { gas: true });
  ok(b.u > v0 + 12, `full power on the reserve: ${(v0 * 3.6).toFixed()} to ${(b.u * 3.6).toFixed()} km/h`);
  ok(pc.open && beats >= 44 && beats <= 50, `it stays and flashes ${(beats / 24).toFixed(1)} times a second`);
  at(0, 300, -2.1, 0, 'roppongi'); // standing, or it runs into something by itself
  go(1);
  Object.assign(C.harm, whole());
  go(6);
  C.harm.fl = 0.5;
  C.harm.hit++;
  go(0.2);
  ok(pc.state.wins.length === 2 && top().key === 'fl', 'damage comes in front of it: ' + pc.state.wins.map(w => w.key).join(' ') + (C.fuel.empty ? ', dry' : ''));
  go(7);
  ok(pc.state.wins.length === 1 && top().key === 'fuel', 'and goes again, the fuel stays');
  C.harm.fl = 0;
  C.harm.hit--;
  go(0.2);
  await page('dry-reserve');
  go(0.2); // the picture was taken as in a menu: it opens anew
  pc.press();
  go(3);
  ok(!pc.open, 'the key puts it away, and it stays away');
  C.fuel.level = 0.0004;
  at(0, 300, -2.1, 0, 'roppongi', 30);
  t = 0;
  while (!C.fuel.empty && t < 20) (go(0.1, { gas: true }), (t += 0.1));
  ok(C.fuel.empty && pc.open && top().v === 0, 'dry: it is back, ' + top()?.text);
  const s0 = b.s;
  t = 0;
  while (b.speed > 0.3 && t < 200) (go(0.5, { gas: true, nos: true }), (t += 0.5));
  ok(b.speed <= 0.3, `gas held, it rolls to a stop: ${(b.s - s0).toFixed()} m, ${t} s`);
  go(3, { brake: true });
  const s1 = b.s;
  go(5, { gas: true });
  ok(Math.abs(b.s - s1) < 0.2, 'no way forward: ' + (b.s - s1).toFixed(2) + ' m');
  go(5, { brake: true });
  ok(Math.abs(b.s - s1) < 0.2 && !b.rev, 'no way back: ' + (b.s - s1).toFixed(2) + ' m');
  await page('dry-empty');
  lane = false;
  // wherever it stands there must be a can, or it stands there for good
  C.near = { kind: 'bar', id: 'x', name: 'A bar' };
  ok(/can/.test(C.hud().prompt?.text), 'the can comes before a marker');
  const P = STATIONS[0],
    edge = P.side * (kerb(P) + 5);
  at(0, P.s + P.side * (P.L - 1.5), edge, 0, 'roppongi');
  go(0.3);
  ok(C.fuel.prompt(), 'on a forecourt but not under its roof');
  for (const psi of [0, Math.PI])
    for (const s of [700, 2100]) {
      at(4, s, psi ? 2.1 : -2.1, psi, 'pass', 8);
      t = 0;
      while (b.speed > 1 && t < 60) (go(0.5, { brake: true }), (t += 0.5));
      go(4, { brake: true });
      const slope = C.path.slope(s);
      ok(C.fuel.prompt(), `on the pass at ${s}, slope ${(slope * 100).toFixed(1)} %, ${psi ? 'down' : 'up'}: held by the brake at ${b.speed.toFixed(2)} m/s`);
    }
  at(0, 300, -2.1, 0, 'roppongi');
  go(0.3);
  C.action();
  t = 0;
  while (C.fuel.level < CAN.brings - 0.002 && t < 40) (go(0.5), (t += 0.5));
  go(4);
  ok(C.fuel.level > 0.19 && !pc.open, `the can after ${t} s: ${C.fuel.level.toFixed(3)}, the laptop is shut`);
  go(4, { gas: true });
  ok(b.u > 8, 'and it drives again');
}
if ('PART' === 'roof') {
  const { ROAD } = await import('./js/net.js'),
    { SHED } = await import('./js/render.js'),
    { shelter } = C.fuel;
  for (const P of list) {
    const { di } = ROAD[P.road],
      q = P.side,
      k = kerb(P);
    if (di > 5 && !D.world[di]) D.places.build(di);
    C.put(di, P.s - 30, -2.1, 0, P.road);
    for (let i = 0; i < 60000 && D.places.busy; i++) D.places.tend(1 / 60);
    const pics = [],
      wet = RAINY === 1 ? 1 : 0;
    C.body.place(P.s + 4.7 * q, q * (k + 5.6), 0);
    C.seasons.force(wet ? null : 'winter');
    S.rain = wet;
    S.wantRain = !!wet;
    for (let i = 0; i < 40; i++) C.fuel.step(1 / 60);
    for (const on of [true, false]) {
      C.fuel.shelter = on ? shelter : s => (s.uShedBox.value.w = 0);
      for (const v of shots) {
        // under the roof looking along it, and from the street looking in
        const free = v === 'in' ? [q * (k + 3), 1.5, -8 * q, q * (k + 7), 2, 6 * q] : [q * -4, 2.2, -9 * q, q * (k + 6), 2.6, 2 * q],
          r = D.shot({ d: di, road: P.road, traffic: [], rain: wet, season: wet ? null : 'winter', kmh: 0, s: P.s + 4.7 * q, lat: q * (k + 5.6), free, fov: 66 });
        await save(`${P.id.slice(5)}-${v}-${on ? 'roof' : 'open'}`, r.url);
        if (on) pics.push(SHED.uShedBox.value.toArray().map(x => x.toFixed(1)).join(' '));
      }
    }
    C.fuel.shelter = shelter;
    out.push(`${P.id}: ${pics[0]}`);
  }
}
if ('PART' === 'sound') {
  let bad = 0;
  const ok = (x, name, say = '') => ((bad += !x), out.push(`${x ? 'ok  ' : 'BAD '} ${name} ${say}`));
  const { default: Music } = await import('/js/music.js'),
    rate = 32000;
  const render = async (secs, make) => {
    const ac = new OfflineAudioContext(2, rate * secs, rate),
      band = Music.band(ac),
      tick = make(band, ac);
    for (let t = 0; t < secs; t += 1 / 40) tick?.(t + 0.01);
    return ac.startRendering();
  };
  const wav = async (name, buf) => {
    const L = buf.getChannelData(0),
      Rt = buf.getChannelData(1),
      bytes = new Uint8Array(44 + L.length * 4),
      v = new DataView(bytes.buffer),
      txt = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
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
    let peak = 0,
      sq = 0;
    for (let i = 0; i < L.length; i++) {
      v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
      v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, Rt[i])) * 32767, true);
      peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rt[i]));
      sq += L[i] * L[i] + Rt[i] * Rt[i];
    }
    const url = await new Promise(r => {
      const f = new FileReader();
      f.onload = () => r(f.result);
      f.readAsDataURL(new Blob([bytes], { type: 'audio/wav' }));
    });
    await save(name + '-wav', url);
    const rms = Math.sqrt(sq / L.length / 2);
    out.push(`${name}: ${(L.length / rate).toFixed(1)} s, peak ${peak.toFixed(3)}, loudness ${(20 * Math.log10(rms + 1e-9)).toFixed(1)} dB`);
    return { peak, rms };
  };
  const motor = (b, ac) => ((r => t => r.set({ on: true, voice: 'four', rpm: 900, redline: 7500, load: 0, rough: 0 }, t))(Music.engineRig(b))),
    // half a tank: silence, 3.7 s of petrol, silence, and once more
    rig = o => b => ((r => t => {
        const u = t % 6,
          on = u > 0.8 && u < 4.5;
        r.set({ on, full: 0.5 + (u - 0.8) / 7.5, litres: (u - 0.8) * 7.6, pan: 0.3, vol: 1, inside: 0, ...o }, t);
      })(Music.pumpRig(b))),
    ref = await wav('idle', await render(3, motor)),
    level = (buf, a, z) => {
      const d = buf.getChannelData(1).subarray(a * rate, z * rate);
      return Math.sqrt(d.reduce((n, x) => n + x * x, 0) / d.length);
    };
  for (const [n, o] of Object.entries({ pump: {}, 'pump-inside': { inside: 1 } })) {
    const buf = await render(12, rig(o)),
      x = await wav(n, buf),
      dB = v => 20 * Math.log10(v / ref.rms);
    ok(x.peak < 0.9 && dB(level(buf, 1.5, 4.3)) > -14 && dB(level(buf, 1.5, 4.3)) < 8, `${n}: beside the engine at idle`, dB(level(buf, 1.5, 4.3)).toFixed(1) + ' dB');
    ok(level(buf, 0, 0.7) < 1e-5 && level(buf, 5.7, 6.6) < 1e-3, 'silent before and after', level(buf, 5.7, 6.6).toExponential(1));
    ok(Math.abs(dB(level(buf, 7.5, 10.3)) - dB(level(buf, 1.5, 4.3))) < 1.5, 'the second time as the first', dB(level(buf, 7.5, 10.3)).toFixed(1) + ' dB');
  }
  out.push(bad ? bad + ' BAD' : 'all right');
}
if ('PART' === 'shots') for (const id in C.fuel.kept) C.fuel.kept[id].group.children.forEach(o => out.push(id + ' ' + (o.name || '') + ' tris ' + o.geometry.index.count / 3));
return out.join('\n');
