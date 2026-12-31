// Follow the sound in the world, campaign only: the car that goes about downtown, the shutter it goes home to, what is
// heard of it, the glow of Show sounds, the offer of it and the man at the end. Rules and words are in legend.js.
import { THREE, Atlas, nightMaterial, clamp } from './kit.js';
import { ROAD, DOWN } from './net.js';
import { stand } from './hills.js';
import { build as buildPlace, shutter as buildShutter } from './finds-world.js';
import { hear, glow } from './hearing.js';
import * as L from './legend.js';
import { EVENTS } from './career.js';
import { nameOf } from './keys.js';
import { bust, brows, eyes, mouth, suit } from './faces.js';
import { pay as byRules } from './rules.js';

const PHASES = ['off', 'out', 'lead', 'home', 'in'],
  SLOTS = 26, // crossings of a chase that rewind keeps
  still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
};
const jp = t => mk('small', { lang: 'ja', textContent: t });

/** Seventy-four: white hair cropped close, heavy brows, spectacles pushed up, an indigo work coat */
function portrait() {
  return bust({
    skin: 'warm',
    room: ['#0e0f18', '#1c2032', '#3a3040', '#7a5038', '#e0a058'],
    rim: '#ffc27a',
    cheek: 12.8,
    jaw: 7.6,
    chin: 47,
    hollow: 0.55,
    neck: 6,
    coat: suit(['#0c1026', '#182046', '#283468', '#48569a'], { open: 2 }),
    face(b, s, cx, e) {
      brows(b, cx, e - 5, '#e4e0dc', { gap: 3, w: 8, tilt: -1, thick: 2 });
      eyes(b, cx, e, { gap: 4, w: 5, narrow: 1, iris: '#1c1216' });
      for (const k of [-1, 1]) for (let i = 0; i < 3; i++) b.dot(cx + k * (11 + i), e + i - 1, s[2]);
      for (const y of [20, 22]) for (let x = -6; x < 7; x++) if ((x * 3 + y) % 7) b.dot(cx + x, y, s[2]);
      mouth(b, cx, 42, 5, '#5a2a24', { smile: 1 });
      for (let x = -9; x < 10; x++) if ((x * 5) % 3) b.dot(cx + x, 45, '#b8b2b0');
    },
    hair(u, y, w) {
      const H = ['#3a3844', '#6c6a74', '#a4a2aa', '#d4d2d6', '#f6f4f0'],
        crown = Math.hypot(u / 14, (y - 26) / 13.6);
      if (crown > 1 || y > 31) return null;
      const line = 15.5 + (u / 10) ** 2 * 2;
      if (y < line || (Math.abs(u) > w - 2 && y < 30)) return [H, clamp(0.6 - u * 0.02 + ((u * 7 + y * 3) % 5 === 0 ? -0.35 : 0.1), 0, 1)];
      return null;
    },
    over(b, s, cx, e) {
      // the spectacles, up on his forehead
      for (const k of [-1, 1]) {
        b.rect('#c8b060', cx + k * 6 - 4, e - 12, 9, 1);
        b.rect('#c8b060', cx + k * 6 - 4, e - 8, 9, 1);
        b.rect('#c8b060', cx + k * 6 - 4, e - 12, 1, 5);
        b.rect('#c8b060', cx + k * 6 + 4, e - 12, 1, 5);
        b.rect('#8ab8c8', cx + k * 6 - 3, e - 11, 7, 3);
      }
      b.rect('#c8b060', cx - 1, e - 11, 3, 1);
    },
  });
}

