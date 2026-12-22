// The campaign garage: seven cars, their paints, wheels, wings and underglow. The coupe comes from cars.js; the other six are
// new shells and details hung on the same machinery (see createHero), so lamps, wheels, wipers, gauges and hands all behave alike.
// Car space as in cars.js: metres, origin on the ground under the middle, -z forward, +x right.
import { THREE, Mesher, Atlas, V3, glowMaterial, lin, clamp, lerp } from './kit.js';
import { createHero, setCoarse, Shell, patch, both, ribbon, lathe, pad, blob, limb, curve, span, cross, norm, LAMP, RED, AMBER, heroShell, heroBody, heroWheel, Gauges, newArt, carMaterial, carGlass, shadow, roadLight } from './cars.js';
const PI = Math.PI;

export const CARS = [
  { id: 'momo', name: 'Hoshi Momo Turbo', jp: '星モモ ターボ' }, { id: 'tsubame', name: 'Hayama Tsubame GT', jp: '葉山ツバメGT' }, { id: 'royale', name: 'Ginza Royale', jp: '銀座ロイヤル' }, { id: 'kagero', name: 'Kitano Kagero 180', jp: '北野カゲロウ180' },
  { id: 'suisei', name: 'Musashi Suisei RS', jp: '武蔵スイセイRS' }, { id: 'raiden', name: 'Kitano Raiden R', jp: '北野ライデンR' }, { id: 'gekko', name: 'Aoyama Gekko', jp: '青山ゲッコー' }];
export const PAINTS = [{ name: 'Pearl', jp: '真珠', hex: '#f0e6dc' }, { name: 'Signal red', jp: '赤', hex: '#c81e28' }, { name: 'Harbour blue', jp: '港の青', hex: '#1f4fc4' }, { name: 'Lagoon', jp: '青緑', hex: '#1f8f93' }, { name: 'Champagne', jp: '金', hex: '#d6aa62', lit: '#cdb086' }, { name: 'Night plum', jp: '夜の紫', hex: '#5a2a8c' }, { name: 'Lemon', jp: '檸檬', hex: '#f0c020' }, { name: 'Graphite', jp: '黒鉛', hex: '#30343e' }];
export const WHEELS = [{ name: 'Stock', jp: '純正' }, { name: 'Five-spoke', jp: '五本スポーク' }, { name: 'Deep-dish mesh', jp: '深リムメッシュ' }];
export const WINGS = [{ name: 'Stock', jp: '純正' }, { name: 'Ducktail lip', jp: 'ダックテール' }, { name: 'Tall wing', jp: 'ウイング' }];
export const GLOWS = [{ name: 'None', jp: 'なし', hex: null }, { name: 'Pink', jp: '桃', hex: '#ff3d9a' }, { name: 'Cyan', jp: '水色', hex: '#25dcff' }, { name: 'Violet', jp: '紫', hex: '#8a4bff' }, { name: 'Amber', jp: '琥珀', hex: '#ff9a2a' }, { name: 'Green', jp: '緑', hex: '#38ff7a' }];

// ---------- shells ----------
const HI = [[1, 1, 1], 0, .85, 7], LOW = [[.2, .19, .215], 0, .7, 7], BLACK = [[.012, .011, .014], 0, .6, 0], SMOKE = [[.012, .003, .005], 0, .95, 0], CHR = [[.42, .43, .47], 0, .95, 14], DARK = ['#08070b', 0, .4, 0], CUT = ['#060509', 0, .1, 0];
const G = (o, xb, xt, yt) => ({ belly: .01, crownF: .02, crownM: .035, crownR: .02, bowB: .08, bowT: .04, bowBr: .06, bowTr: .03, ...o, xb: curve(xb), xt: curve(xt), yt: curve(yt) });
const SPEC = {
  // boxy kei hatch: upright, short, everything square
  momo: { L: 3.44, Wd: 1.5, tyre: .27, kw: .82, wx: [.645, .65], plate: ['練馬50', 'も', '8-10', '#f2c81e', '#17130a'], stock: 'dish',
    shell: { ZF: -1.64, ZR: 1.64, rc: .1, bowF: .05, bowR: .03, sill: .18, leanF: .1, leanR: .05, flare: .03, arch: .305, axles: [-1.04, 1.06], hub: .27, lip: .03, roll: .035, sideLean: .12, underLean: .03, twoTone: .34, W: [[-1.64, .725], [-1, .738], [0, .742], [1.64, .73]], Y: [[-1.64, .785], [-1.25, .84], [-.85, .885], [0, .9], [1.64, .915]], C: [[-1.64, .66], [1.64, .72]], crown: [[-1.64, .015], [-.95, .03], [-.7, .012], [1.64, .01]],
      g: G({ zb: [-.86, 1.53], zt: [-.44, 1.41], bowBr: .035 }, [[-.86, .655], [.4, .665], [1.52, .645]], [[-.36, .575], [.5, .585], [1.34, .57]], [[-.36, 1.315], [.4, 1.34], [1.34, 1.325]]) },
    door: [-.74, .38], pillars: [[.52, .565, BLACK]], c: .87, belt: BLACK, trim: { VELOUR: '#25252d', VELOUR2: '#b02c36', DASH: '#46404a', DASH2: '#7e2e36' }, exhaust: [[.42, .205, 1.73, .032]] },
  // folded-paper fastback: wedge nose, pop-up lamps, black lower half, slats over the rear glass
  tsubame: { L: 4.28, Wd: 1.63, tyre: .3, kw: .92, wx: [.7, .705], plate: ['横浜57', 'つ', '85-07'], stock: 'eight',
    shell: { ZF: -2.08, ZR: 2.08, rc: .08, bowF: .045, bowR: .025, sill: .18, leanF: .34, leanR: .1, flare: .012, arch: .34, axles: [-1.24, 1.17], hub: .3, lip: .022, roll: .025, sideLean: .22, underLean: .02, twoTone: .47, W: [[-2.08, .765], [-1.3, .8], [0, .81], [1.3, .806], [2.08, .78]], Y: [[-2.08, .6], [-1.7, .69], [-1.1, .79], [-.68, .85], [.5, .885], [1.5, .912], [2.08, .93]], C: [[-2.08, .53], [-1.3, .64], [0, .69], [2.08, .74]], crown: [[-2.08, .008], [-.95, .022], [-.6, .01], [2.08, .008]],
      g: G({ zb: [-.6, 1.8], zt: [.06, .84], crownF: .012, crownM: .02, crownR: .01, belly: .004, bowB: .05, bowT: .025, bowTr: .01, bowBr: .03 }, [[-.6, .69], [.5, .705], [1.8, .65]], [[.06, .535], [.5, .54], [.84, .525]], [[.06, 1.268], [.45, 1.285], [.84, 1.268]]) },
    lo: [[.012, .011, .014], 0, .28, 0], door: [-.56, .62], pillars: [[.475, .52, BLACK]], c: .76, ar: .9, belt: BLACK, pods: { x: .475, z: -1.62, w: .25, d: .2, h: .14 }, trim: { VELOUR: '#4a3222', VELOUR2: '#8a5a30', DASH: '#5c4128', DASH2: '#7c5632' }, exhaust: [[.5, .235, 2.12, .032], [.42, .235, 2.12, .032]], rear: 'hatch' },
  // slim smooth fastback with a long glass tail
  kagero: { L: 4.52, Wd: 1.7, tyre: .308, kw: 1, wx: [.735, .74], plate: ['湘南33', 'か', '18-00'], stock: 'seven',
    shell: { ZF: -2.24, ZR: 2.24, rc: .24, bowF: .12, bowR: .07, sill: .16, leanF: .22, leanR: .08, flare: .018, arch: .348, axles: [-1.3, 1.2], hub: .308, lip: .05, roll: .06, soft: 9e-4, sideLean: .2, underLean: .05, twoTone: .35, W: [[-2.24, .77], [-1.3, .835], [-.2, .838], [1.2, .85], [2.24, .79]], Y: [[-2.24, .575], [-1.85, .665], [-1.3, .765], [-.7, .84], [.4, .872], [1.4, .905], [2.24, .9]], C: [[-2.24, .5], [-1.3, .62], [0, .66], [2.24, .7]], crown: [[-2.24, .02], [-1.1, .034], [-.65, .012], [2.24, .02]],
      g: G({ zb: [-.68, 1.96], zt: [.04, .74], crownF: .024, crownM: .042, crownR: .03, belly: .014, bellyR: .03, bowB: .13, bowT: .07, bowBr: .1, bowTr: .05 }, [[-.68, .71], [.4, .725], [1.96, .6]], [[.04, .54], [.4, .55], [.74, .53]], [[.04, 1.232], [.4, 1.25], [.74, 1.232]]) },
    lo: [[.34, .34, .38], 0, .55, 7], door: [-.62, .58], pillars: [[.455, .49, BLACK]], c: .72, ar: .93, belt: BLACK, pods: { x: .5, z: -1.72, w: .27, d: .21, h: .135 }, trim: { VELOUR: '#262a38', VELOUR2: '#46588c', DASH: '#35425e', DASH2: '#4a5e86' }, exhaust: [[.5, .22, 2.27, .042]], rear: 'hatch' },
  // low rounded sports car: fenders like waves, cabin like a drop
  suisei: { L: 4.3, Wd: 1.78, tyre: .315, kw: 1.12, wx: [.75, .765], plate: ['足立33', 'す', '13-13'], stock: 'turbine',
    shell: { ZF: -2.12, ZR: 2.12, rc: .4, bowF: .17, bowR: .12, sill: .15, leanF: .3, leanR: .16, flare: .02, arch: .36, axles: [-1.22, 1.2], hub: .315, lip: .06, roll: .085, soft: 3e-3, sideLean: .3, underLean: .1, twoTone: .19, W: [[-2.12, .82], [-1.5, .86], [-1.22, .872], [-.3, .825], [.2, .825], [1.2, .888], [1.6, .875], [2.12, .81]], Y: [[-2.12, .5], [-1.75, .625], [-1.3, .74], [-1.05, .75], [-.4, .745], [.2, .765], [1.1, .858], [1.5, .855], [2.12, .74]], C: [[-2.12, .42], [0, .52], [2.12, .6]], crown: [[-2.12, .03], [-1.2, .02], [-.7, .02], [1.4, .02], [2.12, .045]],
      bulge: (x, z) => { const s = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, k = s((-.55 - z) / .3) * s((z + 2) / .4); return k * (-.05 * s((.62 - Math.abs(x)) / .16) + .03 * s((.24 - Math.abs(x)) / .1)); },
      g: G({ zb: [-.78, 1.52], zt: [-.06, .56], crownF: .036, crownM: .055, crownR: .05, belly: .035, bellyR: .045, bowB: .17, bowT: .12, bowBr: .17, bowTr: .13 }, [[-.78, .64], [-.1, .69], [.5, .675], [1.52, .4]], [[-.06, .47], [.25, .49], [.56, .44]], [[-.06, 1.125], [.2, 1.145], [.56, 1.12]]) },
    door: [-.66, .52], pillars: [[.52, .56, BLACK]], c: .74, ar: .92, belt: BLACK, trim: { VELOUR: '#6e2418', VELOUR2: '#a03a28', DASH: '#5a2820', DASH2: '#7c3828' }, exhaust: [[.5, .22, 2.12, .055]], rear: 'hatch', fit: { pa: [.965, .022, .03] } },
  // square shoulders, box flares, four round lamps
  raiden: { L: 4.6, Wd: 1.82, tyre: .325, kw: 1.18, wx: [.775, .78], plate: ['多摩33', 'ら', '26-02'], stock: 'six',
    shell: { ZF: -2.26, ZR: 2.26, rc: .14, bowF: .07, bowR: .04, sill: .15, leanF: .08, leanR: .05, flare: .045, arch: .368, axles: [-1.36, 1.27], hub: .325, lip: .05, roll: .045, sideLean: .14, underLean: .02, twoTone: .22, W: [[-2.26, .835], [-1.36, .87], [-.4, .862], [.5, .866], [1.27, .885], [2.26, .86]], Y: [[-2.26, .72], [-1.6, .81], [-.8, .885], [.3, .915], [1.4, .965], [2.26, .97]], C: [[-2.26, .6], [-1.3, .7], [0, .76], [2.26, .8]], crown: [[-2.26, .015], [-1, .035], [-.65, .012], [2.26, .012]],
      bulge: (x, z) => { const s = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }; return z < -.75 ? .022 * s((.5 - Math.abs(x)) / .05) * s((z + 2.2) / .4) : 0; },
      g: G({ zb: [-.66, 1.5], zt: [.02, .9], crownF: .026, crownM: .04, crownR: .026, bowB: .1, bowT: .05, bowBr: .07, bowTr: .04 }, [[-.66, .74], [.4, .752], [1.5, .69]], [[.02, .575], [.45, .585], [.9, .56]], [[.02, 1.3], [.45, 1.32], [.9, 1.298]]) },
    door: [-.6, .6], pillars: [[.47, .515, BLACK]], c: .8, belt: BLACK, trim: { VELOUR: '#23252d', VELOUR2: '#4c505c', DASH: '#3e424e', DASH2: '#5a6070' }, exhaust: [[.52, .23, 2.3, .055]] },
  // mid-engined wedge: black canopy far forward, long flat tail
  gekko: { L: 4.46, Wd: 1.9, tyre: .325, kw: 1.25, wx: [.8, .805], plate: ['品川33', 'け', '39-00'], stock: 'dial',
    shell: { ZF: -2.2, ZR: 2.2, rc: .2, bowF: .14, bowR: .06, sill: .13, leanF: .5, leanR: .12, flare: .02, arch: .368, axles: [-1.3, 1.24], hub: .325, lip: .035, roll: .045, soft: 2e-4, sideLean: .26, underLean: .06, twoTone: .2, W: [[-2.2, .84], [-1.3, .895], [-.3, .885], [.6, .915], [1.24, .935], [2.2, .9]], Y: [[-2.2, .43], [-1.8, .55], [-1.3, .675], [-.9, .705], [0, .755], [.7, .84], [1.3, .875], [2.2, .87]], C: [[-2.2, .37], [-1.3, .54], [0, .6], [2.2, .68]], crown: [[-2.2, .01], [-1.3, .02], [2.2, .012]],
      g: G({ zb: [-1.12, 1.3], zt: [-.34, .36], crownF: .025, crownM: .035, crownR: .02, belly: .018, bellyR: .0, bowB: .14, bowT: .08, bowBr: .04, bowTr: .03 }, [[-1.12, .7], [-.2, .75], [.5, .72], [1.3, .6]], [[-.34, .5], [0, .515], [.36, .49]], [[-.34, 1.075], [0, 1.09], [.36, 1.07]]) },
    door: [-.86, .4], pillars: [], c: .62, ar: .9, belt: BLACK, roof: [[.01, .01, .013], 0, .9, 0], trim: { VELOUR: '#8a6238', VELOUR2: '#b48450', DASH: '#74563a', DASH2: '#94724c' }, exhaust: [[.24, .27, 2.26, .05], [.34, .27, 2.26, .05]], rear: 'hatch', fit: { pa: [.965, .022, .03] } }
};
const memo = new Map(), once = (key, make) => { if (!memo.has(key)) memo.set(key, make()); return memo.get(key); };
const shellOf = id => once('shell ' + id, () => id === 'royale' ? heroShell() : new Shell(SPEC[id].shell));
const artOf = () => once('art', () => { const a = newArt(); a.plates = {}; for (const id in SPEC) { const [area, kana, no, bg = '#e9efe6', fg = '#0a4a2c'] = SPEC[id].plate; a.plates[id] = a.atlas.draw(66, 33, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.strokeRect(1.5, 1.5, w - 3, h - 3); Atlas.text(g, area, 17, 1, fg, 10); Atlas.text(g, kana, 2, 16, fg, 10); Atlas.text(g, no, 12, 11, fg, 20); }); }
  a.turbo = a.atlas.draw(31, 7, g => { g.fillStyle = '#ffffff'; ['11111010001011110011110001110', '00100010001010001010001010001', '00100010001010001010001010001', '00100010001011110011110010001', '00100010001010100010001010001', '00100010001010010010001010001', '00100001110010001011110001110'].forEach((r, y) => [...r].forEach((c, x) => c === '1' && g.fillRect(x + 1, y, 1, 1))); }); return a; });

