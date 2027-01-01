// Chase tools, shared by both sides. The police have spikes, a road block, the helicopter's lamp, an engine lock and a tracker; a racer a jammer, a short pulse and decoy lights.
// Everything about a tool is one row of TOOLS in toolbox.js. use(name, by) is the only way to set one off: by is 'player' or the car (pursuit.js) that uses it.
// They work against the police who are after you, in free roam and in hot pursuit races, and in the Night patrol events. Nowhere else (`legal`).
import { THREE, Mesher, nightMaterial, glowMaterial, clamp } from './kit.js';
import { ROAD, DOWN, town, crossAt } from './net.js';
import { hill } from './hills.js';
import { TUN } from './road.js';
import { TOOLS } from './toolbox.js';
import { better } from './force.js';
import { toolOf } from './wanted.js';
import { wear, SPIKES, LOCK } from './harm.js';

const { abs, sin, cos, min, max, hypot, random, PI } = Math,
  sg = x => (x < 0 ? -1 : 1);
const HOLD = 0.38, // seconds: holding the button changes the tool, a tap uses it
  WIDE = 4.4, // of a strip
  LIVES = 9, // seconds a strip lies there
  AIM = 1.7, // seconds a Pursuit Special has to have you in line before its engine lock goes off
  MUTE = 7, // seconds a runaway's jammer takes your map and radio from you
  TAGGED = 9, // seconds a tracker of theirs works
  NONE = [];

export class Tools {
  constructor(camp) {
    this.camp = camp;
    this.strips = [];
    this.cool = {}; // the player's: seconds left for each
    this.full = {}; // and how long the wait was when it began
    this.fake = { on: false, road: '', s: 0, lat: 0, v: 0, dir: 1, t: 0, by: null, x: 0, z: 0, two: false };
    this.view = { name: '', key: 'U', k: 1, ready: true };
    this.reset();
  }
  /** Everything off the road and ready again */
  reset() {
    for (const s of this.strips) this.lift(s);
    this.cool = {};
    this.hand = 0;
    this.down = 0; // how long the button has been held
    this.turned = false;
    this.jam = 0; // seconds the player's jammer still works
    this.stall = 0; // seconds the player's own engine is cut
    this.mute = 0; // seconds the player's radio and map are jammed (js/patrol.js)
    this.wait = 9; // before the police use one
    this.calm();
    this.tagWait = 20;
    this.lockWait = 12;
    this.fake.on = false;
    if (this.fakeO) this.fakeO.visible = false;
    if (this.fakeO2) this.fakeO2.visible = false;
    if (this.ring) this.ring.visible = false;
    this.camp.body && (this.camp.body.flat = 0);
  }
  /** The chase is over: nothing of theirs is on you any more */
  calm() {
    this.tag = 0; // seconds their tracker still works
    this.aimer = null; // the Pursuit Special that is lining you up
    this.aimT = 0;
  }
  /** May tools be used at all just now? */
  get legal() {
    const { camp } = this;
    if (camp.battle?.on || camp.E.lesson?.()) return false;
    if (camp.mode === 'run') return camp.ev?.type === 'patrol' || !!camp.hot?.on;
    return camp.mode === 'roam' && camp.police.state === 'chase';
  }
  /** What the player has with them here */
  get kit() {
    const { camp } = this;
    if (!this.legal) return NONE;
    return camp.ev && (!camp.hot || camp.job?.patrol) ? camp.job?.kit || NONE : camp.career.state.tools?.carry || NONE;
  }
  get now() {
    const k = this.kit;
    return k[this.hand % max(1, k.length)] || '';
  }
  left(name) {
    return this.cool[name] || 0;
  }

