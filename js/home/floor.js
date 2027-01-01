// The floor of your own garage and the wet street behind its shutters, as one mirror. uv is the place in the room (x, z).
import { THREE, U, GLSL } from '../kit.js';
import { FAR, NEAR, PITCH, DISC, TABLE } from './plan.js';
import { PIER, OUT } from './shell.js';

const f = v => v.toFixed(3);
export function floorMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      uRefl: { value: null },
      uRefOn: { value: 1 },
      uReflMat: { value: new THREE.Matrix4() },
      uSpin: { value: 0 },
      uDisc: { value: 0 }, // 1: there is a turntable
      uLook: { value: 0 },
      uN: { value: 1 }, // how many arches
      uShake: { value: 0 }, // a train is passing: rings on the puddles
      uCars: { value: Array.from({ length: 7 }, () => new THREE.Vector4(0, 0, 0, 0)) }, // x, z, turn, how dark it is under it
    },
    vertexShader:
      'varying vec3 vP; varying vec2 vU; void main(){ vU=uv; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: `precision highp float; varying vec3 vP; varying vec2 vU; uniform sampler2D uRefl; uniform float uRefOn,uSpin,uDisc,uLook,uN,uShake; uniform vec4 uCars[7]; uniform mat4 uReflMat; ${GLSL}
    float band(float x,float c,float w){ float f=fwidth(x)*.75; return 1.-smoothstep(w-f,w+f,abs(x-c)); }
    float fill(float d){ float f=fwidth(d)*.75; return 1.-smoothstep(-f,f,d); }
    float cloud(vec2 p){ return vnoise(p)*.55+vnoise(p*2.1+7.)*.3+vnoise(p*4.3+3.)*.15; }
    // rings from a drop that falls at c now and then
    float drop(vec2 q,vec2 c,float every){ float t=fract(uTime/every+c.x*.37),r=length(q-c); float w=t*every*.55; return sin((r-w)*46.)*exp(-abs(r-w)*9.)*exp(-t*every*1.1)*step(r,1.2); }
    void main(){ if(uMirror>.5) discard; vec2 q=vU; vec3 I=vP-cameraPosition; float dist=length(I); vec3 V=-I/dist,N=vec3(0.,1.,0.);
      float n1=cloud(q*.7),n2=vnoise(q*4.2+3.),n3=vnoise(q*31.); vec2 rn=vec2(vnoise(q*3.1)-.5,vnoise(q.yx*2.7+9.)-.5); float fres=pow(1.-clamp(V.y,0.,1.),3.);
      vec3 alb,em=vec3(0.); float shine,rough,gloss=.5,wave=0.;
      float W=uN*${f(PITCH / 2)}, ax=mod(q.x+W,${f(PITCH)})-${f(PITCH / 2)}; // across the arch, 0 in its middle
      bool out_=q.y<${f(FAR - 0.12)};
      if(out_){ // the lane: asphalt with rain standing in it
        float pud=smoothstep(.46,.6,cloud(q*vec2(.55,1.1)+2.)); alb=vec3(.045,.045,.055)*(.7+.5*n1+.35*n3); alb*=1.-.55*pud;
        shine=mix(.16,.62,pud)+.4*fres; rough=mix(.75,.12,pud); float kerb=step(q.y,${f(OUT + 1.05)}); alb=mix(alb,vec3(.1,.095,.1)*(.8+.3*n2)*(1.-.8*max(band(mod(q.x,.6),0.,.012),band(mod(q.y,.6),0.,.012))),kerb);
        float ln=band(q.y,${f(FAR - 0.9)},.055); alb=mix(alb,vec3(.5),ln*.7*step(.3,n2)); }
      else if(uLook<.5){ // damp concrete, patched, with puddles
        float pud=smoothstep(.52,.6,cloud(q*.62+5.)+.1*smoothstep(1.2,.2,length(q-vec2(-1.75,3.7)))); float damp=smoothstep(.36,.6,cloud(q*.62+5.));
        alb=vec3(.15,.135,.125)*(.55+.55*n1+.22*n2+.16*n3); float slab=max(band(mod(q.x+1.,2.45),1.2,.012),band(mod(q.y+.4,2.6),1.3,.012)); alb*=1.-.7*slab;
        float cr=abs(cloud(q*1.3+11.)-.5); alb*=1.-.6*(1.-smoothstep(.0,.012,cr))*step(.45,n1); float oil=smoothstep(.6,.75,cloud(q*1.1+31.)); alb*=1.-.6*oil;
        alb*=1.-.45*damp-.25*pud; shine=mix(.05+.1*damp,.62,pud)+.3*fres; rough=mix(.85,.07,pud); gloss=.15+.6*pud;
        wave=pud*(drop(q,vec2(-.55,2.35),2.6)+drop(q,vec2(1.25,-.6),3.7)+drop(q,vec2(-1.2,-4.4),4.3)); wave+=pud*uShake*sin(length(q-vec2(.3,1.))*60.-uTime*30.)*.35; }
      else if(uLook<1.5){ // sealed grey with yellow lines
        alb=vec3(.19,.2,.215)*(.86+.18*n1+.06*n3); shine=.13+.5*fres; rough=.3+.25*n1; float worn=.55+.45*smoothstep(.2,.5,n2*.6+n3*.4);
        float ln=max(band(abs(ax),1.55,.045)*step(q.y,-.5),band(q.y,-.5,.045)*step(abs(ax),1.6)); alb=mix(alb,vec3(.72,.5,.06),ln*worn);
        float tr=max(band(ax,.72,.1),band(ax,-.72,.1))*step(q.y,-.6)*(.3+.6*n2); alb*=1.-.4*tr; }
      else if(uLook<2.5){ // green epoxy, deep and glossy
        alb=vec3(.03,.155,.105)*(.9+.14*n1); shine=.24+.62*fres; rough=.13+.12*n1; gloss=.75;
        float ln=max(band(abs(ax),1.6,.05)*step(q.y,-.4),band(q.y,-.4,.05)*step(abs(ax),1.65)); float walk=band(abs(q.y-.95),.62,.035); alb=mix(alb,vec3(.75,.76,.72),max(ln,walk));
        float hz=step(.5,fract((q.x+q.y)*1.8)); alb=mix(alb,mix(vec3(.02),vec3(.75,.52,.05),hz),band(q.y,${f(FAR + 0.55)},.16)); }
      else if(uLook<3.5){ // chequered
        vec2 t=q/.62; vec2 id=floor(t),fr=fract(t); float ch=mod(id.x+id.y,2.); float h=h21(id+3.); float j=max(max(band(fr.x,0.,.012),band(fr.x,1.,.012)),max(band(fr.y,0.,.012),band(fr.y,1.,.012)));
        vec3 a=vec3(.5,.45,.36)*(.88+.16*h),b=vec3(.022,.02,.028)*(.8+.6*h); float vein=smoothstep(.03,.0,abs(cloud(q*1.7+h*9.)-.5)); a*=1.-.2*vein; b+=vein*.045;
        alb=mix(b,a,ch)*(1.-.6*j); shine=mix(.32,.15,ch)+.55*fres; rough=.1+.1*h; gloss=.7; }
      else { // black stone with brass let into it
        float vein=smoothstep(.022,.0,abs(cloud(q*.9+vec2(n2*.25,4.))-.5))*(.35+.65*n1); alb=vec3(.012,.013,.022)*(.8+.5*n1)+vein*vec3(.11,.1,.1); shine=.36+.6*fres; rough=.05; gloss=.9;
        float r0=length(q-vec2(${f(TABLE[0])},${f(TABLE[1])})); float br=band(abs(ax),2.0,.018); br=max(br,band(q.y,-.45,.018)); br=max(br,uDisc*max(band(r0,3.35,.02),band(r0,3.5,.008)));
        float an=atan(q.y-${f(TABLE[1])},q.x); br=max(br,uDisc*band(mod(an+.1309,.2618)*r0,.1309*r0,.01)*step(3.5,r0)*step(r0,4.1)); br=max(br,uDisc*band(r0,4.1,.012)); br*=1.-step(r0,${f(DISC)})*uDisc;
        alb=mix(alb,vec3(.62,.4,.13),br); }
      if(!out_){
        // the turntable
        vec2 d0=q-vec2(${f(TABLE[0])},${f(TABLE[1])}); float r=length(d0);
        if(uDisc>.5&&r<${f(DISC + 0.25)}){ float a=uSpin; vec2 t=mat2(cos(a),-sin(a),sin(a),cos(a))*d0; float an=atan(t.y,t.x);
          float disc=fill(r-${f(DISC)}); float seam=max(band(mod(an*12./6.2832,1.)*r,0.,.012),max(band(r,1.3,.014),band(r,2.35,.014)));
          float tread=max(step(.72,fract((t.x+t.y)*8.))*step(.35,fract((t.x-t.y)*8.)),step(.72,fract((t.x-t.y)*8.+.5))*step(.35,fract((t.x+t.y)*8.+.5)))*smoothstep(24.,8.,dist);
          vec3 steel=mix(vec3(.05,.052,.066)*(1.+.7*tread),vec3(.6,.39,.13),max(band(r,2.55,.05),seam*.8)); alb=mix(alb,steel,disc); shine=mix(shine,.3+.4*fres,disc); rough=mix(rough,.12+.2*tread,disc);
          alb*=1.-.9*band(r,${f(DISC + 0.03)},.03); em+=vec3(1.,.82,.5)*band(r,${f(DISC + 0.11)},.022)*1.7; }
        // the rail the shutters come down on
        float sill=band(q.y,${f(FAR + 0.02)},.1); alb=mix(alb,vec3(.16,.17,.19),sill); shine=mix(shine,.3,sill);
        // darker where walls and piers stand
        float edge=min(${f(PITCH / 2 - PIER / 2)}-abs(ax),9.); float wall=min(W-${f(PIER / 2)}-abs(q.x),${f(NEAR)}-q.y);
        float ao=smoothstep(-.1,1.1,wall); ao=min(ao,smoothstep(-.1,.7,length(vec2(max(edge,0.),max(abs(q.y+.4)-.55,0.))))); alb*=.3+.7*ao;
        // and under the cars
        for(int i=0;i<7;i++){ vec4 c=uCars[i]; if(c.w<=0.) continue; vec2 p=q-c.xy; float s=sin(c.z),k=cos(c.z); p=vec2(p.x*k-p.y*s,p.x*s+p.y*k); vec2 e=abs(p)-vec2(.62,1.85); float o=length(max(e,0.))+min(max(e.x,e.y),0.); alb*=1.-c.w*(1.-smoothstep(-.35,.45,o)); } }
      vec3 spec,l=mix(uAmb[1],uAmb[0],.9)+lampLight(vP,N,V,gloss,spec); l=l/(1.+.22*max(l.r,max(l.g,l.b))); vec3 col=alb*l+min(spec,vec3(1.6))*.05*gloss+em;
      vec4 rp=uReflMat*vec4(vP,1.); vec2 ru=rp.xy/rp.w+rn*.012*min(1.,6./dist)*(.4+rough)+wave*.012; float dn=h21(gl_FragCoord.xy+fract(uTime)*17.); vec3 rc=vec3(0.); float tw=0.;
      for(int i=0;i<9;i++){ float t_=(float(i)+dn)/9.*2.-1.; float w=1.-abs(t_)*.75; vec2 o=vec2((h21(vec2(float(i),dn))-.5)*.02,t_*.085)*rough; rc+=min(texture2D(uRefl,clamp(ru+o,.001,.999)).rgb,vec3(7.))*w; tw+=w; }
      rc/=tw; if(uRefOn<.5) rc=vec3(.05,.045,.055);
      col+=rc*min(shine,.95); gl_FragColor=vec4(col,1.); }`,
  });
}
