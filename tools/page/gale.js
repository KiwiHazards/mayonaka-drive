// node tools/page.mjs OUT page/gale.js PART=wind [ROAD=bay] : how far the typhoon's wind moves a car held in its lane by an average hand, at three speeds
// node tools/page.mjs OUT page/gale.js PART=eye : into the eye by the map: rain stops, the prize is paid once, out again, gone after its time
const out = [],
  c = C.career,
  s = C.storm,
  part = 'PART',
  road = 'ROAD';
c.pickStarter('tsubame');
C.enterMode();
C.save = () => {};
C.E.shop('garage');
D.menu().close();
C.workshop.leave();
C.roam();
C.nights.choose('typhoon');
C.traffic = () => {};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
let aim = 30,
  old = [];
// a hand as in tools/pilot.js, but what it sees is a twentieth of a second old
C.read = () => {
  const b = C.body,
    v = b.speed;
  old.push([b.lat, b.psi, b.r, C.path.curve(b.s), C.path.curve(b.s + v * 0.15)]);
  const [lat, psi, r, k0, k1] = old.length > 3 ? old.shift() : old[0],
    look = 10 + v * 0.55,
    steer = clamp(
      (Math.atan2(-2.1 - lat, look) - psi) * 3.2 - (r - k0 * v) * 0.1 + ((k1 * v * v) / 9.81 / b.spec.grip) * 0.8,
      -1,
      1,
    );
  return { steer, gas: v < aim ? 1 : 0.1, brake: v > aim + 3 ? 0.4 : 0, hand: 0, nos: 0, up: 0, down: 0 };
};
const R = (await import('/js/net.js'))['RO' + 'AD'];
if (part === 'wind') {
  const id = road === 'RO' + 'AD' ? 'bay' : road,
    row = R[id];
  for (const wind of [0, 1])
    for (const kmh of [90, 140, 170]) {
      let far = 0,
        sum = 0,
        n = 0,
        hits = 0;
      aim = kmh / 3.6;
      C.put(row.di, row.from + 260, -2.1, aim, id);
      old = [];
      C.body.u = aim;
      const step = s.step.bind(s);
      s.step = (dt, m) => {
        step(dt, false);
        s.t = (s.t || 0) + dt;
        s.k = wind;
        s.eye = 0;
        s.bare = s.open * s.k;
      };
      s.t = 20;
      for (let i = 0; i < 60 * 40 && C.body.s < row.to - 320; i++) {
        C.update(1 / 60);
        const d = Math.abs(C.body.lat + 2.1);
        if (i > 60) ((far = Math.max(far, d)), (sum += d), n++);
        if (C.body.hit) hits++;
      }
      delete s.step;
      out.push(`${id} ${kmh} km/h, wind ${wind}: off by ${(sum / n).toFixed(2)} m, at most ${far.toFixed(2)} m, walls ${hits}, ${(n / 60) | 0} s, ends at ${(C.body.speed * 3.6) | 0} km/h`);
    }
} else {
  const log = [];
  s.way = 0;
  s.t = 200;
  aim = 0;
  const { nearest } = await import('/js/net.js'),
    { eyeAt } = await import('/js/typhoon.js');
  const cash0 = c.state.cash;
  let was = '';
  for (let i = 0; i < 9 && !s.paid; i++) {
    const p = eyeAt(0, s.t + 6),
      n = nearest(p.x, p.y);
    if (!R[n.road].ramp && n.road !== 'garage') C.put(R[n.road].di, clamp(n.s, R[n.road].from + 200, R[n.road].to - 200), -2.1, 5, n.road);
    aim = 5;
    for (let j = 0; j < 60 * 14 && !s.paid; j++) C.update(1 / 60);
    was = `${C.road} ${C.body.s | 0}`;
  }
  log.push(`in the eye on ${was} at ${s.t | 0} s, ${s.near | 0} m from its middle: rain wanted ${D.S.wantRain} (it fades in the frame loop, which stands still here), wind ${s.bare.toFixed(2)}, paid ${c.state.cash - cash0}`);
  const paid = c.state.cash;
  for (let j = 0; j < 60 * 12; j++) C.update(1 / 60);
  if (D.S.wantRain && s.eye > 0.5) log.push('FAILED: it rains in the eye');
  log.push(`12 s later: paid again ${c.state.cash - paid}, ${JSON.stringify(c.state.typhoon)}`);
  s.t = s.lasts - 2;
  for (let j = 0; j < 60 * 5; j++) C.update(1 / 60);
  log.push(`over ${s.over}, on the map ${s.mapped}, strength ${s.k.toFixed(2)}`);
  out.push(...log);
}
return out.join('\n');
