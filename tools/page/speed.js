// The speed test, stepped by hand: from the title and from free roam, through, stopped half way and by Escape and a gamepad;
// nothing of the player's changed; refused while something is going on; the text. Run at a small size:
//   W=480 H=270 node tools/page.mjs OUT page/speed.js
const sp = D.speed, U = D.U, out = [], rig = D.rig;
let bad = 0;
const ok = (x, what) => { out.push((x ? 'ok   ' : 'BAD  ') + what); if (!x) bad++; };
const wait = () => new Promise(r => setTimeout(r, 20));
let now = 1000;
const tick = (ms = 500) => sp.tick((now += ms));
const through = (max = 400, ms) => { let n = 0; while (sp.state === 'run' && n++ < max) tick(ms); return n; };
const start = async () => { sp.open(); document.querySelector('#speed button.go').click(); for (let i = 0; i < 80 && sp.state !== 'run'; i++) await wait(); };
const pos = v => v.toArray().map(x => +x.toFixed(5));
const look = () => ({
  S: JSON.stringify({ ...S }),
  career: JSON.stringify(C.career.state),
  store: JSON.stringify(Object.entries({ ...localStorage }).sort()),
  body: JSON.stringify([C.mode, C.body.s, C.body.lat, C.body.psi, C.body.u]),
  camera: JSON.stringify([rig.i, rig.shift, rig.lift, rig.back, rig.drag.zoom]),
  car: D.hero().id + ' ' + D.scene.children.indexOf(D.hero().group),
  traffic: JSON.stringify(D.traffic().map(t => [t.on, t.s, t.lat, t.v, t.dir, t.road, pos(t.o.group.position), t.o.group.visible])),
  shown: D.scene.children.slice(0, shownCount).map(o => +o.visible).join(''),
  mids: D.world.map(w => w?.mid?.visible).slice(0, 3).join(),
  sky: JSON.stringify([U.uSky.value.map(pos), U.uAmb.value.map(pos), pos(U.uFog.value), U.uOpen.value, U.uStorm.value, U.uMist.value, U.uLate.value]),
  pipe: [D.pipe.level, D.pipe.look, D.pipe.W, D.pipe.H].join(),
  money: C.career.state.cash,
  ride: JSON.stringify(C.ride ? [C.ride.t, C.ride.clock] : null),
});
let shownCount = 0;
const same = (a, b, what) => { const d = Object.keys(a).filter(k => a[k] !== b[k]); ok(!d.length, what + (d.length ? ': changed ' + d.map(k => k + ' ' + String(a[k]).slice(0, 160) + ' -> ' + String(b[k]).slice(0, 160)).join(' | ') : ': nothing changed')); };
const counted = () => { shownCount = D.scene.children.length; };

// ---------- from the title ----------
for (const i of [1, 2, 0]) D.enter(i); // the game builds all three at start-up; ?dev only as needed
D.frame(0, true);
counted();
const forksBefore = D.forks();
let a = look();
await start();
ok(sp.state === 'run', 'starts from the title');
const seen = new Map();
let n = 0;
while (sp.state === 'run' && n++ < 400) {
  tick();
  if (sp.state === 'run' && !seen.has(sp.scene) && D.traffic().some(t => t.on)) seen.set(sp.scene, [S.di, rig.i, S.rain, D.traffic().filter(t => t.on).length, S.camp].join(' '));
}
ok(sp.state === 'result' && sp.results.length === 6, `all six scenes, ${n} ticks, ${sp.results.length} results`);
out.push('     scenes (district camera rain cars): ' + [...seen.values()].join(' / '));
ok(sp.results.every(r => Math.abs(r.fps - 2) < 0.01 && Math.abs(r.low - 2) < 0.01 && r.long === r.frames && r.calls > 10 && r.tris > 1000 && r.js > 0), 'figures from the made-up times (2 fps), draw calls, triangles, JS time');
out.push(sp.text.split('\n').map(l => '     | ' + l).join('\n'));
ok(/^Mayonaka drive speed test\nToo slow\. Slowest scene: /.test(sp.text) && sp.text.split('\n').filter(l => /^\d [A-Z]/.test(l)).length === 6, 'text: verdict and six scene lines');
ok(['Picture', 'Quality', 'Screen', 'Graphics', 'Draw calls', 'Triangles', 'JS per frame'].every(k => sp.text.includes('\n' + k + ': ')) && !/undefined|NaN|\u2014/.test(sp.text), 'text: the facts, nothing undefined');
same(a, look(), 'after the test from the title');
ok(!forksBefore && D.forks() && !D.world[3].group.visible, 'downtown built for the test, hidden afterwards');
const figuresOnce = sp.results.map(r => r.calls + ' ' + r.tris).join();

