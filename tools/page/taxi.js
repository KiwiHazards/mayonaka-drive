// PORT=8123 node tools/page.mjs OUT page/taxi.js RUN=all|tour|moods|rewind|roads|lines (the last: TOUCH=1 W=390 H=844 too)
// The night taxi in the game. Nobody in casual mode or before chapter 2; somebody waves in chapter 2 and is picked up by
// stopping and pressing Enter; every place is driven to by the automatic driver; every mood driven for real, to both ends;
// the black car; the line at the top; leaving, events and saves.
const T = await import('./js/taxi.js'),
  L = await import('./js/taxi-lines.js'),
  N = await import('./js/net.js'),
  { router } = await import('./tools/router.js'),
  WHICH = 'RUN'.startsWith('R') ? 'all' : 'RUN',
  bad = [],
  out = [],
  ok = (c, what) => c || bad.push(what);
let seed = 7;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
ok(!document.getElementById('taxi') && !document.querySelector('.tx-one'), 'something of the taxi in casual mode');
await D.startCampaign();
for (let i = 0; i < 300 && !D.world[3]; i++) await new Promise(r => setTimeout(r, 100));
C.E.fade = f => f();
C.career.pickStarter('tsubame');
D.menu().close();
C.roam();
const pop = C.E.pop;
C.E.pop = () => {};
C.police.enabled = false;
C.police.step = () => {};
S.run = true;
const taxi = C.taxi,
  b = C.body,
  clamp = (x, a, c) => Math.max(a, Math.min(c, x)),
  driver = C.read, // the player's own keys
  make = (...a) => {
    const r = router(D, C, S, N, ...a); // takes over C.read
    r.read = C.read;
    C.read = driver;
    return r;
  },
  road = () => C.road;
C.put(0, 500, -2.1, 0);
step(40);
ok(!taxi.waiting, 'somebody waves in chapter 1');
// chapter 2
C.career.state.done.boss1 = { medal: 'gold', best: 1 };
ok(C.career.chapter() === 2, 'not chapter 2');

/** Stop at the kerb beside a place, from a little short of it */
const auto = make(24);
const stopAt = (p, side) => {
  let t = 0;
  C.read = () => {
    const i = C.inp,
      d = Math.cos(b.psi) < 0 ? -1 : 1,
      left = (p.s - b.s) * d,
      want = clamp(left * 0.45, 0, 9),
      lat = (left > 30 ? 2.1 : 5.6) * side;
    i.hand = i.nos = i.up = i.down = 0;
    i.steer = clamp((clamp(((lat - b.lat) * d) / 9, -0.35, 0.35) - Math.atan2(Math.sin(b.psi - (d < 0 ? Math.PI : 0)), Math.cos(b.psi - (d < 0 ? Math.PI : 0)))) * 2.5, -1, 1);
    i.gas = b.speed < want && left > 0.5 ? 0.5 : 0;
    i.brake = b.u > 0.3 && (b.speed > want + 0.7 || left <= 0.5) ? 0.8 : 0;
    return i;
  };
  while (t < 40 && !(Math.abs(b.s - p.s) < 9 && b.speed < 0.6)) ((t += 0.25), step(0.25));
  C.read = driver;
  return t < 40;
};
/** Put the car short of a place, driving towards it */
const before = (p, far = 70) => {
  const di = N.ROAD[p.road].di;
  C.put(di, p.s - far, -2.1, 0, p.road);
  C.clearTraffic(150);
};
/** The last metres by hand. Arrived right on top of it, or missed: back up the road and come again (not by put: that would end the ride) */
const park = p => {
  for (let go = 0; go < 3 && taxi.riding; go++) {
    const d = Math.cos(b.psi) < 0 ? -1 : 1;
    if (go || (p.s - b.s) * d < 4) (b.place(p.s - d * 45, -2.1 * d, 0, d > 0 ? 0 : Math.PI), C.sync(0));
    C.clearTraffic(60);
    stopAt(p, -d);
    step(1);
  }
};
/** The automatic driver to a place, then stop there. Returns seconds taken or what went wrong */
const go = (p, who = auto, limit = 420) => {
  C.read = who.read;
  let t = 0;
  if (!who.trip({ road: p.road, s: p.s })) return 'no route';
  const near = () => road() === p.road && Math.abs(b.s - p.s) < 45;
  while (t < limit && taxi.riding && !near()) {
    step(0.5, {}, () => who.tick());
    t += 0.5;
  }
  if (!taxi.riding) return t;
  if (!near()) return `not there after ${t} s, at ${road()} ${b.s | 0}`;
  park(p);
  return t;
};
const pick = o => {
  D.menu().close(); // whatever a failed step left open
  const p = T.PLACE[o.at];
  before(p);
  taxi.wave(o);
  stopAt(p, -1);
  step(0.3);
  if (C.near?.kind !== 'taxi') return false;
  C.action();
  return taxi.riding;
};

