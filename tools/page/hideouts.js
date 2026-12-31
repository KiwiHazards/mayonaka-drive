// PORT=8123 node tools/page.mjs OUT page/hideouts.js PART=hide|search|falls|door|list|cost|hud|shots ONLY=all [STILLS=1]
// The road on your side in a chase (js/hideouts.js, js/hideouts-world.js), in the game.
// hide: each place driven into with on/off keys, then a police car sent past: lamps on it has you, lamps off it drives on. search: seconds until
// they give up, by heat, in the open and hidden. falls: each thing missed, touched gently, hit, with police cars close, further and far behind; the
// traffic afterwards, an event, the next night. door: Hoshimi Parking. list: tonight's list. cost: draw calls with and without it all. hud: what the
// screen says, and the door with police cars waiting (also W=390 H=844 TOUCH=1). shots: pictures. Prints BAD.
const N = await import('./js/net.js'),
  H = await import('./js/hideouts.js'),
  { HEAT } = await import('./js/police.js'),
  { order } = await import('./js/chase.js');
const part = 'PART',
  only = 'ONLY'.split('+'),
  b = C.body,
  P = C.police,
  X = C.hideouts,
  pops = [],
  out = [],
  { abs, max, min, PI, cos } = Math;
let seed = 5,
  alone = false, // no traffic
  bad = 0;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const ok = (what, v, more = '') => {
    if (!v) bad++;
    if (!v || more) out.push(`${v ? 'ok ' : 'BAD'} ${what} ${more}`);
  },
  mine = l => l.filter(p => only.includes('all') || only.includes(p.id));
await D.startCampaign();
for (let i = 0; i < 400 && !D.world[3]; i++) await new Promise(r => setTimeout(r, 100));
C.E.fade = f => f();
C.career.pickStarter('tsubame');
D.menu().close();
C.workshop.leave();
C.career.state.fans = 1e6;
C.career.state.nights = { off: true };
for (const id of ['hello', 'clock1', 'boss1']) C.career.state.done[id] = { medal: 'gold', best: 1 };
C.E.lesson = () => false;
C.E.shop = () => {};
C.E.pulled = () => pops.push('pulled');
C.E.towed = o => ((C.towing = false), C.mend(), C.E.pulled(o)); // a wreck counts as caught
S.run = true;
C.roam();
D.rig.i = 0;
const pop = C.E.pop;
C.E.pop = (t, k) => (pops.push(t), pop(t, k));
C.E.toast = t => pops.push(t);
P.sendPatrol = () => {};
C.legend.step = () => {};
C.taxi.step = C.taxi.step.bind(C.taxi);
const heard = [];
P.wire.listen((kind, a, x, c) => kind !== 'tick' && heard.push([kind, a, x, c]));
const inp = C.inp,
  still = () => Object.assign(inp, { steer: 0, gas: 0, brake: b.speed > 0.4 ? 1 : 0, hand: 0, nos: 0, tool: 0, up: 0, down: 0 }),
  tick = () => {
    S.t += 1 / 60;
    if (alone) C.E.traffic.forEach(t => t.on && C.drop(t));
    C.update(1 / 60);
  },
  run = (sec, f) => {
    for (let t = 0; t < sec; t += 1 / 60) {
      tick();
      if (f && f(t)) return t;
    }
    return f ? -1 : sec;
  },
  lamps = on => {
    if (C.blackout.lamps !== on) C.blackout.toggle();
  },
  go = (road, s, lat, v, dir) => {
    P.clear();
    C.put(N.ROAD[road].di, s, lat, v, road);
    b.place(s, lat, v, dir > 0 ? 0 : PI);
    C.E.traffic.forEach(t => t.on && C.drop(t));
  },
  unit = (road, s, v, dir, kind = 0, lat = -3.4 * dir) => {
    const u = P.unit(kind);
    P.sendOut(u, road, s, lat, v, dir);
    return u;
  },
  // out of their sight and looking for you: they drive on to a place ahead
  lost = (heat, at) => {
    P.start(heat);
    P.met = true;
    P.unseen = 1;
    Object.assign(P.ghost, at);
    P.ghostT = 5;
    P.reinforce = () => {};
    P.wire.frame(0, true, false, heat, false, 0);
    P.wire.frame(0, true, true, heat, false, 0);
  },
  // the keys of somebody who wants to be on the line k(x), x metres before (-) and past the middle as he drives, at a speed
  drive = (p, dir, k, v) => {
    C.read = () => {
      still();
      const x = (b.s - p.s) * dir,
        look = 5 + b.speed * 0.3,
        a = Math.atan2((k(x + look) * p.side - b.lat) * dir, look),
        e = a - (dir > 0 ? Math.atan2(Math.sin(b.psi), cos(b.psi)) : Math.atan2(-Math.sin(b.psi), -cos(b.psi))),
        want = v(x);
      inp.steer = abs(e) < 0.045 ? 0 : Math.sign(e);
      inp.gas = b.speed < want - 0.3 ? 1 : 0;
      inp.brake = b.speed > want + 0.8 || want === 0 ? 1 : 0;
      return inp;
    };
  },
  lane = p => (H.shape(p).to + p.deep) / 2,
  into = p => x =>
    x < -H.LONG
      ? 5.4
      : x < -H.FULL - 2
        ? 5.4 + ((lane(p) - 5.4) * (x + H.LONG)) / (H.LONG - H.FULL - 2)
        : x < H.FULL + 5
          ? lane(p)
          : max(5.4, lane(p) - (x - H.FULL - 5) * 0.5),
  // seconds until they give up, or 0 for their own
  patience = n => (n ? Object.defineProperty(P, 'lose', { configurable: true, get: () => n }) : delete P.lose),
  // the camera beside the car
  look = async (name, yaw = 0, pitch = 0) => {
    D.rig.snap = true;
    D.rig.drag.x = yaw;
    D.rig.drag.y = pitch;
    D.rig.drag.t = 9;
    await snap(name);
    D.rig.drag.x = D.rig.drag.y = 0;
  };

