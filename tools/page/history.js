// PORT=8123 node tools/page.mjs OUT page/history.js PART=cars|rules|menus [ONLY=momo,tsubame PAINT=0] : your car remembers, in the game.
// PART=cars: each car new and worn, close up and from the chase camera: OUT-<id>.png. Checks that {} leaves it as built.
// PART=rules: a drive written only when it ends, an event's pages, a meet, a repair; speed and worth unchanged (ok and FAIL lines).
// PART=menus: the garage, the car book page and the meet with a car that has a story (the whole page: OUT-garage.png and so on).
const K = await import('./js/career.js'),
  { LOT_IDS } = await import('./js/lot.js'),
  ALL = [...K.CAR_IDS, ...LOT_IDS],
  H = await import('./js/history.js'),
  { buildCar } = await import('./js/fleet.js'),
  arg = (v, d) => (/^[A-Z]+$/.test(v) ? d : v),
  part = arg('PART', 'cars'),
  out = [],
  say = (ok, text) => out.push(`${ok ? 'ok  ' : 'FAIL'} ${text}`);

if (part === 'cars') {
  const only = arg('ONLY', ALL.join(',')).split(','),
    paint = +arg('PAINT', -1),
    PAINT = { momo: 0, tsubame: 1, royale: 7, kagero: 6, suisei: 2, raiden: 4, gekko: 5, hakobi: 3, shirakaba: 2, shinkiro: 1 };
  const WORN = { chips: 0.85, sill: 0.9, scuff: 0.8, panels: H.PANELS.doorL, seed: 41 };
  const image = url =>
    new Promise(k => {
      const im = new Image();
      im.onload = () => k(im);
      im.src = url;
    });
  const L = -2.1;
  // camera and target in the car's own frame, x negative to its left, z negative ahead
  const VIEWS = [
    { e: [-3.3, 1.25, -3.6], t: [-0.3, 0.45, -1.0], fov: 30 },
    { e: [-4.6, 0.85, 0.15], t: [-0.6, 0.48, 0.1], fov: 34 },
    { e: [-2.6, 1.7, 6.2], t: [0, 0.6, 0.2], fov: 34 },
  ];
  for (const id of only) {
    const c = document.createElement('canvas'),
      g = c.getContext('2d');
    c.width = 1920;
    c.height = 1080;
    for (const [i, wear] of [null, WORN].entries())
      for (const [j, v] of VIEWS.entries()) {
        const free = [L + v.e[0], v.e[1], -v.e[2], L + v.t[0], v.t[1], -v.t[2]];
        const url = D.shot({
          d: 0,
          s: 690,
          car: id,
          fit: { paint: paint < 0 ? PAINT[id] : paint },
          parts: wear ? { wear } : {},
          kmh: 0,
          traffic: [],
          cam: 'orbit',
          free,
          fov: v.fov,
          t: 5,
        }).url;
        g.drawImage(await image(url), j * 640, i * 540 + 90, 640, 360);
      }
    g.fillStyle = '#ffd9a0';
    g.font = '24px sans-serif';
    g.fillText(`${id}: new`, 16, 40);
    g.fillText('worn', 16, 580);
    await save(id, c.toDataURL('image/png'));
  }
  for (const id of ALL)
    for (const detail of ['hero', 'rival']) {
      const h = buildCar(id, { detail });
      h.setParts({});
      const src = h.parts.skin.fragmentShader;
      h.setParts({ wear: WORN });
      h.setParts({});
      const u = h.parts.skin.uniforms;
      say(!src.includes('uMarks') && u.uMarks.value.length() === 0 && u.uPanels.value.x === 0, `${id} ${detail}: {} leaves it as built`);
    }
} else {
  D.shot({ d: 0, s: 478 });
  const career = C.career;
  career.state.cash = 1e8;
  career.state.fans = 1e5;
  career.pickStarter('tsubame');
  C.enterMode();
  S.run = true;
  const car = () => career.state.cars.tsubame,
    lines = () => H.entries(car().tale),
    figures = () => JSON.stringify([career.spec(), career.rating(), career.setup(), K.carValue('tsubame', K.ownedParts(car()))]);
  const fill = () => {
    const d = new H.Drive();
    d.step(1, 140, 'tsubame');
    for (let i = 0; i < 12; i++) (d.step(2, 0), d.crash(1.5, 'wall', 1, 0, 'showa'));
    for (let i = 0; i < 6; i++) (d.step(2, 0), d.crash(12, 'wall', -1, 0, 'bay'));
    d.slid(5400, 'chuo');
    for (let i = 0; i < 6; i++) d.call('shinjuku');
    d.takedown('riku');
    H.commit(career.state, d);
    H.fromRival((car().spare = {}), 'x', 'emi');
    delete car().spare;
    H.add(car(), 'tsubame', 'v', { where: 'riku' });
    H.add(car(), 'tsubame', 'w', { where: 'hello' });
  };
  if (part === 'rules') {
    const before = figures();
    C.E.showResults = () => {};
    C.start('hello');
    step(6);
    const at = lines().length;
    C.crash(12, -1, 'wall', 0);
    C.feat('Near miss', 100, true);
    step(1);
    say(lines().length === at && C.tale.hit === 12, 'a hit in an event is not in the book yet');
    C.end(true);
    step(4);
    say(
      lines().some(e => e.kind === 'h' && e.value === 43),
      'and is once it ends: ' + lines().map(e => e.kind).join(''),
    );
    say(car().tale.w[3] === H.PANELS.doorL, 'the left door was replaced');
    C.roam();
    step(1);
    fill();
    say(before === figures(), 'speed, setup and worth unchanged');
    say(!!career.worn('tsubame').wear, 'it shows its wear');
    C.fit();
    const u = D.hero().parts.skin.uniforms.uMarks;
    say(u && u.value.x > 0, 'the car on the road wears it');
    career.buyCar('momo');
    C.fit();
    say(D.hero().parts.skin.uniforms.uMarks === undefined, 'the new car has none');
    career.select('tsubame');
    C.fit();
    const cash = career.state.cash,
      cost = H.repairCost(car());
    say(career.repair('tsubame').ok && career.state.cash === cash - cost, 'repair ' + cost);
    C.fit();
    say(u.value.length() === 0 && lines().some(e => e.kind === 'k'), 'like new again, and written down');
    const M = C.meet;
    M.seed = 3;
    M.enter();
    const w = M.work(),
      got = M.show();
    say(w.story > 0 && got.fans === w.fans, `the meet: +${w.story} fans for the story, ${got.who}: ${got.text}`);
    M.leave();
  } else {
    career.buyCar('momo');
    fill();
    career.state.stats.km = 140;
    // the pictures want a full page: old owner's lines, a boss, a dawn time
    H.add(car(), 'tsubame', 'b', { where: 'boss1' });
    H.add(car(), 'tsubame', 'x', { where: 'sleepy' });
    C.fit();
    await document.fonts.ready;
    const M = D.menu(),
      wait = () => new Promise(k => setTimeout(k, 900));
    const show = async (screen, name, scroll) => {
      M.open(screen);
      for (let i = 0; i < 4; i++) D.frame(0.05, true);
      await wait();
      document.querySelector(scroll || '.none')?.scrollIntoView({ block: 'end' });
      D.frame(0.05, true);
      await wait();
      await photo(name);
    };
    await show('garage', 'garage', '.hs-garage .cm-actions');
    M.close();
    await show('book', 'book', '.hs-book .hs-list');
    M.close();
    const meet = C.meet;
    meet.seed = 3;
    meet.enter();
    M.open('meet');
    meet.step(1);
    M.open('meet');
    for (let i = 0; i < 6; i++) D.frame(0.1, true);
    await wait();
    document.querySelector('[data-k="show"]')?.click();
    D.frame(0.1, true);
    await wait();
    await photo('meet');
    meet.leave();
  }
}
return out.join('\n');
