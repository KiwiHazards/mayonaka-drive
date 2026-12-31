// PORT=8123 node tools/page.mjs tools/out/chase page/chase.js PART=flow|fit|shots   (W, H, TOUCH from the environment)
// A chase you can hear and see (task 54 part A), in the game.
//   flow   the story told by camp.police.wire over a real chase; the radio's one line; a police car shoved into the wall is out for the rest of
//          the chase, half its bar dark; the slow shot asked for; a road block called with its distance and passed; getting away: the card, the
//          save, Records; being caught: the report on that screen; the switch; reduced motion; a "Shake them" and a night patrol
//   fit    every line with its longest words, measured in the real font: one row on a desktop, two at most on a phone
//   shots  stills of the radio, a unit out and the report: run it at 1280x720, and with TOUCH=1 at 390x844 and 844x390
const PART_ = 'PART';
const N = await import('./js/net.js'),
  { LINES } = await import('./js/police-lines.js'),
  R = await import('./js/police-radio.js'),
  CH = await import('./js/chase.js'),
  { EVENTS } = await import('./js/career.js');
const out = [];
let bad = 0;
const ok = (v, what) => (out.push((v ? 'ok   ' : 'FAIL ') + what), v || bad++);
const $ = id => document.getElementById(id);
// the page test hides the deck and the phone's buttons: stills want them
for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title,#toast,#touch')) s.textContent = '#deck,#title,#toast{display:none!important}';
ok(!$('policeradio') && !$('chasecard'), 'casual mode: nothing of it on the page');
D.shot({ d: 0, s: 478 });
C.career.state.fans = 1e6;
C.career.state.cash = 2000000;
C.career.pickStarter('tsubame');
for (const id of ['hello', 'clock1']) C.career.state.done[id] = { medal: 'gold', best: 1 };
C.E.shop = () => {};
C.enterMode();
S.run = true;
C.roam();
C.fit();
C.E.lesson = () => false;
const P = C.police,
  T = C.takedown,
  b = C.body,
  log = [];
P.wire.listen((k, a, b_, c) => k !== 'tick' && log.push([k, a, b_, c]));
const hud = () => D.menu().hud(C.hud()),
  kinds = () => log.map(l => l[0]).join(' '),
  radio = () => ($('policeradio') && !$('policeradio').hidden ? $('policeradio').textContent : ''),
  cruise = v => (C.read = () => Object.assign(C.inp, { steer: Math.max(-1, Math.min(1, (-2.1 - b.lat) * 0.3 - Math.sin(b.psi) * 2)), gas: b.speed < v ? 0.8 : 0.1, brake: 0, hand: 0, nos: 0 })),
  /** A chase on the bay bridge: n cars close behind */
  chase = (heat, n = 2, s = 900, v = 30) => {
    C.roam();
    C.put(2, s, -2.1, v);
    cruise(v);
    for (let i = 0; i < n; i++) P.sendOut(P.unit(i > 1 ? 1 : 0), C.road, b.s - 16 - i * 9, i % 2 ? -5.4 : -2.1, v, 1);
    P.start(heat);
  },
  busy = () => P.units.filter(u => u.busy),
  /** Put a police car somewhere (Body.place forgets the last blow) */
  move = (h, s, lat, v, psi) => (h.place(s, lat, v, psi), (h.hit = { v: 0, by: '' }), h.locate());

// ================================================================ fit
if (PART_ === 'fit' || PART_ === 'flow') {
  chase(3);
  step(0.3);
  hud();
  const el = $('policeradio');
  ok(el && !el.hidden && el.textContent.length > 8 && !el.textContent.includes('{'), 'the radio speaks at the start: ' + radio());
  const phone = matchMedia('(hover: none)').matches,
    was = el.firstChild.textContent,
    row = parseFloat(getComputedStyle(el).lineHeight) || 17,
    pad = ((el.firstChild.textContent = 'HQ.'), el.getBoundingClientRect().height - row);
  let worst = 0,
    which = '',
    over = [];
  for (const [key, list] of Object.entries(LINES))
    for (const line of list) {
      el.firstChild.textContent = R.fill(line, R.WORST);
      const r = el.getBoundingClientRect(),
        rows = Math.round((r.height - pad) / row);
      if (rows > worst) ((worst = rows), (which = el.textContent));
      if (rows > (phone ? 2 : 1)) over.push(`${key}: ${el.textContent}`);
      if (r.left < innerWidth * (phone && innerWidth < 560 ? 0.44 : 0.3) || r.right > innerWidth) over.push(`${key} reaches ${r.left | 0} to ${r.right | 0}`);
    }
  ok(!over.length, `${innerWidth}x${innerHeight}${phone ? ' phone' : ''}: every line fits, ${worst} row${worst > 1 ? 's' : ''} at most (${which})` + (over.length ? '  ' + over.slice(0, 4).join(' | ') : ''));
  el.firstChild.textContent = was;
  P.clear();
}

