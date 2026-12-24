// An automatic driver that takes tight bends sideways: up and down the parking garage (js/garageroad.js) and the mountain pass
// (js/passroad.js). Pure maths on a Body, so it runs in Node (tools/tandem.mjs) and in the game (tools/page/garage.js).
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  wrap = a => Math.atan2(Math.sin(a), Math.cos(a)),
  G = 9.81;
/**
 * R: the road module, {path, half}. dir: 1 up, -1 down. want: slide angle in radians. dare: share of the tyres used before a bend.
 * lag: reaction time in seconds. keys: on/off steering and pedals, like a keyboard. at: where in the road to be, metres right of
 * the middle as seen by the driver. cap(): the most speed wanted now, for one who follows.
 */
export function slider(R, { dir = 1, want = 0.68, dare = 0.68, lag = 0.03, keys = false, tight = 0.0345, at = 0.53, straight = -0.44, cap = null } = {}) {
  const past = [],
    k = s => R.path.curve(s) * dir;
  let held = 0;
  const inp = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, up: 0, down: 0 };
  return (b, dt) => {
    // seen in the direction of travel: + is to the driver's right
    const now = { s: b.s, lat: b.lat * dir, psi: wrap(b.psi - (dir < 0 ? Math.PI : 0)), v: b.speed, across: b.across() * dir, beta: b.beta, r: b.r };
    past.push(now);
    if (past.length > 60) past.shift();
    const o = past[Math.max(0, past.length - 1 - Math.round(lag / dt))],
      ms = b.spec.grip * 1.16 * G;
    // the bends to come: how fast each may be entered, and what that means here
    let v = 60,
      next = 0;
    for (let d = 0; d <= 70; d += 3) {
      const c = Math.abs(k(o.s + dir * d));
      if (c > 0.008) v = Math.min(v, Math.sqrt((ms * dare) / c + 2 * b.spec.brake * G * 0.45 * Math.max(0, d - 4)));
      if (!next && c > tight && d <= 4 + o.v * 0.16) next = Math.sign(k(o.s + dir * d));
    }
    if (cap) v = Math.min(v, cap());
    const here = k(o.s + dir * 2);
    if (next && Math.abs(here) < tight && Math.abs(k(o.s - dir * 6)) > tight) next = 0; // the way out
    let steer,
      hand = 0,
      wide = 0;
    const slide = -o.beta * (next || 1);
    if (next && (o.v > 7.5 || slide > 0.15)) {
      const out = -(o.lat - at * next) * next, // metres outside the line wanted
        away = -o.across * next, // and how fast it is going out
        aim = clamp(want + out * 0.05 + away * 0.06, want * 0.5, want + 0.2);
      wide = out + away * 0.7; // running wide: off the gas until the car comes back
      if (slide < 0.16 && held < 0.7 && o.v > 7.5) {
        hand = 1;
        steer = next;
        held += dt;
      } else {
        held = Math.max(0, held - dt * 0.5);
        steer = clamp((aim - slide) * 3.2 + 0.42, -1, 1) * next;
      }
    } else {
      held = 0;
      const look = 6 + o.v * 0.42,
        p = R.path.pos(o.s + dir * look, clamp(straight, -R.half(o.s, -1) + 1.3, 3) * dir),
        m = R.path.pos(o.s, o.lat * dir),
        h = R.path.at(o.s).a + (dir < 0 ? Math.PI : 0) + o.psi,
        e = wrap(Math.atan2(p.x - m.x, m.z - p.z) - h);
      steer = clamp(e * 2.6 - o.r * 0.1 + o.beta * 0.5, -1, 1);
    }
    const deg = Math.abs(o.beta),
      over = o.v - v;
    inp.steer = keys ? (Math.abs(steer) < 0.3 ? 0 : Math.sign(steer)) : steer;
    inp.hand = hand;
    inp.gas = next ? clamp(0.85 - over * 0.12 - wide * 0.3, o.v < 9 ? 0.6 : 0, 1) : over > 0 ? 0 : keys ? 1 : clamp(1 - over * 0.5, 0.55, 1);
    inp.brake = !hand && over > 1.2 && (deg < 0.25 || wide > 2) ? clamp(over * 0.3, 0.2, 1) : 0;
    if (keys) {
      inp.gas = inp.gas > 0.5 ? 1 : 0;
      inp.brake = inp.brake > 0.3 ? 1 : 0;
    }
    return inp;
  };
}
/** One car on a hilly road in Node, as campaign.js drives it. R: the road module with path, half, walls and grade */
export function runner(R, Body, spec, hull, { s, lat = 0, v = 0, dir = 1, wet = 0 }) {
  const b = new Body(spec, hull[1], hull[0]),
    env = { curve: q => R.path.curve(q), half: 1e9, wet, draft: 0, slope: 0 };
  b.off = hull[2];
  b.place(s, lat, v, dir < 0 ? Math.PI : 0);
  return {
    b,
    step(dt, inp) {
      const n = Math.ceil(dt / 0.006);
      let hit = null;
      for (let i = 0; i < n; i++) {
        env.slope = R.grade(b.s, b.lat);
        env.flow = R.flow?.(b.s);
        b.step(dt / n, inp, env);
        const h = R.walls(b);
        if (h && (!hit || h.v > hit.v)) hit = h;
      }
      b.hit = hit;
      return hit;
    },
  };
}
