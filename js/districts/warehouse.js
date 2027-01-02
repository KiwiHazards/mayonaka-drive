// The skill floor (di 88): the loading hall of Warehouse 88 on a good night. An oval of blocks with a line of light on them round a stage,
// people along it, arches over the road, containers, lasers, and two ramps that are rolled out for the jump. Its line: js/warehouse.js.
// Four channels of light (`uGlow`, modes 10 to 13 of the materials) breathe with the beat one after the other; nothing goes dark or flashes.
import { THREE, Atlas, Chunks, Mesher, V3, clamp, glowMaterial, lin, nightMaterial, rng } from '../kit.js';
import { light, roadMaterial } from '../road.js';
import { figures, stood } from '../crowd.js';
import { AT, LEN, MIDS, R, RAMP, STARTS, STRAIGHT, WIDE, path, ramps, wrap } from '../warehouse.js';

const { sin, cos, PI, abs, hypot, min } = Math,
  DEF = {
    id: 'warehouse',
    name: 'Warehouse 88',
    jp: '八八倉庫',
    road: 'Warehouse 88',
    kind: 'street',
    // no sky in here: the colours of the haze under the roof
    sky: ['#3a1c52', '#2c1648', '#1c1038', '#120b28', '#0c081c'],
    amb: ['#5a4c86', '#4a3350'],
    fog: [0.0034, 1.3, 0.8],
    moon: [0, -1, 0],
  },
  ACID = '#c8ff4a',
  PINK = '#ff4fa0',
  ICE = '#48dcff',
  VIOLET = '#9a5cff',
  WARM = '#ffcf94',
  HUES = [PINK, ACID, ICE, VIOLET],
  END = STRAIGHT / 2, // z of the last of each straight
  WX = R + WIDE + 6, // the long walls
  WZ = END + R + WIDE + 5, // the short ones
  EAVE = 11.5,
  TOP = 14.5,
  g1 = x => x.toFixed(1);

// polished concrete: the lanes of a street painted on it, tape along the blocks, joints, black arcs in the bends, a bright line across the
// middle of each bend, and arrows on the way
const SURFACE = `float w=vW.x, walk=0., paint=0.; vec3 pc=vec3(.66,.64,.6);
      vec3 con=vec3(.15,.143,.165)*(.7+.45*n2+.25*(n3-.5)); float bend=step(${g1(END)},s)*step(s,${g1(STARTS[0])})+step(${g1(STARTS[1] - 126)},s)*step(s,${g1(STARTS[1])});
      float a1=vnoise(vec2(s*.05,lat*1.9+sin(s*.11)*1.4)),a2=vnoise(vec2(s*.08+40.,lat*3.1-sin(s*.07)*2.)); con*=1.-(.5*smoothstep(.54,.7,a1)+.4*smoothstep(.58,.74,a2))*(.25+.75*bend);
      con*=1.-.5*max(band(mod(s,9.),4.5,.025),band(mod(lat+30.,6.),3.,.025)); alb=con;
      paint=band(al,w-.34,.16); pc=mix(vec3(.02),vec3(.75,.5,.03),step(fract((s+lat*.9)/1.4),.5));
      float mid=band(al,.16,.06); if(mid>.4) pc=vec3(.8,.46,.06); paint=max(paint,mid); float dash=band(al,3.75,.07)*step(fract(s/10.),.5); if(dash>.4) pc=vec3(.66,.64,.6); paint=max(paint,dash);
      float line=max(band(s,${g1(MIDS[0])},.55),band(s,${g1(MIDS[1])},.55))*step(al,w-.5); if(line>.4) pc=vec3(.55,1.,.12); paint=max(paint,line);
      for(int i=0;i<2;i++){ float q=mod(s-(i==0?${g1(STARTS[0] - 155)}:${g1(STARTS[1] - 155)}),12.), on=step(i==0?${g1(STARTS[0] - 155)}:${g1(STARTS[1] - 155)},s)*step(s,i==0?${g1(STARTS[0] - 119)}:${g1(STARTS[1] - 119)}); float x=lat+4.4; float ar=step(abs(x),1.5)*step(abs(q-2.-(1.5-abs(x))*.9),.5)*on; if(ar>.4) pc=vec3(.95,.2,.5); paint=max(paint,ar); }
      paint*=.5+.5*smoothstep(.2,.55,n2+.3*n1); alb=mix(alb,pc,clamp(paint,0.,1.)*.88);`;

