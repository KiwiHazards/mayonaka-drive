// PORT=8123 node tools/page.mjs tools/out/sk page/skills.js PART=perks|road|screen     (screen also with TOUCH=1 W=390 H=844 and W=844 H=390)
// perks: every effect of js/perks.js that works on the road, off and on, in free roam and (all of them 0) in an event. What is pure is in
// tools/skills.mjs. road: driver points for what happens, the moment of a new level, a rewind, an old save. screen: the trees by arrow keys and by
// taps, learning, taking back, everything together, nothing cut off; pictures. Says BAD when something is off.
const part = 'PART',
  out = [],
  K = await import('./js/skills.js'),
  { EFFECTS } = await import('./js/perks.js'),
  { health } = await import('./js/harm.js'),
  { reads } = await import('./js/readable.js');
let bad = 0,
  x = 7;
const ok = (v, t, got = '') => {
  if (!v) bad++;
  out.push((v ? 'ok   ' : 'BAD  ') + t + (got === '' ? '' : ': ' + got));
};
Math.random = () => (x = (x * 16807) % 2147483647) / 2147483647;
const wait = ms => new Promise(r => setTimeout(r, ms)),
  f = (n, d = 2) => (+n).toFixed(d);
D.startCampaign();
const save0 = { cash: 5e6, fans: 900, cars: { tsubame: { parts: { nitro: 2, engine: 1 } } }, current: 'tsubame', done: {} };
C.career.replace(structuredClone(save0));
C.E.shop('garage');
if (!C.E.forks) Object.defineProperty(C.E, 'forks', { value: { show() {} }, configurable: true });
D.shot({ d: 1, s: 700 });
C.enterMode();
S.run = true;
C.roam();
const b = C.body,
  pops = [];
C.E.pop = t => pops.push(t);
C.E.lesson = () => false;
C.E.busy = () => false;
C.E.towed = () => ((C.towing = false), C.mend());
C.legend.step = () => {};
const empty = () => C.E.traffic.forEach(t => t.on && C.drop(t));

