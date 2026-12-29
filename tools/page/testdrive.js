// Test drives in the game. PORT=8520 node tools/page.mjs OUT page/testdrive.js PART=all|stills [W H from the environment; TOUCH=1 for a phone]
// all: every car at the dealer driven and timed out, brought back by key, button and the pause menu, ended from outside; after each,
// your car, the counts, the money and the save are as before; no event starts meanwhile. stills: the dealer, the drive, the line after.
const { CAR_IDS, ALL3 } = await import('./js/career.js'),
  { LOT_IDS } = await import('./js/lot.js'),
  { HULL } = await import('./js/crash.js'),
  part = 'PART',
  b = C.body;
await D.startCampaign();
for (let i = 0; i < 300 && !D.world[3]; i++) await new Promise(r => setTimeout(r, 100));
document.querySelectorAll('style').forEach(s => s.textContent.includes('#deck,#title') && s.remove());
C.career.pickStarter('tsubame');
const state = C.career.state;
state.cash = 9e6;
C.career.buyPart('tsubame', 'engine');
C.career.buyPart('tsubame', 'nitro');
C.career.setLook('tsubame', { paint: 3, wheels: 1, wing: 1, glow: 0 });
D.menu().close();
C.roam();
S.run = true;
document.body.classList.add('driving', 'ready');
C.put(0, 500, -5.4, 0);
C.fit();
C.E.shop('dealer'); // once, so that later fades happen at once
await new Promise(r => setTimeout(r, 2500));
const $ = q => document.querySelector(q),
  out = [],
  bad = [];
const ok = (x, m) => x || bad.push(m);
const hud = () => {
  D.menu().hud(C.mode === 'show' || D.menu().isOpen ? null : C.tdrive.dress(C.jump.dress(C.hud())));
  $('#kmh').textContent = Math.round(S.v * 3.6);
};
/** Everything of yours that a drive could touch */
const mine = () =>
  JSON.stringify({
    state: C.career.state,
    spec: b.spec,
    hull: [b.width, b.length, b.off],
    nitro: b.nitro,
    hero: D.useCar && C.E.hero().id, // which car, not which model: one not shown for a while is let go and built again (js/fleet.js)
    tale: C.tale.empty,
    skill: C.skill,
    police: [C.police.state, C.police.heat],
    ret: C.ret && { ...C.ret, s: Math.round(C.ret.s), lat: Math.round(C.ret.lat) },
    saved: localStorage['mayonaka.campaign'] && JSON.parse(localStorage['mayonaka.campaign']).cars,
  });
/** What differs, for the report */
const differs = (a, z) => {
  const x = JSON.parse(a),
    y = JSON.parse(z);
  return Object.keys(x)
    .filter(k => JSON.stringify(x[k]) !== JSON.stringify(y[k]))
    .map(k => `${k}: ${JSON.stringify(x[k]).slice(0, 200)} / ${JSON.stringify(y[k]).slice(0, 200)}`)
    .join('; ');
};
const click = k => {
  const el = $(`#menus [data-k="${k}"]`);
  ok(el, 'no button ' + k);
  el?.click();
  return !!el;
};
/** Stop at Harbour Motors from a place in Roppongi, with that car's row open */
const openRow = id => {
  D.menu().close();
  if (C.mode !== 'roam') C.roam();
  C.ret = null;
  C.put(0, 500, -5.4, 0);
  C.fit();
  C.E.shop('dealer');
  if (!$(`#menus [data-k="row-${id}"]`)) for (const g of document.querySelectorAll('#menus [data-k^="group-"]')) if (!$(`#menus [data-k="row-${id}"]`)) g.click(); // only the open group's cars are on the page (js/dealer.js)
  if (!$(`#menus .cm-acc.open [data-k="row-${id}"]`)) click('row-' + id);
};
/** A driver who holds the gas and stays in the lane */
const read0 = C.read.bind(C);
const driver = (gas = 1, weave = 0) => {
  C.read = () => {
    const face = Math.cos(b.psi) < 0 ? -1 : 1,
      err = Math.atan2(Math.sin(b.psi - (face < 0 ? Math.PI : 0)), Math.cos(b.psi - (face < 0 ? Math.PI : 0))),
      want = -face * 2.1;
    return { ...read0(), steer: Math.max(-1, Math.min(1, (want - b.lat) * face * 0.08 - err * 2.2)) + weave, gas, brake: 0 };
  };
};
const start = id => {
  openRow(id);
  const before = mine();
  click('test');
  return before;
};
const back = (id, before, how) => {
  C.read = read0;
  ok(!C.tdrive.on, how + ': still on');
  ok(C.mode === 'show', how + ': not in the shop, ' + C.mode);
  ok(D.menu().screen === 'dealer', how + ': screen ' + D.menu().screen);
  ok($('#menus .cm-acc.open')?.textContent.includes('The salesman:'), how + ': no line from the salesman');
  ok($(`#menus .cm-acc.open [data-k="test"]`), how + ': not open on the car');
  const after = mine();
  ok(after === before, how + ' ' + id + ': ' + differs(before, after));
  // leaving the shop: your own car, where you were
  click('back');
  ok(C.mode === 'roam' && S.di === 0 && Math.abs(b.s - 500) < 2, `${how}: left the shop to ${C.mode} ${S.di} ${b.s.toFixed(0)}`);
  ok(b.width === HULL.tsubame[1] && C.E.hero() === D.useCar('tsubame'), how + ': not your car');
};