// ---- somebody waves of their own accord, and is picked up with the real keys
C.put(0, 420, -2.1, 0);
let seen = null;
for (let i = 0; i < 90 && !seen; i++) (step(1), (seen = taxi.waiting));
ok(seen, 'nobody waved in 90 s on Roppongi');
if (seen) {
  const p = T.PLACE[seen.at];
  ok(C.hud().map.rivals.some(r => r.friend && r.road === p.road), 'not on the maps');
  // on from here without `put`, which would send them away
  (b.place(Math.max(b.s, p.s - 70), -2.1, 0, 0), C.sync(0), C.clearTraffic(150));
  ok(stopAt(p, -1), 'could not stop beside them');
  step(0.5);
  ok(C.near?.kind === 'taxi', 'no sign to take them');
  ok(C.hud().prompt?.text.startsWith('Give a lift'), 'prompt: ' + C.hud().prompt?.text);
  ok(!document.getElementById('taxi').hidden && document.querySelector('#taxi p').textContent === seen.hi, 'their line is not shown');
  dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter' }));
  step(0.3);
  ok(taxi.riding && !C.idle, 'Enter did not take them');
  ok(seen.mood === 'lost' || C.hud().goal?.name, 'no destination');
  C.career.state.cash = 0;
  // a marker while someone is in the back: once to be told, again to let them out
  const spot = { kind: 'garage', id: 'garage', name: 'x' };
  C.near = spot;
  ok(taxi.action(spot) && taxi.riding, 'the first press did not hold');
  ok(!taxi.action(spot) && !taxi.riding, 'the second press did not let them out');
  ok(C.idle && !C.hud().goal && C.career.state.cash === 0, 'something left over');
}
// an event, or the map's fast travel, ends it without a fare
const any = () => taxi.stranger(T.PLACE.noodles, 'hurry');
ok(pick(any()), 'pick up');
C.start('hello');
step(0.5);
ok(!taxi.riding && !taxi.waiting && document.getElementById('taxi').hidden, 'still aboard in an event');
C.roam();
ok(pick(any()), 'pick up again');
C.put(0, 900, -2.1, 0);
ok(!taxi.riding, 'still aboard after the car was put elsewhere');
step(30);
ok(!C.career.state.taxi, 'a save field before the first fare');

// ---- every line fits in two on this screen
C.roam();
step(1);
const el = document.querySelector('#taxi p'),
  box = document.getElementById('taxi');
box.hidden = false;
box.classList.add('talk'); // as wide as when somebody is talking
box.querySelector('b').hidden = false;
box.querySelector('b').textContent = 'Mr Okuda';
box.querySelector('span').hidden = false;
box.querySelector('span').replaceChildren((await import('./js/taxi-faces.js')).taxiFace('okuda'));
el.hidden = false;
const every = [...L.REGULARS.flatMap(r => r.rides.flatMap(q => q.slice(3, 6))), ...Object.values(L.STRANGERS).flat(), ...Object.values(L.PARTING).flat(2), ...Object.values(L.ASIDES).flat()];
let most = 0;
for (const t of every) {
  el.textContent = t;
  const n = Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
  most = Math.max(most, n);
  if (n > 2) bad.push(`${n} lines at ${innerWidth}: ${t}`);
}
out.push(`${every.length} lines, at most ${most} high at ${innerWidth}x${innerHeight}`);
box.hidden = true;
if (WHICH === 'lines') return [...out, bad.length ? 'FAIL\n' + bad.join('\n') : 'lines: all well'].join('\n');