  // ---------- every step ----------
  step(dt) {
    const { camp } = this,
      b = camp.body;
    for (const k in this.cool) if (this.cool[k] > 0) this.cool[k] -= dt;
    if (this.jam > 0 && (this.jam -= dt) <= 0) camp.E.pop('Jammer off', 'warn');
    if (this.stall > 0) this.stall -= dt;
    if (this.mute > 0 && (this.mute -= dt) <= 0) camp.E.pop('The radio is back', 'good');
    if (this.tag > 0 && (this.tag -= dt) <= 0) camp.E.pop('Their tracker is dead', 'good');
    this.button(camp.inp.tool, dt);
    if (b.flat > 0) {
      // soft tyres: the car drags and wanders, more the faster it goes
      b.flat -= dt;
      const v = b.speed;
      b.setRoad(b.along() * (1 - 0.13 * dt), b.across());
      b.r += sin(b.flat * 7) * min(1, v / 25) * 1.1 * dt;
      if (b.flat <= 0) camp.E.pop('Tyres are holding again', 'good');
    }
    for (const s of this.strips) if (s.on) this.lie(s, dt);
    this.drive(dt);
    if (this.ring?.visible) {
      this.ringT += dt;
      const k = this.ringT / 0.7;
      this.ring.visible = k < 1;
      this.ring.scale.setScalar(4 + ((this.ringR || 45) - 3) * k);
      this.ring.material.uniforms.uGlow.value[0] = (1 - k) ** 2;
    }
  }
  /** One button: a tap uses the tool in hand, holding it changes to the other. A tap on one that is not ready changes too */
  button(on, dt) {
    if (on) {
      this.down += dt;
      if (this.down > HOLD && !this.turned) {
        this.turned = true;
        this.swap();
      }
      return;
    }
    if (this.down > 0 && !this.turned) this.tap();
    this.down = 0;
    this.turned = false;
  }
  swap() {
    if (this.kit.length < 2) return;
    this.hand = (this.hand + 1) % 2;
    this.camp.E.P.sfx?.('move');
  }
  tap() {
    const name = this.now;
    if (!name) return;
    if (this.left(name) > 0) return this.swap();
    if (this.use(name, 'player')) {
      const other = this.kit[(this.hand + 1) % 2];
      if (other && this.left(other) <= 0) this.hand = (this.hand + 1) % 2; // the next one is in hand
    } else this.camp.E.P.sfx?.('deny');
  }