// ---------- drawing tools that know the shell ----------
function tools(m, S) {
  const g = S.g, k = {
    m, S, g, st: s => m.set(...s), hi: () => m.set(...HI), blk: () => m.set(...BLACK), chrome: () => m.set(...CHR), uF: (a, b, n = 2) => span(S.uF(a), S.uF(b), n), uR: (a, b, n = 2) => span(S.uR(b), S.uR(a), n), uz: (a, b, n = 6) => span(S.uz(a), S.uz(b), n),
    /** strip on the skin; us from uF, uR or uz */
    band: (sx, us, a, b, off, o) => S.band(m, sx, us, a, b, off, o), face: (sx, us, a, b, off) => S.band(m, sx, us, a, b, off, { lid: false, caps: false }),
    /** lit cell with a hot middle */
    cell: (sx, us, c, d, col, e, mode, off = .014, hot = .5) => { m.set(col.map(v => v * .3 + .004), e, .6, mode); S.band(m, sx, us, c, d, off, { caps: false }); if (hot) { m.set([col[0], col[1] + .085, col[2] + .045], e * 2.1, .4, mode); const a = us[0], b = us[us.length - 1], i = (b - a) * .2, j = (d - c) * .24; S.band(m, sx, [a + i, b - i], c + j, d - j, off + .003, { lid: false, caps: false }); } },
    /** oval on the nose or tail: sf turns metres from the middle into u. t0 > 0 leaves a ring. e = squareness */
    oval: (sx, sf, s, y, rx, ry, off, { t0 = 0, e = 2, n = 20, dome = 0, slant = 0 } = {}) => { const mid = S.nrm(sf(s)); patch(m, (a, t) => { const c = Math.cos(a), q = Math.sin(a), h = t / Math.pow(Math.abs(c) ** e + Math.abs(q) ** e, 1 / e), p = S.skin(sf(s + c * h * rx), y + q * h * ry + slant * c * h, off + dome * (1 - t * t)); return [sx * p[0], p[1], p[2]]; }, s ? span(0, 2 * PI, n) : span(-PI / 2, PI / 2, n / 2), t0 ? [1, t0] : [1, .5, .02], [sx * mid[0], 0, mid[1]]); }, // on the middle line each side draws its half
    /** the same on top of the body, centre x z, half axes along and across, turned by rot */
    topOval: (sx, x, z, ra, rb, rot, dy, { e = 2, n = 18, t0 = 0, taper = 0 } = {}) => patch(m, (a, t) => { const c = Math.cos(a), q = Math.sin(a), h = t / Math.pow(Math.abs(c) ** e + Math.abs(q) ** e, 1 / e), A = c * h * ra, B = q * h * rb * (1 - taper * c * h), X = x + A * Math.cos(rot) - B * Math.sin(rot), Z = z + A * Math.sin(rot) + B * Math.cos(rot); return [sx * X, S.top(X, Z) + dy, Z]; }, span(0, 2 * PI, n), t0 ? [1, t0] : [1, .5, .02], [0, 1, 0]),
    top: (pts, w = .012, off = .004) => ribbon(m, pts.map(([x, z]) => [x, S.top(x, z), z]), pts.map(() => [0, 1, 0]), w, off),
    sweep: (sx, us, prof, wrap = .2) => S.sweep(m, sx, us, prof, q => lerp(wrap, 1, q)), noseRound: (z = S.F.cz + .1, n = 5) => [...span(0, 1, n), ...span(1, 2, 6).slice(1), S.uz(z)], tailRound: (z = S.R.cz - .1, n = 5) => [...span(5, 4, n), ...span(4, 3, 6).slice(1), S.uz(z)].reverse(),
    sideF: sx => (s, h) => { const p = S.side(s, h); return [sx * p[0], p[1], p[2]]; }
  }; return k;
}
/** Where the flat of the bonnet or boot meets the rolled edge: z for a distance x from the middle */
function edge(S, front) { const us = front ? [...span(0, 1, 5), ...span(1, 2, 8).slice(1)] : [...span(5, 4, 5), ...span(4, 3, 8).slice(1)], P = []; for (const u of us) { const p = S.ring(u, 1.6); if (!P.length || p[0] > P[P.length - 1][0] + 1e-4) P.push([p[0], p[2]]); } return x => { x = Math.abs(x); if (x >= P[P.length - 1][0]) return P[P.length - 1][1]; let i = 0; while (x > P[i + 1][0]) i++; return lerp(P[i][1], P[i + 1][1], (x - P[i][0]) / (P[i + 1][0] - P[i][0])); }; }

