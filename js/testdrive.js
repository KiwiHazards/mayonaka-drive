// A test drive from the dealer: ninety seconds in a car you do not own, as built, on the road outside with traffic, then back to the
// dealer's screen. While one is on, campaign.js hands the whole step to this file, as it does for a jump into traffic (jumpin-ui.js):
// nothing that counts for your own car or career runs, and nothing is saved. Styles: testdrive.css.
import { specOf, CAR_STATS } from './career.js';
import { HULL } from './crash.js';
import { nameOf } from './keys.js';

const { abs, min, max, cos, sin, sign, atan2, ceil, round, PI } = Math;
export const LIMIT = 90; // seconds
const WAIT = 1; // seconds before the key brings it back: the press that started it is not the one that ends it
const AS_BUILT = { paint: 0, wheels: 0, wing: 0, glow: 0 };

/** What the salesman says when you bring it back. d: {walls and cars hit, slid: seconds sideways, top: km/h reached, fastest: the car's own} */
export function salesman(d) {
  const kmh = round(d.top);
  if (d.walls) return 'You found a wall. It is all right, she is insured. Mostly.';
  if (d.cars) return 'You met somebody out there. Their man has our number.';
  if (d.slid > 1.2) return 'I saw the tail come round from the door. You like it, I can tell.';
  if (kmh >= d.fastest * 0.8) return `${kmh} on the clock. I did not see that, and neither did you.`;
  if (kmh < 70) return 'You barely woke her. Take her out again if you like.';
  return `A clean run, ${kmh} at the most. She suits you.`;
}

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids);
  return e;
};

