// What bought parts change on the car itself: lips, skirts, brakes behind the wheels, a bottle in the back. Looks only: no physics, no hitbox.
// Car space: metres, origin on the ground under the middle, -z forward, +x right. Everything follows the car's own Shell.
// Cost: one merged mesh in the body (bodywork material), and the brakes as one instanced mesh of four (two for the player: discs turn,
// calipers do not). Nothing is built until a part is fitted; merged geometry is kept by car, levels and build.
import { showWear } from './wear.js';
import { THREE, Mesher, clamp, lerp } from './kit.js';
import { patch, lathe, pad, span } from './cars.js';
import { HULL } from './crash.js';
const PI = Math.PI;

// ---------- finishes: [colour, glow, gloss, mode] ----------
const PAINT = [[1, 1, 1], 0, 0.85, 7],
  BLACK = [[0.012, 0.011, 0.014], 0, 0.6, 0],
  MATT = [[0.006, 0.006, 0.008], 0, 0.15, 0],
  CARBON = [[0.014, 0.015, 0.019], 0, 0.85, 0],
  CARBON2 = [[0.05, 0.055, 0.068], 0.05, 0.9, 0],
  CHROME = [[0.55, 0.57, 0.62], 0.04, 0.95, 14],
  ALU = [[0.32, 0.34, 0.38], 0.1, 0.8, 14],
  GOLD = [[0.65, 0.42, 0.12], 0.12, 0.85, 14],
  RED = [[0.55, 0.012, 0.01], 0.3, 0.7, 0],
  NOS = [[0.012, 0.11, 0.62], 0.55, 0.9, 0],
  VIOLET = [[0.34, 0.07, 0.72], 0.3, 0.9, 14];
/** Prototype parts are the level 3 shapes in violet where those are gold or red */
const proto = f => (f === GOLD || (f[0][0] > 0.5 && f[0][1] < 0.03) ? VIOLET : f);

/**
 * Where each car's own bumpers are, which the parts have to follow. front, rear: [height of the lower edge, how far the bumper
 * stands out from the plan outline there]. core: the intercooler, flush in the mouth, at turbo 2 and 3: [height, half height, from x, to x, how far the bumper stands out at its
 * lower and upper edge, how far the pipes reach sideways]. From x above 0 it is two halves, either side of the number plate.
 * pipe: z where a new tailpipe ends (clear of the bumper, inside the hitbox).
 */
const CAR = {
  momo: {
    front: [0.2, 0.078],
    rear: [0.23, 0.074],
    core: [
      [0.246, 0.026, 0, 0.2, 0.058, 0.069, 0.04],
      [0.246, 0.03, 0, 0.215, 0.055, 0.069, 0.04],
    ],
    pipe: 1.778,
  },
  tsubame: {
    front: [0.19, 0.074],
    rear: [0.25, 0.07],
    core: [
      [0.272, 0.028, 0.214, 0.308, 0.075, 0.075, 0],
      [0.272, 0.036, 0.228, 0.325, 0.075, 0.075, 0],
    ],
    pipe: 2.19,
  },
  royale: {
    front: [0.175, 0.072],
    rear: [0.22, 0.09],
    core: [
      [0.258, 0.026, 0, 0.29, 0.099, 0.115, 0],
      [0.257, 0.031, 0, 0.312, 0.099, 0.115, 0.015],
    ],
    pipe: 2.358,
  },
  kagero: {
    front: [0.165, 0.04],
    rear: [0.17, 0.004],
    core: [
      [0.285, 0.032, 0.2, 0.34, 0.005, 0.005, 0.03],
      [0.285, 0.042, 0.195, 0.385, 0.005, 0.005, 0.05],
    ],
    pipe: 2.325,
  },
  suisei: {
    front: [0.16, 0.045],
    rear: [0.17, 0.008],
    core: [
      [0.272, 0.043, 0, 0.24, 0.005, 0.005, 0.04],
      [0.272, 0.058, 0, 0.3, 0.006, 0.006, 0.05],
    ],
    pipe: 2.215,
  },
  raiden: {
    front: [0.155, 0.11],
    rear: [0.2, 0.072],
    core: [
      [0.31, 0.052, 0, 0.32, 0.087, 0.087, 0.05],
      [0.31, 0.068, 0, 0.4, 0.087, 0.087, 0.06],
    ],
    pipe: 2.378,
  },
  gekko: {
    front: [0.12, 0.084],
    rear: [0.155, 0.032],
    core: [
      [0.205, 0.035, 0, 0.19, 0.006, 0.006, 0.04],
      [0.212, 0.05, 0, 0.22, 0.006, 0.006, 0.05],
    ],
    pipe: 2.315,
  },
  // the second-hand lot (js/lot.js). lz: where the bucket seat stands lengthwise, seat: how tall it is, where the usual one does not fit
  hakobi: {
    front: [0.33, 0.062],
    rear: [0.33, 0.004],
    core: [
      [0.318, 0.026, 0, 0.24, 0.006, 0.006, 0.04],
      [0.316, 0.034, 0, 0.32, 0.006, 0.006, 0.05],
    ],
    pipe: 1.652,
    lz: -1.1,
  },
  shirakaba: {
    front: [0.205, 0.076],
    rear: [0.205, 0.076],
    core: [
      [0.305, 0.034, 0, 0.3, 0.081, 0.083, 0.03],
      [0.303, 0.046, 0, 0.34, 0.081, 0.083, 0.03],
    ],
    pipe: 2.385,
  },
  shinkiro: {
    front: [0.13, 0.08],
    rear: [0.15, 0.006],
    core: [
      [0.258, 0.036, 0.22, 0.5, 0.006, 0.006, 0],
      [0.26, 0.05, 0.215, 0.62, 0.006, 0.006, 0],
    ],
    pipe: 2.165,
    lz: -0.32,
    seat: 0.56,
  },
};
/** The truck has no bonnet and no boot: carbon goes on its roof, bottles and hoop stand on the bed */
const TRUCK = 'hakobi',
  small = id => id === 'momo' || id === TRUCK,
  mid = id => id === 'gekko' || id === 'shinkiro';

/** The rear number plate of each car, as js/fleet.js (and cars.js for the Royale) place it: [y, extra z, width] */
const PLATE = {
  momo: [0.545, 0, 0.3],
  tsubame: [0.3, 0.068],
  royale: [0.335, 0, 0.33, 2.3215],
  kagero: [0.375],
  suisei: [0.35],
  raiden: [0.33, 0.075],
  gekko: [0.47, 0.006],
  hakobi: [0.415, 0.022, 0.26],
  shirakaba: [0.575, 0.002],
  shinkiro: [0.385, 0.006],
};
const BRASS = [[0.9, 0.56, 0.12], 0.55, 0.85, 14],
  SEAL = [[0.7, 0.02, 0.015], 0.9, 0.6, 0];
/** The car book's plate frame (js/carbook.js): a brass surround with a small red seal. Looks only */
function plateFrame(id, S) {
  const [y, off = 0, w = 0.33, fixed] = PLATE[id],
    z = fixed ?? Math.max(S.skin(5, y - 0.02)[2], S.skin(5, y + w / 2 + 0.02)[2]) + 0.012 + off,
    m = new Mesher(),
    x = w / 2 + 0.024,
    low = y - 0.024,
    high = y + w / 2 + 0.012;
  m.set(...BRASS);
  for (const h of [low, high]) m.box(0, h, z + 0.004, x * 2 + 0.018, 0.018, 0.008, '');
  for (const sx of [-x, x]) m.box(sx, low, z + 0.004, 0.018, high - low + 0.018, 0.008, '');
  m.set(...SEAL);
  m.box(x - 0.004, high - 0.008, z + 0.009, 0.036, 0.036, 0.006, '');
  return m.build();
}