/** Everything a car body has in common: skin, arches, bonnet, boot, roof, pillars, shut lines, mirrors, underside */
function coach(S, c, at, id, coarse) {
  const m = new Mesher(), k = tools(m, S), { g, hi, blk } = k, xb0 = g.xb(g.zb[0]), xb1 = g.xb(g.zb[1]), eF = edge(S, true), eR = edge(S, false), roof = c.roof || HI, ar = c.ar ?? .93, cp = c.c;
  S.drawSkin(m, c.lo || HI, HI, coarse ? { rows: (o, cr, t) => [S.twoTone, (S.twoTone + cr) / 2, cr, t] } : {}); S.drawArches(m, [[.5, .5, .5], 0, .6, 7], .05, c.wx[0] - .15);
  const scr = x => g.zb[0] - g.bowB * (1 - Math.min(1, Math.abs(x) / xb0) ** 2), bak = x => g.zb[1] + g.bowBr * (1 - Math.min(1, Math.abs(x) / xb1) ** 2);
  const plane = (z0, z1, dy = 0, w = 1) => (a, b) => { let x = a * .7, z = 0; for (let i = 0; i < 4; i++) { z = lerp(z0(x), z1(x), b); x = a * S.xi(z) * w; } return [x, S.top(x, z) + dy, z]; }, fine = [-1, -.97, -.92, -.84, -.74, -.66, -.6, -.55, -.45, -.3, -.15, 0, .15, .3, .45, .55, .6, .66, .74, .84, .92, .97, 1], A = [-1, -.96, -.88, -.7, -.4, 0, .4, .7, .88, .96, 1];
  hi(); patch(m, plane(eF, x => scr(x) - .085), fine, span(0, 1, 14), [0, 1, 0]); patch(m, plane(x => Math.min(bak(x) - .05, eR(x)), eR), A, span(0, 1, 6), [0, 1, 0]);
  blk(); patch(m, plane(x => scr(x) - .1, x => scr(x) + .05, -.012, .99), A, [0, 1], [0, 1, 0]); hi(); both(sx => patch(m, (z, v) => { const x = lerp(S.xi(z) + .004, g.xb(z) - .05, v); return [sx * x, S.top(x, z) - .001, z]; }, span(g.zb[0] - .13, Math.min(g.zb[1] + .08, S.R.cz), 14), [0, 1], [0, 1, 0]));
  // roof, pillars, window trim
  m.set(...roof); patch(m, (a, b) => S.roof(a, b), A, span(0, 1, 8), [0, 1, 0]);
  both(sx => { const F = k.sideF(sx), out = (s, h) => { const p = F(s, h); p[0] += sx * .003; return p; }; m.set(...roof); patch(m, F, [0, .022, .045], span(0, 1, 4), [sx, .3, 0]); patch(m, F, span(cp, 1, 4), span(0, 1, 4), [sx, .3, 0]); patch(m, (a, h) => S.screen(sx * a, h), [.955, 1], span(0, 1, 4), [0, 1, -1]); patch(m, (a, h) => S.rear(sx * a, h), [ar, (1 + ar) / 2, 1], span(0, 1, 6), [0, 1, 1]);
    for (const [a, b, s] of c.pillars) { m.set(...s); patch(m, out, [a, b], span(0, 1, 4), [sx, .3, 0]); }
    m.set(...c.belt); const e = (s0, s1, h, n = 8) => span(s0, s1, n).map(s => { const p = S.side(s, h); return [sx * (p[0] + .005), p[1], p[2]]; }); m.tube(e(0, cp, .015), .011, 4); if (!coarse) { m.tube(e(.03, cp, .985), .009, 4); m.tube(span(.02, .98, 3).map(h => { const p = S.side(cp, h); return [sx * (p[0] + .004), p[1], p[2]]; }), .008, 4); m.tube(span(.02, .97, 3).map(h => { const p = S.side(.048, h); return [sx * (p[0] + .003), p[1], p[2]]; }), .01, 4); } });
  blk(); for (const [f, a0, h0, h1, w, up] of [[(a, h) => S.screen(a, h), .945, .015, .965, .03, -1], [(a, h) => S.rear(a, h), ar - .015, .02, .955, .034, 1]]) { const N = [[0, 1, up]]; ribbon(m, span(-a0, a0, 12).map(a => f(a, h1)), N, w, .004); ribbon(m, span(-a0, a0, 12).map(a => f(a, h0)), N, w, .004); for (const s of [-1, 1]) ribbon(m, span(h0, h1, 6).map(h => f(s * a0, h)), N, w, .004); }
  // shut lines
  m.set(...CUT); const yb = z => S.ring(S.uz(z), 0)[1], z0 = eF(0) + .015; k.top(span(-1, 1, 12).map(a => { const x = a * (S.xi(eF(.4) + .3) - .05); return [x, eF(x) + .02]; })); both(sx => { k.top(span(eF(.5) + .06, g.zb[0] - .1, 7).map(z => [sx * Math.min(S.xi(z) - .035, S.xi(eF(.4) + .3) - .03 + Math.max(0, z - z0) * .04), z])); const [a, b] = c.door; for (const z of c.door) { S.line(m, sx, [[z, S.sill + .07], [z, .4], [z + .01, .55], [z + .02, .7], [z + .02, yb(z)]].filter(p => p[1] <= yb(z)), .013); ribbon(m, [0, .5, 1, 2].map(t => { const p = S.ring(S.uz(z + .02), t); return [sx * p[0], p[1], p[2]]; }), [[sx, .2, 0], [sx, 1, 0], [0, 1, 0], [0, 1, 0]], .013); } S.line(m, sx, span(a, b, 6).map(z => [z, S.sill + .07]), .012);
    const hy = S.C(b) + .045; if (id !== 'gekko') { m.set(...DARK); k.face(sx, k.uz(b - .27, b - .08), hy - .022, hy + .024, .003); m.set(...(c.lo ? BLACK : HI)); k.band(sx, k.uz(b - .255, b - .095), hy - .006, hy + .022, .014); } });
  // mirrors
  const mz = g.zb[0] + .15, mx = S.W(mz) + .035, my = S.top(xb0, mz) + .07; both(sx => { m.set(...(c.lo || c.roof ? BLACK : HI)); pad(m, sx * mx, my, mz, .175, .105, .1, .035); blk(); m.bar([sx * (mx - .08), my - .045, mz], [sx * (xb0 + .005), my - .065, mz], .045); if (!coarse) { m.box(sx * mx, my - .046, mz + .0515, .155, .09, .005, ''); m.set('#ffffff', .8, 0, 1); m.sign(at.ca.back, sx * mx, my - .041, mz + .058, .145, .08); } });
  // under the car, plates, exhausts
  m.set('#0b0a0f'); const w = c.wx[0] * 1.5, L = S.ZR - S.ZF; m.box(0, .15, (S.ZF + S.ZR) / 2, w, .05, L - .2, ''); m.box(0, .19, S.axles[0], w * .9, S.Y(S.axles[0]) - .32, .8, ''); m.box(0, .19, S.axles[1], w * .9, S.Y(S.axles[1]) - .36, .8, ''); for (const [x, y, z, r] of c.exhaust) for (const s of c.exhaust[0][0] < .4 ? [-1, 1] : [id === 'raiden' || id === 'suisei' || id === 'kagero' ? 1 : -1]) { m.move(s * x, y, z - .15, -PI / 2); k.chrome(); lathe(m, [[r, -.12], [r + .001, .15], [r - .003, .156], [r - .008, .15]], 12); m.set('#050406'); lathe(m, [[r - .008, .15], [r - .01, .02], [0, .02]], 12); m.pop(); }
  k.plate = (y, off = 0, w = .33) => { const z = Math.max(S.skin(5, y - .02)[2], S.skin(5, y + w / 2 + .02)[2]) + .012 + off; blk(); m.box(0, y - .01, z - .004, w + .03, w / 2 + .02, .012, ''); m.set('#ffffff', .62, .1, 1); m.sign(at.plates[id], 0, y, z + .0095, w); m.set([1, .9, .7], 3, 0, 11); for (const s of [-1, 1]) m.box(s * w * .3, y + w / 2 + .012, z + .012, .045, .006, .02, 't'); }; k.plateF = (y, z) => { m.set('#ffffff', .1, .1, 1); m.move(0, 0, z, PI).sign(at.plates[id], 0, y, 0, .33).pop(); };
  k.sideSign = (r, z, y, w, col, e = .15, off = .006) => both(sx => { const h = w * r.h / r.w, [u0, v0, u1, v1] = r.uv; m.set(col, e, .2, 1); patch(m, (t, v) => { const p = S.skin(S.uz(z - sx * w * (t - .5)), y + h * v, off); return [sx * p[0], p[1], p[2]]; }, [0, .5, 1], [0, 1], [sx, 0, 0], { uv: (t, v) => [lerp(u0, u1, t), lerp(v0, v1, v)], full: true }); });
  k.eF = eF; k.eR = eR; k.bak = bak; k.scr = scr; DETAIL[id](k, S, c, at, coarse); return m;
}

