// The rival who learns you, on the road and on screen: what is watched while you drive, what their car does with it in a
// duel, the card that says they have written and what the menus show. The rules are in js/shadow.js, the words in
// js/shadow-lines.js. C is the Campaign.
import * as R from './shadow.js';
import * as L from './shadow-lines.js';
import { profile, accel } from './drive.js';
import { PAINTS } from './fleet.js';
import { eventById } from './career.js';
import { RACE } from './slips.js';
import { clamp } from './kit.js';

export const TUNE = { lift: -0.088 }; // on their engine and grip over a pink slips race: tools/page/shadow.js holds an average driver to it
const WATCHED = ['race', 'duel', 'time'], // the kinds of event they count. Drag races and jumps are another sort of driving
  SEEN = R.KEYS.flatMap(k => [k + '0', k + '1']),
  EPISODE = ['braking', 'eased', 'burnt', 'lit', 'wait', 'since', 'side', 'from'];

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
};
const jp = t => mk('small', { lang: 'ja', textContent: t });

export class Shadow {
  constructor(camp) {
    this.camp = camp;
    this.note = null;
    this.calm = this.shown = 0;
    this.last = new Map(); // how far ahead each car was, a step ago
    this.reset();
  }
  get state() {
    return this.camp.career.state;
  }
  reset() {
    this.t = Object.fromEntries([...SEEN, ...EPISODE].map(k => [k, 0]));
    this.last.clear();
    this.plan = null;
  }
  /** An event starts. Their own duels take the habits as they are at this moment */
  begin(ev) {
    this.reset();
    if (ev.shadow) this.plan = R.plan(this.state, ev.shadow);
  }
  get watching() {
    const C = this.camp,
      ev = C.ev;
    return C.mode === 'run' && !!ev && !ev.drag && WATCHED.includes(ev.type);
  }
  /** What a run showed so far */
  get seen() {
    return Object.fromEntries(R.KEYS.map(k => [k, [this.t[k + '0'], this.t[k + '1']]]));
  }
  see(k, i) {
    this.t[k + i]++;
    if (this.plan) R.saw(this.plan, k, i);
  }
  /** For rewind: what is taken back is not counted twice */
  keep(r) {
    for (const k in this.t) r.num(this.t, k);
    if (r.back) this.last.clear();
  }
  /** A run is driven to its end: what it showed goes into the counters. One left early is not counted */
  end(ev, won) {
    if (!ev || ev.drag || !WATCHED.includes(ev.type)) return null;
    R.learn(this.state, this.seen);
    const said = ev.shadow ? { n: ev.shadow, won, learned: L.learned(this.plan, this.seen), word: L.afterDuel(ev.shadow, won) } : null;
    for (const k of SEEN) this.t[k] = 0;
    return said;
  }