// ---- every place can be driven to and stopped at
if (WHICH === 'all' || WHICH === 'tour') {
  const order = [...T.PLACES],
    other = make(17, true, 5);
  let got = 0,
    again = 0,
    secs = 0;
  for (let i = 0; i < order.length; i++) {
    // from seven places back; where the automatic driver loses its way, once more from another and more slowly
    const to = order[(i + 7) % order.length];
    let why = '';
    for (const [k, from] of [order[i], order[(i + 3) % order.length], order[(i + 15) % order.length]].entries()) {
      const o = taxi.offer({ mood: 'hurry', at: from.id, to: to.id, hi: 'Go.', good: 'Good.', bad: 'Bad.', face: 'p0' }),
        n = C.career.state.taxi?.n || 0;
      if (!pick(o)) {
        why += ` could not pick up at ${from.id};`;
        continue;
      }
      const t = go(to, k ? other : auto);
      if ((C.career.state.taxi?.n || 0) === n + 1) {
        got++;
        if (k) again++;
        secs += t;
        why = '';
        break;
      }
      why += ` from ${from.id}: ${t}, ${road()} ${b.s | 0} lat ${b.lat.toFixed(1)};`;
      taxi.moved();
    }
    if (why) bad.push(`${to.id}:${why}`);
  }
  out.push(`${got} of ${order.length} places driven to and stopped at (${again} at a second go), ${(secs / got) | 0} s a ride on average`);
}

