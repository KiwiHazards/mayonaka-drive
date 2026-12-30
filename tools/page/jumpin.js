// Jump into traffic in the game. PORT=8350 node tools/page.mjs OUT page/jumpin.js PART=cycle|rules|rate|stills [IDS=a,b] [RUNS=n] [SEED=n] [PACE=0.9]
// cycle: in and out on every kind of road; your car is where it was and the save is as it was. rules: every challenge won once and lost once.
// rate: an average driver (PACE of the test driver's speeds) at every challenge. stills: the rise, the choice and every kind of car.
const J = await import('./js/jumpin.js'),
  N = await import('./js/net.js'),
  { router } = await import('./tools/router.js'),
  part = 'PART',
  ids = 'IDS' === 'ID' + 'S' ? J.PEOPLE.map(p => p.id) : 'IDS'.split(','),
  runs = +'RUNS' || 0,
  pace = +'PACE' || 0.9;
let seed = +'SEED' || 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  b = C.body;
await D.startCampaign();
for (let i = 0; i < 300 && !D.world[3]; i++) await new Promise(r => setTimeout(r, 100));
C.E.fade = f => f();
C.career.pickStarter('tsubame');
D.menu().close();
C.roam();
C.workshop.leave();
document.body.classList.remove('inshop');
C.E.rig.set(0);
C.E.rig.shift = C.E.rig.lift = 0;
C.E.rig.drag.x = 0;
C.E.rig.drag.zoom = 1;
C.police.enabled = false;
C.police.step = () => {};
S.run = true;
const read0 = C.read.bind(C);
// places on every kind of road
const PLACES = [
  [0, 'roppongi', 500, 1700],
  [1, 'shinjuku', 500, 2000],
  [2, 'bay', 500, 2000],
  ...Object.entries(N.ROAD)
    .filter(([, R]) => R.di === 3 && !R.ramp && R.len > 260)
    .map(([id, R]) => [3, id, R.gated ? 340 : 60, R.len - (R.gated ? 340 : 60)]),
];
const bad = [];
function somewhere(at = PLACES[(rnd() * PLACES.length) | 0]) {
  const [di, road, a, z] = at;
  C.read = read0;
  const dir = rnd() < 0.5 ? -1 : 1;
  C.put(di, a + rnd() * (z - a), -dir * (rnd() < 0.5 ? 2.1 : 5.4), rnd() * 14, road);
  if (dir < 0) b.place(b.s, Math.abs(b.lat), b.speed, Math.PI);
  else b.place(b.s, -Math.abs(b.lat), b.speed, 0);
  C.sync(0);
  return road;
}
/** Jump from here and take a car of this kind, as this person; false when none came by */
function jumpIn(id, at) {
  const p = J.BY_ID[id];
  for (let go = 0; go < 14; go++) {
    somewhere(at);
    step(5);
    if (!C.jump.begin()) continue;
    step(1.1);
    for (let i = 0; i < 6 && C.jump.phase === 'choose'; i++) {
      const c = C.jump.list.find(c => c.kind === p.kind);
      if (c) {
        c.person = p;
        C.jump.take(c);
        step(0.9);
        return C.jump.phase === 'drive';
      }
      step(1.5);
    }
    C.jump.abort();
  }
  return false;
}
/** The driver: follows the roads to where it is wanted. how: 'win' plays fair, 'rough' stands on the brake, 'idle' sits */
function driver(how = 'win') {
  const took = C.jump.took,
    p = took.person,
    K = J.KINDS[took.kind],
    care = p.rule === 'care',
    R = router(D, C, S, N, K.top * pace, true, K.corner * pace * (care ? 0.8 : 1), !care),
    auto = C.read;
  let goal = null,
    off = 0,
    gate = null,
    stuck = 0;
  C.read = () => {
    const way = C.jump.way;
    if (!way?.goal) return read0();
    const g = way.goal,
      face = Math.cos(b.psi) < 0 ? -1 : 1;
    if (g !== goal) {
      goal = g;
      // with cones, the end of the line is a little past the last of them
      R.trip({ road: g.road, s: g.s });
    }
    const i = auto();
    if (how === 'idle') return Object.assign(i, { steer: 0, gas: 0, brake: 1 });
    if (how === 'rough') {
      const t = S.t % 3;
      i.gas = t < 2 ? 1 : 0;
      i.brake = t < 2 ? 0 : 1;
      return i;
    }
    if (care) {
      i.gas = Math.min(i.gas, 0.6);
      i.brake = Math.min(i.brake, 0.45);
    }
    if (way.gates) {
      const q = way.gates.find(q => q.got == null);
      const d = q && q.road === C.road ? (q.s - b.s) * face : 1e9;
      if (d < 55 && d > -2) {
        if (gate !== q) {
          gate = q;
          off = (rnd() - 0.5) * 0.7; // nobody is exact
        }
        const at = C.path.pos(b.s + face * Math.max(5, Math.min(d, 6 + b.speed * 0.45)), q.lat + off),
          me = C.path.pos(b.s, b.lat),
          h = C.path.at(b.s).a + b.psi;
        let e = Math.atan2(at.x - me.x, me.z - at.z) - h;
        e = Math.atan2(Math.sin(e), Math.cos(e));
        i.steer = Math.max(-1, Math.min(1, e * 2.6));
        if (b.speed > K.top * pace * 0.8) ((i.gas = 0), (i.brake = b.speed > K.top * pace ? 0.3 : 0));
      }
    } else if (C.jump.run.rule === 'stops' && g.road === C.road) {
      const d = (g.s - b.s) * face;
      if (d > -J.REACH && d < 90) {
        const v = Math.sqrt(2 * 2.2 * Math.max(0, d - 6));
        if (b.speed > v) ((i.gas = 0), (i.brake = b.u > 0.5 ? Math.min(0.8, (b.speed - v) * 0.4 + 0.1) : 0));
      }
    }
    // hemmed in for a long while: round it the other way
    stuck = b.speed < 0.7 && i.gas > 0 ? stuck + 1 / 60 : 0;
    if (stuck > 4) {
      b.place(b.s, -face * 2.1, 0, face > 0 ? 0 : Math.PI);
      C.sync(0);
      stuck = 0;
    }
    return i;
  };
  return R;
}
const trace = [];
if (+'TRACE') {
  const knock = J.Run.prototype.knock,
    crash = C.jump.crash,
    st = J.Run.prototype.step;
  C.jump.crash = (v, side, what, z) => {
    if (v > 0.8 && C.jump.run?.load < 1) trace.push(`t${C.jump.run?.time.toFixed(1)} ${what} v${v.toFixed(1)} side${side} u${b.u.toFixed(1)} lat${b.lat.toFixed(1)} s${b.s.toFixed(0)} ${C.road} load${C.jump.run?.load.toFixed(2)}`);
    crash(v, side, what, z);
  };
  J.Run.prototype.step = function (dt, x, y) {
    const was = this.load;
    st.call(this, dt, x, y);
    if (this.load > was) {
      this.sum ||= { side: 0, along: 0 };
      this.sum[Math.abs(this.x) > this.task.turn ? 'side' : 'along'] += this.load - was;
      if (this.end) trace.push(`end ${this.id} from g: ${JSON.stringify(this.sum)}`);
      this.last = this.sum;
    }
    if (this.end && !this.told) ((this.told = 1), trace.push(`end ${this.id} load ${this.load.toFixed(2)} from g ${JSON.stringify(this.sum)}`));
  };
}
/** One challenge from here to the end; what happened */
function drive(how) {
  driver(how);
  const before = C.jump.results.length;
  for (let t = 0; t < 200 && C.jump.results.length === before && C.jump.on; t += 0.5) step(0.5);
  const r = C.jump.results[before] || { why: 'never ended', won: false };
  C.read = read0;
  for (let t = 0; t < 12 && C.jump.on; t += 1 / 60) step(1 / 60); // not a step of free roam after: that is yours again
  if (C.jump.on) (bad.push('still on'), C.jump.abort());
  return r;
}
const save = () => {
  C.career.save?.();
  const o = JSON.parse(JSON.stringify(C.career.state));
  delete o.fans;
  delete o.jumps;
  return JSON.stringify(o);
};
const home = () => ({ di: S.di, road: C.road, s: b.s, lat: b.lat, psi: b.psi });

