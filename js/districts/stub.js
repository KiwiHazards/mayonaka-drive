import { rng } from '../kit.js';
export default (id, name, jp, road, kind) => ({
  id,
  name,
  jp,
  road,
  kind,
  segs: [
    [300, 0],
    [250, 1 / 500],
    [250, 0],
    [250, -1 / 400],
    [350, 0],
  ],
  sky: ['#d9695c', '#8f3f66', '#4a2a62', '#1b1c4d', '#0b0d2b'],
  amb: ['#5a5a96', '#5a3a4c'],
  fog: [0.0022, 1.35, 0.55],
  lamp: { gap: 30, style: kind === 'street' ? 'street' : kind, color: '#ffd79a' },
  cross: [500],
  build(ctx) {
    const r = rng(4);
    for (let s = ctx.T0 + 14; s < ctx.T1 - 12; s += 16)
      for (const sd of [-1, 1]) {
        const h = 10 + r() * 40;
        ctx.chunks
          .at(s)
          .at(ctx.path.faceRoad(s, sd * 20))
          .building(0, 0, 0, 15, h, 15, { style: (r() * 5) | 0, seed: r() });
        if (r() < 0.6)
          ctx.chunks
            .at(s)
            .set('#fff', 2.2, 0, 1)
            .sign(ctx.atlas.sign('ジャズ', { vertical: true }), 6, 5, 8.2, 1.4);
      }
    return { update() {} };
  },
});
