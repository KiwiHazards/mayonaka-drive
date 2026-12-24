// PORT=8123 node tools/page.mjs OUT page/seasons.js PART=rules|drive|shots
// Seasons in the game (js/seasons.js; the rules in Node: tools/seasons.mjs). rules: the date and the saved choice, what each
// season switches on and off, the grip in free roam and in events, the snow tyres in the garage. drive: the season events on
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
  ok(Z.now === 'spring', 'by the date: April is spring');
  M.time.now = () => new Date(2027, 0, 4);
  Z.changed();
  ok(Z.now === 'winter' && C.career.season === 'winter', 'and January winter');
  C.E.dev = true;
  ok(!('season' in C.career.state), 'following the date saves nothing');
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
