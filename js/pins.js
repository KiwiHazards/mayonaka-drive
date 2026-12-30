// The pins on the full map, so that none lies on another (pure, Node too: tools/aside.mjs). The ones that matter most keep their place;
// the others move a little aside, with a thin line to where they belong. Where a crowd leaves no room a medal already won becomes a dot,
// and what still does not fit waits until the map is nearer.

export const DOT = 14; // pixels: what is locked, speed traps, and pins that had to give way

/**
 * pins: [{x, y, rank, dot}], rank 0 the most important (0 and 1 always stay). size: of a whole pin. box: {w, h}. blocked: [[l, t, r, b]].
 * Returns for each of them {x, y, dot, off}: where it goes, whether it is a dot, and whether it is left out
 */
export function spread(pins, size, box, blocked = []) {
  const out = pins.map(p => ({ x: p.x, y: p.y, dot: !!p.dot, off: true })),
    placed = blocked.map(([l, t, r, b]) => ({ x: (l + r) / 2, y: (t + b) / 2, w: (r - l) / 2, h: (b - t) / 2 })),
    order = pins.map((_, i) => i).sort((a, b) => pins[a].rank - pins[b].rank || a - b),
    find = (p, s) => {
      const half = s / 2 + 1,
        free = (x, y) =>
          x >= half + 1 &&
          y >= half + 1 &&
          x <= box.w - half - 1 &&
          y <= box.h - half - 1 &&
          !placed.some(q => Math.abs(q.x - x) < q.w + half && Math.abs(q.y - y) < q.h + half);
      if (free(p.x, p.y)) return [p.x, p.y];
      for (let r = s * 0.35; r <= size * 1.9; r += s * 0.35)
        for (let i = 0; i < 16; i++) {
          const a = (i * Math.PI) / 8,
            x = p.x + Math.cos(a) * r,
            y = p.y + Math.sin(a) * r;
          if (free(x, y)) return [x, y];
        }
      return null;
    };
  for (const i of order) {
    const p = pins[i],
      o = out[i];
    if (p.x < 4 || p.y < 4 || p.x > box.w - 4 || p.y > box.h - 4) continue; // off this part of the map
    let at = find(p, o.dot ? DOT : size);
    if (!at && !o.dot && p.rank > 1) ((o.dot = true), (at = find(p, DOT)));
    if (!at && p.rank > 1) continue;
    [o.x, o.y] = at || [p.x, p.y];
    o.off = false;
    const half = (o.dot ? DOT : size) / 2 + 1;
    placed.push({ x: o.x, y: o.y, w: half, h: half });
  }
  return out;
}
