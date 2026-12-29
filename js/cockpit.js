// The gauges in the car itself. The cluster fitted in the garage is drawn once, on the canvas of the gauges on the road
// (js/gauges.js), and shown here on the dashboard as well: same style, light, needles and start-up sweep, always.
// The boost gauge stands in a cup by the windscreen pillar and the shift light on top of the hood, as they would be bolted on.
// With the standard cluster the car keeps the display it was built with.
import { THREE, U, Mesher, V3, lin, nightMaterial } from './kit.js';
import { patch, span, pad, lathe } from './cars.js';
import { hoodInside, hoodTop } from './interiors.js';

const PI = Math.PI,
  // where things are in the first car's cabin; other cars move and narrow it (hero.cabin)
  WIDE = 0.36, // room inside the hood
  TALL = 0.134,
  LOW = 0.838,
  CUP = V3(0.662, 0.956, -0.262),
  LAMP = V3(0.47, 1.012, -0.262);

const face = tex =>
  new THREE.ShaderMaterial({
    uniforms: { uMirror: U.uMirror, uTex: { value: tex } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:
      'precision highp float; varying vec2 v; uniform sampler2D uTex; uniform float uMirror; void main(){ if(uMirror>.5) discard; vec4 t=texture2D(uTex,v); if(t.a<.5) discard; gl_FragColor=vec4(t.rgb*1.15,1.); }',
  });

export function createCockpit(setLayer) {
  const group = new THREE.Group(),
    solid = nightMaterial({ own: true }),
    quad = () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(12, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(8, 2));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      const m = new THREE.Mesh(g, null);
      m.frustumCulled = false;
      group.add(m);
      return m;
    },
    main = quad(),
    dial = quad(),
    lamp = quad(),
    cup = new THREE.Group(),
    hoodLamp = new THREE.Group(),
    lining = new THREE.Mesh(new THREE.BufferGeometry(), solid);
  group.add(cup, hoodLamp, lining);
  group.userData.guest = true; // a car that is let go (js/fleet.js) leaves this alone
  {
    // a turned cup on a short foot, open towards the driver
    const m = new Mesher();
    m.move(0, 0, 0, -PI / 2);
    m.set('#16131b', 0.02, 0.35);
    lathe(
      m,
      [
        [0.012, -0.04],
        [0.03, -0.036],
        [0.039, -0.018],
        [0.04, 0.008],
        [0.036, 0.009],
        [0.0355, 0],
      ],
      24,
      false,
    );
    m.pop();
    m.set('#0b090e', 0, 0.2);
    m.bar([0, -0.036, -0.014], [-0.016, -0.108, -0.07], 0.014, 8);
    cup.add(m.mesh(solid));
    cup.position.copy(CUP);
    cup.rotation.set(-0.12, -0.3, 0, 'YXZ');
    const k = new Mesher();
    k.set('#16131b', 0.02, 0.35);
    pad(k, 0, 0, -0.012, 0.034, 0.03, 0.026, 0.007);
    hoodLamp.add(k.mesh(solid));
    hoodLamp.position.copy(LAMP);
    hoodLamp.rotation.set(-0.1, -0.1, 0, 'YXZ');
    cup.add(dial);
    hoodLamp.add(lamp);
  }
  /** Corners bottom left, bottom right, top right, top left, showing the canvas from x, y, w pixels wide, h high */
  const lay = (o, c, one, x, y, w, h) => {
    const p = o.geometry.attributes.position,
      t = o.geometry.attributes.uv,
      a = x / one.W,
      b = (x + w) / one.W,
      d = 1 - (y + h) / one.H,
      e = 1 - y / one.H;
    c.forEach((q, i) => p.setXYZ(i, ...q));
    t.setXY(0, a, d);
    t.setXY(1, b, d);
    t.setXY(2, b, e);
    t.setXY(3, a, e);
    p.needsUpdate = t.needsUpdate = true;
  };
  let tex = null,
    mat = null,
    on = null, // the car it is in
    key = '',
    drawn = -1;
  const flat = (r, z) => [
    [-r, -r, z],
    [r, -r, z],
    [r, r, z],
    [-r, r, z],
  ];
  function refit(one, hood) {
    // a canvas of another size needs a texture of its own
    tex?.dispose();
    tex = new THREE.CanvasTexture(one.canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    mat ||= face(tex);
    mat.uniforms.uTex.value = tex;
    main.material = dial.material = lamp.material = mat;
    main.visible = lining.visible = !!one.st;
    cup.visible = one.pod;
    hoodLamp.visible = one.lamp;
    if (one.st) {
      const { w, h } = one.st,
        k = Math.min(WIDE / w, TALL / h),
        x = (w * k) / 2,
        y0 = LOW + (TALL - h * k) * 0.3,
        y1 = y0 + h * k,
        z = y => -0.336 - (y - LOW) * 0.1;
      lay(
        main,
        [
          [0.36 - x, y0, z(y0)],
          [0.36 + x, y0, z(y0)],
          [0.36 + x, y1, z(y1)],
          [0.36 - x, y1, z(y1)],
        ],
        one,
        one.x,
        one.y,
        w,
        h,
      );
      // the inside of the car's own hood takes the cluster's own light, a hair inside its surface
      const m = new Mesher(),
        c = lin(one.p.lit),
        { us, at } = hoodInside(hood, 0.0035),
        arch = (a, b) => {
          const p = at(a, b);
          return [p[0], p[1], p[2] + 0.01 - b * 0.011];
        };
      patch(m, arch, us, span(0, 1, 5), [0, -1, 0], {
        full: true,
        shade: (a, b) =>
          m.set(
            c.map(v => 0.012 + (0.02 + v * 0.26) * (1 - b) ** 1.6),
            0.55 * (1 - b) ** 1.4 + 0.02,
          ),
      });
      patch(m, (a, v) => [arch(a, 0)[0], 0.829 + (arch(a, 0)[1] - 0.829) * v, -0.3505], us, [0, 1], [0, 0, 1], {
        full: true,
        shade: () => m.set('#050608', 0.1),
      });
      lining.geometry.dispose();
      lining.geometry = m.build();
    }
    if (one.pod) lay(dial, flat(0.0365, 0.004), one, one.px, one.py, 30, 30);
    if (one.lamp) lay(lamp, flat(0.0115, 0.0015), one, one.lx, one.ly, 12, 12);
  }
  return {
    group,
    /** Before each frame. one: the cluster on the road, or null outside the campaign */
    update(hero, one) {
      const show = !!one?.W && !!hero.cabin;
      if (on && (!show || on !== hero)) {
        on.cabin.dash.visible = true;
        group.removeFromParent();
        on = null;
      }
      if (!show) return;
      if (!on) {
        on = hero;
        const { dy, dz, kx } = hero.cabin;
        group.position.set(0, dy, dz);
        group.scale.x = kx;
        // round things stay round in a narrower car
        for (const o of [cup, hoodLamp]) o.scale.x = 1 / kx;
        // in the narrowest car the windscreen pillar would hide it
        cup.position.set(CUP.x - Math.max(0, 0.95 - kx) * 0.35, CUP.y - Math.max(0, 0.95 - kx) * 0.12, CUP.z);
        const { cup: by } = hero.cabin.hood; // moved in a cabin where something else stands before it
        if (by) cup.position.add(V3(...by));
        // the shift light sits on top of whatever hood this is
        hoodLamp.position.y = hoodTop(hero.cabin.hood, LAMP.x - 0.36) + 0.015;
        hero.parts.body.add(group);
        setLayer(group, 1);
      }
      const k = `${hero.id} ${one.id} ${one.W} ${one.H} ${one.p.lit} ${one.x} ${one.y} ${one.pod} ${one.lamp} ${one.p.max}`;
      if (k !== key) {
        key = k;
        drawn = -1;
        refit(one, hero.cabin.hood);
      }
      hero.cabin.dash.visible = !one.st;
      if (drawn !== one.draws) {
        drawn = one.draws;
        tex.needsUpdate = true;
      }
    },
  };
}
