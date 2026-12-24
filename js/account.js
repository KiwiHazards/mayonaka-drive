// The save account window, the autosave icon and the frame rate counter. Styles: intro.css.
import { saveCard } from './pixels.js';
const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids);
  return e;
};
const ago = at => {
  const s = (Date.now() - at) / 1000;
  return !at
    ? 'Not yet'
    : s < 50
      ? 'Just now'
      : s < 3300
        ? Math.max(1, Math.round(s / 60)) + ' min ago'
        : new Date(at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
};
const encode = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))),
  decode = t => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), c => c.charCodeAt(0))));

export function createCorner(stage, saves, keep) {
  const label = mk('span'),
    saving = mk('div', { id: 'saving', hidden: true }, saveCard(), label),
    fps = mk('div', { id: 'fps', hidden: true }),
    state = { fps: false };
  stage.append(mk('div', { id: 'corner' }, fps, saving));
  let shown = 0,
    timer = 0,
    n = 0,
    sum = 0;
  saves.on = what => {
    clearTimeout(timer);
    if (what === 'saving') {
      if (saving.hidden) shown = performance.now();
      saving.className = '';
      label.textContent = 'Saving';
      saving.hidden = false;
      return;
    }
    // the icon stays long enough to be seen
    timer = setTimeout(
      () => {
        saving.className = what === 'saved' ? 'done' : 'bad';
        label.textContent = what === 'saved' ? 'Saved' : 'Could not save';
        timer = setTimeout(() => (saving.hidden = true), what === 'saved' ? 700 : 4000);
      },
      Math.max(0, 900 - (performance.now() - shown)),
    );
  };
  return {
    get fps() {
      return state.fps;
    },
    setFps(on) {
      state.fps = on;
      fps.hidden = !on;
      fps.textContent = '... FPS';
      n = sum = 0;
      keep();
    },
    /** raw: real seconds since the last frame */
    frame(raw) {
      if (!state.fps || !(raw > 0) || raw > 1.5) return;
      n++;
      sum += raw;
      if (sum < 0.5) return;
      const v = Math.round(n / sum);
      fps.textContent = v + ' FPS';
      fps.classList.toggle('low', v < 30);
      n = sum = 0;
    },
  };
}

/** kit: {saves, career(), playing(), busy(): no other save may be loaded now, sync(), load(state)} */
export function createAccount(kit) {
  let shut;
  const { saves } = kit,
    name = mk('input', { maxLength: 14, autocomplete: 'off', spellcheck: false, placeholder: 'Driver' }),
    facts = mk('dl'),
    where = mk('p'),
    say = mk('p', { className: 'say', role: 'status' }),
    code = mk('textarea', { spellcheck: false, placeholder: 'Paste a save code here', ariaLabel: 'Save code' }),
    button = (textContent, onclick) => mk('button', { type: 'button', textContent, onclick }),
    now = button('Save now', async () => {
      say.textContent = 'Saving';
      await known();
      saves.put(kit.career().state);
      say.textContent = (await saves.flush()) ? 'Saved.' : 'Could not save here.';
      draw();
    }),
    copy = button('Copy my code', async () => {
      code.value = encode({ ...kit.career().state, name: saves.name });
      code.select();
      try {
        await navigator.clipboard.writeText(code.value);
        say.textContent = 'Save code copied.';
      } catch {
        say.textContent = 'The code is selected. Copy it from the box.';
      }
    }),
    load = button('Load code', () => {
      let o = null;
      try {
        o = decode(code.value);
      } catch {}
      if (!o || typeof o !== 'object' || !o.cars || !Object.keys(o.cars).length) return (say.textContent = 'That is not a save code.');
      if (!load.sure && kit.career().state.current) {
        load.sure = true;
        load.textContent = 'Replace my save?';
        return;
      }
      if (typeof o.name === 'string') saves.name = o.name.slice(0, 14);
      kit.load(o);
      say.textContent = 'Save loaded.';
      code.value = '';
      draw();
    }),
    more = mk(
      'details',
      {},
      mk('summary', { textContent: 'Move a save by code' }),
      mk('p', { textContent: 'A code holds your whole campaign. Use it for a backup, or to carry a save to another browser.' }),
      code,
      mk('div', { className: 'row', style: 'margin-top:8px' }, copy, load),
    ),
    win = mk(
      'dialog',
      { id: 'account', className: 'window', ariaLabel: 'Save account' },
      mk('h2', {}, 'Save account', mk('small', { lang: 'ja', textContent: '記録' })),
      mk('label', {}, 'Driver name', name),
      facts,
      where,
      mk('div', { className: 'row' }, now),
      more,
      say,
      mk('div', { className: 'row', style: 'margin:0' }, (shut = button('Close', () => win.close()))),
    );
  document.body.append(win);
  /** An older copy must not be stamped as the newest before the account's copy has been read */
  const known = async () => {
    if (!kit.playing() && saves.where === 'wait') await kit.sync();
  };
  function draw() {
    const c = kit.career(),
      st = c.state,
      has = !!st.current;
    load.sure = false;
    load.textContent = 'Load code';
    load.disabled = kit.busy();
    load.title = kit.busy() ? 'Finish what you are doing first' : '';
    now.disabled = copy.disabled = !has;
    if (document.activeElement !== name) name.value = saves.name;
    const rows = has
      ? [
          ['Chapter', String(c.chapter())],
          ['Money', '¥' + st.cash.toLocaleString('en')],
          ['Fans', st.fans.toLocaleString('en')],
          ['Cars', String(Object.keys(st.cars).length)],
          ['Driven', st.stats.km.toFixed(1) + ' km'],
          ['Last saved', ago(saves.at)],
        ]
      : [['Campaign', 'Not started yet']];
    facts.replaceChildren(...rows.map(([a, b]) => mk('div', {}, mk('dt', { textContent: a }), mk('dd', { textContent: b }))));
    where.textContent = {
      wait: 'Looking for your account.',
      account: 'Saved to your private account and to this browser. Sign in on another device to carry on there.',
      browser: window.claude
        ? 'Saved in this browser only. Open the game signed in to save to your account too.'
        : 'Saved on this device only. To carry on somewhere else, copy your save code below.',
      late: 'Your account did not answer. Saving in this browser for now; reload to try again.',
    }[saves.where];
  }
  name.onchange = async () => {
    const v = name.value.trim();
    await known();
    saves.name = v;
    if (kit.career().state.current) saves.put(kit.career().state);
  };
  // keys typed here never reach the car or the menus
  for (const n of ['keydown', 'keyup'])
    addEventListener(
      n,
      e => {
        if (win.open) e.stopImmediatePropagation();
      },
      true,
    );
  return {
    async open() {
      say.textContent = '';
      more.open = false;
      name.value = saves.name;
      win.showModal();
      shut.focus(); // not the name: a phone would bring its keyboard up
      draw();
      await known();
      if (win.open) draw();
    },
  };
}
