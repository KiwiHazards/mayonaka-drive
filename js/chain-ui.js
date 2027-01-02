// The skill chain as it is seen and heard: the panel on the HUD (createChainHud, made by js/menu.js) and, on the road, a pool of light
// under the car and longer tail light trails in the colour of the step the chain has reached, a ring that runs out over the asphalt at
// each new step, and a gleam at the edge of the screen on the side where a car was passed close (createChainShow, `camp.chain`).
// Nothing here pulses or flashes, nothing lies over the middle of the road, and with reduced motion only the colours stay.
// It only looks at `camp.skill` and `camp.chained`, once a frame: no state of the drive is kept here. Styles: chain.css.
import { THREE, U, GLSL } from './kit.js';
import { TIERS, tierOf } from './chains.js';
import { aside } from './seasons.js';

const num = n => Math.round(n).toLocaleString('en-US'),
  still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') || { matches: false };
/** The colour of each step, as light: warm lamp, neon pink, violet, ice, gold */
export const LIGHT = [
  [0, 0, 0],
  [1, 0.5, 0.12],
  [1, 0.12, 0.45],
  [0.55, 0.2, 1],
  [0.1, 0.85, 1],
  [1, 0.8, 0.3],
];
const HOLD = { bank: 1700, lost: 1100 }; // milliseconds the end of a chain stays
const SAY = 1100;

/** h: menu.js's element maker. The panel shows what the chain would pay now; at the end the money, or that it is lost */
export function createChainHud({ h }) {
  const pts = h('b', { class: 'hud-pts' }),
    mult = h('span', { class: 'hud-mult' }),
    names = h('small', { class: 'hud-names' }),
    left = h('i'),
    jp = h('span', { lang: 'ja' }),
    word = h('span'),
    step = h('small', { class: 'sk-step' }, jp, word),
    el = h(
      'div',
      { class: 'hud-skill', hidden: true },
      step,
      h('div', { class: 'sk-sum' }, pts, mult),
      names,
      h('div', { class: 'hud-gauge' }, left),
    );
  let shown = 0,
    was = 0,
    ended = 0, // the last end that was shown
    until = 0,
    said = 0, // until when the newest move stands there with its points
    n = 0,
    tier = 0,
    fresh = false;
  const set = (e, v) => e.textContent !== v && (e.textContent = v),
    data = (k, v) => el.dataset[k] !== v && (el.dataset[k] = v),
    punch = (e, from, ms) =>
      !still.matches &&
      e.animate?.([{ transform: `scale(${from})` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.2,1.6,.4,1)' });
  const climb = t => {
    if (t === tier) return;
    if (t > tier) punch(step, 1.6, 420);
    tier = t;
    data('tier', String(t));
    set(jp, TIERS[t].jp);
    set(word, TIERS[t].name);
  };
  return {
    el,
    /** skill: the chain or null; end: `camp.chained`, how the last one ended; off: not now */
    update(skill, end, off) {
      const now = performance.now(),
        dt = Math.min(0.1, (now - was) / 1000);
      was = now;
      if (end && end.id !== ended && !skill) {
        ended = end.id;
        until = now + HOLD[end.how];
        data('state', end.how);
        climb(tierOf(end.total));
        set(pts, end.how === 'bank' && !end.free ? `+¥${num(end.cash)}` : num(end.total)); // free: for practice (js/skillfloor.js)
        set(mult, '');
        set(names, end.how !== 'bank' ? 'Chain lost' : end.free ? 'points, for practice' : `${num(end.total)} points`);
        if (end.how === 'bank') punch(pts, 1.35, 380);
      }
      const show = !off && (!!skill || now < until);
      if (el.hidden === show) el.hidden = !show;
      if (!skill) return void (fresh = true);
      if (end) ended = end.id; // a new chain: the old one's end is over
      const total = skill.points * skill.mult;
      if (fresh) {
        fresh = false;
        shown = n = until = 0;
        tier = -1;
        data('state', 'live');
      }
      // counted up quickly, never down slowly
      shown = still.matches || shown > total ? total : shown + (total - shown) * (1 - Math.exp(-dt * 11));
      if (total - shown < 1) shown = total;
      set(pts, num(shown));
      const times = 'x' + skill.mult;
      if (mult.textContent !== times) {
        if (mult.textContent && parseFloat(times.slice(1)) > parseFloat(mult.textContent.slice(1))) punch(mult, 1.7, 300);
        mult.textContent = times;
      }
      climb(tierOf(total));
      if ((skill.n || 0) > n && skill.last) {
        said = now + SAY;
        punch(names, 1.25, 260);
      }
      if (skill.last && now < said) set(names, skill.last);
      else set(names, (skill.names || []).slice(-2).join(' + '));
      data('new', skill.last && now < said ? '1' : '');
      n = skill.n || 0;
      const w = Math.round(Math.max(0, Math.min(1, skill.left)) * 100) + '%';
      if (left.style.width !== w) left.style.width = w;
      data('thin', skill.left < 0.4 ? '1' : '');
    },
  };
}

const REACH = 9, // metres the ring runs out to
  RING = 0.75; // seconds it takes
/** One mesh under the car: a steady pool of light and the ring. Drawn only while there is a chain to show */
function light() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -6,
      uniforms: { ...U, uCol: { value: new THREE.Vector3() }, uPool: { value: 0 }, uAge: { value: 1 } },
      // half a metre nearer in depth: the asphalt is never quite as level as the car
      vertexShader: `varying vec2 q; varying vec3 vP; void main(){ q=position.xz*${REACH.toFixed(1)}; vec4 w=modelMatrix*vec4(position.x*${REACH.toFixed(1)},.05,position.z*${REACH.toFixed(1)},1.); vP=w.xyz; vec4 v=viewMatrix*w; v.xyz*=1.-min(.5,.5/length(v.xyz)); gl_Position=projectionMatrix*v; }`,
      // the pool is as long as the car and lies round it; the ring thins as it runs out
      fragmentShader: `precision highp float; varying vec2 q; varying vec3 vP; uniform vec3 uCol; uniform float uPool,uAge; ${GLSL}
    void main(){ if(uMirror>.5) discard; float r=length(q); float pool=pow(max(0.,1.-length(q/vec2(2.6,3.9))),1.6)*uPool;
      float at=uAge*(2.-uAge)*${REACH.toFixed(1)}, w=mix(.9,.22,uAge); float ring=exp(-pow((r-at)/w,2.))*pow(1.-uAge,1.4)*1.5*step(r,${REACH.toFixed(1)});
      float k=(pool+ring)*(.8+.4*vnoise(vP.xz*4.)); gl_FragColor=vec4(uCol*k*(1.-fogAmt(length(vP-cameraPosition),vP.y)),1.); }`,
    }),
  );
  m.matrixAutoUpdate = false;
  m.frustumCulled = false;
  m.renderOrder = 37;
  m.visible = false;
  return m;
}

