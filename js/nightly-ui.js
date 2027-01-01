// What tonight's list does in the game: it watches the driving, says a quiet line while something is moving, and draws the
// screen under the pause menu. Data and rules: nightly.js. Styles: nightly.css.
import { TRAPS } from './career.js';
import * as N from './nightly.js';
import { listDone } from './luck.js';

const mk = (tag, o = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), o);
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
};
const yen = v => '¥' + v.toLocaleString('en-US');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const AT = 25; // metres from a place that counts as being there

/** E: what the campaign has from main.js; camp: the Campaign */
export function createNightly(E, camp) {
  let line = null,
    hold = 0,
    tick = 0,
    fresh = true, // just come into the campaign: a new day's list may replace even one half done
    knocks = 0, // in this event
    battle = null,
    trips = [],
    was = null;
  const state = () => camp.career.state;
  const list = () => state().nightly?.list || [];
  const open = k => list().find(q => q.k === k && !q.done);

  function say(text, secs = 4) {
    if (!line) {
      line = mk('div', { id: 'nightline', hidden: true });
      line.setAttribute('role', 'status');
      E.stage.append(line);
    }
    hold = secs;
    if (line.textContent !== text) line.textContent = text;
  }
  function quiet() {
    hold = 0;
    if (line) line.hidden = true;
  }
  /** Say what was done and keep it. Returns the money and fans paid, or null */
  function paid(out) {
    if (!out.length) return null;
    const sum = { cash: 0, fans: 0 };
    for (const x of out) {
      sum.cash += x.cash + (x.bonus?.cash || 0);
      sum.fans += x.fans + (x.bonus?.fans || 0);
      E.pop(`Tonight's list: ${N.TIERS[x.i].toLowerCase()} one done  +${yen(x.cash)}`, 'cash');
      if (x.bonus) listDone(camp.career.state); // prize tickets for all three
      if (x.bonus) E.pop(`All three tonight  +${yen(x.bonus.cash)}`, 'cash');
    }
    quiet();
    E.sfx?.('bank');
    camp.save();
    return sum;
  }
  const note = (what, a) => paid(N.note(camp.career, what, a));
  function refresh() {
    if (!N.refresh(camp.career, N.today(), fresh)) return;
    trips = [];
    camp.save();
  }

  /** From one place to another against the clock. The clock starts as the first is left */
  function trip(dt) {
    list().forEach((q, i) => {
      if (q.k !== 'trip' || q.done) return;
      const at = id => {
          const p = N.placeOf(id);
          return camp.road === N.roadOf(p) && Math.abs(camp.body.s - p.s) < AT;
        },
        to = N.placeOf(q.to).name,
        t = (trips[i] ||= { armed: false, time: 0 });
      if (at(q.at)) {
        t.armed = true;
        t.time = 0;
        say(`To ${to}: ${q.t} s, from here`);
      } else if (t.armed) {
        t.time += dt;
        if (at(q.to) && t.time <= q.t) {
          t.armed = false;
          note('trip', { time: t.time });
        } else if (t.time > q.t) {
          t.armed = false;
          say(`Too slow. Back to ${N.placeOf(q.at).name} to try again`, 5);
        } else say(`To ${to}: ${Math.ceil(q.t - t.time)} s`);
      }
    });
  }

  return {
    /** The campaign has been entered */
    begin() {
      fresh = true;
      battle = camp.battle?.last || null;
    },
    leave() {
      trips = [];
      was = null;
      quiet();
    },
    /** The car has been put somewhere: no clock runs on through that */
    moved() {
      trips = [];
    },
    step(dt) {
      const mode = camp.mode,
        b = camp.body;
      if (mode === 'grid') knocks = 0;
      if (mode !== 'roam') {
        trips = [];
        quiet();
        return;
      }
      if ((tick -= dt) <= 0) {
        tick = 1;
        refresh();
        if (state().nightly) fresh = false;
      }
      if (camp.battle.last && camp.battle.last !== battle) {
        battle = camp.battle.last;
        if (battle.won) note('battle');
      }
      if (!state().nightly) return;
      if (b.speed > 3) {
        const km = (b.speed * dt) / 1000,
          night = E.S.rain > 0.5 || camp.nights.on === 'fog',
          clean = open('clean');
        note('drive', { km, night });
        for (const q of [clean, night && open('night')])
          if (q && !q.done) say(`${q.k === 'clean' ? 'Clean' : 'Rain or fog'} ${q.n.toFixed(1)} of ${q.t} km`);
      }
      if (camp.dA > 0) {
        const q = open('slide');
        note('slide', { points: camp.dA });
        if (q && !q.done && camp.dA > 100) say(`Slide ${Math.round(camp.dA).toLocaleString('en-US')} of ${q.t.toLocaleString('en-US')}`, 2);
      }
      const chain = open('chain'),
        k = camp.skill;
      if (chain && k && N.PLACES.find(p => p.id === chain.at).di === E.S.di) {
        const total = Math.round(k.points * k.mult);
        if (total > chain.t * 0.2)
          say(
            total >= chain.t
              ? 'Enough. Keep it clean until it banks'
              : `Chain ${total.toLocaleString('en-US')} of ${chain.t.toLocaleString('en-US')}`,
            2,
          );
      }
      trip(dt);
      if (line) {
        hold -= dt;
        line.hidden = hold <= 0 || E.busy() || !!document.querySelector('#rumour:not([hidden]), #tip:not([hidden]), .notice:not([hidden])');
      }
    },
    /** What a rewind takes back (js/rewind.js): how far each task has got, and its clock. A task that is met stays met and paid */
    keep(r) {
      const tasks = list();
      for (let i = 0; i < 3; i++) {
        const q = tasks[i],
          n = r.value(q?.n ?? NaN);
        if (r.back && q && !q.done) {
          if (n === n) q.n = n;
          else delete q.n;
        }
        const t = trips[i],
          time = r.value(t ? t.time : NaN),
          armed = r.value(t?.armed ? 1 : 0);
        if (r.back && time === time) Object.assign((trips[i] ||= {}), { time, armed: !!armed });
        else if (r.back) trips[i] = undefined;
      }
      const d = r.value(knocks);
      if (r.back) knocks = d;
    },
    /** A wall or a car, v: how hard. knock: harder than a brush (js/clean.js) */
    touch(v, knock) {
      if (!knock) return;
      knocks++;
      if (camp.mode !== 'roam') return;
      const q = open('clean');
      const had = q?.n;
      N.touched(camp.career, camp.perk('slip'));
      if (had > 0.1) say(`A knock. Clean drive back to ${q.n.toFixed(1)} of ${q.t} km`);
    },
    /** A move has gone into the skill chain */
    feat(chain, name) {
      if (camp.mode !== 'roam' || !name.startsWith('Near miss')) return;
      chain.near = (chain.near || 0) + 1;
      const q = open('near');
      note('near', { count: chain.near });
      if (q && !q.done) say(`Near misses ${chain.near} of ${q.t}`);
    },
    /** You hid until they gave up, or brought something down on count of them (js/hideouts-world.js) */
    did(what, count = 1) {
      note(what, { count });
    },
    /** A skill chain has been paid */
    banked(points) {
      if (camp.mode === 'roam') note('chain', { points, di: E.S.di });
    },
    /** A speed trap has been passed */
    trapped(id, kmh) {
      const q = open('trap');
      if (!q || q.at !== id) return;
      note('trap', { id, kmh });
      if (!q.done) say(`${TRAPS.find(t => t.id === id).name}: ${kmh} of ${q.t} km/h`);
    },
    /** An event is over. out: what finishing it paid, r: how it went. Returns what the list paid for it, or null */
    finished(ev, out, r) {
      const car = state().current;
      return note('finish', {
        ev: ev.id,
        medal: out?.medal,
        car,
        cls: camp.career.rating(car).class,
        clean: knocks <= camp.career.perk('spare'),
        tray: ev.type === 'tofu' ? clamp(+r.score || 0, 0, 1) : 0,
      });
    },
  };
}