  // ---------------------------------------------------------------- watching
  /** Metres to the next bend of the loop road and the speed it takes, from g metres round it. Null: none in sight */
  bend(g, grip) {
    for (let d = 0; d <= 260; d += 10) {
      const k = Math.abs(this.camp.curveG(g + d));
      if (k > 1 / 320) return { d, v: Math.sqrt((grip * 9.81) / k) };
    }
    return null;
  }
  /** The same on the streets downtown, from u metres along the course */
  turn(u, grip) {
    const t = this.camp.cr.T.turns.find(x => x.u > u - 12);
    return t && t.u - u < 260 ? { d: Math.max(0, t.u - u - 20), v: Math.sqrt(grip * 9.81 * 30) } : null;
  }
  watch(dt) {
    const C = this.camp,
      b = C.body,
      t = this.t,
      { S, traffic } = C.E,
      cr = C.cr,
      loop = !cr && S.di < 3 && !C.ramps.on;
    if (!loop && !cr) return;
    const forward = Math.cos(b.psi) > 0.5,
      cars = [];
    for (const r of C.rivals)
      cars.push(
        cr
          ? { who: r, ds: r.city.u - cr.u, dl: r.city.e - cr.e, v: r.v, gap: r.gone - C.gone }
          : { who: r, ds: C.local(r.g) - b.s, dl: r.lat - b.lat, v: r.v, gap: r.gone - C.gone },
      );
    if (loop)
      for (const c of traffic)
        if (c.on && c.dir > 0) cars.push({ who: c, ds: c.s - b.s, dl: c.lat - b.lat, v: c.v });

    // which side you pass on: a car beside you goes from ahead to behind
    for (const c of cars) {
      const was = this.last.get(c.who);
      this.last.set(c.who, c.ds);
      if (!forward || !(was > 0 && was < 15) || c.ds > 0 || b.speed < c.v + 2) continue;
      if (Math.abs(c.dl) > 0.9 && Math.abs(c.dl) < 7) this.see('side', c.dl > 0 ? 0 : 1); // they are right of you: you went by on the left
    }

    // where you brake: once for each time the foot goes down before a bend, unless it is a car in the way
    if (C.inp.brake > 0.5 && !b.rev) {
      t.eased = 0;
      if (!t.braking && forward && b.speed > 22) {
        const bend = loop ? this.bend(C.G(S.di, b.s), b.spec.grip) : this.turn(cr.u, b.spec.grip),
          blocked = cars.some(c => c.ds > 0 && c.ds < 45 && Math.abs(c.dl) < 1.8 && c.v < b.speed - 4);
        if (bend && !blocked && b.speed > bend.v + 5) {
          t.braking = 1;
          // late: less room left than a steady foot would want
          const need = (b.speed ** 2 - bend.v ** 2) / (2 * b.spec.brake * 9.81 * 0.7);
          this.see('brake', bend.d < need * 1.25 + 5 ? 0 : 1);
        }
      }
    } else if (t.braking && (t.eased += dt) > 1) t.braking = 0;

    // which half of the run your nitro goes in: once for each burn that lasts
    if (b.burning) {
      if (!t.lit && (t.burnt += dt) > 0.4) {
        t.lit = 1;
        if (C.dist > 0) this.see('nitro', C.gone / C.dist < 0.5 ? 0 : 1);
      }
    } else t.burnt = t.lit = 0;

    // somebody comes up behind: do you move across to them, or keep your line
    if (t.wait > 0) t.wait -= dt;
    const behind = cars.find(c => c.gap != null && c.gap < -3 && c.gap > -22);
    if (!t.side) {
      if (behind && t.wait <= 0 && b.speed > 15 && Math.abs(behind.dl) > 0.8) {
        t.side = Math.sign(behind.dl);
        t.from = cr ? cr.e : b.lat;
        t.since = 0;
      }
      return;
    }
    const moved = ((cr ? cr.e : b.lat) - t.from) * t.side;
    t.since += dt;
    if (moved > 1.2) this.see('defend', 0);
    else if (t.since > 1.8) {
      if (Math.abs(moved) < 0.7) this.see('defend', 1);
    } else return;
    t.side = 0;
    t.wait = 6;
  }

  // ---------------------------------------------------------------- their car
  /** Their car is like yours, a little down. Returns nothing: spec is changed */
  tune(spec, me, own) {
    const hand = (RACE.hand[this.state.current] ?? 0.93) + TUNE.lift;
    spec.power = (me.power / me.mass) * own.mass * hand;
    spec.grip = me.grip * (hand + 0.02);
    spec.aero = me.aero;
    spec.brake = me.brake;
    const top = me.gears.at(-1) / own.gears.at(-1);
    spec.gears = own.gears.map(g => g * top);
  }
  /** r has just been put on the road */
  ready(r) {
    r.most = profile(r.spec, g => this.camp.curveG(g), this.camp.loop, { skill: 1, wet: this.camp.wet });
    r.pull = Math.min(1, r.pull);
    r.bottle = this.camp.body.spec.nitro * R.bottle(this.plan);
    r.burn = r.more = r.behind = 0;
    r.veer = null;
  }
  /** One step of their driving. want: the speed they would aim for. Returns the one they do */
  steer(r, want, dt, m, most) {
    const C = this.camp;
    r.behind = m.gap < -2 && m.gap > -30 ? r.behind + dt : 0;
    const out = R.drive(this.plan, {
      ...m,
      frac: r.gone / C.dist,
      burning: C.body.burning,
      bottle: r.bottle,
      t: r.behind,
    });
    r.veer = out.to;
    r.more = out.pull;
    r.burn = out.nos && r.v > 15 ? 1 : 0;
    r.bottle = Math.max(0, r.bottle - (r.burn ? dt : -dt * 0.05));
    // never more than their car can do
    return Math.min(want * out.want * (r.burn ? 1.08 : 1), most * (r.burn ? 1.08 : 1));
  }
  /** Campaign.race, on the loop. to: the lane they chose */
  loop(r, want, dt) {
    const C = this.camp,
      b = C.body,
      bend = this.bend(r.g, r.spec.grip),
      most = r.most[Math.floor(r.g / 5) % r.most.length];
    want = this.steer(r, want, dt, { gap: r.gone - C.gone, me: b.lat, lat: r.lat, to: r.to, bend: bend ? bend.d : 999 }, most);
    r.veer = clamp(r.veer, -6.2, 4);
    return want;
  }
  /** CityRace.drive: the same, in metres right of the racing line */
  street(r, want, dt, most) {
    const C = this.camp,
      c = r.city,
      bend = this.turn(c.u, r.spec.grip);
    return this.steer(r, want, dt, { gap: r.gone - C.gone, me: C.cr.e, lat: c.e, to: c.to, bend: bend ? bend.d : 999 }, most);
  }
  /** What the bottle adds to their pull, as yours does */
  boost(r) {
    return r.burn ? (0.42 * r.spec.power) / Math.max(r.v, 24) / r.spec.mass + 1.3 : 0;
  }
  /** Their acceleration towards a speed */
  pull(r) {
    return Math.max(0, accel(r.spec, Math.max(0, r.v))) * Math.min(1, r.pull + (r.more || 0)) + this.boost(r);
  }

