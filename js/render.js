// Frame pipeline: live reflections on the cars, mirrored wet road, HDR scene, bloom, film grade, pixel finish.
import { THREE, U, GLSL, V3 } from './kit.js';
import * as LOD from './lod.js';
import { order } from './pack.js';
import { useTwins } from './twins.js';
import { HeadShadow } from './headshadow.js';
import { aside } from './seasons.js';
import { HOUSE_HEAD, HOUSE_BEND, HOUSE_LIGHT, HOUSE_COLOUR, houseUniforms, houseValues, echoPass, onRoad } from './club-look.js';
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (fs, un) =>
  new THREE.ShaderMaterial({
    vertexShader: VS,
    fragmentShader: 'precision highp float; varying vec2 v;' + fs,
    uniforms: un,
    depthTest: false,
    depthWrite: false,
  });
const rt = (w, h, o = {}) =>
  new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), {
    type: THREE.HalfFloatType,
    magFilter: THREE.LinearFilter,
    minFilter: THREE.LinearFilter,
    depthBuffer: false,
    ...o,
  });

export class Pipeline {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: false,
    }));
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.autoClear = false;
    r.setPixelRatio(1);
    r.info.autoReset = false;
    r.setOpaqueSort(order);
    useTwins(r);
    this.canvas = canvas;
    this.level = 0;
    this.look = 'pixel';
    // Both act only in campaign mode; casual mode is drawn as it always was, whatever they say.
    // lod: 0 everything in the main view, 1 leaves out what is under a pixel, 2 goes twice as far with that.
    // reflect: 0 reflections drawn like the main view, 1 from thinner lists, 2 thinner still and only 420 m deep.
    this.lod = 1;
    this.reflect = 1;
    this.campaign = false;
    this.shadow = 2; // shadows from the headlamps: 2 the full map, 1 half of it, 0 none (campaign only)
    this.heads = new HeadShadow(r, U);
    this.eye = V3(0, 0, 0);
    this.face = 0;
    this.n = 0;
    this.W = 0;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.qs = new THREE.Scene();
    this.qs.add(this.quad);
    this.qc = new THREE.Camera();
    this.cube = new THREE.WebGLCubeRenderTarget(96, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    this.cc = new THREE.CubeCamera(0.6, 320, this.cube);
    this.cc.coordinateSystem = r.coordinateSystem;
    this.cc.updateCoordinateSystem();
    U.uCube.value = this.cube.texture;
    this.round = { value: this.cube.texture }; // the same for the puddles, away while it is being drawn: the road is in it
    this.vc = new THREE.PerspectiveCamera();
    this.vc.layers.enableAll();
    this.vc.layers.disable(3);
    this.reflMat = new THREE.Matrix4();
    this.mirrorRT = rt(256, 72, { depthBuffer: true });
    this.mc = new THREE.PerspectiveCamera(24, 256 / 72, 0.5, 700);
    this.backM = new THREE.Matrix4(); // from a direction in the world to a place in that picture, for the door mirrors
    // a broken (not a number) pixel fails every comparison: it is left out here, or the glow would grow it into a black block
    this.pre = pass(
      'uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-.5:.5,(i==0||i==2)?-.5:.5); vec3 x=texture2D(t,v+o*px).rgb; if(x.r<=1e9&&x.g<=1e9&&x.b<=1e9) c+=min(x,vec3(14.)); } c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.55,1.7,l),1.); }',
      { t: { value: null }, px: { value: new THREE.Vector2() } },
    );
    this.dn = pass(
      'uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,v).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); c+=texture2D(t,v+o*px).rgb; } gl_FragColor=vec4(c/8.,1.); }',
      { t: { value: null }, px: { value: new THREE.Vector2() } },
    );
    this.up = pass(
      'uniform sampler2D t,b; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ float w=(2.-abs(float(x)))*(2.-abs(float(y))); c+=texture2D(t,v+vec2(x,y)*px*1.1).rgb*w; } gl_FragColor=vec4(texture2D(b,v).rgb+c/16.*k,1.); }',
      { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 0.85 } },
    );
    this.fin = pass(
      `uniform sampler2D t,b; uniform vec2 res; uniform sampler2D z; uniform float pixel,fade,time,wetLens,expo,rush,tape,flare; ${HOUSE_HEAD}
      float bay(vec2 p){ vec2 q=mod(floor(p),4.); float a=mod(q.x,2.),c=mod(q.y,2.),d=floor(q.x*.5),e=floor(q.y*.5); return (4.*(2.*mod(a+c,2.)+c)+2.*mod(d+e,2.)+e+.5)/16.; } float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      vec3 film(vec3 x){ x*=.78; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 u=v; if(wetLens>.01){ for(int k=0;k<2;k++){ vec2 g=vec2(16.,9.)*(1.+float(k)*.8)*vec2(res.x/res.y*.5625,1.); vec2 q=v*g+vec2(0.,float(k)*3.1),id=floor(q),f=fract(q)-.5; float a=h(id+float(k)*31.),t=fract(time*(.05+.08*a)+a*7.); vec2 c=(vec2(h(id+3.),h(id+8.))-.5)*.6+vec2(0.,(.5-t)*.35); float d=length((f-c)*vec2(1.,.8)),s=smoothstep(.13*(.5+a),.02,d)*step(a,.42*wetLens)*(1.-t*t); u+=(f-c)*s*-.35/g*2.; } }
        vec2 q=v-.5; float wob=tape*(sin(v.y*9.+time*3.)*.0006+(h(vec2(floor(v.y*res.y*.5),floor(time*24.)))-.5)*.0014+step(.985,h(vec2(floor(v.y*18.),floor(time*7.))))*.004); u.x+=wob; vec3 c; ${HOUSE_BEND}
        if(rush>.01){ float e=smoothstep(.12,.62,length(q*vec2(1.15,1.))); vec3 s=vec3(0.); float n=0.,j=h(gl_FragCoord.xy+fract(time)*9.); for(int i=0;i<5;i++){ float k=(float(i)+j)/5.*.085*rush*e; float w=1.-float(i)*.13; s+=vec3(texture2D(t,u-q*k*1.12).r,texture2D(t,u-q*k).g,texture2D(t,u-q*k*.88).b)*w; n+=w; } c=s/n; vec3 l2=vec3(0.); for(int i=0;i<10;i++) l2+=max(texture2D(b,u-q*(float(i)+j*.35)*.03*rush).rgb-.12,0.); c+=l2/10.*.75*rush*(.25+e); } else c=texture2D(t,u).rgb;
        if(tape>.5){ float o=2.2/res.x; vec3 a=texture2D(t,u-vec2(o*1.6,0.)).rgb,d=texture2D(t,u+vec2(o,0.)).rgb; float y=dot(c,vec3(.3,.59,.11)); vec3 ch=(a+d+c)/3.; c=max(ch+(y-dot(ch,vec3(.3,.59,.11))),0.); }
        ${HOUSE_LIGHT} c+=texture2D(b,u).rgb*.6+texture2D(z,u).rgb*vec3(.55,.62,1.)*flare; c*=expo; c*=1.-dot(q,q)*.62; c=film(c); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.13); ${HOUSE_COLOUR} c=c*vec3(1.01,.985,1.)+vec3(.012,.008,.03)*(1.-l); c=pow(max(c,0.),vec3(1./2.2));
        float r=length(q*vec2(res.x/res.y,1.)); if(fade>0.){ vec2 cell=floor(v*res/6.); float k=fade*1.25-bay(cell)*.25; c*=step(k,1.-r*.55)*step(fade,.98); }
        if(tape>.5){ c=mix(c,vec3(dot(c,vec3(.33))),.12)*(.93+.07*sin(gl_FragCoord.y*3.14159))+vec3(.018,.01,.026); c+=(h(vec2(floor(gl_FragCoord.x*.34),gl_FragCoord.y)+fract(time)*61.)-.5)*.05; } if(pixel>.5&&tape<.5){ const float L=30.; c=floor(c*L+bay(gl_FragCoord.xy))/L; } else c+=(h(gl_FragCoord.xy+fract(time))-.5)/140.; gl_FragColor=vec4(c,1.); }`,
      {
        t: { value: null },
        b: { value: null },
        res: { value: new THREE.Vector2() },
        pixel: { value: 1 },
        fade: { value: 0 },
        time: U.uTime,
        wetLens: { value: 0 },
        expo: { value: 1 },
        z: { value: null },
        rush: { value: 0 },
        tape: { value: 0 },
        flare: { value: 0.55 },
      },
    );
    this.house = null; // the same pass for house mode, made when it is first wanted
    this.echo = null; // its trails: two pictures that take turns
    // anamorphic lens: bright lamps draw a thin horizontal line of light
    this.hz = pass(
      'uniform sampler2D t; uniform float px; void main(){ vec3 c=vec3(0.); float n=0.; for(int i=-10;i<=10;i++){ float f=float(i),w=exp(-abs(f)*.2); vec3 x=texture2D(t,v+vec2(f*px,0.)).rgb; if(x.r<=1e9&&x.g<=1e9&&x.b<=1e9) c+=max(x-1.05,0.)*w; n+=w; } gl_FragColor=vec4(min(c/n,vec3(2.5)),1.); }',
      { t: { value: null }, px: { value: 0 } },
    );
  }
  /** Pick internal resolution: chunky whole-number pixels, or as sharp as the machine can hold */
  resize(cssW, cssH, dpr = 1) {
    const w = cssW * dpr,
      h = cssH * dpr;
    if (!w || !h) return;
    let s;
    const pix = this.look !== 'sharp';
    if (pix) s = Math.max(1, Math.round(Math.min(h / 340, w / 300))) || 1;
    else s = [1, 1.25, 1.6, 2, 2, 2.5][this.level] * Math.max(1, Math.sqrt((w * h) / 2.6e6));
    if (pix && this.level > 4) s += 1; // the last step: coarser pixels, still whole ones
    const W = Math.ceil(w / s),
      H = Math.ceil(h / s),
      key = [W, H, this.look, this.level].join();
    if (key === this.key) return;
    this.key = key;
    this.W = W;
    this.H = H;
    this.r.setSize(W, H, false);
    this.canvas.style.width = (W * s) / dpr + 'px';
    this.canvas.style.height = (H * s) / dpr + 'px';
    this.canvas.style.imageRendering = pix ? 'pixelated' : 'auto';
    this.echo?.forEach(x => x.dispose());
    this.echo = null;
    [this.main, this.refl, this.streak, ...(this.dl || []), ...(this.ul || [])].forEach(x => x?.dispose());
    this.main = rt(W, H, { depthBuffer: true, samples: this.level > 2 ? 0 : 4 });
    this.streak = rt(W / 4, H / 4);
    const k = pix ? 1 : [0.6, 0.5, 0.4, 0.3, 0.3, 0.3][this.level];
    this.refl = rt(W * k, H * k, { depthBuffer: true, samples: pix && this.level < 2 ? 4 : 0 });
    this.dl = [];
    this.ul = [];
    let a = W,
      b = H;
    for (let i = 0; i < 6 && Math.min(a, b) > 6; i++) {
      a /= 2;
      b /= 2;
      this.dl.push(rt(a, b));
      this.ul.push(rt(a, b));
    }
    this.fin.uniforms.res.value.set(W, H);
    this.fin.uniforms.pixel.value = pix ? 1 : 0;
    this.fin.uniforms.tape.value = this.look === 'tape' ? 1 : 0;
  }
  blit(m, target) {
    this.quad.material = m;
    this.r.setRenderTarget(target);
    this.r.render(this.qs, this.qc);
  }
  /** House mode's own last pass, ready to be drawn with */
  club() {
    if (!this.house) {
      Object.assign(this.fin.uniforms, houseUniforms());
      const { vertexShader, fragmentShader, uniforms } = this.fin; // one set of values for both
      this.house = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
        defines: { HOUSE: 1 },
        depthTest: false,
        depthWrite: false,
      });
      this.trail = echoPass(pass);
      const t = rt(2, 2);
      for (const m of [this.house, this.trail]) this.blit(m, t); // the graphics card reads them now, not at the first nitro
      t.dispose();
    }
    return this.house;
  }
  /** c: {mood, trip, soft, beat, phase, dt} as js/club-ui.js gives it each frame, null without house mode */
  rave(c) {
    const house = this.club(),
      { uEcho } = this.fin.uniforms,
      bend = c.soft ? 0 : 1,
      flow = c.mood.flow;
    houseValues(this.fin.uniforms, c);
    uEcho.value = null;
    if (c.mood.trip > 0.003 && this.level < 4) {
      const k = this.trail.uniforms,
        fresh = !this.echo;
      this.echo ||= [0, 1].map(() => rt(this.W / 2, this.H / 2));
      if (fresh || !this.tripped)
        for (const e of this.echo) {
          this.r.setRenderTarget(e);
          this.r.clear();
        }
      const [to, from] = this.echo,
        f = Math.min(4, c.dt * 60); // the same trails at any frame rate
      k.t.value = this.main.texture;
      k.e.value = from.texture;
      k.k.value.set(
        ((c.soft ? 0.9 : 0.935) + 0.025 * flow) ** f,
        (c.soft ? 0.992 : 0.984) ** f,
        bend * 0.006 * f * Math.sin(c.phase * 0.5),
        0.07 * f,
      );
      k.wide.value = this.W / this.H;
      this.blit(this.trail, to);
      this.echo.reverse();
      uEcho.value = to.texture;
      this.tripped = true;
    } else this.tripped = false;
    return house;
  }
  /** Borrow the thinner district lists that suit a view of `lines` rows. k stretches or shrinks the distances. */
  thin(cam, lines, k, least = 0) {
    this.eye.setFromMatrixPosition(cam.matrixWorld);
    LOD.borrow(this.eye, ((lines / 2) * cam.projectionMatrix.elements[5]) / k, least);
  }
  probe(scene, pos, all) {
    const cc = this.cc;
    cc.position.copy(pos);
    cc.updateMatrixWorld(true);
    const old = U.uMirror.value;
    U.uMirror.value = 0;
    this.round.value = null;
    // one list for all six faces: the cube is 96 pixels a side and seen blurred on paint
    if (this.campaign && this.reflect) this.thin(cc.children[0], 96, this.reflect, 1);
    for (let i = 0; i < (all ? 6 : 1); i++) {
      this.cube.texture.generateMipmaps = this.face === 5;
      this.r.setRenderTarget(this.cube, this.face);
      this.r.clear();
      this.r.render(scene, cc.children[this.face]);
      this.face = (this.face + 1) % 6;
    }
    LOD.give();
    this.round.value = this.cube.texture;
    U.uMirror.value = old;
  }
  mirror(scene, cam, roadMats) {
    // the scene seen from under the road
    const vc = this.vc,
      q = new THREE.Matrix4().extractRotation(cam.matrixWorld),
      p = V3().setFromMatrixPosition(cam.matrixWorld),
      t = V3(0, 0, -1).applyMatrix4(q).add(p),
      up = V3(0, 1, 0).applyMatrix4(q);
    vc.position.set(p.x, -p.y, p.z);
    vc.up.set(up.x, -up.y, up.z);
    vc.lookAt(t.x, -t.y, t.z);
    vc.updateMatrixWorld(true);
    vc.projectionMatrix.copy(cam.projectionMatrix);
    {
      const far = this.level || (this.campaign && this.reflect > 1) ? 420 : 1100,
        n = cam.near,
        e = vc.projectionMatrix.elements;
      e[10] = -(far + n) / (far - n);
      e[14] = (-2 * far * n) / (far - n);
      vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
    } /* reflections need less distance */
    this.reflMat
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(vc.projectionMatrix)
      .multiply(vc.matrixWorldInverse);
    for (const m of roadMats) {
      m.uniforms.uRefl.value = null;
    }
    U.uMirror.value = 1;
    this.r.setRenderTarget(this.refl);
    this.r.clear();
    // the road's ripples blur a reflection, so it needs half as much as the view itself
    if (this.campaign && this.reflect) this.thin(vc, this.H, 2 * this.reflect);
    this.r.render(scene, vc);
    LOD.give();
    U.uMirror.value = 0;
    for (const m of roadMats) {
      m.uniforms.uRefl.value = this.refl.texture;
      m.uniforms.uReflMat.value.copy(this.reflMat);
    }
  }
  render(
    scene,
    cam,
    {
      roads,
      probeAt,
      fade = 0,
      wetLens = 0,
      expo = 1,
      back = null,
      full = false,
      rush = 0,
      flare = 0.55,
      campaign = false,
      mirror = 1,
      own = null,
      club = null,
    },
  ) {
    const r = this.r;
    this.campaign = campaign;
    this.n++;
    r.info.reset();
    cam.updateMatrixWorld(true);
    // everything stands where it stands for this frame: worked out once, not again for every view
    scene.updateMatrixWorld();
    const auto = scene.matrixWorldAutoUpdate;
    scene.matrixWorldAutoUpdate = false;
    this.heads.frame(scene, own, this.shadow, campaign);
    onRoad(club);
    const due = full || this.n % (this.level > 3 ? 4 : 2) === 1; // the lowest levels redraw reflections less often
    if (due || this.level < 2) {
      for (const m of roads) m.uniforms.uRefOn.value = 0;
      this.probe(scene, probeAt, full);
    }
    if (mirror > 0 && (due || this.level < 3)) this.mirror(scene, cam, roads);
    if (back) {
      back.mesh.visible = false;
      back.setup(this.mc);
      this.mc.layers.enable(1);
      this.mc.updateMatrixWorld(true);
      this.backM.multiplyMatrices(this.mc.projectionMatrix, this.mc.matrixWorldInverse);
      r.setRenderTarget(this.mirrorRT);
      r.clear();
      for (const m of roads) m.uniforms.uRefOn.value = 0;
      if (campaign && this.lod) this.thin(this.mc, 72, this.lod);
      r.render(scene, this.mc);
      LOD.give();
      back.mesh.visible = true;
    }
    for (const m of roads) m.uniforms.uRefOn.value = mirror; // the mirror is a level plane at height 0: no use on a hill
    r.setRenderTarget(this.main);
    r.clear();
    if (campaign && this.lod) this.thin(cam, this.H, this.lod);
    r.render(scene, cam);
    LOD.give();
    scene.matrixWorldAutoUpdate = auto;
    this.calls = r.info.render.calls;
    this.tris = r.info.render.triangles;
    const { pre, dn, up, fin, dl, ul } = this;
    pre.uniforms.t.value = this.main.texture;
    pre.uniforms.px.value.set(1 / this.W, 1 / this.H);
    this.blit(pre, dl[0]);
    for (let i = 1; i < dl.length; i++) {
      dn.uniforms.t.value = dl[i - 1].texture;
      dn.uniforms.px.value.set(1 / dl[i - 1].width, 1 / dl[i - 1].height);
      this.blit(dn, dl[i]);
    }
    {
      const h = this.hz.uniforms,
        k = 1 / this.streak.width;
      h.t.value = dl[1].texture;
      h.px.value = k;
      this.blit(this.hz, this.streak);
      fin.uniforms.z.value = this.streak.texture;
    }
    let last = dl[dl.length - 1];
    for (let i = dl.length - 2; i >= 0; i--) {
      up.uniforms.t.value = last.texture;
      up.uniforms.b.value = dl[i].texture;
      up.uniforms.px.value.set(1 / last.width, 1 / last.height);
      this.blit(up, ul[i]);
      last = ul[i];
    }
    fin.uniforms.t.value = this.main.texture;
    fin.uniforms.b.value = last.texture;
    fin.uniforms.fade.value = fade;
    fin.uniforms.wetLens.value = wetLens;
    fin.uniforms.expo.value = expo;
    fin.uniforms.rush.value = rush;
    fin.uniforms.flare.value = flare;
    this.blit(club ? aside(() => this.rave(club)) : fin, null); // what it builds must not draw from the traffic's chance
  }
}

