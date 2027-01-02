// The car stereo: original tunes played live by a small Web Audio band, plus engine, tyre and effect sounds.
// Melodies are "note.length" tokens, lengths in sixteenths, one string per bar.
import { TUNES } from './tunes.js';
import { CLUB } from './clubtunes.js';
import { onTime } from './bandleader.js';
import { VOICES } from './voices.js';
const Music = (() => {
  const QUAL = {
    // rootless voicings, semitones above the root
    maj9: [4, 7, 11, 14],
    m9: [3, 7, 10, 14],
    13: [4, 10, 14, 21],
    '7s9': [4, 10, 15, 19],
    m7b5: [3, 6, 10, 12],
    '7b9': [4, 10, 13, 19],
    m7: [3, 7, 10, 12],
    // plain ones, for the sunrise
    m: [3, 7, 12, 14],
    add9: [4, 7, 12, 14],
    sus: [5, 7, 10, 12],
  };
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = s => {
    const m = /^([A-G])([#b]?)(\d)$/.exec(s);
    return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1);
  };
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const chord = s => {
    const m = /^([A-G][#b]?):(.+)$/.exec(s);
    return { root: midi(m[1] + '1') % 12, q: m[2], iv: QUAL[m[2]] };
  };
  const bars = s =>
    s.split('|').map(b => {
      const c = b.trim().split(' ').map(chord);
      return c.length > 1 ? c : [c[0], c[0]];
    });
  const mel = a =>
    a.map(b => {
      let p = 0;
      return b
        .split(' ')
        .map(t => {
          const [n, l] = t.split('.');
          const e = n === '-' ? null : { s: p, m: midi(n), l: +l };
          p += +l;
          return e;
        })
        .filter(Boolean);
    });

  const TRACKS = [
    {
      title: 'Last Exit, Roppongi',
      jp: '六本木ラストイグジット',
      freq: '80.0',
      bpm: 103,
      swing: 0.08,
      lead: 'sax',
      feel: 'funk',
      pent: [9, 0, 2, 4, 7],
      form: 'iAABsA',
      A: bars('F:maj9|E:7s9|A:m9|G:m9 C:13|F:maj9|E:7s9|A:m9|G:m9 C:13'),
      B: bars('D:m9|G:13|C:maj9|A:m9|D:m9|G:13|B:m7b5|E:7s9'),
      mA: mel([
        '-.2 A4.2 C5.2 E5.4 D5.2 C5.4',
        'B4.6 G#4.2 B4.2 D5.6',
        'C5.3 B4.3 A4.2 E4.8',
        '-.4 F4.2 A4.2 Bb4.3 A4.3 G4.2',
        '-.2 A4.2 C5.2 E5.4 G5.2 E5.4',
        'G#5.6 E5.2 D5.4 B4.4',
        'C5.6 D5.2 E5.8',
        '-.4 D5.2 C5.2 Bb4.2 A4.2 G4.4',
      ]),
      mB: mel([
        'F5.6 E5.2 D5.4 A4.4',
        'E5.6 D5.2 B4.8',
        'G4.2 B4.2 D5.4 E5.8',
        '-.4 E5.2 D5.2 C5.4 B4.4',
        'F5.6 G5.2 A5.8',
        'G5.3 F5.3 E5.2 D5.8',
        '-.2 A4.2 B4.2 D5.2 F5.8',
        'E5.4 D5.4 G#4.8',
      ]),
    },
    {
      title: 'Bayshore Blue',
      jp: '湾岸ブルー',
      freq: '81.3',
      bpm: 74,
      swing: 0.3,
      lead: 'horn',
      feel: 'ballad',
      pent: [3, 5, 7, 10, 0],
      form: 'iABsAB',
      A: bars('Eb:maj9|Ab:13|G:m9|C:7b9|F:m9|Bb:13|Eb:maj9|F:m9 Bb:13'),
      B: bars('Ab:maj9|A:m7b5 D:7b9|G:m9|C:m9|F:m9|Bb:13|Eb:maj9|Eb:maj9'),
      mA: mel([
        '-.4 G4.4 Bb4.4 D5.4',
        'C5.10 Bb4.2 F4.4',
        '-.4 F4.4 A4.4 Bb4.4',
        'E5.6 Db5.6 Bb4.4',
        'C5.8 Ab4.4 G4.4',
        'G4.10 F4.2 D4.4',
        'F4.4 G4.12',
        '-.16',
      ]),
      mB: mel([
        '-.4 C5.4 Eb5.4 G5.4',
        'Eb5.8 D5.4 C5.4',
        'Bb4.10 A4.2 F4.4',
        '-.4 D5.4 Eb5.4 D5.4',
        'C5.10 Bb4.2 Ab4.4',
        'G4.6 Ab4.2 D5.8',
        'Bb4.16',
        '-.16',
      ]),
    },
    {
      title: 'Kissaten Bossa',
      jp: '喫茶店ボサ',
      freq: '84.7',
      bpm: 122,
      swing: 0,
      lead: 'vibes',
      feel: 'bossa',
      pent: [2, 5, 7, 9, 0],
      form: 'iAABsB',
      A: bars('Bb:maj9|A:7s9|D:m9|G:13|Bb:maj9|C:13|F:maj9|F:maj9'),
      B: bars('G:m9|C:13|A:m9|D:m9|G:m9|A:7s9|D:m9|D:m9'),
      mA: mel([
        'D5.3 C5.3 A4.4 F4.6',
        '-.2 G4.2 C#5.3 E5.9',
        'F5.3 E5.3 C5.4 A4.6',
        '-.4 B4.3 D5.3 E5.6',
        'F5.3 D5.3 C5.4 A4.6',
        '-.2 G4.2 Bb4.3 D5.9',
        'C5.6 A4.4 G4.6',
        '-.8 C5.2 D5.2 F5.4',
      ]),
      mB: mel([
        'A5.6 G5.4 F5.6',
        'E5.6 D5.4 Bb4.6',
        'C5.3 D5.3 E5.10',
        '-.4 F5.4 E5.4 C5.4',
        'D5.6 F5.4 A5.6',
        'G5.6 E5.4 C#5.6',
        'D5.16',
        '-.16',
      ]),
    },
    // Campaign tunes. form names 8-bar sections; S maps each name to [chords, melody]. key = major pentatonic root for tuned effects.
    {
      title: 'Tatsumi Overtake',
      jp: '辰巳オーバーテイク',
      freq: '86.9',
      bpm: 126,
      swing: 0.04,
      mode: 'race',
      level: 0.88,
      feel: 'drive',
      key: 7,
      pent: [7, 9, 11, 2, 4],
      form: ['A', 'A2', 'B', 'A3'],
      S: {
        A: [
          'C:maj9|B:m7 E:7b9|A:m9|D:13|G:maj9|C:maj9|F#:m7b5 B:7b9|E:m9',
          [
            '-.2 G5.2 E5.2 G5.3 B5.3 A5.2 G5.2',
            'F#5.4 D5.2 E5.2 F5.3 D5.3 G#4.2',
            'C5.2 E5.2 G5.2 B5.6 A5.2 E5.2',
            'F#5.3 E5.3 C5.2 B4.4 A4.4',
            '-.2 B4.2 D5.2 F#5.3 A5.3 F#5.2 D5.2',
            'E5.6 D5.2 B4.2 C5.2 D5.2 E5.2',
            'C5.2 E5.2 A5.4 F#5.2 D#5.2 C5.2 B4.2',
            'E5.10 -.6',
          ],
        ],
        A2: [
          'C:maj9|B:m7 E:7b9|A:m9|D:13|G:maj9|C:maj9|F#:m7b5 B:7b9|E:m9',
          [
            '-.2 G5.2 E5.2 G5.3 B5.3 A5.2 G5.2',
            'F#5.4 D5.2 E5.2 F5.3 D5.3 G#4.2',
            'C5.2 E5.2 G5.2 B5.6 A5.2 E5.2',
            'F#5.3 E5.3 C5.2 B4.4 A4.4',
            'D5.2 F#5.2 A5.2 B5.6 A5.4',
            'G5.3 E5.3 D5.2 E5.4 G5.4',
            'A5.3 E5.3 C5.2 D#5.3 F#5.3 A5.2',
            'G5.6 F#5.2 E5.4 -.4',
          ],
        ],
        B: [
          'A:m9|D:13|Bb:m9 Eb:13|Ab:maj9|C#:m9 F#:13|B:maj9|A:m9|D:13',
          [
            'E5.6 G5.2 B5.8',
            'A5.3 F#5.3 E5.2 B5.4 A5.4',
            'F5.2 Ab5.2 C6.4 Bb5.3 G5.3 F5.2',
            'G5.6 Eb5.2 C5.2 Eb5.2 G5.4',
            'E5.2 G#5.2 B5.4 A#5.3 G#5.3 E5.2',
            'F#5.6 D#5.2 C#5.2 D#5.2 A#5.4',
            '-.2 C5.2 E5.2 G5.2 B5.4 C6.4',
            'B5.4 A5.4 F#5.2 -.6',
          ],
        ],
        A3: [
          'C:maj9|B:m7 E:7b9|A:m9|D:13|G:maj9|C:maj9|F#:m7b5 B:7b9|E:m9',
          [
            'B5.6 G5.2 E5.2 G5.2 B5.2 D6.2',
            'D6.4 A5.4 B5.3 G#5.3 F5.2',
            'E5.3 A5.3 C6.2 B5.4 G5.4',
            'A5.6 F#5.2 E5.2 F#5.2 C6.4',
            'B5.6 A5.2 F#5.4 D5.4',
            'E5.2 G5.2 B5.2 D6.6 B5.4',
            'C6.3 A5.3 E5.2 D#5.4 F#5.4',
            'E5.12 -.4',
          ],
        ],
      },
    },
    {
      title: 'Shibaura Duel',
      jp: '芝浦の決闘',
      freq: '89.7',
      bpm: 146,
      swing: 0,
      mode: 'race',
      level: 0.87,
      feel: 'duel',
      key: 5,
      pent: [2, 5, 7, 9, 0],
      form: ['A', 'A2', 'B', 'A3'],
      S: {
        A: [
          'D:m9|Bb:maj9|G:m9|A:7b9|D:m9|Bb:maj9|E:m7b5 A:7b9|D:m9',
          [
            'A5.3 G5.3 F5.2 D5.3 E5.3 F5.2',
            'A5.3 F5.3 D5.2 C5.8',
            'Bb5.3 A5.3 G5.2 D5.3 F5.3 A5.2',
            'G5.6 E5.2 C#5.4 A4.4',
            'A5.3 G5.3 F5.2 D5.3 E5.3 F5.2',
            'A5.3 C6.3 D6.2 C6.4 A5.4',
            'Bb5.3 G5.3 E5.2 C#6.3 Bb5.3 G5.2',
            'A5.4 D5.2 -.2 D5.4 -.4',
          ],
        ],
        A2: [
          'D:m9|Bb:maj9|G:m9|A:7b9|D:m9|Bb:maj9|E:m7b5 A:7b9|D:m9',
          [
            'A5.3 G5.3 F5.2 D5.3 E5.3 F5.2',
            'A5.3 F5.3 D5.2 C5.8',
            'Bb5.3 A5.3 G5.2 D5.3 F5.3 A5.2',
            'G5.6 E5.2 C#5.4 A4.4',
            'D6.3 C6.3 A5.2 F5.3 G5.3 A5.2',
            'D6.6 C6.2 A5.4 F5.4',
            'D5.2 E5.2 G5.2 Bb5.2 C#5.2 E5.2 G5.2 Bb5.2',
            'A5.8 F5.2 E5.2 D5.2 -.2',
          ],
        ],
        B: [
          'Bb:maj9|C:13|A:m9|D:7b9|G:m9|C:13|F:maj9|A:7b9',
          [
            'D5.4 F5.4 A5.8',
            'G5.4 A5.4 Bb5.4 D6.4',
            'C6.6 B5.2 G5.8',
            'A5.4 F#5.4 Eb5.4 C5.4',
            '-.2 Bb4.2 D5.2 F5.2 A5.4 Bb5.4',
            'A5.6 G5.2 E5.4 A5.4',
            'C6.6 A5.2 E5.8',
            'E5.2 G5.2 Bb5.2 C#6.6 -.4',
          ],
        ],
        A3: [
          'D:m9|Bb:maj9|G:m9|A:7b9|D:m9|Bb:maj9|E:m7b5 A:7b9|D:m9',
          [
            'D5.1 E5.1 F5.1 G5.1 A5.4 C6.2 A5.2 E5.4',
            'F5.1 G5.1 A5.1 C6.1 D6.4 C6.2 A5.2 F5.4',
            'G5.1 A5.1 Bb5.1 C6.1 D6.4 Bb5.2 A5.2 F5.4',
            'C#6.4 Bb5.2 G5.2 E5.4 C#5.4',
            'A5.3 G5.3 F5.2 D5.3 E5.3 F5.2',
            'A5.3 F5.3 D5.2 C5.8',
            'Bb5.3 G5.3 E5.2 C#6.3 Bb5.3 G5.2',
            'D6.12 -.4',
          ],
        ],
      },
    },
    {
      title: 'Garage After Two',
      jp: '深夜二時のガレージ',
      freq: '76.5',
      bpm: 88,
      swing: 0.28,
      mode: 'menu',
      level: 1.25,
      feel: 'lounge',
      key: 9,
      pent: [9, 11, 1, 4, 6],
      form: ['A', 'B', 'A2', 'S'],
      S: {
        A: [
          'D:maj9|C#:m7 F#:7b9|B:m9|E:13|A:maj9|D:maj9|B:m9 E:13|A:maj9',
          [
            '-.4 F#5.4 A5.4 C#5.4',
            'E5.6 B4.2 A#4.4 G5.4',
            'F#5.8 D5.4 C#5.4',
            'C#5.6 B4.2 G#4.8',
            '-.2 C#5.2 E5.4 G#5.4 B5.4',
            'A5.6 F#5.2 E5.8',
            'D5.4 F#5.4 G#5.4 C#5.4',
            'B4.12 -.4',
          ],
        ],
        B: [
          'F#:m9|B:13|E:maj9|C#:m9|D:maj9|D#:m7b5 G#:7b9|C#:m9 F#:7b9|B:m9 E:13',
          [
            'A5.6 G#5.2 E5.8',
            'D#5.6 C#5.2 G#5.8',
            'F#5.4 G#5.4 B5.8',
            '-.4 G#5.4 E5.4 D#5.4',
            'F#5.10 E5.2 C#5.4',
            'C#5.4 A4.4 C5.4 A4.4',
            'B4.4 E5.4 G5.4 A#4.4',
            'D5.4 C#5.4 C#5.2 D5.2 G#4.4',
          ],
        ],
        A2: [
          'D:maj9|C#:m7 F#:7b9|B:m9|E:13|A:maj9|D:maj9|B:m9 E:13|A:maj9',
          [
            'A5.4 -.2 F#5.2 E5.8',
            'G#5.4 E5.4 E5.4 C#5.4',
            'D5.2 F#5.2 A5.4 C#6.8',
            'B5.6 G#5.2 F#5.8',
            'E5.6 C#5.2 B4.8',
            '-.4 C#5.4 D5.4 F#5.4',
            'A5.4 B5.4 G#5.4 F#5.4',
            'E5.16',
          ],
        ],
        S: ['D:maj9|C#:m7 F#:7b9|B:m9|E:13|A:maj9|D:maj9|B:m9 E:13|A:maj9', null],
      },
    },
  ];
  TRACKS.push(...TUNES, ...CLUB); // the radio stations' songs, after the six above, whose places others count on
  for (const tr of TRACKS)
    if (tr.S)
      for (const k in tr.S) {
        const [c, m] = tr.S[k];
        tr.S[k] = { c: bars(c), m: m && mel(m) };
      }

  // Step patterns: x = hit, o = soft hit
  const DRUM = {
    funk: { k: 'x..o..x...x.....', s: '....x..o.o..x...', h: 'x.oxx.oxx.oxx.ox' },
    ballad: { k: 'x.........o.....', s: '........x.......', h: 'x...x.o.x...x.o.' },
    bossa: { k: 'x.....xxx.....xx', s: 'x..x..x...x..x..', h: 'xoxoxoxoxoxoxoxo' },
  };
  const BASS = {
    // step, chord degree, length
    funk: [
      [0, 'r', 3],
      [3, 'r', 1],
      [6, 'o', 1],
      [7, 'r', 1],
      [8, 'r', 2],
      [10, '5', 2],
      [12, '7', 1],
      [14, 'a', 2],
    ],
    ballad: [
      [0, 'r', 7],
      [7, '5', 1],
      [8, 'r', 5],
      [14, 'a', 2],
    ],
    bossa: [
      [0, 'r', 5],
      [6, '5', 2],
      [8, '5', 5],
      [14, 'r', 2],
    ],
  };
  const COMP = {
    funk: [
      [0, 3],
      [6, 2],
      [11, 4],
    ],
    ballad: [
      [0, 14],
      [10, 5],
    ],
    bossa: [
      [0, 2],
      [4, 2],
      [7, 3],
      [12, 3],
    ],
  };

  /** Send a knob towards a value. Only when it is a new one: every frame another order for each of forty knobs is more than a phone's
   *  sound engine can keep up with, and then it crackles */
  const sent = new WeakMap();
  function glide(a, x, t, tau) {
    const was = sent.get(a);
    if (was !== undefined && Math.abs(was - x) <= Math.abs(x) * 0.002 + 1e-5) return;
    sent.set(a, x);
    a.setTargetAtTime(x, t, tau);
  }
  function band(ac) {
    // A note is a dozen parts that are of no use once it has rung out, but the browser goes on working them out until it happens
    // to clear its memory: without this the work grows from bar to bar until the sound crackles and breaks off. So everything
    // made inside once() belongs to one sound, and is taken off the desk when the last of its sources has ended
    let sound = null;
    const own = x => {
      if (!sound) return x;
      const mine = sound;
      mine.parts.push(x);
      if (x.stop) {
        mine.left++;
        x.onended = () => {
          if (--mine.left === 0) for (const y of mine.parts) y.disconnect();
        };
      }
      return x;
    };
    const once =
      play =>
      (...a) => {
        if (sound) return play(...a); // part of a larger one
        sound = { parts: [], left: 0 };
        try {
          return play(...a);
        } finally {
          sound = null;
        }
      };
    const G = (v, to) => {
      const g = own(ac.createGain());
      g.gain.value = v;
      if (to) g.connect(to);
      return g;
    };
    const F = (type, f, q, to) => {
      const b = own(ac.createBiquadFilter());
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      if (to) b.connect(to);
      return b;
    };
    const P = (p, to) => {
      const n = own(ac.createStereoPanner());
      n.pan.value = p;
      n.connect(to);
      return n;
    };
    const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    {
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }

    const master = G(0.8),
      an = ac.createAnalyser();
    an.fftSize = 256;
    an.smoothingTimeConstant = 0.75;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3;
    comp.attack.value = 0.012;
    comp.release.value = 0.22;
    const limit = ac.createDynamicsCompressor();
    limit.threshold.value = -3;
    limit.ratio.value = 20;
    limit.attack.value = 0.002;
    limit.release.value = 0.1;
    master.connect(limit);
    // what the limiter is too slow for is rounded off here instead of being cut off by the phone
    const round = ac.createWaveShaper(),
      curve = new Float32Array(1025);
    for (let i = 0; i < 1025; i++) {
      const x = (i / 512 - 1) * 1.5,
        a = Math.abs(x);
      curve[i] = a < 0.8 ? x : Math.sign(x) * (0.8 + 0.19 * Math.tanh((a - 0.8) / 0.19));
    }
    round.curve = curve;
    limit.connect(G(1 / 1.5, round));
    round.connect(ac.destination);
    const road = G(1, master); // everything of the car and the street
    const trim = G(1, master),
      duck = G(1, trim), // the music only, turned down for somebody in the car
      speaker = F('lowpass', 15000, 0.3, duck);
    comp.connect(speaker);
    comp.connect(an); // trim: per-tune level
    const music = G(0.9, comp);
    // Reverb: a decaying noise tail, darkened as it fades
    const ir = ac.createBuffer(2, ac.sampleRate * 2.4, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length;
        lp += (Math.random() * 2 - 1 - lp) * (0.75 - 0.6 * t);
        d[i] = lp * (1 - t) ** 3;
      }
    }
    const conv = ac.createConvolver();
    conv.buffer = ir;
    const wet = G(0.5, comp);
    conv.connect(wet);
    const send = v => G(v, conv);
    // Chorus for keys and guitar
    const chorusIn = G(1);
    [
      [-0.7, 0.013, 0.7],
      [0.7, 0.019, 0.93],
    ].forEach(([pan, d, r]) => {
      const dl = ac.createDelay(0.1);
      dl.delayTime.value = d;
      const l = ac.createOscillator();
      l.frequency.value = r;
      l.connect(G(0.0022, dl.delayTime));
      l.start();
      chorusIn.connect(dl);
      dl.connect(P(pan, G(0.5, music)));
    });
    const bus = (v, rev, pan = 0, chorus) => {
      const g = G(v);
      g.connect(P(pan, music));
      if (rev) g.connect(send(rev));
      if (chorus) g.connect(chorusIn);
      return g;
    };
    const B = {
      keys: bus(0.27, 0.2, -0.12, 1),
      gtr: bus(0.85, 0.16, 0.42, 1),
      pad: bus(0.13, 0.3, 0, 1),
      bass: bus(0.5, 0),
      drum: bus(1.45, 0.05),
      hat: bus(1, 0.04, 0.22),
      lead: bus(0.8, 0.3, 0.05),
    };
    const echo = ac.createDelay(1),
      fb = G(0.3, echo);
    echo.delayTime.value = 0.32;
    echo.connect(fb);
    echo.connect(G(0.25, P(-0.4, music)));
    B.lead.connect(echo);

    const osc = (type, f, t, end, to, det = 0) => {
      const o = own(ac.createOscillator());
      o.type = type;
      o.frequency.value = f;
      o.detune.value = det;
      o.connect(to);
      o.start(t);
      o.stop(end);
      return o;
    };
    const hit = once((t, len, type, f, q, v, to) => {
      const s = own(ac.createBufferSource());
      s.buffer = noise;
      const g = G(0, to),
        b = F(type, f, q, g);
      s.connect(b);
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.0005, t + len);
      s.start(t, Math.random());
      s.stop(t + len + 0.02);
    });

    // Karplus-Strong plucks, rendered once per pitch
    const cache = {};
    const pluck = m =>
      (cache[m] ||= (() => {
        const sr = ac.sampleRate,
          n = Math.round(sr / hz(m)),
          len = (sr * 1.4) | 0,
          b = ac.createBuffer(1, len, sr),
          d = b.getChannelData(0);
        let lp = 0;
        for (let i = 0; i < n; i++) {
          lp += (Math.random() * 2 - 1 - lp) * 0.6;
          d[i] = lp;
        }
        for (let i = n; i < len; i++) d[i] = 0.996 * (0.5 * d[i - n] + 0.5 * d[i - n + (i > n ? -1 : 0)]);
        return b;
      })());

    const snareRoom = send(0.12); // one for all of them
    const I = {
      keys(t, m, len, v) {
        // FM electric piano
        const f = hz(m),
          end = t + len + 0.5,
          a = G(0, B.keys);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v, t + 0.004);
        a.gain.setTargetAtTime(v * 0.35, t + 0.01, 0.5);
        a.gain.setTargetAtTime(0, t + len, 0.09);
        const c = osc('sine', f, t, end, a),
          mg = G(0, c.frequency);
        mg.gain.setValueAtTime(f * (1 + v * 2.4), t);
        mg.gain.setTargetAtTime(f * 0.22, t, 0.28);
        osc('sine', f, t, end, mg, 3);
        const tg = G(0, a);
        tg.gain.setValueAtTime(0.16 * v, t);
        tg.gain.exponentialRampToValueAtTime(0.0004, t + 0.22);
        osc('sine', Math.min(f * 14, 9000), t, t + 0.24, tg);
      },
      gtr(t, m, len, v) {
        const s = own(ac.createBufferSource());
        s.buffer = pluck(m);
        const g = G(0, B.gtr),
          hp = F('highpass', 260, 0.5, g);
        s.connect(hp);
        g.gain.setValueAtTime(v, t);
        g.gain.setTargetAtTime(0, t + len, 0.025);
        s.start(t);
        s.stop(t + len + 0.2);
      },
      bass(t, m, len, v) {
        const f = hz(m),
          end = t + len + 0.15,
          a = G(0, B.bass),
          lp = F('lowpass', 300, 3, a);
        lp.frequency.setValueAtTime(1500 * v + 250, t);
        lp.frequency.setTargetAtTime(330, t, 0.07);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v, t + 0.006);
        a.gain.setTargetAtTime(v * 0.6, t + 0.02, 0.25);
        a.gain.setTargetAtTime(0, t + len, 0.025);
        osc('sawtooth', f, t, end, G(0.38, lp));
        osc('triangle', f, t, end, G(0.85, a));
      },
      pad(t, m, len, v) {
        const f = hz(m),
          end = t + len + 1.4,
          a = G(0),
          lp = F('lowpass', 1700, 0.4, B.pad);
        a.connect(lp);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v, t + 0.5);
        a.gain.setTargetAtTime(0, t + len, 0.32);
        [-9, 7].forEach(d => osc('sawtooth', f, t, end, a, d));
      },
      sax(t, m, len, v) {
        const f = hz(m),
          end = t + len + 0.2,
          a = G(0, B.lead),
          lp = F('lowpass', 900, 1.1, a),
          bp = F('peaking', 1150, 1.2, lp);
        bp.gain.value = 7;
        lp.frequency.setValueAtTime(700, t);
        lp.frequency.linearRampToValueAtTime(1500 + 1700 * v, t + 0.07);
        lp.frequency.setTargetAtTime(1500, t + 0.1, 0.3);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v * 0.62, t + 0.035);
        a.gain.setTargetAtTime(v * 0.46, t + 0.06, 0.2);
        a.gain.setTargetAtTime(0, t + len, 0.04);
        const o = [osc('sawtooth', f, t, end, G(0.5, bp)), osc('square', f, t, end, G(0.22, bp), 5)];
        const vib = G(0),
          l = osc('sine', 5.3, t, end, vib);
        vib.gain.setValueAtTime(0, t);
        vib.gain.linearRampToValueAtTime(0, t + 0.18);
        vib.gain.linearRampToValueAtTime(17, t + 0.5);
        o.forEach(x => {
          vib.connect(x.detune);
          x.detune.setValueAtTime(-65, t);
          x.detune.linearRampToValueAtTime(0, t + 0.06);
        });
        hit(t, 0.09, 'bandpass', 2600, 1, 0.05 * v, B.lead);
      },
      horn(t, m, len, v) {
        // soft flugelhorn
        const f = hz(m),
          end = t + len + 0.55, // faded right out before it stops, or it ends in a click
          a = G(0, B.lead),
          lp = F('lowpass', 700, 0.7, a);
        lp.frequency.setValueAtTime(500, t);
        lp.frequency.linearRampToValueAtTime(1500, t + 0.12);
        lp.frequency.setTargetAtTime(950, t + 0.15, 0.4);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v * 0.85, t + 0.07);
        a.gain.setTargetAtTime(v * 0.65, t + 0.1, 0.3);
        a.gain.setTargetAtTime(0, t + len, 0.08);
        const o = [osc('sawtooth', f, t, end, G(0.42, lp)), osc('triangle', f, t, end, G(0.6, lp))];
        const vib = G(0),
          l = osc('sine', 4.7, t, end, vib);
        vib.gain.setValueAtTime(0, t + 0.3);
        vib.gain.linearRampToValueAtTime(13, t + 0.9);
        o.forEach(x => vib.connect(x.detune));
        hit(t, 0.16, 'bandpass', 1800, 0.8, 0.035 * v, B.lead);
      },
      vibes(t, m, len, v) {
        const f = hz(m),
          end = t + 3,
          a = G(0, B.lead);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v * 0.85, t + 0.003);
        a.gain.setTargetAtTime(0, t + 0.02, 0.42);
        const tr = G(1, a),
          l = osc('sine', 5.6, t, end, G(0.28, tr.gain));
        osc('sine', f, t, end, tr);
        const h = G(0, a);
        h.gain.setValueAtTime(0.32, t);
        h.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc('sine', f * 4, t, t + 0.4, h);
      },
      kick(t, v) {
        const a = G(0, B.drum),
          o = osc('sine', 125, t, t + 0.3, a);
        o.frequency.setValueAtTime(125, t);
        o.frequency.exponentialRampToValueAtTime(47, t + 0.09);
        a.gain.setValueAtTime(v, t);
        a.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        hit(t, 0.012, 'highpass', 2000, 0.5, v * 0.22, B.drum);
      },
      snare(t, v) {
        hit(t, 0.17, 'bandpass', 2300, 0.55, v * 0.85, B.drum);
        hit(t, 0.1, 'highpass', 5200, 0.5, v * 0.3, B.drum);
        const a = G(0, B.drum);
        a.gain.setValueAtTime(v * 0.42, t);
        a.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        const o = osc('triangle', 215, t, t + 0.12, a);
        o.frequency.exponentialRampToValueAtTime(165, t + 0.08);
        hit(t, 0.16, 'bandpass', 2300, 0.6, v, snareRoom);
      },
      rim(t, v) {
        const a = G(0, B.drum);
        a.gain.setValueAtTime(v * 0.5, t);
        a.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
        osc('triangle', 1650, t, t + 0.05, a);
        osc('square', 830, t, t + 0.05, G(0.25, a));
      },
      brush(t, v) {
        hit(t, 0.3, 'bandpass', 3600, 0.5, v * 0.34, B.drum);
      },
      hat(t, v, open) {
        hit(t, open ? 0.26 : 0.045, 'highpass', 8200, 0.7, v, B.hat);
      },
      ride(t, v) {
        hit(t, 0.5, 'bandpass', 8800, 2.2, v * 0.8, B.hat);
        const a = G(0, B.hat);
        a.gain.setValueAtTime(v * 0.1, t);
        a.gain.exponentialRampToValueAtTime(0.0005, t + 0.5);
        osc('square', 3170, t, t + 0.5, a);
        osc('square', 4710, t, t + 0.5, a);
      },
    };

    // Race layers (keys/bass/drums always; chanks, lead and extras follow intensity), and the campaign instruments
    const L = {};
    for (const k of ['base', 'comp', 'lead', 'extra']) L[k] = { g: G(1, music), r: G(1, conv) };
    const lane = (v, rev, pan, l) => {
      const g = G(v);
      g.connect(P(pan, L[l].g));
      if (rev) g.connect(G(rev, L[l].r));
      return g;
    };
    const X = {
      bass: lane(0.5, 0, 0, 'base'),
      drum: lane(0.9, 0.05, 0, 'base'),
      clav: lane(0.6, 0.12, 0.4, 'comp'),
      shk: lane(5.5, 0.05, -0.35, 'comp'),
      brass: lane(0.5, 0.22, -0.25, 'lead'),
      lead: lane(0.55, 0.22, 0.08, 'lead'),
      harm: lane(0.4, 0.26, 0.35, 'extra'),
      perc: lane(2.4, 0.1, -0.3, 'extra'),
    };
    X.lead.connect(echo);
    const env = (t, v, len, to) => {
      const a = G(0, to);
      a.gain.setValueAtTime(v, t);
      a.gain.exponentialRampToValueAtTime(0.001, t + len);
      return a;
    };
    Object.assign(I, {
      slap(t, m, len, v, pop, to) {
        const f = hz(m),
          end = t + len + 0.12,
          out = to ? H[to] : X.bass,
          a = G(0, out),
          lp = F('lowpass', 500, pop ? 5 : 3.5, a);
        lp.frequency.setValueAtTime(pop ? 4200 : 2600 * v + 300, t);
        lp.frequency.setTargetAtTime(pop ? 900 : 380, t, pop ? 0.05 : 0.06);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v, t + 0.004);
        a.gain.setTargetAtTime(v * 0.6, t + 0.02, 0.18);
        a.gain.setTargetAtTime(0, t + len, 0.02);
        osc('sawtooth', f, t, end, G(0.42, lp));
        osc('square', f * 2, t, end, G(0.1, lp));
        osc('sine', f, t, end, G(pop ? 0.3 : 0.9, a));
        hit(t, 0.022, 'bandpass', pop ? 3200 : 1700, 1.2, v * (pop ? 0.4 : 0.25), out);
      },
      upright(t, m, len, v) {
        const f = hz(m),
          end = t + len + 0.25,
          a = G(0, X.bass),
          lp = F('lowpass', 900, 0.8, a);
        lp.frequency.setValueAtTime(1100, t);
        lp.frequency.setTargetAtTime(260, t, 0.09);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v, t + 0.014);
        a.gain.setTargetAtTime(v * 0.32, t + 0.03, 0.3);
        a.gain.setTargetAtTime(0, t + len, 0.05);
        const o = osc('triangle', f, t, end, lp);
        osc('sine', f, t, end, G(0.7, a));
        o.detune.setValueAtTime(-45, t);
        o.detune.linearRampToValueAtTime(0, t + 0.05);
        hit(t, 0.03, 'bandpass', 700, 1.5, v * 0.09, X.bass);
      },
      clav(t, m, len, v) {
        const s = own(ac.createBufferSource());
        s.buffer = pluck(m);
        const g = G(0, X.clav),
          pk = F('peaking', 2100, 1, g),
          hp = F('highpass', 420, 0.8, pk);
        pk.gain.value = 8;
        s.connect(hp);
        g.gain.setValueAtTime(v, t);
        g.gain.setTargetAtTime(0, t + len, 0.012);
        s.start(t);
        s.stop(t + len + 0.1);
      },
      brass(t, ms, len, v) {
        const end = t + len + 0.2,
          a = G(0, X.brass),
          lp = F('lowpass', 800, 1.4, a);
        lp.frequency.setValueAtTime(600, t);
        lp.frequency.linearRampToValueAtTime(3600, t + 0.035);
        lp.frequency.setTargetAtTime(1500, t + 0.05, 0.12);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v * 0.5, t + 0.022);
        a.gain.setTargetAtTime(v * 0.34, t + 0.04, 0.1);
        a.gain.setTargetAtTime(0, t + len, 0.04);
        for (const m of ms)
          for (const d of [-8, 8]) {
            const o = osc('sawtooth', hz(m), t, end, lp, d);
            o.detune.setValueAtTime(d - 90, t);
            o.detune.linearRampToValueAtTime(d, t + 0.045);
          }
      },
      synth(t, m, len, v, to = X.lead) {
        const f = hz(m),
          end = t + len + 0.2,
          a = G(0, to),
          lp = F('lowpass', 2000, 2.2, a);
        lp.frequency.setValueAtTime(1200, t);
        lp.frequency.linearRampToValueAtTime(4300, t + 0.03);
        lp.frequency.setTargetAtTime(2300, t + 0.05, 0.18);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v * 0.52, t + 0.012);
        a.gain.setTargetAtTime(v * 0.38, t + 0.03, 0.15);
        a.gain.setTargetAtTime(0, t + len, 0.035);
        const o = [osc('sawtooth', f, t, end, G(0.55, lp), -5), osc('square', f, t, end, G(0.28, lp), 6)];
        const vib = G(0),
          l = osc('sine', 5.8, t, end, vib);
        vib.gain.setValueAtTime(0, t + 0.16);
        vib.gain.linearRampToValueAtTime(16, t + 0.4);
        for (const x of o) {
          vib.connect(x.detune);
          x.frequency.setValueAtTime(f * 0.955, t);
          x.frequency.exponentialRampToValueAtTime(f, t + 0.035);
        }
      },
      thump(t, v) {
        const a = env(t, v, 0.3, X.drum),
          o = osc('sine', 155, t, t + 0.32, a);
        o.frequency.setValueAtTime(155, t);
        o.frequency.exponentialRampToValueAtTime(48, t + 0.085);
        hit(t, 0.014, 'highpass', 1800, 0.5, v * 0.35, X.drum);
      },
      tom(t, f, v) {
        const a = env(t, v, 0.2, X.drum),
          o = osc('sine', f, t, t + 0.22, a);
        o.frequency.setValueAtTime(f * 1.5, t);
        o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
        hit(t, 0.03, 'bandpass', f * 9, 1, v * 0.3, X.drum);
      },
      crash(t, v) {
        hit(t, 0.95, 'highpass', 5600, 0.6, v, X.drum);
        hit(t, 0.5, 'bandpass', 3400, 1, v * 0.5, X.drum);
      },
      sweep(t, len, v) {
        const s = own(ac.createBufferSource()),
          g = G(0, X.drum),
          f = F('bandpass', 3000, 0.8, g);
        s.buffer = noise;
        s.connect(f);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(v, t + len * 0.6);
        g.gain.linearRampToValueAtTime(0, t + len);
        f.frequency.setValueAtTime(2200, t);
        f.frequency.linearRampToValueAtTime(4300, t + len);
        s.start(t, Math.random() * 0.5);
        s.stop(t + len + 0.02);
      },
      shaker(t, v) {
        hit(t, 0.05, 'bandpass', 7200, 1.6, v, X.shk);
      },
      tamb(t, v) {
        hit(t, 0.11, 'bandpass', 10500, 2.5, v, X.perc);
        hit(t + 0.012, 0.08, 'bandpass', 7800, 3, v * 0.7, X.perc);
      },
      conga(t, f, v) {
        const a = env(t, v, 0.13, X.perc),
          o = osc('sine', f, t, t + 0.15, a);
        o.frequency.setValueAtTime(f * 1.2, t);
        o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
        hit(t, 0.012, 'bandpass', 2200, 1, v * 0.5, X.perc);
      },
    });
    // House (js/clubtunes.js). Everything but the drums goes through `pump`, which the kick pushes down: that is the breathing
    const pump = G(1, music),
      room = (v, rev, pan, beat) => {
        const g = G(v);
        g.connect(P(pan, beat ? music : pump));
        if (rev) g.connect(send(rev));
        return g;
      };
    const H = {
      kick: room(1.25, 0, 0, 1),
      clap: room(1.1, 0.22, 0.04, 1),
      hat: room(0.8, 0.03, 0.18, 1),
      perc: room(1, 0.18, -0.32, 1),
      bass: room(0.62, 0, 0),
      chord: room(0.3, 0.24, -0.1),
      piano: room(0.36, 0.2, 0.06),
      pad: room(0.12, 0.3, 0),
      lead: room(0.42, 0.3, 0.1),
      acid: room(0.3, 0.1, -0.06),
      arp: room(0.26, 0.24, 0.22),
    };
    H.chord.connect(chorusIn);
    H.lead.connect(echo);
    H.acid.connect(echo);
    H.arp.connect(echo);
    // the disco loop: whole chords behind one filter, which `filt` opens and shuts
    H.loop = F('lowpass', 700, 5, room(0.3, 0.14, -0.05));
    // the long echo of the dub station, from side to side. It comes back at a little over half, darker each time, so it always dies
    H.dub = G(0.3, pump);
    const dubL = ac.createDelay(1),
      dubR = ac.createDelay(1),
      thin = F('highpass', 280, 0, F('lowpass', 1900, 0, dubL));
    H.dub.connect(thin);
    dubL.connect(G(0.6, P(-0.6, pump)));
    dubL.connect(dubR);
    dubR.connect(G(0.6, P(0.6, pump)));
    dubR.connect(G(0.56, thin));
    dubL.delayTime.value = dubR.delayTime.value = 0.39;
    Object.assign(I, {
      four(t, v) {
        const a = G(0, H.kick),
          o = osc('sine', 190, t, t + 0.36, a);
        o.frequency.setValueAtTime(190, t);
        o.frequency.exponentialRampToValueAtTime(56, t + 0.05);
        o.frequency.exponentialRampToValueAtTime(44, t + 0.3);
        a.gain.setValueAtTime(v, t);
        a.gain.setTargetAtTime(v * 0.7, t + 0.01, 0.06);
        a.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        hit(t, 0.01, 'highpass', 2600, 0.5, v * 0.3, H.kick);
        pump.gain.setTargetAtTime(1 - 0.68 * Math.min(1, v), t, 0.005);
        pump.gain.setTargetAtTime(1, t + 0.05, 0.075);
      },
      clap(t, v) {
        for (const d of [0, 0.011, 0.023]) hit(t + d, 0.022, 'bandpass', 1500, 1.1, v * 0.7, H.clap);
        hit(t + 0.03, 0.17, 'bandpass', 1750, 0.8, v, H.clap);
      },
      tick(t, v, open) {
        hit(t, open ? 0.17 : 0.035, 'highpass', open ? 7600 : 9200, 0.8, v, H.hat);
      },
      block(t, f, v) {
        const a = env(t, v, 0.07, H.perc);
        osc('triangle', f, t, t + 0.08, a);
        osc('sine', f * 1.5, t, t + 0.08, G(0.4, a));
      },
      /** The short organ that so many house basses are played on */
      low(t, m, len, v) {
        const f = hz(m),
          end = t + len + 0.1,
          a = G(0, H.bass);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v, t + 0.004);
        a.gain.setTargetAtTime(v * 0.5, t + 0.02, 0.12);
        a.gain.setTargetAtTime(0, t + len, 0.02);
        osc('sine', f, t, end, a);
        osc('sine', f * 2, t, end, G(0.42, a));
        const k = G(0.3, a);
        k.gain.setTargetAtTime(0.06, t, 0.05);
        osc('square', f * 3, t, end, G(0.3, k));
      },
      /** A chord through a filter that shuts: organ and strings in one. bright: how far it opens */
      stab(t, m, len, v, bright = 1, to = 'chord') {
        const f = hz(m),
          end = t + len + 0.25,
          a = G(0, H[to]),
          lp = F('lowpass', 600, 2.4, a);
        lp.frequency.setValueAtTime(700 + 3200 * bright, t);
        lp.frequency.setTargetAtTime(500 + 500 * bright, t + 0.01, 0.07);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v, t + 0.005);
        a.gain.setTargetAtTime(v * 0.45, t + 0.03, 0.08);
        a.gain.setTargetAtTime(0, t + len, 0.05);
        osc('sawtooth', f, t, end, G(0.5, lp), -7);
        osc('square', f, t, end, G(0.3, lp), 7);
      },
      piano(t, m, len, v) {
        const f = hz(m),
          end = t + len + 0.3,
          a = G(0, H.piano),
          lp = F('lowpass', 3000, 0.6, a);
        lp.frequency.setValueAtTime(Math.min(9000, f * 9 + 1800), t);
        lp.frequency.setTargetAtTime(f * 2.5 + 500, t + 0.01, 0.16);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v, t + 0.003);
        a.gain.setTargetAtTime(v * 0.4, t + 0.01, 0.18);
        a.gain.setTargetAtTime(0, t + len, 0.05);
        osc('triangle', f, t, end, G(0.9, lp), -3);
        osc('sawtooth', f, t, end, G(0.28, lp), 4);
        hit(t, 0.012, 'bandpass', 3000, 0.8, v * 0.14, H.piano);
      },
      organ(t, m, len, v) {
        const f = hz(m),
          end = t + len + 0.1,
          a = G(0, H.lead);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v * 0.6, t + 0.005);
        a.gain.setTargetAtTime(v * 0.42, t + 0.02, 0.1);
        a.gain.setTargetAtTime(0, t + len, 0.025);
        osc('sine', f, t, end, a);
        osc('sine', f * 2, t, end, G(0.5, a));
        osc('sine', f * 3, t, end, G(0.28, a));
        osc('sine', f * 6, t, t + 0.06, G(0.3, a));
      },
      bell(t, m, len, v) {
        const f = hz(m),
          end = t + 1.6,
          a = G(0, H.lead);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v * 0.75, t + 0.003);
        a.gain.setTargetAtTime(0, t + 0.02, 0.16 + Math.min(0.3, len * 0.4));
        const c = osc('sine', f, t, end, a),
          k = G(f * 1.6, c.frequency);
        k.gain.setTargetAtTime(f * 0.1, t, 0.12);
        osc('sine', f * 3.5, t, end, k);
        osc('triangle', f, t, end, G(0.3, a), 8);
      },
      air(t, m, len, v) {
        const f = hz(m),
          end = t + len + 1,
          a = G(0),
          lp = F('lowpass', 2300, 0.5, H.pad);
        a.connect(lp);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v, t + 0.25);
        a.gain.setTargetAtTime(0, t + len, 0.22);
        for (const d of [-11, 9]) osc('sawtooth', f, t, end, a, d);
      },
      /** The silver box. cut: where the filter stands, Hz. from: the note it slides from */
      acid(t, m, len, v, cut, loud, from) {
        const f = hz(m),
          end = t + len + 0.06,
          a = G(0, H.acid),
          lp = F('lowpass', cut, loud ? 15 : 11, a),
          o = osc('sawtooth', f, t, end, lp);
        if (from) {
          o.frequency.setValueAtTime(hz(from), t);
          o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
        }
        lp.frequency.setValueAtTime(cut * (loud ? 4.2 : 2.6), t);
        lp.frequency.setTargetAtTime(cut, t + 0.005, loud ? 0.09 : 0.05);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v * (loud ? 1 : 0.7), t + 0.004);
        a.gain.setTargetAtTime(0, t + len, 0.015);
      },
      /** Nothing but depth. from: the note it slides from */
      sub(t, m, len, v, from) {
        const f = hz(m),
          end = t + len + 0.14,
          a = G(0, H.bass);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v, t + 0.01);
        a.gain.setTargetAtTime(v * 0.75, t + 0.04, 0.2);
        a.gain.setTargetAtTime(0, t + len, 0.03);
        // the two on top are what a phone can play of it
        for (const [type, k, g] of [
          ['sine', 1, 1],
          ['sine', 2, 0.3],
          ['triangle', 3, 0.12],
        ]) {
          const o = osc(type, f * k, t, end, G(g, a));
          if (from) {
            o.frequency.setValueAtTime(hz(from) * k, t);
            o.frequency.exponentialRampToValueAtTime(f * k, t + 0.07);
          }
        }
      },
      /** Somebody singing one syllable, cut off a record. vowel: 0 ah, 1 oh, 2 eh */
      vox(t, m, len, v, vowel = m % 3) {
        const f = hz(m),
          end = t + len + 0.16,
          a = G(0, H.lead),
          throat = G(1);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v * 1.5, t + 0.018);
        a.gain.setTargetAtTime(v * 1.1, t + 0.05, 0.12);
        a.gain.setTargetAtTime(0, t + len, 0.03);
        [
          [730, 1090, 2450],
          [480, 860, 2400],
          [540, 1800, 2500],
        ][vowel].forEach((x, i) => throat.connect(F('bandpass', x, [4, 7, 9][i], G([1, 0.75, 0.4][i], a))));
        for (const d of [-6, 7]) {
          const o = osc('sawtooth', f, t, end, throat, d);
          o.detune.setValueAtTime(d - 90, t);
          o.detune.linearRampToValueAtTime(d, t + 0.05);
        }
        hit(t, 0.03, 'bandpass', 3800, 1, v * 0.12, H.lead);
      },
      /** Four saws a little apart: the one on the roof */
      saw(t, m, len, v) {
        const f = hz(m),
          end = t + len + 0.3,
          a = G(0, H.lead),
          lp = F('lowpass', 2600, 1, a);
        lp.frequency.setValueAtTime(2200, t);
        lp.frequency.linearRampToValueAtTime(6200, t + 0.03);
        lp.frequency.setTargetAtTime(3200, t + 0.05, 0.25);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v * 0.4, t + 0.01);
        a.gain.setTargetAtTime(v * 0.3, t + 0.04, 0.2);
        a.gain.setTargetAtTime(0, t + len, 0.06);
        for (const d of [-15, -5, 6, 14]) osc('sawtooth', f, t, end, lp, d);
      },
      /** A row of violins in octaves, late on every note as they are */
      strings(t, m, len, v) {
        const end = t + len + 0.4,
          a = G(0, H.lead),
          lp = F('lowpass', 3400, 0.5, a),
          vib = G(0);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v * 0.75, t + 0.07);
        a.gain.setTargetAtTime(0, t + len, 0.08);
        osc('sine', 5.6, t, end, vib);
        vib.gain.setValueAtTime(0, t);
        vib.gain.linearRampToValueAtTime(12, t + 0.35);
        for (const [x, g, d] of [
          [m, 0.5, -8],
          [m, 0.5, 8],
          [m + 12, 0.35, 3],
        ])
          vib.connect(osc('sawtooth', hz(x), t, end, G(g, lp), d).detune);
      },
      /** Two fingers in the mouth, across a whole warehouse */
      whistle(t, m, len, v) {
        const f = hz(m),
          end = t + len + 0.15,
          a = G(0, H.lead),
          o = osc('sine', f, t, end, a),
          vib = G(0, o.detune);
        o.frequency.setValueAtTime(f * 0.88, t);
        o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
        osc('sine', 6.2, t, end, vib);
        vib.gain.setValueAtTime(0, t + 0.1);
        vib.gain.linearRampToValueAtTime(22, t + 0.3);
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(v * 0.6, t + 0.02);
        a.gain.setTargetAtTime(0, t + len, 0.03);
        osc('triangle', f * 2, t, end, G(0.08, a));
        hit(t, Math.min(0.3, len), 'bandpass', Math.min(9000, f * 2), 3, v * 0.1, H.lead);
      },
      /** Tape, rain on a roof, or steam from a valve: it depends how long and how loud */
      hiss(t, len, v) {
        const s = own(ac.createBufferSource()),
          g = G(0, H.perc),
          f = F('highpass', 5200, 0.4, g);
        s.buffer = noise;
        s.loop = true;
        s.connect(f);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(v, t + len * 0.25);
        g.gain.linearRampToValueAtTime(0, t + len);
        s.start(t, Math.random());
        s.stop(t + len + 0.02);
      },
      /** The filter of the disco loop on its way to f Hz */
      filt(t, f) {
        H.loop.frequency.setTargetAtTime(f, t, 0.06);
      },
      /** How long the dub echo is, seconds: it goes with the tempo */
      space(t, sec) {
        if (Math.abs(dubL.delayTime.value - sec) > 1e-4) for (const d of [dubL, dubR]) d.delayTime.setValueAtTime(sec, t);
      },
      /** Up towards the moment the kick comes back */
      rise(t, len, v) {
        const s = own(ac.createBufferSource()),
          g = G(0, H.perc),
          f = F('bandpass', 400, 1.4, g);
        s.buffer = noise;
        s.loop = true;
        s.connect(f);
        g.gain.setValueAtTime(0.0005, t);
        g.gain.exponentialRampToValueAtTime(v, t + len);
        g.gain.setTargetAtTime(0, t + len, 0.01);
        f.frequency.setValueAtTime(400, t);
        f.frequency.exponentialRampToValueAtTime(7000, t + len);
        s.start(t, Math.random());
        s.stop(t + len + 0.1);
      },
    });
    for (const k in I) I[k] = once(I[k]);
    return {
      ac,
      own,
      once,
      I,
      B,
      G,
      F,
      P,
      L,
      X,
      hit,
      noise,
      road,
      master,
      limit,
      comp,
      trim,
      duck,
      music,
      conv,
      speaker,
      wet,
      an,
      echo,
      ix: null,
      ixTo: 0.7,
    };
  }

  const pcIn = (pc, lo) => lo + ((((pc - lo) % 12) + 12) % 12);
  const voice = (c, lo) => [...new Set(c.iv.map(i => pcIn(c.root + i, lo)))].sort((a, b) => a - b);

  // Improvised chorus: walk the pentatonic, land on chord tones on strong beats
  let walk = 72;
  function solo(tr, c, bar) {
    const R = [
        [0, 2, 3, 6, 8, 11, 12],
        [2, 4, 6, 7, 10],
        [0, 3, 6, 8, 10, 12, 14],
        [4, 6, 8, 11],
      ][(bar * 3 + ((Math.random() * 2) | 0)) % 4],
      out = [];
    R.forEach((s, i) => {
      const ch = c[s < 8 ? 0 : 1],
        strong = s % 8 === 0,
        set = strong ? ch.iv.map(x => (ch.root + x) % 12) : tr.pent;
      const dir = walk > 81 ? -1 : walk < 67 ? 1 : Math.random() < 0.5 ? -1 : 1;
      let n = walk + dir;
      while (!set.includes(((n % 12) + 12) % 12)) n += dir;
      walk = n;
      out.push({ s, m: n, l: Math.min((R[i + 1] ?? 16) - s, 5) });
    });
    return out;
  }

  /** The chord sounding at sixteenth n */
  function chordAt(tr, n) {
    const s = n % 16,
      bar = (n / 16) | 0,
      bi = bar % 8,
      half = s < 8 ? 0 : 1;
    if (tr.mode) return tr.S[tr.form[((bar / 8) | 0) % tr.form.length]].c[bi][half];
    const at = bar < 8 ? 0 : 1 + ((((bar / 8) | 0) - 1) % (tr.form.length - 1));
    return (tr.form[at] === 'B' ? tr.B : tr.A)[bi][half];
  }

  // When the band follows your driving (js/bandleader.js) b.parts holds how loud each part is, 0 for out. part() gives
  // the instruments as that part plays them; with no b.parts it is simply b.I. VOL: which argument is the volume
  const VOL = {
    kick: 1,
    snare: 1,
    brush: 1,
    rim: 1,
    hat: 1,
    ride: 1,
    thump: 1,
    crash: 1,
    shaker: 1,
    tom: 2,
    four: 1,
    clap: 1,
    tick: 1,
    block: 2,
    rise: 2,
    hiss: 2,
  };
  function part(b, name) {
    if (!b.parts) return b.I;
    b.views ||= {};
    return (b.views[name] ||= Object.fromEntries(
      Object.entries(b.I).map(([k, play]) => [
        k,
        (...a) => {
          const g = b.parts[name];
          if (!g) return;
          if (g !== 1) a[VOL[k] ?? 3] *= g;
          play(...a);
        },
      ]),
    ));
  }
  /** What only the following band plays: brushes while the drums are out, and the sax over a long slide */
  function extras(b, tr, n, t) {
    const p = b.parts,
      S = 60 / tr.bpm / 4,
      s = n % 16;
    // the jazz tunes have their own brushes
    if (p.brush && tr.mode !== 'menu' && tr.mode !== 'house' && tr.feel !== 'ballad' && s % 4 !== 1 && s % 4 !== 3 && s % 8)
      b.I.brush(t, (s % 8 === 4 ? 0.85 : 0.25) * p.brush);
    if (p.solo) b.I.sax(t + (s % 2 ? tr.swing * S : 0), p.solo.m, p.solo.l * S * 0.92, p.solo.end ? 0.6 : 0.68);
  }

  // One sixteenth-note step of a tune, scheduled at time t
  function step(b, tr, n, t) {
    if (b.parts) extras(b, tr, n, t);
    if (tr.mode === 'radio') return play3(b, tr, n, t);
    if (tr.mode === 'house') return playHouse(b, tr, n, t);
    if (tr.mode) return play2(b, tr, n, t);
    const I = b.I,
      D = part(b, 'drums'),
      K = part(b, 'keys'),
      Gt = part(b, 'guitar'),
      Tn = part(b, 'tune'),
      soloing = !!b.parts?.soloing,
      S = 60 / tr.bpm / 4,
      s = n % 16,
      bar = (n / 16) | 0,
      bi = bar % 8,
      f = tr.form;
    const at = bar < 8 ? 0 : 1 + ((((bar / 8) | 0) - 1) % (f.length - 1)),
      sec = f[at],
      cs = sec === 'B' ? tr.B : tr.A,
      c = cs[bi][s < 8 ? 0 : 1],
      next = s < 8 ? cs[bi][1] : cs[(bi + 1) % 8][0];
    if (s % 2) t += tr.swing * S;
    const hum = () => 0.92 + Math.random() * 0.16,
      feel = tr.feel,
      intro = sec === 'i' && bi < 4,
      d = DRUM[feel],
      lvl = { x: 1, o: 0.42 };
    const k = lvl[d.k[s]],
      sn = lvl[d.s[s]],
      h = lvl[d.h[s]],
      fill = bi === 7 && s >= 12 && feel !== 'ballad';
    if (!intro || feel === 'bossa') {
      if (k) D.kick(t, k * (feel === 'funk' ? 0.95 : 0.55) * hum());
      if (sn && !fill) feel === 'funk' ? D.snare(t, sn * 0.75 * hum()) : feel === 'ballad' ? D.brush(t, 0.8) : D.rim(t, 0.7 * hum());
      if (fill) feel === 'funk' ? D.snare(t, 0.35 + (s - 12) * 0.13) : D.rim(t, 0.6);
    }
    if (feel === 'ballad') {
      if (h) D.ride(t, h * 0.5 * hum());
      if (s === 4 || s === 12) D.hat(t, 0.3);
      if (s % 4 === 0 && !intro) I.brush(t, 0.22);
    } else if (h && !(intro && bi < 2)) D.hat(t, h * (feel === 'funk' ? 0.75 : 0.42) * hum(), feel === 'funk' && s === 14 && bi % 2 === 1);
    if (!intro || bi > 1)
      for (const [bs, deg, l] of BASS[feel])
        if (bs === s) {
          const lo = 28,
            r = pcIn(c.root, lo),
            nx = pcIn(next.root, lo),
            fifth = c.q === 'm7b5' ? 6 : 7;
          part(b, 'bass').bass(
            t,
            deg === 'r'
              ? r
              : deg === 'o'
                ? r + 12
                : deg === '5'
                  ? r + fifth
                  : deg === '7'
                    ? r + (c.q === 'maj9' ? 11 : 10)
                    : nx + (Math.random() < 0.5 ? 1 : -1),
            l * S * 0.92,
            (deg === 'r' ? 0.85 : 0.72) * hum(),
          );
        }
    const split = cs[bi][0] !== cs[bi][1];
    for (const [cs0, l] of COMP[feel])
      if (cs0 === s || (split && feel === 'ballad' && s === 8 && cs0 === 10))
        voice(c, sec === 'B' ? 57 : 55).forEach((m, i) =>
          K.keys(t + i * (feel === 'ballad' ? 0.016 : 0.004), m, l * S, (0.3 + (s ? 0 : 0.05)) * hum()),
        );
    if (s === 0 || (split && s === 8))
      if ((sec !== 'i' && feel !== 'bossa') || sec === 'B')
        voice(c, 62).forEach(m => part(b, 'colour').pad(t, m, (split ? 8 : 15) * S, sec === 'B' ? 0.55 : 0.38));
    if (feel === 'funk' && !intro && 'x.xx..x..xx..x.x'[s] === 'x') {
      const v = voice(c, 64),
        mute = s % 4 !== 2;
      v.slice(1).forEach((m, i) => Gt.gtr(t + i * 0.006, m, mute ? 0.035 : 0.14, (mute ? 0.34 : 0.5) * hum()));
    }
    if (feel === 'bossa' && [0, 3, 6, 10, 13].includes(s)) voice(c, 52).forEach((m, i) => Gt.gtr(t + i * 0.009, m, 2.4 * S, 0.5 * hum()));
    if (feel === 'ballad' && sec === 'B' && s % 4 === 2) {
      const v = voice(c, 67);
      Gt.gtr(t, v[((n / 4) | 0) % v.length], 0.7, 0.32);
    }
    const line = sec === 'A' ? tr.mA[bi] : sec === 'B' ? tr.mB[bi] : null;
    if (line && !soloing) for (const e of line) if (e.s === s) Tn[tr.lead](t, e.m, e.l * S * 0.93, 0.72 * hum());
    if (sec === 's' && !soloing) {
      if (s === 0) tr._solo = bi % 4 === 3 ? [] : solo(tr, cs[bi], bar);
      for (const e of tr._solo || []) if (e.s === s) Tn[tr.lead](t, e.m, e.l * S * 0.85, 0.62 * hum());
    }
  }

  // Chord scales, used for bass approach notes and the lead harmony
  const SCALE = {
    maj9: [0, 2, 4, 6, 7, 9, 11],
    m9: [0, 2, 3, 5, 7, 9, 10],
    m7: [0, 2, 3, 5, 7, 8, 10],
    13: [0, 2, 4, 5, 7, 9, 10],
    '7b9': [0, 1, 4, 5, 7, 8, 10],
    '7s9': [0, 3, 4, 6, 7, 8, 10],
    m7b5: [0, 1, 3, 5, 6, 8, 10],
    m: [0, 2, 3, 5, 7, 8, 10],
    add9: [0, 2, 4, 5, 7, 9, 11],
    sus: [0, 2, 5, 7, 9, 10],
  };
  const third = (c, m) => {
    let k = 0;
    for (let x = m - 1; x > m - 9; x--) if (SCALE[c.q].includes((((x - c.root) % 12) + 12) % 12) && ++k === 2) return x;
    return m - 3;
  };
  const ramp = (a, z, x) => {
    const k = Math.min(1, Math.max(0, (x - a) / (z - a)));
    return k * k * (3 - 2 * k);
  };

  // Station songs: the same 8-bar sections, each instrument in one of the parts of js/bandleader.js
  const GROOVE = {
    // x = hit, o = soft hit. bass: step, chord degree (r root, o octave, 5 fifth, a approach), length
    citypop: {
      kick: 'x......x..x.....',
      snare: '....x.......x..o',
      hat: 'x.xox.xox.xox.xx',
      bass: [
        [0, 'r', 3],
        [3, 'o', 1],
        [6, 'r', 2],
        [8, '5', 2],
        [10, 'r', 1],
        [11, 'o', 2],
        [14, 'a', 2],
      ],
      comp: [
        [0, 3],
        [3, 2],
        [7, 4],
        [12, 2],
      ],
    },
    bossa: {
      kick: 'x.....xxx.....xx',
      snare: 'x..x..x...x..x..',
      hat: 'xoxoxoxoxoxoxoxo',
      bass: [
        [0, 'r', 5],
        [6, '5', 2],
        [8, '5', 5],
        [14, 'r', 2],
      ],
      comp: [
        [0, 6],
        [10, 4],
      ],
    },
    study: {
      kick: 'x.........o.....',
      snare: '....x.......x...',
      hat: 'x.o.x.o.x.o.x.oo',
      bass: [
        [0, 'r', 9],
        [10, '5', 4],
        [14, 'a', 2],
      ],
      comp: [],
    },
  };
  function play3(b, tr, n, t) {
    const D = part(b, 'drums'),
      K = part(b, 'keys'),
      Gt = part(b, 'guitar'),
      Cl = part(b, 'colour'),
      S = 60 / tr.bpm / 4,
      s = n % 16,
      bar = (n / 16) | 0,
      bi = bar % 8,
      si = ((bar / 8) | 0) % tr.form.length,
      name = tr.form[si],
      sec = tr.S[name],
      cs = sec.c,
      c = cs[bi][s < 8 ? 0 : 1],
      next = s < 8 ? cs[bi][1] : tr.S[bi === 7 ? tr.form[(si + 1) % tr.form.length] : name].c[(bi + 1) % 8][0],
      split = cs[bi][0] !== cs[bi][1],
      lift = name === 'B',
      feel = tr.feel,
      g = GROOVE[feel],
      lvl = { x: 1, o: 0.42 },
      hum = () => 0.92 + Math.random() * 0.16;
    if (s % 2) t += tr.swing * S;
    {
      const k = lvl[g.kick[s]],
        sn = lvl[g.snare[s]],
        h = lvl[g.hat[s]],
        fill = feel === 'citypop' && bi === 7 && s >= 12;
      if (k) D.kick(t, k * (feel === 'citypop' ? 0.85 : 0.45) * hum());
      if (fill) D.snare(t, 0.3 + (s - 12) * 0.12);
      else if (sn) feel === 'citypop' ? D.snare(t, sn * 0.66 * hum()) : D.rim(t, sn * (feel === 'study' ? 0.42 : 0.66) * hum());
      if (h) {
        if (feel === 'study') D.hat(t, h * 0.22 * hum());
        else D.hat(t, h * (feel === 'citypop' ? 0.62 : 0.34) * hum(), feel === 'citypop' && s === 14 && bi % 2 === 1);
      }
      if (feel === 'study' && s % 8 === 0) D.brush(t, 0.5);
      for (const [a, deg, l] of g.bass)
        if (a === s) {
          const r = pcIn(c.root, 28),
            nx = pcIn(next.root, 28),
            fifth = c.q === 'm7b5' ? 6 : 7;
          part(b, 'bass').bass(
            t,
            deg === 'r' ? r : deg === 'o' ? r + 12 : deg === '5' ? r + fifth : nx + (nx > r ? -1 : 1),
            l * S * 0.9,
            0.8 * hum(),
          );
        }
    }
    {
      for (const [cp, l] of g.comp) if (cp === s) voice(c, lift ? 57 : 55).forEach((m, i) => K.keys(t + i * 0.006, m, l * S, 0.27 * hum()));
      if (feel === 'citypop' && 'x.xx..x.x.xx..x.'[s] === 'x')
        voice(c, 64)
          .slice(1)
          .forEach((m, i) => Gt.gtr(t + i * 0.006, m, s % 4 === 2 ? 0.14 : 0.035, (s % 4 === 2 ? 0.46 : 0.3) * hum()));
      if (feel === 'bossa' && [0, 3, 6, 10, 13].includes(s))
        voice(c, 52).forEach((m, i) => Gt.gtr(t + i * 0.009, m, 2.4 * S, 0.46 * hum()));
      // slow broken chords under the desk lamp
      if (feel === 'study') {
        const v = voice(c, 55);
        if (s === 0 || (split && s === 8)) v.forEach((m, i) => K.keys(t + i * 0.07, m, (split ? 7 : 12) * S, 0.2 * hum()));
        if (s === 6 || s === 14) K.gtr(t, v[(bar + (s > 8 ? 2 : 0)) % v.length] + 12, 4 * S, 0.22 * hum());
      }
    }
    if (!b.parts?.soloing)
      for (const e of (sec.m && sec.m[bi]) || [])
        if (e.s === s) part(b, 'tune')[tr.lead](t, e.m, e.l * S * 0.93, (tr.lead === 'keys' ? 0.42 : 0.68) * hum());
    {
      if ((lift || feel === 'study') && (s === 0 || (split && s === 8)))
        voice(c, 62).forEach(m => Cl.pad(t, m, (split ? 8 : 15) * S, feel === 'study' ? 0.26 : 0.42));
      if (feel === 'citypop' && lift && s % 4 === 2) Cl.ride(t, 0.16);
    }
  }

  // House: what each section has. k kick, c clap, h hats, b bass, s chords, p pad, m the tune, x more of everything.
  // L is stripped down to the floor, C a second tune over other chords
  const HOUSE = { I: 'kh', A: 'kchbs', B: 'kchbspm', C: 'kchbspm', L: 'khb', D: 'pm', P: 'kchbspmx' };
  const FLOOR = {
    // bass: step, chord degree as in GROOVE, length. chords: x = hit, o = soft
    deep: {
      bass: [
        [2, 'r', 1.6],
        [5, 'r', 0.8],
        [7, 'o', 1],
        [10, 'r', 1.6],
        [13, '5', 0.8],
        [14, 'a', 1.6],
      ],
      chords: 'x..o..x...x..o..',
    },
    piano: {
      bass: [
        [2, 'r', 1.5],
        [6, 'r', 1.5],
        [7, 'o', 0.7],
        [10, 'r', 1.5],
        [14, 'o', 1],
        [15, 'a', 0.8],
      ],
      chords: 'x..x..x..x..x.x.',
    },
    acid: {
      bass: [
        [2, 'r', 1],
        [6, 'r', 1],
        [10, 'r', 1],
        [14, 'r', 1],
      ],
      chords: '...x..x.........',
    },
    // a fourth number in the bass: it slides there from an octave off. chop: notes of the chord, sung
    garage: {
      bass: [
        [0, 'r', 2.2],
        [3, 'r', 0.6],
        [6, '5', 0.9],
        [7, 'o', 1.6, 1],
        [10, 'r', 1.6],
        [13, '7', 0.7],
        [14, 'a', 1.4],
      ],
      chords: 'x..o..x....x..o.',
      chop: '..1...3...2.0...',
      hats: 'x.ox.xo.xox..xox',
    },
    // gtr: x rings, o is damped. wave: bars the filter takes to open and shut
    disco: {
      bass: [
        [0, 'r', 1.3],
        [2, 'o', 0.7],
        [3, 'r', 0.7],
        [6, 'o', 0.8],
        [7, 'r', 0.8],
        [8, 'r', 1.3],
        [10, 'o', 0.7],
        [11, '5', 0.7],
        [14, '7', 0.8],
        [15, 'a', 0.7],
      ],
      chords: 'x..x..x...x..x..',
      gtr: 'oox.oox.oox.ooxo',
      wave: 8,
    },
    dub: {
      bass: [
        [0, 'r', 4.5],
        [7, 'r', 1.5],
        [10, '5', 3],
      ],
      chords: '...x..........x.',
      rim: '..........x.....',
    },
    // arp: notes of the chord from below, 4 and up an octave higher
    trance: {
      bass: [
        [2, 'r', 1.7],
        [6, 'r', 1.7],
        [10, 'r', 1.7],
        [14, 'r', 1.7],
      ],
      chords: 'x..x..x..x..x.x.',
      arp: '0241024135420241',
    },
  };
  const floorOf = tr => (tr._floor ||= { ...FLOOR[tr.feel], ...tr.floor });
  function playHouse(b, tr, n, t) {
    if (STYLE[tr.feel]) return STYLE[tr.feel](b, tr, n, t, houseAt(tr, n));
    const D = part(b, 'drums'),
      Bs = part(b, 'bass'), // the kick is in here: it stays when you drive slowly
      K = part(b, 'keys'),
      Gt = part(b, 'guitar'),
      Cl = part(b, 'colour'),
      S = 60 / tr.bpm / 4,
      s = n % 16,
      bar = (n / 16) | 0,
      bi = bar % 8,
      si = ((bar / 8) | 0) % tr.form.length,
      name = tr.form[si],
      sec = tr.S[name],
      cs = sec.c,
      c = cs[bi][s < 8 ? 0 : 1],
      next = s < 8 ? cs[bi][1] : tr.S[bi === 7 ? tr.form[(si + 1) % tr.form.length] : name].c[(bi + 1) % 8][0],
      has = k => HOUSE[name].includes(k),
      peak = has('x'),
      floor = floorOf(tr),
      hum = () => 0.94 + Math.random() * 0.12,
      build = name === 'D' && bi >= 6, // the last two bars of the break
      r = pcIn(c.root, 31),
      minor = c.q[0] === 'm' && c.q !== 'maj9';
    if (s % 2) t += tr.swing * S;
    if (bi === 0 && s === 0 && name !== 'I' && name !== 'D') D.crash(t, peak ? 0.3 : 0.18);
    if (has('k')) {
      if (s % 4 === 0 && !(bi === 7 && s === 12)) Bs.four(t, s ? 0.94 : 1);
      if (bi === 7 && s === 14) Bs.four(t, 0.5);
    }
    if (has('c') && (s === 4 || s === 12)) D.clap(t, 0.5 * hum());
    if (bi === 7 && has('c') && (s === 11 || s === 15)) D.clap(t, 0.26);
    if (has('h')) {
      if (s % 4 === 2) D.tick(t, 0.5 * hum(), true);
      else if (name !== 'I' || bi > 3) D.tick(t, (s % 2 ? 0.16 : 0.24) * hum());
      if (name !== 'I' && (floor.block || 'x..x....x..x.x..')[s] === 'x')
        D.block(t, tr.feel === 'acid' ? 540 : s % 8 === 3 ? 620 : 830, 0.13 * hum());
    }
    if (peak && s % 4 === 2) D.ride(t, 0.3);
    // the snare runs up to where the kick comes back
    if (build && (bi === 6 ? s % 2 === 0 : true)) D.clap(t, 0.08 + 0.3 * (((bi - 6) * 16 + s) / 32) ** 1.5);
    if (build && bi === 6 && s === 0) D.rise(t, 32 * S, 0.34);
    if (has('b') || (name === 'I' && bi > 3))
      for (const [a, deg, l] of floor.bass)
        if (a === s) {
          const nx = pcIn(next.root, 31);
          Bs.low(
            t,
            deg === 'r' ? r : deg === 'o' ? r + 12 : deg === '5' ? r + (c.q === 'm7b5' ? 6 : 7) : nx + (nx > r ? -1 : 1),
            l * S,
            (tr.feel === 'acid' ? 0.6 : 0.85) * hum(),
          );
        }
    if (tr.acid && name !== 'I') {
      const at = tr.acid[s],
        k = at.toLowerCase(),
        up = { r: 0, 3: minor ? 3 : 4, 5: 7, 7: 10, o: 12 }[k],
        // the filter opens and shuts over sixteen bars, and all the way in the break
        x = name === 'D' ? 0.35 + 0.65 * ((bi * 16 + s) / 128) : 0.5 - 0.5 * Math.cos(((n % 256) / 256) * 2 * Math.PI),
        cut = 190 + 900 * x * x + (peak ? 350 : 0);
      if (up !== undefined) K.acid(t, r + 12 + up, (tr.acid[(s + 1) % 16] === '~' ? 1.9 : 0.62) * S, 0.62, cut, at !== k || k === 'o');
      else if (at === '~') K.acid(t, r + 12, 0.7 * S, 0.5, cut, false, r + 24);
    }
    if (has('s')) {
      const h = { x: 1, o: 0.55 }[floor.chords[s]];
      if (h && (tr.feel !== 'acid' || bi % 2 === 1))
        voice(c, tr.feel === 'piano' ? 58 : 57).forEach((m, i) => {
          if (tr.feel === 'piano') K.piano(t + i * 0.002, m, 1.5 * S, 0.5 * h * hum());
          else K.stab(t, m, (h < 1 ? 0.7 : 1.3) * S, 0.42 * h * hum(), peak ? 1 : 0.35 + 0.05 * bi);
        });
      if (tr.feel === 'piano' && (s === 0 || s === 8)) K.piano(t, pcIn(c.root, 43), 3 * S, 0.45);
      if (tr.feel === 'deep' && peak && s % 4 === 2)
        voice(c, 69)
          .slice(1, 3)
          .forEach(m => Gt.stab(t, m, 0.5 * S, 0.2, 0.9));
    }
    if (has('p') && s === 0) voice(c, 60).forEach(m => (name === 'D' ? K : Cl).air(t, m, 15 * S, name === 'D' ? 0.62 : 0.42));
    if (name === 'D' && tr.feel === 'piano' && bi > 1 && floor.chords[s] === 'x')
      voice(c, 58).forEach(m => K.piano(t, m, 1.5 * S, (0.24 + 0.04 * bi) * hum()));
    if (!b.parts?.soloing)
      for (const e of (sec.m && sec.m[bi]) || [])
        if (e.s === s) part(b, 'tune')[tr.lead](t, e.m, e.l * S * 0.92, (LOUD[tr.lead] || 0.8) * hum());
    if (tr.steam && bi % 4 === 3 && s === 8) Cl.hiss(t, 8 * S, 0.3);
  }

  // The four other floors. The same sections, each played its own way
  const LOUD = { sax: 0.6, horn: 0.48, vibes: 0.52, keys: 0.6 }; // these leads come from the other stations, and are louder there
  /** Where step n of a house tune is */
  function houseAt(tr, n) {
    const s = n % 16,
      bar = (n / 16) | 0,
      bi = bar % 8,
      si = ((bar / 8) | 0) % tr.form.length,
      name = tr.form[si],
      sec = tr.S[name],
      c = sec.c[bi][s < 8 ? 0 : 1],
      next = s < 8 ? sec.c[bi][1] : tr.S[bi === 7 ? tr.form[(si + 1) % tr.form.length] : name].c[(bi + 1) % 8][0];
    return { S: 60 / tr.bpm / 4, s, bar, bi, name, sec, c, next, has: k => HOUSE[name].includes(k), floor: floorOf(tr) };
  }
  /** Semitones over the chord's root of a bass degree; 'a' leads to the next chord */
  const degree = (c, next, deg, lo) => {
    const r = pcIn(c.root, lo),
      nx = pcIn(next.root, lo);
    if (deg === 'a') return nx + (nx > r ? -1 : 1);
    return r + { r: 0, o: 12, 5: c.q === 'm7b5' ? 6 : 7, 7: c.q === 'maj9' || c.q === 'add9' ? 7 : 10 }[deg];
  };
  const hum = () => 0.94 + Math.random() * 0.12;
  /** The tune of a section. tr.calm: who plays it in the break */
  function sing(b, tr, { S, s, bi, name, sec }, t, k = 1) {
    if (b.parts?.soloing || !sec.m) return;
    const who = (name === 'D' && tr.calm) || tr.lead;
    for (const e of sec.m[bi]) if (e.s === s) part(b, 'tune')[who](t, e.m, e.l * S * 0.92, (LOUD[who] || 0.8) * k * hum());
  }
  const STYLE = {
    /** A kick that skips, hats that shuffle, a sub that slides, and somebody's voice in pieces */
    garage(b, tr, n, t, o) {
      const { S, s, bi, name, c, next, has, floor } = o,
        D = part(b, 'drums'),
        Bs = part(b, 'bass'),
        K = part(b, 'keys'),
        peak = has('x'),
        build = name === 'D' && bi >= 6;
      if (s % 2) t += tr.swing * S;
      if (bi === 0 && s === 0 && !'ID'.includes(name)) D.crash(t, peak ? 0.24 : 0.14);
      if (has('k')) {
        if (s === 0 || (s === 10 && bi !== 7)) Bs.four(t, s ? 0.86 : 1);
        if ((bi % 4 === 1 && s === 7) || (bi === 7 && (s === 9 || s === 15))) Bs.four(t, 0.5);
        if (s === 4 || s === 12) {
          if (name !== 'I') D.clap(t, 0.42 * hum());
          D.rim(t, 0.6 * hum());
        }
        if ((s === 7 && bi % 2) || s === 15) D.rim(t, 0.2 * hum());
      }
      if (has('h')) {
        const h = floor.hats[s];
        if (s === 6 || (s === 14 && bi % 2)) D.tick(t, 0.4 * hum(), true);
        else if (h !== '.') D.tick(t, (h === 'x' ? 0.34 : 0.17) * hum());
        if (name !== 'I' && (s === 3 || s === 11 || (peak && s === 8))) D.block(t, s === 11 ? 700 : 930, 0.1 * hum());
      }
      if (build && s % (bi === 6 ? 4 : 2) === 0) D.rim(t, 0.2 + (bi - 6) * 0.25 + s * 0.015);
      if (build && bi === 6 && s === 0) D.rise(t, 32 * S, 0.24);
      if (has('b') || (name === 'I' && bi > 3))
        for (const [at, deg, l, slide] of floor.bass)
          if (at === s) {
            const m = degree(c, next, deg, 29);
            Bs.sub(t, m, l * S, 0.95 * hum(), slide ? m - 12 : 0);
          }
      const h = { x: 1, o: 0.55 }[floor.chords[s]];
      if (has('s') && h)
        voice(c, 58).forEach(m => {
          K.stab(t, m, 0.55 * S, 0.44 * h * hum(), peak ? 0.9 : 0.45);
          if (peak) K.piano(t, m, 0.8 * S, 0.26 * h);
        });
      const chop = floor.chop[s];
      if (chop !== '.' && ((name === 'A' && bi > 3) || (peak && bi % 2) || name === 'L'))
        part(b, 'guitar').vox(t, voice(c, 64)[chop], 0.7 * S, 0.6 * hum(), bi % 3);
      if (has('p') && s === 0)
        voice(c, 60).forEach(m => (name === 'D' ? K : part(b, 'colour')).air(t, m, 15 * S, name === 'D' ? 0.6 : 0.3));
      sing(b, tr, o, t);
    },
    /** One loop, a filter in front of it, and a bass that never sits down */
    disco(b, tr, n, t, o) {
      const { S, s, bar, bi, name, c, next, has, floor } = o,
        D = part(b, 'drums'),
        Bs = part(b, 'bass'),
        K = part(b, 'keys'),
        peak = has('x'),
        brk = name === 'D',
        at = bi * 16 + s,
        x = brk
          ? 0.12 + 0.88 * (at / 128) ** 1.6
          : name === 'I'
            ? 0.05 + 0.3 * (at / 128)
            : 0.5 - 0.42 * Math.cos(((((bar % floor.wave) + s / 16) / floor.wave) * 2 + (floor.wave > 8 ? 0 : 0.5)) * Math.PI);
      if (s % 2) t += tr.swing * S;
      if (s % 2 === 0) K.filt(t, 260 * 24 ** (peak ? 0.72 + 0.28 * x : x));
      if (bi === 0 && s === 0 && !'ID'.includes(name)) D.crash(t, peak ? 0.3 : 0.18);
      if (has('k')) {
        if (s % 4 === 0 && !(bi === 7 && s === 12)) Bs.four(t, s ? 0.94 : 1);
        if (name !== 'I' && (s === 4 || s === 12)) D.clap(t, 0.5 * hum());
        if (bi === 7 && s > 11 && name !== 'I') D.clap(t, 0.16 + (s - 12) * 0.08);
      }
      if (has('h')) {
        if (s % 4 === 2) D.tick(t, 0.56 * hum(), true);
        else if (name !== 'I' || bi > 3) D.tick(t, (s % 2 ? 0.14 : 0.26) * hum());
        if (peak && s % 4 === 2) D.ride(t, 0.24);
      }
      if (brk && bi === 7 && s % 2 === 0) D.clap(t, 0.1 + s * 0.02);
      if (brk && bi === 6 && s === 0) D.rise(t, 32 * S, 0.26);
      if (has('b'))
        for (const [st, deg, l] of floor.bass)
          if (st === s) Bs.slap(t, degree(c, next, deg, 28), l * S, (deg === 'o' ? 0.62 : 0.8) * hum(), deg === 'o', 'bass');
      const h = { x: 1, o: 0.6 }[floor.chords[s]];
      if (h && name !== 'L') voice(c, 57).forEach(m => K.stab(t, m, 1.6 * S, 0.75 * h * hum(), 1, 'loop'));
      const g = has('s') && floor.gtr[s];
      if (g && g !== '.')
        voice(c, 64)
          .slice(1)
          .forEach((m, i) =>
            part(b, 'guitar').gtr(t + i * 0.005, m, g === 'x' ? 0.13 : 0.03, (g === 'x' ? 0.42 : 0.24) * (peak ? 1.15 : 1) * hum()),
          );
      if (has('p') && s === 0) voice(c, brk ? 59 : 64).forEach(m => (brk ? K : part(b, 'colour')).air(t, m, 15 * S, brk ? 0.55 : 0.3));
      sing(b, tr, o, t, brk ? 1.3 : 1);
    },
    /** A soft kick, a chord thrown into a long echo, and room */
    dub(b, tr, n, t, o) {
      const { S, s, bar, bi, name, c, next, has, floor } = o,
        D = part(b, 'drums'),
        Bs = part(b, 'bass'),
        K = part(b, 'keys'),
        Cl = part(b, 'colour'),
        peak = has('x'),
        open = 0.5 - 0.5 * Math.cos((((bar % 16) + s / 16) / 16) * 2 * Math.PI); // sixteen bars there and back
      if (s % 2) t += tr.swing * S;
      if (s === 0) {
        K.space(t, 3 * S);
        Cl.hiss(t, 16 * S, 0.045);
      }
      if (has('k') && s % 4 === 0) Bs.four(t, (s ? 0.7 : 0.76) * hum());
      if (has('h')) {
        if (s % 4 === 2) D.tick(t, (peak ? 0.36 : 0.24) * hum(), true);
        else if (s % 2 || peak) D.tick(t, 0.07 * hum());
        if (name !== 'I' && floor.rim[s] === 'x') D.rim(t, 0.24 * hum());
        if (has('c') && s === 12) D.clap(t, 0.16 * hum());
      }
      if (has('b') || (name === 'I' && bi > 3))
        for (const [at, deg, l, slide] of floor.bass)
          if (at === s) {
            const m = degree(c, next, deg, 29);
            Bs.sub(t, m, l * S, 1.05 * hum(), slide ? m + 12 : 0);
          }
      // the chord is there from the first bar to the last: it is the tune as much as the tune is
      const h = { x: 1, o: 0.55 }[floor.chords[s]];
      if (h && (name !== 'L' || bi % 2 === 0))
        voice(c, 56).forEach(m => K.stab(t, m, 0.8 * S, 0.62 * h * hum(), 0.12 + 0.5 * open + (name === 'D' ? 0.25 : 0), 'dub'));
      if (has('p') && s === 0) voice(c, 55).forEach(m => (name === 'D' ? K : Cl).air(t, m, 15 * S, name === 'D' ? 0.55 : 0.34));
      sing(b, tr, o, t, 0.9);
    },
    /** Half a bar of bass between the kicks, a chord that runs, and a long wait for the sun */
    trance(b, tr, n, t, o) {
      const { S, s, bi, name, c, next, has, floor } = o,
        D = part(b, 'drums'),
        Bs = part(b, 'bass'),
        K = part(b, 'keys'),
        Cl = part(b, 'colour'),
        peak = has('x'),
        brk = name === 'D',
        x = (bi * 16 + s) / 128;
      if (s % 2) t += tr.swing * S;
      if (bi === 0 && s === 0 && !'ID'.includes(name)) D.crash(t, peak ? 0.36 : 0.2);
      if (has('k') && s % 4 === 0 && !(bi === 7 && s === 12)) Bs.four(t, 1);
      if (has('c') && (s === 4 || s === 12)) D.clap(t, 0.42 * hum());
      if (has('h')) {
        if (s % 4 === 2) D.tick(t, 0.5 * hum(), true);
        else if (name !== 'I' || bi > 3) D.tick(t, (s % 2 ? 0.14 : 0.2) * hum());
        if (peak && s % 4 === 2) D.ride(t, 0.28);
      }
      // four bars of it, twice as fast every two
      if (brk && bi > 3 && s % (bi < 6 ? 4 : bi < 7 ? 2 : 1) === 0) D.clap(t, 0.05 + 0.34 * ((x - 0.5) * 2) ** 1.5);
      if (brk && bi === 4 && s === 0) D.rise(t, 64 * S, 0.34);
      if (has('b') || (name === 'I' && bi > 3))
        for (const [at, deg, l] of floor.bass) if (at === s) Bs.slap(t, degree(c, next, deg, 29), l * S, 0.78 * hum(), false, 'bass');
      const a = floor.arp[s];
      if (a !== '.' && name !== 'L' && (name !== 'I' || bi > 1)) {
        const v = voice(c, 62),
          m = v[a % v.length] + (a >= v.length ? 12 : 0);
        K.stab(t, m, 0.6 * S, 0.75 * hum(), brk ? 0.1 + x : name === 'I' ? 0.15 * x : peak ? 1 : 0.2 + 0.35 * x, 'arp');
      }
      if (floor.chords[s] === 'x' && (peak || name === 'C' || (brk && bi > 3)))
        voice(c, 60).forEach(m => K.stab(t, m, 0.9 * S, (brk ? 0.3 * x : 0.34) * hum(), peak ? 0.9 : 0.5));
      if ((has('p') || name === 'A') && s === 0)
        for (const m of voice(c, 55)) (brk ? K : Cl).air(t, m, 15.5 * S, brk ? 0.7 : name === 'A' ? 0.34 : 0.5);
      sing(b, tr, o, t);
    },
  };

  // Race and menu tunes: 8-bar sections, fills at each section end
  function play2(b, tr, n, t) {
    const I = b.I,
      D = part(b, 'drums'),
      Bs = part(b, 'bass'),
      K = part(b, 'keys'),
      Cl = part(b, 'colour'),
      Tn = part(b, 'tune'),
      soloing = !!b.parts?.soloing,
      X = b.X,
      S = 60 / tr.bpm / 4,
      s = n % 16,
      bar = (n / 16) | 0,
      bi = bar % 8,
      si = ((bar / 8) | 0) % tr.form.length,
      name = tr.form[si],
      sec = tr.S[name];
    const cs = sec.c,
      half = s < 8 ? 0 : 1,
      c = cs[bi][half],
      next = half ? tr.S[bi === 7 ? tr.form[(si + 1) % tr.form.length] : name].c[(bi + 1) % 8][0] : cs[bi][1],
      split = cs[bi][0] !== cs[bi][1];
    const hum = () => 0.92 + Math.random() * 0.16,
      lift = name === 'B',
      fill = bi === 7 && s >= 8,
      lo = 28,
      r = pcIn(c.root, lo),
      nr = pcIn(next.root, lo),
      fifth = c.q === 'm7b5' ? 6 : 7,
      thirdUp = c.q[0] === 'm' ? 3 : 4,
      sev = c.q === 'maj9' ? 11 : 10;
    if (s % 2) t += tr.swing * S;
    const line = sec.m && sec.m[bi];
    if (tr.mode === 'menu') {
      if (s === 0) I.sweep(t, S * 7.5, 0.2);
      if (s === 8) I.sweep(t, S * 7.5, 0.17);
      if (s % 8 === 0) D.kick(t, (s ? 0.2 : 0.3) * hum());
      if (s === 4 || s === 12) {
        I.brush(t, 1.15 * hum());
        D.hat(t, 0.34);
      }
      if ('x...x..xx...x..x'[s] === 'x') D.ride(t, (s % 4 ? 0.2 : 0.32) * hum());
      if (fill && bi === 7 && s >= 12) I.brush(t, 0.3 + (s - 12) * 0.14);
      // Two-feel in A, walking in the bridge and the solo
      const walk = lift || name === 'S',
        up = r + 7 <= 43;
      if (walk && s % 4 === 0) {
        const q = s / 4,
          m = split
            ? q % 2
              ? nr + (nr > r ? -1 : 1)
              : r
            : q === 0
              ? r
              : q === 1
                ? r + thirdUp
                : q === 2
                  ? up
                    ? r + fifth
                    : r + fifth - 12
                  : nr + (Math.random() < 0.5 ? 1 : -1);
        Bs.upright(t, m, 3.7 * S, (q % 2 ? 0.44 : 0.52) * hum());
      }
      if (!walk) {
        if (s === 0) Bs.upright(t, r, 6 * S, 0.52);
        else if (s === 8) Bs.upright(t, split ? r : r + fifth, 5.5 * S, 0.46);
        else if (s === (split ? 6 : 14)) Bs.upright(t, nr + (nr > r ? -1 : 1), 1.8 * S, 0.36);
      }
      for (const [cp, l] of split
        ? [
            [0, 7],
            [8, 6],
          ]
        : [
            [0, 9],
            [10, 5],
          ])
        if (cp === s) voice(c, 55).forEach((m, i) => K.keys(t + i * 0.018, m, l * S, (s % 8 ? 0.22 : 0.3) * hum()));
      if (lift && (s === 0 || (split && s === 8))) voice(c, 60).forEach(m => Cl.pad(t, m, (split ? 8 : 15) * S, 0.3));
      if (line && !soloing) for (const e of line) if (e.s === s) Tn.vibes(t, e.m, e.l * S, 0.5 * hum());
      if (name === 'S' && !soloing) {
        if (s === 0) tr._solo = bi % 4 === 3 ? [] : solo(tr, cs[bi], bar);
        for (const e of tr._solo || []) if (e.s === s && e.s % 8 !== 3) Tn.keys(t, e.m, e.l * S * 0.9, 0.34 * hum());
      }
      return;
    }
    // Intensity glides about one bar; each layer has its own window. A following band says for itself
    b.ix = b.ix === null ? b.ixTo : b.ix + (b.ixTo - b.ix) * 0.14;
    const p = b.parts,
      lv = p
        ? { comp: p.guitar, lead: p.soloing ? 0 : p.tune, extra: p.colour }
        : { comp: ramp(0.1, 0.45, b.ix), lead: ramp(0.3, 0.65, b.ix), extra: ramp(0.7, 1, b.ix) };
    for (const k in lv) {
      b.L[k].g.gain.setTargetAtTime(lv[k], t, p ? 0.05 : 0.12);
      b.L[k].r.gain.setTargetAtTime(lv[k], t, p ? 0.05 : 0.12);
    }
    const has = k => lv[k] > 0.01,
      duel = tr.feel === 'duel';
    if (bi === 0 && s === 0) D.crash(t, lift || si === 0 ? 0.26 : 0.17);
    // Drums
    if (duel ? s % 4 === 0 || (lift && s === 14) : 'x.....x.x.x....x'[s] === 'x' || (s === 4 && lift))
      D.thump(t, (s % 8 ? 0.66 : 0.76) * hum());
    if (!fill) {
      if (s === 4 || s === 12) D.snare(t, 0.56 * hum());
      else if (!duel && (s === 7 || s === 9 || s === 15)) D.snare(t, 0.13 * hum());
      if (duel) D.hat(t, (s % 4 === 2 ? 0.7 : s % 2 ? 0.24 : 0.34) * hum(), s % 4 === 2);
      else D.hat(t, (s % 4 === 0 ? 0.7 : s % 2 ? 0.3 : 0.5) * hum(), s === 14 && bi % 2 === 1);
    } else {
      if (s >= 12 || s === 10) {
        D.snare(t, 0.24 + (s - 10) * 0.065);
        if (s >= 12) D.tom(t, [190, 155, 122, 96][s - 12], 0.42);
      } else if (s % 2 === 0) D.snare(t, 0.44);
    }
    if (lift && s % 2 === 0 && !fill) D.ride(t, (s % 4 ? 0.18 : 0.26) * hum());
    // Bass
    if (duel) {
      if (s % 2 === 0) {
        const q = s % 8,
          m = split
            ? [r, r + 12, r + fifth, nr + (nr > r ? -1 : 1)][q / 2]
            : [r, r, r + 12, r, r + fifth, r + sev, r + 12, s < 8 ? r + fifth : nr + (nr > r ? -1 : 1)][s / 2];
        Bs.slap(t, m, 1.6 * S, (s % 4 ? 0.66 : 0.82) * hum(), s % 4 === 2 && m >= r + 12);
      } else if (s === 7 || s === 15) Bs.slap(t, r, 0.7 * S, 0.4);
    } else {
      const pat = split
        ? [
            [0, r, 2],
            [3, r, 1],
            [4, r + 12, 1, 1],
            [6, r + fifth, 2],
          ]
        : null;
      const list = pat
        ? pat.map(([a, m, l, p]) => [a + half * 8, m, l, p])
        : [
            [0, r, 2.4],
            [3, r, 0.8],
            [4, r + 12, 1, 1],
            [6, r, 1],
            [7, r + 12, 1, 1],
            [8, r, 2],
            [10, r + fifth, 1.5],
            [12, r + sev, 1, 1],
            [13, r + 12, 1, 1],
            [14, nr + (nr > r ? -1 : 1), 2],
          ];
      for (const [a, m, l, p] of list) if (a === s) Bs.slap(t, m, l * S * 0.9, (p ? 0.62 : 0.84) * hum(), p);
    }
    // Keys
    for (const [cp, l] of split
      ? [
          [0, 3],
          [6, 2],
          [8, 3],
          [14, 2],
        ]
      : duel
        ? [
            [0, 3],
            [3, 3],
            [6, 4],
            [11, 4],
          ]
        : [
            [0, 3],
            [6, 2],
            [11, 4],
          ])
      if (cp === s) voice(c, lift ? 57 : 55).forEach((m, i) => K.keys(t + i * 0.004, m, l * S, 0.3 * hum()));
    if (lift && (s === 0 || (split && s === 8))) voice(c, 64).forEach(m => Cl.pad(t, m, (split ? 8 : 15) * S, 0.48));
    // Chanks and shaker
    if (has('comp')) {
      const p = duel ? '..x...xx..x...x.' : 'x.xx..x.x.xx..x.';
      if (p[s] === 'x' && !fill)
        voice(c, 64)
          .slice(1)
          .forEach((m, i) => I.clav(t + i * 0.005, m, s % 4 === 2 ? 0.09 : 0.032, (s % 4 === 2 ? 0.62 : 0.46) * hum()));
      I.shaker(t, (s % 4 === 2 ? 0.2 : 0.09) * hum());
    }
    // Brass stabs and the tune
    if (has('lead')) {
      const hits =
        bi === 7
          ? [
              [8, 1],
              [11, 1],
              [14, 2],
            ]
          : lift
            ? bi % 2
              ? [
                  [10, 1],
                  [14, 2],
                ]
              : [[0, 2]]
            : bi % 4 === 3
              ? [
                  [10, 1],
                  [12, 3],
                ]
              : bi % 4 === 1 && !split
                ? [[14, 2]]
                : [];
      for (const [hs, l] of hits) if (hs === s) I.brass(t, voice(c, 58).slice(-3), l * S * 0.9, 0.66 * hum());
      if (line) for (const e of line) if (e.s === s) I.synth(t, e.m, e.l * S * 0.9, (duel ? 0.8 : 0.74) * hum());
    }
    if (has('extra')) {
      if (line)
        for (const e of line)
          if (e.s === s && e.l > 1) I.synth(t, third(e.s < 8 ? cs[bi][0] : cs[bi][1], e.m), e.l * S * 0.9, 0.6 * hum(), X.harm);
      if (s % 4 === 2) I.tamb(t, 0.5 * hum());
      const cg = { 3: 210, 6: 210, 7: 280, 11: 210, 14: 280, 15: 280 }[s];
      if (cg) I.conga(t, cg, 0.32 * hum());
    }
  }

  // Engine: firing frequency = rpm / 60 * order. Each voice is a row of data in js/voices.js
  const ENG = 0.17; // overall engine level against the music
  /** to: where it plays, the road unless it is a car of its own somewhere else */
  function engineRig(b, to = b.road) {
    const ac = b.ac,
      G = b.G,
      F = b.F,
      out = G(0, to),
      cab = F('lowpass', 12000, 0.4, out),
      verb = G(0, b.conv);
    out.connect(verb);
    const amp = G(1, cab),
      f2 = F('peaking', 1500, 1.4, amp),
      f1 = F('peaking', 400, 1.4, f2),
      lp = F('lowpass', 1000, 0.8, f1),
      hp = F('highpass', 60, 0.6, lp);
    const sh = ac.createWaveShaper(),
      pre = G(0.5, sh),
      trim = G(0.7, hp);
    sh.connect(trim);
    {
      const c = new Float32Array(257);
      for (let i = 0; i < 257; i++) {
        const x = i / 128 - 1;
        c[i] = Math.tanh(2.4 * x + 0.25 * x * x);
      }
      sh.curve = c;
      sh.oversample = '2x'; // no whine of its own at high revs
    }
    const osc = (to, v) => {
      const o = ac.createOscillator(),
        g = G(v, to);
      o.connect(g);
      o.start();
      return { o, g: g.gain };
    };
    const main = osc(pre, 0.6),
      s1 = osc(pre, 0),
      s2 = osc(pre, 0),
      lump = osc(amp.gain, 0);
    const src = ac.createBufferSource();
    src.buffer = b.noise;
    src.loop = true;
    src.start();
    const band = (type, f, q, to) => {
      const g = G(0, to),
        fl = F(type, f, q, g);
      src.connect(fl);
      return { g: g.gain, f: fl.frequency };
    };
    const intake = band('bandpass', 900, 1.6, amp),
      over = band('bandpass', 260, 1.1, cab),
      hiss = band('highpass', 3800, 0.7, cab),
      air = band('bandpass', 4000, 14, cab);
    const pop = osc(over.g, 0);
    pop.o.type = 'square';
    pop.o.frequency.value = 19;
    const whistle = osc(cab, 0);
    let voice = '',
      spool = 0,
      last = null;
    const waves = {};
    return {
      out,
      verb: verb.gain,
      on: false,
      set(p, t = ac.currentTime) {
        this.on = !!p.on;
        const to = (a, x, tau = 0.045) => glide(a, x, t, tau);
        if (!p.on) {
          to(out.gain, 0, 0.06);
          return;
        }
        const name = VOICES[p.voice] ? p.voice : 'four',
          V = VOICES[name];
        if (name !== voice) {
          voice = name;
          const N = 40,
            re = new Float32Array(N),
            im = new Float32Array(N);
          for (let k = 1; k < N; k++) im[k] = V.h(k);
          main.o.setPeriodicWave((waves[name] ||= ac.createPeriodicWave(re, im)));
          s1.o.type = 'sawtooth';
          s2.o.type = V.order > 2.5 ? 'triangle' : 'sawtooth';
          hp.frequency.setValueAtTime(V.hp, t);
        }
        const red = p.redline || 7500,
          rpm = Math.max(500, p.rpm || 0),
          k = Math.min(1.05, rpm / red),
          load = Math.min(1, Math.max(0, p.load || 0)),
          nitro = p.nitro ? 1 : 0,
          inside = p.inside ? 1 : 0,
          f = (rpm / 60) * V.order;
        const dt = last === null ? 0.1 : Math.max(0, Math.min(0.5, t - last));
        last = t;
        spool += (load * Math.min(1, k * 1.5) - spool) * (1 - Math.exp(-dt / 0.3));
        const idle = Math.max(0, 1 - k * 3.5),
          coast = load < 0.15 ? Math.min(1, Math.max(0, (k - 0.3) * 3)) * (1 - load / 0.15) : 0;
        to(main.o.frequency, f, 0.03);
        to(s1.o.frequency, f * V.sub[0][0], 0.03);
        to(s2.o.frequency, f * V.sub[1][0], 0.03);
        to(lump.o.frequency, f * V.lump[0], 0.03);
        to(s1.g, V.sub[0][1] * 0.6);
        to(s2.g, V.sub[1][1] * 0.6);
        to(lump.g, V.lump[1] * (1 + idle * 1.4));
        const rough = p.rough || 0, // a damaged engine misses beats and runs unevenly (js/dents.js)
          miss = rough > 0 && Math.random() < rough * 0.34 ? 1 - 0.85 * rough : 1;
        if (rough > 0) to(lump.g, V.lump[1] * (1 + idle * 1.4) + rough * 0.42);
        to(pre.gain, (0.34 + load * 0.22 * V.drive + nitro * 0.2) * miss, rough > 0 ? 0.014 : undefined);
        to(lp.frequency, V.lp[0] + (V.lp[1] - V.lp[0]) * (k * 0.55 + load * 0.45) * (1 - coast * 0.35) + nitro * 900);
        to(f1.frequency, V.f1[0] * (1 + k * 0.25));
        to(f1.gain, V.f1[1]);
        to(f2.frequency, V.f2[0] * (1 + k * 0.2));
        to(f2.gain, V.f2[1] * (0.4 + load * 0.6));
        to(intake.f, V.intake[0] + (V.intake[1] - V.intake[0]) * k);
        to(intake.g, load * load * (0.25 + 0.55 * k));
        to(over.f, 180 + k * 420);
        to(over.g, coast * 1.5);
        to(pop.g, coast * 1.5, 0.02);
        to(pop.o.frequency, 11 + Math.random() * 17, 0.02);
        const tb = Math.min(1, p.turbo || 0);
        to(whistle.o.frequency, 1900 + spool * 4200, 0.08);
        to(whistle.g, tb * spool * spool * 0.028, 0.06);
        to(air.f, 1900 + spool * 4200, 0.08);
        to(air.g, tb * spool * spool * 0.22, 0.06);
        to(hiss.g, nitro * 0.22);
        to(cab.frequency, inside ? 1800 : 12000, 0.1);
        // room: stepped back while another engine is being listened for
        const far = 1 - (p.room || 0);
        to(out.gain, ENG * V.gain * (0.5 + k * 0.3 + load * 0.35 + idle * 0.4 + nitro * 0.12) * (inside ? 1.05 : 1) * far, 0.05);
      },
    };
  }

  /** Somebody else's six, somewhere in the streets: distance, side, what stands between, and the walls it comes back off */
  function legendRig(b) {
    const ac = b.ac,
      { G, F } = b,
      pan = ac.createStereoPanner(),
      vol = G(0, pan),
      lp = F('lowpass', 3000, 0.5, vol),
      hp = F('highpass', 230, 0.6, lp),
      eng = engineRig(b, hp);
    pan.connect(b.road);
    // two slaps off high fronts, one to each side; in a tunnel they go round and round
    const taps = [
      [0.137, -0.75],
      [0.229, 0.75],
      [0.061, -0.3],
    ].map(([time, side]) => {
      const d = ac.createDelay(1),
        soft = F('lowpass', 2300, 0.4, d),
        back = G(0, soft),
        send = G(0, soft),
        p = ac.createStereoPanner();
      d.delayTime.value = time;
      p.pan.value = side;
      vol.connect(send);
      d.connect(back);
      d.connect(p);
      p.connect(b.road);
      return { send: send.gain, back: back.gain };
    });
    return {
      /** q: {on, level 0-1, rpm (0: switched off), load, pan, walls 0-1, behind, tunnel 0-1} */
      set(q, t = ac.currentTime) {
        const on = q.on && q.rpm > 0,
          v = on ? Math.min(1, Math.max(0, q.level)) : 0,
          wall = q.walls || 0,
          tun = q.tunnel || 0;
        eng.set({ on, voice: 'tonari', rpm: q.rpm, redline: 9500, load: q.load }, t);
        glide(vol.gain, v > 0.02 ? 0.36 + 2.1 * v ** 1.5 : 0, t, on ? 0.09 : 0.4);
        glide(pan.pan, 0.92 * (q.pan || 0), t, 0.12);
        glide(lp.frequency, (1600 + 8000 * v * v) * (1 - 0.35 * wall) * (q.behind ? 0.65 : 1), t, 0.15);
        taps.forEach((x, i) => {
          glide(x.send, i < 2 ? 0.16 + 0.34 * wall + 0.4 * tun : 0.55 * tun, t, 0.2);
          glide(x.back, i < 2 ? 0.22 + 0.16 * wall + 0.36 * tun : 0.5 * tun, t, 0.2);
        });
      },
    };
  }

  /** A damaged car: a knocking engine, a flapping tyre, a rim on the asphalt, a bumper dragged along, worn brakes, a gearbox that grates.
   *  One for your own car and one for the nearest other (js/dents.js `tell`) */
  function wreckRig(b) {
    const ac = b.ac,
      { G, F } = b,
      pan = ac.createStereoPanner(),
      out = G(0, pan),
      cab = F('lowpass', 9000, 0.5, out),
      src = ac.createBufferSource();
    pan.connect(b.road);
    src.buffer = b.noise;
    src.loop = true;
    src.start();
    // a short pulse, over and over: what opens a noise once a turn
    const N = 20,
      re = new Float32Array(N),
      im = new Float32Array(N);
    for (let k = 1; k < N; k++) re[k] = Math.exp(-k * k * 0.012);
    const beat = ac.createPeriodicWave(re, im),
      layer = (bands, mix = 1) => {
        const g = G(0, cab),
          depth = G(0, g.gain),
          o = ac.createOscillator();
        for (const [type, f, q, v] of bands) {
          const m = G(v * mix, g),
            x = F(type, f, q, m);
          src.connect(x);
        }
        o.setPeriodicWave(beat);
        o.connect(depth);
        o.start();
        return { g: g.gain, depth: depth.gain, f: o.frequency };
      };
    const knock = layer([
        ['bandpass', 780, 5, 1.4],
        ['bandpass', 2300, 6, 0.8],
      ]),
      flap = layer([
        ['lowpass', 210, 1.2, 1.5],
        ['bandpass', 900, 1.5, 0.5],
      ]),
      rim = layer([
        ['bandpass', 1900, 14, 2.2],
        ['bandpass', 3130, 18, 2.2],
        ['bandpass', 4700, 14, 1.5],
        ['bandpass', 520, 2, 0.5],
      ]),
      drag = layer([
        ['bandpass', 1250, 1.8, 0.9],
        ['bandpass', 3600, 7, 1.1],
      ]),
      gears = layer([
        ['bandpass', 1100, 7, 2],
        ['bandpass', 2700, 9, 1.6],
      ]);
    const cry = ac.createOscillator(),
      cry2 = ac.createOscillator(),
      cryG = G(0, cab);
    cry.type = 'triangle';
    cry.frequency.value = 2630;
    cry2.frequency.value = 3950;
    cry.connect(cryG);
    cry2.connect(cryG);
    cry.start();
    cry2.start();
    return {
      set(q, t = ac.currentTime) {
        const to = (a, x, tau = 0.06) => glide(a, x, t, tau),
          // at speed the beats run together into a steady noise
          put = (l, v, rate, steady) => {
            to(l.f, Math.max(0.5, rate), 0.05);
            to(l.g, v * steady);
            to(l.depth, v * (1 - steady * 0.6));
          };
        if (!q.on) {
          to(out.gain, 0, 0.06);
          return;
        }
        to(out.gain, q.vol * (q.inside ? 0.8 : 1));
        to(cab.frequency, (q.inside ? 2600 : 9000) * (0.35 + 0.65 * q.vol), 0.1);
        to(pan.pan, q.pan, 0.1);
        put(knock, q.rpm ? 0.34 * q.rough * q.rough : 0, Math.min(60, (q.rpm || 0) / 120), 0.1);
        put(flap, 0.62 * q.flap, q.rate, 0.12);
        put(rim, 0.22 * q.rim * (0.6 + 0.4 * q.speed), q.rate, 0.45);
        put(drag, 0.17 * q.drag * (0.6 + 0.4 * q.speed), 5.5 + 7 * q.speed, 0.6);
        to(cryG.gain, 0.02 * q.squeal, 0.08);
        to(cry.frequency, 2630 + 90 * q.speed, 0.2);
        if (q.grate > 0.25) {
          gears.f.setValueAtTime(46, t);
          gears.g.setValueAtTime(0.1 * q.grate, t);
          gears.depth.setValueAtTime(0.27 * q.grate, t);
          gears.g.setTargetAtTime(0, t + 0.1 + 0.12 * q.grate, 0.05);
          gears.depth.setTargetAtTime(0, t + 0.1 + 0.12 * q.grate, 0.05);
        }
      },
    };
  }

  /** A petrol pump under its roof (js/fuel-world.js): the motor up in the ceiling, petrol running into the tank, higher as it fills,
   *  the counter that clicks for each litre, and the nozzle: in, and shut */
  function pumpRig(b) {
    const ac = b.ac,
      { G, F } = b,
      pan = ac.createStereoPanner(),
      out = G(1, pan),
      cab = F('lowpass', 9000, 0.4, out),
      run = G(0, cab),
      src = ac.createBufferSource(),
      hums = [],
      hum = (type, f, v, cut) => {
        const o = ac.createOscillator();
        o.type = type;
        o.frequency.value = f;
        o.connect(F('lowpass', cut, 0.6, G(v, run)));
        o.start();
        hums.push([o.frequency, f]);
      },
      band = (type, f, q, v) => {
        const x = F(type, f, q, G(v, run));
        src.connect(x);
        return x.frequency;
      };
    pan.connect(b.road);
    src.buffer = b.noise;
    src.loop = true;
    src.playbackRate.value = 0.71;
    src.start();
    hum('triangle', 100, 0.1, 500); // the mains of Tokyo, twice over
    hum('sawtooth', 148.5, 0.045, 900);
    hum('sawtooth', 297.8, 0.018, 1500);
    band('bandpass', 620, 0.8, 0.13);
    const neck = band('bandpass', 420, 5, 0.42), // the air in the tank
      neck2 = band('bandpass', 1130, 7, 0.16);
    // a small hard knock: metal on metal, no chance numbers
    const knock = b.once((t, f, v, len) => {
      for (const [k, l] of [
        [1, 1],
        [2.76, 0.5],
        [5.4, 0.22],
      ]) {
        const o = b.own(ac.createOscillator()),
          g = G(0, cab);
        o.frequency.value = f * k;
        o.connect(g);
        g.gain.setValueAtTime(v * l, t);
        g.gain.exponentialRampToValueAtTime(0.0004, t + len / k ** 0.5);
        o.start(t);
        o.stop(t + len + 0.01);
      }
    });
    let was = false,
      count = 0;
    return {
      set(q, t = ac.currentTime) {
        const to = (a, x, tau) => glide(a, x, t, tau);
        if (q.on) {
          to(out.gain, q.vol * (q.inside ? 0.2 : 0.33), 0.08); // beside an engine that idles
          to(pan.pan, q.pan, 0.1);
          to(cab.frequency, q.inside ? 1500 : 9000, 0.1);
          to(neck, 380 + 620 * q.full ** 2, 0.1);
          to(neck2, 1050 + 1300 * q.full ** 2, 0.1);
          if (!was) {
            // the nozzle goes in, the lever is pulled, the motor picks up
            if (q.litres < 1) {
              knock(t, 340, 0.2, 0.09);
              knock(t + 0.13, 910, 0.13, 0.05);
            }
            for (const [a, f] of hums) {
              a.cancelScheduledValues(t);
              a.setValueAtTime(f * 0.45, t);
              a.setTargetAtTime(f, t + 0.1, 0.12);
            }
            count = Math.floor(q.litres);
          } else if (Math.floor(q.litres) > count) {
            count = Math.floor(q.litres);
            knock(t, count % 10 ? 2350 : 1760, count % 10 ? 0.05 : 0.1, count % 10 ? 0.03 : 0.12); // each tenth rings
          }
          to(run.gain, 1, 0.1);
        } else if (was) {
          // shut: the lever springs back, the motor runs down
          to(run.gain, 0, 0.07);
          for (const [a, f] of hums) a.setTargetAtTime(f * 0.5, t, 0.2);
          if (!q.hush) {
            knock(t, 620, 0.24, 0.07);
            knock(t + 0.24, 300, 0.16, 0.11);
          }
        }
        was = q.on;
      },
    };
  }

  /** Water under the wheels (js/splash.js): a deep hiss against the floor, spray over it, and the thump of a wheel going in */
  function waterRig(b) {
    const ac = b.ac,
      { G, F } = b,
      pan = ac.createStereoPanner(),
      out = G(1, pan),
      cab = F('lowpass', 11000, 0.4, out),
      src = ac.createBufferSource(),
      band = (type, f, q, to) => {
        const g = G(0, to),
          x = F(type, f, q, g);
        src.connect(x);
        return { g: g.gain, f: x.frequency };
      };
    pan.connect(b.road);
    src.buffer = b.noise;
    src.loop = true;
    src.playbackRate.value = 0.83; // not the tyres' own noise again
    src.start();
    const floor = band('bandpass', 260, 0.9, cab),
      rush = band('bandpass', 950, 0.7, cab),
      hiss = band('highpass', 3400, 0.5, cab),
      thump = band('lowpass', 150, 1.4, cab);
    return {
      set(q, t = ac.currentTime) {
        const to = (a, x, tau) => glide(a, x, t, tau),
          w = q.on ? q.rush : 0,
          tau = q.on ? 0.03 : 0.11; // it comes at once and drains away
        to(cab.frequency, q.inside ? 2300 : 11000, 0.1);
        to(pan.pan, q.pan || 0, 0.05);
        to(floor.g, 0.95 * w * (q.inside ? 1.25 : 1), tau);
        to(floor.f, 210 + 190 * q.speed, 0.1);
        to(rush.g, 0.62 * w, tau);
        to(rush.f, 700 + 900 * q.speed, 0.1);
        to(hiss.g, 0.2 * w * w, tau * 1.6);
        if (q.hit > 0.05) {
          thump.g.cancelScheduledValues(t);
          thump.g.setTargetAtTime(1.5 * Math.min(1, q.hit), t, 0.008);
          thump.g.setTargetAtTime(0, t + 0.045, 0.06);
        }
      },
    };
  }

  /** A typhoon: a deep roar that swells with each gust, a howl round the pillars that climbs with it, and a rush from the side it hits */
  function galeRig(b) {
    const ac = b.ac,
      { G, F } = b,
      pan = ac.createStereoPanner(),
      out = G(1, pan),
      cab = F('lowpass', 9000, 0.4, out),
      src = ac.createBufferSource(),
      band = (type, f, q) => {
        const g = G(0, cab),
          x = F(type, f, q, g);
        src.connect(x);
        return { g: g.gain, f: x.frequency };
      };
    pan.connect(b.road);
    src.buffer = b.noise;
    src.loop = true;
    src.playbackRate.value = 0.61;
    src.start();
    const roar = band('lowpass', 210, 0.6),
      howl = band('bandpass', 520, 9),
      whine = band('bandpass', 1150, 16),
      rush = band('bandpass', 1900, 0.6);
    return {
      set(q, t = ac.currentTime) {
        const to = (a, x, tau) => glide(a, x, t, tau),
          k = q.on ? q.k : 0,
          g = q.on ? q.gust : 0,
          hit = k * (q.on ? q.hit : 0);
        to(pan.pan, Math.max(-0.7, Math.min(0.7, (q.pan || 0) * 0.7)), 0.3);
        to(cab.frequency, q.inside ? 2600 : 9000, 0.1);
        to(roar.g, k * (0.5 + g * 0.9), 0.35);
        to(roar.f, 150 + g * 190, 0.3);
        to(howl.g, k * k * (0.12 + g * 0.55), 0.3);
        to(howl.f, 380 + g * 330, 0.4);
        to(whine.g, hit * 0.4, 0.2);
        to(whine.f, 900 + g * 620, 0.3);
        to(rush.g, hit * 0.34, 0.12);
      },
    };
  }

  /**
   * Real handling (js/real-ui.js): a locked tyre howls, low and rough, and sinks as the car slows; a spinning one rasps higher the faster it
   * turns; anti-lock brakes hammer in the pedal, about fifteen times a second, felt more than heard from inside
   */
  function tyreRig(b) {
    const ac = b.ac,
      { G, F } = b,
      out = G(1, b.road),
      cab = F('lowpass', 8000, 0.5, out),
      src = ac.createBufferSource(),
      tone = (type, f, to) => {
        const o = ac.createOscillator();
        o.type = type;
        o.frequency.value = f;
        o.connect(to);
        o.start();
        return o;
      },
      band = (f, q, v, to) => {
        const g = G(v, to),
          x = F('bandpass', f, q, g);
        src.connect(x);
        return x;
      };
    src.buffer = b.noise;
    src.loop = true;
    // locked: two bands and a rough tone that wavers
    const lockG = G(0, cab),
      body = F('bandpass', 760, 2.2, G(0.5, lockG)),
      howl = tone('sawtooth', 640, body),
      howl2 = tone('sawtooth', 655, body),
      lockA = band(780, 7, 1.7, lockG),
      lockB = band(1980, 9, 0.9, lockG),
      grain = band(300, 0.9, 0.55, lockG),
      waver = G(34);
    tone('sine', 17, waver);
    waver.connect(howl.detune);
    waver.connect(howl2.detune);
    // spinning: narrow bands that climb, opened and shut by the tread
    const spinG = G(0, cab),
      flutter = G(0.35, spinG),
      depth = G(0.28, flutter.gain),
      tread = tone('triangle', 24, depth),
      spinA = band(1150, 10, 1.9, flutter),
      spinB = band(2500, 12, 1, flutter);
    // anti-lock: each stroke a thump and a click
    const absG = G(0, out),
      gate = G(0, absG),
      thump = F('lowpass', 190, 2, G(1.6, gate)),
      tick = F('bandpass', 1500, 2.5, G(0.5, gate)),
      N = 16,
      re = new Float32Array(N),
      im = new Float32Array(N);
    src.connect(thump);
    src.connect(tick);
    for (let k = 1; k < N; k++) re[k] = Math.exp(-k * k * 0.03) * 0.5;
    const beat = ac.createOscillator();
    beat.setPeriodicWave(ac.createPeriodicWave(re, im));
    beat.frequency.value = 15;
    beat.connect(gate.gain);
    beat.start();
    src.start();
    return {
      set(q, t = ac.currentTime) {
        const to = (a, x, tau = 0.04) => glide(a, x, t, tau);
        if (!q.on) {
          for (const g of [lockG, spinG, absG]) to(g.gain, 0, 0.06);
          return;
        }
        const v = Math.min(1, q.v / 40),
          dry = 1 - 0.7 * q.rain;
        to(cab.frequency, q.inside ? 2700 : 8000 - 4200 * q.rain, 0.1);
        to(lockG.gain, 0.25 * q.lock * dry * (0.65 + 0.35 * v), q.lock > 0.1 ? 0.03 : 0.07);
        const f = 470 + 290 * v;
        to(howl.frequency, f);
        to(howl2.frequency, f * 1.021);
        to(body.frequency, f * 1.25);
        to(lockA.frequency, f * 1.2);
        to(lockB.frequency, f * 2.9);
        to(grain.frequency, 220 + 240 * v);
        to(spinG.gain, 0.6 * q.spin ** 0.7 * dry, q.spin > 0.05 ? 0.04 : 0.09);
        to(spinA.frequency, 950 + 620 * q.spin);
        to(spinB.frequency, 2100 + 1200 * q.spin);
        to(tread.frequency, 18 + 34 * q.spin, 0.08);
        to(absG.gain, q.abs * (q.inside ? 1.1 : 0.62), q.abs ? 0.02 : 0.05);
        to(beat.frequency, 12.5 + 4 * v, 0.1);
      },
    };
  }
  // Tyre squeal: two narrow noise bands and a soft wavering tone
  /** The siren of the nearest police car: one voice that climbs and falls about every four seconds, through a small horn */
  function sirenRig(b) {
    const ac = b.ac,
      { G, F } = b,
      pan = ac.createStereoPanner(),
      out = G(0, pan),
      far = F('lowpass', 2400, 0.4, out),
      horn = F('bandpass', 950, 0.9, far),
      sweep = G(200);
    pan.connect(b.road);
    const o = ac.createOscillator(),
      o2 = ac.createOscillator(),
      wave = ac.createOscillator(),
      low = G(0.4, horn);
    o.type = 'sawtooth';
    o2.type = 'triangle';
    o.frequency.value = o2.frequency.value = 640;
    o2.detune.value = 7;
    wave.frequency.value = 0.24;
    wave.connect(sweep);
    sweep.connect(o.frequency);
    sweep.connect(o2.frequency);
    o.connect(low);
    o2.connect(horn);
    for (const x of [o, o2, wave]) x.start();
    return {
      set(q, t = ac.currentTime) {
        const v = q.on ? Math.min(1.2, q.vol) : 0;
        glide(out.gain, v * 0.085, t, q.on ? 0.12 : 0.05);
        glide(pan.pan, q.pan, t, 0.1);
        glide(far.frequency, 700 + 2600 * v, t, 0.15);
        glide(o.detune, 1731 * Math.log(q.pitch), t, 0.12);
        glide(o2.detune, 7 + 1731 * Math.log(q.pitch), t, 0.12);
      },
    };
  }
  /** The Interceptor's siren: a quick yelp, higher and through a narrower horn, so that you know by ear which car is behind you */
  function yelpRig(b) {
    const ac = b.ac,
      { G, F } = b,
      pan = ac.createStereoPanner(),
      out = G(0, pan),
      far = F('lowpass', 3000, 0.4, out),
      horn = F('bandpass', 1250, 1.6, far),
      sweep = G(310);
    pan.connect(b.road);
    const o = ac.createOscillator(),
      o2 = ac.createOscillator(),
      wave = ac.createOscillator(),
      low = G(0.3, horn);
    o.type = 'square';
    o2.type = 'sawtooth';
    o.frequency.value = o2.frequency.value = 930;
    o2.detune.value = -9;
    wave.type = 'sawtooth'; // climbs, and drops back at once
    wave.frequency.value = 2.9;
    wave.connect(sweep);
    sweep.connect(o.frequency);
    sweep.connect(o2.frequency);
    o.connect(low);
    o2.connect(horn);
    for (const x of [o, o2, wave]) x.start();
    return {
      set(q, t = ac.currentTime) {
        const v = q.on ? Math.min(1.2, q.vol) : 0;
        glide(out.gain, v * 0.105, t, q.on ? 0.12 : 0.05);
        glide(pan.pan, q.pan, t, 0.1);
        glide(far.frequency, 900 + 2900 * v, t, 0.15);
        glide(o.detune, 1731 * Math.log(q.pitch), t, 0.12);
        glide(o2.detune, -9 + 1731 * Math.log(q.pitch), t, 0.12);
      },
    };
  }
  /** One long blast of a heavy unit's air horn: two low reeds a little apart, a second and a half. pan -1..1, v 0..1 */
  const hornBlast = (b, ...a) => b.once(blast)(b, ...a);
  function blast(b, pan = 0, v = 1, t = b.ac.currentTime) {
    const ac = b.ac,
      p = b.own(ac.createStereoPanner()),
      g = b.G(0, p),
      f = b.F('lowpass', 1500, 0.7, g),
      LEN = 1.5;
    p.pan.value = pan;
    p.connect(b.road);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16 * v, t + 0.07);
    g.gain.setValueAtTime(0.16 * v, t + LEN - 0.22);
    g.gain.linearRampToValueAtTime(0, t + LEN);
    f.frequency.setValueAtTime(700, t);
    f.frequency.linearRampToValueAtTime(1700, t + 0.12);
    for (const [hz, type, cents] of [
      [147, 'sawtooth', -6],
      [185, 'sawtooth', 5],
      [294, 'square', 0],
    ]) {
      const o = b.own(ac.createOscillator()),
        og = b.G(type === 'square' ? 0.18 : 0.5, f);
      o.type = type;
      o.frequency.setValueAtTime(hz * 0.97, t); // the reeds come up to their note
      o.frequency.linearRampToValueAtTime(hz, t + 0.1);
      o.detune.value = cents;
      o.connect(og);
      o.start(t);
      o.stop(t + LEN + 0.05);
    }
  }
  /** A helicopter some way up: filtered noise and a low tone, beaten by the blades eleven times a second */
  function rotorRig(b) {
    const ac = b.ac,
      { G, F } = b,
      pan = ac.createStereoPanner(),
      out = G(0, pan),
      chop = G(0.5, out),
      low = F('lowpass', 420, 0.7, chop),
      src = ac.createBufferSource(),
      tone = ac.createOscillator(),
      blades = ac.createOscillator(),
      depth = G(0.45),
      soft = G(0.35, low);
    pan.connect(b.road);
    src.buffer = b.noise;
    src.loop = true;
    src.connect(low);
    tone.type = 'triangle';
    tone.frequency.value = 58;
    tone.connect(soft);
    blades.frequency.value = 11;
    blades.connect(depth);
    depth.connect(chop.gain);
    for (const x of [src, tone, blades]) x.start();
    return {
      set(q, t = ac.currentTime) {
        glide(out.gain, q.on ? q.vol * 0.3 : 0, t, 0.25);
        glide(pan.pan, q.pan || 0, t, 0.2);
        glide(low.frequency, 240 + 420 * (q.on ? q.vol : 0), t, 0.3);
      },
    };
  }
  function skidRig(b) {
    const ac = b.ac,
      G = b.G,
      F = b.F,
      out = G(0, b.road),
      lp = F('lowpass', 5200, 0.5, out);
    const src = ac.createBufferSource();
    src.buffer = b.noise;
    src.loop = true;
    src.start();
    const bp = (f, q, v) => {
      const g = G(v, lp),
        fl = F('bandpass', f, q, g);
      src.connect(fl);
      return fl;
    };
    const a = bp(1050, 14, 1.6),
      c = bp(1580, 18, 1.1);
    const tg = G(0.09, lp),
      o = ac.createOscillator();
    o.type = 'triangle';
    o.frequency.value = 940;
    o.connect(tg);
    o.start();
    const lfo = ac.createOscillator(),
      depth = G(28);
    lfo.frequency.value = 11;
    lfo.connect(depth);
    depth.connect(o.detune);
    lfo.start();
    return {
      out,
      set(x, rain = 0, t = ac.currentTime) {
        x = Math.min(1, Math.max(0, x || 0));
        rain = Math.min(1, Math.max(0, rain));
        const k = 1 - rain * 0.25,
          to = (p, v, tau = 0.04) => glide(p, v, t, tau);
        to(a.frequency, (960 + x * 170) * k);
        to(c.frequency, (1450 + x * 240) * k);
        to(a.Q, 14 - rain * 10);
        to(c.Q, 18 - rain * 14);
        to(o.frequency, (870 + x * 140) * k);
        to(tg.gain, 0.09 * (1 - rain * 0.85));
        to(lp.frequency, 5200 - rain * 2600);
        to(out.gain, x > 0.01 ? x ** 1.3 * 0.65 * (1 - rain * 0.55) : 0, x > 0.01 ? 0.035 : 0.07);
      },
    };
  }

  // One-shot effects. Pitched ones use the pentatonic of the current tune.
  const KEYS = [0, 3, 5];
  function sfxPlay(b, ...a) {
    b.fx ||= b.G(1.6, b.master); // stays, so it is made outside once()
    b.once(effect)(b, ...a);
  }
  function effect(b, tr, name, v = 1, t = b.ac.currentTime + 0.005) {
    const ac = b.ac,
      { G, F, own } = b,
      out = b.fx,
      key = tr.key ?? KEYS[TRACKS.indexOf(tr)] ?? 0;
    const pent = (d, base = 72) => base + key - (key > 6 ? 12 : 0) + [0, 2, 4, 7, 9][((d % 5) + 5) % 5] + 12 * Math.floor(d / 5);
    // One oscillator stepping through notes: [midi, seconds, level]
    const tune = (notes, type, vol, decay = 0.09, cut = 6000, at = t, glide = 0) => {
      const o = own(ac.createOscillator()),
        lp = F('lowpass', cut, 0.7),
        g = G(0, out);
      o.type = type;
      o.connect(lp);
      lp.connect(g);
      let x = at;
      g.gain.setValueAtTime(0, x);
      for (const [m, d, l = 1] of notes) {
        if (m !== null) {
          if (glide && x > at) o.frequency.setTargetAtTime(hz(m), x, glide);
          else o.frequency.setValueAtTime(hz(m), x);
          g.gain.setTargetAtTime(vol * l, x, 0.003);
          g.gain.setTargetAtTime(0, x + 0.012, decay);
        } else g.gain.setTargetAtTime(0, x, 0.01);
        x += d;
      }
      g.gain.setTargetAtTime(0, x + decay, 0.03);
      o.start(at);
      o.stop(x + decay * 6 + 0.05);
    };
    // Filtered noise with a frequency sweep
    const air = (at, len, type, f0, f1, q, vol, attack = 0.004, pan) => {
      const s = own(ac.createBufferSource()),
        fl = F(type, f0, q),
        g = G(0);
      s.buffer = b.noise;
      s.connect(fl);
      fl.connect(g);
      if (pan === undefined) g.connect(out);
      else {
        const p = own(ac.createStereoPanner());
        p.pan.setValueAtTime(pan * 0.2, at);
        p.pan.linearRampToValueAtTime(pan, at + len);
        g.connect(p);
        p.connect(out);
      }
      fl.frequency.setValueAtTime(f0, at);
      fl.frequency.exponentialRampToValueAtTime(f1, at + len);
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(vol, at + attack);
      g.gain.exponentialRampToValueAtTime(0.0005, at + len);
      s.start(at, Math.random() * 0.4);
      s.stop(at + len + 0.02);
    };
    const thud = (at, f0, f1, len, vol) => {
      const o = own(ac.createOscillator()),
        g = G(0, out);
      o.connect(g);
      o.frequency.setValueAtTime(f0, at);
      o.frequency.exponentialRampToValueAtTime(f1, at + len * 0.6);
      g.gain.setValueAtTime(vol, at);
      g.gain.exponentialRampToValueAtTime(0.001, at + len);
      o.start(at);
      o.stop(at + len + 0.02);
    };
    const a = Math.min(1.5, Math.max(0, v));
    switch (name) {
      case 'thunder': // far away: three slow low rolls
        air(t, 1.4, 'lowpass', 260, 90, 0.6, 0.2 * a, 0.35);
        air(t + 0.7, 1.5, 'lowpass', 190, 60, 0.7, 0.24 * a, 0.4);
        air(t + 1.6, 1.5, 'lowpass', 140, 45, 0.7, 0.14 * a, 0.3);
        break;
      case 'shift':
        thud(t, 150, 60, 0.09, 0.14 * a);
        air(t, 0.035, 'bandpass', 2400, 1500, 1.5, 0.13 * a);
        air(t + 0.055, 0.03, 'bandpass', 1400, 900, 2, 0.08 * a);
        break;
      case 'blowoff':
        air(t, 0.12, 'bandpass', 5200, 2600, 1.2, 0.13 * a, 0.008);
        air(t + 0.1, 0.09, 'bandpass', 3400, 1900, 2, 0.08 * a, 0.01);
        air(t + 0.17, 0.09, 'bandpass', 2700, 1500, 2, 0.05 * a, 0.01);
        air(t + 0.23, 0.12, 'bandpass', 2200, 1100, 2, 0.03 * a, 0.01);
        break;
      case 'flutter': // a big turbo with nowhere to go when the gas is let go: quick chops, falling away
        for (let i = 0; i < 7; i++)
          air(t + i * 0.052, 0.045, 'bandpass', 3300 - i * 240, 1500 - i * 110, 1.8, (0.17 - i * 0.019) * a, 0.005);
        break;
      case 'backfire':
        [0, 0.07 + Math.random() * 0.04, 0.17].forEach((d, i) => {
          air(t + d, 0.07, 'lowpass', 2600, 300, 0.8, (0.32 - i * 0.08) * a, 0.002);
          thud(t + d, 120, 45, 0.08, (0.2 - i * 0.05) * a);
        });
        break;
      case 'hit':
        thud(t, 140, 36, 0.32, 0.42 * a);
        air(t, 0.22, 'lowpass', 3000, 250, 0.7, 0.34 * a, 0.002);
        air(t + 0.015, 0.12, 'bandpass', 1700, 800, 3, 0.14 * a);
        break;
      case 'gutter':
        // two wheels running in a drain: low and gritty, again and again while hooked
        air(t, 0.24, 'bandpass', 210, 170, 3.5, 0.2 * a, 0.03);
        air(t, 0.2, 'lowpass', 520, 300, 0.8, 0.12 * a, 0.02);
        break;
      case 'scrape':
        air(t, 0.34, 'bandpass', 2600, 1900, 5, 0.17 * a, 0.03);
        air(t, 0.3, 'bandpass', 900, 600, 2, 0.1 * a, 0.02);
        break;
      case 'nitro':
        air(t, 0.7, 'bandpass', 500, 4800, 1.2, 0.2 * a, 0.25);
        thud(t, 110, 50, 0.25, 0.2 * a);
        tune(
          [
            [pent(0, 48), 0.1],
            [pent(3, 48), 0.1],
            [pent(5, 48), 0.3],
          ],
          'sawtooth',
          0.045 * a,
          0.16,
          1800,
          t,
          0.06,
        );
        break;
      // Slide boost: a muted vibraphone note for each step stored, one higher each time, and a breath of air for the push
      case 'charge1':
        tune([[pent(0), 0.1]], 'sine', 0.055 * a, 0.14, 3200);
        break;
      case 'charge2':
        tune([[pent(2), 0.1]], 'sine', 0.055 * a, 0.16, 3600);
        break;
      case 'charge3':
        tune(
          [
            [pent(4), 0.07],
            [pent(6), 0.1],
          ],
          'sine',
          0.05 * a,
          0.18,
          4200,
        );
        break;
      case 'boost':
        air(t, 0.55, 'bandpass', 420, 2100, 0.9, 0.09 * a, 0.14);
        thud(t, 96, 52, 0.2, 0.09 * a);
        tune(
          [
            [pent(0, 60), 0.05],
            [pent(2, 60), 0.05],
            [pent(4, 60), 0.2],
          ],
          'triangle',
          0.026 * a,
          0.18,
          1700,
          t + 0.03,
        );
        break;
      case 'near':
        air(t, 0.34, 'bandpass', 2600, 600, 1.6, 0.2 * a, 0.09, Math.random() < 0.5 ? -1 : 1);
        break;
      case 'chime':
        // the two soft bells of an old speed warning
        [88, 84].forEach((m, i) => tune([[m, 0.3]], 'sine', 0.05 * a, 0.16, 5000, t + i * 0.34));
        break;
      case 'count':
        tune([[pent(0), 0.2]], 'square', 0.075 * a, 0.07, 2600);
        tune([[pent(0, 60), 0.2]], 'triangle', 0.1 * a, 0.07);
        break;
      case 'go':
        for (const [d, l] of [
          [0, 0.08],
          [2, 0.06],
          [3, 0.05],
        ])
          tune([[pent(d + 5), 0.42]], 'square', l * a, 0.2, 3600);
        thud(t, 130, 50, 0.18, 0.14 * a);
        break;
      case 'skill': {
        const d = Math.min(12, Math.max(0, Math.round((v - 1) * 5)));
        tune(
          [
            [pent(d + 2), 0.045],
            [pent(d + 4), 0.08],
          ],
          'triangle',
          0.13,
          0.05,
        );
        break;
      }
      case 'tier': // the skill chain has reached a new step: a chord that opens a little higher each time
        [0, 2, 4, 6].forEach((d, i) => tune([[pent(d + Math.min(5, v)), 0.34 - i * 0.03]], 'triangle', 0.075, 0.22, 5200, t + i * 0.035));
        thud(t, 120, 48, 0.2, 0.1);
        break;
      case 'level': // a new driver level (js/skills-ui.js): up through the chord, and the top note rings on
        [0, 2, 4, 5, 7].forEach((d, i) => tune([[pent(d), i > 3 ? 1.1 : 0.3]], 'triangle', 0.085, 0.24, 6000, t + i * 0.085));
        tune([[pent(9), 1.3]], 'sine', 0.045, 0.4, 7000, t + 0.36);
        thud(t, 110, 42, 0.3, 0.12);
        break;
      case 'learn': // a neon tube catches: two dull flickers, then its note
        thud(t, 220, 160, 0.03, 0.05);
        thud(t + 0.09, 220, 160, 0.03, 0.05);
        [0, 4, 7].forEach((d, i) => tune([[pent(d), 0.5]], 'triangle', 0.07, 0.3, 5200, t + 0.2 + i * 0.045));
        break;
      case 'dropped': // and it is gone: three notes down
        tune(
          [
            [pent(4), 0.07],
            [pent(2), 0.07],
            [pent(-1), 0.24],
          ],
          'triangle',
          0.1,
          0.14,
          1400,
        );
        break;
      case 'clack': // a pointer over a stud
        air(t, 0.03, 'bandpass', 2600, 1700, 6, 0.5 * v);
        tune([[pent(4, 84), 0.02]], 'square', 0.035 * v, 0.012, 3800);
        break;
      case 'rattle': // balls in a wooden drum
        for (let i = 0; i < 4; i++) {
          air(t + i * 0.033, 0.035, 'bandpass', 900 + 700 * Math.random(), 500, 4, 0.32 * v);
          tune([[pent(i, 60), 0.015]], 'triangle', 0.05 * v, 0.015, 1800, t + i * 0.033);
        }
        break;
      case 'handbell':
        tune(
          [
            [pent(5, 84), 0.07],
            [pent(5, 84), 0.07],
          ],
          'triangle',
          0.16 * v,
          0.14,
          9000,
        );
        tune(
          [
            [pent(10, 84), 0.07],
            [pent(10, 84), 0.07],
          ],
          'sine',
          0.09 * v,
          0.2,
          12000,
        );
        break;
      case 'bank':
        tune(
          [
            [pent(0), 0.06],
            [pent(2), 0.06],
            [pent(3), 0.06],
            [pent(5), 0.06],
            [pent(7), 0.2],
          ],
          'triangle',
          0.14 * a,
          0.08,
        );
        tune(
          [
            [pent(5, 84), 0.06],
            [pent(7, 84), 0.25],
          ],
          'sine',
          0.04 * a,
          0.12,
          9000,
          t + 0.2,
        );
        break;
      case 'cash':
        tune(
          [
            [pent(3, 84), 0.055],
            [pent(5, 84), 0.14],
          ],
          'square',
          0.045 * a,
          0.07,
          7000,
        );
        air(t, 0.03, 'highpass', 7000, 7000, 0.7, 0.06 * a);
        break;
      case 'buy':
        tune(
          [
            [pent(3, 84), 0.06],
            [pent(5, 84), 0.09],
            [pent(3, 84), 0.06],
            [pent(7, 84), 0.2],
          ],
          'square',
          0.04 * a,
          0.07,
          7000,
        );
        tune([[pent(0, 60), 0.5]], 'triangle', 0.14 * a, 0.2);
        tune([[pent(2, 60), 0.5]], 'triangle', 0.09 * a, 0.2);
        air(t, 0.12, 'highpass', 5000, 8000, 0.7, 0.07 * a);
        break;
      case 'pcerror': // the onboard computer (js/laptop.js): a small speaker, two notes at once
        for (const [n, l] of [
          [76, 0.6],
          [69, 0.5],
          [57, 0.35],
        ])
          tune([[n, 0.34]], 'triangle', 0.16 * l * a, 0.13, 3200);
        air(t, 0.02, 'bandpass', 2600, 1900, 3, 0.1 * a, 0.001);
        break;
      case 'pcfault': // the same speaker, something is nearly gone
        tune(
          [
            [81, 0.11],
            [null, 0.05],
            [81, 0.11],
            [null, 0.05],
            [74, 0.26],
          ],
          'square',
          0.055 * a,
          0.08,
          2400,
        );
        break;
      case 'pcboot': // a disk turning up, its head, one beep
        air(t, 0.9, 'bandpass', 380, 1500, 5, 0.05 * a, 0.4);
        for (const d of [0.95, 1.05, 1.1, 1.3, 1.36, 1.42]) thud(t + d, 420, 260, 0.02, 0.05 * a);
        tune([[88, 0.09]], 'square', 0.03 * a, 0.05, 3000, t + 1.6);
        break;
      case 'flash': // a switch on the dashboard
        air(t, 0.018, 'bandpass', 3400, 2600, 2, 0.2 * a, 0.001);
        thud(t, 210, 120, 0.03, 0.1 * a);
        break;
      case 'deny':
        tune(
          [
            [pent(1, 48), 0.1],
            [null, 0.03],
            [pent(0, 48), 0.16],
          ],
          'square',
          0.09 * a,
          0.07,
          900,
        );
        break;
      case 'move':
        tune([[pent(3, 72), 0.03]], 'triangle', 0.07 * a, 0.015);
        break;
      case 'ok':
        tune(
          [
            [pent(0), 0.06],
            [pent(3), 0.09],
          ],
          'triangle',
          0.12 * a,
          0.05,
        );
        break;
      case 'back':
        tune(
          [
            [pent(3), 0.06],
            [pent(0), 0.09],
          ],
          'triangle',
          0.1 * a,
          0.05,
        );
        break;
      case 'chirp': // one short whoop of a siren
        tune(
          [
            [62, 0.05],
            [79, 0.16],
            [64, 0.14],
          ],
          'sawtooth',
          0.11 * a,
          0.08,
          2200,
          t,
          0.05,
        );
        break;
      case 'heart': // two soft thumps, felt more than heard
        tune([[33, 0.09]], 'sine', 0.34 * a, 0.09, 260, t);
        tune([[30, 0.1]], 'sine', 0.24 * a, 0.12, 220, t + 0.2);
        break;
      case 'pulse': // a short pulse: a low swell that drops away
        air(t, 0.5, 'bandpass', 1500, 180, 3, 0.2 * a, 0.03);
        tune(
          [
            [45, 0.12],
            [33, 0.3],
          ],
          'sine',
          0.2 * a,
          0.2,
          700,
          t,
        );
        break;
      case 'radio': // squelch opens, a few clipped syllables of nothing, squelch shuts
        air(t, 0.05, 'bandpass', 2400, 2400, 0.8, 0.13 * a, 0.002);
        for (let i = 0; i < 5; i++)
          air(t + 0.09 + i * 0.085, 0.06, 'bandpass', 700 + ((i * 7) % 5) * 260, 900 + ((i * 3) % 4) * 220, 5, 0.17 * a, 0.012);
        air(t + 0.54, 0.09, 'highpass', 2200, 3200, 0.8, 0.1 * a, 0.002);
        break;
      case 'trap':
        air(t, 0.022, 'bandpass', 4200, 4200, 1.2, 0.3 * a, 0.001);
        air(t + 0.065, 0.028, 'bandpass', 2600, 2600, 1.5, 0.24 * a, 0.001);
        air(t + 0.1, 0.16, 'bandpass', 1100, 2300, 6, 0.06 * a, 0.02);
        tune([[pent(5, 84), 0.15]], 'sine', 0.03 * a, 0.08, 9000, t + 0.02);
        break;
      case 'win': {
        const e = 30 / tr.bpm,
          run = d => [
            [pent(d, 60), e],
            [pent(d, 60), e * 0.5],
            [pent(d, 60), e * 0.5],
            [pent(d + 1, 60), e],
            [pent(d + 2, 60), e * 4],
          ];
        for (const [d, l] of [
          [0, 0.075],
          [2, 0.055],
          [3, 0.05],
        ])
          tune(run(d), 'sawtooth', l * a, 0.42, 2800);
        tune(
          [
            [pent(0, 36), e * 2],
            [pent(3, 36), e],
            [pent(0, 36), e * 4],
          ],
          'triangle',
          0.2 * a,
          0.4,
        );
        air(t + e * 3, 0.8, 'highpass', 6000, 6000, 0.6, 0.08 * a);
        break;
      }
      case 'tick': // metal cooling: two tiny clicks
        air(t, 0.018, 'bandpass', 4200, 3600, 6, 0.05 * a, 0.001, 0.3);
        air(t + 0.11 + Math.random() * 0.2, 0.014, 'bandpass', 3100, 2800, 7, 0.035 * a, 0.001, 0.3);
        break;
      case 'gust': // wind over a parapet
        air(t, 3.2, 'bandpass', 320, 640, 1.6, 0.09 * a, 1.4, -0.5);
        air(t + 0.6, 2.8, 'bandpass', 700, 420, 3, 0.04 * a, 1.2, 0.5);
        break;
      case 'cheer': // a small crowd behind a rail: two rising voices of noise, and a few claps
        air(t, 1.5, 'bandpass', 620, 1150, 1.1, 0.2 * a, 0.22, -0.4);
        air(t + 0.08, 1.7, 'bandpass', 900, 1700, 1.4, 0.13 * a, 0.3, 0.45);
        for (let i = 0; i < 9; i++) air(t + 0.15 + i * 0.13 + Math.random() * 0.05, 0.05, 'bandpass', 1900, 1500, 0.9, 0.09 * a, 0.002);
        break;
      case 'lose': {
        const e = (30 / tr.bpm) * 1.3;
        tune(
          [
            [pent(4, 60), e],
            [pent(3, 60), e],
            [pent(2, 60), e],
            [pent(0, 60) - 1, e * 0.6],
            [pent(0, 60), e * 2.4],
          ],
          'triangle',
          0.14 * a,
          0.3,
          1800,
          t,
          0.025,
        );
        tune(
          [
            [pent(2, 48), e * 3],
            [pent(0, 48), e * 3],
          ],
          'sine',
          0.1 * a,
          0.5,
        );
        break;
      }
      case 'unlock':
        tune(
          [0, 2, 3, 5, 7, 8].map((d, i) => [pent(d), i < 5 ? 0.075 : 0.3]),
          'triangle',
          0.13 * a,
          0.14,
        );
        tune(
          [
            [pent(5, 60), 0.375],
            [pent(7, 60), 0.4],
          ],
          'sawtooth',
          0.045 * a,
          0.28,
          2200,
        );
        air(t, 0.8, 'highpass', 3000, 9000, 0.7, 0.045 * a, 0.35);
        break;
    }
  }

  // Player: look-ahead scheduler plus engine, road and rain noise
  const P = { on: false, track: 0, beat: 0 };
  let eng,
    sk,
    mix = 0.7;
  const last = {}; // campaign engine, tyres, intensity, effect rate limit
  let b,
    n = 0,
    next = 0,
    amb,
    q = [];
  function loopNoise(type, f, q0) {
    const s = b.ac.createBufferSource();
    s.buffer = b.noise;
    s.loop = true;
    const g = b.G(0, b.road),
      fl = b.F(type, f, q0, g);
    s.connect(fl);
    s.start();
    return { g: g.gain, f: fl.frequency };
  }
  function boot() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    b = band(new AC());
    P.an = b.an;
    b.duck.gain.value = P.ducked ?? 1;
    b.ixTo = mix;
    level(b.ac.currentTime);
    const eg = b.G(0, b.road),
      lp = b.F('lowpass', 210, 1, eg),
      o1 = b.ac.createOscillator(),
      o2 = b.ac.createOscillator();
    o1.type = 'sawtooth';
    o2.type = 'triangle';
    o1.connect(b.G(0.5, lp));
    o2.connect(lp);
    o1.start();
    o2.start();
    amb = {
      eg: eg.gain,
      lp: lp.frequency,
      o1: o1.frequency,
      o2: o2.frequency,
      road: loopNoise('lowpass', 320, 0.4),
      rain: loopNoise('bandpass', 5200, 0.35),
      low: loopNoise('bandpass', 900, 0.4),
    };
    setInterval(tick, 30);
    // nobody drives while the page is away: only the radio plays on. And back again, also after a call or the lock screen
    document.addEventListener('visibilitychange', () => {
      const t = b.ac.currentTime;
      glide(b.road.gain, document.hidden ? 0 : 1, t, 0.08);
      if (!document.hidden) wake();
    });
    for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, wake, { passive: true, capture: true });
    b.ac.onstatechange = () => document.hidden || wake();
    return true;
  }
  /** Phones stop the sound for calls, the lock screen and other apps, and do not start it again by themselves */
  function wake() {
    if (b && b.ac.state !== 'running' && b.ac.state !== 'closed') b.ac.resume().catch(() => {});
  }
  /** Looked at every two seconds: a sound that has stopped, or says it runs while its clock stands still, is started again.
   *  Not everybody touches the screen or a key in the meantime (a gamepad) */
  let looks = 0,
    clock = -1;
  function watch() {
    if (document.hidden) return void (clock = -1);
    const { ac } = b;
    if (ac.state !== 'running') wake();
    else if (ac.currentTime === clock) ac.suspend().then(wake, wake);
    clock = ac.currentTime;
  }
  function tick() {
    if (b && ++looks % 66 === 0) watch();
    if (!b || !P.on) return;
    const now = b.ac.currentTime,
      tr = TRACKS[P.track],
      S = 60 / tr.bpm / 4,
      ahead = document.hidden ? 1.6 : 0.35;
    if (next < now - 2) next = now + 0.06;
    while (next < now + ahead) {
      if (P.turn?.(n)) return; // the song is over and the radio has put on another
      const tune = TRACKS[P.track];
      b.parts = P.band ? P.band.step(n % 16, chordAt(tune, n)) : null;
      if (n % 4 === 0) ((P.beatAt = next), (P.beatLen = 60 / tune.bpm));
      // the page was busy for a moment: what should have sounded by now is left out, or it would all come at once
      if (next > now + 0.004) step(b, tr, n, next);
      q.push([next, n]);
      n++;
      next += S;
    }
    while (q.length && q[0][0] <= now) {
      P.step = q[0][1];
      P.at = q[0][0];
      q.shift();
    }
    P.beat = P.at ? Math.max(0, 1 - ((P.step % 4) * S + now - P.at) / (S * 4)) : 0;
  }
  // New tunes carry their own output level and a faster compressor and limiter for the harder drums; the first three keep the defaults
  const level = t => {
    const tr = TRACKS[P.track];
    b.trim.gain.setTargetAtTime(tr.level || 1, t, 0.05);
    const race = tr.mode === 'race';
    b.comp.attack.value = race ? 0.003 : 0.012;
    b.limit.attack.value = race ? 0 : 0.002;
  };
  P.start = () => {
    if (!b && !boot()) return;
    b.ac.resume();
    if (P.quiet) return; // the player's own music is on: the sound runs for the car alone
    P.on = true;
    next = Math.max(next, b.ac.currentTime + 0.15); // never over notes that are already on their way
    b.music.gain.setTargetAtTime(0.9, b.ac.currentTime, 0.05);
  };
  P.stop = () => {
    if (!b) return;
    P.on = false;
    P.beat = 0;
    b.music.gain.cancelScheduledValues(b.ac.currentTime);
    b.music.gain.setTargetAtTime(0, b.ac.currentTime, 0.08);
  };
  /** The player listens to another app: no tune until this is taken back, whoever calls start. The car and the street go on.
   *  The session asks a phone to let both sound at once; where it is unknown the browser decides */
  P.hush = on => {
    if (on === !!P.quiet) return;
    P.quiet = on;
    try {
      if (navigator.audioSession) navigator.audioSession.type = on ? 'ambient' : 'auto';
    } catch {}
    if (on && P.on) P.stop();
  };
  /** how: nothing for another station (tuning noise), 'song' for another song, 'join' to follow on in time */
  P.tune = (i, how) => {
    P.track = (i + TRACKS.length) % TRACKS.length;
    n = 0;
    q = [];
    if (!b) return;
    const t = b.ac.currentTime;
    level(t);
    const echoTime = Math.min(0.9, (60 / TRACKS[P.track].bpm) * 0.75);
    if (how === 'join') {
      next = Math.max(next, t) + 0.5; // a breath between two songs; what is on its way rings out
      b.echo.delayTime.setValueAtTime(echoTime, next - 0.1);
      return;
    }
    if (how !== 'song' && !P.quiet) {
      b.hit(t, 0.34, 'bandpass', 2400, 1.4, 0.2, b.master);
      b.hit(t + 0.2, 0.25, 'bandpass', 4100, 2, 0.12, b.master);
    }
    next = t + (how === 'song' ? 0.3 : 0.55);
    // the old tune, and what was already on its way of it, goes under the noise between two stations
    const on = P.on ? 0.9 : 0;
    b.music.gain.cancelScheduledValues(t);
    b.music.gain.setTargetAtTime(0, t, 0.05);
    b.music.gain.setTargetAtTime(on, next - 0.05, 0.012);
    b.echo.delayTime.setValueAtTime(echoTime, t + (how === 'song' ? 0.25 : 0.4));
  };
  /** The music turned down to k of itself (the taxi); the volume set by the player stays as it is */
  P.duck = k => {
    P.ducked = k;
    if (b) b.duck.gain.setTargetAtTime(k, b.ac.currentTime, 0.25);
  };
  P.volume = v => {
    P.vol = v;
    if (b) b.master.gain.setTargetAtTime(v * v, b.ac.currentTime, 0.04);
  };
  P.world = (kmh, rain, tunnel, running, rpm = 1000, load = 0, inside = 0) => {
    if (!b) return;
    const t = b.ac.currentTime,
      v = Math.min(kmh / 140, 1),
      s = (p, x) => glide(p, x, t, 0.15),
      f = (rpm / 60) * 1.5,
      still = 1 - 0.5 * (b.hush || 0); // wind and road, while another engine is being listened for
    s(amb.eg, running && !eng?.on ? 0.045 + v * 0.025 + load * 0.05 : 0);
    s(amb.o1, f);
    s(amb.o2, f * 2.01);
    s(amb.lp, 150 + rpm * 0.045 + load * 260);
    s(amb.road.f, 220 + v * 380 + tunnel * 300);
    s(amb.rain.g, rain * 0.05 * (1 - tunnel * 0.85) * (1 + (P.storm || 0)) * still);
    s(amb.low.g, rain * 0.045 * (1 - tunnel * 0.7) * (1 + (P.storm || 0)) * still);
    s(b.wet.gain, 0.5 + tunnel * 0.55);
    s(b.speaker.frequency, 15000 - tunnel * 6500);
    s(amb.road.g, v * (0.13 + tunnel * 0.16) * (1 - inside * 0.45) * still);
    if (eng) s(eng.verb, tunnel * 0.35);
  };
  /** Is this moment on the beat, as it is heard? */
  P.onBeat = () =>
    !!(P.on && P.beatLen && b?.ac.state === 'running') &&
    onTime(b.ac.currentTime, b.ac.outputLatency || b.ac.baseLatency || 0, P.beatAt, P.beatLen);
  P.intensity = x => {
    mix = Math.min(1, Math.max(0, +x || 0));
    if (b) b.ixTo = mix;
  };
  P.engine = o => {
    if (!b || !o || (!eng && !o.on)) return;
    eng ||= engineRig(b);
    eng.set(o);
    if (o.on) glide(amb.eg, 0, b.ac.currentTime, 0.05);
  };
  P.skid = (x, rain = 0) => {
    if (!b || (!sk && !(x > 0.01))) return;
    sk ||= skidRig(b);
    sk.set(x, rain);
  };
  const wrecks = [null, null],
    heard = [false, false];
  /** Damage you can hear. i: 0 your own car, 1 the nearest other one */
  P.wreck = (i, q) => {
    if (!b || (!q.on && !heard[i])) return;
    (wrecks[i] ||= wreckRig(b)).set(q);
    heard[i] = q.on;
  };
  let water,
    wading = false;
  /** Driving through standing water: {on, rush 0-1, hit 0-1 as a wheel goes in, pan, speed 0-1, inside} */
  P.water = q => {
    if (!b || (!q.on && !wading)) return;
    (water ||= waterRig(b)).set(q);
    wading = q.on;
  };
  let galeR,
    blowing = false;
  /** The typhoon's wind (js/nights.js): {on, k 0-1 how hard, gust 0-1, hit 0-1, pan, inside} */
  P.gale = q => {
    if (!b || (!q.on && !blowing)) return;
    (galeR ||= galeRig(b)).set(q);
    blowing = q.on;
  };
  let petrol,
    pumping = false;
  /** Being filled up: {on, vol 0-1, pan, inside, full 0-1, litres so far, hush: put down without a sound, for a menu} */
  P.pump = q => {
    if (!b || (!q.on && !pumping)) return;
    (petrol ||= pumpRig(b)).set(q);
    pumping = q.on;
  };
  let treads,
    howling = false;
  /** Locked and spinning wheels and the anti-lock brakes, as js/real-ui.js gives them */
  P.real = q => {
    if (!b || (!q.on && !howling)) return;
    howling = q.on;
    (treads ||= tyreRig(b)).set(q);
  };
  let siren, yelp, rotor, far;
  /** The engine of js/legend.js, as legendRig takes it. hush 0 to 1: how much the car's own noises step back for it */
  P.legend = q => {
    if (!b || (!far && !q.on)) return;
    far ||= legendRig(b);
    b.hush = q.on ? q.hush || 0 : 0;
    far.set(q);
  };
  /** The helicopter: {on, vol 0-1, pan} */
  P.rotor = q => {
    if (!b || (!rotor && !q.on)) return;
    rotor ||= rotorRig(b);
    rotor.set(q);
  };
  /** {on, vol 0-1, pan -1..1, pitch: 1 plus what the closing speed adds} */
  P.siren = q => {
    if (!b) return;
    // kind 1: the Interceptor's own siren (js/police.js). One of the two sounds at a time
    if (q.kind === 1) {
      if (siren && sirenOn) (siren.set(HUSH), (sirenOn = false));
      if (!yelp && !q.on) return;
      (yelp ||= yelpRig(b)).set(q);
      yelpOn = q.on;
      return;
    }
    if (yelp && yelpOn) (yelp.set(HUSH), (yelpOn = false));
    if (!siren && !q.on) return;
    siren ||= sirenRig(b);
    siren.set(q);
    sirenOn = q.on;
  };
  let sirenOn = false,
    yelpOn = false;
  const HUSH = { on: false, vol: 0, pan: 0, pitch: 1 };
  /** The heavy unit's horn, once: {pan, vol} */
  P.blast = (pan = 0, v = 1) => b && hornBlast(b, pan, v);
  P.sfx = (name, v = 1) => {
    if (!b) return;
    const t = b.ac.currentTime,
      gap = name === 'scrape' ? 0.22 : name === 'gutter' ? 0.17 : 0.045;
    if (t - (last[name] ?? -9) < gap) return;
    last[name] = t;
    sfxPlay(b, TRACKS[P.track], name, v);
  };
  P.whoosh = (pan, v = 1) => b && b.once(whoosh)(pan, v);
  function whoosh(pan, v) {
    const t = b.ac.currentTime,
      p = b.own(b.ac.createStereoPanner());
    p.pan.setValueAtTime(pan * 0.3, t);
    p.pan.linearRampToValueAtTime(pan, t + 0.3);
    p.connect(b.master);
    const s = b.own(b.ac.createBufferSource()),
      g = b.G(0, p),
      f = b.F('bandpass', 900, 0.6, g);
    s.buffer = b.noise;
    s.connect(f);
    f.frequency.setValueAtTime(1100, t);
    f.frequency.exponentialRampToValueAtTime(380, t + 0.55);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.11 * v, t + 0.16);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    s.start(t, Math.random());
    s.stop(t + 0.75);
  }
  /** What is heard out in the country (js/districts/tama-rail.js): 'bell' of a level crossing, 'wheels' of a train over a joint,
   *  'frog', 'cricket'. v: how loud, pan: from where, k: 0 to 1, which one of its kind */
  P.wild = (name, v = 1, pan = 0, k = 0.5) => b && b.ac.state === 'running' && b.once(wild)(name, v, pan, k);
  function wild(name, v, pan, k) {
    const t = b.ac.currentTime + 0.01,
      to = b.P(pan, b.master),
      tone = (type, f, at, len, vol, dest) => {
        const o = b.own(b.ac.createOscillator()),
          g = b.G(0, dest || to);
        o.type = type;
        o.frequency.value = f;
        o.connect(g);
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(vol, at + Math.min(0.012, len / 3));
        g.gain.exponentialRampToValueAtTime(0.0004, at + len);
        o.start(at);
        o.stop(at + len + 0.02);
      },
      rush = (f, q, at, len, vol) => {
        const s = b.own(b.ac.createBufferSource()),
          g = b.G(0, to),
          h = b.F('bandpass', f, q, g);
        s.buffer = b.noise;
        s.connect(h);
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(vol, at + len * 0.25);
        g.gain.exponentialRampToValueAtTime(0.0004, at + len);
        s.start(at, k * 0.5);
        s.stop(at + len + 0.02);
      };
    if (name === 'bell') {
      tone('triangle', 1180, t, 0.42, 0.085 * v);
      tone('sine', 1770, t, 0.3, 0.05 * v);
      tone('sine', 3260, t, 0.12, 0.022 * v);
    } else if (name === 'wheels') {
      for (const d of [0, 0.13]) {
        rush(170, 1.1, t + d, 0.16, 0.34 * v);
        rush(1500, 1.4, t + d, 0.05, 0.05 * v);
      }
      rush(420, 0.5, t, 0.62, 0.12 * v);
    } else if (name === 'frog') {
      // a short run of croaks through the throat's own note
      const n = 2 + Math.round(k * 4),
        h = b.F('bandpass', 780 + 620 * k, 3.4, to);
      for (let i = 0; i < n; i++) tone('sawtooth', 96 + 70 * k, t + i * (0.075 + 0.03 * k), 0.06, 0.06 * v, h);
    } else if (name === 'cricket') {
      for (let i = 0; i < 3; i++) tone('sine', 4100 + 700 * k, t + i * 0.052, 0.04, 0.0075 * v);
    } else if (name === 'surf') {
      // a wave rolls in, breaks, and runs back over the sand
      rush(240 + 90 * k, 0.5, t, 4.2, 0.07 * v);
      rush(900 + 500 * k, 0.6, t + 1.1, 3.6, 0.026 * v);
      rush(3600, 0.7, t + 2, 2.8, 0.007 * v);
    } else if (name === 'gull') {
      for (let i = 0; i < 2 + Math.round(k * 2); i++) {
        tone('triangle', 1240 - 60 * i, t + i * 0.34, 0.16, 0.012 * v);
        tone('triangle', 980 - 50 * i, t + i * 0.34 + 0.11, 0.17, 0.009 * v);
      }
    }
  }
  P.horn = own => b && b.once(horn)(own);
  function horn(own) {
    if (own?.notes) return tooter(own);
    const t = b.ac.currentTime,
      g = b.G(0, b.master);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.06, t + 0.02);
    g.gain.setValueAtTime(0.06, t + 0.28);
    g.gain.linearRampToValueAtTime(0, t + 0.34);
    [415, 523].forEach(f => {
      const o = b.own(b.ac.createOscillator());
      o.type = 'square';
      o.frequency.value = f;
      o.connect(b.F('lowpass', 1800, 0.5, g));
      o.start(t);
      o.stop(t + 0.4);
    });
  }
  /** The horn of a car you know well (js/mastery.js): its own notes, all at once or one after another */
  function tooter({ notes, step = 0 }) {
    const n = notes.length,
      long = step ? 0.12 : 0.4;
    notes.forEach((f, i) => {
      const t = b.ac.currentTime + i * step,
        end = t + (step && i === n - 1 ? 0.34 : long),
        g = b.G(0, b.master),
        o = b.own(b.ac.createOscillator());
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(step ? 0.075 : 0.13 / (n + 0.5), t + 0.015);
      g.gain.setValueAtTime(step ? 0.075 : 0.13 / (n + 0.5), end - 0.05);
      g.gain.linearRampToValueAtTime(0, end);
      o.type = 'square';
      o.frequency.value = f;
      o.connect(b.F('lowpass', 2300, 0.6, g));
      o.start(t);
      o.stop(end + 0.03);
    });
  }
  return {
    TRACKS,
    P,
    band,
    step,
    chordAt,
    engineRig,
    legendRig,
    wreckRig,
    waterRig,
    pumpRig,
    tyreRig,
    skidRig,
    sfxPlay,
    VOICES,
    sirenRig,
    yelpRig,
    hornBlast,
  };
})();
export default Music;
