// The mouth of Hoshimi Parking on Showa-dori (js/garageroad.js), as the campaign sees it: when it is open, and the moment the car changes
// from counting its place along the street to counting it along the ramp. Nothing is moved: it is one place in one city, seen from two roads.
// Its front is js/districts/mouth.js, the garage behind it js/districts/garage.js.
import { Mesher, nightMaterial, clamp } from './kit.js';
import { DOWN } from './net.js';
import { GARAGE, DOOR, AT, KERB, FACE, SPLAY, WAY, NEAR, PAUSE, longer, across, stay } from './garageroad.js';

const at = { s: 0, lat: 0, turn: 0 };
export class Door {
  constructor(camp) {
    this.camp = camp;
    this.mesh = null;
    this.open = true;
    this.run = { t: 0, at: 0, best: 0, full: false, rail: 0 }; // the slide of a climb that is scored as one
  }
  /** Is the car at the mouth, so that its walls count, and is it open? */
  near() {
    const { body: b, E } = this.camp,
      { S } = E;
    if (!this.open || this.camp.jump.on) return false;
    return S.di === GARAGE ? b.s < 14 : S.di === DOWN && S.road === DOOR.road && Math.abs(b.s - DOOR.s) < NEAR;
  }
  /** Rolling through: the car's place is counted along the other road from here. Speed, slip and spin are in its own frame and stay.
   *  Two metres lie between the way in and the way out, so nobody changes to and fro. True when it has happened */
  pass() {
    const { camp } = this,
      { body: b, E } = camp,
      inside = E.S.di === GARAGE;
    if (inside ? b.s > 2 : b.lat > -11) return false;
    across(inside, b.s, b.lat, at);
    const psi = b.psi + at.turn;
    E.rig.turn(at.turn, b.lat, at.lat);
    b.s = at.s;
    b.lat = at.lat;
    b.psi = psi - Math.round(psi / (2 * Math.PI)) * 2 * Math.PI;
    if (inside) E.roll(DOWN, DOOR.road);
    else E.roll(GARAGE, 'garage');
    stay(inside ? 0 : b.s);
    camp.passed = {};
    camp.rewind.clear(); // another road and another floor: nothing before this can be gone back to
    camp.marks();
    return true;
  }
  /** Every step: the shutter is down while an event is on, so that a race goes past and a climb begins and ends inside */
  step() {
    const { camp } = this,
      { S } = camp.E,
      b = camp.body,
      free = camp.mode === 'roam' && !camp.battle.on;
    if (free) this.open = true;
    else if (!(S.di === GARAGE ? b.s < 9 : S.di === DOWN && S.road === DOOR.road && b.lat < -7.8)) this.open = false; // never on top of somebody
    if (this.open) {
      if (this.mesh) this.mesh.visible = false;
      return;
    }
    let on = S.di === DOWN || S.di === GARAGE;
    if (on) {
      const p = camp.path.at(b.s);
      on = (p.x - AT.x) ** 2 + (p.z - AT.z) ** 2 < 260 ** 2;
    }
    if (on && !this.mesh) this.shut();
    if (this.mesh) this.mesh.visible = on;
  }
  /** The shutter, and a barrier across the drive at the kerb */
  shut() {
    const m = new Mesher(),
      x = AT.x - FACE - 0.25;
    m.set('#77717e', 0, 0.2).box(x, 0, AT.z, 0.12, 4.5, WAY * 2);
    for (let y = 0.2; y < 4.4; y += 0.2) m.set('#4a4652').box(x, y, AT.z, 0.17, 0.05, WAY * 2, '');
    const k = AT.x - KERB - 0.3,
      w = WAY + SPLAY - 0.5;
    for (let i = 0; i < 12; i++)
      m.set(i % 2 ? '#e8e0d8' : '#d83a2c', 0.25).box(k, 0.82, AT.z - w + ((i + 0.5) * w) / 6, 0.09, 0.16, w / 6, '');
    for (let i = 0; i <= 4; i++) m.set('#3a3844', 0, 0.2).box(k, 0, AT.z - w + (i * w) / 2, 0.12, 0.98, 0.12);
    this.mesh = m.mesh(nightMaterial());
    this.camp.E.scene.add(this.mesh);
  }
  leave() {
    if (this.mesh) this.mesh.visible = false;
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
