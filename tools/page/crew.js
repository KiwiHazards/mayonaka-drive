// PORT=8123 node tools/page.mjs OUT page/crew.js PART=all|blocker+tow+fixer+phone+key+rules+menu+chase+shots RUNS=6 [WHO=mari+nao]
// Your crew on the road (js/crew-road.js): every move called in free roam and what it really does, nothing left behind, none in an event, no car stuck,
// the key and the button, their screens by keyboard. chase: how often a driver gets away with a blocker and without one (RUNS each). Says BAD when wrong.
window.D_ = D;
window.keepui = 1;
const parts = 'PART' === 'all' ? ['blocker', 'tow', 'fixer', 'phone', 'key', 'rules', 'menu'] : 'PART'.split('+'),
  runs = +'RUNS' || 6,
  out = [],
  CR = await import('./js/crew.js'),
  N = await import('./js/net.js'),
  slip = await import('./js/onramps.js'), // the lane of an exit is wider than the road
  harm = await import('./js/harm.js'),
  { whole } = harm,
  pieces = harm['PAR' + 'TS'],
  { profile } = await import('./js/drive.js'),
  { reads } = await import('./js/readable.js');
eval(PILOT);
const say = (ok, t) => out.push((ok ? 'ok   ' : 'BAD  ') + t),
  wait = ms => new Promise(r => setTimeout(r, ms));
D.shot({ d: 0, s: 478 });
const st = C.career.state;
Object.assign(st, { cash: 2e6, fans: 60000 });
C.career.pickStarter('tsubame');
for (const id of ['hello', 'clock1']) st.done[id] = { medal: 'gold', best: 1 };
st.rec = Object.fromEntries(CR.IDS.map(id => [id, [1, 0]]));
C.enterMode();
C.E.shop(() => {});
S.run = true;
document.body.classList.add('driving', 'camp', 'ready');
C.E.busy = () => false;
C.E.lesson = () => false;
C.E.pulled = () => {};
C.E.towed = () => ((C.towing = false), C.mend());
C.legend.step = () => {};
const pops = [];
C.E.pop = t => pops.push(t);
C.roam();
const b = C.body,
  P = C.police,
  road = C.rise.parts.crew,
  prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 }),
  dt = 1 / 60,
  read = C.read;
