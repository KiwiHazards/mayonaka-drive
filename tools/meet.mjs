// node tools/meet.mjs OUT [W H touch|keys|pad|visits] [meet-roof]: a car meet (Shiokaze Parking unless the roof is named) in the real page, walked through with real keys, touch or a
// made-up gamepad, with screenshots (menus included). "visits" goes in and out 20 times twice and counts what is left. Start at the marker, step round, look closer, show, challenge, leave.
// The loop runs at about 1 fps here, so it waits for state and never for time. Exits with 1 if a step fails.
import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright');
const [, , out = 'tools/out/meet', W = 1280, H = 720, how = 'keys', id = 'meet-bay'] = process.argv;
// where its marker is, the lane one stops in there, and how far along "back at the marker" may be
const roof = id === 'meet-roof',
  AT = roof ? { di: 5, s: 874, lat: -2.1, road: 'garage' } : { di: 2, s: 2030, lat: -5.4 };
const T0 = Date.now(),
  log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1), ...a);
let bad = 0;
const ok = (v, what) => {
  log(v ? 'ok  ' : 'FAIL', what);
  if (!v) bad++;
};
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  p = await b.newPage({ viewport: { width: +W, height: +H }, hasTouch: how === 'touch', isMobile: how === 'touch' });
p.on('pageerror', e => ok(false, 'page error ' + e.message + e.stack?.slice(0, 500)));
p.on('console', m => m.type() === 'error' && log('error', m.text().slice(0, 300)));
await p.addInitScript(() => {
  localStorage['mayonaka.campaign'] ||= JSON.stringify({
    cash: 9e6,
    fans: 3000,
    at: 9,
    cars: { tsubame: { parts: { engine: 2, tyres: 1 }, look: { paint: 1, wheels: 2, wing: 1, glow: 1 } } },
    current: 'tsubame',
    done: { hello: { medal: 'gold', best: 60 }, boss1: { medal: 'gold', best: 60 } },
    rec: { riku: [1, 0], nao: [0, 2] },
  });
  // a gamepad to press: window.__pad.tap(button)
  const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    pad = { connected: false, mapping: 'standard', axes: [0, 0, 0, 0], buttons };
  navigator.getGamepads = () => [pad];
  window.__pad = {
    on: () => (pad.connected = true),
    set: (i, v) => Object.assign(buttons[i], { pressed: v, value: +v }),
  };
});
await p.goto(`http://localhost:${process.env.PORT || 8123}/index.html`);
await p.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 90000 });
const until = (e, what) =>
    p
      .waitForFunction(e, null, { timeout: 60000, polling: 100 })
      .then(() => true)
      .catch(() => (ok(false, 'timed out: ' + (what || e)), false)),
  shot = async n => {
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `${out}-${n}.png`, timeout: 60000 });
    log('shot', n);
  },
  st = () =>
    p.evaluate(() => {
      const c = __drive.camp(),
        m = c.meet;
      return {
        mode: c.mode,
        on: m.on,
        i: m.i,
        n: m.list.length + 1,
        screen: __drive.menu().screen,
        focus: document.activeElement?.dataset?.k,
        fans: c.career.state.fans,
        di: __drive.S.di,
        s: Math.round(__drive.S.s),
        calls: window.__challenged,
      };
    });
/** In and out n times by the real keys and fades, drawing only when counting. The same crowds twice: the second
 *  time round nothing may be any more than the first */
