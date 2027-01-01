// The radio panel in the game, and every tune rendered to a sound file.
//   node tools/page.mjs tools/out/radio page/radio.js PART=sound         loudness and peak of all tunes. The new ones are saved as sound
//                 files, under the name page.mjs gives: for f in tools/out/radio-*.png; do mv $f ${f%.png}.wav; done
//                 SONGS=Acid: only the tunes with that in their name, or SONGS=old, the six that came first (to run them side by side)
//   node tools/page.mjs tools/out/radio page/radio.js PART=flow          the panel by keyboard, presets, favourites, race music; pictures (W, H)
const PART_ = 'PART',
  some = 'SONGS';
if (PART_ === 'sound') {
  const { default: Music } = await import('/js/music.js');
  const rate = 32000,
    BARS = 16,
    out = [];
  for (const tr of Music.TRACKS) {
    if (some !== 'SO' + 'NGS' && !(some === 'old' ? !tr.extra : tr.title.includes(some))) continue;
    const S = 60 / tr.bpm / 4,
      // from the second section on: past the intro of the first three, with the whole band in
      from = 128,
      n = BARS * 16,
      ac = new OfflineAudioContext(2, Math.ceil(rate * (n * S + 0.5)), rate),
      b = Music.band(ac);
    b.trim.gain.value = tr.level || 1;
    if (tr.mode === 'race' || tr.mode === 'house') ((b.comp.attack.value = 0.003), (b.limit.attack.value = 0));
    b.ix = b.ixTo = 0.7;
    b.echo.delayTime.value = Math.min(0.9, (60 / tr.bpm) * 0.75);
    for (let i = 0; i < n; i++) Music.step(b, tr, from + i, 0.05 + i * S);
    const buf = await ac.startRendering(),
      L = buf.getChannelData(0),
      R = buf.getChannelData(1);
    let peak = 0,
      sum = 0;
    for (let i = 0; i < L.length; i++) {
      peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
      sum += (L[i] * L[i] + R[i] * R[i]) / 2;
    }
    const db = +(10 * Math.log10(sum / L.length)).toFixed(2);
    out.push({ title: tr.title, extra: !!tr.extra, db, peak: +peak.toFixed(3) });
    if (tr.extra) {
      const bytes = new Uint8Array(44 + L.length * 4),
        v = new DataView(bytes.buffer),
        txt = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
      txt(0, 'RIFF');
      v.setUint32(4, 36 + L.length * 4, true);
      txt(8, 'WAVEfmt ');
      v.setUint32(16, 16, true);
      v.setUint16(20, 1, true);
      v.setUint16(22, 2, true);
      v.setUint32(24, rate, true);
      v.setUint32(28, rate * 4, true);
      v.setUint16(32, 4, true);
      v.setUint16(34, 16, true);
      txt(36, 'data');
      v.setUint32(40, L.length * 4, true);
      for (let i = 0; i < L.length; i++) {
        v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
        v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true);
      }
      const url = await new Promise(r => {
        const f = new FileReader();
        f.onload = () => r(f.result);
        f.readAsDataURL(new Blob([bytes], { type: 'audio/wav' }));
      });
      await save(tr.title.toLowerCase().replace(/[^a-z]+/g, '-'), url);
    }
  }
  if (!out.some(t => !t.extra)) return JSON.stringify(out);
  const old = out.filter(t => !t.extra).map(t => t.db),
    lo = Math.min(...old),
    hi = Math.max(...old),
    mean = old.reduce((a, b) => a + b) / old.length;
  return JSON.stringify(
    {
      present: { lo, hi, mean: +mean.toFixed(2) },
      tunes: out.map(t => `${t.extra ? 'new ' : '    '}${t.title}: ${t.db} dB (${(t.db - mean).toFixed(1)}), peak ${t.peak}`),
      clipping: out.filter(t => t.peak >= 0.999).map(t => t.title),
      outside: out.filter(t => t.extra && Math.abs(t.db - mean) > 3).map(t => t.title),
    },
    null,
    1,
  );
}

