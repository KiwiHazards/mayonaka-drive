// Settings, Keys: every action with its key. Press one, then the new key. Rules, saving and the words: js/keys.js. Styles: keys.css.
import { GROUPS, assign, askLayout, codeOf, isStandard, keysOf, label, reset } from './keys.js';

let wait = null, // { id, slot, el, kit } while the next key is wanted
  told = '', // what the last change did
  taken = ''; // the key just taken: letting it go must not press anything

const say = (kit, text) => {
  told = text;
  const line = document.querySelector('.ky-told');
  if (line) line.textContent = text;
  kit.say(text);
};
const stop = () => {
  if (!wait) return;
  wait.el.classList.remove('wait');
  wait.el.textContent = label(keysOf(wait.id)[wait.slot]);
  wait = null;
};

// Added as the file loads, so it hears a key before the menu does. A screen that has gone takes nothing
if (typeof window !== 'undefined') {
  addEventListener(
    'keydown',
    e => {
      taken = '';
      if (!wait) return;
      if (!wait.el.isConnected) return void (wait = null);
      if (e.ctrlKey || e.metaKey || e.altKey || /^(F\d+|Control|Alt|Meta|AltGraph)$/.test(e.key)) return; // the browser's own
      e.preventDefault();
      e.stopImmediatePropagation();
      const code = codeOf(e);
      if (e.repeat) return;
      taken = code;
      const { id, slot, kit } = wait;
      if (e.key === 'Escape') {
        stop();
        kit.sound('back');
        return say(kit, 'Nothing changed.');
      }
      const r = assign(id, slot, code);
      kit.sound(r.ok ? 'ok' : 'deny');
      say(kit, r.say);
      if (!r.ok) return; // still waiting for one that will do
      wait = null;
      kit.render();
    },
    true,
  );
  addEventListener(
    'keyup',
    e => {
      if (taken && codeOf(e) === taken) e.preventDefault();
      taken = '';
    },
    true,
  );
  addEventListener('pointerdown', e => wait && !wait.el.contains(e.target) && stop(), true);
}

export function keysScreen(kit) {
  const { h, panel, button, sound } = kit;
  wait = null;
  askLayout();
  const key = (x, slot) =>
    button(
      label(keysOf(x.id)[slot]),
      e => {
        const el = e.currentTarget,
          same = wait?.el === el;
        stop();
        if (same) return;
        sound('move');
        wait = { id: x.id, slot, el, kit };
        el.textContent = 'Press a key';
        el.classList.add('wait');
        say(kit, `${x.name}: press the new key. Escape leaves it.`);
      },
      {
        class: 'ky-key',
        'data-k': `ky-${x.id}-${slot}`,
        'aria-label': `${x.name}${slot ? ', second key' : ''}: ${label(keysOf(x.id)[slot])}`,
      },
    );
  const groups = GROUPS.map(([title, list]) =>
    h(
      'div',
      { class: 'ky-group' },
      h('h3', { class: 'cm-sub', text: title }),
      list.map(x =>
        h(
          'div',
          { class: 'ky-row' + (isStandard(x.id) ? '' : ' changed') },
          h('span', { text: x.name }),
          x.keys.map((_, slot) => key(x, slot)),
        ),
      ),
    ),
  );
  const back = button(
    'Back to standard',
    () => {
      reset();
      sound('ok');
      say(kit, 'Every key is as it was at the start.');
      kit.render();
    },
    { 'data-k': 'ky-reset' },
  );
  const el = panel(
    'full',
    'Keys',
    'キー',
    [
      h('div', { class: 'ky-list' }, groups),
      h('p', {
        class: 'cm-note',
        text: 'These stay: Escape and Tab open the menu, Escape goes back, Enter chooses, arrows move about, 1 to 0 pick a camera.',
      }),
    ],
    [h('p', { class: 'ky-told', text: told || 'Choose a key, then press the new one.' }), back],
    { money: false },
  );
  told = '';
  return el;
}
