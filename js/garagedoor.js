// The way in and out of Hoshimi Parking (js/garageroad.js): its front on Showa-dori, a marker at the kerb there, and the door at the
// bottom of the ramp. The garage itself is built the first time somebody drives in, behind the fade.
import { Atlas, Mesher, nightMaterial, clamp } from './kit.js';
import { ROAD, DOWN } from './net.js';
import { GARAGE, DOOR, PAUSE, longer } from './garageroad.js';

const FRONT = -12.02; // just in front of the houses
export class Door {
  constructor(camp) {
    this.camp = camp;
    this.mesh = null;
    this.busy = false;
    this.run = { t: 0, at: 0, best: 0, full: false, rail: 0 }; // the slide of a climb that is scored as one
  }
  /** The kerb lights of this world, asked for by campaign.js `marks` */
  marks(add) {
    if (this.camp.E.S.di !== DOWN) return;
    this.front();
    add({ id: 'hoshimi', di: DOWN, ...DOOR }, 'door', -5.4);
  }
  front() {
    if (this.mesh) return;
    const atlas = new Atlas(512),
      m = new Mesher(),
      { path } = ROAD[DOOR.road];
    // a dark ramp going up inside, painted as one picture: lamps, walls with an orange line, and the light of the first floor
    const way = atlas.draw(176, 92, (g, w, h) => {
      const mid = w / 2;
      for (let i = 0; i < 16; i++) {
        const k = (i / 16) ** 0.75,
          a = (mid - 3) * (1 - k) + 24 * k,
          top = 2 + 22 * k,
          low = h - 26 * k,
          c = i > 13 ? [150, 120, 96] : [22 + (i % 4 === 1 ? 54 : i * 2), 18 + (i % 4 === 1 ? 26 : i * 2), 26 + i * 2];
        g.fillStyle = `rgb(${c})`;
        g.fillRect(mid - a, top, a * 2, low - top);
        g.fillStyle = i > 13 ? '#6a5a50' : `rgb(${c.map(v => v * 0.6)})`;
        g.fillRect(mid - a + 5 * (1 - k), low - 4, a * 2 - 10 * (1 - k), 4);
        g.fillStyle = '#c8642c';
        const y = Math.round(low - (low - top) * 0.3);
        g.fillRect(Math.round(mid - a), y, 3, 2);
        g.fillRect(Math.round(mid + a - 3), y, 3, 2);
      }
      g.fillStyle = '#d8f0dc';
      g.fillRect(mid - 12, 26, 24, 2);
      g.fillStyle = '#ffb866';
      for (const [x, y, s] of [
        [14, 24, 5],
        [w - 19, 24, 5],
        [38, 25, 3],
        [w - 41, 25, 3],
      ])
        g.fillRect(x, y, s, 2);
      g.fillStyle = '#ffd24a';
      for (let x = 0; x < w; x += 12) g.fillRect(x, h - 3, 6, 3);
    });
    const name = atlas.draw(300, 44, g => {
      g.fillStyle = '#1b1026';
      g.fillRect(0, 0, 300, 44);
      g.fillStyle = '#ff6fa8';
      g.fillRect(0, 0, 300, 3);
      g.fillRect(0, 41, 300, 3);
      Atlas.text(g, DOOR.jp, 12, 6, '#ffd9ea', 32);
      Atlas.text(g, 'P', 250, 3, '#8fe4ff', 38);
    });
    const limit = atlas.sign('高さ制限 2.1m', { fg: '#17151c', bg: '#ffd24a', frame: '#17151c', size: 16 });
    m.at(path.faceRoad(DOOR.s, FRONT, 0.16));
    m.set('#57515f').box(-5.4, 0, 0, 1.2, 6.6, 0.5).box(5.4, 0, 0, 1.2, 6.6, 0.5).box(0, 4.9, 0, 12, 1.7, 0.5, '');
    for (const x of [-5.4, 5.4])
      for (let i = 0; i < 5; i++) m.set(i % 2 ? '#17151c' : '#e0a21c', 0.05).box(x, i * 0.36, 0.02, 1.22, 0.36, 0.5, 'dt');
    m.set('#ffffff', 0.62, 0, 1).sign(way, 0, 0, 0.12, 9.6, 4.9);
    m.set('#ffffff', 1.25, 0, 1).sign(name, 0, 5, 0.34, 10.4, 1.5);
    m.set('#ffffff', 0.55, 0, 1).sign(limit, 0, 4.2, 0.4, 3);
    m.set('#ff6fa8', 3).bar([-6, 6.7, 0.2], [6, 6.7, 0.2], 0.09);
    // a blade over the pavement that can be read along the street
    const blade = atlas.sign('P', { fg: '#ffffff', bg: '#1c4ea8', frame: '#dfe9ff', size: 40, pad: 8 });
    m.move(6.6, 5.2, 1.1, Math.PI / 2);
    m.set('#23262f').box(0, -0.1, 0, 1.5, 1.7, 0.16, '');
    m.set('#ffffff', 1.3, 0, 1).sign(blade, 0, 0, 0.12, 1.3);
    m.pop().move(6.6, 5.2, 1.1, -Math.PI / 2);
    m.set('#ffffff', 1.3, 0, 1).sign(blade, 0, 0, 0.12, 1.3).pop();
    this.mesh = m.mesh(nightMaterial({ map: atlas.tex }));
    this.at = path.at(DOOR.s);
    this.camp.E.scene.add(this.mesh);
  }
  /** Every step: the front is only drawn close by */
  step() {
    const { S } = this.camp.E;
    if (!this.mesh) return;
    let on = S.di === DOWN;
    if (on) {
      const { camp } = this,
        p = camp.path.at(camp.body.s);
      on = (p.x - this.at.x) ** 2 + (p.z - this.at.z) ** 2 < 260 ** 2;
    }
    this.mesh.visible = on;
  }
  leave() {
    if (this.mesh) this.mesh.visible = false;
  }
  /** Free roam: at the bottom of the ramp and facing the street, you are on your way out */
  look() {
    const { camp } = this,
      b = camp.body;
    if (camp.E.S.di === GARAGE && !this.busy && b.s < 9.4 && Math.cos(b.psi) < -0.5 && b.along() < 0.5) this.out();
  }
  in() {
    this.hop(() => {
      this.camp.put(GARAGE, 14, -1.8, 7);
      this.camp.E.toast?.(`${DOOR.name}. Drive up to the roof.`);
    });
    return true;
  }
  out() {
    this.hop(() => this.camp.put(DOWN, DOOR.s + 12, -5.4, 7, DOOR.road));
  }
  hop(go) {
    if (this.busy) return;
    this.busy = true;
    this.camp.E.fade(() => {
      this.busy = false;
      if (this.camp.mode === 'roam') go();
    });
  }
  /** What sliding is worth now in an event scored as one long slide (`long`): called on every step that slides. Ground driven twice earns nothing */
  worth(dt, s) {
    const r = this.run,
      t = this.camp.time,
      dir = this.camp.ev.dir || 1;
    if (t < r.at || r.ev !== this.camp.ev) Object.assign(r, { t: 0, at: t, best: s * dir - 1, ev: this.camp.ev, full: false, rail: 0 });
    // along the rail is no slide: for longer than a pause it breaks one
    if (this.camp.body.hit) r.rail = t + 0.15;
    if (t < r.rail) return 0;
    if (t - r.at > PAUSE) r.t = 0;
    r.at = t;
    r.t += dt;
    if (!r.full && longer(r.t) >= 2) {
      r.full = true;
      this.camp.feat('One long slide', 500, true, 'near');
    }
    if (s * dir < r.best - 1.5) return 0;
    r.best = Math.max(r.best, s * dir);
    return longer(r.t);
  }
  /** For the score line: how much a slide is worth, 1 to 2 */
  get times() {
    const r = this.run;
    return this.camp.ev?.long && this.camp.mode === 'run' && r.ev === this.camp.ev && this.camp.time - r.at < PAUSE
      ? clamp(longer(r.t), 1, 2)
      : 1;
  }
}