// ---------- what makes each car itself: nose, tail and flanks ----------
const DETAIL = {
  momo(k, S, c, at, coarse) {
    const { m, uF, uR, uz } = k, NR = k.noseRound(-1.4), TR = k.tailRound(1.42);
    both(sx => { // bumpers in body colour with a black insert
      for (const [us, y] of [[NR, -.02], [TR, .01]]) { const Y = a => a.map(([d, h]) => [d, h + y]); k.hi(); k.sweep(sx, us, Y([[0, .22], [.045, .225], [.065, .25], [.07, .33]])); k.sweep(sx, us, Y([[.07, .4], [.062, .455], [.04, .475], [0, .48]])); k.blk(); k.sweep(sx, us, Y([[.07, .33], [.076, .335], [.076, .395], [.07, .4]])); }
      // black face with square lamps
      m.set(...DARK); k.band(sx, [...span(0, 1, 4), ...uF(S.F.xc, .72, 5).slice(1)], .53, .7, .004); m.set([.9, .06, .05], .5, .3); k.band(sx, uF(0, .4, 3), .535, .545, .009, { caps: false }); m.set('#2a2932', 0, .5); for (let i = 0; i < 3; i++) k.band(sx, uF(0, .37, 3), .57 + i * .037, .586 + i * .037, .009, { caps: false });
      k.chrome(); k.band(sx, uF(.4, .6, 2), .54, .692, .01); m.set([.35, .37, .42], 0, 1, 14); k.face(sx, uF(.41, .59, 2), .55, .682, .0125); m.set(LAMP, 1.8, .9, 10); k.face(sx, uF(.42, .58, 2), .56, .672, .014); m.set(LAMP, 5.5, .9, 10); k.face(sx, uF(.452, .548, 1), .585, .65, .016); m.set(AMBER.map(v => v * .6), 2.4, .9, 13); k.band(sx, uF(.618, .72, 4), .55, .682, .011);
      // round yellow driving lamps under the bumper line
      k.blk(); k.oval(sx, s => S.uF(s), .3, .315, .058, .052, .077, { n: 14 }); m.set([1, .72, .16], 2.8, .9, 10); k.oval(sx, s => S.uF(s), .3, .315, .045, .04, .08, { n: 14 });
      // upright corner lamps
      m.set(...DARK); k.band(sx, uR(.525, .735, 5), .53, .875, .006); k.cell(sx, uR(.54, .72, 4), .725, .862, RED, 1.2, 11); k.cell(sx, uR(.54, .72, 4), .635, .713, AMBER, 2.4, 13); m.set([.4, .4, .42], .1, .9); k.face(sx, uR(.54, .72, 4), .59, .626, .014); k.cell(sx, uR(.54, .72, 4), .543, .582, RED, 1.2, 12);
      // sill and side trim
      k.blk(); k.band(sx, uz(-.72, .74), .165, .215, .012); k.band(sx, uz(-.7, .72), .41, .53, .014); m.set([.85, .05, .06], .3, .4); k.face(sx, uz(-.7, .72), .518, .528, .0155); k.face(sx, uz(-.7, .72), .412, .42, .0155); });
    // bonnet scoop
    const sc = (a, v) => { const h = [[-1.36, .0], [-1.34, .055], [-1.28, .066], [-.99, .02], [-.96, 0]], i = Math.min(3, Math.floor(v)), t = v - i, z = lerp(h[i][0], h[i + 1][0], t), x = a * lerp(.23, .2, v / 4), e = Math.min(1, (1 - Math.abs(a)) * 7); return [x, S.top(x, z) + lerp(h[i][1], h[i + 1][1], t) * e, z]; }; k.hi(); patch(m, sc, [-1, -.95, -.86, -.4, 0, .4, .86, .95, 1], [1, 2, 2.5, 3, 3.5, 4], [0, 1, 0], { full: true }); m.set('#030304'); patch(m, sc, [-.93, -.86, 0, .86, .93], [.02, .98], [0, 0, -1], { full: true }); k.hi(); m.box(0, S.top(0, -1.342) - .01, -1.342, .012, .058, .012, '');
    k.plate(.545, 0, .3); k.plateF(.285, -1.735); m.set(...CUT); k.S.line(m, 1, [[1.2, .62], [1.2, .72], [1.32, .72], [1.32, .62], [1.2, .62]], .008);
    m.set([.8, .05, .06], .3, .4); m.box(0, .8, S.R.zE + .012, .3, .03, .006, ''); k.sideSign(at.turbo, .42, .431, .36, [1, 1, 1], .4, .017); k.blk(); m.bar([-.1, .93, 1.555], [.22, 1.0, 1.54], .013);
  },
  tsubame(k, S, c, at, coarse) {
    const { m, uF, uR, uz } = k, NR = k.noseRound(-1.72), TR = k.tailRound(1.78);
    both(sx => { k.blk(); // rubber-faced bumpers
      k.sweep(sx, NR, [[0, .19], [.05, .2], [.07, .24], [.07, .33], [.058, .345]]); k.sweep(sx, NR, [[.05, .36], [.09, .365], [.1, .385], [.1, .425], [.088, .445], [.03, .45]]); k.sweep(sx, TR, [[0, .24], [.05, .25], [.07, .29], [.07, .43], [.05, .45]]); k.sweep(sx, TR, [[.05, .455], [.085, .46], [.092, .48], [.092, .525], [.08, .545], [0, .55]]);
      m.set([.75, .74, .72], .02, .6); k.sweep(sx, NR, [[.101, .398], [.103, .399], [.103, .41], [.101, .411]]); k.sweep(sx, TR, [[.093, .496], [.095, .497], [.095, .508], [.093, .509]]);
      // slim nose lamps between the folds
      m.set(...DARK); k.band(sx, uF(.0, .73, 7), .462, .535, .008); m.set(AMBER.map(v => v * .6), 2.2, .9, 13); k.band(sx, uF(.44, .72, 5), .472, .525, .012); m.set([1, .8, .5], 1.1, .9, 10); k.band(sx, uF(.33, .43, 2), .472, .525, .012);
      m.set([1, .85, .5], 2.4, .9, 10); k.sweep(sx, uF(.34, .52, 2), [[.071, .245], [.073, .245], [.073, .305], [.071, .305]]);
      // black tail panel, three blocks of lamps
      m.set(...DARK); k.band(sx, [...span(5, 4, 5), ...uR(S.R.xc, .765, 4).reverse().slice(1)].reverse(), .59, .845, .008); for (const [a, b, col, e, mode] of [[.345, .47, RED, 1.2, 12], [.485, .605, AMBER, 2.4, 13], [.62, .755, RED, 1.25, 11]]) for (const [c0, d0] of [[.605, .712], [.722, .83]]) k.cell(sx, uR(a, b, 2), c0, d0, col, e, mode); k.cell(sx, uR(.485, .605, 1), .722, .83, RED, 1.1, 11, .0145);
      m.set(RED.map(v => v * .4 + .006), .5, .9, 11); for (let i = 0; i < 3; i++) k.band(sx, uR(0, .33, 2), .735 + i * .03, .749 + i * .03, .012, { caps: false });
      // flank: rubbing strip and a thin line above the black
      k.blk(); k.band(sx, uz(-.86, .8), .165, .21, .01); k.band(sx, uz(-.86, .8), .44, .485, .018); m.set([.9, .6, .15], .12, .4); k.face(sx, uz(-.86, .8), .497, .505, .003); k.face(sx, uz(1.55, 1.95), .497, .505, .003); k.face(sx, uz(-1.95, -1.6), .497, .505, .003);
      // louvres in the rear pillar
      k.blk(); const F = k.sideF(sx); for (let i = 0; i < 5; i++) { const s = .795 + i * .026; patch(m, (q, h) => { const p = F(s + q * .014 + h * .012, h); p[0] += sx * (.004 + q * .008); return p; }, [0, 1], [.16, .72 - i * .1], [sx, .3, 0]); } });
    // slats over the rear glass
    k.blk(); for (let i = 0; i < 6; i++) { const h = .1 + i * .145; patch(m, (a, v) => { const p = S.rear(a, h + v * .1); p[1] += .012 + .03 * v; p[2] += .006; return p; }, span(-.86, .86, 6), [0, 1], [0, 1, 1]); patch(m, (a, v) => { const p = S.rear(a, h + .1); p[1] += .012 + .03 * v; p[2] += .006; return p; }, span(-.86, .86, 6), [0, 1], [0, 0, -1]); } both(sx => m.bar(S.rear(sx * .86, .08).map((v, i) => v + (i === 1 ? .02 : 0)), S.rear(sx * .86, .97).map((v, i) => v + (i === 1 ? .025 : 0)), .022));
    k.plate(.3, .068); k.plateF(.235, -2.155);  m.set(...DARK); both(sx => { for (let i = 0; i < 4; i++) k.top([[sx * .21, -1.2 + i * .065], [sx * .37, -1.2 + i * .065]], .032, .006); });
  },
  kagero(k, S, c, at, coarse) {
    const { m, uF, uR, uz } = k, sF = s => S.uF(s), sR = s => S.uR(s), NR = k.noseRound(-1.72);
    both(sx => { // smooth nose: a thin slot above, a wide mouth below, clear corner lamps
      m.set(...DARK); k.oval(sx, sF, .0, .47, .3, .02, .004, { e: 5, n: 20 }); k.oval(sx, sF, .0, .285, .42, .062, .005, { e: 4.5, n: 24 }); m.set('#1c1b22', 0, .4); k.band(sx, uF(0, .4, 3), .28, .29, .009, { caps: false }); m.set(...DARK); k.oval(sx, sF, .66, .4, .16, .036, .004, { e: 4, n: 18, slant: .012 }); m.set(AMBER.map(v => v * .6), 2.6, .9, 13); k.oval(sx, sF, .71, .404, .1, .028, .007, { e: 4, n: 14, slant: .008 }); m.set([1, .86, .6], 1.6, .9, 10); k.oval(sx, sF, .56, .393, .042, .026, .007, { e: 4, n: 12 });
      m.set([1, .8, .45], 2.6, .9, 10); k.oval(sx, sF, .55, .265, .05, .036, .006, { n: 14 }); k.blk(); k.sweep(sx, NR, [[-.01, .165], [.035, .16], [.04, .175], [.0, .19]]);
      // one-piece smoked tail lamps with a double bar of light
      m.set(...SMOKE); k.oval(sx, sR, .575, .68, .27, .088, .007, { e: 5, n: 28 }); for (const y of [.655, .712]) { k.cell(sx, uR(.46, .81, 6), y - .019, y + .019, RED, 1.25, 11, .011); } k.cell(sx, uR(.335, .44, 2), .691, .731, AMBER, 2.4, 13, .011); k.cell(sx, uR(.335, .44, 2), .636, .676, RED, 1.2, 12, .011);
      m.set(...SMOKE); k.band(sx, uR(0, .32, 3), .655, .705, .006); m.set(...CUT); k.sweep(sx, [...span(5, 4, 5), ...span(4, 3, 6).slice(1), S.uz(1.62)].reverse(), [[.0, .553], [.003, .553], [.003, .565], [0, .565]]);
      k.blk(); k.band(sx, uz(-.86, .78), .155, .2, .012); k.band(sx, uz(-.86, .78), .445, .462, .008); });
    k.hi(); deckLip(m, S, k.eR, { h: .024, d: .13, w: .93 });
    k.plate(.375); k.plateF(.27, S.F.zE - .04);  k.blk(); { const p = S.rear(0, .03), q = S.rear(.32, .34); m.bar([p[0], p[1] + .02, p[2]], [q[0], q[1] + .014, q[2]], .012); }
  },
  suisei(k, S, c, at, coarse) {
    const { m, uF, uR, uz } = k, sF = s => S.uF(s), sR = s => S.uR(s);
    both(sx => { // drop-shaped lamps let into the wings
      m.set(...SMOKE); m.col = [.01, .01, .014]; k.topOval(sx, .56, -1.72, .2, .082, 1.15, .006, { taper: .45, n: 22 }); k.chrome(); k.topOval(sx, .535, -1.77, .068, .06, 0, .01, { n: 16 }); m.set(LAMP, 6, .9, 10); k.topOval(sx, .535, -1.77, .05, .044, 0, .013, { n: 14 }); m.set(LAMP, 2.6, .9, 10); k.topOval(sx, .6, -1.63, .036, .032, 0, .011, { n: 12 });
      // oval mouth, side ducts, small lamps
      m.set(...DARK); k.oval(sx, sF, 0, .275, .36, .082, .005, { e: 2.6, n: 26 }); k.oval(sx, sF, .62, .265, .14, .058, .005, { e: 2.4, n: 18, slant: .01 }); k.blk(); k.sweep(sx, k.noseRound(-1.62), [[-.02, .16], [.035, .15], [.045, .165], [.0, .185]]); m.set(AMBER.map(v => v * .6), 2.6, .9, 13); k.oval(sx, sF, .66, .375, .085, .02, .006, { n: 14, slant: .01 }); m.set([1, .85, .55], 2.6, .9, 10); k.oval(sx, sF, .6, .265, .032, .03, .01, { n: 12 });
      // oval tail lamps, one inside the other
      m.set(...SMOKE); k.oval(sx, sR, .6, .585, .235, .082, .006, { e: 2.3, n: 28, slant: .012 }); m.set(RED.map(v => v * .3 + .004), 1.5, .6, 11); k.oval(sx, sR, .605, .585, .205, .062, .009, { e: 2.3, n: 26, t0: .7, slant: .01 }); m.set([1, .1, .05], 2.6, .5, 11); k.oval(sx, sR, .7, .59, .05, .034, .01, { n: 14 }); m.set(AMBER.map(v => v * .5), 3, .8, 13); k.oval(sx, sR, .575, .584, .05, .036, .01, { n: 14 }); m.set(RED, 1.4, .6, 12); k.oval(sx, sR, .47, .58, .038, .03, .01, { n: 12 });
      // hip duct and sill
      m.set(...DARK); patch(m, (t, v) => { const a = Math.sin(v * PI) ** .7, p = S.skin(S.uz(.6 + .1 * v + (t - .5) * .085 * a), lerp(.32, .66, v), .003); return [sx * p[0], p[1], p[2]]; }, [0, 1], span(0, 1, 6), [sx, 0, 0]); m.set('#0a090d', 0, .4); k.band(sx, uz(-.82, .8), .14, .178, .02); });
    // rear diffuser and centre lamp
    m.set(...DARK); both(sx => k.band(sx, uR(0, .5, 4), .16, .26, .006)); k.plate(.35); k.plateF(.17, S.F.zE - .03); k.hi(); deckLip(m, S, k.eR, { h: .02, d: .1, w: .84 });
  },
  raiden(k, S, c, at, coarse) {
    const { m, uF, uR, uz } = k, sR = s => S.uR(s), NR = k.noseRound(-1.8), TR = k.tailRound(1.8);
    both(sx => { // deep bumper with a big mouth
      k.hi(); k.sweep(sx, NR, [[0, .185], [.05, .19], [.075, .23], [.08, .36], [.07, .47], [.04, .5], [0, .505]]); m.set(...DARK); k.sweep(sx, uF(0, .46, 4), [[.082, .225], [.084, .225], [.084, .395], [.082, .395]]); m.set('#23222a', 0, .5); for (let i = 0; i < 3; i++) k.sweep(sx, uF(0, .45, 4), [[.0845, .26 + i * .045], [.088, .262 + i * .045], [.088, .27 + i * .045], [.0845, .272 + i * .045]]);
      m.set(...DARK); k.sweep(sx, uF(.52, .74, 3), [[.078, .245], [.084, .245], [.084, .345], [.078, .345]]); m.set(AMBER.map(v => v * .6), 2.6, .9, 13); k.sweep(sx, uF(.53, .73, 3), [[.08, .405], [.086, .405], [.086, .445], [.08, .445]]); k.blk(); k.sweep(sx, NR, [[0, .15], [.1, .15], [.115, .162], [.1, .18], [.03, .19]]);
      // slim grille and rectangular lamps
      m.set(...DARK); k.band(sx, uF(0, .84, 9), .53, .66, .004); m.set('#2a2932', 0, .5); k.band(sx, uF(0, .4, 3), .585, .598, .01, { caps: false }); k.chrome(); k.band(sx, uF(.42, .745, 4), .537, .653, .01); m.set([.35, .37, .42], 0, 1, 14); k.face(sx, uF(.43, .735, 4), .546, .645, .0125); m.set(LAMP, 1.5, .9, 10); k.face(sx, uF(.44, .725, 4), .554, .637, .014); m.set(LAMP, 6, .9, 10); k.face(sx, uF(.6, .7, 2), .568, .625, .016); k.face(sx, uF(.47, .55, 2), .568, .625, .016); m.set(AMBER.map(v => v * .6), 1.4, .9, 13); k.band(sx, uF(.757, .84, 3), .545, .647, .011);
      // four round lamps on a dark panel
      m.set(...DARK); k.band(sx, uR(.34, .835, 6), .625, .84, .005); for (const [s, r, mode] of [[.665, .092, 11], [.45, .078, 11]]) { k.chrome(); k.oval(sx, sR, s, .732, r, r, .009, { t0: .88 }); m.set(RED.map(v => v * .3 + .004), 1.1, .7, mode); k.oval(sx, sR, s, .732, r * .88, r * .88, .009, { dome: .012 }); m.set([1, .1, .05], 3, .5, mode); k.oval(sx, sR, s, .732, r * .82, r * .82, .021, { t0: .62 }); m.set(s > .5 ? AMBER.map(v => v * .5) : RED, s > .5 ? 3.4 : 1.6, .7, s > .5 ? 13 : 12); k.oval(sx, sR, s, .732, r * .36, r * .36, .023); }
      k.hi(); k.sweep(sx, TR, [[0, .2], [.05, .21], [.07, .25], [.075, .4], [.065, .5], [.035, .535], [0, .54]]); m.set(...DARK); k.sweep(sx, uR(0, .56, 4), [[.074, .2], [.078, .2], [.078, .26], [.074, .26]]); m.set(...CUT); k.sweep(sx, TR, [[.001, .548], [.003, .548], [.003, .56], [.001, .56]]);
      // skirts and wing vents
      k.hi(); k.band(sx, uz(-.9, .82), .15, .25, .03); m.set(...DARK); for (let i = 0; i < 3; i++) k.band(sx, uz(-.9 + i * .05, -.87 + i * .05, 1), .56, .68, .003); });
    // bonnet louvres
    m.set(...DARK); both(sx => { for (let i = 0; i < 4; i++) k.top([[sx * .16, -1.42 + i * .07], [sx * .36, -1.4 + i * .07]], .034, .006); }); k.plate(.33, .075); k.plateF(.41, -2.352); k.chrome(); m.box(0, .565, S.F.zE - .012, .09, .06, .01, ''); m.set([.8, .05, .06], .5, .4); m.box(0, .58, S.F.zE - .018, .06, .03, .006, '');
  },
  gekko(k, S, c, at, coarse) {
    const { m, uF, uR, uz } = k, NR = k.noseRound(-1.7);
    both(sx => { // wedge nose: a slit of light above, black intakes below
      m.set(...SMOKE); m.col = [.01, .01, .014]; k.topOval(sx, .57, -1.86, .2, .05, .5, .006, { e: 3, n: 22, taper: -.1 }); m.set(LAMP, 6, .9, 10); k.topOval(sx, .54, -1.875, .11, .02, .5, .012, { e: 4, n: 14 }); m.set([.8, .9, 1], 2.4, .9, 10); k.topOval(sx, .685, -1.795, .05, .02, .5, .012, { e: 4, n: 12 });
      m.set('#050507', 0, .12); k.band(sx, [...span(0, 1, 5), ...span(1, 2, 7).slice(1), S.uz(-1.72)], .13, u => lerp(.275, .3, clamp((u - .8) / .5, 0, 1)), .004); k.hi(); k.band(sx, uF(.235, .262, 1), .13, .28, .012); m.set('#1e1d25', 0, .5); for (const y of [.19, .235]) k.band(sx, uF(.28, .7, 4), y, y + .008, .009, { caps: false }); m.set(AMBER.map(v => v * .6), 2.8, .9, 13); k.band(sx, uF(.6, .86, 6), .325, .347, .007); k.blk(); k.sweep(sx, NR, [[0, .115], [.07, .115], [.085, .128], [.07, .15], [-.02, .172]]);
      // side intake behind the door, black slash along the sill
      m.set('#030304', 0, .2); patch(m, (z, v) => { const lo = lerp(.3, .36, (z - .42) / .4), hi = lerp(.62, .735, (z - .42) / .4), p = S.skin(S.uz(z + (v - .5) * .12), lerp(lo, hi, v), .006); return [sx * p[0], p[1], p[2]]; }, span(.42, .76, 4), span(0, 1, 12), [sx, 0, 0]); k.blk(); k.band(sx, uz(-.9, .84), .12, .19, .022);
      // full-width tail lamp over a black mesh panel
      const all = (b, n = 5) => [...span(5, 4, 5), ...uR(S.R.xc, b, n).reverse().slice(1)].reverse(); m.set(...DARK); k.band(sx, all(.86), .44, .765, .006); m.set('#1e1d25', 0, .5); for (let i = 0; i < 5; i++) k.band(sx, all(.8), .455 + i * .032, .463 + i * .032, .011, { caps: false }); m.set(...SMOKE); k.band(sx, all(.875), .64, .745, .012); m.set(RED.map(v => v * .3 + .004), 1.5, .6, 11); k.band(sx, all(.86), .668, .722, .016); m.set([1, .1, .055], 3.2, .5, 11); k.face(sx, all(.85), .684, .706, .0175); k.cell(sx, uR(.56, .84, 4), .652, .738, RED, 1.2, 12, .018); m.set(AMBER.map(v => v * .5), 3, .8, 13); k.band(sx, uR(.66, .84, 3), .606, .632, .014);
      m.set(...DARK); k.band(sx, uR(0, .8, 5), .13, .33, .006); k.hi(); for (const s of [.18, .42, .62]) k.band(sx, uR(s, s + .014, 1), .13, .3, .03);
    });
    // engine lid louvres over the flat deck
    m.set('#040405', 0, .5); patch(m, (a, b) => { const z = lerp(1.42, 1.98, b), x = a * lerp(.5, .56, b); return [x, S.top(x, z) + .004, z]; }, [-1, 0, 1], [0, 1], [0, 1, 0]); k.st([[.02, .02, .025], 0, .7, 0]); for (let i = 0; i < 6; i++) { const z = 1.46 + i * .09; patch(m, (a, b) => { const x = a * (.48 + i * .01), q = z + b * .07; return [x, S.top(x, q) + .006 + .022 * b, q]; }, [-1, 0, 1], [0, 1], [0, 1, -.2]); }
    k.hi(); deckLip(m, S, k.eR, { h: .03, d: .14, w: .97 }); k.plate(.47, .006); k.plateF(.17, S.F.zE - .03);
  }
};
/** Lip along the trailing edge of the boot */
function deckLip(m, S, eR, { h = .05, d = .16, w = .92 }) {
  const Z = x => eR(x) + .05, xm = S.xi(S.R.cz - .05) * w, prof = [[-d, .002], [-d * .55, h * .35], [-.035, h], [-.012, h * .95], [-.004, h * .6], [.0, -.01]], f = (a, v) => { const i = Math.min(prof.length - 2, Math.floor(v)), t = v - i, x = a * xm, e = Math.min(1, (1 - Math.abs(a)) * 8 + .1), z = Z(x) + lerp(prof[i][0], prof[i + 1][0], t); return [x, S.top(x, Math.min(z, S.ZR - .02)) + lerp(prof[i][1], prof[i + 1][1], t) * e, z]; }, as = [-1, -.98, -.94, -.88, -.7, -.4, 0, .4, .7, .88, .94, .98, 1];
  patch(m, f, as, [0, 1, 2, 2.99], [0, 1, 0], { full: true }); patch(m, f, as, [3.01, 3.99, 4.99], [0, 0, 1], { full: true }); return m;
}

