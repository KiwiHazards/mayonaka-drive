// node tools/page.mjs OUT page/meet.js [MEETID=meet-roof] : a car meet from inside the game (Shiokaze Parking unless named). Where its marker stands, who comes,
// what they say, "Show yours" and its save, the offers list, the way in being shut, and the drawing cost.
// Real keys, touch, gamepad, fades and twenty visits are tools/meet.mjs. Prints FAIL lines; ends with a count.
const { EVENTS, SHOPS, TRAPS, RIVALS, Career, rivalsFor } = await import('./js/career.js');
const { PLACES } = await import('./js/meet.js');
const ID = 'MEETID'.startsWith('meet-') ? 'MEETID' : 'meet-bay',
  place = PLACES[ID],
  roof = ID === 'meet-roof',
  pier = ID === 'meet-daikoku', // under the Wangan (js/meet-daikoku.js)
  KEY = place.shownKey,
  FIRST = roof ? 2 : 1; // the chapter it opens in
const out = [],
  M = C.meet,
  c = C.career;
let bad = 0;
const ok = (v, what) => {
  out.push((v ? 'ok   ' : 'FAIL ') + what);
  if (!v) bad++;
};
D.shot({ d: 0, s: 478 });
M.next = ID;
c.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.roam();

// ---------- where it is ----------
const spot = SHOPS.find(x => x.id === ID);
const near = [...EVENTS, ...SHOPS, ...TRAPS]
  .filter(x => x !== spot && x.di === spot.di && x.road === spot.road)
  .map(x => [Math.abs(x.s - spot.s), x.id])
  .sort((a, b) => a[0] - b[0]);
if (roof) {
  const G = await import('./js/garageroad.js');
  ok(near.length === 0 || near[0][0] > 26, `nearest other marker ${near[0]?.[1]} is ${near[0]?.[0]} m away: their catches do not meet`);
  ok(spot.s > G.PLACE.roof[0] && spot.s < G.PLACE.roof[1] - 20, `s ${spot.s} is on the roof`);
  ok(!c.welcome(spot), 'not open in chapter 1');
} else if (pier) {
  const K = await import('./js/daikoku.js'),
    [a0, a1] = K.SPOT.aisle[1];
  ok(near.length === 0 || near[0][0] >= 100, `nearest other marker ${near[0]?.[1]} is ${near[0]?.[0]} m away`);
  ok(spot.s > a0 + 20 && spot.s < a1 - 20 && place.s > spot.s && place.s < a1 - 30, `the marker (s ${spot.s}) and the ring (s ${place.s}) are in the aisle before the rest house (${a0} to ${a1})`);
  ok(c.welcome(spot) && spot.far && spot.quiet, 'open from the start, a place of the big map, and tonight’s list sends nobody there');
} else {
  ok(near[0][0] >= 100, `nearest other marker ${near[0][1]} is ${near[0][0]} m away`);
  const len = C.paths[spot.di].len;
  ok(spot.s > 300 + 100 && spot.s < len - 300 - 100, `s ${spot.s} is ${len - 300 - spot.s} m clear of the fork tunnel`);
}

