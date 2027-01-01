// Jump into traffic, in the game (campaign, free roam only): hold the key, the view rises over the street, you pick a car in the
// traffic, drop into a stranger's evening for a minute, and rise back to your own car, which has waited at the kerb with its hazards on.
// Rules and the save: jumpin.js. Words: jumpin-lines.js. Styles: jumpin.css.
// While one is on, campaign.js hands the whole step to this file: nothing that counts for your own car or career runs.
import { THREE, V3, Mesher, glowMaterial, nightMaterial, lean, clamp, lerp } from './kit.js';
import { ROAD, RING, DOWN, route } from './net.js';
import { TUN } from './road.js';
import { CAMS } from './cams.js';
import { clearView } from './city.js';
import { hull } from './crash.js';
import { nameOf } from './keys.js';
import * as J from './jumpin.js';

const { abs, min, max, cos, sin, sign, round, random, PI } = Math,
  wrap = a => Math.atan2(sin(a), cos(a)),
  ease = k => k * k * (3 - 2 * k),
  G = 9.81,
  TOUCH = () => matchMedia('(hover: none)').matches;
export const RISE = 0.8, // seconds up, and the same down
  HOLD = 0.4, // seconds the key is held before the view leaves the car
  SLOW = 0.3, // how fast the city goes while you choose
  SAY = 3.6; // seconds their last words stay before you rise again
const NEAR_HOME = 130; // metres: closer than this to your own car the view glides back, further off it cuts behind a fade
const BEHIND = 90, // metres of street from your own car within which cars can be chosen
  AHEAD_OF = 240;
const CAM_OK = ['chase', 'far', 'bumper', 'side', 'drone', 'cine', 'orbit'];
/** The pixel silhouettes on the tags: rectangles [x, y, w, h] on a grid of 24 by 12. 1 body, 0 glass */
const ICONS = {
  kei: [
    [3, 2, 16, 7, 1],
    [19, 5, 2, 4, 1],
    [5, 3, 5, 3, 0],
    [11, 3, 5, 3, 0],
    [17, 3, 3, 3, 0],
  ],
  taxi: [
    [8, 2, 8, 3, 1],
    [11, 0, 3, 2, 1],
    [2, 5, 20, 4, 1],
    [9, 3, 3, 2, 0],
    [13, 3, 2, 2, 0],
  ],
  saloon: [
    [7, 3, 9, 3, 1],
    [1, 6, 22, 3, 1],
    [8, 4, 3, 2, 0],
    [12, 4, 3, 2, 0],
  ],
  coupe: [
    [9, 3, 7, 3, 1],
    [3, 5, 18, 4, 1],
    [10, 4, 4, 2, 0],
  ],
  truck: [
    [8, 0, 16, 9, 1],
    [1, 2, 6, 7, 1],
    [2, 3, 4, 3, 0],
    [9, 2, 14, 1, 0],
  ],
  bus: [
    [1, 1, 22, 8, 1],
    [3, 3, 3, 3, 0],
    [7, 3, 3, 3, 0],
    [11, 3, 3, 3, 0],
    [15, 3, 3, 3, 0],
    [19, 3, 2, 3, 0],
  ],
  lorry: [
    [1, 1, 6, 8, 1],
    [2, 2, 4, 3, 0],
    [8, 6, 16, 3, 1],
    [9, 2, 15, 1, 1],
    [9, 4, 15, 1, 1],
  ],
  coach: [
    [0, 0, 24, 9, 1],
    [1, 2, 3, 4, 0],
    [5, 2, 18, 2, 0],
    [5, 6, 13, 1, 0],
  ],
};

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
};
function icon(kind, colour) {
  const c = mk('canvas', { width: 24, height: 12, className: 'jp-icon' }),
    g = c.getContext('2d');
  c.setAttribute('aria-hidden', 'true');
  for (const [x, y, w, h, body] of ICONS[kind]) {
    g.fillStyle = body ? colour : '#171126';
    g.fillRect(x, y, w, h);
  }
  g.fillStyle = '#f4efe4';
  for (const x of [4, 17]) g.fillRect(x, 9, 3, 3);
  return c;
}

