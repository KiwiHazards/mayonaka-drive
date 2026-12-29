// The marks a car's life leaves on its paint (js/history.js says how much): stone chips on the nose, scratches along the sill,
// scuffed corners, a panel that does not quite match. One more layer in the car's own paint shader: no new geometry, textures
// or draw calls. It goes in just before the light is worked out, after any other layer put there before it, so it lies on top
// of paint (and whatever is stuck to it). Seeded by the car, so it looks the same every time. Only mode 7 (paint) is touched.
import { THREE } from './kit.js';

/** Where the front door's shut lines are, z along the car (js/fleet.js SPEC; the coupe: js/cars.js) */
const DOOR = {
  momo: [-0.74, 0.38],
  tsubame: [-0.56, 0.62],
  royale: [-0.66, 0.55],
  kagero: [-0.62, 0.58],
  suisei: [-0.66, 0.52],
  raiden: [-0.6, 0.6],
  gekko: [-0.86, 0.4],
  shuten: [-0.5, 0.62],
  hannya: [-0.84, 0.36],
  kaguya: [-0.78, 0.36],
  hakobi: [-1.28, -0.1],
  shirakaba: [-0.68, 0.45],
  shinkiro: [-0.95, 0.36],
};
const ANCHOR = 'vec3 spec,amb=';
const UNIFORMS = 'uniform vec4 uMarks, uPanels, uShape; uniform float uSill;\n';
const FUNCTIONS = /* glsl */ `
// a small fleck of bare primer: returns how much of this pixel it covers
float chipAt(vec3 p,float cell,float odds,float px,float seed){
  vec3 q=p/cell,id=floor(q); float h=h21(id.xz+id.y*17.13+seed); if(h>odds) return 0.;
  vec3 c=id+.3+.4*vec3(h21(id.xy+seed+1.7),h21(id.yz+seed+4.1),h21(id.zx+seed+9.3));
  float r=cell*(.16+.2*h21(id.xz+seed+2.9)),d=length((q-c)*cell*vec3(1.,1.25,1.))+(vnoise(p.xz*260.+p.y*190.)-.5)*r*.7;
  return smoothstep(r+px,r-px,d)*(1.-smoothstep(r*.7,r*2.2,px)); }
`;
const WEAR = /* glsl */ `if((mode==7.||(mode==0.&&k==0.))&&uMarks.x+uMarks.y+uMarks.z+uPanels.x>0.){
    float paint=mode==7.?1.:0.; // chips and panels on paint only; scratches and scuffs on black trim too
    float zf=uShape.x,zr=uShape.y,hw=uShape.z,seed=uMarks.w,px=max(length(fwidth(vO))*.6,1e-4),side=vO.x<0.?0.:1.;
    float flank=smoothstep(hw*.72,hw*.8,abs(vO.x)), lum=dot(alb,vec3(.3,.55,.15));
    // a panel that was replaced: the right colour, very nearly
    float z=vO.z,y=vO.y,near=0.;
    float a=uShape.w,b=uPanels.w, belt=1.-smoothstep(.9,.93,y), over=step(uSill+.13,y); // the sill under it stays
    float fender=step(zf+.16,z)*step(z,a)*smoothstep(hw*.6,hw*.64,abs(vO.x))*belt*over;
    float door=step(a,z)*step(z,b)*flank*belt*over, quarter=step(b,z)*step(z,zr-.14)*flank*belt*over;
    float bonnet=step(zf+.14,z)*step(z,uPanels.z)*(1.-step(hw*.7,abs(vO.x)))*step(.55,y)*step(.6,N.y);
    float bits=uPanels.x;
    near+=fender*mod(floor(bits/(1.+side)),2.)+door*mod(floor(bits/(4.+4.*side)),2.)+quarter*mod(floor(bits/(16.+16.*side)),2.)+bonnet*mod(floor(bits/64.),2.);
    near=min(near,1.)*paint;
    // weather takes the shine off the flat tops, but not off a new panel
    gloss*=1.-.3*uMarks.x*smoothstep(.45,.9,N.y)*(1.-near)*paint;
    alb=mix(alb,alb*mix(vec3(.5,.52,.58),vec3(.77,.78,.8),smoothstep(.12,.45,lum))+vec3(.006),near); gloss*=1.-.45*near;
    vec3 primer=mix(vec3(.3,.29,.28),vec3(.17,.155,.14),smoothstep(.12,.45,lum));
    float chips=0.;
    if(uMarks.x>0.){ // stones: the nose, the front of the bonnet, behind the front wheels
      float nose=(1.-smoothstep(zf+.08,zf+.55,z))*step(.34,y), sill=smoothstep(a-.3,a,z)*(1.-smoothstep(a+.1,a+.8,z))*flank*(1.-smoothstep(.36,.56,y));
      float odds=uMarks.x*(nose*nose*.2+sill*.16+.005)*(1.-near)*paint;
      chips=chipAt(vO,.023,odds,px,seed); chips=max(chips,chipAt(vO+.017,.042,odds*.5,px,seed+31.));
    }
    float scratch=0.,dull=0.;
    if(uMarks.y>0.&&flank>0.){ // the sill: a few long fine lines, each side its own
      float low=uSill+.05;
      // in threes: one kerb or post leaves a few lines close together
      for(int i=0;i<9;i++){
        float fi=float(i),g=floor(fi/3.); if(fi>=uMarks.y*9.) break;
        float r1=h11(seed+g*7.31+side*3.7),r2=h11(seed+g*3.17+side*9.1+5.),r3=h11(seed+g*5.53+side*1.3+11.),r4=h11(seed+fi*9.77+side*2.1+17.);
        float z0=mix(a-.2,b-.2,r1)+.2*r4,len=.14+.3*r2+.12*r4,t=(z-z0)/len; if(t<0.||t>1.) continue;
        float line=low+.25*r3+(fi-g*3.-1.)*.019+(r2-.5)*.09*(t-.5);
        float w=.0036*sqrt(sin(t*3.14159))+.0006,d=abs(y-line),broken=smoothstep(.14,.42,vnoise(vec2(z*55.,fi*3.+seed)));
        scratch=max(scratch,smoothstep(w+px,max(0.,w-px),d)*clamp(w*1.8/px,0.,1.)*broken*(.55+.45*r4));
        dull=max(dull,(1.-smoothstep(.006,.035,d))*sin(t*3.14159)*.7);
      }
      scratch*=flank*(1.-near); dull*=flank*(1.-near);
    }
    float scuff=0.;
    if(uMarks.z>0.){ // a corner that has met a post: short grey drags on the bumper's end
      float fz=h11(seed+21.)<.6?zf:zr, sx=h11(seed+33.)<.5?-1.:1.;
      for(int i=0;i<2;i++){
        float cz=i==0?fz:(fz==zf?zr:zf), cx=(i==0?sx:-sx)*(hw-.1), amt=i==0?uMarks.z:uMarks.z-.55; if(amt<=0.) continue;
        vec2 q=vec2((abs(z-cz)+abs(vO.x-cx)*.8)/(.2+.22*amt),(y-.43-.02*(vO.x-cx))/.085);
        float env=1.-smoothstep(.45,1.,length(q)); if(env<=0.) continue;
        float n=vnoise(vec2((z+vO.x)*11.+seed,y*120.+(z+vO.x)*14.)), m=vnoise(vec2((z-vO.x)*27.,y*260.+seed));
        float grain=1.-smoothstep(.004,.014,px);
        scuff=max(scuff,env*mix(.3,smoothstep(.5,.72,n*.7+m*.3),grain)*min(1.,.5+amt));
      }
    }
    vec3 bare=lum>.22?vec3(.2,.19,.18):vec3(.34,.33,.32);
    alb=mix(alb,mix(alb,bare,.35),dull*.4); gloss*=1.-.35*dull;
    alb=mix(alb,bare,scuff*.85); gloss*=1.-.7*scuff;
    alb=mix(alb,lum>.22?vec3(.11,.1,.1):vec3(.55,.53,.5),scratch*.9); gloss*=1.-.7*scratch;
    alb=mix(alb,primer,chips); gloss*=1.-.85*chips;
  }
  `;

