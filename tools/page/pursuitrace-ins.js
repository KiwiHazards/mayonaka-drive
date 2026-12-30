// PORT=8123 node tools/page.mjs OUT page/pursuitrace.js PART=rate IDS=all WHO=average TRIES=10 SEED=1 | PART=rules | PART=shots
// Hot pursuit races (js/hotrace.js) with an automatic driver (tools/pursuitdriver.js).
// rate: each event so many times: the place, how often caught, who of the rivals was, police cars put out, how the road blocks
//   went, the longest time a rival stood, rivals inside a police car. OWN=0.9 tries another strength of the field.
// rules: where they join, you through every gap, over the spikes, stopped, a rival stopped, the field at a block, tools, again, left.
// cost: draw calls at each road block with everybody about.
// shots: every event's first road block from two distances. trace, pace: one race told as it goes, for finding faults.
const { profile } = await import('./js/drive.js'),
  { EVENTS, RIVALS } = await import('./js/career.js'),
  { BOSSES } = await import('./js/takedown.js'),
  read = f => fetch('/tools/' + f).then(r => r.text());
eval(await read('racer.js'));
eval(await read('pursuitdriver.js'));
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
const G = C.career,
  arg = (v, d) => (/^[A-Z]+$/.test(v) ? d : v),
  part = arg('PART', 'rate'),
  who = arg('WHO', 'average'),
  tries = +arg('TRIES', 10),
  first = +arg('SEED', 1),
  ids = arg('IDS', 'all'),
  out = [],
  mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
G.state.cash = 1e9;
G.state.fans = 1e6;
G.pickStarter('tsubame');
for (const id of ['momo', 'kagero', 'suisei', 'raiden', 'gekko', 'royale', 'tsubame']) if (!G.owns(id)) G.addCar(id);
C.enterMode();
S.run = true;
C.save = () => {};
const pops = [];
C.E.pop = t => pops.push(t);
let res = null;
C.E.showResults = (e, r) => (res = r);
const b0 = () => `${C.body.s.toFixed(1)},${C.body.lat.toFixed(1)} v ${C.body.speed.toFixed(1)} psi ${C.body.psi.toFixed(2)} police ${C.hostiles.filter(h => h.on && h.gap < 20).map(h => `${h.order.mode} ${(h.s - C.body.s).toFixed(1)},${h.lat.toFixed(1)}`)} cars ${C.E.traffic.filter(h => h.on && Math.abs(h.s - C.body.s) < 20).map(h => `${(h.s - C.body.s).toFixed(1)},${h.lat.toFixed(1)}`)}`;
const HOT = EVENTS.filter(e => e.hot),
  list = HOT.filter(e => ids === 'all' || ids.split('+').includes(e.id)),
  prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95, wet: C.wet });