/** Where the hall's own measure stands in the world: x right, z towards the lower bend, the stage in the middle */
const HERE = new THREE.Matrix4().makeTranslation(AT.x, 0, AT.z);
/** Is (x, z) of the hall on the road, or within `more` metres of it? */
const onRoad = (x, z, more = 0) => {
  const d = hypot(x, z > END ? z - END : z < -END ? z + END : 0);
  return abs(d - R) < WIDE + more;
};

function roadMesh(mat) {
  const group = new THREE.Group(),
    w = V3();
  for (let s0 = 0; s0 < LEN; s0 += 81) {
    const s1 = min(LEN, s0 + 81),
      n = 36,
      A = { position: [], uv: [], normal: [], wide: [] },
      I = [],
      across = [-WIDE - 0.2, -3.7, 0, 3.7, WIDE + 0.2];
    for (let i = 0; i <= n; i++) {
      const s = s0 + ((s1 - s0) * i) / n;
      for (const x of across) {
        path.pos(s, x, 0, w);
        A.position.push(w.x, 0, w.z);
        A.uv.push(x, s);
        A.normal.push(0, 1, 0);
        A.wide.push(WIDE, WIDE);
      }
      if (i)
        for (let c = 0; c + 1 < across.length; c++) {
          const p = (i - 1) * across.length + c,
            q = p + across.length;
          I.push(p, p + 1, q, p + 1, q + 1, q);
        }
    }
    const G = new THREE.BufferGeometry();
    for (const [k, v] of Object.entries(A)) G.setAttribute(k, new THREE.Float32BufferAttribute(v, k === 'uv' || k === 'wide' ? 2 : 3));
    G.setIndex(I);
    group.add(new THREE.Mesh(G, mat));
  }
  return group;
}

/** The pictures on the walls and the stage */
function prints(atlas) {
  const T = Atlas.text;
  return {
    mural: atlas.draw(420, 84, (g, w, h) => {
      g.fillStyle = '#15111f';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 14; i++) {
        g.fillStyle = HUES[i % 4];
        g.globalAlpha = 0.5;
        for (let y = 0; y < h; y += 2) g.fillRect(i * 32 - 20 + y * 0.5, y, 6, 1);
      }
      g.globalAlpha = 1;
      g.fillStyle = '#15111f';
      g.fillRect(28, 12, 364, 60);
      T(g, 'WAREHOUSE 88', 44, 16, '#f6ffe0', 48);
      g.fillStyle = ACID;
      g.fillRect(28, 72, 364, 4);
    }),
    jp: atlas.sign('八八倉庫', { fg: ACID, bg: '#120e1c', frame: '#3c3550', size: 40, pad: 10 }),
    exit: atlas.sign('非常口', { fg: '#eafff0', bg: '#0c6a3c', frame: '#eafff0', size: 16, pad: 5 }),
    dock: [1, 2, 3, 4, 5, 6].map(n => atlas.sign(`搬入口 ${n}`, { fg: '#ffd27a', bg: '#1a1626', frame: '#ffd27a', size: 20, pad: 6 })),
    bar: atlas.sign('BAR 氷', { fg: PINK, bg: '#1a0d18', frame: PINK, size: 24, pad: 7 }),
    rule: atlas.sign('手をあげて', { fg: '#ffffff', bg: '#a02060', frame: '#ffffff', size: 20, pad: 6, sub: 'HANDS UP', subSize: 12 }),
    crate: ['#24506a', '#7a2c34', '#3a5a34', '#8a6420'].map((c, i) =>
      atlas.draw(120, 50, (g, w, h) => {
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 5) {
          g.fillStyle = 'rgba(0,0,0,.28)';
          g.fillRect(x, 3, 2, h - 6);
        }
        T(g, ['MINATO LINE', 'TATSUMI 航運', 'SHIOKAZE', 'NO.88 倉庫'][i], 12, 15, '#e9e2d6', 16);
      }),
    ),
    wall: atlas.draw(96, 96, (g, w, h) => {
      // the LED wall behind the turntables: a sun over a skyline, in big dots
      for (let y = 0; y < 24; y++)
        for (let x = 0; x < 24; x++) {
          const d = hypot(x - 11.5, y - 9),
            sky = y > 15 + ((x * 7) % 5) * 0.9;
          g.fillStyle = sky ? '#160a2c' : d < 7.4 && !(y > 8 && y % 3 === 0) ? (y < 7 ? '#ffd24a' : '#ff5a8c') : '#3a1464';
          g.fillRect(x * 4, y * 4, 3, 3);
        }
      T(g, '88', 24, 20, '#ffffff', 48);
    }),
  };
}

