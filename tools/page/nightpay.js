// PORT=8123 node tools/page.mjs OUT page/nightpay.js K=1 [ONLY=typhoon,clear] : ten minutes of the same free-roam driving on each night (the same fixed
// random numbers), what it paid in money and fans, and how much traffic there was. No night's bonus may lift the
// same drive above 1.5 times, and the car must really have driven. K scales the driver's speed: a low K drives much the same distance every night.
const src = PILOT;
window.D_ = D;
eval(src);
const { profile } = await import('./js/drive.js'),
  prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 }),
  out = [],
  ratios = [];
D.shot({ d: 0, s: 640 });
C.career.pickStarter('tsubame');
C.career.addCar('gekko');
C.enterMode();
S.run = true;
C.roam();
C.house.fuel = false; // a dry tank, or a wreck after many knocks, would stop the car on the first night
Object.defineProperty(C, 'damageMode', { value: 'off' });
for (const night of 'ONLY' === 'ON' + 'LY' ? ['clear', 'rain', 'fog', '4am', 'typhoon'] : 'ONLY'.split(',')) {
  let seed = 5;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const st = C.career.state;
  st.traps = {};
  C.nights.choose('clear');
  C.put(0, 640, -2.1);
  C.nights.choose(night);
  C.nights.quiet = 0;
  C.skill = null;
  const cash = st.cash,
    fans = st.fans;
  let cars = 0,
    km = 0,
    n = 0;
  let chain = 0,
    trap = 0,
    bonus = [0, 0],
    feats = {};
  const yen = t => +((t.match(/\+¥([\d,]+)/) || [0, '0'])[1].replaceAll(',', ''));
  C.E.pop = (t, k) => {
    if (k === 'skill') feats[t] = (feats[t] || 0) + 1;
    else if (/^4 a.m. bonus/.test(t)) bonus[0] += yen(t);
    else if (/bonus \+/.test(t)) bonus[1] += +t.match(/\+([\d,]+) fans/)[1].replaceAll(',', '');
    else if (/points/.test(t)) chain += yen(t);
    else if (/km\/h/.test(t)) trap += yen(t);
  };
  step(600, {}, () => {
    window.pilot(C, S, { prof, k: K });
    km += C.body.speed / 60000;
    if (n++ % 60 === 0) cars += D.traffic().filter(t => t.on).length;
  });
  const total = [st.cash - cash, st.fans - fans],
    as = [total[0] / Math.max(1, total[0] - bonus[0]), total[1] / Math.max(1, total[1] - bonus[1])];
  ratios.push(...as, km > 2 ? 1 : 99);
  out.push(
    `${night}: ¥${total[0].toLocaleString('en')}, ${total[1]} fans, ${km.toFixed(1)} km, ${(cars / 600).toFixed(1)} cars about` +
      `; the same drive paid as a clear night: ¥${(total[0] - bonus[0]).toLocaleString('en')}, ${total[1] - bonus[1]} fans` +
      ` (${as[0].toFixed(2)}x money, ${as[1].toFixed(2)}x fans)` +
      `\n    chains ¥${chain}, traps ¥${trap}; ${JSON.stringify(feats)}`,
  );
}
delete C.read;
const over = ratios.some(r => r > 1.5);
return out.join('\n') + (over ? '\nFAILED: more than 1.5 times a clear night, or it hardly drove' : '\nPASS');