async function visits(n) {
  await p.evaluate(() => {
    const pipe = __drive.pipe,
      draw = pipe.render.bind(pipe);
    pipe.render = (...a) => window.__draw > 0 && (window.__draw--, draw(...a));
  });
  const count = () =>
      p.evaluate(async () => {
        window.__draw = 3;
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
        let objects = 0,
          shown = 0;
        __drive.scene.traverse(o => objects++);
        __drive.scene.traverseVisible(o => shown++);
        const m = __drive.pipe.r.info.memory;
        return { objects, shown, geometries: m.geometries, textures: m.textures };
      }),
    round = async () => {
      let lost = 0;
      for (let k = 0; k < n; k++) {
        await p.evaluate(k => (__drive.camp().meet.seed = k * 31 + 1), k);
        await p.keyboard.press('Enter');
        await until(() => __drive.menu().screen === 'meet' && !__drive.S.fade, 'in ' + k);
        await p.evaluate(() => (window.__draw = 3));
        await p.keyboard.press('ArrowRight');
        await p.waitForTimeout(100);
        await p.keyboard.press('Escape');
        await until(() => __drive.camp().mode === 'roam' && !__drive.S.fade, 'out ' + k);
        const at = await p.evaluate(at => {
          const c = __drive.camp();
          return !c.meet.on && !__drive.menu().isOpen && __drive.S.di === at.di && Math.abs(c.body.s - at.s) < 14 && c.near?.kind === 'meet';
        }, AT);
        if (!at) await p.evaluate(at => __drive.camp().put(at.di, at.s, at.lat, 0, at.road), AT);
        if (!at) lost++;
      }
      // the place left and back on the road, the same way every time before counting
      await p.evaluate(at => {
        __drive.camp().clearRivals();
        __drive.camp().put(at.di, at.s, at.lat, 0, at.road);
      }, AT);
      await p.waitForTimeout(500);
      return lost;
    };
  let lost = await round();
  const a = await count();
  lost += await round();
  const z = await count();
  ok(!lost, `${2 * n} visits, on the road after every one`);
  log('     after the first ' + n, JSON.stringify(a));
  log('     after ' + n + ' more  ', JSON.stringify(z));
  ok(
    // the crowd is random, so a wheel or wing may be drawn for the first time late: that is a few shapes once. A leak is one or more a visit
    z.objects <= a.objects && z.geometries - a.geometries < n / 2 && z.textures <= a.textures,
    'nothing left behind: objects, geometries, textures',
  );
}
const key = async k => {
    await p.keyboard.press(k);
    await p.waitForTimeout(150);
  },
  // held until the game has had two frames to see it
  frames = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 0))))),
  press = async i => {
    await p.evaluate(i => __pad.set(i, true), i);
    await frames();
    await p.evaluate(i => __pad.set(i, false), i);
    await frames();
  },
  // a finger on the middle of it, if nothing lies over it (page.tap waits for steady frames, which never come at 1 fps)
  touch = async sel => {
    const at = await p.evaluate(sel => {
      const e = document.querySelector(sel);
      if (!e) return null;
      e.scrollIntoView({ block: 'nearest' });
      const r = e.getBoundingClientRect(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2;
      return e.contains(document.elementFromPoint(x, y)) && r.width >= 40 && r.height >= 40 ? [x, y] : null;
    }, sel);
    if (!at) return ok(false, 'cannot touch ' + sel);
    await p.touchscreen.tap(...at);
    await p.waitForTimeout(300);
  };
/** Move the focus to the button with data-k = k and press it, or touch it */
async function use(k) {
  const sel = `.cm-screen [data-k="${k}"]`;
  if (how === 'touch') return touch(sel);
  for (let i = 0; i < 9 && (await st()).focus !== k; i++) how === 'pad' ? await press(13) : await key('ArrowDown');
  ok((await st()).focus === k, 'focus reaches ' + k);
  how === 'pad' ? await press(0) : await key('Enter');
}
const step = async d => {
  if (how === 'touch') await touch(`.cm-screen [data-k="${d > 0 ? 'next' : 'prev'}"]`);
  else if (how === 'pad') await press(d > 0 ? 15 : 14);
  else await key(d > 0 ? 'ArrowRight' : 'ArrowLeft');
};

// the start-up screens go by at a touch
for (let i = 0; i < 40 && (await p.evaluate(() => document.body.classList.contains('intro'))); i++) {
  if (how === 'touch') await p.touchscreen.tap(W / 2, H / 2);
  else await p.keyboard.press('Space');
  await p.waitForTimeout(700);
}
await until(() => __drive.camp().mode === 'roam' && !__drive.S.fade, 'campaign');
// no meet while a lesson is on: end them first
await p.waitForTimeout(2500);
await p.evaluate(() => [...document.querySelectorAll('button')].find(x => x.textContent === 'End lessons')?.click());
await p.evaluate(at => {
  __drive.camp().meet.seed = 11;
  __drive.camp().put(at.di, at.s, at.lat, 0, at.road);
  window.__challenged = [];
  // note how the battle is asked for, and let it begin
  const B = __drive.camp().battle,
    real = B.challenge;
  B.challenge = function (id, stake) {
    const c = __drive.camp(),
      at = { id, mode: c.mode, di: __drive.S.di, lat: c.body.lat, s: __drive.S.s, meet: c.meet.on };
    at.began = real.call(this, id, stake);
    window.__challenged.push(at);
    return at.began;
  };
}, AT);
if (how === 'visits') {
  await visits(20);
  await b.close();
  log(bad ? `${bad} failed` : 'all passed', how);
  process.exit(bad ? 1 : 0);
}
if (how === 'pad') await p.evaluate(() => __pad.on());
await until(() => __drive.camp().near?.kind === 'meet', 'stopped at the marker');
await shot('marker');
const enter = async () => {
  if (how === 'touch') await touch('.hud-prompt');
  else if (how === 'pad') await press(9);
  else await key('Enter');
  await until(() => __drive.menu().screen === 'meet' && !__drive.S.fade && __drive.camp().meet.on, 'in the meet');
};
await enter();
let s = await st();
ok(s.mode === 'show' && s.on && s.i === 0 && s.n >= 6 && s.n <= 8, `in: ${s.n - 1} other cars`);
await p.waitForTimeout(6000);
await shot('place');
await step(1);
s = await st();
ok(s.i === 1, 'first stop is your own car');
await p.waitForTimeout(5000);
await shot('mine');
const fans = s.fans;
await use('show');
await p.waitForTimeout(400);
s = await st();
ok(s.fans > fans, `showed: +${s.fans - fans} fans`);
await use('show').catch(() => {});
ok((await st()).fans === s.fans, 'only once a night');
await shot('shown');
// to the first car with a driver who will race
for (let i = 0; i < 8; i++) {
  await step(1);
  if (await p.evaluate(() => (m => !!m.now?.id && m.pool.has(m.now.id))(__drive.camp().meet))) break;
}
const who = await p.evaluate(() => [__drive.camp().meet.i, __drive.camp().meet.now.id]);
await p.waitForTimeout(5000);
await shot('talk');
await use('look');
await until(() => __drive.menu().screen === 'meetlook', 'look closer');
const d0 = await p.evaluate(() => __drive.rig.drag.x);
if (how === 'touch') {
  // a finger drawn across the picture
  const cdp = await p.context().newCDPSession(p),
    send = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y: H * 0.3 }] });
  // a phone on its side has the card at the right: the finger starts left of it
  const from = +W > +H ? 0.55 : 0.7;
  log('     under the finger:', await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id, [W * from, H * 0.3]));
  await send('touchStart', W * from);
  for (let i = 1; i <= 5; i++) await send('touchMove', W * (from - i * 0.1));
  await send('touchEnd');
  await p.waitForTimeout(500);
} else await step(1);
log('     turned', d0.toFixed(2), 'to', (await p.evaluate(() => __drive.rig.drag.x)).toFixed(2));
// a finger's drag is far more than the slow turn it makes by itself
ok(Math.abs((await p.evaluate(() => __drive.rig.drag.x)) - d0) > (how === 'touch' ? 0.8 : 0.15), 'turns round the car');
await p.waitForTimeout(4000);
await shot('close');
if (how === 'keys') await key('Escape');
else if (how === 'pad') await press(1);
else await touch('.cm-screen [data-k="back"]');
await until(() => __drive.menu().screen === 'meet', 'back from the close look');
s = await st();
ok(s.i === who[0], 'same car as before');
if (how !== 'touch') ok(s.focus === 'look', 'focus back on Look closer');
await use('offer-challenge');
await until(() => window.__challenged.length, 'challenge called');
const c = (await st()).calls[0];
ok(
  c && c.id === who[1] && c.mode === 'roam' && c.di === 2 && c.lat < 0 && !c.meet && c.began,
  `challenge(${c?.id}) on the road: ${c?.mode}, di ${c?.di}, s ${Math.round(c?.s)}, lat ${c?.lat.toFixed(1)}, began ${c?.began}`,
);
await until(() => !__drive.S.fade && !__drive.menu().isOpen);
await shot('battle');
ok(await p.evaluate(() => __drive.camp().battle.on && __drive.camp().rivals.length === 1), 'the battle is being lined up');
// no meet in the middle of a battle
if (how === 'keys') await key('Enter');
else if (how === 'pad') await press(9);
await p.waitForTimeout(2000);
ok(!(await st()).on, 'no way in while the battle is on');
await p.evaluate(at => {
  __drive.camp().clearRivals();
  __drive.camp().put(at.di, at.s, at.lat, 0, at.road);
}, AT);
await until(() => __drive.camp().near?.kind === 'meet', 'at the marker again');
// and out again by the other door
await p.waitForTimeout(1500);
await enter();
if (how === 'keys') await key('Escape');
else if (how === 'pad') await press(1);
else await touch('.cm-screen [data-k="back"]');
await until(() => __drive.camp().mode === 'roam' && !__drive.S.fade, 'left');
s = await st();
ok(!s.on && !s.screen && s.di === AT.di && Math.abs(s.s - AT.s) < 14, `left: back on the road at s ${s.s}`);
await shot('left');
if (roof) {
  // and the roof's own offer: a drift for two with whoever will have you
  await until(() => __drive.camp().near?.kind === 'meet', 'at the marker after leaving');
  await enter();
  for (let i = 0; i < 8 && !(await p.evaluate(() => __drive.camp().meet.now?.id === 'nao')); i++) await step(1);
  ok(await p.evaluate(() => __drive.camp().meet.now?.id === 'nao'), 'Nao is up here');
  await shot('nao');
  await use('offer-tandem');
  await until(() => __drive.camp().duo && !__drive.S.fade && !__drive.menu().isOpen, 'the tandem starts');
  const t = await p.evaluate(() => {
    const c = __drive.camp();
    return { ev: c.ev?.id, di: __drive.S.di, on: c.meet.on, group: c.meet.group.visible, low: c.E.worlds()[3].low.visible };
  });
  ok(t.ev === 'tandem2' && t.di === 5 && !t.on && !t.group && t.low, `tandem: ${t.ev}, meet gone, streets back`);
  await shot('tandem');
}
await b.close();
log(bad ? `${bad} failed` : 'all passed', how);
process.exit(bad ? 1 : 0);
