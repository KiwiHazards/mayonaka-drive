// Choose your own keys (js/keys.js). Exits with 1.
//   node tools/keymap.mjs                Node: 1,000 broken settings give the standard keys; random changes never leave a key with two jobs
//   node tools/keymap.mjs browser [OUT] [screen|drive|kept]  in the game (PORT): the screen by keyboard, every action on a changed key, no old name left in any
//                                        shown text, a reload, broken settings. OUT: a folder for stills at three sizes
import { createRequire } from 'module';
import fs from 'fs';

let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  console.log((x ? 'ok   ' : 'FAIL ') + what);
};
const store = {};
globalThis.localStorage = new Proxy(store, { get: (o, k) => (k === 'removeItem' ? n => delete o[n] : o[k]) });
const K = await import('../js/keys.js');
const std = JSON.stringify(K.standard());
let seed = +(process.env.SEED || 7);
const rnd = n => (seed = (seed * 48271) % 2147483647) % n;
const pick = a => a[rnd(a.length)];

function node() {
  ok(K.sound(K.standard()), 'the standard keys never do two things in one place');
  const ids = K.ACTIONS.map(x => x.id),
    junk = [null, 0, 1, -1, '', 'x', 'KeyW', 'Escape', 'Tab', 'Digit1', 'ControlLeft', 'F5', true, [], {}, [null], NaN, '__proto__'];
  const broken = () => {
    const id = pick(ids),
      x = K.ACTIONS.find(y => y.id === id),
      n = x.keys.length;
    switch (rnd(7)) {
      case 0: // not JSON at all
        return pick(['{', '[1,', 'nonsense', '{"gas":["KeyI"', '', 'undefined']);
      case 1: // not a map
        return JSON.stringify(pick([null, 5, 'gas', [], [['gas', 'KeyI']], true]));
      case 2: // the wrong kind of value
        return JSON.stringify({ [id]: pick(junk.filter(v => !Array.isArray(v))) });
      case 3: // too few or too many keys
        return JSON.stringify({ [id]: Array(pick([0, n + 1, n + 5])).fill('Slash') });
      case 4: // a key nobody may have
        return JSON.stringify({ [id]: Array.from({ length: n }, () => pick(['Escape', 'Tab', 'Digit4', 'AltLeft', 'F12', 7, null, ''])) });
      case 5: { // a key with two jobs, both of them chosen
        const others = K.ACTIONS.filter(y => y !== x && (x.scope === 'both' || y.scope === 'both' || x.scope === y.scope));
        const y = pick(others.filter(o => o.id !== 'go'));
        return JSON.stringify({ [id]: x.keys.map((c, i) => (i ? c : y.keys[0])), [y.id]: y.keys });
      }
      default: { // one good change and one broken one: all standard
        return JSON.stringify({ horn: ['Slash'], [id === 'horn' ? 'gas' : id]: ['Escape'] });
      }
    }
  };
  let wrong = 0,
    threw = 0;
  for (let i = 0; i < 1000; i++) {
    const s = broken();
    try {
      store['mayonaka.keys'] = s;
      K.load();
      const now = JSON.stringify(Object.fromEntries(K.ACTIONS.map(x => [x.id, K.keysOf(x.id)])));
      if (now !== std) ((wrong += 1), wrong < 4 && console.log('     not standard from', s));
    } catch (e) {
      threw++;
    }
  }
  ok(!wrong && !threw, `1,000 broken settings: ${wrong} not standard, ${threw} threw`);
  // a new action on a key the player already uses (a later build): theirs stay, the new one goes to a free key
  let taken = 0;
  for (let i = 0; i < 1000; i++) {
    K.reset();
    for (let j = 0; j < 1 + rnd(6); j++) K.assign(pick(ids), 0, pick(['KeyE', 'KeyU', 'Slash', 'Quote', 'KeyI', 'KeyK', 'Home', 'KeyL']));
    const kept = JSON.parse(store['mayonaka.keys'] || '{}'),
      gone = pick(Object.keys(kept)); // as if that action had not been there when they chose
    if (!gone) continue;
    delete kept[gone];
    store['mayonaka.keys'] = JSON.stringify(kept);
    K.load();
    const now = Object.fromEntries(K.ACTIONS.map(x => [x.id, K.keysOf(x.id)]));
    if (!K.sound(now) || Object.keys(kept).some(k => String(now[k]) !== String(kept[k]))) taken++;
  }
  K.reset();
  ok(!taken, `a new action never takes a chosen key: ${taken} of 1,000 lost one`);
  delete store['mayonaka.keys'];
  K.load();

  const codes = [...new Set(K.ACTIONS.flatMap(x => x.keys)), 'Slash', 'Semicolon', 'Numpad5', 'NumpadAdd', 'Home', 'Escape', 'Tab', 'Digit3'];
  let done = 0,
    refused = 0,
    unsound = 0,
    lost = 0;
  const all = () => Object.fromEntries(K.ACTIONS.map(x => [x.id, K.keysOf(x.id)]));
  for (let i = 0; i < 20000; i++) {
    if (!rnd(500)) K.reset();
    const x = pick(K.ACTIONS),
      slot = rnd(x.keys.length),
      code = pick(codes),
      r = K.assign(x.id, slot, code);
    r.ok ? done++ : refused++;
    if (!K.sound(all())) unsound++;
    if (r.ok && K.keysOf(x.id)[slot] !== code) lost++;
    if (!(i % 97)) {
      const was = JSON.stringify(all());
      K.load();
      if (JSON.stringify(all()) !== was) lost++;
    }
  }
  ok(!unsound && !lost, `20,000 changes (${done} made, ${refused} refused): ${unsound} left a key with two jobs, ${lost} lost`);
  K.reset();
  ok(!('mayonaka.keys' in store), 'back to standard stores nothing');
  const s = K.assign('brake', 1, 'KeyI').say;
  ok(s === 'Brake and reverse is now on Down or I. Radio is now on S.', 'a swap is said plainly: ' + s);
  K.reset();
  K.assign('gas', 0, 'KeyR');
  ok(K.keysOf('recover')[0] === 'ArrowUp' && K.keysOf('rain')[0] === 'ArrowUp', 'both users of R take the old key');
  K.reset();
  ok(!K.assign('manual', 0, 'Enter').ok && !K.assign('gas', 0, 'Escape').ok, 'Enter and Escape are kept');
  ok(K.assign('go', 0, 'KeyJ').ok === false || K.sound(all()), 'Enter is never handed to another action');
  K.reset();
  const C = (code, key) => K.codeOf({ code, key });
  ok(
    C('', 'g') === 'KeyG' && C('', ' ') === 'Space' && C('ShiftRight', 'Shift') === 'Shift' && C('NumpadEnter', 'Enter') === 'Enter' && C('Numpad8', 'ArrowUp') === 'ArrowUp' && C('KeyZ', 'w') === 'KeyZ',
    'keys are read by place, made-up events by name',
  );
}

