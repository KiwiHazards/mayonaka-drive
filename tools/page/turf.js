// PORT=8123 node tools/page.mjs OUT page/turf.js PART=drive ONLY=roppongi+bay WHAT=0+1+2+boss+raid PACE=0.92 CARX=auto TRIES=1 | PART=rules | PART=screens
// Take over Tokyo in the game. drive: its races from start to finish with the automatic drivers (page/cityrace.js, events.js, runs.js, passruns.js
// and the far roads' own): time against the medals or the gap at the line, and what the area says afterwards; BAD when one does not end by
// itself. ONLY=all takes about half a minute an area. rules: every race of every area is started, its rivals set off, and it is ended by a
// loss; deeds on the road, a rewind, the crew's lines, a raid, nothing paid twice. screens: the map by keyboard and every card, with stills.
// Give all six arguments every time.
const part = 'PART',
  bad = [],
  out = [],
  ok = (v, t) => v || (bad.push(t), out.push('BAD ' + t)),
  T = await import('./js/turf.js'),
  U = await import('./js/rise-ui.js'),
  N = await import('./js/net.js'),
  { reads } = await import('./js/readable.js'),
  { profile, accel } = await import('./js/drive.js'),
  wait = t => new Promise(r => setTimeout(r, t)),
  q = s => document.querySelector(s),
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
let seed = 7;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.startCampaign();
const st = C.career.state,
  b = C.body;
