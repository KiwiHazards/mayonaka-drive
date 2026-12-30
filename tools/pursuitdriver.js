/* The automatic driver of the hot pursuit races (js/hotrace.js): racer.js, who also sees the police and hears where the gap of a road block is.
   chaser(C, S, {prof, who: 'good' | 'average' | 'poor'}) before each step. lane, top: where and how fast somebody else wants it (page/patrol.js). A poor one looks late, brakes little and takes the easy gap, spikes and all */
window.WHO = {
  good: { k: 0.99, wait: 0.12, sees: 330, through: 30, narrow: 25, easy: 0 },
  average: { k: 0.94, wait: 0.2, sees: 230, through: 27, narrow: 21, easy: 0.3 },
  poor: { k: 0.86, wait: 0.36, sees: 130, through: 26, narrow: 20, easy: 0.7 },
};
window.chaser = (C, S, o) => {
  const w = WHO[o.who], m = (C._ch ||= {}), hot = C.hot, q = hot?.up === 1 && S.di === hot.now.di ? hot.now : null, d = q ? q.at - C.gone : -1;
  let lane = null, top = 0;
  if (q && m.q !== q) ((m.q = q), (m.easy = q.easy && Math.random() < w.easy));
  if (q && d > -4 && d < w.sees) {
    const way = m.easy ? q.easy : q.gap, v = q.easy && !m.easy ? w.narrow : w.through, off = Math.abs(C.body.lat - way.lat);
    if (d < 175 || way.lat > -3.5) lane = way.lat; // the traffic waits further out than this
    top = Math.sqrt(v * v + 14 * Math.max(0, d - 24));
    if (d < 46 && off > way.wide / 2 - C.body.width / 2 + 0.25) top = Math.min(top, 5 + d * 0.35);
  }
  // held up by them: pick the side with more room and push
  m.slow = C.mode === 'run' && C.time > 5 && C.body.speed < 7 ? (m.slow || 0) + 1 / 60 : 0;
  const push = m.slow > 0.5 && C.hostiles.some(h => h.on && h.gap < 9) && !(q && Math.abs(d) < 30);
  if (push && !m.push) {
    const at = x => Math.min(...C.hostiles.filter(h => h.on && h.gap < 12).map(h => Math.abs(h.lat - x)), 9);
    m.lat = at(Math.max(-6.4, C.body.lat - 2.4)) > at(Math.min(6.4, C.body.lat + 2.4)) ? Math.max(-6.4, C.body.lat - 2.4) : Math.min(6.4, C.body.lat + 2.4);
  }
  m.push = push;
  // nose to nose with somebody: back off a little
  m.back = m.back > 0 ? m.back - 1 / 60 : m.slow > 1.3 && C.body.speed < 1.2 ? 1.1 : 0;
  if (m.back > 1) m.slow = 0;
  if (o.top) top = top ? Math.min(top, o.top) : o.top;
  racer(C, S, { prof: o.prof, k: w.k, wait: w.wait, police: true, top, push, lane: to => lane ?? (push ? m.lat : (o.lane?.(to) ?? to)) });
  if (m.back > 0) C.read = () => Object.assign(C.inp, { steer: C.body.lat > 0 ? 0.5 : -0.5, gas: 0, brake: 1, hand: 0, up: 0, down: 0, nos: 0 });
};