if (part === 'hide')
  for (const [i, p] of mine(H.PLACES).entries()) {
    const dir = i % 2 ? 1 : -1,
      road = p.road;
    lamps(true);
    go(road, p.s - dir * 62, p.side * 5.4, 15, dir);
    // driven in with keys
    let most = 0;
    drive(p, dir, into(p), x => (x > -1 ? 0 : x > -40 ? (p.road === 'bay' ? 6 : 8) : 15));
    const t = run(25, () => ((most = max(most, b.hit?.v || 0)), X.zone === 2 && b.speed < H.STILL));
    ok(`${p.id}: driven in with keys`, t > 0 && most < 4, `${t.toFixed(1)} s, hardest touch ${most.toFixed(1)} m/s`);
    if (t < 0) continue;
    C.read = still;
    run(1);
    const here = b.s;
    for (const on of [true, false]) {
      go(road, here, b.lat, 0, dir);
      C.read = still;
      lamps(on);
      run(0.1);
      heard.length = 0;
      lost(3, { road, s: p.s + 170, lat: -3.4, dir: 1, v: 0 });
      const u = unit(road, p.s - 95, 14, 1);
      if (!on) patience(90); // long enough for it to come past
      let found = -1,
        near = 1e9,
        t0 = 0;
      run(16, t => {
        near = min(near, u.h.on ? u.h.gap : 1e9);
        if (P.state === 'chase' && P.unseen <= 0.35 && found < 0) found = t;
        t0 = t;
        if (!on && u.h.on && (u.h.s - p.s) * 1 > 45) patience(0);
        return P.state !== 'chase' || found >= 0;
      });
      if (on) ok(`${p.id}: lamps on, looked in`, found > 0 && near < 27, `seen after ${found.toFixed(1)} s at ${near.toFixed(0)} m`);
      else
        ok(
          `${p.id}: lamps off`,
          found < 0 && P.state === 'calm' && near < 18,
          `it drove past at ${near.toFixed(0)} m and saw nothing, ${heard.map(h => h[0]).join(' ')}`,
        );
      ok(`${p.id}: the story`, order(heard) === '' || /no chase is on/.test(order(heard)), order(heard));
      P.clear();
    }
    ok(`${p.id}: on the map`, H.has(C.career.state, p.id));
    // and one that has you in sight as you turn in
    lamps(false);
    go(road, p.s - dir * 14, p.side * (lane(p) - 1.2), 7, dir);
    P.start(3);
    P.reinforce = () => {};
    const u = unit(road, p.s - dir * 45, 9, dir);
    P.met = true;
    run(0.4);
    drive(p, dir, into(p), x => (x > -1 ? 0 : 7));
    run(6);
    ok(`${p.id}: seen turning in`, (X.blown && !X.safe && P.unseen < 1) || pops.includes('pulled'), '');
    P.clear();
    // out again at the far end
    go(road, here, p.side * lane(p), 0, dir);
    drive(p, dir, into(p), () => 9);
    ok(`${p.id}: out again`, run(14, () => (b.s - p.s) * dir > 34 && abs(b.lat) < 7) > 0);
    ok(`${p.id}: left behind`, !X.place && !S.kerb && !X.safe);
  }

