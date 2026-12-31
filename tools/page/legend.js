// PORT=8123 node tools/page.mjs tools/out/legend page/legend.js PART=sound|flow|rules|shots   (W, H from the environment)
// Follow the sound in the game.
//   sound  the engine rendered at four distances to sound files and spectra, and how loud it is against the player's own
//          engine (flat out and lifted) and the music: for f in tools/out/legend-*wav*.png; do mv $f ${f%.png}; done
//   flow   casual mode untouched; three nights, each followed to the shutter, with the cards; the race; the engine fitted
//   rules  what it waits for, rewind, the glow with the sound off, saving and loading in the middle
//   shots  stills: the glow, the tail lamps, the door, the cards
const PART_ = 'PART';

// ================================================================ sound
if (PART_ === 'sound') {
  const { default: Music } = await import('/js/music.js');
  const rate = 32000,
    SECS = 8,
    out = [];
  /** Render `make(b)` for SECS; make returns step(t) that sets things as the game would, forty times a second */
  const render = async make => {
    const ac = new OfflineAudioContext(2, rate * (SECS + 1), rate),
      b = Music.band(ac),
      step = make(b);
    for (let t = 0; t < SECS + 1; t += 1 / 40) step(t + 0.01);
    return ac.startRendering();
  };
  /** The car's revs as js/legend.js gives them when it is running from you: up through the gears, and again */
  const revs = t => {
    const k = (t / 2.3) % 1;
    return { rpm: 7000 * (0.58 + 0.42 * k), load: k > 0.94 ? 0.1 : 0.6 };
  };
  const fft = (re, im) => {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j |= bit;
      if (i < j) (([re[i], re[j]] = [re[j], re[i]]), ([im[i], im[j]] = [im[j], im[i]]));
    }
    for (let len = 2; len <= n; len <<= 1) {
      const a = (-2 * Math.PI) / len;
      for (let i = 0; i < n; i += len)
        for (let k = 0; k < len / 2; k++) {
          const c = Math.cos(a * k),
            s = Math.sin(a * k),
            p = i + k,
            q = p + len / 2,
            x = re[q] * c - im[q] * s,
            y = re[q] * s + im[q] * c;
          re[q] = re[p] - x;
          im[q] = im[p] - y;
          re[p] += x;
          im[p] += y;
        }
    }
  };
  const N = 4096;
  /** Power by bin, both ears together, over the whole file */
  const spectrum = buf => {
    const L = buf.getChannelData(0),
      R = buf.getChannelData(1),
      sum = new Float64Array(N / 2),
      frames = [];
    for (let at = rate / 2; at + N <= L.length; at += N / 2) {
      const f = new Float64Array(N / 2);
      for (const d of [L, R]) {
        const re = new Float64Array(N),
          im = new Float64Array(N);
        for (let i = 0; i < N; i++) re[i] = d[at + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
        fft(re, im);
        for (let i = 0; i < N / 2; i++) f[i] += (re[i] * re[i] + im[i] * im[i]) / 2;
      }
      frames.push(f);
      for (let i = 0; i < N / 2; i++) sum[i] += f[i];
    }
    return { sum: sum.map(v => v / frames.length), frames };
  };
  const hz = i => (i * rate) / N,
    band = (s, lo, hi) => s.sum.reduce((a, v, i) => (hz(i) >= lo && hz(i) < hi ? a + v : a), 0),
    db = p => +(10 * Math.log10(p / (N * N * 0.375) + 1e-12)).toFixed(1); // as an RMS level
  const measure = buf => {
    const s = spectrum(buf),
      all = band(s, 0, rate),
      ears = [0, 1].map(c => Math.sqrt(buf.getChannelData(c).reduce((a, v) => a + v * v, 0) / buf.length));
    let peak = 0;
    for (let c = 0; c < 2; c++) for (const v of buf.getChannelData(c)) peak = Math.max(peak, Math.abs(v));
    let top = 0;
    s.sum.forEach((v, i) => v > s.sum[top] && (top = i));
    return {
      s,
      all: db(all),
      mid: db(band(s, 300, 2000)),
      low: +((100 * band(s, 0, 300)) / all).toFixed(0),
      midShare: +((100 * band(s, 300, 2000)) / all).toFixed(0),
      high: +((100 * band(s, 2000, rate)) / all).toFixed(0),
      loudest: Math.round(hz(top)),
      right: +(20 * Math.log10(ears[1] / (ears[0] + 1e-9) + 1e-9)).toFixed(1),
      peak: +peak.toFixed(3),
    };
  };
  const wav = async (name, buf) => {
    const L = buf.getChannelData(0),
      R = buf.getChannelData(1),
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
    for (let i = 0; i < L.length; i++) {
      v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
      v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true);
    }
    const url = await new Promise(r => {
      const f = new FileReader();
      f.onload = () => r(f.result);
      f.readAsDataURL(new Blob([bytes], { type: 'audio/wav' }));
    });
    await save(name + '-wav', url);
  };
  /** A sheet of spectra: on the left the average, 0 to 4 kHz, on the right how it goes over eight seconds */
  const sheet = list => {
    const W = 1200,
      H = 190,
      c = Object.assign(document.createElement('canvas'), { width: W, height: H * list.length }),
      g = c.getContext('2d');
    g.fillStyle = '#0c0a16';
    g.fillRect(0, 0, W, c.height);
    g.font = '14px monospace';
    list.forEach(([name, m], row) => {
      const y0 = row * H + H - 18,
        bins = Math.floor((4000 * N) / rate);
      g.fillStyle = '#26304a';
      g.fillRect((300 / 4000) * 600, row * H + 20, (1700 / 4000) * 600, H - 38);
      g.strokeStyle = '#ffd27a';
      g.beginPath();
      for (let i = 1; i < bins; i++) {
        const v = db(m.s.sum[i]),
          x = (i / bins) * 600,
          y = y0 - Math.max(0, Math.min(1, (v + 100) / 80)) * (H - 40);
        i === 1 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.stroke();
      m.s.frames.forEach((f, t) => {
        for (let i = 0; i < bins; i += 2) {
          const k = Math.max(0, Math.min(1, (db(f[i]) + 95) / 60));
          g.fillStyle = `rgb(${(255 * k) | 0},${(200 * k * k) | 0},${(60 + 120 * k) | 0})`;
          g.fillRect(620 + (t * 560) / m.s.frames.length, y0 - (i / bins) * (H - 40), 560 / m.s.frames.length + 1, 2);
        }
      });
      g.fillStyle = '#f7ead8';
      g.fillText(`${name}: ${m.all} dB, 300-2000 Hz ${m.midShare}% (shaded), loudest ${m.loudest} Hz`, 8, row * H + 14);
      for (let k = 0; k <= 4; k++) g.fillText(k + 'k', Math.min(580, k * 150), row * H + H - 4);
    });
    return c.toDataURL('image/png');
  };
  const { falloff } = await import('/js/hearing.js'),
    at = {
      'near, 20 m, in the open': { level: falloff(20), walls: 0, pan: 0.5 },
      'one street away, 130 m, behind buildings': { level: falloff(150) * 0.88, walls: 1, pan: -0.8 },
      'far, 350 m': { level: falloff(350) * 0.88, walls: 1, pan: 0.6 },
      'in a tunnel, 60 m': { level: falloff(60), walls: 0, pan: 0, tunnel: 1 },
    };
  const its = q => async () =>
    render(b => {
      const rig = Music.legendRig(b);
      return t => rig.set({ on: true, behind: false, tunnel: 0, ...q, ...revs(t) }, t);
    });
  /** The player's own car beside it: hush as js/legend-world.js works it out from what is heard */
  const hush = level => Math.max(0, Math.min(1, (level - 0.04) * 7)),
    mine = (load, level) =>
      render(b => {
        const e = Music.engineRig(b),
          h = hush(level);
        return t => e.set({ on: true, voice: 'four', rpm: load > 0.5 ? 6200 : 3200, redline: 7500, load, turbo: 0, room: h * (0.3 + 0.45 * (1 - load)) }, t);
      });
  const tune = level =>
    render(b => {
      const tr = Music.TRACKS[0],
        S = 60 / tr.bpm / 4;
      b.duck.gain.value = 1 - 0.8 * hush(level);
      b.ix = b.ixTo = 0.7;
      for (let i = 0; i * S < SECS; i++) Music.step(b, tr, 128 + i, 0.05 + i * S);
      return () => {};
    });
  const rows = [],
    shots = [];
  let i = 0;
  for (const [name, q] of Object.entries(at)) {
    const buf = await its(q)(),
      m = measure(buf),
      lift = measure(await mine(0.02, q.level)),
      flat = measure(await mine(1, q.level)),
      music = measure(await tune(q.level));
    await wav(['near', 'street', 'far', 'tunnel'][i++], buf);
    shots.push([name, m]);
    const plus = v => (v > 0 ? '+' : '') + v.toFixed(1);
    rows.push(
      `${name} (level ${q.level.toFixed(2)}): ${m.all} dB, peak ${m.peak}, right ear ${m.right} dB; below 300 Hz ${m.low}%, 300-2000 ${m.midShare}%, above ${m.high}%, loudest ${m.loudest} Hz\n` +
        `    in 300-2000 Hz against your engine lifted ${plus(m.mid - lift.mid)} dB, flat out ${plus(m.mid - flat.mid)} dB, against the music ${plus(m.mid - music.mid)} dB`,
    );
  }
  // your own car steps back when you lift with it in earshot
  const plain = measure(await mine(0.02, 0)),
    held = measure(await mine(0.02, 0.5)),
    gas = measure(await mine(1, 0)),
    gasHeld = measure(await mine(1, 0.5));
  // one of your own cars with his engine, and the six it could be taken for
  const own = async voice =>
    measure(
      await render(b => {
        const e = Music.engineRig(b);
        return t => e.set({ on: true, voice, rpm: 6500, redline: 8500, load: 1, turbo: 0 }, t);
      }),
    );
  const six = await own('six'),
    tonari = await own('tonari');
  shots.push(['your car, the stock six', six], ['your car with his engine', tonari]);
  await save('spectra', sheet(shots));
  return [
    ...rows,
    `your engine with it in earshot: lifted ${(held.all - plain.all).toFixed(1)} dB, flat out ${(gasHeld.all - gas.all).toFixed(1)} dB`,
    `stock six: loudest ${six.loudest} Hz, ${six.midShare}% in 300-2000; his: loudest ${tonari.loudest} Hz, ${tonari.midShare}%`,
  ].join('\n');
}

