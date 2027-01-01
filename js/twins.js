// Fewer shader look-ups. three.js keeps one current program per material. Where one material is on single meshes and on repeated ones
// (InstancedMesh), as on a car's body and its wheels, the program changes back and forth with every draw, and each time three.js writes out all
// settings of the material as text to find the other one again: about 50 times a frame in a race, and most of the garbage of a frame.
// So repeated meshes are drawn with a stand-in, which only exists for the renderer: no mesh ever holds one. It has no settings of its own. All it
// is asked, it reads from the real material at that moment, and what three.js writes to it lands there: custom paint, wear, damage, shadows
// (new shader text, other defines) need to know nothing of it. It even has the same id, so the order of drawing stays.
const doors = new Map(); // one pair of get and set for each name, shared by all stand-ins
const door = key => {
  let d = doors.get(key);
  if (!d) {
    d = {
      configurable: true,
      enumerable: true,
      get() {
        return this._of[key];
      },
      set(v) {
        this._of[key] = v;
      },
    };
    doors.set(key, d);
  }
  return d;
};
/** A stand-in for a material */
export function twin(m) {
  const t = Object.create(m, { _of: { value: m }, _listeners: { value: {}, writable: true } });
  for (const key of Object.keys(m)) if (key !== '_listeners') Object.defineProperty(t, key, door(key));
  m.addEventListener('dispose', () => t.dispose()); // the renderer lets go of its program too
  return t;
}
/** From now on renderer r draws repeated meshes with stand-ins. Meshes with a colour for each copy have a program of their own again */
export function useTwins(r) {
  const plain = new WeakMap(),
    coloured = new WeakMap(),
    draw = r.renderBufferDirect;
  r.renderBufferDirect = (camera, scene, geometry, material, object, group) => {
    if (object.isInstancedMesh) {
      const kept = object.instanceColor ? coloured : plain;
      let t = kept.get(material);
      if (!t) kept.set(material, (t = twin(material)));
      material = t;
    }
    draw(camera, scene, geometry, material, object, group);
  };
}
