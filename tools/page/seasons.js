// PORT=8123 node tools/page.mjs OUT page/seasons.js PART=rules|turn|garage|drive|shots
// Seasons in the game (js/seasons.js; the rules in Node: tools/seasons.mjs). rules: the date and the saved choice, what each
// season switches on and off, the grip in free roam and in events, the snow tyres in the garage. turn: a year driven through:
// nothing jumps, what is said, heavy rain into heavy snow and back, a season's own event, stills of a change (STILLS=1). garage: snow
// tyres bought, taken off and fitted by their button, the switch in Settings (W, H, TOUCH). drive: the season events on
// the loop driven by the automatic driver, against their medals. shots: a still of each season in each district.
const { profile } = await import('./js/drive.js'),
  { EVENTS } = await import('./js/career.js'),
  M = await import('./js/seasons.js');
window.D_ = D;
const out = [];
let bad = 0;
const ok = (c, what) => {
  if (!c) bad++;
  out.push((c ? 'ok   ' : 'FAIL ') + what);
};
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
await D.startCampaign();
C.workshop.leave();
D.menu().close();
C.roam();
S.run = true;
const Z = C.seasons,
  U = D.U,
  b = C.body,
  field = D.scene.children.find(o => o.material?.uniforms?.uKind && o.geometry.instanceCount !== undefined),
  trees = () => C.E.worlds()[3].trees,
  draw = () => D.frame(0.016, true);
const pop = C.E.pop;
let said = [];
C.E.pop = t => said.push(t);
C.E.toast = t => said.push(t);

if ('PART' === 'rules') {
  C.nights.choose('clear');
  draw();
  ok(Z.now === null && U.uSeason.value.lengthSq() === 0 && !field.visible && !trees().visible, 'under ?dev there is no season until one is chosen');
  M.time.now = () => new Date(2027, 3, 4);
  C.E.dev = false;
  ok(Z.now === 'spring' && Z.moves, 'the first year begins with the date: April is spring');
  Z.choice = 'date';
  ok(Z.now === 'spring' && !Z.moves, 'by the date: April is spring');
  M.time.now = () => new Date(2027, 0, 4);
  Z.changed();
  ok(Z.now === 'winter' && C.career.season === 'winter', 'and January winter');
  C.E.dev = true;
  Z.choice = null;
  ok(!('season' in C.career.state), 'changing seasons save nothing in its place');
  Z.choice = 'autumn';
  ok(Z.now === 'autumn' && C.career.state.season === 'autumn', 'a chosen season is saved');
  Z.choice = null;
  ok(Z.now === null && !('season' in C.career.state), 'and taken out again');

  for (const [i, season] of M.ORDER.entries()) {
    Z.force(season);
    C.put(0, 690, -2.1);
    draw();
    const v = U.uSeason.value,
      on = [v.z, v.w, v.y, v.x];
    ok(on.every((x, k) => (k === i ? x > 0 : x === 0)), `${season}: its uniform and no other (${on})`);
    ok(trees().visible, `${season}: the avenue stands`);
    ok(season === 'summer' ? !field.visible : field.visible, `${season}: ${field.geometry.instanceCount} falling`);
  }
  Z.force('');
  draw();
  ok(U.uSeason.value.lengthSq() === 0 && !field.visible && !trees().visible, 'none: everything put away');

  // ---------- grip ----------
  C.career.state.fans = 1e7;
  const wetIn = () => Z.wet();
  Z.force('winter');
  C.put(0, 690, -2.1);
  ok(wetIn() === M.SNOW, 'free roam on snow');
  said = [];
  b.u = 20;
  Object.defineProperty(b, 'speed', { configurable: true, get: () => 20 });
  for (let i = 0; i < 600; i++) Z.step(1 / 60);
  delete b.speed;
  ok(said.filter(t => /Snow on the road/.test(t)).length === 1, 'said once, in plain words: ' + said.join(' / '));
  C.career.state.cars.tsubame.snow = 1;
  ok(wetIn() === M.TYRED, 'snow tyres');
  C.career.fitSnow('tsubame', false);
  ok(wetIn() === M.SNOW && Z.stored, 'snow tyres taken off');
  C.career.fitSnow('tsubame', true);
  ok(wetIn() === M.TYRED, 'and back on');
  delete C.career.state.cars.tsubame.snow;
  for (const season of ['spring', 'summer']) (Z.force(season), ok(wetIn() === 0, season + ' changes no grip'));
  Z.force('autumn');
  C.put(0, 690, -2.1);
  ok(wetIn() === 0, 'autumn: the lane is dry');
  C.put(0, 690, -6.8);
  ok(wetIn() === M.LEAVES, 'autumn: leaves at the kerb');
  C.put(1, 900, -6.8);
  ok(wetIn() === 0, 'autumn: none on the expressway');

  Z.force('winter');
  const kinds = new Map();
  for (const e of EVENTS.filter(e => !e.season)) if (!kinds.has(e.type) || e.shadow || /^last/.test(e.id)) kinds.set(e.shadow || /^last/.test(e.id) ? e.id : e.type, e);
  const touched = [];
  for (const e of kinds.values()) {
    C.start(e.id);
    if (Z.wet() !== 0 || C.wet !== (e.rain ? 1 : 0)) touched.push(e.id);
    C.roam();
  }
  ok(!touched.length, `${kinds.size} events from before, one of each kind, keep their grip ${touched}`);
  for (const e of EVENTS.filter(e => e.season)) {
    Z.force(e.season);
    said = [];
    C.start(e.id);
    draw();
    const want = e.season === 'winter' ? M.SNOW : 0;
    ok(Z.wet() === want && (e.type === 'race' ? C.rivals.length === 3 : C.par[2] > 0), `${e.id} starts: grip ${Z.wet()}, ${e.type === 'race' ? 'three rivals' : 'bronze ' + C.par[2].toFixed(1)}`);
    if (e.season === 'winter' || e.season === 'autumn') ok(said.some(t => /Snow|Leaves/.test(t)), `${e.id} says so`);
    C.roam();
  }
}

