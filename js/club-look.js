// House mode, the picture: its fourteen colours, and the seven light shows that burning nitro and flow state draw. One more version of the last pass of the
// pipeline (`HOUSE_*` go into its shader in render.js, behind a define, so without house mode it is the old one to the letter), the
// trails that pass draws on, the lasers in the street, and the light on the road itself (`onRoad`; its GLSL is in kit.js). The middle of the picture, where the road is, stays as it is, and
// nothing ever lights up or darkens the whole picture at once.
import { THREE, U, GLSL } from './kit.js';

// ---------------------------------------------------------------- the colours
// What each colour of js/clubnights.js does to the finished picture. low, mid, high: what darkness, the middle and light become, at:
// where the middle lies; mix: how much of that, sat: what is left of a thing's own colour; curve: contrast. red: brake lights keep
// theirs. warm: warm things count as brighter. split: dawn above, night below. line: edges drawn white. ink: a printer's dots.
// metal: light in bands, as on leaf. glow: only what has a strong colour stays bright. pal: three colours for the light show and the road
const look = o => ({ at: 0.45, mix: 0.9, sat: 1, curve: 0, red: 0, warm: 0, split: 0, line: 0, ink: 0, metal: 0, glow: 0, ...o });
const GRADES = {
  blue: look({
    low: '#041242',
    mid: '#2460cc',
    high: '#eef7ff',
    at: 0.5,
    mix: 0.93,
    red: 0.45,
    line: 1,
    pal: ['#4a8cff', '#bfe0ff', '#2f5fe8'],
  }),
  ultra: look({
    low: '#12032c',
    mid: '#8426ff',
    high: '#8dffec',
    at: 0.46,
    mix: 0.7,
    sat: 1.9,
    red: 0.25,
    glow: 1,
    pal: ['#9a3bff', '#3dffe0', '#ff3df0'],
  }),
  sodium: look({
    low: '#1c0b03',
    mid: '#d06a14',
    high: '#ffdf9c',
    at: 0.56,
    mix: 0.92,
    red: 0.5,
    pal: ['#ff9a2a', '#ffcf70', '#e0661a'],
  }),
  riso: look({
    low: '#0c4656',
    mid: '#fb5a7c',
    high: '#fff3dc',
    at: 0.5,
    mix: 0.95,
    curve: 0.35,
    ink: 1,
    pal: ['#ff5a7a', '#2ab0b8', '#ffe9c8'],
  }),
  sakura: look({
    low: '#260a2c',
    mid: '#d85a94',
    high: '#ffe6f0',
    at: 0.55,
    mix: 0.7,
    sat: 0.9,
    red: 0.35,
    pal: ['#ff8fbe', '#ffd6e6', '#b060d0'],
  }),
  silver: look({
    low: '#08080c',
    mid: '#8c8c96',
    high: '#f6f6fa',
    at: 0.5,
    mix: 1,
    curve: 0.3,
    red: 1,
    pal: ['#f2f2f8', '#9a9aa8', '#ff3b3b'],
  }),
  acid: look({
    low: '#0c1c08',
    mid: '#62b814',
    high: '#f8ff70',
    at: 0.5,
    mix: 0.82,
    sat: 1.2,
    curve: 0.2,
    red: 0.55,
    pal: ['#b8ff2a', '#f4ff5a', '#3ae05a'],
  }),
  infra: look({
    low: '#08084a',
    mid: '#d42a62',
    high: '#ffec6a',
    at: 0.46,
    mix: 0.97,
    curve: 0.25,
    warm: 0.3,
    pal: ['#ff4a4a', '#ffd84a', '#5a3aff'],
  }),
  lagoon: look({
    low: '#03222b',
    mid: '#0f8f90',
    high: '#c4fff2',
    at: 0.5,
    mix: 0.78,
    sat: 0.9,
    curve: -0.15,
    red: 0.45,
    pal: ['#2ae0d0', '#9affea', '#2a8ae0'],
  }),
  dawn: look({
    low: '#1c2c5e',
    mid: '#c8788a',
    high: '#ffe6bc',
    at: 0.52,
    mix: 0.5,
    red: 0.3,
    split: 1,
    pal: ['#ffa070', '#ffd9a0', '#7a8cff'],
  }),
  hands: look({
    low: '#16082e',
    mid: '#e83c98',
    high: '#dcff78',
    at: 0.52,
    mix: 0.72,
    sat: 1.3,
    curve: 0.1,
    red: 0.3,
    glow: 0.5,
    pal: ['#ff4fa0', '#c8ff4a', '#9a5cff'],
  }),
  gold: look({
    low: '#080502',
    mid: '#a87414',
    high: '#fff2bc',
    at: 0.5,
    mix: 0.86,
    sat: 0.7,
    curve: 0.45,
    red: 0.45,
    metal: 1,
    pal: ['#ffcf4a', '#fff0b0', '#c8861a'],
  }),
};
/** The light shows: pal: their own colours, for a picture without a colour of its own. beams: how strong the lasers are */
const SHOWN = {
  mirror: { n: 0, pal: ['#ff4f9a', '#8a5bff', '#5fe0ff'], beams: 1 },
  liquid: { n: 1, pal: ['#ff5fb0', '#6a5bff', '#35e0d0'], beams: 0 },
  prism: { n: 2, pal: ['#ff4848', '#58ff7a', '#4a6cff'], beams: 0.8 },
  ball: { n: 3, pal: ['#fff0d8', '#ff8fe0', '#8fc8ff'], beams: 0 },
  grid: { n: 4, pal: ['#4dff7a', '#20d8a0', '#c8ff4a'], beams: 1 },
  rings: { n: 5, pal: ['#4fe0c8', '#5f8bff', '#c47aff'], beams: 0 },
  rays: { n: 6, pal: ['#ffb04a', '#ff7a6a', '#ffe08a'], beams: 0.55 },
};
const rgb = (h, curve) => [1, 3, 5].map(i => curve(parseInt(h.slice(i, i + 2), 16) / 255)),
  eye = v => v, // as the picture shows it, close to the square root the shader works in
  lit = v => v ** 2.2, // as light
  KEYS = ['at', 'mix', 'sat', 'curve', 'red', 'warm', 'split', 'line', 'ink', 'metal', 'glow'],
  GRADE = Object.fromEntries(
    Object.entries(GRADES).map(([id, g]) => [id, [g.low, g.mid, g.high].flatMap(h => rgb(h, eye)).concat(KEYS.map(k => g[k]))]),
  ),
  PALS = Object.fromEntries([...Object.entries(GRADES), ...Object.entries(SHOWN)].map(([id, g]) => [id, g.pal.flatMap(h => rgb(h, lit))])),
  VIVID_ROAD = rgb('#c86aff', lit);
