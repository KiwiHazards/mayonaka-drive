// The band that follows your driving, in the game.
//   node tools/page.mjs tools/out/band page/band.js PART=record > tools/out/band.log     an automatic driver: cruise, fast, slides,
//                 nitro and a police chase; prints the drive that tools/banddrive.json holds
//   node tools/page.mjs tools/out/band page/band.js PART=sound      Sodium Lamp Avenue as sound files, under the names page.mjs
//                 gives: for f in tools/out/band-*.png; do mv $f ${f%.png}.wav; done
//   node tools/page.mjs tools/out/band page/band.js PART=rules      switches, the pause menu's Radio button, fans and rewind; pictures (W, H)
const PART_ = 'PART';
const wait = ms => new Promise(r => setTimeout(r, ms));
const { default: Music } = await import('/js/music.js');

if (PART_ === 'sound') {
  const { createLeader } = await import('/js/bandleader.js'),
    { SCENES, recorded, perform } = await import('/tools/bandscenes.js'),
    data = await (await fetch('/tools/banddrive.json')).json(),
    tr = Music.TRACKS.find(t => t.title === 'Sodium Lamp Avenue'),
    rate = 32000,
    out = [];
  for (const [name, scene] of Object.entries({ ...SCENES, drive: recorded(data) })) {
    const ac = new OfflineAudioContext(2, Math.ceil(rate * (scene.seconds + 1.5)), rate),
      b = Music.band(ac),
      S = 60 / tr.bpm / 4;
    b.trim.gain.value = tr.level || 1;
    b.echo.delayTime.value = Math.min(0.9, (60 / tr.bpm) * 0.75);
    perform(createLeader(), tr, Music.chordAt, scene, (n, t, parts, car, abs) => {
      b.parts = parts;
      Music.step(b, tr, abs, 0.05 + t);
    });
    const buf = await ac.startRendering(),
      L = buf.getChannelData(0),
      R = buf.getChannelData(1),
      bytes = new Uint8Array(44 + L.length * 4),
      v = new DataView(bytes.buffer),
      txt = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
    let peak = 0,
      sum = 0;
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
      peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
      sum += (L[i] * L[i] + R[i] * R[i]) / 2;
      v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
      v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true);
    }
    const url = await new Promise(r => {
      const f = new FileReader();
      f.onload = () => r(f.result);
      f.readAsDataURL(new Blob([bytes], { type: 'audio/wav' }));
    });
    await save(name, url);
    out.push(`${name}: ${scene.seconds.toFixed(0)} s, ${(10 * Math.log10(sum / L.length)).toFixed(1)} dB, peak ${peak.toFixed(3)}`);
  }
  return out.join('\n');
}

// ---------- in the game ----------
const P = Music.P;
window.D_ = D;
for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title')) s.remove();
const $ = id => document.getElementById(id);
C.career.replace({ cash: 9e6, fans: 3000, at: 9, cars: { raiden: { parts: { nitro: 2, tires: 2 } } }, current: 'raiden', done: Object.fromEntries(['hello', 'clock1', 'tofu1', 'drift1', 'race2', 'boss1'].map(k => [k, { medal: 'gold', best: 60 }])) });

if (PART_ === 'record') {
  const { profile } = await import('/js/drive.js');
  eval(PILOT);
  D.shot({ d: 0, s: 478 });
  C.enterMode();
  S.run = true;
  C.E.pop = () => {};
  const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 });
  C.roam();
  C.put(0, 900, -2.1);
  C.fit();
  C.police.on = false;
  const L = C.groove.leader,
    heard = L.drive,
    passed = L.passed,
    rows = [];
  let last,
    pass = 0,
    k = 0;
  L.drive = (dt, c) => {
    heard(dt, c);
    last = c;
  };
  L.passed = () => (passed(), pass++);
  const note = () => {
    if (k++ % 6 || !last) return;
    rows.push([+last.v.toFixed(1), +last.sliding, +last.nitro, +last.hunted, last.heat, last.floor, pass]);
    pass = 0;
  };
  const go = (secs, o) =>
    step(secs, {}, () => {
      pilot(C, S, { prof, ...o });
      note();
    });
  // the handbrake for a moment, then gas and as much wheel as keeps it sliding
  const slide = secs => {
    let t = 0;
    step(secs, {}, () => {
      t += 1 / 60;
      const b = C.body,
        way = Math.floor(t / 5) % 2 ? -1 : 1;
      C.read = () =>
        Object.assign(C.inp, {
          gas: t % 5 < 4 ? 1 : 0.3,
          brake: 0,
          hand: t % 5 > 0.2 && t % 5 < 0.6 ? 1 : 0,
          nos: 0,
          up: 0,
          down: 0,
          steer: way * (Math.abs(b.beta) > 0.75 ? -0.5 : 1),
        });
      // a made-up road as wide as it needs to be: never into a wall, and never slowed to a stop
      b.lat *= 0.9;
      b.psi -= Math.sign(b.psi) * Math.max(0, Math.abs(b.psi) - 0.9) * 0.2;
      if (b.u < 15) b.u = 15;
      note();
    });
  };
  go(25, { k: 0.3 });
  go(30, { k: 0.95 });
  go(10, { k: 1, nos: 1 });
  C.put(0, 900, -2.1);
  C.body.u = 22;
  slide(12);
  C.put(0, 900, -2.1);
  C.body.u = 25;
  go(12, { k: 0.6 });
  C.police.on = true;
  C.police.start(2);
  let chased = 0;
  step(28, {}, () => {
    // nobody gets away for this stretch: the chase is wanted on the recording, and gets hotter
    chased += 1 / 60;
    const heat = chased > 16 ? 3 : 2;
    if (C.police.state !== 'chase' || C.police.heat < heat) C.police.start(heat);
    C.police.unseen = 0;
    pilot(C, S, { prof, k: 0.8 });
    note();
  });
  C.police.state = 'calm';
  go(12, { k: 0.35 });
  return JSON.stringify({ rows });
}