// Merged bodywork by car, build and levels. The Tune screen previews a new mix at every focus, so only what some car shows and the
// last SPARE others are kept; the rest is disposed. The wheel pieces are few (one per brake and tyre level) and stay.
const cache = new Map(),
  turning = new Map(),
  SPARE = 24;
/** How much merged bodywork is held, and how much of it is on a car (for the checks) */
export const kept = () => ({ all: cache.size, used: [...cache.values()].filter(e => e.users).length, spare: SPARE });
/** Drop the oldest of what nothing shows until SPARE are left */
function trim() {
  let spare = 0;
  for (const e of cache.values()) if (!e.users) spare++;
  for (const [key, e] of cache) {
    if (spare <= SPARE) break;
    if (e.users) continue;
    e.g?.dispose();
    cache.delete(key);
    spare--;
  }
}

/**
 * Called once for each car built (js/fleet.js). kit: {group, body, skin, S (its Shell), specs, wheels, coarse (a rival, seen from
 * outside), id's extras: car (the built car, for its update), edge (front edge of the bonnet), pods, kw (wheel width)}.
 * Returns setParts(parts): parts as in a save, {engine: 0 to 3, ...}. {} must leave the car exactly as it was built.
 */
export function fitted(id, kit) {
  const { group, body, skin, S, specs, wheels, coarse } = kit;
  let now = 0,
    drop = 0,
    mesh = null,
    disc = null,
    cal = null,
    base = null,
    held = null,
    frame = null,
    hooked = false;
  const lv = v => clamp(v | 0, 0, 3), // a prototype (4) has the shape of 3 and its own finish
    px = v => +(v >= 4);

  /** After the car's own update: the body sits lower, and the cameras on it with it */
  const hook = () => {
    hooked = true;
    const car = kit.car,
      up = car.update;
    car.update = o => {
      up(o);
      if (!drop) return;
      body.position.y = -drop;
      if (!coarse) {
        const A = car.anchors;
        A.cockpit.y -= drop;
        A.hood.y -= drop;
        A.bumper.y -= drop;
      }
    };
  };

  return (parts = {}) => {
    showWear(skin, parts.wear, id, S); // the marks of the car's life: paint only (js/wear.js)
    const e = lv(parts.engine),
      t = lv(parts.turbo),
      ty = lv(parts.tyres),
      su = lv(parts.suspension),
      br = lv(parts.brakes),
      we = lv(parts.weight),
      ae = lv(parts.aero),
      ni = lv(parts.nitro),
      xe = px(parts.engine) || px(parts.turbo),
      xt = px(parts.tyres),
      xb = px(parts.brakes),
      xa = px(parts.aero),
      plate = parts.frame && !coarse ? 1 : 0, // the car book's plate frame
      key =
        e |
        (t << 2) |
        (ty << 4) |
        (su << 6) |
        (br << 8) |
        (we << 10) |
        (ae << 12) |
        (ni << 14) |
        (plate << 16) |
        (xe << 17) |
        (xt << 18) |
        (xb << 19) |
        (xa << 20);
    if (key === now) return;
    now = key;
    if (plate && !frame) {
      frame = new THREE.Mesh(plateFrame(id, S), skin);
      frame.name = 'book-frame';
      frame.layers.mask = group.layers.mask;
      body.add(frame);
    }
    if (frame) frame.visible = !!plate;

    // ----- stance: ride height, camber, tyre width -----
    drop = Math.min([0, 0.012, 0.024, 0.035][su], small(id) ? 0.031 : 1);
    if (drop && !hooked) hook();
    body.position.y = drop ? -drop : 0;
    const camber = su === 3 ? 0.045 : 0,
      wide = 1 + [0, 0.06, 0.11, 0.165][ty];
    if (coarse) {
      wheels.userData.wide = wide;
      wheels.userData.camber = camber;
    } else {
      base ||= wheels.map(w => w.r.scale.x);
      wheels.forEach((w, i) => {
        w.r.scale.x = base[i] * wide;
        w.p.rotation.z = camber * w.x;
      });
    }

    // ----- bodywork: everything that does not turn with a wheel -----
    const bk = `${id} ${coarse ? 1 : 0} ${e} ${t} ${we} ${ae} ${ni} ${xe} ${xa}`;
    let entry = cache.get(bk);
    if (!entry) {
      const m = new Mesher(),
        k = tools(m, id, kit),
        as = x => (x ? { ...k, s: f => k.s(proto(f)) } : k);
      if (e) exhausts(as(xe), e);
      if (t > 1) intercooler(k, t);
      if (we === 3) (id === TRUCK ? carbonRoof : carbonBonnet)(k);
      if (e === 3 || t === 3) vents(k, e === 3, t === 3);
      if (we) bucket(k);
      if (we > 1) hoop(k);
      if (ae) lip(as(xa), ae);
      if (ae > 1) skirts(as(xa), ae);
      if (ae > 2) race(as(xa));
      if (ni) bottles(k, ni);
      entry = { g: m.empty ? null : m.build(), users: 0 };
    }
    // newest at the end; what this car wore before is free to go unless another car wears it too
    entry.users++;
    cache.delete(bk);
    cache.set(bk, entry);
    if (held) held.users--;
    held = entry;
    trim();
    const g = entry.g;
    if (g) {
      if (!mesh) {
        mesh = new THREE.Mesh(g, skin);
        mesh.layers.mask = group.layers.mask;
        body.add(mesh);
      }
      mesh.geometry = g;
    }
    if (mesh) mesh.visible = !!g;

    // ----- brakes and tyre walls, four of each -----
    if (coarse) {
      disc = fit(disc, br || ty ? wheelBits(br, ty, xb, xt, true, true) : null, carried);
    } else {
      disc = fit(disc, br || ty ? wheelBits(br, ty, xb, xt, true, false) : null, (m, i) => turn(m, i, wheels[i].spin.rotation.x));
      cal = fit(cal, br ? wheelBits(br, ty, xb, xt, false, true) : null, (m, i) =>
        turn(m, i, (wheels[i].front ? 1.25 : -1.25) * wheels[i].x),
      );
    }
  };

  /** Instanced mesh of four that places itself from the wheels just before the scene is drawn */
  function fit(o, g, place) {
    if (g) {
      if (!o) {
        o = new THREE.InstancedMesh(g, skin, 4);
        o.frustumCulled = false;
        o.layers.mask = group.layers.mask;
        const up = THREE.InstancedMesh.prototype.updateMatrixWorld;
        o.updateMatrixWorld = function (force) {
          if (this.visible) {
            for (let i = 0; i < 4; i++) {
              place(M, i);
              this.setMatrixAt(i, M);
            }
            this.instanceMatrix.needsUpdate = true;
          }
          up.call(this, force);
        };
        group.add(o);
      }
      o.geometry = g;
    }
    if (o) o.visible = !!g;
    return o;
  }
  /** The player's wheel i, with the part turned a round its axle */
  function turn(m, i, a) {
    const w = wheels[i];
    w.p.updateMatrix();
    w.r.updateMatrix();
    m.multiplyMatrices(w.p.matrix, w.r.matrix).multiply(R.makeRotationX(a));
  }
  /** A rival's wheel i, read back from its instanced wheels: steering and place, but not the roll */
  function carried(m, i) {
    const a = wheels.instanceMatrix.array,
      o = i * 16,
      x = specs.wheels[i][0] > 0 ? 1 : -1,
      k = specs.tyreR / 0.31;
    m.makeRotationY(Math.atan2(-a[o + 2], a[o]));
    m.multiply(R.makeRotationZ(wheels.userData.camber || 0))
      .multiply(R.makeScale(kit.kw * (wheels.userData.wide || 1), k, k))
      .multiply(R.makeRotationX((i < 2 ? 1.25 : -1.25) * x))
      .setPosition(a[o + 12], a[o + 13], a[o + 14]);
  }
}
const M = new THREE.Matrix4(),
  R = new THREE.Matrix4();

