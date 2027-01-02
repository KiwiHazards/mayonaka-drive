// node tools/floor.mjs : what the skill floor pays (js/warehouse.js): moves, families, the club's car, the colour, old saves. Exits with 1.
const W = await import('../js/warehouse.js'),
  { Career } = await import('../js/career.js'),
  { hasTint, howTo, TINTS } = await import('../js/clubnights.js');
let bad = 0;
const ok = (name, yes, got = '') => {
  if (!yes) bad++;
  console.log((yes ? 'ok    ' : 'WRONG ') + name, yes ? '' : got);
};
const all = W.MOVES.map(m => m.id),
  fresh = () => {
    const c = new Career();
    c.pickStarter('tsubame');
    return c;
  },
  again = c => new Career(JSON.parse(JSON.stringify(c.state)));
ok('every move is in one family', all.length === new Set(all).size && W.FAMILIES.flatMap(f => f.has).join() === all.join(), all.join());
{
  const c = fresh(),
    cash = c.state.cash;
  ok('no record before the first move', !again(c).state.floor && !W.carDue(c.state));
  W.learn(c.state, 'drift');
  ok('a move pays 10,000', c.state.cash === cash + 10000, c.state.cash - cash);
  W.learn(c.state, 'drift');
  ok('once', c.state.cash === cash + 10000);
  const last = W.FAMILIES[0].has.slice(1).map(id => W.learn(c.state, id)).pop();
  ok('a family pays 100,000 with its last move', last.families.length === 1 && c.state.cash === cash + 150000, c.state.cash - cash);
  const d = again(c);
  W.collect(d.state);
  ok('nothing twice after loading', d.state.cash === c.state.cash);
  ok('no car and no colour yet', !d.floorCar('look').ok && !hasTint(d.state, 'hands') && !!howTo(TINTS.find(t => t.id === 'hands')));
  let r;
  for (const id of all) ((r = W.learn(d.state, id)), id);
  ok('all of them: 24 moves and 5 families', d.state.cash === cash + all.length * 10000 + 500000, d.state.cash - cash);
  ok('the colour is there', hasTint(d.state, 'hands'));
  ok('the car is due', W.carDue(d.state));
  const at = d.state.current,
    got = d.floorCar();
  const e = again(d),
    k = e.state.cars.kagero;
  ok('the car comes as it stands in the hall', got.ok && k.parts.engine === 2 && k.look.wheels === 2 && k.design?.length > 5 && k.owned.length === 3, JSON.stringify(k));
  ok('you stay in your own, and it comes once', e.state.current === at && !W.carDue(e.state) && !e.floorCar('money').ok);
}
for (const choice of ['look', 'money']) {
  const c = fresh();
  c.addCar('kagero');
  c.state.cars.kagero.parts = { engine: 3 };
  c.state.cars.kagero.tale = { s: 5 };
  for (const id of all) W.learn(c.state, id);
  const cash = c.state.cash;
  ok('who has one is asked', !c.floorCar().ok && W.carDue(c.state));
  c.floorCar(choice);
  const k = again(c).state.cars.kagero;
  ok(
    choice + ': yours is kept',
    k.parts.engine === 3 && (choice === 'look' ? k.parts.turbo === 1 && !!k.design && c.state.cash === cash : !k.parts.turbo && !k.design && c.state.cash > cash + 2e6),
    JSON.stringify(k),
  );
}
{
  // a save from the first evening: fifteen moves and 60,000 for them all
  const c = fresh();
  c.state.floor = { done: ['drift', 'near', 'switch', 'hold', 'corner', 'wall'], paid: 1 };
  const d = again(c),
    cash = d.state.cash,
    r = W.collect(d.state);
  ok('moves learned before are paid', r.moves === 6 && r.families.length === 1 && d.state.cash === cash + 160000, d.state.cash - cash);
  ok('junk in a save is dropped', !new Career({ ...d.state, floor: { done: ['x'], cash: 1e9 } }).state.floor && W.cleanFloor({ done: ['drift'], cash: 99, fam: ['y'], car: 7 }).cash === 1);
}
console.log(bad ? bad + ' WRONG' : 'all right');
process.exit(bad ? 1 : 0);
