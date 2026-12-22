// The mechanic's bench: fine setup screen and the slide gauge.
import { Body } from './drive.js';
import { GROUPS, SLIDERS, PRESETS, preset, range } from './setup.js';

const DT = 1 / 60,
  FLAT = { curve: () => 0, half: 1e6, wet: 0, draft: 0 },
  IDLE = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 };
const run = (b, t, input, see) => {
  for (let i = 0; i < t / DT; i++) {
    b.step(DT, { ...IDLE, ...input(i * DT) }, FLAT);
    see?.(i * DT);
  }
};
const at = (spec, v) => {
  const b = new Body(spec);
  b.place(0, 0, v);
  return b;
};
/** Four figures from the physics itself, run off screen on a flat road. */
export function figures(spec) {
  let b = at(spec, 0),
    t = 0;
  while (b.u < 27.8 && t < 40) (b.step(DT, { ...IDLE, gas: 1 }, FLAT), (t += DT));
  const quick = t;
  b = at(spec, 27.8);
  while (b.u > 0.5 && b.s < 400) b.step(DT, { ...IDLE, brake: 1 }, FLAT);
  const stop = b.s;
  // a handbrake entry at 70 km/h, then held on the power
  let angle = 0,
    n = 0;
  b = at(spec, 19.5);
  run(
    b,
    2.5,
    time => ({ steer: 1, gas: 1, hand: time < 0.45 ? 1 : 0 }),
    time => time > 1 && ((angle += Math.abs(b.beta)), n++),
  );
  // a steady fast bend: which end is working harder
  let push = 0,
    m = 0;
  b = at(spec, 24);
  run(
    b,
    2.5,
    () => ({ steer: 0.55, gas: b.u < 24 ? 1 : 0.35 }),
    time => time > 1.5 && ((push += Math.abs(b.slipF) - Math.abs(b.slipR)), m++),
  );
  return { quick, stop, angle: (angle / n) * 57.3, push: (push / m) * 57.3 };
}

const MECHANIC = ['Gen', 'ゲンさん'];
const num = v => (Math.round(v * 100) / 100).toString();
const show = (key, v, unit) =>
  key[0] === 'g' || key === 'fd' || unit === 'bar'
    ? v.toFixed(2) + (unit ? ' ' + unit : '')
    : unit === 'deg'
      ? num(v) + '°'
      : unit === '%'
        ? v + '%'
        : unit
          ? num(v) + ' ' + unit
          : num(v);