/** camp: the campaign; stage: the element over the picture; sfx(name, how loud) */
export function createChainShow({ camp, scene, stage, sfx }) {
  const mesh = aside(light),
    u = mesh.material.uniforms,
    trail = { c: LIGHT[0], k: 0 },
    edge = [-1, 1].map(side => {
      const e = document.createElement('div');
      e.className = 'chain-edge';
      e.dataset.side = side < 0 ? 'left' : 'right';
      e.setAttribute('aria-hidden', 'true');
      stage.append(e);
      return e;
    });
  scene.add(mesh);
  const [x, y, z, p] = [0, 0, 0, 0].map(() => new THREE.Vector3()),
    UP = new THREE.Vector3(0, 1, 0);
  let tier = 0,
    held = null,
    age = 1,
    k = 0, // how much of it is there, 0 to 1
    passes = 0,
    ended = camp.chained?.id || 0;
  const clear = () => {
    tier = k = trail.k = 0;
    age = 1;
    mesh.visible = false;
  };
  return {
    trail, // read by fxCar in main.js: the colour of the tail light trails and how much of it
    clear,
    /** One ring in a colour of its own, chain or none: a new driver level (js/skills-ui.js) */
    flash(c) {
      if (still.matches) return;
      u.uCol.value.fromArray(c);
      age = 0;
    },
    /** Tests: the ring at a moment (0 to 1) and both gleams, held for a picture */
    show(a) {
      held = a;
      for (const e of edge) ((e.dataset.tier = String(tier)), (e.style.opacity = 1));
    },
    /** Once a frame. matrix: the player's car; on: it is being driven */
    frame(dt, matrix, on) {
      if (!on) return clear();
      const c = camp.skill,
        t = c ? tierOf(c.points * c.mult) : 0,
        end = camp.chained;
      if (t > tier) {
        if (!still.matches) age = 0;
        sfx('tier', t);
      }
      if (t) {
        tier = t;
        trail.c = LIGHT[t];
        u.uCol.value.fromArray(LIGHT[t]);
      }
      if (end && end.id !== ended) {
        ended = end.id;
        if (end.how === 'bank' && tier && !still.matches) age = 0; // paid: one last ring
        if (end.how === 'lost' && tier) sfx('dropped', tier);
      }
      if (!c) tier = 0;
      k += ((t ? 0.35 + 0.13 * t : 0) - k) * (1 - Math.exp(-dt * (end?.how === 'lost' && !c ? 14 : 4)));
      if (k < 0.004) k = 0;
      trail.k = k;
      age = Math.min(1, age + dt / RING);
      u.uAge.value = held ?? age;
      u.uPool.value = k * 1.1;
      mesh.visible = k > 0 || age < 1 || held != null;
      if (mesh.visible) {
        // where the car is and heads, up and down hill with it, but not leaning over in a bend as its body does
        z.setFromMatrixColumn(matrix, 2).normalize();
        x.crossVectors(UP, z).normalize();
        mesh.matrix.makeBasis(x, y.crossVectors(z, x), z).setPosition(p.setFromMatrixPosition(matrix));
        mesh.matrixWorldNeedsUpdate = true;
      }
      const m = camp.moves;
      if (m.passes !== passes) {
        passes = m.passes;
        const e = edge[m.at < 0 ? 0 : 1];
        e.dataset.tier = String(t);
        if (!still.matches)
          e.animate?.([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
      }
    },
  };
}