// ---------- what turns with a wheel, in wheel space: axle along x, outer face +x, drawn for a .31 m tyre ----------
/** disc: brake disc and tyre wall (they turn). caliper: the part that stays, drawn at the top and turned into place */
function wheelBits(br, ty, xb, xt, disc, caliper) {
  return (
    turning.get(`w ${br} ${ty} ${xb}${xt} ${+disc} ${+caliper}`) ||
    (() => {
      const m = new Mesher(),
        s = st => m.set(...(xb ? proto(st) : st)),
        q = (r, a, x) => [x, Math.cos(a) * r, Math.sin(a) * r],
        /** flat piece of a ring on the face x, from radius r0 to r1 and angle a to b; lean twists the outer end */
        sector = (r0, r1, a, b, x, lean = 0) => m.quad(q(r0, b, x), q(r0, a, x), q(r1, a + lean, x), q(r1, b + lean, x)),
        rd = [0, 0.146, 0.162, 0.176][br];
      if (disc && br) {
        s(xb ? [[0.075, 0.078, 0.09], 0.06, 0.7, 0] : [[0.42, 0.43, 0.46], 0.12, 0.85, 14]); // ceramic is dark
        lathe(
          m,
          [
            [0.075, -0.012],
            [rd, -0.012],
            [rd, 0.008],
            [rd - 0.004, 0.011],
            [0.075, 0.011],
          ],
          28,
        );
        s(MATT);
        const n = br === 3 ? 10 : 8;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 2 * PI;
          sector(rd * 0.64, rd * 0.95, a, a + 0.055, 0.0128, 0.34); // slots
          if (br > 1)
            for (const [f, o] of [
              [0.69, 0.42],
              [0.8, 0.52],
              [0.9, 0.62],
            ])
              sector(rd * f - 0.006, rd * f + 0.006, a + o - 0.04, a + o + 0.04, 0.0128); // drillings
        }
        // the bell: a second piece in the middle at the top level
        s(br === 3 ? GOLD : [[0.09, 0.09, 0.1], 0, 0.6, 14]);
        lathe(
          m,
          [
            [rd * (br === 3 ? 0.58 : 0.54), 0.0125],
            [rd * (br === 3 ? 0.54 : 0.5), 0.022],
            [0.03, 0.024],
          ],
          20,
        );
        if (br === 3) {
          s(CHROME);
          for (let i = 0; i < 10; i++) sector(rd * 0.54, rd * 0.63, (i / 10) * 2 * PI - 0.06, (i / 10) * 2 * PI + 0.06, 0.0232);
        }
      }
      if (disc && ty) {
        // a polished bead round the rim: the wheel reads bigger, the tyre lower
        const r1 = 0.2 + [0, 0.026, 0.037, 0.046][ty];
        s([[0.3, 0.31, 0.35], 0.06, 0.9, 14]);
        lathe(
          m,
          [
            [0.212, 0.088],
            [0.218, 0.104],
            [r1 - 0.006, 0.107],
            [r1, 0.093],
          ],
          32,
        );
        if (ty > 1) {
          s(MATT);
          lathe(
            m,
            [
              [r1 + 0.001, 0.096],
              [r1 + 0.008, 0.108],
              [r1 + 0.016, 0.094],
            ],
            32,
          );
        }
        if (ty === 3) {
          // lettering on the wall, two words opposite each other
          s(xt ? [[0.42, 0.16, 0.8], 0.6, 0.2, 0] : [[0.5, 0.5, 0.52], 0.2, 0.2, 0]);
          for (const a0 of [-0.55, PI - 0.55])
            for (let i = 0, a = a0; i < 8; i++) {
              const w = [0.09, 0.05, 0.11, 0.07, 0.035, 0.1, 0.08, 0.09][i];
              sector(0.27, i % 3 ? 0.288 : 0.292, a, a + w * 0.8, 0.1035);
              sector(0.266, 0.273, a, a + w, 0.104);
              a += w + 0.042;
            }
        }
      }
      if (caliper && br) {
        const A = [0, 0.56, 0.7, 0.82][br],
          r0 = rd - 0.052,
          r1 = Math.min(rd + 0.012, 0.184),
          col = br === 2 ? [[0.85, 0.5, 0.01], 0.5, 0.7, 0] : [[0.7, 0.008, 0.006], br === 3 ? 0.6 : 0.4, 0.7, 0],
          as = span(-A, A, 8),
          face = (x, ra, rb, ref) => patch(m, (a, v) => q(lerp(ra, rb, v), a, x), as, [0, 1], ref, { full: true, nf: () => ref });
        s(col);
        face(0.03, r0, r1, [1, 0, 0]);
        for (const [r, sg] of [
          [r0, -1],
          [r1, 1],
        ])
          patch(m, (a, v) => q(r, a, lerp(-0.026, 0.03, v)), as, [0, 1], [0, sg, 0], { full: true });
        for (const a of [-A, A]) {
          const sg = Math.sign(a);
          const P = [q(r0, a, -0.026), q(r0, a, 0.03), q(r1, a, 0.03), q(r1, a, -0.026)];
          m.quad(...(sg > 0 ? P : [P[3], P[2], P[1], P[0]]));
        }
        // pistons: two, four, six
        s(br === 3 ? GOLD : CHROME);
        const n = [0, 1, 2, 3][br];
        for (let i = 0; i < n; i++) {
          const a = n === 1 ? 0 : lerp(-A * 0.62, A * 0.62, i / (n - 1));
          sector(r0 + 0.014, r1 - 0.012, a - 0.075, a + 0.075, 0.0315);
        }
        s([[0.92, 0.92, 0.94], 0.35, 0.2, 0]);
        sector(r1 - 0.008, r1 - 0.002, -A * 0.7, A * 0.7, 0.0318);
      }
      const g = m.build();
      turning.set(`w ${br} ${ty} ${xb}${xt} ${+disc} ${+caliper}`, g);
      return g;
    })()
  );
}

