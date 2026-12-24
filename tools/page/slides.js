// PORT=8123 node tools/page.mjs OUT page/slides.js CAR=tsubame [SHOTS=1]
// Handbrake turns in the real downtown with keys only and no traffic: every junction, from both roads and both ways along them, right and
// left, at 60, 75 and 90 km/h; then 180s in a street. For each it looks for the stretch of road in which the handbrake can be pulled and
// the turn comes out clean: in the crossing road, pointing along it, no knock above 2.6 m/s (what drops a skill chain).
const N = await import('./js/net.js'),
  { rig } = C.E,
  b = () => C.body,
  wrap = a => a - Math.round(a / 6.283185) * 6.283185;
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
if ('CAR' !== 'tsubame') C.career.addCar('CAR');
C.enterMode();
S.run = true;
C.roam();
C.E.pop = () => {};
C.traffic = () => {};
let keys = {};
C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, up: 0, down: 0 }, keys);
const out = [];
let bad = 0;
const put = (road, s, dir, kmh) => {
    C.E.enter(3, road);
    b().place(s, -2.1 * dir, kmh / 3.6, dir > 0 ? 0 : Math.PI);
    C.sync(0);
    rig.snap = true;
  },
  facing = () => C.path.at(b().s).a + b().psi;
const step1 = () => {
  S.t += 1 / 60;
  C.update(1 / 60);
};
/** One try: pull the handbrake `before` metres short of the crossing's middle. Returns what happened. */
function ninety(road, c, dir, side, kmh, before, watch) {
  put(road, c.s - dir * (before + 6), dir, kmh);
  const h0 = facing(),
    o = { hit: 0, t: 0, turned: 0 };
  let pulled = false,
    past = false;
  const seen = [];
  for (let n = 0; n < 60 * 4; n++) {
    const head = wrap(facing() - h0) * side * 57.3;
    seen.push(head);
    const h = seen[Math.max(0, seen.length - 8)];
    if (C.road === road && (c.s - b().s) * dir < before) pulled = true;
    if (h > 62) past = true;
    keys = !pulled
      ? { gas: 0 }
      : !past
        ? { hand: 1, steer: side, brake: kmh > 70 ? 1 : 0 }
        : { gas: 1, steer: Math.abs(90 - h) > 7 && n > 70 ? Math.sign(90 - h) * side : 0 };
    step1();
    if (b().hit) o.hit = Math.max(o.hit, b().hit.v);
    if (pulled && !o.turned) o.t += 1 / 60;
    if (head > 80) o.turned = 1;
    if (!Number.isFinite(b().s + b().lat + b().psi + b().u)) o.hit = 99;
    watch?.(n, head);
  }
  o.ok = o.hit < 2.6 && o.turned && C.road === c.road && Math.abs(Math.sin(b().psi)) < 0.35 && b().speed > 6;
  return o;
}
const list = [];
for (const r of N.ROADS.filter(r => r.di === 3 && !r.ramp))
  for (const c of N.ROAD[r.id].cross) for (const dir of [1, -1]) list.push([r.id, { ...c, road: c.road }, dir]);
for (const kmh of [60, 75, 90]) {
  let tried = 0,
    fine = 0,
    room = 0,
    least = 99,
    time = 0,
    miss = [];
  for (const [road, c, dir] of list) {
    if (dir > 0 ? !c.back : !c.on) continue; // nothing to arrive on
    const open = N.ROAD[c.road].cross.find(x => x.j === c.j),
      plus = Math.cos(N.ROAD[road].path.at(c.s).a + Math.PI / 2 - N.ROAD[c.road].path.at(open.s).a) > 0,
      arm = { [plus ? 1 : -1]: open.on, [plus ? -1 : 1]: open.back };
    for (const side of [1, -1]) {
      if (!arm[side * dir]) continue;
      tried++;
      let n = 0;
      for (let before = 8; before <= 44; before += 2) {
        const o = ninety(road, c, dir, side, kmh, before);
        if (o.ok) (n++, (time += o.t));
      }
      if (n) (fine++, (room += n * 2), (least = Math.min(least, n * 2)));
      else miss.push(`${road}>${c.road} ${dir} ${side}`);
    }
  }
  if (miss.length) bad++;
  out.push(`90 at ${kmh}: ${fine} of ${tried} turns can be made; pull the handbrake anywhere in ${(room / fine).toFixed(0)} m on average (${least} m at least); 80 degrees after ${(time / (room / 2)).toFixed(2)} s ${miss.slice(0, 6).join(', ')}`);
}
// right round in a street between crossings
const road = N.ROADS.find(r => r.di === 3 && r.path.open).id,
  cr = N.ROAD[road].cross,
  mid = (cr[0].s + cr[1].s) / 2;
function half(kmh, watch) {
  put(road, mid - kmh * 0.12, 1, kmh);
  const o = { hit: 0, t: 0, off: 0 };
  let past = false;
  const seen = [];
  for (let n = 0; n < 60 * 5; n++) {
    const h0 = b().psi * 57.3,
      head = h0 < -30 ? h0 + 360 : h0;
    seen.push(head);
    const h = seen[Math.max(0, seen.length - 8)];
    if (h > 148) past = true;
    keys = past ? { gas: 1, steer: Math.abs(180 - h) > 6 && b().u > 1 ? Math.sign(180 - h) : 0 } : { hand: 1, steer: 1 };
    step1();
    if (b().hit) o.hit = Math.max(o.hit, b().hit.v);
    if (!o.t && head > 165) o.t = n / 60;
    if (!o.off && o.t && b().u > 5) o.off = n / 60;
    watch?.(n, head);
  }
  return o;
}
for (const kmh of [50, 70, 90]) {
  const o = half(kmh);
  if (!o.t || !o.off || o.hit > 2.6) bad++;
  out.push(`180 at ${kmh}: ${o.t.toFixed(2)} s, away after ${o.off.toFixed(2)} s, hardest knock ${o.hit.toFixed(1)} m/s`);
}
if (SHOTS) {
  const shoot = async (fn, want, name) => {
    // run to a step, draw it with the camera having followed all the way
    for (const stop of want) {
      let done = false;
      try {
        fn(n => {
          D.pose(1 / 60);
          if (n === stop) throw 'stop';
        });
      } catch (e) {
        if (e !== 'stop') throw e;
      }
      await snap(name + stop);
    }
  };
  const [r0, c0, d0] = list.find(([r, c, d]) => d > 0 && c.back && c.on && N.ROAD[c.road].cross.find(x => x.j === c.j).on && N.ROAD[c.road].cross.find(x => x.j === c.j).back);
  await shoot(w => half(80, w), [12, 40, 60, 80, 110], 'half');
  await shoot(w => ninety(r0, c0, d0, 1, 75, 20, w), [30, 50, 70, 100], 'ninety');
}
return out.join('\n') + (bad ? `\nFAILED ${bad}` : '\nall right');
