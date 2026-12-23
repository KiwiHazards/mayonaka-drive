// PORT=8123 node tools/page.mjs OUT page/joined.js [NIGHTS="['clear','fog']"] : features built apart, together. A changing night, then a garage and a meet, and the
// night again; a found car in the workshop, on the look screen and at a pink slip; a barn find that waits for a battle to end.
const F = await import('./js/finds.js'),
  L = await import('./js/slips.js'),
  { U } = await import('./js/kit.js'),
  c = C.career,
  bad = [],
  out = [],
  ok = (v, what) => (out.push((v ? 'ok   ' : 'FAIL ') + what), v || bad.push(what), v),
  wait = ms => new Promise(r => setTimeout(r, ms)),
  click = k => {
    const b = document.querySelector(`#menus [data-k="${k}"]`);
    b?.click();
    return !!b;
  },
  sky = () => JSON.stringify([U.uAmb.value, U.uSky.value, U.uMoonCol.value, U.uFog?.value, U.uMist.value, U.uLate.value]),
  find = F.FINDS[0];
document.getElementById('title')?.remove();
D.shot({ d: 0, s: 478 });
c.replace({ cash: 9e7, fans: 1e6, cars: { suisei: {}, raiden: {} }, current: 'suisei', finds: { at: { [find.id]: F.DONE } } });
C.enterMode();
S.run = true;
document.body.classList.add('driving', 'camp');
C.E.shop('garage'); // under ?dev the first fade finishes nothing: later ones happen at once
for (let i = 0; i < 6 && D.menu().isOpen; i++) click('back');
ok(C.mode === 'roam', 'in free roam');

for (const night of typeof NIGHTS === 'undefined' ? ['clear', 'rain', 'fog', '4am'] : NIGHTS) {
  C.put(0, 700, -5.4, 0);
  C.nights.choose(night);
  step(0.5);
  const before = sky(),
    rain = S.rain > 0.5 || S.wantRain;
  C.E.shop('garage');
  step(0.5);
  const inside = sky();
  ok(C.workshop.on && C.nights.on === 'clear' && !S.wantRain, `${night}: the workshop has its own light, no rain`);
  if (night !== 'clear') ok(inside === ok.in, `${night}: the same light in the workshop as on a clear night`);
  ok.in = inside;
  if (night === 'fog') await snap('garage-fog');
  for (let i = 0; i < 6 && D.menu().isOpen; i++) click('back');
  step(0.5);
  ok(C.mode === 'roam' && C.nights.on === night, `${night}: tonight again on the road`);
  ok(sky() === before && (S.rain > 0.02 || !!S.wantRain) === !!rain, `${night}: sky, fog and lamps as before`);
  C.E.meet();
  step(0.5);
  ok(C.meet.on && C.nights.on === 'clear' && !S.wantRain && S.rain < 0.02, `${night}: a dry, clear meet`);
  if (night === 'rain') await snap('meet-rain');
  D.menu().close();
  C.meet.leave();
  C.roam();
  C.put(0, 700, -5.4, 0);
  step(0.5);
  ok(C.nights.on === night && sky() === before, `${night}: tonight again after the meet`);
}
C.nights.choose('clear');

// a found car in the shop
ok(c.owns(find.car), 'the found car is in the garage');
c.pick?.(find.car);
c.state.current = find.car;
C.fit();
C.E.shop('garage');
step(0.3);
ok(click('row-' + find.car), 'it has a row in the garage'); // the menu remembers the car last looked at
ok(click('look'), 'its look screen opens');
await wait(50);
const sub = document.querySelector('#menus .cm-sub')?.textContent || '';
ok(sub.includes(find.paint.name), `its own paint is named: ${sub}`);
await snap('found-look');
click('paint3');
ok(c.state.cars[find.car].look.paint === 3, 'paint is free and goes on at once');
click('wheels1');
await wait(420);
ok(click('pay') && c.state.cars[find.car].look.wheels === 1, 'wheels are paid for and fitted');
click('back');
click('tune');
await wait(50);
click('row-engine');
click('fit');
await wait(420);
ok(click('pay') && c.level(find.car, 'engine') === 1, 'a part is bought and fitted');
step(0.3);
await snap('found-parts');
for (let i = 0; i < 6 && D.menu().isOpen; i++) click('back');

// it is never at stake
const no = L.canStake(c, 'riku', find.car);
ok(!no.ok && /found/.test(no.why), `not for pink slips: ${no.why}`);
ok(c.stake('riku', find.car, { car: 'momo', kept: { parts: {}, look: {} } }) === 0, 'nor by the back door');
const N = Object.keys(c.state.cars).length;
c.replace(JSON.parse(JSON.stringify(c.state)));
ok(Object.keys(c.state.cars).length === N, 'the same cars after a save and load');

// a barn find waits for a battle
const g = F.FINDS.find(f => ['roppongi', 'shinjuku', 'bay'].includes(f.place.road) && f !== find);
c.state.finds.at[g.id] = F.HEARD;
C.roam();
C.put(['roppongi', 'shinjuku', 'bay'].indexOf(g.place.road), g.place.s, -5.2, 0);
Object.defineProperty(C.battle, 'on', { value: true, configurable: true, writable: true });
C.finds.open(g.id);
ok(!C.finds.busy, 'a find does not open in a battle');
delete C.battle.on;
C.finds.open(g.id);
ok(C.finds.busy, 'and does after it');
out.push(bad.length ? `${bad.length} failed` : 'all good');
return out.join('\n');
