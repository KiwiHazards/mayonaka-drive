// The car stereo: three original tunes played live by a small Web Audio band.
// Melodies are "note.length" tokens, lengths in sixteenths, one string per bar.
const Music = (() => {
  const QUAL = { // rootless voicings, semitones above the root
    maj9: [4, 7, 11, 14], m9: [3, 7, 10, 14], '13': [4, 10, 14, 21], '7s9': [4, 10, 15, 19],
    m7b5: [3, 6, 10, 12], '7b9': [4, 10, 13, 19]
  };
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const chord = s => { const m = /^([A-G][#b]?):(.+)$/.exec(s); return { root: midi(m[1] + '1') % 12, q: m[2], iv: QUAL[m[2]] }; };
  const bars = s => s.split('|').map(b => { const c = b.trim().split(' ').map(chord); return c.length > 1 ? c : [c[0], c[0]]; });
  const mel = a => a.map(b => { let p = 0; return b.split(' ').map(t => { const [n, l] = t.split('.'); const e = n === '-' ? null : { s: p, m: midi(n), l: +l }; p += +l; return e; }).filter(Boolean); });

  const TRACKS = [
    { title: 'Last Exit, Roppongi', jp: '六本木ラストイグジット', freq: '80.0', bpm: 103, swing: .08, lead: 'sax', feel: 'funk', pent: [9, 0, 2, 4, 7],
      form: 'iAABsA',
      A: bars('F:maj9|E:7s9|A:m9|G:m9 C:13|F:maj9|E:7s9|A:m9|G:m9 C:13'),
      B: bars('D:m9|G:13|C:maj9|A:m9|D:m9|G:13|B:m7b5|E:7s9'),
      mA: mel(['-.2 A4.2 C5.2 E5.4 D5.2 C5.4', 'B4.6 G#4.2 B4.2 D5.6', 'C5.3 B4.3 A4.2 E4.8', '-.4 F4.2 A4.2 Bb4.3 A4.3 G4.2',
        '-.2 A4.2 C5.2 E5.4 G5.2 E5.4', 'G#5.6 E5.2 D5.4 B4.4', 'C5.6 D5.2 E5.8', '-.4 D5.2 C5.2 Bb4.2 A4.2 G4.4']),
      mB: mel(['F5.6 E5.2 D5.4 A4.4', 'E5.6 D5.2 B4.8', 'G4.2 B4.2 D5.4 E5.8', '-.4 E5.2 D5.2 C5.4 B4.4',
        'F5.6 G5.2 A5.8', 'G5.3 F5.3 E5.2 D5.8', '-.2 A4.2 B4.2 D5.2 F5.8', 'E5.4 D5.4 G#4.8']) },
    { title: 'Bayshore Blue', jp: '湾岸ブルー', freq: '81.3', bpm: 74, swing: .3, lead: 'horn', feel: 'ballad', pent: [3, 5, 7, 10, 0],
      form: 'iABsAB',
      A: bars('Eb:maj9|Ab:13|G:m9|C:7b9|F:m9|Bb:13|Eb:maj9|F:m9 Bb:13'),
      B: bars('Ab:maj9|A:m7b5 D:7b9|G:m9|C:m9|F:m9|Bb:13|Eb:maj9|Eb:maj9'),
      mA: mel(['-.4 G4.4 Bb4.4 D5.4', 'C5.10 Bb4.2 F4.4', '-.4 F4.4 A4.4 Bb4.4', 'E5.6 Db5.6 Bb4.4', 'C5.8 Ab4.4 G4.4', 'G4.10 F4.2 D4.4', 'F4.4 G4.12', '-.16']),
      mB: mel(['-.4 C5.4 Eb5.4 G5.4', 'Eb5.8 D5.4 C5.4', 'Bb4.10 A4.2 F4.4', '-.4 D5.4 Eb5.4 D5.4', 'C5.10 Bb4.2 Ab4.4', 'G4.6 Ab4.2 D5.8', 'Bb4.16', '-.16']) },
    { title: 'Kissaten Bossa', jp: '喫茶店ボサ', freq: '84.7', bpm: 122, swing: 0, lead: 'vibes', feel: 'bossa', pent: [2, 5, 7, 9, 0],
      form: 'iAABsB',
      A: bars('Bb:maj9|A:7s9|D:m9|G:13|Bb:maj9|C:13|F:maj9|F:maj9'),
      B: bars('G:m9|C:13|A:m9|D:m9|G:m9|A:7s9|D:m9|D:m9'),
      mA: mel(['D5.3 C5.3 A4.4 F4.6', '-.2 G4.2 C#5.3 E5.9', 'F5.3 E5.3 C5.4 A4.6', '-.4 B4.3 D5.3 E5.6', 'F5.3 D5.3 C5.4 A4.6', '-.2 G4.2 Bb4.3 D5.9', 'C5.6 A4.4 G4.6', '-.8 C5.2 D5.2 F5.4']),
      mB: mel(['A5.6 G5.4 F5.6', 'E5.6 D5.4 Bb4.6', 'C5.3 D5.3 E5.10', '-.4 F5.4 E5.4 C5.4', 'D5.6 F5.4 A5.6', 'G5.6 E5.4 C#5.6', 'D5.16', '-.16']) }
  ];

  // Step patterns: x = hit, o = soft hit
  const DRUM = {
    funk: { k: 'x..o..x...x.....', s: '....x..o.o..x...', h: 'x.oxx.oxx.oxx.ox' },
    ballad: { k: 'x.........o.....', s: '........x.......', h: 'x...x.o.x...x.o.' },
    bossa: { k: 'x.....xxx.....xx', s: 'x..x..x...x..x..', h: 'xoxoxoxoxoxoxoxo' }
  };
  const BASS = { // step, chord degree, length
    funk: [[0, 'r', 3], [3, 'r', 1], [6, 'o', 1], [7, 'r', 1], [8, 'r', 2], [10, '5', 2], [12, '7', 1], [14, 'a', 2]],
    ballad: [[0, 'r', 7], [7, '5', 1], [8, 'r', 5], [14, 'a', 2]],
    bossa: [[0, 'r', 5], [6, '5', 2], [8, '5', 5], [14, 'r', 2]]
  };
  const COMP = { funk: [[0, 3], [6, 2], [11, 4]], ballad: [[0, 14], [10, 5]], bossa: [[0, 2], [4, 2], [7, 3], [12, 3]] };

  function band(ac) {
    const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const F = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
    const P = (p, to) => { const n = ac.createStereoPanner(); n.pan.value = p; n.connect(to); return n; };
    const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

    const master = G(.8), an = ac.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .75;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = .012; comp.release.value = .22;
    const limit = ac.createDynamicsCompressor(); limit.threshold.value = -3; limit.ratio.value = 20; limit.attack.value = .002; limit.release.value = .1;
    master.connect(limit); limit.connect(ac.destination);
    const speaker = F('lowpass', 15000, .3, master); comp.connect(speaker); comp.connect(an);
    const music = G(.9, comp);
    // Reverb: a decaying noise tail, darkened as it fades
    const ir = ac.createBuffer(2, ac.sampleRate * 2.4, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; lp += (Math.random() * 2 - 1 - lp) * (.75 - .6 * t); d[i] = lp * (1 - t) ** 3; } }
    const conv = ac.createConvolver(); conv.buffer = ir; const wet = G(.5, comp); conv.connect(wet);
    const send = v => G(v, conv);
    // Chorus for keys and guitar
    const chorusIn = G(1);
    [[-.7, .013, .7], [.7, .019, .93]].forEach(([pan, d, r]) => {
      const dl = ac.createDelay(.1); dl.delayTime.value = d; const l = ac.createOscillator(); l.frequency.value = r; l.connect(G(.0022, dl.delayTime)); l.start();
      chorusIn.connect(dl); dl.connect(P(pan, G(.5, music)));
    });
    const bus = (v, rev, pan = 0, chorus) => { const g = G(v); g.connect(P(pan, music)); if (rev) g.connect(send(rev)); if (chorus) g.connect(chorusIn); return g; };
    const B = { keys: bus(.27, .2, -.12, 1), gtr: bus(.85, .16, .42, 1), pad: bus(.13, .3, 0, 1), bass: bus(.5, 0), drum: bus(1.45, .05), hat: bus(1, .04, .22), lead: bus(.8, .3, .05) };
    const echo = ac.createDelay(1), fb = G(.3, echo); echo.delayTime.value = .32; echo.connect(fb); echo.connect(G(.25, P(-.4, music))); B.lead.connect(echo);

    const osc = (type, f, t, end, to, det = 0) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); o.start(t); o.stop(end); return o; };
    const hit = (t, len, type, f, q, v, to) => { const s = ac.createBufferSource(); s.buffer = noise; const g = G(0, to), b = F(type, f, q, g); s.connect(b); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.start(t, Math.random()); s.stop(t + len + .02); };

    // Karplus-Strong plucks, rendered once per pitch
    const cache = {};
    const pluck = m => cache[m] ||= (() => {
      const sr = ac.sampleRate, n = Math.round(sr / hz(m)), len = sr * 1.4 | 0, b = ac.createBuffer(1, len, sr), d = b.getChannelData(0); let lp = 0;
      for (let i = 0; i < n; i++) { lp += (Math.random() * 2 - 1 - lp) * .6; d[i] = lp; }
      for (let i = n; i < len; i++) d[i] = .996 * (.5 * d[i - n] + .5 * d[i - n + (i > n ? -1 : 0)]);
      return b;
    })();

    const I = {
      keys(t, m, len, v) { // FM electric piano
        const f = hz(m), end = t + len + .5, a = G(0, B.keys);
        a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .004); a.gain.setTargetAtTime(v * .35, t + .01, .5); a.gain.setTargetAtTime(0, t + len, .09);
        const c = osc('sine', f, t, end, a), mg = G(0, c.frequency);
        mg.gain.setValueAtTime(f * (1 + v * 2.4), t); mg.gain.setTargetAtTime(f * .22, t, .28); osc('sine', f, t, end, mg, 3);
        const tg = G(0, a); tg.gain.setValueAtTime(.16 * v, t); tg.gain.exponentialRampToValueAtTime(.0004, t + .22); osc('sine', Math.min(f * 14, 9000), t, t + .24, tg);
      },
      gtr(t, m, len, v) {
        const s = ac.createBufferSource(); s.buffer = pluck(m); const g = G(0, B.gtr), hp = F('highpass', 260, .5, g); s.connect(hp);
        g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t + len, .025); s.start(t); s.stop(t + len + .2);
      },
      bass(t, m, len, v) {
        const f = hz(m), end = t + len + .15, a = G(0, B.bass), lp = F('lowpass', 300, 3, a);
        lp.frequency.setValueAtTime(1500 * v + 250, t); lp.frequency.setTargetAtTime(330, t, .07);
        a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .006); a.gain.setTargetAtTime(v * .6, t + .02, .25); a.gain.setTargetAtTime(0, t + len, .025);
        osc('sawtooth', f, t, end, G(.38, lp)); osc('triangle', f, t, end, G(.85, a));
      },
      pad(t, m, len, v) {
        const f = hz(m), end = t + len + 1.4, a = G(0), lp = F('lowpass', 1700, .4, B.pad); a.connect(lp);
        a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .5); a.gain.setTargetAtTime(0, t + len, .32);
        [-9, 7].forEach(d => osc('sawtooth', f, t, end, a, d));
      },
      sax(t, m, len, v) {
        const f = hz(m), end = t + len + .2, a = G(0, B.lead), lp = F('lowpass', 900, 1.1, a), bp = F('peaking', 1150, 1.2, lp); bp.gain.value = 7;
        lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(1500 + 1700 * v, t + .07); lp.frequency.setTargetAtTime(1500, t + .1, .3);
        a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * .62, t + .035); a.gain.setTargetAtTime(v * .46, t + .06, .2); a.gain.setTargetAtTime(0, t + len, .04);
        const o = [osc('sawtooth', f, t, end, G(.5, bp)), osc('square', f, t, end, G(.22, bp), 5)];
        const vib = G(0), l = osc('sine', 5.3, t, end, vib); vib.gain.setValueAtTime(0, t); vib.gain.linearRampToValueAtTime(0, t + .18); vib.gain.linearRampToValueAtTime(17, t + .5);
        o.forEach(x => { vib.connect(x.detune); x.detune.setValueAtTime(-65, t); x.detune.linearRampToValueAtTime(0, t + .06); });
        hit(t, .09, 'bandpass', 2600, 1, .05 * v, B.lead);
      },
      horn(t, m, len, v) { // soft flugelhorn
        const f = hz(m), end = t + len + .3, a = G(0, B.lead), lp = F('lowpass', 700, .7, a);
        lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1500, t + .12); lp.frequency.setTargetAtTime(950, t + .15, .4);
        a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * .85, t + .07); a.gain.setTargetAtTime(v * .65, t + .1, .3); a.gain.setTargetAtTime(0, t + len, .08);
        const o = [osc('sawtooth', f, t, end, G(.42, lp)), osc('triangle', f, t, end, G(.6, lp))];
        const vib = G(0), l = osc('sine', 4.7, t, end, vib); vib.gain.setValueAtTime(0, t + .3); vib.gain.linearRampToValueAtTime(13, t + .9);
        o.forEach(x => vib.connect(x.detune)); hit(t, .16, 'bandpass', 1800, .8, .035 * v, B.lead);
      },
      vibes(t, m, len, v) {
        const f = hz(m), end = t + 1.9, a = G(0, B.lead); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * .85, t + .003); a.gain.setTargetAtTime(0, t + .02, .42);
        const tr = G(1, a), l = osc('sine', 5.6, t, end, G(.28, tr.gain)); osc('sine', f, t, end, tr);
        const h = G(0, a); h.gain.setValueAtTime(.32, t); h.gain.exponentialRampToValueAtTime(.001, t + .35); osc('sine', f * 4, t, t + .4, h);
      },
      kick(t, v) { const a = G(0, B.drum), o = osc('sine', 125, t, t + .3, a); o.frequency.setValueAtTime(125, t); o.frequency.exponentialRampToValueAtTime(47, t + .09); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + .26); hit(t, .012, 'highpass', 2000, .5, v * .22, B.drum); },
      snare(t, v) { hit(t, .17, 'bandpass', 2300, .55, v * .85, B.drum); hit(t, .1, 'highpass', 5200, .5, v * .3, B.drum); const a = G(0, B.drum); a.gain.setValueAtTime(v * .42, t); a.gain.exponentialRampToValueAtTime(.001, t + .1); const o = osc('triangle', 215, t, t + .12, a); o.frequency.exponentialRampToValueAtTime(165, t + .08); const s = send(.12); hit(t, .16, 'bandpass', 2300, .6, v, s); },
      rim(t, v) { const a = G(0, B.drum); a.gain.setValueAtTime(v * .5, t); a.gain.exponentialRampToValueAtTime(.001, t + .045); osc('triangle', 1650, t, t + .05, a); osc('square', 830, t, t + .05, G(.25, a)); },
      brush(t, v) { hit(t, .3, 'bandpass', 3600, .5, v * .34, B.drum); },
      hat(t, v, open) { hit(t, open ? .26 : .045, 'highpass', 8200, .7, v, B.hat); },
      ride(t, v) { hit(t, .5, 'bandpass', 8800, 2.2, v * .8, B.hat); const a = G(0, B.hat); a.gain.setValueAtTime(v * .1, t); a.gain.exponentialRampToValueAtTime(.0005, t + .5); osc('square', 3170, t, t + .5, a); osc('square', 4710, t, t + .5, a); }
    };
    return { ac, I, B, G, F, hit, noise, master, music, speaker, wet, an, echo };
  }

  const pcIn = (pc, lo) => lo + ((pc - lo) % 12 + 12) % 12;
  const voice = (c, lo) => [...new Set(c.iv.map(i => pcIn(c.root + i, lo)))].sort((a, b) => a - b);

  // Improvised chorus: walk the pentatonic, land on chord tones on strong beats
  let walk = 72;
  function solo(tr, c, bar) {
    const R = [[0, 2, 3, 6, 8, 11, 12], [2, 4, 6, 7, 10], [0, 3, 6, 8, 10, 12, 14], [4, 6, 8, 11]][(bar * 3 + (Math.random() * 2 | 0)) % 4], out = [];
    R.forEach((s, i) => {
      const ch = c[s < 8 ? 0 : 1], strong = s % 8 === 0, set = strong ? ch.iv.map(x => (ch.root + x) % 12) : tr.pent;
      const dir = walk > 81 ? -1 : walk < 67 ? 1 : Math.random() < .5 ? -1 : 1; let n = walk + dir;
      while (!set.includes(((n % 12) + 12) % 12)) n += dir;
      walk = n; out.push({ s, m: n, l: Math.min((R[i + 1] ?? 16) - s, 5) });
    });
    return out;
  }

  // One sixteenth-note step of a tune, scheduled at time t
  function step(b, tr, n, t) {
    const I = b.I, S = 60 / tr.bpm / 4, s = n % 16, bar = n / 16 | 0, bi = bar % 8, f = tr.form;
    const at = bar < 8 ? 0 : 1 + ((bar / 8 | 0) - 1) % (f.length - 1), sec = f[at], cs = sec === 'B' ? tr.B : tr.A, c = cs[bi][s < 8 ? 0 : 1], next = s < 8 ? cs[bi][1] : cs[(bi + 1) % 8][0];
    if (s % 2) t += tr.swing * S; const hum = () => .92 + Math.random() * .16, feel = tr.feel, intro = sec === 'i' && bi < 4, d = DRUM[feel], lvl = { x: 1, o: .42 };
    const k = lvl[d.k[s]], sn = lvl[d.s[s]], h = lvl[d.h[s]], fill = bi === 7 && s >= 12 && feel !== 'ballad';
    if (!intro || feel === 'bossa') {
      if (k) I.kick(t, k * (feel === 'funk' ? .95 : .55) * hum());
      if (sn && !fill) feel === 'funk' ? I.snare(t, sn * .75 * hum()) : feel === 'ballad' ? I.brush(t, .8) : I.rim(t, .7 * hum());
      if (fill) feel === 'funk' ? I.snare(t, .35 + (s - 12) * .13) : I.rim(t, .6);
    }
    if (feel === 'ballad') { if (h) I.ride(t, h * .5 * hum()); if (s === 4 || s === 12) I.hat(t, .3); if (s % 4 === 0 && !intro) I.brush(t, .22); }
    else if (h && !(intro && bi < 2)) I.hat(t, h * (feel === 'funk' ? .75 : .42) * hum(), feel === 'funk' && s === 14 && bi % 2 === 1);
    if (!intro || bi > 1) for (const [bs, deg, l] of BASS[feel]) if (bs === s) {
      const lo = 28, r = pcIn(c.root, lo), nx = pcIn(next.root, lo), fifth = c.q === 'm7b5' ? 6 : 7;
      I.bass(t, deg === 'r' ? r : deg === 'o' ? r + 12 : deg === '5' ? r + fifth : deg === '7' ? r + (c.q === 'maj9' ? 11 : 10) : nx + (Math.random() < .5 ? 1 : -1), l * S * .92, (deg === 'r' ? .85 : .72) * hum());
    }
    const split = cs[bi][0] !== cs[bi][1];
    for (const [cs0, l] of COMP[feel]) if (cs0 === s || (split && feel === 'ballad' && s === 8 && cs0 === 10)) voice(c, sec === 'B' ? 57 : 55).forEach((m, i) => I.keys(t + i * (feel === 'ballad' ? .016 : .004), m, l * S, (.3 + (s ? 0 : .05)) * hum()));
    if (s === 0 || (split && s === 8)) if (sec !== 'i' && feel !== 'bossa' || sec === 'B') voice(c, 62).forEach(m => I.pad(t, m, (split ? 8 : 15) * S, sec === 'B' ? .55 : .38));
    if (feel === 'funk' && !intro && 'x.xx..x..xx..x.x'[s] === 'x') { const v = voice(c, 64), mute = s % 4 !== 2; v.slice(1).forEach((m, i) => I.gtr(t + i * .006, m, mute ? .035 : .14, (mute ? .34 : .5) * hum())); }
    if (feel === 'bossa' && [0, 3, 6, 10, 13].includes(s)) voice(c, 52).forEach((m, i) => I.gtr(t + i * .009, m, 2.4 * S, .5 * hum()));
    if (feel === 'ballad' && sec === 'B' && s % 4 === 2) { const v = voice(c, 67); I.gtr(t, v[(n / 4 | 0) % v.length], .7, .32); }
    const line = sec === 'A' ? tr.mA[bi] : sec === 'B' ? tr.mB[bi] : null;
    if (line) for (const e of line) if (e.s === s) I[tr.lead](t, e.m, e.l * S * .93, .72 * hum());
    if (sec === 's') { if (s === 0) tr._solo = bi % 4 === 3 ? [] : solo(tr, cs[bi], bar); for (const e of tr._solo || []) if (e.s === s) I[tr.lead](t, e.m, e.l * S * .85, .62 * hum()); }
  }

  // Player: look-ahead scheduler plus engine, road and rain noise
  const P = { on: false, track: 0, beat: 0 };
  let b, n = 0, next = 0, amb, q = [];
  function loopNoise(type, f, q0) { const s = b.ac.createBufferSource(); s.buffer = b.noise; s.loop = true; const g = b.G(0, b.master), fl = b.F(type, f, q0, g); s.connect(fl); s.start(); return { g: g.gain, f: fl.frequency }; }
  function boot() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    b = band(new AC()); P.an = b.an;
    const eg = b.G(0, b.master), lp = b.F('lowpass', 210, 1, eg), o1 = b.ac.createOscillator(), o2 = b.ac.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'triangle'; o1.connect(b.G(.5, lp)); o2.connect(lp); o1.start(); o2.start();
    amb = { eg: eg.gain, o1: o1.frequency, o2: o2.frequency, road: loopNoise('lowpass', 320, .4), rain: loopNoise('bandpass', 5200, .35), low: loopNoise('bandpass', 900, .4) };
    setInterval(tick, 30); return true;
  }
  function tick() {
    if (!b || !P.on) return;
    const now = b.ac.currentTime, tr = TRACKS[P.track], S = 60 / tr.bpm / 4, ahead = document.hidden ? 1.6 : .18;
    if (next < now - .3) next = now + .06;
    while (next < now + ahead) { step(b, tr, n, next); q.push([next, n]); n++; next += S; }
    while (q.length && q[0][0] <= now) { P.step = q[0][1]; P.at = q[0][0]; q.shift(); }
    P.beat = P.at ? Math.max(0, 1 - ((P.step % 4) * S + now - P.at) / (S * 4)) : 0;
  }
  P.start = () => { if (!b && !boot()) return; b.ac.resume(); P.on = true; next = b.ac.currentTime + .15; b.music.gain.setTargetAtTime(.9, b.ac.currentTime, .05); };
  P.stop = () => { if (!b) return; P.on = false; P.beat = 0; b.music.gain.setTargetAtTime(0, b.ac.currentTime, .08); };
  P.tune = i => { P.track = (i + TRACKS.length) % TRACKS.length; n = 0; q = []; if (!b) return; const t = b.ac.currentTime;
    b.hit(t, .34, 'bandpass', 2400, 1.4, .2, b.master); b.hit(t + .2, .25, 'bandpass', 4100, 2, .12, b.master); next = t + .55; b.echo.delayTime.value = Math.min(.9, 60 / TRACKS[P.track].bpm * .75); };
  P.volume = v => { P.vol = v; if (b) b.master.gain.setTargetAtTime(v * v, b.ac.currentTime, .04); };
  P.world = (kmh, rain, tunnel, running) => { if (!b) return; const t = b.ac.currentTime, v = Math.min(kmh / 140, 1), s = (p, x) => p.setTargetAtTime(x, t, .15), gear = kmh < 30 ? kmh / 30 : kmh < 65 ? .45 + (kmh - 30) / 64 : .5 + (kmh - 65) / 150, f = 38 + gear * 34;
    s(amb.eg, running ? .05 + v * .035 : 0); s(amb.o1, f); s(amb.o2, f * 2.01); s(amb.road.g, v * (.13 + tunnel * .16)); s(amb.road.f, 220 + v * 380 + tunnel * 300);
    s(amb.rain.g, rain * .05 * (1 - tunnel * .85)); s(amb.low.g, rain * .045 * (1 - tunnel * .7)); s(b.wet.gain, .5 + tunnel * .55); s(b.speaker.frequency, 15000 - tunnel * 7500); };
  return { TRACKS, P, band, step };
})();
