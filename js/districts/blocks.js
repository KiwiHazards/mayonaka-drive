// The city blocks of downtown: corner buildings, shop fronts, what closes each long view, alleys and the roofs behind.
import { THREE, lin, rng, pick, Mesher } from '../kit.js';
import { jimbocho } from './quarters/jimbocho.js';
import { akihabara } from './quarters/akihabara.js';
import { shimbashi } from './quarters/shimbashi.js';
import { ginza } from './quarters/ginza.js';
import { hill } from '../hills.js';
import { Lifted } from './grid.js';
import * as K from './quarters/common.js';
import { VIA } from './viaduct.js';
import { shopSpans } from './quarters/shoplots.js';
import { DOOR, AT } from '../garageroad.js';
import { inGarage, inMouth, buildFront, PITS } from './mouth.js';

const Y = 0.16, // pavement height
  END = 24.8, // width of what closes a road
  DETAIL = 190, // small things are drawn only this near
  CELL = 125;
const RY = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };
const CORNER = { se: 0, ne: Math.PI / 2, nw: Math.PI, sw: -Math.PI / 2 };

export function buildBlocks(layer, blocks, grid) {
  const r = layer.rand,
    STYLE = { jimbocho: null, akihabara: null, shimbashi: null, ginza: null };
  const make = { jimbocho, akihabara, shimbashi, ginza };
  for (const k in make) STYLE[k] = make[k](layer.atlas, rng(k.length * 131 + 7));

  const fine = new Map(), // detail meshes by cell
    steam = [],
    spins = [];
  const detail = (x, z) => {
    const i = Math.floor(x / CELL),
      k = Math.floor(z / CELL),
      key = i * 1000 + k;
    if (!fine.has(key)) fine.set(key, { m: new Lifted(), x: (i + 0.5) * CELL, z: (k + 0.5) * CELL });
    return fine.get(key).m;
  };
  const M = new THREE.Matrix4(),
    v = new THREE.Vector3();
  /** a drawing context for a lot whose frame stands at x, z turned by ry. gone: nothing of it is kept, so that the houses after it are the same */
  function context(x, z, ry, w, D, shift = 0, gone = false, y = Y) {
    M.makeRotationY(ry).setPosition(x, y, z);
    const world = M.clone(),
      // on a slope a house stands between the middle and the high end of its front, on a base of stone down to the low end
      ends = [-0.5, 0, 0.5].map(k => hill(x + Math.cos(ry) * w * k, z - Math.sin(ry) * w * k)),
      up = (ends[1] + Math.max(...ends)) / 2,
      c = {
        w,
        D,
        shift,
        r,
        m: (gone ? new Mesher() : layer.solid(x, z)).at(world),
        d: (gone ? new Mesher() : detail(x, z)).at(world),
        g: (gone ? new Mesher() : layer.haze(x, z)).at(world),
        lamp(lx, ly, lz, o) {
          if (gone) return;
          c.m.at(c.m.M);
          v.set(lx, ly, lz).applyMatrix4(c.m.M);
          layer.lamp(v.x, v.y, v.z, o);
        },
        steam(lx, ly, lz, s = 1) {
          v.set(lx, ly, lz).applyMatrix4(c.m.M);
          const k = r();
          if (!gone) steam.push([v.x, v.y + up, v.z, s, k]);
        },
        spin(lx, ly, lz, s = 1) {
          v.set(lx, ly, lz).applyMatrix4(c.m.M);
          if (!gone) spins.push([v.x, v.y + up, v.z, s]);
        },
      };
    if (!gone) for (const q of [c.m, c.d, c.g]) q.stand(up);
    const deep = up - Math.min(...ends);
    if (!gone && deep > 0.05) c.m.set('#3a363e', 0.05).box(0, -deep - 0.4, -D / 2 - 0.02, w, deep + 0.4, D, 'td');
    return c;
  }

  // ---------- where each road stops against a block: a landmark takes that stretch ----------
  const ends = blocks.flatMap(b => b.ends.map(e => ({ ...e, b })));
  const counts = {};
  const nextOf = (kind, q) => (counts[kind + q] = (counts[kind + q] ?? -1) + 1);

  blocks.forEach((b, bi) => {
    const Q = STYLE[b.quarter],
      bw = b.x1 - b.x0,
      bd = b.z1 - b.z0,
      cx = (b.x0 + b.x1) / 2,
      cz = (b.z0 + b.z1) / 2,
      sides = new Set(b.faces.map(f => f.side));
    const S = Math.min(Q.size, bw / 2, bd / 2);
    // corners first, unless a landmark already stands there
    const taken = { n: [], s: [], e: [], w: [] };
    for (const cn of b.corners) {
      const [ns, ew] = cn.side,
        x = ew === 'e' ? b.x1 : b.x0,
        z = ns === 's' ? b.z1 : b.z0;
      if (ends.some(e => e.b === b && Math.hypot(e.x - x, e.z - z) < END / 2 + 1)) continue;
      const c = context(x, z, CORNER[cn.side], S, S);
      const j = grid.JUNCTIONS.find(q => q.id === cn.junction);
      c.clock = b.quarter === 'ginza' && j.id === 'chuo-harumi' && cn.side === 'se';
      Q.corner(c, nextOf('corner', b.quarter));
      taken[ns].push([x + (ew === 'e' ? -S : 0), x + (ew === 'e' ? 0 : S)]);
      taken[ew].push([z + (ns === 's' ? -S : 0), z + (ns === 's' ? 0 : S)]);
    }
    for (const e of b.ends) {
      const along = e.side === 'n' || e.side === 's',
        lo = along ? b.x0 : b.z0,
        hi = along ? b.x1 : b.z1,
        at = along ? e.x : e.z,
        a = Math.max(lo, at - END / 2),
        z = Math.min(hi, at + END / 2),
        mid = (a + z) / 2,
        c = context(along ? mid : e.x, along ? e.z : mid, RY[e.side], z - a, Math.min(14, (along ? bd : bw) - 2));
      Q.end(c, nextOf('end', b.quarter));
      taken[e.side].push([a, z]);
    }
    for (const f of b.faces) taken[f.side].push(...shopSpans(b, f)); // built by quarters/shops.js
    // the shop fronts fill what is left of each face
    for (const f of b.faces) {
      const side = f.side,
        along = side === 'n' || side === 's',
        lo = along ? b.x0 : b.z0,
        hi = along ? b.x1 : b.z1,
        edge = side === 's' ? b.z1 : side === 'n' ? b.z0 : side === 'e' ? b.x1 : b.x0,
        D = Math.min(Q.depth, (along ? bd : bw) / 2);
      let from = lo,
        i = 0;
      const shift = (bi * 5 + side.charCodeAt(0)) % 17,
        mouth = f.road === DOOR.road && side === 'e' && lo < AT.z && hi > AT.z ? [1e9, -1e9] : null; // the way into the parking garage
      for (const [a, z] of [...taken[side].sort((p, q) => p[0] - q[0]), [hi, hi]]) {
        let len = a - from;
        while (len > 2.5) {
          const [wl, wh] = Q.width;
          let w = wl + r() * (wh - wl);
          if (len - w < wl) w = len <= wh * 1.15 ? len : len / 2;
          const mid = from + w / 2,
            gone = !!mouth && inMouth(from, from + w),
            c = context(along ? mid : edge, along ? edge : mid, RY[side], w, D, shift, gone);
          if (gone) ((mouth[0] = Math.min(mouth[0], from)), (mouth[1] = Math.max(mouth[1], from + w)));
          if (w < 4) K.body(c, 0, 0, w, 9, D, { wall: pick(r, Q.mid.walls), style: 0, seed: r() });
          else Q.front(c, i++);
          from += w;
          len -= w;
        }
        from = Math.max(from, z);
      }
      if (mouth) buildFront(context(edge, AT.z, RY[side], 12, D, 0, false, 0), layer.atlas, AT.z - mouth[1], AT.z - mouth[0]);
    }
    // ground, and the taller buildings behind the front row
    const g = layer.solid(cx, cz).at(new THREE.Matrix4());
    const floor = (x0, z0, x1, z1, y = Y - 0.005) => {
      const n = Math.ceil((x1 - x0) / 8),
        k = Math.ceil((z1 - z0) / 8),
        X = i => x0 + ((x1 - x0) * i) / n,
        Z = i => z0 + ((z1 - z0) * i) / k;
      let steep = false;
      for (let i = 0; i <= n && !steep; i++) for (let q = 0; q <= k && !steep; q++) steep = Math.abs(hill(X(i), Z(q))) > 0.03;
      if (!steep) return g.stand(0).quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
      g.stand(null);
      for (let i = 0; i < n; i++)
        for (let q = 0; q < k; q++) g.quad([X(i), y, Z(q + 1)], [X(i + 1), y, Z(q + 1)], [X(i + 1), y, Z(q)], [X(i), y, Z(q)]);
    };
    g.set('#24202a', 0.02);
    if (b.x0 < AT.x && b.x1 > AT.x - 40 && b.z0 < AT.z && b.z1 > AT.z) {
      // lower under the ramp of the parking garage
      const [[ax, az, bx, bz], [, cz, dx, dz]] = PITS;
      floor(b.x0, b.z0, ax, b.z1);
      floor(ax, b.z0, bx, az);
      if (b.z1 > bz) floor(ax, bz, bx, b.z1);
      floor(ax, az, bx, Math.min(bz, b.z1), -0.14);
      floor(bx, b.z0, b.x1, cz);
      floor(bx, dz, b.x1, b.z1);
      floor(bx, cz, b.x1, dz, -0.14);
    } else floor(b.x0, b.z0, b.x1, b.z1);
    const inset = s => (sides.has(s) ? Q.depth + 0.8 : 1),
      x0 = b.x0 + inset('w'),
      x1 = b.x1 - inset('e'),
      z0 = b.z0 + inset('n'),
      z1 = b.z1 - inset('s');
    if (x1 - x0 < 6 || z1 - z0 < 6) return;
    const nx = Math.max(1, Math.round((x1 - x0) / 23)),
      nz = Math.max(1, Math.round((z1 - z0) / 23)),
      sx = (x1 - x0) / nx,
      sz = (z1 - z0) / nz;
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < nz; k++) {
        const x = x0 + (i + 0.5) * sx,
          z = z0 + (k + 0.5) * sz,
          m = (inGarage(x, z, sx, sz) ? new Mesher() : layer.solid(x, z)).at(new THREE.Matrix4()),
          [hl, hh] = Q.mid.h,
          h = hl + r() * (hh - hl) * (i && k && i < nx - 1 && k < nz - 1 ? 1 : 0.75),
          w = sx - 1.5 - r() * 3,
          d = sz - 1.5 - r() * 3,
          wall = pick(r, Q.mid.walls);
        m.stand?.(Math.min(...[-1, 1].flatMap(a => [-1, 1].map(b => hill(x + (a * w) / 2, z + (b * d) / 2)))));
        // bare flat roofs, no parapets: these are only seen over the front row
        const block = (x, y, z, w, h, d, bright) => {
          m.building(x, y, z, w, h, d, { wall, style: Q.mid.style, seed: r(), bright, skip: 't' });
          m.set('#1c1a26').quad([x - w / 2, y + h, z + d / 2], [x + w / 2, y + h, z + d / 2], [x + w / 2, y + h, z - d / 2], [x - w / 2, y + h, z - d / 2]); // prettier-ignore
        };
        block(x, Y, z, w, h, d, Q.mid.bright);
        if (r() < 0.45) {
          block(x + (r() - 0.5) * 3, Y + h, z, w * 0.55, 3 + r() * 5, d * 0.55, 0.6);
        } else if (r() < 0.4) {
          m.set('#ff3030', 4, 0, 4, r()).box(x, Y + h + 2.4, z, 0.4, 0.4, 0.4);
          m.set('#2a2834').box(x, Y + h, z, 0.15, 2.4, 0.15);
        }
      }
  });

  alleys();

  /** the narrow ways between blocks: lanterns, pipes, machines and a lit end */
  function alleys() {
    const vend = [
      ['#d83028', 'つめたい'],
      ['#e8e8f0', 'あたたかい'],
      ['#2858c8', 'のみもの'],
    ].map(([col, t]) =>
      layer.atlas.draw(36, 62, g => {
        K.px(g, col, 0, 0, 36, 62);
        K.px(g, '#f4faff', 3, 4, 30, 34);
        for (let y = 7; y < 34; y += 11)
          for (let x = 5; x < 30; x += 6) {
            K.px(g, ['#c83020', '#2a8a50', '#d8a020', '#3050b0'][(x + y) % 4], x, y, 4, 7);
          }
        K.TC(g, t.slice(0, 3), 18, 40, col === '#e8e8f0' ? '#c02018' : '#ffffff', 10);
        K.px(g, '#14141c', 6, 53, 24, 5);
      }),
    );
    let n = 0;
    for (const a of blocks)
      for (const b of blocks) {
        const ew = Math.abs(b.x0 - a.x1 - 4.4) < 0.1 && a.z0 === b.z0 && a.z1 === b.z1,
          ns = Math.abs(b.z0 - a.z1 - 4.4) < 0.1 && a.x0 === b.x0 && a.x1 === b.x1;
        if (!ew && !ns) continue;
        const mid = ew ? a.x1 + 2.2 : a.z1 + 2.2,
          lo = ew ? a.z0 : a.x0,
          hi = ew ? a.z1 : a.x1,
          Q = STYLE[a.quarter];
        const g = layer.solid(ew ? mid : (lo + hi) / 2, ew ? (lo + hi) / 2 : mid).at(new THREE.Matrix4()),
          [u0, u1, w0, w1] = ew ? [mid - 2.2, mid + 2.2, lo, hi] : [lo, hi, mid - 2.2, mid + 2.2];
        g.set('#2a242c', 0.03, 0.4).quad([u0, Y, w1], [u1, Y, w1], [u1, Y, w0], [u0, Y, w0]);
        // under the railway on the Shimbashi side: a brick arch at each mouth and every so often behind it
        if (ew && Math.abs(mid - VIA.x) < 1 && a.quarter === 'shimbashi') for (let z = lo + 0.3; z < hi; z += 13.6) arch(mid, z);
        // each mouth that opens onto a road
        const mouths = [
          [ew ? 'n' : 'w', lo],
          [ew ? 's' : 'e', hi],
        ].filter(([side]) => a.faces.some(f => f.side === side));
        for (const [side, at] of mouths) {
          // frame at the mouth, looking out to the road; the alley runs back along -z
          const c = context(ew ? mid : at, ew ? at : mid, RY[side], 4.4, 10),
            k = n++;
          for (let i = 0; i < 4; i++) {
            const z = -1.2 - i * 3.2,
              y = 4.1 - (i % 2) * 0.3;
            c.d.set('#14101a').bar([-2.2, y + 0.55, z], [2.2, y + 0.55, z], 0.03);
            for (const x of [-1.2, 0, 1.2]) K.lantern(c.m, x, y, z, 0.18, 0.46, Q.alley.lantern, 1.3);
          }
          for (const s of [-1, 1]) {
            c.d
              .set('#4a4652', 0.08)
              .box(s * 2.08, 0, -2.5 - (s > 0), 0.14, 5.8, 0.14, 'd')
              .box(s * 2.08, 5.2, -5, 0.14, 0.14, 8, '');
            K.sub(c, s * 2.15, 0, -6, (-s * Math.PI) / 2, () => K.services(c, 0, 5.8, 0, r));
          }
          const sd = k % 2 ? 1 : -1;
          K.sub(c, sd * 1.75, 0, -2.2, (-sd * Math.PI) / 2, () => {
            c.m.set('#c8c8d0', 0.15).box(0, 0, -0.1, 1, 1.95, 0.6, 'fd');
            K.panel(c.m, vend[k % 3], -0.5, 0, 0.5, 1.95, 0.21, 1.1);
          });
          K.blade(c, Q.alley.word, -sd * 2.0, 3.1, 1.9, { z: -0.95, col: Q.alley.lantern, halo: 0.14 });
          // the lit doorway at the far end of what can be seen
          c.m.set('#2c1c18', 0.1).box(0, 0, -15, 4.4, 4.6, 0.4, 'd');
          c.m.set(Q.alley.lantern, 0.9).box(-0.5, 0, -14.75, 1.5, 2.3, 0.05, 'f');
          c.m.set('#8a2018', 0.5).box(-0.5, 1.75, -14.65, 1.7, 0.6, 0.04, 'f');
          c.m.set('#ffe8b0', 2).box(1.2, 1.4, -14.75, 0.7, 0.9, 0.05, 'f');
          K.halo(c.g, 0, 1.8, -14.4, 4.4, 4.4, Q.alley.lantern, 0.4);
          K.halo(c.g, 0, 2.6, -5, 4.4, 5, Q.alley.lantern, 0.1);
          K.pool(c.g, 0, -4, 3.6, 9, Q.alley.lantern, 0.28);
          if (Q.alley.smoke) c.steam(sd * 1.4, 1.2, -4, 0.8);
        }
      }
  }

  /** a brick arch across the alley, below the railway's girders */
  function arch(x, z) {
    const m = layer.solid(x, z).at(new THREE.Matrix4().makeTranslation(x, Y, z)),
      top = VIA.under - Y - 0.05,
      pts = K.arc(0, 3.5, 1.9, Math.PI, 0, 8, 1.9);
    for (const s of [-1, 1]) m.set('#8a4230', 0.14).box(s * 2.05, 0, 0, 0.3, top, 0.5, 'd');
    for (let i = 0; i < 8; i++) {
      const [p, q] = [pts[i], pts[i + 1]];
      m.set('#8a4230', 0.14);
      m.quad([p[0], p[1], 0.25], [q[0], q[1], 0.25], [q[0], top, 0.25], [p[0], top, 0.25]);
      m.quad([q[0], q[1], -0.25], [p[0], p[1], -0.25], [p[0], top, -0.25], [q[0], top, -0.25]);
      m.set(i % 2 ? '#d8a878' : '#b87858', 0.3).bar([p[0], p[1], 0], [q[0], q[1], 0], 0.2);
    }
  }

  // ---------- small things, by cell, so the far ones can be left out ----------
  const near = [];
  for (const f of fine.values())
    if (!f.m.empty) {
      const o = f.m.mesh(layer.mat);
      o.layers.set(3); // too small to miss in the wet road and the car paint
      near.push([o, f.x, f.z]);
      layer.group.add(o);
    }

  // ---------- what moves: smoke off the grills and the drums turning on Akihabara's roofs ----------
  const puffs = 5,
    q = new Mesher();
  q.set('#ffffff', 0.16, 0, 1).quad([-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]);
  const smoke = new THREE.InstancedMesh(q.build(), layer.glow, Math.max(1, steam.length * puffs));
  smoke.frustumCulled = false;
  smoke.renderOrder = 11;
  smoke.count = 0;
  const tint = new THREE.Color();
  for (let i = 0; i < smoke.instanceMatrix.count; i++) smoke.setColorAt(i, tint.setRGB(0.5, 0.3, 0.22));
  layer.group.add(smoke);

  const dm = new Mesher(),
    sign = STYLE.akihabara.drum;
  for (let i = 0; i < 4; i++) {
    dm.at(new THREE.Matrix4().makeRotationY((i * Math.PI) / 2));
    K.panel(dm, sign, -1.6, -1, 1.6, 1, 1.6, 1.25);
    dm.set(i % 2 ? '#38e8ff' : '#ff3aa8', 3)
      .box(0, 1.05, 1.6, 3.2, 0.12, 0.12, '')
      .box(0, -1.17, 1.6, 3.2, 0.12, 0.12, '');
  }
  const drums = new THREE.InstancedMesh(dm.build(), layer.mat, Math.max(1, spins.length));
  drums.count = spins.length;
  drums.frustumCulled = false;
  layer.group.add(drums);
  const mm = new THREE.Matrix4(),
    place = new THREE.Vector3(),
    size = new THREE.Vector3(),
    turn = new THREE.Quaternion(),
    UP = new THREE.Vector3(0, 1, 0);
  const spin = t => {
    spins.forEach(([x, y, z, s], i) =>
      drums.setMatrixAt(i, mm.compose(place.set(x, y, z), turn.setFromAxisAngle(UP, t * 0.7 + i), size.setScalar(s))),
    );
    drums.instanceMatrix.needsUpdate = true;
  };
  spin(0);

  return {
    update(dt, t, info) {
      const cam = info.cam.position;
      for (const [o, x, z] of near) o.visible = Math.max(Math.abs(x - cam.x), Math.abs(z - cam.z)) < DETAIL;
      let n = 0;
      const rot = info.cam.quaternion;
      for (const [x, y, z, s, seed] of steam) {
        if (Math.abs(x - cam.x) > 130 || Math.abs(z - cam.z) > 130) continue;
        for (let i = 0; i < puffs; i++) {
          const a = (t * 0.22 + seed + i / puffs) % 1,
            g = (0.9 + a * 3.2) * s,
            fade = Math.min(1, a * 5) * (1 - a);
          place.set(x + Math.sin(a * 5 + seed * 20 + i) * 0.5 * a, y + a * 4.6 * s, z + Math.cos(a * 4 + i) * 0.4 * a);
          smoke.setMatrixAt(n, mm.compose(place, rot, size.setScalar(g)));
          smoke.setColorAt(n++, tint.setRGB(0.95 * fade, 0.58 * fade, 0.42 * fade));
        }
      }
      smoke.count = n;
      smoke.instanceMatrix.needsUpdate = true;
      smoke.instanceColor.needsUpdate = true;
      spin(t);
    },
  };
}
