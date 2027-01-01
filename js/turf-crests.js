// The crests of Take over Tokyo: the crews' and the eight to choose yours from. Each a list of strokes and faces on a field of 64 by 64,
// so that the same crest is an SVG in the menus (crest) and paint on the boards along the road (stamp).
const { sin, cos, PI } = Math,
  f = n => Math.round(n * 100) / 100,
  P = (r, a, x = 32, y = 32) => `${f(x + r * sin(a))} ${f(y - r * cos(a))}`,
  ring = (r, x = 32, y = 32) => `M${f(x - r)} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`,
  star = (n, R, r, turn = 0) => 'M' + Array.from({ length: n * 2 }, (_, i) => P(i % 2 ? r : R, turn + (i * PI) / n)).join('L') + 'z',
  /** The same strokes n times round the middle. draw(p): p(radius, degrees off the ray) gives a point */
  round = (n, draw, turn = 0) =>
    Array.from({ length: n }, (_, i) => draw((r, a = 0) => P(r, turn + (i * 2 * PI) / n + (a * PI) / 180))).join('');
// [path, line width or 0 for a face]
export const CRESTS = {
  // a taxi's roof lamp, crossed out: taken
  roppongi: [
    ['M13 38c0-15 7-21 19-21s19 6 19 21z', 3.4],
    ['M8 42h48v7H8z', 0],
    ['M23 23l18 11M41 23L23 34', 4],
  ],
  // a tiger folded out of a page
  jimbocho: [
    ['M12 12l12 7h16l12-7-2 24-18 18-18-18z', 3.2],
    ['M32 19v9M25 20l2 7M39 20l-2 7', 3],
    ['M18 30l9 5-7 1zM46 30l-9 5 7 1zM28 41h8l-4 5z', 0],
    ['M12 40l8 1M13 47l9-3M52 40l-8 1M51 47l-9-3', 2],
  ],
  // a snow crystal made of links
  bay: [
    [round(6, p => `M${p(6)}L${p(26)}M${p(17)}L${p(23, 20)}M${p(17)}L${p(23, -20)}`), 3],
    [star(6, 7, 6, PI / 6), 0],
  ],
  // two ties, crossed
  shimbashi: [
    ['M15 9h11l-2 9 14 28-5 11-9-6L20 19zM49 9H38l2 9-5 10M31 36l-5 10 5 11 9-6 6-20-2-13', 3],
    ['M17 9h8l-2 7h-4zM47 9h-8l2 7h4z', 0],
  ],
  // a coat button
  ginza: [
    [ring(25), 3.4],
    [ring(18), 1.8],
    [ring(4, 25, 25) + ring(4, 39, 25) + ring(4, 25, 39) + ring(4, 39, 39), 0],
    ['M25 25l14 14M39 25L25 39', 2],
  ],
  // two posts and a rope
  shinjuku: [
    ['M14 20v34M50 20v34', 4],
    [ring(5, 14, 14) + ring(5, 50, 14) + 'M8 53h12v4H8zM44 53h12v4H44z', 0],
    ['M14 25c4 20 32 20 36 0', 5],
    ['M32 40v13M28 47l4 7 4-7', 2.6],
  ],
  // a chip with a flash through it
  akihabara: [
    ['M17 17h30v30H17z', 3],
    ['M24 17V9M32 17V9M40 17V9M24 47v8M32 47v8M40 47v8M17 24H9M17 32H9M17 40H9M47 24h8M47 32h8M47 40h8', 2.6],
    ['M36 19L22 35h9l-4 11 15-17h-9z', 0],
  ],
  // the thunder god's drum: three commas
  asakusa: [
    [ring(29), 2.6],
    [round(3, p => ring(8.2, ...p(12.5).split(' ').map(Number))), 0],
    [round(3, p => `M${p(20.7, -6)}A21 21 0 0 1 ${p(24, 96)}A17 17 0 0 0 ${p(8, 44)}z`), 0],
  ],
  // a mast that sends nothing
  shibuya: [
    ['M32 30v26M24 56h16M32 30l-9 26M32 30l9 26', 2.6],
    [ring(4.5, 32, 24), 0],
    ['M22 34a14 14 0 0 1 0-20M42 34a14 14 0 0 0 0-20M15 40a24 24 0 0 1 0-32M49 40a24 24 0 0 0 0-32', 3],
    ['M10 50L54 6', 4],
  ],
  // three cedars
  pass: [
    ['M32 6l10 16h-5l9 14h-6l9 14H15l9-14h-6l9-14h-5z', 0],
    ['M14 24l6 10M50 24l-6 10M10 50l4-8M54 50l-4-8M8 50h8M48 50h8', 2.6],
    ['M32 50v8M8 57h48', 3],
  ],
  // a crate with a ship stencilled on it
  coast: [
    ['M32 5l27 27-27 27L5 32z', 3.2],
    ['M18 36h28l-5 9H23zM25 27h6v7h-6zM33 22h6v12h-6z', 0],
    ['M17 49c4-3 7-3 10 0s7 3 10 0 7-3 10 0', 2.2],
  ],
  // a mountain cracked by frost
  hills: [
    ['M6 52L26 14l7 11 6-7 19 34z', 3.2],
    ['M26 14l7 11-4 5-4-4-6 4z', 0],
    ['M33 30l-5 8 8 3-6 11M36 41l8 2', 2.4],
  ],
  // a clock with one hour more than there are
  final: [
    [ring(26), 3],
    [round(12, p => `M${p(25)}L${p(20)}`), 2.2],
    ['M32 32V15M32 32l11 7', 3.4],
    [star(4, 8, 2.6) + ring(2.8), 0],
    ['M39 5l3 9', 4.4],
  ],
};
/** Yours to choose from: names for whoever cannot see them */
export const MARK_NAMES = ['Moon and wave', 'Lotus', 'Mountain', 'Lightning', 'Eight petals', 'Fox', 'Fan', 'Steering wheel'];
export const MARKS = [
  // moon over a wave
  [
    ['M40 7a18 18 0 1 0 14 28A20 20 0 0 1 40 7z', 0],
    ['M6 46c6-7 12-7 17 0s11 7 17 0 12-7 18 0', 3.6],
    ['M12 56c5-5 9-5 13 0s9 5 13 0 9-5 13 0', 2.6],
  ],
  // a lotus
  [
    ['M32 58C10 54 4 32 10 12c5 12 11 18 18 21-1-8 1-14 4-21 3 7 5 13 4 21 7-3 13-9 18-21 6 20 0 42-22 46z', 3],
    ['M15 30c4 8 9 13 15 16M49 30c-4 8-9 13-15 16M32 34v18', 2.4],
    ['M29 12l3-8 3 8z', 0],
  ],
  // a mountain with a sun behind
  [
    [ring(9, 44, 17), 0],
    ['M4 54l22-34 9 14 7-8 18 28z', 3.4],
    ['M26 20l9 14-5 4-4-5-6 6-3-6z', 0],
  ],
  // two flashes
  [
    ['M36 4L14 36h13l-6 24 27-36H34z', 0],
    ['M50 10l-7 11M14 54l7-11', 3],
  ],
  // a flower of eight petals
  [
    [round(8, p => `M${p(8)}C${p(18, -26)} ${p(28, -20)} ${p(29)}C${p(28, 20)} ${p(18, 26)} ${p(8)}z`), 0],
    [ring(5), 2.6],
  ],
  // a fox
  [
    ['M8 8l14 12h20L56 8l-3 26-21 24L11 34z', 3],
    ['M17 31l10 5-8 2zM47 31l-10 5 8 2zM28 48h8l-4 5z', 0],
    ['M32 20v10M27 20l3 7M37 20l-3 7', 2.4],
  ],
  // a folding fan
  [
    ['M32 54L6 26C20 10 44 10 58 26z', 3],
    ['M32 54L16 19M32 54L26 15M32 54l6-39M32 54l16-35', 2.2],
    [ring(4.5, 32, 54), 0],
    ['M14 35c11-9 25-9 36 0', 2.2],
  ],
  // a steering wheel
  [
    [ring(25), 4.6],
    [ring(7), 0],
    ['M32 38v18M25 30L9 26M39 30l16-4', 4],
  ],
];
const NS = 'http://www.w3.org/2000/svg';
/** A crest as an SVG in the colour of the text round it. of: an area's id, 'final', or the number of one of yours */
export function crest(of, cls = '') {
  const el = document.createElementNS(NS, 'svg');
  el.setAttribute('viewBox', '0 0 64 64');
  el.setAttribute('class', 'tf-crest ' + cls);
  el.setAttribute('aria-hidden', 'true');
  for (const [d, w] of listOf(of)) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', w ? 'none' : 'currentColor');
    p.setAttribute('fill-rule', 'evenodd');
    if (w) {
      p.setAttribute('stroke', 'currentColor');
      p.setAttribute('stroke-width', w);
      p.setAttribute('stroke-linejoin', 'round');
      p.setAttribute('stroke-linecap', 'round');
    }
    el.append(p);
  }
  return el;
}
const listOf = of => (typeof of === 'number' ? MARKS[of] || MARKS[0] : CRESTS[of]);
/** The same, painted on a canvas: size dots wide at x, y */
export function stamp(g, of, x, y, size, color) {
  g.save();
  g.translate(x, y);
  g.scale(size / 64, size / 64);
  g.fillStyle = g.strokeStyle = color;
  g.lineJoin = g.lineCap = 'round';
  for (const [d, w] of listOf(of)) {
    const p = new Path2D(d);
    g.lineWidth = w;
    w ? g.stroke(p) : g.fill(p, 'evenodd');
  }
  g.restore();
}
