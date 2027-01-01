// PORT=8123 node tools/page.mjs OUT page/club.js PART=shots|screen|rules|drive|flash|cost ONLY=all
// shots can also go through the colours and light shows, given TINT and SHOW as well: TINT=all or blue+gold, SHOW=all or none or grid+rings
// (js/clubnights.js): each colour with each show in each place of ONLY, all of them won; FLOW=1 adds flow state, TRIP=soft the calm one, SECS=0.7 another moment (0.9).
// With SHOW=none no nitro burns. flash and cost take one TINT, SHOW and FLOW too. chip: the card that names a new one (also TOUCH=1).
// (give both arguments; W and H 480 270 are enough for rules and cost, 320 180 for drive and flash). House mode (js/club.js,
// club-look.js, club-ui.js). shots: stills by name (ONLY=town+ring): as always, vivid, and nitro soft and full. screen: its page shut,
// open and on, by its buttons, what races play, Settings, the radio (also TOUCH=1 W=390 H=844). rules: nothing of it without the
// switch or behind a menu; what nitro brings and when it has gone; told once. drive: twelve seconds with ONLY=off and with ONLY=on must
// print the same drive. flash (ONLY=none, full or soft, side by side): five seconds of nitro with the car standing: how often the whole
// picture and each twelfth of it flash, limits as for the web (less than three a second). cost: draw calls.
const part = 'PART',
  only = 'ONLY',
  given = (x, name) => (x === name ? null : x), // an argument that was left out is still its own name
  tints = given('TINT', 'TI' + 'NT'),
  shows = given('SHOW', 'SH' + 'OW'),
  flow = +given('FLOW', 'FL' + 'OW') || 0,
  secs = +given('SECS', 'SE' + 'CS') || 0.9,
  calm = given('TRIP', 'TR' + 'IP') || 'full',
  out = [],
  wait = ms => new Promise(r => setTimeout(r, ms)),
  { default: Music } = await import('/js/music.js'),
  { NEED } = await import('/js/club.js'),
  nights = await import('/js/clubnights.js'),
  { NIGHTS } = nights,
  every = nights['TI' + 'NTS'], // the names of the arguments are replaced wherever they stand
  each = nights['SH' + 'OWS'],
  P = Music.P,
  won = () => Object.fromEntries(NIGHTS.map(n => [n.id, 3])),
  choice = (tint, show, trip = calm) => ({
    ...{ on: 1, nights: won(), trip },
    ...(tint === 'plain' ? { plain: 1 } : tint && tint !== 'vivid' ? { tint } : {}),
    ...(show && show !== 'none' && show !== 'mirror' ? { show } : {}),
  });
if (flow) Object.defineProperty(C, 'flow', { value: { k: flow }, configurable: true });
let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  console.error((x ? 'ok   ' : 'FAIL ') + what); // at once, in case the page stops half way
  out.push((x ? 'ok   ' : 'FAIL ') + what);
};
const EV = ['hello', 'clock1', 'tofu1', 'drift1', 'race2', 'boss1', 'race1', 'clock2', 'tofu2', 'drift2', 'race3', 'boss2', 'race4', 'clock3'],
  save0 = n => ({
    cash: 9e6,
    fans: 3000,
    at: 9,
    cars: { tsubame: { parts: { nitro: 2 }, look: { paint: 5 } } },
    current: 'tsubame',
    done: Object.fromEntries(EV.slice(0, n).map(k => [k, { medal: 'gold', best: 60 }])),
  });
C.career.replace(save0(part === 'screen' ? 6 : EV.length));
ok(C.club.medals >= (part === 'screen' ? 1 : NEED), `${C.club.medals} medals`);
if (part === 'screen' || part === 'rules') {
  for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title')) s.remove();
  D.startCampaign();
  for (let i = 0; i < 600 && !(S.camp && S.run); i++) await wait(100);
  if (D.menu().isOpen) D.menu().close();
  C.career.replace(save0(part === 'screen' ? 6 : EV.length)); // the start put on the stored save
  C.roam();
  C.put(1, 700, -5.4);
} else {
  C.enterMode();
  C.save = () => {};
  C.E.pop = () => {};
  S.run = true;
}
const M = D.menu(),
  set = o => {
    C.career.state.club = { told: 1, ...o };
  };