// what somebody has by then: stock early on, tuned later
const CAR = { 2: ['kagero', 0], 3: ['suisei', 1], 4: ['raiden', 1], 5: ['raiden', 2] };
// another strength of the field, to try: OWN=0.9
if (arg('OWN', 0)) for (const e of HOT) e.hot.own = +arg('OWN', 0);
const dress = e => {
  let [id, level] = CAR[e.chapter];
  G.state.current = id;
  for (; level >= 0; level--) {
    G.state.cars[id].parts = level ? { engine: level, power: level, tyres: level, brakes: level, nitro: 1 } : {};
    if (!e.cls || G.eligible(e.id).ok) break;
  }
};
/** One race to its end. each(): after every step */
const drive = (id, how = who, each) => {
  res = null;
  pops.length = 0;
  C._rc = C._ch = null;
  const e = EVENTS.find(x => x.id === id);
  dress(e);
  C.start(id);
  if (!window.HK) { window.HK = 1; const M0 = Object.getPrototypeOf(C.hot).meet; Object.getPrototypeOf(C.hot).meet = function (r, dt) { const near = this.units.find(u => u.busy && Math.abs(u.h.s - this.camp.local(r.g)) < 6 && Math.abs(u.h.lat - r.lat) < 2); const a = near && +(near.h.s - this.camp.local(r.g)).toFixed(3); M0.call(this, r, dt); if (near) (window.MEET ||= {})[r.r.id] = [a, +(near.h.s - this.camp.local(r.g)).toFixed(3), +this.camp.time.toFixed(3)]; }; }
  const T = { stand: 0, inside: 0, still: new Map(), nan: 0, blocks: [], block: 0 };
  let steps = 0;
  while (!res && steps++ < 420 * 60 && C.mode !== 'roam') {
    if (C.mode === 'run') chaser(C, S, { prof, who: how });
    step(1 / 60);
    each?.();
    if (C.mode !== 'run') continue;
    // yourself, no faster than walking for ten seconds
    T.me = C.body.speed < 2.5 && C.time > 6 ? (T.me || 0) + 1 / 60 : 0;
    if (T.me > 10 && !T.stuck) T.stuck = `${id} you at ${C.time.toFixed(0)} s, block ${C.hot.now ? (C.hot.now.at - C.gone).toFixed(0) : '-'} up ${C.hot.up}: ${b0()}`;
    for (const r of C.rivals) {
      const s = C.local(r.g);
      if (!Number.isFinite(r.g + r.lat + r.v)) T.nan++;
      if (r.nicked) continue;
      const q = r.v < 2 && C.time > 4 ? (T.still.get(r) || 0) + 1 / 60 : 0;
      T.still.set(r, q);
      T.stand = Math.max(T.stand, q);
      if (q > 8 && !T.why) {
        const q = C.hot.now,
          near = (l, f) => l.filter(h => h.on && Math.abs(h.s - s) < 25).map(f).join(' ');
        T.why = `${id} ${r.r.id} at ${C.time.toFixed(0)} s, block ${q ? (q.at - r.gone).toFixed(0) : '-'} up ${C.hot.up} lat ${r.lat.toFixed(1)}>${r.to.toFixed(1)} way ${r.way} miss ${r.miss} down ${r.down || 0} sore ${r.sore || 0} me ${(C.gone - r.gone).toFixed(0)},${C.body.lat.toFixed(1)} police ${near(C.hostiles, h => `${h.order.mode} ${(h.s - s).toFixed(1)},${h.lat.toFixed(1)} v${h.speed.toFixed(1)}`)} cars ${near(C.E.traffic, h => `${(h.s - s).toFixed(1)},${h.lat.toFixed(1)} v${h.v.toFixed(1)}`)} rivals ${C.rivals.filter(o => o !== r && Math.abs(o.gone - r.gone) < 25).map(o => `${(o.gone - r.gone).toFixed(1)},${o.lat.toFixed(1)} v${o.v.toFixed(1)}`)}`;
      }
      for (const h of C.hostiles)
        if (h.on && h.road === C.road) {
          const c = Math.abs(Math.cos(h.psi)),
            k = Math.abs(Math.sin(h.psi));
          if (Math.abs(h.s - s) < (r.len + h.length * c + h.width * k) / 2 - 0.5 && Math.abs(h.lat - r.lat) < (r.wid + h.width * c + h.length * k) / 2 - 0.5) {
            T.inside++;
            const u = C.hot.units.find(u => u.h === h), key = `${r.r.id}${r.nicked ? ' nicked' : ''}${r.down > 0 ? ' down' : ''} with ${u.with ? 1 : 0} still ${u.still} mode ${h.order.mode} out ${!!h.out} kerbed ${!!h.kerbed} block ${C.hot.now ? Math.round((C.hot.now.at - r.gone) / 20) * 20 : '-'}`;
            const o = ((window.INS ||= {})[key] ||= { n: 0, first: `t ${C.time.toFixed(1)} rv ${r.v.toFixed(1)} hv ${h.speed?.toFixed(1)} psi ${h.psi.toFixed(2)} ds ${(h.s - s).toFixed(1)} dl ${(h.lat - r.lat).toFixed(1)}` });
            o.n++;
            if ((window.TR ||= []).length < 24) TR.push(`${C.time.toFixed(3)} rlen ${r.len} hlen ${h.length} off ${h.off} rs ${s.toFixed(2)} hs ${h.s.toFixed(2)} into ${((r.len + h.length * c + h.width * k) / 2 - Math.abs(h.s - s)).toFixed(2)} ylap ${((r.wid + h.width * c + h.length * k) / 2 - Math.abs(h.lat - r.lat)).toFixed(2)} | meet ${JSON.stringify(window.MEET)}`);
          }
        }
    }
  }
  C.read = Object.getPrototypeOf(C).read;
  return { ...T, res, pops: [...pops], rivals: C.rivals, report: C.chase.last };
};
if (part === 'rate') {
  for (const e of list) {
    const all = [];
    for (let i = 0; i < tries; i++) {
      seed = first * 1000 + i * 37 + 5;
      const n = { nick: '', time: 0, lead: 0 };
      const t = drive(e.id, who);
      n.place = t.res?.place ?? 0;
      n.why = t.res?.why || (t.res ? '' : 'never ended');
      n.time = C.time;
      if (!t.res) out.push(`  never ended: ${e.id} try ${i + 1}, ${C.gone.toFixed(0)} of ${C.dist.toFixed(0)}, ${S.di}:${b0()}`);
      n.nick = t.rivals.filter(r => r.nicked).map(r => r.r.id);
      n.out = t.report?.out ?? 0;
      n.blocks = t.report?.blocks ?? 0;
      n.spikes = t.pops.filter(x => x.startsWith('Spikes')).length;
      Object.assign(n, { stand: t.stand, inside: t.inside, nan: t.nan });
      all.push(n);
      if (t.why) out.push('  stands: ' + t.why);
      if (t.stuck) out.push('  stands: ' + t.stuck);
      n.gaps = t.rivals.filter(r => !r.nicked).map(r => Math.round(r.gone - C.gone)).sort((a, b) => b - a);
    }
    const c = f => all.filter(f).length;
    out.push(
      `${e.id} ${who} ${G.state.current} ${G.rating(G.state.current).class}: podium ${c(n => n.place && n.place <= 3)}, won ${c(n => n.place === 1)}, caught ${c(n => n.why === 'Pulled over')} of ${tries}, places ${all.map(n => n.place || 'x').join('')}, ` +
        `gaps to third ${all.map(n => n.gaps[2] ?? '-').join('/')}, rivals stopped ${all.map(n => n.nick.length).join('')} (${[...new Set(all.flatMap(n => n.nick))].join(' ')}), police out ${mean(all.map(n => n.out)).toFixed(1)}, blocks ${mean(all.map(n => n.blocks)).toFixed(1)}, own spikes ${mean(all.map(n => n.spikes)).toFixed(1)}, ` +
        `${mean(all.map(n => n.time)).toFixed(0)} s, longest stand ${Math.max(...all.map(n => n.stand)).toFixed(1)} s, inside ${all.map(n => n.inside).join('/')}, NaN ${c(n => n.nan)}${c(n => n.why === 'never ended') ? ', NEVER ENDED ' + c(n => n.why === 'never ended') : ''}`,
    );
  }
}
if (part === 'trace') {
  // what happens whenever somebody stands: for finding faults
  const e = list[0];
  seed = first * 1000 + 5 + 37 * (tries - 1);
  let last = 0;
  const f = x => x.toFixed(1);
  drive(e.id, who, () => {
    if (C.mode !== 'run' || C.time < 6 || C.time - last < 1) return;
    const slow = C.rivals.filter(r => r.v < 3 && !r.nicked);
    if (C.body.speed > 6 && !slow.length) return;
    last = C.time;
    const q = C.hot.now;
    out.push(
      `${f(C.time)} gone ${f(C.gone)} s ${S.di}:${f(C.body.s)} lat ${f(C.body.lat)} psi ${C.body.psi.toFixed(2)} v ${f(C.body.speed)} hit ${f(C.police.slow)} block ${q ? f(q.at - C.gone) : '-'} up ${C.hot.up} | ` +
        slow.map(r => `${r.r.id} ${f(r.gone - C.gone)},${f(r.lat)}>${f(r.to)} v${f(r.v)} hold ${r.hold?.toFixed(1)} cuff ${f(r.cuff)} w${r.way} m${r.miss} d${f(r.down || 0)}`).join(' ; ') +
        ' | ' +
        C.hostiles.filter(h => h.on && Math.abs(h.s - C.body.s) < 60).map(h => `${h.order.mode}${h.out ? '!' : ''} ${f(h.s - C.body.s)},${f(h.lat)} v${f(h.speed)} p${h.psi.toFixed(1)}`).join(' ; ') +
        ' | ' +
        C.E.traffic.filter(h => h.on && Math.abs(h.s - C.body.s) < 30).map(h => `${f(h.s - C.body.s)},${f(h.lat)} v${f(h.v)}`).join(' ; '),
    );
  });
  out.push('pops ' + pops.join(' | '), JSON.stringify(res));
}
if (part === 'pace') {
  // every ten seconds: your speed since, each rival's gap, police about you
  let last = 0,
    from = 0,
    slow = 0;
  seed = first * 1000 + 5;
  drive(list[0].id, who, () => {
    if (C.mode !== 'run') return;
    if (C.body.speed < 12) slow += 1 / 60;
    if (C.time - last < 10) return;
    out.push(
      `${C.time.toFixed(0)} s at ${C.gone.toFixed(0)}: ${((C.gone - from) / 10).toFixed(0)} m/s, slow ${slow.toFixed(1)}, heat ${C.police.heat}, police ${C.hostiles.filter(h => h.on && h.gap < 60).length}, block ${C.hot.now ? (C.hot.now.at - C.gone).toFixed(0) : '-'}, rivals ${C.rivals.map(r => (r.nicked ? 'x' : (r.gone - C.gone).toFixed(0) + '@' + r.v.toFixed(0))).join(' ')}, nitro ${C.body.nitro?.toFixed(1)}, spikes ${C.body.flat?.toFixed?.(0)}`,
    );
    last = C.time;
    from = C.gone;
    slow = 0;
  });
  out.push(JSON.stringify(res).slice(0, 200));
}
// ---------------------------------------------------------------- PART=rules
let bad = 0;
const ok = (v, what) => (v || bad++, out.push(`${v ? 'ok  ' : 'FAIL'} ${what}`)),
  b = C.body,
  none = { steer: 0, gas: 0, brake: 0, hand: 0, up: 0, down: 0, nos: 0 },
  // hold a line and a speed, nothing cleverer
  hold = (lat, v) => {
    const k = C.curveG(C.G(S.di, b.s));
    Object.assign(C.inp, none, {
      steer: Math.max(-1, Math.min(1, (Math.atan2(lat - b.lat, 14) - b.psi) * 3 - (b.r - k * b.speed) * 0.1 + k * b.speed * b.speed * 0.06)),
      gas: b.speed < v ? 1 : 0,
      brake: b.speed > v + 1 ? 1 : 0,
    });
    return C.inp;
  },
  /** The race under way, and you so many metres into it. The field: metres ahead of you */
  into = (id, gone, v = 25, lat = -2.1, ahead = 60) => {
    res = null;
    pops.length = 0;
    const e = EVENTS.find(x => x.id === id);
    dress(e);
    C.roam();
    C.start(id);
    C.read = () => none;
    for (let i = 0; C.mode !== 'run' && i < 3000; i++) step(1 / 60);
    const at = x => C.where(C.g0 + x),
      [di, s] = at(gone);
    if (S.di !== di) C.E.enter(di);
    b.place(s, lat, v);
    C.lastG = C.G(di, s);
    C.gone = C.gonePrev = gone;
    C.clearTraffic();
    C.rivals.forEach((r, i) => ((r.gone = gone + ahead + 14 * i), (r.g = C.g0 + r.gone), (r.g = ((r.g % C.loop) + C.loop) % C.loop), (r.v = v), (r.lat = r.to = i % 2 ? -5 : -1.6)));
    C.rewind.clear?.();
    return e;
  },
  until = (f, most = 60, read) => {
    if (read) C.read = read;
    let t = 0;
    for (; t < most && !f() && !res; t += 1 / 60) step(1 / 60);
    return t < most;
  };