const FADE = 0.3, // seconds from one colour to the next
  SWAP = 0.16; // and for a light show to go or come

/** What holds now, between two colours or two shows too. step: once a frame with what js/club-ui.js says ({tint, show, trip, ...}) */
export class Mood {
  constructor() {
    this.grade = new Float32Array(9 + KEYS.length);
    this.pal = new Float32Array(9);
    this.sheen = new Float32Array(4); // what the road is tinted with, and how much
    this.show = 'mirror';
    this.vivid = this.tint = this.own = this.beats = this.beat = this.drift = this.run = 0;
    this.in = 1; // the show in use: 0 gone, 1 there
    this.fresh = true;
  }
  step(c) {
    const dt = c.dt,
      k = this.fresh ? 1 : 1 - Math.exp((-4 * dt) / FADE),
      go = (a, b) => (Math.abs(b - a) < 0.004 ? b : a + (b - a) * k),
      g = GRADE[c.tint],
      mine = c.tint === 'plain' || c.tint === 'vivid' ? null : PALS[c.tint];
    this.fresh = false;
    if (this.show !== c.show) {
      this.in -= dt / SWAP;
      if (this.in <= 0 || c.trip + c.flow < 0.01) ((this.show = c.show), (this.in = Math.max(0, this.in)));
    } else this.in = Math.min(1, this.in + dt / SWAP);
    if (g) for (let i = 0; i < g.length; i++) this.grade[i] = this.tint ? go(this.grade[i], g[i]) : g[i];
    this.tint = go(this.tint, g ? 1 : 0);
    this.vivid = go(this.vivid, c.vivid);
    this.own = go(this.own, mine ? 1 : 0);
    const pal = mine || PALS[this.show];
    for (let i = 0; i < 9; i++) this.pal[i] = go(this.pal[i], pal[i]);
    const road = mine || (c.vivid ? VIVID_ROAD : null);
    if (road) for (let i = 0; i < 3; i++) this.sheen[i] = go(this.sheen[i], road[i]);
    this.sheen[3] = go(this.sheen[3], mine ? 0.3 : c.vivid ? 0.12 : 0);
    // flow state goes on where nitro stops: the same show, calmer, and never less than nitro gives
    const flow = c.flow * (c.soft ? 0.5 : 1);
    this.flow = flow;
    this.trip = Math.max(c.trip, 0.62 * flow) * this.in;
    this.road = Math.max(c.trip * 0.75, flow) * this.in;
    this.drift = (this.drift + dt * 0.05 * flow) % 1;
    const b = Math.sqrt(c.beat);
    if (b > this.beat + 0.3) this.beats = (this.beats + 1) % 840;
    this.beat = b;
  }
  /** Beats so far, moving on without a jump */
  get count() {
    return this.beats + 1 - this.beat;
  }
  get beams() {
    return SHOWN[this.show].beams * this.in;
  }
  get n() {
    return SHOWN[this.show].n;
  }
}