if (part === 'search') {
  const row = [];
  for (const heat of [1, 2, 3, 4, 5]) {
    const t = {};
    for (const how of ['open', 'hidden, lamps on', 'hidden, lamps off', 'open, dark', 'hidden, dark']) {
      const p = H.placeOf('rail'),
        open = how.startsWith('open');
      go(open ? 'sotobori' : p.road, open ? 110 : p.s, open ? 5.4 : p.side * lane(p), 0, 1);
      C.read = still;
      C.nights.choose(how.endsWith('dark') ? 'dark' : 'clear');
      if (how.endsWith('dark')) C.blackout.cut();
      run(2);
      lamps(!(how.endsWith('off') || how.endsWith('dark')));
      lost(heat, { road: 'yasukuni', s: 1200, lat: -3.4, dir: 1, v: 0 });
      P.unseen = 0;
      P.met = true;
      C.heli.rest = 99;
      const u = unit('yasukuni', 1000, 10, 1);
      P.dismiss = q => (q === u ? 0 : 0);
      t[how] = run(60, () => P.state !== 'chase');
      delete P.dismiss;
      P.clear();
      C.blackout.restore();
      run(1);
    }
    row.push(t);
    const base = t.open;
    ok(`heat ${heat}: a third`, abs(t['hidden, lamps off'] - base / 3) < 0.15 && abs(t['hidden, dark'] - t['open, dark'] / 3) < 0.15);
    out.push(`heat ${heat}: ` + Object.entries(t).map(([k, v]) => `${k} ${v.toFixed(1)} s`).join(', '));
  }
}

