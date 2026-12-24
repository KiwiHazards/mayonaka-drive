// How the gutters of the pass look (their rules: js/gutter.js), all in one place so that other weather can lie beside them.
// The open drain is drawn into the road's own surface, so nothing lies a centimetre over anything: pale concrete lips, a dark
// bed with water running in it, an iron grate at each end, and painted arrows on the way in from either side. Small amber
// studs on the road's side of it light up in the headlamps and trace the bend before you are in it.
import { GUTTERS, WIDE, EDGE } from '../gutter.js';
import { path, half } from '../passroad.js';

const g = x => x.toFixed(2),
  LEAD = 36; // metres of arrows before an end

/** For the surface of the pass's road: s, lat, al, w, alb, paint, vP, n1 and n2 are road.js's own */
export const SURFACE = `float drain=0., bare=0.; {
  ${GUTTERS.map(q => {
    const d = `(w-al)`, // metres in from the edge of the road
      c = `(w-al-${g(EDGE)})`; // from the channel's middle
    return `if(${q.side > 0 ? 'lat>0.' : 'lat<0.'} && s>${g(q.from - LEAD)} && s<${g(q.to + LEAD)}){
      float in_=step(${g(q.from)},s)*step(s,${g(q.to)}), c=${c};
      float bed=band(c,0.,${g(WIDE / 2)})*in_, lip=(band(c,${g(WIDE / 2 + 0.07)},.07)+band(c,${g(-WIDE / 2 - 0.07)},.07))*in_;
      alb=mix(alb,vec3(.66,.6,.5)*(.8+.4*n2)*(.75+.25*step(.12,fract(s/1.1))),min(lip,1.)); paint*=1.-min(bed+lip,1.); bare=max(bare,min(bed+lip,1.));
      alb=mix(alb,vec3(.006,.007,.01),bed);
      float run=c+.1*sin(s*1.7)+.06*sin(s*4.3); drain=max(drain,bed*(.55+.45*band(run,0.,.13)));
      // the shine on the water: broken, and brighter where it is wet out
      alb+=vec3(.3,.42,.62)*(1.+.6*uRain)*bed*band(run,.02,.05)*step(.35,h21(vec2(floor(s*3.),7.)));
      float end_=max(step(s,${g(q.from + 1.7)}),step(${g(q.to - 1.7)},s))*bed; alb=mix(alb,vec3(.5,.42,.36),end_*step(fract(s/.28),.4)); drain*=1.-end_*.7;
      float up=step(s,${g(q.from)}), dn=step(${g(q.to)},s), t=up*(s+abs(c)*2.4)+dn*(s-abs(c)*2.4);
      float arrow=(up+dn)*step(abs(c),.42)*step(fract(t/7.),.17)*step(up>.5?${g(q.from - LEAD + 3)}:${g(q.to + 2)},s)*step(s,up>.5?${g(q.from - 2)}:${g(q.to + LEAD - 3)});
      alb=mix(alb,vec3(1.25,1.08,.6),arrow*(.75+.25*n2)); paint=max(paint,arrow*.7);
    }`;
  }).join('\n  ')}
}`;
/** After road.js has its puddles: the water in the channel mirrors the lamps, rain or not */
export const WET = 'pud=max(pud,drain); wet=max(wet,drain*.9);';

/** Where neither snow nor leaves may lie (js/road.js, def.bare): the water carries them off */
export const BARE = 'bare';

/** The studs. shine: the reflector chunks of districts/pass.js */
export function studs(shine) {
  for (const q of GUTTERS)
    for (let s = q.from; s <= q.to + 0.1; s += (q.to - q.from) / Math.round((q.to - q.from) / 4.5)) {
      const lat = q.side * (half(s, q.side) - EDGE - WIDE / 2 - 0.2),
        m = shine.at(s).at(path.frame(s, lat, 0)),
        end = s < q.from + 1 || s > q.to - 1;
      // amber along it, red at the two ends: where to be out of it
      m.set(end ? '#ff4a30' : '#ffb03a', 4.5).box(0, 0.015, 0, 0.14, 0.085, 0.16);
    }
}
