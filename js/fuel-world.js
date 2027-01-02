// Fuel and the petrol stations in the campaign (`camp.fuel`). Rules and places: js/fuel.js, how they look: js/fuel-look.js, what the
// screen shows: js/fuel-ui.js. The stations stand while the campaign is on, whatever the house rules say; only in free roam with the rule
// on are the cones gone from the way in, and only there does a car use anything.
//   Walls: Campaign.drive asks `near`. The camera gets the room by path.extra. Lights: `lamps`, asked by main.js.
//   In town a station takes the room of some houses. That is cut before the slip roads cut theirs and given back after them.
import { THREE, clamp } from './kit.js';
import { ROAD, DOWN, route } from './net.js';
import { farOf } from './places.js';
import { carve, carving } from './districts/ramps.js';
import { aside } from './seasons.js';
import { courts } from './finds.js';
import * as F from './fuel.js';
import * as L from './fuel-look.js';

const { abs, max, min, hypot, sin, cos, atan2, PI, floor, round } = Math,
  SEEN = 620, // metres: further off a station is not drawn
  NEAR = 150, // its people are only there from here
  PACE = 1.9; // metres a second, on foot
/** What each place needs: land: made-up ground of its own, rail: open to the view behind, gap: where the houses beside it now end (in the
 *  station's own space, x along the kerb), fronts: houses beyond that need a new front, cut: as gap, and nothing is built in it */
const SITE = {
  'fuel-tower': { rail: true, cut: [-11.95, 13.4] }, // a disco begins at 12.1
  'fuel-pier': { land: true, rail: true, deep: 7 },
  'fuel-electric': { cut: [-14.5, 13.7] },
  'fuel-lantern': {
    gap: [-19.3, 19.5],
    fronts: [
      [-27.4, -19.5],
      [19.7, 27.1],
    ],
  },
  'fuel-pass': { land: true, rail: true, deep: 14 },
  'fuel-yamate': {},
  'fuel-fields': { land: true, rail: true, deep: 3 },
  'fuel-shore': { land: true, rail: true, deep: 8 },
};