// ---------- parts from the shop ----------
/** wing 0 stock (only the raiden has one), 1 ducktail lip, 2 tall wing. Null when there is nothing to fit */
function wingMesh(id, i) {
  const S = shellOf(id), g = S.g, m = new Mesher(), eR = edge(S, false), hatch = id === 'momo', blade = (y, z, w, ch, { drop = .012, plate = .1, tilt = .1, col = HI } = {}) => { m.set(...col); const P = [[0, 0], [.06, .018], [.3, .026], [.75, .012], [1, 0]], f = sgn => (a, v) => { const j = Math.min(3, Math.floor(v)), t = v - j, q = lerp(P[j][0], P[j + 1][0], t), th = lerp(P[j][1], P[j + 1][1], t); return [a * w, y + sgn * th * (sgn < 0 ? .5 : 1) + q * tilt * ch - drop * a * a, z + (q - .5) * ch]; }; patch(m, f(1), span(-1, 1, 6), [0, 1, 2, 3, 4], [0, 1, 0], { full: true }); patch(m, f(-1), span(-1, 1, 6), [0, 1, 2, 3, 4], [0, -1, 0], { full: true }); if (plate) both(sx => { m.set(...col); m.box(sx * (w + .006), y - plate * .62 - drop, z, .014, plate, ch * 1.08, ''); }); };
  if (hatch) { if (!i) return null; const f = (a, d, h) => { const p = S.roof(a, 1); return [p[0], p[1] + h, p[2] + d]; }, D = i === 1 ? [[-.12, .004], [.04, .02], [.13, .032], [.135, .02]] : null;
    if (D) { m.set(...HI); patch(m, (a, v) => { const j = Math.min(2, Math.floor(v)), t = v - j; return f(a * .97, lerp(D[j][0], D[j + 1][0], t), lerp(D[j][1], D[j + 1][1], t)); }, span(-1, 1, 10), [0, 1, 2, 3], [0, 1, .2], { full: true }); patch(m, (a, v) => f(a * .97, lerp(.135, -.01, v), lerp(.02, -.012, v)), span(-1, 1, 10), [0, 1], [0, -1, .3], { full: true }); m.set([.25, .01, .01], .9, .6, 11); { const p = f(0, .137, .008); m.box(0, p[1], p[2], .3, .014, .006, ''); } return m; }
    const p = f(0, 0, 0); blade(p[1] + .1, p[2] + .02, .56, .2, { plate: .12, tilt: .16 }); m.set(...BLACK); both(sx => m.bar([sx * .34, p[1] - .02, p[2] - .06], [sx * .34, p[1] + .1, p[2] + .01], .022)); return m; }
  const z = eR(.3), y = S.top(.3, z), W = S.xi(z) * (id === 'suisei' ? 1.02 : 1.04);
  if (i === 1) { m.set(...HI); return deckLip(m, S, eR, { h: id === 'gekko' ? .085 : id === 'royale' ? .075 : .078, d: .24, w: id === 'suisei' ? .9 : .96 }); }
  if (!i) { if (id !== 'raiden') return null; blade(y + .2, z - .1, W * .98, .2, { plate: .15, tilt: .12 }); m.set(...HI); both(sx => { m.push(new THREE.Matrix4().setPosition(sx * W * .72, y - .01, z - .1)); pad(m, 0, .1, .02, .034, .22, .13, .014); m.pop(); }); m.set([.25, .01, .01], 1, .6, 11); m.box(0, y + .206, z + .004, .3, .012, .006, ''); return m; }
  const H = { tsubame: .2, kagero: .24, suisei: .26, raiden: .3, gekko: .26, royale: .2 }[id]; blade(y + H, z - .02, W * 1.02, .25, { plate: .165, tilt: .2, col: id === 'raiden' || id === 'gekko' ? [[.02, .02, .024], 0, .8, 0] : HI }); if (id === 'raiden' || id === 'gekko') blade(y + H - .085, z - .1, W * .98, .1, { plate: 0, tilt: .3, col: [[.02, .02, .024], 0, .8, 0] }); m.set(...BLACK); both(sx => { m.bar([sx * W * .55, y - .02, z - .14], [sx * W * .55, y + H, z - .05], .026); m.bar([sx * W * .55, y - .02, z - .02], [sx * W * .55, y + H, z + .02], .026); }); return m;
}
/** Wheels, outer face to +x, all drawn for a .31 m tyre and scaled. Returns [tyre and rim, spokes blurred by speed] */
function wheelMesh(style, coarse) {
  const m = new Mesher(), seg = 28, q = (r, a, x, w = 0) => [x, Math.cos(a) * r - Math.sin(a) * w, Math.sin(a) * r + Math.cos(a) * w], quad = (P, ref) => { const n = cross([0, 1, 2].map(i => P[1][i] - P[0][i]), [0, 1, 2].map(i => P[3][i] - P[0][i])); m.quad(...(n[0] * ref[0] + n[1] * ref[1] + n[2] * ref[2] < 0 ? [P[1], P[0], P[3], P[2]] : P)); };
  const dish = style === 'deep' ? .012 : .05, SIL = [[.6, .61, .66], 0, 1, 14], GUN = [[.16, .16, .19], 0, .9, 14], BRZ = [[.5, .3, .12], 0, .85, 14], GOLD = [[.62, .45, .2], 0, .8, 14], WHT = ['#d9d8dc', 0, .7, 0], sp = { dish: WHT, eight: GUN, seven: SIL, turbine: SIL, six: BRZ, dial: SIL, five: SIL, deep: GOLD }[style], lipC = style === 'dish' ? WHT : SIL;
  m.set('#121116', 0, .22); lathe(m, [[.215, -.09], [.27, -.1], [.303, -.08], [.31, -.05], [.31, .05], [.302, .082], [.28, .096], [.25, .098], [.222, .088], [.212, .062]], seg, false); m.set(...lipC); lathe(m, [[.212, .062], [.22, .092], [.212, .097], [.204, .09], [.198, dish + .012], [.188, dish - .01]], seg); m.set('#0b0a0e'); lathe(m, [[.19, dish - .01], [.18, -.06], [0, -.06]], 14); m.set([.3, .29, .3], 0, .7, 14); if (!coarse) lathe(m, [[.135, -.02], [.135, -.012], [.05, -.012]], 20);
  // tapered bar from r0 to r1 with half widths w0 w1; tw leans it round the wheel
  const spoke = (a, r0, r1, w0, w1, x0, x1, tw = 0, th = .03) => { const f = (r, b, w, x) => q(r, a + b, x, w), A = f(r0, 0, -w0, x0), B = f(r0, 0, w0, x0), C = f(r1, tw, w1, x1), D = f(r1, tw, -w1, x1), back = p => [p[0] - th, p[1], p[2]], side = [0, -Math.sin(a), Math.cos(a)]; quad([A, B, C, D], [1, 0, 0]); if (coarse) return; quad([B, C, back(C), back(B)], side); quad([A, D, back(D), back(A)], side.map(v => -v)); };
  const N = { dish: 8, eight: 8, seven: 7, turbine: 10, six: 6, dial: 5, five: 5, deep: coarse ? 10 : 12 }[style]; m.set(...sp); const X = dish;
  for (let i = 0; i < N; i++) { const a = i / N * 2 * PI + .1; if (style === 'five') spoke(a, .03, .2, .034, .022, .078, X + .008); else if (style === 'six') { spoke(a, .03, .2, .022, .019, .075, X + .006); } else if (style === 'eight') spoke(a, .03, .2, .015, .013, .05, X); else if (style === 'seven') spoke(a, .03, .2, .013, .017, .07, X + .008); else if (style === 'turbine') spoke(a, .035, .2, .013, .012, .072, X + .01, .5); else if (style === 'deep') for (const d of [-1, 1]) { spoke(a, .04, .125, .008, .006, .045, .03, d * .13, .02); spoke(a + d * .13, .125, .195, .006, .006, .03, X, d * .13, .02); } }
  if (style === 'dish' || style === 'dial') { const n = style === 'dish' ? 40 : 60, open = a => style === 'dish' ? Math.max(0, 1 - (((((a / (2 * PI) * N) % 1) + 1) % 1 - .5) / .3) ** 2) : Math.max(0, 1 - (((((a / (2 * PI) * N) % 1) + 1) % 1 - .5) / .3) ** 4), rm = style === 'dish' ? .14 : .13, hh = style === 'dish' ? .032 : .045, x = r => lerp(.075, X + .006, (r / .2) ** 2); for (const [r0, r1, s] of [[.03, 0, -1], [.2, 0, 1]]) patch(m, (a, v) => { const r = lerp(r0, rm + s * hh * Math.sqrt(open(a)), v); return q(r, a, x(r)); }, span(0, 2 * PI, coarse ? n / 2 : n), [0, 1], [1, 0, 0], { full: true }); }
  m.set(...(style === 'deep' ? SIL : sp)); lathe(m, [[.05, .03], [.047, .08], [.036, .086], [.0, .088]], 12);
  if (coarse) return [m.build()]; if (style !== 'deep') for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; m.set('#1a1820', 0, .4); m.bar(q(.06, a, .06), q(.06, a, .082), .009); }
  const b = new Mesher(), c = (typeof sp[0] === 'string' ? lin(sp[0]) : sp[0]); for (const [r0, r1, v] of [[.05, .09, .62], [.09, .14, .45], [.14, .196, .36]]) { b.set(c.map(x => x * v), 0, .5); lathe(b, [[r1, X + .016], [r0, .076]], 28); } return [m.build(), b.build()];
}
const wheelGeo = (id, i, coarse) => { const style = i === 1 ? 'five' : i === 2 ? 'deep' : id === 'royale' ? 'royale' : SPEC[id].stock; return once(`wheel ${style} ${!!coarse}`, () => style === 'royale' ? (coarse ? wheelMesh('deep', true) : (W => { return [W.t.build(), W.s.build(), W.b.build()]; })(heroWheel())) : wheelMesh(style, coarse)); };

