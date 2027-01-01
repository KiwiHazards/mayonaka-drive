// PORT=8123 node tools/page.mjs tools/out/wanted page/wanted.js PART=flow|shots   (W, H, TOUCH from the environment)
// Bounty and the wanted board (task 54 part B), in the game.
//   flow   caught: no bounty; got away: the bounty on the card and in the save, the level, its prize, Records; a second chase;
//          an event's chase gives nothing; the board at the bar, the plate frame's switch, the tools' better levels in a chase
//          and not in an event; the police boxes: built once, one draw call each, the notice, the poster from level 3,
//          painted again only for another car, paint or sum; nothing lies under the card; the message from somebody you passed
//   shots  stills: the card with its bounty, the board, a police box with the poster by day's worth of lamps. Run it at
//          1280x720 and with TOUCH=1 at 390x844 (and 844x390)
const PART_ = 'PART';
const W = await import('./js/wanted.js'),
  N = await import('./js/net.js'),
  { TOOLS } = await import('./js/toolbox.js'),
  { EVENTS } = await import('./js/career.js');
// one date for every run: tonight's list, whose line is looked for on the HUD, says nothing on some nights
(await import('./js/nightly.js')).time.now = () => new Date(2026, 11, 29, 21);
const out = [];
let bad = 0;
const ok = (v, what) => (out.push((v ? 'ok   ' : 'FAIL ') + what), v || bad++);
const $ = id => document.getElementById(id);
for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title,#toast,#touch')) s.textContent = '#deck,#title,#toast{display:none!important}';
ok(!$('chasecard') && !document.querySelector('.wb-card'), 'casual mode: nothing of it on the page');
D.shot({ d: 0, s: 478 });
C.career.state.fans = 1e6;
C.career.state.cash = 2000000;
C.career.pickStarter('tsubame');
for (const id of ['hello', 'clock1']) C.career.state.done[id] = { medal: 'gold', best: 1 };
C.E.shop = () => {};
C.enterMode();
S.run = true;
C.roam();
C.fit();
C.E.lesson = () => false;
const P = C.police,
  b = C.body,
  st = C.career.state,
  log = [],
  pops = [];
P.wire.listen((k, a) => k !== 'tick' && log.push([k, a]));
const pop = C.E.pop;
C.E.pop = (text, ...more) => (pops.push(text), pop(text, ...more));
const hud = () => D.menu().hud(C.hud()),
  wait = ms => new Promise(r => setTimeout(r, ms)),
  cruise = v => (C.read = () => Object.assign(C.inp, { steer: Math.max(-1, Math.min(1, (-2.1 - b.lat) * 0.3 - Math.sin(b.psi) * 2)), gas: b.speed < v ? 0.8 : 0.1, brake: 0, hand: 0, nos: 0 })),
  chase = (heat, n = 2, s = 900, v = 30) => {
    C.roam();
    C.put(2, s, -2.1, v);
    cruise(v);
    for (let i = 0; i < n; i++) P.sendOut(P.unit(i > 1 ? 1 : 0), C.road, b.s - 16 - i * 9, i % 2 ? -5.4 : -2.1, v, 1);
    P.start(heat);
  },
  busy = () => P.units.filter(u => u.busy),
  move = (h, s, lat, v, psi) => (h.place(s, lat, v, psi), (h.hit = { v: 0, by: '' }), h.locate()),
  /** Everybody gives up: the chase ends with you away. secs: how long it ran first */
  away = (secs = 3) => {
    log.length = 0;
    // they stay in sight and out of reach meanwhile
    for (let t = 0; t < secs; t += 0.5) {
      step(0.5);
      busy().forEach((x, i) => x.h.on && !x.h.out && move(x.h, b.s - 42 - i * 9, i % 2 ? -5.4 : -2.1, b.speed, 0));
    }
    for (const x of busy()) P.dismiss(x);
    P.block = null;
    for (let i = 0; i < 400 && !log.some(l => l[0] === 'away'); i++) step(0.1);
    step(0.5);
    hud();
    return log.some(l => l[0] === 'away');
  },
  card = () => $('chasecard'),
  /** What lies under the card: any other thing with words or a button on it, by its rectangle */
  under = () => {
    const c = card().getBoundingClientRect(),
      hit = [];
    for (const el of document.querySelectorAll('body *')) {
      if (card().contains(el) || el.contains(card()) || el.id === 'view' || !el.getClientRects().length) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || +cs.opacity < 0.05) continue;
      const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || el.tagName === 'BUTTON' || el.tagName === 'CANVAS';
      if (!own) continue;
      const r = el.getBoundingClientRect();
      if (Math.min(r.right, c.right) - Math.max(r.left, c.left) > 2 && Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top) > 2)
        hit.push(`${el.id || el.className || el.tagName} "${el.textContent.trim().slice(0, 24)}"`);
    }
    return hit;
  },
  name = `${innerWidth}x${innerHeight}`,
  phone = matchMedia('(hover: none)').matches;

