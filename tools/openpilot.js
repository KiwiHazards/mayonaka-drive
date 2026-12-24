/* The automatic driver for a race of your own way (js/openrace.js): it picks a way (turn: what a corner counts to it), makes its
   line and drives it with tools/citypilot.js. openpilot(C, {turn, profile, k, skill, fail}) before each step */
window.openpilot = async (C, o = {}) => {
  const O = await import('./js/openrace.js'),
    { limits, openRects, project } = await import('./js/cityrace.js'),
    { onRoad } = await import('./js/goldghost.js');
  if (!window.citypilot) eval(await (await fetch('tools/citypilot.js')).text());
  const cr = C.cr,
    from = O.fromRoad(C.ev.road, C.ev.s, 1),
    way = O.solve(from, cr.checks, 0, o.turn ?? O.TURN.time),
    seq = way.seq,
    T = O.track({ road: C.ev.road, s: C.ev.s, dir: 1 }, O.onward(seq, O.heading(seq.at(-2), seq.at(-1)))),
    lim = limits(T.line, openRects()),
    me = () => cr.me(),
    at = (x, z, a, b) => project(T.line, x, z, a, b),
    first = at(me().x, me().z, 0, 120),
    fake = { T, lim, u: first.u, e: first.e, me },
    seen = new Map();
  const view = {
    cr: fake,
    body: C.body,
    inp: C.inp,
    get wet() {
      return C.wet;
    },
    get rivals() {
      // the rivals and the traffic that are near his line
      const list = [...C.rivals.map(r => [r, r.city.x, r.city.z, r.v, r.city.h, r.len, r.wid])];
      for (const t of C.E.traffic) if (t.on && t.cs) list.push([t, t.cs.x, t.cs.z, t.v * t.dir, t.cs.h, t.body, t.wid]);
      const out = [];
      for (let [who, x, z, v, h, len, wid] of list) {
        const m = me(),
          d = Math.hypot(x - m.x, z - m.z);
        if (d > 90) continue;
        // where it will be when he gets there, as a driver judges a car crossing
        const n = T.line[Math.min(T.line.length - 1, (fake.u + d) | 0)];
        if (Math.abs(Math.cos(h - n.h)) < 0.5) {
          const t = Math.min(2.5, d / Math.max(12, C.body.speed));
          x += Math.sin(h) * v * t;
          z -= Math.cos(h) * v * t;
        }
        const p = at(x, z, fake.u - 20, fake.u + 90);
        if (p.d < 12) out.push({ city: { u: p.u, e: p.e }, v: v * Math.cos(h - T.line[p.u | 0].h), len, wid });
      }
      return out;
    },
    set read(f) {
      C.read = f;
    },
  };
  return {
    T,
    way,
    fake,
    recovered: 0,
    step() {
      // no further along for eight seconds: as a driver would, he presses the button that puts him back
      if (C.mode === 'run' && (this.t = (this.t || 0) + 1 / 60) > 8) {
        if (fake.u - (this.mark ?? -99) < 15) {
          // back on his own line, clear of the corner (the game's button follows the way the game shows, not his)
          let u = fake.u | 0;
          while (u > 30 && T.line.slice(u - 6, u + 10).some(p => p.arc)) u--;
          const p = T.line[u],
            q = onRoad(p.road, p.x, p.z, p.h);
          C.put(3, q.s, q.lat, 0, p.road);
          C.body.place(q.s, q.lat, 0, q.psi);
          C.sync(0);
          fake.u = u;
          this.recovered++;
        }
        this.mark = fake.u;
        this.t = 0;
      }
      const m = me(),
        p = at(m.x, m.z, fake.u - 25, fake.u + 45);
      if (p.d < 20) ((fake.u = p.u), (fake.e = p.e));
      window.citypilot(view, o);
    },
  };
};
