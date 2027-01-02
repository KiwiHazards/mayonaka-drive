// Nothing on the screen lies over anything else. The styles say where each piece of the HUD belongs; the pieces do not know of each
// other, and how tall one is depends on what it says. So the pieces step aside: looked at one after the other in the order of ORDER,
// each keeps its place when that is free and otherwise goes on, down from the top half and up from the bottom half, to the first gap.
// In a menu a message goes where the panel is not, or into the panel's head. A new piece of the HUD needs a line in ORDER.
// `place` is pure (Node: tools/aside.mjs), the page is only touched in createAside.

export const GAP = 6; // pixels between two pieces

/**
 * Where a piece goes. r: {l, t, r, b}, where it would like to be; taken: the pieces placed before it; box: {w, h} of the stage.
 * wide: it may also go to the left or right, to clear a whole column. Returns {x, y}, how far to move it, or null when there is no room
 */
export function place(r, taken, box, wide = false) {
  const w = r.r - r.l,
    h = r.b - r.t,
    up = (r.t + r.b) / 2 > box.h / 2,
    lefts = [r.l],
    // the car and the road before it: whatever did not belong there is not moved there
    road = { l: box.w * 0.34, t: box.h * 0.55, r: box.w * 0.66, b: box.h * 0.86 },
    on = (l, t) => l < road.r && l + w > road.l && t < road.b && t + h > road.t,
    there = (up && !wide) || on(r.l, r.t); // the row at the bottom may grow upwards
  // where in this column: the nearest free place the one way, then the other
  const column = (l, from) => {
    const near = taken.filter(q => q.l < l + w + GAP - 1 && q.r > l - GAP + 1),
      go = dir => {
        let t = from;
        for (let again = 0; again < 40; again++) {
          const hit = near.find(q => q.t < t + h + GAP - 1 && q.b > t - GAP + 1);
          if (!hit) return !there && on(l, t) ? null : t;
          t = dir > 0 ? hit.b + GAP : hit.t - GAP - h;
          if (t < 2 || t + h > box.h - 2) return null;
        }
        return null;
      };
    return go(up ? -1 : 1) ?? go(up ? 1 : -1);
  };
  if (wide)
    for (const q of taken) {
      if (q.l >= r.r || q.r <= r.l) continue;
      if (q.l - GAP - w >= 2) lefts.push(q.l - GAP - w);
      if (q.r + GAP + w <= box.w - 2) lefts.push(q.r + GAP);
    }
  let best = null,
    far = Infinity;
  for (const l of lefts) {
    const t = column(l, l === r.l ? r.t : Math.min(r.t, box.h * 0.46 - h)); // beside its column it belongs to the upper half
    if (t === null || (l !== r.l && t + h > box.h * 0.46 + 0.01)) continue;
    const d = Math.abs(t - r.t) + Math.abs(l - r.l) * 0.7;
    if (d < far) ((far = d), (best = { x: l - r.l, y: t - r.t }));
  }
  return best;
}

/** Who goes first, and so keeps its place. NARROW: these only go up and down. The first group never moves */
const FIXED =
    '#more, #touch button, #rewind, #jumpb:not(.mid), #schoolredo, #onda, .jp-tag, .jp-foot > *, #miniradio.on, .hud-wrong, .hud-money',
  ORDER = [
    '.hud-race',
    '#jumpline',
    '#flowturn',
    '#dash',
    '.hud-map',
    '.hud-battle',
    '.hud-strip',
    '#chasecard',
    '#gig',
    '.gps-card',
    '.hud-law',
    '.hud-prompt',
    '.hud-near',
    '.hud-nitro',
    '.hud-tool',
    '#flow',
    '.hud-fuel',
    '#crewb',
    '.hud-pump',
    '#testdrive',
    '.hud-warn',
    '.hud-laptop',
    '.hud-harm.own',
    '.hud-tyres',
    '.hud-harm:not(.own)',
    '#hearline',
    '#lesson',
    '#skillcard',
    '#taxi',
    '#dare',
    '#repline',
    '.hud-skill',
    '#hearask',
    '#rumour',
    '#riseline',
    '#tip',
    '.notice',
    '.zone-line',
    '#clubchip',
    '.hud-gen',
    '#nightline',
    '#fanline',
    '#policeradio',
    '#stampline',
    '#placecard',
    '#now.on',
    '.cm-pops',
    '#corner',
  ],
  NARROW = new Set(
    ORDER.slice(0, 7).concat(
      '.hud-prompt',
      '.hud-near',
      '.hud-nitro',
      '.hud-tool',
      '#flow',
      '.hud-fuel',
      '#crewb',
      '.hud-pump',
      '#testdrive',
    ),
  );