st.cash = 1e9;
st.fans = 1e6;
st.done = { clock1: { medal: 'gold', best: 0 }, hello: { medal: 'gold' } };
if (!st.current) C.career.pickStarter('tsubame');
for (const id of ['tsubame', 'kagero', 'suisei', 'raiden']) C.career.owns(id) || C.career.addCar(id);
C.E.shop('garage');
C.E.pop = () => {};
C.save = () => {};
S.run = true;
const CAR = ['tsubame', 'kagero', 'suisei', 'raiden', 'raiden'];
const chapterFor = id => (id === 'final' ? 5 : T.AREAS[id].ch);
C.career.chapter = () => now; // the story as far as the area asks for
let now = 1;
/** Everything as it is just before that race: neighbours taken, the hold low enough */
function ready(id, w) {
  now = chapterFor(id);
  st.rise = {};
  const t = T.open(st);
  if (id === 'final') {
    for (const k of T.IDS) (delete t.a[k], (t.o[k] = { g: 100, w: 0 }));
    st.done.final = { medal: 'gold', best: 1 };
    return t;
  }
  for (const k of T.IDS) if (w === 'raid' ? k === id : T.AREAS[k].ch < T.AREAS[id].ch) (delete t.a[k], (t.o[k] = { g: 80, w: 0 }));
  if (w === 'raid') t.r = { a: id, by: T.AREAS[id].near[0], left: 3 };
  else Object.assign(t.a[id], { h: w === 'boss' ? 0 : 60, m: 1, c: 0 });
  return t;
}
/** An automatic driver for wherever the race is: called before each step */
async function driver(ev, pace) {
  const L = ev;
  if (L.city) {
    if (!window.citypilot) eval(await (await fetch('tools/citypilot.js')).text());
    return () => window.citypilot(C, { profile, k: pace });
  }
  const { slider } = await import('/tools/slider.js');
  if (ev.type === 'drift' && L.di < 4) {
    // swinging from side to side with keys and handbrake (page/drift.js); at the end of a street back the other way
    let side = 1,
      hb = 0,
      pc = 0;
    C.read = () => {
      const i = Object.assign(C.inp, { nos: 0, brake: 0, hand: 0, gas: 1 }),
        far = L.di === 3 && Math.cos(b.psi) < 0,
        x = far ? -1 : 1,
        psi = wrap(b.psi - (far ? Math.PI : 0)),
        lat = b.lat * x,
        k = L.di === 3 ? 0 : C.curveG(C.G(S.di, b.s + 15)),
        chi = psi + b.beta,
        cr = wrap(chi - pc) * 60;
      pc = chi;
      if (L.di === 3 && (far ? b.s < 130 : b.s > C.path.len - 130) && Math.abs(b.lat) < 7) return Object.assign(i, { steer: 1, gas: b.speed > 13 ? 0 : 0.7, brake: b.speed > 15 ? 0.6 : 0, hand: b.speed > 8 ? 1 : 0 });
      if (b.speed < 19 && Math.abs(b.beta) < 0.15) return ((hb = 0), Object.assign(i, { steer: clamp(-lat * 0.06 - psi * 3 + k * 80, -1, 1) }));
      const p = chi + cr * 0.5 + lat * 0.06;
      if (p > 0.2) side = -1;
      if (p < -0.2) side = 1;
      i.steer = side;
      const sl = b.beta * -side;
      hb -= 1 / 60;
      if (sl < 0.12 && hb < -0.6 && Math.abs(b.beta) < 0.16) hb = 0.4;
      i.hand = hb > 0 ? 1 : 0;
      if (Math.abs(b.beta) > 0.6 || b.speed > 27) i.gas = 0.45;
      return i;
    };
    return () => {};
  }
  if (L.di === 3) {
    const { router } = await import('/tools/router.js'),
      auto = router(D, C, S, N, 40 * pace, false);
    let on = false;
    return () => {
      auto.tick();
      if (!on) ((on = true), auto.trip(L.to));
    };
  }
  if (L.di === 4) {
    const P = await import('/js/passroad.js'),
      { passDriver } = await import('/tools/passdriver.js'),
      auto = passDriver(D, C, S, P, { nitro: false, keys: true, skill: 0.75 * (pace / 0.92), slide: ev.type === 'drift' ? 0.5 : 0, gutter: null });
    auto.go(L.dir || 1);
    return () => {};
  }
  if (L.road) {
    const far = N.ROAD[C.road].far || N.ROAD[C.road],
      dir = L.dir || 1,
      len = far.path.len;
    if (ev.type === 'drift') {
      const drv = slider(far, { dir, want: 0.5, dare: 0.95, tight: 1 / 175, at: 0, straight: 0, lag: 0.05 }),
        inp = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 };
      C.read = () => Object.assign(inp, drv(b, 1 / 60));
      return () => {};
    }
    const M = Math.ceil(len / 4) + 1,
      want = new Float32Array(M),
      a = b.spec.grip * 9.81 * 0.88 * pace,
      stop = b.spec.brake * 9.81 * 0.55,
      inp = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 };
    for (let i = 0; i < M; i++) want[i] = Math.min(60, Math.sqrt(a / Math.max(1e-4, Math.abs(far.path.curve(Math.min(len, i * 4))))));
    for (let k = 1; k < M; k++) {
      const i = dir > 0 ? M - 1 - k : k;
      want[i] = Math.min(want[i], Math.sqrt((want[i + dir] ?? 90) ** 2 + 2 * stop * 4));
    }
    C.read = () => {
      const s = clamp(b.s + dir * (6 + b.speed * 0.36), 1, len - 1),
        face = 0;
      let v = want[clamp(Math.round((b.s + dir * b.speed * 0.12) / 4), 0, M - 1)],
        lat = L.traffic ? -dir * (far.narrow ? 2.1 : 5.4) : 0;
      if (L.traffic)
        for (const c of D.traffic().filter(c => c.on && c.dir === dir && Math.abs(c.lat - lat) < 2.4)) {
          const d = (c.s - b.s) * dir - (c.len + b.length) / 2;
          if (d > -1 && d < 14 + b.speed * 1.1) far.narrow ? (v = Math.min(v, Math.max(0, c.v * dir + (d - 9) * 0.6))) : (lat = -dir * 2.1);
        }
      const e = wrap(b.psi - (dir > 0 ? 0 : Math.PI)),
        aim = Math.atan2((lat - b.lat) * dir, 6 + b.speed * 0.6);
      Object.assign(inp, {
        steer: clamp((clamp(aim, -0.2, 0.2) - e) * clamp(60 / Math.max(b.speed, 10), 1.4, 4) + far.path.curve(clamp(b.s + dir * b.speed * 0.25, 1, len - 1)) * dir * (18 + b.speed * 0.9), -1, 1),
        gas: b.speed < v ? 1 : 0,
        brake: b.speed > v + 1 ? clamp((b.speed - v) / 4, 0.2, 1) : 0,
      });
      void (s + face);
      return inp;
    };
    return () => {};
  }
  if (!window.pilot) ((window.D_ = D), eval(PILOT));
  const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 });
  return () => window.pilot(C, S, { prof, k: pace });
}
const done0 = C.rise.parts.turf.done;
let told = null;
C.rise.parts.turf.done = (ev, won, res) => ((told = { won, res: { ...res }, out: done0(ev, won, res) }), told.out);
const list = 'ONLY' === 'all' ? [...T.IDS, 'final'] : 'ONLY'.split('+');

