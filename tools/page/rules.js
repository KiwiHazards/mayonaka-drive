// PORT=8123 node tools/page.mjs OUT page/rules.js PART=flow | rate IDS=street1,street2 SEEDS=3 PACE=1 : house rules (js/rules.js) in the game.
// flow: every rule reaches the game, none can be changed in an event, a battle, a chase or a cup, going back to automatic loses the
// gears' part, what the results say is what was paid, a pink slip and a time trial keep their rivals and times.
// rate: races and duels by the automatic drivers (tools/citypilot.js, on the loop tools/racer.js) under every rule for rivals. Give all the arguments.
const { EVENTS } = await import('./js/career.js'),
  { profile } = await import('./js/drive.js'),
  CUP = await import('./js/cups.js'),
  R = await import('./js/rules.js');
let seed = 5;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
const st = C.career.state,
  out = [];
st.cash = 1e6;
st.fans = 1e6;
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.save = () => {};
C.E.pop = () => {};
let res = null;
C.E.showResults = (e, r) => (res = r);
if ('PART' === 'rate') {
  window.D_ = D;
  eval(RACER);
  if (!window.citypilot) eval(await (await fetch('tools/citypilot.js')).text());
  for (const id of ['kagero', 'suisei', 'raiden']) C.career.owns(id) || C.career.addCar(id);
  const CAR = { 2: 'kagero', 3: 'suisei', 4: 'raiden', 5: 'raiden' };
  const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 }); // the loop races: tools/racer.js
  for (const rule of ['easy', 'normal', 'hard', 'demon'])
    for (const id of 'IDS'.split(',')) {
      const e = EVENTS.find(x => x.id === id),
        said = [];
      for (let n = 0; n < SEEDS; n++) {
        seed = 11 + n * 97;
        st.current = CAR[e.chapter] || 'tsubame';
        C._rc = null;
        C.house.force({ rivals: rule });
        C.roam();
        res = null;
        delete C.read;
        C.start(id);
        let t = 0,
          gap = 0;
        while (!res && t < 400)
          step(1 / 60, {}, () => {
            t += 1 / 60;
            if (e.city) window.citypilot(C, { profile, k: PACE });
            else window.racer(C, S, { prof, k: PACE });
            if (C.mode === 'run') gap = Math.min(...C.rivals.map(r => C.gone - r.gone));
          });
        said.push(`${res ? (e.type === 'duel' ? (res.won ? 'won' : 'lost') : res.place) : 'unfinished'} (${gap | 0} m)`);
      }
      out.push(`${rule} ${id}: ${said.join(', ')}`);
    }
  return out.join('\n');
}
let bad = 0;
const ok = (is, what) => {
  if (!is) bad++;
  out.push((is ? 'ok   ' : 'BAD  ') + what);
};
const H = C.house,
  race = EVENTS.find(e => e.id === 'race2'),
  time = EVENTS.find(e => e.type === 'time' && !e.road);
C.roam();
ok(H.now === 100 && C.hud().rate === 100 && !st.rules, 'standard: 100 % and nothing in the save');
C.start('race2');
const was = C.rivals.map(r => r.pace);
ok(!H.choose({ rivals: 'demon' }) && H.rivals === 'normal' && !!H.shut(), 'locked on the grid: ' + H.shut());
step(5);
ok(C.rewind.uses === 3, 'three rewinds');
ok(C.mode === 'run' && !H.choose({ damage: 'off' }), 'and in the race');
C.roam();
ok(H.choose({ rivals: 'demon', rewinds: 'none', gears: 'manual', boost: 'off', police: 'on' }), 'free roam: they change');
ok(H.rate(race) === 170 && C.manual, `demon, no rewinds, manual: ${H.rate(race)} %`);
ok(H.rate('road') === 110, `on the road ${H.rate('road')} %`);
C.start('race2');
ok(C.rivals.every((r, i) => Math.abs(r.pace / was[i] - 1.04) < 1e-9), 'rivals 4 % faster');
step(5);
ok(C.rewind.uses === 0, 'no rewinds');
ok(C.hud().rate === 170, 'the HUD says so');
C.manual = false;
step(0.1);
C.manual = true;
step(0.1);
ok(H.now === 160, 'automatic for a moment: the gears no longer count');
res = null;
C.place = 1;
const cash = st.cash;
C.end(true);
for (let i = 0; i < 40 && !res; i++) step(0.2);
ok(res?.pct === 160 && st.cash - cash === res.cash + (res.nightly?.cash || 0) + (res.bonus || 0), `paid ${st.cash - cash}, results say ${res?.cash} at ${res?.pct} %`);
C.roam();
step(0.1);
ok(H.now === 110, 'free roam: the gears count again');
C.start(time.id);
ok(H.now === 130, `${time.id}: no rivals, so no pay for them: ${H.now} %`);
C.roam();
H.force({ gears: 'auto', rewinds: 'one', damage: 'show', rivals: 'easy' });
ok(H.rate(race) === 65 && st.rules.damage === 'show', 'easy, chart only, one rewind: ' + H.rate(race));
D.enter(0);
C.put(0, 900, -5.4, 0);
step(0.5);
ok(C.battle.challenge('kei') || C.battle.challenge(Object.keys((await import('./js/career.js')).RIVALS)[0]), 'a battle begins');
ok(!!H.shut() && H.now === 55 || H.now === 60, `in a battle: locked, ${H.now} %`);
C.battle.drop();
C.roam();
C.police.state = 'chase';
ok(!H.choose({ police: 'off' }), 'locked in a chase: ' + H.shut());
C.police.state = 'calm';
st.cup = { id: 'sodium', car: 'tsubame', n: 1, done: [] };
ok(!H.choose({ rivals: 'normal' }), 'locked in a cup: ' + H.shut());
delete st.cup;
// together with damage to your own car (js/harm.js): a wreck in front is no win, and none under "chart only"
H.force({ ...R.STANDARD });
const smash = () => {
    for (let i = 0; i < 12; i++) {
      C.harm.wait = 0;
      C.crash(40, 1, 'wall', -2);
    }
  },
  onRoad = () => {
    for (let i = 0; i < 40 && C.mode !== 'run'; i++) step(0.5);
    C.place = 1;
  };
