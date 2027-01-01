// The pins on the full map (pure, Node too: tools/aside.mjs). A pin always stands exactly where its place is. Where several would lie on one
// another the most important one stands for all of them and says how many they are; they come apart as the map is brought nearer.

export const DOT = 14; // pixels: what is locked, speed traps and zones

/**
 * pins: [{x, y, rank, dot}], rank 0 the most important. size: of a whole pin. box: {w, h}.
 * Returns for each of them {x, y, dot, off, n, host}: whether it is left out, how many a pin stands for (itself too), and for one that is
 * left out the pin that stands for it (-1: it lies off this part of the map, or is a dot with no room)
 */
export function gather(pins, size, box) {
  const out = pins.map(p => ({ x: p.x, y: p.y, dot: !!p.dot, off: true, n: 0, host: -1 })),
    order = pins.map((_, i) => i).sort((a, b) => pins[a].rank - pins[b].rank || a - b),
    hosts = [];
  for (const i of order) {
    const p = pins[i],
      o = out[i],
      half = (o.dot ? DOT : size) / 2;
    if (p.x < 4 || p.y < 4 || p.x > box.w - 4 || p.y > box.h - 4) continue; // off this part of the map
    let host = -1,
      least = Infinity;
    for (const k of hosts) {
      const q = out[k],
        gap = half + (q.dot ? DOT : size) / 2,
        d = Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y));
      if (d < gap && d < least) ((least = d), (host = k));
    }
    if (host < 0) {
      o.off = false;
      o.n = 1;
      hosts.push(i);
    } else if (!o.dot) {
      o.host = host;
      out[host].n++;
    }
  }
  return out;
}