/** E: what the campaign has from main.js; camp: the Campaign */
export function createJumpin(E, camp) {
  let phase = 'off', // rise, choose, drop, drive, done, out, home, land
    t = 0, // seconds in this phase
    held = 0, // the key, before the jump
    armed = false, // gas and brake count once they have been let go
    keys = {},
    own = null, // your car: {hero, di, road, s, lat, psi, from, nitro, cam}
    took = null, // the car in your hands: {t: its place in the pool, kind, person}
    run = null, // jumpin.js Run
    way = null, // {stops, gates, goal}
    sel = null,
    list = [], // cars that can be chosen: {t, kind, person, at}
    turn = 0, // how many drivers there have been: the two of a kind take turns
    last = null, // who drove last
    who = new Map(), // car -> person, for this choice
    say = { who: '', text: '', left: 0 },
    result = null,
    wait = 0; // until a fade has moved the car
  const view = { pos: V3(), look: V3(), fov: 55 },
    from = { pos: V3(), look: V3(), fov: 55 },
    aim = { pos: V3(), look: V3(), fov: 55 },
    anchor = { s: 0, face: 1, di: 0, road: '' }, // where the view rose from
    v = V3();
  let glide = 0; // metres the eye has moved up the street while choosing
  const S = E.S,
    state = () => camp.career.state,
    body = () => camp.body,
    faceOf = () => (cos(camp.body.psi) < 0 ? -1 : 1),
    calm = () => (E.calm ? 0.001 : RISE),
    pathOf = road => (ROAD[road].ring ? camp.paths[ROAD[road].di] : ROAD[road].path);

  // ---------------------------------------------------------------- may it be done
  /** Why not now: null when you may jump, words to say, or '' to say nothing */
  function why() {
    if (camp.mode !== 'roam') return '';
    if (camp.taxi?.riding) return 'Not with a passenger';
    if (camp.battle.on || camp.battle.shut) return 'Not in a battle';
    if (camp.police.state !== 'calm') return 'Lose the police first';
    if (!camp.idle || E.lesson?.() || camp.meet?.on || camp.finds?.busy || camp.door.busy || camp.slips.on || camp.rewind.on) return '';
    if (S.di > DOWN) return 'Not up here';
    if (camp.ramps.on) return 'Not on a slip road';
    if (inTunnel(camp.road, body().s, 25)) return 'Not in a tunnel';
    return null;
  }
  function inTunnel(road, s, extra = 0) {
    const R = ROAD[road];
    if (R.path.open) return false;
    const len = pathOf(road).len;
    return s < TUN + extra || s > len - TUN - extra;
  }

  // ---------------------------------------------------------------- what stands on the screen
  let ui = null;
  function build() {
    const stage = E.stage;
    if (ui || !stage) return ui;
    const veil = mk('div', { className: 'jp-veil' }),
      tags = mk('div', { className: 'jp-tags' }),
      head = mk(
        'div',
        { className: 'jp-head' },
        mk('b', { textContent: 'Whose night?' }),
        mk('small', { lang: 'ja', textContent: '誰の夜' }),
      ),
      card = mk('div', { className: 'jp-card' }),
      back = mk('button', { type: 'button', className: 'jp-back', textContent: 'Back to my car' }),
      choose = mk('div', { id: 'jumpin', hidden: true }, veil, tags, head, mk('div', { className: 'jp-foot' }, card, back)),
      line = mk('div', { id: 'jumpline', hidden: true }, mk('b'), mk('p')),
      ring = mk(
        'button',
        { type: 'button', id: 'jumpb', hidden: true },
        mk('b', { textContent: 'Jump' }),
        mk('small', { lang: 'ja', textContent: '乗り換え' }),
        mk('i'),
      );
    line.setAttribute('role', 'status');
    ring.setAttribute('aria-label', 'Hold to jump into traffic');
    back.onclick = () => phase === 'choose' && leave();
    // a tap anywhere near a car takes it
    choose.addEventListener('click', e => {
      if (phase !== 'choose' || e.target.closest('button')) return;
      const r = choose.getBoundingClientRect();
      let best = null,
        d = 90;
      for (const c of list) {
        const q = onScreen(c.at, r, 0);
        const k = q ? Math.hypot(q[0] - (e.clientX - r.left), q[1] - (e.clientY - r.top)) : 1e9;
        if (k < d) ((best = c), (d = k));
      }
      if (best) take(best);
    });
    let finger = null;
    const lift = e => {
      if (e.pointerId !== finger) return;
      finger = null;
      E.held.jump = false;
    };
    ring.addEventListener('pointerdown', e => {
      e.preventDefault();
      ring.setPointerCapture?.(e.pointerId);
      finger = e.pointerId;
      E.held.jump = true;
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) ring.addEventListener(n, lift);
    ring.addEventListener('contextmenu', e => e.preventDefault());
    stage.append(choose, line, ring);
    ui = { choose, tags, card, back, line, ring, made: new Map(), placed: 0 };
    return ui;
  }
  function onScreen(at, r, up) {
    v.copy(at);
    v.y += up;
    v.project(E.rig.cam);
    return v.z < 1 && abs(v.x) < 1.05 && abs(v.y) < 1.05 ? [((v.x + 1) / 2) * r.width, ((1 - v.y) / 2) * r.height] : null;
  }
  /** The button by the minimap (a phone), or the ring that fills while the key is held */
  function button(k) {
    const u = build();
    if (!u) return;
    const show = phase === 'off' && !E.busy() && (held > 0.06 || (TOUCH() && why() === null));
    u.ring.hidden = !show;
    if (!show) return;
    u.ring.style.setProperty('--k', k.toFixed(3));
    const holding = !TOUCH();
    u.ring.classList.toggle('mid', holding);
    if (holding) return void (u.ring.style.left = u.ring.style.top = u.ring.style.bottom = '');
    if (u.placed++ % 15) return;
    // among the player's own buttons, whichever hand and size they chose: in the gap between the two groups when there is one,
    // otherwise on top of the group that holds the arrows
    const stage = E.stage.getBoundingClientRect(),
      groups = [...document.querySelectorAll('#touch > div')]
        .map(d => {
          const all = [...d.children].map(c => c.getBoundingClientRect()).filter(r => r.width);
          return all.length && { l: min(...all.map(r => r.left)), r: max(...all.map(r => r.right)), t: min(...all.map(r => r.top)) };
        })
        .filter(Boolean)
        .sort((a, b) => a.l - b.l);
    if (groups.length < 2) return;
    const [a, b] = groups,
      w = u.ring.offsetWidth,
      h = u.ring.offsetHeight,
      gap = b.l - a.r,
      arrows = document.querySelector('#touch [data-hold="left"]')?.getBoundingClientRect().left < b.l ? a : b;
    let left, top;
    if (gap >= w + 16) {
      left = a.r + (gap - w) / 2 - stage.left;
      top = stage.height - h - 14;
    } else {
      left = (arrows === a ? a.l : b.r - w) - stage.left;
      top = arrows.t - stage.top - h - 10;
    }
    // the rewind button, wherever it has settled
    const rew = document.querySelector('#rewind:not([hidden])')?.getBoundingClientRect();
    if (rew?.width) {
      const x = rew.left - stage.left,
        y = rew.top - stage.top;
      if (x < left + w && x + rew.width > left && y < top + h && y + rew.height > top) {
        if (x + rew.width + 8 + w < b.l - stage.left) left = x + rew.width + 8;
        else top = y - h - 8;
      }
    }
    u.ring.style.left = round(left) + 'px';
    u.ring.style.top = round(top) + 'px';
    u.ring.style.bottom = 'auto';
  }
  function line(who, text, secs) {
    say = { who, text, left: secs };
  }
  function drawLine(dt) {
    say.left -= dt;
    const u = build();
    if (!u) return;
    // on a phone, while driving, what they say stands where the task does, so that nothing more lies over the road
    const show = say.left > 0 && !E.busy() && phase !== 'choose' && !(TOUCH() && (phase === 'drive' || phase === 'done'));
    u.line.hidden = !show;
    if (!show) return;
    const [b, p] = u.line.children;
    if (b.textContent !== say.who) b.textContent = say.who;
    if (p.textContent !== say.text) p.textContent = say.text;
    // a keyboard: low in the middle, where nothing is. A phone has its pedals there: below whatever is at the top already
    u.line.classList.toggle('low', !TOUCH());
    if (!TOUCH()) return void (u.line.style.top = '');
    const base = E.stage.getBoundingClientRect(),
      me = u.line.getBoundingClientRect();
    let top = base.top + 8;
    for (const e of document.querySelectorAll('.gps-card, .hud-money, .hud-map, .hud-race, .hud-job, #more, #hub')) {
      const r = e.getBoundingClientRect();
      if (
        r.width &&
        getComputedStyle(e).visibility !== 'hidden' &&
        r.top < base.top + base.height / 3 &&
        r.left < me.right &&
        r.right > me.left &&
        r.top < top + me.height + 4 &&
        r.bottom > top - 4
      )
        top = r.bottom + 6;
    }
    u.line.style.top = round(top - base.top) + 'px';
  }
  /** Out of each other's way: the nearest place for a tag of w by h that no other has, above, beside or below. x and y: its middle */
  function freeSpot(x, y, w, h, placed, r) {
    const xs = [x],
      ys = [y];
    for (const p of placed) {
      xs.push(p[0] - (p[2] + w) / 2 - 4, p[0] + (p[2] + w) / 2 + 4);
      ys.push(p[1] - (p[3] + h) / 2 - 4, p[1] + (p[3] + h) / 2 + 4);
    }
    let best = [x, y],
      far = Infinity;
    for (const a of xs)
      for (const b of ys) {
        const d = abs(a - x) + abs(b - y);
        if (d >= far || a < w / 2 + 4 || a > r.width - w / 2 - 4 || b < 44 + h / 2 || b > r.height - 190 + h / 2) continue;
        if (placed.some(p => abs(p[0] - a) < (p[2] + w) / 2 + 3 && abs(p[1] - b) < (p[3] + h) / 2 + 3)) continue;
        far = d;
        best = [a, b];
      }
    return best;
  }
  function chooser() {
    const u = build();
    if (!u) return;
    u.choose.hidden = phase !== 'choose';
    if (phase !== 'choose') return;
    const r = u.choose.getBoundingClientRect(),
      seen = new Set(),
      placed = [];
    // the chosen one first, so that it is the others that move out of its way
    for (const c of [...list].sort((a, b) => (a === sel ? -1 : b === sel ? 1 : a.far - b.far))) {
      seen.add(c.t);
      let tag = u.made.get(c.t);
      if (!tag) {
        const K = J.KINDS[c.kind];
        tag = mk('button', { type: 'button', className: 'jp-tag' }, icon(c.kind, K.colour), mk('span', { textContent: K.name }));
        tag.style.setProperty('--c', K.colour);
        tag.onclick = () => {
          const now = list.find(x => x.t === c.t);
          if (now) take(now);
        };
        u.tags.append(tag);
        u.made.set(c.t, tag);
      }
      const q = onScreen(c.at, r, 2 + J.KINDS[c.kind].tall);
      tag.hidden = !q;
      if (!q) continue;
      tag.classList.toggle('sel', c === sel);
      const w = tag.offsetWidth || 70,
        h = tag.offsetHeight || 30;
      const [x, y] = freeSpot(
        clamp(q[0], w / 2 + 4, r.width - w / 2 - 4),
        clamp(q[1] - h / 2 - 4, 60 + h / 2, r.height - 190),
        w,
        h,
        placed,
        r,
      );
      placed.push([x, y, w, h]);
      tag.style.transform = `translate(${round(x - w / 2)}px, ${round(y - h / 2)}px)`;
    }
    for (const [car, tag] of u.made)
      if (!seen.has(car)) {
        tag.remove();
        u.made.delete(car);
      }
    const key = sel ? sel.person.id : '';
    if (u.card.dataset.k !== key) {
      u.card.dataset.k = key;
      if (!sel) u.card.replaceChildren(mk('p', { textContent: 'Waiting for a car to come by' }));
      else {
        const p = sel.person,
          K = J.KINDS[sel.kind],
          done = state().jumps?.includes(p.id);
        u.card.replaceChildren(
          mk('h3', {}, mk('b', { textContent: p.who }), mk('span', { textContent: p.job })),
          mk('p', { textContent: p.task }),
          mk('small', {
            textContent:
              (done ? `Done before, ${J.FANS.again} fans. ` : `${J.FANS.first} fans. `) +
              (TOUCH() ? 'Tap a car to take it' : `${nameOf('left')} ${nameOf('right')} to choose, ${nameOf('go')} to take it`),
          }),
        );
        u.card.style.setProperty('--c', K.colour);
      }
    }
  }

  // ---------------------------------------------------------------- what stands in the street
  let marks = null;
  function lamps() {
    if (marks) return marks;
    const theirs = Math.random;
    let seed = 11;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // three.js names its things with it
    const glow = glowMaterial({ own: true }),
      solid = nightMaterial({ own: true }),
      ring = colour => {
        const m = new Mesher(),
          N = 28,
          p = (r, i) => [cos((i / N) * 2 * PI) * r, 0.06, sin((i / N) * 2 * PI) * r];
        for (let i = 0; i < N; i++) {
          m.set(colour, 1.5, 0, 0);
          m.quad(p(0.82, i), p(0.82, i + 1), p(1, i + 1), p(1, i), [0, 1, 1, 1]);
          m.set(colour, 0.35, 0, 0);
          m.quad(p(0.4, i), p(0.4, i + 1), p(0.82, i + 1), p(0.82, i), [0, 0.3, 1, 1]);
        }
        return m.mesh(glow);
      },
      beam = colour => {
        const m = new Mesher();
        m.set(colour, 0.5, 0, 0);
        for (const [x, z] of [
          [0.7, 0],
          [0, 0.7],
        ])
          m.quad([-x, 0.1, -z], [x, 0.1, z], [x, 9, z], [-x, 9, -z], [0, 1, 1, 0]);
        return m.mesh(glow);
      },
      under = {};
    for (const [k, K] of Object.entries(J.KINDS)) under[k] = { ring: ring(K.colour), beam: beam(K.colour) };
    // one pair of cones: a post each side with a lamp on it, and light on the road between
    const cone = () => {
      const g = new THREE.Group(),
        m = new Mesher(),
        l = new Mesher();
      m.set('#e8641c', 0.25, 0.3);
      m.box(0, 0, 0, 0.42, 0.08, 0.42);
      m.box(0, 0.08, 0, 0.2, 0.62, 0.2);
      l.set('#ffb54a', 2.6, 0, 0);
      for (const y of [0.74]) l.quad([-0.13, y, 0.11], [0.13, y, 0.11], [0.13, y + 0.2, 0.11], [-0.13, y + 0.2, 0.11], [0, 1, 1, 1]);
      l.quad([-0.13, 0.74, -0.11], [0.13, 0.74, -0.11], [0.13, 0.94, -0.11], [-0.13, 0.94, -0.11], [0, 1, 1, 1]);
      l.set('#ffb54a', 0.5, 0, 1);
      l.quad([-0.8, 0.03, 0.8], [0.8, 0.03, 0.8], [0.8, 0.03, -0.8], [-0.8, 0.03, -0.8]);
      g.add(m.mesh(solid), l.mesh(glow));
      return g;
    };
    const gates = [];
    for (let i = 0; i < 9; i++) gates.push([cone(), cone()]);
    const rings = [];
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Group();
      g.visible = false;
      E.scene.add(g);
      rings.push(g);
    }
    for (const g of gates.flat()) {
      g.visible = false;
      E.scene.add(g);
    }
    Math.random = theirs;
    return (marks = { under, rings, gates });
  }
  function drawRings() {
    const m = lamps();
    let i = 0;
    if (phase === 'choose')
      for (const c of list) {
        if (i >= m.rings.length) break;
        const g = m.rings[i++],
          U = m.under[c.kind],
          on = c === sel,
          r = (c.t.body || 4.5) / 2 + (on ? 0.9 + sin(t * 5) * 0.12 : 0.4);
        if (g.userData.kind !== c.kind) {
          g.userData.kind = c.kind;
          g.clear();
          g.add(U.ring.clone(), U.beam.clone());
        }
        g.visible = true;
        g.position.set(c.at.x, c.at.y - 1.2, c.at.z);
        g.children[0].scale.set(r, 1, r);
        g.children[1].visible = on;
      }
    for (; i < m.rings.length; i++) m.rings[i].visible = false;
  }
  function drawGates() {
    if (!marks && !way?.gates) return;
    const m = lamps(),
      gs = way?.gates || [];
    m.gates.forEach((pair, i) => {
      const g = gs[i],
        show = !!g && g.got == null && (phase === 'drop' || phase === 'drive') && ROAD[g.road].di === S.di;
      pair.forEach((c, side) => {
        c.visible = show;
        if (!show) return;
        const p = pathOf(g.road),
          lat = g.lat + (side ? 1 : -1) * (g.gap / 2 + 0.12),
          q = p.pos(g.s, lat, 0);
        c.position.set(q.x, q.y, q.z);
        c.rotation.y = -p.at(g.s).a;
        c.scale.setScalar(g === gs.find(x => x.got == null) ? 1.25 : 1);
      });
    });
  }
  /** The light on the ground where the next stop is (campaign.js marks) */
  function goalMark() {
    camp.spots = [];
    camp.near = null;
    E.fx.clearMarkers();
    E.forks?.show(S.di <= DOWN && !api.kept ? camp.road : null);
    const g = way?.goal;
    if (!g || way.gates || (phase !== 'drop' && phase !== 'drive') || ROAD[g.road].di !== S.di) return;
    const p = pathOf(g.road),
      at = p.at(g.s);
    E.fx.marker('jumpin', { pos: p.pos(g.s, -faceOf() * 6, 0), a: at.a, color: '#ffc24a', kind: 'race', on: 1 });
  }

  // ---------------------------------------------------------------- the view
  /** Over the street where you left your car, looking up it */
  function overhead(out, shift = 0) {
    const p = pathOf(anchor.road),
      tall = E.stage && E.stage.clientWidth / E.stage.clientHeight < 0.8,
      H = tall ? 46 : 27,
      back = tall ? 30 : 22,
      s = anchor.s + anchor.face * shift;
    out.pos.copy(p.pos(s - anchor.face * back, 0, H));
    out.look.copy(p.pos(s + anchor.face * (tall ? 46 : 44), 0, 0));
    out.fov = tall ? 58 : 54;
    return out;
  }
  /** Where the chase camera will stand behind the car the body is in now */
  function behind(out, kind) {
    const b = body(),
      p = camp.path,
      face = faceOf(),
      narrow = E.stage && E.stage.clientWidth / E.stage.clientHeight < 0.8 ? 1.22 : 1,
      K = kind ? J.KINDS[kind] : null,
      d = 7.1 * narrow + (K?.big || 0);
    out.pos.copy(p.pos(b.s - face * d, b.lat, 2.2 + (K?.tall || 0)));
    out.look.copy(p.pos(b.s + face * 1.4, b.lat, 0.98 + (K?.tall || 0) * 0.6));
    out.fov = 55;
    return out;
  }
  function blend(k) {
    view.pos.lerpVectors(from.pos, aim.pos, k);
    view.look.lerpVectors(from.look, aim.look, k);
    view.fov = lerp(from.fov, aim.fov, k);
  }
  const keep = () => {
    from.pos.copy(view.pos);
    from.look.copy(view.look);
    from.fov = view.fov;
  };
  const film = () => [view.pos, view.look, view.fov, 0];
  function go(next) {
    phase = next;
    t = 0;
  }

  // ---------------------------------------------------------------- your car, waiting
  const pose = {
    dt: 0,
    t: 0,
    speed: 0,
    kmh: 0,
    rpm: 900,
    steer: 0,
    brake: 0,
    indicator: 2,
    lights: true,
    rain: 0,
    pitch: 0,
    roll: 0,
    cam: 'chase',
    clock: '',
    freq: '',
  };
  function waiting(dt, s = own.s, lat = own.lat, psi = own.psi) {
    const h = own.hero,
      g = h.group,
      here = S.di === own.di;
    g.visible = here;
    if (!here) return;
    const path = camp.ramps.on ? camp.path : S.di < DOWN ? camp.paths[own.di] : ROAD[own.road].path,
      p = path.at(s);
    g.position.set(p.x + cos(p.a) * lat, p.y, p.z + sin(p.a) * lat);
    g.rotation.order = 'YXZ';
    g.rotation.set(0, -p.a - psi, 0);
    lean(g, path, s, lat, psi);
    Object.assign(pose, { dt, t: S.t, rain: S.rain, clock: pose.clock });
    h.update(pose);
    g.updateMatrixWorld();
  }

  // ---------------------------------------------------------------- the borrowed car
  const tilt = new THREE.Group(),
    group = new THREE.Group();
  group.add(tilt);
  const proxy = {
    id: 'jumpin',
    group,
    paints: [],
    anchors: {},
    specs: null,
    length: 4.4,
    mirror: null,
    pane: null,
    car: null,
    roll: 1,
    campaign() {},
    update(p) {
      if (!this.car) return;
      const b = body();
      // on its own springs (js/sway.js, which knows `roll`), its wheels on the road
      this.car.update({ dt: p.dt, speed: b.u, brake: p.brake, t: p.t, indicator: 0, pitch: p.pitch, roll: p.roll, heave: p.heave });
    },
  };
  function dimensions(len, wid, high) {
    proxy.length = len;
    const x = wid / 2 - 0.2,
      z = len / 2;
    proxy.specs = {
      tyreR: 0.32,
      wheels: [
        [-x, -len * 0.31],
        [x, -len * 0.31],
        [-x, len * 0.31],
        [x, len * 0.31],
      ],
      exhausts: [[x * 0.6, 0.3, z]],
      tail: [
        [-x, 0.8, z],
        [x, 0.8, z],
      ],
      head: [
        [-x, 0.7, -z],
        [x, 0.7, -z],
      ],
    };
    for (const k of ['cockpit', 'hood', 'bumper', 'wheel']) proxy.anchors[k] = V3(0, high, -z - 0.14);
  }

  // ---------------------------------------------------------------- starting
  function start() {
    const b = body(),
      face = faceOf(),
      road = camp.road,
      R = ROAD[road];
    camp.dropSkill(true); // what was earned in your own car is yours
    camp.written();
    camp.slideboost.lose();
    camp.clearRivals();
    camp.police.clear();
    camp.taxi.leave();
    camp.nightly.leave();
    camp.mail.leave();
    camp.rewind.clear();
    camp.count = null;
    // where your car will wait: at the kerb on its own side, a short roll on, and never in a crossing
    let s = b.s + face * min(14, b.speed * 0.35);
    for (const c of R.cross) if (abs(c.s - s) < 16) s = c.s - face * 16;
    if (!R.path.open) s = clamp(s, TUN + 4, pathOf(road).len - TUN - 4);
    const lat = -face * (7.75 - b.width / 2 - (S.di === DOWN ? 0.05 : -0.1));
    own = {
      hero: E.hero(),
      di: S.di,
      road,
      s,
      lat,
      psi: face > 0 ? 0 : PI,
      from: { s: b.s, lat: b.lat, psi: face > 0 ? wrap(b.psi) : PI + wrap(b.psi - PI), v: b.speed },
      nitro: b.nitro,
      cam: E.rig.i,
    };
    Object.assign(anchor, { s, face, di: S.di, road });
    from.pos.copy(E.rig.cam.position);
    from.look.copy(E.rig.look);
    from.fov = E.rig.fov;
    view.pos.copy(from.pos);
    view.look.copy(from.look);
    view.fov = from.fov;
    glide = 0;
    if (!CAM_OK.includes(E.rig.id)) E.rig.set(0);
    proxy.car = null;
    proxy.paints = own.hero.paints;
    proxy.roll = 1;
    dimensions(b.length, b.width, 0.6);
    E.lend(proxy);
    who = new Map();
    list = [];
    sel = null;
    way = null;
    run = null;
    result = null;
    say.left = 0;
    armed = false;
    keys = {};
    go('rise');
    E.P.whoosh?.(0, 1);
    E.P.duck?.(0.45);
    document.body.classList.add('jp-up');
    if (ui) ui.ring.hidden = true;
    goalMark();
  }

  // ---------------------------------------------------------------- choosing
  /** Cars on this street that can be had, nearest end first: from a little way behind your own to well up the road */
  function candidates() {
    const p = pathOf(anchor.road),
      at0 = p.pos(anchor.s, 0, 0),
      ahead = p.pos(anchor.s + anchor.face, 0, 0),
      fx = ahead.x - at0.x,
      fz = ahead.z - at0.z,
      out = [],
      done = state().jumps || [],
      taken = new Set();
    for (const c of E.traffic) {
      const kind = J.KIND_OF[c.ty.name];
      if (!c.on || c.taken || !kind || c.stun > 0 || c.cs?.arc) continue;
      const road = S.di === DOWN ? c.road : camp.road;
      if (!ROAD[road] || ROAD[road].di !== S.di || inTunnel(road, c.s, 15)) continue;
      if (S.di === DOWN && ROAD[road].cross.some(x => abs(x.s - c.s) < 13)) continue;
      const at = pathOf(road).pos(c.s, c.lat, 1.2),
        x = at.x - at0.x,
        z = at.z - at0.z,
        // how far up the street: round the loop it is counted along the road, which bends
        along = ROAD[road].di < DOWN ? (c.s - anchor.s) * anchor.face : x * fx + z * fz;
      if (along < -BEHIND || along > AHEAD_OF) continue;
      // downtown, a car round a corner is behind the houses
      if (S.di === DOWN && road !== anchor.road) {
        const eye = p.pos(anchor.s + anchor.face * (clamp(along - 40, -BEHIND, AHEAD_OF) - 22), 0, 0);
        if (abs(x * -fz + z * fx) > 70 || !clearView(eye.x, eye.z, at.x, at.z)) continue;
      }
      out.push({ t: c, kind, at, road, along, far: abs(along - 30) });
    }
    out.sort((a, b) => a.along - b.along);
    // the two of a kind take turns, and two cars of one kind on screen are not the same person
    for (const c of out) {
      let p = who.get(c.t);
      if (!p || p.kind !== c.kind || taken.has(p.id)) {
        p = J.personFor(c.kind, done, turn + taken.size, last);
        if (taken.has(p.id)) p = J.PEOPLE.find(q => q.kind === c.kind && q.id !== p.id);
        if (!p) continue; // the only driver of this kind sits in the other one
        who.set(c.t, p);
      }
      taken.add(p.id);
      c.person = p;
    }
    return out.filter(c => c.person);
  }
  function choose(dt) {
    list = candidates();
    const was = sel?.t;
    sel = list.find(c => c.t === was) || (list.length ? list.reduce((a, c) => (c.far < a.far ? c : a)) : null);
    const h = E.held,
      edge = k => !!h[k] && !keys[k];
    if (!h.gas && !h.brake && !h.jump) armed = true;
    let picked = null;
    if (sel && (edge('left') || edge('right'))) {
      const i = list.indexOf(sel) + (edge('right') ? 1 : -1);
      sel = list[(i + list.length) % list.length];
      E.P.sfx?.('count');
    }
    if (armed && sel && (edge('gas') || edge('jump'))) picked = sel;
    const cancel = armed && edge('brake');
    keys = { left: h.left, right: h.right, gas: h.gas, brake: h.brake, jump: h.jump };
    // the eye drifts up or down the street to whoever is chosen
    let want = sel ? clamp(sel.along - 45, -BEHIND, AHEAD_OF - 40) : 0;
    if (!ROAD[anchor.road].path.open) {
      const len = pathOf(anchor.road).len;
      want = clamp(want, ...[(TUN + 45 - anchor.s) * anchor.face, (len - TUN - 45 - anchor.s) * anchor.face].sort((a, b) => a - b));
    }
    glide += (want - glide) * (1 - Math.exp(-dt * 3));
    overhead(view, glide);
    if (picked) take(picked);
    else if (cancel) leave();
  }

  // ---------------------------------------------------------------- in
  function take(c) {
    if (phase !== 'choose' || !c.t.on) return false;
    const car = c.t,
      K = J.KINDS[c.kind],
      b = body(),
      road = S.di === DOWN ? car.road : camp.road,
      face = car.dir,
      speed = abs(car.v);
    if (!car.body) Object.assign(car, hull(car));
    car.on = false;
    car.taken = true; // the pool leaves it alone
    took = { t: car, kind: c.kind, person: c.person };
    turn++;
    last = c.person.id;
    tilt.add(car.o.group);
    car.o.group.position.set(0, 0, 0);
    car.o.group.rotation.set(0, 0, 0);
    car.o.group.visible = true;
    proxy.car = car.o;
    proxy.roll = K.roll;
    dimensions(car.body, car.wid, K.tall > 1 ? 1.5 : 0.65);
    if (S.di === DOWN && road !== S.road) E.setRoad(road);
    b.set(K.spec, car.wid, car.body);
    b.off = car.off * 1;
    b.place(car.s, car.lat, speed, wrap((face < 0 ? PI : 0) + (car.yaw || 0)));
    b.nitro = 0;
    took.speed = max(8, speed);
    took.lane = car.lane ?? car.lat;
    camp.passed = {};
    camp.lastG = null;
    camp.sync(0);
    plan();
    keep();
    go('drop');
    E.P.whoosh?.(0, 1);
    E.P.sfx?.('go');
    line(c.person.who, c.person.hi, 7);
    document.body.classList.remove('jp-up');
    goalMark();
    return true;
  }

  // ---------------------------------------------------------------- the way there
  /** A place about len metres on from {road, s, face}, without turning round: {road, s, len, legs} */
  function ahead(here, len) {
    const R = ROAD[here.road];
    if (R.di < DOWN) {
      // round the loop, keeping out of the tunnels
      let g = camp.G(R.di, here.s) + here.face * len,
        extra = len;
      for (let i = 0; i < 40; i++) {
        const [di, s] = camp.where(g);
        if (s > TUN + 40 && s < camp.paths[di].len - TUN - 40) return { road: RING[di], s, len: extra, face: here.face };
        g += here.face * 30;
        extra += 30;
      }
    }
    const all = [];
    for (const id in ROAD) {
      const Q = ROAD[id];
      if (Q.di !== DOWN || Q.ramp) continue;
      const a = Q.gated ? TUN + 40 : 30,
        z = Q.len - a;
      for (let s = a + random() * 30; s < z; s += 55) if (!Q.cross.some(c => abs(c.s - s) < 30)) all.push({ road: id, s });
    }
    let best = null,
      off = 1e9;
    for (let i = 0; i < 60 && all.length; i++) {
      const goal = all.splice((random() * all.length) | 0, 1)[0],
        r = route({ road: here.road, s: here.s, dir: here.face }, goal);
      if (!r || !r.legs.length) continue;
      const first = sign(r.legs[0].b - r.legs[0].a) || here.face,
        end = r.legs[r.legs.length - 1],
        miss = abs(r.len - len) + (first !== here.face ? 900 : 0);
      if (miss < off) {
        off = miss;
        best = { road: goal.road, s: goal.s, len: r.len, face: sign(end.b - end.a) || here.face };
        if (miss < len * 0.12) break;
      }
    }
    return best || { road: here.road, s: here.s + here.face * min(len, 300), len: min(len, 300), face: here.face };
  }
  /** Pairs of cones every so often along the way to `goal` */
  function cones(here, goal, n, opening) {
    const out = [],
      lay = (road, s, dir) => {
        const R = ROAD[road];
        if (inTunnel(road, s, 20) || R.cross.some(c => abs(c.s - s) < 30)) return false;
        const lat = -dir * (random() < 0.5 ? 2.1 : 5.4);
        out.push({ road, s, lat, gap: opening, got: null, side: null });
        return true;
      };
    let want = 90,
      gone = 0;
    if (ROAD[here.road].di < DOWN) {
      const g0 = camp.G(ROAD[here.road].di, here.s);
      for (; want < goal.len + 500 && out.length < n; want += 15) {
        const [di, s] = camp.where(g0 + here.face * want);
        if (lay(RING[di], s, here.face)) want += J.GATE_EVERY - 15;
      }
      return out;
    }
    const r = route({ road: here.road, s: here.s, dir: here.face }, goal);
    for (const leg of r?.legs || []) {
      const d = sign(leg.b - leg.a) || here.face,
        long = abs(leg.b - leg.a);
      for (; want <= gone + long && out.length < n; want += 15) if (lay(leg.road, leg.a + d * (want - gone), d)) want += J.GATE_EVERY - 15;
      gone += long;
    }
    return out;
  }
  function plan() {
    const b = body(),
      p = took.person,
      task = J.TASKS[p.id];
    let here = { road: camp.road, s: b.s, face: faceOf() },
      len = 0;
    const stops = [];
    way = { stops: null, gates: null, goal: null };
    if (p.rule === 'gates') {
      const opening = b.width + task.gap;
      let goal = null;
      for (let go = 0; go < 4 && (way.gates?.length || 0) < task.gates; go++) {
        goal = ahead(here, task.len + go * 120);
        way.gates = cones(here, goal, task.gates, opening);
      }
      const end = way.gates[way.gates.length - 1];
      len = max(400, (way.gates.length - 1) * J.GATE_EVERY + 90);
      way.goal = { road: end?.road || goal.road, s: end?.s ?? goal.s, name: p.stops[0] };
      run = new J.Run(p.id, len, way.gates.length);
      return;
    }
    const n = p.rule === 'stops' ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const at = ahead(here, task.len / n);
      stops.push({ road: at.road, s: at.s, name: p.stops[i] });
      len += at.len;
      here = at;
    }
    way.stops = stops;
    way.goal = stops[0];
    run = new J.Run(p.id, len, n);
  }

  // ---------------------------------------------------------------- driving it
  const eased = { steer: 0, gas: 0 };
  function hands(dt) {
    const i = camp.read(),
      K = J.KINDS[took.kind];
    // a big wheel takes a while to go round, and a heavy foot
    eased.steer += clamp(i.steer - eased.steer, -K.lag * dt * (i.steer * eased.steer < 0 ? 1.6 : 1), K.lag * dt);
    eased.gas += clamp(i.gas - eased.gas, -20 * dt, max(2.5, K.lag) * dt);
    return { ...i, steer: eased.steer, gas: eased.gas, nos: 0 };
  }
  /** Nobody's hands: along the lane at the speed it had, or coming to rest */
  function alone(speed, brake = 0) {
    const b = body(),
      face = faceOf(),
      err = wrap(b.psi - (face < 0 ? PI : 0)),
      lane = sign(took.lane) === -face ? took.lane : -face * 2.1;
    return {
      steer: clamp((lane - b.lat) * face * 0.1 - err * 2, -0.6, 0.6),
      gas: !brake && b.speed < speed ? 0.35 : 0,
      brake: b.u > 1 ? brake : 0,
      hand: 0,
      nos: 0,
    };
  }
  function physics(dt, inp) {
    const b = body(),
      env = {
        curve: s => camp.path.curve(s),
        half: camp.half(),
        wet: max(S.rain * (1 - S.tun), camp.seasons.wet()),
        draft: 0,
        manual: false,
      };
    camp.drive(dt, inp, env);
    if (b.hit) crash(b.hit.v, b.hit.side, 'wall', b.hit.z);
    camp.swap();
    camp.sync(dt);
  }
  function street(dt) {
    const lat = body().lat;
    camp.traffic(dt);
    camp.ramps.traffic(dt);
    camp.ramps.look();
    if (body().lat !== lat && !api.ghost) camp.shoved();
  }
  function crash(vv, side, what, z = -0.8) {
    const { rig, P } = E,
      b = body();
    if (vv > 1.2) {
      rig.shake = max(rig.shake, min(0.5, vv * (took && J.KINDS[took.kind].spec.mass > 5000 ? 0.06 : 0.045)));
      P.sfx?.(vv > 3.5 ? 'hit' : 'scrape', clamp(vv / 14, 0.25, 1));
    } else if (b.speed > 8 && !(S.t - (camp.scr || 0) < 0.16)) {
      camp.scr = S.t;
      P.sfx?.('scrape', 0.35);
    }
    if (phase !== 'drive' || !run) return;
    const before = run.load;
    run.knock(vv);
    if (run.load > before + 0.12 && say.left < 1) line(took.person.who, 'Itai! Careful with it.', 2);
  }
  function goals() {
    const b = body(),
      road = camp.road;
    if (way.gates) {
      let n = 0;
      for (const g of way.gates) {
        if (g.got != null || g.road !== road) continue;
        const side = sign(b.s - g.s);
        if (g.side != null && side !== g.side && abs(b.s - g.s) < 20) {
          // those before it that were never reached are lost
          for (const q of way.gates) {
            if (q === g) break;
            if (q.got == null) ((q.got = false), run.gate(false));
          }
          const off = abs(b.lat - g.lat),
            through = off <= (g.gap - b.width) / 2 + 0.12;
          g.got = through;
          run.gate(through);
          E.P.sfx?.(through ? 'count' : 'scrape', 0.5);
          if (!through && off < (g.gap + b.width) / 2 + 0.2) E.rig.shake = max(E.rig.shake, 0.12);
          n++;
        }
        g.side = side || g.side;
      }
      if (n) goalMark();
      return;
    }
    const g = way.goal;
    if (!g || g.road !== road || abs(b.s - g.s) > J.REACH) return;
    if (run.rule === 'stops' && b.speed > J.STOP_SPEED) return;
    run.arrive();
    if (!run.end) {
      way.goal = way.stops[run.done];
      E.P.sfx?.('bank');
      line(took.person.who, run.done === 1 ? 'Arigatou! Next one.' : 'One more. Ikou!', 3);
      goalMark();
    }
  }
  function finish(won, why) {
    const p = took.person;
    let fans = 0;
    if (won) {
      fans = J.pay(state(), p.id);
      camp.save();
      E.P.sfx?.('bank');
    } else E.P.sfx?.('deny');
    result = { id: p.id, won, why, fans, time: run.time, done: run.done, missed: run.missed, load: run.load };
    api.last = result;
    api.results.push(result);
    line(won ? `${p.who}  +${fans} fans` : p.who, why === 'left' ? 'Leaving? All right. I will manage.' : won ? p.win : p.lose, SAY + 3);
    way.goal = null;
    go('done');
    goalMark();
  }
  function hud() {
    if (!run) return '';
    const p = took.person;
    if (run.rule === 'care') return { say: p.task, bar: run.load, hot: run.load > 0.66 };
    if (run.rule === 'gates')
      return { say: `${run.done} through, ${run.missed} of ${run.task.miss} misses`, bar: null, hot: run.missed >= run.task.miss };
    if (run.rule === 'stops')
      return {
        say: `Stop at ${way.goal?.name || p.stops[p.stops.length - 1]}, ${min(run.done + 1, run.n)} of ${run.n}`,
        bar: null,
        hot: run.left < 12,
      };
    return { say: p.task, bar: null, hot: run.left < 10 };
  }

  // ---------------------------------------------------------------- out
  /** The car goes back into the traffic from where you leave it, doing what it was doing */
  function hand() {
    if (!took) return;
    const c = took.t,
      b = body(),
      face = faceOf();
    tilt.remove(c.o.group);
    E.scene.add(c.o.group);
    proxy.car = null;
    took = null;
    c.taken = false;
    if (camp.ramps.on || S.di > DOWN || !ROAD[camp.road] || !camp.mix.follow(c, camp.road)) return camp.drop(c);
    const lanes = face > 0 ? [-5.4, -2.1] : [2.1, 5.4],
      lane = camp.mix.lane(
        c,
        lanes.reduce((a, x) => (abs(x - b.lat) < abs(a - b.lat) ? x : a)),
      ),
      kmh = c.ty.kmh;
    Object.assign(c, {
      on: true,
      parked: false,
      s: b.s,
      lat: b.lat,
      lane,
      dir: face,
      v: face * max(0, b.along() * face),
      vl: b.across(),
      own: (kmh[0] + random() * (kmh[1] - kmh[0])) / 3.6,
      yaw: wrap(b.psi - (face < 0 ? PI : 0)),
      stun: 0,
      spin: 0,
      mad: 0,
      side: 9,
      brake: 0,
      mass: c.ty.mass || (c.len > 8 ? 9500 : c.len > 6 ? 5200 : c.len < 3.6 ? 850 : 1350),
      ...hull(c),
    });
    if (S.di === DOWN) {
      c.road = camp.road;
      if (c.cs) c.cs.road = null; // taken over afresh
    } else camp.poseCar(c, 0);
    c.o.group.visible = true;
  }
  function leave() {
    if (phase === 'off' || phase === 'out' || phase === 'home' || phase === 'land') return false;
    keep();
    if (took) {
      behind(from, took.kind);
      hand();
      Object.assign(anchor, { s: body().s, face: faceOf(), di: S.di, road: camp.road });
      if (inTunnel(anchor.road, anchor.s, 30)) anchor.s = clamp(anchor.s, TUN + 30, pathOf(anchor.road).len - TUN - 30);
      E.P.whoosh?.(0, 0.8);
    }
    way = null;
    run = null;
    list = [];
    go('out');
    document.body.classList.add('jp-up');
    goalMark();
    return true;
  }
  /** Your own car again, standing where you left it */
  function seat() {
    const b = body();
    E.lend(null);
    camp.fit(true);
    b.nitro = own.nitro;
    b.place(own.s, own.lat, 0, own.psi);
    camp.passed = {};
    camp.lastG = null;
    camp.sync(0);
  }
  /** It is over: everything as it was */
  function end() {
    go('off');
    const b = body(),
      nitro = own.nitro,
      cam = own.cam;
    own.hero.group.visible = true;
    own = null;
    E.rig.set(cam);
    camp.roam();
    b.nitro = nitro;
    E.P.duck?.(1);
    document.body.classList.remove('jp-up');
    if (ui) {
      ui.choose.hidden = true;
      ui.tags.replaceChildren();
      ui.made.clear();
    }
    held = 0;
    E.held.jump = false;
  }
  /** At once, with no show: the car goes somewhere else, the campaign is left, the save is changed */
  function abort() {
    if (phase === 'off') return;
    const seated = phase === 'home' && wait < 0;
    if (took) hand();
    camp.pace = 1;
    run = null;
    way = null;
    drawGates();
    drawRings();
    if (!seated && phase !== 'land') {
      // back to your own car first, wherever the view is
      api.moving = true;
      const to = own;
      E.lend(null);
      if (camp.ramps.on || S.di !== to.di || camp.road !== to.road) camp.put(to.di, to.s, to.lat, 0, to.road);
      seat();
      api.moving = false;
    }
    end();
    say.left = 0;
    drawLine(0);
  }

  // ---------------------------------------------------------------- one step
  function step(dt) {
    const real = dt / (camp.pace || 1);
    if (dt <= 0) return;
    if (camp.rewind.step(dt)) return; // it only ever says why not
    camp.nights.step(dt);
    t += real;
    camp.pace = phase === 'choose' ? SLOW : 1;
    const b = body();
    if (phase === 'rise') {
      const k = ease(min(1, t / calm())),
        f = own.from;
      const s = lerp(f.s, own.s, k),
        lat = lerp(f.lat, own.lat, k);
      b.place(s, lat, 0, lerp(f.psi, own.psi, k));
      camp.sync(dt);
      street(dt);
      waiting(dt, s, lat, b.psi);
      overhead(aim);
      blend(k);
      if (k >= 1) go('choose');
    } else if (phase === 'choose') {
      street(dt);
      waiting(real);
      camp.sync(dt);
      choose(real);
    } else if (phase === 'drop') {
      physics(dt, alone(took.speed));
      street(dt);
      waiting(dt);
      behind(aim, took.kind);
      const k = ease(min(1, t / calm()));
      blend(k);
      if (k >= 1) {
        go('drive');
        eased.steer = 0;
        eased.gas = 0;
        E.rig.snap = true;
      }
    } else if (phase === 'drive') {
      physics(dt, hands(dt));
      if (phase !== 'drive') return; // crash() or swap() may have ended it
      street(dt);
      waiting(dt);
      goals();
      run.step(dt, (b.r * b.u) / G, b.ax / G);
      if (run.end) finish(run.end.won, run.end.why);
    } else if (phase === 'done') {
      physics(dt, alone(0, 0.35));
      street(dt);
      waiting(dt);
      if (t > SAY) leave();
    } else if (phase === 'out') {
      // the view rises; the car you were in drives on below
      if (took) hand();
      b.u = b.w = b.r = 0;
      camp.sync(dt);
      street(dt);
      waiting(dt);
      overhead(aim);
      const k = ease(min(1, t / calm()));
      blend(k);
      if (k >= 1) home();
    } else if (phase === 'home') {
      // over to your own car: a glide when it is just down the street, behind a fade when it is not
      if (wait < 0) {
        camp.sync(dt);
        street(dt);
        waiting(dt);
        overhead(aim);
        const k = ease(min(1, t / calm()));
        blend(k);
        if (k >= 1) {
          keep();
          go('land');
        }
      }
    } else if (phase === 'land') {
      camp.sync(dt);
      street(dt);
      behind(aim, null);
      const k = ease(min(1, t / calm()));
      blend(k);
      if (k >= 1) {
        E.rig.snap = true;
        end();
        return;
      }
    }
    drawRings();
    drawGates();
    chooser();
    drawLine(real);
  }
  function home() {
    const b = body(),
      near = S.di === own.di && camp.road === own.road && abs(b.s - own.s) < NEAR_HOME;
    const back = () => {
      Object.assign(anchor, { s: own.s, face: cos(own.psi) < 0 ? -1 : 1, di: own.di, road: own.road });
      seat();
      wait = -1;
    };
    keep();
    go('home');
    if (near) return back();
    wait = 1;
    const move = () => {
      if (phase !== 'home') return;
      api.moving = true;
      const to = own;
      if (camp.ramps.on || S.di !== to.di || camp.road !== to.road) {
        E.lend(null);
        camp.put(to.di, to.s, to.lat, 0, to.road);
      } else camp.clearTraffic();
      back();
      api.moving = false;
      overhead(view);
      keep();
      go('land');
    };
    E.fade ? E.fade(move) : move();
  }

  const api = {
    moving: false, // it is this file that is putting the car somewhere
    results: [], // what has happened since the page was opened
    last: null,
    get on() {
      return phase !== 'off';
    },
    get phase() {
      return phase;
    },
    /** While this is true the body is nobody's: it touches nothing and nothing waits for it */
    get ghost() {
      return phase !== 'off' && phase !== 'drive' && phase !== 'done';
    },
    get film() {
      return phase !== 'off' && phase !== 'drive' && phase !== 'done' ? film : null;
    },
    get big() {
      return took ? J.KINDS[took.kind].big : 0;
    },
    /** A lorry or the night bus: not through the tunnels into the city */
    get kept() {
      return !!took && camp.mix.heavy(took.t);
    },
    get tall() {
      return took ? J.KINDS[took.kind].tall : 0;
    },
    get lent() {
      return phase !== 'off';
    },
    /** A camera that works in somebody else's car, i or the next one that does */
    cam(i) {
      const n = CAMS.length,
        d = (((i - E.rig.i) % n) + n) % n === n - 1 ? -1 : 1;
      i = ((i % n) + n) % n;
      while (!CAM_OK.includes(CAMS[i].id)) i = (i + d + n) % n;
      return i;
    },
    why,
    step,
    /** In free roam, before the jump: the key held down */
    watch(dt) {
      const want = !!E.held.jump;
      if (!want) {
        held = 0;
        api.spent = false;
      } else if (!api.spent) {
        const no = why();
        if (no !== null) {
          api.spent = true;
          if (no) {
            E.P.sfx?.('deny');
            E.pop(no, 'warn');
          }
          held = 0;
        } else if ((held += dt) >= HOLD) {
          held = 0;
          api.spent = true;
          return void start();
        }
      }
      button(min(1, held / HOLD));
      drawLine(dt);
    },
    /** For tests and the button: without the hold */
    begin() {
      if (phase !== 'off' || why() !== null) return false;
      start();
      return true;
    },
    cars: () => (phase === 'choose' ? (list = candidates()) : []),
    take,
    quit() {
      if (phase === 'drive') finish(false, 'left');
      else if (phase === 'choose' || phase === 'rise') leave();
      else if (phase === 'drop') leave();
    },
    abort,
    /** Enter. True when it has been dealt with */
    action() {
      if (phase === 'off') return false;
      if (phase === 'choose' && sel) take(sel);
      else if (phase === 'done') leave();
      return true;
    },
    crash,
    marks: goalMark,
    /** The HUD's state while it is on: what camp.hud() said, with what is yours taken out. null: show none */
    dress(h) {
      if (phase === 'off') return h;
      if (phase !== 'drive' && phase !== 'done') return null;
      const d = hud(),
        job = took && d ? { head: took.person.who, place: null, of: 1, good: false, marks: [], ...d } : null;
      if (job && TOUCH() && say.left > 0) job.say = '“' + say.text + '”';
      return {
        ...h,
        mode: 'run',
        type: null,
        head: '',
        lap: '',
        job,
        place: null,
        of: 1,
        time: phase === 'drive' && run ? run.left : null,
        progress: null,
        par: null,
        count: null,
        nitro: null,
        dry: false,
        goal: way?.goal || null,
        ride: null,
        police: null,
        battle: null,
        duel: null,
        strip: null,
        spill: null,
        drift: null,
        skill: null,
        near: null,
        prompt: null,
        ghost: null,
        train: null,
        slide: null,
        wrongWay: false,
        map: h.map && { ...h.map, rivals: [], course: null },
      };
    },
    // for tests
    get run() {
      return run;
    },
    get way() {
      return way;
    },
    get took() {
      return took;
    },
    get own() {
      return own;
    },
    get list() {
      return list;
    },
  };
  return api;
}
