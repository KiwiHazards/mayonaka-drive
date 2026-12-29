// Door mirrors: a shaped shell, a dark rim, an arm to the door and real glass, in seven styles.
// The glass shows the live reflections round the car. From the driver's seat it shows the road behind instead: the picture the
// rear-view mirror already draws each frame, looked up by the direction the light comes from, so no view is drawn twice.
import { THREE, U, Mesher } from './kit.js';
import { patch, both, span, norm } from './cars.js';

const PI = Math.PI,
  DARK = ['#0b0a0f', 0, 0.45, 0],
  RIM = [[0.02, 0.018, 0.024], 0, 0.7, 0],
  CHROME = [[0.6, 0.62, 0.68], 0, 0.95, 14],
  // for rivals, whose glass is part of the body
  FAR_GLASS = [[0.09, 0.105, 0.14], 0, 1, 14];
/**
 * w h d: size of the shell. n: how square it is (2 an ellipse, 5 nearly a box). nose: how far the front leans [towards the car, up].
 * lift, out: moved from where the car asks for it. toe: turned towards the driver. foot: black below this height, -1 to 1.
 * arms: how many, thick: their size. rim: chrome or dark.
 */
const STYLE = {
  momo: { w: 0.15, h: 0.112, d: 0.08, n: 2.7, nose: [0.012, -0.004], toe: 0.1, arms: 1, thick: [0.017, 0.026], rim: 'chrome' },
  tsubame: { w: 0.19, h: 0.1, d: 0.115, n: 4.6, nose: [0.03, -0.022], toe: 0.12, arms: 1, thick: [0.02, 0.042] },
  royale: { w: 0.186, h: 0.115, d: 0.1, n: 3.4, nose: [0.02, -0.006], toe: 0.1, arms: 1, thick: [0.02, 0.036], foot: -0.62, rim: 'chrome' },
  kagero: { w: 0.185, h: 0.1, d: 0.135, n: 3.1, nose: [0.034, -0.012], toe: 0.14, arms: 1, thick: [0.017, 0.044] },
  suisei: { w: 0.18, h: 0.112, d: 0.165, n: 2.3, nose: [0.026, -0.006], toe: 0.12, lift: 0.012, arms: 2, thick: [0.01, 0.017] },
  raiden: { w: 0.196, h: 0.12, d: 0.118, n: 3.2, nose: [0.024, -0.012], toe: 0.12, arms: 1, thick: [0.022, 0.046], foot: -0.5 },
  shuten: { w: 0.19, h: 0.1, d: 0.115, n: 4.6, nose: [0.03, -0.022], toe: 0.12, arms: 1, thick: [0.02, 0.042] },
  hannya: { w: 0.17, h: 0.08, d: 0.19, n: 2.2, nose: [0.05, -0.014], toe: 0.18, lift: 0.03, out: 0.05, arms: 2, thick: [0.009, 0.019] },
  kaguya: { w: 0.15, h: 0.08, d: 0.2, n: 2.1, nose: [0.05, -0.01], toe: 0.18, lift: 0.05, out: 0.02, arms: 2, thick: [0.008, 0.016] },
  hakobi: {
    w: 0.115,
    h: 0.19,
    d: 0.05,
    n: 4.2,
    nose: [0.004, -0.002],
    toe: 0.12,
    lift: 0.13,
    out: 0.045,
    arms: 2,
    thick: [0.007, 0.008],
    rim: 'chrome',
  },
  shirakaba: { w: 0.19, h: 0.125, d: 0.1, n: 4, nose: [0.024, -0.014], toe: 0.1, arms: 1, thick: [0.022, 0.044], foot: -0.45 },
  shinkiro: { w: 0.19, h: 0.085, d: 0.13, n: 5, nose: [0.036, -0.02], toe: 0.16, lift: 0.01, out: 0.02, arms: 1, thick: [0.014, 0.05] },
  gekko: { w: 0.18, h: 0.09, d: 0.17, n: 2.4, nose: [0.04, -0.014], toe: 0.16, lift: 0.022, out: 0.03, arms: 2, thick: [0.009, 0.019] },
};
const LIP = 0.009, // width of the rim
  SUNK = 0.011; // the glass lies this far inside it
