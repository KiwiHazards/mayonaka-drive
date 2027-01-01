// Fukubiki Hall, the room itself: a back street arcade with a wet mirror floor, neon, lanterns and the prizes nobody has won yet.
// Room space: x right, y up, the wheel at x = 0, the drum to its left, the capsules to its right, the figures' case past them.
import { THREE, U, GLSL, Mesher, Atlas, rng, nightMaterial, glowMaterial } from '../kit.js';

export const AT = { wheel: [0, -2.6], drum: [-6.2, -2.1], capsule: [6.2, -2.4], shelf: [11.9, -3.6] };
const LEFT = -10.6,
  RIGHT = 16,
  BACK = -4.2,
  FRONT = 22,
  HIGH = 6.2;

export function buildRoom(kit) {
  const atlas = new Atlas(1024),
    m = new Mesher(),
    g = new Mesher(),
    r = rng(41);
  const text = (s, size, color, pad = 4, bg = null) =>
    atlas.draw(Atlas.measure(s, size) + pad * 2, size + pad * 2, (c, w, h) => {
      if (bg) {
        c.fillStyle = bg;
        c.fillRect(0, 0, w, h);
      }
      Atlas.text(c, s, pad, pad, color, size);
    });
  const lit = (k = 1.6) => m.set('#ffffff', k, 0, 1),
    neon = (c, k = 4.5) => m.set(c, k, 0.4, 3, r()),
    tube = (c, a, b, k = 4.5) => neon(c, k).bar(a, b, 0.045, 6),
    halo = (x, y, z, w, h, color, k) =>
      g
        .set(color, k, 0, 1)
        .quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]);

  // ---------- shell ----------
  const wall = (x0, x1, z) => {
    m.set('#1e1230', 0.012, 0.12).quad([x0, 0, z], [x1, 0, z], [x1, HIGH, z], [x0, HIGH, z]);
  };
  wall(LEFT, RIGHT, BACK);
  m.set('#1a1028', 0.01, 0.1).quad([LEFT, 0, FRONT], [LEFT, 0, BACK], [LEFT, HIGH, BACK], [LEFT, HIGH, FRONT]);
  m.quad([RIGHT, 0, BACK], [RIGHT, 0, FRONT], [RIGHT, HIGH, FRONT], [RIGHT, HIGH, BACK]);
  m.set('#0e0a16', 0.008, 0.05).quad([LEFT, HIGH, BACK], [LEFT, HIGH, FRONT], [RIGHT, HIGH, FRONT], [RIGHT, HIGH, BACK]);
  for (let x = LEFT + 1; x < RIGHT; x += 2.6) m.set('#3a1e16', 0.012, 0.25).box(x, HIGH - 0.3, 3, 0.2, 0.3, 14.4, '');
  m.box((LEFT + RIGHT) / 2, HIGH - 0.46, BACK + 0.2, RIGHT - LEFT, 0.46, 0.4, '');
  // a wainscot of slats, a brass rail over it
  for (let x = LEFT + 0.1; x < RIGHT; x += 0.22) {
    const k = r();
    m.set(k < 0.33 ? '#5a2c1a' : k < 0.66 ? '#4c2418' : '#66341e', 0.025, 0.35).box(x, 0.12, BACK + 0.05, 0.17, 1.05, 0.06, 'd');
  }
  m.set('#c9932e', 0.16, 0.85).box((LEFT + RIGHT) / 2, 1.17, BACK + 0.08, RIGHT - LEFT, 0.07, 0.12, '');
  m.set('#0c0810', 0.01, 0.4).box((LEFT + RIGHT) / 2, 0, BACK + 0.1, RIGHT - LEFT, 0.12, 0.16, '');

  // ---------- behind the wheel: a sunburst, and the hall's ways up in light ----------
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * 6.2832;
    m.move(0, 2.3, BACK + 0.06, 0, 0, a);
    m.set(i % 2 ? '#7a1440' : '#a8641a', i % 2 ? 0.22 : 0.18, 0.4);
    m.tri([-0.06, 2.0, 0], [0.06, 2.0, 0], [0.36, 3.75, 0]);
    m.tri([-0.06, 2.0, 0], [0.36, 3.75, 0], [-0.36, 3.75, 0]);
    m.pop();
  }
  for (const [x, s, c, edge] of [
    [-3.05, '真夜中', '#ff5aa6', '#ff2a86'],
    [3.05, 'ルーレット', '#6ae0ff', '#22c4ff'],
  ]) {
    const h = [...s].length * 0.52 + 0.3,
      y = 4.9 - h;
    m.set('#0c0814', 0.01, 0.5).box(x, y, BACK + 0.16, 0.74, h, 0.14, '');
    [...s].forEach((ch, i) => {
      lit(2.2);
      m.sign(text(ch, 72, c), x, 4.9 - 0.2 - (i + 1) * 0.5, BACK + 0.24, 0.5, 0.5);
    });
    for (const dx of [-0.37, 0.37]) tube(edge, [x + dx, y, BACK + 0.26], [x + dx, y + h, BACK + 0.26], 3);
    for (const yy of [y, y + h]) tube(edge, [x - 0.37, yy, BACK + 0.26], [x + 0.37, yy, BACK + 0.26], 3);
    halo(x, y + h / 2, BACK + 0.3, 2.2, h + 1.4, edge, 0.09);
  }
  // the hall's name over it all
  m.set('#12081c', 0.01, 0.6).box(0, 4.95, BACK + 0.2, 4.9, 0.9, 0.2, '');
  lit(2.4);
  m.sign(text('福引会館', 88, '#fff0c4'), 0, 5.04, BACK + 0.31, 3.4, 0.72);
  tube('#ffb43a', [-2.45, 4.95, BACK + 0.32], [2.45, 4.95, BACK + 0.32], 3.5);
  tube('#ffb43a', [-2.45, 5.85, BACK + 0.32], [2.45, 5.85, BACK + 0.32], 3.5);
  halo(0, 5.4, BACK + 0.36, 7.4, 2.6, '#ffaa3a', 0.09);

  // ---------- posters ----------
  const poster = (x, y, w, h, bg, head, big, foot, ink = '#fff3d6') => {
    const rect = atlas.draw(150, 200, c => {
      c.fillStyle = bg;
      c.fillRect(0, 0, 150, 200);
      c.strokeStyle = ink;
      c.lineWidth = 3;
      c.strokeRect(6, 6, 138, 188);
      const mid = (s, size, yy) => Atlas.text(c, s, Math.round((150 - Atlas.measure(s, size)) / 2), yy, ink, size);
      mid(head, 24, 14);
      c.save();
      c.translate(75, 104);
      for (let i = 0; i < 14; i++) {
        c.rotate(6.2832 / 14);
        c.fillStyle = 'rgba(255,255,255,.16)';
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(-9, -62);
        c.lineTo(9, -62);
        c.fill();
      }
      c.restore();
      mid(big, big.length > 2 ? 40 : 56, big.length > 2 ? 82 : 74);
      mid(foot, 20, 160);
    });
    m.set('#c9932e', 0.1, 0.7).box(x, y - 0.04, BACK + 0.07, w + 0.08, h + 0.08, 0.05, '');
    m.set('#ffffff', 0.42, 0.2, 1);
    m.sign(rect, x, y, BACK + 0.11, w, h);
  };
  for (const [x, y, w, bg, head, big, foot] of [
    [-9.6, 1.6, 0.9, '#7a1220', '一等', '旅行', '熱海二泊三日'],
    [-8.5, 2.2, 0.75, '#14406a', '二等', '米俵', '一俵'],
    [-4.35, 2.55, 0.8, '#6a1a5a', '大当たり', '福', '毎晩抽選'],
    [4.35, 2.55, 0.8, '#0e5a50', '景品', 'ガチャ', '全二十四種'],
    [8.6, 2.3, 0.75, '#7a4406', '三等', '商品券', '商店街'],
    [9.4, 1.5, 0.7, '#3a1a70', '深夜', '抽選会', '会館二階'],
    [14.9, 2.0, 0.9, '#7a1220', '大売出し', '祭', '年中無休'],
  ])
    poster(x, y, w, w * 1.33, bg, head, big, foot);

  // ---------- pillars with a tube up each ----------
  for (const [x, c] of [
    [-9, '#ff3a90'],
    [-3.85, '#36c8ff'],
    [3.85, '#ff3a90'],
    [8, '#36c8ff'],
    [15, '#ff3a90'],
  ]) {
    m.set('#2a1420', 0.015, 0.45).box(x, 0, BACK + 0.25, 0.34, HIGH, 0.34, '');
    m.set('#c9932e', 0.12, 0.8);
    for (const y of [0.1, 1.2, 4.5]) m.box(x, y, BACK + 0.25, 0.42, 0.08, 0.42, '');
    tube(c, [x, 1.35, BACK + 0.46], [x, 4.4, BACK + 0.46]);
    halo(x, 2.9, BACK + 0.5, 1.1, 4.2, c, 0.08);
  }

  // ---------- strings of little lanterns and pennants ----------
  const string = (y, z, sag, n) => {
    const p = i => [LEFT + (i / n) * (RIGHT - LEFT), y - Math.abs(Math.sin((i / n) * Math.PI * 5)) * sag, z];
    for (let i = 0; i < n; i++) {
      m.set('#100c16', 0.01).bar(p(i), p(i + 1), 0.008, 3);
      const [x, yy] = p(i + 0.5);
      if (i % 2) {
        const c = ['#ff3a2a', '#ffb02a', '#fff0c8'][i % 3];
        m.set(c, 2.2, 0.2)
          .cyl(x, yy - 0.3, z, 0.07, 0.1, 0.1, 10)
          .cyl(x, yy - 0.2, z, 0.1, 0.06, 0.11, 10);
        m.set('#1a1018', 0.01)
          .cyl(x, yy - 0.34, z, 0.05, 0.05, 0.04, 8)
          .cyl(x, yy - 0.09, z, 0.04, 0.04, 0.04, 8);
        halo(x, yy - 0.2, z + 0.12, 0.55, 0.55, c, 0.28);
      } else {
        m.set(['#ff4a8a', '#3ac8ff', '#ffd23a', '#36d884'][(i / 2) % 4], 0.35, 0.2);
        m.tri([x - 0.14, yy - 0.04, z], [x, yy - 0.4, z], [x + 0.14, yy - 0.04, z]);
        m.tri([x + 0.14, yy - 0.04, z], [x, yy - 0.4, z], [x - 0.14, yy - 0.04, z]);
      }
    }
  };
  string(5.6, BACK + 0.9, 0.45, 66);
  string(5.95, -0.6, 0.35, 66);

  // ---------- the prizes: sake barrels, rice, parcels, a television ----------
  const barrel = (x, y, z, mark) => {
    m.set('#e8dcc0', 0.09, 0.25).cyl(x, y, z, 0.36, 0.36, 0.62, 20);
    m.set('#8a5a2a', 0.05, 0.3);
    for (const yy of [0.04, 0.54]) m.cyl(x, y + yy, z, 0.372, 0.372, 0.05, 20, false);
    lit(0.55);
    m.sign(text(mark, 44, '#b0101c', 6, '#f2e8d0'), x, y + 0.14, z + 0.375, 0.34, 0.36);
  };
  for (const [x, y, z, k] of [
    [-3.95, 0, -3.35, '福'],
    [-3.2, 0, -3.55, '寿'],
    [-3.6, 0.63, -3.45, '祝'],
    [-9.6, 0, -2.9, '宝'],
  ])
    barrel(x, y, z, k);
  const bale = (x, y, z) => {
    m.set('#c9a24e', 0.035, 0.1).bar([x - 0.38, y + 0.22, z], [x + 0.38, y + 0.22, z], 0.44, 12);
    m.set('#6a4a1a', 0.02, 0.1);
    for (const dx of [-0.22, 0, 0.22]) m.bar([x + dx - 0.02, y + 0.22, z], [x + dx + 0.02, y + 0.22, z], 0.455, 12);
  };
  for (const [x, y] of [
    [-8.75, 0],
    [-7.9, 0],
    [-8.32, 0.4],
  ])
    bale(x, y, -3.3);
  const parcel = (x, y, z, w, h, d, c, ribbon) => {
    m.set(c, 0.07, 0.4).box(x, y, z, w, h, d);
    m.set(ribbon, 0.2, 0.7)
      .box(x, y - 0.001, z, 0.07, h + 0.006, d + 0.006)
      .box(x, y - 0.001, z, w + 0.006, h + 0.004, 0.07);
    m.cyl(x - 0.06, y + h, z, 0.05, 0.02, 0.06, 8).cyl(x + 0.06, y + h, z, 0.05, 0.02, 0.06, 8);
  };
  parcel(3.4, 0, -3.4, 0.8, 0.55, 0.6, '#b0182a', '#ffd060');
  parcel(3.4, 0.55, -3.4, 0.55, 0.42, 0.45, '#1c58b0', '#f4ecd8');
  parcel(4.15, 0, -3.5, 0.55, 0.8, 0.5, '#168a6a', '#ffd060');
  parcel(3.9, 0, -2.7, 0.4, 0.3, 0.4, '#8a2aa0', '#f4ecd8');
  parcel(-9.9, 0, -1.4, 0.7, 0.6, 0.6, '#1c58b0', '#ffd060');
  parcel(8.9, 0, -3.4, 0.8, 0.6, 0.6, '#b0182a', '#f4ecd8');
  parcel(8.95, 0.6, -3.4, 0.5, 0.4, 0.45, '#c8901a', '#b0182a');
  // a drinks machine, glowing
  m.set('#16388a', 0.06, 0.6).box(-4.9, 0, -3.65, 0.9, 1.95, 0.7);
  m.set('#dff4ff', 0.7).box(-4.9, 0.95, -3.29, 0.78, 0.85, 0.02, '');
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 6; i++)
      m.set(['#e8202a', '#f2b81a', '#1a9a4a', '#2458d8', '#f4f0e8', '#e86a1a'][(i + row * 2) % 6], 0.55, 0.5).cyl(
        -5.18 + i * 0.112,
        1.0 + row * 0.28,
        -3.27,
        0.038,
        0.038,
        0.17,
        8,
      );
  m.set('#0a0a12', 0.01, 0.6).box(-4.9, 0.25, -3.29, 0.6, 0.2, 0.02, '');
  halo(-4.9, 1.4, -3.2, 2.0, 2.0, '#8ac8ff', 0.08);
  // a red glow behind each machine
  for (const [x, z] of [AT.wheel, AT.drum, AT.capsule]) halo(x, 0.5, z - 0.5, 5.6, 1.4, '#ff5a70', 0.06);

  // ---------- light standing in the air ----------
  const cone = (x, z, r0, r1, y0, y1, color, k) => {
    g.set(color, k, 2.4);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.2832,
        b = ((i + 1) / 24) * 6.2832,
        p = (q, rr, y) => [x + Math.cos(q) * rr, y, z + Math.sin(q) * rr];
      g.quad(p(a, r0, y0), p(b, r0, y0), p(b, r1, y1), p(a, r1, y1));
    }
  };
  cone(0, -2.2, 2.6, 0.3, 0.05, 5.9, '#ffd8a8', 0.009);
  cone(AT.drum[0], AT.drum[1], 2.0, 0.25, 0.05, 5.9, '#ffb880', 0.012);
  cone(AT.capsule[0], AT.capsule[1], 2.2, 0.25, 0.05, 5.9, '#c8c0ff', 0.012);
  cone(AT.shelf[0], AT.shelf[1] + 0.8, 1.8, 0.25, 0.05, 5.9, '#ffe0b8', 0.016);

  const mat = kit.keep(nightMaterial({ map: atlas.tex })),
    glow = kit.keep(glowMaterial());
  mat.uniforms.uNoHead.value = 1;
  kit.keep(atlas.tex);
  const group = new THREE.Group(),
    solid = m.mesh(mat),
    air = g.mesh(glow);
  kit.keep(solid.geometry);
  kit.keep(air.geometry);
  air.renderOrder = 10;
  group.add(solid, air);
  const floor = kit.keep(floorMaterial()),
    geo = kit.keep(new THREE.PlaneGeometry(RIGHT - LEFT, FRONT - BACK).rotateX(-Math.PI / 2));
  geo.translate((LEFT + RIGHT) / 2, 0, (FRONT + BACK) / 2);
  const P = geo.attributes.position,
    uv = geo.attributes.uv;
  for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i), P.getZ(i));
  group.add(new THREE.Mesh(geo, floor));
  return { group, floor };
}

