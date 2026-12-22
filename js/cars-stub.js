import { THREE, Mesher, V3, nightMaterial } from './kit.js';
export function createHero() {
  const g = new THREE.Group(),
    mat = nightMaterial({ car: true, paint: [0.8, 0.8, 0.75] });
  mat.uniforms.uNoHead.value = 1;
  const m = new Mesher();
  m.set('#fff', 0, 0.8, 7)
    .box(0, 0.3, 0, 1.7, 0.5, 4.6, '')
    .box(0, 0.8, 0.3, 1.4, 0.5, 2, '')
    .set('#f22', 3, 0, 11)
    .box(0, 0.6, 2.31, 1.5, 0.15, 0.05);
  g.add(m.mesh(mat));
  return {
    group: g,
    anchors: { cockpit: V3(0.36, 1.1, 0.3), hood: V3(0, 1.15, -0.6), bumper: V3(0, 0.55, -2.4), wheel: V3(-1.2, 0.5, 1.6) },
    paints: [{ name: 'Pearl', hex: '#f0e6dc' }],
    setPaint() {},
    update() {},
    mirror: null,
    length: 4.65,
    width: 1.7,
  };
}
export function createTraffic() {
  const mat = nightMaterial({ car: true });
  return [
    {
      name: 'box',
      length: 4.4,
      width: 1.7,
      kmh: [45, 65],
      make() {
        const g = new THREE.Group(),
          m = new Mesher();
        m.set('#c93', 0, 0.6)
          .box(0, 0.3, 0, 1.7, 1, 4.4, '')
          .set('#f22', 3)
          .box(0, 0.6, 2.21, 1.4, 0.15, 0.03)
          .set('#ffd', 8)
          .box(0, 0.6, -2.21, 1.4, 0.15, 0.03);
        g.add(m.mesh(mat));
        return { group: g, update() {} };
      },
    },
  ];
}
