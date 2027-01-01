// The paint shop screen (menu screen 'livery'): ready-made designs, two-tone and stripes, a number, up to six stickers and
// the code to share a design. Every change is saved at once and costs nothing. On the car itself a sticker can be dragged,
// and two fingers change its size; all of it also works with buttons.
import * as L from './livery.js';
import { STICKERS, raster } from './stickers.js';
import { kept } from './fanclub.js';
import { has as won } from './wanted.js';
import { PAINTS } from './fleet.js';
import { findOf } from './finds.js';
import { ownLook } from './myths-ui.js';

const TABS = [
  ['designs', 'Designs'],
  ['body', 'Body'],
  ['number', 'Number'],
  ['stickers', 'Stickers'],
  ['code', 'Code'],
];
/** A name for the camera of js/workshop.js */
const LOOK_AT = ['left', 'right', 'top'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** How far one press of a move button goes, in the 0 to 255 of a view */
const STEP = [
  [5, 10],
  [5, 10],
  [8, 4],
];

export function liveryScreen(kit) {
  const { h, button, panel, career, act, render, sound, say, preview, top } = kit;
  let id = null,
    tab = 'designs',
    pick = -1, // the sticker being placed
    adding = false,
    undo, // the design before the last whole change: a list, or null for none
    note = '',
    typed = '';

  const list = () => career.state.cars[id]?.design || null;
  const design = () => (list() && L.unpack(list())) || L.blank();
  const save = (next, msg) => {
    const r = career.setDesign(id, next);
    if (!r.ok) return false;
    act('changed');
    if (msg) say(msg);
    render();
    return true;
  };
  /** Change the design by fn and keep it */
  const edit = (fn, msg) => {
    const d = design();
    fn(d);
    sound('ok');
    note = '';
    save(L.pack(d), msg);
  };
  /** A whole new design over the old one, which can be had back */
  const replace = (next, msg) => {
    undo = list() && [...list()];
    pick = -1;
    sound('buy');
    note = msg;
    save(next, msg);
  };

  // ---------- pieces ----------
  const toggle = (label, on, fn, key, props = {}) => button(label, fn, { 'data-k': key, 'aria-pressed': String(on), ...props });
  const set = (legend, cls, kids) => h('fieldset', {}, h('legend', { text: legend }), h('div', { class: cls }, kids));
  const swatches = (legend, chosen, fn, key, own) =>
    set(
      legend,
      'lv-colours',
      [
        own ? toggle(h('span', { text: 'Own' }), chosen === 0, () => fn(0), key + 'own', { 'aria-label': legend + ': its own' }) : null,
        ...L.COLOURS.map(([name, hex], i) => {
          const n = own ? i + 1 : i;
          return toggle(h('i', { style: 'background:' + hex }), chosen === n, () => fn(n), key + i, { 'aria-label': `${legend}: ${name}` });
        }),
      ].filter(Boolean),
    );
  const choices = (legend, names, chosen, fn, key) =>
    set(
      legend,
      'lv-choices',
      names.map((name, i) => toggle(name, chosen === i, () => fn(i), key + i)),
    );
  const canvas = (w, hh, draw, cls = '') => {
    const c = h('canvas', { width: w, height: hh, class: cls, 'aria-hidden': 'true' });
    draw(c.getContext('2d'));
    return c;
  };
  const icon = (i, col = 0) =>
    canvas(72, 56, g => {
      const r = raster(i),
        s = STICKERS[i],
        ink = [null, L.COLOURS[col ? col - 1 : s.m][1], L.COLOURS[0][1], L.INK, L.COLOURS[s.a][1], L.COLOURS[s.b][1]],
        x0 = (72 - r.w) >> 1,
        y0 = (56 - r.h) >> 1;
      for (let y = 0; y < r.h; y++)
        for (let x = 0; x < r.w; x++) {
          const p = r.px[y * r.w + x];
          if (p) ((g.fillStyle = ink[p]), g.fillRect(x0 + x, y0 + y, 1, 1));
        }
    });

  /** The ready-made designs, with the police one once wanted level 10 has given it (js/wanted.js) */
  const presets = () => (won(career.state, 'design') ? [...L.PRESETS, L.POLICE] : L.PRESETS);
  // a small side view of this very car, for the ready-made designs
  const thumbs = new Map();
  function thumb(n) {
    const S = act('paintKit').hero().parts.S,
      look = career.state.cars[id].look,
      own = findOf(id)?.paint || ownLook(id)?.paint,
      paint = own && !look.paint ? own.hex : PAINTS[look.paint].hex,
      key = id + paint + n;
    let c = thumbs.get(key);
    if (c) return c;
    const out = new Uint32Array(512 * 512);
    L.paint(L.unpack(presets()[n].d), S, out);
    c = canvas(256, 64, g => {
      const X = z => (z + 2.5) * 51.2,
        Y = y => (1.35 - y) * 51.2,
        body = new Path2D();
      body.moveTo(X(S.ZF), Y(0.2));
      for (let z = S.ZF; z <= S.ZR + 0.01; z += 0.1) body.lineTo(X(z), Y(S.Y(Math.min(z, S.ZR))));
      body.lineTo(X(S.ZR), Y(0.2));
      for (const q of [...S.axles].reverse()) body.arc(X(q), Y(0.2), S.arch * 51.2, 0, Math.PI, true);
      body.closePath();
      g.fillStyle = paint;
      g.fill(body);
      const art = document.createElement('canvas');
      art.width = 512;
      art.height = 128;
      art.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(out.buffer, 0, 512 * 128 * 4), 512, 128), 0, 0);
      g.save();
      g.clip(body);
      g.imageSmoothingEnabled = false;
      g.drawImage(art, 0, 0, 256, 64);
      g.restore();
      // glass and roof
      const G = S.g;
      g.fillStyle = '#1b2233';
      g.beginPath();
      g.moveTo(X(G.zb[0]), Y(S.Y(G.zb[0])));
      g.lineTo(X(G.zt[0]), Y(G.yt(G.zt[0])));
      g.lineTo(X(G.zt[1]), Y(G.yt(G.zt[1])));
      g.lineTo(X(G.zb[1]), Y(S.Y(G.zb[1])));
      g.fill();
      g.strokeStyle = paint;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(X(G.zt[0]), Y(G.yt(G.zt[0])));
      g.lineTo(X(G.zt[1]), Y(G.yt(G.zt[1])));
      g.stroke();
      for (const q of S.axles) {
        for (const [r, col] of [
          [0.31, '#0b0a10'],
          [0.19, '#9aa0b4'],
          [0.05, '#2a2c38'],
        ]) {
          g.fillStyle = col;
          g.beginPath();
          g.arc(X(q), Y(0.31), r * 51.2, 0, 7);
          g.fill();
        }
      }
    });
    thumbs.set(key, c);
    return c;
  }

  // ---------- the thing being placed ----------
  const item = d => (tab === 'number' ? d.num : tab === 'stickers' && !adding ? d.st[pick] : null);
  const itemIn = (d, fn) =>
    edit(e => {
      const x = item(e);
      if (x) fn(x, e);
    });
  /** The same place on the car, seen from the other side */
  const across = s => ({
    ...s,
    view: 1 - s.view,
    u: 255 - s.u,
    turn: (16 - s.turn) & 15,
    flip: STICKERS[s.id].text ? 0 : 1 - s.flip, // a picture that points somewhere still points the same way
  });
  function controls(d) {
    const x = item(d),
      number = tab === 'number';
    if (!x) return null;
    const move = (dx, dy) =>
      itemIn(d, y => {
        const [sx, sy] = STEP[y.view];
        y.u = clamp(y.u + dx * sx, 0, 255);
        y.v = clamp(y.v + dy * sy, 0, 255);
      });
    const pad = (label, name, fn, key, props) => button(label, fn, { 'data-k': key, 'aria-label': name, ...props });
    return [
      choices(
        number ? 'Where' : 'Side',
        number ? ['Both doors', 'Top'] : L.VIEWS,
        number ? +(x.view === 2) : x.view,
        n =>
          itemIn(d, y => {
            const view = number ? n * 2 : n;
            if (view === y.view) return;
            if (view === 2) Object.assign(y, { u: 128, v: 148 });
            else if (y.view === 2) Object.assign(y, { u: view ? 133 : 122, v: 150 });
            else Object.assign(y, across(y));
            y.view = view;
          }),
        'view',
      ),
      h('p', { class: 'cm-note', text: 'Drag it on the car. Two fingers change the size.' }),
      set('Place and size', 'lv-pad', [
        pad('◀', 'Move left', () => move(-1, 0), 'left'),
        pad('▲', 'Move up', () => move(0, -1), 'up'),
        pad('▼', 'Move down', () => move(0, 1), 'down'),
        pad('▶', 'Move right', () => move(1, 0), 'right'),
        pad('−', 'Smaller', () => itemIn(d, y => (y.size = Math.max(0, y.size - 1))), 'smaller'),
        pad('+', 'Bigger', () => itemIn(d, y => (y.size = Math.min(L.SIZES.length - 1, y.size + 1))), 'bigger'),
        pad('↺', 'Turn left', () => itemIn(d, y => (y.turn = (y.turn + 15) & 15)), 'ccw'),
        pad('↻', 'Turn right', () => itemIn(d, y => (y.turn = (y.turn + 1) & 15)), 'cw'),
      ]),
      number
        ? swatches('Number colour', x.col, n => itemIn(d, y => (y.col = n)), 'ncol')
        : swatches('Sticker colour', x.col, n => itemIn(d, y => (y.col = n)), 'scol', true),
      number
        ? null
        : h(
            'div',
            { class: 'lv-row' },
            button('Mirror', () => itemIn(d, y => (y.flip = 1 - y.flip)), { 'data-k': 'mirror' }),
            x.view < 2
              ? button(
                  'Copy to other side',
                  () =>
                    edit(e => {
                      e.st.push(across(e.st[pick]));
                      pick = e.st.length - 1;
                    }, 'Copied'),
                  { 'data-k': 'across', 'aria-disabled': d.st.length >= L.MAX_STICKERS ? 'true' : null, why: 'Six stickers at most' },
                )
              : null,
            button(
              'Remove',
              () => {
                adding = false;
                edit(e => {
                  e.st.splice(pick, 1);
                  pick = e.st.length - 1;
                }, 'Removed');
              },
              { 'data-k': 'remove' },
            ),
          ),
    ];
  }

  // ---------- the tabs ----------
  const tabs = {
    designs: () => [
      h(
        'div',
        { class: 'lv-designs' },
        presets().map((p, n) =>
          toggle(
            [thumb(n), h('span', {}, p.name, ' ', h('small', { lang: 'ja', text: p.jp }))],
            list()?.join() === p.d.join(),
            () => replace([...p.d], p.name + ' is on the car'),
            'preset' + n,
          ),
        ),
      ),
      h(
        'div',
        { class: 'lv-row' },
        list() ? button('Take it all off', () => replace(null, 'Plain paint again'), { 'data-k': 'clear' }) : null,
      ),
    ],
    body: d => [
      choices('Two-tone', won(career.state, 'design') ? L.TWO : L.TWO.slice(0, L.PATROL), d.two[0], n => edit(e => (e.two[0] = n)), 'two'),
      d.two[0] ? swatches('Second colour', d.two[1], n => edit(e => (e.two[1] = n)), 'twocol') : null,
      choices('Stripes', L.STRIPES, d.stripe[0], n => edit(e => (e.stripe[0] = n)), 'stripe'),
      d.stripe[0] && d.stripe[0] !== 8 ? swatches('Stripe colour', d.stripe[1], n => edit(e => (e.stripe[1] = n)), 'stripecol') : null,
    ],
    number(d) {
      const n = d.num;
      const enter = digit =>
        edit(e => {
          if (!e.num) e.num = { n: digit, style: 1, col: 0, view: 0, u: 122, v: 150, size: 3, turn: 0 };
          else {
            const next = e.num.n * 10 + digit;
            e.num.n = next > L.MAX_NUMBER ? digit : next;
          }
        });
      return [
        h('p', { class: 'lv-number', text: n ? String(n.n) : 'No number' }),
        set('Type up to three digits', 'lv-keys', [
          ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(k => button(String(k), () => enter(k), { 'data-k': 'digit' + k })),
          button('Erase', () => edit(e => e.num && (e.num.n = Math.floor(e.num.n / 10))), {
            'data-k': 'erase',
            'aria-disabled': n ? null : 'true',
          }),
          button('No number', () => edit(e => (e.num = null)), { 'data-k': 'nonumber', 'aria-disabled': n ? null : 'true' }),
        ]),
        n ? choices('Style', L.NUMBER_STYLES, n.style, k => itemIn(d, y => (y.style = k)), 'nstyle') : null,
        controls(d),
      ];
    },
    stickers(d) {
      pick = clamp(pick, d.st.length ? 0 : -1, d.st.length - 1);
      if (!d.st.length) adding = true;
      const full = d.st.length >= L.MAX_STICKERS;
      return [
        set(`On the car: ${d.st.length} of ${L.MAX_STICKERS}`, 'lv-placed', [
          ...d.st.map((s, i) =>
            toggle(
              icon(s.id, s.col),
              !adding && i === pick,
              () => {
                pick = i;
                adding = false;
                sound('ok');
                render();
              },
              'placed' + i,
              { 'aria-label': `${STICKERS[s.id].name}, ${L.VIEWS[s.view]}` },
            ),
          ),
          full
            ? null
            : toggle(
                h('span', { text: '+ Add' }),
                adding,
                () => {
                  adding = true;
                  sound('ok');
                  render();
                },
                'add',
              ),
        ]),
        adding && !full
          ? set(
              'Choose a sticker',
              'lv-stickers',
              STICKERS.map((s, i) =>
                s.prize && !(s.prize === 'wanted' ? won(career.state, 'sticker') : kept(career.state, s.prize))
                  ? null
                  : button(
                      icon(i),
                      () => {
                        adding = false;
                        edit(e => {
                          e.st.push({ id: i, view: 0, u: 122, v: 150, size: 3, turn: 0, flip: 0, col: 0 });
                          pick = e.st.length - 1;
                        }, s.name + ' added');
                      },
                      { 'data-k': 'sticker' + i, 'aria-label': s.name, title: s.name },
                    ),
              ),
            )
          : controls(d),
      ];
    },
    code() {
      const mine = L.encode(list() || []),
        out = h('textarea', { class: 'lv-code', readonly: true, rows: 3, 'aria-label': 'Code of this design' }),
        into = h('input', {
          class: 'lv-code',
          type: 'text',
          autocomplete: 'off',
          autocapitalize: 'characters',
          spellcheck: false,
          placeholder: 'Paste a code here',
          'aria-label': 'A design code',
        });
      out.value = mine;
      into.value = typed;
      into.addEventListener('input', () => (typed = into.value));
      const use = () => {
        const next = L.decode(into.value);
        if (!next) {
          sound('deny');
          note = 'That code does not work';
          say(note);
          return render();
        }
        typed = '';
        replace(next, 'The design is on the car');
      };
      return [
        set('Share this design', 'lv-share', [
          mine ? out : h('p', { class: 'cm-note', text: 'Nothing on the car yet.' }),
          mine
            ? button(
                'Copy the code',
                async () => {
                  try {
                    await navigator.clipboard.writeText(mine);
                    note = 'Copied';
                  } catch {
                    out.select();
                    note = 'Select the code and copy it';
                  }
                  say(note);
                  render();
                },
                { 'data-k': 'copycode' },
              )
            : null,
        ]),
        // Enter in the field sends the form: the menu keeps the key itself to itself
        set("A friend's design", 'lv-share', [
          h('form', { onsubmit: e => (e.preventDefault(), use()) }, into),
          button('Use this code', use, { 'data-k': 'usecode' }),
        ]),
      ];
    },
  };

  // ---------- on the car ----------
  const fingers = new Map();
  let drag = null; // {d, list index or 'num', du, dv, pinch, size}
  /** Where on the body a point of the screen is, in car space: {view, u, v}. Null off the paint */
  function hit(e) {
    const { THREE, camera, canvas: cv, hero } = act('paintKit'),
      car = hero(),
      r = cv.getBoundingClientRect(),
      ray = new THREE.Raycaster();
    ray.layers.enableAll(); // the player's car is drawn on a layer of its own
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    car.group.updateMatrixWorld(true);
    const meshes = [];
    car.parts.body.traverse(o => o.isMesh && o.visible && meshes.push(o));
    const first = ray.intersectObjects(meshes, false)[0];
    if (!first || first.object.material !== car.parts.skin) return null;
    const body = car.parts.body,
      p = body.worldToLocal(first.point.clone()),
      n = first.face.normal.clone().transformDirection(first.object.matrixWorld).transformDirection(body.matrixWorld.clone().invert()),
      ax = Math.abs(n.x),
      ay = Math.abs(n.y),
      az = Math.abs(n.z);
    const view = ax >= ay && ax >= az ? (p.x < 0 ? 0 : 1) : ay >= az * 0.7 ? 2 : p.x < 0 ? 0 : 1,
      byte = v => Math.round(clamp(v, 0, 1) * 255);
    if (view === 2) return { view, u: byte((p.x + 0.9375) / 1.875), v: byte((p.z + 2.5) / 5) };
    return { view, u: byte(((view ? -p.z : p.z) + 2.5) / 5), v: byte((1.35 - p.y) / 1.25) };
  }
  /** Put the dragged thing at a hit, and show it without saving yet */
  function place(at) {
    const x = drag.i === 'num' ? drag.d.num : drag.d.st[drag.i];
    if (drag.i === 'num') {
      // a number on the doors is measured from the nose, whichever side it was dragged on
      x.view = at.view === 2 ? 2 : 0;
      x.u = clamp((at.view === 1 ? 255 - at.u : at.u) + drag.du, 0, 255);
    } else {
      if (at.view !== x.view) {
        if (at.view !== 2 && x.view !== 2) Object.assign(x, across(x));
        drag.du = drag.dv = 0;
        x.view = at.view;
      }
      x.u = clamp(at.u + drag.du, 0, 255);
    }
    x.v = clamp(at.v + drag.dv, 0, 255);
    act('paintKit').hero().setDesign(L.pack(drag.d));
  }
  const apart = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
  const on = () => top()?.screen === 'livery' && (tab === 'number' || tab === 'stickers');
  const down = e => {
    if (!on()) return;
    if (!drag) {
      const d = design(),
        at = hit(e);
      if (!at) return; // off the car: the camera turns as ever
      // the sticker under the finger is taken up; else the chosen one comes to the finger
      let i = tab === 'number' ? 'num' : -1,
        du = 0,
        dv = 0;
      if (tab === 'number') {
        if (!d.num) return;
      } else {
        const [w, hh] = L.VIEW_SIZE[at.view];
        for (let k = d.st.length - 1; k >= 0 && i < 0; k--) {
          const s = d.st[k],
            dx = ((s.u - at.u) / 255) * w,
            dy = ((s.v - at.v) / 255) * hh;
          if (s.view === at.view && Math.hypot(dx, dy) < 22 * L.SIZES[s.size]) ((i = k), (du = s.u - at.u), (dv = s.v - at.v));
        }
        if (i < 0 && adding) return;
        if (i < 0) i = pick;
        if (i < 0) return;
        pick = i;
        adding = false;
      }
      drag = { d, i, du, dv, first: e.pointerId };
      place(at);
    }
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) {
      const x = drag.i === 'num' ? drag.d.num : drag.d.st[drag.i];
      drag.pinch = apart();
      drag.size = x.size;
    }
    e.target.setPointerCapture?.(e.pointerId);
    e.stopImmediatePropagation();
    e.preventDefault();
  };
  const moved = e => {
    if (!drag || !fingers.has(e.pointerId)) return;
    e.stopImmediatePropagation();
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size > 1) {
      const x = drag.i === 'num' ? drag.d.num : drag.d.st[drag.i],
        size = clamp(drag.size + Math.round(Math.log(apart() / Math.max(20, drag.pinch)) / Math.log(1.25)), 0, L.SIZES.length - 1);
      if (size !== x.size) {
        x.size = size;
        act('paintKit').hero().setDesign(L.pack(drag.d));
      }
      drag.pinched = true;
      return;
    }
    if (drag.pinched) return;
    const at = hit(e);
    if (at) place(at);
  };
  const up = e => {
    if (!fingers.delete(e.pointerId)) return;
    e.stopImmediatePropagation();
    if (fingers.size || !drag) return;
    const next = L.pack(drag.d);
    drag = null;
    sound('move');
    save(next);
  };
  let bound = false;
  const bind = () => {
    if (bound) return;
    bound = true;
    const cv = act('paintKit').canvas;
    cv.addEventListener('pointerdown', down, { capture: true });
    cv.addEventListener('pointermove', moved, { capture: true });
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, up, { capture: true });
  };

  return function screen(carId) {
    if (carId !== id) {
      id = carId;
      tab = 'designs';
      pick = -1;
      adding = false;
      undo = undefined;
      note = typed = '';
    }
    const d = design(),
      x = item(d);
    preview(id, null, null, x ? LOOK_AT[x.view] : 'paint');
    bind();
    const body = [
      h(
        'div',
        { class: 'lv-tabs', role: 'group', 'aria-label': 'What to paint' },
        TABS.map(([k, label]) =>
          toggle(
            label,
            tab === k,
            () => {
              tab = k;
              adding = false;
              note = '';
              sound('ok');
              render();
            },
            'tab-' + k,
          ),
        ),
      ),
      note || undo !== undefined
        ? h(
            'div',
            { class: 'lv-note' },
            h('span', { role: 'status', text: note }),
            undo !== undefined
              ? button(
                  'Undo',
                  () => {
                    const back = undo;
                    undo = undefined;
                    sound('back');
                    note = 'As it was';
                    save(back, note);
                  },
                  { 'data-k': 'undo' },
                )
              : null,
          )
        : null,
      tabs[tab](d),
    ];
    return panel('side', 'Paint shop', '塗装', body.flat(2).filter(Boolean), null, { money: false });
  };
}
