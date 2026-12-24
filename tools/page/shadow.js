// PORT=8280 node tools/page.mjs OUT page/shadow.js PART=rate|shots HABIT=same,mix SEEDS=3 PACE=0.9 ONLY=all
// The six duels of the rival who learns you, driven by an average driver with habits. same: always passes on the left, brakes
// late, burns nitro early, moves across when followed. mix: takes turns at each. Every duel is driven twice from the same
// numbers, with what they have counted and with nothing counted, so the road itself cannot make the difference.
// PART=shots: pictures of the card, the event card, a duel and the result.
if (!window.racer) eval(await (await fetch('tools/racer.js')).text());
if (!window.citypilot) eval(await (await fetch('tools/citypilot.js')).text());
const R = await import('./js/shadow.js'),
  L = await import('./js/shadow-lines.js'),
  { EVENTS } = await import('./js/career.js'),
  { profile, accel } = await import('./js/drive.js');
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const M = await import('./js/shadow-drive.js');
if (Number.isFinite(+'SKILL')) R.WHO.skill = +'SKILL';
if (Number.isFinite(+'LIFT')) M.TUNE.lift = +'LIFT';
if (Number.isFinite(+'OWN')) for (const e of EVENTS) if (e.shadow) e.lift = +'OWN'; // tries another strength for the duel in ONLY
D.shot({ d: 0, s: 478 });
const career = C.career,
  st = career.state,
  out = [];
st.cash = 1e9;
st.fans = 1e6;
career.pickStarter('tsubame');
career.addCar('kagero');
for (const p of ['nitro', 'engine', 'tyres']) st.cars.kagero.parts[p] = 2;
career.select('kagero');
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.save = () => {};
let res = null;
C.E.showResults = (e, r) => (res = r);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  b = C.body;

/** The driver: racer.js on the loop and citypilot.js downtown, both used by other tests, with habits laid over them */
const driver = (who, pace) => {
  const turns = { side: 0, brake: 0, nitro: 0, defend: 0 },
    pick = k => (who === 'same' ? 0 : turns[k]++ % 2);
  let pass = null,
    brake = 0,
    bendOn = false,
    def = null,
    nit = null,
    pf = {},
    spec = null;
  // braking late is the car's own brakes, early is under half of them
  const made = (sp, curve, len, o) => {
    if (spec !== sp) ((spec = sp), (pf = {}));
    return (pf[brake] ||= profile(brake ? { ...sp, brake: sp.brake * 0.4 } : sp, curve, len, o));
  };
  const lane = own => {
    const cr = C.cr,
      r = C.rivals[0],
      mine = cr ? cr.e : b.lat,
      his = cr ? r.city.e : r.lat,
      gap = r.gone - C.gone, // metres they are ahead
      wide = cr ? 5.5 : 6.4;
    // getting by: on the side the habit says
    if (gap > -2 && gap < 40) {
      pass ??= pick('side');
      return clamp(his + (pass ? 3 : -3), -wide, wide);
    }
    pass = null;
    // somebody behind
    if (gap < -3 && gap > -24) {
      if (!def && Math.abs(his - mine) > 0.8) def = { how: pick('defend'), at: mine, side: Math.sign(his - mine) };
      if (def) return def.how ? def.at : clamp(def.at + def.side * 2.4, -wide, wide);
    } else if (gap < -40 || gap > 0) def = null;
    return own;
  };
  return () => {
    const cr = C.cr,
      bend = cr ? C.shadow.turn(cr.u, b.spec.grip) : C.shadow.bend(C.G(S.di, b.s), b.spec.grip);
    if (bend && !bendOn) {
      const next = pick('brake');
      if (next !== brake) {
        brake = next;
        if (C._rc) C._rc.sp = null;
        if (cr) cr._psp = null;
      }
    }
    bendOn = !!bend;
    if (cr) window.citypilot(C, { profile: (sp, curve, len, o) => made(sp, curve, len, o), k: pace, lane });
    else window.racer(C, S, { prof: sp => made(sp, g => C.curveG(g), C.loop, { skill: 0.95, wet: C.wet }), k: pace, lane });
    // nitro: a long press on a straight, in the half the habit says
    const straight = !bend || bend.d > 120,
      half = C.gone / C.dist < 0.5 ? 0 : 1;
    if (!b.burning) nit = null;
    let nos = 0;
    if (straight && b.speed > 25 && b.nitro > (b.burning ? 0 : 1)) {
      const want = who === 'same' ? 0 : turns.nitro % 2;
      if (half === want) {
        nos = 1;
        if (nit == null) ((nit = want), who === 'mix' && turns.nitro++);
      }
    }
    const read = C.read;
    C.read = () => {
      const i = read.call(C);
      i.nos = nos;
      return i;
    };
  };
};

