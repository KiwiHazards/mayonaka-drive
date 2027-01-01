// The fan club in the game: the live house from each tab, a token bought at the counter, a group at the kerb greeted, and a
// request. PART=house, street or all. Stills as OUT-<name>. With TOUCH=1 W=390 H=844 too.
const wait = async (ok, n = 600) => {
  for (let i = 0; i < n && !ok(); i++) await new Promise(r => setTimeout(r, 200));
  return !!ok();
};
await D.startCampaign();
await wait(() => D.world[3]);
C.E.fade = f => f();
C.career.pickStarter('tsubame');
D.menu().close();
C.workshop.leave();
C.roam();
C.career.tips = () => [];
C.career.rumour = () => null;
C.police.due = () => false;
const st = C.career.state;
Object.assign(st, { fans: 64000, cash: 60_000_000 });
st.cars.tsubame.look = { ...st.cars.tsubame.look, paint: 2 };
C.career.tokens;
const click = k => document.querySelector(`[data-k="${k}"]`)?.click();
const errors = [];
addEventListener('error', e => errors.push(e.message));
let out = '';
if ('PART' !== 'street') {
  D.menu().open('fans');
  for (const tab of ['club', 'tokens', 'request', 'sponsors']) {
    click('tab-' + tab);
    C.live.snap = true;
    D.frame(1 / 60, true);
    await photo(tab);
  }
  click('tab-tokens');
  const before = C.career.tokens,
    cash = st.cash;
  C.live.snap = true;
  D.frame(1 / 60, true);
  click('token');
  await new Promise(r => setTimeout(r, 500));
  await photo('ask');
  click('pay');
  await step(0.2);
  D.frame(1 / 60, true);
  await photo('bought');
  out = JSON.stringify(JSON.stringify({ live: C.live.on, tokens: [before, C.career.tokens], paid: cash - st.cash, errors }));
  D.menu().close();
}
if ('PART' !== 'house') {
  D.menu().close();
  C.workshop.leave();
  C.live.leave();
  C.roam();
  st.fans = 64000;
  const F = await import('/js/fanclub.js');
  const { today } = await import('/js/nightly.js');
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 });
  const g = F.groupsOf(today(), F.levelOf(st.fans), 1)[0] || F.groupsOf(today(), 5)[0],
    s = F.SPOT[g.spot.id || g.spot];
  S.run = true;
  D.rig.set(0);
  Object.assign(D.rig.drag, { x: 0, y: 0, zoom: 1, t: 0 });
  document.body.classList.remove('inshop');
  D.rig.shift = D.rig.lift = 0;
  C.put(3, s.s - 16, s.side * 3, 0, s.road);
  await step(1);
  D.rig.snap = true;
  D.frame(1 / 60, true);
  await photo('group');
  const fans = st.fans;
  C.fanclub.horned();
  await step(0.8);
  D.rig.snap = true;
  D.frame(1 / 60, true);
  await photo('greet');
  out += ' ' + JSON.stringify({ spot: s.id, built: C.fanclub.built, won: st.fans - fans, req: st.fanclub?.req, errors });
}
return out;