/** The light on the road itself (GROUND in kit.js reads it): before anything is drawn, c as for `Pipe.rave`. Exactly nothing without house mode */
export function onRoad(c) {
  const m = c?.mood;
  if (!m) return void (U.uRave.value.x = U.uRaveSheen.value.w = 0);
  U.uRaveSheen.value.fromArray(m.sheen);
  U.uRave.value.set(m.road > 0.004 && c.at ? m.road : 0, m.n, c.soft ? 0.25 : c.beat, c.soft ? c.phase * 0.5 : m.count);
  if (!c.at) return;
  U.uRaveAt.value.fromArray(c.at);
  U.uRaveLat.value = c.at[6];
  U.uRaveRun.value.set(c.at[4], c.at[5], c.phase, m.drift);
  U.uRaveCol.value.forEach((v, i) => v.fromArray(m.pal, i * 3));
}

// ---------------------------------------------------------------- the last pass
const v3 = () => new THREE.Vector3(),
  v4 = () => new THREE.Vector4();
/** Added to the uniforms of the last pass. uClub: vivid, nitro, folding and bending, and the beat (1 on it, falling to 0) */
export const houseUniforms = () => ({
  uClub: { value: v4() },
  uPhase: { value: 0 },
  uEcho: { value: null },
  uShow: { value: 0 },
  uTone: { value: [v3(), v3(), v3()] }, // the three colours of the show
  uMood: { value: v4() }, // whether these are the picture's own, flow, drift, beats
  uTint: { value: v4() }, // how much of the colour, warm, split, line
  uLow: { value: v4() }, // darkness, and where the middle lies
  uMid: { value: v4() }, // the middle, and how much of it all
  uHigh: { value: v4() }, // light, and what is left of a thing's own colour
  uInk: { value: v4() }, // contrast, ink, metal, glow
  uRed: { value: 0 },
});
export function houseValues(u, c) {
  const m = c.mood,
    g = m.grade,
    at = k => g[9 + KEYS.indexOf(k)];
  u.uClub.value.set(m.vivid, m.trip, c.soft ? 0 : 1, c.beat);
  u.uPhase.value = c.phase;
  u.uShow.value = m.n;
  u.uTone.value.forEach((v, i) => v.fromArray(m.pal, i * 3));
  u.uMood.value.set(m.own, m.flow, m.drift, m.count);
  u.uTint.value.set(m.tint, at('warm'), at('split'), at('line'));
  u.uLow.value.set(g[0], g[1], g[2], at('at'));
  u.uMid.value.set(g[3], g[4], g[5], at('mix'));
  u.uHigh.value.set(g[6], g[7], g[8], at('sat'));
  u.uInk.value.set(at('curve'), at('ink'), at('metal'), at('glow'));
  u.uRed.value = at('red');
}