// ================================================================ flow
if (PART_ === 'flow') {
  // ---- a unit shoved into the wall: out for the rest of the chase
  log.length = 0;
  chase(2, 2);
  step(1);
  ok(/^start( seen)?/.test(kinds()), 'the story begins: ' + kinds());
  const u = busy()[0],
    h = u.h,
    spec0 = JSON.stringify(P.spec(0)),
    pts = P.points;
  // beside you, and you turn in on it
  move(h, b.s + 0.5, b.lat - 2.4, b.speed, 0);
  const steerIn = C.read;
  C.read = () => Object.assign(C.inp, { steer: -1, gas: 0.8, brake: 0, hand: 0, nos: 0 });
  C.read();
  T.shoved(h, 4);
  ok(h.tdT > 0, 'a shove with the wheel held into it counts in free roam');
  h.knock(5, 'wall', 0.2, 1);
  ok(!h.out && h.harm.right > 0.8 && h.harm.hit === 1, 'into the wall within two seconds: badly damaged, still there', JSON.stringify(h.harm));
  step(0.6);
  move(h, b.s + 0.5, b.lat - 2.4, b.speed, 0);
  C.read();
  T.shoved(h, 4);
  h.knock(5, 'wall', 0.2, 1);
  C.read = steerIn;
  ok(h.out && h.tdOut, 'and a second time: it is out');
  step(0.2);
  ok(log.some(l => l[0] === 'out' && l[1] === h && l[2] === 'push'), 'and the wire says so: ' + kinds());
  ok(P.points >= pts + 14, `heat rises for it: ${pts.toFixed(0)} to ${P.points.toFixed(0)} points`);
  ok(T.wait > 0 || T.t > 0, 'the slow shot is asked for');
  let dark = true,
    lit = 0,
    shot = false,
    slow = false;
  for (let i = 0; i < 40; i++) {
    step(0.1);
    if (u.siren < 0) dark = false;
    lit = Math.max(lit, u.siren);
    if (T.film) shot = true;
    if (C.pace < 0.5) slow = true;
  }
  ok(dark && lit > 0.3, `half its bar is dark and the other half still turns (${lit.toFixed(2)})`);
  ok(shot && slow, 'the slow shot ran, at a third of the speed');
  for (let i = 0; i < 30 && h.speed >= 1; i++) step(0.1); // a wreck rolls out
  ok(u.busy && h.out && h.speed < 1, `it stands where it stopped, ${h.gap.toFixed(0)} m back, ${h.speed.toFixed(1)} m/s`);
  ok(JSON.stringify(P.spec(0)) === spec0, 'the cars that come later are no slower');
  ok(log.filter(l => l[0] === 'out').length === 1, 'told once');
  // ---- reduced motion: no slow shot
  T.calm = true;
  T.cool = 0;
  P.wire.tell('out', busy().find(x => !x.h.out)?.h || h, 'wreck', 0);
  ok(!(T.wait > 0) && !(T.t > 0), 'reduced motion: no slow shot');
  T.calm = false;
  T.shots = false;
  P.wire.tell('out', h, 'wreck', 0);
  ok(!(T.wait > 0), 'nor with the slow shot switched off');
  T.shots = true;
  P.clear();

  // ---- a road block, called with its distance
  log.length = 0;
  chase(3, 2, 800, 30);
  step(0.5);
  P.barricade();
  ok(P.block, 'a road block is set');
  step(0.3);
  hud();
  const k = P.block,
    said = radio();
  ok(log.some(l => l[0] === 'block' && l[1] === C.road) && /\b(300|350) m\b/.test(said), 'the radio calls it with its distance: ' + said);
  // through the gap, touching nothing
  T.cool = 0;
  b.place(k.s - 6, k.gap, 30, 0);
  cruise(30);
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0.8, brake: 0, hand: 0, nos: 0 });
  let through = null,
    back = false;
  for (let i = 0; i < 60 && !through; i++) {
    C.clearTraffic();
    step(0.1);
    through = log.find(l => l[0] === 'through');
  }
  ok(through && through[1] === true, 'through the gap, clean: ' + kinds());
  cruise(30);
  for (let i = 0; i < 40; i++) {
    C.clearTraffic(); // the shot waits for a clear road: here it gets one
    step(0.1);
    if (T.film && T.kind === 1) back = true;
  }
  ok(back, 'the slow shot looks back at the block');
  ok(!CH.order(log.map(l => [l[0], l[1]])), 'the story so far is in order');

  // ---- away: the card and the save
  for (const x of busy()) P.dismiss(x);
  P.block = null;
  T.cool = 0;
  let away = null,
    lost = false;
  for (let i = 0; i < 300 && !away; i++) {
    step(0.1);
    if (T.film && T.kind === 2) lost = true;
    away = log.find(l => l[0] === 'away');
  }
  for (let i = 0; i < 30; i++) {
    step(0.1);
    if (T.film && T.kind === 2) lost = true;
  }
  hud();
  const card = $('chasecard'),
    st = C.career.state;
  ok(away && P.state === 'calm', 'got away: ' + kinds().split(' ').slice(-4).join(' '));
  ok(lost, 'the slow shot of a chase lost, looking back');
  ok(card && !card.hidden && card.querySelectorAll('.ch-facts > div').length === 7, 'the report card is up with seven rows: ' + card?.textContent);
  ok(st.chase?.n === 1 && st.chase.blocks === 1 && st.chase.heat >= 3 && st.chase.top > 90, 'the save has it: ' + JSON.stringify(st.chase));
  ok(C.chase.last?.how === 'away' && C.chase.last.cost > 0 && /被害額/.test(card.textContent), 'with what it cost the city: ' + C.chase.last?.cost);
  ok(!CH.order(log.map(l => [l[0], l[1]])), 'the whole story is in order: ' + CH.order(log.map(l => [l[0], l[1]])));
  step(10);
  ok(card.hidden, 'the card goes by itself');
  ok(radio() === '', 'and the radio is silent: ' + radio());
  D.menu().open('records');
  await new Promise(r => setTimeout(r, 300));
  ok(/Police chases/.test(document.querySelector('[data-screen="records"]')?.textContent || document.querySelector('.cm-screen')?.textContent || ''), 'Records lists the bests');
  D.menu().close();

  // ---- caught: the report is on that screen
  log.length = 0;
  chase(1, 1, 900, 0);
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 0, hand: 1, nos: 0 }); // standing on the handbrake: the brake pedal at rest is reverse, into the car behind
  const cash = st.cash;
  let caught = null;
  for (let i = 0; i < 200 && !caught; i++) {
    step(0.1);
    const x = busy()[0];
    if (x && x.h.on) move(x.h, b.s - 5.2, b.lat, 0, 0);
    caught = log.find(l => l[0] === 'caught');
  }
  await new Promise(r => setTimeout(r, 300));
  const panel = document.querySelector('.cm-screen');
  ok(caught && st.cash < cash && log.some(l => l[0] === 'boxed'), `caught, after being boxed: fine ${cash - st.cash}`);
  ok(/Pulled over/.test(panel?.textContent || '') && panel.querySelectorAll('.ch-facts > div').length === 7, 'the report is on the Pulled over screen');
  ok(st.chase.n === 2, 'counted: ' + JSON.stringify(st.chase));
  D.menu().close();

  // ---- the switch
  C.chase.set(false);
  chase(3);
  step(1);
  ok(radio() === '' && !C.chase.radio, 'police radio off: no line');
  C.chase.set(true);
  P.clear();
  step(4);
  chase(3);
  step(0.3);
  ok(radio() !== '', 'on again: ' + radio());
  P.clear();
  // one line at a time, never longer than three seconds and a breath
  log.length = 0;
  chase(4, 3);
  let texts = 0,
    last = '',
    held = 0,
    longest = 0;
  for (let i = 0; i < 400; i++) {
    step(0.05);
    if (i === 60) P.wire.tell('join', 1, 3);
    if (i === 100) P.wire.tell('heli', 'player');
    const t = radio();
    if (t !== last) ((texts += t ? 1 : 0), (last = t), (held = 0));
    else if (t) longest = Math.max(longest, (held += 0.05));
  }
  ok(texts >= 3 && longest <= 3.01 && document.querySelectorAll('#policeradio').length === 1, `${texts} lines in 20 s, none up longer than ${longest.toFixed(2)} s`);
  P.clear();

  // ---- the look behind by a held touch on the Heat box, and whose siren you hear
  chase(3, 3);
  step(0.3);
  hud();
  const box = document.querySelector('.hud-law'),
    press = (type, how) => box.dispatchEvent(new PointerEvent(type, { pointerType: how, bubbles: true, pointerId: 7 }));
  press('pointerdown', 'touch');
  const on = D.rig.back === true;
  press('pointerup', 'touch');
  ok(box && on && !D.rig.back, 'a finger held on the Heat box looks behind, and lets go');
  press('pointerdown', 'mouse');
  ok(!D.rig.back, 'a mouse does not');
  press('pointerup', 'mouse');
  const heard = [],
    siren = C.E.P.siren;
  C.E.P.siren = q => (heard.push(q.kind), siren(q));
  const [near, , fast] = busy();
  move(near.h, b.s - 12, b.lat, b.speed, 0);
  step(0.3);
  P.sound(true);
  const first = heard.at(-1);
  move(fast.h, b.s - 6, b.lat, b.speed, 0);
  step(0.3);
  P.sound(true);
  ok(first === 0 && heard.at(-1) === 1 && fast.kind === 1, `the nearest car's siren: a patrol car's (${first}), then the Interceptor's own (${heard.at(-1)})`);
  C.E.P.siren = siren;
  P.clear();

  // ---- a "Shake them": the same sights, and nothing of it in the save
  log.length = 0;
  const n0 = st.chase.n,
    shake = EVENTS.find(e => e.type === 'shake');
  C.put(shake.di ?? 0, shake.s ?? 500, -2.1, 0);
  C.start(shake.id);
  for (let i = 0; i < 100 && C.mode !== 'run'; i++) step(0.1);
  cruise(30);
  step(2);
  ok(C.mode === 'run' && log[0]?.[0] === 'start', `${shake.id}: the story begins with the event: ${kinds()}`);
  for (let i = 0; i < 600 && C.mode === 'run'; i++) {
    step(0.1);
    if (i % 10 === 0) for (const x of busy()) if (x.h.on && !x.still) (x.h.leave(), P.dismiss(x)); // nobody keeps up
  }
  ok(log.some(l => l[0] === 'wave') && log.some(l => l[0] === 'away'), `groups are told, and the end: ${[...new Set(log.map(l => l[0]))].join(' ')}`);
  ok(st.chase.n === n0 && $('chasecard').hidden, 'an event is not kept as a chase of yours');
  C.roam();

  // ---- a night patrol: your own side
  log.length = 0;
  const patrol = EVENTS.find(e => e.type === 'patrol');
  C.start(patrol.id);
  for (let i = 0; i < 100 && C.mode !== 'run'; i++) step(0.1);
  step(0.5);
  ok(log[0]?.[0] === 'duty' && /^HQ: /.test(radio()), 'on patrol HQ talks to you: ' + radio());
  C.job.give(C.job.cars[0]);
  step(4);
  ok(log.some(l => l[0] === 'runner' && l[1] === 'stops') && C.chase.scanner.said > 0, 'a runaway stopped is on the air: ' + radio());
  C.roam();
  step(0.5);
  ok(!P.wire.on, 'and it ends with the patrol');
}