// ================================================================ the game
const wait = ms => new Promise(r => setTimeout(r, ms)),
  L = await import('./js/legend.js'),
  N = await import('./js/net.js'),
  K = await import('./js/career.js'),
  { router } = await import('./tools/router.js'),
  bad = [],
  out = [],
  ok = (c, what) => c || bad.push(what),
  $ = id => document.getElementById(id);
const STREETS = ['hakusan', 'hibiya', 'chuo', 'showa', 'kuramae', 'yasukuni', 'harumi', 'sotobori'];
const casualWorld = () => D.scene.children.length;
const before = casualWorld();
await D.startCampaign();
for (let i = 0; i < 300 && !D.world[3]; i++) await wait(100);
let seed = +'SEED' || 7;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
C.E.fade = f => f();
if (!C.career.car) C.career.pickStarter('tsubame');
D.menu().close();
C.workshop.leave();
S.run = true;
const st = () => C.career.state,
  G = C.legend,
  b = C.body,
  won = { medal: 'gold', best: 60 };
Object.assign(st().done, { hello: won, clock1: won, tofu1: won });
C.police.on = false;
C.fit();
/** Stand the player on a street without the game counting it as being moved */
const stand = (road, s, lat = -2.1, psi = 0) => {
  if (S.di !== 3) C.put(3, s, lat, 0, road);
  if (C.road !== road) D.setRoad(road);
  b.place(s, lat, 0, psi);
  C.sync(0);
  D.rig.snap = true;
};
/** Some metres behind the car, on whatever street it is on, looking the way it goes */
const behind = back => {
  const q = L.car(G.S),
    n = N.nearest(q.x - Math.sin(q.h) * back, q.z + Math.cos(q.h) * back),
    R = N.ROAD[n.road];
  if (!STREETS.includes(n.road)) return;
  const a = R.path.at(n.s).a,
    psi = Math.cos(q.h - a) > 0 ? 0 : Math.PI;
  stand(n.road, n.s, psi ? 2.1 : -2.1, psi);
};
const roam = () => {
  C.roam();
  stand('chuo', 500);
  C.clearTraffic(150);
};
/** Say yes to the question, as a player does */
/** A barn find's card has the same place and goes first: put it away */
const clearRumour = () => {
  const r = $('rumour');
  if (!r || r.hidden) return;
  ok(!$('hearask') || $('hearask').hidden, 'the question waits for a rumour');
  C.finds.step = () => {}; // it would put it back every step
  r.hidden = true;
};
const accept = () => {
  if (G.following) return;
  step(0.3);
  if ($('hearask')?.hidden !== false) {
    ok($('rumour') && !$('rumour').hidden, 'hidden only behind a rumour');
    clearRumour();
    step(0.05);
  }
  ok($('hearask') && !$('hearask').hidden, 'asked');
  $('hearask')?.querySelector('button').click();
  ok(G.following && $('hearask').hidden, 'taken up');
};
/** What the music is turned down to while the sound is worked out every frame for a second */
const music = () => {
  const P = C.E.P,
    was = P.duck;
  let k = P.ducked ?? 1;
  P.duck = v => (k = v);
  for (let i = 0; i < 120; i++) G.sound(true);
  P.duck = was;
  was?.(k);
  return k;
};
/** A night from the start: out, noticed, followed (close behind all the way, or driven by the router), to the shutter */
const night = async (driven, snaps) => {
  let t = 0;
  while (G.S.phase !== 'out' && t < 40) (step(1), t++);
  ok(G.S.phase === 'out', 'it did not come out');
  accept();
  step(0.5);
  const far = G.heard;
  out.push(`night ${(st().legend?.n || 0) + 1}: out after ${t} s, first heard at level ${far.level.toFixed(2)}, ${far.road | 0} m by street`);
  if (snaps) await snaps('far');
  behind(22);
  step(0.5);
  if (snaps) b.place(b.s, Math.sign(b.lat) * 5.4, 0, b.psi); // beside its lane, so the pictures see it
  ok(G.S.phase === 'lead' && G.busy && !C.idle, 'it did not drive off: ' + G.S.phase);
  if (snaps) {
    step(0.4);
    behind(15);
    b.place(b.s, Math.sign(b.lat) * 5.4, 0, b.psi);
    C.clearTraffic(90);
    await snaps('lamps');
  }
  let secs = 0,
    lost = 0;
  if (driven) {
    const mine = C.read,
      auto = router(D, C, S, N); // takes over C.read
    let next = 0,
      stood = 0; // seconds: a new trip makes the driver forget that it is stuck
    while (secs < 600 && G.S.phase !== 'in') {
      stood = Math.abs(b.u) < 0.5 ? stood + 0.5 : 0;
      if (stood > 15) {
        C.recover(); // nose to nose with somebody: R, as a player would
        stood = 0;
        next = secs;
      }
      if (secs >= next && stood < 4) {
        const q = G.S.phase === 'off' ? null : L.car(G.S),
          n = q && N.nearest(q.x, q.z);
        // the shutter's own stretch once it is home: stop short of it
        if (G.S.phase === 'home') auto.trip({ road: L.HOME.road, s: L.HOME.s });
        else if (n && N.ROAD[n.road].di === 3) auto.trip({ road: n.road, s: n.s });
        next = secs + 2;
      }
      step(0.5, {}, () => {
        if (G.S.phase === 'home' && C.road === L.HOME.road && Math.abs(b.s - L.HOME.s) < 25) {
          const i = C.inp;
          i.gas = 0;
          i.brake = b.u > 0.5 ? 1 : 0;
        } else auto.tick();
      });
      if (G.S.phase === 'out') lost++;
      secs += 0.5;
    }
    C.read = mine;
  } else {
    // dropped back: it stands and says so, and the bar stands with it instead of filling up
    behind(200);
    step(3);
    const line = $('hearline'),
      bar = line.querySelector('i').style.width;
    step(20);
    ok(G.S.phase === 'lead' && G.S.v < 1 && /waiting for you/.test(line.textContent), 'waits, and says so: ' + line.textContent);
    ok(line.querySelector('i').style.width === bar && parseFloat(bar) < 60, 'the bar stands: ' + bar + ' ' + line.querySelector('i').style.width);
    if (snaps) await snaps('waits');
    while (secs < 500 && G.S.phase === 'lead') {
      behind(35);
      step(0.5);
      secs += 0.5;
      if (snaps && secs === 20) await snaps('chase');
    }
    ok(G.S.phase === 'home' || G.S.phase === 'in', 'did not come home: ' + G.S.phase);
    stand(L.HOME.road, L.HOME.s + 14, -2.1, Math.PI);
    C.clearTraffic(60);
    step(4);
  }
  return { secs, lost };
};