async function browser(out, part = 'all') {
  const on = x => part === 'all' || part === x;
  const pw = createRequire(import.meta.url)('playwright'),
    port = process.env.PORT || 8123,
    slow = +(process.env.SLOW || 1);
  if (out) fs.mkdirSync(out, { recursive: true });
  const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  // every key somewhere else, and a made-up layout that prints K1, K2 ... on them, so that any other name in a text is an old one
  const pool = [
    ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(c => 'Key' + c),
    ...['Semicolon', 'Quote', 'BracketLeft', 'BracketRight', 'Backslash', 'Slash', 'Minus', 'Equal', 'Backquote', 'Comma', 'Period', 'IntlBackslash', 'IntlRo', 'IntlYen', 'Insert', 'Delete'],
  ];
  const moved = {};
  let n = 0;
  for (const x of K.ACTIONS) moved[x.id] = x.keys.map(() => pool[n++]);
  if (!K.sound(moved)) throw Error('the test map is wrong');
  const layout = Object.fromEntries(pool.map((c, i) => [c, 'k' + (i + 1)]));
  const word = id => 'K' + (pool.indexOf(moved[id][0]) + 1);
  // Playwright knows no Intl or Insert keys by name on every build: send those as events instead
  const save = { cash: 9e6, fans: 3000, at: 9, cars: { kagero: { parts: { nitro: 1 }, look: { paint: 5 } } }, current: 'kagero', done: Object.fromEntries(['hello', 'clock1', 'tofu1', 'drift1', 'race2', 'boss1'].map(k => [k, { medal: 'gold', best: 60 }])) };
  const open = async ({ size = [1280, 720], keys, lessons = 'done', mock } = {}) => {
    const c = await b.newContext({ viewport: { width: size[0], height: size[1] } }),
      p = await c.newPage();
    p.on('pageerror', e => errors.push(e.message + ' ' + e.stack?.slice(0, 300)));
    await p.addInitScript(
      ([save, keys, lessons, layout]) => {
        if (sessionStorage.once) return;
        sessionStorage.once = 1;
        localStorage['mayonaka.campaign'] = save;
        if (keys != null) localStorage['mayonaka.keys'] = keys;
        if (lessons) localStorage['mayonaka.lessons'] = lessons;
      },
      [JSON.stringify(save), keys ?? null, lessons, null],
    );
    if (mock) await p.addInitScript(l => Object.defineProperty(navigator, 'keyboard', { value: { getLayoutMap: async () => new Map(Object.entries(l)) } }), layout);
    await p.goto(`http://localhost:${port}/index.html`);
    await p.waitForFunction('window.__drive && window.__drive.ready', null, { timeout: 60000 * slow });
    return p;
  };
  const still = p => p.waitForFunction('!__drive.S.fade', null, { timeout: 60000 * slow }).then(() => p.waitForTimeout(400));
  // past the start-up, into the campaign, standing on an empty stretch of road. Nothing is drawn but for the pictures
  const campaign = async p => {
    for (let i = 0; i < 90 && (await p.evaluate(() => !__drive.S.camp || document.body.classList.contains('intro'))); i++) {
      await p.keyboard.press('Space');
      await p.waitForTimeout(400);
    }
    await still(p);
    await p.evaluate(() => {
      const D = __drive,
        C = D.camp(),
        draw = D.pipe.render;
      window.draw = on => (D.pipe.render = on ? draw : () => {});
      draw && window.draw(false);
      D.menu().close();
      C.roam();
      C.put(0, 700, -5.4, 0);
      window.step = sec => {
        for (let t = 0; t < sec; t += 1 / 60) ((D.S.t += 1 / 60), C.update(1 / 60));
      };
      step(0.5);
      D.menu().close();
    });
    await still(p);
  };
  const down = (p, code, up) =>
    p.evaluate(([code, type]) => document.body.dispatchEvent(new KeyboardEvent(type, { code, key: 'Unidentified', bubbles: true, cancelable: true })), [code, up ? 'keyup' : 'keydown']);
  const tap = async (p, code) => (await down(p, code), await down(p, code, true));
  const v = (p, f, a) => p.evaluate(f, a);
  const shot = async (p, name) => {
    if (!out) return;
    await p.evaluate(() => window.draw?.(true));
    await p.waitForTimeout(2500);
    await p.screenshot({ path: `${out}/${name}.png`, timeout: 60000 * slow });
    await p.evaluate(() => window.draw?.(false));
  };
  const press = async (p, k, sel) => {
    if (sel) await v(p, s => document.querySelector(s).focus(), sel);
    await p.keyboard.press(k);
  };
  const told = p => v(p, () => document.querySelector('.ky-told')?.textContent);

  // ---------------------------------------------------------------- the screen, by keyboard alone
  let p;
  if (on('screen')) {
  p = await open();
  await campaign(p);
  await p.keyboard.press('Escape');
  await press(p, 'Enter', '[data-k="settings"]');
  await press(p, 'Enter', '[data-k="keys"]');
  ok((await v(p, () => __drive.menu().screen)) === 'keys', 'Escape, Settings, Keys by keyboard');
  const rows = await v(p, () => document.querySelectorAll('.ky-row').length);
  ok(rows === K.ACTIONS.length, `${rows} actions listed`);
  await shot(p, 'keys-desk');
  const at = () => v(p, () => document.activeElement?.dataset.k);
  await v(p, () => document.querySelector('[data-k="ky-gas-0"]').focus());
  await p.keyboard.press('ArrowDown');
  ok((await at()) === 'ky-brake-0', 'arrows move down the list: ' + (await at()));
  await p.keyboard.press('ArrowRight');
  ok((await at()) === 'ky-brake-1', 'and across: ' + (await at()));
  await p.keyboard.press('Enter');
  await shot(p, 'keys-waiting');
  await p.keyboard.press('KeyI');
  ok((await told(p)) === 'Brake and reverse is now on Down or I. Radio is now on S.', 'Enter, then the key: ' + (await told(p)));
  ok((await at()) === 'ky-brake-1', 'the focus stays on the row');
  await shot(p, 'keys-swapped');
  await p.keyboard.press('Enter');
  await p.keyboard.press('Escape');
  ok((await v(p, () => __drive.menu().screen)) === 'keys' && (await told(p)) === 'Nothing changed.', 'Escape cancels the wait, not the screen');
  await press(p, 'Space', '[data-k="ky-horn-0"]');
  await p.keyboard.press('Space');
  const hand = await v(p, () => [document.querySelector('[data-k="ky-horn-0"]').textContent, document.querySelector('.ky-key.wait') != null]);
  ok(hand[0] === 'Space' && !hand[1], 'Space can be taken, and letting go of it presses nothing: ' + hand);
  await press(p, 'Enter', '[data-k="ky-gas-0"]');
  await p.keyboard.press('Enter');
  ok(/kept/.test(await told(p)), 'Enter is not given away: ' + (await told(p)));
  await p.keyboard.press('Escape');
  await v(p, () => document.querySelector('[data-k="ky-gas-0"]').click());
  await v(p, () => document.querySelector('[data-k="ky-left-0"]').click());
  ok((await v(p, () => document.querySelectorAll('.ky-key.wait').length)) === 1, 'one key waits at a time, by mouse');
  await p.mouse.click(5, 5);
  ok((await v(p, () => document.querySelectorAll('.ky-key.wait').length)) === 0, 'a click elsewhere leaves it');
  await press(p, 'Enter', '[data-k="ky-reset"]');
  ok((await v(p, () => localStorage['mayonaka.keys'] === undefined && document.querySelector('[data-k="ky-horn-0"]').textContent === 'H')), 'Back to standard');
  await press(p, 'Enter', '[data-k="ky-gas-0"]');
  await v(p, () => __drive.menu().back()); // as the gamepad's B does, in the middle of a wait
  await p.keyboard.press('Escape');
  ok((await v(p, () => __drive.menu().screen)) !== 'settings', 'a screen left while waiting takes no keys');
  await p.context().close();

  }
  // ---------------------------------------------------------------- every action on a changed key
  if (on('drive')) {
  p = await open({ keys: JSON.stringify(moved), mock: true });
  await campaign(p);
  for (const id of K.HELD)
    for (const code of moved[id]) {
      await down(p, code);
      const on = await v(p, i => __drive.held[i], id);
      await down(p, code, true);
      ok(on && !(await v(p, i => __drive.held[i], id)), `campaign ${id} held on ${code}`);
    }
  await down(p, moved.gas[0]);
  await v(p, () => step(2));
  await down(p, moved.gas[0], true);
  const kmh = await v(p, () => __drive.camp().body.speed * 3.6);
  ok(kmh > 20, `the car drives on the changed gas key: ${kmh | 0} km/h`);
  await v(p, () => {
    const C = __drive.camp(),
      D = __drive;
    window.n = {};
    const spy = (o, k, name) => {
      const f = o[k].bind(o);
      o[k] = (...a) => ((n[name] = (n[name] || 0) + 1), f(...a));
    };
    spy(C, 'action', 'go');
    spy(C, 'recover', 'recover');
    spy(C, 'flash', 'flash');
    spy(C.blackout, 'toggle', 'lamps');
    spy(D.menu().gps, 'cycle', 'mini');
  });
  for (const id of ['go', 'recover', 'flash', 'lamps', 'mini']) {
    await tap(p, moved[id][0]);
    ok((await v(p, i => n[i], id)) === 1, `campaign ${id} on ${word(id)}`);
    await v(p, () => __drive.menu().isOpen && __drive.menu().close());
  }
  const manual = await v(p, () => __drive.camp().manual);
  await tap(p, moved.manual[0]);
  const gears = await v(p, () => document.getElementById('toast').textContent);
  ok((await v(p, () => __drive.camp().manual)) !== manual && gears.includes(`${word('down')} and ${word('up')}`), 'manual gears: ' + gears);
  await tap(p, moved.manual[0]);
  for (const id of ['cam', 'camBack']) {
    const a = await v(p, () => __drive.rig.i);
    await tap(p, moved[id][0]);
    ok((await v(p, () => __drive.rig.i)) !== a, `campaign ${id} on ${word(id)}`);
  }
  await tap(p, moved.map[0]);
  ok((await v(p, () => __drive.menu().screen)) === 'map', 'campaign map on ' + word('map'));
  await p.keyboard.press('Escape');
  await v(p, () => __drive.menu().isOpen && __drive.menu().close());
  for (const id of ['songPrev', 'songNext', 'play', 'stationPrev', 'stationNext']) {
    await v(p, () => document.getElementById('miniradio') && (document.getElementById('miniradio').hidden = true));
    const read = () => v(p, () => import('/js/music.js').then(m => m.default.P.track + ' ' + m.default.P.on));
    const a = await read();
    await tap(p, moved[id][0]);
    const b2 = await read();
    ok(a !== b2 && (await v(p, () => !document.getElementById('miniradio')?.hidden)), `campaign ${id} on ${word(id)}: ${a} to ${b2}`);
  }
  const caps = await v(p, () => [...document.querySelectorAll('#miniradio kbd')].map(e => e.textContent).join(' '));
  ok(caps === ['songPrev', 'play', 'songNext', 'radio'].map(word).join(' '), 'the small radio shows them: ' + caps);
  await shot(p, 'miniradio');
  await tap(p, moved.radio[0]);
  await tap(p, moved.radio[0]);
  ok((await v(p, () => __drive.menu().isOpen)) === true, 'the radio opens on ' + word('radio'));
  const t0 = await v(p, () => import('/js/music.js').then(m => m.default.P.track));
  await tap(p, moved.stationNext[0]);
  ok((await v(p, () => import('/js/music.js').then(m => m.default.P.track))) !== t0, 'station keys work in the panel');
  await tap(p, moved.radio[0]);
  ok((await v(p, () => __drive.menu().isOpen)) === false, 'and it closes on the same key');
  for (const [id, read] of [
    ['panel', () => document.body.classList.contains('panel')],
    ['photo', () => __drive.S.photo],
    ['fps', () => document.getElementById('fpsb').textContent],
  ]) {
    const a = await v(p, read);
    await tap(p, moved[id][0]);
    ok((await v(p, read)) !== a, `campaign ${id} on ${word(id)}`);
    await tap(p, moved[id][0]);
  }
  await down(p, moved.rear[0]);
  ok(await v(p, () => __drive.rig.back), 'campaign rear on ' + word('rear'));
  await down(p, moved.rear[0], true);
  await v(p, () => (window.horns = 0, import('/js/music.js').then(m => (m.default.P.horn = () => window.horns++))));
  await tap(p, moved.horn[0]);
  ok((await v(p, () => window.horns)) === 1, 'campaign horn on ' + word('horn'));

  // ---------------------------------------------------------------- every text that names a key
  const texts = [];
  const read = async (where, sel = 'body') => {
    const t = await v(p, s => {
      const el = document.querySelector(s);
      if (!el) return null;
      return { all: el.innerText, kbd: [...el.querySelectorAll('kbd')].filter(k => k.textContent).map(k => k.textContent) };
    }, sel);
    if (!t) return ok(false, 'nothing to read at ' + where);
    texts.push({ where, ...t });
  };
  await v(p, () => __drive.camp().put(0, 700, -5.4, 0));
  await p.keyboard.press('Escape');
  await press(p, 'Enter', '[data-k="settings"]');
  await read('settings', '.cm-panel');
  await shot(p, 'settings');
  await press(p, 'Enter', '[data-k="keys"]');
  await read('keys', '.ky-list');
  await v(p, () => [...document.querySelectorAll('.cm-settings button')]);
  await v(p, () => __drive.menu().back());
  await v(p, () => [...document.querySelectorAll('.cm-settings button')].find(b2 => b2.textContent === 'How to play').click());
  const tabs = await v(p, () => document.querySelectorAll('#howto .tabs button').length);
  for (let i = 0; i < tabs; i++) {
    await v(p, i => document.querySelectorAll('#howto .tabs button')[i].click(), i);
    await read('how to play ' + i, '#howto dl');
  }
  await v(p, () => document.querySelector('#howto').close());
  for (const id of await v(p, () => import('/js/career.js').then(m => m.EVENTS.filter(e => e.drag || e.type === 'duel').map(e => e.id).slice(0, 3)))) {
    await v(p, id => __drive.menu().event(id), id);
    await read('event ' + id, '.cm-panel');
    await v(p, () => __drive.menu().close());
  }
  // the sign on the road, at a shop
  const sign = await v(p, async () => {
    const C = __drive.camp(),
      { SHOPS } = await import('/js/career.js');
    C.roam();
    C.put(SHOPS[0].di, SHOPS[0].s, -5.4, 0, SHOPS[0].road);
    step(0.3);
    __drive.menu().hud(C.hud());
    return document.querySelector('.hud-prompt kbd')?.textContent;
  });
  ok(sign === word('go'), 'the sign on the road says ' + sign);
  const pressed = await v(p, () => {
    const C = __drive.camp(),
      was = C.action;
    let did = 0;
    C.action = () => (did = 1);
    document.querySelector('.hud-prompt').click();
    C.action = was;
    return did;
  });
  ok(pressed === 1, 'and pressing the sign still works');
  const rival = await v(p, () => {
    const C = __drive.camp();
    C.roam();
    C.put(0, 700, -5.4, 22);
    const r = C.battle.add('riku', 0, 716, -2.1);
    r.v = 22;
    step(0.3);
    __drive.menu().hud(C.hud());
    return C.rivalPrompt()?.show;
  });
  ok(rival === word('flash'), 'the sign by a rival says ' + rival);
  const rew = await v(p, () => {
    const R = __drive.camp().rewind;
    R.el ||= R.build(__drive.camp().E.stage);
    return document.querySelector('#rewind kbd')?.textContent;
  });
  ok(rew === 'Hold ' + word('rew'), 'the rewind button says ' + rew);
  // the first lessons, one card after another
  await v(p, () => {
    __drive.camp().roam();
    localStorage['mayonaka.lessons'] = '0';
    [...document.querySelectorAll('#howto button')].find(b2 => b2.id === 'learn').click();
    __drive.menu().close();
  });
  const cards = [];
  for (let i = 0; i < 12; i++) {
    const c = await v(p, () => {
      const el = document.getElementById('lesson');
      if (!el || el.hidden) return null;
      const out = [el.querySelector('b').textContent, el.querySelector('kbd').textContent, el.innerText];
      el.querySelector('.row button').click();
      return out;
    });
    if (!c) {
      await v(p, () => __drive.frame?.(0.05));
      await p.waitForTimeout(500 * slow);
      continue;
    }
    cards.push(c[0] + ': ' + c[1]);
    texts.push({ where: 'lesson ' + c[0], all: c[2], kbd: [c[1]] });
  }
  ok(cards.length >= 6, 'lesson cards: ' + cards.join(' | '));
  // what stays fixed, or is a gamepad's
  const fixed = [/Gamepad.*$/gm, /Start enters a place[^\n]*/g, /Press Enter on a key[^\n]*/g, /A on a gamepad/g];
  const old = /\b(WASD|Arrow keys|Space|Shift|Backspace|Enter)\b|\b([Pp]ress|[Hh]old|tap|[Ww]ith|or) [A-Z<>]\b(?![-'])|(^|\s)[<>] (goes|skips)/;
  const found = [];
  for (const t of texts) {
    let s = t.all;
    for (const f of fixed) s = s.replace(f, '');
    const m = s.match(old);
    if (m) found.push(`${t.where}: "${s.slice(Math.max(0, m.index - 30), m.index + 40).replace(/\n/g, ' ')}"`);
    for (const k of t.kbd) if (!/^(Hold )?K\d+(( or| and|, or) K\d+)*$|^Esc$/.test(k) && !/the sign|Panel|Camera,|arrows|Drift|Nitro|Gas|Brake/.test(k)) found.push(`${t.where}: a key cap "${k}"`);
  }
  if (process.env.DUMP) fs.writeFileSync(process.env.DUMP, texts.map(t => `== ${t.where}\n${t.all}`).join('\n'));
  ok(!found.length, `${texts.length} shown texts, old key names in them: ${found.length}`);
  for (const f of found) console.log('     ' + f);
  ok(texts.filter(t => /K\d+/.test(t.all)).length >= 8, 'and the new names are in them');
  // casual mode, with the same keys
  await v(p, () => __drive.menu().close());
  await v(p, () => __drive.toTitle());
  await p.waitForFunction('!__drive.S.camp && !__drive.S.fade', null, { timeout: 60000 * slow });
  const casual = async (id, read) => {
    const a = await v(p, read);
    await tap(p, moved[id][0]);
    const b2 = await v(p, read);
    ok(JSON.stringify(a) !== JSON.stringify(b2), `casual ${id} on ${word(id)}`);
  };
  await v(p, () => __drive.casual());
  await still(p);
  for (const id of ['gas', 'brake', 'left', 'right'])
    for (const code of moved[id]) {
      await down(p, code);
      const on = await v(p, i => __drive.held[i], id);
      await down(p, code, true);
      ok(on && !(await v(p, i => __drive.held[i], id)), `casual ${id} on ${code}`);
    }
  await down(p, 'ArrowUp');
  ok(!(await v(p, () => __drive.held.gas)), 'the old gas key is no longer gas');
  await casual('cam', () => __drive.rig.i);
  await casual('camBack', () => __drive.rig.i);
  await casual('rain', () => __drive.S.wantRain);
  await casual('paint', () => [__drive.S.paint, document.querySelector('#paint i').style.background]);
  await casual('look', () => __drive.S.look);
  await casual('photo', () => __drive.S.photo);
  await casual('photo', () => __drive.S.photo);
  await casual('full', () => document.body.classList.contains('bare'));
  await casual('full', () => document.body.classList.contains('bare'));
  await casual('panel', () => document.body.classList.contains('panel'));
  await casual('fps', () => localStorage.getItem('mayonaka.fps') + document.getElementById('fpsb').textContent);
  const music = () => import('/js/music.js').then(m => m.default.P.track + ' ' + m.default.P.on);
  await casual('stationNext', music);
  await casual('stationPrev', music);
  await casual('play', music);
  await down(p, moved.rear[0]);
  const back = await v(p, () => __drive.rig.back);
  await down(p, moved.rear[0], true);
  ok(back === true && !(await v(p, () => __drive.rig.back)), 'casual rear on ' + word('rear'));
  await v(p, () => (window.horns = 0, import('/js/music.js').then(m => (m.default.P.horn = () => window.horns++))));
  await tap(p, moved.horn[0]);
  ok((await v(p, () => window.horns)) === 1, 'casual horn on ' + word('horn'));

  await p.context().close();

  }
  // ---------------------------------------------------------------- kept, and broken
  if (on('kept')) {
  p = await open();
  await campaign(p);
  await v(p, () => import('/js/keys.js').then(k => k.assign('gas', 0, 'KeyI')));
  await p.reload();
  await p.waitForFunction('window.__drive && window.__drive.ready', null, { timeout: 60000 * slow });
  await campaign(p);
  await down(p, 'KeyI');
  ok(await v(p, () => __drive.held.gas), 'the change is there after a reload');
  await p.context().close();
  for (const s of ['{', '{"gas":["Escape","Escape"]}', '[]', '"x"', '{"gas":["KeyS","KeyW"],"brake":["KeyS","ArrowDown"]}']) {
    p = await open({ keys: s });
    await campaign(p);
    await down(p, 'KeyW');
    ok(await v(p, () => __drive.held.gas), 'broken settings ' + s + ': the standard keys');
    await p.context().close();
  }
  for (const [w, h] of out ? [[390, 844], [844, 390]] : []) {
    p = await open({ size: [w, h] });
    await campaign(p);
    await v(p, () => __drive.menu().open('settings'));
    await shot(p, `settings-${w}`);
    await v(p, () => __drive.menu().go('keys'));
    await shot(p, `keys-${w}`);
    await p.context().close();
  }
  }
  ok(!errors.length, 'no page errors ' + errors.slice(0, 3).join(' / '));
  await b.close();
}

if (process.argv[2] === 'browser') await browser(process.argv[3], process.argv[4]);
else node();
process.exit(bad ? 1 : 0);