const THREE = D.THREE,
  M4 = new THREE.Matrix4();
/** Triangles of downtown inside the space a police box and its board take (their own frame: x along the kerb, z to the road) */
function inside(mine, back = 0) {
  const inv = mine.matrixWorld.clone().invert(),
    B = new THREE.Box3(new THREE.Vector3(-1.72, 0.3, -1.02 - back), new THREE.Vector3(3.36, 2.75, 1.3)),
    what = new Set();
  let n = 0;
  const visit = o => {
    o.children.forEach(visit);
    if (!o.isMesh || !o.visible || o === mine || o.material.transparent) return;
    const P = o.geometry.attributes.position,
      I = o.geometry.index,
      count = I ? I.count : P.count;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      if (o.isInstancedMesh) (o.getMatrixAt(k, M4), M4.premultiply(o.matrixWorld));
      else M4.copy(o.matrixWorld);
      M4.premultiply(inv);
      for (let t = 0; t < count; t += 3) {
        const tri = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(P, I ? I.getX(t + j) : t + j).applyMatrix4(M4));
        if (['x', 'y', 'z'].some(a => tri.every(p => p[a] < B.min[a]) || tri.every(p => p[a] > B.max[a]))) continue;
        if (!B.intersectsTriangle(new THREE.Triangle(...tri))) continue;
        n++;
        const r = a => Math.min(...tri.map(p => p[a])).toFixed(1) + '..' + Math.max(...tri.map(p => p[a])).toFixed(1);
        what.add(`${o.name || o.parent?.name || 'mesh'} x ${r('x')} y ${r('y')} z ${r('z')}`);
      }
    }
  };
  D.world[3].group.updateMatrixWorld(true);
  visit(D.world[3].group);
  return n ? `${n}: ${[...what].slice(0, 4).join(' | ')}` : '';
}
/** Is anything of the world between a driver's eye in the kerb lane and the middle of the board? */
function hidden(mine, k) {
  const path = N.ROAD[k.road].path,
    face = new THREE.Vector3(2.52, 1.5, 0.95).applyMatrix4(mine.matrixWorld),
    found = [];
  for (const ds of [-12, 12]) {
    const eye = path.pos(k.s + ds, Math.sign(k.lat) * 5.4),
      from = new THREE.Vector3(eye.x, eye.y + 1.2, eye.z),
      ray = new THREE.Raycaster(from, face.clone().sub(from).normalize(), 0.5, face.distanceTo(from) - 0.2);
    ray.layers.enableAll();
    const hit = ray.intersectObject(D.world[3].group, true).find(h => h.object.visible && h.object !== mine && !h.object.material.transparent);
    if (hit) found.push(`${ds} m: ${hit.object.name || 'mesh'} at ${hit.distance.toFixed(1)} of ${face.distanceTo(from).toFixed(1)} m`);
  }
  return found.join(', ');
}