  // ---------------------------------------------------------------- the card and the menus
  /** The duel that is waiting for you, 1 to 6, or 0 */
  get next() {
    for (let n = 1; n <= R.DUELS; n++)
      if (!this.state.done['shadow' + n]) return this.camp.career.status('shadow' + n).status === 'open' ? n : 0;
    return 0;
  }
  step(dt) {
    const C = this.camp;
    if (this.watching) this.watch(dt);
    if (C.mode !== 'roam') return this.hide();
    const driving = C.body.speed > 3,
      free = C.idle && !C.finds.busy && !document.querySelector('.notice:not([hidden]):not(#shadownote), #rumour:not([hidden])');
    if (this.shown > 0) {
      this.note.hidden = !free;
      if (free && (this.shown -= dt) <= 0) this.hide();
      return;
    }
    this.calm = free ? this.calm + dt : 0;
    if (this.calm < 5 || !driving) return;
    const n = this.next;
    if (!n || (this.state.shadow?.told || 0) >= n) return;
    (this.state.shadow ||= {}).told = n;
    C.save();
    this.card(n);
    C.E.sfx?.('skill');
  }
  card(n) {
    if (!this.note) {
      this.note = mk('button', { type: 'button', id: 'shadownote', className: 'notice' });
      this.note.onclick = () => {
        this.note.blur();
        this.hide();
      };
      this.camp.E.stage.append(this.note);
    }
    const lines = L.message(this.state, n);
    this.note.replaceChildren(
      stamp(this.state),
      mk(
        'span',
        {},
        mk('b', {}, 'A message ', jp('伝言')),
        mk('em', { textContent: lines.slice(1).join(' ') }),
        mk('small', { textContent: `No name given. ${eventById('shadow' + n).name} is on the map.` }),
      ),
    );
    this.note.hidden = false;
    this.shown = 14;
  }
  hide() {
    if (this.note) this.note.hidden = true;
    this.shown = 0;
  }
}

/** Their stamp, as the other rivals have on the answering machine: a question until the name is known */
export function stamp(state) {
  const el = mk('span', { className: 'mail-stamp', lang: 'ja', textContent: R.revealed(state) ? R.REVEAL.jp[0] : '？' });
  el.setAttribute('aria-hidden', 'true');
  el.style.setProperty('--paint', PAINTS[R.SHADOW_PAINT].hex);
  return el;
}
/** The top of the Messages screen, once they have written. h: what menu.js lends */
export function shadowMail(career, h) {
  const s = career.state,
    told = s.shadow?.told;
  if (!told) return null;
  const who = R.whoIs(s),
    done = R.revealed(s),
    n = Math.min(told, R.DUELS);
  return h(
    'article',
    { class: 'mail', tabindex: '0', 'data-k': 'mail-shadow' },
    stamp(s),
    h(
      'div',
      {},
      h('h3', {}, done ? who.name : 'No name', ' ', h('small', { lang: 'ja', text: who.jp })),
      (done ? L.LAST : L.message(s, n)).map(t => h('p', { text: t })),
    ),
  );
}
/** Who is on an event card of theirs, and what they say: the counters as they are while you read it */
export function shadowCard(career, e, h, car) {
  const s = career.state,
    who = R.whoIs(s);
  return h(
    'ul',
    { class: 'cm-rivals' },
    h(
      'li',
      {},
      h('span', {}, h('b', { text: who.name }), ' ', h('span', { lang: 'ja', text: who.jp }), h('small', { text: `${who.crew} · ${car}` })),
      s.done[e.id] ? null : h('q', { text: L.message(s, e.shadow).join(' ') }),
    ),
  );
}
/** Under a result of theirs: what they say, and the one sentence of what they had learned */
export function shadowResult(career, r, h) {
  if (!r.shadow) return null;
  const who = R.whoIs(career.state);
  return h(
    'div',
    { class: 'cm-shadow' },
    h('blockquote', {}, h('p', { text: r.shadow.word }), h('cite', { text: who.name })),
    h('p', { class: 'cm-note', text: r.shadow.learned }),
  );
}
