// Repair bays in the game (camp.bays): a board on a post at each end, a line of light along the kerb, and what is said. Rules: js/bays.js.
import { THREE, Atlas, Mesher, MODES, nightMaterial, glowMaterial } from './kit.js';
import { ROAD, plan } from './net.js';
import { edge } from './hideouts.js';
import { aside } from './seasons.js';
import { PARTS, worst, NAMES } from './harm.js';
import { BAYS, HALF, SLOW, createCrew, guide } from './bays.js';

const GREEN = '#59e0a0',
  WORKS = PARTS.filter(p => !['front', 'rear', 'left', 'right'].includes(p)); // bodywork alone is no reason to stop

function raise(m, halo, atlas, b) {
  const R = ROAD[b.road],
    out = edge(b.road) + 0.3,
    turn = b.side < 0 ? 0 : Math.PI, // -x is the kerb of whoever drives in this lane, +z looks back at him
    up = b.side < 0 ? 1 : -1;
  // the way in: a post with the board
  const at = (d, y = 0) => R.path.frame(b.s + up * d, 0, y, turn);
  m.at(at(-HALF));
  halo.at(at(-HALF));
  m.set('#4b4756', 0, 0.2).box(-out, 0, 0, 0.36, 0.3, 0.36);
  m.set('#23202e', 0, 0.55).box(-out, 0.3, 0, 0.14, 4.4, 0.14);
  m.set(GREEN, 2.6).box(-out, 4.7, 0, 0.2, 0.12, 0.2, '');
  const rect = atlas.sign('修理', { fg: '#eafff4', bg: '#0b2a20', frame: GREEN, size: 24, pad: 7, sub: 'Repair', subSize: 14 }),
    w = 2,
    h = (w * rect.h) / rect.w,
    x = -out - 0.25;
  m.set('#1d1a28', 0, 0.4).box(x, 4.5 - h, -0.02, w + 0.12, h + 0.12, 0.1, 'f');
  m.set('#ffffff', 1.05, 0, MODES.tex).sign(rect, x, 4.56 - h, 0.1, w, h);
  halo.set(GREEN, 0.3, 0, 1).quad([x - 1.5, 2.2, 0.14], [x + 1.5, 2.2, 0.14], [x + 1.5, 5.2, 0.14], [x - 1.5, 5.2, 0.14]);
  // the way out: a low post
  m.at(at(HALF));
  m.set('#23202e', 0, 0.55).box(-out, 0, 0, 0.14, 1.3, 0.14);
  m.set(GREEN, 2.6).box(-out, 1.3, 0, 0.2, 0.12, 0.2, '');
  // light along the kerb, in short pieces so that it follows the bend and the hill
  for (let d = -HALF + 1; d < HALF - 1; d += 2) {
    m.at(at(d + 0.8, 0.16));
    m.set('#23202e', 0, 0.4).box(-out + 0.05, 0, 0, 0.12, 0.08, 1.3);
    m.set(GREEN, 2.2).box(-out + 0.05, 0.08, 0, 0.07, 0.05, 1.2, '');
  }
}

export function createBays(E, camp) {
  const crew = createCrew(),
    built = {};
  let atlas = null,
    mats = null,
    on = null,
    chased = false,
    next = null;
  const stand = di => {
    if (on === di) return;
    if (built[on]) built[on].visible = false;
    on = di;
    if (di === null) return;
    if (!(di in built))
      aside(() => {
        const list = BAYS.filter(b => ROAD[b.road].di === di);
        if (!list.length) return (built[di] = null);
        const m = new Mesher(),
          halo = new Mesher();
        atlas ||= new Atlas(128, { bold: true });
        mats ||= [nightMaterial({ map: atlas.tex }), glowMaterial()];
        for (const b of list) raise(m, halo, atlas, b);
        const g = (built[di] = new THREE.Group());
        g.add(m.mesh(mats[0]), halo.mesh(mats[1]));
        g.children[1].renderOrder = 2;
        E.scene.add(g);
      });
    if (built[di]) built[di].visible = true;
  };
  const slow = () => camp.harm.kin?.crew?.slow ?? SLOW;
  const free = () =>
    camp.mode === 'roam' && !camp.ev && !camp.jump.on && !camp.tdrive.on && !camp.school.on && !camp.ramps.on && !camp.battle.on;
  return {
    crew,
    get group() {
      return built[on] || null;
    },
    step(dt) {
      const roam = free();
      stand(roam ? E.S.di : null);
      const chase = camp.police.state === 'chase';
      if (chase && !chased) crew.reset(); // a new chase: all of them are ready
      chased = chase;
      next = null;
      guide.at = null;
      if (!roam || !chase || camp.damageMode === 'off') return; // for a chase only: else it is the mechanic's work
      const b = camp.body,
        face = Math.cos(b.psi) < 0 ? -1 : 1,
        was = crew.bay,
        part = crew.step(dt, { road: camp.road, s: b.s, lat: b.lat, speed: b.speed, chase, more: camp.perk('bay') }, camp.harm);
      if (crew.bay && crew.bay !== was && b.speed > slow() && worst(camp.harm) && !crew.used.has(crew.bay.id))
        E.pop(`Too fast. Below ${Math.round((slow() * 3.6) / 5) * 5} km/h they can work on it`, 'warn');
      if (part) {
        E.P.sfx?.('buy');
        E.pop(`${NAMES[part][0]} repaired`, 'good');
      }
      if (!WORKS.some(p => camp.harm[p] > 0.25)) return;
      next = crew.ahead(camp.road, b.s, face);
      if (next) guide.at = plan(next.b.road, next.b.s);
    },
    /** For the Heat box, or '' */
    hint() {
      if (!next || !free()) return '';
      if (next.d < HALF) return camp.body.speed > slow() ? 'Repair: slower' : 'Repairing';
      return `Repair on the left, ${Math.max(10, Math.round(next.d / 10) * 10)} m`;
    },
    leave() {
      stand(null);
      guide.at = null;
      next = null;
    },
  };
}