if ('PART' === 'turn') {
  const { LONG, TURN, SNOW } = M,
    u = U.uSeason.value,
    look = () => (draw(), [u.x, u.y, u.z, u.w]);
  Object.defineProperty(b, 'speed', { configurable: true, get: () => 20 });
  // all four seasons, a step every quarter of a second, on the street
  C.nights.choose('clear');
  C.put(0, 690, -6.8);
  Z.year = M.yearFrom('spring');
  Z.changed();
  let was = null,
    wet0 = null,
    fell0 = null,
    jump = 0,
    slip = 0,
    burst = 0,
    marks = 0;
  const seen = [],
    lines = [],
    real = C.marks;
  C.marks = (...a) => (marks++, real.apply(C, a));
  for (let t = 0; t < 4 * LONG; t += 0.25) {
    said = [];
    Z.step(0.25);
    if (seen.at(-1) !== Z.now) seen.push(Z.now);
    if (C.career.season !== Z.now && !said.length) lines.push('career has another season');
    for (const x of said) lines.push(`${Math.round(t)}s ${x}`);
    const w = Z.wet();
    if (wet0 !== null) slip = Math.max(slip, Math.abs(w - wet0));
    wet0 = w;
    if (t % 2 === 0) {
      Z.frame(D.rig.cam, field, 0);
      const l = [u.x, u.y, u.z, u.w],
        n = field.geometry.instanceCount;
      if (was) jump = Math.max(jump, ...l.map((x, i) => Math.abs(x - was[i])));
      if (fell0 !== null) burst = Math.max(burst, Math.abs(n - fell0));
      was = l;
      fell0 = n;
    }
  }
  ok(seen.join() === 'spring,summer,autumn,winter,spring', 'the year: ' + seen);
  ok(marks === 4, `the event lights are set again at each turn (${marks})`);
  ok(jump < 0.02, `the look moves by at most ${jump.toFixed(4)} in two seconds`);
  ok(slip < 0.01, `the grip by at most ${slip.toFixed(4)} in a quarter of a second`);
  ok(burst < 60, `what falls by at most ${burst} in two seconds`);
  out.push(...lines.map(x => '     ' + x));
  ok(lines.length === 6 && new Set(lines).size === 6, 'four comings and two warnings, each said once');
  C.marks = real;

  // standing still, in an event, with one season chosen: no time goes by
  const at = Z.year,
    still = why => ok(Z.year === at, 'no time goes by ' + why);
  Object.defineProperty(b, 'speed', { configurable: true, get: () => 1 });
  Z.step(5);
  still('at a stand');
  Object.defineProperty(b, 'speed', { configurable: true, get: () => 20 });
  Z.choice = 'summer';
  Z.step(5);
  still('with one season chosen');
  Z.choice = null;

  // a season's own event has all of it, whatever the road has
  C.career.state.fans = 1e7;
  Z.year = 3 * LONG + 10;
  Z.changed();
  const half = Z.wet();
  ok(half > 0.5 * SNOW && half < 0.6 * SNOW, `just after the turn there is half the snow (${half.toFixed(2)})`);
  C.start('winter1');
  Z.step(5);
  ok(Z.wet() === SNOW && look()[0] === 1 && Z.year === 3 * LONG + 10, 'First snow: all of it, and no time goes by');
  C.roam();

  // heavy rain when winter comes, heavy snow when spring does
  for (const [season, i] of [['winter', 3], ['spring', 4]]) {
    C.put(0, 690, -2.1);
    Z.year = i * LONG - 1;
    Z.changed();
    C.nights.choose('rain');
    const snow = season === 'winter';
    S.rain = snow ? 1 : 0;
    C.nights.step(0.1);
    const s0 = U.uStorm.value;
    for (let k = 0; k < 8; k++) (Z.step(0.25), C.nights.step(0.25));
    const s1 = U.uStorm.value;
    ok(Z.now === season && S.wantRain === !snow && Math.abs(s1 - s0) < 0.05, `${season} on a night of rain: ${C.nights.badge().name}, storm ${s0.toFixed(2)} to ${s1.toFixed(2)}`);
    S.rain = snow ? 0 : 1; // the loop does this in a few seconds
    C.nights.step(0.1);
    ok(U.uStorm.value === (snow ? 0 : 1), 'and then ' + U.uStorm.value);
  }
  C.nights.choose('clear');
  delete b.speed;
  if ('STILLS' === '1')
    for (const [name, p] of Object.entries({ roppongi: { d: 0, s: 690 }, yasukuni: { d: 3, road: 'yasukuni', s: 700 } }))
      for (const [i, season] of M.ORDER.entries())
        for (const k of [-60, -20, 20, 60]) {
          Z.year = (i + 4) * LONG + k;
          const r = D.shot({ ...p, t: 9.3 });
          await save(`${name}-${i}${season}${k + 100}`, r.url);
        }
}