if (part === 'falls')
  for (const T of mine(H.THINGS)) {
    const e = H.edge(T.road),
      R = N.ROAD[T.road];
    for (const dir of only.length > 1 || only[0] !== 'all' ? [1, -1] : [T.side < 0 ? 1 : -1]) {
      const hug = T.side * (e - b.width / 2 - 0.1),
        k = () => X.sets[R.di].things.find(q => q.T === T),
        from = d => T.s - dir * d;
      X.night();
      lamps(true);
      alone = true;
      // past it in the lane; and a gentle touch
      drive(T, dir, () => 5.4, () => 16);
      go(T.road, from(25), T.side * 5.4, 16, dir);
      run(3);
      ok(`${T.id}: missed from the lane`, !k().down);
      C.read = () => Object.assign(still(), { brake: 0, gas: 0.2 });
      go(T.road, from(5), hug, 5, dir);
      run(1.2);
      ok(`${T.id}: a gentle touch`, !k().down);
      // hit, with four behind: right behind, thirty metres, eighty metres, and one coming the other way
      go(T.road, from(16), hug, 24, dir);
      C.read = () => Object.assign(still(), { brake: 0, gas: 0.5 });
      heard.length = 0;
      P.start(3);
      P.met = true;
      P.reinforce = P.barricade = () => {};
      P.tactics.step = () => {};
      const u = [unit(T.road, from(31), 25, dir), unit(T.road, from(49), 24, dir, 1), unit(T.road, from(112), 22, dir)];
      ok(`${T.id}: three units`, u.every(q => q && q.h.on));
      const t0 = run(2, () => k().down),
        v0 = b.speed;
      ok(`${T.id}: hit`, t0 >= 0 && v0 > 20, `after ${t0.toFixed(2)} s, ${(v0 * 3.6).toFixed(0)} km/h left of ${(24 * 3.6).toFixed(0)}`);
      if ('STILLS' === '1') {
        run(0.75);
        await look(`${T.id}-falling`, PI, 0.05);
      }
      run(3, () => k().t >= H.FALL);
      C.read = still;
      run(0.05);
      const outs = u.map(q => !q.busy || q.h.out),
        held = u.map(q => q.h.held > 5);
      ok(`${T.id}: who is under it`, k().n === 2 && outs[0] && (outs[1] || held[1]) && !outs[2] && !held[2], `out ${outs.map(Number).join('')}, held ${held.map(Number).join('')}, counted ${k().n}`);
      ok(`${T.id}: told`, heard.some(h => h[0] === 'fell' && h[1] === 2));
      if ('STILLS' === '1') await look(`${T.id}-down`, PI, 0.05);
      // the second stands ten seconds and then finds the way round by itself
      const q = u[1].h,
        s1 = q.s;
      if (!outs[1]) {
        const off = () => ((b.s = T.s + dir * 90), (b.lat = -2 * dir), (b.u = 0), 0);
        P.dismiss(u[2]);
        P.dismiss(u[0]); // its wreck may lie on the way round
        P.start(3);
        patience(90);
        run(9.3, off);
        ok(`${T.id}: held ten seconds`, abs(q.s - s1) < 26 && q.speed < 0.5, `${abs(q.s - s1).toFixed(0)} m on the brakes`);
        const past = run(25, () => (off(), (q.s - T.s) * dir > 12));
        ok(`${T.id}: and goes round`, past > 0, past > 0 ? `after ${past.toFixed(1)} s` : (q.look_(), `at ${((q.s - T.s) * dir).toFixed(0)} m, ${q.lat.toFixed(1)}, ${P.state}, room ${q.room(dir)}, keen ${q.keen}, ${C.hostiles.filter(x => abs(x.s - T.s) < 20 && x.road === T.road).map(x => [x === q, x.on, (x.s - T.s) * dir, x.lat, x.psi])} ${JSON.stringify([q.order, q.wary])}`));
      }
      patience(0);
      P.clear();
      delete P.tactics.step;
      alone = false;
      // the traffic for a minute: past it on both sides, not in it and not in one another
      C.read = still;
      go(T.road, from(T.id === 'tank2' ? 70 : 100), 0, 0, dir); // you wait on the middle line, in nobody's lane, and in no crossing
      let into_ = 0,
        both = 0,
        pair = '',
        stuck = 0;
      const seen = new Set(),
        g = k().g;
      for (let i = 0; i < 8 && (i < 2 || ![...seen].some(x => x.startsWith('own'))); i++)
      run(35, () => {
        for (const t of C.E.traffic) {
          if (!t.on || (R.di === 3 && t.road !== T.road)) continue;
          const l = (t.len || 4) / 2,
            d = (t.s - T.s) * t.dir;
          if (abs(t.s - g.s) < g.hl + l - 0.1 && abs(t.lat - g.lat) < g.hw + t.wid / 2 - 0.1) into_++;
          if (abs(d) < 4) seen.add(t.dir * T.side < 0 ? 'own' + C.E.traffic.indexOf(t) : 'other' + C.E.traffic.indexOf(t));
          for (const o of C.E.traffic)
            if (o !== t && o.on && (R.di !== 3 || o.road === t.road) && abs(d) < 45 && abs(o.s - t.s) < (o.len + t.len) / 2 - 0.3 && abs(o.lat - t.lat) < (o.wid + t.wid) / 2 - 0.15) {
              both++;
              pair ||= [t, o].map(q => `${((q.s - T.s) * t.dir).toFixed(1)} ${q.lat.toFixed(1)} lane ${q.lane} dir ${q.dir} v ${q.v.toFixed(1)} long ${q.len}`).join(' and ');
            }
          if (abs(d) < 60 && abs(t.v) < 0.2) stuck++;
        }
      });
      const own = [...seen].filter(x => x.startsWith('own')).length;
      ok(`${T.id}: the traffic`, !into_ && !both && own > 0, `${own} past on its side, ${seen.size - own} on the other, ${into_} steps in it, ${both} in one another ${pair}`);
      alone = true;
      // you against it and past it
      go(T.road, from(30), T.side * 4, 20, dir);
      C.read = () => Object.assign(still(), { brake: 0, gas: 1 });
      let hard = 0;
      run(3, () => ((hard = max(hard, b.hit?.v || 0)), 0));
      ok(`${T.id}: solid`, hard > 5 && (b.s - T.s) * dir < 0, `${hard.toFixed(0)} m/s`);
      go(T.road, from(30), -T.side * 3, 20, dir);
      run(3);
      ok(`${T.id}: a way past`, (b.s - T.s) * dir > 15);
      // an event: nothing there; afterwards it lies as it did; a new night: it stands
      const ev = R.di === 3 ? 'street1' : 'clock1';
      C.start(ev);
      ok(`${T.id}: gone in an event`, !X.open && !X.lying.length && !X.near() && !k().group.visible);
      C.roam();
      go(T.road, from(30), -T.side * 3, 0, dir);
      run(0.6);
      ok(`${T.id}: lies there afterwards`, X.lying.includes(k()) && k().b.visible && k().group.visible);
      C.nights.choose('fog');
      run(0.6);
      ok(`${T.id}: stands the next night`, !k().down && k().a.visible && !k().b.visible && !X.lying.length);
      C.nights.choose('clear');
    }
  }

