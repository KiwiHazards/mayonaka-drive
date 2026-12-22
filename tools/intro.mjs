// node tools/intro.mjs OUT W H [1 for a phone] : the start-up sequence, the title, the save account and the counters, with checks
import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright'), [, , out, W = 1280, H = 720, mob] = process.argv, T = Date.now(), log = (...a) => console.log(((Date.now() - T) / 1000).toFixed(1), ...a);
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +W, height: +H }, hasTouch: !!mob, isMobile: !!mob });
p.on('pageerror', e => log('PAGE ERROR', e.message, e.stack?.slice(0, 400)));
p.on('console', m => m.type() === 'error' && log('error', m.text().slice(0, 200)));
const snap = async n => { await p.screenshot({ path: `${out}-${n}.png`, timeout: 20000 }).catch(e => log('no shot', n)); log(n); }, until = e => p.waitForFunction(e, null, { timeout: 40000 }), wait = ms => p.waitForTimeout(ms), val = e => p.evaluate(e);
const url = `http://localhost:${process.env.PORT || 8123}/index.html`;
// the logos alone, without the city being built behind them (a software renderer would skip past them)
await p.route('**/js/main.js', r => r.abort());
await p.goto(url, { waitUntil: 'domcontentloaded' });
for (const [i, s] of ['hzrds', 'camps', 'notice'].entries()) { await until(`!!document.querySelector('.in-${s}:not(.out)')`); await wait(1900); await snap(i + s); }
await p.unroute('**/js/main.js');
await p.goto(url, { waitUntil: 'domcontentloaded' });
for (let i = 0; i < 60 && !(await val("!!document.querySelector('.in-start')")); i++) { await p.keyboard.press('Space'); await wait(300); }
await until("document.querySelector('.in-press.on')"); await wait(1800); await snap('3start');
await p.keyboard.press('Enter'); await wait(300); await snap('4leaving');
await until("!document.body.classList.contains('intro')"); await wait(1500); await snap('5title');
log('driving after the start key:', await val("document.body.classList.contains('driving')"), 'focus', await val('document.activeElement.id'), 'camera', await val('__drive.rig.id'));
await val("document.getElementById('fpsb').click()"); await val("document.getElementById('acc').click()"); await wait(700); await snap('6account-new');
await val("document.querySelector('#account .row button:last-child') && [...document.querySelectorAll('#account button')].find(b => b.textContent === 'Close').click()");
await val("document.getElementById('go2').click()"); await until("__drive.menu().screen === 'starter'"); await val("document.querySelector('[data-k=take]').click()"); await wait(400); await val("document.querySelector('[data-k=road]').click()");
await until("__drive.camp().mode === 'roam' && !__drive.S.fade"); await val('__drive.camp().save()'); await wait(200); await snap('7driving'); log('icon', await val("document.getElementById('saving').innerText"), 'fps', await val("document.getElementById('fps').innerText"));
await val("document.getElementById('home').click()"); await until("!document.body.classList.contains('driving')"); await val("document.getElementById('acc').click()"); await wait(500);
await val("(() => { const n = document.querySelector('#account input'); n.value = 'Kaze'; n.dispatchEvent(new Event('change')); __drive.camp().career.state.cash = 123456; const B = t => [...document.querySelectorAll('#account button')].find(b => b.textContent.startsWith(t)); B('Copy').click(); window.code = document.querySelector('#account textarea').value; __drive.camp().career.state.cash = 5; const x = document.querySelector('#account textarea'); x.value = window.code; B('Load').click(); B('Replace').click(); })()");
log('code brings back', await val('__drive.camp().career.state.cash'), 'stored', await val("JSON.parse(localStorage['mayonaka.campaign']).name"), await val("document.getElementById('note').textContent")); await wait(300); await snap('8account'); await b.close();
