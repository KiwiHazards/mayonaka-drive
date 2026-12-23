// Pop-up headlamps of the Tsubame and Kagero. A lid lying on the bonnet, hinged at its back edge, carries a tapered
// housing with bezel, reflector and lens; the bonnet keeps a dark well and a shut line round it.
// Drawn in car space (-z forward): podLids is the lamps lying shut, which the caller turns about podHinge to open;
// podWells is fixed to the bonnet. The housing is shaped as it should look open and then turned back into the lid,
// so shut it is out of sight inside the body.
import { THREE, lerp } from './kit.js';
import { patch, both, LAMP } from './cars.js';

const STYLE = {
  // folded paper: straight tapering sides, clipped corners, one crease down the middle, a square sealed beam
  tsubame: { nose: 0.86, clip: 0.022, round: 0, bow: 0, crease: 0.009, dome: 0, taper: 0.9, lean: 0.24 },
  // rounder: soft corners, a bowed front edge, a domed lid and an oval reflector with a round lens in it
  kagero: { nose: 0.93, clip: 0, round: 0.075, bow: 0.022, crease: 0, dome: 0.011, taper: 0.86, lean: 0.34 },
};
const PAINT = [[1, 1, 1], 0, 0.85, 7],
  BLACK = ['#08080b', 0, 0.45],
  WELL = ['#030305', 0, 0.1],
  CHROME = [[0.5, 0.52, 0.56], 0, 0.95, 14],
  RISE = 0.128, // how far the front edge comes up
  LIFT = 0.01, // the shut lid above the bonnet
  EDGE = 0.005,
  GAP = 0.011;

/** The hinge line and the angle the lid turns through */
export function podHinge(S, p) {
  const z = p.z + p.d / 2;
  return { y: S.top(p.x, z) + LIFT, z, open: Math.asin(Math.min(0.9, RISE / p.d)) };
}
const turn = (H, a) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return ([x, y, z]) => {
    const Y = y - H.y,
      Z = z - H.z;
    return [x, H.y + Y * c - Z * s, H.z + Y * s + Z * c];
  };
};
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** A point of one lid seen from above: s -1..1 across, v 0..1 from the hinge to the front. grow widens the outline */
function plan(p, st, cx, s, v, grow = 0) {
  const d = p.d + grow,
    t = v * d - grow * (1 - v),
    k = t / p.d;
  let w = (p.w / 2) * lerp(1, st.nose, k) + grow;
  if (st.round) {
    const r = st.round + grow,
      q = Math.max(0, v * d - (d - r));
    w -= r - Math.sqrt(Math.max(0, r * r - q * q));
  }
  if (st.clip) w -= Math.max(0, v * d - (d - st.clip));
  return [cx + s * w, p.z + p.d / 2 - t - st.bow * (1 - s * s) * Math.max(0, k)];
}
/** Rows along a lid, closer together where the front corners turn */
const rows = (p, st, coarse) => {
  const f = (st.round || st.clip) / p.d,
    near = st.round ? (coarse ? [0.5, 0.87, 1] : [0.3, 0.55, 0.75, 0.9, 0.97, 1]) : [1];
  return [0, (1 - f) / 2, 1 - f, ...near.map(k => 1 - f + f * k)];
};

