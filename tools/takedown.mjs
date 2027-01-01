// node tools/takedown.mjs : the rules of takedowns (js/takedown.js) without the game. What is a push and what only a bump,
// the spin, when the car may be left to itself, who can be taken down, the money and its limits. Exits with 1.
import { push, turned, limp, clear, fans, BOSSES, Takedown, OUT, SHOT, SLOW, LONG, SIDE, SHUNT, GUARD } from '../js/takedown.js';
import { EVENTS } from '../js/career.js';
import { moments, stretches } from '../js/director.js';

let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  console.log(`${x ? 'ok  ' : 'FAIL'} ${what}`);
};
// vs, vl, ov, ovl, ds, dl, long, wide, steer, gas, brake
const side = (vl, ovl, steer, dl = 1.8) => push(30, vl, 30, ovl, 0, dl, 4.4, 1.7, steer, 1, 0),
  shunt = (vs, ov, gas, brake = 0, ds = 4.4) => push(vs, 0, ov, 0, ds, 0, 4.4, 1.7, 0, gas, brake);
ok(side(3, 0, 1)?.side === 3 && side(-3, 0, -1, -1.8)?.side === -3, 'steered into his side: a push, either way');
ok(!side(3, 0, 0.3) && !side(3, 0, -1) && !side(SIDE - 0.2, 0, 1), 'the wheel not held towards him, or too gently: a bump');
ok(!side(1.6, -3, 1), 'he came into us: not our push');
ok(!side(6, 5, 1), 'both moving across together (a corner): not a push');
ok(shunt(30, 30 - SHUNT - 1, 1)?.side === 0, 'gas into his tail: a push');
ok(!shunt(30, 27, 1) && !shunt(30, 20, 0) && !shunt(30, 20, 1, 1) && !shunt(20, 30, 1, 0, -4.4), 'a touch, a late brake or him into ours: not');

let jump = 0,
  most = 0;
for (let e = 0; e < OUT; e += 1 / 60) {
  const d = turned(e + 1 / 60, 1) - turned(e, 1),
    w = Math.abs(d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI);
  if (e + 1 / 60 < OUT) jump = Math.max(jump, w);
  most = Math.max(most, Math.abs(turned(e, 1)));
}
ok(jump < 0.2 && most > 6 && turned(-1, 1) === 0 && turned(OUT, 1) === 0, `the spin: once round, no step over ${jump.toFixed(2)} rad, straight again`);
let v = 40,
  lost = 0;
for (let e = 0; e < OUT; e += 1 / 60) {
  v = Math.min(limp(e, v, 1 / 60), v + 6 / 60);
  lost += (40 - v) / 60;
}
ok(v > 2 && v < 15 && lost / 40 > 1.5, `out ${OUT} s from 144 km/h: on again at ${(v * 3.6).toFixed(0)}, ${(lost / 40).toFixed(1)} s of road lost so far`);

const me = { v: 30, lat: 0, len: 4.4, wid: 1.7 },
  car = (ds, dl, v, more) => ({ ds, dl, v, len: 4.4, wid: 1.7, ...more });
ok(clear(me, []) && clear(me, [car(80, 0, 30)]) && clear(me, [car(20, 3.5, 0)]), 'an open lane: the car may hold it');
ok(!clear(me, [car(30, 0, 0)]) && !clear(me, [car(40, 0.5, 10)]), 'something slow ahead: it may not');
ok(!clear(me, [car(0, 2, 30)]) && !clear(me, [car(-12, 0, 45)]), 'nor with a car against its side, or one about to run into it');
ok(clear(me, [car(-6, 0.4, 30, { brake: 12 })]), 'the one spinning out behind is left behind');

ok(SHOT / SLOW <= 1.2 && LONG <= 1.2, `the shot is ${(SHOT / SLOW).toFixed(2)} s at a third speed, never over ${LONG} by the clock`);
ok([1, 2, 3, 4, 5].every(c => fans(c) >= 30 && fans(c) <= 100), `fans by chapter ${[1, 2, 3, 4, 5].map(fans)}`);
ok(EVENTS.filter(e => e.boss).every(e => e.rivals.every(r => BOSSES.has(r))), `bosses: ${[...BOSSES]}`);

// who counts, with a campaign of cardboard
const camp = { mode: 'run', ev: { type: 'race', chapter: 2 }, battle: { now: null }, rivals: [], hostiles: [], E: {}, pace: 1 },
  T = new Takedown(camp),
  riku = { r: { id: 'riku' } };
const gen = { r: { id: [...BOSSES][0] } };
ok(T.counts(riku) && T.counts(gen) && !T.counts({ ...riku, done: 40 }), 'a race: yes, a boss too; one already home: no');
ok(T.counts({ r: { id: 'shadow' } }) && T.counts({ r: { id: 'onda' } }), 'who learns you and the keeper: they too');
for (const [what, ev, mode] of [
  ['a duel', { type: 'duel' }],
  ['a pink slip', { type: 'duel', slip: true }],
  ['a rematch', { type: 'duel', mail: true }],
  ['a tandem', { type: 'drift', lead: 'shin' }],
  ['a drag race', { type: 'duel', drag: true }],
  ['a job', { type: 'job' }],
  ['a time trial', { type: 'time' }],
  ['free roam', null, 'roam'],
]) {
  camp.ev = ev;
  camp.mode = mode || 'run';
  const alone = what in { 'a duel': 1, 'a pink slip': 1, 'a rematch': 1, 'a tandem': 1, 'a drag race': 1 };
  ok(T.counts(riku) === alone && (!alone || T.firm(riku)), `${what}: an ordinary rival ${alone ? 'is damaged, but never spun' : 'takes nothing'}`);
  ok(T.counts(gen) === alone, `${what}: a boss ${T.counts(gen) ? 'can' : 'cannot'} be damaged`);
}
camp.mode = 'roam';
camp.battle.now = { phase: 'run', r: riku };
ok(T.counts(riku) && !T.counts({ r: { id: 'nao' } }), 'a highway battle: the one raced, nobody else');
camp.battle.now.phase = 'line';
ok(!T.counts(riku), 'not while lining up');
ok(!T.police, 'no police outside Shake them');
ok(T.shy({ wary: 0 }, 0, 0, 0) === 0 && T.shy({ wary: 1 }, 0.5, 3, 0) > 0 && T.shy({ wary: 1 }, 0.5, 40, 0) === 0, 'a rival keeps away only after he has been taken down');
const r = { push: 2, shove: 3 };
ok(T.adrift(r) > 2 && T.adrift({ push: 1, shove: 3 }) === null && T.adrift({}) === null && GUARD > 0, 'a shoved rival is carried for a moment, then has hold again');
// a film of the race has the moment in it (js/director.js)
const me2 = { x: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1, wid: 1.7 },
  rows = Array.from({ length: 900 }, (_, k) => ({ t: k / 10, go: 1, done: 0, v: 30, slide: 0, air: false, td: k >= 400 ? 1 : 0, me: me2, cars: [] })),
  m = moments(rows);
ok(m.down === 40 && stretches(rows, m).some(([a, b]) => a <= 38 && b >= 43), 'a film of the race shows the takedown');
console.log(bad ? `FAILED ${bad}` : 'all right');
process.exit(bad ? 1 : 0);
