// Touch controls the player may change, campaign only: automatic gas, steering by tilting, size, see-through and which hand. Kept in this
// browser under a key of its own, never in the save. With nothing changed everything is as it was. The buttons themselves: #touch, main.js `bind`.
const KEY = 'mayonaka.touch',
  SIZES = { normal: 66, large: 76, small: 56 };
export const TOUCH = matchMedia('(hover: none)').matches;

/** How far the phone is turned like a wheel, in radians, + = to the right. beta, gamma in degrees; turned: the screen's own rotation */
export function wheel(beta, gamma, turned = 0) {
  const b = (beta * Math.PI) / 180,
    g = (gamma * Math.PI) / 180,
    t = (turned * Math.PI) / 180,
    x = -Math.cos(b) * Math.sin(g), // where up is, across the phone
    y = Math.sin(b),
    ux = x * Math.cos(t) - y * Math.sin(t), // and across the picture
    uy = x * Math.sin(t) + y * Math.cos(t);
  return Math.atan2(-ux, Math.max(uy, 0.35)); // lying nearly flat still steers
}
/** That angle as steering: nothing within 2.5 degrees, all of it at 28 */
export function steering(angle) {
  const a = (Math.abs(angle) * 180) / Math.PI;
  return Math.sign(angle) * Math.min(1, Math.max(0, (a - 2.5) / 25.5)) ** 1.25;
}

export function createThumbs() {
  const set = { auto: false, tilt: false, clear: false, swap: false, slide: false, size: 'normal' };
  try {
    const o = JSON.parse(localStorage[KEY] || '{}');
    for (const k of ['auto', 'tilt', 'clear', 'swap', 'slide']) set[k] = o[k] === true;
    if (Object.hasOwn(SIZES, o.size)) set.size = o.size;
  } catch {}
  let angle = 0,
    seen = -1e9, // when the phone last told how it is held
    listening = false,
    going = false, // automatic gas: braking to a stop in free roam keeps the car there until the gas is tapped
    was = '',
    note = '';
  const live = () => set.tilt && performance.now() - seen < 1000;
  const wear = () => {
    const c = document.body.classList,
      st = document.body.style;
    c.toggle('t-swap', set.swap);
    c.toggle('t-clear', set.clear);
    c.toggle('t-slide', set.slide);
    if (set.size === 'normal') (st.removeProperty('--thumb'), st.removeProperty('--thumb-lift'));
    else (st.setProperty('--thumb', SIZES[set.size] + 'px'), st.setProperty('--thumb-lift', Math.max(0, SIZES[set.size] - 66) + 'px'));
  };
  const keep = () => {
    try {
      localStorage[KEY] = JSON.stringify(set);
    } catch {}
    wear();
  };
  const turn = e => {
    if (e.beta == null || e.gamma == null) return;
    const w = wheel(e.beta, e.gamma, screen.orientation?.angle ?? window.orientation ?? 0);
    angle += (w - angle) * 0.35;
    seen = performance.now();
  };
  /** iPhones ask the player first, again after each start, and only from a tap */
  const listen = async () => {
    if (!set.tilt || listening) return listening;
    try {
      const ask = window.DeviceOrientationEvent?.requestPermission;
      if (ask && (await ask.call(window.DeviceOrientationEvent)) !== 'granted') return false;
    } catch {
      return false;
    }
    if (!window.DeviceOrientationEvent) return false;
    addEventListener('deviceorientation', turn);
    return (listening = true);
  };
  if (TOUCH) {
    wear();
    // chosen earlier: the first tap of this visit may ask
    if (set.tilt) addEventListener('click', listen, { once: true, capture: true });
  }
  const self = {
    set,
    get tilting() {
      return live();
    },
    /** What the thumbs leave to do. h: held buttons, i: {st, gas, br}, mode and speed of the car */
    drive(h, i, mode, u) {
      if (!TOUCH) return i;
      if (mode !== was) {
        if (mode === 'run' || mode === 'grid') going = true;
        else if (mode !== 'roam') going = false;
        was = mode;
      }
      if (h.gas) going = true;
      if (mode === 'roam' && h.brake && u < 1) going = false;
      if (set.auto && going && !h.brake && (mode === 'roam' || mode === 'run')) i.gas = 1;
      const on = live();
      if (on && !h.left && !h.right) i.st = steering(angle);
      if (on !== self.shown) document.body.classList.toggle('t-tilt', (self.shown = on));
      return i;
    },
    shown: false,
    /** The two buttons that are only there while they do something. camp: the campaign, or null */
    extra(camp) {
      if (!TOUCH) return;
      const out = camp && camp.blackout,
        lamps = !!out && (out.dark > 0.3 || !out.lamps || camp.hideouts.button),
        tool = (camp && camp.tools?.label?.()) || '';
      if (lamps !== self.x1) document.body.classList.toggle('x-lamps', (self.x1 = lamps));
      if (tool !== self.x2) {
        document.body.classList.toggle('x-tool', !!tool);
        const e = document.querySelector('[data-hold="tool"]');
        if (e) e.textContent = tool;
        self.x2 = tool;
      }
      const wait = !!(tool && camp.tools.waiting());
      if (wait !== self.x3) document.querySelector('[data-hold="tool"]')?.classList.toggle('wait', (self.x3 = wait));
    },
    x1: false,
    x2: '',
    x3: false,
    /** Rows for Settings: [heading, buttons..., a line of help] */
    rows(mk) {
      if (!TOUCH) return [];
      const button = (text, flip) => {
          const b = mk('button', { type: 'button', className: 'cm-btn' }),
            say = () => (b.textContent = text());
          b.onclick = async () => {
            await flip();
            keep();
            say();
            help.textContent = note || HELP;
            note = '';
          };
          say();
          return b;
        },
        HELP = 'Automatic gas: brake to a stop and the car waits until you tap the gas. Tilt: turn the phone like a wheel.',
        help = mk('p', { className: 'cm-note', textContent: HELP });
      const flick = k => () => (set[k] = !set[k]);
      return [
        mk('h3', { className: 'cm-sub', textContent: 'Touch controls' }),
        button(() => 'Gas: ' + (set.auto ? 'automatic' : 'by hand'), flick('auto')),
        button(
          () => 'Steering: ' + (set.tilt ? 'tilt the phone' : 'buttons'),
          async () => {
            set.tilt = !set.tilt;
            if (!set.tilt) return;
            const ok = await listen();
            if (ok) for (let n = 0; n < 12 && !live(); n++) await new Promise(r => setTimeout(r, 100));
            if (live()) return;
            set.tilt = false;
            note = window.claude
              ? 'This page may not read how the phone is held. Tilt steering works on the website version.'
              : 'The phone did not say how it is held. Allow motion and orientation for this page, then try again.';
          },
        ),
        button(
          () => 'Buttons: ' + set.size,
          () => (set.size = { normal: 'large', large: 'small', small: 'normal' }[set.size]),
        ),
        button(() => 'Buttons: ' + (set.clear ? 'see-through' : 'solid'), flick('clear')),
        button(() => 'Gas and brake: ' + (set.swap ? 'left hand' : 'right hand'), flick('swap')),
        button(() => 'Drift gauge: ' + (set.slide ? 'shown' : 'hidden'), flick('slide')),
        help,
      ];
    },
  };
  return self;
}
