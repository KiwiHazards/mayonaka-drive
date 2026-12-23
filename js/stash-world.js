// The hidden parts at the roadside, campaign only: a few small things to lie in, each with a red paper lantern while it is
// still waiting for you. Stop beside it and it is yours, without a scene. Rules and data: stash.js.
import { THREE, Mesher, nightMaterial, glowMaterial } from './kit.js';
import { ROAD, DOWN } from './net.js';
import { canStart, doors } from './finds.js';
import { HOT, PART, take, found } from './stash.js';
import { createTip } from './stash-ui.js';

/** x: the viewer's right, y up, +z towards the road; about 2.4 wide */
function build(h, mat) {
  const m = new Mesher(),
    g = new Mesher(),
    lx = 1.25;
  if (h.place.lift) {
    // outside an elevated road's parapet: a ledge to stand on
    m.set('#4a4856').box(0, -0.4, -0.5, 4, 0.4, 2, '');
    for (const s of [-1, 1]) m.set('#383644').bar([s * 1.4, -0.4, -1.4], [s * 1.4, -2.6, 0.3], 0.16);
  }
  if (h.kind === 'locker') {
    m.set('#5d6a78', 0.05, 0.4).box(-0.1, 0, -0.35, 2.1, 1.75, 0.6);
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 4; c++) {
        const x = -0.88 + c * 0.52,
          y = 0.1 + r * 0.54;
        m.set((r * 4 + c) % 5 ? '#8d9aa6' : '#c8604c', 0.12, 0.4).box(x, y, -0.04, 0.46, 0.48, 0.03, '');
        m.set('#e8c860', 0.5).box(x + 0.15, y + 0.2, -0.01, 0.05, 0.08, 0.02, '');
      }
  } else if (h.kind === 'drums') {
    ['#2f62a8', '#9a4a34', '#2f62a8'].forEach((c, i) => {
      m.set(c, 0.08, 0.4).cyl(-0.85 + i * 0.68, 0, -0.35 - (i & 1) * 0.12, 0.3, 0.3, 0.9, 12);
      m.set('#d8d2c4', 0.12, 0.3).cyl(-0.85 + i * 0.68, 0.42, -0.35 - (i & 1) * 0.12, 0.305, 0.305, 0.08, 12, false);
    });
    for (let i = 0; i < 2; i++) m.set('#17151b', 0, 0.25).cyl(-1.35, i * 0.24, -0.1, 0.32, 0.32, 0.22, 10);
  } else if (h.kind === 'crate') {
    m.set('#8a6640', 0.07).box(-0.2, 0, -0.4, 1.5, 0.85, 0.75);
    for (const y of [0.08, 0.38, 0.68]) m.set('#b08a58', 0.1).box(-0.2, y, -0.01, 1.54, 0.12, 0.03, '');
    for (const s of [-1, 1]) m.set('#6a4c30', 0.05).box(-0.2 + s * 0.7, 0, 0.01, 0.1, 0.85, 0.04, '');
    m.set('#6f7f98', 0.09, 0.2).box(-0.45, 0.85, -0.4, 1.1, 0.05, 0.85, '');
    m.set('#9a7448', 0.07).box(-1.25, 0, -0.35, 0.5, 0.45, 0.5);
  } else {
    // a small roadside shrine with its doors a little open
    m.set('#7a7884', 0.04).box(-0.1, 0, -0.4, 1.3, 0.5, 0.9);
    m.set('#8a3a2c', 0.08).box(-0.1, 0.5, -0.4, 0.95, 0.85, 0.65);
    m.set('#1a1218', 0).box(-0.1, 0.58, -0.07, 0.6, 0.65, 0.02, '');
    m.set('#38404a', 0.03, 0.4).box(-0.1, 1.35, -0.4, 1.4, 0.1, 1.05, '').box(-0.1, 1.45, -0.4, 0.9, 0.1, 0.7, '');
    m.set('#e8e2d6', 0.2).box(-0.1, 1.2, -0.03, 0.9, 0.05, 0.03, '');
  }
  // the lantern's post
  m.set('#2c2a34', 0, 0.4)
    .box(lx, 0, -0.2, 0.07, 2.05, 0.07)
    .box(lx - 0.14, 2, -0.2, 0.36, 0.05, 0.05, '');
  g.set('#ff3a2c', 2.4).cyl(lx - 0.27, 1.5, -0.2, 0.15, 0.15, 0.36, 10);
  g.set('#1a0c0e', 0)
    .cyl(lx - 0.27, 1.86, -0.2, 0.09, 0.09, 0.05, 8)
    .cyl(lx - 0.27, 1.45, -0.2, 0.09, 0.09, 0.05, 8);
  const L = new Mesher(),
    x = lx - 0.27;
  L.set('#ff3a2c', 0.45, 0, 1).quad([x - 0.6, 1.08, -0.02], [x + 0.6, 1.08, -0.02], [x + 0.6, 2.28, -0.02], [x - 0.6, 2.28, -0.02]);
  L.set('#ff3a2c', 0.22, 0, 1).quad([x - 1.6, 0.06, 1.2], [x + 1.2, 0.06, 1.2], [x + 1.2, 0.06, -1.1], [x - 1.6, 0.06, -1.1]);
  const lamp = new THREE.Group();
  lamp.add(g.mesh(mat), L.mesh(glowMaterial({ own: true })));
  return { body: m.mesh(mat), lamp };
}