if (PART_ === 'flow') {
  ok(casualWorld() >= before, 'scene');
  // somebody who is not interested: asked once, and nothing else of the game changes
  roam();
  for (let t = 0; t < 40 && G.S.phase !== 'out'; t++) step(1);
  step(0.5);
  clearRumour();
  step(0.05);
  ok(!$('hearask').hidden && /race it for its engine/.test($('hearask').textContent), 'says what it is for');
  ok(G.heard && music() === 1, 'the music stays as it was');
  behind(22);
  step(1);
  ok(G.S.phase === 'out' && C.idle, 'does not run from somebody who did not ask');
  for (let i = 0; i < 32; i++) (clearRumour(), step(0.5));
  ok(G.S.phase === 'off' && $('hearask').hidden && !G.following, 'goes home when it is not wanted');
  st().stats.km += L.IGNORED - 1;
  roam();
  step(30);
  ok(G.S.phase === 'off', 'does not keep asking');
  // called out again from the Rumours page
  D.menu().open('rumours');
  const row = document.querySelector('.cm [data-k="go-tonari"]');
  ok(row && /0 of 3 nights/.test(row.closest('article').textContent), 'its row under Rumours');
  row?.click();
  D.menu().close();
  C.workshop.leave();
  roam();
  step(20);
  ok(G.S.phase === 'out' && G.following && (!$('hearask') || $('hearask').hidden), 'out again when called, without asking');
  ok(!$('hearline').hidden && /night 1 of 3/.test($('hearline').textContent), 'the line: ' + $('hearline').textContent);
  ok(music() < 0.7, 'now the music steps back: ' + music());
  $('hearline').querySelector('button').click();
  ok(G.S.phase === 'off' && !G.following && $('hearline').hidden, 'Stop ends it');
  step(0.1);
  ok(music() === 1, 'and the music is back');
  delete st().legend;
  st().stats.km += L.IGNORED + 1;
  roam();
  for (let t = 0; t < 40 && G.S.phase !== 'out'; t++) step(1);
  ok(G.S.phase === 'out', 'first night');
  ok($('hear') === null || $('hear').hidden, 'no glow before it is asked for');
  for (let n = 1; n <= 3; n++) {
    roam();
    const r = await night(n === 1, null);
    ok(G.S.phase === 'in' && st().legend?.n === n && G.card === n, `night ${n}: ${G.S.phase} ${st().legend?.n} card ${G.card}`);
    out.push(`  followed ${n === 1 ? 'by the automatic driver with keys' : 'close behind'}: ${r.secs} s${r.lost ? `, lost and found again` : ''}; card "${$('onda').querySelector('h3').textContent}"`);
    ok(!/undefined|NaN/.test($('onda').textContent) && (n < 3 ? new RegExp(`${n} of 3 nights`) : /on your map/).test($('onda').textContent), 'card text');
    ok($('hearline').hidden && !G.following, 'the line is gone at the shutter');
    ok((st().legend.asked || 0) === 1 || !$('hearask') || !$('hearask').hidden, 'the offer');
    ok(C.action() && !G.card && $('onda').hidden, 'Enter closes the card');
    ok((C.career.status('tonari').status === 'open') === (n === 3), `race after night ${n}`);
    if (n < 3) {
      roam();
      step(20);
      ok(G.S.phase === 'off', 'not out again at once');
      st().stats.km += L.AGAIN + 0.1;
    }
  }
  roam();
  step(30);
  ok(G.S.phase === 'off', 'no fourth night');
  C.put(3, 470, -2.1, 0, 'yasukuni');
  ok(C.spots.some(p => p.id === 'tonari'), 'the race is marked');
  // the race
  C.start('tonari');
  ok(C.rivals.length === 1 && C.rivals[0].r.name === 'Tetsuo Onda', 'the keeper');
  step(8, { gas: true });
  step(0.1);
  G.sound(true);
  ok(!!G.heard && G.heard.car.rpm > 1000, 'his engine is heard in the race');
  out.push(`race: rival ${C.rivals[0].o.group.visible ? 'on the road' : 'hidden'}, heard at level ${G.heard.level.toFixed(2)}, ${C.dist | 0} m`);
  for (let i = 0; i < 100 && C.mode !== 'run'; i++) step(0.25, { gas: true });
  ok(C.mode === 'run', 'the race runs: ' + C.mode);
  C.end(true);
  for (let i = 0; i < 300 && !st().done.tonari; i++) step(1 / 60);
  ok(st().legend.won === 1 && st().done.tonari, 'won');
  C.roam();
  // the garage
  D.menu().open('garage');
  const voice = document.querySelector('.cm [data-k="voice"]');
  ok(!!voice && /its own/.test(voice.textContent), 'the button in the garage');
  voice?.click();
  ok(st().legend.sing?.includes(st().current), 'fitted');
  D.menu().close();
  C.workshop.leave();
  C.fit();
  ok(C.body.spec.voice === 'tonari', 'your car sings: ' + C.body.spec.voice);
  C.career.state.legend.sing = [];
  C.fit();
  ok(C.body.spec.voice === 'four', 'and stops');
  // and back to casual: nothing of it left
  D.casual();
  ok(!$('hear') || $('hear').hidden, 'no glow in casual mode');
}

