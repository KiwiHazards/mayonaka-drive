// The hiding places and the things that fall, in the campaign (`camp.hideouts`). What they are: js/hideouts.js, how they look:
// js/hideouts-look.js. Built once per district when you first drive there; the places open where the slip roads do: in free roam. In an
// event the kerb is as it always was and nothing lies on the road.
//   Hiding: js/police.js asks `safe` (their patience runs out sooner), js/blackout.js asks `look` (does this car of theirs see you?).
//   Walls: Campaign.drive asks `near`, the police `block`, the traffic `slot`, the camera gets the room by path.extra.
//   What has fallen lies there until the next night (js/nights.js). It is not on Rewind's tape: a rewind never goes back past it.
import { THREE, Mesher, nightMaterial, clamp } from './kit.js';
import { ROAD, DOWN } from './net.js';
import { GARAGE, DOOR, AT } from './garageroad.js';
import { carve } from './districts/ramps.js';
import { aside } from './seasons.js';
import { nameOf } from './keys.js';
import { lanes } from './finds.js';
import * as H from './hideouts.js';
import { signs, buildPlace, buildBase, buildThing } from './hideouts-look.js';

const { abs, max, min, hypot, round, PI } = Math,
  SEEN = 330, // metres: further off nothing of it is drawn
  HINT = 240; // how far ahead a place is spoken of

