// W=1280 H=720 PORT=8123 node tools/page.mjs OUT page/overlap.js PART=menus|cards|hud ONLY=all SNAP=1   (TOUCH=1 for a phone)
// Nothing on the screen may lie over anything else. Measured, not looked at: every piece of text, button and gauge that shows.
//   menus  every screen, reached by pressing every button from the hub on, scrolled from top to bottom, with a new save and a full one
//   hud    every situation on the road (the scenes below), with the longest words each can hold
// ONLY=event,garage (menus) or ONLY=taxi,duel (hud): only those. SNAP=1: a picture of each thing found.
// PIECE=0 OF=4 SECS=50: a quarter of them, at most so many seconds (menus: for each save); run the pieces side by side.
// What it says: OVER one thing on another, CUT letters cut off, SPILL text past the edge of its own box, OFF past the edge of the screen,
// WIDE a panel that scrolls sideways. Prints a table; the last line has the count.
const only = /^ON.Y$/.test('ONLY') ? 'all' : 'ONLY',
  snaps = 'SNAP' === '1',
  { LOT_IDS } = await import('./js/lot.js'),
  STORY = await import('./js/story.js'),
  K = await import('./js/career.js');
window.keepui = true;
for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title,#toast,#touch')) s.remove();
// everything can be found by elementsFromPoint, nothing is half way through a fade
document.head.append(
  Object.assign(document.createElement('style'), { textContent: '*{transition:none!important}body.probe *{pointer-events:auto!important}' }),
);
await document.fonts.ready;
for (const f of ['Chakra Petch', 'Dela Gothic One', 'DotGothic16', 'Zen Kaku Gothic New']) await document.fonts.load(`16px "${f}"`, 'Aあ');

// ---------------------------------------------------------------- the detector
const name = e => {
    const own = e.id ? '#' + e.id : e.dataset?.k ? `[${e.dataset.k.replace(/([-:]).*/, '$1*')}]` : typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : e.tagName.toLowerCase();
    return own;
  },
  path = e => {
    const up = [];
    for (let n = e; n && n !== document.body && up.length < 3; n = n.parentElement) if (n === e || n.id || n.className) up.unshift(name(n));
    return up.join(' > ');
  },
  cross = (a, b) => ({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) }),
  rect = r => ({ l: r.left, t: r.top, r: r.right, b: r.bottom }),
  solid = e => {
    const c = getComputedStyle(e),
      m = c.backgroundColor.match(/[\d.]+/g)?.map(Number) || [0, 0, 0, 0];
    return (m.length < 4 ? 1 : m[3]) > 0.6 || c.backgroundImage !== 'none';
  };