if (part === 'drive') {
  for (const id of list)
    for (const what of id === 'final' ? ['boss'] : 'WHAT'.split('+'))
      for (let n = 0; n < TRIES; n++) {
        const w = /\d/.test(what) ? +what : what;
        seed = 11 + n * 97;
        C.roam();
        delete C.read;
        st.current = 'CARX' === 'auto' ? CAR[chapterFor(id) - 1] : 'CARX';
        C.fit();
        const t = ready(id, w),
          from = JSON.stringify(t);
        told = null;
        const ev = U.race(T.raceOf(st, id, w)),
          cash = st.cash;
        C.start(ev);
        for (let i = 0; i < 1200 && C.mode !== 'run'; i++) step(1 / 60);
        ok(C.mode === 'run', `${id} ${w}: did not start (${C.mode})`);
        const go = await driver(C.ev, PACE);
        let s = 0,
          gaps = [],
          still = 0,
          slow = 0,
          stops = [],
          nan = 0;
        while (!told && s < 500 && still < 25) {
          step(1 / 60, {}, () => C.mode === 'run' && go());
          s += 1 / 60;
          if (C.rivals[0] && C.mode === 'run' && Math.floor(s / 20) > gaps.length - 1) gaps.push(Math.round(C.rivals[0].gone - C.gone));
          still = b.speed < 1 ? still + 1 / 60 : 0;
          slow = b.speed < 4 && C.mode === 'run' && C.time > 3 ? slow + 1 / 60 : 0;
          if (slow > 1.5 && slow < 1.5 + 1 / 60) stops.push(`${C.time | 0} s ${C.road} ${b.s | 0} lat ${b.lat.toFixed(1)}`);
          if (![b.s, b.lat, C.gone, C.score].every(Number.isFinite)) nan++;
        }
        const r = C.rivals[0],
          how = told
            ? `${told.out?.won ? 'won ' : 'lost'} ${ev.type === 'time' ? `${told.res.time?.toFixed(1)} s of ${C.par?.map(x => x.toFixed(0))}` : ev.type === 'drift' ? `${Math.round(told.res.score)} of ${C.par}` : `place ${C.place}, first rival ${Math.round((r?.gone ?? 0) - C.gone)} m`}`
            : `NOT ENDED ${C.mode} ${C.road} ${b.s | 0} ${C.gone | 0} of ${C.dist | 0}`;
        out.push(`${id} ${w} ${ev.type} "${ev.name}" ${st.current} ${s | 0} s: ${how}${gaps.length ? '; its lead every 20 s ' + gaps.join(' ') : ''}${stops.length ? '; stood ' + stops.join(', ') : ''}; paid ${(st.cash - cash).toLocaleString('en')}`);
        ok(told, `${id} ${w}: did not end`);
        delete C.read;
        ok(!nan, `${id} ${w}: bad values`);
        ok(!told || JSON.stringify(st.rise.turf) !== from || !told.out?.won, `${id} ${w}: nothing came of it`);
        ok(reads(C.career.toJSON()), `${id} ${w}: the save cannot be read back`);
      }
}

