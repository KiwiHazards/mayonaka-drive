// The two car meets in the save, Node only: "Show yours" is counted for each by itself, the second field is only there once
// something is in it, and both are read back exactly (exits with 1). Also: node --import ./tools/reads.mjs tools/meetsave.mjs
import { Career } from '../js/career.js';

let bad = 0;
const ok = (yes, what) => {
  console.log(`${yes ? 'ok  ' : 'FAIL'} ${what}`);
  if (!yes) bad++;
};
const again = c => new Career(JSON.stringify(c));

const c = new Career();
c.pickStarter('tsubame');
for (let i = 0; i < 300; i++) again(c);
ok(!('shownRoof' in c.state), 'a new save has no roof field');
c.state.stats.km = 120;
c.state.shown = 100;
const old = again(c);
ok(old.state.shown === 100 && !('shownRoof' in old.state), 'an old save keeps the first meet and gains nothing');
c.state.shownRoof = 110.4;
let r = again(c);
ok(r.state.shown === 100 && r.state.shownRoof === 110.4, 'both read back exactly');
ok(JSON.stringify(again(r)) === JSON.stringify(r), 'and again');
c.state.shownRoof = 0;
ok(again(c).state.shownRoof === 0, 'shown at the start of everything is kept');
for (const v of ['7', -1, null, {}]) {
  c.state.shownRoof = v;
  ok(!('shownRoof' in again(c).state), `${JSON.stringify(v)} is left out`);
}
process.exit(bad ? 1 : 0);