/** stage: #stage. pops: the box of the messages. root: the menus' */
export function createAside({ stage, pops, root }) {
  const moved = new Map(); // element: [x, y] it stands off its own place
  let next = 0;
  const put = (e, x, y) => {
    const was = moved.get(e);
    if (was ? was[0] === x && was[1] === y : !x && !y) return;
    moved.set(e, [x, y]);
    // a piece hangs from one side or the other: only the margin on that side moves it. The styles' own margins stay in it
    for (const side of ['Top', 'Bottom', 'Left', 'Right']) e.style['margin' + side] = '';
    if (!x && !y) return;
    const c = getComputedStyle(e),
      own = [c.marginTop, c.marginBottom, c.marginLeft, c.marginRight].map(v => parseFloat(v) || 0);
    if (y) ((e.style.marginTop = own[0] + y + 'px'), (e.style.marginBottom = own[1] - y + 'px'));
    if (x) ((e.style.marginLeft = own[2] + x + 'px'), (e.style.marginRight = own[3] - x + 'px'));
  };
  const rect = (e, base) => {
    const q = e.getBoundingClientRect();
    if (q.width < 3 || q.height < 3 || getComputedStyle(e).visibility === 'hidden') return null;
    return { l: q.left - base.left, t: q.top - base.top, r: q.right - base.left, b: q.bottom - base.top };
  };
  function road() {
    const base = stage.getBoundingClientRect(),
      box = { w: base.width, h: base.height },
      taken = [],
      found = [];
    if (!box.h) return;
    delete root.dataset.told;
    for (const e of stage.querySelectorAll(FIXED)) {
      const q = !e.classList.contains('calm') && rect(e, base);
      if (q) taken.push(q);
    }
    // read everything first, then write: one layout, not thirty
    for (const css of ORDER)
      for (const e of stage.querySelectorAll(css)) {
        const q = rect(e, base);
        if (!q || (e.classList.contains('calm') && css !== '.hud-gen')) continue;
        if (css === '#dash') {
          const g = document.getElementById('gauge'),
            p = g && rect(g, base); // the small dials stand beside the figures
          if (p) ((q.l = Math.min(q.l, p.l)), (q.t = Math.min(q.t, p.t)), (q.r = Math.max(q.r, p.r)), (q.b = Math.max(q.b, p.b)));
        }
        const [x, y] = moved.get(e) || [0, 0];
        found.push([e, { l: q.l - x, t: q.t - y, r: q.r - x, b: q.b - y }, !NARROW.has(css)]);
      }
    for (const [e, q, wide] of found) {
      let r = q,
        to = place(r, taken, box, wide);
      if (!to && e === pops) {
        // two messages at once need much room: the newest alone may still fit
        root.dataset.told = 'one';
        const [x, y] = moved.get(e) || [0, 0],
          a = rect(e, base);
        if (a) ((r = { l: a.l - x, t: a.t - y, r: a.r - x, b: a.b - y }), (to = place(r, taken, box, wide)));
      }
      e.classList.toggle('no-room', !to); // it waits until there is some
      if (!to) continue;
      const x = Math.round(to.x),
        y = Math.round(to.y);
      put(e, x, y);
      taken.push({ l: r.l + x, t: r.t + y, r: r.r + x, b: r.b + y });
    }
  }
  /** A message over a menu: beside the panel or above it, else in its head in place of the name */
  function menu() {
    delete root.dataset.told;
    pops.style.maxWidth = '';
    const base = stage.getBoundingClientRect(),
      panel = root.querySelector('.cm-screen:not([hidden]) .cm-panel'),
      head = panel?.querySelector(':scope > header');
    let q = rect(pops, base);
    if (q && !head && root.querySelector('.cm-screen:not([hidden]) .st-card')) {
      // a scene at the bar: its words are at the bottom, so the message goes to the top of the picture
      const [, y0] = moved.get(pops) || [0, 0];
      return put(pops, 0, Math.round(12 - (q.t - y0)));
    }
    const depot = q && root.querySelector('.cm-screen:not([hidden]) .dp-head');
    if (depot) {
      // the police garage: under its bar, over the open part of the room
      const top = rect(depot, base),
        info = rect(depot.parentElement.querySelector('.dp-info'), base),
        from = info && info.r < base.width * 0.7 ? info.r : 0;
      pops.style.maxWidth = Math.round(base.width - from - 24) + 'px';
      const z = rect(pops, base),
        [x0, y0] = moved.get(pops) || [0, 0];
      return put(pops, Math.round((from + base.width - z.l - z.r) / 2 + x0), Math.round(top.b + 10 - z.t + y0));
    }
    if (!q || !head) return put(pops, 0, 0);
    const open = getComputedStyle(panel).backgroundColor === 'rgba(0, 0, 0, 0)'; // the hub: signs in the street, no panel
    if (open) ((root.dataset.told = 'one'), (q = rect(pops, base))); // beside its name there is room for one line
    const [x0, y0] = moved.get(pops) || [0, 0],
      w = q.r - q.l,
      h = q.b - q.t,
      p = rect(open ? head : panel, base),
      k = rect(head, base),
      back = head.querySelector('.cm-back'),
      from = back ? rect(back, base).r + 10 : k.l + 10,
      room = [
        [p.r + 14, k.t + 8, base.width - p.r - 28], // at the right of it
        [14, k.t + 8, p.l - 28], // at the left
        [(p.l + p.r - w) / 2, p.t - h - 10, p.t - h - 14 > 0 ? base.width - 16 : 0], // above
      ].find(z => z[2] >= w);
    if (room) return put(pops, Math.round(room[0] - (q.l - x0)), Math.round(room[1] - (q.t - y0)));
    root.dataset.told = 'head'; // only the newest one, over as many lines as it needs
    pops.style.maxWidth = Math.round(k.r - from - 8) + 'px';
    const z = rect(pops, base);
    if (z) put(pops, Math.round(from - (z.l - x0)), Math.round((k.t + k.b - z.b + z.t) / 2 - (z.t - y0)));
  }
  return {
    /** From the HUD's update and whenever a message comes. now: performance.now(), or 0 for at once */
    step(now = 0, inMenu = false) {
      if (now && now < next) return;
      next = now + 160;
      if (inMenu) menu();
      else {
        if (root.dataset.told) pops.style.maxWidth = '';
        road();
      }
    },
    /** Out of the campaign: everything back where the styles put it */
    clear() {
      for (const e of moved.keys()) {
        put(e, 0, 0);
        e.classList.remove('no-room');
      }
      moved.clear();
    },
  };
}