// ---------- drawing on one car ----------
const soft = (v, max) => (v <= max - 0.005 ? v : max - 0.005 * Math.exp(-(v - max + 0.005) / 0.03));
function tools(m, id, kit) {
  const { S, coarse } = kit,
    c = CAR[id],
    g = S.g,
    [len, wid, off] = HULL[id],
    xMax = wid / 2 + 0.052,
    zMin = -(len / 2 + off + 0.052),
    zMax = len / 2 - off + 0.055,
    ly = g.yt(g.zt[0]) - 1.288,
    lz = c.lz ?? g.zt[0] + 0.06;
  const k = {
    m,
    S,
    g,
    c,
    id,
    kit,
    coarse,
    ly,
    lz,
    xMax,
    zMin,
    zMax,
    royale: id === 'royale',
    s: st => m.set(...st),
    // eases into the limit instead of stopping at it: points that pile up on one line leave a patch without a normal
    hold: p => [Math.sign(p[0]) * soft(Math.abs(p[0]), xMax), p[1], -soft(-soft(p[2], zMax), -zMin)],
    /** A point at height y standing o out from the body (skin or bumper, whichever is further) at plan position u, side sx */
    out(sx, u, y, o, { ref = y, swept = 0 } = {}) {
      const [x, z] = S.out(u),
        [nx, nz] = S.nrm(u),
        d = Math.max(-S.inset(z, ref, nx), swept * nz * nz) + o;
      return k.hold([sx * (x + nx * d), y, z + nz * d]);
    },
    /** A patch and, mirrored, its twin on the other flank */
    pair(f, us, vs, ref) {
      for (const sx of [1, -1])
        patch(
          m,
          (a, b) => {
            const p = f(a, b, sx);
            return p;
          },
          us,
          vs,
          [sx * ref[0], ref[1], ref[2]],
          { full: true },
        );
    },
    /** z of the screen's foot and of the bonnet's front edge at x */
    cowl: x => g.zb[0] - g.bowB * (1 - Math.min(1, Math.abs(x) / g.xb(g.zb[0])) ** 2) - 0.1,
  };
  // where the flat of the bonnet starts, as z for x
  k.nose = k.royale ? x => S.F.zE + S.F.bow * (x / S.F.xc) ** 2 + 0.108 : kit.edge(true);
  return k;
}

/** Tailpipes. 1 a fat round one, 2 twins (or longer ones where there are two already), 3 the biggest, heat blued */
function exhausts(k, e) {
  const { m, c, kit, id } = k,
    all = kit.specs.exhausts,
    size = small(id) ? 0.82 : 1;
  const tip = (x, y, r, z1, blued) => {
    const z0 = z1 - 0.2,
      L = z1 - z0;
    m.move(x, y, z0, -PI / 2);
    const seg = k.coarse ? 10 : 20,
      run = (col, a, b, ra = r, rb = r) => {
        k.s(col);
        lathe(
          m,
          [
            [ra, a],
            [rb, b],
          ],
          seg,
          false,
        );
      };
    run(BLACK, 0, 0.02, r * 0.6, r * 0.86);
    if (blued) {
      run(CHROME, 0.02, L - 0.075);
      run([[0.55, 0.34, 0.09], 0.18, 0.95, 14], L - 0.075, L - 0.055);
      run([[0.34, 0.06, 0.34], 0.35, 0.95, 14], L - 0.055, L - 0.032);
      run([[0.04, 0.13, 0.8], 0.55, 0.95, 14], L - 0.032, L - 0.004);
    } else run(CHROME, 0.02, L - 0.004);
    // rolled lip, then the dark inside
    k.s(blued ? [[0.05, 0.16, 0.95], 0.6, 0.95, 14] : [[0.8, 0.82, 0.86], 0.22, 0.95, 14]);
    lathe(
      m,
      [
        [r, L - 0.004],
        [r - 0.002, L],
        [r - 0.009, L],
      ],
      seg,
    );
    m.set('#040306');
    lathe(
      m,
      [
        [r - 0.009, L],
        [r - 0.012, 0.06],
        [0, 0.06],
      ],
      seg,
    );
    m.pop();
  };
  for (const side of [-1, 1]) {
    const P = all.filter(p => Math.sign(p[0]) === side);
    if (!P.length) continue;
    const y = P[0][1],
      r0 = small(id) || id === 'tsubame' || id === 'royale' ? 0.035 : 0.048;
    if (P.length > 1) {
      // two pipes already: each gets fatter and longer
      const gap = Math.abs(P[0][0] - P[1][0]),
        r = Math.min(gap / 2 - 0.0015, [0, 0.043, 0.047, 0.05][e]);
      for (const p of P) tip(p[0], y, r, c.pipe - [0, 0.022, 0, 0][e], e === 3);
    } else {
      const x = P[0][0];
      if (e === 1) tip(x, y, Math.max(r0 + 0.014, 0.058) * size, c.pipe - 0.008, false);
      else if (e === 2) {
        const r = 0.047 * size;
        for (const s of [-1, 1]) tip(x + s * (r + 0.003), y, r, c.pipe - 0.004, false);
      } else tip(x, y + 0.008, 0.08 * size, c.pipe, true);
    }
  }
}

/** A finned core let into the front opening, flush with it, with slim end tanks; at 3 it is bigger and the polished pipes show */
function intercooler(k, t) {
  const { m, S, c } = k,
    [y, hh, x0, x1, o0, o1, reach] = c.core[t - 2],
    at = (x, yy, more = 0) => {
      const o = lerp(o0, o1, clamp((yy - y + hh) / (2 * hh), 0, 1));
      return k.out(Math.sign(x) || 1, S.uF(Math.abs(x)), yy, more, { ref: yy, swept: o });
    },
    strip = (a, b, ya, yb, more, n) =>
      patch(m, (x, v) => at(x, lerp(ya, yb, v), more), span(a, b, n), span(0, 1, yb - ya > 0.02 ? 6 : 1), [0, 0, -1], { full: true }),
    n = t === 2 ? 4 : 6;
  for (const [a, b] of x0
    ? [
        [-x1, -x0],
        [x0, x1],
      ]
    : [[-x1, x1]]) {
    const cols = x0 ? 5 : 14;
    k.s(MATT);
    strip(a - 0.006, b + 0.006, y - hh - 0.006, y + hh + 0.006, 0.0015, cols);
    // fins across the core, and fine uprights
    for (let i = 0; i < n; i++) {
      const yy = y - hh + (2 * hh * i) / n;
      k.s([[0.42, 0.45, 0.52], 0.3, 0.8, 0]);
      strip(a, b, yy + 0.0015, yy + (2 * hh) / n - 0.004, 0.0045, cols);
    }
    k.s(MATT);
    for (let x = a + 0.035; x < b - 0.015; x += 0.035) strip(x, x + 0.005, y - hh, y + hh, 0.0062, 1);
    // end tanks, half sunk into the opening
    k.s(CHROME);
    for (const x of [a - 0.006, b + 0.006]) m.bar(at(x, y - hh - 0.004, -0.009), at(x, y + hh + 0.004, -0.009), 0.028, 8);
  }
  if (t === 3)
    for (const s of [-1, 1]) {
      // boost pipe out of the outer tank and back into the body
      const p = at(s * (x1 + 0.006), y - hh * 0.4, -0.004),
        q = at(s * (x1 + 0.006 + reach * 0.7), y - hh * 0.75, -0.006),
        r = at(s * (x1 + 0.006 + reach), y - hh - 0.012, -0.034);
      k.s([[0.6, 0.62, 0.68], 0.25, 0.95, 14]);
      m.bar(p, q, 0.032, 8).bar(q, r, 0.032, 8);
      k.s([[0.02, 0.09, 0.45], 0.25, 0.6, 0]); // silicone coupler
      m.bar(
        [0, 1, 2].map(i => lerp(p[i], q[i], 0.5)),
        [0, 1, 2].map(i => lerp(p[i], q[i], 0.92)),
        0.039,
        8,
      );
    }
}

