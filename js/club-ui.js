// House mode in the game: `camp.club` (the switches, the light show while nitro burns, telling you that it is open) and its screen,
// opened from Settings. Rules and save: js/club.js. The picture: js/club-look.js. Nothing here touches the drive or draws chance.
import { NEED, clubOf, isOpen, medals, setClub } from './club.js';
import { STATIONS } from './radio.js';
import { lasers } from './club-look.js';
import { aside } from './seasons.js';

export const CLUB_STATIONS = STATIONS.filter(s => s.club);
const AHEAD = 34, // metres to the two laser rigs
  FADE = 0.9, // seconds until the last of it is gone
  BPM = 122; // when no music plays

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
  /** Once a frame. driving: no menu lies over the road */
  frame(dt, driving) {
    const { camp } = this,
      { S, P, scene } = camp.E,
      now = this.now;
    if (now.open && !camp.career.state.club?.told && driving && camp.idle && (this.wait += dt) > 4) {
      this.set('told', true);
      P.sfx?.('unlock');
      camp.E.pop('House mode is open. See Settings', 'skill');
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

const TRIP = [
  ['full', 'Full', 'Colours run, the edges fold and lasers open over the road. The middle stays clear.'],
  ['soft', 'Soft', 'Slow colours and trails. Nothing bends.'],
  ['off', 'Off', 'Nitro is only fast.'],
];
/** act.tune(id or null): put on a house station, or go back to the one before */
export function clubScreen({ h, panel, button, sound, say, pop, render, focusNext, club, tune, listening }) {
  const now = club.now,
    n = Math.min(club.medals, NEED),
    locked = !now.open,
    off = why => (locked || !now.on ? { 'aria-disabled': 'true', why: locked ? why : 'Switch house mode on first' } : {}),
    left = `${NEED - n} more ${NEED - n === 1 ? 'medal' : 'medals'} to go`;
  const change = (key, value, k, words) => () => {
    if (!club.set(key, value)) return (sound('deny'), pop(left, 'warn'));
    if (key === 'on') tune(value);
    focusNext(k);
    sound(key === 'on' && value ? 'unlock' : 'ok');
    say(words);
    render();
  };
  return panel(
    'full',
    'House mode',
    'ハウスモード',
    [
      h(
        'div',
        { class: 'cb-head' + (now.on ? ' on' : '') },
        h(
          'div',
          { class: 'cb-tiles', 'aria-hidden': 'true' },
          Array.from({ length: 15 }, () => h('i')),
        ),
        h(
          'div',
          {},
          h('p', {
            class: 'cb-say',
            text: locked
              ? 'Two floors under the street there is a door with no sign. They let you in when they know your name.'
              : 'Two house stations on the dial, colours turned up, and nitro that goes to your head.',
          }),
          locked
            ? h(
                'p',
                { class: 'cb-need' },
                h('b', { text: `${n} of ${NEED}` }),
                ` medals. Win one in ${NEED} different events.`,
                h(
                  'span',
                  {
                    class: 'cb-bar',
                    role: 'progressbar',
                    'aria-label': 'Medals',
                    'aria-valuemin': 0,
                    'aria-valuemax': NEED,
                    'aria-valuenow': n,
                  },
                  h('i', { style: `width:${(n / NEED) * 100}%` }),
                ),
              )
            : null,
        ),
      ),
      h('h3', { class: 'cm-sub', text: 'Stations' }),
      h(
        'div',
        { class: 'cb-stations' },
        CLUB_STATIONS.map(s =>
          button(
            [h('b', {}, s.name, ' ', h('small', { lang: 'ja', text: s.jp })), h('small', { text: `${s.freq} MHz. ${s.line}` })],
            () => {
              tune(s.id);
              focusNext('cb-' + s.id);
              sound('ok');
              say(s.name + ' is on');
              render();
            },
            {
              class: 'cb-station',
              style: `--c:${s.colour}`,
              'data-k': 'cb-' + s.id,
              'aria-pressed': String(listening() === s.id),
              ...(locked ? { 'aria-disabled': 'true', why: left } : {}),
            },
          ),
        ),
      ),
      h('h3', { class: 'cm-sub', text: 'Colours' }),
      h(
        'div',
        { class: 'cb-row', role: 'group', 'aria-label': 'Colours' },
        [
          ['Vivid', false],
          ['As always', true],
        ].map(([name, plain]) =>
          button(name, change('plain', plain, 'cb-plain' + +plain, `Colours: ${name.toLowerCase()}`), {
            'data-k': 'cb-plain' + +plain,
            'aria-pressed': String(now.on && now.vivid !== plain),
            ...off(left),
          }),
        ),
      ),
      h('h3', { class: 'cm-sub', text: 'What nitro does' }),
      h(
        'div',
        { class: 'cb-row', role: 'group', 'aria-label': 'What nitro does' },
        TRIP.map(([id, name]) =>
          button(name, change('trip', id, 'cb-trip-' + id, `Nitro effects: ${name.toLowerCase()}`), {
            'data-k': 'cb-trip-' + id,
            'aria-pressed': String(now.on && now.trip === id),
            ...off(left),
          }),
        ),
      ),
      h('p', { class: 'cm-note', text: TRIP.find(t => t[0] === now.trip)[2] }),
      h('p', {
        class: 'cm-note',
        text: 'Moving colours and patterns can trouble people who are sensitive to light. Choose soft or off if that is you.',
      }),
    ],
    [
      h('p', { class: 'cb-told', text: locked ? left : now.on ? 'On. Races and menus play house too.' : 'Off.' }),
      button(now.on ? 'Switch it off' : 'Switch it on', change('on', !now.on, 'cb-on', now.on ? 'House mode off' : 'House mode on'), {
        class: 'cm-primary',
        'data-k': 'cb-on',
        'data-first': true,
        ...(locked ? { 'aria-disabled': 'true', why: left } : {}),
      }),
    ],
    { money: false },
  );
}