// ================================================================ flow
if (PART_ === 'flow') {
  // ---- caught: nothing
  chase(1, 1, 900, 0);
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 0, hand: 1, nos: 0 });
  log.length = 0;
  for (let i = 0; i < 200 && !log.some(l => l[0] === 'caught'); i++) {
    step(0.1);
    const x = busy()[0];
    if (x && x.h.on) move(x.h, b.s - 5.2, b.lat, 0, 0);
  }
  await wait(300);
  ok(log.some(l => l[0] === 'caught') && !st.wanted && C.chase.last?.bounty === null, 'caught: no bounty, nothing in the save');
  ok(!document.querySelector('.wb-card'), 'and none on the Pulled over screen');
  D.menu().close();

  // ---- away at heat 2, a short one: the bounty, level 1 and its sticker
  chase(2, 2);
  ok(away(4), 'got away');
  const got = C.chase.last?.bounty,
    c = card();
  ok(got && got.b === W.bountyOf(C.chase.last) && got.b >= 70000 && st.wanted?.total === got.b && st.wanted.n === 1, `the bounty is in the save: ${JSON.stringify(st.wanted)}`);
  ok(got.was === 0 && got.level === 1 && got.prizes.length === 1 && got.prizes[0].kind === 'sticker', `one ordinary chase is wanted level 1: ${got.prizes[0]?.text}`);
  ok(c && !c.hidden && c.querySelector('.wb-card.wb-up') && c.textContent.includes('懸賞金') && c.textContent.includes('¥' + got.b.toLocaleString('en')), 'the card shows it: ' + c.querySelector('.wb-card')?.textContent);
  ok(c.querySelectorAll('.ch-facts > div').length === 7 && c.querySelectorAll('.wb-prize').length === 1, 'under the seven rows of the report, with what the level gives');
  ok(pops.filter(t => /^Wanted level 1$/.test(t)).length === 1, 'one short word for the new level: ' + pops.filter(t => /Wanted/.test(t)));
  ok(JSON.parse(localStorage['mayonaka.campaign'] || '{}').wanted?.total === got.b, 'and it is written down at once');
  const r = c.getBoundingClientRect();
  ok(r.left >= 0 && r.right <= innerWidth * (phone ? 0.47 : 0.3) && r.top >= 0 && r.bottom <= innerHeight, `${name}: the card keeps to the left, ${r.left | 0} to ${r.right | 0} of ${innerWidth}, ${r.top | 0} to ${r.bottom | 0} of ${innerHeight}`);
  // tonight's line, said or put there, stands in its place: nothing may lie under the card
  step(1.2);
  hud();
  const nl = $('nightline'),
    said = nl && !nl.hidden;
  if (nl && !said) ((nl.hidden = false), (nl.textContent = 'Clean 0.1 of 6 km'));
  ok(nl && !under().length, `${name}: nothing under the card, tonight's line ${said ? 'said' : 'put up'} beside it: ${under().join(', ')}`);
  if (nl && !said) nl.hidden = true;
  step(9);
  ok(!c.hidden, 'with a new level the card stays longer than nine seconds');
  step(5);
  ok(c.hidden, 'and goes by itself');

  // ---- a second, longer one at heat 3 with a block passed: level 2 and the better jammer
  chase(3, 2, 800, 30);
  step(0.5);
  P.wire.tell('block', C.road, 300, 0);
  P.wire.tell('through', true);
  ok(away(20), 'got away again');
  const two = C.chase.last.bounty;
  ok(two.b === W.bountyOf(C.chase.last) && C.chase.last.blocks === 1 && st.wanted.total === got.b + two.b && st.wanted.best.length === 2 && st.wanted.best[0][0] === two.b, `a longer chase at heat ${C.chase.last.heat} with a block: ¥${two.b.toLocaleString('en')}, ¥${st.wanted.total.toLocaleString('en')} in all`);
  ok(two.level === 2 && two.prizes[0]?.kind === 'tool' && W.toolOf(st, 'jammer').time > TOOLS.jammer.time, `two ordinary chases are level 2: ${two.prizes[0]?.text}`);
  step(15);

  // ---- a chase with nothing new: no pop, the short card, the way to the next level
  const popped = pops.length;
  chase(2, 1);
  ok(away(2), 'a third');
  ok(!card().querySelector('.wb-up') && /to level 3/.test(card().textContent) && pops.slice(popped).every(t => !/Wanted level/.test(t)), 'no new level: the card says how far it is: ' + card().querySelector('.wb-next')?.textContent);
  step(10);
  ok(card().hidden, 'and it is gone after nine seconds');

  // ---- an event's chase gives nothing
  const before = JSON.stringify(st.wanted),
    shake = EVENTS.find(e => e.type === 'shake');
  C.put(shake.di ?? 0, shake.s ?? 500, -2.1, 0);
  C.start(shake.id);
  for (let i = 0; i < 100 && C.mode !== 'run'; i++) step(0.1);
  cruise(30);
  log.length = 0;
  for (let i = 0; i < 600 && C.mode === 'run'; i++) {
    step(0.1);
    if (i % 10 === 0) for (const x of busy()) if (x.h.on && !x.still) (x.h.leave(), P.dismiss(x));
  }
  ok(log.some(l => l[0] === 'away') && JSON.stringify(st.wanted) === before && C.chase.last.bounty === null, `${shake.id}: got away in an event, no bounty`);
  await wait(200);
  D.menu().close?.();
  C.roam();

  // ---- the tools: better in a free roam chase, as sold in an event
  st.wanted.total = W.LEVELS[9];
  C.career.state.tools = { own: ['jammer', 'pulse', 'decoy'], carry: ['jammer', 'decoy'] };
  chase(3, 2);
  step(0.5);
  const T = C.tools;
  T.cool = {};
  const used = T.use('decoy', 'player');
  step(0.2);
  ok(used && T.fake.on && T.fake.two === true && T.fakeO2?.visible, `at level 10 a decoy is two sets for ${W.toolOf(st, 'decoy').time} s: ${JSON.stringify({ t: +T.fake.t.toFixed(1), two: T.fake.two })}`);
  let lasted = 0;
  for (let i = 0; i < 200 && T.fake.on; i++) (step(0.1), (lasted += 0.1));
  ok(!T.fake.on && !T.fakeO2.visible && lasted > TOOLS.decoy.time, `and both are gone when it ends, after ${lasted.toFixed(1)} s (as sold: ${TOOLS.decoy.time})`);
  P.clear();
  ok(C.police.state === 'calm' && W.level(st) === 10, 'the level alone starts nothing: ' + C.police.state);

  // ---- the board at the bar
  D.menu().open('bar');
  await wait(300);
  const scr = () => document.querySelector('.cm-screen'),
    head = scr()?.querySelector('[data-k="row-board"]');
  ok(head && /ten best chases/.test(head.textContent) && /Level 10/.test(head.textContent), 'the bar has the board: ' + head?.textContent);
  head.click();
  await wait(300);
  const rows = [...scr().querySelectorAll('.wb-list li')],
    mine = scr().querySelector('.wb-list .wb-you'),
    places = W.board(st, W.monthOf(new Date(2026, 11, 29, 21)), C.career.chapter());
  ok(rows.length === 10 && mine && /You/.test(mine.textContent) && mine.textContent.includes('¥' + two.b.toLocaleString('en')), `ten rows, yours among them: ${mine?.textContent}`);
  ok(rows.map(x => x.querySelector('b').textContent).join() === '1,2,3,4,5,6,7,8,9,10' && places.find(p => p.you).place === +mine.querySelector('b').textContent, 'in order, you where the rules put you');
  ok(scr().querySelectorAll('.wb-levels li').length === 10 && scr().querySelectorAll('.wb-levels .wb-got').length === 10, 'and the ten levels with what each gives');
  const sw = scr().querySelector('[data-k="wanted-frame"]');
  ok(sw && /on$/.test(sw.textContent) && C.career.worn(st.current).frame === 2, 'the plate frame is on: ' + sw?.textContent);
  sw.click();
  await wait(300);
  ok(/off$/.test(scr().querySelector('[data-k="wanted-frame"]').textContent) && C.career.worn(st.current).frame !== 2, 'and can be taken off');
  scr().querySelector('[data-k="wanted-frame"]').click();
  await wait(300);
  const wide = [...scr().querySelectorAll('.wb-list li, .wb-levels li')].filter(x => x.scrollWidth > x.clientWidth + 1 || x.getBoundingClientRect().right > innerWidth);
  ok(!wide.length, `${name}: every row of the board fits: ` + wide.map(x => x.textContent).join(' | '));
  D.menu().close();
  await wait(200);
  D.menu().open('records');
  await wait(300);
  ok(/Wanted level 10 of 10/.test(scr()?.textContent || '') && scr().querySelectorAll('.wb-best li').length === 3, 'Records: the level, the sum and the best chases');
  D.menu().close();
  await wait(200);

  // ---- the police boxes
  C.roam();
  st.wanted.total = W.LEVELS[1];
  const boxes = C.chase.boxes,
    count = () => {
      let n = 0;
      D.world[3].group.traverse(o => (n += /^koban-/.test(o.name) ? 1 : 0));
      return n;
    };
  for (const [i, k] of W.BOXES.entries()) {
    C.put(3, k.s - 14, Math.sign(k.lat) * 5.4, 0, k.road);
    step(0.6);
    if (!i) ok(count() === 2 && boxes.boxes.length === 2 && boxes.shows === false, 'downtown: two police boxes, the road safety notice on their boards');
    const m = boxes.boxes[i].mesh,
      box = new D.THREE.Box3().setFromObject(m);
    ok(m.visible && m.isMesh && !m.children.length, `${k.id}: one mesh, drawn from ${k.s - 14}`);
    const why = inside(m),
      behind = hidden(m, k);
    ok(!why, `${k.id}: nothing of the world inside it: ${why}`);
    ok(inside(m, 1.5), `${k.id}: (the same look a metre and a half further back does find the house)`);
    ok(!behind, `${k.id}: the board is seen from the kerb lane, 12 m before and after: ${behind}`);
    out.push(`     ${k.id}: ${(box.max.x - box.min.x).toFixed(1)} x ${(box.max.y - box.min.y).toFixed(1)} x ${(box.max.z - box.min.z).toFixed(1)} m`);
  }
  ok(count() === 2, 'driving there again builds no more');
  const pic = () => boxes.picture().toDataURL(),
    notice = pic();
  st.wanted.total = W.LEVELS[2];
  step(0.6);
  const mineP = pic();
  ok(boxes.shows === true && mineP !== notice, 'from wanted level 3 the board shows your car');
  step(2);
  ok(pic() === mineP, 'the same picture while nothing changes');
  const paint0 = st.cars[st.current].look.paint;
  C.career.setLook(st.current, { paint: 4 });
  C.fit();
  step(0.6);
  const red = pic();
  ok(red !== mineP, 'another paint: painted again');
  C.career.setLook(st.current, { paint: paint0 });
  C.fit();
  step(0.6);
  ok(pic() === mineP, 'and back: exactly the first picture');
  C.put(2, 900, -2.1, 0);
  step(0.6);
  C.put(3, W.BOXES[0].s + 400, -5.4, 0, W.BOXES[0].road);
  step(0.6);
  ok(!boxes.boxes[0].mesh.visible, 'out of sight it is not drawn');

  // ---- the one you passed on the board leaves a message
  const due = st.mail?.due.find(d => d.k === 'board'),
    { BOARD_LINES } = await import('./js/wanted-lines.js');
  ok(due && st.wanted.rang.includes(due.r), 'somebody you passed has a message for you: ' + due?.r);
  C.roam();
  P.clear();
  C.put(2, 900, -2.1, 14);
  cruise(14);
  st.stats.km += 60;
  st.mail.s = 1e6;
  const note = () => $('mailnote');
  for (let i = 0; i < 300 && !(note() && !note().hidden); i++) step(0.1);
  const letter = st.mail.box.find(x => x.k === 'board');
  ok(note() && !note().hidden && letter && !letter.o, `it comes while you drive, with no rematch in it: ${note()?.textContent.slice(0, 80)}`);
  const Mail = await import('./js/messages.js');
  ok(letter && Mail.lines(letter).join('|') === BOARD_LINES[letter.r].join('|') && note().textContent.includes('A message'), 'in their own words about the board: ' + (letter && Mail.lines(letter)[0]));
}