/** E: what the campaign has from main.js; camp: the Campaign */
export function createStash(E, camp) {
  const places = {},
    state = () => camp.career.state,
    pathOf = p => (ROAD[p.road].di < DOWN ? camp.paths[ROAD[p.road].di] : ROAD[p.road].path);
  let mat = null,
    tip = null,
    shown = false,
    still = 0,
    tick = 0;
  /** Built when its tip has been heard, and only once its part of the city stands */
  function dress() {
    for (const h of HOT) {
      let p = places[h.id];
      const heard = shown && state().stash && Object.hasOwn(state().stash, h.id);
      if (!p && heard) {
        const world = E.worlds()[ROAD[h.place.road].di];
        if (!world) continue;
        const { body, lamp } = build(h, (mat ||= nightMaterial({ own: true })));
        p = places[h.id] = { h, lamp, group: new THREE.Group() };
        p.group.matrixAutoUpdate = false;
        p.group.matrix.copy(pathOf(h.place).faceRoad(h.place.s, h.place.lat, h.place.lift || 0));
        p.group.matrixWorldNeedsUpdate = true;
        p.group.add(body, lamp);
        world.group.add(p.group);
        p.group.updateMatrixWorld(true);
      }
      if (!p) continue;
      p.group.visible = heard;
      // people on the pavement step round it; the list is emptied whenever the campaign is left
      if (heard && h.place.road === 'roppongi' && !doors.includes(h.place.s)) doors.push(h.place.s);
      p.lamp.visible = heard && !found(state(), h.id);
    }
  }
  const beside = () => {
    const b = camp.body,
      road = camp.road;
    if (!state().stash) return null;
    return HOT.find(h => {
      const p = h.place;
      return state().stash[h.id] === 0 && p.road === road && Math.abs(b.s - p.s) < 9 && Math.abs(b.lat - p.lat) < 5.8;
    });
  };
  const now = {},
    free = () => {
      now.mode = camp.mode;
      now.ev = camp.ev;
      return !camp.battle.on && camp.police.state === 'calm' && !camp.finds.busy && canStart(E.state(now));
    };
  function open(id) {
    if (!free() || !take(state(), id)) return false;
    camp.save();
    camp.near = null;
    dress();
    E.sfx('unlock');
    tip.found(PART[id]);
    return true;
  }
  return {
    arrive() {
      shown = true;
      dress();
    },
    leave() {
      shown = false;
      tip?.close();
      dress();
    },
    step(dt) {
      if (!shown) return;
      tip ||= createTip(E.stage);
      const ok = free();
      tip.step(dt, ok);
      if ((tick -= dt) <= 0) {
        tick = 1.5;
        if (ok && !tip.open && !document.querySelector('#rumour:not([hidden])')) {
          const list = camp.career.tips();
          if (list.length) {
            camp.save();
            dress();
            tip.heard(list);
            E.sfx('skill');
          }
        }
      }
      const h = ok && camp.body.speed < 2 && beside();
      still = h ? still + dt : 0;
      if (still > 0.45) {
        still = 0;
        open(h.id);
      }
    },
    /** Free roam's "what is close by" */
    look() {
      const h = camp.body.speed < 9 && beside();
      if (h) camp.near = { id: h.id, kind: 'stash', name: 'Look inside', s: h.place.s };
    },
    /** A menu may be up with the campaign standing still */
    frame() {
      if (tip?.open) tip.step(0, free());
    },
    open,
    places,
  };
}