// ---- every mood, driven for real, to both ends
if (WHICH === 'all' || WHICH === 'moods') {
  const ride = (mood, from, to, extra, bad_) => {
    const via = mood === 'sad' ? 'bath' : undefined,
      o = taxi.offer({ mood, at: from, to, via, hi: 'Go.', good: 'Pleased.', bad: 'Cross.', face: 'p1' });
    ok(pick(o), mood + ': no pick up');
    if (!taxi.riding) return (bad.push(`${mood}: ${road()} ${b.s | 0} lat ${b.lat.toFixed(1)} mode ${C.mode} near ${C.near?.kind} idle ${C.idle} waiting ${!!taxi.waiting}`), new Set());
    const said = new Set();
    let gap = 0;
    const top = mood === 'thrill' ? 'fast' : mood === 'sleepy' || mood === 'sad' ? 'slow' : 'mid',
      d = make(...{ slow: [14, true, 5], mid: [mood === 'lost' ? 22 : 30], fast: [30] }[top]);
    const legs = via ? [T.PLACE[via], T.PLACE[to]] : [T.PLACE[to]];
    if (bad_) extra();
    let result = taxi.ride;
    for (const [k, p] of legs.entries()) {
      C.read = d.read;
      d.trip({ road: p.road, s: p.s });
      let t = 0;
      while (t < 420 && taxi.riding && !(road() === p.road && Math.abs(b.s - p.s) < (k < legs.length - 1 ? 25 : 45))) {
        step(0.5, {}, () => {
          d.tick();
          if (mood === 'sleepy' || mood === 'sad' || mood === 'tail') C.clearTraffic(60); // this driver cannot brake gently, or weave
        });
        t += 0.5;
        const q = document.querySelector('#taxi p');
        if (q && !q.hidden) said.add(q.textContent);
        if (taxi.ride) ((gap = Math.max(gap, taxi.ride.gap || 0)), (result = taxi.ride));
      }
      if (k === legs.length - 1) park(p);
    }
    C.read = driver;
    const q = document.querySelector('#taxi p')?.textContent;
    const r = result;
    out.push(
      `${mood}${bad_ ? ' (badly)' : ''}: ${from} to ${to}, ${r.len | 0} m, ${r.time | 0} s of ${r.target}; hits ${r.m.hits}, fun ${r.m.fun.toFixed(1)}, rough ${r.m.rough.toFixed(2)}, way ${r.m.way.toFixed(2)}, ${mood === 'tail' ? `gap ${gap | 0} m, shaken ${r.m.shaken}, ` : ''}"${q}"`,
    );
    ok(!taxi.riding, mood + ': never arrived');
    ok(q === (bad_ ? 'Cross.' : 'Pleased.'), `${mood}${bad_ ? ' badly' : ''}: ended with "${q}" (${T.judge(r).why})`);
    return said;
  };
  C.clearTraffic();
  // the automatic driver can be boxed in or run into in traffic: a good ride gets three goes, and the number is printed
  const goes = (mood, from, to) => {
    const had = bad.length;
    for (let go = 1; go <= 3; go++) {
      bad.length = had;
      if (taxi.riding) taxi.moved();
      ride(mood, from, to);
      if (bad.length === had) return go > 1 && out.push(`${mood}: pleased at go ${go}`);
    }
  };
  goes('hurry', 'arcade', 'school');
  goes('thrill', 'noodles', 'curry');
  ride('sleepy', 'bakery', 'flowers');
  ride('sad', 'cinema', 'bench');
  const said = ride('lost', 'toys', 'flowers');
  ok([...said].some(t => [L.ASIDES.left, L.ASIDES.right, L.ASIDES.straight, L.ASIDES.branch, L.ASIDES.exit].includes(t)), 'the lost one said no way: ' + [...said]);
  const gone = ride('tail', 'noodles', 'curry');
  ok(gone.has(L.ASIDES.shaken), 'never said they were gone');
  // badly: a knock, or too long about it
  for (const [mood, from, to] of [
    ['hurry', 'arcade', 'school'],
    ['thrill', 'noodles', 'curry'],
    ['sleepy', 'bakery', 'flowers'],
    ['sad', 'cinema', 'bench'],
    ['lost', 'toys', 'flowers'],
    ['tail', 'noodles', 'curry'],
  ])
    ride(mood, from, to, () => {
      taxi.touch(6);
      taxi.ride.time += 1.2;
      taxi.touch(6);
      taxi.ride.time += 1.2;
      taxi.touch(6);
    }, true);
}