/** Teaches one car material to show wear. Returns its uniforms. */
function wearable(m) {
  if (m.uniforms.uMarks) return m.uniforms;
  if (!m.fragmentShader.includes(ANCHOR)) throw new Error('wear patch no longer matches kit.js');
  m.fragmentShader = m.fragmentShader
    .replace(ANCHOR, () => WEAR + ANCHOR)
    .replace('void main(){', () => UNIFORMS + FUNCTIONS + 'void main(){');
  Object.assign(m.uniforms, {
    uMarks: { value: new THREE.Vector4() },
    uPanels: { value: new THREE.Vector4() },
    uShape: { value: new THREE.Vector4() },
    uSill: { value: 0.17 },
  });
  m.needsUpdate = true;
  return m.uniforms;
}

/**
 * Show wear w (history.js wearOf) on a car's outer skin, or take it off (no w). id: the model, S: its Shell.
 * A material that never wore anything is left exactly as built.
 */
export function showWear(skin, w, id, S) {
  if (!w && !skin.uniforms.uMarks) return;
  const u = wearable(skin);
  if (!w) {
    u.uMarks.value.set(0, 0, 0, 0);
    u.uPanels.value.set(0, 0, 0, 0);
    return;
  }
  const [a, b] = DOOR[id] || DOOR.royale;
  u.uMarks.value.set(w.chips, w.sill, w.scuff, w.seed);
  u.uPanels.value.set(w.panels, 0, S.g.zb[0] - 0.14, b);
  u.uShape.value.set(S.ZF, S.ZR, S.W(0), a);
  u.uSill.value = S.sill;
}