const figures = () => JSON.stringify([b.width, b.length, b.off, b.spec]);
if (part === 'cycle') {
  const mine = figures();
  const n = runs || 200,
    seen = {},
    how = {};
  let done = 0,
    refused = 0,
    off = 0,
    saved = 0;
  for (let i = 0; done < n && i < n * 2; i++) {
    const road = somewhere(PLACES[i % PLACES.length]);
    step(1.5 + rnd() * 3);
    if (!C.jump.begin()) {
      refused++;
      how[C.jump.why()] = (how[C.jump.why()] || 0) + 1;
      continue;
    }
    // your own drive up to here is written down as you leave it (history.js): the comparison is from then on
    const before = save(),
      own = { ...C.jump.own };
    // leave at any moment: rising, choosing, dropping in, driving
    const when = (rnd() * 6) | 0;
    let kind = 'rise';
    step(when === 0 ? rnd() * 0.7 : 1.1);
    if (when > 0) {
      kind = 'choose';
      const list = C.jump.list;
      if (when > 1 && list.length) {
        C.jump.take(list[(rnd() * list.length) | 0]);
        kind = 'drop';
        if (when > 2) {
          step(0.9);
          kind = 'drive';
          driver('win');
          step(rnd() * (when > 4 ? 40 : 8), {});
          C.read = read0;
        } else step(rnd() * 0.7);
      }
    }
    how[kind] = (how[kind] || 0) + 1;
    const end = rnd();
    if (end < 0.15) (C.jump.abort(), (how.abort = (how.abort || 0) + 1));
    else {
      if (C.jump.on && C.jump.phase !== 'done') C.jump.quit();
      for (let t = 0; t < 14 && C.jump.on; t += 1 / 60) step(1 / 60);
    }
    if (C.jump.on) (bad.push('still on ' + C.jump.phase), C.jump.abort());
    done++;
    seen[road] = (seen[road] || 0) + 1;
    const now = home(),
      miss = now.di !== own.di || now.road !== own.road ? 1e9 : Math.hypot(now.s - own.s, now.lat - own.lat);
    off = Math.max(off, miss);
    if (miss > 0.05 || Math.abs(Math.cos(now.psi) - Math.cos(own.psi)) > 0.01) bad.push(`${road}: own car ${miss.toFixed(2)} m out after ${kind}: ${JSON.stringify(now)} left at ${own.di} ${own.road} ${own.s.toFixed(2)} ${own.lat.toFixed(2)}`);
    // your car is your car again: its size, its weight and its engine, not those of the one you were in
    if (!C.jump.on && figures() !== mine) bad.push(`${road}: own car came back changed after ${kind}: ${figures()} instead of ${mine}`);
    if (save() !== before) {
      saved++;
      const a = JSON.parse(before),
        z = JSON.parse(save());
      bad.push(`${road}: save differs in ${Object.keys({ ...a, ...z }).filter(k => JSON.stringify(a[k]) !== JSON.stringify(z[k]))} after ${kind}`);
    }
    // the car it was is back among the traffic or gone, never held
    if (D.traffic().some(t => t.taken || (t.on && t.o.group.parent !== D.scene && t.o.group.parent?.type !== 'Scene'))) bad.push(road + ': a car was not handed back');
    if (b.speed > 0.01) bad.push(road + ': own car moving');
  }
  return `in and out ${done} times on ${Object.keys(seen).length} roads (${Object.keys(seen).join(' ')}), refused ${refused}; ${JSON.stringify(how)}
own car furthest from where it was left: ${off.toFixed(4)} m; saves that differed: ${saved}
${bad.length ? 'FAIL\n' + [...new Set(bad)].slice(0, 20).join('\n') : 'ok'}`;
}