const HUE = `vec3 hue(vec3 c,float a){ float k=.57735,s=sin(a),o=cos(a); return max(c*o+cross(vec3(k),c)*s+vec3(k)*dot(vec3(k),c)*(1.-o),0.); }
      vec3 rainbow(float x){ return .5+.5*cos(6.28318*(x+vec3(0.,.33,.67))); }`,
  LUM = 'vec3(.3,.59,.11)';
/** Round the three colours in `uTone`: 0, a third, two thirds */
const TONE = (name, list) =>
  `vec3 ${name}(float x){ x=fract(x)*3.; float f=smoothstep(0.,1.,fract(x)); return x<1.?mix(${list}[0],${list}[1],f):x<2.?mix(${list}[1],${list}[2],f):mix(${list}[2],${list}[0],f); }`;
export const HOUSE_HEAD = `
#ifdef HOUSE
      uniform vec4 uClub,uMood,uTint,uLow,uMid,uHigh,uInk; uniform vec3 uTone[3]; uniform float uPhase,uRed; uniform int uShow; uniform sampler2D uEcho; ${HUE}
      ${TONE('tone', 'uTone')}
      // the finished picture in one of the colours. e: how much of an edge is here, p: the pixel
      vec3 grade(vec3 c,vec2 v,vec2 p,float e,float tall){ vec3 g=sqrt(max(c,0.)); float L=dot(g,${LUM}),hi=max(g.r,max(g.g,g.b)),lo=min(g.r,min(g.g,g.b));
        L=clamp(L+uTint.y*(g.r-g.b)*(.35+L),0.,1.); L=mix(L,L*L*(3.-2.*L),uInk.x);
        float ch=smoothstep(.12,.55,hi-lo); L*=mix(1.,mix(.72,1.4,ch),uInk.w); // blacklight: what has no colour of its own goes dark
        if(uInk.y>0.){ float d=max(3.,floor(tall/200.)); vec2 q=mat2(.7071,.7071,-.7071,.7071)*p/d; L+=uInk.y*.15*(cos(q.x*6.2832)*cos(q.y*6.2832))*4.*L*(1.-L)*.8; }
        L+=uInk.z*.05*sin(L*15.)*smoothstep(.15,.4,L); L=clamp(L,0.,1.);
        vec3 r=L<uLow.w?mix(uLow.rgb,uMid.rgb,smoothstep(0.,1.,L/uLow.w)):mix(uMid.rgb,uHigh.rgb,(L-uLow.w)/(1.-uLow.w));
        vec3 o=mix(clamp(L+(g-dot(g,${LUM}))*uHigh.w,0.,1.),r,uMid.w);
        if(uTint.z>0.){ float w=smoothstep(.3,.78,v.y+(L-.3)*.5); vec3 sky=o*mix(vec3(.66,.8,1.22),vec3(1.16,.98,.84),w)+vec3(.24,.1,.07)*smoothstep(.5,.95,v.y)*(1.-L)*(1.-L); o=mix(o,min(sky,1.),uTint.z); }
        o=mix(o,uHigh.rgb,uTint.w*.55*e);
        float red=smoothstep(.16,.42,g.r-max(g.g*1.2,g.b*1.05))*smoothstep(.3,.62,g.r); o=mix(o,vec3(g.r,g.g*.5,g.b*.5),red*uRed);
        return o*o; }
#endif
`;
// where: how far from the road ahead, 0 in the middle; below it the road comes towards you, so there it reaches further
export const HOUSE_BEND = `
#ifdef HOUSE
        vec2 hq=v-.5; float wide=res.x/res.y, far=length(hq*vec2(min(wide,1.9)*.62,hq.y<0.?.6:1.05)), trip=smoothstep(.15,.5,far)*uClub.y;
        float beatAt=fract(uMood.w), ripple=far-.1-beatAt*.85;
        if(uShow==0) u+=normalize(hq+1e-5)*sin(far*26.-uPhase*9.)*.008*trip*uClub.z*(.5+.5*uClub.w);
        else if(uShow==1) u+=vec2(sin(v.y*10.+uPhase*1.1)+.6*sin(v.y*17.-uPhase*.8+v.x*6.),cos(v.x*13.-uPhase*.9)+.6*sin(v.x*8.+v.y*9.+uPhase*.7))*.0085*trip*uClub.z;
        else if(uShow==5) u+=normalize(hq+1e-5)*sin(ripple*55.)*exp(-ripple*ripple*90.)*.013*trip*uClub.z;
#endif
`;
export const HOUSE_LIGHT = `
#ifdef HOUSE
        vec3 ghost=vec3(0.); float edge=0.;
        if(trip>.003){
          // the edges fold into six mirrors that turn slowly
          if(uShow==0){ float an=atan(hq.y,hq.x*wide)+uPhase*.22, cut=1.0472; an=abs(mod(an,cut)-cut*.5)-uPhase*.22; vec2 fu=.5+vec2(cos(an)/wide,sin(an))*length(hq*vec2(wide,1.))*.82;
            vec3 fold=texture2D(t,clamp(fu,.01,.99)).rgb; c=mix(c,min(fold,vec3(6.)),smoothstep(.34,.66,far)*.62*uClub.y*uClub.z); }
          // every light comes apart: the picture again at seven sizes, each in the next colour
          if(uShow==2){ for(int i=0;i<7;i++){ float k=float(i)/6.; vec3 x=max(min(texture2D(t,clamp(u-hq*(k-.35)*.2*trip,.002,.998)).rgb,vec3(3.))-.16,0.); ghost+=dot(x,${LUM})*tone(k*.667+uMood.z); } ghost*=.62*trip; c*=1.-.5*trip; }
          c=max(c,texture2D(uEcho,v).rgb*trip*.9); }
        if(uMood.y>.003){ float fl=uMood.y*smoothstep(.16,.6,far)*(.4+.6*uClub.z); vec3 l5=vec3(0.); for(int i=0;i<8;i++) l5+=max(texture2D(b,u-hq*(float(i)+.5)*.045).rgb-.1,0.); c+=min(l5/8.,vec3(1.5))*.85*fl; }
        if(uTint.x*uTint.w>.003){ vec2 px=1.1/res; vec4 x=vec4(dot(texture2D(t,u+vec2(px.x,0.)).rgb,${LUM}),dot(texture2D(t,u-vec2(px.x,0.)).rgb,${LUM}),dot(texture2D(t,u+vec2(0.,px.y)).rgb,${LUM}),dot(texture2D(t,u-vec2(0.,px.y)).rgb,${LUM})); x=sqrt(x/(x+.35)); edge=smoothstep(.07,.3,abs(x.x-x.y)+abs(x.z-x.w)); }
#endif
`;
export const HOUSE_COLOUR = `
#ifdef HOUSE
        if(uTint.x>0.) c=mix(c,max(grade(c,v,gl_FragCoord.xy,edge,res.y)-vec3(.012,.008,.03)*(1.-l),0.),uTint.x);
        if(trip>.003){
          float l3=dot(c,${LUM}), own=uMood.x, turn=uMood.z;
          if(uShow==0){ vec3 h0=hue(c,sin(far*7.-uPhase*2.4)*2.1*trip), rb=rainbow(far*1.1-uPhase*.45); if(own>0.){ h0=mix(h0,c,own); rb=mix(rb,tone(far*1.1-uPhase*.45)*.85,own); } c=h0;
            c=mix(c,l3*rb*1.9+c*.25,.42*trip);
            float ring=exp(-pow((far-(1.-uClub.w)*.85)*8.,2.)); c*=1.+.55*ring*trip*uClub.z; }
          else if(uShow==1){ // oil on water: slow pools with a bright rim
            vec2 z=hq*vec2(wide,1.)*3.4; z+=.75*vec2(sin(z.y*1.6+uPhase*.5),cos(z.x*1.4-uPhase*.42)); z+=.5*vec2(sin(z.y*2.7-uPhase*.33),cos(z.x*2.3+uPhase*.37));
            float n=.5+.25*(sin(z.x*1.35)+cos(z.y*1.5)), rim=1.-smoothstep(0.,.16,abs(fract(n*3.5)-.5)); vec3 oil=tone(n*1.6+turn);
            c=mix(c,l3*oil*2.1+c*.28,.72*trip)+oil*(.035+.085*rim)*trip; }
          else if(uShow==2) c=min(c+film(ghost),1.);
          else if(uShow==3){ // a mirrorball's spots, drifting round and out
            float an=atan(hq.y,hq.x*wide)/6.28318+uPhase*.012; for(int i=0;i<2;i++){ float fi=float(i),N=i==0?15.:24.; vec2 z=vec2(fract(an+fi*.37)*N,log(far+.02)*(N*.17)-uPhase*(.22+.1*fi)+fi*3.3), id=floor(z), f=fract(z)-.5; f+=(vec2(h(id+3.),h(id+9.))-.5)*.3; float a=h(id+17.); if(a<.35) continue;
              float k=smoothstep(.34,.2,length(f*vec2(1.,1.15)))*(.6+.4*sin(uPhase*1.3+a*40.))*(i==0?1.:.6)*trip; vec3 w=tone(a*3.+turn); c+=c*w*k*1.5+w*k*.17; } c=min(c,1.); }
          else if(uShow==4){ // a tunnel of lines, all the way out
            vec2 g=abs(hq)*vec2(min(wide,1.9)*.56,1.); float m=max(max(g.x,g.y),.02), side=step(g.y,g.x), z=.55/m+uPhase*1.5, w=.55/(m*m)/res.y, x=(side>.5?hq.y/m:hq.x*min(wide,1.9)*.56/m)*3., y=abs(fract(z)-.5), xd=abs(fract(x+.5)-.5), wx=3./(m*res.y);
            float line=smoothstep(w*1.7,0.,.5-y)+.55*smoothstep(wx*1.5,0.,xd), halo=exp(-(.5-y)/(w*6.))*.3+exp(-xd/(wx*6.))*.16; c=mix(c,c*mix(vec3(1.),tone(turn),.35),trip); c=min(c+tone(floor(z)*.31+turn)*(line*.6+halo)*trip*(.8+.2*uClub.w),1.); }
          else if(uShow==5){ float ring=exp(-ripple*ripple*260.)+.5*exp(-pow(ripple+.1,2.)*420.)+.28*exp(-pow(ripple+.19,2.)*520.); ring*=1.-.55*beatAt; vec3 w=tone(floor(uMood.w)*.3333+far*.35+turn);
            c=mix(c,l3*w*1.7+c*.35,.4*trip); c=min(c+(c*1.5+.3)*w*ring*trip,1.); }
          else { float an=atan(hq.y+.02,hq.x*wide), k=(.5+.5*sin(an*11.+uPhase*.31))*(.55+.45*sin(an*7.-uPhase*.23+1.))+.35*(.5+.5*sin(an*23.-uPhase*.4)); k=smoothstep(.3,.95,k)*(.35+.65*smoothstep(-.3,.12,hq.y))*(1.15-far*.6);
            vec3 w=tone(.08+far*.5+turn); c=mix(c,c*(.55+w*.7),.3*trip); c=1.-(1.-min(c,1.))*(1.-min(w*k*.72*trip,.8)); }
        }
        if(uMood.y>.003){ // flow: threads of light going by, far out
          float fl=uMood.y*smoothstep(.2,.55,far)*(.3+.7*uClub.z), a=atan(hq.y,hq.x*wide)/6.28318*84., id=floor(a), k=h(vec2(id,7.)), f=fract(k*9.+uPhase*(.35+.3*k)-log(far+.02)*.55);
          float thread=smoothstep(.5,.1,abs(fract(a)-.5))*smoothstep(0.,.35,f)*smoothstep(1.,.5,f)*step(.45,k); c+=(1.-min(c,1.))*tone(k*5.+uMood.z)*thread*.24*fl; }
        if(uClub.x>0.){ float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),l4=dot(c,vec3(.3,.59,.11));
          // the pale colours gain more than those that are strong already; darkness leans to violet, light to rose
          vec3 w=max(mix(vec3(l4),c,1.+(.72-.3*(hi-lo))*uClub.x),0.); w*=1.+.24*uClub.x; float lw=min(dot(w,vec3(.3,.59,.11)),1.); w*=mix(1.,lw*(3.-2.*lw),.3*uClub.x);
          c=w+uClub.x*(vec3(.004,.0,.03)*(1.-l4)*(1.-l4)+vec3(.022,.004,.016)*l4*(1.-l4)*4.); }
#endif
`;