/** Built a piece at a time; js/main.js makes it at once, behind the fade. Returns the world */
export function buildWarehouse() {
  const group = new THREE.Group(),
    atlas = new Atlas(1024),
    P = prints(atlas),
    mat = nightMaterial({ map: atlas.tex }),
    glow = glowMaterial(),
    lights = [],
    r = rng(8888),
    cells = new Chunks(120), // along the road
    inner = new Mesher(),
    air = new Chunks(200),
    level = new THREE.Matrix4();
  mat.defines.SHELTER = '1e4'; // no snow under a roof
  const rm = roadMaterial({ ...DEF, surface: SURFACE }, path, []);
  rm.defines = { ...rm.defines, SHELTER: '1e4' };
  rm.uniforms.uEnds.value.set(-1e6, 1e6);
  group.add(roadMesh(rm));

  // ------------------------------------------------ the blocks beside the road, with a line of light that runs along them
  for (const side of [-1, 1]) {
    const step = 3;
    for (let s = 0; s < LEN; s += step) {
      const m = cells.at(s).at(level),
        e = s + step,
        pt = (q, l, y) => path.pos(q, side * l, y).toArray(),
        face = (l0, y0, l1, y1) =>
          side < 0
            ? m.quad(pt(s, l0, y0), pt(e, l0, y0), pt(e, l1, y1), pt(s, l1, y1))
            : m.quad(pt(e, l0, y0), pt(s, l0, y0), pt(s, l1, y1), pt(e, l1, y1)),
        a = WIDE + 0.04;
      const dark = ((s / step) | 0) % 2;
      m.set(dark ? '#4c4660' : '#8d8799', 0.03, 0.12);
      face(a, 0, a + 0.16, 0.55);
      face(a + 0.16, 0.55, a + 0.2, 0.86);
      m.set('#6a6478', 0.02);
      face(a + 0.2, 0.86, a + 0.5, 0.86);
      // from behind
      if (side < 0) m.quad(pt(e, a + 0.5, 0), pt(s, a + 0.5, 0), pt(s, a + 0.5, 0.86), pt(e, a + 0.5, 0.86));
      else m.quad(pt(s, a + 0.5, 0), pt(e, a + 0.5, 0), pt(e, a + 0.5, 0.86), pt(s, a + 0.5, 0.86));
      m.set(side < 0 ? ICE : PINK, 2.1, 0, 10 + (((s / 12) | 0) % 4));
      face(a + 0.165, 0.6, a + 0.185, 0.72);
    }
  }
  // the floor beside the road
  inner.at(HERE).set('#2a2634', 0, 0.16);
  const ring = (rad0, rad1) => {
    // stadium-shaped, in one strip: rad 0 is the line down the middle
    const at = (i, rad) => {
      const a = (i / 48) * 2 * PI,
        z = i % 48 < 12 || i % 48 >= 36 ? -END : END;
      return [sin(a) * rad, -0.02, z - cos(a) * rad];
    };
    for (let i = 0; i < 48; i++) {
      const q = [at(i, rad0), at(i, rad1), at(i + 1, rad1), at(i + 1, rad0)];
      // the two places where a bend meets the other end: the strip spans the whole straight there
      inner.quad(q[0], q[3], q[2], q[1]);
    }
  };
  ring(0, R - WIDE);
  for (const [x0, x1, z0, z1] of [
    [-WX, WX, -WZ, WZ], // and under everything, a little lower
  ])
    inner.quad([x0, -0.05, z1], [x1, -0.05, z1], [x1, -0.05, z0], [x0, -0.05, z0]);

  // ------------------------------------------------ walls of corrugated steel, doors, windows, the roof on its trusses
  const wall = (x0, z0, x1, z1, tag) => {
    const len = hypot(x1 - x0, z1 - z0),
      n = Math.round(len / 4),
      turn = new THREE.Matrix4().makeRotationY(Math.atan2(-(z1 - z0), x1 - x0)).setPosition(x0, 0, z0);
    inner.at(HERE).push(turn);
    for (let i = 0; i < n; i++) {
      const a = (i * len) / n,
        b = ((i + 1) * len) / n,
        k = 0.8 + 0.35 * r();
      inner.set(lin('#4d4864').map(v => v * k)).quad([a, 1.2, 0], [b, 1.2, 0], [b, 7.6, 0], [a, 7.6, 0]);
      inner.set(lin('#2f2b40').map(v => v * k)).quad([a, 0, 0], [b, 0, 0], [b, 1.2, 0], [a, 1.2, 0]);
      inner.set(lin('#3c3752').map(v => v * k)).quad([a, 9.2, 0], [b, 9.2, 0], [b, TOP, 0], [a, TOP, 0]);
      // ribs, and a band of old windows with the harbour's lamps in them
      for (const f of [0.02, 0.27, 0.52, 0.77]) inner.set('#282438').box(a + (b - a) * f, 1.2, 0.05, 0.14, 6.4, 0.1, 'dt');
      const on = r();
      inner
        .set(on < 0.5 ? '#1c2c58' : on < 0.8 ? '#6a4a2c' : '#2c5a66', 0.55 + on * 0.4)
        .quad([a, 7.6, 0], [b, 7.6, 0], [b, 9.2, 0], [a, 9.2, 0]);
      inner
        .set('#17141f')
        .box(a, 7.6, 0.06, 0.16, 1.6, 0.12, '')
        .box((a + b) / 2, 7.6, 0.04, 0.08, 1.6, 0.08, '');
    }
    inner
      .set('#17141f')
      .box(len / 2, 8.35, 0.05, len, 0.08, 0.1, '')
      .box(len / 2, 7.5, 0.08, len, 0.14, 0.16, '');
    if (tag) {
      // roller doors, with a number over each and light on the floor before them
      for (let i = 0; i < 6; i++) {
        const x = (len * (i + 0.5)) / 6 + 14;
        inner.set('#5b5670', 0.02, 0.15).box(x, 0, 0.14, 5.6, 4.9, 0.1, 'd');
        for (let y = 0.4; y < 4.8; y += 0.4) inner.set('#3a364c').box(x, y, 0.21, 5.6, 0.06, 0.04, 'l r');
        inner
          .set('#c9952a', 0.05)
          .box(x - 2.95, 0, 0.2, 0.28, 5.1, 0.2, 'd')
          .box(x + 2.95, 0, 0.2, 0.28, 5.1, 0.2, 'd');
        inner.set('#ffffff', 1.1, 0, 1).sign(P.dock[i], x, 5.2, 0.24, 3.2);
      }
      for (const f of [0.17, 0.5, 0.83]) inner.set('#ffffff', 0.95, 0, 1).sign(P.mural, len * f, 2.1, 0.3, 19);
      for (const f of [0.335, 0.665]) inner.set('#ffffff', 1.5, 0, 1).sign(P.exit, len * f, 2.4, 0.3, 1.9);
    } else
      inner
        .set('#ffffff', 1.4, 0, 1)
        .sign(P.jp, len / 2, 3.2, 0.3, 17)
        .sign(P.rule, len / 2 - 26, 2.4, 0.3, 7)
        .sign(P.rule, len / 2 + 26, 2.4, 0.3, 7);
    inner.pop();
  };
  // each wall runs from its left end to its right, seen from inside
  wall(-WX, WZ, -WX, -WZ, true);
  wall(WX, -WZ, WX, WZ, true);
  wall(-WX, -WZ, WX, -WZ);
  wall(WX, WZ, -WX, WZ);
  inner.at(HERE).set('#1b1828').quad([-WX, TOP, -WZ], [WX, TOP, -WZ], [WX, TOP, WZ], [-WX, TOP, WZ]);
  for (let z = -WZ + 8, i = 0; z < WZ; z += 18, i++) {
    inner
      .set('#4a455e', 0, 0.2)
      .box(0, EAVE, z, WX * 2, 0.3, 0.3, '')
      .box(0, TOP - 0.35, z, WX * 2, 0.3, 0.3, 'd');
    for (let x = -WX, k = 0; x < WX - 1; x += 6, k++)
      inner.bar([x, EAVE + 0.2, z], [x + 6, TOP - 0.2, z], 0.14).bar([x + 6, EAVE + 0.2, z], [x + 6, TOP - 0.2, z], 0.12);
    // old tubes between the trusses
    if (i % 2)
      for (const x of [-R, 0, R])
        inner
          .set('#3c3a44')
          .box(x, EAVE - 0.15, z, 0.4, 0.14, 3.4, 't')
          .set('#dfe8ff', 1.6)
          .box(x, EAVE - 0.22, z, 0.14, 0.07, 3.2, 't');
  }

  // ------------------------------------------------ arches of light over the straights, with spots on them
  for (const st of STARTS)
    for (let k = 0; k < 8; k++) {
      const s = wrap(st + 22 + k * 45),
        hue = HUES[k % 4],
        ch = 10 + (k % 4),
        m = cells.at(s).at(path.frame(s, 0, 0)),
        W = WIDE + 1.1,
        H = 7.4;
      m.set('#3a364a', 0, 0.3)
        .box(-W, 0, 0, 0.42, H, 0.42, 'd')
        .box(W, 0, 0, 0.42, H, 0.42, 'd')
        .box(0, H, 0, W * 2 + 0.42, 0.42, 0.42, '');
      m.set(hue, 2.6, 0, ch);
      for (const e of [-1, 1]) {
        m.box(e * (W - 0.24), 0.9, 0.05, 0.07, H - 1, 0.09, '')
          .bar([e * (W - 0.24), H - 0.1, 0.05], [e * (W - 2.1), H - 0.1, 0.05], 0.09)
          .bar([e * (W - 0.24), H - 1.9, 0.05], [e * (W - 2.1), H - 0.1, 0.05], 0.09);
      }
      m.bar([-W + 2.1, H - 0.1, 0.05], [W - 2.1, H - 0.1, 0.05], 0.09);
      const c = lin(hue),
        gl = air.at(s).at(path.frame(s, 0, 0));
      for (const x of [-4.2, 4.2]) {
        m.set('#15131d').cyl(x, H - 0.55, 0, 0.3, 0.22, 0.5, 8);
        m.set(hue, 5, 0, ch).cyl(x, H - 0.6, 0, 0.24, 0.24, 0.05, 8);
        gl.set(c, 0.13, 1, ch).cyl(x, 0.05, 0, 3.1, 0.2, H - 0.6, 14, false);
      }
      lamp(s, -4.2, H - 0.8, hue, 25, 2.1, k % 4);
      lamp(s, 4.2, H - 0.8, hue, 25, 1.6, k % 4);
      lamp(s + 22, k % 2 ? 3 : -3, 9.8, WARM, 28, 1.9, -1);
    }
  /** ch: its channel of light, -1 for one that stays as it is */
  function lamp(s, lat, y, color, reach, power, ch, down = 0.8) {
    light(lights, path, wrap(s), lat, y, { color, reach, power, down });
    const l = lights[lights.length - 1];
    l.ch = ch;
    l.own = [...l.c];
  }
  // the bends: a fan of tubes outside them, arrows, and lamps close together
  const chev = atlas.draw(64, 40, c => {
    c.fillStyle = '#17131f';
    c.fillRect(0, 0, 64, 40);
    c.fillStyle = PINK;
    for (const x of [8, 34]) for (let y = 0; y < 40; y++) c.fillRect(x + Math.round((20 - abs(y - 19.5)) * 0.8), y, 9, 1);
  });
  for (const st of STARTS)
    for (let u = 6, k = 0; u < 126; u += 9.5, k++) {
      const s = wrap(st - 126 + u),
        ch = k % 4,
        m = cells.at(s).at(path.faceRoad(s, -WIDE - 1.5, 0));
      m.set('#3a364a', 0, 0.3).box(-1.9, 0, -0.1, 0.12, 3.2, 0.12, 'd').box(1.9, 0, -0.1, 0.12, 3.2, 0.12, 'd');
      m.set('#ffffff', 1.25, 0, 1).sign(chev, 0, 1.15, 0, 3.1);
      m.set(HUES[ch], 2.4, 0, 10 + ch).box(0, 3.25, 0, 3.9, 0.09, 0.09, '');
      if (k % 2) lamp(s, -5, 8.2, k % 4 === 1 ? WARM : HUES[(k >> 1) % 4], 26, 2.3, k % 4 === 1 ? -1 : (k >> 1) % 4);
      else lamp(s, 5, 8.2, HUES[(k >> 1) % 4], 24, 1.5, (k >> 1) % 4);
    }

  // ------------------------------------------------ the stage in the middle
  inner.at(HERE);
  const stack = (x, z, turn) => {
    inner.move(x, 0, z, turn);
    for (const y of [0, 1.5, 3, 4.5]) {
      inner.set('#17151d', 0, 0.2).box(0, y, 0, 2.6, 1.46, 1.5, 'd');
      for (const q of [-0.62, 0.62]) {
        inner
          .set('#2b2834', 0, 0.35)
          .move(q, y + 0.73, 0.76, 0, PI / 2)
          .cyl(0, 0, 0, 0.52, 0.46, 0.04, 14)
          .set('#0b0a10')
          .cyl(0, 0.04, 0, 0.2, 0.12, 0.05, 10)
          .pop();
      }
      inner.set(ACID, 1.4, 0, 10).box(0, y + 1.42, 0.76, 2.5, 0.04, 0.03, '');
    }
    inner.pop();
  };
  inner.set('#211d2e', 0, 0.25).box(0, 0, 0, 13, 1.5, 9);
  inner.set(ACID, 2.4, 0, 11).box(0, 1.42, 4.52, 13, 0.08, 0.05, '').box(0, 1.42, -4.52, 13, 0.08, 0.05, '');
  inner.set(ACID, 2.4, 0, 11).box(6.52, 1.42, 0, 0.05, 0.08, 9, '').box(-6.52, 1.42, 0, 0.05, 0.08, 9, '');
  // two walls of light back to back, seen from both straights
  for (const e of [-1, 1]) {
    inner.move(e * 0.45, 0, 0, (e * PI) / 2);
    inner.set('#15121c').box(0, 1.5, -0.25, 9, 6.9, 0.4);
    inner.set('#ffffff', 1.6, 0, 1);
    for (const x of [-2.9, 0, 2.9]) inner.sign(P.wall, x, 1.9, 0, 2.85, 5.9);
    // the turntables and who stands at them
    inner.set('#2c2838', 0, 0.3).box(0, 1.5, 3.2, 3.6, 1.05, 0.9, 'd');
    inner.set(PINK, 2.2, 0, 12).box(0, 2.3, 3.67, 3.4, 0.07, 0.03, '');
    for (const x of [-1.05, 1.05]) inner.set('#08070c', 0, 0.6).cyl(x, 2.55, 3.2, 0.34, 0.34, 0.05, 14);
    inner.pop();
  }
  for (const [x, z] of [
    [-4.6, 6.4],
    [4.6, 6.4],
  ])
    (stack(x, z, 0), stack(x, -z, PI));
  for (const z of [-3.6, 3.6]) (stack(9, z, PI / 2), stack(-9, z, -PI / 2));
  // bars, containers and pillars down the middle
  for (const e of [-1, 1]) {
    inner.move(0, 0, e * 62, e > 0 ? 0 : PI);
    inner.set('#3a2436', 0.02, 0.2).box(0, 0, 0, 15, 1.1, 1, 'd').box(0, 0, -2.6, 15, 2.7, 0.5, 'd');
    inner.set(PINK, 2.6, 0, 13).box(0, 1.08, 0.52, 15, 0.07, 0.04, '').box(0, 2.72, -2.34, 15, 0.07, 0.04, '');
    for (let x = -7; x < 7.2; x += 0.42)
      inner
        .set(['#58c0a0', '#e0a040', '#c05070', '#78a0e0'][(r() * 4) | 0], 0.6)
        .box(x, 1.3 + ((x * 50) & 1 ? 0.55 : 0), -2.3, 0.13, 0.34, 0.13);
    inner.set('#ffffff', 1.7, 0, 1).sign(P.bar, 0, 2.95, -2.3, 3.6);
    inner.pop();
    for (let i = 0; i < 5; i++) {
      const x = [-17, -3, 11, -11, 5][i],
        y = i > 2 ? 2.62 : 0,
        t = [0.06, -0.04, 0.1, 0.02, -0.07][i];
      inner.move(x, y, e * (112 + (i % 2) * 1.2), t);
      inner.set(['#1c3c50', '#5a2028', '#2b4426', '#664a18'][i % 4], 0, 0.15).box(0, 0, 0, 12.1, 2.6, 2.5);
      inner.set('#ffffff', 0.18, 0, 1).sign(P.crate[i % 4], 0, 0.06, 1.27, 11.9, 2.46);
      inner
        .move(0, 0, 0, PI)
        .sign(P.crate[i % 4], 0, 0.06, 1.27, 11.9, 2.46)
        .pop();
      inner.pop();
    }
    for (let z = 18; z < END; z += 36)
      for (const x of [-1, 1]) {
        const X = x * (R - WIDE - 2.4);
        inner.set('#4a4560', 0, 0.2).box(X, 0, e * z, 0.55, EAVE, 0.55, 'd t');
        inner.set('#d8a020', 0.06).box(X, 0.9, e * z, 0.58, 0.7, 0.58, 'd');
        inner
          .set(HUES[((z / 36) | 0) % 4], 2.2, 0, 10 + (((z / 36) | 0) % 4))
          .box(X, 3, e * z, 0.6, 0.09, 0.6, '')
          .box(X, 5.4, e * z, 0.6, 0.09, 0.6, '');
      }
  }
  // what lights the stage and the crowd
  for (const [x, z, y, c, p, ch] of [
    [0, 13, 8, PINK, 2.6, 0],
    [0, -13, 8, ICE, 2.6, 2],
    [15, 0, 7, VIOLET, 2.4, 3],
    [-15, 0, 7, ACID, 2, 1],
    [0, 62, 6, PINK, 2, 3],
    [0, -62, 6, PINK, 2, 3],
    [0, 110, 8, WARM, 2, -1],
    [0, -110, 8, WARM, 2, -1],
  ]) {
    const col = lin(c).map(v => v * p * 2.2);
    lights.push({ s: 0, x: AT.x + x, y, z: AT.z + z, r: 30, c: [...col], own: col, ch, down: 0.3 });
  }

  for (const m of cells.map.values()) if (!m.empty) group.add(m.mesh(mat));
  group.add(inner.mesh(mat));
  air.addTo(group, glow, 10);

  // ------------------------------------------------ the people
  const CHEER = { value: 0.3 },
    A = { P: [], B: [], I: [] },
    who = (x, z) => stood(A.P, A.B, A.I, V3(AT.x + x, 0, AT.z + z), r);
  // round the stage, thinner farther out
  for (let i = 0, n = 0; i < 4000 && n < 520; i++) {
    const a = r() * 2 * PI,
      d = 9 + 24 * r() ** 1.5,
      x = cos(a) * d,
      z = sin(a) * d * 1.5;
    if (onRoad(x, z, 1.6) || (abs(x) < 11 && abs(z) < 9)) continue;
    who(x, z);
    n++;
  }
  // at the blocks, inside and out
  for (const e of [-1, 1])
    for (let z = -END + 8; z < END - 8; z += 0.7 + r() * 1.5) {
      if (sin(z * 0.11 + e) > -0.25) who(e * (R - WIDE - 1.1 - r() * 1.3), z);
      if (sin(z * 0.07 + e * 2) > 0) who(e * (R + WIDE + 1.2 + r() * 2.6), z);
    }
  // and at the bars
  for (const e of [-1, 1]) for (let x = -7; x < 7; x += 0.9 + r()) who(x, e * (63.4 + r() * 1.6));
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(A.P, 3));
  G.setAttribute('who', new THREE.Float32BufferAttribute(A.B, 4));
  G.setIndex(A.I);
  G.computeBoundingSphere();
  group.add(new THREE.Mesh(G, figures(CHEER, 0.05)));

  // ------------------------------------------------ the mirror ball and the lasers, which turn
  const bm = new Mesher();
  for (let i = 0; i < 9; i++)
    for (let k = 0; k < 18; k++) {
      const a = (i / 9) * PI,
        b = ((i + 0.9) / 9) * PI,
        c = (k / 18) * 2 * PI,
        d = ((k + 0.9) / 18) * 2 * PI,
        q = (t, f) => [sin(t) * cos(f) * 1.5, cos(t) * 1.5, sin(t) * sin(f) * 1.5];
      bm.set('#cfd4ee', 0.25 + ((i * 7 + k * 5) % 9 === 0 ? 2 : 0), 0.9).quad(q(b, d), q(b, c), q(a, c), q(a, d));
    }
  bm.set('#22202c').bar([0, 1.5, 0], [0, TOP - 10.2, 0], 0.08);
  const ball = bm.mesh(mat);
  ball.position.set(AT.x, 10.2, AT.z);
  group.add(ball);
  const fans = [0, 1].map(j => {
    const m = new Mesher();
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.13 + j * PI,
        c = lin(HUES[(i + j * 2) % 4]),
        L = 130,
        up = 0.6 + (i % 3) * 0.5,
        x = sin(a),
        z = cos(a),
        w = 0.045;
      m.set(c, 0.85, 0, 10 + (i % 4));
      // full in the middle of its length: uv.y 1 is the bright end
      m.quad([x * L - z * w, up, z * L + x * w], [x * L + z * w, up, z * L - x * w], [z * w, 0, -x * w], [-z * w, 0, x * w]);
      m.quad([x * L, up - w, z * L], [x * L, up + w, z * L], [0, w, 0], [0, -w, 0]);
    }
    const o = m.mesh(glow);
    o.position.set(AT.x, 8.6, AT.z);
    o.renderOrder = 11;
    o.frustumCulled = false;
    group.add(o);
    return o;
  });

  // ------------------------------------------------ the ramps, out only for the jump
  const rp = new Mesher();
  ramps(true);
  for (const at of RAMP.at) {
    const N = 34,
      W = WIDE - 0.1;
    rp.at(level);
    for (let i = 0; i < N; i++) {
      const s = at + i,
        p = (q, l, y = path.y(q)) => {
          const o = path.pos(q, l, 0);
          return [o.x, y + 0.015, o.z];
        };
      for (let k = 0; k < 4; k++) {
        const a = -W + (k * W) / 2,
          b = a + W / 2,
          up = i > 2 && i < 15,
          mark = up && (i + k + (k > 1 ? 1 : 0)) % 4 === 0;
        rp.set(mark ? ACID : (i + k) % 2 ? '#4a3a2c' : '#57452f', mark ? 0.5 : 0, 0.1).quad(p(s, a), p(s, b), p(s + 1, b), p(s + 1, a));
      }
      rp.set('#2a2432').quad(p(s + 1, -W, 0), p(s, -W, 0), p(s, -W), p(s + 1, -W));
      rp.quad(p(s, W, 0), p(s + 1, W, 0), p(s + 1, W), p(s, W));
      for (const e of [-1, 1])
        rp.set(ICE, 2.4, 0, 12).bar(p(s, e * (W - 0.1), path.y(s) + 0.06), p(s + 1, e * (W - 0.1), path.y(s + 1) + 0.06), 0.1);
    }
  }
  ramps(false);
  const ramp = rp.mesh(mat);
  ramp.visible = false;
  group.add(ramp);

  const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'),
    near = [],
    K = [1, 1, 1, 1];
  let clock = 0,
    cheer = 0;
  return {
    mid: new THREE.Group(),
    def: DEF,
    path,
    group,
    rm,
    rms: [rm],
    lights,
    mat,
    ramp,
    /** They saw that: 0 to 1 */
    cheer(k) {
      cheer = Math.max(cheer, k);
    },
    live: {
      update(dt, t, { beat = 0 }) {
        clock += dt;
        const quiet = still?.matches;
        for (let i = 0; i < 4; i++) {
          // a slow wave through the four channels, and a breath of the beat on top
          const wave = 0.5 + 0.5 * sin(clock * 1.1 - i * 1.57),
            want = quiet ? 0.9 : 0.62 + 0.3 * wave + 0.22 * beat;
          K[i] += (want - K[i]) * min(1, dt * 9);
          mat.uniforms.uGlow.value[i] = glow.uniforms.uGlow.value[i] = K[i];
        }
        for (const l of lights) if (l.ch >= 0) for (let i = 0; i < 3; i++) l.c[i] = l.own[i] * K[l.ch];
        if (!quiet) {
          ball.rotation.y = clock * 0.35;
          fans.forEach((o, i) => (o.rotation.y = (i ? -1 : 1) * clock * 0.11 + 0.35 * sin(clock * 0.23 + i * 2)));
        }
        cheer = Math.max(0, cheer - dt * 0.45);
        CHEER.value += (clamp(0.25 + 0.15 * beat + cheer, 0, 1) - CHEER.value) * min(1, dt * 5);
      },
    },
    near(x, z, rad) {
      near.length = 0;
      for (const l of lights) if ((l.x - x) ** 2 + (l.z - z) ** 2 < rad * rad) near.push(l);
      return near;
    },
    mirror: s => (path.hs && RAMP.at.some(a => wrap(s - a + 25) < 70) ? 0.6 : 1),
    sky: DEF.sky.map(lin),
    amb: DEF.amb.map(lin),
  };
}
