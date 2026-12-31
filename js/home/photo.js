// A picture of a car or a thing for a card: painted once into a canvas under four lamps of its own, everything put back afterwards.
import { THREE, U, NL, clamp } from '../kit.js';

/** o: the object, not in any scene. s: its [width, height, depth], y: the height of its foot. car: cars are seen lower and longer */
export function snap(r, o, s, cv, { car = false, y = 0 } = {}) {
  const W = cv.width,
    H = cv.height,
    scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(car ? 15.5 : 17.5, W / H, 0.1, 60),
    lamps = U.uLamp.value.map(v => v.clone()),
    cols = U.uLampCol.value.map(v => v.clone()),
    big = car ? 1 : Math.max(s[0], s[1] * 1.62, s[2]) / 3.5;
  scene.add(o);
  if (car) cam.position.set(0, 1.75, 11.6);
  else cam.position.set(0, y + s[1] * 0.5 + big * 1.9, big * 10.4);
  cam.lookAt(0, car ? 0.64 : y + s[1] * 0.49, 0);
  cam.layers.enableAll();
  cam.updateMatrixWorld();
  const k = car ? 1 : big;
  [
    [-3.2, 4, 4.2, 14, 3.2, 3.0, 2.7],
    [4, 3.2, 3.4, 14, 1.7, 1.9, 2.3],
    [0.5, 3.6, -3.8, 12, 2.6, 2.8, 3.4],
    [-5, 0.8, 0.5, 10, 0.4, 0.8, 2.2],
  ].forEach(([x, h, z, rr, a, b, c], i) => {
    U.uLamp.value[i].set(x * k, y + h * k, z * k, rr * Math.max(1, k));
    U.uLampCol.value[i].set(a, b, c, 0);
  });
  for (let i = 4; i < NL; i++) U.uLampCol.value[i].set(0, 0, 0, 0);
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }),
    was = r.getRenderTarget(),
    clear = r.getClearColor(new THREE.Color()),
    alpha = r.getClearAlpha(),
    auto = r.autoClear,
    px = new Uint16Array(W * H * 4);
  r.setRenderTarget(rt);
  r.setClearColor(0, 0);
  r.autoClear = true;
  r.render(scene, cam);
  r.readRenderTargetPixels(rt, 0, 0, W, H, px);
  r.setRenderTarget(was);
  r.setClearColor(clear, alpha);
  r.autoClear = auto;
  rt.dispose();
  scene.remove(o);
  U.uLamp.value.forEach((v, i) => v.copy(lamps[i]));
  U.uLampCol.value.forEach((v, i) => v.copy(cols[i]));
  const g = cv.getContext('2d'),
    img = g.createImageData(W, H),
    half = THREE.DataUtils.fromHalfFloat;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const a = ((H - 1 - j) * W + i) * 4,
        b = (j * W + i) * 4;
      for (let q = 0; q < 3; q++) img.data[b + q] = 255 * (1 - Math.exp(-half(px[a + q]) * 1.5)) ** (1 / 2.2);
      img.data[b + 3] = 255 * clamp(half(px[a + 3]), 0, 1);
    }
  g.putImageData(img, 0, 0);
  cv.dataset.done = '1';
}
