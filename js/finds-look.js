// How a found car looks: under dust, at each step of restoring, and finished, with the colours, wheels and interior
// light that cannot be bought. It wraps a built model (fleet.js) and only touches that model's own materials.
import { THREE, Mesher, glowMaterial, lin } from './kit.js';

// by steps done, 0 to 4: dust, rust, grey primer, faded paint. The lamps work after the engine (3).
const DUST = [1, 0, 0, 0, 0],
  RUST = [1, 1, 0, 0, 0],
  PRIMER = [0, 0, 1, 1, 0],
  FADE = [0.55, 0.4, 0.3, 0.3, 0];
const SHADER = 'uniform vec3 uWear; uniform vec4 uRim;\n';
const WEAR = `{ bool wheel=mode==14.&&abs(vO.x)<.14&&length(vO.yz)<.32;
    if(wheel&&uRim.a>.5) alb=uRim.rgb*(.55+.75*dot(alb,vec3(.33)));
    float a=vnoise(vec2(vO.x*2.3+vO.z*3.1,vO.y*5.+vO.z*1.3)),b=vnoise(vec2(vO.z*11.+vO.x*7.,vO.y*13.-vO.x*5.));
    if(uWear.z>0.&&mode==7.&&vnoise(vec2(vO.z*1.7+vO.x,vO.y*2.4+vO.x*1.9))>.47){ alb=vec3(.14,.14,.15)*(.85+.3*b); gloss=.12; }
    if(uWear.y>0.&&(mode==7.||mode==14.)){ float r=max(smoothstep(.52,.66,a*.7+b*.3+(.45-vO.y)*.35),wheel?.8:0.); alb=mix(alb,mix(vec3(.16,.055,.018),vec3(.07,.028,.012),b),r*uWear.y); gloss*=1.-r*uWear.y; }
    if(uWear.x>0.&&(mode<10.||mode==14.)){ float d=uWear.x*(.55+.35*smoothstep(.25,.8,a)+.1*b); alb=mix(alb,vec3(.2,.17,.125)*(.8+.35*b),d); gloss*=1.-.95*uWear.x; } }
  vec3 spec,amb=`;

/** Lets one car material show wear. Returns its two uniforms. */
function wearable(m) {
  if (m.uniforms.uWear) return m.uniforms;
  if (!m.fragmentShader.includes('vec3 spec,amb=')) throw new Error('wear patch no longer matches kit.js');
  m.fragmentShader = m.fragmentShader.replace('vec3 spec,amb=', WEAR).replace('void main(){', SHADER + 'void main(){');
  m.uniforms.uWear = { value: new THREE.Vector3() };
  m.uniforms.uRim = { value: new THREE.Vector4() };
  m.needsUpdate = true;
  return m.uniforms;
}

/** The lit parcel shelf and dashboard: seen only through the windows */
function cabinLight(h, hex) {
  const c = h.anchors?.cockpit || { x: 0.36, y: 1.1, z: 0.1 },
    m = new Mesher(),
    y = c.y - 0.19;
  m.set(hex, 1.5);
  m.quad([-0.56, y, c.z + 0.92], [0.56, y, c.z + 0.92], [0.56, y + 0.02, c.z + 0.55], [-0.56, y + 0.02, c.z + 0.55]);
  m.set(hex, 0.9);
  m.quad([-0.6, y - 0.14, c.z - 0.5], [0.6, y - 0.14, c.z - 0.5], [0.6, y + 0.03, c.z - 0.52], [-0.6, y + 0.03, c.z - 0.52]);
  const mesh = m.mesh(glowMaterial({ own: true }));
  mesh.renderOrder = 3;
  return mesh;
}

/**
 * Wraps car model h as find f. setLook takes the usual look, plus stage: steps done 0 to 4 (left out: finished).
 * Paint 0 and wheels 0 are the find's own.
 */
export function dressFind(h, f) {
  const skins = new Set(),
    glass = [];
  h.group.traverse(o => {
    const m = o.material;
    if (m?.uniforms?.uPaint) skins.add(m);
    else if (m?.uniforms?.uDrops && !glass.includes(m)) glass.push(m);
  });
  const skin = h.parts.skin,
    worn = [...skins].map(wearable),
    was = glass.map(m => ({ a: m.uniforms.uA.value, tint: m.uniforms.uTint.value.clone() }));
  let stage = 4,
    cabin = null;
  const setLook = h.setLook,
    update = h.update;
  h.setLook = (look = {}) => {
    setLook(look);
    stage = look.stage ?? 4;
    const paint = skin.uniforms.uPaint.value;
    if (!look.paint) paint.set(...lin(f.paint.hex).map(v => v * (1 - 0.3 * v)));
    const grey = (paint.x + paint.y + paint.z) / 3;
    paint.lerp(new THREE.Vector3(grey, grey, grey).multiplyScalar(0.8), FADE[stage]);
    for (const u of worn) {
      u.uWear.value.set(DUST[stage], RUST[stage], PRIMER[stage]);
      u.uRim.value.set(...lin(f.rim.hex), stage === 4 && !look.wheels ? 1 : 0);
    }
    glass.forEach((m, i) => {
      m.uniforms.uA.value = DUST[stage] ? 0.82 : was[i].a;
      if (DUST[stage]) m.uniforms.uTint.value.set(0.07, 0.058, 0.042);
      else m.uniforms.uTint.value.copy(was[i].tint);
    });
    if (h.pane) h.pane.material.uniforms.uDust.value = DUST[stage];
    if (stage === 4 && !cabin) {
      cabin = cabinLight(h, f.glow);
      cabin.layers.mask = h.group.layers.mask;
      (h.parts.body || h.group).add(cabin);
    }
    if (cabin) cabin.visible = stage === 4;
  };
  // no engine, no lamps
  h.update = o => (stage < 3 ? update({ ...o, lights: false, brake: 0 }) : update(o));
  h.find = f;
  h.setLook({});
  return h;
}