/** The trails: what shone in the last picture, a little larger, in the next colour */
export const echoPass = pass =>
  pass(
    `uniform sampler2D t,e; uniform vec4 k; uniform float wide; ${HUE}
      void main(){ vec2 q=v-.5; q.x*=wide; q=mat2(cos(k.z),sin(k.z),-sin(k.z),cos(k.z))*q*k.y; q.x/=wide;
        vec3 n=texture2D(t,v).rgb,o=texture2D(e,q+.5).rgb; if(!(n.r<=1e9&&n.g<=1e9&&n.b<=1e9)) n=vec3(0.); n=min(n,vec3(2.2)); n*=smoothstep(.3,1.1,max(n.r,max(n.g,n.b)));
        gl_FragColor=vec4(max(n,hue(o,k.w)*k.x-.002),1.); }`,
    { t: { value: null }, e: { value: null }, k: { value: new THREE.Vector4() }, wide: { value: 1 } },
  );

const BEAMS = 20;
/** Lasers from two rigs over the road ahead. One draw call, and only while nitro burns; the wet road shows them too */
export function lasers() {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const id = new Float32Array(BEAMS);
  for (let i = 0; i < BEAMS; i++) id[i] = i;
  g.setAttribute('id', new THREE.InstancedBufferAttribute(id, 1));
  g.instanceCount = BEAMS;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        ...U,
        uOn: { value: 0 },
        uSwing: { value: 0 },
        uHit: { value: 0 },
        uRig: { value: new THREE.Vector2(8, 11) },
        uOwn: { value: 0 },
        uTone: { value: [v3(), v3(), v3()] },
      },
      vertexShader: `attribute float id; uniform float uOn,uSwing,uOwn; uniform vec3 uTone[3]; uniform vec2 uRig; varying float x,y,far; varying vec3 col; ${GLSL} ${TONE('tone', 'uTone')}
    void main(){ float side=mod(id,2.)<.5?-1.:1., n=floor(id*.5)/${BEAMS / 2 - 1}.; x=position.x; y=position.y;
      // a fan that opens and shuts, each rig the mirror of the other
      float open=.35+.3*sin(uSwing*1.3), a=(n-.5)*2.*open*1.5+side*.25*sin(uSwing*.7), up=.2+.34*(.5+.5*sin(uSwing+n*3.1+side));
      vec3 o=vec3(side*uRig.x,uRig.y,0.), d=normalize(vec3(sin(a)*1.3-side*.15,up,cos(a)*.9)); vec3 p=(modelMatrix*vec4(o+d*y*95.,1.)).xyz, dw=normalize((modelMatrix*vec4(d,0.)).xyz);
      far=length(p-cameraPosition); vec3 s=normalize(cross(dw,p-cameraPosition)); p+=s*x*max(.07,far*.0016*uPx)*(1.+y);
      col=.5+.5*cos(6.28318*(n*.5+uSwing*.11+side*.12+vec3(0.,.33,.67))); if(uOwn>0.) col=mix(col,sqrt(tone(n*.9+uSwing*.06+side*.08)),uOwn); col=mix(col,vec3(1.),.08); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `precision highp float; uniform float uOn,uHit; varying float x,y,far; varying vec3 col; ${GLSL}
    void main(){ float a=(1.-x*x)*(1.-y)*smoothstep(3.,22.,far)*uOn*(.55+.45*uHit); gl_FragColor=vec4(col*col*a*4.2,1.); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 45;
  m.visible = false;
  return m;
}
