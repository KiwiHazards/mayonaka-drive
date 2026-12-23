// PORT=8123 node tools/page.mjs OUT page/ghost-edges.js : ghost races at the edges. The gap on the loop and in the city, quit and retry,
// the switch and its line on the event card, events that get none, corrupt and full storage, leaving the campaign.
window.keepui = true;
const G = await import('./js/ghost.js'),
  N = await import('./js/net.js'),
  { EVENTS } = await import('./js/career.js'),
  { profile } = await import('./js/drive.js'),
  { router } = await import('./tools/router.js');
window.D_ = D;
eval(PILOT);
let bad = 0;
const out = [],
  ok = (c, m) => {
    if (!c) bad++;
    out.push((c ? 'ok    ' : 'FAIL  ') + m);
  };
localStorage.removeItem('mayonaka.ghosts');
localStorage.removeItem('mayonaka.ghost');
D.shot({ d: 0, s: 478 });
D.enter(3, 'chuo');
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.E.pop = () => {};
let res = null;
C.E.showResults = (e, r) => (res = r);
const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 }),
  read = C.read.bind(C);
/** Drive an event. hold: seconds standing still after the start. stop: event time to stop at */
function drive(id, { hold = 0, top = 34, stop = 1e9, every } = {}) {
  const e = EVENTS.find(e => e.id === id);
  C.read = read;
  C.roam();
  res = null;
  C.start(id);
  C.ev = { ...C.ev, traffic: 0 };
  const auto = e.road ? router(D, C, S, N, top, false) : null;
  let set = false;
  const theirs = auto && C.read; // the router took over the controls: give them back after standing
  for (let t = 0; t < 420 && !res && C.time < stop; t += 1 / 60) {
    if (C.mode === 'run' && C.time < hold) C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 1, hand: 0, nos: 0 });
    C.update(1 / 60);
    if (theirs && C.time >= hold) C.read = theirs;
    if (C.time >= hold) {
      if (auto) {
        if (C.mode === 'run' && !set) set = auto.trip(e.to);
        auto.tick();
      } else window.pilot(C, S, { prof });
    }
    every?.();
  }
  return res;
}
const cars = () => C.E.scene.children.length,
  stored = () => localStorage['mayonaka.ghosts'];

for (const [id, name] of [
  ['clock1', 'loop'],
  ['city1', 'city'],
  ['city4', 'city through the tunnel'],
]) {
  if (id === 'city4') C.career.owns('suisei') || C.career.addCar('suisei');
  // the first run's own clock at every metre of the way, to check the gap against
  const way = [],
    v = () => (C.ev.road ? C.dist - C.left : C.gone);
  const first = drive(id, { every: () => C.mode === 'run' && (!C.ev.road || C.leftT === 0.25) && way.push([v(), C.time]) });
  const when = x => way.find(w => w[0] >= x)?.[1];
  let off = 0;
  ok(first?.ghost?.saved && G.load(id), `${name}: first run is kept (${first?.ghost?.time.toFixed(2)} s)`);
  // stand for two seconds, then drive the same way: behind by about two seconds all the way
  const gaps = [];
  let last = null,
    changes = 0;
  const second = drive(id, {
    hold: 2,
    every: () => {
      if (C.ghost.label !== last) {
        last = C.ghost.label;
        changes++;
        if (last) {
          gaps.push([+C.time.toFixed(1), last.text]);
          const t = when(C.ev.road ? C.dist - C.left : C.gone);
          if (t !== undefined) off = Math.max(off, Math.abs(+last.text.replace('−', '-').replace('±', '') - (C.time - t)));
        }
      }
    },
  });
  if (!second?.ghost) return out.join("\n") + `\n${id} second: ${JSON.stringify(second)} mode ${C.mode} t ${C.time} road ${C.road} s ${C.body.s}`;
  ok(off < 0.3, `${name}: the gap is within ${off.toFixed(2)} s of the first run's own clock at the same place`);
  const s = gaps.map(g => +g[1].replace('−', '-').replace('±', '')),
    mid = [...s].sort((a, b) => a - b)[s.length >> 1];
  ok(mid > 1 && mid < 3.5 && s.every(x => x > -1 && x < 5), `${name}: started 2 s late, gap middle ${mid} s, from ${Math.min(...s)} to ${Math.max(...s)}; ${(changes / C.time).toFixed(1)} changes a second`);
  ok(second.ghost.was && second.ghost.time > second.ghost.was && !second.ghost.saved, `${name}: a slower run does not replace it (${(second.ghost.time - second.ghost.was).toFixed(2)} s behind)`);
}

