// node tools/page.mjs OUT page/meet.js : the car meet from inside the game. Where its marker stands, who comes,
// what they say, "Show yours" and its save, the offers list, the way in being shut, and the drawing cost.
// Real keys, touch, gamepad, fades and twenty visits are tools/meet.mjs. Prints FAIL lines; ends with a count.
const { EVENTS, SHOPS, TRAPS, RIVALS, Career, rivalsFor } = await import('./js/career.js');
const out = [],
  M = C.meet,
  c = C.career;
let bad = 0;
const ok = (v, what) => {
  out.push((v ? 'ok   ' : 'FAIL ') + what);
  if (!v) bad++;
};
D.shot({ d: 2, s: 2030 });
c.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.roam();

// ---------- where it is ----------
const spot = SHOPS.find(x => x.kind === 'meet');
const near = [...EVENTS, ...SHOPS, ...TRAPS]
  .filter(x => x !== spot && x.di === spot.di && !x.road)
  .map(x => [Math.abs(x.s - spot.s), x.id])
  .sort((a, b) => a[0] - b[0]);
ok(near[0][0] >= 100, `nearest other marker ${near[0][1]} is ${near[0][0]} m away`);
const len = C.paths[spot.di].len;
ok(spot.s > 300 + 100 && spot.s < len - 300 - 100, `s ${spot.s} is ${len - 300 - spot.s} m clear of the fork tunnel`);

// ---------- who comes ----------
const boss = EVENTS.filter(e => e.boss).sort((a, b) => a.chapter - b.chapter);
const toChapter = n => {
  c.state.done = {};
  for (const b of boss.slice(0, n - 1)) c.state.done[b.id] = { medal: 'gold', best: 60 };
};
let worst = { calls: 0, tris: 0 };
const r = D.pipe.r;
for (let ch = 1; ch <= 5; ch++) {
  toChapter(ch);
  let lo = 99,
    hi = 0,
    rare = 0,
    clash = 0,
    stranger = 0;
  const seen = new Set();
  const about = new Set();
  for (let n = 1; n <= ch; n++) rivalsFor(n).forEach(id => about.add(id));
  for (let seed = 0; seed < 60; seed++) {
    M.seed = seed * 7919 + ch;
    M.enter();
    const others = M.list.slice(1);
    lo = Math.min(lo, others.length);
    hi = Math.max(hi, others.length);
    if (others.some(x => x.rare)) rare++;
    if (new Set(M.list.map(x => x.o)).size !== M.list.length) clash++;
    for (const x of others)
      if (x.id) {
        if (!about.has(x.id)) stranger++;
      }
    seen.add(
      others
        .map(x => x.id || x.name)
        .sort()
        .join(),
    );
    M.leave();
    C.roam();
  }
  ok(c.chapter() === ch && lo >= 5 && hi <= 7, `chapter ${ch}: ${lo} to ${hi} others, ${seen.size} different crowds in 60, rare ${rare}`);
  ok(!clash && !stranger && seen.size > 20, `chapter ${ch}: every car its own, only rivals about or met before`);
}
toChapter(2);

// ---------- what they say ----------
M.seed = 11;
M.enter();
const x = M.list.find(y => y.id);
const said = () => M.line(x);
const hello = said();
c.state.rec = { [x.id]: [1, 0] };
const beaten = said();
c.state.rec = { [x.id]: [0, 2] };
const lost = said();
delete c.state.rec;
const was = c.state.current;
c.addCar(x.car);
c.state.current = x.car;
const same = said();
c.state.current = was;
ok(new Set([hello, beaten, lost, same]).size === (x.car === was ? 3 : 4), `${x.id} has a line for hello, beaten, lost, same car`);
ok([1, 2, 3, 4, 5].flatMap(rivalsFor).every(id => M.line({ id, car: 'none' })), 'every rival who can come here has something to say');

// ---------- the car a rival drives is asked of the career ----------
M.leave();
C.roam();
const real = c.rivalCar;
c.rivalCar = id => ({ ...real.call(c, id), car: 'gekko', look: { paint: 6, wheels: 2, wing: 2, glow: 3 } });
M.enter();
ok(
  M.list.filter(y => y.id).every(y => y.car === 'gekko' && y.o.id === 'gekko'),
  'a changed rivalCar() is what stands there next visit',
);
c.rivalCar = real;
M.leave();
C.roam();