/** E: what the campaign has from main.js; camp: the Campaign */
export function createTestDrive(E, camp) {
  let phase = 'off', // drive, back
    car = null, // the model being tried
    own = null, // what was yours: {ret, stop, nitro}
    seen = null, // {walls, cars, slid, top, fastest}
    t = 0,
    ui = null,
    placed = 0;

  function build() {
    if (ui || !E.stage) return ui;
    const name = mk('small'),
      clock = mk('b'),
      back = mk('button', { type: 'button' }),
      box = mk('div', { id: 'testdrive', hidden: true }, name, clock, back);
    back.onclick = () => {
      back.blur();
      finish();
    };
    E.stage.append(box);
    return (ui = { box, name, clock, back });
  }
  /** Under the speed, or over it where the speed stands at the bottom */
  function place() {
    if (placed++ % 20) return;
    const dash = document.getElementById('dash')?.getBoundingClientRect(),
      stage = E.stage.getBoundingClientRect();
    if (!dash?.width) return;
    const high = dash.top - stage.top < stage.height / 2; // a phone has its speed at the top
    ui.box.style.top = high ? round(dash.bottom - stage.top + 8) + 'px' : 'auto';
    ui.box.style.bottom = high ? 'auto' : round(stage.bottom - dash.top + 8) + 'px';
    ui.box.style.right = max(8, round(stage.right - dash.right)) + 'px';
  }
  function draw() {
    const u = build();
    if (!u) return;
    u.box.hidden = phase !== 'drive'; // a menu or a photo hides it by its style
    if (u.box.hidden) return;
    const left = ceil(max(0, LIMIT - t)),
      clock = `${(left / 60) | 0}:${String(left % 60).padStart(2, '0')}`,
      name = 'Test drive: ' + CAR_STATS[car].name,
      back = matchMedia('(hover: none)').matches ? 'Bring it back' : `Bring it back (${nameOf('go')})`;
    if (u.clock.textContent !== clock) u.clock.textContent = clock;
    if (u.name.textContent !== name) u.name.textContent = name;
    if (u.back.textContent !== back) u.back.textContent = back;
    place();
  }

  /** Why not, or null */
  function why() {
    if (camp.taxi?.riding) return 'Not with a passenger';
    if (camp.police.busy && camp.mode === 'roam') return 'Lose the police first';
    if (camp.battle.on) return 'Finish the battle first';
    if (camp.slips.on) return 'Finish the pink slip race first';
    if (camp.jump.on || !['roam', 'show'].includes(camp.mode)) return 'Not now';
    return null;
  }

  /** Out of the shop and into theirs. Called behind a fade */
  function start(id) {
    if (phase !== 'off' || why() || !HULL[id] || camp.career.owns(id)) return false;
    const b = camp.body,
      stop = camp.stop;
    // (leaving the shop first, so that the road you came from is still known)
    camp.dropSkill(true); // what was earned in your own car is yours
    own = { ret: camp.ret, stop, nitro: b.nitro };
    const at = E.driveOut(stop);
    api.moving = true;
    camp.ret = null;
    camp.roam();
    car = id;
    phase = 'drive';
    camp.put(at.di, at.s, at.lat, 0, at.road);
    camp.clearTraffic(60);
    camp.dropSkill();
    camp.police.clear();
    camp.taxi.leave();
    camp.nightly.leave();
    camp.mail.leave();
    camp.slideboost.lose();
    camp.count = null;
    api.moving = false;
    E.useCar(id, AS_BUILT, {});
    const [length, width, off] = HULL[id];
    b.set(specOf(id, {}), width, length);
    b.off = off;
    b.place(at.s, at.lat, 0, 0);
    camp.sync(0);
    t = placed = 0;
    seen = { walls: 0, cars: 0, slid: 0, top: 0, fastest: CAR_STATS[id].top };
    E.rig.drag.x = 0;
    E.rig.drag.zoom = 1;
    E.rig.snap = true;
    E.P.sfx?.('go');
    draw();
    return true;
  }

  /** Your own car again. No show: the car goes somewhere else, or the campaign is left */
  function restore() {
    const b = camp.body;
    phase = 'off';
    camp.fit(true);
    b.nitro = own.nitro;
    camp.passed = {};
    camp.lastG = null;
    if (ui) ui.box.hidden = true;
  }
  /** Time, or brought back: behind a fade to the dealer's screen, on the car just driven */
  function finish() {
    if (phase !== 'drive') return false;
    phase = 'back';
    ui && (ui.box.hidden = true);
    const back = () => {
      if (phase !== 'back') return;
      const { ret, stop } = own,
        id = car,
        said = salesman(seen);
      camp.stop = stop;
      api.moving = true;
      restore();
      b0();
      E.driveBack(id, said, () => (camp.ret = ret));
      api.moving = false;
    };
    E.fade ? E.fade(back) : back();
    return true;
  }
  /** Standing still, along the road, so that nothing rolls on behind the dealer's screen */
  function b0() {
    const b = camp.body;
    b.place(b.s, b.lat, 0, cos(b.psi) < 0 ? PI : 0);
  }

  function crash(v, what) {
    const { rig, P, S } = E,
      b = camp.body;
    if (v > 1.2) {
      seen[what === 'wall' ? 'walls' : 'cars']++;
      rig.shake = max(rig.shake, min(0.5, v * 0.045));
      P.sfx?.(v > 3.5 ? 'hit' : 'scrape', max(0.25, min(1, v / 14)));
    } else if (b.speed > 8 && !(S.t - (camp.scr || 0) < 0.16)) {
      camp.scr = S.t;
      P.sfx?.('scrape', 0.35);
    }
  }

  function step(dt) {
    if (dt <= 0) return;
    camp.nights.step(dt);
    camp.seasons.step(dt);
    const S = E.S,
      b = camp.body,
      driving = phase === 'drive',
      inp = driving ? { ...camp.read(), nos: 0 } : { steer: 0, gas: 0, brake: b.u > 1 ? 0.4 : 0, hand: 0, nos: 0 };
    camp.drive(dt, inp, {
      curve: s => camp.path.curve(s),
      half: camp.half(),
      wet: max(S.rain * (1 - S.tun), camp.seasons.wet()),
      draft: 0,
      manual: camp.manual && driving,
    });
    if (b.hit) crash(b.hit.v, 'wall');
    camp.swap();
    camp.sync(dt);
    const lat = b.lat;
    camp.traffic(dt);
    camp.ramps.traffic(dt);
    camp.ramps.look();
    if (b.lat !== lat) camp.shoved();
    if (!driving) return;
    t += dt;
    seen.top = max(seen.top, b.speed * 3.6);
    if (abs(b.beta) > 0.27 && b.speed > 11 && b.u > 0) seen.slid += dt;
    draw();
    if (t >= LIMIT) finish();
  }

  const api = {
    moving: false, // it is this file that is putting the car somewhere
    get on() {
      return phase !== 'off';
    },
    get phase() {
      return phase;
    },
    get car() {
      return phase === 'off' ? null : car;
    },
    why,
    start,
    step,
    finish,
    crash,
    /** Enter. True when it has been dealt with */
    action() {
      if (phase === 'off') return false;
      if (t > WAIT) finish();
      return true;
    },
    abort() {
      if (phase === 'off') return;
      restore();
    },
    /** The HUD's state while it is on: what camp.hud() said, with what is yours taken out */
    dress(h) {
      if (phase === 'off' || !h) return h;
      return {
        ...h,
        near: null,
        prompt: null,
        nitro: null,
        goal: null,
        skill: null,
        ghost: null,
        wrongWay: false,
        map: h.map && { ...h.map, rivals: [], course: null },
      };
    },
    // for tests
    get seen() {
      return seen;
    },
    get left() {
      return max(0, LIMIT - t);
    },
  };
  return api;
}
