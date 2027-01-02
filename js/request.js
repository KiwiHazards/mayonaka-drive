// Ask for something in the game: a small window behind Request in the pause menu. It sends nothing itself. It opens GitHub's own form for a new
// issue, filled in, and the player presses Create there. So there is no key in the game and nobody posts without seeing what.
// What is asked is read with tools/requests.mjs. Styles: intro.css.
const NEW = 'https://github.com/KiwiHazards/mayonaka-drive/issues/new?';
/** In Japanese a letter takes nine characters of an address, and GitHub turns away addresses over about 8000 */
export const MOST = 600;

/** The address of the filled in form. facts: short words on where the player was */
export function address(words, facts = []) {
  const text = words.trim().slice(0, MOST),
    line = [...text.split('\n')[0].trim()],
    title = 'Request: ' + (line.length > 70 ? line.slice(0, 69).join('').trim() + '…' : line.join('')),
    from = facts.filter(Boolean).join(', ');
  return NEW + new URLSearchParams({ title, body: text + (from ? '\n\n---\nFrom the game: ' + from : '') });
}

/** kit: {facts(): short words on where the player is} */
export function createRequest(kit) {
  const mk = (tag, o = {}, ...kids) => {
      const e = Object.assign(document.createElement(tag), o);
      e.append(...kids);
      return e;
    },
    button = (textContent, onclick, className = '') => mk('button', { type: 'button', textContent, onclick, className }),
    words = mk('textarea', { maxLength: MOST, placeholder: 'A new car, a road, a fix, anything', oninput: () => draw() }),
    along = mk('p', { className: 'along' }),
    say = mk('p', { className: 'say', role: 'status' }),
    send = button(
      'Open on GitHub',
      () => {
        window.open(address(words.value, kit.facts()), '_blank', 'noopener');
        say.textContent = 'Press Create on the page that opened. If none did, copy the link.';
      },
      'main',
    ),
    copy = button('Copy link', async () => {
      try {
        await navigator.clipboard.writeText(address(words.value, kit.facts()));
        say.textContent = 'Link copied. Open it in your browser.';
      } catch {
        say.textContent = 'This browser does not let the game copy.';
      }
    }),
    win = mk(
      'dialog',
      { id: 'request', className: 'window', ariaLabel: 'Request' },
      mk('h2', {}, 'Request', mk('small', { lang: 'ja', textContent: '要望' })),
      mk('label', {}, 'What should the game have?', words),
      mk('p', { textContent: 'It is posted on GitHub, where everybody can read it. You need an account there.' }),
      along,
      say,
      mk(
        'div',
        { className: 'row end' },
        send,
        copy,
        button('Close', () => win.close()),
      ),
    );
  const draw = () => {
    send.disabled = copy.disabled = !words.value.trim();
    say.textContent = '';
  };
  document.body.append(win);
  // keys typed here never reach the car or the menus
  for (const n of ['keydown', 'keyup']) addEventListener(n, e => win.open && e.stopImmediatePropagation(), true);
  return {
    /** What was typed stays until the page is closed */
    open() {
      draw();
      along.textContent = 'Goes with it: ' + kit.facts().filter(Boolean).join(', ') + '.';
      win.showModal();
      if (matchMedia('(hover: none)').matches) send.disabled ? win.querySelector('.end button:last-child').focus() : send.focus();
      else words.focus();
    },
  };
}