// quit and retry, many times
drive('clock1', { stop: 3 });
const n0 = cars(),
  kept = stored();
for (let i = 0; i < 25; i++) {
  drive(i % 2 ? 'clock1' : 'city1', { stop: 1 });
  C.roam();
}
ok(cars() === n0 && stored() === kept, `25 quits and retries: ${n0} things in the scene before, ${cars()} after, storage untouched`);
ok(!C.ghost.car && !C.ghost.label && Object.values(C.ghost.pool).every(h => !h.group.visible), 'after quitting no ghost is left on the road');

// a best time set in a barn find: the ghost is its model
{
  const all = JSON.parse(stored());
  all.clock1.car = 'find-tsubame';
  localStorage['mayonaka.ghosts'] = JSON.stringify(all);
  drive('clock1', { stop: 2 });
  ok(C.ghost.car && C.ghost.car === C.ghost.pool.tsubame, 'a found car has a ghost, drawn as its model');
  localStorage['mayonaka.ghosts'] = kept;
  C.roam();
}

// only timed events
for (const id of ['race3', 'drift1', 'tofu1', 'city2', 'city3', 'duel1']) {
  C.roam();
  C.start(id);
  step(5, { gas: true });
  ok(!C.ghost.run && !C.ghost.on && !C.hud().ghost, `${id}: no ghost`);
}
C.read = read;

// the card and its switch
C.roam();
const menu = D.menu();
menu.event('clock1');
const row = () => document.querySelector('.cm-ghost'),
  sw = v => document.querySelector(`[data-k="ghost-${v}"]`),
  on = v => sw(v)?.getAttribute('aria-pressed') === 'true';
ok(/Your car drives \d:\d\d\.\d\d/.test(row()?.textContent) && on('own') && sw('gold') && sw('off'), `card reads "${row()?.textContent}"`);
sw('off').click();
ok(on('off') && localStorage['mayonaka.ghost'] === '0', 'switched off, and remembered');
menu.close();
drive('clock1', { stop: 8 });
ok(!C.ghost.run && !C.hud().ghost && C.ghost.on, 'off: no ghost car and no gap, the run is still recorded');
menu.event('clock1');
sw('own').click();
ok(on('own') && localStorage['mayonaka.ghost'] === '1', 'switched on again');
menu.event('race3');
ok(!row(), 'no line on a race card');
menu.event('clock2');
ok(on('gold') && !sw('own'), 'no run yet: gold, and no button for your best');
menu.close();

// a run that fails leaves nothing
localStorage.removeItem('mayonaka.ghosts');
C.roam();
C.start('city1');
step(5);
C.end(false, 'Out of time');
ok(!stored(), 'a failed run is not kept');

// bad data and a full or blocked browser
for (const junk of ['{', 'null', '{"clock1":{"p":1,"n":3000,"t":50,"car":"tsubame","d":"!!"}}', '{"clock1":{"p":1,"n":3000,"t":50,"car":"nothing","d":"AAAA"}}']) {
  localStorage['mayonaka.ghosts'] = junk;
  const r = drive('clock1', { stop: 6 });
  ok(C.mode === 'run' && C.ghost.gold, `junk "${junk.slice(0, 40)}": the event runs with the gold ghost instead`);
}
const real = Object.getOwnPropertyDescriptor(window, 'localStorage');
Object.defineProperty(window, 'localStorage', {
  configurable: true,
  get: () => {
    throw new Error('blocked');
  },
});
const b = drive('clock1');
ok(b?.ghost && !b.ghost.saved && b.medal !== undefined, 'blocked storage: the run finishes and pays as usual');
menu.event('clock1');
ok(row() && !sw('own') && menu.isOpen, 'blocked storage: the card opens, with gold only');
menu.close();
Object.defineProperty(window, 'localStorage', real);

// leaving the campaign
drive('clock1');
drive('clock1', { stop: 6 });
const h = C.ghost.car;
C.leaveMode();
ok(h && !h.group.visible && !C.ghost.car, 'leaving the campaign hides it');
out.push(bad ? `${bad} FAILED` : 'all passed');
return out.join('\n');
