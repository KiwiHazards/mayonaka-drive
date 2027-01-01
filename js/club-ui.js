// House mode in the game: `camp.club` (the switches, the light show while nitro burns, telling you that it is open) and the one key
// for colours and light shows. Its screens: js/club-screen.js. Rules and save: js/club.js. The picture: js/club-look.js. Nothing here touches the drive or draws chance.
import { NEED, clubOf, medals, nextOf, setClub } from './club.js';
import { nameOf } from './keys.js';
import { STATIONS } from './radio.js';
import { lasers } from './club-look.js';
import { aside } from './seasons.js';

export const CLUB_STATIONS = STATIONS.filter(s => s.club);
const AHEAD = 34, // metres to the two laser rigs
  FADE = 0.9, // seconds until the last of it is gone
  BPM = 122, // when no music plays
  HOLD = 450; // ms until the key means the light show

export class Club {
  constructor(camp) {
    this.camp = camp;
    this.still = matchMedia('(prefers-reduced-motion: reduce)');
    this.trip = this.phase = this.clock = this.wait = 0;
    this.trail = { c: [1, 1, 1], k: 0 }; // as js/chain-ui.js gives it
    this.look = null; // what the pipeline is told, js/render.js
  }
  get now() {
    return clubOf(this.camp.career.state, this.still.matches);
  }
  get medals() {
    return medals(this.camp.career.state);
  }
  set(key, value) {
    if (!setClub(this.camp.career.state, key, value)) return false;
    this.camp.save();
    dispatchEvent(new Event('club-changed'));
    return true;
  }
  /** The key (js/keys.js `tint`): a tap for the next colour, held for the next light show */
  down() {
    clearTimeout(this.held);
    this.held = setTimeout(() => ((this.held = 0), this.turn('show')), HOLD);
  }
  up() {
    if (!this.held) return;
    clearTimeout(this.held);
    this.held = 0;
    this.turn('tint');
  }
  /** kind: 'tint' or 'show'. The first press only switches house mode on */
  turn(kind) {
    const { E, career } = this.camp,
      now = this.now;
    if (!now.open) return E.pop(`House mode: ${NEED - this.medals} more ${NEED - this.medals === 1 ? 'medal' : 'medals'} to go`, 'warn');
    if (!now.on) return (this.set('on', true), E.pop('House mode is on', 'skill'));
    const next = nextOf(career.state, kind);
    this.set(kind, next.id);
    E.P.sfx?.('move');
    E.pop(`${kind === 'tint' ? 'Colours' : 'Light show'}: ${next.name}`, 'skill');
  }
  /** Once a frame. driving: no menu lies over the road */
  frame(dt, driving) {
    const { camp } = this,
      { S, P, scene } = camp.E,
      now = this.now;
    if (now.open && !camp.career.state.club?.told && driving && camp.idle && (this.wait += dt) > 4) {
      this.set('told', true);
      P.sfx?.('unlock');
      camp.E.pop(`House mode is open. Press ${nameOf('tint')}, or see the menu`, 'skill');
    }
    const want = now.on && driving && now.trip !== 'off' ? S.nos || 0 : 0,
      to = now.trip === 'soft' ? want * 0.6 : want;
    this.trip = !now.on ? 0 : to > this.trip ? to : Math.max(to, this.trip - dt / FADE);
    this.look = null;
    if (this.mesh) this.mesh.visible = false;
    this.trail.k = 0;
    if (!now.on) return;
    this.phase += dt;
    this.clock = (this.clock + (dt * BPM) / 60) % 1;
    const beat = P.on && P.beatLen ? P.beat || 0 : 1 - this.clock,
      look = (this.look = this.l ||= {});
    look.vivid = now.vivid ? 1 : 0;
    look.flow = camp.flow?.k || 0; // 0 to 1 while flow state lasts, js/flow.js
    look.tint = now.tint; // ids of TINTS and SHOWS in js/clubnights.js
    look.show = now.show;
    look.trip = this.trip;
    look.soft = now.trip === 'soft';
    look.beat = beat * beat;
    look.phase = this.phase;
    look.dt = dt;
    if (this.trip < 0.01) return;
    this.trail.k = this.trip;
    for (let i = 0; i < 3; i++) this.trail.c[i] = 0.5 + 0.5 * Math.cos(6.283 * (this.phase * 0.4 + i / 3));
    const out = this.trip * (1 - (S.tun || 0)) * (look.soft ? 0.5 : 1);
    if (out < 0.02 || S.di === 5) return; // under a roof there is no sky to draw in
    if (!this.mesh) scene.add((this.mesh = aside(lasers))); // three.js draws names from the traffic's chance
    const on = Math.cos(camp.body?.psi || 0) >= 0 ? 1 : -1,
      u = this.mesh.material.uniforms;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.matrix.copy(camp.path.frame(S.s + AHEAD * on, 0, 0, on > 0 ? Math.PI : 0));
    this.mesh.visible = true;
    u.uOn.value = out;
    u.uSwing.value = this.phase * (look.soft ? 0.5 : 1.25);
    u.uHit.value = look.beat;
  }
}