const oval = (a, n) => {
  const c = Math.cos(a),
    s = Math.sin(a),
    k = Math.pow(Math.abs(c) ** n + Math.abs(s) ** n, -1 / n);
  return [c * k, s * k];
};
const styleAt = (id, at) => {
  const o = STYLE[id];
  return { o, x: at.x + (o.out || 0), y: at.y + (o.lift || 0), z: at.z };
};

/** Shells, rims and arms, into the mesher of a car. at: { x y z } the shell's middle on the right side, { bx by } where the door's top edge is.
 *  colour: the shell's material. far: a light version with glass of its own. */
export function mirrorShells(m, id, at, colour, far = false) {
  const { o, x, y, z } = styleAt(id, at),
    { w, h, d, n } = o,
    N = far ? 10 : 28,
    V = far ? [0, 0.5, 1.05, 1.5] : [0, 0.12, 0.3, 0.52, 0.76, 1, 1.22, 1.4, 1.52, 1.565];
  both(sx => {
    m.move(sx * x, y, z, -sx * o.toe);
    const shell = (a, v) => {
      const [c, s] = oval(a, n),
        t = Math.sin(v),
        k = Math.cos(v) ** 0.82;
      return [sx * ((c * k * w) / 2 - t * o.nose[0]), (s * k * h) / 2 + t * o.nose[1], -d * t];
    };
    const arc = (a0, a1, col, seg) => {
      m.set(...col);
      const mid = (a0 + a1) / 2;
      patch(m, shell, span(a0, a1, seg), V, [sx * Math.cos(mid), Math.sin(mid), -0.6], { full: true });
    };
    if (o.foot != null && !far) {
      const b = Math.asin(o.foot);
      arc(b, PI - b, colour, N);
      arc(PI - b, 2 * PI + b, DARK, N / 2);
    } else arc(0, 2 * PI, colour, N);
    // the rim turns in over the edge and down to the glass
    const ring = (a, r) => {
      const [c, s] = oval(a, n),
        q = [
          [0, 0],
          [LIP * 0.35, 0.004],
          [LIP, 0.003],
          [LIP, -SUNK],
        ][Math.round(r * 3)];
      return [sx * c * (w / 2 - q[0]), s * (h / 2 - q[0]), q[1]];
    };
    const rim = o.rim === 'chrome' ? CHROME : RIM;
    m.set(...rim);
    if (!far)
      for (let r = 0; r < 3; r++)
        patch(m, (a, v) => ring(a, (r + v) / 3), span(0, 2 * PI, N), [0, 1], r < 2 ? [0, 0, 1] : [1, 0, 0], {
          full: true,
          nf: r < 2 ? () => [0, 0, 1] : a => norm([-sx * Math.cos(a), -Math.sin(a), 0]),
        });
    else {
      // a flat rim, and the glass inside it
      const at = (a, r) => {
        const [c, s] = oval(a, n);
        return [(sx * c * w * r) / 2, (s * h * r) / 2, 0.001];
      };
      for (const [r0, r1, col] of [
        [0.84, 1, rim],
        [0, 0.84, FAR_GLASS],
      ]) {
        m.set(...col);
        patch(m, at, span(0, 2 * PI, N), [r0, r1], [0, 0, 1], { full: true, nf: () => [0, 0, 1] });
      }
    }
    m.pop();
    // arms: from low on the shell's inner end to the top of the door
    m.set(...DARK);
    const [ty, tz] = o.thick;
    for (let i = 0; i < o.arms; i++) {
      const dz = o.arms > 1 ? (i ? -0.052 : -0.012) : -0.03,
        a = [x - w * 0.24, y - h * (o.arms > 1 ? 0.36 : 0.33), z + dz],
        b = [at.bx - 0.02, at.by - 0.05, z + dz * (o.arms > 1 ? 1.8 : 1.15)], // ends inside the door, so its open end is never seen
        q = [(a[0] + b[0]) / 2, at.by + 0.012, (a[2] + b[2]) / 2];
      patch(
        m,
        (u, t) => {
          const c = v => (1 - t) ** 2 * a[v] + 2 * t * (1 - t) * q[v] + t * t * b[v],
            r = 1 + 0.5 * t ** 3; // wider where it is bolted on
          return [sx * c(0), c(1) + Math.sin(u) * ty * r, c(2) + Math.cos(u) * tz * r];
        },
        span(0, 2 * PI, far ? 5 : 12),
        far ? [0, 1] : span(0, 1, 7),
        [0, 0, -1],
        { full: true },
      );
    }
  });
  return m;
}

