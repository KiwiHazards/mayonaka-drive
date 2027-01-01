// The small radio beside the minimap, for changing songs without taking your eyes off the race. It comes with a key, stays a few
// seconds and goes by itself. The game never waits for it. Stations and rules: js/radio.js. The big panel: js/radio-ui.js.
import { STATIONS, BAND } from './radio.js';
import { mk, icon, logo } from './radio-ui.js';
import { nameOf } from './keys.js';

export const STAY = 3.6, // seconds after a song changed
  LONG = 6; // after it was asked for with its own key

/** radio: createRadio. P: the player. run: { play, song(d), heart, open }, what its buttons do */
export function createMiniRadio(stage, { radio, P, run }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let el,
    u = {},
    until = 0,
    over = false, // the mouse is on it
    frame = 0,
    seen = '',
    needle = 0,
    drew = 0,
    beat = 0,
    bars = [];
  const bins = new Uint8Array(64);

  function build() {
    const key = (name, does, label, fn, ...kids) => {
      const b = mk('button', { type: 'button', class: 'mr-key mr-' + name, tabindex: '-1', 'aria-label': label, title: label }, ...kids);
      b.append(mk('kbd', { 'data-does': does }));
      // never the focus: the keys go on driving the car
      b.addEventListener('pointerdown', e => e.preventDefault());
      b.onclick = () => (fn(), press(name));
      u[name] = b;
      return b;
    };
    u.logo = mk('canvas', { class: 'mr-logo', width: 48, height: 48, 'aria-hidden': 'true' });
    u.title = mk('b', { class: 'mr-title' });
    u.freq = mk('span', { class: 'mr-freq' });
    u.station = mk('span', { class: 'mr-station' });
    u.eq = mk('span', { class: 'mr-eq', 'aria-hidden': 'true' }, ...(bars = Array.from({ length: 5 }, () => mk('i'))));
    u.dial = mk('canvas', { class: 'mr-dial', width: 180, height: 6, 'aria-hidden': 'true' });
    el = mk(
      'div',
      { id: 'miniradio', role: 'status', hidden: '' },
      u.logo,
      mk('div', { class: 'mr-text' }, u.title, mk('div', { class: 'mr-sub' }, u.eq, u.freq, u.station)),
      mk(
        'div',
        { class: 'mr-keys' },
        key('prev', 'songPrev', 'Previous song', () => run.song(-1), icon('prev')),
        key('play', 'play', 'Play or pause', run.play, icon('play'), icon('pause')),
        key('next', 'songNext', 'Next song', () => run.song(1), icon('next')),
        key('open', 'radio', 'Open the whole radio', run.open, icon('radio')),
      ),
      u.dial,
    );
    el.addEventListener('pointerenter', () => (over = true));
    el.addEventListener('pointerleave', () => ((over = false), (until = Math.max(until, performance.now() + 1200))));
    stage.append(el);
  }
  function write() {
    const n = radio.now(),
      own = radio.state.own,
      k = [P.track, P.on, own].join();
    if (k === seen) return;
    seen = k;
    el.style.setProperty('--c', n.station.colour);
    logo(u.logo.getContext('2d'), n.station.id);
    u.title.textContent = own ? 'My own music' : n.track.title;
    u.title.classList.toggle('long', !own && n.track.title.length > 22);
    u.freq.textContent = own ? 'AUX' : n.station.freq;
    u.station.textContent = own ? 'Game music off' : P.on ? n.station.name : 'Paused';
    el.classList.toggle('playing', P.on);
  }
  /** A thin strip of the lit dial: a mark for each station, and the needle on its way to this one */
  function dial(now) {
    const g = u.dial.getContext('2d'),
      w = u.dial.width,
      x = f => Math.round(3 + ((w - 6) * (f - BAND[0])) / (BAND[1] - BAND[0])),
      to = +radio.now().freq;
    needle = still.matches || !needle ? to : needle + (to - needle) * Math.min(1, (now - drew) / 120);
    drew = now;
    g.fillStyle = '#6b3d1a';
    g.fillRect(0, 0, w, 6);
    g.fillStyle = '#a8692a';
    g.fillRect(0, 1, w, 3);
    g.fillStyle = '#ffd99a';
    for (let f = BAND[0]; f <= BAND[1]; f++) g.fillRect(x(f), f % 2 ? 4 : 3, 1, 3);
    for (const s of STATIONS.filter(radio.heard)) ((g.fillStyle = s.colour), g.fillRect(x(+s.freq) - 1, 0, 3, 2));
    g.fillStyle = '#ffe9b833';
    g.fillRect(x(needle) - 7, 0, 15, 6);
    g.fillStyle = '#ff3b2f';
    g.fillRect(x(needle), 0, 2, 6);
  }
  function tick(now) {
    if (now > until && !over) return hide();
    frame = requestAnimationFrame(tick);
    write();
    if (!(beat++ % 12)) settle();
    dial(now);
    if (still.matches) return;
    if (P.an && P.on) P.an.getByteFrequencyData(bins);
    else bins.fill(0);
    bars.forEach((b, i) => (b.style.transform = `scaleY(${Math.max(0.17, Math.round((bins[1 + i * i * 2] / 255) ** 1.6 * 6) / 6)})`));
  }
  /** Beside the minimap, whatever size it has just now, or in its place when it is off */
  function settle() {
    const map = stage.querySelector('.hud-map')?.getBoundingClientRect(),
      s = stage.getBoundingClientRect(),
      by = map?.width && map.bottom > s.bottom - 60 && map.left < s.left + 60;
    el.style.left = by ? Math.round(map.right - s.left + 12) + 'px' : '';
  }
  /** A button that lights up, for the mouse and the keys alike */
  function press(name) {
    const b = u[name];
    if (!b) return;
    b.classList.remove('hit');
    void b.offsetWidth;
    b.classList.add('hit');
  }
  function hide(now = false) {
    cancelAnimationFrame(frame);
    frame = 0;
    until = 0;
    over = false;
    if (!el) return;
    el.classList.remove('on');
    document.body.classList.remove('mini-on');
    if (now) el.hidden = true;
  }
  return {
    get on() {
      return !!frame;
    },
    /** Up for some seconds. name: the button that was pressed by key */
    show(stay = STAY, name) {
      if (!el) build();
      const now = performance.now();
      until = Math.max(until, now + stay * 1000);
      el.hidden = false;
      for (const c of el.querySelectorAll('kbd')) c.textContent = nameOf(c.dataset.does);
      write();
      if (name) press(name);
      if (frame) return;
      needle = 0;
      drew = now;
      beat = 1;
      settle();
      void el.offsetWidth; // so that it slides in the first time too
      el.classList.add('on');
      document.body.classList.add('mini-on');
      frame = requestAnimationFrame(tick);
    },
    hide,
  };
}
