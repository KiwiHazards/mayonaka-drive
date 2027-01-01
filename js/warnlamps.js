// Warning lamps (警告灯): what is wrong with your own car, as the small symbols on a dashboard. Unlike the chart (js/damagechart.js) they stay as
// long as the trouble does: amber from where a part begins to be felt, red on a filled ground when it is nearly gone, slowly pulsing while it
// acts this moment (a misfire, hot brakes, a fire). Under them the repair kit, when there is one to use: a button for a finger, a key for the
// rest. The same symbols stand beside the parts at the mechanic and under Tune. Only reads `harm`: no chance, nothing of the drive.
// What each says is pure (`LAMPS`, `state`, tools/harm.mjs). Styles: warnlamps.css.
import { HOT, KIT, PARTS, NAMES, patchable } from './harm.js';
import { nameOf } from './keys.js';

const HOLD = 1.3, // seconds a lamp goes on pulsing after the last time it acted: a misfire is over in a tenth of one
  BAD = 0.7,
  tyre = h => Math.max(h.fl, h.fr, h.rl, h.rr),
  by = (v, from = 0.25, bad = BAD) => (v >= bad ? 2 : v >= from ? 1 : 0);

/** [id, name, how bad: 0 dark, 1 amber, 2 red, does it act now]. In the order they stand */
export const LAMPS = [
  ['fire', 'Fire', h => (h.fire > 0 ? 2 : 0), () => true],
  ['engine', 'Engine', h => by(h.engine), h => h.miss],
  ['oil', 'Oil', h => by(h.engine, 0.5), () => false],
  ['temp', 'Engine temperature', h => (h.heat >= HOT ? 2 : h.heat > 0.35 ? 1 : by(h.cooler, 0.25, 2)), h => h.heat >= HOT],
  ['frame', 'Frame', h => by(h.frame), () => false],
  ['tyre', 'Tyres', h => by(tyre(h), 0.3, 0.8), () => false],
  ['brakes', 'Brakes', h => (h.fade > 0.55 ? 2 : by(h.brakes)), h => h.fade > 0.55],
  ['steering', 'Steering', h => by(h.steering), () => false],
  ['gearbox', 'Gearbox', h => by(h.gearbox), h => h.slips],
  ['damper', 'Suspension', h => by(h.damper), () => false],
  ['shaft', 'Driveline', h => by(h.shaft), () => false],
  ['tank', 'Fuel leak', h => by(h.tank, 0.3), () => false],
  ['wires', 'Wiring', h => by(h.wires, 0.3), h => h.dark],
];
/** The lamps of a harm as [id, level], dark ones left out */
export const state = h => LAMPS.map(([id, , f]) => [id, f(h)]).filter(x => x[1]);
/** The symbol that belongs to a part of js/harm.js, or to the gear of js/guard.js */
export const symbolOf = part =>
  ({ cooler: 'temp', fl: 'tyre', fr: 'tyre', rl: 'tyre', rr: 'tyre', front: 'body', rear: 'body', left: 'body', right: 'body' })[part] ||
  part;