/** The two panes, for a car that is looked at closely. eye: the driver's, in the car's space: each pane is set for them. */
export function mirrorGlass(id, at, eye) {
  const { o, x, y, z } = styleAt(id, at),
    { w, h, n } = o,
    m = new Mesher(),
    N = 28;
  both(sx => {
    const toe = -sx * o.toe,
      from = norm([sx * x - eye.x, y - eye.y, z - eye.z]),
      to = norm([sx * 0.13, -0.035, 1]), // what they should see: along the car's own flank, a little down
      face = norm(to.map((v, i) => v - from[i])),
      put = (a, r) => {
        const [c, s] = oval(a, n),
          px = c * r * (w / 2 - LIP + 0.0005),
          py = s * r * (h / 2 - LIP + 0.0005),
          pz = -SUNK + 0.0008,
          // slightly domed, for a wider view
          nn = norm([face[0] + px * 1.5, face[1] + py * 1.1, face[2]]);
        m.vert(sx * x + px * Math.cos(toe) + pz * Math.sin(toe), y + py, z - px * Math.sin(toe) + pz * Math.cos(toe), ...nn, c * r, s * r);
      },
      s = m.p.length / 3;
    put(0, 0);
    for (const r of [0.55, 1]) for (let i = 0; i <= N; i++) put((i / N) * 2 * PI, r);
    for (let i = 1; i <= N; i++) {
      const b = s + N + 1 + i;
      m.i.push(s, s + i, s + i + 1, s + i, b, b + 1, s + i, b + 1, s + i + 1);
    }
  });
  return m.mesh(
    new THREE.ShaderMaterial({
      uniforms: { ...U, uBack: { value: null }, uBackM: { value: new THREE.Matrix4() }, uLive: { value: 0 }, uDust: { value: 0 } },
      vertexShader:
        'varying vec3 vP,vN; varying vec2 vR; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; vR=uv; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `precision highp float; varying vec3 vP,vN; varying vec2 vR; uniform samplerCube uCube; uniform sampler2D uBack; uniform mat4 uBackM; uniform float uLive,uDust,uMirror;
      void main(){ if(uMirror>.5&&vP.y<.03) discard; vec3 R=reflect(normalize(vP-cameraPosition),normalize(vN)); vec3 c=min(textureLod(uCube,R,0.).rgb,vec3(3.));
        if(uLive>.5){ vec4 q=uBackM*vec4(R,0.); if(q.w>0.){ vec2 p=q.xy/q.w; vec2 e=smoothstep(vec2(1.),vec2(.86),abs(p)); c=mix(c,texture2D(uBack,p*.5+.5).rgb,e.x*e.y); } }
        float r=length(vR); c=mix(c,vec3(.06,.05,.036),uDust*.85); gl_FragColor=vec4(c*vec3(.78,.88,1.)*(1.-.4*smoothstep(.8,1.,r))+vec3(.003,.004,.008),1.); }`,
    }),
  );
}