// ================================================================ shots
if (PART_ === 'shots') {
  const name = `${innerWidth}x${innerHeight}`;
  // the radio, in a chase at heat 3
  chase(3, 3, 1000, 34);
  step(1.2);
  P.barricade();
  step(0.4);
  hud();
  D.frame(0.016, true);
  await photo(`radio-${name}`);
  out.push('radio: ' + radio());
  P.clear();
  // a unit out: ahead of you at the kerb, half its bar dark, smoking
  chase(3, 2, 1000, 20);
  step(0.5);
  const u = busy()[0];
  move(u.h, b.s + 15, 4.6, 12, 0.5);
  u.h.tdOut = u.h.out = u.h.harm.out = true;
  C.takedown.shots = false;
  let best = 0;
  for (let i = 0; i < 60; i++) {
    step(0.05);
    move(u.h, b.s + 13, 4.4, 0, 0.9);
    if (u.siren > 0.55 && i > 30) break;
  }
  hud();
  D.frame(0.016, true);
  await photo(`out-${name}`);
  out.push(`unit out: siren ${u.siren.toFixed(2)}, lit ${u.lit}`);
  // the report
  for (const x of busy()) P.dismiss(x);
  for (let i = 0; i < 300 && P.state === 'chase'; i++) step(0.1);
  step(0.5);
  hud();
  D.frame(0.016, true);
  await photo(`report-${name}`);
  out.push('report: ' + $('chasecard')?.textContent);
  // and the same on the Pulled over screen
  chase(2, 1, 900, 0);
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 1, hand: 1, nos: 0 });
  for (let i = 0; i < 200 && P.state === 'chase'; i++) {
    step(0.1);
    const x = busy()[0];
    if (x && x.h.on) move(x.h, b.s - 5.2, b.lat, 0, 0);
  }
  await new Promise(r => setTimeout(r, 600));
  await photo(`pulled-${name}`);
}