// ================================================================ shots
if (PART_ === 'shots') {
  // the card with its bounty, tonight's line beside it
  chase(3, 2, 1000, 30);
  step(0.5);
  P.wire.tell('block', C.road, 300, 0);
  P.wire.tell('through', true);
  P.wire.tell('out', busy()[0].h, 'wreck', 0);
  away(24);
  step(1);
  hud();
  const nl = $('nightline');
  if (nl && nl.hidden) ((nl.hidden = false), (nl.textContent = 'Clean 0.1 of 6 km'));
  D.frame(0.016, true);
  await photo(`card-${name}`);
  out.push('card: ' + card().textContent + '  under it: ' + (under().join(', ') || 'nothing'));
  step(15);
  // the board at the bar, at level 3 with two chases
  st.wanted.total = Math.max(st.wanted.total, W.LEVELS[2]);
  D.menu().open('bar');
  await wait(400);
  document.querySelector('[data-k="row-board"]').click();
  await wait(400);
  document.querySelector('[data-k="row-board"]').scrollIntoView({ block: 'start' });
  await wait(200);
  await photo(`board-${name}`);
  document.querySelector('.wb-levels')?.scrollIntoView({ block: 'start' });
  await wait(200);
  await photo(`levels-${name}`);
  D.menu().close();
  await wait(300);
  // the police boxes: the notice, then the poster, from the car and close
  C.roam();
  D.rig.set?.(0);
  const boxes = C.chase.boxes;
  for (const [i, k] of W.BOXES.entries()) {
    C.put(3, k.s - 13, Math.sign(k.lat) * 5.4, 0, k.road);
    C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 1, hand: 1, nos: 0 });
    C.clearTraffic?.();
    step(0.7);
    hud();
    D.frame(0.016, true);
    await snap(`${k.id}-${name}`);
  }
  await save(`poster-${name}`, boxes.picture().toDataURL());
  // close, from the kerb lane and from across the road
  for (const [i, k] of W.BOXES.entries()) {
    const side = Math.sign(k.lat);
    for (const [view, free] of [
      ['near', [side * 4.2, 1.5, -1.5, side * 11, 1.45, 1.6]],
      ['across', [-side * 5.4, 1.6, -9, side * 11, 1.3, 1]],
    ])
      await save(`${k.id}-${view}-${name}`, D.shot({ d: 3, road: k.road, s: k.s, lat: side * 5.4, kmh: 0, traffic: [], free, fov: view === 'near' ? 50 : 40 }).url);
  }
  out.push('poster: ' + boxes.shows);
}
out.push(`${out.filter(l => l.startsWith('ok')).length} ok, ${bad} failed`);
return out.join('\n');