let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  console.log((x ? 'ok   ' : 'FAIL ') + what);
};
const said = [];
console.log = (...a) => said.push(a.join(' '));
const press = (key, on = document.activeElement || document.body) =>
  on.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
D.startCampaign();
for (let i = 0; i < 600 && !S.camp; i++) await wait(100);
if (D.menu().isOpen) press('Escape', document.body);
for (let i = 0; i < 100 && D.menu().isOpen; i++) await wait(100);
const shot = async name => {
  D.pose(0.016);
  D.frame(0.016, true);
  await wait(700);
  await photo(name);
};
D.frame(0.016, false);
ok(P.band === C.groove.leader && C.groove.on && !P.band.free, 'in free roam the band follows');
C.put(0, 900, -2.1);
step(1);
D.menu().open('hub');
await wait(300);
const rb = document.querySelector('.cm [data-k="radio"]');
ok(rb, 'the pause menu has a Radio button');
rb.scrollIntoView({ block: 'center' });
rb.focus();
await shot('hub');
rb.click();
await wait(300);
ok($('radio') && !$('radio').hidden, 'it opens the radio over the menu');
D.frame(0.016, false);
ok(P.band.free, 'with the panel open the whole band plays');
const sw = document.querySelector('#radio [data-k="follow"]');
ok(sw && sw.getAttribute('aria-checked') === 'true', 'the panel has the switch, on');
sw.scrollIntoView({ block: 'center' });
sw.focus();
await shot('panel');
const box = sw.getBoundingClientRect();
ok(box.height >= 44 && box.right <= innerWidth && box.bottom <= innerHeight + 1, `the switch is ${Math.round(box.width)} by ${Math.round(box.height)} on screen`);
sw.click();
ok(sw.getAttribute('aria-checked') === 'false' && JSON.parse(localStorage['mayonaka.radio']).follow === false, 'off, and kept');
press('Escape');
await wait(300);
ok($('radio').hidden && D.menu().screen === 'hub', 'closing it returns to the menu');
ok(document.activeElement?.dataset.k === 'radio', 'with the Radio button in focus');
press('ArrowDown');
const below = document.activeElement;
ok(below?.closest('.cm') && below.dataset.k && below.getBoundingClientRect().top > document.querySelector('.cm [data-k="radio"]').getBoundingClientRect().top, `arrows go on from there: to ${below?.dataset.k}`);
document.activeElement.click();
await wait(300);
if (D.menu().screen !== 'settings') D.menu().open('settings');
const row = [...document.querySelectorAll('.cm-settings button')].find(b => b.textContent.startsWith('Music follows'));
ok(row?.textContent === 'Music follows your driving: off', 'Settings says the same');
row.click();
ok(row.textContent === 'Music follows your driving: on', 'and switches it back');
row.scrollIntoView({ block: 'center' });
row.focus();
await shot('settings');
press('Escape');
press('Escape');
for (let i = 0; i < 100 && D.menu().isOpen; i++) await wait(100);

// fans on the beat, and a rewind
P.onBeat = () => true;
C.police.on = false;
C.put(0, 900, -2.1);
C.body.u = 25;
D.frame(0.016, false);
step(3, { gas: true });
const fans = () => C.career.state.fans,
  was = fans();
C.groove.row = 0;
C.groove.hit();
C.groove.hit();
step(1, { gas: true });
C.groove.hit();
ok(fans() === was + 20 && C.groove.row === 3, `three in a row: ${fans() - was} fans`);
await shot('ontime');
D.held.rew = true;
for (let i = 0; i < 90; i++) C.update(1 / 20);
D.held.rew = false;
for (let i = 0; i < 40; i++) C.update(1 / 20);
ok(fans() === was && C.groove.row === 0, `rewound past them: ${fans() - was} fans, row ${C.groove.row}, so none can be won twice`);
return [...said, bad ? bad + ' failed' : 'all pass'].join('\n');