function scan() {
  const W = innerWidth,
    H = innerHeight,
    found = [],
    things = [];
  for (const a of document.getAnimations()) {
    const end = a.effect?.getComputedTiming().endTime;
    if (!Number.isFinite(end)) continue;
    // an entrance is over, a message that comes and goes is in its middle
    try {
      if (end > 1000) (a.pause(), (a.currentTime = end * 0.45));
      else a.finish();
    } catch {}
  }
  // .stk-seal: the picture of a stamp has an empty margin, and its name and "New" stand in it by design
  const visit = (e, clip, see) => {
    const c = getComputedStyle(e);
    if (c.display === 'none' || e.matches('#view, #intro, .gps-canvas, .stk-seal, .st-room') || e.tagName === 'SCRIPT' || e.tagName === 'STYLE' || e.tagName === 'OPTION') return;
    see *= +c.opacity;
    if (see < 0.15) return;
    const box = rect(e.getBoundingClientRect()),
      cutX = c.overflowX !== 'visible',
      cutY = c.overflowY !== 'visible',
      fixed = c.position === 'fixed',
      shows = c.visibility !== 'hidden';
    if (c.clipPath !== 'none' && box.r - box.l < 3) return;
    if (fixed) clip = { l: 0, t: 0, r: W, b: H };
    if (shows) {
      const words = [...e.childNodes].filter(n => n.nodeType === 3 && n.data.trim());
      if (words.length) {
        const range = document.createRange(),
          size = parseFloat(c.fontSize);
        for (const n of words) {
          range.selectNodeContents(n);
          for (const q of range.getClientRects()) {
            if (q.width < 2) continue;
            // the letters themselves, not the line they stand on
            const mid = (q.top + q.bottom) / 2,
              letters = { l: q.left, r: q.right, t: mid - size * 0.36, b: mid + size * 0.36 },
              seen = cross(letters, clip);
            if (seen.r - seen.l < 2 || seen.b - seen.t < 2) continue;
            things.push({ e, kind: 'text', ...seen, full: letters, words: n.data.trim().slice(0, 40) });
            if (letters.r > W + 1 || letters.l < -1 || letters.b > H + 1 || letters.t < -1) if (seen.r > W - 1 || seen.l < 1 || seen.b > H - 1 || seen.t < 1) found.push(['OFF', path(e), n.data.trim().slice(0, 40)]);
          }
        }
        if (cutX && e.scrollWidth > e.clientWidth + 1 && c.overflowX === 'hidden' && !e.matches('input,textarea')) found.push(['CUT', path(e), e.textContent.trim().slice(0, 60)]);
        if (cutY && e.scrollHeight > e.clientHeight + size * 0.3 && c.overflowY === 'hidden' && e.clientHeight > 2) found.push(['CUT', path(e), e.textContent.trim().slice(0, 60)]);
      }
      if (e.matches('button,input,select,textarea,kbd,canvas,img,.hud-gauge,.hud-siren')) {
        const seen = cross(box, clip);
        if (seen.r - seen.l > 2 && seen.b - seen.t > 2) things.push({ e, kind: 'box', ...seen });
      }
      // a panel drawn over somebody else's words
      if (solid(e) && box.r - box.l > 12 && box.b - box.t > 8) {
        const seen = cross(box, clip);
        if (seen.r - seen.l > 4 && seen.b - seen.t > 4) things.push({ e, kind: 'panel', own: e.parentElement.matches('.cm-hud, #stage, #menus, .cm-pops'), ...seen });
      }
      if ((c.overflowX === 'auto' || c.overflowX === 'scroll') && c.overflowY !== 'visible' && e.scrollWidth > e.clientWidth + 2 && e.scrollHeight > e.clientHeight + 2) found.push(['WIDE', path(e), `${e.scrollWidth} in ${e.clientWidth}`]);
    }
    const inner = { ...clip };
    if (cutX) ((inner.l = Math.max(inner.l, box.l)), (inner.r = Math.min(inner.r, box.r)));
    if (cutY) ((inner.t = Math.max(inner.t, box.t)), (inner.b = Math.min(inner.b, box.b)));
    const folded = e.tagName === 'DETAILS' && !e.open; // only its first line is drawn
    for (const k of e.children) if (!folded || k.tagName === 'SUMMARY') visit(k, c.position === 'static' && !cutX && !cutY ? inner : inner, see);
  };
  // a window over the game is looked at alone
  visit([...document.querySelectorAll('dialog[open], #radio')].find(e => !e.hidden && e.getBoundingClientRect().width) || document.body, { l: 0, t: 0, r: W, b: H }, 1);
  // text past the edge of the box it is drawn in
  for (const q of things)
    if (q.kind === 'text') {
      let n = q.e;
      let rolls = false;
      while (n && n !== document.body && !solid(n) && parseFloat(getComputedStyle(n).borderLeftWidth) < 1) {
        if (getComputedStyle(n).overflowY !== 'visible') rolls = true; // what scrolls is cut at its own edge
        n = n.parentElement;
      }
      if (rolls || !n || n === document.body || getComputedStyle(q.e).position === 'absolute') continue;
      const b = n.getBoundingClientRect();
      if (b.width > 2 && (q.full.r > b.right + 2 || q.full.l < b.left - 2 || q.full.b > b.bottom + 3 || q.full.t < b.top - 3) && getComputedStyle(n).overflowX === 'visible') found.push(['SPILL', path(q.e) + ' out of ' + name(n), q.words]);
    }
  // one on the other
  document.body.classList.add('probe');
  for (let i = 0; i < things.length; i++)
    for (let j = i + 1; j < things.length; j++) {
      const a = things[i],
        b = things[j];
      if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e) || (a.kind === 'panel' && b.kind === 'panel' && !(a.own && b.own))) continue;
      const x = cross(a, b);
      if (x.r - x.l < 2.5 || x.b - x.t < 2.5) continue;
      const at = document.elementsFromPoint((x.l + x.r) / 2, (x.t + x.b) / 2),
        ia = at.findIndex(e => e === a.e),
        ib = at.findIndex(e => e === b.e);
      let how = 'OVER';
      const sheet = a.own && b.own ? null : a.kind === 'panel' ? a : b.kind === 'panel' ? b : null;
      if (sheet && (ia < 0 || ib < 0 || (sheet === a ? ia > ib : ib > ia))) continue; // it lies underneath
      if (ia >= 0 && ib >= 0) {
        // something solid between the two hides the lower one: all of it is a window over the game, part of it is a fault
        const lo = ia > ib ? a : b,
          hi = Math.min(ia, ib),
          wall = at.slice(0, Math.max(ia, ib)).find((e, k) => k >= hi && !e.contains(lo.e) && solid(e));
        if (wall) {
          const w = rect(wall.getBoundingClientRect());
          if (w.l <= lo.l + 1 && w.r >= lo.r - 1 && w.t <= lo.t + 1 && w.b >= lo.b - 1) {
            // hidden whole. A menu may do that to the road, a card on the road may not
            if (wall.closest('#menus > .cm-screen,dialog,#radio,#speed,.st') || (M.isOpen && veil()?.contains(wall))) continue;
            how = 'HIDES';
          }
          // rows that scroll under a bar that stays
          for (let n = wall; n && n !== document.body; n = n.parentElement) if (/sticky/.test(getComputedStyle(n).position)) how = '';
        }
      }
      if (!how) continue;
      const w = Math.round(x.r - x.l),
        h = Math.round(x.b - x.t);
      found.push([how, `${path(a.e)}${a.words ? ` "${a.words}"` : ''}  x  ${path(b.e)}${b.words ? ` "${b.words}"` : ''}`, `${w}x${h} at ${Math.round(x.l)},${Math.round(x.t)}`]);
    }
  document.body.classList.remove('probe');
  return found;
}
const out = [],
  told = new Map();
let shots = 0;
/** Look now. Each fault once, with the first places it was seen in */
async function look(where) {
  let fresh = false;
  for (const [how, what, more] of scan()) {
    const k = how + what.replace(/"[^"]*"/g, '""').replace(/\d+/g, '#');
    if (!told.has(k)) {
      fresh = true;
      told.set(k, { how, what, more, at: [where], n: 0 });
    }
    const t = told.get(k);
    t.n++;
    if (t.at.length < 3 && !t.at.includes(where)) t.at.push(where);
  }
  if (fresh && snaps) await photo('fault' + String(++shots).padStart(2, '0') + '-' + where.replace(/[^\w-]+/g, '_').slice(0, 60));
}
const M = D.menu(),
  car = C.career,
  radio = () => document.getElementById('radio'),
  veil = () => document.querySelector('#menus > .cm-screen');