const run = (sec, f) => {
  for (let i = 0; i < sec * 60; i++) {
    C.update(dt);
    if (f && f(i * dt)) return i * dt;
  }
  return sec;
};
const seat = (...ids) => {
  C.roam();
  st.rise = {};
  ids.forEach(i => CR.join(st, i));
  C.rise.changed();
  road.begin();
  road.ready();
};
const put = (di, s, v, lat = -2.1) => {
  C.E.enter(di);
  C.put(di, s, lat, v);
  whole(C.harm);
};
const pilotAt = (k = 0.85) => pilot(C, S, { prof, k });
/** The picture with the real HUD */
const still = async name => {
  document.querySelectorAll('style').forEach(e => /#hud|visibility|display: ?none/.test(e.textContent) && e.textContent.length < 400 && e.remove());
  for (let i = 0; i < 2; i++) D.menu().hud(C.hud());
  D.rig.snap = true;
  D.frame(0.016, true);
  D.frame(0.016, true);
  await photo(name);
};
const left = () => !road.now && !P.units.some(u => u.duty === 'crew') && C.meet.taken.size === held && !C.hostiles.some(h => h.on && h.constructor.name === 'Mate');
let held = 0;

for (const part of parts) {
  out.push(part.toUpperCase());
  P.clear();
  if (part === 'tow') {
    seat('mari', 'kiko');
    held = C.meet.taken.size;
    for (const [di, s] of [
      [0, 420],
      [1, 500],
      [2, 500],
    ]) {
      road.rested();
      put(di, s, 24);
      C.police.step = () => {};
      pilotAt(0.8);
      const at = b.s;
      road.call('mari');
      if (!road.now) {
        say(false, `tow di ${di}: did not come: ${pops.at(-1)}`);
        continue;
      }
      let wake = 0,
        most = 0,
        out1 = 0,
        where = '',
        first = 0,
        nos = 0;
      const T = run(75, t => {
        pilotAt(0.8);
        const n = road.now;
        if (!n) return (where ||= `${C.road} ${b.s.toFixed(0)} ${b.lat.toFixed(1)}${C.ramps.on ? ' on a slip road' : ''}`, true);
        if (n.phase && !first) first = t;
        if (n.wake > 0.5) ((wake += dt), (most = Math.max(most, C.draft)));
        if (Math.abs(n.m.lat) > n.m.half() + 0.1 && slip.hold(n.m, n.m.road) === undefined) (out1++, (where = `${n.m.road} ${n.m.s.toFixed(0)} ${n.m.lat.toFixed(1)}`));
        return false;
      });
      say(first < 15 && wake > 5 && most > 0.8 && left() && !out1, `tow di ${di}: in front after ${first.toFixed(1)} s, ${wake.toFixed(1)} s in the wake (draft ${most.toFixed(2)}), gone after ${T.toFixed(0)} s, ${out1} steps off the road ${where}`);
      delete C.police.step;
    }
    // what it is worth: 12 s of full gas on the bay, alone and behind him, without the driver letting go
    const fast = {};
    for (const on of [0, 1]) {
      road.rested();
      put(2, 300, 40);
      C.police.step = () => {};
      C.E.traffic.forEach(t => C.drop?.(t));
      if (on) road.call('mari');
      run(on ? 25 : 8, () => {
        pilotAt(0.7);
        C.E.traffic.forEach(t => t.on && C.drop(t));
        return on && road.now?.wake > 0.9;
      });
      let top = 0;
      run(9, () => {
        pilotAt(1.2);
        const r = C.read;
        C.read = () => Object.assign(r(), { gas: 1, brake: 0 });
        C.E.traffic.forEach(t => t.on && C.drop(t));
        top = Math.max(top, b.speed);
      });
      fast[on] = top * 3.6;
      delete C.police.step;
      C.roam();
    }
    say(fast[1] > fast[0] + 5, `tow: full gas on the bay reaches ${fast[0].toFixed(0)} km/h alone, ${fast[1].toFixed(0)} behind her`);
  }
  if (part === 'blocker' || part === 'chase') {
    seat('hideo');
    held = C.meet.taken.size;
    const res = { 0: [0, 0, 0], 1: [0, 0, 0] };
    const tries = part === 'chase' ? runs * 2 : 3;
    for (let i = 0; i < tries; i++) {
      const on = part === 'chase' ? i % 2 : 1,
        di = (part === 'chase' ? i >> 1 : i) % 3;
      C.roam();
      road.rested();
      put(di, 600 + 180 * ((i >> 1) % 4), 24);
      P.sendOut(P.unit(0), C.road, b.s - 32, -2.1, 24, 1);
      P.start(part === 'chase' ? 3 : 2);
      const lost = st.stats.escapes || 0;
      let called = 0,
        heldN = 0,
        t2 = 0,
        blind = 0,
        stuck = 0;
      const T = run(part === 'chase' ? 150 : 45, t => {
        pilotAt(0.84);
        if (on && t > 6 && !called) {
          road.call('hideo');
          if (road.now) called = t;
        }
        const n = road.now;
        if (n?.phase === 1) {
          t2 += dt;
          heldN = Math.max(heldN, n.held || 0);
          if (P.units.some(u => u.duty === 'crew')) blind += dt;
          if (Math.abs(n.m.along()) < 1) stuck += dt;
        }
        return part === 'chase' ? P.state !== 'chase' : called && !road.now;
      });
      const away = (st.stats.escapes || 0) > lost;
      if (part === 'chase') {
        res[on][0]++;
        res[on][1] += away;
        res[on][2] += T;
      } else say(called && t2 > 5 && heldN && left(), `blocker di ${di}: called at ${called.toFixed(1)} s, in their way ${t2.toFixed(1)} s, held ${heldN}, stood still ${stuck.toFixed(1)} s${away ? ', and away' : ''}, over after ${T.toFixed(0)} s`);
      P.clear();
      C.roam();
      say(left(), 'nothing of him is left');
    }
    if (part === 'chase') out.push(`away without him ${res[0][1]} of ${res[0][0]} (${(res[0][2] / res[0][0]).toFixed(0)} s), with him ${res[1][1]} of ${res[1][0]} (${(res[1][2] / res[1][0]).toFixed(0)} s)`);
  }
  if (part === 'fixer') {
    seat('saeko', 'shin');
    held = C.meet.taken.size;
    C.police.step = () => {};
    put(1, 500, 22);
    pilotAt(0.6);
    road.call('saeko');
    say(!road.now, `fixer with nothing to mend: "${pops.at(-1)}"`);
    for (const [di, loyal] of [
      [1, 1],
      [2, 5],
    ]) {
      road.rested();
      Object.assign(st.rise.crew.in.saeko, { st: loyal > 1 ? 3 : 0, km: loyal > 1 ? 60 : 0 });
      put(di, 500, 14);
      pieces.forEach(p => (C.harm[p] = 0.5));
      C.harm.fire = 0.5; // and it burns
      run(0.1);
      road.call('saeko');
      const T = run(40, () => {
        pilotAt(0.35);
        return road.now?.phase;
      });
      const after = Math.max(...pieces.map(p => C.harm[p]));
      say(road.now?.phase && after < 0.3 && (loyal < 5 || after < 0.01) && !C.harm.fire, `fixer at loyalty ${loyal}: mended after ${T.toFixed(1)} s, worst of ${pieces.length} parts 0.50 to ${after.toFixed(2)}, no fire`);
      run(14, () => (pilotAt(0.6), !road.now));
      say(left(), 'she is gone');
      road.call('saeko');
      say(!road.now, `again tonight: "${pops.at(-1)}"`);
    }
    delete C.police.step;
  }
  if (part === 'phone') {
    seat('nao', 'taichi', 'riku');
    held = C.meet.taken.size;
    // spotter: a patrol and a trap
    put(0, 300, 20);
    road.call('nao');
    const heard = new Set();
    run(40, () => {
      pilotAt(0.6);
      road.now?.spy && heard.add(road.now.spy.what);
      P.beat = null;
      if (P.state !== 'calm') P.clear();
    });
    say(heard.size > 0, `spotter heard: ${[...heard].join(', ')}`);
    run(road.now ? road.now.long : 1, () => (pilotAt(0.6), P.state !== 'calm' && P.clear()));
    say(!road.now, 'spotter rang off');
    // scout: to the nearest cat, found
    C.put(3, 500, -2.1, 10, 'hibiya');
    road.call('taichi');
    const g = road.goal;
    say(!!g && !!C.hud().goal && C.fx?.marks !== null, `scout: ${road.now?.at.name} at ${g?.road} ${g?.s}`);
    if (road.now?.at.name === 'A lucky cat') {
      const { CATS } = await import('./js/cats.js');
      const c = CATS.find(c => c.road === g.road && c.s === g.s);
      (st.cats ||= []).push?.(c.id);
      C.put(N.ROAD[c.road].di, c.s, c.lat * 0.4, 0, c.road);
      run(0.5);
      say(!road.now || road.now.k !== 'scout', 'scout is done once it is found');
    }
    // caller: in time, and too late
    C.roam();
    for (const late of [0, 1]) {
      road.rested();
      C.put(3, 500, -2.1, 10, 'hibiya');
      road.call('riku');
      const n = road.now;
      if (!n) {
        say(false, 'caller: ' + pops.at(-1));
        continue;
      }
      const cash = st.cash,
        { road: r, s } = n.goal;
      if (late) {
        n.t = n.long - 0.05;
        run(0.2);
        say(!road.now && st.cash === cash, `caller too late: "${pops.at(-1)}"`);
      } else {
        run(1);
        n.goal.road = C.road; // the drive there is not the test: the place comes here
        n.goal.s = b.s + 3;
        run(0.5);
        say(!road.now && st.cash > cash, `caller in time: +${st.cash - cash} for ${n.long.toFixed(0)} s to ${r} ${s}`);
      }
    }
  }
  if (part === 'key') {
    seat('nao', 'mari', 'riku', 'saeko');
    put(1, 600, 20);
    C.read = () => C.inp;
    const press = sec => {
      C.inp.crew = true;
      run(sec);
      C.inp.crew = false;
      run(0.1);
    };
    run(0.05);
    const a = road.shown;
    press(0.5);
    const c = road.shown,
      ids = CR.members(st);
    say(c === ids[(ids.indexOf(a) + 1) % 4] && !road.now, `held: ${a}, then ${c}, nobody called`);
    for (let i = 0; i < 4 && road.shown !== 'mari'; i++) press(0.5);
    press(0.1);
    say(road.now?.id === 'mari', 'tapped: she comes');
    press(0.1);
    say(road.now?.id === 'mari', 'tapped again: nothing changes');
    const w = document.querySelector('#crewb');
    say(w && !w.hidden, `button: "${w?.getAttribute('aria-label')}"`);
    C.rewind.step?.(dt);
    say(C.rewind.why?.() === 'Not while one of your crew is out' || !!C.rewind.why?.(), `rewind: "${C.rewind.why?.()}"`);
    C.read = read;
  }
  if (part === 'rules') {
    seat('nao', 'mari', 'hideo', 'saeko');
    held = 0;
    put(1, 600, 20);
    road.call('mari');
    run(2, () => pilotAt());
    say(!!road.now, 'tow is out, then an event starts');
    C.start('clock1');
    run(0.5);
    say(!road.now && left(), 'nobody of yours in an event');
    road.call('nao');
    say(!road.now, 'and nobody comes');
    say(document.querySelector('#crewb')?.hidden !== false, 'no button there');
    C.roam();
    road.rested();
    // through a tunnel with him: into the next district, then anywhere else
    put(1, 2250, 28);
    road.call('mari');
    let di = 0;
    const T = run(40, () => (pilotAt(0.8), (di = S.di), !road.now));
    say(di === 2 && (left() || road.now.m.road === C.road), `tow through the tunnel into district ${di}, ${road.now ? 'still with you' : 'gone'} after ${T.toFixed(0)} s`);
    C.roam();
    run(0.05);
    say(left(), 'a new start: gone');
    road.rested();
    put(2, 600, 20);
    road.call('mari');
    run(1, () => pilotAt());
    C.put(0, 700, -2.1, 10);
    say(left(), 'moved away: gone');
    // an ask on the road, paid once
    road.rested();
    st.rise = {};
    CR.join(st, 'mari');
    const cash = st.cash;
    C.rise.parts.crew.hear('chain', { points: 6500, cash: 0, fans: 0 });
    const got = st.cash - cash;
    C.rise.parts.crew.hear('chain', { points: 6500, cash: 0, fans: 0 });
    say(got > 0 && st.cash - cash === got && st.rise.crew.in.mari.st === 1, `her favour done: +${got}, once`);
    // a race for a friend
    const { raceFor } = await import('./js/crew-ui.js');
    Object.assign(st.rise.crew.in.mari, { km: 10 });
    const ev = raceFor('mari');
    C.start(ev);
    say(C.rivals.length === 1, `race for Mari against ${C.rivals[0]?.r.id}, ${ev.dist} m`);
    const was = st.cash,
      r = road.done(ev, true, {}),
      r2 = road.done(ev, true, {});
    say(st.rise.crew.in.mari.st === 2 && r.facts.length === 3 && r2.facts.length === 0, `won: +${st.cash - was}, "${r.lines[0]}"; again pays nothing`);
    C.roam();
    say(reads(st), 'the save reads back whole');
  }
  if (part === 'shots') {
    const all = [
      ['mari', 1, 700, 22, n => n.wake > 0.9],
      ['saeko', 2, 700, 14, n => n.work > 1.5],
      ['nao', 0, 300, 18, n => n.spy && n.spy.d < 300],
      ['riku', 3, 500, 14, n => n.t > 2],
      ['hideo', 1, 700, 24, n => n.phase === 1 && n.t > 3],
    ];
    // a phone: one is enough to see where the button stands
    for (const [id, di, s, v, ready] of 'WHO'.length > 3 ? all.filter(a => 'WHO'.includes(a[0])) : all) {
      seat(id, ...['mari', 'nao', 'hideo'].filter(x => x !== id));
      if (di === 3) C.put(3, s, -2.1, v, 'hibiya');
      else put(di, s, v);
      if (id === 'saeko') C.harm.engine = C.harm.front = 0.5;
      if (id === 'hideo') {
        P.sendOut(P.unit(0), C.road, b.s - 32, -2.1, 24, 1);
        P.start(2);
        run(4, () => pilotAt(0.84));
      }
      road.call(id);
      const T = run(40, () => {
        di < 3 && pilotAt(id === 'saeko' ? 0.35 : 0.7);
        return road.now && ready(road.now);
      });
      out.push(`${id} after ${T.toFixed(1)} s`);
      await still('shot-' + id);
      if (id === 'hideo') {
        // from outside: him, and them behind him
        D.rig.set(9);
        await still('shot-hideo2');
        D.rig.set(0);
      }
      if (P.state !== 'calm') P.clear();
    }
  }
  if (part === 'menu') {
    seat('riku', 'saeko', 'hideo', 'mari');
    Object.assign(st.rise.crew.in.riku, { st: 1, km: 12 });
    Object.assign(st.rise.crew.in.hideo, { st: 2, km: 60 });
    const M = D.menu(),
      key = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k, bubbles: true, cancelable: true })),
      press = k => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k, bubbles: true, cancelable: true })),
      f = () => document.activeElement?.dataset?.k;
    M.open('hub');
    M.go('rise');
    await wait(100);
    M.go('crew');
    await wait(100);
    const a = f();
    press('ArrowRight');
    const c = f();
    press('ArrowDown');
    const d = f();
    say(a === 'seat0' && c === 'seat1' && /^p-/.test(d), `arrows: ${a}, ${c}, ${d}`);
    M.go('crew', 'taichi');
    await wait(60);
    const e = f();
    document.activeElement.click();
    await wait(60);
    say(CR.joined(st).includes('taichi') && !CR.seated(st, 'taichi'), `${e}: Taichi joins and waits, focus ${f()}`);
    document.querySelector('[data-k=sit]').click();
    await wait(60);
    document.querySelector('[data-k=seat2]').click();
    await wait(60);
    say(CR.members(st).join() === 'riku,saeko,taichi,mari', `swapped: ${CR.members(st)}`);
    M.go('crew', { id: 'hideo', last: true });
    await wait(60);
    say(CR.story(st, 'hideo').kind === 'done' && CR.loyalty(st, 'hideo') === 5, 'his story ends, five lamps');
    M.back();
    M.go('crew', 'riku');
    await wait(60);
    say(f() === 'race', `Riku's page opens on ${f()}`);
    say(reads(st), 'the save reads back whole');
    M.close();
  }
}
out.push(out.some(t => t.startsWith('BAD')) ? 'NOT fine' : 'fine');
return out.join('\n');