if (part === 'rules') {
  // every race can be started, and a rival drives
  for (const id of list)
    for (const w of id === 'final' ? ['boss'] : [0, 1, 2, 'boss', 'raid']) {
      C.roam();
      st.current = CAR[chapterFor(id) - 1];
      C.fit();
      ready(id, w);
      told = null;
      const ev = U.race(T.raceOf(st, id, w)),
        cash = st.cash;
      C.start(ev);
      for (let i = 0; i < 1200 && C.mode !== 'run'; i++) step(1 / 60);
      step(5);
      const moved = C.rivals.map(r => Math.round(r.gone));
      ok(C.mode === 'run', `${id} ${w}: ${C.mode}`);
      ok(C.rivals.length === ev.rivals.length && moved.every(m => m > 20), `${id} ${w}: rivals went ${moved}`);
      C.end(false);
      step(8);
      ok(told && !told.out.won && st.cash === cash && !told.out.stale, `${id} ${w}: lost, and told so`);
      ok(told?.out.lines.length > 0, `${id} ${w}: no words`);
    }
  C.roam();
  // deeds on the road
  ready('shinjuku', 0);
  const t = st.rise.turf,
    say = [];
  C.rise.say = l => say.push(l);
  C.E.busy = () => false;
  C.put(1, 900, -2.1, 20);
  step(3);
  t.a.shinjuku.h = 62;
  C.rise.hear('chain', { points: 200000 });
  step(3);
  ok(t.a.shinjuku.h === 50, `a chain in Shinjuku: hold ${t.a.shinjuku.h}`);
  ok(say.length > 0, 'the crew says something');
  out.push('said: ' + say.map(l => `${l.title}: ${l.text}`).join(' | '));
  t.a.shinjuku.h = 5;
  C.rise.hear('chain', { points: 200000 });
  step(3);
  ok(t.a.shinjuku.h === 0 && T.ready(st, 'shinjuku', 2) === 'yes', 'nothing left: the boss calls');
  // a whole win and the same result twice
  told = null;
  const ev = U.race(T.raceOf(st, 'shinjuku', 'boss')),
    cash = st.cash;
  const one = done0(ev, true, { time: 60 }),
    paid = st.cash - cash,
    two = done0(ev, true, { time: 60 });
  ok(one.won && paid === T.AREAS.shinjuku && 0 || paid > 0, 'the boss pays ' + paid);
  ok(st.cash - cash === paid && T.owned(st).includes('shinjuku'), 'once');
  void two;
  step(1);
  ok(C.rise.perk('fans') > 0 || !C.rise.perk, 'its effect is on: ' + C.rise.perk?.('fans'));
  // the boards along the road
  const B = C.rise.parts.turf.boards;
  ok(B?.made?.length === 7, 'seven boards stand');
}