// D.frame draws one picture; nos: how hard nitro burns; sec: seconds of it before the picture
const burn = (sec, nos, dt = 1 / 30) => {
  for (let t = 0; t < sec; t += dt) ((S.nos = nos), D.frame(dt, true));
};
const grab = (w, h) => {
  const c = (grab.c ||= Object.assign(document.createElement('canvas'), { width: w, height: h })),
    g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(document.getElementById('view'), 0, 0, w, h);
  return g.getImageData(0, 0, w, h).data;
};

if (part === 'shots') {
  const PLACES = {
    town: { d: 3, road: 'yasukuni', s: 700, lat: -5.4, cam: 'chase', traffic: [[34, -2.1, 1], [60, 2.1, -1]] },
    wet: { d: 0, s: 690, lat: -5.4, cam: 'chase', rain: 1, traffic: [[30, -2.1, 1]] },
    ring: { d: 1, s: 1210, lat: -2.1, cam: 'chase', traffic: [[40, -5.4, 1], [70, -2.1, 1]] },
    bay: { d: 2, s: 1300, lat: -2.1, cam: 'far', traffic: [[46, -5.4, 1]] },
    tunnel: { d: 0, s: 90, lat: -2.1, cam: 'chase', traffic: [[40, -5.4, 1]] },
    hood: { d: 3, road: 'yasukuni', s: 700, lat: -5.4, cam: 'hood', traffic: [[34, -2.1, 1]] },
    seat: { d: 1, s: 1210, lat: -2.1, cam: 'cockpit', traffic: [[40, -5.4, 1]] },
    pixel: { d: 3, road: 'yasukuni', s: 700, lat: -5.4, cam: 'chase', look: 'pixel', traffic: [[34, -2.1, 1]] },
  };
  const pick = (x, all, least) => (x ? (x === 'all' ? all.map(t => t.id) : x.split('+')) : [least]),
    list =
      tints || shows
        ? pick(tints, every, 'vivid').flatMap(t => pick(shows, each, 'none').map(w => [`${t}-${w}`, choice(t, w), w === 'none' ? 0 : 1]))
        : [
            ['1-before', {}, 0],
            ['2-vivid', { on: 1 }, 0],
            ['3-soft', { on: 1, trip: 'soft' }, 1],
            ['4-full', { on: 1, trip: 'full' }, 1],
          ];
  for (const [k, o] of Object.entries(PLACES))
    if (only === 'all' || only.split('+').includes(k))
      for (const [n, c, nos] of list) {
        set(c);
        S.nos = 0;
        D.shot({ look: 'sharp', ...o });
        C.body.burning = nos > 0;
        S.rush = nos * 0.85;
        burn(secs, nos, 1 / 12);
        await save(k + '-' + n, document.getElementById('view').toDataURL('image/png'));
        C.body.burning = false;
        S.rush = 0;
      }
}

if (part === 'screen') {
  const page = async name => (D.frame(0.016, true), await wait(900), await photo(name));
  M.open('settings');
  await page('1-settings');
  M.go('club');
  await page('2-shut');
  const b = k => document.querySelector(`[data-k="${k}"]`);
  b('cb-on').click();
  ok(!C.career.state.club?.on, 'the button does nothing while it is shut');
  M.close();
  C.career.replace(save0(EV.length));
  M.open('settings');
  ok(/House mode: off/.test(b('club').textContent), 'Settings says: ' + b('club').textContent);
  b('club').click();
  ok(M.screen === 'club', 'and leads to the page');
  await page('3-open');
  b('cb-on').click();
  ok(C.club.now.on && C.club.now.vivid, 'switched on by its button');
  ok(Music.TRACKS[P.track].mode === 'house', 'a house station is on: ' + Music.TRACKS[P.track].title);
  await page('4-on');
  b('cb-rave').click();
  ok(Music.TRACKS[P.track].title === 'Hands Up, Shibaura', 'the other station by its button');
  b('cb-trip-soft').click();
  ok(C.club.now.trip === 'soft' && document.activeElement?.dataset.k === 'cb-trip-soft', 'soft, and the focus stays on it');
  b('cb-plain1').click();
  ok(!C.club.now.vivid, 'colours as always');
  await page('5-soft');
  // races: a house station plays on, any other makes room for a house tune, and comes back
  const playing = () => Music.TRACKS[P.track],
    race = async () => {
      M.close();
      D.raceMusic(true, 'race2');
      const t = playing();
      D.raceMusic(false);
      return t;
    };
  const mine = playing().title;
  ok((await race()).title === mine && playing().title === mine, 'a race leaves the house station alone');
  D.radio.choose('jazz');
  const jazz = playing().title,
    tune = await race();
  ok(tune.mode === 'house' && playing().title === jazz, `from another station: ${tune.title} in the race, ${jazz} after it`);
  D.radio.set('race', false);
  ok((await race()).title === jazz, 'and not when race music is off');
  D.radio.set('race', true);
  D.radio.choose('deep');
  M.open('club');
  b('cb-on').click();
  ok(!C.club.now.on && Music.TRACKS[P.track].mode !== 'house', 'off: back to the station before, ' + Music.TRACKS[P.track].title);
  M.close();
  b('cb-on')?.click();
  dispatchEvent(new KeyboardEvent('keydown', { key: 'i', code: 'KeyI', bubbles: true }));
  for (let i = 0; i < 2 && !document.getElementById('radio'); i++) document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'i', code: 'KeyI', bubbles: true }));
  await page('6-radio');
}