// ================================================================ sound
// Sound files for somebody to listen to: for f in tools/out/chase-*-wav.png; do mv $f ${f%-wav.png}.wav; done
if (PART_ === 'sound') {
  const { default: Music } = await import('/js/music.js');
  const rate = 32000;
  const render = async (secs, make) => {
    const ac = new OfflineAudioContext(2, rate * secs, rate),
      band = Music.band(ac),
      tick = make(band, ac);
    for (let t = 0; t < secs; t += 1 / 40) tick?.(t + 0.01);
    return ac.startRendering();
  };
  const wav = async (name, buf) => {
    const L = buf.getChannelData(0),
      Rt = buf.getChannelData(1),
      bytes = new Uint8Array(44 + L.length * 4),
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
    let peak = 0,
      sq = 0;
    for (let i = 0; i < L.length; i++) {
      v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
      v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, Rt[i])) * 32767, true);
      peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rt[i]));
      sq += L[i] * L[i] + Rt[i] * Rt[i];
    }
    const url = await new Promise(r => {
      const f = new FileReader();
      f.onload = () => r(f.result);
      f.readAsDataURL(new Blob([bytes], { type: 'audio/wav' }));
    });
    await save(name + '-wav', url);
    const rms = Math.sqrt(sq / L.length / 2);
    out.push(`${name}: ${(L.length / rate).toFixed(1)} s, peak ${peak.toFixed(3)}, loudness ${(20 * Math.log10(rms + 1e-9)).toFixed(1)} dB`);
    return { peak, rms };
  };
  // a car coming up from behind on the left, then alongside: as js/police.js gives it
  const behind = t => ({ on: t < 7.4, vol: Math.min(1, 0.2 + t * 0.16), pan: Math.min(0, -0.5 + t * 0.1), pitch: t < 5 ? 1.035 : 1 });
  const a = await wav('siren-patrol', await render(8, (b, ac) => ((r => t => r.set(behind(t), t))(Music.sirenRig(b))))),
    y = await wav('siren-interceptor', await render(8, (b, ac) => ((r => t => r.set(behind(t), t))(Music.yelpRig(b)))));
  ok(a.peak > 0.02 && y.peak > 0.02 && a.peak < 0.9 && y.peak < 0.9, 'both sirens sound and neither clips');
  ok(Math.abs(20 * Math.log10(y.rms / a.rms)) < 4, `the two are about as loud: ${(20 * Math.log10(y.rms / a.rms)).toFixed(1)} dB apart`);
  // first the patrol car, then the Interceptor passes it: the change you hear in a chase
  await wav(
    'siren-change',
    await render(9, b => {
      const one = Music.sirenRig(b),
        two = Music.yelpRig(b),
        off = { on: false, vol: 0, pan: 0, pitch: 1 };
      return t => (t < 4.5 ? one.set({ on: true, vol: 0.8, pan: -0.2, pitch: 1 }, t) : (one.set(off, t), two.set({ on: t < 8.4, vol: 0.9, pan: 0.25, pitch: 1.02 }, t)));
    }),
  );
  const h = await wav(
    'horn-heavy',
    await render(6, b => {
      Music.hornBlast(b, 0, 1, 0.4);
      Music.hornBlast(b, -0.6, 0.6, 3.2); // further off, to the left
      return null;
    }),
  );
  ok(h.peak > 0.05 && h.peak < 0.9, 'the horn sounds and does not clip');
  // the radio's click: as loud as the game had it, then as it is under each line
  await wav(
    'radio-click',
    await render(3.4, b => {
      Music.sfxPlay(b, Music.TRACKS[3], 'radio', 1);
      let said = false;
      return t => t > 1.8 && !said && ((said = true), Music.sfxPlay(b, Music.TRACKS[3], 'radio', 0.22));
    }),
  );
}
out.push(`${bad} failed`);
return out.join('\n');