// ================================================================ menus
if ('PART' === 'menus' || 'PART' === 'cards') {
  D.shot({ d: 0, s: 478 });
  car.pickStarter('tsubame');
  C.enterMode();
  C.E.shop(() => {});
  S.run = false;
  document.body.classList.remove('intro');
  document.body.classList.add('driving', 'camp', 'menu', 'ready');
  // the event's paper hangs a little askew: straight, the boxes round its words are the words
  document.head.append(Object.assign(document.createElement('style'), { textContent: '#menus .cm-panel{rotate:none!important}' }));
  const fresh = JSON.stringify(car.state),
    full = () => {
      Object.assign(car.state, { cash: 38765432, fans: 1234567 });
      for (const e of K.EVENTS) car.state.done[e.id] ||= { medal: ['gold', 'silver', 'bronze'][e.id.length % 3], best: 90 };
      for (const id of [...K.CAR_IDS, ...LOT_IDS]) if (!car.owns(id)) car.buyCar(id);
      car.state.cash = 38765432;
    };
  // what leaves the menus, or starts something
  const LEAVE = /^(road|resume|start|race|quit|casual|title|test|ending|speed|retry|travel|go|take|leave|watch|walk|dest|go-.*|again|skip|keep|account|full|ghost.*)$/;
  /** Every card and screen that opens from the road: [name, how to open it] */
  const cards = () => {
    const list = K.EVENTS.map(e => ['event ' + e.id, () => M.open('event', e.id)]),
      seen = new Set(),
      { SCENES, JOBS } = STORY,
      report = { t: 754, top: 312, out: 14, blocks: 6, spikes: 5, cost: 48250000, heat: 5, best: ['t', 'cost'] };
    for (const e of K.EVENTS) {
      const kind = e.type + (e.duty || ''); // the night patrols have four kinds of ending
      if (seen.has(kind)) continue;
      seen.add(kind);
      for (const won of [true, false])
        list.push([`results ${e.id} ${won ? 'won' : 'lost'}`, () => {
          const res = { place: won ? 1 : 5, time: won ? 61.23 : 999.9, score: e.duty === 'join' ? (won ? e.racers.length : 0) : won ? 999999 : 12, won, why: won ? undefined : 'Pulled over', lead: 12 };
          M.results(e, Object.assign({}, res, car.finish(e.id, res)));
        }]);
    }
    for (const id of ['garage', 'dealer', 'school', 'bar', 'rumours', 'messages', 'force', 'legends', 'starter', 'cups']) list.push([id, () => M.open(id)]);
    for (const heat of [1, 5]) list.push(['pulled ' + heat, () => M.open('pulled', { fine: 9000000, heat, hot: heat > 1, report: heat > 1 ? report : null })]);
    for (const id of Object.keys(SCENES)) list.push(['scene ' + id, () => M.open('scene', id)]);
    for (const j of [JOBS[0], JOBS.at(-1)]) for (const won of [true, false]) list.push(['job ' + won, () => M.results({ ...j, type: 'job' }, { won, cash: 1200000, fans: 4000, unlocked: [] })]);
    for (const id of Object.keys(K.RIVALS)) list.push(['slip ' + id, () => M.open('slip', id)]);
    for (const outcome of ['win', 'lose', 'off']) list.push(['slip ' + outcome, () => M.open('slipResult', { outcome, r: 'kenji' in K.RIVALS ? 'kenji' : Object.keys(K.RIVALS)[0], car: 'hakobi', mine: 'tsubame' })]);
    return list;
  };
  for (const save of ['new', 'full']) {
    car.replace(JSON.parse(fresh));
    if (save === 'full') full();
    const rich = JSON.stringify(car.state),
      done = new Set(),
      // where to begin: the pause menu, and with PART=cards what opens from the road
      queue = 'PART' === 'cards' ? cards().map((c, i) => [i, c]).filter(([i]) => i % OF === PIECE).map(([, c]) => Object.assign([], { root: c })) : [[]],
      cost = {};
    let n = 0;
    const until = performance.now() + SECS * 1000;
    while (queue.length && performance.now() < until) {
      // the map is slow to draw: last
      const quick = queue.findIndex(w => w[0] !== 'map'),
        way = queue.splice(Math.max(0, quick), 1)[0],
        t0 = performance.now();
      car.replace(JSON.parse(rich));
      M.close();
      if (radio() && !radio().hidden) radio().querySelector('button[aria-label*="lose"], .rd-close')?.click();
      const root = way.root;
      if (root) root[1]();
      else M.open('hub');
      let lost = false;
      for (const k of way) {
        const e = veil()?.querySelector(`[data-k="${CSS.escape(k)}"]`);
        if (!e || !M.isOpen) {
          lost = true;
          break;
        }
        e.click();
      }
      if (lost || !M.isOpen || !veil() || veil().hidden) continue;
      const screen = veil().dataset.screen;
      if (root) way.toString = () => way.join(' ');
      if (only !== 'all' && way.length && !only.split(',').some(o => screen === o || way.includes(o))) continue;
      const parts = [...veil().querySelectorAll('*')].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 3);
      if (document.querySelector('.gps-board')) await new Promise(k => requestAnimationFrame(() => requestAnimationFrame(k))); // the pins get their places just before the picture
      await look(`${save}:${root ? root[0] : screen}:${way.join('/')}`);
      n++;
      for (const e of parts)
        for (let y = e.clientHeight * 0.8, i = 0; y < e.scrollHeight - e.clientHeight * 0.2 && i < 12; y += e.clientHeight * 0.8, i++) {
          e.scrollTop = y;
          await look(`${save}:${root ? root[0] : screen}:${way.join('/')}`);
        }
      cost[screen] = (cost[screen] || 0) + performance.now() - t0;
      if (way.length < 5)
        for (const e of veil().querySelectorAll('button[data-k]')) {
          const k = e.dataset.k,
            key = screen + '/' + k;
          if (k === 'back' || k === 'radio' || LEAVE.test(k) || done.has(key) || e.getAttribute('aria-disabled') === 'true') continue;
          done.add(key);
          if (!root && (/^ev-/.test(k) || (way.length === 1 && !/^f-/.test(k))) && [...k].reduce((a, c) => (a * 31 + c.charCodeAt()) >>> 0, 7) % OF !== PIECE) continue;
          queue.push(Object.assign([...way, k], { root }));
        }
    }
    out.push(`${save} save: ${n} views, ${queue.length} left; ${Object.entries(cost).map(([k, v]) => k + ' ' + Math.round(v / 1000)).join(', ')} s`);
  }
  // the windows that open over a menu
  if ('PART' === 'menus' && PIECE === 0 && only === 'all')
    for (const [what, way] of [
      ['Save account', ['account']],
      ['Request', ['request']],
      ['How to play', ['settings', 'How to play']],
      ['radio', ['radio']],
    ]) {
      M.close();
      M.open('hub');
      for (const k of way) (veil().querySelector(`[data-k="${k}"]`) || [...veil().querySelectorAll('button')].find(b => b.textContent.startsWith(k)))?.click();
      await new Promise(k => setTimeout(k, 250));
      const w = [...document.querySelectorAll('dialog[open], #radio')].find(e => !e.hidden && e.getBoundingClientRect().width);
      if (w) await look('window:' + what);
      else out.push('ERROR window:' + what + ' did not open');
      if (snaps) await photo('window-' + way[0]);
      if (w?.close) w.close();
    }
  M.close();
}