/** Pop-up lamps: hinged at the back edge, flush with the bonnet when shut. Drawn in the lid's own frame */
function podMesh(S, { x, w, d, h }, round) { const m = new Mesher(); both(sx => { const X = sx * x; m.set(...HI); pad(m, X, -.008, -d / 2, w, .02, d, .01); m.set(...HI); m.box(X, -h, -d / 2, w - .012, h - .01, d - .02, 'dtf'); m.set('#0a090d', 0, .4); m.box(X, -h, -d / 2 + .004, w - .014, h - .012, d - .02, 'dtlrb'); const f = -d + .012; k(m, X, f, w, h); }); return m;
  function k(m, X, z, w, h) { const y0 = -h + .012, y1 = -.022; m.push(new THREE.Matrix4().makeRotationY(PI).setPosition(X, 0, z)); const q = (a, b, c, d, o) => m.quad([a, c, o], [b, c, o], [b, d, o], [a, d, o]); m.set([.42, .43, .47], 0, .95, 14); q(-w / 2 + .016, w / 2 - .016, y0, y1, .004); m.set(LAMP, 2.2, .9, 10); q(-w / 2 + .026, w / 2 - .026, y0 + .009, y1 - .009, .006); m.set(LAMP, 6.5, .9, 10); q(-w / 2 + .06, w / 2 - .06, y0 + .026, y1 - .024, .008); m.pop(); } }
