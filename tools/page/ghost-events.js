// PORT=8123 node tools/page.mjs OUT page/ghost-events.js PART=0 OF=3 : page/events.js with a stored ghost already waiting for every
// timed event, so that each one is replayed while it is driven. The lines must be those of page/events.js against main.
const G = await import('./js/ghost.js'),
  { EVENTS: ALL, eventLength } = await import('./js/career.js');
const rec = new G.Recorder();
localStorage.removeItem('mayonaka.ghosts');
localStorage.removeItem('mayonaka.ghost');
for (const [i, e] of ALL.filter(e => e.type === 'time' && !e.road).entries()) {
  rec.reset(false);
  for (let t = 0; t < 60; t += 1 / 20) rec.add(t, 45 * t, -2.1, 0, 0, 0, 45);
  G.store(e.id, { p: G.PHYSICS, n: eventLength(e), t: 60, at: i + 1, car: ['tsubame', 'kagero', 'suisei', 'raiden'][i % 4], look: [1, 1, 1], d: G.pack(rec) });
}
// page.mjs puts the automatic driver's source and the numbers where the words stand, here too: so the words are spelled apart
const pilotSrc = PILOT,
  text = (await (await fetch('./tools/page/events.js')).text())
    .replace('PIL' + 'OT', () => JSON.stringify(pilotSrc))
    .replaceAll('PA' + 'RT', String(PART))
    .replaceAll('% O' + 'F ', '% ' + OF + ' ');
let shown = 0;
const see = C.ghost.pose.bind(C.ghost);
C.ghost.pose = dt => {
  see(dt);
  if (C.ghost.car?.group.visible) shown++;
};
const out = await new (Object.getPrototypeOf(async function () {}).constructor)('D', 'C', 'S', 'step', text)(D, C, S, step);
return out + `\n(ghost drawn in ${shown} steps)`;