/** Twill over the bonnet: a fine weave following the metal, inside the shut lines, leaving the lamp lids painted */
function carbonBonnet(k) {
  const { m, S, kit, coarse } = k,
    cell = coarse ? 0.09 : 0.046,
    half = x => S.xi(x) - 0.052,
    zMid = (k.nose(0) + k.cowl(0)) / 2,
    nx = Math.round((2 * half(zMid)) / cell),
    nz = Math.round((k.cowl(0) - k.nose(0)) / cell),
    pods = kit.pods,
    P = (a, b) => {
      // a -1..1 across, b 0..1 from the front edge to the screen
      let x = a * half(zMid),
        z = 0;
      for (let i = 0; i < 3; i++) {
        z = lerp(k.nose(x) + 0.038, k.cowl(x) - 0.004, b);
        x = a * half(z);
      }
      return [x, S.top(x, z) + 0.0032, z];
    },
    N = p => {
      const e = 0.01,
        dx = (S.top(p[0] + e, p[2]) - S.top(p[0] - e, p[2])) / (2 * e),
        dz = (S.top(p[0], p[2] + e) - S.top(p[0], p[2] - e)) / (2 * e),
        l = Math.hypot(dx, 1, dz);
      return [-dx / l, 1 / l, -dz / l];
    };
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const a0 = -1 + (2 * i) / nx,
        a1 = -1 + (2 * (i + 1)) / nx,
        A = P(a0, j / nz),
        B = P(a1, j / nz),
        C = P(a1, (j + 1) / nz),
        D = P(a0, (j + 1) / nz),
        x = (A[0] + C[0]) / 2,
        z = (A[2] + C[2]) / 2;
      if (pods && Math.abs(Math.abs(x) - pods.x) < pods.w / 2 + 0.02 && Math.abs(z - pods.z) < pods.d / 2 + 0.02) continue;
      k.s((i + j) % 4 < 2 ? CARBON2 : CARBON);
      const s = [A, B, C, D].map(p => m.vert(...p, ...N(p)));
      // seen from above: A front left, B front right, C rear right, D rear left (+z is rearward)
      m.i.push(s[0], s[3], s[2], s[0], s[2], s[1]);
    }
}

/** The same twill over a roof */
function carbonRoof(k) {
  const { m, S, coarse } = k,
    nx = coarse ? 12 : 22,
    nz = coarse ? 12 : 24,
    P = (i, j) => {
      const p = S.roof(((2 * i) / nx - 1) * 0.94, 0.02 + (0.96 * j) / nz);
      return [p[0], p[1] + 0.0035, p[2]];
    };
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      k.s((i + j) % 4 < 2 ? CARBON2 : CARBON);
      m.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j));
    }
}

/** Louvres for the engine, a forward-facing scoop for the turbo. On the mid-engined car both go on the rear deck */
function vents(k, engine, turbo) {
  const { m, S, id } = k,
    zf = k.nose(0),
    zr = k.cowl(0);
  const top = (x, z, h) => [x, S.top(x, z) + h, z];
  /** a panel of slats on the body, centred at x z */
  const louvre = (x, z, w, d) => {
    k.s(MATT);
    patch(m, (a, b) => top(x + a * w * 0.5, z + b * d, 0.0062), [-1, 0, 1], span(-0.5, 0.5, 4), [0, 1, 0], { full: true });
    for (let i = 0; i < 4; i++) {
      const q = z - d / 2 + (i + 0.15) * (d / 4);
      k.s(i % 1 ? BLACK : CARBON2);
      patch(m, (a, b) => top(x + a * w * 0.43, q + b * d * 0.16, 0.008 + 0.018 * b), [-1, 0, 1], [0, 1], [0, 1, -0.5], {
        full: true,
      });
      k.s(MATT);
      patch(m, (a, b) => top(x + a * w * 0.43, q + d * 0.16, 0.008 + 0.018 * b), [-1, 0, 1], [0, 1], [0, 0, 1], { full: true });
    }
    k.s(CHROME);
    for (const s of [-1, 1])
      m.tube(
        span(-0.5, 0.5, 3).map(b => top(x + s * w * 0.52, z + b * d, 0.008)),
        0.007,
        4,
      );
  };
  /** a raised scoop with its mouth to the front, painted, with a dark throat */
  const scoop = (z0, len, w, h, over = (x, z) => S.top(x, z)) => {
    const H = [
        [0, 0.8],
        [0.07, 1],
        [0.45, 0.82],
        [1, 0],
      ],
      f = (a, v) => {
        const i = Math.min(2, Math.floor(v)),
          t = v - i,
          q = z0 + len * lerp(H[i][0], H[i + 1][0], t),
          e = Math.min(1, (1 - Math.abs(a)) * 5),
          x = a * w * (1 - 0.12 * (v / 3));
        return [x, over(x, q) + 0.004 + h * lerp(H[i][1], H[i + 1][1], t) * e, q];
      };
    k.s(PAINT);
    patch(m, f, [-1, -0.92, -0.8, -0.4, 0, 0.4, 0.8, 0.92, 1], [0, 0.5, 1, 1.5, 2, 2.5, 3], [0, 1, 0], { full: true });
    k.s(MATT);
    patch(
      m,
      (a, b) => {
        const p = f(a * 0.96, 0);
        return [p[0], lerp(over(p[0], z0) + 0.002, p[1] - 0.006, b), z0 + 0.004];
      },
      [-1, -0.8, 0, 0.8, 1],
      [0, 1],
      [0, 0, -1],
      { full: true },
    );
    k.s(CHROME);
    m.tube(
      [-1, -0.92, -0.8, -0.4, 0, 0.4, 0.8, 0.92, 1].map(a => f(a, 0)),
      0.007,
      4,
    );
  };
  if (id === TRUCK) {
    // slats in the boards over the engine, and a scoop on the roof
    if (engine) for (const s of [-1, 1]) louvre(s * 0.2, 0.86, 0.17, 0.26);
    if (turbo) scoop(-1.05, 0.5, 0.2, 0.085, (x, z) => S.roof(x / S.g.xt(z), (z - S.g.zt[0]) / (S.g.zt[1] - S.g.zt[0]))[1]);
    return;
  }
  if (mid(id)) {
    // over the engine, behind the canopy
    if (engine) scoop(1.34, 0.56, 0.2, 0.105);
    if (turbo) for (const s of [-1, 1]) louvre(s * 0.55, 1.7, 0.15, 0.34);
    return;
  }
  const d = zr - zf;
  if (engine) {
    const z = zf + d * (id === 'raiden' ? 0.76 : 0.66),
      x = Math.min(0.46, S.xi(z) * 0.64);
    for (const s of [-1, 1]) louvre(s * x, z, 0.155, Math.min(0.3, d * 0.3));
  }
  if (turbo) {
    if (id === 'momo') scoop(-1.375, 0.45, 0.27, 0.088);
    else scoop(zf + d * 0.3, Math.min(0.5, d * 0.45), id === 'raiden' ? 0.14 : 0.17, 0.066);
  }
}

