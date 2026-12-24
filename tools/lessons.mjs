// node tools/lessons.mjs OUT W H [1 for a phone, or 0] [look|drive] : look = settings, How to play, the start-up again; drive = every lesson done by driving
import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright'), [, , out, W = 1280, H = 720, phone, part = 'look'] = process.argv, T = Date.now(), log = (...a) => console.log(((Date.now() - T) / 1000).toFixed(1), ...a);
const mob = phone === '1', b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +W, height: +H }, hasTouch: !!mob, isMobile: !!mob });
p.on('pageerror', e => log('PAGE ERROR', e.message, e.stack?.slice(0, 400))); p.on('console', m => m.type() === 'error' && log('error', m.text().slice(0, 200)));
const snap = async n => { await p.screenshot({ path: `${out}-${n}.png` }).catch(() => log('no shot', n)); }, until = e => p.waitForFunction(e, null, { timeout: 40000 }).catch(async () => { log('STUCK', e, await p.evaluate(() => JSON.stringify({ body: document.body.className, mode: __drive.camp().mode, screen: __drive.menu().screen, lesson: document.getElementById('lesson').hidden, stored: localStorage['mayonaka.lessons'], go2: document.getElementById('go2').textContent, fade: !!__drive.S.fade }))); await snap('stuck'); process.exit(1); }), wait = ms => p.waitForTimeout(ms), val = (e, a) => p.evaluate(e, a), click = q => val(q => document.querySelector(q).click(), q);
// an update of the page hands over saved data: the start-up must still show
await p.addInitScript(() => { window.claude = { hot: { data: {}, ready: f => f({ di: 0, s: 500 }), snapshot() {} } }; });
await p.goto(`http://localhost:${process.env.PORT || 8123}/index.html`); await until("document.body.classList.contains('ready')");
log('start-up shows with restore data:', await val("document.body.classList.contains('intro')"));
for (let i = 0; i < 60 && (await val("!__drive.S.camp || document.body.classList.contains('intro')")); i++) { await p.keyboard.press('Space'); await wait(300); }
await until("__drive.menu().screen === 'starter'"); await click('[data-k=take]'); await wait(400);
if (part === 'look') {
await click('[data-k=settings]'); await wait(500); await snap('1settings'); await val("[...document.querySelectorAll('.cm-settings button')].find(b => b.textContent === 'How to play').click()"); await wait(500); await snap('2how'); await click('#howto #again'); await wait(2500);
log('start-up again:', await val("document.body.classList.contains('intro') && !!document.querySelector('.in-hzrds')"));
await b.close(); process.exit(0); }
await click('[data-k=road]'); await until("__drive.camp().mode === 'roam' && !document.getElementById('lesson').hidden"); await wait(500); await snap('3lesson');
const seen = [];
for (let i = 0; i < 60; i++) {
  const t = await val("document.getElementById('lesson').hidden ? '' : document.querySelector('#lesson b').textContent + (document.getElementById('lesson').classList.contains('good') ? ' +' : '')");
  if (t && seen.at(-1) !== t) { seen.push(t); log(t); if (t === 'Slide') await snap('4slide'); if (t === 'Set a destination') await snap('5map'); }
  if (!t && seen.length > 6) break;
  await val(t => { const D = __drive, C = D.camp(), B = C.body, h = D.held; for (const k in h) h[k] = false; const step = n => { for (let i = 0; i < n; i++) C.update(1 / 60); };
    if (t === 'Pull away') { h.gas = true; step(60); } else if (t === 'Change lanes') { B.place(B.s, B.lat + 1.5, 12); } else if (t === 'Stop and reverse') { h.brake = true; step(30); }
    else if (t === 'Slide') { if (!C.slid || B.u < 9) { B.place(B.s, -3.7, 21); C.slid = 1; } B.beta = 0.4; B.psi = 0.4; B.w = -7; h.gas = true; h.hand = true; } else if (t === 'Burn nitro') { h.gas = h.nos = true; } else if (t === 'Try another view') document.querySelectorAll('#cams button')[1].click();
    else if (t === 'Set a destination') D.menu().gps.setTarget({ road: 'roppongi', s: 900, name: 'Test', kind: 'event' }); else if (t === 'Start your first event') { C.start('hello'); } }, t); await wait(350);
}
await wait(1200); await snap('6race'); log('kept', await val('localStorage["mayonaka.lessons"]'), 'steps', seen.filter(x => x.endsWith('+')).length); await b.close();