// the clipboard is blocked: a selected box
navigator.clipboard.writeText = () => Promise.reject(new Error('blocked'));
document.querySelector('#speed button.go').click();
await wait();
const box = document.querySelector('#speed textarea');
ok(!box.hidden && box.value === sp.text && box.selectionStart === 0 && box.selectionEnd === sp.text.length, 'clipboard blocked: the text in a box, selected');
let put = '';
navigator.clipboard.writeText = t => ((put = t), Promise.resolve());
document.querySelector('#speed button.go').click();
await wait();
ok(put === sp.text && document.querySelector('#speed .say').textContent === 'Copied.' && box.hidden, 'Copy result puts it on the clipboard');

// the same scenes twice
[...document.querySelectorAll('#speed button')].find(x => x.textContent === 'Run again').click();
for (let i = 0; i < 80 && sp.state !== 'run'; i++) await wait();
through();
ok(sp.results.map(r => r.calls + ' ' + r.tris).join() === figuresOnce, 'run again: the same draw calls and triangles in every scene (' + figuresOnce + ')');
sp.close();
ok(!sp.isOpen && !document.body.classList.contains('speeding'), 'closed');

// ---------- free roam in the campaign ----------
Object.assign(C.career.state, { cash: 123456, current: 'kagero', cars: { kagero: { parts: { engine: 2 }, look: { paint: 3, wing: 1 } } } });
await D.startCampaign();
step(3, { gas: 1 });
D.menu().close();
step(1, { gas: 1 });
C.battle.add('riku', S.di, C.body.s + 40, -2.1); // a rival about, as free roam has
C.rivals[0].o.group.visible = true;
D.fx.reset(); // smoke and skid marks are passing things: the test clears them
C.marks();
D.frame(0, true);
counted();
a = look();
const rivals = () => C.rivals.map(r => r.o.group.visible).join();
const had = rivals(), heroWas = D.hero();
ok(C.mode === 'roam' && C.rivals.length === 1 && had === 'true', 'in free roam with a rival about');
await start();
tick(); tick(); tick(); tick(); tick();
ok(C.rivals.every(r => !r.o.group.visible) && !heroWas.group.visible && S.camp === false, 'rivals and the player’s car are out of the scenes');
while (sp.state === 'run' && sp.scene < 3) tick();
document.querySelector('#speed button.go').click(); // Stop
ok(sp.state === 'result' && sp.results.length === 3, 'stopped half way: ' + sp.results.length + ' scenes reported');
ok(/\nStopped after 3 of 6 scenes\.\n/.test(sp.text) && sp.text.split('\n').filter(l => /^\d [A-Z]/.test(l)).length === 3, 'the text says so');
sp.close();
D.frame(0, true);
same(a, look(), 'after stopping in free roam');
ok(rivals() === had && C.rivals.length === 1 && D.hero() === heroWas && heroWas.group.visible, 'the rival and the car are back');
step(1, { gas: 1 });
ok(C.mode === 'roam' && C.body.speed > 1, 'and the drive goes on');