/** A high-backed bucket behind the driver: carbon shell, red edge, the harness through its slots */
function bucket(k) {
  const { m, S, g, c, coarse, royale, ly, lz } = k,
    x0 = 0.36 * (coarse ? g.xb(0) / 0.735 : royale ? 1 : g.xb(-0.3 + lz) / 0.735),
    y0 = 0.56 + ly,
    z0 = 0.83 + lz,
    W = [
      [0, 0.22],
      [0.3, 0.215],
      [0.55, 0.285],
      [0.7, 0.25],
      [0.78, 0.15],
      [0.92, 0.165],
      [1, 0.11],
    ],
    half = v => {
      let i = 0;
      while (i < W.length - 2 && v > W[i + 1][0]) i++;
      return lerp(W[i][1], W[i + 1][1], clamp((v - W[i][0]) / (W[i + 1][0] - W[i][0]), 0, 1));
    },
    H = c.seat ?? 0.69,
    at = (a, v, o = 0) => [x0 + a * half(v), y0 + v * H, z0 + 0.13 * v - 0.075 * a * a + o],
    vs = [0, 0.15, 0.3, 0.42, 0.55, 0.63, 0.7, 0.78, 0.85, 0.92, 1];
  k.s([[0.1, 0.11, 0.135], 0.35, 0.9, 0]);
  patch(m, (a, v) => at(a, v, 0.045), [-1, -0.7, -0.35, 0, 0.35, 0.7, 1], vs, [0, 0, 1], { full: true });
  k.s([[0.3, 0.008, 0.012], 0.22, 0.2, 0]);
  patch(m, (a, v) => at(a, v, -0.005), [-1, -0.7, -0.35, 0, 0.35, 0.7, 1], vs, [0, 0, -1], { full: true });
  k.s([[0.85, 0.02, 0.012], 0.9, 0.6, 0]);
  for (const s of [-1, 1])
    m.tube(
      vs.map(v => at(s, v, 0.022)),
      0.018,
      5,
    );
  m.tube(
    [-1, -0.5, 0, 0.5, 1].map(a => at(a, 1, 0.022)),
    0.019,
    5,
  );
  for (const s of [-1, 1]) {
    k.s(MATT);
    patch(m, (a, v) => at(s * 0.45 + a * 0.24, v, 0.049), [-1, 1], [0.69, 0.76], [0, 0, 1], { full: true });
    k.s([[0.03, 0.2, 0.9], 0.8, 0.3, 0]); // shoulder straps, down the back to the floor
    patch(m, (a, v) => at(s * 0.45 + a * 0.17, v, 0.056), [-1, 1], [0.1, 0.35, 0.55, 0.73], [0, 0, 1], { full: true });
  }
}

/** Height of the glass or roof over the middle of the car at z, behind the screen */
const roofAt = (S, z) => {
  const g = S.g;
  if (z <= g.zt[1]) return g.yt(z);
  return S.rear(0, clamp(1 - (z - g.zt[1]) / (g.zb[1] - g.zt[1]), 0, 1))[1];
};
/** Roll hoop behind the seats, stays down to the rear deck, one diagonal */
function hoop(k) {
  if (k.id === TRUCK) {
    // a bar standing on the bed, over the gate frame
    k.s([[0.75, 0.76, 0.8], 0.28, 0.9, 14]);
    const a = 0.545,
      f = 0.645,
      T = 1.53;
    k.m.tube(
      [
        [-a, f, 0.2],
        [-a, T - 0.16, 0.2],
        [-a + 0.04, T - 0.04, 0.2],
        [-a + 0.14, T, 0.2],
        [a - 0.14, T, 0.2],
        [a - 0.04, T - 0.04, 0.2],
        [a, T - 0.16, 0.2],
        [a, f, 0.2],
      ],
      0.026,
      8,
    );
    for (const s of [-1, 1]) k.m.bar([s * (a - 0.01), T - 0.12, 0.2], [s * (a - 0.01), f, 0.86], 0.036, 6);
    k.s([[0.55, 0.01, 0.012], 0.3, 0.2, 0]);
    k.m.bar([-0.3, T, 0.2], [0.3, T, 0.2], 0.066, 8);
    return;
  }
  const { m, S, g, lz, id } = k,
    z = mid(id) ? 0.68 : Math.min(1.02 + lz, lerp(g.zt[1], g.zb[1], 0.45)),
    top = roofAt(S, z) - (z > g.zt[1] ? 0.055 : 0.06),
    w = Math.min(g.xt(Math.min(z, g.zt[1])) - 0.045, 0.6),
    zs = lerp(z, g.zb[1], 0.72),
    ys = Math.max(S.top(0.4, zs) - 0.02, 0.6);
  k.s([[0.75, 0.76, 0.8], 0.28, 0.9, 14]);
  const main = [
    [-w - 0.04, 0.4, z],
    [-w - 0.02, top - 0.2, z],
    [-w + 0.03, top - 0.055, z],
    [-w + 0.12, top, z],
    [w - 0.12, top, z],
    [w - 0.03, top - 0.055, z],
    [w + 0.02, top - 0.2, z],
    [w + 0.04, 0.4, z],
  ];
  m.tube(main, 0.022, 7);
  for (const s of [-1, 1])
    m.tube(
      [
        [s * (w - 0.08), top - 0.01, z],
        [s * (w - 0.14), ys, zs],
      ],
      0.018,
      6,
    );
  m.tube(
    [
      [-w, 0.55, z + 0.02],
      [w - 0.12, top - 0.02, z + 0.02],
    ],
    0.018,
    6,
  );
  // padding where a head could meet it
  k.s([[0.55, 0.01, 0.012], 0.3, 0.2, 0]);
  m.bar([0.08, top, z], [w - 0.14, top, z], 0.064, 8);
}

