// PORT=8123 node tools/dealer.mjs [W H] [OUT] : the dealer's groups (js/dealer.js) in the real page by real keys, a made-up gamepad and,
// below 900 px wide, real touches: from the open car up to the row of groups, across, into another group and down to its cars,
// and back; nothing lies over a group's button; the open group is in view. A still of each group in OUT-*.png. Exits with 1.
import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright');
// the cars of a group, in the order of their numbers (the seven, then the new cars after them)
const { inGroup } = await import('../js/carlist.js');
const [, , W = 1280, H = 720, out = 'tools/out/dealer'] = process.argv,
  port = process.env.PORT || 8123,
  phone = +W < 900;
let bad = 0;
const say = (ok, text) => {
  if (!ok) bad++;
  console.log(ok ? '  ok  ' : '  FAIL', text);
};
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  p = await b.newPage({ viewport: { width: +W, height: +H }, hasTouch: phone, isMobile: phone });
p.on('pageerror', e => bad++ || console.log('PAGE ERROR', e.message));
await p.addInitScript(() => {
  const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons };
  navigator.getGamepads = () => [pad];
  window.__pad = (i, v) => Object.assign(buttons[i], { pressed: v, value: +v });
});
await p.goto(`http://localhost:${port}/index.html?dev`);
await p.waitForFunction('window.__drive?.ready', null, { timeout: 60000 });
await p.evaluate(() => {
  const d = __drive,
    C = d.camp();
  d.shot({ d: 0, s: 448 });
  C.career.replace({ cash: 4e7, cars: { tsubame: {} }, current: 'tsubame' });
  C.enterMode();
  d.S.run = true;
  document.getElementById('title')?.remove();
  C.roam();
  d.menu().open('dealer');
});
const st = () =>
  p.evaluate(() => ({
    focus: document.activeElement?.dataset.k,
    open: document.querySelector('.cm-group[aria-pressed="true"]')?.dataset.k,
    car: document.querySelector('.cm-acc.open > .cm-row')?.dataset.k,
    rows: [...document.querySelectorAll('.cm-row')].map(e => e.dataset.k.slice(4)).join(' '),
    groups: [...document.querySelectorAll('.cm-group')].map(e => e.dataset.k.slice(6)).join(' '),
  }));
const frames = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 0)))));
/** The focused button can be seen: inside the list, and not under the row of groups */
const seen = () =>
  p.evaluate(() => {
    const e = document.activeElement,
      body = document.querySelector('.cm-body'),
      nav = document.querySelector('.cm-groups');
    if (!e || !body.contains(e)) return true;
    const r = e.getBoundingClientRect(),
      b = body.getBoundingClientRect(),
      n = nav.getBoundingClientRect();
    return r.top >= b.top - 1 && r.bottom <= b.bottom + 1 && (nav.contains(e) || r.top >= n.bottom - 1 || r.bottom <= n.top + 1);
  });
let hidden = 0;
const key = async k => {
  await p.keyboard.press(k);
  await p.waitForTimeout(120);
  if (!(await seen())) hidden++;
};
const press = async i => {
  await p.evaluate(i => __pad(i, true), i);
  await frames();
  await p.evaluate(i => __pad(i, false), i);
  await frames();
  if (!(await seen())) hidden++;
};
const snap = async n => {
  await p.evaluate(() => __drive.frame(0.3, true));
  await p.screenshot({ path: `${out}-${W}-${n}.png` });
};
const s0 = await st();
say(s0.groups === 'new used import armour' && s0.open === 'group-new', `the groups that hold a car: ${s0.groups}; open: ${s0.open}`);
say(s0.rows === inGroup('new').join(' ') && s0.car === 'row-momo' && s0.focus === 'row-momo', `its cars: ${s0.rows}; looking at ${s0.car}, focus on ${s0.focus}`);