// ---------- the panel ----------
const $ = id => document.getElementById(id),
  wait = ms => new Promise(r => setTimeout(r, ms)),
  Q = s => document.querySelector('#radio ' + s),
  press = (key, on = document.activeElement || document.body) =>
    on.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })),
  { default: Music } = await import('/js/music.js'),
  P = Music.P,
  playing = () => Music.TRACKS[P.track].title;
let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  console.log((x ? 'ok   ' : 'FAIL ') + what);
};
const said = [];
const log = console.log;
console.log = (...a) => (said.push(a.join(' ')), console.error(...a));
for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title')) s.remove();
C.career.replace({ cash: 9e6, fans: 3000, at: 9, cars: { kagero: { parts: { nitro: 1 }, look: { paint: 5 } } }, current: 'kagero', done: Object.fromEntries(['hello', 'clock1', 'tofu1', 'drift1', 'race2', 'boss1'].map(k => [k, { medal: 'gold', best: 60 }])) });
press('i', document.body);
ok(!$('radio'), 'casual mode: the key does nothing');
ok(getComputedStyle($('radiob')).display === 'none', 'casual mode: no Radio button in the deck');
D.startCampaign();
for (let i = 0; i < 600 && !S.camp; i++) await wait(100);
ok(S.camp, 'the campaign started');
if (D.menu().isOpen) press('Escape', document.body);
for (let i = 0; i < 100 && D.menu().isOpen; i++) await wait(100);
const shot = async name => {
  D.pose(0.016);
  D.frame(0.016, true);
  await wait(700);
  await photo(name);
};
/** The whole radio: with a keyboard the first press shows the small one (tools/page/miniradio.js) */
const big = () => {
  press('i', document.body);
  if (!$('radio') || $('radio').hidden) press('i', document.body);
};
step(1);
big();
ok($('radio') && !$('radio').hidden && D.menu().isOpen, 'I opens the radio, and the game stands still like behind a menu');
ok(document.activeElement.dataset.k === 'play', 'play has the focus');
press('ArrowRight');
ok(document.activeElement.dataset.k === 'song+', 'right: next song');
press('ArrowRight');
ok(document.activeElement.dataset.k === 'st+', 'right again: next station');
press('ArrowLeft');
press('ArrowLeft');
press('ArrowUp');
ok(!['play', 'song+'].includes(document.activeElement.dataset.k), 'up leaves the row: ' + document.activeElement.dataset.k);
// every button and the slider can be reached by arrows alone
const reach = new Set(),
  queue = [Q('[data-k="play"]')];