// Summer: fireworks far off, low over the city towards uFire. Three in the air by turns, each a rising thread, then a ring that
// opens, droops and dies. Slow and small: they are a long way away.
const FIREWORKS = /* glsl */ `
vec3 fireworks(vec3 r){ if(r.y<0.||r.y>.5) return vec3(0.); vec3 sum=vec3(0.); float az=atan(r.x,-r.z), mid=atan(uFire.x,-uFire.z);
  for(int i=0;i<6;i++){ float fi=float(i), T=uTime/(3.8+fi*.41)+fi*.37, n=floor(T), t=fract(T); float a=h11(n*7.3+fi), b=h11(n*3.1+fi*5.+1.), c=h11(n*11.7+fi+2.);
    float x=az-mid-(a-.5)*1.25-step(.8,fract(a*7.))*sign(c-.5)*1.7; x=mod(x+3.14159,6.28318)-3.14159; vec2 p=vec2(x,r.y-(.11+.16*c)); if(abs(p.x)>.26||abs(p.y)>.34) continue;
    vec3 col= b<.3?vec3(1.,.55,.16): b<.55?vec3(1.,.24,.5): b<.75?vec3(.3,.8,1.): vec3(.95,.85,.4);
    if(t<.2){ float up=t/.2; vec2 q=p-vec2(0.,-.14*(1.-up)*(1.-up)); sum+=vec3(1.,.7,.35)*smoothstep(.0035,0.,length(q*vec2(1.6,.35)))*.8; continue; }
    float u=(t-.2)/.8, R=(.045+.06*c)*(1.-exp(-u*5.)); p.y+=u*u*.05; float len=length(p), ang=atan(p.y,p.x), spokes=floor(18.+a*10.);
    float fade=(1.-u)*(1.-u); float k=(floor(ang/6.28318*spokes)+.5)/spokes*6.28318; vec2 dir=vec2(cos(k),sin(k));
    float dot1=smoothstep(.0062,.001,length(p-dir*R*(.93+.12*h11(k*9.+n)))), tail=smoothstep(.003,0.,abs(dot(p,vec2(-dir.y,dir.x))))*smoothstep(R*.45,R,len)*step(len,R)*.5;
    float inner=smoothstep(.0052,.001,length(p-dir*R*.55))*step(.3,h11(n*5.+fi));
    sum+=(col*(dot1*3.2+tail*1.8)+mix(col,vec3(1.,.92,.8),.6)*inner*2.2)*fade + col*exp(-len*len/.009)*.3*(1.-u)*smoothstep(0.,.08,u); }
  return sum*smoothstep(.0,.05,r.y); }`;

