// The speed test (deck panel, or ?speed): six fixed scenes drawn by the game's own frame code, then a result card with a
// short text to copy. The game stands still meanwhile and everything it touched is put back. Nothing is sent anywhere.
import { ROAD } from './net.js';

const SEED = 4242,
  WARM = 1.2, // seconds before a scene is counted
  LENGTH = 6000, // ms counted in each scene
  LONG = 50, // ms: a frame you notice
  DOWN = 3,
  PASSES = ['reflections', 'mirrors', 'main', 'effects'];

// cars: [metres ahead of the player at the start, lane, direction, speed]. The player drives in the outer lane.
const row = (n, from, step, lat, dir, v) => Array.from({ length: n }, (_, i) => [from + i * step, lat, dir, v]);
const FEW = [...row(3, 24, 46, -2.1, 1, 15), ...row(3, 40, 75, 2.1, -1, 14)],
  HEAVY = [...row(5, 10, 17, -2.1, 1, 19), ...row(4, 18, 34, 2.1, -1, 16), ...row(4, 30, 34, 5.4, -1, 14)];
export const SCENES = [
  { name: 'Roppongi', di: 0, s: 520, cam: 'chase', kmh: 70, cars: FEW },
  { name: 'Shinjuku, cockpit', di: 1, s: 620, cam: 'cockpit', kmh: 80, cars: FEW },
  { name: 'Shinjuku, heavy traffic', di: 1, s: 1150, cam: 'chase', kmh: 70, cars: HEAVY },
  { name: 'Tokyo Bay, rain', di: 2, s: 800, cam: 'chase', kmh: 75, cars: FEW, rain: 1 },
  { name: 'Downtown', di: DOWN, road: 'hibiya', s: 60, cam: 'chase', kmh: 50, cars: FEW },
  { name: 'Downtown, cockpit', di: DOWN, road: 'hibiya', s: 300, cam: 'cockpit', kmh: 50, cars: FEW },
];

const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
/** Figures of one scene from the ms between its frames */
export function figures(ms) {
  const worst = [...ms].sort((a, b) => b - a).slice(0, Math.max(1, Math.ceil(ms.length * 0.01)));
  return { frames: ms.length, fps: 1000 / mean(ms), low: 1000 / mean(worst), long: ms.filter(t => t > LONG).length };
}
const rate = s => (s.fps >= 55 && s.low >= 40 ? 0 : s.fps >= 28 && s.low >= 15 ? 1 : 2);
export function verdict(list) {
  if (!list.length) return 'No scene finished.';
  const w = [...list].sort((a, b) => rate(b) - rate(a) || a.fps - b.fps || a.low - b.low)[0];
  return `${['Smooth', 'Playable', 'Too slow'][rate(w)]}. Slowest scene: ${w.name}.`;
}

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids);
  return e;
};
const n1 = v => (v < 10 ? v.toFixed(1) : String(Math.round(v))),
  big = v => (v < 1000 ? String(Math.round(v)) : Math.round(v / 1000) + 'k');

/** Graphics time of each pass, if the browser can tell. It watches which picture the renderer draws into. */
function gpuTimer(pipe) {
  const r = pipe.r,
    gl = r.getContext(),
    ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if (!ext) return null;
  const draw = r.render;
  let open = -1,
    waiting = [],
    into = null;
  const end = () => {
    if (open >= 0) gl.endQuery(ext.TIME_ELAPSED_EXT);
    open = -1;
  };
  r.render = (scene, cam) => {
    const t = r.getRenderTarget(),
      pass = t === pipe.cube ? 0 : t && (t === pipe.refl || t === pipe.mirrorRT) ? 1 : t === pipe.main ? 2 : 3;
    if (into && pass !== open) {
      end();
      const q = gl.createQuery();
      gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
      waiting.push({ q, pass, into });
      open = pass;
    }
    draw.call(r, scene, cam);
  };
  return {
    /** sum: {ns: [4], frames}, or null not to measure this frame */
    begin(sum) {
      into = sum;
      if (sum) sum.frames++;
    },
    end() {
      end();
      into = null;
    },
    collect() {
      if (gl.getParameter(ext.GPU_DISJOINT_EXT)) waiting.forEach(w => (w.into.bad = true));
      waiting = waiting.filter(w => {
        if (!gl.getQueryParameter(w.q, gl.QUERY_RESULT_AVAILABLE)) return true;
        w.into.ns[w.pass] += gl.getQueryParameter(w.q, gl.QUERY_RESULT);
        gl.deleteQuery(w.q);
        return false;
      });
      return waiting.length;
    },
    done() {
      end();
      r.render = draw;
      waiting.forEach(w => gl.deleteQuery(w.q));
      waiting = [];
    },
  };
}