// ---------- who comes ----------
const boss = EVENTS.filter(e => e.boss).sort((a, b) => a.chapter - b.chapter);
const toChapter = n => {
  c.state.done = {};
  for (const b of boss.slice(0, n - 1)) c.state.done[b.id] = { medal: 'gold', best: 60 };
};
let worst = { calls: 0, tris: 0 };
const r = D.pipe.r;
for (let ch = FIRST; ch <= 5; ch++) {
  toChapter(ch);
  let lo = 99,
    hi = 0,
    rare = 0,
    clash = 0,
    stranger = 0;
  const seen = new Set();
  const about = new Set();
  for (let n = 1; n <= ch; n++) rivalsFor(n).forEach(id => about.add(id));
  if (roof) about.add('shin'); // his roof
  let host = 0;
  for (let seed = 0; seed < 60; seed++) {
    M.seed = seed * 7919 + ch;
    M.enter();
    const others = M.list.slice(1);
    lo = Math.min(lo, others.length);
    hi = Math.max(hi, others.length);
    if (others.some(x => x.rare)) rare++;
    if (others.some(x => x.id === 'shin')) host++;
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
  if (roof) ok(host === 60, `chapter ${ch}: Shin is there every time`);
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
if (roof) {
  const own = Object.values(place.talk).flatMap(t => Object.values(t)),
    bay = Object.values(PLACES['meet-bay'].talk).flatMap(t => Object.values(t));
  ok(own.length === 24 && !own.some(l => bay.includes(l)), 'the drifters say nothing here that they say at the bay');
  c.state.shadow = { h: {} };
  M.gossiped = false;
  let told = 0;
  for (let seed = 0; seed < 40; seed++) {
    M.leave();
    C.roam();
    M.seed = seed;
    M.enter();
    told += M.list.filter(y => y.line === place.gossip.line).length;
  }
  delete c.state.shadow;
  ok(told === 1, `the driver without a name is talked about once: ${told} in 40 visits`);
  M.leave();
  C.roam();
  M.seed = 11;
  M.enter();
}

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
const bet = id => M.offers.find(o => o.id === 'challenge').label(id);
ok((place.loop ? /^Loop race · ¥[\d,]+$/ : /^Challenge · ¥[\d,]+$/).test(bet('nao')), 'the challenge shows its prize: ' + bet('nao'));
M.offers.pop();
D.menu().close();
M.leave();
C.roam();

// ---------- a tandem, from the roof ----------
{
  const tandem = id => M.offers.find(o => o.id === 'tandem').when(id);
  M.enter();
  if (roof) {
    toChapter(2);
    ok(tandem('nao') && !tandem('shin') && !tandem('jun'), 'chapter 2: Nao will tandem, Shin not yet');
    toChapter(4);
    ok(tandem('nao') && tandem('shin'), 'chapter 4: Shin too');
    toChapter(2);
  } else ok(!['nao', 'shin', 'kaoru'].some(tandem), 'no tandem offered at the bay');
  M.leave();
  C.roam();
}

// ---------- show yours, and the save ----------
const plain = JSON.stringify(new Career({ cash: 5, stats: { km: 3 } }));
ok(!plain.includes(`"${KEY}"`), 'a save without the field loads without it');
ok(
  [-1, 'x', null, {}].every(v => new Career({ [KEY]: v, stats: { km: 3 } }).state[KEY] === undefined),
  'bad values are dropped',
);
ok(new Career({ [KEY]: 1e9, stats: { km: 3 } }).state[KEY] === 3, 'a value from the future is pulled back to now');
delete c.state.shown;
delete c.state.shownRoof;
delete c.state.shownPier;
const other = ID === 'meet-bay' ? 'shownRoof' : 'shown';
c.state[other] = 100; // shown at the other meet just now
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
ok(reload.state[KEY] === 100 && reload.state[other] === 100, 'nor by reloading: kept in the save');
c.state.stats.km = 109.9;
ok(!M.canShow(), 'not after 9.9 km');
c.state.stats.km = 110;
ok(M.canShow(), 'again after 10 km');
ok(c.state[other] === 100, 'each meet counts for itself');
const stock = w.fans;
c.car.parts = { engine: 3, turbo: 3, gearbox: 3, tyres: 3, suspension: 3, brakes: 3, weight: 3, aero: 3, nitro: 3 };
ok(M.work().fans > stock && M.work().fans <= 270, `a full build is worth ${M.work().fans} (this one ${stock})`);
if (roof) {
  const base = M.work().fans;
  c.car.look = { ...c.car.look, paint: 1 };
  const loud = M.work().fans;
  const tale = c.car.tale;
  c.car.tale = { ...tale, w: [400, 30, 12, 0] };
  const worn = M.work().fans;
  c.car.tale = tale;
  ok(loud > base && worn > loud, `loud paint and wear count here: ${base}, ${loud}, ${worn}`);
  c.car.parts = {};
  c.car.look = { ...c.car.look, paint: 0 };
}
c.car.parts = {};
M.leave();
C.roam();

// ---------- the way in ----------
toChapter(2);
C.put(spot.di, spot.s, roof ? -2.1 : -5.4, 0, spot.road);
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
document.querySelector(`[data-k="ev-${ID}"]`)?.click();
const info = document.querySelector('.cm-info')?.textContent || '';
ok(info.includes(spot.name) && info.includes(spot.jp), 'on the map with both names');
ok(!/Open (garage|dealer)/.test(info) && /Drive there/.test(info), 'it is driven to, not opened from the map');
D.menu().close();

// ---------- not while an event of the garage runs ----------
{
  C.start('climb2');
  C.put(5, spot.s, -2.1, 0);
  C.body.u = 0;
  C.mode = 'run';
  C.look();
  let asked = 0;
  const was = C.E.meet;
  C.E.meet = () => asked++;
  C.action();
  C.E.meet = was;
  ok(!asked && !M.on && !C.spots.some(x => x.kind === 'meet'), 'no marker and no way in during a climb');
  C.roam();
}
// ---------- nothing left in the way ----------
M.enter();
M.leave();
C.roam();
ok(
  Object.values(M.sets).every(x => !x.group.visible) && C.E.worlds()[3]?.low?.visible !== false,
  'gone when you leave: nothing of it on the roof or missing from the streets',
);

// ---------- what it costs to draw (limits 350 calls at the bay, 300 on the roof, 1 M triangles) ----------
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
ok(most === 8 && worst.calls <= (roof ? 300 : 350) && worst.tris <= 1e6, `fullest meets (8 cars): ${worst.calls} calls, ${(worst.tris / 1e6).toFixed(2)} M triangles`);
if (pier) {
  // the rows: a cheap mesh of parked cars, different each night, and gone with the place
  const count = [];
  for (let seed = 0; seed < 12; seed++) {
    M.seed = seed;
    M.enter();
    count.push(M.parked);
    M.leave();
    C.roam();
  }
  const rows = M.sets[ID].group.children.filter(o => o.name === 'rows');
  ok(Math.min(...count) >= 24 && Math.max(...count) <= 32 && new Set(count).size > 2 && rows.length === 1, `the rows hold ${Math.min(...count)} to ${Math.max(...count)} parked cars over twelve nights, in one mesh`);
  ok(count.every(n => n + 8 >= 32) && Math.max(...count) + 8 === 40, `with a full ring that is ${Math.min(...count) + 8} to ${Math.max(...count) + 8} cars in sight`);
  // away from the pier, it is taken down and the meet with it
  const before = D.places.memory();
  C.put(2, 1500, -5.4, 0);
  D.places.drop(8);
  const after = D.places.memory();
  ok(!M.sets[ID] && !D.world[8], `taken down with the pier: nothing of the meet is kept (${before.geometries} to ${after.geometries} geometries, ${before.textures} to ${after.textures} textures)`);
  M.enter();
  ok(M.on && M.sets[ID]?.group.visible && M.list.length >= 6, 'and built again at the next visit');
  M.leave();
  C.roam();
}
out.push(bad ? bad + ' FAILED' : 'all passed');
return out.join('\n');