// ---- rewind: what a ride measures goes back with the car; a pick-up and a fare are never gone back over
if (WHICH === 'all' || WHICH === 'rewind') {
  const R = C.rewind,
    h = D.held,
    P = C.E.P,
    dt = 1 / 60,
    KEYS = ['left', 'right', 'gas', 'brake'],
    one = () => {
      S.t += dt;
      C.update(dt);
    },
    hold = m => KEYS.forEach((k, i) => (h[k] = !!(m & (1 << i)))),
    lane = (lat, v) => {
      const face = Math.cos(b.psi) < 0 ? -1 : 1,
        off = face > 0 ? b.psi : b.psi - Math.PI * Math.sign(b.psi),
        err = (lat * face - b.lat) * face * 0.12 - off * 2.2;
      return (err < -0.12 ? 1 : 0) | (err > 0.12 ? 2 : 0) | (b.speed < v ? 4 : 0) | (b.speed > v + 4 ? 8 : 0);
    },
    now = () => {
      const r = taxi.ride,
        q = taxi.behind,
        a = [b.s, b.lat, b.psi, b.u, r?.time, r?.driven, r?.load, r?.gap, r?.near, r?.nsaid, ...Object.values(r?.m || {}), q?.d, q?.at, q?.x, q?.z];
      for (const t of C.E.traffic) a.push(t.on ? 1 : 0, t.on ? t.s : 0, t.on ? t.lat : 0);
      return a.map(x => x || 0);
    },
    far = (x, y) => Math.max(...x.map((v, i) => Math.abs(v - y[i]))),
    drive = secs => {
      for (let i = 0; i < secs * 60; i++) (hold(lane(-2.1, 14)), one());
      hold(0);
    },
    /** Hold the button for some seconds, then let go */
    back = secs => {
      h.rew = true;
      for (let i = 0; i < secs * 60; i++) one();
      const on = R.on;
      h.rew = false;
      one();
      return on;
    },
    ask = (mood, from, to, via) => taxi.offer({ mood, at: from, to, via, hi: 'Go.', good: 'Pleased.', bad: 'Cross.', face: 'p1' });
  C.roam();
  S.run = true;
  // the black car, the measures and the traffic: the same keys again give the same drive
  ok(pick(ask('tail', 'noodles', 'curry')), 'rewind: pick up');
  ok(R.tape.n <= 1, 'the pick-up can be gone back over: ' + R.tape.n + ' frames');
  drive(3);
  const noted = [];
  for (let i = 0; i < 360; i++) {
    const m = lane(i < 200 ? -2.1 : -5.4, 14);
    hold(m);
    one();
    noted.push({ m, t: R.clock, a: now() });
  }
  hold(0);
  ok(back(2), 'the button did nothing with a passenger aboard');
  const i0 = noted.findIndex(q => Math.abs(q.t - R.clock) < 1e-9);
  ok(i0 >= 0 && i0 < 300, 'went back to no step that was noted: ' + i0);
  let worst = 0;
  if (i0 >= 0) {
    worst = far(now(), noted[i0].a);
    for (let i = i0 + 1; i < noted.length; i++) (hold(noted[i].m), one(), (worst = Math.max(worst, far(now(), noted[i].a))));
  }
  hold(0);
  ok(worst < 0.001, 'the drive after a rewind differs by ' + worst);
  out.push(`rewind: ${((noted.length - i0) / 60).toFixed(1)} s driven again, apart by ${(worst * 1000).toFixed(3)} mm at most (car, traffic, black car, measures)`);
  // knocks, near misses (the band hears them too), time, the car shaken off
  const was = { hits: taxi.ride.m.hits, near: taxi.ride.near, fun: taxi.ride.m.fun, time: taxi.ride.time };
  let beat = 0;
  const hit = C.groove.hit.bind(C.groove);
  C.groove.hit = () => (beat++, hit());
  drive(1);
  taxi.touch(6);
  C.feat('Near miss', 100, true, 'near');
  taxi.ride.m.shaken = 1;
  drive(1);
  ok(taxi.ride.m.hits === was.hits + 1 && taxi.ride.near === was.near + 1 && beat === 1, `knock ${taxi.ride.m.hits}, near ${taxi.ride.near}, band ${beat}`);
  back(2);
  C.groove.hit = hit;
  ok(taxi.ride.m.hits === was.hits && taxi.ride.near === was.near && taxi.ride.m.fun <= was.fun + 1 && taxi.ride.time < was.time + 0.2 && !taxi.ride.m.shaken, `not taken back: hits ${taxi.ride.m.hits}, near ${taxi.ride.near}, time ${taxi.ride.time - was.time}, shaken ${taxi.ride.m.shaken}`);
  // a slide: the passenger counts it and the band still hears the car
  drive(0.5);
  const slid = taxi.ride.m.slide;
  b.u = 14;
  b.w = 7;
  for (let i = 0; i < 20; i++) one();
  ok(taxi.ride.m.slide > slid, 'a slide was not measured');
  taxi.moved();
  // the quiet place, passed and then not passed
  C.roam();
  S.run = true;
  ok(pick(ask('sad', 'cinema', 'bench', 'bath')), 'rewind: sad pick up');
  drive(3);
  const via = T.PLACE.bath;
  (b.place(via.s - (Math.cos(b.psi) < 0 ? -12 : 12), b.lat, 0, b.psi), C.sync(0));
  if (C.road !== via.road) C.E.setRoad?.(via.road);
  drive(0.3);
  taxi.ride.m.via = 0;
  taxi.ride.goal.s = -1;
  drive(1);
  const before_ = R.tape.n;
  taxi.ride.m.via = 1;
  drive(1);
  back(1.5);
  ok(taxi.ride.m.via === 0 && taxi.ride.goal.s === via.s && before_ > 2, `the quiet place stayed passed: via ${taxi.ride.m.via}, goal ${taxi.ride.goal.s}`);
  // the radio: turned down beside the player's own volume, which is never touched
  const slider = document.getElementById('vol'),
    set = v => ((slider.value = v), slider.dispatchEvent(new Event('input'))),
    stored = () => Math.round(JSON.parse(localStorage.mayonaka || '{}').vol * 100);
  set(60);
  ok(P.ducked === 0.25 && P.vol === 0.6 && stored() === 60, `volume changed in a ride: ducked ${P.ducked}, vol ${P.vol}, stored ${stored()}`);
  set(70);
  dispatchEvent(new Event('pagehide'));
  ok(stored() === 70, 'the page closed mid ride would keep ' + stored());
  // the fare: rewinding after it takes nothing back and pays nothing twice
  C.career.state.cash = 0;
  taxi.arrive();
  ok(P.ducked === 1 && P.vol === 0.7, `after the ride: ducked ${P.ducked}, vol ${P.vol}`);
  const paid = JSON.stringify([C.career.state.cash, C.career.state.taxi]);
  drive(1);
  back(3);
  ok(!taxi.riding && JSON.stringify([C.career.state.cash, C.career.state.taxi]) === paid, 'the fare was touched by a rewind');
  // a pick-up just made cannot be rewound, so the music stays as the ride has it
  drive(3);
  ok(pick(ask('sad', 'cinema', 'bench', 'bath')), 'rewind: third pick up');
  back(1);
  ok(taxi.riding && P.ducked === 0.25, 'rewound over a pick-up');
  taxi.moved();
  ok(P.ducked === 1, 'left ducked');
  h.rew = false;
  if (WHICH === 'rewind') return [...out, bad.length ? 'FAIL\n' + bad.join('\n') : 'rewind: all well'].join('\n');
}

