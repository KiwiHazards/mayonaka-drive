// Real handling (js/real.js), seen and heard: brake discs that glow in the player's wheels, what each tyre leaves on the road, the noise of
// locked and spinning wheels and of the anti-lock brakes, and the small display by the speed. `camp.feel`.
// It only reads `camp.real`, never writes it, and draws nothing while the house rule is off. Styles: real.css.
import { THREE, U, GLSL } from './kit.js';
import { WARM, HOT, fades, glow } from './real.js';

const { abs, max, min } = Math,
  clamp = (v, a, b) => max(a, min(b, v)),
  V = new THREE.Vector3();

// ---------------------------------------------------------------- the discs
// In the wheel's own space (js/cars.js): x along the axle, outwards. [radius, where its outer face lies] by brakes fitted (js/fitted.js)
const SIZE = [
  [0.135, -0.0098],
  [0.146, 0.0142],
  [0.162, 0.0142],
  [0.176, 0.0142],
];
const discMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    // the light is added, and the steel under it goes dark: hot iron is not pink
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    side: THREE.DoubleSide,
    uniforms: { ...U, uHeat: { value: 0 }, uRim: { value: 0.135 }, uFast: { value: 0 } },
    vertexShader: `varying vec3 vP,vO; varying float vK; attribute float kind;
  void main(){ vO=position; vK=kind; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `precision highp float; varying vec3 vP,vO; varying float vK; uniform float uHeat,uRim,uFast; ${GLSL}
  // iron by its heat: dull red, red, orange, near yellow
  vec3 iron(float h){ return vec3(.85,.055,.008)*smoothstep(0.,.45,h)*.7+vec3(1.05,.27,.02)*smoothstep(.3,.85,h)+vec3(1.1,.62,.13)*smoothstep(.75,1.15,h); }
  void main(){
    if(uMirror>.5&&vP.y<.03) discard;
    float r=length(vO.yz)/uRim,a=atan(vO.z,vO.y),d=length(vP-cameraPosition),h=uHeat,under=0.; vec3 c;
    if(vK<.5){ // the band the pads run on: hottest a little inside its edge, uneven round the disc until speed smears it
      float n=vnoise(vec2(a*2.6+3.,r*7.))*.6+vnoise(vec2(a*9.,r*26.))*.4,band=smoothstep(.5,.72,r)*(1.-smoothstep(.95,1.02,r)*.55);
      float rings=.86+.14*sin(r*150.);
      float holes=1.-.75*(1.-uFast)*smoothstep(.34,.2,length(vec2(fract(a*2.5465+r*2.4)-.5,(r-.8)*3.4)));
      c=iron(h*(.5+.5*band)*(.78+.34*mix(n,.55,uFast*.7)))*band*rings*holes; under=smoothstep(0.,.25,h)*.82*smoothstep(.5,.6,r);
    } else if(vK<1.5) { c=iron(h*1.06)*.8; under=.8*smoothstep(0.,.25,h); } // its edge
    else c=vec3(1.,.2,.03)*(vK<2.5?.2*pow(max(0.,1.-r/1.62),1.6)+.08*(1.-smoothstep(1.2,1.62,r)):.5*pow(max(0.,1.-abs(vO.x)/.07),2.))*h*h*(1.+h); // light on the well and the spokes
    gl_FragColor=vec4(c*(1.-fogAmt(d,vP.y)*.7)*mist(d),under);
  }`,
  });
/** One disc: faces, edge, the light it throws into the wheel. */
function discGeometry([R, x]) {
  const p = [],
    k = [],
    ix = [],
    N = 40,
    ring = (r0, r1, x0, x1, kind) => {
      const o = p.length / 3;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2,
          c = Math.cos(a),
          s = Math.sin(a);
        p.push(x0, c * r0, s * r0, x1, c * r1, s * r1);
        k.push(kind, kind);
        if (i) ix.push(o + i * 2 - 2, o + i * 2 - 1, o + i * 2, o + i * 2, o + i * 2 - 1, o + i * 2 + 1);
      }
    };
  ring(R * 0.5, R * 0.995, x, x, 0);
  ring(R * 1.002, R * 1.002, x, x - 0.024, 1);
  ring(R * 0.5, R * 0.995, x - 0.026, x - 0.026, 0); // the inner face, seen from under the car and through the other wheel
  ring(R * 0.3, R * 1.62, 0.088, 0.088, 2); // in the air before the spokes
  ring(0.187, 0.187, -0.055, 0.05, 3); // on the well of the rim
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('kind', new THREE.Float32BufferAttribute(k, 1));
  g.setIndex(ix);
  return g;
}

export class Feel {
  constructor(camp) {
    this.camp = camp;
    this.mats = null;
    this.discs = []; // one mesh for each wheel of the car they hang on
    this.hot = [0, 0]; // how brightly they glow, front and rear
    this.word = null;
    this.till = 0;
    this.since = {};
    this.now = {};
    this.marks = [0, 0, 0, 0];
    this.q = {};
    this.fume = 0;
  }
  /** Is it your own car, with the rule on? */
  get mine() {
    const c = this.camp;
    return c.house.real && !c.fast && !(c.jump.on || c.tdrive.on || c.school.on);
  }
  /** What each wheel leaves on the road (js/fx.js), or null for the usual marks. In a film: as it was */
  get four() {
    const { replay, real } = this.camp,
      { marks } = this;
    if (replay.on) {
      const v = replay.view;
      if (!(v.marks >= 0)) return null;
      for (let i = 0; i < 4; i++) marks[i] = ((v.marks >> (i * 4)) & 15) / 15;
      return marks;
    }
    return this.mine ? real.four : null;
  }
  /** The four in one number, for the tape of a film: sixteen steps each. js/replay.js keeps -1 without the rule */
  get packed() {
    return this.camp.real.four.reduce((n, x, i) => n | (Math.round(clamp(x, 0, 1) * 15) << (i * 4)), 0);
  }
  /** Once a frame, when the car stands where it will be drawn */
  frame(dt) {
    const c = this.camp,
      { replay, real, E } = c,
      v = replay.on ? replay.view : null,
      on = v ? v.marks >= 0 : this.mine && c.mode !== 'show',
      { hot } = this;
    hot[0] = on ? glow(v ? v.dF : real.d[0]) : 0;
    hot[1] = on ? glow(v ? v.dR : real.d[1]) : 0;
    const any = max(hot[0], hot[1]) > 0.004;
    if (!any && !this.discs.length) return;
    const hero = E.hero();
    if (any) this.hang(hero);
    if (!this.discs.length) return;
    const speed = abs(v ? v.v : c.body.u);
    this.discs.forEach((m, i) => (m.visible = hot[i < 2 ? 0 : 1] > 0.004));
    this.mats.forEach((m, i) => {
      m.uniforms.uHeat.value = hot[i];
      m.uniforms.uFast.value = clamp((speed - 2) / 12, 0, 1);
    });
    // so hot that the pads smoke
    if (hot[0] < 0.62 || E.busy()) return;
    this.fume += dt * (3 + 26 * (hot[0] - 0.62)) * (1 - 0.6 * clamp(speed / 40, 0, 1));
    const m = hero.group.matrixWorld,
      e = m.elements;
    for (; this.fume > 1; this.fume--) {
      const x = Math.random() < 0.5 ? -1 : 1,
        w = hero.specs.wheels[0];
      V.set(x * (abs(w[0]) + 0.06), 0.42, w[1] + 0.1).applyMatrix4(m);
      E.fx.fume(V, -e[8] * speed, -e[10] * speed, 0, 0.35 + 0.4 * hot[0]);
    }
  }
  /** Casual mode: nothing on any car */
  clear() {
    for (const m of this.discs) m.visible = false;
  }
  /** The discs into the wheels of this car, once, and in the size of its brakes */
  hang(hero) {
    const { career } = this.camp,
      { state } = career,
      size = clamp(state.cars[state.current]?.parts?.brakes | 0, 0, 3);
    if (this.on === hero && this.size === size && this.discs[0]?.parent) return;
    for (const m of this.discs) m.removeFromParent();
    if (this.size !== size || !this.geo) {
      this.geo?.dispose();
      this.geo = discGeometry(SIZE[size]);
    }
    this.mats ||= [discMaterial(), discMaterial()];
    for (const m of this.mats) m.uniforms.uRim.value = SIZE[size][0];
    this.on = hero;
    this.size = size;
    this.discs = hero.parts.wheels.map((w, i) => {
      const m = new THREE.Mesh(this.geo, this.mats[i < 2 ? 0 : 1]);
      m.renderOrder = 1; // over the blur of the spokes
      m.layers.mask = hero.group.layers.mask;
      m.userData.guest = true; // js/fleet.js: not the car's own, stays when it is let go
      w.spin.add(m);
      return m;
    });
  }
  /** Once a frame. live: the car is being driven and may be heard */
  sound(live) {
    const { camp, q } = this,
      { real, body: b, E } = camp;
    q.on = live && this.mine;
    if (q.on) {
      const v = abs(b.u);
      q.lock = max(...real.l) * clamp(v / 6, 0, 1);
      q.spin = clamp((max(...real.s) - 0.8) / 7, 0, 1);
      q.abs = real.nagF * clamp((v - 2) / 6, 0, 1);
      q.v = v;
      q.rain = E.S.rain * (1 - E.S.tun);
      q.inside = E.rig.id === 'cockpit';
    }
    E.P.real?.(q);
  }
  /** The display: null while there is nothing to say */
  hud() {
    const c = this.camp;
    if (!this.mine || c.mode === 'done' || c.mode === 'show' || c.replay.on) return void (this.word = null);
    const r = c.real,
      { t, w, l, s, d } = r,
      { since, now } = this,
      time = performance.now(),
      brake = c.body.spec.brake,
      top = max(...t),
      worn = max(...w),
      hold = (id, on, ms = 0) => {
        if (!on) since[id] = 0;
        else since[id] ||= time;
        return on && time - since[id] >= ms;
      };
    // once for a set of tyres: cold ones when you set off, and each half of their wear
    if (top < WARM - 25 && c.body.speed > 4) this.chill ||= time;
    if (top > WARM - 8) this.chill = 0;
    const half = worn > 0.75 ? 2 : worn > 0.45 ? 1 : 0;
    if (half > (this.half || 0)) this.tired = time;
    this.half = half;
    const word =
      (hold('lock', max(...l) > 0.6 && c.body.speed > 3, 60) && ['Wheels locked', 3]) ||
      (hold('fade', max(d[0], d[1]) > fades(brake) + 15 && c.harm.fade < 0.5) && ['Brakes fading', 3]) ||
      (hold('spin', max(...s) > 1.4, 120) && ['Wheelspin', 2]) ||
      (hold('hot', top > HOT + 22) && ['Tyres too hot', 3]) ||
      (hold('glow', max(d[0], d[1]) > fades(brake) - 45) && ['Brakes hot', 2]) ||
      (hold('abs', r.nagF && c.body.speed > 4, 250) && ['ABS', 1]) ||
      (hold('tc', r.tcOn > 0.5 && c.body.speed > 2, 250) && ['Traction control', 1]) ||
      (this.tired && time - this.tired < 7000 && ['Tyres worn', 2]) ||
      (this.chill && time - this.chill < 7000 && ['Tyres cold', 1]) ||
      null;
    if (word) {
      this.word = word;
      this.till = time + 2200;
    } else if (time > this.till) this.word = null;
    if (!this.word) return null;
    now.word = this.word[0];
    now.level = this.word[1];
    now.t = t;
    now.w = w;
    now.busy = [0, 1, 2, 3].map(i => l[i] > 0.6 || s[i] > 1.4);
    now.d = d;
    now.limit = fades(brake);
    return now;
  }
}

// ---------------------------------------------------------------- the display
/** Cold blue, right green, hot amber, red: 0 to 3 */
const tyreBand = t => (t < 58 ? 0 : t <= HOT + 4 ? 1 : t < HOT + 24 ? 2 : 3),
  discBand = (t, limit) => (t < limit - 60 ? 1 : t < limit + 15 ? 2 : 3);
/** Four tyres and two axles from above, and one or two words. h: the element maker of js/menu.js */
export function createTyres({ h }) {
  const tyres = ['fl', 'fr', 'rl', 'rr'].map(k => {
      const rubber = h('i', {});
      return { el: h('span', { class: 'ty-w ty-' + k }, rubber), rubber };
    }),
    axles = ['f', 'r'].map(k => h('u', { class: 'ty-a ty-' + k })),
    word = h('b', {}),
    warm = h('small', {});
  const el = h(
      'div',
      { class: 'hud-tyres', hidden: true, 'aria-hidden': 'true' },
      h('div', { class: 'ty-plan' }, ...tyres.map(t => t.el), ...axles),
      h('div', { class: 'ty-says' }, word, warm),
    ),
    seen = {},
    set = (key, v, write) => seen[key] !== v && write((seen[key] = v));
  return {
    el,
    update(x) {
      set('on', !!x, on => (el.hidden = !on));
      if (!x) return;
      set('word', x.word, v => (word.textContent = v));
      set('level', x.level, v => (el.dataset.lv = v));
      const brakes = x.word.startsWith('Brakes') || x.word === 'ABS';
      set(
        'warm',
        `${brakes ? 'Brakes' : 'Tyres'} ${Math.round((brakes ? max(x.d[0], x.d[1]) : max(...x.t)) / 5) * 5}°C`,
        v => (warm.textContent = v),
      );
      tyres.forEach((t, i) => {
        set('t' + i, tyreBand(x.t[i]), v => (t.el.dataset.t = v));
        set('b' + i, x.busy[i], v => t.el.classList.toggle('busy', v));
        set('w' + i, Math.round((1 - x.w[i]) * 20) * 5, v => (t.rubber.style.height = v + '%'));
      });
      axles.forEach((a, i) => set('d' + i, discBand(x.d[i], x.limit), v => (a.dataset.t = v)));
    },
  };
}