export function createTuner(kit) {
  const { h, button, panel, badge, career, act, sound, say, pop, carName, render } = kit;
  const sel = {};
  let timer = 0;
  // Backspace in the name box must edit the name, not leave the screen (this listener is added before the menu's own)
  addEventListener(
    'keydown',
    e => {
      if (e.key === 'Backspace' && e.target.classList?.contains('tn-name')) e.stopImmediatePropagation();
    },
    true,
  );
  // keys typed into a field stop there: the game's own key handler would take the focus away
  const keep = e => e.key !== 'Tab' && e.stopPropagation();
  // refit the car, at once or at most five times a second while dragging
  const changed = soon => {
    if (soon) return (timer ||= setTimeout(() => changed(), 200));
    clearTimeout(timer);
    timer = 0;
    act('changed');
  };
  const redraw = msg => {
    changed();
    sound('ok');
    render();
    say(msg);
  };

  function screen(id) {
    const def = career.setupDefaults(id),
      report = act('driftLog')?.report(career.spec(id)) || null,
      todo = report?.findings.filter(f => f.key && !f.done).length || 0;
    if (sel.car !== id) {
      sel.car = id;
      sel.tab = todo ? 'notes' : 'steer';
      sel.before = null;
    }
    const tab = sel.tab;

    // ---- the readout, with the change since the value before
    const cells = {},
      cell = (key, name) => {
        const value = h('b'),
          diff = h('i');
        cells[key] = { value, diff };
        return h('div', {}, h('small', { text: name }), value, diff);
      };
    const read = h(
      'div',
      { class: 'tn-read', 'aria-label': 'Figures from a test run' },
      cell('quick', '0 to 100'),
      cell('stop', '100 to 0'),
      cell('angle', 'Slide at 70'),
      cell('push', 'Balance'),
    );
    const FMT = {
      quick: [v => v.toFixed(1) + ' s', v => v.toFixed(1)],
      stop: [v => v.toFixed(1) + ' m', v => v.toFixed(1)],
      angle: [v => Math.round(v) + '°', v => Math.round(v)],
      push: [v => (Math.abs(v) < 0.4 ? 'Even' : (v > 0 ? 'Push ' : 'Loose ') + Math.abs(v).toFixed(1) + '°'), v => +v.toFixed(1)],
    };
    const figure = () => {
      const now = figures(career.spec(id));
      if (sel.last && sel.last.car === id && Object.keys(now).some(k => now[k] !== sel.last.f[k])) sel.before = sel.last.f;
      sel.last = { car: id, f: now };
      for (const k in cells) {
        const [full, short] = FMT[k],
          d = sel.before ? +(short(now[k]) - short(sel.before[k])).toFixed(1) : 0;
        cells[k].value.textContent = full(now[k]);
        cells[k].diff.textContent = d ? (d > 0 ? '+' : '') + d : '';
      }
    };

    // ---- one slider
    const gearSpeeds = () => career.spec(id).gears.map(g => Math.round(g * 3.6));
    const speeds = {};
    const paintSpeeds = () => gearSpeeds().forEach((v, i) => speeds['g' + (i + 1)] && (speeds['g' + (i + 1)].textContent = v + ' km/h'));
    const slider = s => {
      const { min, max, step } = range(s.key, def),
        value = career.setup(id)[s.key],
        out = h('b', { class: 'tn-value' }),
        input = h('input', {
          type: 'range',
          min,
          max,
          step: 'any',
          'data-k': 'sl-' + s.key,
          'aria-label': s.name,
        }),
        km = s.key[0] === 'g' ? (speeds[s.key] = h('small', { class: 'tn-kmh' })) : null;
      const paint = v => {
        out.textContent = show(s.key, v, s.unit);
        out.classList.toggle('tn-moved', v !== def[s.key]);
        input.setAttribute('aria-valuetext', out.textContent);
      };
      const set = (v, soon) => {
        const r = career.setSetup(id, s.key, v);
        if (!r.ok) return;
        input.value = r.value;
        paint(r.value);
        paintSpeeds();
        figure();
        changed(soon);
      };
      const nudge = d => {
        sound('move');
        set(career.setup(id)[s.key] + d * step);
      };
      input.value = value;
      paint(value);
      input.addEventListener('input', () => set(+input.value, true));
      input.addEventListener('change', () => changed());
      // arrows move one step (the input itself is stepless so that the default is always reachable)
      input.addEventListener('keydown', e => {
        keep(e);
        const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (d) (e.preventDefault(), nudge(d));
      });
      const bump = (d, label) =>
        button(label, () => nudge(d), {
          class: 'tn-step',
          'data-k': (d < 0 ? 'dn-' : 'up-') + s.key,
          'aria-label': `${s.name} ${d < 0 ? 'down' : 'up'}`,
        });
      const mark = h('i', { class: 'tn-mark', title: 'Default ' + show(s.key, def[s.key], s.unit) });
      mark.style.setProperty('--at', (def[s.key] - min) / (max - min));
      return h(
        'div',
        { class: 'tn-row' },
        h('div', { class: 'tn-label' }, h('span', { text: s.name }), km, out),
        h('div', { class: 'tn-control' }, bump(-1, '-'), h('span', { class: 'tn-track' }, mark, input), bump(1, '+')),
        h('p', { class: 'tn-help', text: s.help }),
      );
    };

    // ---- the mechanic
    const notes = () => {
      const who = h('p', { class: 'tn-who' }, MECHANIC[0] + ' ', h('span', { lang: 'ja', text: MECHANIC[1] }));
      const line = text => h('div', { class: 'tn-note' }, h('p', { text }));
      if (!report) return [who, line('I have not seen you drive this one yet. Take it out for a minute, then come back.')];
      if (!report.ready) return [who, line('Not enough to go on yet. Drive for about a minute, then come back.')];
      return [
        who,
        ...report.findings.map(f =>
          h(
            'div',
            { class: 'tn-note' + (f.key && !f.done ? ' tn-todo' : '') },
            h('p', { text: f.text }),
            !f.key
              ? null
              : f.done
                ? h('p', { class: 'cm-good', text: 'Changed since. Drive it and I will look again.' })
                : button(
                    'Apply',
                    () => {
                      career.setSetup(id, f.key, f.to);
                      redraw('Changed');
                    },
                    { class: 'cm-primary', 'data-k': 'fix-' + f.id },
                  ),
          ),
        ),
      ];
    };

    const chip = (label, on, fn, key) => button(label, fn, { 'data-k': key, 'aria-pressed': String(on), class: 'tn-chip' });
    const stored = JSON.stringify(career.state.cars[id]?.setup || {});
    const tabs = [['notes', todo ? `Notes (${todo})` : 'Notes'], ...GROUPS],
      drive = career.spec(id).drive;
    const rows = tab === 'notes' ? notes() : SLIDERS.filter(s => s.group === tab && s.key in def).map(slider);
    paintSpeeds();
    figure();

    const slots = career.slots(id).map((slot, i) => {
      const name = h('input', {
        type: 'text',
        class: 'tn-name',
        maxlength: 16,
        value: slot?.name || '',
        placeholder: 'Setup ' + (i + 1),
        'aria-label': `Name of save ${i + 1}`,
        'data-k': 'name-' + i,
      });
      name.addEventListener('keydown', keep);
      return h(
        'div',
        { class: 'tn-slot' },
        name,
        button(
          'Save',
          () => {
            career.saveSlot(id, i, name.value);
            redraw('Setup saved');
          },
          { 'data-k': 'save-' + i },
        ),
        button(
          'Load',
          () => {
            const r = career.loadSlot(id, i);
            if (r.ok) redraw('Setup loaded');
            else pop(r.why, 'warn');
          },
          { 'data-k': 'load-' + i, 'aria-disabled': slot ? null : 'true', why: 'That slot is empty' },
        ),
      );
    });

    const root = panel(
      'side',
      'Mechanic',
      '整備士',
      [
        h('div', { class: 'cm-sub' }, h('span', { text: carName(id) }), badge(career.rating(id))),
        h(
          'div',
          { class: 'tn-chips', role: 'group', 'aria-label': 'Presets' },
          // lit when the sheet is exactly this preset
          Object.keys(PRESETS).map(name =>
            chip(
              name,
              JSON.stringify(preset(name, def, drive)) === stored,
              () => {
                career.applyPreset(id, name);
                redraw(name + ' setup');
              },
              'pre-' + name,
            ),
          ),
        ),
        h(
          'div',
          { class: 'tn-tabs', role: 'group', 'aria-label': 'Groups' },
          tabs.map(([key, name]) =>
            chip(
              name,
              key === tab,
              () => {
                sel.tab = key;
                sound('ok');
                render();
              },
              'tab-' + key,
            ),
          ),
        ),
        h('div', { class: 'tn-list' }, rows),
        h(
          'div',
          { class: 'tn-saves' },
          h('p', { class: 'tn-head', text: 'Saved setups' }),
          slots,
          button(
            'Reset to default',
            () => {
              career.resetSetup(id);
              redraw('Back to default');
            },
            { 'data-k': 'reset', 'aria-disabled': stored === '{}' ? 'true' : null, why: 'Already at default' },
          ),
        ),
      ],
      read,
    );
    root.classList.add('tn-panel');
    // on a phone the tabs are one scrolling row: keep the open one in sight
    requestAnimationFrame(() => {
      const row = root.querySelector('.tn-tabs'),
        on = row?.querySelector('[aria-pressed="true"]');
      if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
    });
    return root;
  }
  return { screen };
}