function podPose(S, p) { const zh = p.z + p.d / 2, y0 = S.top(p.x, zh), dip = Math.atan2(y0 - S.top(p.x, p.z - p.d / 2), p.d); return up => ({ y: y0 + .006 + up * (p.h - .012), z: zh, rx: lerp(-dip, .05, up) }); }

/** Pool of coloured light under the car, and the same light on the sills. Colour comes from the uCol uniform */
const underMat = () => { const m = glowMaterial(); m.fragmentShader = m.fragmentShader.replace('varying vec3 vP', 'uniform vec3 uCol; varying vec3 vP').replace('vec4(vC*a', 'vec4(uCol*vC*a'); if (!m.fragmentShader.includes('uCol*vC')) throw new Error('underglow patch no longer matches kit.js'); m.uniforms.uCol = { value: V3(0, 0, 0) }; return m; };
function underMesh(id) { const S = shellOf(id), m = new Mesher(), hx = S.W(0) + .02, hz = (S.ZR - S.ZF) / 2 + .02, zc = (S.ZF + S.ZR) / 2, P = (a, t) => { const c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, -.2), i = Math.min(1, t), o = Math.max(0, t - 1), n = norm([c * Math.abs(c) ** 1.5, 0, s * Math.abs(s) ** 1.5]); return [c * k * hx * i + n[0] * o, .022, zc + s * k * hz * i + n[2] * o]; }, V = curve([[0, .5], [.8, .8], [1, 1], [1.2, .72], [1.5, .4], [1.95, 0]]);
  m.set([1, 1, 1], .6, 0); patch(m, P, span(0, 2 * PI, 28), [.01, .8, 1, 1.2, 1.5, 1.95], [0, 1, 0], { uv: (a, t) => [.5, V(t)], full: true }); m.set([1, 1, 1], .4, 0); const us = [...span(0, 2, 8), ...S.cols(.5).map(o => o.u).filter(u => u > 2 && u < 3), ...span(3, 5, 8)].sort((a, b) => a - b).filter((u, i, a) => !i || u > a[i - 1] + 1e-4); both(sx => patch(m, (u, v) => { const lo = S.low(u), p = S.skin(u, Math.max(lo, lerp(lo, .46, v)), .02); return [sx * p[0], p[1], p[2]]; }, us, [0, .3, .6, 1], [sx, 0, 0], { uv: (u, v) => [.5, clamp(1 - (Math.max(S.low(u), lerp(S.low(u), .46, v)) - .16) / .3, 0, 1)], full: true })); return m; }