const touch = !!globalThis.matchMedia?.('(hover: none)').matches; // no keys to name: the button says it
export function createHideouts(E, camp) {
  const sets = {}, // what stands in each district, built once
    out = { aside: 0, want: 99 },
    at = new THREE.Vector3();
  let S = null, // the signs
    mat = null,
    tick = 0,
    wrapped = null, // the path whose camera room we have widened
    place = null, // the hiding place the car is in, or null
    zone = 0, // 1 in its lane, 2 out of sight
    blown = false, // they saw you turn in
    still = 0,
    nearest = null, // the next place on this road, for the hint
    looked = 0,
    door = 0; // seconds they have stood at the car park's door; -1: they have given it up
  const say = (kind, a, b, c) => camp.police.wire.tell(kind, a, b, c);

  // ---------- building ----------
  function build(di) {
    const w = E.worlds()[di];
    if (sets[di] || !w || di > DOWN) return sets[di];
    const P = H.PLACES.filter(p => ROAD[p.road].di === di),
      T = H.THINGS.filter(t => ROAD[t.road].di === di);
    return aside(() => {
      if (!S) {
        S = signs();
        mat = nightMaterial({ map: S.atlas.tex });
      }
      const keep = w.rms || [w.rm],
        gaps = [...P.map(p => room(w, p, keep)), ...T.map(t => footing(w, t, keep))].filter(Boolean),
        m = new Mesher();
      for (const p of P) buildPlace(m, p, S);
      for (const t of T) buildBase(m, t);
      const mesh = m.mesh(mat);
      mesh.name = 'hideouts';
      mesh.matrixAutoUpdate = false;
      mesh.visible = false;
      w.group.add(mesh);
      const things = T.map(t => {
        const group = new THREE.Group(),
          [a, b] = buildThing(t, S).map(q => q.mesh(mat));
        group.matrixAutoUpdate = false;
        group.matrix.copy(ROAD[t.road].path.faceRoad(t.s, t.side * (H.edge(t.road) + 0.3)));
        a.name = t.id;
        b.name = t.id + ' down';
        b.visible = false;
        b.matrixAutoUpdate = false;
        group.add(a, b);
        group.visible = false;
        w.group.add(group);
        group.updateMatrixWorld(true);
        const p = ROAD[t.road].path.pos(t.s, 0);
        return { T: t, group, a, b, x: p.x, z: p.z, down: false, t: 0, age: 0, g: H.ground(t, {}), marks: [], dir: 1 };
      });
      const spots = [...P, ...T].map(p => ROAD[p.road].path.pos(p.s, 0));
      return (sets[di] = { w, gaps, mesh, things, spots, open: false });
    });
  }
  /** Take away what stands in a region along the kerb. where(x, out, y): x along the road from s, out from its middle */
  function clear(w, road, s, side, long, keep, where) {
    const path = ROAD[road].path,
      box = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 },
      p0 = path.at(s);
    for (let x = -long; x <= long; x += 2)
      for (const o of [6, 16]) {
        const p = path.pos(s + x, side * o, 0, at);
        box.x0 = min(box.x0, p.x);
        box.x1 = max(box.x1, p.x);
        box.z0 = min(box.z0, p.z);
        box.z1 = max(box.z1, p.z);
      }
    const inside = (px, y, pz) => {
      let q = p0,
        t = s;
      for (let i = 0; i < 3; i++) {
        t += (px - q.x) * Math.sin(q.a) - (pz - q.z) * Math.cos(q.a);
        q = path.at(t);
      }
      const o = ((px - q.x) * Math.cos(q.a) + (pz - q.z) * Math.sin(q.a)) * side;
      return abs(t - s) < long && where(t - s, o, y);
    };
    const gap = carve(w.group, box, inside, keep);
    gap.on(true); // the next one starts from this one's cut
    return gap;
  }
  const room = (w, P, keep) => {
    const { half } = H.shape(P),
      high = ROAD[P.road].di === 1,
      low = high ? 0.04 : 0.24;
    return clear(
      w,
      P.road,
      P.s,
      P.side,
      H.LONG,
      keep,
      (x, o, y) => y > low && y < 3.7 && o > half - 0.1 && o < H.width(P, x) + (high ? 0.7 : 0.2),
    );
  };
  const footing = (w, T, keep) => {
    const k = H.edge(T.road),
      high = ROAD[T.road].di === 1;
    return clear(
      w,
      T.road,
      T.s,
      T.side,
      T.len / 2 + 1.8,
      keep,
      (x, o, y) => y > 0.24 && y < 7.4 && o > k + (high ? 0.75 : -0.1) && o < k + 3.1,
    );
  };
  /** Bring one district up to date with `open` */
  function dress(di) {
    if (!sets[di] && !h.open) return;
    const o = build(di);
    if (!o) return;
    if (o.fresh !== false) {
      o.fresh = false; // its gaps are open from being made
      if (!h.open) for (const g of [...o.gaps].reverse()) g.on(false);
    } else if (o.open !== h.open) for (const g of h.open ? o.gaps : [...o.gaps].reverse()) g.on(h.open);
    o.open = h.open;
    show();
  }
  /** What is near enough to be drawn */
  function show() {
    const o = sets[E.S.di];
    if (!o) return;
    camp.path.pos(camp.body.s, 0, 0, at);
    o.mesh.visible = o.open && o.spots.some(p => hypot(p.x - at.x, p.z - at.z) < SEEN);
    for (const k of o.things) k.group.visible = o.open && !h.quiet && hypot(k.x - at.x, k.z - at.z) < SEEN;
    for (const k of o.things) if (k.group.visible) k.group.updateMatrixWorld(true);
  }
  /** The camera may come into the lane too, and stays under the roof of the car wash */
  function wrap(path) {
    if (wrapped) {
      const { p, extra, top, mine, roof } = wrapped;
      if (p.extra === mine) p.extra = extra;
      if (p.top === roof) p.top = top;
      p.hold = null;
      wrapped = null;
    }
    if (!path) return;
    const P = place,
      { extra, top } = path,
      half = H.shape(P).half,
      mine = (s, lat) => max(extra ? extra(s, lat) : 0, lat * P.side > 0 ? H.width(P, s - P.s) - half : 0),
      roof = P.look === 'wash' ? s => min(top ? top(s) : 1e9, abs(s - P.s) < 13 ? 2.15 : 1e9) : top;
    wrapped = { p: path, extra, top, mine, roof };
    path.extra = mine;
    if (roof) path.top = roof;
    const { to } = H.shape(P);
    // behind the screen with the car: it lets go little by little past the ends and as the car comes out
    path.hold = (s, lat) =>
      P.side * max(lat * P.side, min(to + 0.7 - max(0, abs(s - P.s) - H.SCREEN - 1) * 0.5, camp.body.lat * P.side + 0.3));
  }

  // ---------- falling ----------
  const lying = [], // those on the road of the district you are in, the falling ones too
    list = () => {
      lying.length = 0;
      if (h.open && !h.quiet) for (const k of sets[E.S.di]?.things || []) if (k.down) lying.push(k);
      return lying;
    };
  function hit(k) {
    const b = camp.body,
      { P, fx, rig } = E,
      { T } = k;
    k.down = true;
    k.t = 0;
    k.dir = b.along() < 0 ? -1 : 1;
    k.marks.length = 0;
    for (const u of camp.police.units) if (u.busy && u.h.on && u.h.road === T.road && H.under(T, u.h.s, b.s, k.dir)) k.marks.push(u);
    k.n = k.age = 0;
    b.u *= 0.94;
    b.r += (b.u > 0 ? 1 : -1) * T.side * k.dir * 0.12;
    P.sfx?.('hit', 0.7);
    rig.shake = max(rig.shake, 0.22);
    const p = camp.path.pos(T.s, T.side * (H.edge(T.road) - 0.3), 0.8, at);
    fx.sparks(p, null, 18);
    list();
  }
  function fall(k, dt) {
    const was = k.t,
      { fx, P, rig } = E,
      b = camp.body;
    k.t = min(H.FALL, k.t + dt);
    camp.rewind.clear(); // nothing goes back past it
    const e = (k.t / H.FALL) ** 2.3;
    k.a.rotation.x = (e * PI) / 2;
    k.a.updateMatrixWorld(true);
    // theirs: who is under it is out, the others stand on the brakes
    for (const u of k.marks) {
      const c = u.h;
      if (!c.on || c.out) continue;
      c.held = max(c.held || 0, 0.3);
      const past = (c.s - k.T.s) * k.dir;
      if (past > -k.g.hl - 1 && past < k.g.hl + 4) down(k, u);
    }
    if (was < H.FALL && k.t >= H.FALL) {
      k.a.visible = false;
      k.b.visible = true;
      P.sfx?.('hit', 1);
      P.sfx?.('thunder', 0.35);
      rig.shake = max(rig.shake, clamp(0.6 - abs(b.s - k.T.s) / 90, 0.05, 0.5));
      for (let i = 0; i < 5; i++)
        fx.dust(camp.path.pos(k.T.s + (i % 2 ? 1 : -1) * k.g.hl * 0.7, k.T.side * (H.INNER + 0.4 + i * 1.5), 1, at), 1.5);
      for (const t of E.traffic) aside_(k, t);
      for (const u of k.marks) {
        const c = u.h;
        if (!c.on || c.out) continue;
        if (abs(c.s - k.T.s) < k.g.hl + c.length / 2 + 0.5) down(k, u);
        else {
          c.held = H.HOLD; // js/police.js does not count what it sees meanwhile
          k.n++;
        }
      }
      if (k.n) {
        E.pop(k.n > 1 ? `${k.n} units held up` : 'One unit held up', 'skill');
        camp.nightly.did('fell', k.n);
      }
      if (camp.police.state === 'chase') say('fell', k.n);
    }
  }
  /** Somebody else's car is still under it as it lands, out of sight in the dust: at the edge of it, with its hazard lights on */
  function aside_(k, t) {
    const { g } = k;
    if (!t.on || (E.S.di === DOWN && t.road !== k.T.road)) return;
    if (abs(t.lat - g.lat) > g.hw + (t.wid || 1.8) / 2 || abs(t.s - g.s) > g.hl + t.len / 2) return;
    t.s = g.s + (t.s < g.s ? -1 : 1) * (g.hl + t.len / 2 + 0.4);
    t.v *= 0.2;
    t.stun = 4;
    t.spin = 0;
  }
  /** One of theirs is under it: out, whoever it is */
  function down(k, u) {
    const c = u.h;
    if (c.out) return;
    k.n++;
    c.held = 0;
    c.knock(c.frail ? 9 : 24 / max(0.15, c.tough) + 8, 'fall');
    c.u *= 0.25;
  }
  const up = k => {
    k.down = false;
    k.t = 0;
    k.a.rotation.x = 0;
    k.a.visible = true;
    k.b.visible = false;
    k.a.updateMatrixWorld(true);
  };

  // ---------- what others ask ----------
  const by = { P: null, k: null }, // whose walls the next two are, set by near()
    lane = b => H.walls(b, by.P),
    heap = b => {
      const a = H.kerbs(b, camp.half()),
        { g } = by.k,
        c = H.solid(b, g.s, g.lat, g.hl, g.hw);
      return c && (!a || c.v > a.v) ? c : a;
    };
  const h = {
    open: false, // free roam: the lanes are there
    quiet: false, // a battle, a test or a drive for the dealer: nothing falls and nothing lies
    safe: false, // hidden, lamps off, standing still, and nobody saw you go in
    /** When the slip roads open, after them; before they shut */
    set(v) {
      if (h.open === v) return;
      h.open = v;
      if (!v) h.out();
      lanes.length = 0;
      if (v) for (const p of H.PLACES) if (p.road === 'roppongi') lanes.push([p.s, p.side]);
      for (const di in sets) dress(+di);
      if (v) dress(E.S.di);
      list();
    },
    arrive() {
      h.out();
      dress(E.S.di);
      list();
      show();
    },
    leave() {
      h.set(false);
      h.night();
    },
    /** A new night: all of it stands again */
    night() {
      let any = false;
      for (const di in sets) for (const k of sets[di].things) if (k.down) ((any = true), up(k));
      if (any) camp.rewind.clear(); // the road is another one now
      list();
    },
    out() {
      if (wrapped) wrap(null);
      place = null;
      zone = 0;
      blown = h.safe = false;
      still = 0;
      E.S.kerb = 0;
    },
    /** For Campaign.drive: the walls that count here instead of the road's own, or null */
    near(b = camp.body) {
      if (!h.open || camp.ramps.on || E.S.di > DOWN) return null;
      const road = camp.road;
      for (const P of H.PLACES)
        if (P.road === road && H.at(P, b)) {
          by.P = P;
          return lane;
        }
      for (const k of lying)
        if (k.T.road === road && k.t >= H.FALL && abs(k.T.s - b.s) < 12) {
          by.k = k;
          return heap;
        }
      return null;
    },
    /** A police car against what lies on its road (js/pursuit.js). Returns the blow */
    block(c) {
      for (const k of lying)
        if (k.T.road === c.road && k.t >= H.FALL && abs(k.T.s - c.s) < 9) return H.solid(c, k.g.s, k.g.lat, k.g.hl, k.g.hw);
      return null;
    },
    /** Stands a police car right before one of them? */
    close: c => lying.some(k => k.T.road === c.road && abs(k.T.s - c.s) < 14),
    lying,
    /** What a car of the traffic does about a fallen thing: {aside, want}, or null. t.road counts downtown only */
    slot(t) {
      for (const k of lying) {
        if (E.S.di === DOWN && t.road !== k.T.road) continue;
        if (k.t < H.FALL && abs(k.T.s - t.s) < (k.T.len + t.len) / 2 + 3) continue; // under it as it comes: drive on
        if (H.round(k.T, t, E.traffic, out)) return out;
      }
      return null;
    },
    /** No parked patrol and no road block where something lies or where one may want to hide */
    free: s => !lying.some(k => abs(k.T.s - s) < 60),
    /** Does this police car see you in there? undefined: the usual rules */
    look(c) {
      if (zone < 2) return undefined;
      const close = c.gap < H.LOOK;
      if (h.safe) {
        if (close && looked <= 0 && camp.police.unseen > 0.35) {
          looked = 9;
          say('peek');
        }
        return false;
      }
      return close;
    },
    get button() {
      return camp.police.state === 'chase' && !camp.ev && (!!place || (!!nearest && camp.police.unseen > 0.35));
    },
    /** For the Heat box: what to do about it, or '' */
    hint() {
      if (camp.ev || !h.open || h.siegeLeft) return '';
      if (place)
        return blown
          ? 'They saw you turn in'
          : camp.blackout.lamps
            ? `Lights off${touch ? '' : ` (${nameOf('lamps')})`}`
            : zone < 2
              ? 'Further in'
              : camp.body.speed > H.STILL
                ? 'Stand still'
                : '';
      if (!nearest || camp.career.state.hideouts) return ''; // once you have used one you know them
      const b = camp.body,
        face = Math.cos(b.psi) < 0 ? -1 : 1,
        side = nearest.side * face < 0 ? 'left' : 'right';
      return `Hide on the ${side}, ${max(10, round(((nearest.s - b.s) * face) / 10) * 10)} m`;
    },
    get place() {
      return place;
    },
    get zone() {
      return zone;
    },
    get blown() {
      return blown;
    },
    sets,
    build,
    /** They have given up. Were you hiding? */
    away() {
      if (h.safe) camp.nightly.did('hidden');
    },

    // ---------- the door of Hoshimi Parking ----------
    /** From js/police.js in a chase: are they waiting at the door? Seconds are counted here */
    siege(dt) {
      if (E.S.di !== GARAGE || camp.ev) {
        if (door) for (const u of camp.police.units) if (u.busy && u.h.on) u.h.gap = hypot(u.h.cs.x - AT.x, u.h.cs.z - AT.z);
        if (door > 0) camp.police.met = false; // out while they stand there: they know at once
        door = 0;
        return false;
      }
      const { units } = camp.police;
      let n = 0;
      for (const u of units)
        if (u.busy && u.h.on) {
          u.h.gap = hypot(u.h.cs.x - AT.x, u.h.cs.z - AT.z); // from up here they are as far off as from the door
          if (!u.h.out) n++;
        }
      if (door < 0) return false; // they have given it up
      // nobody left, or nobody saw you go in: they look for you as they do anywhere
      if (!n || (door === 0 && camp.police.met && camp.police.unseen > 0.6)) return ((door = -1), false);
      if (door === 0) say('siege');
      door += dt;
      if (door < H.WAIT) return true;
      door = -1;
      camp.police.cool();
      Object.assign(camp.police.ghost, { road: DOOR.road, s: DOOR.s, lat: -3.4, dir: 1, v: 14 }); // and drive off along the street
      E.pop('They gave up the door', 'good');
      return false;
    },
    get siegeLeft() {
      return door > 0 ? H.WAIT - door : 0;
    },
    /** Where the i-th of them stands: along the kerb on both sides of the mouth, leaving it open */
    post(c, T, i) {
      const o = c.order;
      o.mode = 'chase';
      o.t = T;
      o.top = 16;
      o.push = 0;
      o.ds = (i % 2 ? 1 : -1) * (10 + 6.5 * (i >> 1));
      // past its place already: it stops where it is
      const x = (c.s - T.s) * T.dir,
        f = (Math.cos(c.psi) < 0 ? -1 : 1) * T.dir;
      if ((x - o.ds) * f > 0 && abs(x) < 60) {
        o.mode = 'hold';
        o.t = null;
        o.top = abs(x) > 9 ? 0 : 6; // not in front of the door
      }
      o.dl = -2.2 * T.dir;
    },
    /** All of it built before the first drive (js/main.js), and put away again until then */
    prepare() {
      E.worlds().forEach((w, di) => w && di <= DOWN && !sets[di] && build(di));
      for (const di in sets) dress(+di);
    },

    // ---------- every step ----------
    step(dt) {
      const b = camp.body,
        road = camp.road,
        S_ = E.S;
      h.quiet = !!(camp.battle.on || camp.school?.on || camp.tdrive?.on);
      if ((tick -= dt) <= 0) {
        tick = 0.5;
        if (h.open && S_.di <= DOWN && !sets[S_.di]) dress(S_.di);
        list();
        show();
        // the first time somebody has to be told: the next place on this road
        nearest = null;
        if (h.open && camp.police.state === 'chase' && !camp.ev && !camp.ramps.on) {
          const face = Math.cos(b.psi) < 0 ? -1 : 1;
          let d = HINT;
          for (const P of H.PLACES) {
            const q = (P.s - b.s) * face;
            if (P.road === road && q > 12 && q < d) ((d = q), (nearest = P));
          }
        }
      }
      if (looked > 0) looked -= dt;
      if (!h.open) return;
      // things that stand
      if (!h.quiet)
        for (const k of sets[S_.di]?.things || []) {
          if (k.down) {
            if (k.t < H.FALL) fall(k, dt);
            else if ((k.age += dt) > 1200 && camp.nights.off && abs(k.T.s - b.s) > 350) {
              // the nights do not change: somebody has cleared it away meanwhile
              up(k);
              list();
              camp.rewind.clear();
            }
          } else if (k.T.road === road && !camp.ramps.on && H.clips(k.T, b, b.speed)) hit(k);
        }
      // in a hiding place?
      let P = null;
      if (!camp.ramps.on) for (const q of H.PLACES) if (q.road === road && abs(q.s - b.s) < H.LONG + 2) P = q;
      const z = P ? H.inside(P, b) : 0;
      if ((z ? P : null) !== place) {
        const was = place;
        place = z ? P : null;
        if (was && !place) ((blown = false), (still = 0));
        {
          const w = E.worlds()[E.S.di]; // the path the cameras use is not always the one the cars use
          wrap(place && (E.S.di < DOWN ? w.own || w.path : camp.path));
        }
      }
      if (z === 2 && zone < 2) {
        // did anybody see you turn in?
        const p = camp.police;
        blown =
          p.state === 'chase' &&
          p.unseen <= 0.35 &&
          p.units.some(u => u.busy && u.h.on && !u.h.out && u.h.sees && u.h.gap < 130 && !(u.h.held > 0));
      }
      zone = z;
      S_.kerb = place && ROAD[road].di !== 1 ? 0.155 * clamp((b.lat * place.side - H.shape(place).half + 0.5) / 0.7, 0, 1) : 0;
      h.safe = zone === 2 && !blown && !camp.blackout.lamps && b.speed < H.STILL && !camp.ev;
      if (h.safe && camp.police.state === 'chase') {
        const was = still;
        if ((still += dt) > 1 && was <= 1) {
          if (camp.police.unseen > 0.35) say('hid');
          if (H.use(camp.career.state, place.id)) {
            E.toast?.(`${place.name}: on your map from now on`);
            camp.save();
          }
        }
      } else still = 0;
    },
  };
  return h;
}