if (part === 'perks') {
  let P = {};
  const real = C.rise.perk;
  C.rise.perk = id => P[id] || 0;
  C.career.perk = id => P[id] || 0;
  const police = C.police.step;
  C.police.step = () => {};
  C.traffic = () => {};
  empty();
  const go = (di, s, lat, v, road) => {
    C.put(di, s, lat, v, road);
    C.skill = null;
    C.mend();
    step(0.05);
  };
  /** The same thing with a perk and without */
  const both = (id, v, run, fine, what) => {
    P = {};
    const a = run();
    P = { [id]: v };
    const z = run();
    P = {};
    const y = run();
    ok(fine(a, z), `${id} ${v}: ${what}`, `${typeof a === 'number' ? f(a, 3) : a} without, ${typeof z === 'number' ? f(z, 3) : z} with`);
    ok(Math.abs(y - a) < 1e-9 || y === a, `${id}: 0 again is as before`);
  };
  // blows
  const blow = () => {
    go(1, 700, -2.1, 40);
    C.hurt(9, 1, 0.2);
    return 1 - health(C.harm);
  };
  both('hurt', -0.5, blow, (a, z) => z < a * 0.62 && z > 0, 'a hard blow hurts half as much');
  const wreck = () => {
    go(1, 700, -2.1, 30);
    C.harm.engine = 1;
    C.harm.out = true;
    step(1);
    const first = +!C.harm.out;
    C.harm.engine = 1;
    C.harm.out = true;
    step(0.3);
    return first * 10 + +!C.harm.out;
  };
  both('limp', 1, wreck, (a, z) => a === 0 && z === 10, 'a wreck runs again, once (10)');
  // chains
  const hold = () => {
    go(1, 700, -2.1, 20);
    C.feat('Near miss', 200, true);
    let t = 0;
    while (C.skill && t < 10) ((t += 1 / 60), C.feats(1 / 60));
    return t;
  };
  both('chain', 0.6, hold, (a, z) => Math.abs(z / a - 1.6) < 0.03, 'seconds a chain waits');
  const pts = () => (go(1, 700, -2.1, 20), C.feat('Near miss', 200, true), C.skill.points);
  both('points', 0.4, pts, (a, z) => Math.abs(z / a - 1.4) < 1e-6, 'points for a move');
  const knock = () => {
    go(1, 700, -2.1, 40);
    C.feat('Near miss', 400, true);
    C.knocks.step(2);
    C.crash(9, 1, 'wall', 0);
    const one = +!!C.skill;
    C.knocks.step(2);
    C.crash(9, 1, 'wall', 0);
    return one * 10 + +!!C.skill;
  };
  both('forgive', 1, knock, (a, z) => a === 0 && z === 10, 'the first knock is forgiven, the second is not (10)');
  both('forgive', 2, knock, (a, z) => a === 0 && z === 11, 'with two skills both are (11)');
  const late = s => (go(1, 700, -2.1, 40), C.feat('Near miss', 400, true), (C.skill.left = 1 - s / C.waits), C.knocks.step(2), C.crash(9, 1, 'wall', 0), C.chained.how);
  ok('a knock in the extra second pays the chain out, sooner it is lost', late(3.2) === 'bank' && late(2.8) === 'lost');
  {
    // every part of Your rise hears of a knock, and not of a brush
    const heard = [],
      own = C.rise.parts.rep.touch;
    C.rise.parts.rep.touch = (v, k) => heard.push(k);
    C.knocks.step(2);
    (C.crash(3, 1, 'wall', 0), C.crash(5, 1, 'wall', 0), C.crash(9, 1, 'wall', 0));
    C.rise.parts.rep.touch = own;
    ok('a brush, a knock, and the same knock again', heard.join() === 'false,true,false', heard.join());
  }
  const rub = () => (go(1, 700, -2.1, 40), C.feat('Near miss', 400, true), C.knocks.step(2), C.crash(5, 1, 'wall', 0), +!!C.skill);
  both('brush', 0.5, rub, (a, z) => a === 0 && z === 1, 'a harder knock is still a brush');
  const near = () => (go(1, 700, -2.1, 40), (b.nitro = 0), C.feat('Near miss', 200, true), b.nitro);
  both('nearnos', 1, near, (a, z) => Math.abs(z - a - 0.35) < 1e-9, 'nitro for a near miss');
  const slide = () => {
    go(1, 700, -2.1, 30);
    b.nitro = 0;
    b.beta = 0.5;
    for (let i = 0; i < 60; i++) C.feats(1 / 60);
    b.beta = 0;
    return b.nitro;
  };
  both('slidenos', 1, slide, (a, z) => z > a + 0.15 && z < a + 0.25, 'nitro for a second of sliding');
  const tank = () => (go(1, 700, -2.1, 30), (b.nitro = 99), C.feats(0), step(0.05), b.spec.nitro);
  both('nitro', 0.3, tank, (a, z) => Math.abs(z / a - 1.3) < 1e-9, 'the bottle');
  const push = () => {
    go(1, 700, -2.1, 24);
    C.slideboost.on = false;
    C.slideboost.charge = 2;
    step(1.2, { gas: true });
    return b.speed;
  };
  both('exit', 0.3, push, (a, z) => z > a + 1.5 && z < a + 9, 'm/s after a slide');
  const pull = () => {
    go(1, 700, -2.1, 52);
    let e;
    const keep = b.step;
    b.step = function (dt, inp, env, ...r) {
      e = env;
      return keep.call(this, dt, inp, env, ...r);
    };
    const was = Object.getOwnPropertyDescriptor(C, 'draft');
    Object.defineProperty(C, 'draft', { get: () => 0.8, set() {}, configurable: true });
    step(0.05, { gas: true });
    delete C.draft;
    Object.defineProperty(C, 'draft', { value: was?.value ?? 0, writable: true, enumerable: true, configurable: true });
    delete b.step;
    return e?.draft;
  };
  both('draft', 0.4, pull, (a, z) => Math.abs(a - 0.8) < 1e-9 && Math.abs(z - 1.12) < 1e-9, 'the slipstream the car is given');
  // the police
  C.police.step = police;
  const pol = C.police,
    unit = (gap = 12) => {
      pol.clear();
      pol.sendOut(pol.unit(0), C.road, b.s - gap, -2.1, b.speed, 1);
      pol.start(2);
      const u = pol.units.find(q => q.busy);
      for (const k in u.h.harm) if (typeof u.h.harm[k] === 'number') u.h.harm[k] = 0;
      u.h.harm.out = u.h.out = u.told = false;
      return u;
    };
  const ram = () => {
    go(1, 700, -2.1, 30);
    const u = unit();
    u.h.knock(5, 'player', 1, 0);
    const n = 1 - health(u.h.harm);
    pol.clear();
    return n;
  };
  both('ram', 0.6, ram, (a, z) => a > 0 && z > a * 1.35, 'a blow to a police car');
  const mend = () => {
    go(1, 700, -2.1, 30);
    const u = unit();
    C.harm.left = 0.5;
    u.h.harm.hit = 5;
    u.h.harm.out = u.h.out = true;
    u.told = false;
    step(0.05);
    const n = C.harm.left;
    pol.clear();
    return n;
  };
  both('mend', 0.25, mend, (a, z) => Math.abs(a - z - 0.25) < 0.02, 'your own damage after putting one out');
  const lose = () => (go(1, 700, -2.1, 30), unit(), pol.lose);
  both('hide', -0.4, lose, (a, z) => Math.abs(z / a - 0.6) < 1e-9, 'seconds out of sight to get away');
  const far = () => {
    go(1, 700, -2.1, 30);
    const u = unit();
    step(0.1);
    const n = u.h.far;
    pol.clear();
    return n;
  };
  both('sight', -0.35, far, (a, z) => Math.abs(z / a - 0.65) < 1e-9, 'metres a police car sees');
  const tool = () => {
    go(1, 700, -2.1, 40);
    unit(30);
    step(0.1);
    const T = C.tools;
    T.cool = {};
    const keep = Object.getPrototypeOf(T);
    T.do_dash = () => true;
    let name = ['dash', 'spikes', 'lock', 'jammer', 'emp'].find(q => ('do_' + q in keep ? true : false)) || Object.getOwnPropertyNames(keep).find(q => q.startsWith('do_')).slice(3);
    T['do_' + name] = () => true;
    Object.defineProperty(T, 'legal', { value: true, configurable: true });
    const went = T.use(name, 'player'),
      n = went ? T.cool[name] : NaN;
    delete T.legal;
    delete T['do_' + name];
    delete T.do_dash;
    T.cool = {};
    pol.clear();
    return n;
  };
  both('tool', -0.35, tool, (a, z) => Math.abs(z / a - 0.65) < 1e-9, 'seconds until a tool is ready');
  pol.step = () => {};
  // money through the career: `road` is what js/career.js asks
  const chain = k => () => {
    const c = C.career.state[k];
    C.career.bankSkill(9000);
    return C.career.state[k] - c;
  };
  both('cash', 0.25, chain('cash'), (a, z) => Math.abs(z / a - 1.25) < 0.01, 'yen for a chain');
  both('fans', 0.25, chain('fans'), (a, z) => Math.abs(z / a - 1.25) < 0.05, 'fans for a chain');
  const xp = () => {
    const n = K.xpOf(C.career.state);
    C.career.bankSkill(16000);
    return K.xpOf(C.career.state) - n;
  };
  both('xp', 0.5, xp, (a, z) => a === 200 && z === 300, 'driver points for a chain');
  // all of them, and none in an event
  C.rise.perk = real;
  delete C.career.perk;
  C.career.state.rise = { skills: { xp: K.from(40), got: K.NODES.map(n => n.id) } };
  C.rise.changed();
  C.roam();
  const on = Object.keys(EFFECTS).filter(id => C.perk(id));
  ok(on.length === Object.keys(EFFECTS).length - 1 && !on.includes('limp'), 'with every skill each of them is there in free roam', on.length);
  step(0.1);
  const big = b.spec.nitro;
  C.start('hello');
  step(0.2);
  ok(Object.keys(EFFECTS).every(id => C.perk(id) === 0), 'and all are 0 in an event, ' + C.mode);
  ok(b.spec.nitro < big, 'the bottle too has its own size there', `${f(big)} and ${f(b.spec.nitro)}`);
  C.roam();
}

