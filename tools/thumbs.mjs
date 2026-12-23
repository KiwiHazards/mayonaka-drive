// node tools/thumbs.mjs : the touch options in Node: turning the phone every way it is held, automatic gas, broken settings. Exits with 1.
const store = {};
Object.assign(globalThis, {
  matchMedia: () => ({ matches: true }),
  localStorage: store,
  document: { body: { classList: { toggle() {} }, style: { setProperty() {}, removeProperty() {} } } },
  addEventListener() {},
  window: globalThis,
  screen: {},
});
store['mayonaka.touch'] = '{"auto":"yes","size":"constructor","swap":1}';
const { wheel, steering, createThumbs } = await import('../js/thumbs.js');
let bad = 0;
const ok = (x, what) => (x || bad++, console.log(x ? 'ok  ' : 'FAIL', what));
const deg = Math.PI / 180;
/** beta and gamma of a phone whose top edge points up, leaned back by `lean`, turned right by `turn` and with the screen rotated by `A` */
function held(lean, turn, A) {
  // up in the picture's own axes: tilted back, then turned like a wheel; then into the phone's axes
  const x = -Math.sin(turn * deg) * Math.cos(lean * deg),
    y = Math.cos(turn * deg) * Math.cos(lean * deg),
    z = Math.sin(lean * deg),
    a = -A * deg,
    dx = x * Math.cos(a) - y * Math.sin(a),
    dy = x * Math.sin(a) + y * Math.cos(a);
  return [Math.asin(dy) / deg, Math.atan2(-dx, z) / deg];
}
let worst = 0;
for (const A of [0, 90, 180, 270, -90])
  for (const lean of [5, 20, 40, 60])
    for (const turn of [-25, -10, 0, 10, 25]) worst = Math.max(worst, Math.abs(wheel(...held(lean, turn, A), A) / deg - turn));
ok(worst < 0.01, `turned 25 degrees either way, upright and on both sides, leaning up to 60 back: ${worst.toFixed(4)} degrees out at most`);
ok(wheel(...held(85, 20, 90), 90) > 0.02, 'nearly flat it still steers the right way');
ok(steering(0.03) === 0 && steering(1) === 1 && steering(-1) === -1 && steering(0.25) > 0.2 && steering(0.25) < 0.6, 'still in the middle, full at 28 degrees');
const t = createThumbs();
ok(!t.set.auto && !t.set.swap && t.set.size === 'normal', 'nonsense in the settings is dropped');
const go = (h, mode, u) => t.drive(h, { st: 0, gas: h.gas ? 1 : 0 }, mode, u).gas;
ok(go({}, 'roam', 20) === 0, 'by hand nothing changes');
t.set.auto = true;
ok(go({}, 'roam', 0) === 0, 'free roam: waits for the first tap');
go({ gas: true }, 'roam', 0);
ok(go({}, 'roam', 10) === 1, 'then drives on by itself');
ok(go({ brake: true }, 'roam', 10) === 0 && go({}, 'roam', 6) === 1, 'braking takes the gas off, letting go puts it back');
go({ brake: true }, 'roam', 0.5);
ok(go({}, 'roam', 0) === 0, 'braked to a stop it stays');
ok(go({}, 'grid', 0) === 0 && go({}, 'run', 0) === 1, 'nothing on the grid, gas at the start of a race');
go({ brake: true }, 'run', -3);
ok(go({}, 'run', -3) === 1, 'in a race it goes on after backing out');
ok(go({}, 'done', 20) === 0 && go({}, 'show', 0) === 0 && go({}, 'roam', 0) === 0, 'not after the finish nor in a shop');
console.log(bad ? bad + ' FAILED' : 'touch options: all right');
process.exit(bad ? 1 : 0);