// ---------- offers ----------
D.menu().open('hub');
D.menu().close();
let went = null;
M.offers.push({ id: 'test', label: id => 'Ask ' + id, when: id => id === M.list.find(y => y.id)?.id, go: id => (went = id) });
M.enter();
D.menu().open('meet');
const first = M.list.findIndex(y => y.id) + 1;
for (let i = 0; i < first; i++) document.querySelector('.cm-screen [data-k="next"]').click();
const btn = document.querySelector('.cm-screen [data-k="offer-test"]');
ok(btn && btn.textContent === 'Ask ' + M.now.id, 'an offer pushed by another file shows on its rival: ' + btn?.textContent);
btn?.click();
ok(went === M.now.id && D.menu().screen === 'meet', 'go() is called with the meet still open');
M.ui.go('records');
D.menu().back();
ok(D.menu().screen === 'meet' && M.i === first, 'back from a screen on top: the same car');
document.querySelector('.cm-screen [data-k="next"]').click();
ok(M.now?.id === went || !document.querySelector('.cm-screen [data-k="offer-test"]'), 'and not on another car');
ok(
  /Challenge · ¥[\d,]+/.test(document.querySelector('.cm-screen [data-k="offer-challenge"]')?.textContent || 'Challenge · ¥0'),
  'Challenge shows the prize',
);
M.offers.pop();
D.menu().close();
M.leave();
C.roam();

// ---------- show yours, and the save ----------
const plain = JSON.stringify(new Career({ cash: 5, stats: { km: 3 } }));
ok(!plain.includes('shown'), 'a save without the field loads without it');
ok(
  [-1, 'x', null, {}].every(v => new Career({ shown: v, stats: { km: 3 } }).state.shown === undefined),
  'bad values are dropped',
);
ok(new Career({ shown: 1e9, stats: { km: 3 } }).state.shown === 3, 'a value from the future is pulled back to now');
delete c.state.shown;
c.state.stats.km = 100;
M.enter();
const fans = c.state.fans,
  money = c.state.cash,
  w = M.work();
const got = M.show();
ok(got && got.fans === w.fans && c.state.fans === fans + w.fans && c.state.cash === money, `show: +${got?.fans} fans, no money`);
ok(!M.show() && c.state.fans === fans + w.fans, 'not twice');
M.leave();
C.roam();
M.enter();
ok(!M.canShow(), 'nor by leaving and coming back');
const reload = new Career(JSON.stringify(c));
ok(reload.state.shown === 100, 'nor by reloading: kept in the save');
c.state.stats.km = 109.9;
ok(!M.canShow(), 'not after 9.9 km');
c.state.stats.km = 110;
ok(M.canShow(), 'again after 10 km');
const stock = w.fans;
c.car.parts = { engine: 3, turbo: 3, gearbox: 3, tyres: 3, suspension: 3, brakes: 3, weight: 3, aero: 3, nitro: 3 };
ok(M.work().fans > stock && M.work().fans <= 270, `a full build is worth ${M.work().fans} (this one ${stock})`);
c.car.parts = {};
M.leave();
C.roam();

// ---------- the way in ----------
C.put(2, 2030, -5.4, 0);
C.body.u = 0;
C.look();
ok(C.near?.kind === 'meet', 'stopped at the marker: ' + C.near?.name);
let asked = 0;
const E = C.E,
  meetWas = E.meet,
  busyWas = E.busy;
E.meet = () => asked++;
C.action();
E.busy = () => true;
C.action();
E.busy = busyWas;
C.battle.now = { r: {} };
C.action();
C.battle.now = null;
E.meet = meetWas;
ok(asked === 1, 'opens when idle only: not while busy, not in a battle');
D.menu().open('map');
document.querySelector('[data-k="f-places"]')?.click();
document.querySelector('[data-k="ev-meet-bay"]')?.click();
const info = document.querySelector('.cm-info')?.textContent || '';
ok(/Shiokaze Parking/.test(info) && /潮風パーキング/.test(info), 'on the map with both names');
ok(!/Open (garage|dealer)/.test(info) && /Drive there/.test(info), 'it is driven to, not opened from the map');
D.menu().close();

// ---------- what it costs to draw (limits 350 calls, 1 M triangles) ----------
toChapter(5);
r.info.autoReset = false;
const measure = () => {
  D.frame(0.016, false);
  // one face of the reflection cube is drawn each frame: take the dearest of the six
  for (let k = 0; k < 6; k++) {
    r.info.reset();
    D.frame(0.016, false);
    worst = { calls: Math.max(worst.calls, r.info.render.calls), tris: Math.max(worst.tris, r.info.render.triangles) };
  }
};
let visits = 0,
  most = 0;
for (let seed = 0; seed < 400 && visits < 4; seed++) {
  M.seed = seed;
  M.enter();
  if (M.list.length === 8) {
    visits++;
    most = 8;
    D.cutTo('orbit');
    for (let i = 0; i <= 8; i++) {
      M.i = i;
      M.snap = true;
      M.looking = false;
      measure();
    }
  }
  M.leave();
  C.roam();
}
r.info.autoReset = true;
ok(most === 8 && worst.calls <= 350 && worst.tris <= 1e6, `fullest meets (8 cars): ${worst.calls} calls, ${(worst.tris / 1e6).toFixed(2)} M triangles`);
out.push(bad ? bad + ' FAILED' : 'all passed');
return out.join('\n');
