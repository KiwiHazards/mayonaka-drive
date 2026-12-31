// "My own music" on the radio in the game: the game's music goes, in events and the garage too, the car stays; it is remembered; play, a
// skip or a station bring the radio back; casual mode never hears of it. What sounds is measured. Pictures (W, H, TOUCH).
//   node tools/page.mjs tools/out/own page/ownmusic.js
const $ = id => document.getElementById(id),
  wait = ms => new Promise(r => setTimeout(r, ms)),
  Q = s => document.querySelector('#radio ' + s),
  key = (key, code) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true })),
  { default: Music } = await import('/js/music.js'),
  P = Music.P,
  keyboard = matchMedia('(hover: hover) and (pointer: fine)').matches, // the keys on the road are for laptops
  bins = new Uint8Array(128);
let bad = 0;
const said = [],
  ok = (x, what) => {
    if (!x) bad++;
    said.push((x ? 'ok   ' : 'FAIL ') + what);
  };
/** How much is heard over a second and a half: the most of forty looks */
const loud = async () => {
  await wait(900);
  let top = 0;
  for (let i = 0; i < 30; i++) {
    P.an.getByteFrequencyData(bins);
    top = Math.max(
      top,
      bins.reduce((a, b) => a + b, 0),
    );
    await wait(50);
  }
  return top;
};
const shot = async name => {
  D.pose(0.016);
  D.frame(0.016, true);
  await wait(700);
  await photo(name);
};
const until = async (f, n = 300) => {
  for (let i = 0; i < n && !f(); i++) await wait(100);
  return f();
};
for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title')) s.remove();
C.career.replace({ cash: 9e6, fans: 3000, at: 9, cars: { kagero: { parts: { nitro: 1 }, look: { paint: 5 } } }, current: 'kagero', done: Object.fromEntries(['hello', 'clock1', 'tofu1', 'drift1', 'race2', 'boss1'].map(k => [k, { medal: 'gold', best: 60 }])) });
D.startCampaign();
await until(() => S.camp, 600);
if (D.menu().isOpen) key('Escape');
await until(() => !D.menu().isOpen, 100);
step(1);
const session = () => navigator.audioSession?.type;
await wait(4000); // past the quiet beginning of the song
const full = await loud();
ok(P.on && full > 0, `the game's music is heard (${full})`);
$('radiob').click();
const sw = () => Q('[data-k="own"]');
ok(sw()?.getAttribute('aria-checked') === 'false', 'the switch is there, and off');
sw().click();
const quiet = await loud();
ok(!P.on && quiet < full * 0.25, `switched on: the music is gone, the car is left (${quiet})`);
ok(session() === undefined || session() === 'ambient', `the phone is asked to let both sound (${session() ?? 'this browser has no such setting'})`);
ok(JSON.parse(localStorage['mayonaka.radio']).own === true, 'remembered on the device');
ok(Q('.rd-station').textContent === 'My own music' && !document.querySelector('#radio [aria-pressed="true"].rd-preset'), 'the panel says so, no station is lit');
ok(Q('.rd-unit').scrollWidth <= Q('.rd-unit').clientWidth + 1, 'nothing runs off the side');
await shot('panel');
sw().scrollIntoView({ block: 'center' });
await shot('switch');
ok(sw().getBoundingClientRect().height >= 43.5, 'the switch is at least 44 px high');
Q('[data-k="close"]').click();
C.E.shop('garage'); // under ?dev the first fade never ends, later ones happen at once
C.E.shop('garage');
await until(() => (step(0.1), D.menu().isOpen));
ok(!P.on && (await loud()) < full * 0.25, 'no music in the garage');
key('Escape');
await until(() => !D.menu().isOpen && C.mode === 'roam', 100);
D.menu().event('race2');
await wait(200);
document.querySelector('.cm-card [data-k="start"]').click();
await until(() => C.mode === 'grid' || C.mode === 'run');
ok(!P.on, 'nor in a race');

await wait(300);

C.quit?.();
await until(() => C.mode === 'roam', 100);
P.start();
ok(!P.on, 'whoever calls for music gets none');
const flip = () => ($('radiob').click(), sw().click(), Q('[data-k="close"]').click());
flip(); // the radio is on again, as the player had it
// back again, each way; every time it must really be heard
for (const [how, run] of [
  ['play', () => $('play').click()],
  ['the deck’s next station', () => $('next').click()],
  ...(keyboard ? [['a skip on the road', () => key('.', 'Period')]] : []),
  ['the switch', () => ($('radiob').click(), sw().click(), Q('[data-k="close"]').click())],
]) {
  flip();
  ok(!P.on, 'off again');
  await wait(300);
  run();
  const l = await loud();
  ok(P.on && !P.quiet && !JSON.parse(localStorage['mayonaka.radio']).own && l > full * 0.3, `${how} brings the radio back (${l})`);
}
P.stop();
await wait(300);
keyboard ? key('.', 'Period') : $('next').click();
const skipped = await loud();
ok(P.on && skipped > full * 0.3, `a skip while only paused is heard too (${skipped})`);
return said.join('\n') + (bad ? `\n${bad} FAILED` : '\nall passed');