if (PART_ === 'rules') {
  const out14 = () => {
    roam();
    st().legend = { asked: 1 };
    for (let t = 0; t < 40 && G.S.phase !== 'out'; t++) step(1);
    ok(G.S.phase === 'out', 'out');
    accept();
    step(0.1);
  };
  // what it waits for
  for (const [name, on, off] of [
    ['police', () => (C.police.state = 'chase'), () => (C.police.state = 'calm')],
    ['a fare', () => Object.defineProperty(C.taxi, 'riding', { value: true, configurable: true }), () => Object.defineProperty(C.taxi, 'riding', { value: false, configurable: true })],
    ['a battle', () => (C.battle.now = { id: 'x' }), () => (C.battle.now = null)],
    ['a meet', () => (C.meet.on = true), () => (C.meet.on = false)],
    ['the expressway', () => C.put(0, 800), () => stand('chuo', 500)],
  ]) {
    out14();
    on();
    if (name === 'a battle') Object.defineProperty(C.battle, 'on', { value: true, configurable: true });
    C.legend.step(1 / 60);
    ok(G.S.phase === 'off' && !G.heard, `goes home for ${name}`);
    for (let k = 0; k < 20 * 60; k++) C.legend.step(1 / 60);
    ok(G.S.phase === 'off', `stays away during ${name}`);
    if (name === 'a battle') Object.defineProperty(C.battle, 'on', { value: false, configurable: true });
    off();
    out.push(`${name}: waits`);
  }
  // somebody else's car: the step never reaches us, so the sound itself has to stop it
  out14();
  C.jump.on || Object.defineProperty(C.jump, 'on', { value: true, configurable: true });
  G.sound(true);
  ok(G.S.phase === 'off' && !G.heard, 'quiet in a borrowed car');
  delete C.jump.on;
  // an event ends it for the night, with nothing lost
  out14();
  C.start('hello');
  step(1);
  ok(G.S.phase === 'off', 'quiet in an event');
  C.roam();
  // rewind: the chase goes back with the car
  out14();
  behind(30);
  step(3);
  const R = C.rewind,
    snap = () => JSON.stringify([G.S.phase, G.S.d.toFixed(1), G.S.held.toFixed(1), G.S.nodes.length, Math.round(b.s)]);
  let mid = null;
  step(1, { gas: true });
  mid = snap();
  const at = G.S.d;
  step(2, { gas: true });
  ok(G.S.d > at + 5, 'it moved on');
  const later = G.S.d;
  step(1.6, { rew: true });
  step(0.1);
  out.push(`rewind: car at ${at.toFixed(0)} m of its way, then ${later.toFixed(0)}, back to ${G.S.d.toFixed(0)}; ${G.S.phase}`);
  ok(G.S.d < later - 5 && G.S.phase === 'lead', 'the car went back');
  // a rewind across the moment it noticed you
  out14();
  step(2, { gas: true });
  behind(30);
  step(0.3);
  ok(G.S.phase === 'lead', 'noticed');
  step(1.2, { rew: true });
  step(0.1);
  ok(G.S.phase === 'out' || G.S.phase === 'lead', 'back over the start: ' + G.S.phase);
  step(2);
  // the glow with the sound off
  st().legend = { asked: 1, show: 1 };
  C.E.P.volume(0);
  out14();
  st().legend.show = 1;
  const seen = [];
  for (const m of [200, 90, 40]) {
    out14();
    st().legend.show = 1;
    behind(m);
    G.S.phase = 'out';
    step(0.3);
    const el = $('hear');
    seen.push([m, el && !el.hidden ? +el.style.opacity : 0, el?.style.left, el?.style.top]);
  }
  out.push('glow (metres behind the car, strength, place): ' + seen.map(x => x.join(' ')).join(' | '));
  ok(seen.every(x => x[1] > 0) && seen[2][1] > seen[0][1], 'brighter the nearer');
  // the offer, for somebody who has never been asked
  $('hearline').querySelector('button').click();
  st().stats.km += L.IGNORED + 1;
  st().legend = undefined;
  delete st().legend;
  roam();
  for (let t = 0; t < 40 && G.S.phase !== 'out'; t++) step(1);
  st().legend = undefined;
  delete st().legend;
  behind(120);
  step(1);
  ok($('hearask') && !$('hearask').hidden, 'offered');
  $('hearask')?.querySelector('button').click();
  ok(st().legend?.show === 1 && st().legend.asked === 1 && $('hearask').hidden, 'taken up');
  // a save read back, and a broken one
  st().legend = { n: 2, at: 4, show: 1, asked: 1 };
  const saved = JSON.parse(JSON.stringify(C.career.toJSON()));
  ok(JSON.stringify(new K.Career(saved).state.legend) === JSON.stringify(st().legend), 'read back');
  ok(new K.Career({ ...saved, legend: 'broken' }).state.legend === undefined, 'broken');
  // leaving the campaign
  D.casual();
  ok(G.S.phase === 'off' && (!$('hear') || $('hear').hidden), 'nothing left in casual mode');
}

