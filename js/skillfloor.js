// The skill floor in the game (`camp.school.floor`): in and out of Warehouse 88, the club's car, the cars that come out to practise on, what
// counts, the card that says what to do, and its screen. The moves and the hall: js/warehouse.js. The picture: js/districts/warehouse.js.
// It is the driving school's second room: while it is on `camp.school.on` is true, so nothing of your own car or career moves (js/school-ui.js).
import { THREE, clamp, lean } from './kit.js';
import { carValue, specOf } from './career.js';
import { HULL, box, hull } from './crash.js';
import { Moves, bitOf, kindsOf, multOf } from './chains.js';
import { DriftLog } from './drift.js';
import { word } from './lessons.js';
import { nameOf } from './keys.js';
import { pack } from './livery.js';
import { ROAD } from './net.js';
import {
  HALL,
  JP,
  LEN,
  MOVES,
  NAME,
  OUTSIDE,
  CLUB,
  EACH,
  FAMILIES,
  FAMILY,
  carDue,
  collect,
  known,
  STARTS,
  CARS,
  Lesson,
  ahead,
  count,
  learn,
  learned,
  moveOf,
  nextMove,
  path,
  ramps,
  sideOf,
  straight,
  wrap,
} from './warehouse.js';

const { abs, max, min, sign, atan2, PI } = Math,
  sgn = x => (x < 0 ? -1 : 1),
  TOUCH = () => matchMedia('(hover: none)').matches,
  // the club's car: an easy slider with enough under the bonnet, pearl over black with a pink line and the number of the house
  { car: CAR, parts: PARTS, look: LOOK } = CLUB,
  DESIGN = pack(CLUB.design),
  RECORDS = ['Hands Up, Shibaura', 'Acid Ramen', 'Sunrise on Pier Nine'],
  EVERY = 4, // moves to a record
  ROLL = 15, // m/s at which a move begins
  PLAIN = ['Saloon', 'Coupe', 'Taxi', 'Kei van'],
  CLOSE = 1.15, // metres, as in campaign.js
  KEEP = 3, // seconds a chain lives without a new move
  CHEERS = ['Nice. That is the one.', 'They saw that.', 'Clean. Next one.', 'The floor likes you.', 'Just like that.'];

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids);
  return e;
};