/** Front lip that follows the nose. 1: a painted blade with a black edge. 3: a wider carbon splitter on stays */
function lip(k, ae) {
  const { m, S, c } = k,
    [fy, sw] = c.front,
    splitter = ae === 3,
    zEnd = S.axles[0] - S.arch - 0.015,
    us = [...span(0, 1, 6), ...span(1, 2, 9).slice(1), ...(S.uz(zEnd) > 2.01 ? [S.uz(zEnd)] : [])],
    y = Math.max(fy - (splitter ? 0.042 : 0.02), 0.085),
    reach = splitter ? 0.085 : 0.042,
    opt = { ref: fy, swept: sw },
    P = (o, h) => (u, _, sx) => k.out(sx, u, h, o, opt),
    band = (o0, h0, o1, h1, ref) => k.pair((u, v, sx) => k.out(sx, u, lerp(h0, h1, v), lerp(o0, o1, v), opt), us, [0, 1], ref);
  const t = splitter ? 0.018 : 0.016,
    top = y + t;
  k.s(splitter ? CARBON2 : PAINT);
  band(-0.05, top, reach - 0.006, top, [0, 1, 0]);
  if (!splitter) {
    // the painted face standing up from the blade to the bumper
    band(0.004, fy + 0.05, reach - 0.012, top, [0, 0.4, -1]);
  }
  k.s(splitter ? ALU : BLACK);
  band(reach - 0.006, top, reach, y + t * 0.4, [0, 0.3, -1]);
  k.s(splitter ? [[0.7, 0.02, 0.015], 0.35, 0.6, 0] : BLACK);
  band(reach, y + t * 0.4, reach - 0.006, y - 0.004, [0, -0.3, -1]);
  k.s(MATT);
  band(reach - 0.006, y - 0.004, -0.07, y - 0.004, [0, -1, 0]);
  // close the ends
  const ue = us[us.length - 1];
  for (const sx of [1, -1]) {
    const q = [
      k.out(sx, ue, y - 0.004, -0.06, opt),
      k.out(sx, ue, y - 0.004, reach, opt),
      k.out(sx, ue, top, reach, opt),
      k.out(sx, ue, top, -0.05, opt),
    ];
    m.quad(...(sx > 0 ? [q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[3]]));
  }
  if (splitter) {
    // stays from the nose down to the splitter's leading edge
    for (const x of [-0.42, 0.42]) {
      const u = S.uF(Math.abs(x)),
        sx = Math.sign(x),
        a = k.out(sx, u, fy + 0.13, 0.004, { ref: fy + 0.13, swept: sw - 0.015 }),
        b = k.out(sx, u, top, reach - 0.024, opt);
      k.s([[0.75, 0.76, 0.8], 0.45, 0.9, 14]);
      m.bar(a, b, 0.014, 6);
      k.s(GOLD);
      const mid = i => [0, 1, 2].map(j => lerp(a[j], b[j], i));
      m.bar(mid(0.38), mid(0.62), 0.024, 6);
    }
  }
}

/** Side skirts between the arches: painted upper part, carbon blade along the road; at 3 a fin stands at the rear end */
function skirts(k, ae) {
  const { m, S } = k,
    z0 = S.axles[0] + S.arch + 0.02,
    z1 = S.axles[1] - S.arch - 0.02,
    y = S.sill,
    us = span(S.uz(z0), S.uz(z1), 16),
    at = (sx, u, h, o) => {
      // a little pinched at both ends, where it meets the arches
      const t = (u - us[0]) / (us[us.length - 1] - us[0]),
        e = 0.35 + 0.65 * Math.min(1, Math.min(t, 1 - t) * 9);
      return k.out(sx, u, h, o * e, { ref: Math.max(h, y + 0.02) });
    },
    band = (o0, h0, o1, h1, ref) => k.pair((u, v, sx) => at(sx, u, lerp(h0, h1, v), lerp(o0, o1, v)), us, [0, 1], ref);
  k.s(PAINT);
  band(0.006, y + 0.105, 0.038, y + 0.084, [1, 0.8, 0]);
  band(0.038, y + 0.084, 0.05, y + 0.012, [1, 0.1, 0]);
  k.s(MATT);
  band(0.05, y + 0.012, 0.03, y + 0.004, [1, -1, 0]);
  k.s(CARBON2);
  band(0.02, y + 0.004, 0.078, y - 0.012, [0, 1, 0]);
  k.s(ALU);
  band(0.078, y - 0.012, 0.078, y - 0.03, [1, 0, 0]);
  k.s(MATT);
  band(0.078, y - 0.03, -0.04, y - 0.03, [0, -1, 0]);
  for (const sx of [1, -1])
    for (const [u, sg] of [
      [us[0], -1],
      [us[us.length - 1], 1],
    ]) {
      const P = [at(sx, u, y - 0.03, -0.01), at(sx, u, y - 0.03, 0.07), at(sx, u, y + 0.084, 0.038), at(sx, u, y + 0.105, 0.004)];
      k.s(BLACK);
      m.quad(...(sg * sx < 0 ? P : [P[3], P[2], P[1], P[0]]));
    }
  if (ae === 3)
    for (const sx of [1, -1]) {
      const a = at(sx, S.uz(z1 - 0.17), y - 0.012, 0.074),
        b = at(sx, S.uz(z1 - 0.01), y - 0.012, 0.074),
        c = [b[0], b[1] + 0.13, b[2] + 0.005];
      k.s(CARBON2);
      m.tri(a, b, c).tri(a, c, b);
      k.s([[0.75, 0.02, 0.015], 0.4, 0.6, 0]);
      m.bar(a, c, 0.012, 4);
    }
}

/** Level 3: canards on the front corners and a finned diffuser under the tail */
function race(k) {
  const { m, S, c } = k,
    [fy, fs] = c.front,
    [ry, rs] = c.rear;
  // two small wings on each corner, rising to the rear
  for (const sx of [1, -1])
    for (const [h, len, out] of [
      [fy + 0.12, 1, 0.075],
      [fy + 0.215, 0.82, 0.058],
    ]) {
      const us = span(1.12, 1.12 + 0.82 * len, 5),
        f = (lift, o) => u => {
          const t = (u - us[0]) / (us[us.length - 1] - us[0]);
          return k.out(sx, u, h + 0.07 * t * t + lift, o < 0 ? o : o * Math.sin((0.12 + 0.88 * t) * PI * 0.82), {
            ref: h,
            swept: fs - 0.01,
          });
        },
        A = us.map(f(0, -0.012)),
        B = us.map(f(-0.012, out));
      k.s([[0.05, 0.056, 0.072], 0.18, 0.9, 0]);
      m.surface([A, B], false, sx < 0);
      k.s(CARBON);
      m.surface([B, A], false, sx < 0);
      k.s([[0.6, 0.015, 0.012], 0.3, 0.6, 0]);
      m.tube(B, 0.005, 4);
    }
  // diffuser: a carbon panel under the bumper, raked forward to the road, fins standing on it
  const yTop = Math.max(ry + 0.075, 0.262),
    yLow = Math.max(ry - 0.07, 0.092),
    end = x => k.out(Math.sign(x) || 1, S.uR(Math.abs(x)), ry + 0.04, 0, { ref: ry + 0.02, swept: rs })[2],
    half = Math.min(S.R.xc + 0.08, S.W(S.R.cz) - 0.08),
    tips = k.kit.specs.exhausts.map(p => p[0]),
    P = (x, v, o = 0) => {
      // v 0 the foot, 1 the top edge
      const z = end(x);
      return [x, lerp(yLow, yTop, v), Math.min(z + lerp(-0.075, 0.016, Math.sqrt(v)) + o, k.zMax)];
    };
  k.s([[0.035, 0.038, 0.048], 0.16, 0.85, 0]);
  patch(m, (x, v) => P(x, v), span(-half, half, 12), [0, 0.25, 0.5, 0.75, 1], [0, -0.3, 1], { full: true });
  k.s(MATT);
  patch(m, (x, v) => [x, yLow + 0.004 * v, Math.min(end(x) - 0.075 - v * 0.2, k.zMax)], span(-half, half, 8), [0, 1], [0, -1, 0], {
    full: true,
  });
  // trim along the top and the foot, so the panel reads against a dark road
  k.s([[0.5, 0.012, 0.01], 0.45, 0.6, 0]);
  m.tube(
    span(-half, half, 10).map(x => P(x, 1, 0.003)),
    0.009,
    4,
  );
  k.s([[0.14, 0.15, 0.18], 0.1, 0.9, 0]);
  m.tube(
    span(-half, half, 10).map(x => P(x, 0, 0.004)),
    0.008,
    4,
  );
  for (const x of [-half, -0.3, -0.1, 0.1, 0.3, half]) {
    // fins keep clear of the pipes
    if (Math.abs(x) < half - 0.01 && tips.some(t => Math.abs(t - x) < 0.12)) continue;
    const z1 = Math.min(end(x) + 0.05, k.zMax),
      A = [x, yLow, end(x) - 0.14],
      B = [x, yLow - 0.008, z1],
      C = P(x, 0.66, 0.004);
    k.s([[0.045, 0.05, 0.064], 0.12, 0.5, 0]);
    for (const dx of [-0.008, 0.008]) {
      const T = [A, B, C].map(p => [p[0] + dx, p[1], p[2]]);
      m.tri(T[0], T[1], T[2]).tri(T[0], T[2], T[1]);
    }
    k.s([[0.11, 0.12, 0.15], 0.08, 0.6, 0]);
    m.bar(B, C, 0.018, 4);
  }
}

