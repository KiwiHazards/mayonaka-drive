// House mode in the game: `camp.club` (the switches, the light show while nitro burns, telling you that it is open) and the one key
// for colours and light shows. Its screens: js/club-screen.js. Rules and save: js/club.js. The picture: js/club-look.js. Nothing here touches the drive or draws chance.
import { NEED, clubOf, medals, nextOf, setClub } from './club.js';
import { nameOf } from './keys.js';
import { STATIONS } from './radio.js';
import { lasers, Mood } from './club-look.js';
import { SHOWS, TINTS, hasShow, hasTint } from './clubnights.js';
import { aside } from './seasons.js';
import { HALL } from './warehouse.js';

export const CLUB_STATIONS = STATIONS.filter(s => s.club);
const AHEAD = 34, // metres to the two laser rigs
  FADE = 0.9, // seconds until the last of it is gone
  BPM = 122, // when no music plays
  HOLD = 450, // ms until the key means the light show
  CHIP = 1600; // ms the name of a new colour stays
// a picture for each light show, 20 by 20
const SIGNS = {
  mirror: 'M10 1v18M2 5.5l16 9M18 5.5l-16 9M10 1l8 4.5v9L10 19l-8-4.5v-9z',
  liquid: 'M1 6q4.5-5 9 0t9 0M1 11q4.5-5 9 0t9 0M1 16q4.5-5 9 0t9 0',
  prism: 'M8 3l7 13H1zM11 9l8-3M12 11l7 0M13 13l6 3',
  ball: 'M10 1v3M4 12a6 6 0 1 0 12 0a6 6 0 1 0-12 0M4 12h12M10 6v12M1 5l2 1M19 5l-2 1',
  grid: 'M1 1l18 18M19 1L1 19M4 4h12v12H4zM8 8h4v4H8z',
  rings: 'M8 10a2 2 0 1 0 4 0a2 2 0 1 0-4 0M5 10a5 5 0 1 0 10 0a5 5 0 1 0-10 0M1.5 10a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0',
  rays: 'M1 16h18M6 16a4 4 0 0 1 8 0M10 2v7M3 5l4 5M17 5l-4 5M1 11l4 2M19 11l-4 2',
};

export class Club {
  constructor(camp) {
    this.camp = camp;
    this.still = matchMedia('(prefers-reduced-motion: reduce)');
    this.trip = this.phase = this.clock = this.wait = 0;
    this.trail = { c: [1, 1, 1], k: 0 }; // as js/chain-ui.js gives it
    this.look = null; // what the pipeline is told, js/render.js
    this.mood = new Mood(); // the colour and the show as they come and go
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
    this.chip(kind, next);
  }
  /** Names the colour or light show just chosen, and its place among those that are won */
  chip(kind, x) {
    const state = this.camp.career.state,
      show = kind === 'show',
      mine = (show ? SHOWS : TINTS).filter(t => (show ? hasShow : hasTint)(state, t.id)),
      mk = (tag, cls, text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
    if (!this.card) {
      this.card = Object.assign(document.createElement('div'), { id: 'clubchip', hidden: true });
      this.card.setAttribute('role', 'status');
      this.camp.E.stage.append(this.card);
    }
    const art = mk('span', 'cc-art'),
      name = mk('b', '', x.name),
      jp = mk('span', 'cc-jp', x.jp),
      words = mk('span', 'cc-words');
    art.setAttribute('aria-hidden', 'true');
    jp.lang = 'ja';
    if (show) art.innerHTML = `<svg viewBox="0 0 20 20"><path d="${SIGNS[x.id]}"/></svg>`;
    else
      for (const c of x.c) {
        const i = mk('i', '');
        i.style.background = c;
        art.append(i);
      }
    words.append(name, jp);
    this.card.replaceChildren(art, words, mk('span', 'cc-no', `${mine.findIndex(t => t.id === x.id) + 1} of ${mine.length}`));
    this.card.style.setProperty('--c', show ? '#5fe0ff' : x.c[1]);
    this.card.hidden = false;
    clearTimeout(this.gone);
    this.gone = setTimeout(() => (this.card.hidden = true), CHIP);
  }
  /** Where the road lies by the car, for the light on it: its middle and way (x, z), metres driven, how it bends, the car's place across */
  lie(dt, on) {
    const { S } = this.camp.E,
      { path } = this.camp,
      l = (this.at ||= new Float32Array(7)),
      a = path.at(S.s);
    this.run = ((this.run || 0) + (S.v || 0) * dt) % 1680;
    l[0] = a.x;
    l[1] = a.z;
    l[2] = Math.sin(a.a) * on;
    l[3] = -Math.cos(a.a) * on;
    l[4] = this.run;
    l[5] = (path.at(S.s + 40 * on).a - a.a) / 80;
    l[6] = S.lat * on;
    return l;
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
    if (!now.on) return void (this.mood.fresh = true);
    this.phase += dt;
    this.clock = (this.clock + (dt * BPM) / 60) % 1;
    const beat = P.on && P.beatLen ? P.beat || 0 : 1 - this.clock,
      look = (this.look = this.l ||= {});
    look.vivid = now.vivid ? 1 : 0;
    look.flow = driving && now.trip !== 'off' ? camp.flow?.k || 0 : 0; // 0 to 1 while flow state lasts, js/flow.js
    look.tint = now.tint; // ids of TINTS and SHOWS in js/clubnights.js
    look.show = now.show;
    look.trip = this.trip;
    look.soft = now.trip === 'soft';
    look.beat = beat * beat;
    look.phase = this.phase;
    look.dt = dt;
    const { mood } = this,
      on = Math.cos(camp.body?.psi || 0) >= 0 ? 1 : -1,
      first = !this.mesh;
    look.mood = mood;
    mood.step(look);
    look.at = driving ? this.lie(dt, on) : null;
    // made with house mode, not with the first nitro; drawn once with no light, so that the graphics card knows them
    if (first) scene.add((this.mesh = aside(lasers))); // three.js draws names from the traffic's chance
    const u = this.mesh.material.uniforms;
    if (first) this.mesh.visible = true;
    u.uOn.value = 0;
    if (mood.trip < 0.01) return;
    this.trail.k = Math.max(this.trip, look.flow * 0.6);
    for (let i = 0; i < 3; i++) {
      const c = 0.5 + 0.5 * Math.cos(6.283 * (this.phase * 0.4 + i / 3));
      this.trail.c[i] = c + (mood.pal[i] - c) * mood.own;
    }
    const out = mood.trip * mood.beams * (1 - (S.tun || 0)) * (look.soft ? 0.5 : 1);
    if (out < 0.02 || S.di === 5 || S.di === HALL) return; // under a roof there is no sky to draw in
    this.mesh.matrixAutoUpdate = false;
    this.mesh.matrix.copy(camp.path.frame(S.s + AHEAD * on, 0, 0, on > 0 ? Math.PI : 0));
    this.mesh.visible = true;
    u.uOn.value = out;
    u.uSwing.value = this.phase * (look.soft ? 0.5 : 1.25);
    u.uHit.value = look.beat;
    u.uOwn.value = mood.show === 'mirror' ? mood.own : 1;
    u.uTone.value.forEach((v, i) => v.fromArray(mood.pal, i * 3));
  }
}