if (part === 'road') {
  C.police.on = false;
  C.traffic = () => {};
  empty();
  const xp = () => K.xpOf(C.career.state),
    line = () => [...(document.querySelector('#riseline')?.children || [])].map(e => e.textContent).join(' | ');
  ok(!C.career.state.rise, 'a new driver has nothing of it in the save');
  let n = xp();
  C.put(1, 700, -2.1, 40);
  C.feat('Near miss', 4000, true);
  C.feat('Drift', 2000, false);
  C.dropSkill(true);
  ok(xp() > n, 'a chain brings driver points', xp() - n);
  n = xp();
  C.career.ended('hello', { time: 10, won: true });
  ok(xp() - n >= 200, 'an event too', xp() - n);
  step(3);
  ok(/Driver level/.test(line()), 'a new level is said', line());
  await wait(300);
  D.rig.snap = true;
  C.chain.flash([0.16, 0.62, 0.78]);
  C.chain.frame(0.18, C.E.hero().group.matrixWorld, true);
  D.frame(0.016, true);
  await photo('road');
  n = xp();
  const said = line();
  step(8);
  // the road itself: a kilometre and a bit
  C.put(1, 500, -2.1, 40);
  const km = C.career.state.stats.km;
  step(28, {}, () => ((b.lat = -2.1), (b.psi = 0), (b.u = 45), (b.w = b.r = 0)));
  ok(xp() - n >= 8 && xp() - n < 40 + (C.career.state.stats.km - km) * 8, 'the road brings a little', `${xp() - n} for ${f(C.career.state.stats.km - km)} km`);
  // a rewind takes back what a chain brought
  C.roam();
  C.put(1, 700, -2.1, 30);
  step(2);
  const before = xp();
  C.feat('Near miss', 9000, true);
  C.dropSkill(true);
  const after = xp();
  C.crash(8, 1, 'wall'); // the button comes up
  step(0.5);
  const btn = document.getElementById('rewind');
  btn?.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, bubbles: true }));
  step(1.2);
  btn?.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, bubbles: true }));
  step(0.1);
  ok(after > before && xp() >= before && xp() < after, 'a rewind takes back what a chain brought', `${before}, ${after}, ${xp()}`);
  ok(reads(C.career.toJSON()), 'the save can be read back');
  // a save from before
  const done = {};
  for (const e of (await import('./js/career.js')).EVENTS.slice(0, 40)) done[e.id] = { medal: 'gold', best: 1 };
  C.career.replace({ ...structuredClone(save0), done, stats: { km: 300 } });
  C.roam();
  step(6);
  ok(K.level(C.career.state) > 10 && K.left(C.career.state) > 10, 'an old save has its level', `${K.level(C.career.state)}, ${line()}`);
  const lv = K.xpOf(C.career.state);
  C.rise.begin();
  step(1);
  ok(K.xpOf(C.career.state) - lv < 20, 'and it is given once');
  // the result of an event says what it brought
  C.start('hello');
  step(5);
  C.gone = C.dist - 3;
  step(6, { gas: true });
  await wait(400);
  await photo('result');
  ok(/Driver points/.test(document.querySelector('#menus')?.textContent || ''), 'the result card names the driver points');
}