/** Lacquered black tiles, wet, with a brass ring let in under each machine. uv is the place in the room */
function floorMaterial() {
  const ring = ([x, z], r) => `band(length(q-vec2(${x.toFixed(2)},${z.toFixed(2)})),${r.toFixed(2)},.035)`;
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uRefl: { value: null }, uRefOn: { value: 1 }, uReflMat: { value: new THREE.Matrix4() } },
    vertexShader:
      'varying vec3 vP; varying vec2 vU; void main(){ vU=uv; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: `precision highp float; varying vec3 vP; varying vec2 vU; uniform sampler2D uRefl; uniform float uRefOn; uniform mat4 uReflMat; ${GLSL}
    float band(float x,float c,float w){ float f=fwidth(x)*.75; return 1.-smoothstep(w-f,w+f,abs(x-c)); }
    void main(){ if(uMirror>.5) discard; vec2 q=vU; vec3 I=vP-cameraPosition; float dist=length(I); vec3 V=-I/dist; vec3 N=vec3(0.,1.,0.);
      float n1=vnoise(q*.8), n2=vnoise(q*4.+3.), n3=vnoise(q*23.);
      vec2 t=q*1.25; float check=mod(floor(t.x)+floor(t.y),2.);
      vec3 alb=mix(vec3(.022,.014,.032),vec3(.075,.026,.05),check)*(.8+.3*n2+.2*n3);
      float grout=max(band(fract(t.x),0.,.012)+band(fract(t.x),1.,.012),band(fract(t.y),0.,.012)+band(fract(t.y),1.,.012));
      alb*=1.-.7*min(grout,1.);
      float brass=${ring(AT.wheel, 2.75)}+${ring(AT.wheel, 2.95)}+${ring(AT.drum, 2.05)}+${ring(AT.capsule, 2.2)};
      alb=mix(alb,vec3(.6,.4,.1),min(brass,1.)*(1.-.5*smoothstep(1.,3.,q.y)));
      float wet=smoothstep(.34,.72,n1*.75+n2*.25);
      alb*=.4+.6*smoothstep(0.,1.4,q.y-(${BACK.toFixed(1)}));
      vec3 spec,l=mix(uAmb[1],uAmb[0],.9)+lampLight(vP,N,V,.7,spec); l=l/(1.+.22*max(l.r,max(l.g,l.b))); vec3 col=alb*l+min(spec,vec3(1.6))*.03;
      col+=vec3(.6,.4,.1)*min(brass,1.)*.12;
      vec2 rn=vec2(vnoise(q*3.1)-.5,vnoise(q.yx*2.7+9.)-.5)*.014*(1.-wet);
      vec4 rp=uReflMat*vec4(vP,1.); vec2 ru=rp.xy/rp.w+rn*min(1.,6./dist); float dn=h21(gl_FragCoord.xy+fract(uTime)*17.); vec3 rc=vec3(0.); float tw=0.;
      float rough=mix(.6,.08,wet);
      for(int i=0;i<9;i++){ float k=(float(i)+dn)/9.*2.-1.; float w=1.-abs(k)*.75; vec2 o=vec2((h21(vec2(float(i),dn))-.5)*.016,k*.07)*rough; rc+=min(texture2D(uRefl,clamp(ru+o,.001,.999)).rgb,vec3(6.))*w; tw+=w; }
      rc/=tw; if(uRefOn<.5) rc=vec3(.05,.03,.06);
      float fres=.14+.6*pow(1.-clamp(V.y,0.,1.),3.);
      col+=rc*fres*mix(.6,1.15,wet)*(1.-.6*min(grout,1.))*exp(-max(q.y-3.,0.)*.09);
      col*=1.-.65*smoothstep(3.,11.,q.y);
      gl_FragColor=vec4(col,1.); }`,
  });
}