// A typhoon's sky (uGale: strength, eye, how far the clouds have run, whether it may flash): torn cloud racing with the wind, lit
// orange by the city from under it; forked lightning behind the skyline; a transformer going off. In the eye a round hole with stars
// and the moon, and all round it a wall of cloud lit from inside.
const TYPHOON = /* glsl */ `
uniform vec4 uGale, uFork, uZap; uniform vec2 uCloud;
float fbm4(vec2 p){ return vnoise(p)*.52+vnoise(p*2.13+7.1)*.27+vnoise(p*4.41+1.7)*.14+vnoise(p*9.3)*.07; }
float jag(float e,float s){ return (vnoise(vec2(e*8.,s))-.5)*.16+(vnoise(vec2(e*27.,s+5.))-.5)*.05+(vnoise(vec2(e*90.,s+9.))-.5)*.016; }
// where a thing at azimuth a (a way x, z) stands from the ray: radians, and the ray's height as a slope
vec2 bearing(vec3 r,vec2 w){ vec2 h=r.xz/max(length(r.xz),1e-4); return vec2(atan(w.x*h.y-w.y*h.x,dot(h,w)), r.y/max(length(r.xz),1e-4)); }
// rounded heads of cloud, 0 in a crease to 1 on a crown: two sizes of them
float domes(vec2 q){ vec2 i=floor(q-.5); float m=0.; for(int x=0;x<2;x++) for(int y=0;y<2;y++){ vec2 g=i+vec2(x,y), o=g+.5+(vec2(h21(g),h21(g+7.))-.5)*.7; vec2 d=q-o; float k=1.-dot(d,d)/(.5+.35*h21(g+19.)); m=max(m,k); } return sqrt(max(m,0.)); }
float heads(vec2 q){ return domes(q*.8)*.65+domes(q*2.1+3.7)*.35; }
vec3 typhoon(vec3 r,vec3 c){ float T=uGale.z, eye=uGale.y, up=r.y;
  vec2 w=uCloud; vec2 cp=r.xz/(max(up,0.)+.16); vec2 p=vec2(dot(cp,w),dot(cp,vec2(-w.y,w.x)));
  // the deck: two layers of torn cloud, drawn out along the wind
  vec2 a=vec2(p.x*.62-T*1.7,p.y*1.15); a+=(vec2(fbm4(a*1.4+3.),fbm4(a*1.4+9.))-.5)*1.15;
  float n=fbm4(a*1.25), cov=smoothstep(.43,.6,n), heart=smoothstep(.55,.76,n), lower=fbm4((a-r.xz*.16/(up+.3))*1.25);
  vec2 b=vec2(p.x*1.15-T*5.2,p.y*2.6+4.); b+=(fbm4(b*.9)-.5)*1.4; float m=fbm4(b*1.5), scud=smoothstep(.53,.68,m);
  float glow=exp(-max(up,0.)*4.5), rim=cov*(1.-smoothstep(.47,.62,n)), under=clamp((n-lower)*5.+.25,0.,1.);
  vec3 sodium=vec3(.23,.095,.045), pale=vec3(.105,.125,.2);
  vec3 s=mix(uSky[3]*1.1+vec3(.012,.018,.04),uSky[1]*.8+sodium*.4,glow);
  s=mix(s,mix(vec3(.012,.014,.03),sodium*.75,glow*glow)+pale*under*(.35+.4*(1.-glow))+sodium*under*glow*.8,cov*.95);
  s+=mix(pale,sodium*1.5,glow)*rim*(.5+.9*under); s*=1.-.3*heart*(1.-under);
  s=mix(s,vec3(.018,.018,.032)+sodium*glow*.45+pale*.22*smoothstep(.62,.54,m),scud*.8*smoothstep(-.02,.12,up));
  float flare=0.; if(uBolt.w>0.){ float to=pow(max(dot(normalize(r.xz+1e-5),uBolt.xy),0.),5.); flare=uBolt.w*to*uGale.w; s+=vec3(.2,.24,.46)*flare*(.18+cov*1.3*(1.-under*.6)+rim*2.)*(1.-smoothstep(.35,.9,up)); }
  if(eye>.001){ float az=atan(r.x,-r.z);
    // round the hole: the wall, tier on tier of cauliflower heads, their tops silvered by the moon
    vec2 q=vec2(az*8./3.14159*2.6,up*11.-T*.05); q+=(vec2(vnoise(q*1.9),vnoise(q*1.9+5.))-.5)*.35+(vec2(vnoise(q*.37+2.),vnoise(q*.37+8.))-.5)*1.6;
    float h=heads(q), toward=heads(q+vec2(-.16,.3)); vec2 az2=vec2(cos(az),sin(az)); float big=fbm4(az2*2.6+4.);
    float top=.25+.34*smoothstep(.25,.75,big)+(h-.5)*.11; float wall=smoothstep(top+.007,top-.007,up), lit=clamp((h-toward)*2.4+.18,0.,1.), edge=smoothstep(top-.075,top,up), high=smoothstep(0.,top,up);
    vec3 wc=mix(vec3(.01,.012,.03),vec3(.035,.05,.105),high)+vec3(.17,.22,.38)*lit*lit*(.15+.85*high)+vec3(.2,.26,.42)*edge*lit+sodium*.4*exp(-max(up,0.)*10.);
    wc*=.55+.55*smoothstep(.1,.9,h); wc*=.5+1.05*smoothstep(.25,.75,fbm4(vec2(az2.x*3.+az2.y*1.7,up*3.5+az2.y*3.))); // whole towers in light and in shadow
    wc+=vec3(.02,.028,.05)*smoothstep(.4,.7,vnoise(vec2(az*9.,up*40.)))*(1.-high);
    // lightning inside it: slow swells, now here, now there
    for(int i=0;i<3;i++){ float fi=float(i), t=uTime/(2.9+fi*1.3)+fi*.41, k=floor(t); t=fract(t); float at=(h11(k*3.7+fi*11.)-.5)*6.2832, y=.07+.2*h11(k+fi*5.);
      float d=mod(az-at+3.14159,6.28318)-3.14159; vec2 v=vec2(d*1.6,(up-y)*3.2); float I=smoothstep(0.,.07,t)*(1.-smoothstep(.1,.45,t))*step(.25,h11(k*9.1+fi));
      wc+=(vec3(.34,.4,.95)*exp(-dot(v,v)*7.)*(.2+1.8*h*lit)+vec3(.5,.45,.9)*exp(-dot(v,v)*45.)*h)*I*uGale.w; }
    // above it: clear, deep blue, stars and the moon
    vec3 hole=mix(vec3(.02,.034,.085),vec3(.004,.008,.028),smoothstep(.3,.95,up));
    for(int i=0;i<2;i++){ float fi=float(i); vec2 g=vec2(atan(r.x,r.z)*(70.+fi*80.),up*(85.+fi*90.)), id=floor(g), f=fract(g)-.5; float k=h21(id+fi*31.); f+=(vec2(h21(id+3.),h21(id+8.))-.5)*.5;
      hole+=mix(vec3(.75,.85,1.),vec3(1.,.86,.7),h21(id+13.))*step(.955-fi*.025,k)*smoothstep(.3,0.,length(f))*(k>.988?3.:.9-.4*fi)*(.75+.25*sin(uTime*1.7+k*90.)); }
    hole+=vec3(.05,.065,.11)*smoothstep(.45,.85,fbm4(r.xz/(up+.5)*vec2(2.,4.5)+3.))*.5; // a thin veil
    vec2 mz=normalize(uMoon.xz)*.8; float md=dot(r,vec3(mz.x,.6,mz.y)), mm=max(md,0.); float disc=smoothstep(.99945,.99955,md); hole=mix(hole,vec3(1.9,1.8,1.55)*(1.-.28*smoothstep(.42,.72,fbm4(r.xy*70.+3.))),disc);
    hole+=vec3(.5,.56,.74)*(pow(mm,700.)*.55+pow(mm,60.)*.12+pow(mm,8.)*.035)+vec3(.16,.2,.34)*exp(-pow((md-.9945)*900.,2.))*.5;
    vec3 es=mix(hole,wc,wall); es+=vec3(.16,.2,.34)*smoothstep(.035,0.,abs(up-top))*(1.-wall*.5)*.5;
    s=mix(s,es,smoothstep(0.,.85,eye)); }
  c=mix(c,s,min(1.,uGale.x*1.4)*smoothstep(-.06,.02,up));
  if(uFork.z>0.){ vec2 v=bearing(r,uFork.xy); float e=v.y, sd=uFork.w; if(abs(v.x)<.7&&e<.8){
      float x0=jag(e,sd), d=abs(v.x-x0-(e-.3)*(h11(sd)-.5)*.3), bright=smoothstep(.0045,.0012,d)+exp(-d*70.)*.22+exp(-d*14.)*.06, fork=0.;
      for(int i=0;i<3;i++){ float fi=float(i), e0=.5-fi*.13+h11(sd+fi)*.08, f=e0-e; if(f>0.&&f<.2){ float way=h11(sd+fi*7.)<.5?-1.:1.;
          float xb=jag(e0,sd)+(e0-.3)*(h11(sd)-.5)*.3+way*f*(.45+.6*h11(sd+fi*3.))+jag(e,sd+31.+fi)-jag(e0,sd+31.+fi); float db=abs(v.x-xb);
          fork+=(smoothstep(.003,.0008,db)*.6+exp(-db*90.)*.14)*(1.-f*5.); } }
      float k=min(1.,uFork.z*1.5)*(1.-smoothstep(.5,.75,e)); c+=(vec3(.75,.8,1.)*(bright+fork)*3.4+vec3(.1,.05,.24)*exp(-d*7.))*k*(.85+.15*vnoise(vec2(e*60.,sd))); } }
  if(uZap.z>0.){ vec2 v=bearing(r,uZap.xy); float e=v.y-.045, x=v.x; float core=exp(-x*x*2600.-e*e*5200.), ball=exp(-x*x*240.-e*e*420.), air=exp(-x*x*16.-e*e*60.);
    float arc=exp(-abs(e-.02-jag(x*3.,uZap.w+floor(uTime*11.))*.35)*160.)*step(abs(x),.09);
    c+=(vec3(.7,1.,.95)*core*5.+vec3(.08,.95,.8)*(ball*1.1+arc*.9)+vec3(.02,.22,.34)*air*.8)*uZap.z; }
  return c; }`;