if (PART_ === 'shots') {
  const shot = async n => {
    document.body.classList.remove('inshop'); // left behind by the garage at the start: it hides the line
    $('rumour')?.click(); // tapped away, or the next frame shows it again
    S.show = false;
    D.rig.set(0);
    D.rig.snap = true;
    step(0.05);
    $('rumour')?.click(); // a barn find's card may have come up meanwhile: not the picture's subject
    D.frame(0.016, true);
    await wait(n.startsWith('card') ? 6000 : 700); // the lines come in one by one
    const el = $('hear');
    out.push(`${n}: camera ${D.rig.id}, glow ${el && !el.hidden ? el.style.left + ' ' + el.style.top + ' ' + getComputedStyle(el).opacity : 'none'}`);
    await photo(n);
  };
  S.wantRain = true;
  S.rain = 1;
  roam();
  st().legend = { asked: 1, show: 1 };
  await night(false, async n => (await shot(n)));
  await shot('card1');
  C.action();
  st().legend.n = 2;
  st().stats.km += 10;
  roam();
  st().legend.show = 1;
  await night(false, null);
  step(1);
  await shot('card3');
  C.action();
  step(2);
  stand(L.HOME.road, L.HOME.s - 9, 2.1, -0.75);
  C.clearTraffic(80);
  step(0.2);
  await shot('door');
  roam();
  delete st().legend;
  st().stats.km += 10;
  for (let t = 0; t < 40 && G.S.phase !== 'out'; t++) step(1);
  behind(120);
  step(1);
  await shot('offer');
}
return `${out.join('\n')}\n${bad.length ? 'FAILED: ' + bad.join('; ') : 'ok'}`;
