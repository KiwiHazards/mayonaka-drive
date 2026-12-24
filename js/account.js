// The save account window, the autosave icon and the frame rate counter. Styles: intro.css.
import { saveCard } from './pixels.js';
import { createSync, createBackups, hasCars, keeps } from './sync.js';
import { browser } from './saves.js';
import { Career } from './career.js';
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
/** Nothing in it that this copy of the game would drop or cut down: else it comes from a newer one and is left alone */
const reads = o => {
  const raw = JSON.parse(JSON.stringify(o));
  delete raw.name;
  delete raw.at;
  // a race left open is settled on loading, which changes cars and money of its own accord
  if (raw.slip) delete raw.slip.stake;
  const got = new Career(JSON.parse(JSON.stringify(raw))).toJSON();
  delete raw.slip;
  return keeps(raw, got);
};
/** What tells two saves apart */
const describe = o => {
  const c = new Career(JSON.parse(JSON.stringify(o)));
  return [
    ['Driver', (typeof o.name === 'string' && o.name.slice(0, 14)) || 'No name'],
    ['Chapter', String(c.chapter())],
    ['Money', '¥' + c.state.cash.toLocaleString('en')],
    ['Cars', String(Object.keys(c.state.cars).length)],
    ['Driven', c.state.stats.km.toFixed(1) + ' km'],
    ['Saved', o.at ? new Date(o.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Unknown'],
  ];
};
const list = rows => rows.map(([a, b]) => mk('div', {}, mk('dt', { textContent: a }), mk('dd', { textContent: b })));
/** What the window says about syncing */
const SYNC = {
  offline: 'Could not reach GitHub. Saving on this device; it will sync later.',
  key: 'The key no longer works. Stop syncing here, then set up again with a new key.',
  denied: 'The key may not write there. It needs Contents, read and write, on that repository.',
  norepo: 'GitHub does not show that repository to this key. Check the name and the key.',
  public: 'That repository is public, so nothing is sent to it. Make it private first.',
  later: 'GitHub asked to wait. Syncing again soon.',
  broken: 'The file in the repository is not a save this game can read. Nothing was changed.',
  newer: 'The save in the repository is from a newer version of the game. Reload the page.',
  waiting: 'Another device has saved too. When nothing is under way, press Sync now.',
  held: 'Two different saves. Press Sync now to choose one.',
  full: 'This device has no room for a backup, so nothing was replaced.',
  badrepo: 'Type the repository as yourname/repository.',
  badkey: 'That is not a fine-grained key. It begins with github_pat_.',
};
const STEPS = [
  'On github.com, make a new repository. Choose Private and tick Add a README.',
  'Open your picture, Settings, Developer settings, Personal access tokens, Fine-grained tokens, Generate new token.',
  'Repository access: Only select repositories, then that one. Permissions: add Contents, Read and write. Nothing else.',
  'Generate it, copy the key, and type both here. Do this once on each device.',
];

/** Two saves that have both gone on: which one stays. Resolves 'here', 'there' or null (decide later) */
function choose(here, there) {
  return new Promise(done => {
    let pick = null;
    const side = (who, title, save) =>
        mk(
          'section',
          {},
          mk('h3', { textContent: title }),
          mk('dl', {}, ...list(describe(save))),
          mk('button', { type: 'button', textContent: 'Keep this one', onclick: () => ((pick = who), win.close()) }),
        ),
      later = mk('button', { type: 'button', textContent: 'Decide later', autofocus: true, onclick: () => win.close() }),
      win = mk(
        'dialog',
        { id: 'choose', className: 'window', ariaLabel: 'Which save to keep' },
        mk('h2', {}, 'Which save?', mk('small', { lang: 'ja', textContent: '記録' })),
        mk('p', { textContent: 'Both have gone on since they last matched. The other one is kept on this device as a backup.' }),
        mk('div', { className: 'two' }, side('here', 'This device', here), side('there', 'Your repository', there)),
        mk('div', { className: 'row', style: 'margin:0' }, later),
      );
    win.onclose = () => {
      win.remove();
      done(pick);
    };
    // never over the logos at start-up: on the start screen, which waits for the answer
    const show = () => {
      const start = document.getElementById('intro');
      if (document.body.classList.contains('intro') && !start?.classList.contains('open')) return setTimeout(show, 300);
      document.body.append(win);
      win.showModal();
      later.focus();
    };
    show();
  });
}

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

/** kit: {saves, career(), playing(), busy(): no other save may be loaded now, fresh(): keep what is under way, apply(keep),
 *  sync(), load(state)} */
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
      if (sync?.on) await sync.now();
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
      // one press: the save that was here is kept below. A second press only if it could not be
      const mine = keepMine();
      if (!mine && !load.sure) {
        load.sure = true;
        load.textContent = 'Replace my save?';
        return;
      }
      takeOver(o);
      code.value = '';
    }),
    paste = button('Paste', async () => {
      try {
        const t = await navigator.clipboard.readText();
        code.value = t;
        say.textContent = t ? 'Pasted. Press Load code.' : 'There is nothing to paste.';
      } catch {
        code.focus();
        say.textContent = 'Hold in the box, or press Ctrl+V, and paste it there.';
      }
    }),
    kept = mk('div', { className: 'kept' }),
    more = mk(
      'details',
      {},
      mk('summary', { textContent: 'Move a save by code' }),
      mk('p', { textContent: 'A code holds your whole campaign. Use it for a backup, or to carry a save to another browser.' }),
      code,
      mk('div', { className: 'row', style: 'margin-top:8px' }, copy, paste, load),
      kept,
    ),
    // syncing: never inside the artifact, whose save follows the account already
    repo = mk('input', { autocomplete: 'off', spellcheck: false, autocapitalize: 'off', placeholder: 'yourname/mayonaka-save' }),
    key = mk('input', { type: 'password', autocomplete: 'off', spellcheck: false, placeholder: 'github_pat_...' }),
    told = mk('p', { className: 'told', role: 'status' }),
    begin = button('Start syncing', async () => {
      told.textContent = 'Asking GitHub';
      begin.disabled = true;
      await known();
      // a campaign already under way here is kept first, so that it is weighed against the stored one
      if (kit.career().state.current && !saves.local) saves.put(kit.career().state);
      const r = await sync.setup(repo.value, key.value);
      begin.disabled = false;
      if (sync.on) key.value = repo.value = '';
      draw();
      if (!sync.on) told.textContent = SYNC[r] || SYNC.offline;
    }),
    setUp = mk(
      'div',
      {},
      mk('p', { textContent: 'Keep one save for your phone and computer in a private GitHub repository of your own.' }),
      mk('ol', {}, ...STEPS.map(textContent => mk('li', { textContent }))),
      mk('label', {}, 'Repository', repo),
      mk('label', {}, 'Key (stays on this device)', key),
      mk('div', { className: 'row' }, begin),
    ),
    again = button('Sync now', async () => {
      told.textContent = 'Syncing';
      await sync.now();
      draw();
    }),
    repair = button('Write over that file', async () => {
      await sync.repair();
      draw();
    }),
    running = mk(
      'div',
      {},
      mk(
        'div',
        { className: 'row' },
        again,
        repair,
        button('Stop syncing here', () => {
          sync.stop();
          told.textContent = '';
          draw();
        }),
      ),
    ),
    synced = window.claude
      ? ''
      : mk('details', { className: 'sync' }, mk('summary', { textContent: 'Sync my devices' }), told, setUp, running),
    win = mk(
      'dialog',
      { id: 'account', className: 'window', ariaLabel: 'Save account' },
      mk('h2', {}, 'Save account', mk('small', { lang: 'ja', textContent: '記録' })),
      mk('label', {}, 'Driver name', name),
      facts,
      where,
      mk('div', { className: 'row' }, now),
      more,
      synced,
      say,
      mk('div', { className: 'row', style: 'margin:0' }, (shut = button('Close', () => win.close()))),
    );
  document.body.append(win);
  /** An older copy must not be stamped as the newest before the account's copy has been read */
  const known = async () => {
    if (!kit.playing() && saves.where === 'wait') await kit.sync();
    await ready();
  };

  // ---------- backups, and one save on every device (js/sync.js) ----------
  let first = null;
  /** Nothing is replaced or asked on the road, except by hand with this window open and nothing under way */
  const playing = manual => (manual && win.open ? !!kit.busy() : kit.playing());
  const sync = window.claude
      ? null
      : createSync({
          fetch: (...a) => fetch(...a),
          store: browser,
          local: () => saves.local,
          stored: saves.stored,
          mark: saves.mark,
          adopt: (o, from) => {
            const done = kit.apply(() => saves.adopt(o, from));
            if (win.open) draw();
            return done;
          },
          fresh: () => kit.fresh(),
          playing,
          ask: choose,
          reads,
          changed: () => win.open && tell(),
        }),
    backups = sync?.backups || createBackups(browser);
  /** Keep the save that is about to be replaced. False if there is one and it could not be kept */
  const keepMine = () => {
    const c = kit.career();
    return !c.state.current || backups.add({ ...c.state, name: saves.name, at: saves.at || Date.now() }, 'replaced');
  };
  const takeOver = o => {
    if (typeof o.name === 'string') saves.name = o.name.slice(0, 14);
    kit.load(o);
    draw();
    say.textContent = 'Save loaded.';
  };
  function tell() {
    const s = sync.state;
    setUp.hidden = sync.on;
    running.hidden = !sync.on;
    repair.hidden = s !== 'broken';
    told.hidden = !sync.on && !told.textContent;
    if (sync.on) told.textContent = SYNC[s] || `Syncing with ${sync.repo}. Last matched: ${ago(sync.at).toLowerCase()}.`;
  }
  /** Wait for the first look at the repository, but once only and not for ever: the game goes on as it is */
  async function ready(ms = 6000) {
    if (!first) return;
    let done = false;
    first.then(() => (done = true));
    for (let t = 0; !done && (sync.asking || t < ms); t += 100) await new Promise(f => setTimeout(f, 100));
    first = null;
    // no answer (a busy page can outlast a request): look once more, on the start screen
    if (done && sync.state === 'offline' && !kit.playing()) sync.start();
  }
  if (sync) {
    saves.changed = () => sync.touched();
    addEventListener('pagehide', () => sync.closing());
    document.addEventListener('visibilitychange', () => {
      if (!sync.on) return;
      if (document.hidden) {
        kit.fresh();
        sync.closing();
      } else if (!kit.playing()) sync.start();
      else sync.touched();
    });
    addEventListener('online', () => sync.on && (kit.playing() ? sync.touched() : sync.start()));
  }
  function draw() {
    const c = kit.career(),
      st = c.state,
      has = !!st.current;
    load.sure = false;
    load.textContent = 'Load code';
    load.disabled = kit.busy();
    load.title = kit.busy() ? 'Finish what you are doing first' : '';
    const old = backups.list();
    kept.replaceChildren(
      ...(old.length ? [mk('p', { textContent: 'Kept on this device, from before something replaced them:' })] : []),
      ...old.map(x => {
        const d = Object.fromEntries(describe(x.save)),
          back = button('Load', () => {
            if (!keepMine() && !back.sure) {
              back.sure = true;
              back.textContent = 'Replace my save?';
              return;
            }
            takeOver(x.save);
          });
        back.disabled = kit.busy() || !hasCars(x.save);
        return mk('div', {}, mk('span', { textContent: `${d.Driver}, chapter ${d.Chapter}, ${d.Money}, ${d.Saved}` }), back);
      }),
    );
    if (sync) tell();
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
    where.textContent = sync?.on
      ? 'Saved on this device, and kept in step with your repository.'
      : {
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
        if (win.open || document.getElementById('choose')) e.stopImmediatePropagation();
      },
      true,
    );
  return {
    /** At start-up: read the stored save and take whichever is newer. Nothing is sent unless it was set up */
    begin() {
      if (sync?.on) first = sync.start();
    },
    ready,
    /** Back on the title: whatever had to wait for that happens now */
    home() {
      if (sync?.on) sync.start();
    },
    async open() {
      say.textContent = '';
      if (sync && !sync.on) told.textContent = '';
      name.value = saves.name; // the box has the keyboard at once, so draw() leaves it alone
      more.open = false;
      if (synced) synced.open = false;
      win.showModal();
      shut.focus(); // not the name: a phone would bring its keyboard up
      draw();
      await known();
      if (win.open) draw();
    },
  };
}
