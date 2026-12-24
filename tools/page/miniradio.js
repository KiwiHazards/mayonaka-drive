// The small radio beside the minimap: every key in the middle of a race, with nitro held, what is heard, that it goes away by itself,
// that the car never notices, restarts, the big panel. Pictures of it (W, H).
//   node tools/page.mjs tools/out/mini page/miniradio.js PART=look      where it stands, names, pictures
//   ... PART=race      the keys, the music, what stays
const LOOK = 'PART' === 'look';
const $ = id => document.getElementById(id),
  wait = ms => new Promise(r => setTimeout(r, ms)),
  key = (type, key, code, more = {}) => document.body.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true, cancelable: true, ...more })),
  tap = (k, code, more) => (key('keydown', k, code, more), key('keyup', k, code, more)),
  { default: Music } = await import('/js/music.js'),
  P = Music.P,
  playing = () => Music.TRACKS[P.track].title,
  up = () => !!$('miniradio')?.classList.contains('on'),
  gone = async ms => {
    for (const end = Date.now() + ms; Date.now() < end; await wait(50)) if (!up()) return true;
    return false;
  };
let bad = 0;
const said = [],
  ok = (x, what) => {
    if (!x) bad++;
    said.push((x ? 'ok   ' : 'FAIL ') + what);
  };
for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title')) s.remove();
const before = P.track;
tap('.', 'Period');
ok(!$('miniradio') && P.track === before, 'casual mode: the keys do nothing');
C.career.replace({ cash: 9e6, fans: 3000, at: 9, cars: { kagero: { parts: { nitro: 1 }, look: { paint: 5 } } }, current: 'kagero', done: Object.fromEntries(['hello', 'clock1', 'tofu1', 'drift1', 'race2', 'boss1'].map(k => [k, { medal: 'gold', best: 60 }])) });
$('go2').click();
for (let i = 0; i < 600 && !S.camp; i++) await wait(100);
if (D.menu().isOpen) key('keydown', 'Escape', 'Escape');
for (let i = 0; i < 100 && D.menu().isOpen; i++) await wait(100);
const shot = async name => {
  D.menu().hud(C.hud()); // under ?dev nothing else draws it
  D.pose(0.016);
  D.frame(0.016, true);
  await wait(250);
  await photo(name);
};
step(1);
const free = playing();
tap('i', 'KeyI');
ok(up() && !D.menu().isOpen && playing() === free, 'I shows it, the game goes on, the song too');
D.menu().hud(C.hud());
for (let i = 0; i < 40 && $('miniradio').offsetLeft < 60; i++) await wait(100);
await wait(300);
const map = document.querySelector('.hud-map').getBoundingClientRect(),
  r = $('miniradio').getBoundingClientRect();
ok(r.left >= map.right && r.left < map.right + 24 && r.bottom <= innerHeight, `beside the minimap: ${Math.round(r.left - map.right)} px from it, ${Math.round(r.width)} x ${Math.round(r.height)}`);
ok(r.right < innerWidth * (innerWidth > 1000 ? 0.46 : 0.6), `clear of the middle of the road (ends at ${Math.round((r.right / innerWidth) * 100)}% of the width)`);
ok(document.activeElement === document.body, 'nothing takes the focus');
await shot('roam');
if (LOOK) {
const cut = [];
if (!up()) tap('i', 'KeyI');
$('miniradio').dispatchEvent(new Event('pointerenter')); // the mouse on it holds it there
for (const t of Music.TRACKS) {
  P.tune(Music.TRACKS.indexOf(t));
  const e = document.querySelector('.mr-title');
  for (let i = 0; i < 60 && e.textContent !== t.title; i++) await wait(50);
  if (e.textContent !== t.title || e.scrollWidth > e.clientWidth) cut.push(t.title);
}
for (const size of ['wide', 'off', 'near']) {
  D.menu().gps.setSize(size);
  D.menu().hud(C.hud());
  if (!up()) tap('i', 'KeyI');
  await wait(1200);
  const m = document.querySelector('.hud-map').getBoundingClientRect(),
    q = $('miniradio').getBoundingClientRect(),
    gap = Math.round(q.left - (m.width ? m.right : 0));
  ok(up() && gap >= 8 && gap < 20, `minimap ${size}: ${gap} px beside it`);
}
ok(!cut.length, `every song's name has room (${cut.join(', ')})`);
$('miniradio').dispatchEvent(new Event('pointerleave'));
P.tune(Music.TRACKS.findIndex(t => t.title === free), 'song');
for (const [k, code] of [['m', 'KeyM'], ['n', 'KeyN']]) {
  tap(k, code);
  await wait(400);
  await shot(k === 'm' ? 'paused' : 'station');
}
return said.join('\n') + (bad ? `\n${bad} FAILED` : '\nall passed');
}
// an event, with its own music
C.E.shop('garage'); // under ?dev the first fade never ends, later ones happen at once
C.E.shop('garage');
for (let i = 0; i < 200 && !D.menu().isOpen; i++) {
  step(0.1);
  await wait(50);
}
ok(!$('miniradio').checkVisibility({ opacityProperty: true }), 'not over a menu');
key('keydown', 'Escape', 'Escape');
for (let i = 0; i < 100 && (D.menu().isOpen || C.mode !== 'roam'); i++) await wait(100);
const mine = playing(),
  start = async id => {
    D.menu().event(id);
    await wait(200);
    document.querySelector('.cm-card [data-k="start"]').click();
    for (let i = 0; i < 300 && C.mode !== 'grid' && C.mode !== 'run'; i++) await wait(100);
    for (let i = 0; i < 100 && C.mode === 'grid'; i++) {
      step(0.5);
      await wait(20);
    }
  },
  quit = async () => {
    D.menu().open('hub');
    await wait(200);
    document.querySelector('[data-k="quit"]').click();
    for (let i = 0; i < 300 && C.mode !== 'roam'; i++) await wait(100);
  };