// ---------- by keys, then by gamepad: up to the groups, across, in, down to its cars, and back ----------
for (const [how, up, down, left, right, go] of [
  ['keys', () => key('ArrowUp'), () => key('ArrowDown'), () => key('ArrowLeft'), () => key('ArrowRight'), () => key('Enter')],
  ['gamepad', () => press(12), () => press(13), () => press(14), () => press(15), () => press(0)],
]) {
  let s = await st();
  for (let i = 0; i < 9 && !s.focus?.startsWith('group-'); i++) (await up(), (s = await st()));
  say(s.focus === 'group-new', `${how}: up from the cars reaches the groups (${s.focus})`);
  await right();
  s = await st();
  say(s.focus === 'group-used' && s.open === 'group-new', `${how}: across to ${s.focus}, nothing opens by itself`);
  await go();
  s = await st();
  say(s.open === 'group-used' && s.rows === 'hakobi shirakaba shinkiro' && s.focus === 'group-used', `${how}: it opens: ${s.rows}; focus stays on ${s.focus}`);
  await down();
  s = await st();
  say(s.focus === 'row-hakobi' && s.car === 'row-hakobi', `${how}: down to its first car (${s.focus})`);
  await down();
  await down();
  s = await st();
  say(s.car !== 'row-hakobi' && s.rows === 'hakobi shirakaba shinkiro', `${how}: and on down its cars (${s.focus}, looking at ${s.car})`);
  if (how === 'keys') await snap('used');
  for (let i = 0; i < 9 && !s.focus?.startsWith('group-'); i++) (await up(), (s = await st()));
  if (s.focus !== 'group-new') await left();
  s = await st();
  say(s.focus === 'group-new', `${how}: back up and across to ${s.focus}`);
  await go();
  await down();
  s = await st();
  say(s.open === 'group-new' && s.focus?.startsWith('row-') && s.rows.startsWith('momo'), `${how}: the new cars again (${s.focus})`);
}
await snap('new');
say(!hidden, `after every key and button the focus was in view, never under the groups (${hidden} times not)`);

// ---------- a finger, or the mouse ----------
const at = k =>
  p.evaluate(k => {
    const e = document.querySelector(`[data-k="${k}"]`);
    if (k.startsWith('row-')) e.scrollIntoView({ block: 'center' }); // as a finger would bring it up first
    const nav = e.closest('.cm-groups') || e.closest('.cm-body'),
      r = e.getBoundingClientRect(),
      n = nav.getBoundingClientRect(),
      x = Math.min(Math.max(r.left + r.width / 2, n.left + 4), n.right - 4),
      y = r.top + r.height / 2,
      top = document.elementFromPoint(x, y);
    return { x, y, clear: top === e || e.contains(top), seen: r.right > n.left + 20 && r.left < n.right - 20, w: Math.round(r.width), h: Math.round(r.height) };
  }, k);
const tap = async k => {
  const a = await at(k);
  if (phone) await p.touchscreen.tap(a.x, a.y);
  else await p.mouse.click(a.x, a.y);
  await p.waitForTimeout(250);
  return a;
};
const how = phone ? 'touch' : 'mouse';
let a = await tap('group-used'),
  s = await st();
say(a.clear && a.h >= 44 && s.open === 'group-used' && s.rows === 'hakobi shirakaba shinkiro', `${how}: the group's button is ${a.w} x ${a.h} with nothing over it, and opens ${s.rows}`);
a = await tap('row-shirakaba');
s = await st();
say(a.clear && s.car === 'row-shirakaba', `${how}: a car in it opens (${s.car})`);
a = await at('group-used');
say(a.seen, `${how}: the open group is in view in its row`);
a = await tap('group-new');
s = await st();
say(a.clear && s.open === 'group-new', `${how}: and back to the new cars`);
const fit = await p.evaluate(() => {
  const n = document.querySelector('.cm-groups'),
    body = document.querySelector('.cm-body');
  return { row: n.clientWidth, holds: n.scrollWidth, list: body.clientHeight, all: body.scrollHeight, sticky: Math.round(n.getBoundingClientRect().top - body.getBoundingClientRect().top) };
});
console.log(`  the row of groups is ${fit.row} px wide and holds ${fit.holds}; the list is ${fit.list} px high and holds ${fit.all}`);
// the groups stay at the top while the cars scroll under them
await p.evaluate(() => (document.querySelector('.cm-body').scrollTop = 9999));
await p.waitForTimeout(100);
const stuck = await p.evaluate(() => {
  const n = document.querySelector('.cm-groups').getBoundingClientRect(),
    body = document.querySelector('.cm-body').getBoundingClientRect();
  return { off: Math.round(n.top - body.top), scrolled: document.querySelector('.cm-body').scrollTop };
});
// (a phone on its side is too low for that: there they scroll away with the list)
if (+H > 500) say(Math.abs(stuck.off) <= 10, `with the list scrolled ${stuck.scrolled} px the groups are still at its top (${stuck.off} px)`);
else say(stuck.scrolled === 0 || stuck.off < 0, `on a low screen the groups scroll away with the list (${stuck.off} px after ${stuck.scrolled})`);
console.log(bad ? `${bad} failed` : 'dealer: all right');
await b.close();
process.exit(bad ? 1 : 0);