while (queue.length) {
  const e = queue.pop();
  if (reach.has(e)) continue;
  reach.add(e);
  for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
    if (e.type === 'range' && (k === 'ArrowLeft' || k === 'ArrowRight')) continue;
    e.focus();
    press(k, e);
    queue.push(document.activeElement);
  }
}
const all = [...document.querySelectorAll('#radio button, #radio input')].filter(e => e.offsetParent);
ok(all.every(e => reach.has(e)), `arrows reach all ${all.length} controls, missing: ${all.filter(e => !reach.has(e)).map(e => e.dataset.k)}`);
const small = all.filter(e => e.getBoundingClientRect().height < 43.5 || e.getBoundingClientRect().width < 43.5);
ok(!small.length, `all controls at least 44 px (${small.map(e => e.dataset.k + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height))})`);
ok(Q('.rd-unit').scrollWidth <= Q('.rd-unit').clientWidth + 1, 'nothing runs off the side');
Q('[data-k="p-city"]').click();
ok(playing() === 'Last Exit, Roppongi' && Q('.rd-freq').textContent === '80.0', 'preset: Neon City');
Q('[data-k="song+"]').click();
ok(playing() === 'Sodium Lamp Avenue', 'next song');
Q('[data-k="p-fav"]').click();
ok(playing() === 'Sodium Lamp Avenue' && Q('.rd-say').textContent.includes('heart'), 'Favourites with none: says what to do');
Q('[data-k="heart"]').click();
Q('[data-k="p-express"]').click();
Q('[data-k="song:Hakozaki Junction"]').click();
Q('[data-k="fav:Hakozaki Junction"]').click();
Q('[data-k="p-fav"]').click();
ok(Q('[data-k="p-fav"]').getAttribute('aria-pressed') === 'true' && ['Sodium Lamp Avenue', 'Hakozaki Junction'].includes(playing()), 'Favourites plays a hearted song');
ok(Q('.rd-songs').children.length === 2, 'and lists only those');
const v = Q('.rd-vol');
v.value = 40;
v.dispatchEvent(new Event('input', { bubbles: true }));
ok($('vol').value === '40' && JSON.parse(localStorage.mayonaka).vol === 0.4, 'volume is the deck volume, and remembered');
Q('[data-k="play"]').click();
ok(!P.on, 'pause');
Q('[data-k="play"]').click();
ok(P.on, 'play');
Q('[data-k="p-jazz"]').click();
press('Escape');
big(); // as it opens: from the top, play in focus
await shot('panel');
Q('.rd-unit').scrollTop = 1e5;
if (Q('.rd-side')) Q('.rd-side').scrollTop = 1e5;
await shot('panel-end');
Q('.rd-unit').scrollTop = 0;
Q('.rd-side').scrollTop = 0;
Q('[data-k="p-city"]').click();
await shot('panel-city');
press('Escape');
ok($('radio').hidden && !D.menu().isOpen, 'Escape closes it');
// race music in events, and the player's station back afterwards
const mine = playing();
C.E.shop('garage'); // under ?dev the first fade never ends, later ones happen at once
C.E.shop('garage');
for (let i = 0; i < 200 && !D.menu().isOpen; i++) {
  step(0.1);
  await wait(50);
}
ok(playing() === 'Garage After Two', 'the garage has its own tune');
press('Escape', document.body);
for (let i = 0; i < 100 && (D.menu().isOpen || C.mode !== 'roam'); i++) await wait(100);
ok(playing() === mine, 'and the garage gives your song back');
const start = async id => {
  D.menu().event(id);
  await wait(200);
  document.querySelector('.cm-card [data-k="start"]').click();
  for (let i = 0; i < 300 && C.mode !== 'grid' && C.mode !== 'run'; i++) await wait(100);
  for (let i = 0; i < 100 && C.mode === 'grid'; i++) {
    step(0.5);
    await wait(50);
  }
  await wait(1500);
};
const quit = async () => {
  D.menu().open('hub'); // Escape waits for a fade here, which never ends under ?dev
  await wait(200);
  document.querySelector('[data-k="quit"]').click();
  for (let i = 0; i < 300 && C.mode !== 'roam'; i++) await wait(100);
  await wait(500);
};
await start('race3');
ok(playing() === 'Tatsumi Overtake', `an event plays the race tune (${playing()})`);
big();
ok($('radio').hidden === false && !Q('.rd-event').hidden, 'the radio opens in an event and says Event music');
await shot('panel-event');
press('Escape');
await quit();
ok(playing() === mine, `back to your own song afterwards (${playing()})`);
big();
Q('[data-k="race"]').click();
press('Escape');
await start('race3');
ok(playing() === mine, 'Race music in events off: your station stays on');
await quit();
ok(playing() === mine, 'and after it');
const kept = JSON.parse(localStorage['mayonaka.radio']);
ok(kept.station === 'city' && kept.race === false && kept.fav.length === 2, 'kept on the device: ' + JSON.stringify(kept));
ok(!JSON.stringify(C.career.state).includes('Hakozaki'), 'none of it in the campaign save');
D.casual();
for (let i = 0; i < 100 && S.camp; i++) await wait(100);
ok(!S.camp && P.track < 3, `casual mode has a casual tune back (${playing()})`);
press('n', document.body);
press('n', document.body);
press('n', document.body);
press('n', document.body);
ok(P.track < 3, 'casual cycles its own three');
console.log = log;
return said.join('\n') + (bad ? `\n${bad} FAILED` : '\nall passed');
