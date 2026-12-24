// The mechanic's bench: fine setup screen and the slide gauge.
import { Body } from './drive.js';
import { GROUPS, SLIDERS, SLIDER, PRESETS, preset, range, clean } from './setup.js';
import { AIMS, NIGHT, read as readNight, picture, suggest, work, fitting } from './gen.js';
import { isMyth } from './myths.js';
import { HIRE, CLASSES, PARTS, PART_IDS, PART_LEVELS, X_LEVEL, ratingOf } from './career.js';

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
const money = n => '¥' + n.toLocaleString('en-US');
const NIGHT_SAY = `A night is ${NIGHT / 60} minutes of driving. The clock stops when you do.`;
const AIM_SAY = {
  Quick: 'Least time over your corners and straights.',
  Slide: 'Holds the angle you like, with lock to spare.',
  Easy: 'Steadier, with fewer wide moments, for a little pace.',
};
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
  const { h, button, panel, badge, career, act, sound, say, pop, go, carName, render, buy, payBar } = kit;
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

  // ------------------------------------------------------------ Gen for a night (js/gen.js)
  const jobs = new Map(); // finished and running sheets, by what they were worked out from
  let working = null,
    meter = null;
  const gear = () => career.state.gen;
  const nightOf = id => gear()?.cars[id];
  const hire = () =>
    buy(
      'Gen for a night',
      HIRE,
      () => {
        const r = career.hireGen();
        if (!r.ok) return pop(r.why, 'warn');
        jobs.clear();
        redraw('Gen is riding with you');
      },
      { key: 'hire' },
    );
  /** A sheet worked out a little each frame: null until it is ready */
  function job(key, make) {
    let j = jobs.get(key);
    if (!j) {
      if (jobs.size > 12) jobs.delete(jobs.keys().next().value);
      jobs.set(key, (j = { it: make(), at: 0, done: false, out: null }));
    }
    if (!j.done && working !== j) {
      working = j;
      const tick = () => {
        // left for another job, or nobody is looking
        if (working !== j || !meter?.isConnected) return (working = working === j ? null : working);
        const from = performance.now();
        do {
          const x = j.it.next();
          if (x.done) {
            j.done = true;
            j.out = x.value;
            working = null;
            return render();
          }
          j.at = x.value ?? j.at;
        } while (performance.now() - from < 12);
        if (meter.firstChild) meter.firstChild.style.width = Math.round(j.at * 100) + '%';
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    return j.done ? j : null;
  }
  const busy = () => {
    meter = h('div', { class: 'tn-busy' }, h('i'));
    return h('div', { class: 'tn-note', role: 'status' }, h('p', { text: 'Gen is working' }), meter);
  };
  const figureRows = rows =>
    h(
      'table',
      { class: 'tn-figs' },
      h('caption', { text: 'On your test drive' }),
      rows.map(f =>
        h(
          'tr',
          {},
          h('th', { text: f.name }),
          h('td', { text: f.before }),
          h('td', { class: f.better > 0 ? 'cm-good' : f.better < 0 ? 'tn-worse' : '', text: f.after }),
        ),
      ),
    );
  const hireCard = again =>
    h(
      'div',
      { class: 'tn-note' },
      h('p', {
        text: again
          ? 'Another night starts his notes again.'
          : 'He rides along, learns how you drive, then builds a whole setup and says which parts to fit.',
      }),
      h('p', { text: NIGHT_SAY }),
      button(`Hire Gen for a night, ${money(HIRE)}`, hire, {
        class: 'cm-primary',
        'data-k': 'hire',
        'aria-disabled': career.state.cash < HIRE ? 'true' : null,
        why: 'Not enough money',
      }),
    );
  const same = (id, a, b) => {
    const def = career.setupDefaults(id);
    return JSON.stringify(clean(a, def)) === JSON.stringify(clean(b, def));
  };

  function hired(id) {
    const gen = gear(),
      head = h('p', { class: 'tn-head tn-gen' }, 'Gen for a night ', h('span', { lang: 'ja', text: MECHANIC[1] }));
    if (!gen) return [head, hireCard()];
    const night = nightOf(id);
    if (gen.left > 0) {
      const seen = Math.floor((night?.[0] || 0) / 60);
      return [
        head,
        h(
          'div',
          { class: 'tn-note' },
          h('p', { text: `Riding with you: ${Math.ceil(gen.left / 60)} min left.` }),
          h('p', { text: seen ? `He has had ${seen} min in this car.` : 'He has not ridden in this car yet.' }),
          h('p', { text: NIGHT_SAY }),
        ),
      ];
    }
    const r = readNight(night);
    if (!r)
      return [
        head,
        h(
          'div',
          { class: 'tn-note' },
          h('p', { text: night ? 'Too little time in this car to build a sheet.' : 'He did not ride in this one.' }),
        ),
        hireCard(true),
      ];
    return [head, ...report(id, r, night), hireCard(true)];
  }

  function report(id, r, night) {
    const carState = career.state.cars[id],
      fit = gear().fit?.[id],
      now = carState.setup || {},
      fitted = !!fit && same(id, now, fit.to),
      // fitted or not, his sheet is measured from what you had
      base = fitted ? fit.from : now,
      pickAim = suggest(r),
      aim = (sel.aim ||= {})[id] || pickAim,
      parts = carState.parts,
      stamp = JSON.stringify([id, aim, night, parts, base]);
    const out = [
      h(
        'div',
        { class: 'tn-note' },
        picture(r).map(text => h('p', { text })),
      ),
      h(
        'div',
        { class: 'tn-chips', role: 'group', 'aria-label': 'Aim' },
        AIMS.map(a =>
          chip(
            a === pickAim ? a + ' (his pick)' : a,
            a === aim,
            () => {
              sel.aim[id] = a;
              sound('ok');
              render();
            },
            'aim-' + a,
          ),
        ),
      ),
      h('p', { class: 'tn-small', text: AIM_SAY[aim] }),
    ];
    const j = job('s' + stamp, () => work(id, r, parts, base, aim));
    if (!j) return [...out, busy()];
    const s = j.out;
    if (!s) return [...out, h('div', { class: 'tn-note' }, h('p', { text: 'Not enough corners to go on. Drive some and hire me again.' }))];
    const free = career.slots(id).findIndex(x => !x),
      saved = career.slots(id).some(x => x && x.name === 'Gen' && same(id, x.setup, s.setup));
    const has = s.factory || s.changes.length > 0;
    if (s.factory)
      out.push(
        h('div', { class: 'tn-note' }, h('p', { text: 'Go back to factory settings. They beat what you have on the car.' })),
        figureRows(s.figures),
      );
    else if (!has)
      out.push(
        h(
          'div',
          { class: 'tn-note' },
          h('p', { text: 'I cannot beat what you have by enough to matter. Leave it as it is.' }),
          h('p', { text: 'Pick another aim and I will look again.' }),
        ),
      );
    else {
      out.push(
        figureRows(s.figures),
        ...GROUPS.map(([g, name]) => {
          const list = s.changes.filter(c => SLIDER[c.key].group === g);
          return list.length
            ? h(
                'div',
                { class: 'tn-group' },
                h('p', { class: 'tn-head', text: name }),
                list.map(c =>
                  h(
                    'div',
                    { class: 'tn-change' },
                    h(
                      'div',
                      { class: 'tn-label' },
                      h('span', { text: SLIDER[c.key].name }),
                      h('b', { class: 'tn-value', text: show(c.key, c.from, SLIDER[c.key].unit) }),
                      h('b', { class: 'tn-value tn-moved', text: '→ ' + show(c.key, c.to, SLIDER[c.key].unit) }),
                    ),
                    h('p', { class: 'tn-small', text: c.why }),
                  ),
                ),
              )
            : null;
        }),
      );
    }
    const putBack = !!fit && !same(id, now, fit.from);
    // a slower lap is said before the button, with what it buys only if the figures show it
    if (has && s.slower >= 0.05) {
      const better = name => s.figures.some(f => f.name === name && f.better > 0),
        buys = better('Wide moments') ? ', but calmer' : better('Slide held') ? ', but it holds a slide longer' : '',
        by = s.slower < 1 ? 'Under a second' : `About ${Math.round(s.slower)} s`;
      out.push(h('p', { class: 'tn-note tn-slower', text: `${by} slower on a lap${buys}.` }));
    }
    out.push(
      h(
        'div',
        { class: 'tn-actions' },
        has
          ? button(
              fitted && same(id, now, s.setup) ? 'Fitted' : 'Fit it',
              () => {
                const from = fitted ? fit.from : { ...now };
                if (!career.applySheet(id, s.setup).ok) return;
                (gear().fit ||= {})[id] = { aim, from: { ...from }, to: { ...s.setup } };
                redraw("Gen's setup fitted");
              },
              {
                class: 'cm-primary',
                'data-k': 'gen-fit',
                'aria-disabled': same(id, now, s.setup) ? 'true' : null,
                why: 'It is on the car',
              },
            )
          : null,
        fit
          ? button(
              'Put mine back',
              () => {
                career.applySheet(id, fit.from);
                redraw('Your own setup is back');
              },
              { 'data-k': 'gen-back', 'aria-disabled': putBack ? null : 'true', why: 'Yours is on the car' },
            )
          : null,
        has
          ? button(
              'Save as Gen',
              () => {
                career.applySheet(id, s.setup, free, 'Gen');
                redraw('Saved');
              },
              {
                'data-k': 'gen-save',
                'aria-disabled': free < 0 || saved ? 'true' : null,
                why: saved ? 'Already saved' : 'All three slots are full',
              },
            )
          : null,
      ),
      ...(isMyth(id) ? [] : partsSheet(id, r, night, aim, base)), // no part of his fits those
    );
    return out;
  }

  function partsSheet(id, r, night, aim, base) {
    const carState = career.state.cars[id],
      levels = carState.parts,
      have = Object.fromEntries(PART_IDS.map(p => [p, career.ownedLevel(id, p)])),
      lowest = CLASSES.indexOf(ratingOf(id, levels.swap ? { swap: 1 } : {}).class),
      current = career.rating(id).class;
    sel.cls ||= {};
    const cls = sel.cls[id] && CLASSES.indexOf(sel.cls[id]) >= lowest ? sel.cls[id] : current;
    const out = [
      h('p', { class: 'tn-head', text: 'Parts, from what you own' }),
      h(
        'div',
        { class: 'tn-chips', role: 'group', 'aria-label': 'Class limit' },
        CLASSES.slice(lowest, CLASSES.indexOf('X') + 1).map(c =>
          chip(
            'Class ' + c,
            c === cls,
            () => {
              sel.cls[id] = c;
              sound('ok');
              render();
            },
            'cls-' + c,
          ),
        ),
      ),
    ];
    const j = job('p' + JSON.stringify([id, aim, cls, night, levels, have, base]), () =>
      fitting(id, r, { levels: { ...levels }, have, cost: p => (career.partLack(id, p) ? null : career.partCost(id, p)) }, cls, aim, base),
    );
    if (!j) return [...out, busy()];
    const x = j.out;
    if (!x) return [...out, h('div', { class: 'tn-note' }, h('p', { text: `Nothing you own gets it down to class ${cls}.` }))];
    const lv = (p, n) => PART_LEVELS[p][n];
    if (!x.changes.length)
      out.push(h('div', { class: 'tn-note' }, h('p', { text: `What is on it is the best you own for class ${cls}.` })));
    else
      out.push(
        h(
          'div',
          { class: 'tn-note' },
          x.changes.map(c => h('p', { text: `${c.name}: ${lv(c.part, c.from)} → ${lv(c.part, c.to)}` })),
          h('p', {}, badge(x.before), ' to ', badge(x.rating)),
        ),
        figureRows(x.figures),
        button(
          'Fit these: free',
          () => {
            for (const c of x.changes) career.fitPart(id, c.part, c.to);
            redraw('Parts fitted');
          },
          { class: 'cm-primary', 'data-k': 'gen-parts' },
        ),
      );
    if (x.buy) {
      const { part, level, cost, says } = x.buy;
      out.push(
        h(
          'div',
          { class: 'tn-note' },
          h('p', { text: `Buy next: ${PART_LEVELS[part][level]}, ${money(cost)}${level === X_LEVEL ? ' and a prototype token' : ''}.` }),
          h('p', { text: says[0].toUpperCase() + says.slice(1) }),
          button(`See it under ${PARTS[part].name}`, () => kit.tuneAt(id, part), { 'data-k': 'gen-buy' }),
        ),
      );
    }
    return out;
  }

  /** The button for the open car in the garage */
  function hireButton(id) {
    const gen = gear(),
      see = () => {
        sel.car = id;
        sel.tab = 'notes';
        go('setup', id);
      };
    const props = { 'data-k': 'gen' };
    if (gen?.left > 0) return button(`Gen: ${Math.ceil(gen.left / 60)} min left`, see, props);
    if (gen && readNight(gen.cars[id])) return button("Gen's sheet", see, props);
    return button(
      'Hire Gen for a night',
      () =>
        buy(
          'Gen for a night. ' + NIGHT_SAY,
          HIRE,
          () => {
            const r = career.hireGen();
            if (!r.ok) return pop(r.why, 'warn');
            jobs.clear();
            redraw('Gen is riding with you');
          },
          { key: 'gen' },
        ),
      props,
    );
  }

  const chip = (label, on, fn, key) => button(label, fn, { 'data-k': key, 'aria-pressed': String(on), class: 'tn-chip' });

  function screen(id) {
    const def = career.setupDefaults(id),
      report = act('driftLog')?.report(career.spec(id)) || null,
      todo = report?.findings.filter(f => f.key && !f.done).length || 0;
    if (sel.car !== id) {
      sel.car = id;
      sel.tab = todo || (gear() && !gear().left && readNight(nightOf(id))) ? 'notes' : 'steer';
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

    const stored = JSON.stringify(career.state.cars[id]?.setup || {});
    const tabs = [['notes', todo ? `Notes (${todo})` : 'Notes'], ...GROUPS],
      drive = career.spec(id).drive;
    const rows = tab === 'notes' ? [...notes(), ...hired(id)] : SLIDERS.filter(s => s.group === tab && s.key in def).map(slider);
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
      payBar() || read,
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
  return { screen, hireButton };
}

/** While he rides: his name and the minutes left, quiet unless something changes, and now and then one line */
export function createRide({ h }) {
  const min = h('b'),
    head = h('div', { class: 'tn-ride-head' }, h('span', { text: 'Gen' }), h('span', { lang: 'ja', text: 'ゲンさん' }), min),
    line = h('p'),
    el = h('div', { class: 'hud-gen', hidden: true, role: 'status' }, head, line);
  const seen = {};
  const set = (key, v, write) => seen[key] !== v && write((seen[key] = v));
  let until = 0;
  return {
    el,
    update(x) {
      set('on', !!x, on => (el.hidden = !on));
      if (!x) return;
      const now = performance.now();
      set('min', x.min, v => {
        min.textContent = v ? v + ' min' : '';
        until = now + 5000;
      });
      // the line says who is speaking itself
      set('line', x.line || '', v => {
        const text = v.replace(/^Gen: /, '');
        line.textContent = text.charAt(0).toUpperCase() + text.slice(1);
        line.hidden = !v;
      });
      set('calm', !x.line && now > until, v => el.classList.toggle('calm', v));
    },
  };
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