if (part === 'rules') {
  C.save = () => {};
  const popped = [];
  C.E.pop = t => popped.push(t);
  C.police.step = () => {};
  delete C.career.state.club;
  step(1);
  burn(0.2, 1);
  ok(!C.club.look && !D.pipe.house && !C.club.trip, 'without the switch nothing of it is even made');
  for (let i = 0; i < 80 && !popped.some(t => /House mode/.test(t)); i++) (step(0.1), D.frame(0.1, true));
  ok(popped.filter(t => /House mode/.test(t)).length === 1, 'somebody with the medals is told');
  for (let i = 0; i < 60; i++) D.frame(0.1, true);
  ok(popped.filter(t => /House mode/.test(t)).length === 1, 'once');
  C.club.set('on', true);
  burn(0.1, 0);
  ok(C.club.look?.vivid === 1 && C.club.look.trip === 0 && !D.pipe.echo, 'on: the colours, and no trails without nitro');
  burn(0.3, 1);
  ok(C.club.trip > 0.9 && D.pipe.echo && D.pipe.tripped, 'nitro brings the trails');
  burn(1.1, 0);
  ok(C.club.trip === 0 && !D.pipe.tripped && (!C.club.mesh || !C.club.mesh.visible), 'and a second after it they have gone');
  burn(0.3, 1);
  M.open('hub');
  burn(1.1, 1);
  ok(C.club.trip === 0, 'nothing behind a menu');
  M.close();
  C.club.set('trip', 'off');
  burn(0.3, 1);
  ok(C.club.trip === 0 && C.club.look.vivid, 'nitro off: only the colours');
  C.club.set('trip', 'full');
  D.pipe.level = 5;
  burn(0.3, 1);
  ok(!D.pipe.tripped && C.club.trip > 0.9, 'the lowest picture quality does without the trails');
  D.pipe.level = 0;
  C.club.set('on', false);
  burn(0.1, 1);
  ok(!C.club.look && !C.club.trip, 'switched off in the middle of it: gone at once');
}

if (part === 'drive') {
  // the same twelve seconds with nitro in traffic: run it with ONLY=off and ONLY=on, the two lines must be equal
  set(only === 'on' ? { on: 1 } : {});
  let seed = 5;
  Math.random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  C.roam();
  C.put(2, 700, -2.1);
  C.body.speed = C.body.u = 30;
  C.body.nitro = C.body.spec.nitro = 9;
  let h = 7,
    lit = 0;
  for (let i = 0; i < 120; i++) {
    const off = C.body.lat + 2.1 + C.body.psi * 22;
    step(0.1, { gas: true, nos: i % 40 > 5, left: off > 0.25, right: off < -0.25 });
    C.club.frame(0.1, true);
    lit = Math.max(lit, C.club.trip);
    for (const v of [C.body.s, C.body.lat, C.body.speed, C.body.nitro, seed]) h = (h * 31 + Math.round(v * 1e6)) % 9007199254;
  }
  return `s ${C.body.s.toFixed(6)} lat ${C.body.lat.toFixed(6)} speed ${C.body.speed.toFixed(6)} sum ${h}\nlight show ${lit.toFixed(2)}`;
}