function lid(m, S, p, st, sx, coarse) {
  const cx = sx * p.x,
    H = podHinge(S, p),
    put = (f, us, vs, ref, o = {}) => patch(m, f, us, vs, ref, { full: true, ...o }),
    at = (s, v, grow, lift) => {
      const [x, z] = plan(p, st, cx, s, v, grow);
      return [x, S.top(x, z) + lift, z];
    },
    swell = (s, v) => st.crease * (1 - Math.abs(s)) + st.dome * (1 - s * s) * Math.sin(Math.PI * (0.12 + 0.76 * v)),
    top = (s, v) => at(s, v, -EDGE, LIFT + swell(s, v)),
    rim = (s, v) => at(s, v, 0, LIFT - EDGE + swell(s, v) * 0.5),
    foot = (s, v) => at(s, v, 0, -0.014),
    V = rows(p, st, coarse),
    U = st.round ? (coarse ? [-1, -0.5, 0, 0.5, 1] : [-1, -0.8, -0.5, -0.2, 0, 0.2, 0.5, 0.8, 1]) : [-1, 0, 1];

  // the lid: two flat leaves on the folded one, so that the crease stays sharp
  m.set(...PAINT);
  if (st.crease) for (const half of [U.filter(u => u <= 0), U.filter(u => u >= 0)]) put(top, half, V, [0, 1, 0]);
  else put(top, U, V, [0, 1, 0]);
  // softened edge and its thickness
  for (const s of [-1, 1]) {
    put((v, t) => mix(top(s, v), rim(s, v), t), V, [0, 1], [s, 1, 0]);
    put((v, t) => mix(rim(s, v), foot(s, v), t), V, [0, 1], [s, 0.2, 0]);
  }
  for (const half of st.crease ? [U.filter(u => u <= 0), U.filter(u => u >= 0)] : [U]) {
    put((s, t) => mix(top(s, 1), rim(s, 1), t), half, [0, 1], [0, 1, -1]);
    put((s, t) => mix(rim(s, 1), foot(s, 1), t), half, [0, 1], [0, 0.2, -1]);
  }

  // the housing, shaped open: the face leans back, the sides run down to nothing at the hinge
  const open = turn(H, H.open),
    shut = turn(H, -H.open),
    lean = Math.tan(st.lean),
    under = (s, v) => {
      const q = open(at(s, v, -0.007, LIFT - EDGE - 0.004)),
        k = lerp(1, st.taper, v),
        x = cx + (q[0] - cx) * k,
        z = q[2] - RISE * lean * v;
      return { from: q, to: [x, S.top(x, z) - 0.016, z] };
    },
    face = (s, t) => {
      const e = under(s, 0.985);
      return mix(e.from, e.to, t);
    },
    out = [0, Math.sin(st.lean), -Math.cos(st.lean)],
    dir = v => {
      const c = Math.cos(H.open),
        s = Math.sin(H.open);
      return [v[0], v[1] * c + v[2] * s, -v[1] * s + v[2] * c];
    };
  m.set(...BLACK);
  for (const s of [-1, 1])
    put(
      (v, t) => {
        const e = under(s, v);
        return shut(mix(e.from, e.to, t));
      },
      V.map(v => v * 0.985),
      [0, 1],
      [s, 0, 0],
    );
  put((s, t) => shut(face(s, t)), U, [0, 1], dir(out));

  /** A patch of the face, proud of it by off */
  const on = (s, t, off) => {
    const q = face(s, t);
    return shut([q[0], q[1] + out[1] * off, q[2] + out[2] * off]);
  };
  // e: 2 an ellipse, high a rectangle with barely turned corners
  const disc = (off, rs, rt, e, r0 = 0, mid = 0.44) => {
    const n = coarse ? 12 : 24,
      pow = (c, k) => Math.sign(c) * Math.abs(c) ** k;
    put(
      (a, r) => on(pow(Math.cos(a), 2 / e) * rs * r, mid - pow(Math.sin(a), 2 / e) * rt * r, off),
      Array.from({ length: n + 1 }, (_, i) => (i / n) * Math.PI * 2),
      [Math.max(0.02, r0), 1],
      dir(out),
      { nf: () => dir(out) },
    );
  };
  const e = st.round ? 3 : 14;
  m.set(...CHROME);
  disc(0.002, 0.88, 0.35, e); // rim and reflector
  m.set([0.07, 0.075, 0.09], 0, 0.9);
  disc(0.0032, 0.79, 0.3, e);
  if (st.round) {
    m.set(LAMP, 0.55, 0.9, 10);
    disc(0.0044, 0.75, 0.27, 2.6);
    m.set(...CHROME);
    disc(0.0056, 0.4, 0.27, 2);
    m.set(LAMP, 2.6, 0.9, 10);
    disc(0.0068, 0.32, 0.215, 2);
    m.set(LAMP, 4.6, 0.9, 10);
    disc(0.008, 0.16, 0.11, 2);
  } else {
    m.set(LAMP, 0.9, 0.9, 10);
    disc(0.0044, 0.74, 0.26, 14);
    m.set(LAMP, 3.2, 0.9, 10);
    disc(0.0056, 0.6, 0.11, 8, 0, 0.45);
    // the flutes of the glass
    if (!coarse) {
      m.set('#2a2a30', 0, 0.8);
      for (const s of [-0.38, 0, 0.38]) put((a, t) => on(s + a * 0.022, t, 0.007), [-1, 1], [0.19, 0.69], dir(out));
    }
  }
}

export function podLids(m, S, p, id, coarse) {
  both(sx => lid(m, S, p, STYLE[id], sx, coarse));
  return m;
}

/** Fixed to the bonnet: the well under each lid, its outline showing as the shut line, and the two hinge blocks behind */
export function podWells(m, S, p, id, coarse) {
  const st = STYLE[id];
  both(sx => {
    const cx = sx * p.x,
      at = (s, v, lift) => {
        const [x, z] = plan(p, st, cx, s, v, GAP);
        return [x, S.top(x, z) + lift, z];
      };
    m.set(...WELL);
    patch(m, (s, v) => at(s, v, 0.0025), [-1, -0.6, -0.2, 0.2, 0.6, 1], rows(p, st, coarse), [0, 1, 0], { full: true });
    m.set(...BLACK);
    for (const s of [-1, 1]) {
      const x = cx + s * p.w * 0.27,
        z = p.z + p.d / 2 + GAP + 0.006;
      patch(
        m,
        (a, b) => {
          const Z = z + b * 0.009;
          return [x + a * 0.019, S.top(x + a * 0.019, Z) + LIFT * (1 - a * a * 0.6), Z];
        },
        [-1, 0, 1],
        [-1, 1],
        [0, 1, 0],
        { full: true },
      );
    }
  });
  return m;
}
export const podMatrix = (H, a) =>
  new THREE.Matrix4()
    .makeTranslation(0, H.y, H.z)
    .multiply(new THREE.Matrix4().makeRotationX(a))
    .multiply(new THREE.Matrix4().makeTranslation(0, -H.y, -H.z));
/** Turn the lids about their hinge. The geometry stays in car space: the paint shades by height there */
export function turnLids(o, H, a) {
  o.rotation.x = a;
  o.position.set(0, H.y, H.z).sub(new THREE.Vector3(0, H.y, H.z).applyEuler(o.rotation));
}
