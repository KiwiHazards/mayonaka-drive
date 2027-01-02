// node tools/armour.mjs : the armoured cars (js/cars/armour.js, `armour` in a record) without the game. Exits with 1.
//   how many blows of 12 m/s and of 40 m/s each takes at its nose, side and tail before it is a wreck, against every ordinary car
//   one blow never costs more than `most`, a light one under `skin` nothing; bought parts add to the armour; an ordinary car has none
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => (store[k] = v), removeItem: k => delete store[k] };
const { RECORDS } = await import('../js/carlist.js'),
  G = await import('../js/guard.js'),
  D = await import('../js/harm.js');
let bad = 0;
const ok = (v, text, more = '') => {
  if (!v) bad++;
  if (!v) console.log('BAD', text, more);
};
const DIRS = { nose: [1, 0], side: [0, 1], tail: [-1, 0] };
const fresh = (id, own = {}) => {
  const h = D.whole();
  h.guard = G.shares(own, id);
  h.plate = G.armourOf(id);
  return h;
};
const blows = (id, hard, [x, y], own) => {
  const h = fresh(id, own);
  let n = 1;
  while (!D.bruise(h, hard, x, y, 'any').out && n < 999) (n++, D.cool(h, 1, 0));
  return n;
};
const all = { guard: Object.fromEntries(G.GUARD_IDS.map(g => [g, { own: 2, on: 2 }])) },
  tanks = RECORDS.filter(r => r.armour),
  plain = RECORDS.filter(r => !r.armour);
ok(tanks.length === 6 && tanks.every(r => r.group === 'armour'), 'six, all in their own group');
for (const r of plain) ok(!G.armourOf(r.id) && G.ramOf(r.id) === 1 && G.shares({}, r.id) === null && !G.armourSays(r.id), r.id + ': an ordinary car has no armour');
const most = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, Math.max(...plain.map(r => blows(r.id, 12, d)))]));
console.log('blows to a wreck   at 12 m/s: nose side tail   at 40 m/s: nose   with every tougher part   rams');
console.log(`ordinary cars, best        ${most.nose}  ${most.side}  ${most.tail}`);
for (const r of tanks) {
  const n = Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, blows(r.id, 12, d)])),
    hard = blows(r.id, 40, DIRS.nose),
    more = blows(r.id, 12, DIRS.nose, all);
  console.log(`${r.id.padEnd(26)} ${n.nose}  ${n.side}  ${n.tail}   ${hard}   ${more}   ${G.ramOf(r.id)}`);
  for (const k in DIRS) ok(n[k] > most[k] * 1.9, `${r.id}: at least twice an ordinary car, ${k}`, `${n[k]} against ${most[k]}`);
  ok(hard >= 2 * blows('raiden', 40, DIRS.nose), r.id + ': and at 40 m/s', hard);
  ok(more > n.nose, r.id + ': bought parts add to it', `${n.nose} ${more}`);
  ok(G.armourSays(r.id).length > 10 && r.armour.job, r.id + ': says what it is for');
  ok(G.ramOf(r.id) > 1, r.id + ': hits harder than it is hit');
}
console.log(bad ? bad + ' failed' : 'armoured cars ok');
process.exit(bad ? 1 : 0);