export function createSlideGauge({ h }) {
  const FULL = 60; // degrees at the right-hand end of the scale
  const bar = name => {
    const fill = h('i');
    return [h('div', { class: 'tn-meter' }, h('span', { text: name }), h('b', {}, fill)), fill];
  };
  const deg = h('strong'),
    band = h('u'),
    needle = h('i'),
    [lock, lockFill] = bar('Lock'),
    [front, frontFill] = bar('Front'),
    [rear, rearFill] = bar('Rear');
  const el = h(
    'div',
    { class: 'hud-slide', hidden: true, 'aria-hidden': 'true' },
    h('div', { class: 'tn-angle' }, deg, h('div', { class: 'tn-scale' }, band, needle)),
    h('div', { class: 'tn-meters' }, lock, front, rear),
  );
  const seen = {};
  const set = (key, v, write) => seen[key] !== v && write((seen[key] = v));
  const pc = v => Math.round(Math.max(0, Math.min(1, v)) * 100) + '%';
  return {
    el,
    update(x) {
      set('on', !!x, on => (el.hidden = !on));
      if (!x) return;
      set('deg', x.deg, v => (deg.textContent = v + '°'));
      set('at', pc(x.deg / FULL), v => (needle.style.left = v));
      set('lo', pc(x.lo / FULL), v => (band.style.left = v));
      set('wide', pc((x.hi - x.lo) / FULL), v => (band.style.width = v));
      set('in', x.deg >= x.lo && x.deg <= x.hi, v => el.classList.toggle('tn-in', v));
      set('lock', pc(x.left), v => (lockFill.style.width = v));
      set('out', x.left < 0.12, v => lock.classList.toggle('tn-hot', v));
      set('f', pc(x.front), v => (frontFill.style.width = v));
      set('r', pc(x.rear), v => (rearFill.style.width = v));
    },
  };
}
