// The crews' boards along the road: one lit box on a post at the kerb in each area of the city, with the crest and colour of whoever holds
// the area. Yours go up when you take it. One mesh each, drawn only when it is near; painted again only when an area changes hands.
import { THREE, Mesher, Atlas, nightMaterial } from './kit.js';
import { ROAD } from './net.js';
import { aside } from './seasons.js';
import * as T from './turf.js';
import { stamp } from './turf-crests.js';

const SEEN = 260,
  W = 96,
  H = 184, // one board's picture, pixels
  OUT = 11; // metres left of the middle of the road: the far half of the pavement
/** Where they stand: 30 m clear of every marker, find, cat and gate (tools/turf.mjs), and of crossings and tunnels */
export const SPOTS = {
  roppongi: { di: 0, road: 'roppongi', s: 835 },
  shinjuku: { di: 1, road: 'shinjuku', s: 645 },
  bay: { di: 2, road: 'bay', s: 1319 },
  jimbocho: { di: 3, road: 'hibiya', s: 1087 },
  akihabara: { di: 3, road: 'chuo', s: 575 },
  shimbashi: { di: 3, road: 'hibiya', s: 590 },
  ginza: { di: 3, road: 'chuo', s: 285 },
};
const IDS = Object.keys(SPOTS);

function picture(g, state, id) {
  const t = T.look(state),
    mine = !!t.o[id],
    c = mine ? T.INKS[t.mark[1]] : T.crewOf(id).color,
    jp = mine ? T.AREAS[id].jp : T.crewOf(id).jp,
    size = Math.min(18, Math.floor((W - 14) / [...jp].length));
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#0d0815';
  g.fillRect(0, 0, W, H);
  g.fillStyle = c;
  g.globalAlpha = mine ? 0.34 : 0.16;
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 1;
  g.fillRect(3, 3, W - 6, 3);
  g.fillRect(3, H - 6, W - 6, 3);
  g.fillRect(3, 3, 3, H - 6);
  g.fillRect(W - 6, 3, 3, H - 6);
  stamp(g, mine ? t.mark[0] : id, 12, 22, 72, c);
  Atlas.text(g, jp, (W - Atlas.measure(jp, size)) >> 1, 112, '#fff4e2', size);
  g.fillRect(16, 140, W - 32, 2);
  const word = mine ? '縄張り' : '立入禁止';
  Atlas.text(g, word, (W - Atlas.measure(word, 16)) >> 1, 152, c, 16);
}

export function createBoards(E, camp) {
  let atlas = null,
    made = null,
    old = true;
  const state = () => camp.career.state;
  function raise() {
    aside(() => {
      atlas = new Atlas(512);
      const mat = nightMaterial({ map: atlas.tex });
      made = IDS.map(id => {
        const q = SPOTS[id],
          rect = atlas.draw(W, H, g => picture(g, state(), id)),
          m = new Mesher(),
          path = ROAD[q.road].path;
        m.at((q.di < 3 ? camp.paths[q.di] : path).frame(q.s, 0, 0, 0));
        m.set('#3a3b46', 0.05, 0.4).bar([-OUT - 0.95, 0.1, 0], [-OUT - 0.95, 5.7, 0], 0.13);
        m.set('#2a2634', 0.08, 0.3).box(-OUT, 2.75, 0, 1.62, 2.9, 0.22, '');
        m.box(-OUT - 0.85, 5.5, 0, 0.3, 0.08, 0.1, '').box(-OUT - 0.85, 2.85, 0, 0.3, 0.08, 0.1, '');
        for (const e of [0, 1]) {
          m.move(-OUT, 0, 0, e * Math.PI);
          m.set('#ffffff', 1.1, 0, 1).sign(rect, 0, 2.8, 0.13, 1.5);
          m.pop();
        }
        const mesh = m.mesh(mat);
        mesh.name = 'crew board ' + id;
        mesh.visible = false;
        E.scene.add(mesh);
        return { id, mesh, rect, ...q };
      });
      old = false;
    });
  }
  function paint() {
    old = false;
    for (const { id, rect } of made) {
      const { g } = atlas;
      g.save();
      g.translate(rect.x, rect.y);
      g.beginPath();
      g.rect(0, 0, W, H);
      g.clip();
      picture(g, state(), id);
      g.restore();
    }
    atlas.tex.needsUpdate = true;
  }
  return {
    /** Every step in free roam and in events: which one is near enough to be drawn */
    step() {
      const { S } = E,
        on = S.camp && S.di <= 3 && camp.mode !== 'show';
      if (!made) {
        if (!on || camp.mode !== 'roam') return;
        raise();
      } else if (old && on) paint();
      for (const q of made) q.mesh.visible = on && S.di === q.di && (q.di < 3 ? Math.abs(S.s - q.s) < SEEN : far(q) < SEEN);
    },
    /** An area has changed hands, or your crest has */
    changed() {
      old = true;
    },
    hide() {
      for (const q of made || []) q.mesh.visible = false;
    },
    get made() {
      return made;
    },
  };
  function far(q) {
    camp.path.pos(camp.body.s, camp.body.lat, 0, me);
    ROAD[q.road].path.pos(q.s, -OUT, 0, at);
    return Math.hypot(me.x - at.x, me.z - at.z);
  }
}
const me = new THREE.Vector3(),
  at = new THREE.Vector3();