/** Nitrous bottles lying across the car behind the rear glass; at 3 also a purge pipe at the foot of the screen */
function bottles(k, n) {
  const { m, S, g, id, coarse } = k,
    bed = id === TRUCK,
    hatch = id === 'momo' || id === 'shirakaba',
    // the tsubame's slats would hide them: there the tail panel is cut open between the lamps. Momo's tailgate is nearly upright
    open = id === 'tsubame',
    back = open ? k.out(1, S.uR(0), 0.72, 0)[2] : 0,
    z = open ? back + 0.05 : bed ? 0.4 : lerp(g.zt[1], g.zb[1], hatch ? -0.6 : 0.56),
    r = [0, 0.05, 0.068, 0.062][n],
    deck = open ? 0.6 : S.top(0, z) - 0.03,
    roof = open || bed ? 0 : roofAt(S, z) - 0.05,
    y = open ? 0.716 : hatch || bed ? deck + r + 0.1 : Math.min(Math.max(deck + r, roof - r - 0.085), roof - r),
    seg = coarse ? 10 : 18;
  if (open) {
    k.s(MATT);
    patch(m, (x, v) => [x, lerp(0.622, 0.818, v), back + 0.022], span(-0.33, 0.33, 4), [0, 1], [0, 0, 1], { full: true });
    k.s(CHROME);
    m.tube(
      [
        [-0.33, 0.622, back + 0.025],
        [0.33, 0.622, back + 0.025],
        [0.33, 0.818, back + 0.025],
        [-0.33, 0.818, back + 0.025],
        [-0.33, 0.622, back + 0.025],
      ],
      0.011,
      6,
    );
  }
  const bottle = (x, len, zz) => {
    m.move(x, y, zz);
    k.s(NOS);
    lathe(
      m,
      [
        [0, -len / 2],
        [r * 0.7, -len / 2 + 0.004],
        [r, -len / 2 + 0.03],
        [r, len / 2 - 0.045],
        [r * 0.8, len / 2 - 0.015],
        [r * 0.34, len / 2],
      ],
      seg,
      false,
    );
    k.s([[0.85, 0.86, 0.9], 0.45, 0.3, 0]); // the label
    lathe(
      m,
      [
        [r + 0.0015, -len * 0.14],
        [r + 0.0015, len * 0.1],
      ],
      seg,
      false,
    );
    k.s(CHROME);
    lathe(
      m,
      [
        [r * 0.34, len / 2],
        [r * 0.34, len / 2 + 0.035],
        [0, len / 2 + 0.036],
      ],
      10,
    );
    k.s([[0.7, 0.02, 0.015], 0.5, 0.6, 0]); // valve wheel
    m.move(len / 2 + 0.028, 0, 0);
    lathe(
      m,
      [
        [0, -0.008],
        [r * 0.55, -0.008],
        [r * 0.55, 0.008],
        [0, 0.008],
      ],
      8,
    );
    m.pop();
    k.s(ALU); // two straps down to the shelf
    for (const s of [-0.3, 0.27]) {
      lathe(
        m,
        [
          [r + 0.002, len * s - 0.012],
          [r + 0.006, len * s],
          [r + 0.002, len * s + 0.012],
        ],
        seg,
      );
      m.box(len * s, -r - 0.05, 0, 0.028, 0.055, r * 1.5, '');
      if (y - r - 0.05 > deck) m.bar([len * s, -r - 0.04, 0], [len * s, deck - y - 0.02, 0.03], 0.022); // a leg down to the deck
    }
    m.pop();
  };
  const braid = (x, zz) => {
    k.s([[0.6, 0.62, 0.68], 0.3, 0.8, 14]);
    m.tube(
      [
        [x, y, zz],
        [x + 0.06, y + 0.015, zz],
        [x + 0.1, y - 0.04, zz - 0.03],
        [x + 0.1, open ? y - r : y - r - 0.09, zz - (open ? 0.04 : 0.09)],
      ],
      0.009,
      5,
    );
  };
  if (n === 1) {
    bottle(-0.14, 0.3, z);
    braid(0.04, z);
  } else if (n === 2) {
    bottle(-0.04, 0.54, z);
    braid(0.26, z);
    k.s(CHROME); // gauge on top, facing the back window
    m.move(0.09, y + r + 0.022, z, -PI / 2);
    lathe(
      m,
      [
        [0, -0.012],
        [0.032, -0.012],
        [0.036, 0.012],
        [0.029, 0.014],
      ],
      14,
    );
    m.set([0.9, 0.9, 0.86], 0.8, 0, 0);
    lathe(
      m,
      [
        [0.029, 0.013],
        [0, 0.014],
      ],
      14,
    );
    m.set('#c01818', 0.6);
    m.bar([0.015, 0, -0.004], [0.015, 0.018, 0.014], 0.005);
    m.pop();
  } else {
    for (const s of [-1, 1]) {
      bottle(s * 0.215, 0.34, z);
    }
    // solenoids on a plate between them, and the lines into it
    k.s(ALU);
    m.box(0, y - r - 0.015, z, 0.075, 0.018, 0.09, '');
    for (const s of [-1, 1]) {
      k.s([[0.75, 0.02, 0.015], 0.45, 0.7, 0]);
      m.box(s * 0.018, y - r, z, 0.028, 0.055, 0.04, '');
      k.s(GOLD);
      m.cyl(s * 0.018, y - r + 0.055, z, 0.01, 0.01, 0.022, 8);
      k.s([[0.6, 0.62, 0.68], 0.3, 0.8, 14]);
      m.tube(
        [
          [s * 0.02, y - r + 0.07, z],
          [s * 0.035, y + 0.035, z],
          [s * 0.03, y + 0.005, z],
          [s * 0.05, y, z],
        ],
        0.008,
        5,
      );
    }
    // purge: a short pipe standing at the bonnet's rear edge, driver's side
    const x = 0.47,
      zp = k.cowl(x) - 0.03,
      yp = S.top(x, zp);
    k.s(CHROME);
    m.bar([x, yp - 0.01, zp], [x, yp + 0.04, zp + 0.01], 0.032, 10);
    m.bar([x, yp + 0.04, zp + 0.01], [x + 0.012, yp + 0.07, zp + 0.035], 0.026, 10);
    k.s([[0.04, 0.13, 0.8], 0.7, 0.9, 14]);
    m.bar([x + 0.012, yp + 0.07, zp + 0.035], [x + 0.016, yp + 0.079, zp + 0.043], 0.032, 10);
  }
}