if (part === 'rules') {
  C.E.pop = t => pops.push(t);
  const calm = () => C.police.units.filter(u => u.busy).length === 0 && !C.hot;
  // they join where they should, from behind and from the dark
  for (const e of list) {
    into(e.id, e.hot.from - 330, 30, -2.1, 10);
    let dark = 0;
    until(() => ((dark = Math.max(dark, C.hot.units.filter(u => u.busy && u.h.unlit).length)), C.hot.phase === 2), 40, () => hold(-2.1, 32));
    ok(C.hot.phase === 2 && Math.abs(C.gone - e.hot.from) < 260 && dark === (e.hot.how === 'parked' ? 2 : 0), `${e.id}: they join at ${C.gone.toFixed(0)} m of ${e.hot.from}, ${dark} from the dark`);
    ok(C.police.heat === e.hot.heat[0], `${e.id}: heat ${C.police.heat}`);
  }
  // you through every gap of every road block, by yourself
  for (const e of list)
    for (const [i, q] of e.hot.blocks.entries())
      for (const easy of q.spikes ? [0, 1] : [0]) {
        into(e.id, q.at - 330, 22, -2.1, 900);
        C.hot.phase = 2;
        C.hot.k = i;
        C.hot.call = 1e9;
        C.police.heat = e.hot.heat[0];
        C.police.start(e.hot.heat[0], 'race');
        until(() => C.hot.up === 1, 5, () => hold(0, 20));
        const n = C.hot.now,
          way = easy ? n?.easy : n?.gap;
        let where = '',
          hits = 0,
          name = '';
        const seen = until(
          () => (C.gone > q.at - 60 && // what they do to you before that is the chase, not the block
              ((where ||= C.hitCar || !C.hot.clean ? `${(C.gone - q.at).toFixed(1)}: ${b0()}` : ''), (hits = Math.max(hits, C.hitCar || 0, C.hot.clean ? 0 : 9))), (name ||= pops.find(x => x.startsWith('Road block')) || ''), C.gone > q.at + 25),
          40,
          () => hold(n && n.at - C.gone < 200 ? way.lat : 0, 22),
        );
        ok(seen && n && !hits && Math.abs(b.lat - way.lat) < 1.2, `${e.id} block ${i + 1}${easy ? ', the easy gap' : ''}: through at ${b.lat.toFixed(1)}, ${name}${hits ? `, hit ${hits.toFixed(1)} at ${where}` : ''}`);
        ok(easy ? b.flat > 0 : !(b.flat > 0), `${e.id} block ${i + 1}: ${easy ? 'spikes in it' : 'no spikes'}`);
      }
  // stopped: out, with no place, no money, no fine, no bounty
  {
    const e = into('hot2', 1700, 0, -5, 900),
      cash = G.state.cash,
      was = JSON.stringify([G.state.wanted, G.state.chase]);
    C.hot.phase = 2;
    C.hot.call = 0;
    C.police.start(2, 'race');
    until(() => res, 60, () => none);
    ok(res?.why === 'Pulled over' && !res.place && !res.medal && !res.cash && !res.bounty && res.won === false, 'you, stopped: ' + JSON.stringify({ why: res?.why, place: res?.place, medal: res?.medal, cash: res?.cash }));
    ok(G.state.cash === cash && JSON.stringify([G.state.wanted, G.state.chase]) === was, 'it costs nothing, and is no bounty');
    ok(C.E && e, 'the race is over');
    C.roam();
    ok(calm(), 'nobody left on the road afterwards');
  }
  // a rival beside a police car, slow: out for good; the last three are left alone; a boss is never stopped
  {
    into('hot4', 1700, 25, 5.4, 40);
    C.hot.phase = 2;
    C.hot.call = 1e9;
    C.police.start(3, 'race');
    const stop = [];
    const press = r => {
      for (const u of C.hot.units) if (u.busy) C.police.dismiss(u);
      const g = C.gone + 40;
      ((r.gone = g), (r.g = (C.g0 + g) % C.loop), (r.v = 8), (r.lat = r.to = -4));
      C.clearTraffic();
      const u = C.hot.spare(0);
      C.hot.out(u, C.road, C.local(r.g) - 6, r.lat + 2.2, r.v);
      until(() => r.nicked, 14, () => {
        r.v = Math.min(r.v, 6);
        u.h.s = C.local(r.g) - 2;
        u.h.lat = r.lat + 2.4;
        return hold(5.4, 8);
      });
      stop.push(!!r.nicked);
    };
    for (const r of C.rivals.slice(0, 5)) press(r);
    ok(stop.map(Number).join('') === '11010', `three can be stopped, not the boss, and nobody once three are left: ${stop.map(Number)} ${res?.why || ''} ${b0()}`);
    const r = C.rivals.find(x => x.nicked);
    until(() => 0, 6, () => hold(5.4, 8));
    ok(r.v === 0 && r.lat < -5.8, `one who is stopped stands at the kerb (${r.lat.toFixed(1)})`);
    C.end(true);
    until(() => res, 12, () => none);
    ok(res?.place >= 1 && res.place <= C.rivals.filter(x => !x.nicked).length + 1, `and has no place any more: you are number ${res?.place}`);
  }
  // the field at a road block: everybody gets by, one at a time
  for (const e of list) {
    const q = e.hot.blocks.at(-1);
    into(e.id, q.at - 500, 32, -2.1, 40);
    C.hot.phase = 2;
    C.hot.k = e.hot.blocks.length - 1;
    C.hot.call = 1e9;
    C.police.start(e.hot.heat[0], 'race');
    let late = 0;
    const q0 = C.where(C.g0 + q.at)[1];
    until(() => (late++, C.rivals.every(r => r.nicked || r.gone > q.at + 20)), 45, () => hold(5.6, 13));
    ok(C.rivals.every(r => r.nicked || r.gone > q.at + 20), `${e.id}: the field through the last block after ${(late / 60).toFixed(0)} s, ${C.rivals.filter(r => r.nicked).length} stopped there, ${C.rivals.filter(r => r.flat > 0).length} over the spikes${res ? ', ' + res.why : ''}${C.rivals.map(r => ` ${r.r.id} ${(r.gone - q.at).toFixed(0)},${r.lat.toFixed(1)}>${r.to.toFixed(1)} v${r.v.toFixed(1)}${r.nicked ? ' x' : ''} way ${r.way} miss ${r.miss}`)} police ${C.hostiles.filter(h => h.on).map(h => `${h.order.mode} ${(h.s - C.path.len * 0 - q0).toFixed(1)},${h.lat.toFixed(1)}`)}`);
  }
  // tools: yours work here, one rival has a pulse, and never for you
  {
    into('hot3', 1500, 25, -2.1, 30);
    C.hot.phase = 2;
    C.hot.call = 1e9;
    C.police.start(2, 'race');
    const isao = C.rivals.find(r => r.r.id === 'isao'),
      u = C.hot.spare(0);
    C.hot.out(u, C.road, C.local(isao.g) - 14, isao.lat, isao.v);
    isao.zap = 0;
    until(() => u.h.dead > 0, 5, () => hold(-2.1, 25));
    ok(u.h.dead > 0 && !(b.dead > 0), 'the rival with a pulse cuts the engine behind him, not yours');
    ok(C.tools.legal, 'your tools may be used');
    C.tools.cool.jammer = 0;
    ok(C.tools.use('jammer', 'player') && C.tools.jam > 0, 'the jammer');
  }
  // going again and leaving in the middle
  {
    into('hot6', 2300, 30);
    C.hot.phase = 2;
    C.police.start(3, 'race');
    until(() => C.hot.up, 6, () => hold(0, 30));
    const up = C.hot.up;
    C.start('hot6');
    ok(up && C.hot && !C.hot.up && !C.hot.phase && !C.police.units.some(u => u.busy), 'started again: no police, no road block');
    until(() => C.mode === 'run', 20, () => none);
    ok(C.rewind.uses === 3, 'three rewinds: ' + C.rewind.uses);
    C.roam();
    ok(calm() && !C.heli.on && C.police.state === 'calm', 'left: nothing of it on the road, the police calm');
    C.start('race3');
    ok(!C.hot && !C.hostiles.some(h => h.on), 'the next race has no police');
    C.roam();
  }
  out.push(bad ? bad + ' FAILED' : 'all right');
}
// ---------------------------------------------------------------- PART=shots
if (part === 'shots') {
  C.E.pop = () => {};
  const look = async (name, e, q, back, f) => {
    into(e.id, q.at - 330, 26, -2.1, 60);
    C.hot.phase = 2;
    C.hot.k = e.hot.blocks.indexOf(q);
    C.hot.call = 1e9;
    C.police.start(e.hot.heat[1], 'race');
    until(() => q.at - C.gone < back, 40, () => hold(f?.() ?? 0, 24));
    await snap(name);
  };
  for (const e of list) {
    const q = e.hot.blocks[0];
    await look(e.id + '-far', e, q, 110);
    await look(e.id + '-near', e, q, 60);
    await look(e.id + '-gap', e, q, 22, () => C.hot.now.gap.lat);
  }
}
// ---------------------------------------------------------------- PART=cost
if (part === 'cost') {
  // draw calls and triangles of a whole frame at each road block, the field and every police car about, against the same place without them
  const r = D.pipe.r,
    draw = r.render,
    sum = [0, 0];
  r.render = (scene, cam) => {
    const i = r.info.render,
      c = i.calls,
      n = i.triangles;
    draw.call(r, scene, cam);
    sum[0] += i.calls - c;
    sum[1] += i.triangles - n;
  };
  const frame = () => (D.frame(0.016, false), (sum[0] = sum[1] = 0), D.frame(0.016, false), `${sum[0]} calls ${(sum[1] / 1000) | 0}k`);
  C.E.pop = () => {};
  for (const e of list)
    for (const [i, q] of e.hot.blocks.entries()) {
      into(e.id, q.at - 150, 24, -2.1, 20);
      C.hot.phase = 2;
      C.hot.k = i;
      C.hot.call = 1e9;
      C.police.start(e.hot.heat[1], 'race');
      until(() => C.hot.up, 3, () => hold(0, 20));
      const n = C.hot.units.filter(u => !u.busy);
      n.forEach((u, k) => C.hot.out(u, C.road, b.s + 8 + k * 7, k % 2 ? 2 : -5, 20));
      if (e.hot.heli) C.heli.call('player', 30);
      step(0.4);
      const all = frame(),
        there = C.hostiles.filter(h => h.on).length;
      C.hot.leave();
      C.heli.clear();
      for (const r of C.rivals) r.o.group.visible = false;
      for (const h of C.hostiles) h.o?.group && (h.o.group.visible = false);
      out.push(`${e.id} block ${i + 1}: ${all} with ${there} police${e.hot.heli ? ', helicopter' : ''} and ${C.rivals.length} rivals, ${frame()} without`);
    }
}

out.push(...Object.entries(window.INS || {}).sort((a, b) => b[1].n - a[1].n).slice(0, 9).map(([k, o]) => `  INS ${o.n} ${k} | ${o.first}`));
return out.join('\n');