// 24 by 24, drawn as lines. `f`: filled instead
const ART = {
  engine: ['M8 9V7h7v2M11.5 7V5M9 5h5M5 10v7M2.5 11.5v4M5 13.5H2.5M5 11h2l1.5-2H16l2 2.5h1.5v-1.5H22v7h-2.5V15.500H18V18H9l-2-2H5'],
  oil: [
    'M6.5 11h10.500l4.5-3-1.5 4-3.5 6H6.500zM6.5 12.5 3 10.5 2 12.500l4.5 2.500M11 11V8.500M9 8.500h4.5',
    'M21 15.500c.9 1.3 1.3 2 1.3 2.600a1.3 1.3 0 0 1-2.6 0c0-.6.4-1.3 1.3-2.600z',
  ],
  temp: [
    'M12 14V4M12 5h4M12 8h3M12 11h4M3 17c1.5-1.3 3-1.3 4.5 0M16.5 17c1.5-1.3 3-1.3 4.5 0M3 21c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 3 1.3 4.5 0',
    'M12 13.500a2.5 2.5 0 1 0 .01 0z',
  ],
  frame: ['M4 8h16M4 16h16M4 5.500v5M4 13.500v5M20 5.500v5M20 13.500v5M9 8v8M15 8l-1.8 2.8 2.8 1.700L15 16'],
  tyre: [
    'M7 19.500C3 15.5 3 8 6.5 4.500M17 19.500c4-4 4-11.5.5-15M6.5 19.500h11M9 19.500v2M12 19.500v2M15 19.500v2M12 7v6.5',
    'M12 15.200a1.1 1.1 0 1 0 .01 0z',
  ],
  brakes: [
    'M12 5.500a6.5 6.5 0 1 0 .01 0zM4.5 5a10.5 10.5 0 0 0 0 14M19.5 5a10.5 10.5 0 0 1 0 14M12 8.500v4',
    'M12 14.200a1 1 0 1 0 .01 0z',
  ],
  steering: [
    'M10.5 4a8 8 0 1 0 .01 0zM10.5 10a2 2 0 1 0 .01 0zM8.5 12H2.600M12.5 12h5.900M10.5 14v5.900M22 6v8',
    'M22 16.500a1 1 0 1 0 .01 0z',
  ],
  gearbox: [
    'M12 8.700a3.3 3.3 0 1 0 .01 0zM12 2.500v3M12 18.500v3M2.5 12h3M18.5 12h3M5.3 5.300l2.1 2.100M16.6 16.600l2.1 2.100M18.7 5.300l-2.1 2.100M7.4 16.600l-2.1 2.100M12 5.500a6.5 6.5 0 1 0 .01 0z',
  ],
  damper: ['M12 2v3M8 5h8M8 8l8-2M8 11.300l8-3.300M8 14.600l8-3.300M8 17.500l8-2.900M8 19h8M12 19v3'],
  shaft: ['M4 6v12M20 6v12M4 12h4M16 12h4M8 9.500v5M16 9.500v5M8 12l2.5-2 3 4 2.5-2'],
  tank: [
    'M5 20.500V5.500A1.5 1.5 0 0 1 6.5 4h6A1.5 1.5 0 0 1 14 5.500v15M3.5 20.500h12M7.5 7h4v4h-4zM14 13h2.500v3.500a1.7 1.7 0 0 0 3.4 0V9L17 6',
  ],
  wires: ['M3 8h18v11H3zM6 8V5.500h3V8M15 8V5.500h3V8M5.8 13.500h4M14.2 13.500h4M16.2 11.500v4'],
  fire: [
    'M12 21.500c-4 0-6.5-2.6-6.5-6.2 0-4 3.2-5.6 3.8-9.300C12.5 7.5 13 10 13 11.500c1-.6 1.7-1.8 1.8-3.2 2.2 1.8 3.7 4.2 3.7 7 0 3.6-2.5 6.2-6.5 6.200zM12 21.500c-1.7 0-2.8-1.2-2.8-2.800s1.3-2.4 2.8-4.200c1.5 1.8 2.8 2.6 2.8 4.200s-1.1 2.8-2.8 2.800z',
  ],
  body: ['M2.5 15.500v-3l3.5-1.300L9 7h6.500l3 4 3 1.500v3M8 15.500h8M6 13.700a2 2 0 1 0 .01 0zM18 13.700a2 2 0 1 0 .01 0z'],
  kit: ['M3 8.500h18v11H3zM8.5 8.500V5.500h7v3M12 11.500v5M9.5 14h5'],
};
const NS = 'http://www.w3.org/2000/svg',
  tag = (name, o) => {
    const e = document.createElementNS(NS, name);
    for (const k in o) e.setAttribute(k, o[k]);
    return e;
  };