  // ---------- using one ----------
  /** by: 'player', or a Chaser. Returns whether it went off */
  use(name, by) {
    const mine = by === 'player',
      state = this.camp.career.state,
      // your own: in a patrol as good as the police garage made them (js/force.js), in a free roam chase as your wanted
      // level does (js/wanted.js), in any other event as they are sold
      t =
        !mine || !TOOLS[name]
          ? TOOLS[name]
          : this.camp.job?.patrol
            ? better(TOOLS[name], state, this.camp.job.rank, name)
            : this.camp.ev
              ? TOOLS[name]
              : toolOf(state, name),
      cool = mine ? this.cool : (by.cool ||= {});
    if (!t || !this.legal || cool[name] > 0) return false;
    if (!this['do_' + name](t, by, mine)) return false;
    cool[name] = t.cool * (mine ? 1 + this.camp.perk('tool') : 1);
    if (mine) this.full[name] = cool[name];
    this.camp.police.wire.tell('tool', name, mine ? 'player' : this.camp.job?.patrol ? 'runner' : 'police'); // js/chase.js
    return true;
  }
  /** The runaway the player would use a tool on: the nearest one in front, or the nearest of all */
  prey(front, range) {
    const { camp } = this,
      p = camp.path.pos(camp.body.s, camp.body.lat),
      a = camp.path.at(camp.body.s).a + camp.body.psi;
    let best = range,
      out = null;
    for (const c of camp.job?.cars || []) {
      if (!c.on || c.done || c.away) continue;
      const x = c.cs.x - p.x,
        z = c.cs.z - p.z,
        d = hypot(x, z);
      if (d < best && (!front || x * sin(a) - z * cos(a) > d * 0.5)) {
        best = d;
        out = c;
      }
    }
    return out;
  }
  do_spikes(t, by, mine) {
    const { camp } = this,
      him = mine ? this.prey(true, t.range) : camp.body,
      road = mine ? him?.road : camp.road;
    if (mine) this.flatFor = t.time;
    if (!him) {
      // nobody in front: behind you, for whoever is on your tail
      const b = camp.body,
        d = cos(b.psi) < 0 ? -1 : 1;
      if (!this.prey(false, 60)) return (camp.E.pop('Nobody close enough', 'warn'), false);
      return this.lay(camp.road, b.s - d * 9, b.lat, d, by);
    }
    const v = him.along(),
      d = abs(v) > 1 ? sg(v) : cos(him.psi) < 0 ? -1 : 1;
    return this.lay(road, him.s + d * (16 + abs(v) * 1.35), clamp(him.lat + (random() - 0.5) * 2.4, -5.2, 5.2), d, by);
  }
  lay(road, s, lat, dir, by) {
    const L = ROAD[road].len;
    if (s < 8 || s > L - 8) return false;
    let o = this.strips.find(x => !x.on);
    if (!o) {
      if (this.strips.length > 3) o = this.strips.reduce((a, x) => (x.t < a.t ? x : a));
      else this.strips.push((o = { mesh: this.model('strip') }));
    }
    Object.assign(o, { on: true, road, s, lat, dir, t: LIVES, by, mine: by === 'player', was: null, seen: new Map(), x: 0, z: 0 });
    const p = (ROAD[road].ring ? this.camp.paths[ROAD[road].di] : ROAD[road].path).pos(s, lat),
      a = ROAD[road].path.at(s).a;
    o.x = p.x;
    o.z = p.z;
    o.mesh.position.set(p.x, p.y || 0, p.z);
    o.mesh.rotation.y = -a;
    // whoever sees it coming may steer round it
    if (o.mine) for (const c of this.camp.job?.cars || []) if (c.on && c.road === road && random() < c.skill - 0.55) c.wary = o;
    this.camp.E.P.sfx?.('scrape', 0.5);
    if (!o.mine) this.camp.E.pop('Spikes ahead', 'warn');
    this.camp.police.wire.tell('spikes', road, s, by === 'heli' ? by : o.mine ? 'player' : 'police');
    return true;
  }
  lift(o) {
    o.on = false;
    o.mesh.visible = false;
  }
  /** One strip: who has just driven over it */
  lie(o, dt) {
    const { camp } = this,
      b = camp.body;
    if ((o.t -= dt) <= 0) return this.lift(o);
    o.mesh.visible = ROAD[o.road].di === town(camp.E.S.di);
    if (!o.mine) this.over(o, 'me', b, camp.road, () => this.soft());
    if (o.mine) for (const c of camp.job?.cars || []) if (c.on) this.over(o, c, c, c.road, () => this.hurt(c));
  }
  over(o, who, c, road, hit) {
    const d = road === o.road ? c.s - o.s : null,
      was = o.seen.get(who);
    o.seen.set(who, d);
    if (d === null || was == null || abs(d) > 12 || was * d > 0) return;
    if (abs(c.lat - o.lat) > WIDE / 2 + 0.6) return who === 'me' ? this.camp.police.wire.tell('missed') : undefined; // past it, beside it
    hit();
  }
  /** The player's own tyres */
  soft() {
    const { camp } = this,
      b = camp.body;
    b.flat = TOOLS.spikes.time;
    this.camp.sap('wheels', SPIKES);
    b.r += (random() < 0.5 ? -1 : 1) * min(0.9, b.speed / 30);
    camp.E.P.sfx?.('hit', 0.5);
    camp.E.pop('Spikes. Soft tyres', 'bad');
    camp.police.wire.tell('flat', 'player');
  }
  hurt(c) {
    c.flat = this.flatFor;
    c.spun = max(c.spun, c.speed > 12 ? 0.55 : 0);
    c.r += (random() < 0.5 ? -1 : 1) * 0.5;
    c.wary = null;
    wear(c.harm, 'wheels', SPIKES * (c.tough ?? 1), true); // cut tyres, and they stay cut: js/harm.js
    this.camp.E.P.sfx?.('hit', 0.6);
    this.camp.E.pop('Spikes got them', 'skill');
    this.camp.police.wire.tell('flat', this.camp.job?.patrol ? 'runner' : 'police');
  }
  do_block(t, by) {
    if (this.mute > 0) return (this.camp.E.pop('No signal', 'warn'), false);
    const him = this.prey(false, t.range);
    if (!him) return (this.camp.E.pop('Nobody close enough', 'warn'), false);
    if (!this.camp.job.block(him, t.time)) return (this.camp.E.pop('No room for a road block there', 'warn'), false);
    this.camp.E.P.sfx?.('radio');
    this.camp.E.pop('Road block on its way', 'good');
    return true;
  }
  do_lamp(t) {
    if (this.mute > 0) return (this.camp.E.pop('No signal', 'warn'), false);
    const him = this.prey(false, t.range);
    if (!him) return false;
    this.camp.heli.call(him, t.time);
    this.camp.E.P.sfx?.('radio');
    this.camp.E.pop('Helicopter over them', 'good');
    return true;
  }
  do_jammer(t, by, mine) {
    if (mine) {
      this.jam = t.time;
      this.camp.E.pop(
        this.tag > 0
          ? 'Jammer on. Their tracker is dead'
          : this.camp.hot
            ? this.camp.hot.hot.hill
              ? 'Jammer on. They hang back'
              : 'Jammer on. They go for the others'
            : 'Jammer on. Get out of sight',
        'good',
      );
      this.tag = 0;
    } else {
      by.jam = t.time;
      if (this.camp.job?.lone) {
        // alone with one who knows what they are doing: your map and radio go, and nobody can be sent for
        this.mute = by.jam = MUTE;
        this.camp.E.pop('No signal. They are jamming you', 'bad');
      } else this.camp.E.pop('They are jamming the radio', 'warn');
    }
    this.camp.E.P.sfx?.('radio', 0.7);
    return true;
  }
  do_pulse(t, by, mine) {
    const { camp } = this;
    let at = by.cs;
    if (mine) {
      let near = t.range,
        u = null;
      for (const x of camp.police.units)
        if (x.busy && x.h.on && !x.h.out && x.h.gap < near) {
          near = x.h.gap;
          u = x;
        }
      if (!u) return (camp.E.pop('No police car close enough', 'warn'), false);
      u.h.dead = t.time;
      at = camp.path.pos(camp.body.s, camp.body.lat);
      camp.E.pop('Their engine is out', 'good');
    } else {
      if (by.gap > t.range) return false;
      this.stall = t.time;
      camp.sap('engine', LOCK);
      camp.E.pop('Your engine cut out', 'bad');
    }
    this.wave(at, t.range);
    return true;
  }
  /** The engine lock: his for two seconds, or yours */
  do_lock(t, by, mine) {
    const { camp } = this;
    let at = by.cs;
    if (mine) {
      const him = this.prey(true, t.range);
      if (!him) return (camp.E.pop('Nobody in front of you', 'warn'), false);
      him.dead = max(him.dead || 0, t.time);
      wear(him.harm, 'engine', LOCK * (him.tough ?? 1), true);
      at = him.cs;
      camp.E.pop('Engine lock. They are rolling', 'good');
    } else {
      this.stall = 1.6;
      camp.E.pop('Your engine is locked', 'bad');
    }
    this.wave(at, t.range);
    return true;
  }
  /** A tracker: on him, or on you */
  do_tracker(t, by, mine) {
    const { camp } = this;
    if (mine) {
      const him = this.prey(false, t.range);
      if (!him) return (camp.E.pop('Nobody close enough', 'warn'), false);
      him.tag = t.time;
      camp.E.pop('Tracker is on them', 'good');
    } else {
      if (this.jam > 0) return false;
      this.tag = TAGGED;
      camp.E.pop('Tracker on your car. A jammer kills it', 'bad');
    }
    camp.E.P.sfx?.('trap', 0.5);
    return true;
  }
  /** The ring that runs out from where an engine was stopped */
  wave(at, range) {
    this.ring ||= this.model('ring');
    this.ring.position.set(at.x, 0.5 + (this.camp.E.S.di === DOWN ? hill(at.x, at.z) : 0), at.z);
    this.ringT = 0;
    this.ringR = range; // a better pulse (js/wanted.js) is seen to reach further
    this.ring.visible = true;
    this.camp.E.P.sfx?.('pulse');
  }
  do_decoy(t, by, mine) {
    const { camp } = this,
      c = mine ? camp.body : by,
      f = this.fake,
      road = mine ? camp.road : by.road,
      d = cos(c.psi) < 0 ? -1 : 1;
    if (f.on || (!ROAD[road].path.open && (c.s < TUN || c.s > ROAD[road].len - TUN))) return false;
    Object.assign(f, { on: true, road, s: c.s + d * 6, lat: -3.4 * d, v: clamp(c.speed + 4, 16, 34), dir: d, t: t.time, by, two: !!t.two });
    if (mine) {
      // whoever is right behind you is not fooled, unless there are two sets to choose from
      const near = (camp.blackout.lamps ? 24 : 13) * (t.two ? 0.55 : 1);
      for (const u of camp.police.units) if (u.busy && u.h.on && !u.still) u.fooled = u.h.gap > near ? t.time : 0;
      camp.E.pop(camp.hot ? 'Decoy away' : t.two ? 'Two decoys away. Turn off' : 'Decoy away. Turn off', 'good');
    } else {
      by.hidden = t.time * 0.8;
    }
    this.fakeO ||= this.model('fake');
    if (f.two) this.fakeO2 ||= this.model('fake');
    camp.E.P.sfx?.('trap', 0.5);
    this.drive(0);
    return true;
  }
  /** The two tail lights that drive on */
  drive(dt) {
    const f = this.fake;
    if (!f.on) return;
    const R = ROAD[f.road],
      { camp } = this;
    f.s += f.dir * f.v * dt;
    if ((f.t -= dt) <= 0 || f.s < 10 || f.s > R.len - 10 || R.di !== town(camp.E.S.di)) {
      f.on = false;
      this.fakeO.visible = false;
      if (this.fakeO2) this.fakeO2.visible = false;
      return;
    }
    const p = R.path.pos(f.s, f.lat);
    f.x = p.x;
    f.z = p.z;
    this.fakeO.visible = true;
    this.fakeO.position.set(p.x, p.y || 0, p.z);
    this.fakeO.rotation.y = -R.path.at(f.s).a - (f.dir < 0 ? PI : 0);
    if (this.fakeO2) {
      // the second set (decoy lights III): in the kerb lane, a little way on
      const q = R.path.pos(f.s + f.dir * 16, -5.4 * f.dir, 0, (this.at2 ||= new THREE.Vector3()));
      this.fakeO2.visible = f.two;
      this.fakeO2.position.set(q.x, q.y || 0, q.z);
      this.fakeO2.rotation.y = this.fakeO.rotation.y;
    }
  }
  /** Is this police car after the decoy? */
  fooled(u, dt) {
    if (!(u.fooled > 0)) return false;
    u.fooled -= dt;
    if (!this.fake.on || u.h.gap < 11) u.fooled = 0;
    return u.fooled > 0;
  }
  /** How much of their sight the jammer leaves the police */
  get sight() {
    return this.jam > 0 ? 0.5 : 1;
  }