if (part === 'all') {
  C.career.chapter = () => 5; // the whole lot is in
  const others = [...CAR_IDS, ...LOT_IDS].filter(id => !C.career.owns(id));
  for (const id of others) {
    openRow(id);
    const before = mine();
    click('test');
    if (!C.tdrive.on) {
      bad.push('no test drive of ' + id);
      continue;
    }
    ok(C.tdrive.car === id && C.mode === 'roam' && S.di === 2, `${id}: ${C.tdrive.car} ${C.mode} ${S.di}`);
    ok(b.width === HULL[id][1] && b.length === HULL[id][0], id + ': not its size');
    ok(!C.idle, id + ': something could start');
    ok(!C.jump.begin() && !C.E.meet?.length, id + ': a jump could start');
    const km = state.stats.km,
      top = state.stats.topKmh,
      s0 = b.s;
    driver(1);
    // ninety seconds: under way at 30, sideways for a while, the rest on the throttle
    let frames = 0;
    step(30, {}, () => frames++);
    const travelled = C.tdrive.seen.top;
    hud();
    ok(['1:00', '1:01'].includes($('#testdrive:not([hidden]) b')?.textContent), `${id}: clock ${$('#testdrive b')?.textContent}`);
    ok(state.stats.km === km && state.stats.topKmh === top, id + ': distance counted');
    step(58);
    ok(C.tdrive.on && C.tdrive.left < 3, id + ': left ' + C.tdrive.left);
    step(4);
    out.push(`${id}: top ${Math.round(travelled)} km/h, walls ${C.tdrive.seen.walls} cars ${C.tdrive.seen.cars}, "${$('#menus .cm-said')?.textContent}"`);
    back(id, before, 'time');
  }
  // brought back early: the key (Enter), the button, the pause menu
  const id = others[0];
  for (const how of ['key', 'button', 'menu']) {
    openRow(id);
    const before = mine();
    click('test');
    driver(1);
    step(0.3);
    if (how === 'key') {
      C.action();
      ok(C.tdrive.on, 'the press that started it ended it');
    }
    step(6);
    hud();
    if (how === 'key') C.action(); // what Enter does (a fade never ends without the loop, and main.js takes no key during one)
    else if (how === 'button') $('#testdrive button').click();
    else {
      D.menu().open('hub');
      ok(D.menu().screen === 'testing', 'the pause menu is ' + D.menu().screen);
      D.menu().open('map');
      ok(D.menu().screen === 'testing', 'the map is ' + D.menu().screen);
      click('quit');
    }
    step(0.2);
    back(id, before, how);
  }
  // a crash costs nothing
  {
    openRow(id);
    const before = mine();
    click('test');
    driver(1);
    step(6);
    C.read = () => ({ ...read0(), gas: 1, steer: 1 });
    step(5, {}, () => C.clearTraffic()); // nobody in the way: it is the wall that is wanted
    ok(C.tdrive.seen.walls > 0, 'no wall was hit');
    ok(C.tale.empty && !C.skill, 'the crash was written down');
    out.push(`crash: walls ${C.tdrive.seen.walls} cars ${C.tdrive.seen.cars}`);
    C.tdrive.finish();
    ok($('#menus .cm-said')?.textContent.includes('wall'), 'he does not mention the wall');
    back(id, before, 'crash');
  }
  // ended from outside: travel, and leaving the campaign's road
  {
    openRow(id);
    const before = JSON.parse(mine());
    click('test');
    driver(1);
    step(5);
    C.read = read0;
    C.put(0, 700, -5.4, 0);
    ok(!C.tdrive.on, 'put elsewhere: still on');
    const after = JSON.parse(mine());
    for (const k of ['state', 'spec', 'hull', 'nitro', 'tale', 'saved'])
      ok(JSON.stringify(before[k]) === JSON.stringify(after[k]), 'put elsewhere: ' + k);
    ok(C.E.hero() === D.useCar('tsubame'), 'put elsewhere: not your car');
    openRow(id);
    click('test');
    step(2);
    C.leaveMode();
    ok(!C.tdrive.on, 'campaign left: still on');
    ok(JSON.stringify(JSON.parse(mine()).state) === JSON.stringify(before.state), 'campaign left: the save');
    ok(b.width === before.hull[0], 'campaign left: the car');
  }
  out.push(bad.length ? 'FAILED\n' + bad.join('\n') : 'test drives: all right');
  return out.join('\n');
}

// stills
state.cash = 9e6;
const size = `${innerWidth}x${innerHeight}`;
openRow('suisei');
await new Promise(r => setTimeout(r, 600));
D.frame(0.016, true);
await photo('dealer-' + size);
click('test');
driver(1);
step(7);
hud();
D.frame(0.016, true);
await photo('drive-' + size);
C.tdrive.finish();
await new Promise(r => setTimeout(r, 600));
D.frame(0.016, true);
await photo('after-' + size);
return 'stills ' + size;