/** A symbol as an svg element */
export function symbol(id, cls = '') {
  const svg = tag('svg', { viewBox: '0 0 24 24', class: ('wl-art ' + cls).trim(), 'aria-hidden': 'true' }),
    [line, full] = ART[id] || ART.body;
  svg.append(tag('path', { d: line }));
  if (full) svg.append(tag('path', { d: full, class: 'f' }));
  return svg;
}
/** Every symbol with its name, for the screen Damage display */
export const legend = h =>
  h(
    'div',
    { class: 'wl-legend' },
    LAMPS.map(([id, name]) => h('span', {}, symbol(id), name)),
  );

const TYRES = /^[fr][lr]$/;
/** What the piece below needs, once a frame, or null. camp: the campaign */
export function warnings(camp) {
  const h = camp.harm,
    off = camp.mode === 'done' || camp.mode === 'grid' || camp.jump.on || camp.tdrive.on || camp.school.on;
  if (off || !h || h.out || camp.damageMode === 'off') return null;
  const full = camp.damageMode === 'full',
    v = (camp.warnT ||= { harm: null, part: '', left: 0, k: 0 });
  v.harm = h;
  v.k = full && h.patch > 0 ? 1 - h.patch / KIT.time : 0;
  v.part = !full ? '' : h.patch > 0 ? PARTS[h.patchP] : patchable(h) || '';
  v.left = (h.gear?.kits || 0) - h.kits;
  return v;
}

/** The piece of the HUD. h: the element maker of js/menu.js; use(): a finger on the kit; on(): does the player want the lamps? */
export function createWarnLamps({ h, use, on }) {
  const lamps = LAMPS.map(([id, name, level, acts]) => ({
      level,
      acts,
      lv: 0,
      till: 0,
      el: h('span', { class: 'wl', role: 'img', 'aria-label': name, hidden: true }, symbol(id)),
    })),
    word = h('span', {}),
    key = h('kbd', {}),
    fill = h('i', {}),
    row = h('div', { class: 'wl-row' }, ...lamps.map(l => l.el)),
    kit = h('button', { type: 'button', class: 'wl-kit', hidden: true, tabindex: '-1' }, symbol('kit'), word, key, fill),
    el = h('div', { class: 'hud-warn', hidden: true }, row, kit),
    set = (e, v) => e.textContent !== v && (e.textContent = v);
  kit.addEventListener('pointerdown', e => {
    e.preventDefault(); // the keyboard stays with the car
    use();
  });
  return {
    el,
    /** v: what `warnings` said */
    update(v) {
      let any = false;
      if (v) {
        const now = performance.now() / 1000;
        for (const l of lamps) {
          const lv = on() ? l.level(v.harm) : 0;
          if (lv && l.acts(v.harm)) l.till = now + HOLD;
          if (lv !== l.lv) {
            // newly lit, or worse: a moment of full light
            if (lv > l.lv)
              l.el.animate?.([{ transform: 'scale(1.5)', filter: 'brightness(2.2)' }, {}], { duration: 700, easing: 'ease-out' });
            l.lv = lv;
            l.el.hidden = !lv;
            l.el.dataset.lv = lv;
          }
          const acting = !!lv && now < l.till;
          if (l.acting !== acting) l.el.classList.toggle('now', (l.acting = acting));
          any ||= !!lv;
        }
        const show = !!v.part;
        if (kit.hidden === show) kit.hidden = !show;
        if (show) {
          const busy = v.k > 0,
            name = TYRES.test(v.part) ? 'tyre' : NAMES[v.part][0].toLowerCase(); // short: the button is
          set(word, busy ? 'Patching' : `Patch ${name}`);
          set(key, busy ? '' : nameOf('kit'));
          kit.classList.toggle('busy', busy);
          fill.style.width = Math.round(v.k * 50) * 2 + '%';
          any = true;
        }
      }
      if (el.hidden === any) el.hidden = !any;
    },
  };
}