if (part === 'flash') {
  const W = 48,
    H = 27;
  for (const trip of ['none', 'full', 'soft'].filter(x => only === 'all' || x === only)) {
    set(trip === 'none' ? {} : choice(tints, shows, trip));
    D.shot({ d: 3, road: 'yasukuni', s: 700, lat: -5.4, cam: 'chase', look: 'sharp', traffic: [] });
    burn(0.5, 1, 1 / 20);
    const all = [],
      cells = Array.from({ length: 12 }, () => []);
    for (let i = 0; i < 75; i++) {
      burn(1 / 15, 1, 1 / 15);
      const d = grab(W, H),
        s = new Float64Array(12);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const o = (y * W + x) * 4,
            lin = v => (v / 255) ** 2.2;
          s[((x * 4) / W | 0) + 4 * ((y * 3) / H | 0)] += (0.2126 * lin(d[o]) + 0.7152 * lin(d[o + 1]) + 0.0722 * lin(d[o + 2])) / ((W * H) / 12);
        }
      s.forEach((v, j) => cells[j].push(v));
      all.push(s.reduce((a, v) => a + v / 12, 0));
    }
    // a flash as the rules for television and the web count it: up and down again by a tenth of full brightness, the dark side below 0.8
    const flashes = l => {
      let n = 0,
        from = l[0],
        dir = 0;
      for (const v of l)
        if (dir >= 0 && v > from) ((from = v), dir ||= 1);
        else if (dir <= 0 && v < from) ((from = v), (dir ||= -1));
        else if (Math.abs(v - from) >= 0.1) (n++, (dir = -dir), (from = v));
      return n / 2 / 5;
    };
    const span = l => (Math.max(...l) - Math.min(...l)).toFixed(3),
      most = Math.max(...cells.map(flashes));
    ok(flashes(all) === 0 && most < 3, `${trip}: whole picture ${flashes(all)} flashes a second (moves by ${span(all)}), worst twelfth ${most.toFixed(1)} (by ${Math.max(...cells.map(span)).toFixed(3)})`);
  }
}

if (part === 'chip') {
  const name = `chip-${innerWidth}`;
  set({ on: 1, nights: won() });
  D.shot({ d: 1, s: 1210, lat: -2.1, cam: 'chase', look: 'sharp', traffic: [] });
  C.mode = 'roam';
  for (let i = 0; i < 4; i++) D.frame(0.05, true);
  for (const [kind, n] of [['tint', 2], ['show', 3]]) {
    for (let i = 0; i < n; i++) C.club.turn(kind);
    clearTimeout(C.club.gone);
    const e = document.getElementById('clubchip');
    ok(e && !e.hidden && e.getAttribute('role') === 'status', `${kind}: ${[...e.children].map(x => x.textContent).filter(Boolean).join(' | ')}`);
    D.frame(0.05, true);
    await wait(700);
    await photo(name + '-' + kind);
  }
  C.club.turn('tint');
  await wait(2200);
  ok(document.getElementById('clubchip').hidden, 'and it has gone after that');
}

if (part === 'cost') {
  const r = D.pipe.r;
  r.info.autoReset = false;
  const one = () => {
    r.info.reset();
    S.nos = S.nos;
    D.frame(1 / 60, true);
    return [r.info.render.calls, r.info.render.triangles];
  };
  for (const [n, c, nos] of [
    ['without', {}, 1],
    ['vivid', { on: 1 }, 0],
    ['nitro', { on: 1 }, 1],
  ]) {
    set(c);
    D.shot({ d: 3, road: 'yasukuni', s: 700, lat: -5.4, cam: 'chase', look: 'sharp', traffic: [] });
    burn(0.3, nos, 0.1);
    const l = Array.from({ length: 6 }, one);
    out.push(`${n}: ${Math.max(...l.map(x => x[0]))} calls, ${Math.max(...l.map(x => x[1]))} triangles`);
  }
}
return out.join('\n') + (bad ? `\n${bad} FAILED` : '\nok');