if (part === 'door') {
  const up = heat => {
    go('showa', 372, -5.4, 8, 1);
    P.start(heat);
    P.met = true;
    P.reinforce = () => {};
    P.points = HEAT[heat].from + 5;
    const u = [unit('showa', 330, 12, 1), unit('showa', 318, 12, 1), unit('showa', 300, 12, 1)];
    run(0.3);
    C.E.roll(5, 'garage');
    b.place(120, 0, 0, 0);
    C.read = still;
    heard.length = 0;
    return u;
  };
  let u = up(3),
    text = '';
  const t = run(60, x => {
    if (x > 20 && !text) text = P.hud().text + ' / ' + P.hud().sub;
    return P.heat !== 3;
  });
  ok('forty seconds at the door, then one less', abs(t - H.WAIT) < 0.2 && P.heat === 2 && P.state === 'chase', `${t.toFixed(1)} s, heat ${P.heat}, "${text}"`);
  ok('they stand at the door', u.every(q => q.h.on && !q.h.out && q.h.speed < 0.5 && abs(q.h.s - 390) < 34 && q.h.road === 'showa'), u.map(q => `${q.h.road} ${(q.h.s - 390).toFixed(0)}, ${q.h.lat.toFixed(1)}`).join('; '));
  ok('and leave the way out free', u.every(q => abs(q.h.s - 390) - q.h.length / 2 > 5));
  const t2 = run(40, () => P.state !== 'chase');
  ok('then they look about and give up', t2 > 0 && P.state === 'calm', `${t2.toFixed(1)} s more`);
  ok('the story', order(heard) === '' || /no chase is on/.test(order(heard)), heard.map(h => h[0] + (h[0] === 'cool' ? h[1] : '')).join(' '));
  u = up(1);
  run(41);
  ok('never below one', P.heat === 1);
  P.clear();
  u = up(3);
  run(20);
  C.E.roll(3, 'showa');
  b.place(390, -3.4, 6, 0);
  C.read = () => Object.assign(still(), { brake: 0, gas: 1 });
  run(0.5);
  ok('out before that: they are still there', P.state === 'chase' && P.heat === 3 && P.unseen < 0.35 && !X.siegeLeft, `${P.state} ${P.heat} ${P.unseen.toFixed(1)}`);
  C.E.roll(5, 'garage');
  b.place(120, 0, 0, 0);
  C.read = still;
  const t3 = run(60, () => P.heat !== 3);
  ok('and the forty seconds begin again', abs(t3 - H.WAIT) < 0.3 || P.heat === 4, `${t3.toFixed(1)} s`);
  P.clear();
  // in unseen: nobody comes to the door
  u = up(3);
  P.unseen = 1;
  run(6);
  ok('in unseen: nobody waits at the door', !X.siegeLeft && P.unseen > 2);
  P.clear();
  // nothing of it in "Shake them"
  C.start('shake1');
  C.mode = 'run';
  ok('off in Shake them', !X.open && !X.safe && !X.hint() && !X.near());
  C.roam();
}