/** kit: see main.js. It hands over the renderer, the game's frame() and how to set the stage. */
export function createSpeedTest(kit) {
  const { S, U, pipe, rig, scene } = kit;
  let state = 'closed', // ready, prep, run, result
    index = 0,
    cur = null, // the scene being drawn
    last = null,
    snap = null,
    timer = null,
    results = [],
    text = '',
    pad = null;

  // ---------- the card ----------
  const head = mk('h2', {}, 'Speed test', mk('small', { lang: 'ja', textContent: '性能テスト' })),
    body = mk('div', { className: 'body' }),
    buttons = mk('div', { className: 'row' }),
    say = mk('p', { className: 'say', role: 'status' }),
    box = mk('textarea', { readOnly: true, hidden: true, spellcheck: false, ariaLabel: 'Result text' }),
    win = mk('dialog', { id: 'speed', ariaLabel: 'Speed test' }, head, body, buttons, say, box),
    where = mk('p', { className: 'where' }),
    bar = mk('i');
  document.body.append(win);
  const button = (textContent, onclick, main) => mk('button', { type: 'button', textContent, onclick, className: main ? 'go' : '' });
  function show(next, content, keys) {
    state = next;
    win.dataset.state = next;
    body.replaceChildren(...content);
    buttons.replaceChildren(...keys);
    say.textContent = '';
    box.hidden = true;
    if (!win.open) win.showModal();
    (buttons.querySelector('.go') || buttons.querySelector('button'))?.focus();
  }
  const closeButton = () => button('Close', close);

  function ready() {
    const why = kit.blocked();
    show(
      'ready',
      [
        mk('p', {
          textContent:
            why ||
            'Drives six short scenes and measures this device. About 45 seconds. Nothing in your game changes, and nothing is sent anywhere.',
        }),
      ],
      why ? [closeButton()] : [button('Start', run, true), closeButton()],
    );
  }
  function open() {
    if (state !== 'closed') return;
    kit.pause();
    document.body.classList.add('speeding');
    pad = null;
    ready();
  }
  function close() {
    if (state === 'closed') return;
    if (state === 'run') restore();
    state = 'closed';
    if (win.open) win.close();
    document.body.classList.remove('speeding', 'testing');
  }
  /** Escape, the back button, B on a gamepad */
  const back = () => (state === 'run' ? stop() : close());

  // ---------- putting everything aside, and back ----------
  function take() {
    const uni = [];
    for (const u of Object.values(U)) {
      const v = u.value;
      if (typeof v === 'number') uni.push(() => (u.value = v));
      else
        for (const x of Array.isArray(v) ? v : [v])
          if (x?.clone && !x.isTexture) {
            const c = x.clone();
            uni.push(() => x.copy(c));
          }
    }
    kit.camp()?.mix.plain(); // the same cars in every test
    const cars = kit.traffic().map(t => ({
        t,
        was: { ...t },
        pos: t.o.group.position.clone(),
        rot: t.o.group.rotation.clone(),
        visible: t.o.group.visible,
      })),
      nights = kit.camp()?.nights;
    return {
      S: { ...S },
      uni,
      cars,
      shown: scene.children.map(o => [o, o.visible]),
      mids: kit.world.map(w => w?.mid && [w.mid, w.mid.visible]),
      rig: { i: rig.i, back: rig.back, shift: rig.shift, lift: rig.lift, shake: rig.shake, drag: { ...rig.drag }, kept: rig.kept },
      car: kit.car(),
      nights,
      night: nights?.on,
    };
  }
  function restore() {
    const o = snap;
    snap = cur = null;
    timer?.done();
    timer = null;
    document.body.classList.remove('testing');
    kit.fx.reset();
    for (const c of o.cars) {
      for (const k of Object.keys(c.t)) if (!(k in c.was)) delete c.t[k];
      Object.assign(c.t, c.was);
      c.t.o.group.position.copy(c.pos);
      c.t.o.group.rotation.copy(c.rot);
      c.t.o.group.visible = c.visible;
    }
    for (const k of Object.keys(S)) if (!(k in o.S)) delete S[k];
    Object.assign(S, o.S); // before the district: its lamps are chosen from where the car is
    kit.enter(o.S.di, o.S.road);
    for (const [x, v] of o.shown) x.visible = v;
    for (const m of o.mids) if (m) m[0].visible = m[1];
    o.car(); // the player's own car
    if (o.nights) o.nights.on = o.night;
    rig.kept = o.rig.kept;
    rig.set(o.rig.i);
    Object.assign(rig, { back: o.rig.back, shift: o.rig.shift, lift: o.rig.lift, shake: o.rig.shake, drag: o.rig.drag });
    for (const u of o.uni) u();
    if (o.S.camp) kit.camp().marks(); // the lights on the road went with the effects
    kit.frame(0, true);
  }

  // ---------- running ----------
  async function run() {
    if (state === 'prep' || state === 'run') return;
    if (kit.blocked()) return ready();
    show('prep', [mk('p', { textContent: 'Getting ready.' })], [button('Stop', close, true)]);
    await kit.painted();
    if (state !== 'prep') return;
    kit.buildGrid();
    snap = take();
    rig.kept = {}; // the same picture for everybody
    // the casual look of things, whatever the player is doing
    if (snap.nights) snap.nights.on = 'clear';
    for (const [x] of snap.shown) x.visible = x === kit.sky || x === kit.rain || kit.hero().group === x;
    for (const c of snap.cars) c.t.o.group.visible = false;
    for (const w of kit.world) if (w?.mid) w.mid.visible = true;
    kit.car(true);
    kit.fx.reset();
    Object.assign(S, { camp: false, run: true, photo: false, fade: 0, tun: 0, paint: 0, clock: 7, rush: 0, yaw: 0, beta: 0 });
    Object.assign(S, { steer: 0, brake: 0, vl: 0, pitch: 0, roll: 0, ind: 0, sig: 0, rpm: 3400, gear: 4 });
    U.uOpen.value = U.uStorm.value = U.uMist.value = U.uLate.value = U.uBeat.value = 0;
    U.uBolt.value.w = 0;
    rig.back = false;
    rig.shift = rig.lift = rig.shake = 0;
    timer = gpuTimer(pipe);
    results = [];
    document.body.classList.add('testing');
    show('run', [where, mk('div', { className: 'progress' }, bar)], [button('Stop', stop, true)]);
    begin(0);
  }
  function begin(i) {
    index = i;
    const sc = SCENES[i];
    cur = {
      sc,
      t: 0,
      frames: 0,
      ms: [],
      js: [],
      calls: [],
      tris: [],
      counting: false,
      seed: SEED + i,
      gpu: { ns: [0, 0, 0, 0], frames: 0 },
    };
    where.textContent = `Scene ${i + 1} of ${SCENES.length}: ${sc.name}`;
    last = null;
  }
  /** Stand everything where this scene has it after t seconds */
  function pose(dt) {
    const { sc, t } = cur,
      v = sc.kmh / 3.6,
      s = sc.s + v * t;
    Object.assign(S, { s, lat: -5.4, v, t: 30 + index * 10 + t, rain: sc.rain || 0, wantRain: !!sc.rain, tun: 0 });
    const len = sc.di === DOWN ? ROAD[sc.road].path.len : 1e9;
    kit.traffic().forEach((c, i) => {
      const a = sc.cars[i],
        at = a && sc.s + a[0] + a[3] * a[2] * t;
      c.on = !!a && at > 2 && at < len - 2 && at - s < 300 && at - s > -110;
      c.o.group.visible = c.on;
      if (!c.on) return;
      Object.assign(c, { s: at, lat: a[1], dir: a[2], v: a[3], own: a[3], brake: 0 });
      kit.poseTraffic(c, dt);
    });
  }
  function draw(dt) {
    const real = Math.random;
    let seed = cur.seed;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    try {
      if (!cur.frames) {
        kit.enter(cur.sc.di, cur.sc.road);
        rig.set(kit.cams.findIndex(c => c.id === cur.sc.cam));
        kit.fx.reset();
      }
      const from = performance.now();
      pose(dt);
      timer?.begin(cur.counting ? cur.gpu : null);
      kit.frame(dt, !cur.frames);
      timer?.end();
      return performance.now() - from;
    } finally {
      cur.seed = seed;
      Math.random = real;
    }
  }
  /** One tick of the animation loop while the card is open. now: ms */
  function tick(now) {
    gamepad();
    if (state !== 'run') return kit.frame(0); // the game stands still behind the card
    const ms = last == null ? 0 : now - last;
    last = now;
    timer?.collect();
    if (ms > 0) {
      if (cur.counting) cur.ms.push(ms);
      cur.t += Math.min(ms, 250) / 1000;
    }
    const total = cur.ms.reduce((a, b) => a + b, 0);
    if (total >= LENGTH && cur.ms.length >= 5) return finishScene();
    cur.counting = cur.t >= WARM && cur.frames >= 3;
    const js = draw(Math.min(0.05, ms / 1000));
    cur.frames++;
    if (cur.counting) {
      cur.js.push(js);
      cur.calls.push(pipe.calls);
      cur.tris.push(pipe.tris);
    }
    bar.style.width = (100 * (index + Math.min(1, total / LENGTH))) / SCENES.length + '%';
  }
  function finishScene() {
    record();
    if (index + 1 < SCENES.length) return begin(index + 1);
    finish(false);
  }
  function record() {
    results.push({
      name: cur.sc.name,
      ...figures(cur.ms),
      js: mean(cur.js),
      calls: mean(cur.calls),
      tris: mean(cur.tris),
      gpu: cur.gpu,
    });
  }
  function stop() {
    if (state === 'prep') return close();
    if (state !== 'run') return;
    finish(true);
  }
  function finish(stopped) {
    timer?.collect();
    const done = results,
      info = facts(done);
    restore();
    const note = stopped ? `Stopped after ${done.length} of ${SCENES.length} scenes.` : '',
      word = verdict(done);
    text = [
      'Mayonaka drive speed test',
      note,
      word,
      done.length ? 'Scene: average fps / slowest 1% fps / long frames / JS ms / draw calls / triangles' : '',
      ...done.map(
        (r, i) => `${i + 1} ${r.name}: ${n1(r.fps)} / ${n1(r.low)} / ${r.long} / ${r.js.toFixed(1)} / ${big(r.calls)} / ${big(r.tris)}`,
      ),
      ...info.map(([a, b]) => `${a}: ${b}`),
    ]
      .filter(Boolean)
      .join('\n');
    const table = mk(
      'table',
      {},
      mk('tr', {}, ...['Scene', 'Average', 'Slowest 1%', 'Long frames'].map(x => mk('th', { textContent: x }))),
      ...done.map(r =>
        mk('tr', {}, ...[r.name, n1(r.fps) + ' fps', n1(r.low) + ' fps', String(r.long)].map(x => mk('td', { textContent: x }))),
      ),
    );
    const dl = mk('dl', {}, ...info.map(([a, b]) => mk('div', {}, mk('dt', { textContent: a }), mk('dd', { textContent: b }))));
    show(
      'result',
      [
        mk('p', { className: 'verdict', textContent: word }),
        ...(note ? [mk('p', { textContent: note })] : []),
        ...(done.length ? [table] : []),
        dl,
      ],
      [button('Copy result', copy, true), button('Run again', run), closeButton()],
    );
    win.scrollTop = 0;
  }
  /** What the machine is and what it was asked to draw */
  function facts(done) {
    const gl = pipe.r.getContext(),
      dbg = gl.getExtension('WEBGL_debug_renderer_info'),
      card = String(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || 'not told'),
      q = kit.quality,
      out = [];
    if (done.length) {
      out.push(['JS per frame', mean(done.map(r => r.js)).toFixed(1) + ' ms']);
      out.push(['Draw calls', big(mean(done.map(r => r.calls)))], ['Triangles', big(mean(done.map(r => r.tris)))]);
    }
    const timed = done.filter(r => r.gpu.frames && !r.gpu.bad && r.gpu.ns.some(Boolean));
    if (timed.length) {
      const frames = timed.reduce((a, r) => a + r.gpu.frames, 0);
      out.push([
        'Graphics ms',
        PASSES.map((p, i) => `${p} ${(timed.reduce((a, r) => a + r.gpu.ns[i], 0) / frames / 1e6).toFixed(1)}`).join(', '),
      ]);
    }
    out.push(
      ['Picture', `${pipe.W}x${pipe.H}, ${pipe.look} look`],
      ['Quality', `level ${pipe.level}, set to ${q.mode}${q.saver ? ', battery saver off for the test' : ''}`],
      ['Screen', `${innerWidth}x${innerHeight} at ${+(devicePixelRatio || 1).toFixed(2)}x, ${q.hz} Hz`],
      ['Graphics', card],
    );
    return out;
  }
  async function copy() {
    box.value = text;
    try {
      await navigator.clipboard.writeText(text);
      box.hidden = true;
      say.textContent = 'Copied.';
    } catch {
      box.hidden = false;
      box.focus();
      box.select();
      say.textContent = 'The text is selected. Copy it from the box.';
      box.scrollIntoView({ block: 'nearest' });
    }
  }

  // ---------- keys, gamepad, a hidden tab ----------
  // nothing typed reaches the car or the game while the card is open
  addEventListener(
    'keydown',
    e => {
      if (state === 'closed') return;
      e.stopImmediatePropagation();
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (!e.repeat) back();
    },
    true,
  );
  win.addEventListener('cancel', e => {
    e.preventDefault();
    back();
  });
  win.addEventListener('close', () => state !== 'closed' && !win.open && close()); // the browser insisted
  /** A: press what is lit. B or start: stop or close. D-pad or stick: move the light. */
  function gamepad() {
    let p = null;
    try {
      p = [...(navigator.getGamepads?.() || [])].find(x => x?.connected && x.mapping === 'standard');
    } catch {}
    if (!p) return (pad = null);
    const on = i => (p.buttons[i]?.pressed ? 1 : 0),
      now = {
        a: on(0),
        b: on(1) || on(9),
        prev: on(12) || on(14) || p.axes[0] < -0.6 || p.axes[1] < -0.6 ? 1 : 0,
        next: on(13) || on(15) || p.axes[0] > 0.6 || p.axes[1] > 0.6 ? 1 : 0,
      },
      hit = k => pad && now[k] && !pad[k]; // a button already held when the card opens does nothing
    const list = [...buttons.querySelectorAll('button')],
      at = list.indexOf(document.activeElement),
      a = hit('a'),
      b = hit('b'),
      move = hit('next') ? 1 : hit('prev') ? -1 : 0;
    pad = now;
    if (b) back();
    else if (a) (list[at] || list[0])?.click();
    else if (move && list.length) list[(at + move + list.length) % list.length].focus();
  }
  document.addEventListener('visibilitychange', () => state === 'run' && begin(index)); // start the scene again

  return {
    open,
    close,
    run,
    stop,
    tick,
    get isOpen() {
      return state !== 'closed';
    },
    get state() {
      return state;
    },
    get scene() {
      return index;
    },
    get text() {
      return text;
    },
    get results() {
      return results;
    },
  };
}
