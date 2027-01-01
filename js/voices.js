// Engine voices as data: what js/music.js (engineRig) turns into the sound of an engine. No DOM and no sound here, so Node can read
// which voices there are. A car names one in its row (voice), an engine swap may name another.
// Firing frequency = rpm / 60 * order (half the number of cylinders, for a four-stroke). h: the harmonic recipe, how strong the
// k-th partial of the firing note is. sub: two more tones beside it as [ratio to the firing note, level]: below 1 is the beat of
// an engine that does not fire evenly. drive: how hard it is pushed into distortion under load. lp: the low-pass, closed and wide
// open [Hz]. f1, f2: two resonances of pipes and body [Hz, dB]. hp: nothing below this [Hz]. lump: how the level pulses, as
// [ratio to the firing note, depth]: the lope of an idle. intake: where the induction noise sits, low and high revs [Hz]. gain: level.
export const VOICES = {
  kei: {
    order: 1.5,
    h: k => (k % 2 ? 1 : 0.45) / k ** 0.65,
    sub: [
      [0.5, 0.2],
      [2.01, 0.3],
    ],
    drive: 2.2,
    lp: [900, 3200],
    f1: [950, 9],
    f2: [2500, 6],
    hp: 130,
    lump: [0.5, 0.16],
    intake: [900, 2600],
    gain: 0.9,
  },
  four: {
    order: 2,
    h: k => (k % 4 === 0 ? 1.5 : 1) / k ** 0.9,
    sub: [
      [0.5, 0.5],
      [1.5, 0.16],
    ],
    drive: 2.8,
    lp: [650, 3400],
    f1: [380, 7],
    f2: [1500, 6],
    hp: 55,
    lump: [0.25, 0.12],
    intake: [500, 1700],
    gain: 0.85,
  },
  six: {
    order: 3,
    h: k => (k % 2 ? 0.8 : 1) / k ** 1.35,
    sub: [
      [0.5, 0.12],
      [2, 0.22],
    ],
    drive: 1.3,
    lp: [800, 4200],
    f1: [650, 6],
    f2: [1900, 8],
    hp: 60,
    lump: [0.5, 0.03],
    intake: [700, 2100],
    gain: 0.95,
  },
  rotary: {
    order: 2,
    h: k => ((k < 14 ? 1 : 0.4) / k ** 0.5) * (k % 3 ? 1 : 0.5),
    sub: [
      [2.005, 0.5],
      [1.01, 0.4],
    ],
    drive: 3.4,
    lp: [1200, 5200],
    f1: [1150, 5],
    f2: [2900, 7],
    hp: 110,
    lump: [0.25, 0.3],
    intake: [1400, 3600],
    gain: 0.78,
  },
  vee: {
    order: 4,
    h: k => 1 / k ** 1.25,
    sub: [
      [0.25, 0.75],
      [0.5, 0.9],
    ],
    drive: 3,
    lp: [380, 2000],
    f1: [130, 7],
    f2: [780, 5],
    hp: 32,
    lump: [0.25, 0.38],
    intake: [280, 950],
    gain: 0.62,
  },
};
// The engine nobody sees (js/legend.js), and yours once you have won it: a small six that revs very high and sings.
// Its firing note sits between 250 and 450 Hz and the body of it under 2 kHz, so a phone's speaker has all of it
VOICES.tonari = {
  order: 3,
  h: k => [0, 0.8, 1, 0.3, 0.62, 0.16, 0.3, 0.07, 0.16][k] ?? 0.9 / k ** 1.9,
  sub: [
    [1.007, 0.34], // a second bank a hair sharp: the two beat against each other, and that is the song
    [2.004, 0.2],
  ],
  drive: 1.6,
  lp: [1500, 5600],
  f1: [820, 7],
  f2: [2050, 9],
  hp: 210,
  lump: [0.5, 0.015],
  intake: [1100, 3200],
  gain: 0.9,
};

// ---------------------------------------------------------------- for the cars to come (task 53)
// Nobody has heard these on a real loudspeaker: `tools/page.mjs OUT page/car.js PART=sound` writes a sound file of each to listen
// to before a car is given one. They are rows like the ones above: js/music.js has no line that knows their names.
Object.assign(VOICES, {
  // a straight six on three twin carburettors: the bark is in the induction, and the idle is not quite even
  carb6: {
    order: 3,
    h: k => (k % 2 ? 1 : 0.8) / k ** 1.0,
    sub: [
      [0.5, 0.22],
      [2, 0.3],
    ],
    drive: 2.4,
    lp: [700, 4600],
    f1: [520, 8],
    f2: [1650, 9],
    hp: 70,
    lump: [0.5, 0.07],
    intake: [450, 1500],
    gain: 0.74,
  },
  // an air-cooled flat six: dry and hollow, a fan somewhere, pipes of two lengths that throb at half the firing note
  flat6: {
    order: 3,
    h: k => (k % 3 ? 0.85 : 1.3) / k ** 1.05,
    sub: [
      [0.5, 0.32],
      [1.5, 0.2],
    ],
    drive: 2,
    lp: [900, 4800],
    f1: [720, 6],
    f2: [2300, 8],
    hp: 85,
    lump: [0.5, 0.08],
    intake: [800, 2400],
    gain: 0.8,
  },
  // a big V8 on one crank plane too many: each bank fires unevenly, so the beat is a quarter and three eighths of the firing
  // note, and at idle it lopes
  v8: {
    order: 4,
    h: k => (k % 2 ? 1 : 0.7) / k ** 1.1,
    sub: [
      [0.25, 1],
      [0.375, 0.6],
    ],
    drive: 3.4,
    lp: [300, 1700],
    f1: [105, 9],
    f2: [620, 6],
    hp: 28,
    lump: [0.125, 0.5],
    intake: [220, 800],
    gain: 0.58,
  },
  // twelve small cylinders: smooth and high, two banks of six a hair apart that sing against each other
  v12: {
    order: 6,
    h: k => (k % 2 ? 0.9 : 1) / k ** 1.5,
    sub: [
      [0.5, 0.35],
      [1.003, 0.3],
    ],
    drive: 1.5,
    lp: [1100, 6000],
    f1: [900, 6],
    f2: [2600, 9],
    hp: 90,
    lump: [0.5, 0.02],
    intake: [1000, 3000],
    gain: 0.8,
  },
  // three cylinders: one fires every 240 degrees, and each alone a third as often, which is the thrum under it
  triple: {
    order: 1.5,
    h: k => (k % 3 ? 1 : 0.5) / k ** 0.8,
    sub: [
      [1 / 3, 0.35],
      [2, 0.25],
    ],
    drive: 2.5,
    lp: [800, 3600],
    f1: [700, 8],
    f2: [2100, 6],
    hp: 110,
    lump: [1 / 3, 0.2],
    intake: [800, 2400],
    gain: 0.86,
  },
});
/** The voices no car has yet: kept out of anything that plays until the owner has listened. None now: the three imports took the last */
export const UNHEARD = [];
