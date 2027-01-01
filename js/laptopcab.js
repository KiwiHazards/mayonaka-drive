// The onboard computer in the cabin: an old laptop on a bent arm beside the radio, turned to the driver, as street racers bolt them in.
// Its screen is the canvas of js/laptop.js. One for all cars, like the gauges of js/cockpit.js: it is hung into whatever car is driven.
import { THREE, U, Mesher, V3, nightMaterial } from './kit.js';
import { pad } from './cars.js';

const SW = 0.2, // the picture, metres
  SH = 0.125,
  AT = V3(-0.488, 0.915, -0.215), // the hinge: x from the driver's eye, so that it stands at the same place of the picture in every car
  TURN = 0.52, // towards the driver
  LEAN = -0.2;

const screen = () =>
  new THREE.ShaderMaterial({
    uniforms: { uMirror: U.uMirror, uTex: { value: null }, uGlow: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:
      'precision highp float; varying vec2 v; uniform sampler2D uTex; uniform float uMirror, uGlow; void main(){ if(uMirror>.5) discard; vec3 c=texture2D(uTex,v).rgb; vec2 q=v-.5; c=c*(.8+.35*uGlow)*(1.-dot(q,q)*.45)+vec3(.05,.0,.0)*uGlow; gl_FragColor=vec4(c,1.); }',
  });

export function createCabLaptop(setLayer) {
  const group = new THREE.Group(),
    lid = new THREE.Group(),
    solid = nightMaterial({ own: true }),
    face = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), screen());
  group.userData.guest = true; // a car that is let go (js/fleet.js) leaves this alone
  {
    const m = new Mesher(); // the lid: a thick dark frame, lighter at its edge
    m.set('#3a3742', 0.02, 0.3);
    pad(m, 0, SH / 2 + 0.018, -0.008, SW + 0.032, SH + 0.036, 0.014, 0.006);
    m.set('#131117', 0, 0.2);
    pad(m, 0, SH / 2 + 0.018, -0.0005, SW + 0.018, SH + 0.022, 0.003, 0.001);
    m.set('#59e0a0', 0.9);
    m.box(SW / 2 - 0.004, 0.006, 0.0015, 0.005, 0.003, 0.002);
    lid.add(m.mesh(solid));
    face.position.set(0, SH / 2 + 0.018, 0.0018);
    lid.add(face);
    lid.rotation.x = LEAN;
    const k = new Mesher(); // the half with the keys, its hinge at 0, towards the driver
    k.set('#3a3742', 0.02, 0.3);
    pad(k, 0, -0.008, 0.078, SW + 0.032, 0.016, 0.15, 0.006);
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 11; i++) {
        k.set(i === 10 && !r ? '#7a2f34' : '#1b1920', 0.03, 0.25);
        k.box(-0.085 + i * 0.017, 0.0001, 0.026 + r * 0.017, 0.014, 0.003, 0.0135);
      }
    k.set('#25222b', 0.02, 0.4);
    k.box(0, 0.0001, 0.122, 0.05, 0.001, 0.03);
    // the arm down to the floor beside the console, and a grey cable into the dash
    k.set('#0e0c11', 0, 0.5);
    k.bar([0, -0.016, 0.05], [0.02, -0.14, 0.03], 0.016, 8);
    k.bar([0.02, -0.14, 0.03], [0.05, -0.42, -0.02], 0.02, 8);
    k.set('#4b4853', 0, 0.2);
    k.bar([0.1, -0.006, 0.02], [0.135, -0.05, -0.02], 0.006, 5);
    k.bar([0.135, -0.05, -0.02], [0.13, -0.11, -0.1], 0.006, 5);
    group.add(k.mesh(solid), lid);
  }
  let tex = null,
    on = null,
    drawn = -1;
  return {
    group,
    /** Before each frame. pc: the computer, or null where there is none */
    update(hero, pc) {
      const show = !!pc && !!hero.cabin;
      if (on && (!show || on !== hero)) {
        group.removeFromParent();
        on = null;
      }
      if (!show) return;
      if (!on) {
        on = hero;
        const { dy, dz, kx } = hero.cabin,
          by = hero.cabin.laptop || [0, 0, 0]; // where something else stands there
        group.position.set(0.36 * kx + AT.x + by[0], AT.y + dy + by[1], AT.z + dz + by[2]);
        group.rotation.y = TURN;
        group.scale.setScalar(0.94);
        hero.parts.body.add(group);
        setLayer(group, 1);
      }
      if (!tex) {
        tex = new THREE.CanvasTexture(pc.canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        face.material.uniforms.uTex.value = tex;
      }
      face.material.uniforms.uGlow.value = pc.glow;
      if (drawn !== pc.draws) {
        drawn = pc.draws;
        tex.needsUpdate = true;
      }
    },
  };
}