if ('PART' === 'garage') {
  const $ = q => document.querySelector('#menus ' + q),
    wait = async f => {
      for (let i = 0; i < 300 && !f(); i++) await new Promise(r => setTimeout(r, 100));
      ok(f(), 'waited for ' + f);
    },
    car = C.career.state.cars.tsubame;
  document.querySelectorAll('style').forEach(s => s.textContent.includes('#deck,#title') && s.remove());
  document.body.classList.add('ready');
  C.E.shop('garage');
  await new Promise(r => setTimeout(r, 1500));
  D.menu().open('garage');
  $('[data-k="row-tsubame"]')?.click();
  const cash = C.career.state.cash,
    snow = () => $('[data-k="snow"]');
  snow().click();
  await new Promise(r => setTimeout(r, 700)); // the bar wants a second press, not the same one twice
  $('[data-k="pay"]').click();
  await wait(() => car.snow === 1);
  const paid = C.career.state.cash;
  ok(paid === cash - M.SNOW_TYRES.price && /on$/.test(snow().textContent), 'bought: ' + snow().textContent);
  snow().scrollIntoView({ block: 'center' });
  await photo('tyres-on');
  snow().click();
  ok(car.snowOff === 1 && /off$/.test(snow().textContent) && !Z.tyres, 'one press: ' + snow().textContent);
  ok(document.activeElement === snow(), 'the focus stays on it');
  await photo('tyres-off');
  snow().click();
  ok(!('snowOff' in car) && Z.tyres && C.career.state.cash === paid, 'and again: ' + snow().textContent + ', nothing paid');
  D.menu().close();
  D.menu().open('settings');
  await new Promise(r => setTimeout(r, 500));
  const all = () => [...document.querySelectorAll('#menus button')].find(b => /^Season:/.test(b.textContent)),
    texts = [];
  all().scrollIntoView({ block: 'center' });
  await photo('settings');
  for (let i = 0; i < 7; i++) (texts.push(all().textContent), all().click());
  ok(new Set(texts).size === 6 && texts[0] === texts[6] && /changing/.test(texts[0]), texts.join(' > '));
}

if ('PART' === 'drive') {
  eval(PILOT);
  let seed = 3;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let res = null;
  C.E.showResults = (e, r) => (res = r);
  for (const id of ['spring2', 'summer1', 'summer2', 'autumn2', 'winter1', 'winter2']) {
    const e = EVENTS.find(x => x.id === id);
    Z.force(e.season);
    C.roam();
    C.start(id);
    res = null;
    C._pf = null;
    const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 });
    let t = 0;
    while (!res && t < 240 && (C.mode === 'grid' || C.mode === 'run' || C.mode === 'done')) (step(1, {}, () => window.pilot(C, S, { prof })), t++);
    delete C.read;
    out.push(`${id}: ${e.type}, time ${C.time.toFixed(1)}, score ${Math.round(C.score)}, place ${C.place}, medal ${res?.medal ?? 'none'}; medals ${C.par?.map(x => x.toFixed(0)) ?? 'by place'}`);
    ok(!!res, id + ' can be driven to its end');
  }
}

if ('PART' === 'shots') {
  const P = { roppongi: { d: 0, s: 690 }, shinjuku: { d: 1, s: 900 }, bay: { d: 2, s: 1300 }, yasukuni: { d: 3, road: 'yasukuni', s: 700 }, pass: { d: 4, s: 900 }, garage: { d: 5, s: 858 } };
  for (const season of M.ORDER)
    for (const [name, p] of Object.entries(P)) {
      const r = D.shot({ ...p, season, t: 9.3 });
      await save(`${season}-${name}`, r.url);
      out.push(`${season}-${name} ${r.calls} calls ${r.tris} triangles`);
    }
}
C.E.pop = pop;
out.push(bad ? bad + ' wrong' : 'seasons: all well');
return out.join('\n');
