// Night taxi in free roam, campaign only: someone waves at the kerb, you stop, hear a line, and drive them there. One line at
// the top of the screen, a waving figure and, for one kind of passenger, a black car behind. Rules: taxi.js. Styles: taxi.css.
import * as history from './history.js';
import { THREE, Mesher, glowMaterial } from './kit.js';
import { ROAD, DOWN, town, route } from './net.js';
import { modelOf } from './finds.js';
import { figures } from './crowd.js';
import { taxiFace } from './taxi-faces.js';
import { STRANGERS, PARTING, ASIDES } from './taxi-lines.js';
import * as T from './taxi.js';

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
};
const yen = v => '¥' + v.toLocaleString('en-US');
const Name = s => s[0].toUpperCase() + s.slice(1);
const COATS = [0, 2, 3, 6, 8, 10, 11, 1];
const ROADS = Object.keys(ROAD);
const SEE = [70, 600], // how far ahead of you somebody may start waving, metres
  WAIT = { begin: 20, ride: 40, passed: 25 }, // seconds before the next one
  CAR = { speed: 12, turn: 40, near: 14, start: 30, lost: 220 }; // the black car (in town it dawdles): m/s, metres lost at a corner, and its gaps

/** E: what the campaign has from main.js; camp: the Campaign */
export function createTaxi(E, camp) {
  // its own numbers: nothing else in the game sees a different sequence because somebody is waiting
  let seed = (Date.now() % 2147483646) + 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    pick = a => a[(rnd() * a.length) | 0];
  let waiting = null, // {offer, side}: somebody at the kerb
    ride = null, // under way: taxi.js newRide, with offer and goal
    wait = WAIT.begin,
    ui = null,
    say = { text: '', who: '', face: null, left: 0 },
    figure = null,
    car = null, // the black car
    armed = 0; // a first Enter at a marker with someone in the back
  const seen = new Set(); // regulars met since the page was opened: once a night each
  const state = () => camp.career.state;
  const dirNow = () => (Math.cos(camp.body.psi) < 0 ? -1 : 1);
  // the loop's three roads are drawn by their districts; a street, a slip road and the garage carry their own line
  const pathOf = road => (ROAD[road].ring ? camp.paths[ROAD[road].di] : ROAD[road].path);
  const at = (road, p, r = 16) => camp.road === road && Math.abs(camp.body.s - p.s) < r;
  // a pick-up and an end of a ride are points a rewind cannot cross: no fare, story or passenger happens twice
  const cut = () => camp.rewind?.clear();
  const busy = () => E.busy() || camp.police.state === 'chase' || camp.police.state === 'warn';

  // ---------------------------------------------------------------- who
  function offer(o) {
    const from = T.PLACE[o.at],
      to = T.PLACE[o.to],
      via = o.via ? T.PLACE[o.via] : null,
      legs = (via ? [from, via, to] : [from, to]).map((p, i, a) => i && route({ road: a[i - 1].road, s: a[i - 1].s }, p)).slice(1);
    if (!from || !to || legs.some(r => !r)) return null;
    return {
      reg: null,
      n: 0,
      name: '',
      ...o,
      len: legs.reduce((a, r) => a + r.len, 0),
      turns: legs.reduce((a, r) => a + r.turns.length, 0),
    };
  }
  /** A regular's next ride */
  function regular(r) {
    const n = T.progress(state(), r.id)[0],
      q = r.rides[n];
    if (!q) return null;
    const [mood, from, to, hi, good, bad, via] = q;
    return offer({ reg: r.id, n, name: r.name, face: r.id, mood, at: from, to, via, hi, good, bad });
  }
  function stranger(from, mood = pick(T.MOOD_IDS)) {
    const trip = p => route({ road: from.road, s: from.s }, p)?.len ?? 1e9,
      far = T.PLACES.filter(
        p => p.id !== from.id && trip(p) > (mood === 'tail' || mood === 'lost' ? 800 : mood === 'thrill' ? 700 : 450) && trip(p) < 2200,
      );
    if (!far.length) return null;
    const to = pick(far),
      via =
        mood === 'sad' ? pick(T.PLACES.filter(p => p.id !== from.id && p.id !== to.id && p.road !== from.road && trip(p) < 1400)) : null,
      [good, bad] = PARTING[mood].map(pick);
    return offer({ mood, at: from.id, to: to.id, via: via?.id, hi: pick(STRANGERS[mood]), good, bad, face: 'p' + ((rnd() * 4) | 0) });
  }
  /** Somebody ahead on this road, or nobody */
  function choose() {
    const d = dirNow(),
      ahead = T.PLACES.filter(p => {
        const k = (p.s - camp.body.s) * d;
        return p.road === camp.road && k > SEE[0] && k < SEE[1];
      });
    if (!ahead.length) return null;
    const known = T.REGULARS.filter(r => !seen.has(r.id))
      .map(r => [r, r.rides[T.progress(state(), r.id)[0]]])
      .filter(([, q]) => q && ahead.some(p => p.id === q[1]));
    return known.length && rnd() < 0.6 ? regular(pick(known)[0]) : stranger(pick(ahead));
  }

  // ---------------------------------------------------------------- the figure at the kerb
  function build() {
    const group = new THREE.Group(),
      G = new THREE.BufferGeometry(),
      tall = 2.05,
      wide = (tall * 26) / 58 / 2,
      corners = [
        [-wide, 0],
        [wide, 0],
        [wide, tall],
        [-wide, tall],
      ];
    G.setAttribute('position', new THREE.Float32BufferAttribute(new Array(12).fill(0), 3));
    G.setAttribute(
      'who',
      new THREE.Float32BufferAttribute(
        corners.flatMap(([x, y]) => [x, y, 0, 0.3]),
        4,
      ),
    );
    G.setIndex([0, 1, 2, 0, 2, 3]);
    const theirs = Math.random;
    Math.random = rnd; // three.js names its things with it
    const body = new THREE.Mesh(G, figures({ value: 0.85 }, 0.35)),
      L = new Mesher();
    // a warm pool of light at their feet, to be seen by
    L.set('#ffd27a', 0.5, 0, 1);
    L.quad([-1.1, 0.03, 1.1], [1.1, 0.03, 1.1], [1.1, 0.03, -1.1], [-1.1, 0.03, -1.1]);
    const pool = L.mesh(glowMaterial({ own: true }));
    Math.random = theirs;
    body.frustumCulled = false;
    group.add(body, pool);
    group.visible = false;
    E.scene.add(group);
    return { group, body, G, pool };
  }
  function stand(w) {
    const f = (figure ||= build()),
      p = T.PLACE[w.offer.at],
      v = pathOf(p.road).pos(p.s, w.side * 8.6),
      P = f.G.attributes.position,
      W = f.G.attributes.who,
      // the bright coats of the crowd's figures, to be seen from far off
      look = COATS[(w.offer.reg ? T.REGULARS.findIndex(r => r.id === w.offer.reg) : 8 + +w.offer.face[1]) % COATS.length];
    for (let i = 0; i < 4; i++) {
      P.setXYZ(i, v.x, v.y + 0.16, v.z);
      W.setZ(i, look + 0.01);
    }
    P.needsUpdate = W.needsUpdate = true;
    f.pool.position.set(v.x, v.y + 0.16, v.z);
    f.pool.updateMatrixWorld();
    f.body.visible = f.group.visible = true;
  }
  function empty(why) {
    if (!waiting) return;
    waiting = null;
    if (figure) figure.group.visible = false;
    wait = WAIT[why] ?? 1;
  }
  function wave(o) {
    if (!o) return false;
    waiting = { offer: o, side: -dirNow(), told: false, gone: 0 };
    stand(waiting);
    return true;
  }

  // ---------------------------------------------------------------- the line at the top
  function line(text, secs = 6) {
    say.text = text;
    say.left = secs;
  }
  function draw(dt) {
    say.left -= dt;
    const o = ride?.offer || (waiting && camp.near?.kind === 'taxi' ? waiting.offer : null),
      talking = say.left > 0 && say.text,
      status = ride ? tell() : waiting && !o && waiting.near ? 'Someone is waving' : '';
    const show = (o || talking || status) && !busy() && !document.querySelector('#rumour:not([hidden]), #tip:not([hidden])');
    if (!ui) {
      if (!show) return;
      ui = { face: mk('span'), who: mk('b'), text: mk('p'), note: mk('small') };
      ui.el = mk('div', { id: 'taxi', hidden: true }, ui.face, mk('div', {}, ui.who, ui.text, ui.note));
      ui.el.setAttribute('role', 'status');
      E.stage.append(ui.el);
    }
    ui.el.hidden = !show;
    if (!show) return;
    const id = talking ? say.face : o?.face,
      who = talking ? say.who : o?.name,
      put = (el, t) => {
        if (el.textContent !== t) el.textContent = t;
        el.hidden = !t;
      };
    if (ui.id !== (talking ? id : null)) {
      ui.id = talking ? id : null;
      ui.face.replaceChildren(...(ui.id ? [taxiFace(ui.id)] : []));
    }
    ui.face.hidden = !ui.id;
    if (ui.el.classList.contains('talk') !== !!talking) ui.look = 0; // it changes size
    ui.el.classList.toggle('talk', !!talking);
    put(ui.who, talking ? who || '' : '');
    put(ui.text, talking ? say.text : '');
    put(ui.note, status);
    if ((ui.look = (ui.look || 0) - dt) <= 0) settle();
  }
  /** At the top, below whatever is there already: the guidance card, the money, the map */
  function settle() {
    ui.look = 0.25;
    const base = ui.el.offsetParent?.getBoundingClientRect();
    if (!base) return;
    const boxes = [...document.querySelectorAll('.gps-card, .hud-money, .hud-map, .hud-law, #dash, #more, #nightline:not([hidden])')]
        .filter(e => getComputedStyle(e).visibility !== 'hidden')
        .map(e => e.getBoundingClientRect())
        .filter(r => r.width && r.top < base.top + base.height / 3)
        .sort((a, b) => a.top - b.top),
      me = ui.el.getBoundingClientRect();
    let top = base.top + 8;
    for (const r of boxes)
      if (r.left < me.right && r.right > me.left && r.top < top + me.height + 4 && r.bottom > top - 4) top = r.bottom + 6;
    ui.el.style.top = Math.round(top - base.top) + 'px';
  }
  /** The small line under a ride: the mood, the place and how it is going */
  function tell() {
    const q = T.MOODS[ride.mood],
      to = Name(T.PLACE[ride.to].name),
      m = ride.m,
      left = Math.ceil(ride.target - ride.time);
    let how = q.ask;
    if (ride.mood === 'hurry') how = left >= 0 ? `${(left / 60) | 0}:${String(left % 60).padStart(2, '0')}` : 'Late';
    else if (ride.mood === 'thrill') {
      const goal = T.limitOf(ride, q.rules[0]);
      how = m.fun >= goal ? 'Thrilled' : `Thrill ${Math.floor((m.fun / goal) * 100)}%`;
    } else if (ride.mood === 'sleepy') {
      const k = m.rough / T.limitOf(ride, q.rules[1]);
      how = m.hits || k > 1 ? 'Wide awake' : k > 0.6 ? 'Stirring' : 'Dozing';
    } else if (ride.mood === 'tail') how = m.shaken ? 'Lost them' : `Black car ${Math.round(ride.gap / 10) * 10} m back`;
    else if (ride.mood === 'sad') how = m.via ? 'Gently, home' : 'Gently, by ' + T.PLACE[ride.via].name;
    if (at(T.PLACE[ride.to].road, T.PLACE[ride.to], 45)) how = 'Stop here';
    return `${q.jp}  ${ride.mood === 'lost' && !ride.goal ? 'Listen to them' : to} · ${how}`;
  }

  // ---------------------------------------------------------------- the ride
  function spoken(o, text, secs) {
    say.who = o.name;
    say.face = o.face;
    line(text, secs);
  }
  function goalTo(id) {
    const p = T.PLACE[id];
    return { road: p.road, s: p.s, name: Name(p.name) };
  }
  function board() {
    const o = waiting.offer,
      s = state(),
      id = s.current,
      comfort = T.comfortOf(modelOf(id), s.cars[id]?.parts, s.cars[id]?.setup);
    ride = T.newRide({ ...o, from: o.at, comfort });
    ride.offer = o;
    ride.goal = o.mood === 'lost' ? null : goalTo(o.via || o.to);
    ride.said = []; // turns called: the first nsaid of it
    ride.nsaid = 0;
    ride.close = 0; // the lost one has said where it was
    ride.next = 0;
    ride.asideIn = 0;
    if (o.reg) seen.add(o.reg);
    empty('ride');
    camp.near = null;
    spoken(o, o.hi, 7);
    if (o.mood === 'sleepy' && comfort !== 'plain') ((ride.asideIn = 7), (ride.aside = comfort === 'hard' ? ASIDES.grumble : ASIDES.soft));
    if (o.mood === 'tail') follow(true);
    if (o.mood === 'sad') E.P.duck?.(0.25); // the radio low; the volume you set is not touched
    camp.marks();
    cut();
  }
  /** The ride is over without a fare, or done */
  function over(why = 'ride') {
    E.P.duck?.(1);
    if (car) car.o.group.visible = false;
    const had = ride;
    ride = null;
    armed = 0;
    wait = WAIT[why];
    if (had && camp.mode === 'roam') camp.marks();
    if (had) cut();
  }
  function arrive() {
    const o = ride.offer,
      out = T.settle(camp.career, ride),
      // a regular's last ride ends their story by all five, not by this one
      happy = out.ending ?? out.good,
      st = camp.career.state,
      story = out.ending != null ? ride.reg : out.good ? ride.mood : null; // for the car's book
    camp.written();
    if (story) history.add(st.cars[st.current], st.current, 'x', { where: story });
    over();
    spoken(o, happy ? o.good : o.bad, 9);
    say.who = `${o.name ? o.name + '  ' : ''}+${yen(out.cash)}${out.tip ? ' with a tip' : ''}`;
    E.sfx?.('bank');
    camp.save();
    return out;
  }
  function leaveCar(text = ASIDES.out) {
    if (!ride) return;
    const o = ride.offer;
    over();
    spoken(o, text, 5);
  }

  // ---------------------------------------------------------------- the black car: it drives where you have just been
  function follow(first) {
    const b = camp.body,
      d = dirNow();
    if (first) {
      if (!car) {
        const o = E.black('margrave');
        car = { o };
      }
      car.trail = [];
      for (let k = CAR.start; k >= 0; k -= 3)
        car.trail.push({ d: -k, road: camp.road, s: b.s - d * k, lat: b.lat, psi: d > 0 ? 0 : Math.PI });
      car.d = 0;
      car.at = -CAR.start;
      car.road = camp.road;
      ride.gap = CAR.start;
    }
  }
  function chase(dt) {
    if (!car || ride.m.shaken) return;
    const b = camp.body,
      t = car.trail;
    car.d += b.speed * dt;
    // points from a stretch since rewound: dropped only now, so that going back destroys nothing
    while (t.length > 1 && t[t.length - 1].d > car.d) t.pop();
    if (car.d - t[t.length - 1].d >= 2) t.push({ d: car.d, road: camp.road, s: b.s, lat: b.lat, psi: b.psi });
    // (on to a slip road or into the parking garage is no corner: you have not turned off anywhere it cannot see)
    const corner = camp.road !== car.road && ![camp.road, car.road].some(r => ROAD[r].ramp || r === 'garage');
    car.road = camp.road;
    const v = car.at >= car.d - CAR.near ? 0 : CAR.speed;
    car.at = Math.max(t[0].d, Math.min(car.d - CAR.near, car.at + CAR.speed * dt - (corner ? CAR.turn : 0)));
    ride.gap = car.d - car.at;
    while (t.length > 2 && t[1].d < car.at - 400) t.shift(); // far enough back for any rewind
    if (ride.gap > CAR.lost) {
      ride.m.shaken = 1;
      car.o.group.visible = false;
      spoken(ride.offer, ASIDES.shaken, 4);
      return;
    }
    show(dt, v);
  }
  /** The black car where car.at says */
  function show(dt, v) {
    const t = car.trail,
      g = car.o.group;
    g.visible = false;
    if (ride.m.shaken) return;
    let i = t.length - 1;
    while (i > 0 && t[i - 1].d >= car.at) i--;
    const p = t[i],
      q = t[i - 1];
    if (!p) return;
    g.visible = ROAD[p.road].di === E.S.di;
    if (!g.visible) return;
    const k = q && q.road === p.road && Math.abs(p.s - q.s) < 8 ? Math.min(1, Math.max(0, (car.at - q.d) / (p.d - q.d || 1))) : 1,
      s = k < 1 ? q.s + (p.s - q.s) * k : p.s,
      lat = k < 1 ? q.lat + (p.lat - q.lat) * k : p.lat,
      path = pathOf(p.road),
      pos = path.pos(s, lat);
    g.position.set(pos.x, pos.y, pos.z);
    g.rotation.set(0, -(path.at(s).a + p.psi), 0);
    car.o.update?.({ dt, speed: v, brake: v ? 0 : 1, t: E.S.t, rain: E.S.rain });
  }

  // ---------------------------------------------------------------- rewind
  const MEASURES = ['clock', 'hits', 'fun', 'rough', 'fast', 'slide', 'way', 'via', 'shaken'];
  /** Where the GPS should lead, from what has happened so far */
  const aim = () => (ride.mood === 'lost' && !ride.close ? null : goalTo(ride.via && !ride.m.via ? ride.via : ride.to));
  /** For rewind.js: everything a ride measures. Never the pick-up or the fare, which it cannot go back over */
  function keep(r) {
    if (!r.value(ride ? 1 : 0) || !ride) return;
    r.pos(ride, 'time');
    r.pos(ride, 'driven');
    for (const k of ['load', 'lastHit', 'near', 'close', 'nsaid', 'next', 'asideIn']) r.num(ride, k);
    for (const k of MEASURES) r.num(ride.m, k);
    armed = r.value(armed);
    if (ride.mood === 'tail') {
      r.pos(ride, 'gap');
      r.pos(car, 'd');
      r.pos(car, 'at');
      r.pick(car, 'road', ROADS);
    }
    if (!r.back) return;
    const g = aim();
    if (g?.road !== ride.goal?.road || g?.s !== ride.goal?.s) {
      ride.goal = g;
      camp.marks();
    }
  }
  /** While time runs backwards nothing is stepped: only shown */
  function pose() {
    if (!ride) return;
    if (ride.mood === 'tail') show(0, 0);
    draw(0);
  }

  // ---------------------------------------------------------------- the lost one says the way
  function guide(dt) {
    if ((ride.next = (ride.next || 0) - dt) > 0) return;
    ride.next = 0.4;
    const to = T.PLACE[ride.to],
      r = route({ road: camp.road, s: camp.body.s, dir: dirNow(), lat: camp.body.lat }, to);
    if (!r) return;
    const once = (key, text) => {
      ride.said.length = ride.nsaid;
      if (ride.said.includes(key)) return;
      ride.nsaid = ride.said.push(key);
      spoken(ride.offer, text, 4);
    };
    if (r.len < 150) {
      if (!ride.close) {
        ride.close = 1;
        ride.goal = goalTo(ride.to);
        camp.marks();
        once('close', ASIDES.close);
      }
      return;
    }
    if (say.left > 0) return;
    const t = r.turns[0];
    if (r.back && camp.body.speed > 3) once('round' + camp.road, ASIDES.round);
    else if (t && t.at < 130 && ASIDES[t.kind]) once(t.road + t.s + t.kind, ASIDES[t.kind]);
  }

  function under(dt) {
    const b = camp.body;
    if (camp.police.state === 'off' || town(E.S.di) > DOWN || ride.time > 420) return leaveCar();
    T.measure(ride, dt, {
      v: b.speed,
      lat: (b.r * b.u) / 9.81,
      long: b.ax / 9.81,
      deg: b.speed > 6 && !b.rev ? Math.abs(Math.atan2(b.w, b.u)) * 57.3 : 0,
    });
    armed -= dt;
    if (ride.asideIn > 0 && (ride.asideIn -= dt) <= 0) spoken(ride.offer, ride.aside, 4);
    if (ride.mood === 'tail') chase(dt);
    if (ride.mood === 'lost') guide(dt);
    const via = ride.via && !ride.m.via ? T.PLACE[ride.via] : null;
    if (via && at(via.road, via, 30)) {
      ride.m.via = 1;
      ride.goal = goalTo(ride.to);
      spoken(ride.offer, ASIDES.via, 5);
      camp.marks();
    }
    const to = T.PLACE[ride.to];
    if (at(to.road, to) && b.speed < 1.5) arrive();
  }

  function idleStep(dt) {
    const b = camp.body;
    if (!waiting) {
      if ((wait -= dt) > 0 || camp.career.chapter() < T.FROM || !camp.idle) return;
      if (!wave(choose())) wait = 2;
      return;
    }
    const p = T.PLACE[waiting.offer.at],
      here = camp.road === p.road,
      ahead = here ? (p.s - b.s) * dirNow() : null;
    if (!camp.idle) return empty('passed');
    waiting.gone = !here || ahead < -120 || ahead > SEE[1] + 200 ? waiting.gone + dt : 0;
    if (waiting.gone > 4) return empty('passed');
    waiting.near = here && ahead > 0 && ahead < 220;
    figure.group.visible = ROAD[p.road].di === E.S.di;
  }

  return {
    get riding() {
      return !!ride;
    },
    /** Where the GPS leads: the place asked for, or null */
    get goal() {
      return ride?.goal || null;
    },
    get ride() {
      return ride;
    },
    get waiting() {
      return waiting?.offer || null;
    },
    /** The black car: how far you and it have come, and where it is drawn */
    get behind() {
      return car && ride?.mood === 'tail' ? { d: car.d, at: car.at, x: car.o.group.position.x, z: car.o.group.position.z } : null;
    },
    begin() {
      wait = WAIT.begin;
    },
    leave() {
      empty('begin');
      if (ride) over('begin');
      say.left = 0;
      if (ui) ui.el.hidden = true;
    },
    /** The car has been put somewhere else: nobody stays in it through that */
    moved() {
      empty('passed');
      if (ride) leaveCar();
    },
    step(dt) {
      if (camp.mode !== 'roam') {
        if (ride || waiting) this.leave();
        else if (ui) ui.el.hidden = true;
        return;
      }
      if (ride) under(dt);
      else idleStep(dt);
      draw(dt);
    },
    /** After the other places have been looked for: stopped beside somebody */
    look() {
      if (!waiting || ride) return;
      const p = T.PLACE[waiting.offer.at],
        b = camp.body;
      if (!at(p.road, p, 12) || b.speed > 3 || b.lat * waiting.side < 1) return;
      camp.near = { kind: 'taxi', id: 'taxi', name: 'Give a lift to ' + T.PLACE[waiting.offer.to].name, s: p.s, lat: b.lat };
      if (!waiting.told) {
        waiting.told = true;
        spoken(waiting.offer, waiting.offer.hi, 8);
      }
    },
    /** Enter, or a tap on the sign. True when it has been dealt with */
    action(p) {
      if (p.kind === 'taxi') {
        if (waiting && !ride) board();
        return true;
      }
      if (!ride) return false;
      if (armed > 0) return (leaveCar(), false);
      armed = 4;
      spoken(ride.offer, ASIDES.still, 4);
      return true;
    },
    /** A wall or a car, v: how hard */
    touch(v) {
      if (ride && T.knock(ride, v)) spoken(ride.offer, pick(ASIDES.bump), 2);
    },
    /** A move has gone into the skill chain */
    feat(name) {
      if (!ride || !name.startsWith('Near miss')) return;
      T.nearMiss(ride);
      if (ride.mood === 'thrill') spoken(ride.offer, pick(ASIDES.near), 2);
    },
    /** A light on the ground where they want to be (campaign.js marks) */
    marks() {
      if (!figure || waiting) return;
      const g = ride?.goal;
      figure.body.visible = false;
      figure.group.visible = !!g && ROAD[g.road].di === E.S.di;
      if (!figure.group.visible) return;
      const v = pathOf(g.road).pos(g.s, -dirNow() * 7);
      figure.pool.position.set(v.x, v.y + 0.18, v.z);
      figure.pool.updateMatrixWorld();
    },
    /** For the maps: whoever is waiting */
    mark() {
      if (!waiting || camp.mode !== 'roam') return null;
      const p = T.PLACE[waiting.offer.at];
      return { road: p.road, s: p.s, lat: waiting.side * 7, friend: true, name: 'Passenger' };
    },
    keep,
    pose,
    // for tests
    offer,
    regular,
    stranger,
    wave,
    board: () => waiting && board(),
    arrive: () => ride && arrive(),
    set wait(v) {
      wait = v;
    },
  };
}