if (part === 'cost') {
  const r = D.pipe.r,
    draw = r.render,
    sum = [0, 0];
  r.render = (scene, cam) => {
    const i = r.info.render,
      c = i.calls,
      t = i.triangles;
    draw.call(r, scene, cam);
    sum[0] += i.calls - c;
    sum[1] += i.triangles - t;
  };
  // six frames in a row: the reflections take turns
  const frame = () => {
    sum[0] = sum[1] = 0;
    for (let i = 0; i < 6; i++) D.frame(0, false);
    return sum.map(x => x / 6);
  };
  const worst = {};
  for (const p of [...H.PLACES, ...H.THINGS])
    for (const at of [-40, -6]) {
      const di = N.ROAD[p.road].di;
      go(p.road, p.s + at, -2.1, 0, 1);
      C.read = still;
      alone = true;
      run(0.7);
      // the same moment with it and without it
      D.rig.snap = true;
      for (let i = 0; i < 6; i++) D.frame(0.05, false);
      let o1, on, o2;
      for (let i = 0; i < 10 && (!o1 || abs(o1[0] - o2[0]) > 0.5); i++) [o1, on, o2] = [false, true, false].map(v => (X.set(v), frame())); // nothing else came or went meanwhile
      const both = [o1.map((x, i) => (x + o2[i]) / 2), on];
      X.set(true);
      const more = both[1][0] - both[0][0],
        w = (worst[di] ||= { more: -99, most: 0 });
      if (more > w.more) Object.assign(w, { more, where: `${p.id} ${at}`, tris: ((both[1][1] - both[0][1]) / 1000) | 0 });
      w.most = max(w.most, both[1][0]);
    }
  r.render = draw;
  for (const di in worst) ok(`district ${di}: draw calls of a frame`, worst[di].more <= 10, `${worst[di].more.toFixed(1)} more at ${worst[di].where} (${worst[di].tris}k triangles), ${worst[di].most | 0} in the heaviest`);
}

if (part === 'list') {
  // tonight's list: both kinds, met once each on the road
  const L = await import('./js/nightly.js'),
    task = q => ((C.career.state.nightly = { day: L.today(), list: [{ c: 1, ...q }] }), C.career.state.nightly.list[0]);
  const p = H.placeOf('site'),
    q = task({ k: 'hide', t: 1 });
  alone = true;
  go(p.road, p.s, p.side * lane(p), 0, 1);
  C.read = still;
  lamps(true);
  lost(3, { road: p.road, s: p.s + 170, lat: -3.4, dir: 1, v: 0 });
  unit(p.road, p.s + 200, 10, 1);
  run(12, () => P.state !== 'chase');
  ok('hide: not with the lamps on', P.state === 'calm' && !q.done, P.state);
  P.clear();
  lamps(false);
  lost(3, { road: p.road, s: p.s + 170, lat: -3.4, dir: 1, v: 0 });
  unit(p.road, p.s + 200, 10, 1);
  run(12, () => P.state !== 'chase');
  ok('hide: met', q.done === 1, `after ${pops.slice(-3).join(' | ')}`);
  const T = H.THINGS[0],
    d = task({ k: 'drop', t: 1 }),
    e = H.edge(T.road),
    bring = police => {
      X.night();
      go(T.road, T.s + 16, T.side * (e - b.width / 2 - 0.1), 24, -1);
      C.read = () => Object.assign(still(), { brake: 0, gas: 0.5 });
      if (police) {
        P.start(3);
        P.met = true;
        unit(T.road, T.s + 31, 25, -1);
      }
      run(4);
      P.clear();
    };
  bring(false);
  ok('drop: not on an empty road', X.lying.length === 1 && !d.done);
  bring(true);
  ok('drop: met', d.done === 1);
}