// ================================================================ on the road
if ('PART' === 'hud') {
  const { EVENTS } = K,
    { LINES } = await import('./js/police-lines.js'),
    { WORST, fill } = await import('./js/police-radio.js'),
    T = await import('./js/taxi.js'),
    { ZONES } = await import('./js/zones.js'),
    { FINDS } = await import('./js/finds.js'),
    { chaseFacts } = await import('./js/chase-ui.js'),
    { bountyLines } = await import('./js/wanted-ui.js'),
    phone = matchMedia('(hover: none)').matches,
    $ = id => document.getElementById(id);
  D.shot({ d: 0, s: 478 });
  car.pickStarter('tsubame');
  Object.assign(car.state, { cash: 38765432, fans: 1234567 });
  C.enterMode();
  C.E.shop(() => {});
  S.run = true;
  document.body.classList.remove('intro', 'menu');
  document.body.classList.add('driving', 'camp', 'ready');
  // what one situation adds to what the game itself says
  const dress = h => C.school.dress(C.tdrive.dress(C.jump.dress(h))),
    show = more => {
      latest = more;
      const h = dress({ ...C.hud(), rate: 155 });
      if (h && more) for (const k in more) h[k] = more[k];
      if (more?.nitro) h.nitro = more.nitro + (fresh ^= 1) / 50; // the bar shows while it changes
      M.hud(h);
      M.hud(h);
    },
    skill = { skill: { points: 128450, mult: 5, left: 0.6, names: ['Near miss, head-on', 'Donut round a lamp', 'Drift'] } },
    nitro = { nitro: 0.7, tool: { name: 'Decoy flares', k: 0.4, ready: false } },
    police = (state, text = 'Stop here or lose them', sub = '300 m. Change lane late') => ({ police: { state, heat: 5, text, sub, k: 0.6 } }),
    pops = () => {
      M.pop('Shiokaze bridge speed trap: 312 km/h', 'cash');
      M.pop('New event: Twelve hundred metres of thunder');
    },
    noPops = () => document.querySelector('.cm-pops').replaceChildren(),
    /** An element another part of the game puts on the stage: shown with its longest words, hidden again */
    all = only === 'all' ? null : only.split(','),
    pause = ms => new Promise(k => setTimeout(k, ms));
  const stop = performance.now() + SECS * 1000;
  const waits = []; // pieces with no room, which js/aside.js holds back
  let latest = null,
    fresh = 0,
    left = 0,
    turn = 0,
    dareStep = null;
  const scene = async (id, f, after) => {
      if (all ? !all.some(o => id.startsWith(o)) : turn++ % OF !== PIECE && !/^(roam|guided)$/.test(id)) return;
      if (performance.now() > stop) return void left++;
      latest = null;
      try {
        await f();
        // guidance is worked out four times a second
        if (latest?.goal) for (let i = 0; i < 2; i++) (await pause(280), show(latest));
        await pause(180);
        show(latest); // js/aside.js looks six times a second
        for (const e of document.querySelectorAll('#stage .no-room')) if (e.getBoundingClientRect().width) waits.push(`${id}: ${e.id ? '#' + e.id : '.' + e.classList[0]}`);
        await look(id);
        if (snaps) await photo('hud-' + id);
      } catch (e) {
        out.push(`ERROR ${id}: ${e.message}`);
      }
      noPops();
      try {
        after?.();
      } catch {}
      // nothing of one situation stays for the next
      $('now').classList.remove('on');
      for (const e of document.querySelectorAll('#policeradio, #chasecard')) e.hidden = true;
      const map = document.querySelector('.hud-map');
      if (map) map.dataset.size = 'near';
    };
  const roam = (d = 0, s = 700, v = 25) => {
    C.roam();
    C.put(d, s, -2.1, v);
    step(0.4, { up: true });
  };
  roam();
  await scene('roam', () => show());
  await scene('roam-all', () => (show({ ...skill, ...nitro }), pops()));
  await scene('roam-wrong', () => show({ ...skill, ...nitro, wrongWay: true }));
  await scene('roam-shop', () => show({ ...skill, ...nitro, near: { name: 'Night Owl Tuning, Shimbashi', kind: 'garage' }, prompt: { key: 'Enter', text: 'Night Owl Tuning, Shimbashi' } }));
  await scene('roam-rival', () => show({ ...skill, ...nitro, prompt: { key: 'F', text: 'Flash your lights at Ryuji Kanzaki' } }));
  for (const size of ['wide', 'off', 'near']) await scene('roam-map-' + size, () => ((document.querySelector('.hud-map').dataset.size = size), show({ ...skill, ...nitro, ...police('chase') })));
  // the way to a place far off
  const goal = { road: 'pass', s: 3000, name: 'Tsukimi Pass, the lookout at the top' };
  await scene('guided', () => (show({ goal }), step(0.5), show({ goal }), step(0.5), show({ goal })));
  await scene('guided-all', () => (show({ goal, ...skill, ...nitro }), pops()));
  await scene('guided-police', () => show({ goal, ...skill, ...nitro, ...police('chase') }));
  for (const st of ['warn', 'chase', 'held', 'lose', 'hide', 'lock']) await scene('police-' + st, () => show({ ...skill, ...nitro, ...police(st) }));
  // js/hideouts-world.js: the way to a hiding place, in it with the button for the lamps, and up in the parking garage
  await scene('police-hideout-way', () => show({ ...skill, ...nitro, ...police('lose', 'Losing them', 'Hide on the right, 120 m') }));
  await scene('police-hideout-in', () => (document.body.classList.add('x-lamps'), show({ ...skill, ...nitro, ...police('hide', 'Losing them', 'Lights off (L)') })), () => document.body.classList.remove('x-lamps'));
  await scene('police-hideout-door', () => show({ ...skill, ...nitro, ...police('hide', 'They wait outside', 'Stay in here, 40 s') }));
  // the radio, with its longest words, and the report afterwards
  const longest = Object.values(LINES)
    .flat(3)
    .map(l => fill(typeof l === 'string' ? l : l.text || l.t || '', WORST))
    .sort((a, b) => b.length - a.length)[0];
  await scene('police-radio', () => {
    const tell = (C.chase.scanner.step(0), document.querySelector('#policeradio')) || Object.assign(document.createElement('div'), { id: 'policeradio', innerHTML: '<span></span>' });
    if (!tell.parentNode) $('menus').append(tell);
    tell.hidden = false;
    tell.firstChild.textContent = longest;
    show({ ...skill, ...nitro, ...police('chase') });
    pops();
  });
  await scene('police-radio-guided', () => show({ goal, ...skill, ...nitro, ...police('chase') }), () => ($('policeradio').hidden = true));
  // the damage chart (js/damagechart.js) with its longest name, with the Heat box, in a battle and on the way somewhere
  const hurt = { key: {}, name: 'Pursuit Special', id: 'Pursuit Special', size: null, harm: { engine: 0.8, frame: 0.5, front: 1, rear: 0.2, left: 0.4, right: 0.1, fl: 1, fr: 0.2, rl: 0, rr: 0, steering: 0.5, cooler: 0.3, heat: 0.8 } },
    damage = { foe: hurt, own: { ...hurt, key: {}, name: 'Your car', id: 'tsubame' }, bars: [], n: 0 };
  await scene('damage-police', () => (show({ ...skill, ...nitro, ...police('chase', 'Road block 400 m', 'Narrow gap right, spikes left'), damage }), pops()));
  {
    // every look of it (js/damagelook.js)
    const { CHOICES, choose } = await import('./js/damagelook.js');
    for (const [id] of [...CHOICES.chart.slice(1), CHOICES.chart[0]]) {
      choose('chart', id);
      await scene('damage-look-' + id, () => (show({ goal, ...skill, ...nitro, ...police('chase', 'Road block 400 m', 'Narrow gap right, spikes left'), damage }), pops()));
    }
  }
  await scene('damage-guided', () => show({ goal, ...skill, ...nitro, ...police('chase'), damage }));
  // tyres and brakes of real handling (js/real-ui.js), under the chart of your own car
  const tyres = { word: 'Traction control', level: 3, t: [90, 90, 150, 60], w: [0, 0, 0.5, 0], busy: [true, false, false, false], d: [500, 300], limit: 390 };
  await scene('damage-tyres', () => show({ goal, ...skill, ...nitro, ...police('chase'), damage, tyres }));
  // every warning lamp and the repair kit with its longest word (js/warnlamps.js), beside all of that
  const wreck = { ...hurt.harm, ...Object.fromEntries(['rl', 'rr', 'gearbox', 'brakes', 'damper', 'shaft', 'tank', 'wires', 'cooler', 'steering'].map(p => [p, 0.9])), fire: 0.5 },
    warn = { harm: wreck, part: 'damper', left: 2, k: 0 };
  await scene('damage-lamps', () => (show({ goal, ...skill, ...nitro, ...police('chase', 'Road block 400 m', 'Narrow gap right, spikes left'), damage, warn }), pops()));
  await scene('damage-lamps-tyres', () => show({ goal, ...skill, ...nitro, ...police('chase'), damage, tyres, warn: { ...warn, k: 0.5 } }));
  await scene('damage-lamps-alone', () => show({ ...skill, ...nitro, warn }));
  await scene('damage-lamps-race', () => {
    C.start('race2');
    C.mode = 'run';
    C.count = 0;
    show({ ...skill, ...nitro, damage, tyres, warn });
  });
  // the onboard computer (js/laptop.js) open beside all of it
  C.roam();
  const pc = D.menu().laptop,
    fault = () => {
      for (let i = 0; i < 10; i++) pc.tick(0.1, C, true, false);
      C.harm.fl = 0.6;
      C.harm.front = 0.4;
      C.harm.hit++;
      pc.tick(0.05, C, true, false);
    };
  await scene('damage-laptop', () => (fault(), show({ goal, ...skill, ...nitro, ...police('chase', 'Road block 400 m', 'Narrow gap right, spikes left'), damage, tyres, warn }), pops()));
  await scene('damage-laptop-alone', () => (fault(), show({ ...skill, ...nitro, warn: { ...warn, harm: C.harm, part: 'fl' } })));
  C.harm.fl = C.harm.front = 0;
  pc.tick(0.05, C, false, false);
  C.roam();
  // the tank and the pump at a petrol station (js/fuel-ui.js), with the longest words
  const pump = { level: 0.42, low: true, empty: false, fill: { brand: 'アカツキ石油', name: 'Akatsuki', kind: ['ハイオク', 'High octane'], litres: 72.4, yen: 12480, colour: '#ff4a2a' }, wait: null, line: { jp: 'ありがとうございました！', en: 'Mind the wet corners tonight.' } };
  await scene('fuel', () => show({ goal, ...skill, ...nitro, ...police('chase'), damage, tyres, fuel: { ...pump, fill: null, line: null } }));
  await scene('fuel-pump', () => show({ ...nitro, tyres, fuel: pump }));
  // on the reserve: the gauge's longest word, and the laptop open for as long as it lasts
  const spare = Object.create(C, { fuel: { value: { reserve: 0.6 } } }),
    thirst = (more, over) => (pc.tick(0.05, spare, true, false), show({ ...nitro, ...more, fuel: { ...pump, level: 0.05, reserve: true, fill: null, line: null, ...over } }));
  await scene('fuel-reserve', () => thirst({ goal, ...skill, ...police('chase'), damage, tyres }));
  await scene('fuel-reserve-alone', () => thirst());
  await scene('fuel-can', () => thirst({ prompt: { key: 'Enter', text: 'Call for a can, ¥5,000' } }, { level: 0, empty: true }));
  pc.tick(0.05, C, false, false);
  await scene('damage-tyres-alone', () => show({ ...nitro, tyres }));
  await scene('damage-alone', () => show({ ...skill, ...nitro, damage }));
  await scene('damage-battle', () => show({ ...nitro, damage: { ...damage, foe: { ...hurt, id: 'tsubame', name: 'Ryuji Kanzaki' } }, battle: { gap: -240, name: 'Ryuji Kanzaki', won: null } }));
  await scene('damage-race', () => {
    C.start('race2');
    for (let i = 0; i < 12 && C.mode !== 'run'; i++) step(0.5);
    step(2); // nobody has hit anybody while it says GO
    show({ ...skill, ...nitro, damage: { ...damage, foe: { ...hurt, id: 'gekko', name: 'Ryuji Kanzaki' } } });
    pops();
  }, () => roam());
  // battles
  const fight = { gap: -240, name: 'Ryuji Kanzaki', won: null };
  await scene('battle', () => show({ ...nitro, battle: fight }));
  await scene('battle-over', () => (show({ ...nitro, battle: { ...fight, won: true, cash: 1250000, fans: 4500, line: 'That is the first time anybody has seen the back of me from there. Good.' } }), pops()));
  // Gen
  await scene('gen', () => {
    show({ ...skill, ...nitro, ride: { min: 12, line: 'You brake with the wheel still turned. I will soften the front and see what you do about it.' } });
  }, () => (document.querySelector('.hud-gen').hidden = true));
  // zones
  for (const z of [ZONES.find(z => z.kind === 'drift') || ZONES[0], ZONES[0]].map(z => ({ ...z })))
    await scene('zone-' + z.kind, () => {
      C.zones.step(1 / 60);
      let l = document.querySelector('.zone-line');
      if (!l) {
        l = Object.assign(document.createElement('div'), { className: 'zone-line', innerHTML: '<small lang="ja"></small><b></b><span></span><i></i>' });
        document.querySelector('.cm-hud').append(l);
      }
      l.hidden = false;
      l.dataset.kind = z.kind;
      [z.jp, z.name, '128,450', 'three stars  best 128,900'].forEach((t, i) => (l.children[i].textContent = t));
      show({ goal, ...skill, ...nitro });
      pops();
    }, () => (document.querySelector('.zone-line').hidden = true));
  // cards that come by themselves in free roam, one at a time
  const free = { ...nitro };
  await scene('stamp', () => {
    const l = $('stampline') || $('menus').appendChild(Object.assign(document.createElement('div'), { id: 'stampline', innerHTML: '<span></span>' }));
    l.firstChild.textContent = 'Page complete: Mountain and garage  +¥150,000';
    l.hidden = false;
    show({ goal, ...free });
  }, () => $('stampline').remove());
  for (const guided of ['', '-guided'])
    await scene('place' + guided, () => {
      $('placecard')?.remove();
      $('menus').append(Object.assign(document.createElement('div'), { id: 'placecard', innerHTML: '<b lang="ja">中央自動車道</b><span>Chuo Expressway</span>' }));
      show({ ...(guided ? { goal } : {}), ...skill, ...free });
      pops();
    }, () => $('placecard').remove());
  for (const guided of ['', '-guided']) {
    const way = guided ? { goal } : {};
    for (const id of ['rumour', 'tip', 'mailnote'])
      await scene('card-' + id + guided, () => {
        // the card of a message is only made when the first one comes
        const e = $(id) || C.E.stage.appendChild(Object.assign(document.createElement('div'), { id, className: 'notice' }));
        if (id === 'rumour') C.finds.card?.show?.(FINDS[0]);
        if (!e.childElementCount)
          e.innerHTML =
            '<b>A word from the bar <small lang="ja">内緒の話</small></b><p>There is a locker behind the last warehouse on the bay, and nobody has asked for the key.</p><small>Look for a red lantern in the red circle on your map.</small>';
        e.hidden = false;
        show({ ...way, ...free });
      }, () => ($(id).hidden = true));
    await scene('card-dawn' + guided, () => {
      const e = $('dawn-note') || C.E.stage.appendChild(Object.assign(document.createElement('button'), { id: 'dawn-note', className: 'notice', innerHTML: '<b>Dawn times are open <small lang="ja">暁の部</small></b><p>Every event now has a target above gold. It is on the event card.</p>' }));
      e.hidden = false;
      show({ ...way, ...free });
    }, () => $('dawn-note').remove());
    await scene('card-sound' + guided, () => {
      const e = $('hearask') || C.E.stage.appendChild(Object.assign(document.createElement('div'), { id: 'hearask', innerHTML: '<b>Something far off <small lang="ja">遠鳴り</small></b><p>An engine, somewhere in the streets. Show sounds draws it as a soft glow on the side it comes from.</p><div><button type="button">Show sounds</button><button type="button">No need</button></div><small>You can change this in Settings.</small>' }));
      e.hidden = false;
      show({ ...way, ...free });
    }, () => $('hearask').remove());
    await scene('following' + guided, () => {
      const e = $('hearline') || C.E.stage.appendChild(Object.assign(document.createElement('div'), { id: 'hearline' }));
      e.innerHTML = '<small>Follow the sound, night 2 of 3</small><b>Louder now. It is on your left, behind the buildings</b><span><i style="width:60%"></i></span><button type="button">Stop</button>';
      e.hidden = false;
      show({ ...way, ...free, ...skill });
      pops();
    }, () => ($('hearline').hidden = true));
    await scene('nightline' + guided, () => {
      const e = $('nightline') || C.E.stage.appendChild(Object.assign(document.createElement('div'), { id: 'nightline' }));
      e.textContent = 'Chain 12,450 of 25,000. Enough. Keep it clean until it banks';
      e.hidden = false;
      show({ ...way, ...free, ...skill });
    }, () => $('nightline').remove());
    for (const law of [null, 'chase', 'lose'])
    await scene('dare' + (law ? '-' + law : '') + guided, () => {
      Object.assign(C.dares.force({ k: 'slide', level: 2 }), { t: 3, n: 700 });
      dareStep ||= C.dares.step;
      C.dares.step = () => {};
      C.dares.force({ k: 'two', level: 2 });
      $('dare').querySelector('b').textContent = 'Three slingshots out of a slipstream';
      $('dare').querySelector('.dr-mark').textContent = law ? '+¥3,520,000, 1,760 fans' : '+¥704,000, 352 fans';
      $('dare').querySelector('.dr-hot').textContent = law ? 'x5 pay' : '';
      $('dare').hidden = false;
      show({ ...skill, ...nitro, ...(law && police(law)) });
      pops();
    }, () => {
      C.dares.step = dareStep;
      C.dares.leave();
    });
    await scene('lesson' + guided, () => {
      localStorage.removeItem('mayonaka.lessons');
      const e = $('lesson'),
        [title, count] = e.querySelector('.top').children;
      title.textContent = 'Drift through a corner';
      count.textContent = '12 of 14';
      e.children[1].textContent = 'Space';
      e.children[2].textContent = 'Hold the handbrake as you turn in, then steer into the slide and keep the gas on until the car is straight again.';
      e.hidden = false;
      show({ ...way, ...free });
    }, () => ($('lesson').hidden = true));
  }
  // the tune's name, the frame counter and the disc
  await scene('song', () => {
    $('now').innerHTML = 'Sodium Lamp Avenue, last train version<small lang="ja">FM 76.1 ナトリウム灯通り</small>';
    $('now').classList.add('on');
    $('saving')?.classList.add('on');
    const f = document.querySelector('#fps, #corner > :first-child');
    if (f) ((f.hidden = false), (f.textContent = '144 FPS'));
    show({ ...skill, ...free });
  });
  await scene('song-guided', () => (show({ goal, ...skill, ...free, ...police('chase') }), pops()), () => $('now').classList.remove('on'));
  if (!phone) await scene('miniradio', () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Period', key: '.', bubbles: true }));
    show({ ...skill, ...free });
  });
  // every cluster there is
  for (const g of ['taxi', 'pods', 'vfd', 'moon', 'bay', 'pit', 'vu', 'std']) {
    await scene('gauge-' + g, () => {
      car.state.cars[car.state.current].gauge = { cluster: g, boost: 1, shift: 1 };
      D.gauges().tick(0.1, C.body, 'roam', true);
      show({ goal, ...skill, ...nitro, ...police('chase') });
      pops();
    });
  }
  // the taxi: somebody at the kerb, talking, riding
  await scene('taxi', () => {
    const e = Object.assign(document.createElement('div'), { id: 'taxi', className: 'talk', innerHTML: '<div><b>Tomoko Aizawa</b><p>Could you take the long way round, by the water? I would like to see the bridge once more.</p><small>急  Tsukimi Pass, the tea house · Gently, by Shiokaze Parking</small></div>' });
    e.dataset.test = 1;
    C.E.stage.append(e);
    show({ goal, ...skill, ...free });
    // it places itself below what is there, as settle() in js/taxi-ui.js does
    const base = C.E.stage.getBoundingClientRect();
    let top = 8;
    const me = e.getBoundingClientRect();
    for (const r of [...document.querySelectorAll('.gps-card, .hud-money, .hud-map, .hud-law, #dash, #more')].filter(x => getComputedStyle(x).visibility !== 'hidden').map(x => x.getBoundingClientRect()).filter(r => r.width && r.top < base.height / 3).sort((a, b) => a.top - b.top))
      if (r.left < me.right && r.right > me.left && r.top < top + me.height + 4 && r.bottom > top - 4) top = r.bottom + 6;
    e.style.top = top + 'px';
  }, () => document.querySelector('#taxi[data-test]').remove());
  // the panel under the camera button, and its list of cameras
  await scene('panel', () => (show({ goal, ...free }), $('more').click()), () => document.body.classList.contains('panel') && $('more').click());
  // the report of a chase that is over, under everything else free roam may say
  await scene('chase-report', () => {
    const e = $('chasecard') || $('menus').appendChild(Object.assign(document.createElement('div'), { id: 'chasecard' }));
    e.replaceChildren(Object.assign(document.createElement('strong'), { textContent: 'Chase report 追跡記録' }), chaseFacts({ t: 754, top: 312, out: 14, blocks: 6, spikes: 5, cost: 48250000, heat: 5 }, ['t', 'cost'], phone), bountyLines({ b: 1284500, level: 3, was: 2, place: 12, total: 4200000, prizes: [{ text: 'Black plate frame, and better flares' }] }, phone));
    e.hidden = false;
    show({ goal, ...skill, ...nitro });
    pops();
  });
  // somebody else's car: choosing one, driving it
  const borrow = n => {
    C.E.busy = () => false; // the loop is off, and the first fade never ends
    for (let i = 0; i < 12 && !C.jump.on; i++) {
      roam(0, 500 + i * 110);
      step(4);
      if (!C.jump.begin()) continue;
      step(3);
      if (!C.jump.list?.length) C.jump.abort();
    }
    if (!C.jump.list?.length) throw Error(`nobody to change with: ${C.mode} idle ${C.idle} ${C.police.state} lesson ${C.E.lesson?.()} ${C.jump.phase}`);
    if (n) (C.jump.take(C.jump.list[0]), step(4));
    show();
    pops();
  };
  await scene('jump-choose', () => borrow(0), () => (C.jump.abort(), roam()));
  await scene('jump-drive', () => borrow(1), () => (C.jump.abort(), roam()));
  await scene('testdrive', () => {
    if (!C.tdrive.start('kagero') && !C.tdrive.start('momo')) throw Error('no test drive');
    step(3, { up: true });
    show();
    pops();
  }, () => (C.tdrive.finish(), M.close(), roam()));
  for (const id of ['b2', 'a4', 's2'])
    await scene('school-' + id, async () => {
      M.close();
      car.state.school = Object.fromEntries(['b', 'a'].flatMap(l => [1, 2, 3, 4, 5].map(n => [l + n, [1, 60]])));
      C.school.begin(id);
      if (!C.school.on) return void out.push(`school ${id}: not open with this save`);
      step(4, { up: true });
      show();
      pops();
    }, () => (C.school.quit(() => {}), M.close(), roam()));
  // one event of every kind, and those with something of their own on the screen
  const kinds = new Map();
  for (const e of EVENTS) {
    const k = [e.type, e.drag && 'drag', e.city && 'city', e.open && 'open', e.lead && 'tandem', e.to && 'to', e.boss && 'boss', e.shadow && 'shadow', e.legend && 'legend', e.road === 'pass' && 'pass', e.train && 'train', e.crowd && 'crowd', e.hot && 'hot', e.duty].filter(Boolean).join('-');
    if (!kinds.has(k)) kinds.set(k, e);
  }
  for (const [k, e] of kinds)
    await scene('run-' + k, () => {
      C.start(e.id);
      for (let i = 0; i < 12 && C.mode !== 'run'; i++) step(0.5);
      step(1.5, { up: true });
      show({ ...skill, ...nitro, ghost: { text: '+12.4', ahead: false } });
      pops();
    });
  // a hot pursuit race (js/hotrace.js) with its longest words, a rival out and the radio on top of it
  await scene('hot-block', () => {
    C.start('hot6');
    for (let i = 0; i < 12 && C.mode !== 'run'; i++) step(0.5);
    step(1.5, { up: true });
    show({ ...skill, ...nitro, ...police('chase', 'Road block 400 m', 'Narrow gap right, spikes left') });
    pops();
    const line = $('policeradio');
    if (line) ((line.firstChild.textContent = 'Akasaka 7: one of them has stopped. 確保.'), (line.hidden = false));
  }, () => ($('policeradio') && ($('policeradio').hidden = true), roam()));
  // the same down the mountain pass (js/passchase.js): at your rear corner, and far behind
  for (const [n, words, radio] of [
    ['corner', ['At your rear corner', 'Take the drain'], 'Akasaka 7: going for the right corner. Stay back.'],
    ['behind', ['Police chase', '1000 m behind you'], 'HQ: 至急. white Raiden, the pass, west.'],
  ])
    await scene('hot-pass-' + n, () => {
      C.start('hot7');
      for (let i = 0; i < 12 && C.mode !== 'run'; i++) step(0.5);
      step(1.5, { up: true });
      show({ ...skill, ...nitro, ...police('chase', ...words) });
      pops();
      const line = $('policeradio');
      if (line) ((line.firstChild.textContent = radio), (line.hidden = false));
    }, () => ($('policeradio') && ($('policeradio').hidden = true), roam()));
  // the police side: jammed, on the way to a call, and in a race with the longest words of each
  const beat = { lone4: ['11.7 km to Yamanashi', 'The yellow Falkner, 235 m', 'HQ: ... kssh ... ...'], call4: ['Rapid response, +104 s', '4.1 km to the clinic in Shinjuku', 'HQ: southwest on Yasukuni-dori. Keep going.'], join3: ['Stopped 5 of 6, silver 4', 'The black Tempesta, 420 m. 1200 m to the line', 'HQ: 確保. That one is ours. 6 more.'] };
  for (const [id, [head, say, radio]] of Object.entries(beat))
    await scene('beat-' + id, () => {
      C.start(id);
      for (let i = 0; i < 12 && C.mode !== 'run'; i++) step(0.5);
      step(1.5, { up: true });
      if (id === 'lone4') C.tools.mute = 5;
      Object.assign(C.job.view, { head, say });
      show({ ...skill, ...nitro });
      pops();
      const line = $('policeradio');
      if (line) ((line.firstChild.textContent = radio), (line.hidden = false));
    }, () => ($('policeradio') && ($('policeradio').hidden = true), roam()));
  roam();
  if (waits.length) out.push('Held back for want of room: ' + waits.join(' ; '));
  if (left) out.push(`${left} situations left out: no time`);
  if (turn) out.push(`${turn} situations in all`);
}

for (const t of [...told.values()].sort((a, b) => a.how.localeCompare(b.how) || b.n - a.n)) out.push(`${t.how.padEnd(6)}${String(t.n).padStart(5)}  ${t.what}  | ${t.more} | ${t.at.join(' ; ')}`);
out.push(told.size ? `${told.size} FAILED` : 'overlap: all right');
return out.join('\n');