// ---------------------------------------------------------------- Records
/** The taxi's part of Records, or nothing before the first passenger could have waved */
export function taxiRecords(career) {
  const t = career.state.taxi;
  if (!t && career.chapter() < T.FROM) return [];
  const head = mk('h3', { className: 'tx-head', textContent: 'Night taxi ' }, mk('small', { lang: 'ja', textContent: '深夜' }));
  if (!t) return [head, mk('p', { className: 'cm-note', textContent: 'Someone may wave at the kerb. Stop beside them.' })];
  const met = T.REGULARS.filter(r => t.reg[r.id]).map(r => {
    const [n] = t.reg[r.id],
      end = T.ending(career.state, r.id),
      next = r.rides[n];
    return mk(
      'li',
      { className: 'tx-one' },
      taxiFace(r.id),
      mk(
        'span',
        {},
        mk('strong', { textContent: `${r.name}  ${n} of ${r.rides.length}` }),
        mk('small', { textContent: r.who }),
        mk('small', {
          className: 'tx-say',
          textContent: next ? `Next, near ${T.PLACE[next[1]].name}.` : `“${r.rides[4][end ? 4 : 5]}”`,
        }),
      ),
    );
  });
  return [
    head,
    mk('p', { className: 'cm-note', textContent: `${t.n} rides, ${t.good} with a tip, ${yen(t.earned)} in fares` }),
    met.length ? mk('ul', { className: 'cm-list' }, ...met) : null,
  ].filter(Boolean);
}