if (part === 'hud') {
  for (const q of document.querySelectorAll('style')) if (q.textContent.includes('#deck,#title,#toast,#touch')) q.textContent = '#deck,#title,#toast{display:none!important}';
  document.body.classList.remove('hud-off');
  const size = innerWidth,
    shot = async name => {
      D.menu().hud(C.hud());
      D.rig.snap = true;
      D.frame(0.016, true);
      await photo(`${name}-${size}`);
      out.push(`${name}: ${P.hud()?.text} / ${P.hud()?.sub}`);
    },
    p = H.placeOf('lorries');
  alone = true;
  delete C.career.state.hideouts;
  lamps(true);
  go(p.road, p.s - 75, -5.4, 14, 1);
  C.read = () => Object.assign(still(), { brake: 0, gas: 0.3 });
  lost(3, { road: p.road, s: p.s - 300, lat: -3.4, dir: -1, v: 5 });
  unit(p.road, p.s - 240, 10, -1);
  P.unseen = 1.5;
  run(0.7);
  await shot('hint');
  go(p.road, p.s - 1.5, p.side * lane(p), 0, 1);
  C.read = still;
  lost(3, { road: p.road, s: p.s - 300, lat: -3.4, dir: -1, v: 5 });
  unit(p.road, p.s - 240, 10, -1);
  P.unseen = 1.5;
  run(0.7);
  await shot('lamps');
  lamps(false);
  patience(60);
  run(0.8);
  await shot('hiding');
  const u = unit(p.road, p.s - 34, 9, 1);
  run(2.4);
  await shot('passing');
  patience(0);
  P.clear();
  lamps(true);
  go('showa', 372, -5.4, 8, 1);
  P.start(3);
  P.met = true;
  P.reinforce = () => {};
  for (const s of [330, 318, 300]) unit('showa', s, 12, 1);
  run(0.3);
  C.E.roll(5, 'garage');
  b.place(120, 0, 0, 0);
  run(14);
  await shot('inside');
  C.E.roll(3, 'showa');
  b.place(368, 3.4, 0, 0);
  tick();
  D.rig.drag.x = size < 600 ? 0.2 : 0.45;
  D.rig.drag.y = 0.08;
  D.rig.drag.t = 9;
  await shot('door');
}

if (part === 'shots') {
  for (const p of mine(H.PLACES)) {
    go(p.road, p.s - p.side * -1 * 1.5, p.side * lane(p), 0, p.side < 0 ? 1 : -1);
    C.read = still;
    lamps(false);
    run(0.7);
    await look(p.id + '-in', 0, 0);
    await look(p.id + '-side', p.side < 0 ? -2.1 : -2.1, 0.1);
    // from the road, on the way to it
    const dir = p.side < 0 ? 1 : -1;
    go(p.road, p.s - dir * 38, p.side * 3, 0, dir);
    lamps(true);
    run(0.7);
    await look(p.id + '-road', 0, 0);
    // and across the road from it
    go(p.road, p.s - dir * 7, -p.side * 4.4, 0, dir);
    run(0.7);
    await look(p.id + '-front', 0.85, 0.05);
  }
  for (const T of mine(H.THINGS)) {
    const dir = T.side < 0 ? 1 : -1;
    X.night();
    go(T.road, T.s - dir * 9, -T.side * 2.6, 0, dir);
    C.read = still;
    run(0.7);
    await look(T.id + '-stands', 0.55, 0.02);
    const k = X.sets[N.ROAD[T.road].di].things.find(q => q.T === T);
    k.down = true;
    k.t = 1.49;
    run(0.6);
    for (let i = 0; i < 300; i++) C.E.fx.update?.(1 / 60);
    await look(T.id + '-lies', 0.55, 0.12);
  }
}
return out.join('\n') + `\n${bad ? bad + ' BAD' : 'all right'} (${part})`;