// keys: nothing reaches the car, Escape stops, then closes
a = look();
const key = (k, type = 'keydown') => dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true }));
await start();
for (const k of ['w', 'ArrowLeft', ' ', 'Enter', 'r', 'l', 'o', 'c', 'Tab', 'j']) key(k);
tick();
ok(!Object.values(D.held).some(Boolean) && sp.state === 'run' && !D.menu().isOpen && D.pipe.look === 'pixel', 'keys do nothing while it runs');
key('Escape');
ok(sp.state === 'result' && !sp.results.length && /No scene finished\./.test(sp.text), 'Escape stops');
key('Escape');
ok(!sp.isOpen, 'Escape again closes');
same(a, look(), 'after keys');

// gamepad: A starts, B stops, the pad moves between the buttons, B closes
let pressed = [];
navigator.getGamepads = () => [{ connected: true, mapping: 'standard', axes: [0, 0], buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: pressed.includes(i), value: 0 })) }];
const press = (...p) => { pressed = []; tick(16); pressed = p; tick(16); pressed = []; tick(16); };
sp.open();
press(0);
for (let i = 0; i < 80 && sp.state !== 'run'; i++) await wait();
ok(sp.state === 'run', 'gamepad A starts');
press(1);
ok(sp.state === 'result', 'gamepad B stops');
const lit = () => document.activeElement?.textContent;
const first = lit();
press(15);
const second = lit();
press(14);
ok(first === 'Copy result' && second === 'Run again' && lit() === first, `d-pad moves: ${first}, ${second}, ${lit()}`);
press(1);
ok(!sp.isOpen, 'gamepad B closes');
pressed = [0];
sp.open();
tick(16); tick(16);
ok(sp.state === 'ready', 'a button already held does nothing');
sp.close();
navigator.getGamepads = () => [];

// refused while something is going on
const refused = (what, set, undo) => {
  set();
  sp.open();
  const t = document.querySelector('#speed .body').textContent, go = document.querySelector('#speed button.go');
  ok(!go && /first|Not now/.test(t), `${what}: ${t}`);
  sp.close();
  undo();
};
const flag = (o, k, v) => { let was; return [() => { was = Object.getOwnPropertyDescriptor(o, k); Object.defineProperty(o, k, { value: v, configurable: true, writable: true }); }, () => (was ? Object.defineProperty(o, k, was) : delete o[k])]; };
refused('an event', ...flag(C, 'mode', 'run'));
refused('the start line', ...flag(C, 'mode', 'grid'));
refused('a shop', ...flag(C, 'mode', 'show'));
refused('a battle', ...flag(C.battle, 'on', true));
refused('a pink slip race', ...flag(C.slips, 'on', true));
refused('a car meet', ...flag(C.meet, 'on', true));
refused('the workshop', ...flag(C.workshop, 'on', true));

// a gold run of the graphics timer, with a made-up extension
const gl = D.pipe.r.getContext(), real = {};
for (const k of ['getExtension', 'createQuery', 'beginQuery', 'endQuery', 'getQueryParameter', 'getParameter', 'deleteQuery']) real[k] = gl[k].bind(gl);
let open = 0, made = 0, nested = 0;
gl.getExtension = x => (x === 'EXT_disjoint_timer_query_webgl2' ? { TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: 2 } : real.getExtension(x));
gl.createQuery = () => ({ id: made++ });
gl.beginQuery = () => { if (open++) nested++; };
gl.endQuery = () => open--;
gl.getQueryParameter = (q, p) => (p === gl.QUERY_RESULT_AVAILABLE ? true : 1e6);
gl.getParameter = p => (p === 2 ? false : real.getParameter(p));
gl.deleteQuery = () => {};
const drawWas = D.pipe.r.render;
await start();
while (sp.state === 'run' && sp.scene < 2) tick();
sp.stop();
Object.assign(gl, real);
const line = sp.text.split('\n').find(l => l.startsWith('Graphics ms'));
ok(!nested && !open && D.pipe.r.render === drawWas && /reflections [\d.]+, mirrors [\d.]+, main [\d.]+, effects [\d.]+/.test(line || ''), 'graphics time per pass: ' + line);
sp.close();
ok(C.career.state.cash === 123456, 'money untouched');
out.push(bad ? bad + ' FAILED' : 'all passed');
return out.join('\n');