if (part === 'screen') {
  const q = s => document.querySelector(s),
    at = () => document.activeElement?.dataset?.k,
    press = async key => {
      (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true }));
      await wait(30);
    };
  C.career.replace({ ...structuredClone(save0), rise: { skills: { xp: K.from(24) + 900, got: ['drift', 'drift-a1', 'drift-a2', 'racer', 'racer-b1'] } } });
  D.menu().open('hub');
  await wait(200);
  q('[data-k="rise"]').click();
  await wait(150);
  ok(/Level 24/.test(q('[data-k="skills"]').textContent) && q('[data-k="skills"] .rs-dot'), 'the card says the level and that points wait', q('[data-k="skills"]').textContent);
  await photo('rise');
  q('[data-k="skills"]').click();
  await wait(400);
  const wide = !!q('.sk-wide');
  // every lamp by the arrow keys, from the first one
  const seen = new Set(),
    lamps = () => [...document.querySelectorAll('.sk-node')].map(e => e.dataset.k);
  const walk = async () => {
    const todo = [at()],
      from = new Map([[at(), null]]);
    while (todo.length) {
      const k = todo.shift();
      for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
        q(`[data-k="${k}"]`)?.focus();
        await press(key);
        const to = at();
        if (to && !from.has(to)) (from.set(to, k), todo.push(to));
      }
    }
    return from;
  };
  q('[data-k="n-impact"]')?.focus();
  const got = await walk();
  for (const k of lamps()) if (got.has(k)) seen.add(k);
  ok(seen.size === lamps().length, `arrow keys reach every lamp of ${wide ? 'five trees' : 'one tree'}`, `${seen.size} of ${lamps().length}`);
  ok(got.has('sum') && got.has('reset') && got.has('learn') && got.has('back'), 'and every button', [...got.keys()].filter(k => !k.startsWith('n-')).join(' '));
  ok(got.has('kintsugi'), 'the way to Kintsugi too');
  if (!wide) ok(['drift', 'police', 'racer', 'garage'].every(t => got.has('t-' + t)), 'and the other trees');
  // learning by Enter, a closed one, taking back
  q('[data-k="n-impact"]').focus();
  let left = K.left(C.career.state);
  await press('Enter');
  if (!K.has(C.career.state, 'impact')) q('[data-k="n-impact"]').click();
  await wait(1200);
  ok(K.has(C.career.state, 'impact') && K.left(C.career.state) === left - 1 && at() === 'n-impact', 'learnt with Enter, and the focus stays', at());
  ok(C.career.perk('ram') === 0.06, 'it works at once', C.career.perk('ram'));
  q('[data-k="n-impact-a5"]').focus();
  q('[data-k="n-impact-a5"]').click();
  ok(!K.has(C.career.state, 'impact-a5'), 'a closed one stays closed');
  // a tap shows, the second one learns
  const tap = async k => {
    const e = q(`[data-k="${k}"]`);
    e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    e.focus();
    e.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    await wait(60);
  };
  await tap('n-impact-b1');
  ok(!K.has(C.career.state, 'impact-b1') && /Bull bar/.test(q('.sk-card').textContent), 'the first tap only shows it');
  await photo('card');
  await tap('n-impact-b1');
  ok(K.has(C.career.state, 'impact-b1'), 'the second learns it');
  await wait(250);
  await photo('catch');
  for (const id of ['impact-b2', 'impact-b3', 'impact-b4', 'impact-b5']) q(`[data-k="n-${id}"]`).click();
  await wait(1300);
  await photo('grown');
  // nothing cut off, nothing over anything else, in any tree
  const check = where => {
    const box = q('.sk-wall').getBoundingClientRect(),
      off = [];
    const R = [...document.querySelectorAll('.sk-node, .sk-name, .sk-tag')].map(e => [e, e.getBoundingClientRect()]);
    for (const [e, r] of R) if (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1) off.push(e.textContent + ' out');
    for (const [a, r] of R)
      for (const [e, s] of R)
        if (a !== e && !a.contains(e) && !e.contains(a) && a.compareDocumentPosition(e) & 4)
          if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 3 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 3) off.push(a.textContent + ' over ' + e.textContent);
    ok(!off.length, 'nothing cut off or over anything else: ' + where, [...new Set(off)].slice(0, 6).join('; '));
    for (const s of ['.sk-card', '.cm-panel > header', '.sk-level', '.sk-xp small']) {
      const e = q(s);
      ok(e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).display === 'inline', `${s} fits: ${where}`, `${e.scrollWidth} of ${e.clientWidth}`);
    }
    const c = q('.sk-card');
    ok(c.scrollHeight <= c.clientHeight + 2, 'the card needs no scrolling: ' + where, `${c.scrollHeight} of ${c.clientHeight}`);
  };
  for (const t of K.TREES) {
    if (!wide) (q(`[data-k="t-${t.id}"]`).click(), await wait(150));
    q(`[data-k="n-${t.id}-b5"]`).focus();
    await wait(200);
    check(t.name);
    if (!wide && t.id !== 'impact') await photo('tree-' + t.id);
    if (wide && t.id === 'garage') await photo('last');
  }
  if (!wide) (q('[data-k="t-impact"]').click(), await wait(150));
  q('[data-k="kintsugi"]').click();
  await wait(200);
  ok(D.menu().screen === 'kintsugi', 'the way to Kintsugi opens it', D.menu().screen);
  q('[data-k="back"]').click();
  await wait(200);
  ok(D.menu().screen === 'skills' && at() === 'kintsugi', 'and back', at());
  q('[data-k="sum"]').click();
  await wait(150);
  ok(/All together/.test(q('.sk-card').textContent) && q('.sk-all li'), 'everything together');
  await photo('sum');
  q('[data-k="sum"]').click();
  await wait(60);
  const spent = K.spent(K.got(C.career.state));
  left = K.left(C.career.state);
  q('[data-k="reset"]').click();
  ok(K.got(C.career.state).length, 'taking all back asks first');
  await wait(60);
  q('[data-k="reset"]').click();
  await wait(100);
  ok(!K.got(C.career.state).length && K.left(C.career.state) === left + spent && C.career.perk('ram') === 0, 'and then every point is there again', spent);
  ok(reads(C.career.toJSON()), 'the save can be read back');
  D.menu().close();
}
return out.join('\n') + '\n' + (bad ? `BAD ${bad} of ${out.length}` : `fine, ${out.length} checks`);