/** Sky dome: city haze, stars, moon and slow cloud lit from below */
export function skyDome() {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      uniforms: { ...U },
      vertexShader:
        'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.); gl_Position=p.xyww; }',
      fragmentShader: `precision highp float; varying vec3 d; ${GLSL} ${FIREWORKS} ${TYPHOON}
    void main(){ vec3 r=normalize(d); vec3 c=skyCol(r); float up=smoothstep(.02,.4,r.y); vec2 q=vec2(atan(r.x,r.z)*95.,r.y*110.),id=floor(q),f=fract(q)-.5; float h=h21(id); float st=step(.965,h)*smoothstep(.34,.0,length(f))*(.6+.4*sin(uTime*2.+h*90.)); c+=vec3(.8,.88,1.)*st*up*(h>.99?1.8:.7)*(1.-uDay);
      vec2 cp=r.xz/(r.y+.18)*1.6+uTime*.006; float cl=vnoise(cp)*.55+vnoise(cp*2.3+4.)*.3+vnoise(cp*5.1)*.15; cl=smoothstep(.5,.85,cl)*smoothstep(.03,.2,r.y); float md=dot(r,uMoon); c=mix(c,mix(uSky[1],uSky[2],.45)*1.25+vec3(.10,.10,.13)*pow(max(md,0.),24.),cl*.62);
      float disc=smoothstep(.99885,.99905,md); vec3 mc=vec3(1.,.86,.62)*(1.7-.5*smoothstep(.45,.7,vnoise(r.xy*85.+3.)))*(1.-.75*uStorm)*(1.-.45*uLate); mc=mix(mc,vec3(2.6,1.5,.8),uSun); c=mix(c,mc,disc*(1.-cl*.55)); c+=vec3(1.,.45,.2)*uSun*(pow(max(md,0.),60.)*.5+pow(max(md,0.),8.)*.16*(1.-smoothstep(.05,.45,r.y))); c+=vec3(.42,.4,.55)*(pow(max(md,0.),420.)*.5+pow(max(md,0.),40.)*.09); if(uBolt.w>0.){ float to=pow(max(dot(normalize(r.xz+1e-5),uBolt.xy),0.),7.); c+=vec3(.13,.15,.28)*uBolt.w*to*(1.-smoothstep(.1,.45,r.y))*(.4+cl); } if(uMist>0.) c=mix(c,skyCol(r),uMist*.96); if(uSeason.w>0.) c+=fireworks(r)*uSeason.w*(1.-uMist)*(1.-uStorm*.7); if(uGale.x>0.) c=typhoon(r,c); c=mix(c,vec3(.03,.012,.004),uTun); gl_FragColor=vec4(c,1.); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = -100;
  return m;
}

/** Mist thrown up by the rear tyres on a wet road */
export function tyreSpray() {
  const n = 90,
    g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(n * 4);
  for (let i = 0; i < a.length; i++) a[i] = Math.random();
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = n;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...U, uSpeed: { value: 0 } },
      vertexShader: `attribute vec4 seed; uniform float uSpeed; varying vec2 q; varying float a; varying vec3 vP; ${GLSL}
    void main(){ q=position.xy; float t=fract(seed.x+uTime*(1.1+seed.y*.7)); float side=seed.z<.5?-1.:1.; vec3 p=vec3(side*.68+(seed.w-.5)*(.3+t*1.3),.12+t*(.35+seed.y*.65)*min(uSpeed/22.,1.4),1.45+t*(.8+uSpeed*.14)*(.6+seed.w)); vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; a=(1.-t)*smoothstep(0.,.12,t)*uRain*smoothstep(5.,20.,uSpeed)*(1.-uTun); vec4 v=viewMatrix*w; v.xy+=position.xy*(.07+t*.42); gl_Position=projectionMatrix*v; }`,
      fragmentShader: `precision highp float; varying vec2 q; varying float a; varying vec3 vP; ${GLSL} void main(){ if(uMirror>.5) discard; float r=1.-dot(q,q); if(r<0.) discard; vec3 s; vec3 l=lampLight(vP,vec3(0,1,0),vec3(0,1,0),0.,s)*.5+vec3(.10,.09,.13)+vec3(.35,.03,.04)*smoothstep(1.2,.2,vP.y); gl_FragColor=vec4(l*r*a*.13,1.); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 40;
  return m;
}

/** The roof nearest to the camera under which nothing falls (js/fuel-world.js `shelter`). in: from the world to the roof's own metres,
 *  box: half its length along x, z from and to, its height; a height of 0 is no roof */
export const SHED = { uShedIn: { value: new THREE.Matrix4() }, uShedBox: { value: new THREE.Vector4() } };
export const UNDER = `uniform mat4 uShedIn; uniform vec4 uShedBox;
    bool sheltered(vec3 p){ if(uShedBox.w<=0.) return false; vec3 q=(uShedIn*vec4(p,1.)).xyz; return abs(q.x)<uShedBox.x&&q.z>uShedBox.y&&q.z<uShedBox.z&&q.y<uShedBox.w; }`;

/** Rain as streaks around the camera, slanting with the car's speed */
export function rainField(n = 2600) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(n * 4);
  for (let i = 0; i < a.length; i++) a[i] = Math.random();
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = n;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      // uWind: where a typhoon's wind blows to (m/s) and how hard it is seen to; uDrift: how far its air has gone. Both nothing without one
      uniforms: {
        ...U,
        ...SHED,
        uVel: { value: V3() },
        uShift: { value: V3() },
        uWind: { value: new THREE.Vector4(0, 0, 0, 0) },
        uDrift: { value: V3() },
      },
      vertexShader: `attribute vec4 seed; uniform vec3 uVel,uShift,uDrift; uniform vec4 uWind; varying float a; varying vec3 vP; ${GLSL}
    void main(){ vec3 B=vec3(34.,15.,34.); vec3 c=cameraPosition; vec3 p=seed.xyz*B; p.y-=uTime*(12.+seed.w*4.); p+=uDrift*(.85+.3*seed.w); p-=c; p=mod(p,B)-B*.5+c; p.y+=4.; vec3 rel=vec3(0.,-13.,0.)-uVel; rel+=uWind.xyz*(.9+.2*seed.x); vec3 dir=normalize(rel); vec3 sd=normalize(cross(dir,p-c)); float L=.035*length(rel), gale=uWind.w; vec3 w=p+sd*position.x*(.012+.0009*length(p-c)*uPx)*(1.+uStorm*.2)*(1.-gale*.15)-dir*position.y*min(L,1.6)*(1.+uStorm*.45)*(1.+gale*.12); vP=w; float dd=length(p-c); a=smoothstep(.7,3.,dd)*(1.-smoothstep(12.,17.,dd))*step(seed.w,uRain)*(1.-uTun); if(w.y<0.) a=0.; a*=1.-.26*min(gale,1.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `precision highp float; varying float a; varying vec3 vP; ${GLSL} ${UNDER} void main(){ if(uMirror>.5||sheltered(vP)) discard; vec3 s; vec3 l=lampLight(vP,normalize(cameraPosition-vP),vec3(0,1,0),0.,s)*.55+headLight(vP,normalize(uHead-vP))*.12+vec3(.05,.06,.09); gl_FragColor=vec4(l*a*.55,1.); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 50;
  m.layers.set(3);
  return m;
}

/** What falls in a season, around the camera: cherry petals (kind 1), ginkgo leaves (2), snowflakes (3). Lit by the lamps it drifts through. */
export function seasonField(n = 2400) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(n * 4);
  // our own numbers: Math.random's sequence stays as it was
  for (let i = 0, r = 12345; i < a.length; i++) a[i] = (r = (r * 16807) % 2147483647) / 2147483647;
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = 0;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { ...U, ...SHED, uKind: { value: 3 } },
      vertexShader: `attribute vec4 seed; uniform float uKind; varying vec2 q; varying float a; varying vec3 vP; varying float vT; ${GLSL}
    void main(){ float leaf=step(1.5,uKind)*(1.-step(2.5,uKind)), snow=step(2.5,uKind); vec3 B=vec3(26.,11.,26.); vec3 c=cameraPosition; vec3 p=seed.xyz*B;
      float fall=mix(mix(.75,1.,leaf),1.25,snow)*(.7+seed.w*.6); p.y-=uTime*fall; float ph=seed.w*40.+seed.x*13.;
      p.x+=sin(uTime*(.7+seed.y*.6)+ph)*mix(.7,.35,snow)+uTime*.45; p.z+=cos(uTime*(.5+seed.x*.7)+ph*1.7)*mix(.6,.3,snow);
      p-=c; p=mod(p,B)-B*.5+c; p.y+=3.; vP=p; float dd=length(p-c); a=smoothstep(.9,3.2,dd)*(1.-smoothstep(B.x*.36,B.x*.52,dd))*(1.-uTun)*step(.02,p.y); vT=seed.w;
      float size=mix(mix(.058,.105,leaf),.026+.03*seed.y*seed.y,snow); size=max(size,dd*.0008*uPx*mix(1.25,1.,snow));
      float spin=uTime*(1.2+seed.z*2.)*(seed.z<.5?-1.:1.)+ph; q=position.xy; vec2 o=position.xy*size;
      if(snow<.5){ o.x*=mix(.25,1.,abs(cos(uTime*(1.6+seed.x*2.)+ph))); o=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*o; }
      vec4 v=viewMatrix*vec4(p,1.); v.xy+=o; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `precision highp float; uniform float uKind; varying vec2 q; varying float a; varying vec3 vP; varying float vT; ${GLSL} ${UNDER}
    void main(){ if(uMirror>.5||a<=0.||sheltered(vP)) discard; vec3 s,l=lampLight(vP,normalize(cameraPosition-vP),vec3(0,1,0),0.,s)+headLight(vP,normalize(uHead-vP))*.45; l=l/(1.+.45*max(l.r,max(l.g,l.b)));
      vec3 col; float k=1.;
      if(uKind<1.5){ if(length(q*vec2(1.15,1.))>.95||(q.y>.35&&abs(q.x)<(q.y-.35)*.55)) discard; col=mix(vec3(.9,.42,.6),vec3(1.,.82,.87),vT)*(.42+l*1.25); }
      else if(uKind<2.5){ float r=length(q-vec2(0.,-.55)), an=atan(q.x,q.y+.55); bool fan=r<1.45&&abs(an)<1.05&&!(r>.9&&abs(an)<.11); if(!fan&&!(abs(q.x)<.09&&q.y<-.4)) discard;
        col=mix(vec3(.85,.45,.02),vec3(1.,.78,.1),vT)*(.34+l*1.5)*(.8+.2*smoothstep(.2,1.2,r)); }
      else { float r=length(q); if(r>1.) discard; col=vec3(.62,.72,.95)*(.42+l*1.15); k=smoothstep(1.,.25,r)*.92; }
      gl_FragColor=vec4(col,a*k); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 49;
  m.layers.set(3);
  m.visible = false;
  return m;
}