const duel = (id, who, pace, s) => {
  seed = s;
  C.roam();
  delete C.read;
  res = null;
  C._rc = null;
  C.start(id);
  const drive = driver(who, pace);
  let margin = null;
  for (let i = 0; i < 60 * 500 && !res; i++) {
    if (C.mode === 'grid') step(1 / 60);
    else
      step(1 / 60, {}, () => {
        if (C.mode === 'run') {
          drive();
          margin = C.gone - C.rivals[0].gone;
        }
      });
  }
  return { won: !!res?.won, margin: Math.round(margin), word: res?.shadow?.learned };
};

const ids = EVENTS.filter(e => e.shadow).map(e => e.id);

/** What a player who has raced a while arrives with */
const before = who => {
  delete st.shadow;
  for (let i = 0; i < 6; i++)
    R.learn(st, Object.fromEntries(R.KEYS.map(k => [k, who === 'same' ? [1, 0] : i % 2 ? [1, 0] : [0, 1]])));
};
if ('PART' === 'flow') {
  let bad = 0;
  const ok = (v, what) => (v || bad++, out.push((v ? 'ok  ' : 'NOT ') + what));
  const go = id => {
    C.roam();
    delete C.read;
    res = null;
    C._rc = null;
    C.start(id);
    for (let i = 0; i < 900 && C.mode !== 'run'; i++) step(1 / 60);
  };
  const drive = (sec, who = 'same') => {
    const d = driver(who, 0.9);
    step(sec, {}, () => C.mode === 'run' && d());
  };
  const finish = () => {
    delete C.read;
    C.gone = C.dist + 1;
    const r = C.rivals;
    step(4, { gas: true }, () => C.cr && (C.cr.u = C.cr.T.finish + 2));
  };
  delete st.shadow;
  st.done.boss1 = st.done.boss2 = { medal: 'gold', best: 100 };
  // an ordinary race: counted at its end, and only there
  go('race3');
  drive(40);
  const seen = JSON.stringify(C.shadow.seen);
  ok(!st.shadow, 'nothing written while the race runs: ' + seen);
  C.roam();
  ok(!st.shadow, 'a race left early counts for nothing');
  go('race3');
  drive(70);
  const t = C.shadow.seen;
  C.end(true);
  step(3);
  ok(
    R.KEYS.every(k => (t[k][0] + t[k][1] > 0) === !!st.shadow?.h?.[k]),
    'counted at the end: ' + JSON.stringify(t) + ' ' + JSON.stringify(st.shadow?.h),
  );
  // rewind: what is taken back is not counted
  go('race3');
  drive(9);
  C.shadow.t.side0 = 1;
  drive(1);
  const mark = C.rewind.clock;
  drive(2);
  C.shadow.t.side0 = 4;
  delete C.read;
  const uses = C.rewind.uses;
  step(1.5, { rew: true });
  step(0.2);
  ok(uses > 0 && C.shadow.t.side0 === 1, 'a rewind takes back the tally: ' + C.shadow.t.side0);
  // never faster than their car
  go('shadow1');
  let most = 0;
  const d = driver('same', 0.9);
  let v = 0;
  for (let i = 0; i < 60 * 200 && C.mode !== 'done'; i++)
    step(1 / 60, {}, () => {
      if (C.mode !== 'run') return;
      d();
      const r = C.rivals[0],
        over = (r.v - v) * 60 - Math.max(0, accel(r.spec, Math.max(0, v))) - (r.burn ? C.shadow.boost(r) : 0);
      if (i > 300) most = Math.max(most, over);
      v = r.v;
    });
  ok(most < 0.6, 'their car never pulls harder than it can: ' + most.toFixed(2) + ' m/s2 over');
  step(4);
  ok(res?.shadow?.learned, 'a sentence after the duel: ' + res?.shadow?.learned);
  ok(C.replay.ready || (C.replay.tape?.n || 0) > 100, 'the duel has a film: ' + C.replay.tape?.n + ' frames');
  // the card on the road
  C.roam();
  delete C.read;
  C.put(0, 500, -5.4, 0);
  st.done = { boss1: st.done.boss1, boss2: st.done.boss2 };
  delete st.shadow?.told;
  for (let i = 0; i < 40 && !st.shadow?.told; i++) (C.put(0, 500, -5.4, 0), step(1, { gas: true })); // another card may be up first
  const card = document.querySelector('#shadownote');
  ok(card && !card.hidden && st.shadow.told === 1, 'the card: ' + card?.textContent);
  // a save with it loads exactly
  const flat = v => (v && typeof v === 'object' ? JSON.stringify(Object.keys(v).sort().map(k => [k, flat(v[k])])) : JSON.stringify(v));
  const { Career } = await import('./js/career.js');
  const a = career.toJSON(),
    z = new Career(career.toJSON()).toJSON(),
    diff = Object.keys({ ...a, ...z }).filter(k => flat(a[k]) !== flat(z[k]));
  ok(!diff.includes('shadow'), 'what they counted comes back exactly');
  out.push('    keys this test made that differ: ' + diff.map(k => k + ' ' + JSON.stringify(a[k]) + ' -> ' + JSON.stringify(z[k])).join(', '));
  out.push(bad ? 'FAILED ' + bad : 'all right');
  return out.join('\n');
}