// ---- a ride over a slip road and one into the parking garage: it goes on, nothing breaks, rewind keeps out of the way
if (WHICH === 'all' || WHICH === 'roads') {
  const R = C.rewind,
    one = () => {
      S.t += 1 / 60;
      C.update(1 / 60);
    },
    /** Down the middle of whatever road this is, until there() */
    along = (there, lat, v, secs = 90) => {
      let n = 0,
        off = 0,
        broken = 0;
      C.read = () => {
        const i = C.inp,
          d = Math.cos(b.psi) < 0 ? -1 : 1,
          want = N.ROAD[C.road].ramp ? 0 : lat * d,
          psi = b.psi - (d < 0 ? Math.PI : 0);
        i.hand = i.nos = i.up = i.down = 0;
        i.steer = clamp((clamp(((want - b.lat) * d) / 9, -0.35, 0.35) - Math.atan2(Math.sin(psi), Math.cos(psi))) * 2.5, -1, 1);
        i.gas = b.speed < v ? 0.6 : 0;
        i.brake = b.speed > v + 3 ? 0.6 : 0;
        return i;
      };
      while (n < secs * 60 && !there()) {
        (one(), n++);
        C.clearTraffic(60);
        if (C.ramps.on) off += R.tape.n ? 1 : 0;
        const q = taxi.behind;
        if (![b.s, b.lat, taxi.ride?.time ?? 0, taxi.ride?.gap ?? 0, q?.x ?? 0, q?.z ?? 0].every(Number.isFinite)) broken++;
      }
      C.read = driver;
      ok(!broken, 'a broken number on the way');
      ok(!off, 'the tape kept frames on a slip road');
      return there();
    };
  C.roam();
  S.run = true;
  // on to the expressway from the end of Hakusan-dori, somebody who is being followed in the back
  const o = taxi.offer({ mood: 'tail', at: 'bath', to: 'billiards', hi: 'Go.', good: 'Pleased.', bad: 'Cross.', face: 'p1' });
  ok(pick(o), 'roads: pick up');
  (b.place(700, 2.1 * (Math.cos(b.psi) < 0 ? -1 : 1), 12, 0), C.sync(0));
  let slip = 0;
  ok(
    along(() => (C.ramps.on && (slip ||= R.why()), S.di === 1 && !C.ramps.on), 2.1, 24),
    'never got over the slip road: ' + C.road + ' ' + (b.s | 0),
  );
  ok(slip === 'Not on a slip road', 'rewind on a slip road: ' + slip);
  ok(taxi.riding && C.hud().goal?.name, 'the ride did not live through the slip road');
  along(() => false, -2.1, 24, 6);
  ok(taxi.riding && R.why() === null && R.tape.n > 2, `after the slip road: riding ${taxi.riding}, rewind "${R.why()}", ${R.tape.n} frames`);
  out.push(`over the slip road with a passenger: still aboard on ${C.road}, the black car ${taxi.ride?.gap | 0} m back (shaken ${taxi.ride?.m.shaken})`);
  taxi.moved();
  // into the parking garage and out again
  C.roam();
  S.run = true;
  ok(pick(taxi.offer({ mood: 'tail', at: 'school', to: 'market', hi: 'Go.', good: 'Pleased.', bad: 'Cross.', face: 'p1' })), 'garage: pick up');
  const door = N.DOOR;
  (b.place(door.s, -8.5, 7, -Math.PI / 2), C.sync(0));
  C.read = () => ((C.inp.gas = b.speed < 7 ? 0.5 : 0), (C.inp.steer = C.inp.brake = 0), C.inp);
  for (let n = 0; n < 600 && S.di !== 5; n++) one();
  C.read = driver;
  ok(S.di === 5, `not in the garage: di ${S.di}, ${C.road} s ${b.s | 0} lat ${b.lat.toFixed(1)}`);
  along(() => b.s > 45, 2, 8, 20);
  ok(taxi.riding && !taxi.waiting && C.hud().goal?.name && R.why() === null, 'the ride did not go on in the garage');
  step(1);
  D.pose(1 / 60);
  (b.place(12, -2, 7, Math.PI), C.sync(0));
  C.read = () => ((C.inp.gas = b.speed < 7 ? 0.5 : 0), (C.inp.steer = C.inp.brake = 0), C.inp);
  for (let n = 0; n < 600 && S.di === 5; n++) one();
  C.read = driver;
  ok(S.di === 3 && taxi.riding, `out of the garage: di ${S.di}, riding ${taxi.riding}`);
  out.push(`into the parking garage and out with a passenger: still aboard on ${C.road}`);
  taxi.moved();
  if (WHICH === 'roads') return [...out, bad.length ? 'FAIL\n' + bad.join('\n') : 'roads: all well'].join('\n');
}

// ---- the story, the save and Records
const reg = taxi.regular(L.REGULARS[0]);
ok(reg && pick(reg), 'a regular: pick up');
taxi.arrive();
ok(C.career.state.taxi, 'no taxi field');
if (!C.career.state.taxi) return 'FAIL\n' + [...bad, ...out].join('\n');
ok(C.career.state.taxi.reg.tanabe?.[0] >= 1, 'the story did not move on');
ok(taxi.regular(L.REGULARS[0]).hi === L.REGULARS[0].rides[C.career.state.taxi.reg.tanabe[0]][3], 'not their next ride');
const saved = JSON.parse(JSON.stringify(C.career.state));
C.career.replace(saved);
ok(C.career.state.taxi?.n === saved.taxi.n, 'lost on reload');
D.menu().open('records');
ok(document.querySelectorAll('.tx-one').length >= 1, 'Records has nobody');
D.menu().close();
C.leaveMode();
ok(document.getElementById('taxi').hidden, 'a line left in casual mode');
C.E.pop = pop;
return [...out, bad.length ? 'FAIL\n' + bad.join('\n') : 'taxi in the game: all well'].join('\n');