/** Its row on the Rumours page, once it has been heard: what it is for and how far you are. [] before that */
export function legendRow({ career, button, sound, gps, go, pop, legend }) {
  const l = career.state.legend;
  if (!l?.n && !l?.asked) return [];
  const e = EVENTS.find(x => x.id === 'tonari'),
    n = l.n || 0;
  return [
    mk(
      'article',
      { className: 'bf-rumour far' },
      mk(
        'div',
        {},
        mk('h3', {}, (l.won ? L.CAR.name : 'A legendary engine') + ' ', jp(L.CAR.jp)),
        mk('p', {
          textContent: l.won
            ? 'You beat it. Its engine and its colour are yours, in the garage.'
            : L.goal(byRules(e.reward.cash, career.payPct(e))),
        }),
        l.won
          ? null
          : mk('small', {
              textContent:
                n < L.NIGHTS ? `Followed home ${n} of ${L.NIGHTS} nights. It is only out downtown.` : 'It is waiting for you to race it.',
            }),
      ),
      l.won
        ? button('Open garage', () => go('garage'), { 'data-k': 'garage-tonari' })
        : n < L.NIGHTS
          ? button('Listen for it', () => (sound('ok'), pop(legend())), { 'data-k': 'go-tonari' })
          : button(
              'Set destination',
              () => {
                sound('ok');
                gps.setTarget({ road: e.road, s: e.s, name: e.name });
                pop('Destination: ' + e.name);
              },
              { 'data-k': 'go-tonari' },
            ),
    ),
  ];
}