if ('PART' === 'shots') {
  window.keepui = true;
  document.querySelectorAll('style').forEach(s => s.textContent.includes('#deck,#title') && s.remove());
  document.body.classList.add('driving', 'camp');
  st.done.boss1 = st.done.boss2 = { medal: 'gold', best: 100 };
  before('same');
  const menu = D.menu(),
    { eventById } = await import('./js/career.js');
  const hud = () => (menu.hud(C.hud()), D.frame(0.016, true));
  C.roam();
  C.put(0, 500, -5.4, 0);
  step(12, { gas: true });
  step(0.5, { gas: true });
  hud();
  await new Promise(r => setTimeout(r, 1500));
  await photo('card');
  C.shadow.hide();
  menu.open('messages');
  await new Promise(r => setTimeout(r, 600));
  await photo('messages');
  menu.open('event', 'shadow1');
  await new Promise(r => setTimeout(r, 600));
  await photo('event');
  menu.close?.();
  delete C.read;
  C.start('shadow1');
  for (let i = 0; i < 900 && C.mode !== 'run'; i++) step(1 / 60);
  const d = driver('mix', 0.9);
  step(14, {}, () => d());
  C.rivals[0].g += C.gone - C.rivals[0].gone + 9; // theirs, ahead, to be seen
  C.rivals[0].gone = C.gone + 9;
  C.rivals[0].lat = C.body.lat + 2.4;
  step(0.05);
  hud();
  await photo('duel');
  delete C.read;
  C.E.showResults = (e, r) => menu.results(e, r);
  C.gone = C.dist + 1;
  step(4, { gas: true });
  await new Promise(r => setTimeout(r, 600));
  await photo('result');
  for (let i = 1; i < 6; i++) st.done['shadow' + i] = { medal: 'gold', best: 100 };
  menu.close?.();
  C.roam();
  C.start('shadow6');
  for (let i = 0; i < 900 && C.mode !== 'run'; i++) step(1 / 60);
  C.gone = C.dist + 1;
  step(4, { gas: true });
  await new Promise(r => setTimeout(r, 600));
  await photo('last');
  return 'pictures taken';
}
for (const who of 'HABIT'.split(',')) {
  const all = ids.map(() => ({ with: [], blank: [] }));
  for (let n = 0; n < SEEDS; n++) {
    before(who);
    ids.forEach((id, i) => {
      if ('ONLY' !== 'all' && !'ONLY'.split(',').includes(id)) return;
      const keep = JSON.stringify(st.shadow),
        pace = PACE + (n - (SEEDS - 1) / 2) * 0.02,
        s = 101 + n * 37 + i * 11;
      delete st.shadow;
      all[i].blank.push(duel(id, who, pace, s));
      st.shadow = JSON.parse(keep);
      const r = duel(id, who, pace, s);
      all[i].with.push(r);
      if (!n) out.push(`${who} ${id}: ${r.word}`);
    });
    out.push(`${who} counters after ${JSON.stringify(st.shadow?.h)}`);
  }
  let wins = 0,
    base = 0,
    of = 0,
    lost = 0;
  ids.forEach((id, i) => {
    const a = all[i].with,
      z = all[i].blank;
    if (!a.length) return;
    const w = a.filter(x => x.won).length,
      w0 = z.filter(x => x.won).length,
      mean = l => l.reduce((t, x) => t + x.margin, 0) / l.length;
    wins += w;
    base += w0;
    of += a.length;
    lost += mean(z) - mean(a);
    out.push(
      `${who} ${id}: won ${w}/${a.length} (nothing counted ${w0}/${z.length}), at the line ${a.map(x => x.margin).join(' ')} m (${z.map(x => x.margin).join(' ')}), counting costs ${Math.round(mean(z) - mean(a))} m`,
    );
  });
  out.push(`${who}: won ${wins}/${of} with the counters, ${base}/${of} without, mean cost ${Math.round(lost / ids.length)} m`);
}
return out.join('\n');