export function createFloor(E, camp) {
  const S = E.S;
  let own = null, // your car as you left it, and where; also says whether this is on
    lesson = null,
    moves = null,
    log = null,
    cars = [], // who is out: slots of the city's traffic, lent for the night
    due = false, // the next lot waits for you to come round
    won = 0, // seconds the card still says so
    acts = {}, // seconds each long move has gone on
    said = 0,
    record = -1,
    free = false; // every move was learned in here: no lesson, only the floor
  const state = () => camp.career.state;

  // ---------------------------------------------------------------- the card
  let card = null,
    u = {};
  function build() {
    const off = (label, f) =>
      mk('button', {
        type: 'button',
        textContent: label,
        onclick: e => {
          e.currentTarget.blur(); // the keys go back to the car
          f();
        },
      });
    card = mk(
      'div',
      { id: 'skillcard', hidden: true },
      mk('div', { className: 'top' }, (u.title = mk('b')), (u.count = mk('small'))),
      (u.keys = mk('div', { className: 'keys' })),
      (u.text = mk('p')),
      mk('div', { className: 'gauge' }, (u.fill = mk('i'))),
      mk(
        'div',
        { className: 'row' },
        off('Again', () => api.again()),
        (u.skip = off('Skip', () => skip())),
        off('All moves', () => E.screen('skillfloor')),
      ),
    );
    card.setAttribute('role', 'status');
    E.stage.append(card);
    addEventListener('keys-changed', () => own && draw());
  }
  const put = (e, v) => e.textContent !== v && (e.textContent = v);
  function draw() {
    if (!card) build();
    const m = lesson?.move;
    card.classList.toggle('good', won > 0);
    u.skip.hidden = !m;
    if (!m) {
      put(u.title, 'The floor is yours');
      put(u.count, `${count(state())} of ${MOVES.length}`);
      u.keys.replaceChildren();
      put(u.text, 'You know every move. Play as long as you like, or pick one from the list.');
      u.fill.style.width = '100%';
      return;
    }
    put(u.title, m.name);
    u.count.replaceChildren(mk('span', { lang: 'ja', textContent: m.jp }), ` ${MOVES.indexOf(m) + 1} of ${MOVES.length}`);
    u.keys.replaceChildren(...m.keys.map(k => mk('kbd', { textContent: word(k) })));
    put(u.text, m.how);
  }
  let spent = 0, // seconds at a move that needs no lap
    laps = 0; // times this move's cars have gone by, or bends, without it: then the tip
  function tick() {
    if (!card) build();
    if (card.hidden) card.hidden = false; // menus, photos and the bare picture hide it in lessons.css
    if (!lesson || won > 0) return;
    const w = Math.round(max(lesson.part, min(0.97, moves.tricks.part(lesson.move.win[0]))) * 100) + '%'; // how far round you are
    if (u.fill.style.width !== w) u.fill.style.width = w;
    put(u.text, laps >= 2 && laps % 2 === 0 ? lesson.move.tip : lesson.move.how);
  }

  // ---------------------------------------------------------------- the cars
  const drop = t => {
    camp.drop(t);
    t.hall = null;
  };
  function clear() {
    for (const t of cars) drop(t);
    cars = [];
  }
  /** The cars of this move, on the straight that begins at `at` */
  function cast(at) {
    const list = CARS[lesson?.move.cars || (free ? 'mix' : '')];
    clear();
    if (!list) return;
    const pool = E.traffic.filter(t => !t.on && !t.taken && !t.siren && PLAIN.includes(t.ty.name));
    for (const q of list) {
      const t = pool.splice(
        pool.findIndex(x => x.ty.name !== 'Kei van' || q.v < 10),
        1,
      )[0];
      if (!t) break;
      Object.assign(t, {
        on: true,
        s: wrap(at + q.at),
        lat: q.lat,
        lane: q.lat,
        v: 0,
        vl: 0,
        dir: q.dir,
        brake: 0,
        yaw: 0,
        spin: 0,
        stun: 0,
        side: 0,
        mad: 0,
        mass: t.ty.mass || (t.len < 3.6 ? 850 : 1350),
        ...hull(t),
      });
      t.hall = { ...q, awake: false };
      t.o.group.visible = true;
      cars.push(t);
      pose(t, 0);
    }
  }
  function pose(t, dt) {
    const g = t.o.group,
      p = path.at(wrap(t.s)),
      turn = (t.dir < 0 ? PI : 0) - t.yaw;
    g.position.set(p.x + Math.cos(p.a) * t.lat, p.y, p.z + Math.sin(p.a) * t.lat);
    g.rotation.set(0, -p.a + turn, 0);
    lean(g, path, wrap(t.s), t.lat, -turn);
    t.o.update({ dt, speed: abs(t.v), brake: t.brake, t: S.t, rain: 0, indicator: t.stun > 0 && abs(t.v) < 1.5 ? 2 : 0 });
  }
  /** Each of them one step on, what it does to you, and whether you went by */
  function traffic(dt) {
    const b = camp.body,
      vs = b.along();
    camp.draft = 0;
    for (const t of cars) {
      const q = t.hall,
        far = ahead(b.s, t.s); // metres in front of you
      if (!q.awake && (q.lead || (far > 0 && far < q.wake && vs > 4))) ((q.awake = true), !q.lead && (t.v = q.v * q.dir));
      let want = 0;
      if (q.awake) {
        want = q.v;
        if (q.lead) {
          // in front of you round the bend, and off down the straight when you are near it
          const on = -ahead(t.s, straight(t.s, 360).at),
            run = on > 0 && on < 300;
          want = run ? min(q.v, max(12, vs + 9 - far * 0.18)) : min(18, max(10, vs + (24 - far) * 0.4));
        }
      }
      if (t.stun > 0) {
        t.stun -= dt;
        want = 0;
        t.yaw += t.spin * dt;
        t.spin *= Math.exp(-dt * 2.4);
      } else t.yaw *= Math.exp(-dt * 2);
      const sp = t.v * t.dir;
      t.brake = want < sp - 0.8 || want < 0.3 ? 1 : 0;
      t.v += clamp(want - sp, -8 * dt, 5 * dt) * t.dir;
      t.vl += ((t.stun > 0 ? 0 : clamp((t.lane - t.lat) * 1.6, -2, 2)) - t.vl) * (1 - Math.exp(-dt * 5));
      t.lat = clamp(t.lat + t.vl * dt, -6.7, 6.7);
      t.s = wrap(t.s + t.v * dt);
      // the same meeting as in the city, in your own metres: the oval has a seam
      const at = b.s + ahead(b.s, t.s);
      Object.assign(box, { s: at, lat: t.lat, v: t.v, vl: t.vl, r: 0, len: t.body, wid: t.wid, off: t.off * t.dir, mass: t.mass });
      box.psi = t.yaw + atan2(t.vl, max(6, abs(t.v))) * t.dir;
      const hit = camp.bump(box, dt);
      t.s = wrap(box.s);
      t.lat = clamp(box.lat, -6.7, 6.7);
      t.v = box.v;
      t.vl = box.vl;
      if (hit > 2.5) {
        t.stun = 2.5;
        t.spin = box.r;
        t.side = 9;
      }
      const rel = ahead(b.s, t.s),
        gap = abs(t.lat - b.lat) - (t.wid + b.width) / 2,
        face = Math.cos(b.psi) < 0 ? -1 : 1;
      if (t.side && t.side !== 9 && sgn(rel) !== t.side && abs(rel) < 20 && hit === 0) {
        const dv = abs(vs - t.v),
          head = t.dir * vs < 0,
          near = gap < CLOSE && dv > 12 && b.speed > 14;
        E.P.whoosh?.(clamp((t.lat - b.lat) * 0.3, -0.9, 0.9), clamp(dv / 55, 0.3, 1));
        if (near)
          feat(head ? 'Near miss, head-on' : 'Near miss', Math.round((head ? 300 : 160) * clamp(dv / 30, 0.6, 2.2)), true, 0, 'near');
        moves.pass(sgn(t.lat - b.lat) * face, gap, head, near);
      }
      if (t.side !== 9 || abs(rel) > 20) t.side = sgn(rel);
      const ahead_ = rel * sgn(vs) - (t.len + b.length) / 2;
      if (t.dir * vs > 0 && ahead_ > 0 && ahead_ < 28 && abs(t.lat - b.lat) < 1.5 && abs(vs) > 22)
        camp.draft = max(camp.draft, 1 - ahead_ / 28);
      pose(t, dt);
    }
    // all behind you: the next lot stands on the next straight before you come round
    const on = straight(b.s, 20);
    if (cars.length && cars.every(t => ahead(b.s, t.s) < -14)) (clear(), (due = true), laps++);
    if (due && won <= 0 && on.in > -125) {
      cast(on.at);
      due = false;
    }
  }

  // ---------------------------------------------------------------- what counts
  /** As Campaign.feat, without pay: the chain on the HUD is for practice */
  function feat(name, pts, once, dt = 0, snd) {
    const k = (camp.skill ||= { points: 0, mult: 1, names: [], left: 1, n: 0, seen: 0 });
    k.seen |= bitOf(name);
    if (once) {
      k.n++;
      k.last = `${name}  +${Math.round(pts)}`;
      E.P.sfx?.(snd || 'skill', clamp(k.mult / 6, 0.2, 1));
      world()?.cheer(name.startsWith('Near') ? 0.45 : 0.8);
    }
    k.mult = multOf(k.n, kindsOf(k.seen));
    k.points += pts;
    k.left = 1;
    if (k.names[k.names.length - 1] !== name) {
      k.names.push(name);
      if (k.names.length > 4) k.names.shift();
    }
    if (won > 0) return;
    lesson?.tell(name, once, dt);
  }
  function lose() {
    const k = camp.skill;
    if (!k) return;
    camp.skill = null;
    if (k.points > 150) end('lost', k);
  }
  const end = (how, k) =>
    (camp.chained = { id: (camp.chained?.id || 0) + 1, how, total: Math.round(k.points * k.mult), cash: 0, free: true });
  function counts(dt, inp, env) {
    const b = camp.body,
      v = b.speed,
      deg = b.u > 0 ? abs(b.beta) * 57.3 : 0,
      act = (name, rate, on) => {
        const t = (acts[name] = on ? (acts[name] || 0) + dt : 0);
        if (t > 0.35) feat(name, rate * dt, false, t - dt > 0.35 ? dt : 0.35);
      };
    act('Drift', clamp(deg, 0, 48) * v * 0.108, deg > 11 && v > 11);
    act('Wrong side', 55, b.lat * Math.cos(b.psi) > 1.2 && v > 24);
    act('Slipstream', 60, camp.draft > 0.25);
    log.step(dt, b, inp, env, S);
    for (const f of log.take()) feat(f.name, f.pts, true);
    moves.step(dt, {
      v,
      deg,
      room: camp.half() - abs(b.lat) - b.reach(0, sgn(b.lat)),
      draft: camp.draft,
      road: sideOf(b.s),
      grid: true, // the line across each bend stands for a street corner
      train: null,
      car: b,
      gas: inp.gas,
      hand: inp.hand,
    });
    const k = camp.skill;
    if (k && (k.left -= dt / KEEP) <= 0) {
      camp.skill = null;
      if (k.points * k.mult >= 100) (end('bank', k), E.P.sfx?.('bank'));
    } else if (k) lesson?.chain(k.seen);
    if (lesson && !won && lesson.done) pass();
  }
  const world = () => E.worlds()[HALL];
  const yen = n => '¥' + n.toLocaleString('en');
  /** Says what was paid: each family that is complete, and the moves together */
  function paid({ moves, families, cash }, name) {
    if (!cash) return;
    for (const f of families) E.pop(`${f.name} complete  +${yen(FAMILY)}`, 'cash');
    if (moves) E.pop(`${name || `${moves} moves you knew already`}  +${yen(moves * EACH)}`, 'cash');
  }
  function pass() {
    const { name, id } = lesson.move,
      r = learn(state(), id);
    won = 2.2;
    E.P.sfx?.(r.families.length ? 'unlock' : 'win');
    world()?.cheer(r.families.length ? 1.6 : 1.2);
    draw();
    put(u.text, CHEERS[said++ % CHEERS.length]);
    u.fill.style.width = '100%';
    if (r.cash) paid(r, name);
    else E.pop(`${name}: still got it`, 'skill');
    if (r.all) {
      // every one of them: the keys, or the choice on the list for somebody who has that model
      const got = !state().cars[CAR] && camp.career.floorCar().ok;
      E.pop(got ? "The club's Kagero is in your garage" : "The club's Kagero is yours. Open All moves to collect it", 'good');
      E.pop('New colour for House mode: Hands up', 'good');
    }
    if (r.first || r.cash) camp.save();
  }
  function skip() {
    if (!own || !lesson) return;
    const i = MOVES.indexOf(lesson.move);
    teach(MOVES[(i + 1) % MOVES.length].id);
  }
  /** On to a move, or to the open floor (null). The car drives on */
  function teach(id) {
    lesson = id ? new Lesson(id) : null;
    free = !lesson;
    won = laps = spent = 0;
    acts = {};
    log = new DriftLog(); // its own pauses between two of a kind start anew
    clear();
    due = !!(lesson ? lesson.move.cars : true);
    const on = id === 'air',
      w = world();
    camp.crest.rest();
    ramps(on);
    if (w) w.ramp.visible = on;
    // a car that stands where a ramp comes out is put before it
    if (on && path.y(camp.body.s) > 0) restart();
    // after a spin the car may stand the wrong way round: every other move needs it along the road
    else if (own && Math.cos(camp.body.psi) < 0.3 && !lesson?.move.flat) restart();
    const n = Math.floor((lesson ? MOVES.indexOf(lesson.move) : MOVES.length - 1) / EVERY) % RECORDS.length;
    if (n !== record) E.floorTune?.(RECORDS[(record = n)]);
    draw();
  }

  // ---------------------------------------------------------------- in and out
  /** The car rolling towards what this move needs: a bend, or the cars on a straight */
  function restart() {
    const b = camp.body,
      bend = !lesson?.move.cars && !lesson?.move.flat,
      // the one that comes next, so that going again does not change sides of the hall for nothing
      at = STARTS.map(s => wrap(s - (bend ? 190 : 50))).sort((p, q) => abs(ahead(b.s, p)) - abs(ahead(b.s, q)))[0];
    b.nitro = 0;
    b.place(at, -3.4, ROLL, 0);
    b.gear = 2;
    camp.gutter.reset();
    camp.crest.rest();
    camp.skill = null;
    moves.reset();
    acts = {};
    clear();
    due = !!(lesson ? lesson.move.cars : free);
    S.rain = 0;
    E.rain(false);
    camp.sync(0);
    E.rig.snap = true;
    E.rig.shake = 0;
    E.fx.reset();
  }
  function seat() {
    const [length, width, off] = HULL[CAR],
      b = camp.body;
    E.useCar(CAR, LOOK, { design: DESIGN });
    b.set(specOf(CAR, PARTS), width, length);
    b.off = off;
  }
  function enter(id) {
    const b = camp.body;
    if (!own) {
      // what was earned in your own car is yours; then nothing of yours moves until you are back in it
      camp.dropSkill(true);
      camp.slideboost.lose();
      camp.clearRivals();
      camp.police.clear();
      camp.taxi.leave();
      camp.nightly.leave();
      camp.mail.leave();
      camp.rewind.clear();
      camp.count = null;
      const from = { di: S.di, road: camp.road, body: { ...b }, passed: camp.passed, lastG: camp.lastG, cam: E.rig.i, rain: S.rain };
      moves = new Moves((name, pts, once) => feat(name, pts, once, once ? 0 : pts / 90));
      record = -1;
      document.body.classList.add('schooling', 'in-hall');
      camp.put(HALL, STARTS[1], -3.4, 0, 'warehouse');
      own = from;
      seat();
    }
    camp.marks();
    teach(id);
    restart();
    const back = collect(state()); // learned before there was money for it
    if (back.cash) (paid(back), camp.save());
    E.P.sfx?.('unlock');
  }
  function restore() {
    const to = own;
    clear();
    ramps(false);
    const w = world();
    if (w) w.ramp.visible = false;
    camp.skill = null;
    camp.crest.rest();
    document.body.classList.remove('schooling', 'in-hall');
    own = lesson = moves = log = null;
    free = false;
    won = 0;
    if (card) card.hidden = true;
    E.floorTune?.(null);
    camp.fit(true);
    camp.put(to.di, to.body.s, to.body.lat, 0, to.road);
    E.rig.set(to.cam);
    camp.roam();
    S.rain = to.rain;
    // every number of your car as it was, but standing still. Its size and what it can do have come from fit
    const { spec, k, width, length, off, ...rest } = to.body;
    Object.assign(camp.body, rest, { u: 0, w: 0, r: 0, hit: null });
    camp.passed = to.passed;
    camp.sync(0);
    camp.lastG = to.lastG;
    E.rig.snap = true;
  }

  const env = { curve: s => path.curve(wrap(s)), half: 0, wet: 0, draft: 0, slope: 0, manual: false };
  const api = {
    get on() {
      return !!own;
    },
    get lesson() {
      return lesson;
    },
    get cars() {
      return cars;
    },
    /** Why you cannot go there now, or '' */
    why() {
      if (own) return '';
      if (!state().current) return 'You need a car first';
      if (camp.mode === 'grid' || camp.mode === 'run') return 'Finish the event first';
      if (camp.battle.on) return 'Finish the battle first';
      if (camp.police.busy) return 'Lose the police first';
      if (camp.taxi?.riding) return 'Drop your passenger first';
      if (camp.gig?.on) return 'Finish the night first';
      if (camp.jump?.on || camp.tdrive?.on || camp.school?.on) return 'Get back to your own car first';
      if (camp.legend?.busy || camp.towing) return 'Not now. Try again in free roam';
      return '';
    },
    /** A move by its id; nothing: the first you do not know yet. In free roam or in here */
    begin(id) {
      if (api.why() || (!own && camp.mode !== 'roam')) return false;
      const to = moveOf(id)?.id || nextMove(state())?.id || null,
        go = () => enter(to);
      E.fade && !own ? E.fade(go) : go();
      return true;
    },
    again() {
      if (!own) return false;
      restart();
      draw();
      return true;
    },
    skip,
    step(dt) {
      if (dt <= 0) return;
      const b = camp.body;
      tick();
      S.rain = 0; // whatever the night outside
      const inp = { ...camp.read(), nos: 0 };
      env.half = camp.half();
      env.draft = camp.draft || 0;
      env.manual = camp.manual;
      env.slope = path.slope(b.s);
      camp.drive(dt, inp, env);
      if (b.hit) camp.school.crash(b.hit.v);
      if (camp.crest.landed) moves.flew(camp.crest.t);
      if (b.s >= LEN || b.s < 0) b.s = wrap(b.s); // once round
      traffic(dt);
      counts(dt, inp, env);
      camp.sync(dt);
      // the bends that went by without it
      const side = sideOf(b.s);
      if (api.side !== side) ((api.side = side), lesson && !lesson.move.cars && laps++);
      if (lesson?.move.flat && (spent += dt) > 14) ((spent = 0), laps++);
      if (won > 0 && (won -= dt) <= 0) {
        won = 0;
        const next = nextMove(state(), lesson?.move.id);
        teach(next?.id || null);
      }
    },
    /** js/school-ui.js: something was hit, at v m/s */
    touched(v) {
      if (v > 1.5) moves?.touched();
      if (v > 2.6) lose();
    },
    /** At once, without a fade */
    restore() {
      if (own) restore();
    },
    /** Back to the street in your own car */
    quit() {
      if (!own) return;
      const go = () => own && restore();
      E.fade ? E.fade(go) : go();
    },
    dress: h => ({
      ...h,
      mode: 'roam',
      map: null,
      count: null,
      nitro: null,
      dry: false,
      goal: null,
      ride: null,
      police: null,
      tool: null,
      battle: null,
      near: null,
      prompt: null,
      ghost: null,
      train: null,
      damage: null,
      tyres: null,
      fuel: null,
      warn: null,
      wrongWay: false,
    }),
  };
  return api;
}