if ('SEASON' !== 'SEAS' + 'ON') C.seasons.force('SEASON');
if (part === 'season') {
  // snow and leaves are under a borrowed car as under any other, and your snow tyres stay with your car
  C.seasons.force('winter');
  C.career.car.snow = true;
  somewhere(PLACES[3]);
  step(2);
  const mine = C.seasons.wet();
  if (!jumpIn('ogata', PLACES[3])) return 'FAIL no car';
  const theirs = C.seasons.wet();
  C.jump.abort();
  return `snow with your tyres ${mine.toFixed(2)}, in a borrowed taxi ${theirs.toFixed(2)}, after ${C.seasons.wet().toFixed(2)}: ${mine > 0 && theirs > mine && C.seasons.wet() === mine ? 'ok' : 'FAIL'}`;
}

if (part === 'rules' || part === 'rate') {
  const out = [];
  for (const id of ids) {
    const p = J.BY_ID[id];
    if (part === 'rules') {
      const got = [];
      for (const how of ['win', p.rule === 'care' ? 'rough' : 'idle']) {
        let r = null;
        for (let go = 0; go < 6 && (!r || (how === 'win' && !r.won)); go++) {
          if (!jumpIn(id)) continue;
          const before = save(),
            fans = C.career.state.fans || 0;
          r = drive(how);
          if (save() !== before) {
            const a = JSON.parse(before),
              z = JSON.parse(save());
            for (const k in { ...a, ...z })
              if (JSON.stringify(a[k]) !== JSON.stringify(z[k])) bad.push(`${id}: save differs in ${k}: ${JSON.stringify(a[k])?.slice(0, 300)} now ${JSON.stringify(z[k])?.slice(0, 300)}`);
          }
          const got = (C.career.state.fans || 0) - fans;
          if (got !== (r.won ? r.fans : 0)) bad.push(`${id}: fans ${got} for ${r.won}`);
        }
        got.push(r ? (r.won ? `won +${r.fans}` : 'lost: ' + r.why) : 'no car');
        if (!r || r.won !== (how === 'win')) bad.push(`${id}: ${how} gave ${got[got.length - 1]}`);
      }
      out.push(`${id} (${p.rule}): ${got.join(' | ')}`);
      continue;
    }
    let won = 0,
      n = 0,
      left = 0,
      load = 0,
      missed = 0,
      secs = 0;
    const whys = {};
    for (let i = 0; i < (runs || 10); i++) {
      if (!jumpIn(id)) continue;
      const lim = C.jump.run.limit,
        r = drive('win');
      n++;
      secs += r.time;
      load += r.load || 0;
      missed += r.missed || 0;
      if (r.won) (won++, (left += lim - r.time));
      else whys[r.why] = (whys[r.why] || 0) + 1;
    }
    const q = won / Math.max(1, n);
    out.push(
      `${id.padEnd(9)} ${p.kind.padEnd(6)} ${p.rule.padEnd(5)} first try ${won}/${n}, by the second ${Math.round((1 - (1 - q) ** 2) * 100)}%, ` +
        `mean ${Math.round(secs / Math.max(1, n))} s, spare ${Math.round(left / Math.max(1, won))} s` +
        (p.rule === 'care' ? `, load ${(load / Math.max(1, n)).toFixed(2)}` : '') +
        (p.rule === 'gates' ? `, missed ${(missed / Math.max(1, n)).toFixed(1)}` : '') +
        (n > won ? ` ${JSON.stringify(whys)}` : ''),
    );
  }
  return trace.slice(0, +'TRACE' ? 80 : 0).join('\n') + '\n' + out.join('\n') + (part === 'rules' ? `\n${bad.length ? 'FAIL\n' + bad.join('\n') : 'ok'}` : bad.length ? '\n' + bad.join('\n') : '');
}