  // ---------- the police use theirs ----------
  /** Free roam, from heat three on: a strip thrown ahead of you now and then */
  police(dt, heat, seen) {
    if (!this.camp.ev) this.gadgets(dt, heat);
    if (heat < 3 || !seen || this.camp.ev || (this.wait -= dt) > 0) return;
    const b = this.camp.body,
      v = b.along(),
      down = ROAD[this.camp.road].di === DOWN,
      u = this.camp.police.first;
    this.wait = 2;
    if (!u?.busy || u.h.gap > 60 || b.speed < 11 || b.flat > 0 || this.camp.police.block) return;
    // never in a corner, where nobody could go round it
    const s = b.s + sg(v) * (16 + abs(v) * 1.35);
    if (down && (crossAt(this.camp.road, s, 26) || crossAt(this.camp.road, b.s, 22))) return;
    if (!down && (s < TUN + 40 || s > ROAD[this.camp.road].len - TUN - 40)) return;
    if (this.use('spikes', u.h)) this.wait = 20 - 3 * (heat - 3) + random() * 8;
  }

  /** Heat 4: a tracker from a quick car close to you. Heat 5: a Pursuit Special behind you lines up its engine lock, and out of its line it has nothing */
  gadgets(dt, heat) {
    const { camp } = this,
      b = camp.body,
      fit = u => u.busy && u.h.on && !u.h.out && !u.still && u.h.sees && u.h.spun <= 0 && !(u.h.dead > 0);
    if (heat < 4) return this.aimer && this.calm();
    if ((this.tagWait -= dt) <= 0 && this.tag <= 0 && this.jam <= 0) {
      const u = camp.police.units.find(u => (u.kind === 1 || u.kind === 2) && fit(u) && u.h.gap < 20);
      if (u && this.use('tracker', u.h)) this.tagWait = 42 + random() * 16;
    }
    if (heat < 5 || (this.lockWait -= dt) > 0) return;
    const d = b.along() < 0 ? -1 : 1,
      line = (u, wide, far) =>
        fit(u) && u.h.road === camp.road && (b.s - u.h.s) * d > 3 && u.h.gap < far && abs(u.h.lat - b.lat) < wide && b.speed > 9;
    if (!this.aimer) {
      this.aimer = camp.police.units.find(u => u.kind === 2 && line(u, 1.5, 40)) || null;
      if (!this.aimer) return;
      this.aimT = 0;
      camp.E.P.sfx?.('radio', 0.6);
      camp.police.wire.tell('aim');
    }
    if (!line(this.aimer, 2, 46)) {
      this.aimer = null;
      this.lockWait = 8 + random() * 4;
      camp.E.pop('Out of its line', 'good');
    } else if ((this.aimT += dt) >= AIM) {
      if (this.use('lock', this.aimer.h)) this.lockWait = 24 + random() * 10;
      this.aimer = null;
    }
  }
  /** 0 to 1: how far a Pursuit Special is with its engine lock */
  get locking() {
    return this.aimer ? clamp(this.aimT / AIM, 0.02, 1) : 0;
  }