await start('race3');
ok(playing() === 'Tatsumi Overtake', 'the race has its own tune');
key('keydown', 'w', 'KeyW');
key('keydown', 'Shift', 'ShiftLeft', { shiftKey: true });
step(4);
const v0 = C.body.speed,
  t0 = C.time;
tap('>', 'Period', { shiftKey: true });
const next = playing();
ok(next !== 'Tatsumi Overtake' && next !== mine, `full stop, with the gas and nitro held: ${next}, the one after your own`);
ok(D.held.gas && D.held.nos, 'gas and nitro are still held');
step(1);
ok(C.mode === 'run' && C.time > t0 && C.body.speed > v0 * 0.9, `the race goes on: ${Math.round(v0 * 3.6)} to ${Math.round(C.body.speed * 3.6)} km/h`);
await wait(200);
ok(up() && document.querySelector('.mr-title').textContent === next, 'and the small radio says which song it is');
await shot('race');
tap('<', 'Comma', { shiftKey: true });
ok(playing() === mine, `comma: back to ${playing()}`);
key('keydown', '.', 'Period', { repeat: true });
ok(playing() === mine, 'a key held down does not run through the songs');
tap('m', 'KeyM');
ok(!P.on, 'M pauses');
await wait(150);
ok(!$('miniradio').classList.contains('playing') && document.querySelector('.mr-station').textContent === 'Paused', 'and it says so');
tap('m', 'KeyM');
ok(P.on, 'M plays');
tap('m', 'KeyM');
tap(':', 'Period', { shiftKey: true });
ok(P.on && playing() === next, 'a skip while paused plays; by place on the keyboard, so on a German one too');
const at = document.querySelector('.mr-station').textContent;
tap('n', 'KeyN');
await wait(150);
ok(document.querySelector('.mr-station').textContent !== at, `N: ${document.querySelector('.mr-station').textContent}`);
const picked = playing();
key('keyup', 'Shift', 'ShiftLeft');
key('keyup', 'w', 'KeyW');
ok(await gone(7000), 'gone by itself');
await wait(400);
ok(getComputedStyle($('miniradio')).pointerEvents === 'none' && getComputedStyle($('miniradio')).opacity === '0', 'and nothing of it is left to click on');
await start('race3');
ok(playing() === picked, 'the same event again: your choice stays');
await start('clock1');
ok(playing() === 'Tatsumi Overtake', 'another event: race music again');
await quit();
ok(playing() === picked, `back to your own song afterwards (${playing()})`);
// by mouse, and the way to the big one
tap('i', 'KeyI');
document.querySelector('.mr-next').click();
ok(playing() !== picked && document.activeElement === document.body, 'its buttons work by mouse, and take no focus');
tap('i', 'KeyI');
ok(!$('radio').hidden && D.menu().isOpen, 'I once more: the whole radio');
const big = playing();
tap('.', 'Period');
ok(playing() !== big, 'the same keys work in there');
key('keydown', 'Escape', 'Escape');
ok(!D.menu().isOpen, 'Escape closes it');
$('home').click();
for (let i = 0; i < 100 && S.camp; i++) await wait(100);
const title = playing();
tap('.', 'Period');
tap('i', 'KeyI');
ok(playing() === title && !up() && P.track < 3, 'casual mode afterwards: the keys do nothing');
return said.join('\n') + (bad ? `\n${bad} FAILED` : '\nall passed');