/** The bright breath of the tail lamps on the bumper, and the light over the number plate */
function hazeMesh(S, c) { const m = new Mesher(), T = TAIL[c.id], us = span(S.uR(T.s), 5, 12); m.set(RED, .4, 0, 11); both(sx => { const s = m.p.length / 3; us.forEach((u, i) => { for (const [y, o, v] of [[T.y, .012, 1], [T.y - .1, .03, 0]]) { const p = S.skin(u, y, o); m.vert(sx * p[0], p[1], p[2], 0, 1, 0, .5, v); } if (i) { const a = s + i * 2 - 2; m.i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }); }); return m; }
const TAIL = { momo: { s: .7, y: .52 }, tsubame: { s: .74, y: .58 }, kagero: { s: .8, y: .59 }, suisei: { s: .8, y: .5 }, raiden: { s: .8, y: .62 }, gekko: { s: .85, y: .6 } };
const LAMPS = { momo: { head: [.5, .615], tail: [.63, .72] }, tsubame: { head: [.475, .76], tail: [.6, .72] }, kagero: { head: [.5, .745], tail: [.6, .68] }, suisei: { head: [.55, .6], tail: [.6, .585] }, raiden: { head: [.6, .6], tail: [.56, .73] }, gekko: { head: [.56, .52], tail: [.6, .69] }, royale: { head: [.56, .6], tail: [.56, .74] } };
/** Wheel positions, tyre radius, exhausts and lamps in car space, for smoke, sparks and light trails */
function specsOf(id) { const S = shellOf(id), c = SPEC[id], l = LAMPS[id], r = c?.tyre || .31, wx = c?.wx || [.728, .728], [zf, zr] = S.axles, zh = c?.pods ? c.pods.z - c.pods.d / 2 : id === 'suisei' ? -1.8 : id === 'gekko' ? -1.9 : S.ZF - .02, zt = Math.round(S.skin(S.uR(l.tail[0]), l.tail[1])[2] * 100 + 2) / 100;
  return { tyreR: r, wheels: [[-wx[0], zf], [wx[0], zf], [-wx[1], zr], [wx[1], zr]], exhausts: c ? (c.exhaust[0][0] < .4 ? c.exhaust.flatMap(([x, y, z]) => [[-x, y, z], [x, y, z]]) : c.exhaust.map(([x, y, z]) => [(['raiden', 'suisei', 'kagero'].includes(id) ? 1 : -1) * x, y, z])) : [[-.47, .232, 2.29], [.47, .232, 2.29]], tail: [[-l.tail[0], l.tail[1], zt], [l.tail[0], l.tail[1], zt]], head: [[-l.head[0], l.head[1], zh], [l.head[0], l.head[1], zh]] }; }

const setPaintOf = (skin, p) => skin.uniforms.uPaint.value.set(...lin(p.lit || p.hex).map(v => v * (1 - .3 * v)));
/** Shop parts shared by both builds: wing, underglow. swap(geos) puts wheels on */
function dress(id, group, body, skin, swap, coarse) {
  let wing = null, glow = null, mat = null; return ({ paint = 0, wheels = 0, wing: w = 0, glow: gl = 0 } = {}) => {
    setPaintOf(skin, PAINTS[paint % PAINTS.length]); swap(wheelGeo(id, wheels, coarse), wheels); const g = once(`wing ${id} ${w}`, () => wingMesh(id, w)?.build() || null);
    if (g) { if (!wing) { wing = new THREE.Mesh(g, skin); wing.layers.mask = group.layers.mask; body.add(wing); } wing.geometry = g; } if (wing) wing.visible = !!g;
    const hex = GLOWS[gl]?.hex; if (hex) { if (!glow) { mat = underMat(); glow = new THREE.Mesh(once(`under ${id}`, () => underMesh(id).build()), mat); glow.renderOrder = 2; glow.layers.mask = group.layers.mask; group.add(glow); } mat.uniforms.uCol.value.set(...lin(hex)); } if (glow) glow.visible = !!hex; };
}

export function buildCar(id, { detail = 'hero' } = {}) { return detail === 'rival' ? buildRival(id) : buildHero(id); }

function buildHero(id) {
  const S = shellOf(id), specs = specsOf(id); let h, pods = null;
  if (id === 'royale') h = createHero(); else {
    const c = { ...SPEC[id], id }, g = S.g, art = artOf(), ly = g.yt(g.zt[0]) - 1.288, lz = g.zt[0] + .06, fit = { dy: ly, dz: lz, kx: g.xb(-.3 + lz) / .735, pb: c.pillars[0] ? c.pillars[0].slice(0, 2) : null, pc: c.c, rear: c.rear || 'bench', trim: c.trim, ...c.fit }; fit.front = g.zb[0] - g.bowB - .02 - fit.dz;
    const l = LAMPS[id], zc = specs.head[0][2], k = c.tyre / .31, W = wheelGeo(id, 0);
    h = createHero({ S, art, body: coach(S, c, art, id), gauges: once('gauges', () => new Gauges()), glass: { ar: c.ar ?? .93, s1: c.c + .002 }, fit, wheels: specs.wheels, tyreR: c.tyre, wheelGeo: W, shadow: [c.Wd - .02, c.L - .06], lamps: [l.head[0], l.head[1], zc, S.ZR + .5], haze: hazeMesh(S, c), hood: [0, S.top(0, g.zb[0] - g.bowB) + .2, g.zb[0] - .02], bumper: [0, .5, S.ZF - .2], wheelCam: [-(c.Wd / 2 + .42), .4, S.axles[1] + .76], length: c.L, width: c.Wd });
    for (const w of h.parts.wheels) w.r.scale.set(c.kw, k, k);
    if (c.pods) { const p = podMesh(S, c.pods).mesh(h.parts.skin), pose = podPose(S, c.pods); h.parts.body.add(p); let up = null; pods = (lights, dt, snap) => { const to = lights ? 1 : 0; up = up == null || snap ? to : clamp(to, up - dt * 2.6, up + dt * 2.6); const e = up * up * (3 - 2 * up), q = pose(e); p.position.set(0, q.y, q.z); p.rotation.x = q.rx; }; pods(true, 0, true); }
  }
  const { skin, body, wheels, blurM } = h.parts, base = wheels.map(w => [w.r.scale.x, w.r.scale.y]), swap = geos => wheels.forEach((w, i) => { const M = w.spin.children, last = geos.length - 1; if (geos.length === 3) { if (!M[1]) w.spin.add(new THREE.Mesh(geos[1], skin)); M[0].geometry = geos[0]; M[1].geometry = geos[1]; M[1].visible = true; } else { M[0].geometry = geos[0]; if (M[1]) M[1].visible = false; } w.r.children.find(o => o.material === blurM).geometry = geos[last]; });
  h.id = id; h.specs = specs; h.setLook = dress(id, h.group, body, skin, swap, false);
  if (id !== 'royale') { h.paints = PAINTS; h.setPaint = i => setPaintOf(skin, PAINTS[i % PAINTS.length]); h.setLook({}); }
  if (pods) { const up = h.update; h.update = o => { up(o); pods(o.lights ?? true, o.dt || 0, o.t === 5); }; } return h;
}

// ---------- rivals: the outside only, light enough for six at once ----------
function rivalParts(id) { return once('rival ' + id, () => { setCoarse(true); try {
  const S = shellOf(id), art = artOf(), g = S.g, c = id === 'royale' ? { L: 4.65, Wd: 1.69, tyre: .31, kw: 1, wx: [.728, .728], c: .835, ar: .93 } : { ...SPEC[id], id }, m = id === 'royale' ? heroBody(S, { ...art.at, ...art.ca }) : coach(S, c, art, id, true), specs = specsOf(id);
  if (c.pods) { const p = podPose(S, c.pods)(1), q = podMesh(S, c.pods); const M = new THREE.Matrix4().makeRotationX(p.rx).setPosition(0, p.y, p.z); m.geo(q.build(), M); const n = q.p.length / 3, at = m.p.length / 3 - n; for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) m.c[(at + i) * 3 + j] = q.c[i * 3 + j]; for (let j = 0; j < 4; j++) m.f[(at + i) * 4 + j] = q.f[i * 4 + j]; } }
  // dark tub and one driver
  const ly = g.yt(g.zt[0]) - 1.288, lz = g.zt[0] + .06, y0 = S.top(0, g.zb[0]) - .12, x = .36 * g.xb(0) / .735; m.set('#0a090c'); m.quad([-g.xb(g.zb[0]), y0, g.zb[1]], [g.xb(g.zb[0]), y0, g.zb[1]], [g.xb(g.zb[0]), y0, g.zb[0] - .05], [-g.xb(g.zb[0]), y0, g.zb[0] - .05]); m.set('#1b1a22', .04); limb(m, [[x, .62 + ly, .62 + lz, .17, .11], [x, .86 + ly, .63 + lz, .2, .1], [x, .96 + ly, .625 + lz, .12, .07], [x, 1.0 + ly, .62 + lz, .05, .05]], 8); m.set('#3a2c2a', .06); blob(m, x, 1.115 + ly, .6 + lz, .085, .105, .1, 8, 6); m.set('#15141a', .02); pad(m, -x, .86 + ly, .74 + lz, .44, .5, .1, .04, 1); pad(m, x, .86 + ly, .76 + lz, .46, .5, .1, .04, 1); m.set('#17161c', .02); pad(m, 0, .86 + ly, -.45 + lz, 1.2, .1, .2, .03, 1);
  const w = new Mesher(); w.set('#fff'); patch(w, (a, h) => S.screen(a, h), span(-.95, .95, 8), span(.005, .985, 4), [0, 1, -1]); patch(w, (a, h) => S.rear(a, h), span(-(c.ar ?? .93), c.ar ?? .93, 8), span(.01, .98, 4), [0, 1, 1]); both(sx => patch(w, (s, h) => { const p = S.side(s, h); return [sx * p[0], p[1], p[2]]; }, span(.045, c.c, 8), [0, .5, .98], [sx, .3, 0]));
  const l = LAMPS[id], light = roadLight(l.head[0], l.head[1], specs.head[0][2], S.ZR + .5); return { c, S, specs, body: m.build(), glass: w.build(), light: light.build() }; } finally { setCoarse(false); } }); }
function buildRival(id) {
  const { c, S, specs, body: bg, glass, light } = rivalParts(id), art = artOf(), group = new THREE.Group(), body = new THREE.Group(), skin = carMaterial({ map: art.atlas.tex }), glowM = glowMaterial(); group.add(body); body.add(new THREE.Mesh(bg, skin)); body.add(new THREE.Mesh(glass, once('rival glass', () => carGlass({ alpha: .62, tint: [.01, .013, .02] })))); group.add(shadow(c.Wd - .02, c.L - .06)); group.add(new THREE.Mesh(light, glowM)); glowM.uniforms.uGlow.value = skin.uniforms.uGlow.value;
  const W = new THREE.InstancedMesh(wheelGeo(id, 0, true)[0], skin, 4), M = new THREE.Matrix4(), R = new THREE.Matrix4(), k = c.tyre / .31; W.frustumCulled = false; group.add(W); let roll = 0, tail = 1;
  const pose = steer => { specs.wheels.forEach(([x, z], i) => { M.makeRotationY((x < 0 ? PI : 0) + (i < 2 ? -steer * .42 : 0)); M.multiply(R.makeScale(c.kw, k, k)).multiply(R.makeRotationX(-roll * Math.sign(x))).setPosition(x, c.tyre, z); W.setMatrixAt(i, M); }); W.instanceMatrix.needsUpdate = true; }; pose(0);
  const seat = { cockpit: V3(.36, 1.1, .1), hood: V3(0, S.top(0, S.g.zb[0]) + .2, S.g.zb[0]), bumper: V3(0, .5, S.ZF - .2), wheel: V3(-c.Wd / 2 - .42, .4, S.axles[1] + .76) }, h = { group, id, specs, anchors: seat, paints: PAINTS, mirror: null, length: c.L, width: c.Wd, parts: { S, body, skin, glowM }, setPaint: i => setPaintOf(skin, PAINTS[i % PAINTS.length]), setLook: dress(id, group, body, skin, geos => { W.geometry = geos[0]; }, true),
    update({ dt = 0, t = 0, speed = 0, steer = 0, brake = 0, indicator = 0, lights = true, pitch = 0, roll: lean = 0 }) { body.rotation.set(pitch, 0, lean); body.position.set(lean * .35, 0, 0); roll = (roll + speed / c.tyre * dt) % (2 * PI); pose(steer); const g = skin.uniforms.uGlow.value, L = lights ? 1 : 0; tail += (L + brake * 2 - tail) * (1 - Math.exp(-dt * 26)); g[0] = L; g[1] = tail; g[2] = brake * 4; g[3] = indicator && (t * 1.45) % 1 < .55 ? (skin.sided ? indicator : 1) : 0; } };
  h.setLook({}); return h;
}