delete st.cup;
ok(CUP.enter(C.career, 'sodium', 'tsubame', 5).ok && C.cup.start(), 'a cup begins');
onRoad();
for (const r of C.rivals) r.gone = -500; // you are far in front
smash();
ok(C.harm.out, 'wrecked while leading a round');
const cupState = st.cup;
step(3);
ok(cupState.done.length === 1 && cupState.done[0].at(-1) === '0', 'a wreck is last in the round: ' + cupState.done);
C.roam();
delete st.cup;
const told = [],
  { raced } = C.mail;
C.mail.raced = (ev, won, ids) => (told.push(won), raced.call(C.mail, ev, won, ids));
C.start(race.id);
onRoad();
for (const r of C.rivals) r.gone = -500;
smash();
step(3);
ok(C.result?.why === 'Your car is wrecked' && told[0] === false, 'the rivals do not think you beat them');
C.mail.raced = raced;
C.roam();
H.force({ damage: 'show' });
C.start(race.id);
onRoad();
smash();
step(3);
ok(C.mode === 'run' && !C.harm.out, 'chart only: driving on');
C.roam();
C.crash(30, 1, 'wall', -2);
ok(C.harm.hit > 0, 'a dent');
H.force({ damage: 'off' });
ok(C.harm.hit === 0, 'off: the dent is gone');
C.start(race.id);
onRoad();
smash();
ok(C.mode === 'run' && C.harm.hit === 0, 'off: nothing happened');
C.roam();
// ---- traffic, police, brakes, view and map
H.force({ ...R.STANDARD });
ok(H.busy(0.5) === 0.5 && H.law.every(x => x === 1) && !H.locks && !H.blind, 'standard changes none of them');
C.roam();
C.E.rig.set(0);
ok(H.choose({ ...R.REALISTIC }), 'realistic rules sealed');
step(0.2);
ok(C.E.rig.id === 'cockpit', 'put into the seat');
ok(H.now === 100 + R.parts(H.set, 'road').reduce((a, p) => a + p.pct, 0) && H.now === 190, `realistic on the road: ${H.now} %`);
ok(H.blows === 1.5 && H.faults === 1 && H.spread && H.wreck === 'last', 'damage: hard blows, last straw');
ok(H.law[0] > 1, 'strict police');


C.E.rig.set(0);
step(0.1);
ok(H.now === 175, 'from outside the seat does not pay: ' + H.now);
ok(H.rate(race) === 195, 'an event on its card still promises it: ' + H.rate(race));
C.E.rig.set(2);
step(0.1);
ok(H.now === 190, 'back in the seat it does');
C.start('race2');
onRoad();
step(0.2);
ok(H.now === 195 && H.locks, 'in the race ' + H.now);
const many = C.E.traffic.length * H.busy(race.traffic ?? 0.5);
step(12);
ok(C.E.traffic.filter(t => t.on).length <= Math.round(many) && many > C.E.traffic.length * (race.traffic ?? 0.5), 'heavier traffic: ' + C.E.traffic.filter(t => t.on).length);
C.E.rig.set(0);
step(0.1);
C.E.rig.set(2);
step(0.1);
ok(H.now === 180, 'one look from outside loses it for the race: ' + H.now);
ok(H.law.every(x => x === 1), 'in an event the police are as ever');
C.roam();
// how bad a crash is, and when it is over
const hit = set => {
  H.force({ ...R.STANDARD, ...set });
  C.start(race.id);
  onRoad();
  C.harm.wait = 0;
  C.crash(14, 1, 'wall', -2);
  const n = C.harm.front;
  smash();
  const o = C.harm.out;
  C.roam();
  return [n, o];
};
const [soft] = hit({ blows: 'light' }),
  [mid] = hit({}),
  [hard] = hit({ blows: 'hard' });
ok(soft < mid && mid < hard, `one crash: ${[soft, mid, hard].map(x => x.toFixed(2))}`);
ok(!hit({ wreck: 'never' })[1] && hit({ wreck: 'any' })[1], 'never wrecked, wrecked at once');
H.force({ ...R.STANDARD });
H.force({ police: 'off' });
ok(!C.police.on && !st.rules?.police, 'police off');
H.force({ police: 'soft' });
ok(C.police.on && H.set.police === 'soft', 'and lenient');
ok(H.choose({ ...R.STANDARD }) && !st.rules && H.now === 100, 'back to standard: nothing left in the save');
out.push(bad ? `${bad} BAD` : 'all right');
return out.join('\n');
