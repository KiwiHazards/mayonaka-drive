// Made-up drives for the band (tools/band.mjs, tools/page/band.js): what the car does at second t.
// v in m/s, slide, nitro, hunted, heat, floor as createLeader().drive takes them; pass: a car is passed now.
const car = (v, o = {}) => ({ v, sliding: false, nitro: false, hunted: false, heat: 0, floor: 0, ...o });
const up = (t, a, z, x, y) => x + (y - x) * Math.min(1, Math.max(0, (t - a) / (z - a)));
const between = (t, a, z) => t >= a && t < z;

export const SCENES = {
  cruise: { seconds: 36, at: t => car(20 + 2 * Math.sin(t / 5)) },
  fast: {
    seconds: 45,
    at: t => car(up(t, 3, 24, 20, 56), { nitro: between(t, 33, 36), pass: between(t % 4, 0, 0.1) && t > 14 }),
  },
  slide: {
    seconds: 45,
    at: t => {
      const sliding = between(t, 8, 19) || between(t, 27, 33) || between(t, 37, 37.8); // the last is too short for a solo
      return car(sliding ? 24 : 31, { sliding });
    },
  },
  chase: {
    seconds: 55,
    at: t => car(up(t, 6, 14, 24, 42), { hunted: between(t, 6, 44), heat: t < 24 ? 1 : 3 }),
  },
};

/** A drive as recorded by tools/page/band.js: ten rows a second of [v, sliding, nitro, hunted, heat, floor, passes] */
export const recorded = data => ({
  seconds: data.rows.length / 10,
  at: (t, dt) => {
    const [v, sliding, nitro, hunted, heat, floor, pass] = data.rows[Math.min(data.rows.length - 1, Math.floor(t * 10))];
    return car(v, { sliding: !!sliding, nitro: !!nitro, hunted: !!hunted, heat, floor, pass: pass && Math.floor(t * 10) !== Math.floor((t - dt) * 10) });
  },
});

/**
 * Play a scene: the leader hears the car sixty times a second and is asked before every sixteenth, as in the game.
 * each(n, t, parts) gets what it answers. Eight bars of the opening state go by first, unheard.
 */
export function perform(leader, tr, chordAt, scene, each) {
  const S = 60 / tr.bpm / 4,
    dt = 1 / 60,
    lead = 128 * S;
  let n = 0;
  for (let k = 0, t = -lead; t < scene.seconds; k++, t = -lead + k * dt) {
    const c = scene.at(Math.max(0, t), dt);
    if (c.pass) leader.passed();
    leader.drive(dt, c);
    for (; -lead + n * S <= t; n++) {
      const parts = leader.step(n % 16, chordAt(tr, n));
      if (n >= 128) each(n - 128, (n - 128) * S, parts, c, n);
    }
  }
}
