// Menu styles: what opens each one, what a save keeps, choosing one, and starting over. PORT=8123 node tools/styles.mjs (the first half needs no browser)
import { createRequire } from 'module';
const { Career, STYLES, EVENTS } = await import('../js/career.js');
let bad = 0;
const ok = (name, yes, got = '') => {
  if (!yes) bad++;
  console.log((yes ? 'ok   ' : 'WRONG ') + name, yes ? '' : got);
};
const with_ = (ids, more) => new Career({ cash: 1, cars: { tsubame: {} }, done: Object.fromEntries(ids.map(i => [i, { medal: 'gold', best: 70 }])), ...more });
const bosses = EVENTS.filter(e => e.boss).map(e => e.id),
  open = c => c.styles().map(x => x.id).join();
ok('a new save has only the classic look', open(new Career()) === 'classic', open(new Career()));
ok('one event opens Neo-Tokyo', open(with_(['hello'])) === 'classic,neo', open(with_(['hello'])));
[1, 2, 3].forEach(n => {
  const c = with_(['hello', ...bosses.slice(0, n)]);
  ok(`${n} bosses: chapter ${c.chapter()}, ${n + 2} styles`, c.styles().length === n + 2, open(c));
});
{
  const c = with_([]);
  ok('a locked style is refused, with a reason', !c.setStyle('mix').ok && !c.state.style && /chapter 4/.test(c.setStyle('mix').why || JSON.stringify(c.setStyle('mix'))));
  const r = c.finish('hello', { place: 1, won: true, time: 60 });
  ok('the first event says so', r.unlocked.some(u => u.kind === 'style' && u.id === 'neo'), JSON.stringify(r.unlocked));
  ok('and only once', !c.finish('hello', { place: 1, won: true, time: 60 }).unlocked.some(u => u.kind === 'style'));
  ok('choosing it works and is saved', c.setStyle('neo').ok && new Career(JSON.stringify(c)).state.style === 'neo');
}
ok('a save that asks for a locked style gets the classic', !with_([], { style: 'mix' }).state.style);
ok('nonsense in a save is dropped', !with_(bosses, { style: { a: 1 } }).state.style && !with_(bosses, { style: '__proto__' }).state.style);

const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  p = await b.newPage({ viewport: { width: 960, height: 600 } });
p.on('pageerror', e => ok('no page errors', false, e.message));
await p.goto(`http://localhost:${process.env.PORT || 8123}/index.html?dev`);
await p.waitForFunction('window.__drive&&window.__drive.ready', null, { timeout: 60000 });
console.log(
  (
    await p.evaluate(async () => {
      const out = [],
        ok = (n, y, g = '') => out.push((y ? 'ok   ' : 'WRONG ') + n + (y ? '' : ' ' + g)),
        D = __drive,
        C = D.camp(),
        c = C.career,
        m = D.menu(),
        root = document.querySelector('.cm'),
        click = k => document.querySelector(`[data-k="${k}"]`).click();
      c.pickStarter('tsubame');
      D.S.camp = true;
      C.enterMode();
      m.open('hub');
      ok('no mark while there is nothing to choose', !document.querySelector('[data-k="styles"]').classList.contains('cm-new'));
      ok('no style sheet is loaded for the classic look', !document.querySelector('[id^="skin-"]') && !document.querySelector('.cm-decor'));
      c.finish('hello', { place: 1, won: true, time: 60 });
      m.refresh();
      ok('marked once one is open', document.querySelector('[data-k="styles"]').classList.contains('cm-new'));
      click('styles');
      click('style-holo');
      ok('a locked one does nothing', root.dataset.style === 'classic' && !c.state.style);
      click('style-neo');
      ok('a press puts it on', root.dataset.style === 'neo' && c.state.style === 'neo');
      ok('focus stays on it', document.activeElement?.dataset.k === 'style-neo', document.activeElement?.dataset.k);
      for (const s of ['boss1', 'boss2', 'boss3']) c.state.done[s] = { medal: 'gold', best: 70 };
      for (const id of ['holo', 'city', 'mix', 'classic', 'neo', 'mix']) {
        m.refresh();
        click('style-' + id);
        const n = document.querySelectorAll('.cm-decor').length;
        ok(id + ' on', root.dataset.style === id && n === (['classic', 'city'].includes(id) ? 0 : 1), root.dataset.style + ' ' + n);
      }
      // the backdrop stays while the same screen is drawn again
      m.open('garage');
      const was = document.querySelector('.cm-decor');
      m.refresh();
      ok('the backdrop is kept when a screen is drawn again', was && was === document.querySelector('.cm-decor'));
      m.close();
      ok('nothing is left when the menu closes', !document.querySelector('.cm-decor'));
      // every car, found ones too, has its pictures
      const { modelOf } = await import('./js/finds.js'),
        { CAR_STATS } = await import('./js/career.js');
      for (const id of Object.getOwnPropertyNames(CAR_STATS))
        for (const f of ['holo-' + modelOf(id), `neo-${modelOf(id)}-a`, `neo-${modelOf(id)}-b`]) {
          const r = await fetch(`art/ui/${f}.webp`, { method: 'HEAD' });
          if (!r.ok) ok('art for ' + id, false, f);
        }
      c.replace();
      m.open('starter');
      ok('starting over goes back to classic', root.dataset.style === 'classic');
      if (out.some(x => x.startsWith('WRONG'))) window.__bad = 1;
      return out;
    })
  ).join('\n'),
);
if (await p.evaluate(() => window.__bad)) bad++;
await b.close();
console.log(bad ? 'NOT all ok' : 'all ok');
process.exit(bad ? 1 : 0);