if (part === 'stills') {
  window.keepui = 1;
  document.querySelectorAll('style').forEach(e => e.textContent.startsWith('#deck,#title') && e.remove());
  // a headless browser draws about once a second: fades would be caught half way
  document.head.append(Object.assign(document.createElement('style'), { textContent: '#jumpin{animation:none}' }));
  const hud = () => D.menu().hud(C.jump.dress(C.hud())),
    shot = async n => {
      D.frame(0.016, true);
      hud();
      step(0.02);
      D.frame(0.016, true);
      await new Promise(r => setTimeout(r, 900)); // css fades
      await photo(n);
    };
  const places = { roppongi: PLACES[0], shinjuku: PLACES[1], bay: PLACES[2], down: PLACES.find(p => p[1] === 'hakusan') };
  const out = [];
  for (const id of ids) {
    const p = J.BY_ID[id],
      at = places['AT'] || places[{ truck: 'bay', bus: 'down', kei: 'down', taxi: 'roppongi', saloon: 'shinjuku', coupe: 'bay', lorry: 'shinjuku', coach: 'bay' }[p.kind]];
    for (let go = 0; go < 14; go++) {
      somewhere(at);
      step(6);
      D.frame(0.016, true); // the camera where the player would have it
      if (!C.jump.begin()) continue;
      step(0.45);
      if (id === ids[0]) await shot('rise');
      step(0.7);
      step(2);
      let c = C.jump.list.find(c => c.kind === p.kind);
      if (!c) {
        C.jump.abort();
        continue;
      }
      c.person = p;
      await shot('choose-' + id);
      c = C.jump.list.find(x => x.t === c.t) || c;
      c.person = p;
      C.jump.take(c);
      step(0.9);
      driver('win');
      step(4);
      await shot('drive-' + id);
      step(5);
      await shot('drive2-' + id);
      C.jump.quit();
      step(0.6);
      await shot('over-' + id);
      for (let t = 0; t < 14 && C.jump.on; t += 0.25) step(0.25);
      C.read = read0;
      out.push(id);
      break;
    }
  }
  return 'stills ' + out.join(' ');
}