export function createFuel(E, camp) {
  const sets = {}, // the stations of each world
    kept = {}, // each station, once built
    q = new THREE.Vector3(),
    at = new THREE.Vector3();
  let A = null,
    mats = null,
    crew = null,
    wrapped = null,
    here = null, // the station the car is on
    zone = 0,
    wait = 0, // seconds stood still under the roof
    serving = null, // {P, from, yen, paid, id, said}
    flows = false, // petrol is running
    done = 0, // seconds since they finished
    id = null, // whose tank `level` is
    level = 1,
    wrote = -1,
    warned = 0, // what has been said: 1 that it is low, 2 on the reserve, 3 empty (`stageOf`)
    call = null, // the can: {t, state}
    line = null, // what is being said: {jp, en, t}
    said = {},
    hose = null;

  // ---------------------------------------------------------------- building
  const prep = () => {
    if (A) return;
    A = L.paint(F.STATIONS);
    mats = L.materials(A);
    for (const k in mats) mats[k].userData.kept = mats[k].userData.whole = true; // js/lod.js measures from the origin: these are moved by a matrix
  };
  const models = {};
  function model(chain) {
    if (models[chain]) return models[chain];
    const { m, g, w } = L.buildStation(chain, A);
    return (models[chain] = { m: m.build(), g: g.build(), w: w.build() });
  }
  function station(P) {
    if (kept[P.id]) return kept[P.id];
    prep();
    const { path } = ROAD[P.road],
      group = new THREE.Group(),
      frame = path.faceRoad(P.s, P.side * F.kerb(P), 0),
      M = model(P.chain),
      add = (geo, mat, order = 0) => {
        const o = geo.isMesh ? geo : new THREE.Mesh(geo, mat);
        o.matrixAutoUpdate = false;
        if (!geo.isMesh) o.matrix.copy(frame);
        o.renderOrder = order;
        group.add(o);
        return o;
      },
      up = F.lift(P, 0, 6);
    group.name = P.id;
    group.matrixAutoUpdate = false;
    frame.multiply(new THREE.Matrix4().makeTranslation(0, up - 0.06, 0));
    const ground = add(L.buildGround(P, frame)),
      site = L.buildSite(P, A, SITE[P.id]);
    add(M.m, mats.night);
    add(site.m.build(), mats.night);
    const cones = add(L.buildCones(P).build(), mats.night),
      glow = add(M.g, L.glow(), 2);
    glow.name = 'glow';
    if (!site.g.empty) add(site.g.build(), L.glow(), 2);
    const panes = add(M.w, L.panes(), 1);
    group.updateMatrixWorld(true);
    const p = path.pos(P.s, P.side * (F.kerb(P) + 5)),
      C = F.CHAINS[P.chain],
      lamp = (x, y, z, r, power, down) => {
        q.set(x, y, z).applyMatrix4(frame);
        return { s: P.s, x: q.x, y: q.y, z: q.z, r, c: C.light.map(v => v * power * 2.2), down };
      };
    return (kept[P.id] = {
      P,
      group,
      frame,
      inv: frame.clone().invert(),
      cones,
      panes,
      rm: ground.material,
      x: p.x,
      z: p.z,
      lights: [
        lamp(-5, 4.6, -4.6, 19, 0.62, 0.75),
        lamp(5, 4.6, -4.6, 19, 0.62, 0.75),
        lamp(0, 4.2, 1.2, 15, 0.34, 0.7),
        lamp(-6, 2.5, -9.4, 9, 0.3, 0),
      ],
    });
  }
  /** Room for one: a box round it and what goes. d is counted in from the kerb */
  function room(w, P) {
    const { path } = ROAD[P.road],
      k = F.kerb(P),
      site = SITE[P.id],
      far = P.L + (site.land ? 2.2 : 1.7),
      a = site.cut ? site.cut[0] : site.gap ? min(-far, site.gap[0] + 0.4) : -far, // in the station's own space, whose x runs against s on the right-hand side
      b = site.cut ? site.cut[1] : site.gap ? max(far, site.gap[1] - 0.4) : far,
      box = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 },
      p0 = path.at(P.s),
      low = site.land ? 0.03 : 0.24;
    for (const x of [-26, 0, 26])
      for (const o of [k, k + 18]) {
        const p = path.pos(P.s + x, P.side * o, 0, at);
        box.x0 = min(box.x0, p.x);
        box.x1 = max(box.x1, p.x);
        box.z0 = min(box.z0, p.z);
        box.z1 = max(box.z1, p.z);
      }
    const inside = (px, y, pz) => {
      let c = p0,
        s = P.s;
      for (let i = 0; i < 3; i++) {
        s += (px - c.x) * sin(c.a) - (pz - c.z) * cos(c.a);
        c = path.at(s);
      }
      const d = ((px - c.x) * cos(c.a) + (pz - c.z) * sin(c.a)) * P.side - k,
        x = (s - P.s) * -P.side,
        base = c.y || 0;
      if (y < base + low || y > base + 40) return false;
      if (d > -0.12 && d < 4.4) return x > max(a, -P.L - 0.6) && x < P.L + (d < 1 ? 0.1 : 0.6);
      return d >= 4.4 && d < L.BACK + (site.land ? 1.5 : -0.6) && x > a && x < b;
    };
    return [w.group, box, inside];
  }
  /** Tufts of grass and posts drawn many at a time: those on the forecourt go. Only where the place itself is thrown away or never seen in casual mode */
  function mow(w, inside) {
    const m = new THREE.Matrix4();
    w.group.updateMatrixWorld(true);
    w.group.traverse(o => {
      if (!o.isInstancedMesh || o.instanceMatrix.usage !== THREE.StaticDrawUsage) return;
      let n = 0;
      for (let i = 0; i < o.instanceMatrix.count; i++) {
        o.getMatrixAt(i, m);
        q.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
        if (!inside(q.x, q.y + 0.5, q.z) && !inside(q.x, q.y + 3, q.z)) continue;
        o.setMatrixAt(i, m.makeScale(0, 0, 0));
        n++;
      }
      if (n) o.instanceMatrix.needsUpdate = true;
    });
  }
  const keepers = w => [...(w.rms || [w.rm]), ...(w.keep || [])];
  function show(o) {
    for (const k of o.list) if (k.group.parent !== o.w.group) o.w.group.add(k.group);
    o.on = true;
  }
  /** Stations of the city and of the pass: they stay */
  function build(di) {
    const w = E.worlds()[di];
    if (!w || farOf(di)) return null;
    if (sets[di]) return sets[di];
    const list = F.STATIONS.filter(P => ROAD[P.road].di === di);
    if (!list.length) return null;
    return aside(() => {
      const o = { w, list: list.map(station), gaps: [] };
      for (const P of list) {
        const where = room(w, P),
          gap = carve(...where, keepers(w));
        if (di > DOWN) mow(w, where[2]);
        gap.on(true); // the next one, and the slip roads, begin with what is left
        o.gaps.push(gap);
      }
      sets[di] = o;
      if (h.up) show(o);
      return o;
    });
  }
  function set(v) {
    if (h.up === v) return;
    h.up = v;
    courts.length = 0;
    if (v) for (const P of F.STATIONS) if (P.road === 'roppongi') courts.push([P.s, P.side]);
    for (const di in sets) {
      const o = sets[di];
      if (farOf(+di)) continue;
      for (const g of v ? o.gaps : [...o.gaps].reverse()) g.on(v);
      if (v) show(o);
      else {
        for (const k of o.list) o.w.group.remove(k.group);
        if (o.w.rms) o.w.rms = o.w.rms.filter(m => !o.list.some(k => k.rm === m));
        o.on = false;
      }
    }
  }

  // ---------------------------------------------------------------- the people
  const SKINS = {};
  function person(chain, slot) {
    const g = (SKINS[chain] ||= (() => {
        const s = L.buildStaff(chain);
        return { body: s.body.build(), arm: s.arm.build(), leg: s.leg.build() };
      })()),
      root = new THREE.Group(),
      body = new THREE.Mesh(g.body, mats.people),
      limb = (geo, parent, x, y) => {
        const o = new THREE.Mesh(geo, mats.people);
        o.position.set(x, y, 0);
        parent.add(o);
        return o;
      };
    body.position.y = 0.91;
    root.add(body);
    return {
      slot,
      root,
      body,
      armL: limb(g.arm, body, 0.2, 0.47),
      armR: limb(g.arm, body, -0.2, 0.47),
      legL: limb(g.leg, root, 0.085, 0.91),
      legR: limb(g.leg, root, -0.085, 0.91),
      x: 0,
      z: 0,
      yaw: 0,
      step: 0,
      walk: 0,
      pose: { bend: 0, l: 0, r: 0, lo: 0.08, ro: 0.08 },
      act: 'stand',
      t: 0,
      phase: slot * 1.7,
    };
  }
  const teams = {};
  function team(chain) {
    crew = teams[chain] ||= aside(() => [person(chain, 0), person(chain, 1)]);
    for (const c in teams) for (const p of teams[c]) if (c !== chain && p.root.parent) p.root.removeFromParent();
    return crew;
  }
  const local = (S, x, z) => q.set(x, 0, z).applyMatrix4(S.inv);
  const world = (S, x, z) => q.set(x, 0, z).applyMatrix4(S.frame);
  /** The ground under somebody at a station */
  const floorAt = (S, x, z) => {
    const p = local(S, x, z);
    if (abs(p.x) < F.ISLAND.hx && abs(-p.z - F.ISLAND.d) < F.ISLAND.hd) return S.frame.elements[13] + 0.34;
    return S.frame.elements[13] + 0.05;
  };
  /** Walks towards a place, round the car if that is in the way */
  function walkTo(p, x, z, dt, run = 1) {
    const dx = x - p.x,
      dz = z - p.z,
      d = hypot(dx, dz);
    let v = 0;
    if (d > 0.06) {
      v = min(PACE * run, d * 3 + 0.3);
      p.x += (dx / d) * min(d, v * dt);
      p.z += (dz / d) * min(d, v * dt);
    }
    // out of the car's way
    const c = camp.path.pos(camp.body.s, camp.body.lat, 0, at),
      a = camp.path.at(camp.body.s).a + camp.body.psi,
      fx = sin(a),
      fz = -cos(a),
      rx = cos(a),
      rz = sin(a),
      ox = p.x - c.x,
      oz = p.z - c.z,
      along = ox * fx + oz * fz,
      across = ox * rx + oz * rz,
      hl = camp.body.length / 2 + 0.42,
      hw = camp.body.width / 2 + 0.36;
    if (abs(along) < hl && abs(across) < hw) {
      const ex = hl - abs(along),
        ey = hw - abs(across);
      const go = (dx * fx + dz * fz) / (d || 1),
        side = (dx * rx + dz * rz) / (d || 1);
      if (ey < ex) {
        const k = (across < 0 ? -1 : 1) * ey;
        p.x += rx * k + (d > 0.3 ? fx * (go < 0 ? -1 : 1) * PACE * run * dt : 0);
        p.z += rz * k + (d > 0.3 ? fz * (go < 0 ? -1 : 1) * PACE * run * dt : 0);
      } else {
        const k = (along < 0 ? -1 : 1) * ex;
        p.x += fx * k + (d > 0.3 ? rx * (side < 0 ? -1 : 1) * PACE * run * dt : 0);
        p.z += fz * k + (d > 0.3 ? rz * (side < 0 ? -1 : 1) * PACE * run * dt : 0);
      }
      v = max(v, 1);
    }
    p.walk += ((d > 0.12 ? min(1, v / PACE) : 0) - p.walk) * (1 - Math.exp(-dt * 9));
    if (d > 0.35) p.want = atan2(dx, dz);
    return d < 0.3;
  }
  const facing = (p, x, z) => (p.want = atan2(x - p.x, z - p.z));
  const POSES = {
    //         bend, arm forward (l, r), arm outward (l, r)
    stand: () => [0.02, 0.05, 0.05, 0.1, 0.1],
    bow: t => {
      const k = t < 0.45 ? t / 0.45 : t < 1.3 ? 1 : max(0, 1 - (t - 1.3) / 0.6),
        e = k * k * (3 - 2 * k);
      return [e * 0.95, e * 0.35, e * 0.35, 0.06, 0.06];
    },
    guide: t => [0.05, 0.5 + 0.5 * abs(sin(t * 4.4)) + 0.9, 0.5 + 0.5 * abs(sin(t * 4.4)) + 0.9, 0.25, 0.25],
    wave: t => [0.03, 0.05, 2.6, 0.1, 0.35 + 0.38 * sin(t * 9)],
    pump: t => [0.3, 0.5, 1.05 + 0.03 * sin(t * 3), 0.05, 0.05],
    wipe: t => [0.42, 0.6, 1.35 + 0.18 * sin(t * 5.2), 0.05, 0.1 + 0.5 * sin(t * 5.2)],
    carry: () => [0.06, 0.1, 0.12, 0.1, 0.12],
  };
  function animate(p, dt, y) {
    p.t += dt;
    const e = 1 - Math.exp(-dt * (p.act === 'bow' ? 16 : 9)),
      w = p.pose,
      [bend, l, r, lo, ro] = POSES[p.walk > 0.4 && p.act !== 'carry' ? 'stand' : p.act](p.t);
    w.bend += (bend - w.bend) * e;
    w.l += (l - w.l) * e;
    w.r += (r - w.r) * e;
    w.lo += (lo - w.lo) * e;
    w.ro += (ro - w.ro) * e;
    let turn = ((((p.want ?? p.yaw) - p.yaw + PI) % (2 * PI)) + 2 * PI) % (2 * PI);
    turn -= PI;
    p.yaw += turn * (1 - Math.exp(-dt * 8));
    p.step += dt * 9.5 * p.walk;
    const k = sin(p.step) * p.walk;
    p.root.position.set(p.x, y + abs(cos(p.step)) * 0.025 * p.walk, p.z);
    p.root.rotation.y = p.yaw;
    p.body.rotation.x = w.bend + p.walk * 0.06 + sin(p.phase + p.t * 1.6) * 0.008;
    p.legL.rotation.x = k * 0.55;
    p.legR.rotation.x = -k * 0.55;
    p.armL.rotation.set(-w.l + k * 0.5, 0, w.lo);
    p.armR.rotation.set(-w.r - (p.act === 'carry' ? 0 : k * 0.5), 0, -w.ro);
    p.root.updateMatrixWorld(true);
  }
  const act = (p, name) => {
    if (p.act !== name) ((p.act = name), (p.t = 0));
  };
  const speak = (kind, n) => {
    const l = F.LINES[kind];
    said[kind] = ((said[kind] ?? floor(E.S.t) % l.length) + 1) % l.length;
    const [jp, en] = l[n ?? said[kind]];
    line = { jp, en, t: 3.4 };
  };
  /** Places about the car: along its length (ahead +) and out from its flank on one side */
  function beside(along, out, side) {
    const b = camp.body,
      c = camp.path.pos(b.s, b.lat, 0, at),
      a = camp.path.at(b.s).a + b.psi;
    return [c.x + sin(a) * along + cos(a) * out * side, c.z - cos(a) * along + sin(a) * out * side, a];
  }
  const REST = [
    [-3.6, -9.7],
    [3.9, -9.75],
  ];
  function people(dt) {
    // which station is near enough for its people to be seen?
    const o = sets[E.S.di];
    let S = null,
      best = NEAR;
    if (o?.on && !camp.ramps.on)
      for (const k of o.list) {
        const d = hypot(k.x - at0.x, k.z - at0.z);
        if (d < best) ((best = d), (S = k));
      }
    if (call?.state) S = null;
    if (!S && !call?.state) {
      if (crew) for (const p of crew) p.root.removeFromParent();
      crew = null;
      if (hose) hose.visible = false;
      return;
    }
    const chain = S ? S.P.chain : 'namima',
      was = crew,
      t = team(chain),
      parent = E.worlds()[E.S.di].group;
    for (const p of t) if (p.root.parent !== parent && (S || p.slot === 0)) parent.add(p.root);
    if (!S) return canman(t[0], dt);
    can(null);
    if (was !== t || t.home !== S) {
      t.home = S;
      for (const p of t) {
        world(S, ...REST[p.slot]);
        p.x = q.x;
        p.z = q.z;
        p.yaw = p.want = atan2(S.frame.elements[8], S.frame.elements[10]);
        act(p, 'stand');
      }
    }
    const b = camp.body,
      open = usable(),
      d = local(S, at0.x, at0.z),
      cx = d.x,
      cz = d.z,
      v = b.speed,
      coming = open && !zone && abs(cz) < 14 && hypot(cx, cz) < 46 && v < 24,
      calm = camp.police.state === 'calm',
      home = p => {
        world(S, ...REST[p.slot]);
        return walkTo(p, q.x, q.z, dt);
      };
    for (const p of t) {
      if (serving) {
        const side = serving.flank;
        if (p.slot === 0) {
          const [x, z] = beside(serving.cap, b.width / 2 + 0.5, side);
          if (walkTo(p, x, z, dt, 1.5)) {
            const [cx_, cz_] = beside(serving.cap, 0, side);
            facing(p, cx_, cz_);
            act(p, 'pump');
          }
        } else {
          const [x, z] = beside(b.length * 0.17, b.width / 2 + 0.42, -side);
          if (walkTo(p, x, z, dt, 1.5)) {
            const [cx_, cz_] = beside(b.length * 0.1, 0, -side);
            facing(p, cx_, cz_);
            act(p, 'wipe');
          }
        }
      } else if (done > 0 && done < 7 && zone) {
        // back to the edge, a deep bow, and an arm for the road
        if (home(p)) {
          facing(p, at0.x, at0.z);
          act(p, done < 3.4 ? 'bow' : p.slot ? 'wave' : 'stand');
        }
      } else if (done > 0 && done < 9 && !zone) {
        if (home(p)) (facing(p, at0.x, at0.z), act(p, p.slot ? 'wave' : 'bow'));
      } else if (open && calm && zone && v > 0.6 && v < 12) {
        home(p);
        facing(p, at0.x, at0.z);
        act(p, p.slot ? 'bow' : 'guide');
      } else if (coming && calm) {
        if (home(p)) (facing(p, at0.x, at0.z), act(p, p.slot ? 'wave' : 'guide'));
      } else if (home(p)) {
        world(S, REST[p.slot][0] * 0.8, 20);
        facing(p, q.x, q.z);
        act(p, 'stand');
      }
      animate(p, dt, floorAt(S, p.x, p.z));
    }
    drawHose(S, serving && t[0].act === 'pump' ? t[0] : null);
  }

  // ---------------------------------------------------------------- the hose that is in use
  const SEG = 16,
    RND = 5;
  function drawHose(S, p) {
    if (!p) {
      if (hose) hose.visible = false;
      return;
    }
    if (!hose) {
      const g = new THREE.BufferGeometry(),
        n = (SEG + 1) * RND,
        F32 = (k, f) =>
          new THREE.BufferAttribute(
            new Float32Array(n * k).map((_, i) => f(i % k)),
            k,
          ),
        idx = [];
      g.setAttribute(
        'position',
        F32(3, () => 0),
      );
      g.setAttribute(
        'normal',
        F32(3, () => 0),
      );
      g.setAttribute(
        'uv',
        F32(2, () => 0),
      );
      g.setAttribute(
        'tint',
        F32(3, i => [0.65, 0.05, 0.03][i]),
      );
      g.setAttribute(
        'fx',
        F32(4, i => [0.2, 0.6, 0, 0][i]),
      );
      for (let i = 0; i < SEG; i++)
        for (let k = 0; k < RND; k++) {
          const a = i * RND + k,
            b = i * RND + ((k + 1) % RND);
          idx.push(a, b, a + RND, b, b + RND, a + RND);
        }
      g.setIndex(idx);
      hose = aside(() => new THREE.Mesh(g, mats.people));
      hose.frustumCulled = false;
    }
    if (hose.parent !== p.root.parent) p.root.parent.add(hose);
    hose.visible = true;
    // the hand, and the nearest of the units under the roof
    const hand = q.set(0, -0.62, 0.04).applyMatrix4(p.armR.matrixWorld),
      hx = hand.x,
      hy = hand.y,
      hz = hand.z;
    let from = null,
      near = 1e9;
    for (const [x, z] of L.HOSES) {
      world(S, x, z);
      const d = hypot(q.x - hx, q.z - hz);
      if (d < near) ((near = d), (from = [q.x, S.frame.elements[13] + F.ROOF.high - 0.85, q.z]));
    }
    const P = hose.geometry.attributes.position.array,
      N = hose.geometry.attributes.normal.array,
      sag = 0.35 + near * 0.12,
      f = (t, k) =>
        k === 1
          ? from[1] + (hy - from[1]) * t - sin(t * PI) * sag * t * 1.2
          : k
            ? from[2] + (hz - from[2]) * t * t
            : from[0] + (hx - from[0]) * t * t;
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG;
      for (let k = 0; k < RND; k++) {
        const a = (k / RND) * 2 * PI,
          o = (i * RND + k) * 3;
        N[o] = cos(a);
        N[o + 1] = 0.2;
        N[o + 2] = sin(a);
        P[o] = f(t, 0) + cos(a) * 0.03;
        P[o + 1] = f(t, 1);
        P[o + 2] = f(t, 2) + sin(a) * 0.03;
      }
    }
    hose.geometry.attributes.position.needsUpdate = hose.geometry.attributes.normal.needsUpdate = true;
  }

  // ---------------------------------------------------------------- the can
  let tin = null;
  function can(p) {
    if (!p) return void tin?.removeFromParent();
    tin ||= aside(() => new THREE.Mesh(L.buildCan().build(), mats.people));
    if (tin.parent !== p.armR) {
      tin.position.set(0, -0.62, 0.02);
      p.armR.add(tin);
    }
  }
  function canman(p, dt) {
    const b = camp.body,
      face = cos(b.psi) < 0 ? -1 : 1,
      side = b.lat * face < 0 ? -1 : 1, // he comes along the kerb the car stands at
      flank = side * 1;
    if (call.state === 'way') {
      if (!call.there) {
        call.there = true;
        const [x, z] = beside(-15, 2.2, flank);
        p.x = x;
        p.z = z;
        p.yaw = p.want = atan2(at0.x - x, at0.z - z);
        p.walk = 1;
      }
      const [x, z] = beside(-b.length * 0.3, b.width / 2 + 0.5, flank);
      act(p, 'carry');
      if (walkTo(p, x, z, dt, 2)) {
        call.state = 'pour';
        call.t = 0;
        speak('can');
      }
    } else if (call.state === 'pour') {
      const [x, z] = beside(-b.length * 0.3, 0, flank);
      facing(p, x, z);
      act(p, 'pump');
      call.t += dt;
      const to = min(F.CAN.brings, (call.t / 3.6) * F.CAN.brings);
      if (to > level) tank(to);
      if (call.t > 3.6) {
        call.state = 'bow';
        call.t = 0;
        warned = 1;
        E.P.sfx?.('buy');
        speak('bye');
        camp.rewind.clear();
        camp.save();
      }
    } else {
      facing(p, at0.x, at0.z);
      act(p, 'bow');
      call.t += dt;
      if (call.t > 3 || b.speed > 14) call = null;
    }
    can(p);
    const road = camp.path;
    animate(p, dt, road.y(b.s) + (call?.state === 'way' ? 0 : 0) + 0.02);
  }

  // ---------------------------------------------------------------- the tank
  const at0 = new THREE.Vector3(),
    mine = () => camp.career.state.cars[camp.career.state.current],
    open_ = () => camp.mode === 'roam' && !camp.ev && !camp.jump.on && !camp.tdrive?.on && !camp.school.on,
    usable = () => !!camp.house.fuel && open_() && !camp.battle.on;
  /** A new level, put down in the car's record at once: it is written to disk with the rest of the save */
  function tank(v) {
    level = clamp(v, 0, 1);
    const c = mine();
    if (!c) return;
    const n = round(level * 1000);
    if (n === wrote) return;
    F.setLevel(c, level);
    wrote = n;
  }
  /** Another car, a loaded save or a new one: what the record says counts */
  function reading() {
    const s = camp.career.state,
      c = s.cars[s.current];
    if (!c) return;
    const n = round(F.levelOf(c) * 1000);
    if (id === s.current && n === wrote) return;
    id = s.current;
    level = n / 1000;
    wrote = n;
    warned = F.stageOf(level);
  }
  function wrap(path) {
    if (wrapped) {
      const { p, extra, top, mine: m, roof } = wrapped;
      if (p.extra === m) p.extra = extra;
      if (p.top === roof) p.top = top;
      wrapped = null;
    }
    if (!path) return;
    const P = here.P,
      { extra, top, room: rm } = path,
      m = (s, lat) => max(extra ? extra(s, lat) : 0, lat * P.side > 0 && abs(s - P.s) < P.L - 0.4 ? F.DEEP - 1.1 : 0),
      roof = s => min(top ? top(s) : 1e9, abs(s - P.s) < P.L ? F.ROOF.high - 0.45 : 1e9);
    wrapped = { p: path, extra, top, mine: m, roof, rm };
    path.extra = m;
    path.top = roof;
  }
  const costHere = P => F.priceOf(P, camp.body.spec);
  function stopServing() {
    if (!serving) return;
    if (serving.paid > 0 || level > serving.from + 0.01) {
      E.P.sfx?.('buy');
      if (serving.paid) E.pop(`${serving.full ? 'Tank full' : 'Petrol'}: ¥${serving.paid.toLocaleString('en')}`, 'cash');
      speak('bye');
      done = 0.001;
      camp.save();
    }
    serving = null;
    flows = false;
    warned = min(warned, F.stageOf(level));
  }
  const walls = b => F.walls(b, by);
  let by = null,
    way = null,
    wayAt = -1e9;
  const h = {
    up: false,
    sets,
    kept,
    get level() {
      return level;
    },
    set level(v) {
      reading();
      tank(v);
    },
    get station() {
      return here?.P || null;
    },
    get serving() {
      return serving;
    },
    get crew() {
      return crew;
    },
    get call() {
      return call;
    },
    get line() {
      return line;
    },
    /** Before the slip roads are joined to the city: what makes room is cut in this order and given back in the other */
    prepare() {
      for (let di = 0; di < E.worlds().length; di++) build(di);
    },
    arrive() {
      if (here) (wrap(null), (here = null));
      zone = 0;
      if (h.up) build(E.S.di);
    },
    set,
    /** A far place, as soon as the part of it stands that a station belongs to (js/worlds.js). all: every part stands */
    *raise(di, w, all) {
      if (sets[di]?.w === w) return;
      const list = F.STATIONS.filter(P => ROAD[P.road].di === di);
      if (!list.length || !(all || list.every(P => w.lacks && !w.lacks(P.s) && !w.lacks(P.s + 60) && !w.lacks(P.s - 60)))) return;
      const o = { w, list: aside(() => list.map(station)), gaps: [] };
      yield;
      for (const P of list) {
        const where = room(w, P),
          gap = yield* carving(...where, keepers(w));
        mow(w, where[2]);
        gap.on(true);
        (w.owns ||= []).push(gap);
        yield;
      }
      if (E.worlds()[di] !== w) return;
      sets[di] = o;
      show(o);
    },
    leave() {
      stopServing();
      call = null;
      if (wrapped) wrap(null);
      here = null;
      for (const c in teams) for (const p of teams[c]) p.root.removeFromParent();
      crew = null;
      if (hose) hose.visible = false;
      F.guide.on = F.guide.low = false;
    },
    /** For main.js: the lamps under the roof, near the camera */
    lamps(out, cam) {
      const o = sets[E.S.di];
      if (!o?.on || (o.w !== E.worlds()[E.S.di] && farOf(E.S.di))) return;
      const c = cam.position;
      for (const k of o.list) {
        if (hypot(k.x - c.x, k.z - c.z) > 210) continue;
        for (const l of k.lights) {
          const d = hypot(l.x - c.x, l.y - c.y, l.z - c.z);
          if (d < 170) out.push([d - l.r * 0.9, l, clamp((170 - d) / 40, 0, 1)]);
        }
      }
    },
    /** For main.js: no rain or snow falls under the nearest roof (SHED in js/render.js) */
    shelter(shed, cam) {
      const o = sets[E.S.di],
        c = cam.position,
        box = shed.uShedBox.value;
      box.w = 0;
      if (!E.S.camp || !o?.on || (o.w !== E.worlds()[E.S.di] && farOf(E.S.di))) return;
      const near = o.list.find(k => hypot(k.x - c.x, k.z - c.z) < 45);
      if (!near) return;
      shed.uShedIn.value.copy(near.inv);
      box.set(F.ROOF.x + 0.4, -F.ROOF.to - 0.6, -F.ROOF.from, F.ROOF.high + 0.2);
    },
    /** Once a frame: the pump. live: is anybody driving? */
    sound(live) {
      const { P } = E;
      if (!P.pump) return;
      pump.hush = !live;
      pump.on = !!(live && serving && flows && !camp.replay.on);
      if (pump.on) {
        const b = camp.body,
          c = E.rig.cam,
          [x, z] = beside(serving.cap, b.width / 2, serving.flank),
          m = c.matrixWorld.elements,
          dx = x - c.position.x,
          dz = z - c.position.z,
          far = hypot(dx, dz);
        pump.full = level;
        pump.litres = (level - serving.from) * F.tankOf(b.spec);
        pump.pan = clamp((dx * m[0] + dz * m[2]) / (far + 2.5), -0.8, 0.8);
        pump.vol = clamp(1.15 - far / 32, 0.25, 1);
        pump.inside = E.rig.id === 'cockpit' ? 1 : 0;
      }
      P.pump(pump);
    },
    /** For Campaign.drive: the walls that count here instead of the road's own, or null */
    near(b = camp.body) {
      if (camp.ramps.on || !(usable() || here)) return null;
      const o = sets[E.S.di];
      if (!o?.on) return null;
      for (const k of o.list)
        if (k.P.road === camp.road && F.at(k.P, b)) {
          by = k.P;
          return walls;
        }
      return null;
    },
    /** Nothing left: the engine is off, and the car rolls until it stands (js/campaign.js) */
    get empty() {
      return usable() && level <= 0;
    },
    /** How much of the reserve is left, 1 to 0, or null while there is more in the tank or none is used */
    get reserve() {
      return usable() && level <= F.RESERVE ? level / F.RESERVE : null;
    },
    /** Enter with an empty tank, standing: somebody is sent with a can. Nobody may be left without it: the car cannot move.
     *  Only under a roof is there none, for there it is filled up */
    prompt() {
      if (!h.empty || call || camp.body.speed > 1.2 || zone === 2 || camp.police.state !== 'calm') return null;
      return { key: 'Enter', text: `Call for a can, ¥${F.CAN.fee.toLocaleString('en')}` };
    },
    action() {
      if (!h.prompt()) return false;
      const { career } = camp,
        paid = min(career.state.cash, F.CAN.fee); // whoever has less pays that
      career.pay(paid);
      camp.save();
      call = { state: '', t: 3.2, paid };
      E.P.sfx?.('ok');
      E.pop('Somebody is on the way with a can', 'good');
      return true;
    },
    step(dt, b = camp.body) {
      const S = E.S;
      reading();
      camp.path.pos(b.s, b.lat, 0, at0);
      if (line && (line.t -= dt) <= 0) line = null;
      const on = usable();
      F.guide.on = !!camp.house.fuel;
      F.guide.low = on && level < F.LOW;
      if (F.guide.low) F.guide.next = h.ahead()?.P || null;
      // the stations of this world
      const o = sets[S.di];
      if (o?.on) {
        const { w } = o;
        for (const k of o.list) {
          const d = hypot(k.x - at0.x, k.z - at0.z);
          k.group.visible = d < SEEN;
          k.cones.visible = !(on || here === k);
          k.panes.visible = d < 120;
          if (!(w.rms || [w.rm]).includes(k.rm)) w.rms = [...(w.rms || [w.rm]), k.rm];
        }
      }
      // on the forecourt?
      let now = null,
        z = 0;
      if (o?.on && !camp.ramps.on && (on || here))
        for (const k of o.list)
          if (k.P.road === camp.road) {
            z = F.inside(k.P, b);
            if (z) now = k;
            if (z) break;
          }
      if (now !== here) {
        const from = here;
        if (from && !now) (stopServing(), wrap(null));
        here = now;
        wait = 0;
        if (now) {
          const w = E.worlds()[S.di];
          wrap(S.di < DOWN ? w.own || w.path : camp.path);
          if (camp.police.state !== 'calm') E.pop('No service with the police behind you', 'warn');
          else if (!from) speak('hello');
          done = 0;
        }
      }
      zone = now ? z : 0;
      const by_ = o?.on && !camp.ramps.on && (here || (on && o.list.find(k => k.P.road === camp.road && F.at(k.P, b))));
      if (by_) S.kerb = F.lift(by_.P, b.s - by_.P.s, b.lat * by_.P.side - F.kerb(by_.P) + 0.3) * (abs(b.s - by_.P.s) < by_.P.L ? 1 : 0);
      if (done > 0) done += dt;
      if (done > 12) done = 0;
      if (on) {
        // what the drive takes
        if (!serving && !(call?.state === 'pour') && level > 0) {
          const share =
            (F.burn(b.spec, b.thr, b.rpm / b.spec.redline, b.u) / F.tankOf(b.spec)) *
            dt *
            (camp.police.state === 'chase' ? F.CHASE : 1) *
            (camp.harm.drip ? 1 + 2 * camp.harm.tank : 1); // a holed tank (js/harm.js)
          tank(level - share);
        }
        const stage = F.stageOf(level);
        if (stage > warned) {
          warned = stage;
          E.P.sfx?.('deny');
          const n = camp.house.blind || stage > 2 ? null : h.ahead(), // no map, no way there
            far = n ? `. ${n.P.name}, ${n.d < 950 ? round(n.d / 50) * 50 + ' m' : (n.d / 1000).toFixed(1) + ' km'}` : '';
          if (stage > 2) E.pop('Out of fuel. Roll to a stop, and call for a can', 'bad');
          else E.pop((stage > 1 ? 'On the reserve tank' : 'Fuel is low') + far, 'warn');
        }
        fill(dt, b);
      } else if (serving) stopServing();
      if (call) {
        if (!on || camp.police.state !== 'calm') {
          if (!call.state || call.state === 'way') camp.career.state.cash += call.paid; // he never got here
          call = null;
          can(null);
        } else if (!call.state && (call.t -= dt) <= 0) call.state = 'way';
      }
      people(dt);
    },
    /** The nearest station by road: {P, d}, looked up now and then */
    ahead(fresh) {
      const now = E.S.t;
      if (!fresh && way && now - wayAt < 4 && now >= wayAt) return way;
      wayAt = now;
      const b = camp.body,
        from = { road: camp.road, s: b.s, lat: b.lat, dir: cos(b.psi) < 0 ? -1 : 1 };
      return (way = F.nearest(P => route(from, { road: P.road, s: P.s })?.len ?? null));
    },
    /** For the HUD, or null while the rule is off */
    hud() {
      if (!camp.house.fuel || !(open_() || camp.battle.on)) return null;
      return {
        level,
        low: level < F.LOW,
        reserve: level <= F.RESERVE,
        empty: level <= 0,
        fill: serving && {
          brand: F.CHAINS[serving.P.chain].jp,
          name: serving.P.name,
          kind: F.kindOf(camp.body.spec) === 'high' ? ['ハイオク', 'High octane'] : ['レギュラー', 'Regular'],
          litres: (level - serving.from) * F.tankOf(camp.body.spec),
          yen: serving.paid,
          colour: F.CHAINS[serving.P.chain].main,
        },
        wait: call && call.state === '' ? 'Somebody is on the way' : call?.state === 'way' ? 'Here he comes' : null,
        line,
      };
    },
    /** For Rewind (js/rewind.js): the tank goes back with the drive */
    keep(r) {
      r.num(tape, 'level');
      if (r.back && tape.level === tape.level) (tank(tape.level), (warned = min(warned, F.stageOf(level))));
    },
  };
  const pump = { on: false, full: 0, litres: 0, pan: 0, vol: 0, inside: 0, hush: false }; // what js/music.js `P.pump` is told
  const tape = {
    get level() {
      return level;
    },
    set level(v) {
      level = v;
    },
  };
  function fill(dt, b) {
    const ok = zone === 2 && here && b.speed < 0.6 && camp.police.state === 'calm';
    if (!ok) {
      wait = 0;
      return serving && stopServing();
    }
    if (!serving) {
      if (level > 0.985) {
        if (wait >= 0 && (wait += dt) > 1.2 && !done) ((wait = -1), (line = { jp: '満タンですよ！', en: 'She is full already!', t: 3 }));
        return;
      }
      if (wait >= 0) wait += dt;
      if (wait < 0.7) return;
      // the flank with more room, and where the cap is
      const P = here.P,
        back = P.side * (cos(b.psi) < 0 ? -1 : 1), // to which side of the car the back wall lies
        d = b.lat * P.side - F.kerb(P);
      serving = { P, from: level, yen: 0, paid: 0, owed: 0, flank: d < 5.6 ? back : -back, cap: -b.length * 0.29, full: false, start: 0 };
      wait = 0;
      camp.rewind.clear(); // paid is paid: nothing goes back past it
      speak('fill');
      return;
    }
    if (crew?.[0]?.act !== 'pump' && (serving.start += dt) < 5) return; // not before the hose is in
    flows = true;
    const share = min(dt / F.FILL, 1 - level),
      yen = share * F.tankOf(b.spec) * costHere(serving.P);
    serving.yen += yen;
    const due = round(serving.yen) - serving.paid;
    if (due > 0) {
      if (!camp.career.pay(due)) {
        // nothing left: they do not leave anybody standing in the street
        if (level < 0.15) tank(level + share);
        else ((serving.full = false), E.pop('Out of money. Some of it is on the house', 'warn'), stopServing(), (wait = -1));
        serving && (serving.yen = serving.paid);
        return;
      }
      serving.paid += due;
    }
    tank(level + share);
    if (level >= 0.9995) {
      tank(1);
      serving.full = true;
      stopServing();
    }
  }
  return h;
}