  // ---------- for the screen ----------
  hud() {
    const name = this.now,
      v = this.view;
    if (!name) return null;
    v.name = TOOLS[name].short;
    v.id = name;
    v.k = 1 - clamp(this.left(name) / (this.full[name] || TOOLS[name].cool), 0, 1);
    v.ready = this.left(name) <= 0;
    return v;
  }
  label() {
    const n = this.now;
    return n ? TOOLS[n].short : '';
  }
  waiting() {
    return this.left(this.now) > 0;
  }

  // ---------- models ----------
  model(kind) {
    const { E } = this.camp,
      m = new Mesher();
    let mesh;
    if (kind === 'strip') {
      this.mat ||= nightMaterial({ own: true });
      m.set('#1c1c24', 0.02, 0.4).box(0, 0, 0, WIDE, 0.04, 0.36);
      for (let i = 0; i < 15; i++)
        m.set('#d8dce8', 0.12, 0.9).cyl((i - 7) * (WIDE / 15.5), 0.04, (i % 2) * 0.16 - 0.08, 0.035, 0.004, 0.09, 4);
      for (const s of [-1, 1]) m.set('#ff2a18', 4).box((s * WIDE) / 2, 0, 0, 0.16, 0.16, 0.36);
      mesh = m.mesh(this.mat);
    } else if (kind === 'fake') {
      this.mat ||= nightMaterial({ own: true });
      const g = new THREE.Group(),
        l = new Mesher();
      m.set('#101016', 0, 0.3).box(0, 0.3, 0, 0.5, 0.16, 0.6);
      for (const s of [-1, 1]) {
        m.set('#ff1c14', 5).box(s * 0.56, 0.6, 0.02, 0.34, 0.13, 0.04, 'fb');
        m.set('#101016').box(s * 0.56, 0.12, 0, 0.05, 0.5, 0.05);
        l.set('#ff2018', 0.55, 0, 1).quad(
          [s * 0.56 - 0.6, 0.06, 0.1],
          [s * 0.56 + 0.6, 0.06, 0.1],
          [s * 0.56 + 0.6, 1.26, 0.1],
          [s * 0.56 - 0.6, 1.26, 0.1],
        );
      }
      l.set('#ff2018', 0.4, 0, 1).quad([-1.5, 0.03, 0.2], [1.5, 0.03, 0.2], [1.5, 0.03, 3.6], [-1.5, 0.03, 3.6]);
      g.add(m.mesh(this.mat), l.mesh((this.glow ||= glowMaterial({ own: true }))));
      mesh = g;
    } else {
      const n = 40;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * PI,
          b = ((i + 1) / n) * 2 * PI;
        m.set('#6ad8ff', 1.1, 0, 10).quad(
          [cos(a), 0, sin(a)],
          [cos(b), 0, sin(b)],
          [cos(b), 0.05, sin(b)],
          [cos(a), 0.05, sin(a)],
          [0, 1, 1, 1],
        );
      }
      const mat = glowMaterial({ own: true });
      mat.uniforms.uGlow = { value: [0, 0, 0, 0] };
      mesh = m.mesh(mat);
    }
    mesh.visible = false;
    mesh.traverse(o => (o.renderOrder = o.material?.transparent ? 12 : 0));
    E.setLayer?.(mesh, 1);
    E.scene.add(mesh);
    return mesh;
  }
}