/** E: what the campaign has from main.js; camp: the Campaign */
export function createLegend(E, camp) {
  const state = () => camp.career.state,
    S = L.newNight(),
    me = { x: 0, z: 0, h: 0, road: '', speed: 0 };
  let car = null, // the model, built once
    place = null,
    ui = null,
    h = null, // what is heard now
    wait = 0, // seconds downtown before it comes out
    met = null, // km at the last meeting of this session
    after = 0, // km before it comes out again after a night nobody came
    pulse = 0,
    hush = 0,
    ducked = 1,
    dodge = 0,
    shut = 0, // how far up the shutter is
    offer = 0, // seconds the question is still up
    following = false, // the player said yes: only then does the music step back and the car run
    told = 0, // until the line's words may change again
    card = 0, // the night whose card is up, 1 to 3
    lastPose = null,
    spoken = 0;

  // ---------------------------------------------------------------- what is built
  function model() {
    if (car) return car;
    car = E.buildCar(L.CAR.model, { detail: 'rival' });
    car.setLook(L.CAR.look);
    car.setParts(L.CAR.parts);
    E.setLayer(car.group, 1); // as the rivals are
    E.scene.add(car.group);
    car.group.visible = false;
    return car;
  }
  function world() {
    const w = E.worlds()[DOWN];
    if (!w) return null;
    if (!place) {
      const atlas = new Atlas(256),
        mat = nightMaterial({ map: atlas.tex }),
        { body, lamp } = buildPlace({ kind: 'garage', board: L.HOME.board, place: {} }, atlas, mat),
        door = buildShutter(mat),
        group = new THREE.Group();
      group.matrixAutoUpdate = false;
      group.matrix.copy(ROAD[L.HOME.road].path.faceRoad(L.HOME.s, -L.HOME.front, 0));
      group.matrixWorldNeedsUpdate = true;
      group.add(body, door, lamp);
      w.group.add(group);
      group.updateMatrixWorld(true);
      place = { group, door, lamp };
    }
    return w;
  }
  function dress(dt) {
    if (!place) return;
    const night = S.phase !== 'off',
      // how open the door stands: shut behind it on the first night, half on the second, wide on the third
      want =
        S.phase === 'in' || (S.phase === 'home' && S.t > 0.6)
          ? [0, 0.5, 1][S.n]
          : night
            ? 1
            : (state().legend?.n || 0) >= L.NIGHTS
              ? 0.5
              : 0;
    shut += clamp(want - shut, -0.45 * dt, 0.45 * dt);
    place.door.scale.y = 1 - 0.94 * shut;
    place.lamp.visible = night || (state().legend?.n || 0) >= L.NIGHTS;
  }

  /** Where the car is drawn: its place, stepped aside for traffic */
  function pose(dt = 0.016) {
    if (!car) return;
    const q = L.car(S);
    car.group.visible = !!q && !!place;
    lastPose = q;
    if (!q) return;
    const sn = Math.sin(q.h),
      cs = Math.cos(q.h);
    let aside = 0;
    if (q.v > 1)
      for (const t of E.traffic) {
        if (!t.on || !t.road || !ROAD[t.road] || ROAD[t.road].di !== DOWN) continue;
        const p = ROAD[t.road].path.pos(t.s, t.lat),
          dx = p.x - q.x,
          dz = p.z - q.z,
          ahead = dx * sn - dz * cs,
          side = dx * cs + dz * sn;
        if (ahead > -5 && ahead < 26 && Math.abs(side) < 2.1) aside = side > 0.2 ? -1.8 : 1.9;
      }
    dodge += clamp(aside - dodge, -5 * dt, 5 * dt);
    stand(car.group, q.x + cs * dodge, q.z + sn * dodge, q.h);
    car.group.updateMatrixWorld(true);
    car.update({
      dt,
      t: S.clock,
      speed: q.v,
      brake: S.phase === 'lead' && q.load < 0.2 && q.v > 1 ? 1 : 0,
      steer: 0,
      lights: S.phase !== 'in' || S.n === 2,
    });
  }

  // ---------------------------------------------------------------- the screen
  function screen() {
    if (ui) return ui;
    const light = mk('div', { id: 'hear', hidden: true }),
      yes = mk('button', { type: 'button' }),
      no = mk('button', { type: 'button', textContent: 'Not tonight' }),
      ask = mk(
        'div',
        { id: 'hearask', hidden: true },
        mk('b', {}, 'A legendary engine is out tonight ', jp(L.CAR.jp)),
        mk('p', { textContent: L.goal(prize()) }),
        mk('div', {}, yes, no),
      ),
      stop = mk('button', { type: 'button', textContent: 'Stop' }),
      night = mk('small'),
      words = mk('b'),
      bar = mk('i'),
      line = mk('div', { id: 'hearline', hidden: true }, night, words, mk('span', {}, bar), stop),
      box = mk('div', { id: 'onda', hidden: true });
    yes.onclick = () => (yes.blur(), take());
    no.onclick = () => (no.blur(), E.sfx('click'), drop());
    stop.onclick = () => (stop.blur(), E.sfx('click'), drop());
    E.stage.append(light, ask, line, box);
    return (ui = { light, ask, yes, line, night, words, bar, box });
  }
  const prize = () => byRules(camp.spotOf('tonari').reward.cash, camp.career.payPct(camp.spotOf('tonari')));
  /** Yes: from now on it can be followed */
  function take() {
    const l = (state().legend ||= {});
    l.asked = 1;
    if (!l.n) l.show = 1; // the glow helps the first time; Settings turns it off
    following = true;
    offer = told = 0;
    if (ui) ui.ask.hidden = true;
    camp.save();
    E.sfx('click');
  }
  /** No, not any more, or nobody came: it goes home and does not ask again for a while */
  function drop() {
    following = false;
    after = state().stats.km + L.IGNORED;
    quiet();
    if (!state().legend?.asked) (((state().legend ||= {}).asked = 1), camp.save()); // it has a row on the Rumours page from now on
  }
  /** The line while it is being followed: which night, where it is, and how far this one has got */
  function status(dt, show) {
    const on = show && following && !card && S.phase !== 'off' && S.phase !== 'in';
    if (!on) {
      if (ui) ui.line.hidden = true;
      told = 0;
      return;
    }
    const u = screen();
    u.line.hidden = false;
    if ((told -= dt) > 0) return;
    told = 0.6;
    const n = `Follow the sound, night ${S.n + 1} of ${L.NIGHTS}`,
      w = L.hint(S, h);
    if (u.night.textContent !== n) u.night.textContent = n;
    if (u.words.textContent !== w) u.words.textContent = w;
    u.bar.style.width = (S.phase === 'home' ? 100 : S.phase === 'lead' ? Math.min(95, (100 * S.held) / L.NEED[S.n]) : 0).toFixed(0) + '%';
  }
  function closeCard() {
    if (!card) return false;
    const n = card;
    card = 0;
    ui.box.hidden = true;
    E.sfx('click');
    if (n === L.NIGHTS) E.pop('New event: Follow the sound', 'cash');
    return true;
  }
  function openCard(n) {
    const sc = L.SCENES[n - 1],
      u = screen(),
      btn = mk('button', { type: 'button', textContent: 'Go on' });
    card = n;
    spoken = 0;
    btn.onclick = e => {
      e.stopPropagation();
      btn.blur();
      closeCard();
    };
    let face = null;
    if (sc.face) {
      face = portrait();
      face.className = 'onda-face';
    }
    u.box.replaceChildren(
      mk('h3', {}, sc.title + ' ', jp(sc.jp)),
      mk(
        'div',
        { className: 'onda-row' },
        face,
        mk(
          'div',
          {},
          sc.face ? mk('cite', { textContent: L.KEEPER.name }) : null,
          ...sc.lines.map((t, i) => mk('p', { textContent: t, style: `animation-delay:${still() ? 0 : i * 1.6}s` })),
        ),
      ),
      mk('p', {
        className: 'onda-goal',
        textContent:
          n < L.NIGHTS
            ? `Followed home ${n} of ${L.NIGHTS} nights. After the last you can race it for its engine, its colour and ¥${prize().toLocaleString('en-US')}.`
            : `The race is on your map: Follow the sound. Win its engine, its colour and ¥${prize().toLocaleString('en-US')}.`,
      }),
      btn,
    );
    u.box.hidden = false;
  }
  function light(dt, show) {
    const u = ui;
    if (!u) return;
    const on = show && !!state().legend?.show && !!h && h.heard > 0.02;
    u.light.hidden = !on;
    if (!on) return;
    const g = glow({ ...h, level: h.heard }),
      calm = still();
    pulse += dt;
    // it breathes with the engine, unless less motion is asked for
    const breathe = calm || !h.car ? 1 : 1 + 0.12 * (h.car.load || 0) + 0.04 * Math.sin((h.car.rpm / 9000) * pulse * 9);
    // half of it past the edge, rings and all; bigger as well as brighter the nearer it is
    u.light.style.left = (g.x * 100).toFixed(1) + '%';
    u.light.style.top = (g.y * 100).toFixed(1) + '%';
    u.light.style.width = u.light.style.height = (30 + 44 * g.a).toFixed(1) + 'vmin';
    u.light.style.opacity = Math.min(1, (0.45 + 0.55 * g.a) * breathe).toFixed(2);
    u.light.classList.toggle('calm', calm);
  }

  // ---------------------------------------------------------------- the night
  /** May it be heard and followed: downtown, in free roam, with nothing else on */
  const clear = () =>
    camp.mode === 'roam' &&
    E.S.di === DOWN &&
    !camp.ramps.on &&
    !camp.ev &&
    !camp.job &&
    !camp.battle.on &&
    camp.police.state === 'calm' &&
    !camp.taxi?.riding &&
    !camp.finds.busy &&
    !camp.door.busy &&
    !camp.meet.on &&
    !camp.workshop.on &&
    !camp.depot.on &&
    !camp.jump.on; // somebody else's car is not yours to follow it in
  function listen() {
    const b = camp.body,
      path = camp.path,
      p = path.pos(b.s, b.lat);
    me.x = p.x;
    me.z = p.z;
    me.h = path.at(b.s).a + b.psi;
    me.road = camp.road;
    me.speed = b.speed;
    me.follow = following;
    return me;
  }
  function quiet() {
    h = null;
    S.phase = 'off';
    wait = offer = 0;
    if (ui) ui.ask.hidden = ui.line.hidden = true;
    pose();
  }
  /** The meeting is kept the moment you arrive: nothing that happens next can lose it */
  function meet() {
    const l = (state().legend ||= {});
    l.n = Math.min(L.NIGHTS, (l.n || 0) + 1);
    l.at = Math.floor(state().stats.km);
    met = state().stats.km;
    following = false;
    camp.rewind.clear();
    camp.save();
    openCard(l.n);
    E.sfx('unlock');
    if (l.n === L.NIGHTS) camp.marks();
  }

  return {
    S,
    get heard() {
      return h;
    },
    get model() {
      return car;
    },
    get card() {
      return card;
    },
    /** A night in progress that keeps the player: nothing else starts meanwhile */
    get busy() {
      return (S.phase === 'lead' || S.phase === 'home') && camp.mode === 'roam';
    },
    step(dt) {
      if (camp.mode === 'off' || dt <= 0) return;
      const free = clear();
      if (card && (!free || (camp.body.speed > 6 && camp.inp.gas > 0))) closeCard(); // you drove off (a knock from traffic is not that)
      // during the race it is the car beside you
      if (camp.ev?.legend) {
        const r = camp.rivals[0];
        h = null;
        if (r?.city && camp.mode !== 'done') {
          h = hear(listen(), { x: r.city.x, z: r.city.z });
          h.heard = h.level;
          h.car = { rpm: Math.max(1300, r.rpm || 0), load: r.brake ? 0.1 : camp.mode === 'run' ? 1 : 0.2 };
        }
        S.phase = 'off';
        if (car) car.group.visible = false;
        light(dt, camp.mode === 'run' || camp.mode === 'grid');
        status(dt, false);
        return;
      }
      if (!free) {
        // an event, a chase, a fare or the road out of town: it goes home for now, and nothing is lost but the night
        if (S.phase !== 'off') {
          if (following && E.S.di !== DOWN) {
            E.pop('You left it behind. It will be out another night', 'warn');
            drop();
          } else quiet();
        }
        h = null;
        wait = 0;
      } else if (S.phase === 'off') {
        h = null;
        const km = state().stats.km,
          won = Object.keys(state().done).length;
        if (L.due(state(), won, met) && km >= after) {
          if ((wait += dt) > L.WAIT && world()) {
            model();
            world();
            L.goOut(S, state().legend?.n || 0, listen());
            wait = 0;
            offer = following ? 0 : L.OFFER;
          }
        }
      } else {
        const [heard, what] = L.step(S, dt, listen());
        h = heard;
        if (what === 'arrived') meet();
        if (what === 'gone') {
          if (following) E.pop('It has gone home for tonight', 'warn');
          drop();
        }
        if (what === 'lost') E.pop('It got away. Listen for it again', 'warn');
        if (what === 'fled') E.sfx?.('shift');
      }
      // after the last word it stays behind its door until you have gone
      if (S.phase === 'in') {
        const far = Math.hypot(me.x - L.HOME.x, me.z - L.HOME.z);
        listen();
        h = null;
        if (far > 70 && !card) S.phase = 'off';
      }
      pose(dt);
      dress(dt);
      // the question, each night it is heard: nothing changes for a player who drives on
      const l = state().legend;
      if (offer > 0 && h) {
        const u = screen(),
          open = !card && !E.stage.querySelector('#rumour:not([hidden])'), // one card at a time at the top
          key = matchMedia('(hover: none)').matches || camp.near ? '' : ` (${nameOf('go')})`; // the key belongs to a sign you stand at
        if (u.yes.textContent !== 'Follow it' + key) u.yes.textContent = 'Follow it' + key;
        u.ask.hidden = !open;
        if (open && (offer -= dt) <= 0) drop();
      }
      if (h && l?.show) screen();
      status(dt, free);
      light(dt, free && following);
    },
    /** Every frame, from main.js: the sound of it, and everything else making room. live: no menu, no photo */
    sound(live) {
      // a jump into traffic takes the step away from us: stop here rather than hold the last note
      if (camp.jump.on && (S.phase !== 'off' || h)) {
        quiet();
        if (ui) ui.light.hidden = true;
      }
      const P = E.P,
        on = live && !!h && h.heard > 0 && !!h.car;
      const k = on && (following || camp.ev?.legend) ? clamp((h.heard - 0.04) * 7, 0, 1) : 0; // only for somebody who is listening
      hush += (k - hush) * 0.05;
      if (hush < 0.01) hush = 0;
      P.legend?.({
        on,
        level: on ? h.heard : 0,
        rpm: on ? h.car.rpm : 0,
        load: on ? h.car.load : 0,
        pan: on ? h.pan : 0,
        walls: on ? h.walls : 0,
        behind: on && Math.abs(h.angle) > Math.PI * 0.6,
        tunnel: E.S.tun,
        hush,
      });
      // the music steps back, and comes back exactly; a passenger's own wish for quiet is not touched
      const duck = camp.taxi?.riding ? ducked : 1 - 0.8 * Math.round(hush * 20) * 0.05;
      if (duck !== ducked) P.duck?.((ducked = duck));
      if (!live) {
        if (ui) ui.light.hidden = true;
      }
    },
    /** How far the player's own engine stands back: hardly at all flat out, most of the way when you lift */
    room: load => hush * (0.3 + 0.45 * (1 - clamp(load, 0, 1))),
    action() {
      if (closeCard()) return true;
      if (!ui || ui.ask.hidden || camp.near) return false;
      take();
      return true;
    },
    closeCard,
    get following() {
      return following;
    },
    /** From the Rumours page: out again as soon as you are downtown. Returns what to tell the player */
    call() {
      const km = state().stats.km;
      following = true;
      after = 0;
      if (S.phase !== 'off') return (take(), 'It is out now. Listen for it');
      if (met !== null && km >= met && km - met < L.AGAIN)
        return `It is resting. Drive ${Math.ceil(L.AGAIN - (km - met))} km more, then listen downtown`;
      return 'It is out tonight. Drive downtown and listen';
    },
    /** The campaign starts: the car is built now, behind the change of screen, not while driving */
    begin() {
      if ((state().legend?.n || 0) < L.NIGHTS) model();
    },
    leave() {
      card = 0;
      following = false;
      quiet();
      if (ui) ui.light.hidden = ui.box.hidden = true;
      hush = 0;
      E.P.legend?.({ on: false });
      if (ducked !== 1) E.P.duck?.((ducked = 1));
      met = null;
      after = 0;
    },
    /** The player was put somewhere else */
    moved() {
      if (S.phase !== 'off') quiet();
      if (card) closeCard();
    },
    /** The car's engine for one of yours that has been given his */
    seat(id, spec) {
      if (L.sings(state(), id)) spec.voice = L.VOICE;
      return spec;
    },
    /** For rewind: where it is, how long it has been heard, and the way it was going */
    keep(r) {
      r.pick(S, 'phase', PHASES);
      r.num(S, 't');
      r.num(S, 'clock');
      r.pos(S, 'd');
      r.num(S, 'v');
      r.num(S, 'held');
      r.num(S, 'lost');
      r.num(S, 'via');
      r.num(S, 'n');
      r.num(S, 'home');
      const n = r.value(S.phase === 'lead' || S.phase === 'home' ? S.nodes.length : 0);
      const was = S.nodes;
      let changed = false;
      const nodes = [];
      for (let i = 0; i < SLOTS; i++) {
        const v = r.value(i < (was?.length || 0) ? was[i][0] * 4 + was[i][1] : NaN);
        if (r.back && i < n) {
          nodes.push([Math.floor(v / 4), v % 4]);
          if (!was || was[i]?.[0] !== nodes[i][0] || was[i]?.[1] !== nodes[i][1]) changed = true;
        }
      }
      if (r.back && n && (changed || was.length !== n || !!S.l !== true)) {
        S.nodes = nodes;
        L.rebuild(S, n, !!S.home);
      }
    },
    pose: () => pose(0),
  };
}