// ---------------------------------------------------------------- the screen (kit: see menu.js)
/** For the pause menu: how many are done */
export function nightlyCount(career) {
  const n = career.state.nightly;
  return n?.list.length ? `${n.list.filter(q => q.done).length}/${n.list.length}` : '';
}
/** Deal if there is none, or a new day has one and nothing is half done. Says whether it did */
export const nightlyDue = career => N.refresh(career, N.today());

export function nightlyScreen({ career, button, panel, sound, gps, go, pop, render, busy }) {
  const s = career.state,
    n = s.nightly,
    day = N.today();
  const where = q => {
    if (q.k === 'trap') return q.at;
    if (q.k === 'trip') return q.at;
    if (q.k !== 'chain') return null;
    const p = N.PLACES.find(x => x.id === q.at);
    return { road: p.road, s: p.s, name: p.name[0].toUpperCase() + p.name.slice(1) };
  };
  const action = (q, i) => {
    if (q.done) return null;
    if (q.ev)
      return button(
        'Go',
        () => {
          sound('ok');
          go('event', q.ev);
        },
        { 'data-k': 'nl-' + i, 'aria-disabled': busy ? 'true' : null, why: 'Finish what you are doing first' },
      );
    const at = where(q);
    return (
      at &&
      button(
        'Set destination',
        () => {
          sound('ok');
          gps.setTarget(at);
          pop(q.k === 'trip' ? 'Destination: the start' : 'Destination set');
        },
        { 'data-k': 'nl-' + i },
      )
    );
  };
  const rows = (n?.list || []).map((q, i) => {
    const w = N.words(q),
      pay = N.pays(q, i),
      part = q.done ? 1 : ['clean', 'night', 'trap', 'chain', 'slide', 'near', 'tofu'].includes(q.k) ? clamp((q.n || 0) / q.t, 0, 1) : 0;
    const bar = mk('div', { className: 'nl-bar' }, mk('i'));
    bar.firstChild.style.width = Math.round(part * 100) + '%';
    bar.setAttribute('aria-hidden', 'true');
    return mk(
      'article',
      { className: 'nl-task' + (q.done ? ' done' : '') },
      mk('h3', {}, N.TIERS[i], q.done ? mk('b', { textContent: 'Done' }) : null),
      mk('p', { textContent: w.text }),
      w.note && !q.done ? mk('small', { textContent: w.note }) : null,
      bar,
      mk(
        'div',
        { className: 'nl-foot' },
        mk('span', {}, mk('em', { textContent: N.progress(q) }), `${yen(pay.cash)} and ${pay.fans.toLocaleString('en-US')} fans`),
        action(q, i),
      ),
    );
  });
  const row = N.inRow(n, day),
    all = N.allDone(n),
    add = n?.list.length ? N.bonus(n) : null;
  const pips = mk('div', { className: 'nl-days' }, ...[0, 1, 2, 3, 4].map(i => mk('i', { className: i < row ? 'on' : '' })));
  pips.setAttribute('aria-hidden', 'true');
  return panel('side', "Tonight's list", '今夜の三本', [
    mk('p', {
      className: 'cm-note',
      textContent: !rows.length
        ? 'Nothing tonight. A new list comes tomorrow.'
        : N.stale(career, day)
          ? 'This is the list you started. A new one is ready.'
          : 'Three things for tonight. A new list every day.',
    }),
    N.stale(career, day)
      ? button(
          "Take today's new list",
          () => {
            sound('ok');
            N.refresh(career, day, true);
            render();
          },
          { 'data-k': 'nl-take' },
        )
      : null,
    ...rows,
    rows.length
      ? mk(
          'div',
          { className: 'nl-row' },
          mk('span', { textContent: `Days in a row: ${row}` }),
          pips,
          mk('small', {
            textContent: all
              ? 'All three done. A new list tomorrow.'
              : `All three: ${yen(add.cash)} and ${add.fans.toLocaleString('en-US')} fans more.`,
          }),
          mk('small', { textContent: 'The bonus grows for five days. A missed day only starts the count again.' }),
        )
      : null,
  ]);
}