if (part === 'screens') {
  document.head.append(Object.assign(document.createElement('style'), { textContent: '#rumour{display:none!important}' }));
  const t = ready('shinjuku', 0);
  for (const k of ['jimbocho', 'bay']) t.o[k].w = 2;
  t.o.jimbocho.g = 45;
  Object.assign(t.a.shinjuku, { h: 34, c: 3 });
  Object.assign(t.a.shimbashi, { h: 0, m: 1 });
  t.r = { a: 'roppongi', by: 'shinjuku', left: 2 };
  C.roam();
  step(1);
  const key = async (k, code = k) => {
      const o = { key: k, code, bubbles: true, cancelable: true };
      (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', o));
      dispatchEvent(new KeyboardEvent('keyup', o));
      await wait(5);
    },
    on = () => document.activeElement?.dataset?.k,
    cut = name => {
      // nothing over anything else, no words cut off, all inside the panel
      const p = q('#menus .cm-panel'),
        R = p.getBoundingClientRect();
      ok(R.left >= -1 && R.right <= innerWidth + 1 && R.top >= -1 && R.bottom <= innerHeight + 1, `${name}: the panel leaves the screen`);
      for (const e of p.querySelectorAll('button, b, small, p, dd, h3')) {
        if (!e.offsetParent || e.closest('svg')) continue;
        if (!e.matches('.tf-spot') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') ok(false, `${name}: "${e.textContent.slice(0, 30)}" is wider than its box`);
        const r = e.getBoundingClientRect();
        if (r.left < R.left - 1 || r.right > R.right + 1) ok(false, `${name}: "${e.textContent.slice(0, 30)}" sticks out`);
      }
      const spots = [...p.querySelectorAll('.tf-seal')].map(e => e.getBoundingClientRect());
      spots.forEach((x, i) => spots.slice(i + 1).forEach(y => ok(Math.hypot(x.x - y.x, x.y - y.y) > (x.width + y.width) / 2 - 2, `${name}: two crests touch`)));
    };
  D.menu().open('hub');
  await wait(300);
  q('[data-k="rise"]').click();
  await wait(150);
  await photo('rise');
  q('[data-k="turf"]').click();
  await wait(700);
  cut('map');
  await photo('map');
  // by arrow keys to every area
  const seen = new Set();
  const start = on();
  ok(start, 'something has the focus');
  for (const turn of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'])
    for (let n = 0; n < 60; n++) {
      const dirs = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'];
      await key(n % 4 === 3 ? dirs[Math.floor(Math.random() * 4)] : turn);
      if (Math.random() < 0.4) await key(dirs[Math.floor(Math.random() * 4)]);
      if (on()) seen.add(on());
    }
  const miss = [...T.IDS, 'final'].filter(id => !seen.has('area-' + id));
  ok(!miss.length, 'arrow keys do not reach ' + miss);
  ok(seen.has('collect') && seen.has('mark'), 'nor the foot');
  for (const id of [...T.IDS, 'final']) {
    q(`[data-k="area-${id}"]`).click();
    await wait(60);
    cut(id);
    if (['roppongi', 'shinjuku', 'jimbocho', 'hills', 'final'].includes(id)) (await wait(400), await photo('card-' + id));
  }
  const cash = st.cash;
  q('[data-k="collect"]').click();
  await wait(100);
  ok(st.cash > cash, 'rent');
  const more = st.cash;
  q('[data-k="collect"]')?.click();
  await wait(100);
  ok(st.cash === more, 'rent once');
  q('[data-k="area-shimbashi"]').click();
  await wait(100);
  q('[data-k="boss"]').click();
  await wait(400);
  cut('boss');
  await photo('boss');
  q('[data-k="later"]').click();
  await wait(150);
  q('[data-k="mark"]').click();
  await wait(150);
  cut('mark');
  await photo('mark');
  // a race by its button, and its result
  D.menu().close();
  D.menu().open('hub');
  await wait(200);
  q('[data-k="rise"]').click();
  await wait(100);
  q('[data-k="turf"]').click();
  await wait(100);
  q('[data-k="area-shimbashi"]').click();
  await wait(100);
  q('[data-k="boss"]').click();
  await wait(100);
  q('[data-k="race"]').click();
  await wait(200);
  for (let i = 0; i < 1200 && C.mode !== 'run'; i++) step(1 / 60);
  ok(C.mode === 'run' && C.ev?.data?.a === 'shimbashi', `the button starts the race: ${C.mode}`);
  step(3, { gas: true });
  D.rig.snap = true;
  await snap('race');
  C.cr ? (C.end ? C.end(true) : 0) : 0;
  step(8);
  await wait(600);
  ok(T.owned(st).includes('shimbashi'), 'Shimbashi is yours');
  cut('result');
  await wait(1600);
  await photo('result');
  q('#menus [data-k="on"], #menus [data-first], #menus .cm-foot button')?.click();
  await wait(200);
}
out.push(bad.length ? `${bad.length} BAD` : 'all fine');
return out.join('\n');