// ---------------------------------------------------------------- the screen: every move, from the pause menu and in the hall itself
/** kit: what js/menu.js lends the driving school's screens. act.floorGo(id) closes the menu and goes there */
export function floorScreen(kit) {
  const { h, panel, button, act, close, sound, say, pop, attempt, career } = kit,
    F = act('school').floor,
    st = career.state,
    n = count(st),
    why = F.why(),
    next = nextMove(st),
    now = F.on && F.lesson?.move.id,
    go = id => () => {
      if (why) return (sound('deny'), pop(why, 'warn'));
      sound('ok');
      act('floorGo', id);
    };
  const card = m => {
    const has = learned(st, m.id);
    return button(
      [
        h('span', { class: 'sf-no', text: String(MOVES.indexOf(m) + 1) }),
        h('span', { class: 'sf-name' }, h('b', { text: m.name }), h('small', { lang: 'ja', text: m.jp })),
        h('span', { class: 'sf-how', text: m.how }),
        h('span', { class: 'sf-state', text: now === m.id ? 'On now' : has ? 'Learned' : 'New' }),
      ],
      go(m.id),
      {
        class: 'sf-move' + (has ? ' has' : '') + (now === m.id ? ' now' : ''),
        'data-k': 'sf-' + m.id,
        'aria-label': `${m.name}. ${m.how} ${has ? 'Learned' : 'Not learned yet'}`,
      },
    );
  };
  const yen = n => '¥' + n.toLocaleString('en'),
    prizes = () => {
      const due = carDue(st),
        worth = carValue(CAR, PARTS),
        take = choice => () => attempt(career.floorCar(choice), choice === 'money' ? 'Paid' : 'In your garage');
      return h(
        'div',
        { class: 'sf-prize' + (n === MOVES.length ? ' full' : '') },
        h(
          'p',
          {},
          h('b', { text: `${yen(EACH)} a move, ${yen(FAMILY)} a family.` }),
          ' ',
          `All ${MOVES.length}: the club's Kagero, just as you drive it in there, and the colour Hands up for House mode.`,
        ),
        due && st.cars[CAR]
          ? h(
              'div',
              { class: 'sf-take' },
              h('p', {
                text: 'The car is yours, but you have a Kagero already. Put its paint, fittings and parts on yours, or take what it is worth.',
              }),
              button('Put them on mine', take('look'), { 'data-k': 'sf-look' }),
              button('Take ' + yen(worth), take('money'), { 'data-k': 'sf-money' }),
            )
          : due
            ? button('Fetch the car', take(), { 'data-k': 'sf-car' })
            : st.floor?.car
              ? h('p', { class: 'sf-got', text: 'The car is yours and the colour is in House mode.' })
              : null,
      );
    };
  return panel(
    'full sf-room',
    'Skill floor',
    '技の床',
    [
      h('p', {
        class: 'sf-lead',
        text: F.on
          ? `${n} of ${MOVES.length} moves learned. Pick any of them, or carry on.`
          : `The loading hall of ${NAME}, with the music up. ${MOVES.length} moves, one at a time, in the club's car. Nothing can be broken and nothing counts outside.`,
      }),
      prizes(),
      FAMILIES.map(f => {
        const has = known(st, f);
        return h(
          'section',
          { class: 'sf-family' + (has === f.has.length ? ' full' : '') },
          h(
            'h3',
            {},
            f.name + ' ',
            h('small', { lang: 'ja', text: f.jp }),
            h('b', { text: has === f.has.length ? `Complete, ${yen(FAMILY)} paid` : `${has} of ${f.has.length}, then ${yen(FAMILY)}` }),
          ),
          h(
            'div',
            { class: 'sf-moves' },
            f.has.map(id => card(moveOf(id))),
          ),
        );
      }),
      h('h3', {}, 'Only out on the road ', h('small', { lang: 'ja', text: '外で' })),
      h(
        'ul',
        { class: 'sf-out' },
        OUTSIDE.map(([name, jp, how]) =>
          h('li', {}, h('b', { text: name }), h('small', { lang: 'ja', text: jp }), h('span', { text: how })),
        ),
      ),
    ],
    [
      h('p', {
        class: 'cm-note',
        text: `${n === MOVES.length ? 'You know them all.' : `${MOVES.length - n} to go.`} ${TOUCH() ? '' : `${nameOf('recover')} starts a move again.`}`,
      }),
      F.on
        ? button(
            'Carry on',
            () => {
              sound('ok');
              close();
              act('resume');
            },
            { class: 'cm-primary', 'data-k': 'road', 'data-first': true },
          )
        : button(n && next ? `Next: ${next.name}` : n ? 'Open floor' : 'Start', go(next?.id || ''), {
            class: 'cm-primary',
            'data-k': 'sf-start',
            'data-first': true,
            ...(why ? { 'aria-disabled': 'true', why } : {}),
          }),
      F.on
        ? button(
            'Back to the street',
            () => {
              sound('back');
              close();
              act('resume');
              F.quit();
            },
            { 'data-k': 'quit' },
          )
        : null,
    ],
    { back: !F.on, money: false },
  );
}
/** The line on its entry in the pause menu */
export const floorLine = state => `${count(state)}/${MOVES.length}`;
