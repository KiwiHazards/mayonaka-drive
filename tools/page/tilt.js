// TOUCH=1 W=390 H=760 node tools/page.mjs OUT page/tilt.js : steering by tilting (js/thumbs.js) from made-up sensor readings, against the same drive
// with the phone held straight. TOUCH=1 opens the page as a phone.
const T = await import('/js/thumbs.js');
await D.startCampaign();
for (let i = 0; i < 200 && !D.world[3]; i++) await new Promise(r => setTimeout(r, 50));
if (!C.career.state.current) C.career.pickStarter('tsubame');
D.menu().close();
C.workshop.leave();
C.roam();
C.fit();
S.run = true;
if (!T.TOUCH) return 'open the page as a phone: TOUCH=1';
document.body.click(); // the first tap starts listening when it was chosen earlier
await new Promise(r => setTimeout(r, 1000)); // it may have to ask
const drive = gamma => {
  C.put(1, 900, -2.1, 15);
  for (let i = 0; i < 60; i++) {
    dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 45, gamma }));
    step(1 / 60.5);
  }
  return [C.inp.steer, C.body.lat];
};
const [a, left] = drive(-15),
  [b, mid] = drive(0),
  [c, right] = drive(15);
const ok = a < -0.1 && b === 0 && c > 0.1 && left < mid - 0.2 && right > mid + 0.2;
return `steer ${[a, b, c].map(v => v.toFixed(2))}, place across the road ${[left, mid, right].map(v => v.toFixed(2))}: ${ok ? 'right' : 'WRONG'}`;
