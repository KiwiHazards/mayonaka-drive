// Changing nights: free roam is not the same every night. All of the rules and the looks live here.
// A night is chosen when a campaign session starts and changes after 15 to 20 minutes of driving, deep inside a tunnel.
// Looks are always blended from the district's own values, never added to what is there, and a clear night writes nothing at all:
// going back to clear is main.js's enter(), so the values are exactly those of today. Events, shops and the title are always clear.
import { THREE, U, GLSL, lin, rng, clamp } from './kit.js';
import { TUN } from './road.js';
import { SWAP } from './net.js';

const SNOWFALL = {
  name: 'Heavy snow',
  jp: '大雪',
  line: 'Heavy snow tonight. Slides and near misses win more fans.',
  icon: 'M3 0h1v3h1V2h1v1h1v1H5v1h2v1H6v1H5V5H4v3H3V5H2v2H1V6H0V5h2V4H0V3h1V2h1v1h1z',
};
export const NIGHTS = {
  clear: { name: 'Clear', jp: '晴れ' },
  rain: {
    name: 'Heavy rain',
    jp: '豪雨',
    line: 'Heavy rain tonight. Slides and near misses win more fans.',
    icon: 'M1 1h1v2H1zM4 0h1v2H4zM6 2h1v2H6zM2 4h1v2H2zM5 5h1v2H5zM0 6h1v2H0z',
  },
  fog: {
    name: 'Fog',
    jp: '霧',
    line: 'Fog tonight. Clean driving pays more.',
    icon: 'M1 1h5v1H1zM0 3h4v1H0zM5 3h3v1H5zM2 5h6v1H2zM0 7h5v1H0z',
  },
  '4am': {
    name: '4 a.m.',
    jp: '午前四時',
    line: '4 a.m. tonight. Speed traps and time trials pay more.',
    icon: 'M2 0h3v1H4v1H3v3h1v1h3v1H6v1H2V6H1V5H0V2h1V1h1zM6 1h1v1H6z',
  },
  typhoon: {
    name: 'Typhoon',
    jp: '台風',
    line: 'Typhoon tonight. Wind pushes the car. Its eye is on your map.',
    icon: 'M3 0h4v1H4v1H3zM2 2h4v1h1v2H6v1H2V5H1V3h1zM3 3h2v2H3zM4 6h1v1H4v1H1V7h3z',
  },
  dark: {
    name: 'Blackouts',
    jp: '停電',
    line: 'Power cuts tonight. More fans in the dark.',
    icon: 'M4 0h2v1H5v1H4v1h3v1H6v1H5v1H4v1H3v1H2V7h1V5H1V4h1V3h1V1h1z',
  },
};
/** Extra share of what was earned: fans for slides and near misses in rain, for top speed and clean driving in fog, for anything in a blackout, money at 4 a.m. */
export const BONUS = 0.4;
const DENSITY = 0.8, // free roam traffic, as always
  EMPTY = 0.15, // and at 4 a.m.
  CLEAN = 30, // seconds without a touch before driving counts as clean
  QUICK = {
    rain: ['Drift', 'Near miss', 'Near miss, head-on'],
    fog: ['Flat out'],
    typhoon: ['Drift', 'Near miss', 'Near miss, head-on', 'Flat out'],
  };

/** The saved setting. Only there while the player has switched changing nights off, so an older save loads as it was. */
export const cleanNights = d => (d && typeof d === 'object' && d.off === true ? { off: true } : null);

/** Clear a little under half the time. not: the night that is ending */
export function pickNight(rand, not, season) {
  const list = [
      ['clear', 3],
      ['rain', season === 'summer' ? 3 : season === 'winter' ? 1.6 : 1], // summer's warm downpours, winter's snow
      ['fog', 1],
      ['4am', 1],
      ['dark', 1.2],
      ['typhoon', season === 'winter' ? 0 : season === 'spring' ? 0.5 : 1.2], // they come from summer to late autumn
    ].filter(x => x[0] !== not),
    sum = list.reduce((a, x) => a + x[1], 0);
  let r = rand() * sum;
  for (const [k, w] of list) if ((r -= w) < 0) return k;
  return 'clear';
}

const mix = (a, b, t) => a + (b - a) * t,
  smooth = x => ((x = clamp(x, 0, 1)), x * x * (3 - 2 * x)),
  // u becomes the colour c times s, blended towards that times the tint m
  tint = (u, c, s, m, t) => u.set(mix(c[0] * s, c[0] * s * m[0], t), mix(c[1] * s, c[1] * s * m[1], t), mix(c[2] * s, c[2] * s * m[2], t));
const BLUE = ['#3f86b4', '#22468a', '#111c4a', '#080c26', '#03040e'].map(lin),
  BLUE_MIX = [0.92, 0.85, 0.7, 0.6, 0.5],
  WET_SKY = [0.27, 0.32, 0.48],
  WET_AMB = [0.68, 0.74, 0.95],
  FOG_AMB = [0.85, 0.85, 0.95],
  FOG_SKY = [2.3, 1.4, 0.75, 0.4, 0.22],
  FOG_WARM = [0.2, 0.07, 0, 0, 0],
  LATE_AMB = [0.62, 0.85, 1.3],
  OUT_SKY = [0.3, 0.42, 0.7, 0.9, 1], // no city glow above the roofs
  OUT_AMB = [0.3, 0.42, 0.62]; // moonlight only

export class Nights {
  constructor(camp) {
    this.camp = camp;
    this.rand = rng((Date.now() % 2147483647) | 0); // our own dice: events keep theirs
    this.night = 'clear'; // the session's night
    this.on = 'clear'; // what is on screen now
    this.forced = null; // tests and stills
    this.next = null;
    this.driven = 0;
    this.due = 1e9;
    this.said = null;
    this.quiet = 0; // seconds since the car last touched anything
    this.flash = -1;
    this.wait = 20;
    this.rumble = 0;
    this.late = null; // the time trial started from free roam at 4 a.m.
    this.halos = null;
    this.rainWas = 0;
    this.fading = false;
    this.soft = false; // rain and snow have changed over on the road: the storm follows the rain
  }
  get off() {
    return !!this.camp.career.state.nights?.off;
  }
  set off(v) {
    const s = this.camp.career.state;
    if (v) s.nights = { off: true };
    else delete s.nights;
    this.sync();
  }
  /** Whether the night may move on: free roam, with no event, lesson, menu, shop, photo mode or fade */
  may() {
    const { S, lesson } = this.camp.E;
    return this.camp.mode === 'roam' && !lesson?.() && !S.photo && !S.fade;
  }
  want() {
    if (this.forced) return this.forced;
    if (this.camp.finds?.busy) return this.on; // a barn find opens under tonight's sky
    if (this.camp.mode !== 'roam' && this.camp.ev?.dark) return 'dark';
    if (this.camp.mode !== 'roam' && this.camp.ev?.typhoon) return 'typhoon';
    return this.camp.mode === 'roam' && !this.off ? this.night : 'clear';
  }
  /** In winter a night of rain is a night of heavy snow (js/seasons.js) */
  get snowy() {
    return this.camp.seasons?.now === 'winter';
  }
  get dens() {
    return this.on === '4am' ? EMPTY : DENSITY;
  }
  /** For the pause menu */
  badge() {
    return this.on === 'clear' ? null : this.on === 'rain' && this.snowy ? SNOWFALL : NIGHTS[this.on];
  }

  // ---------- which night ----------
  /** A campaign session starts. A first drive, and ?dev, start clear. */
  begin() {
    const { dev, newcomer } = this.camp.E;
    this.night = dev || newcomer?.() ? 'clear' : pickNight(this.rand, undefined, this.camp.seasons?.now);
    // the first one is not left to chance: it comes once there are five medals
    if (!dev && !this.off && !this.camp.career.state.typhoon && Object.keys(this.camp.career.state.done).length >= 5)
      this.night = 'typhoon';
    if (this.night === 'typhoon') this.camp.storm.begin();
    this.forced = this.next = this.late = null;
    this.said = null;
    this.camp.hideouts?.night();
    this.restart();
  }
  restart() {
    this.driven = 0;
    this.due = 900 + this.rand() * 300;
  }
  /** Tests: make this the session's night, at once */
  choose(night) {
    if (!NIGHTS[night]) return;
    this.night = night;
    if (night === 'typhoon') this.camp.storm.begin();
    this.next = null;
    this.camp.hideouts?.night();
    this.restart();
    this.sync();
  }
  /** Tests and stills: show this night whatever the game is doing. null lets go */
  force(night) {
    this.forced = NIGHTS[night] ? night : null;
    this.sync();
  }
  sync() {
    const w = this.want();
    if (w !== this.on) this.apply(w);
  }
  /** instant: behind a fade or at a session's start. In a tunnel the rain comes and goes by itself. */
  apply(w, instant = true) {
    const { E } = this.camp,
      { S } = E,
      was = this.on;
    if (was === 'clear') this.rainWas = S.rain;
    this.on = w;
    const wet = (w === 'rain' && !this.snowy) || w === 'typhoon';
    E.rain(wet);
    if (instant) S.rain = wet ? 1 : w === 'clear' || was === 'rain' || was === 'typhoon' ? this.rainWas : S.rain;
    this.fading = !instant && !wet;
    this.soft = false;
    if (w === 'rain') this.wait = 8 + this.rand() * 20;
    if (w === 'typhoon') this.wait = 5;
    U.uStorm.value = U.uMist.value = U.uLate.value = 0;
    U.uBolt.value.w = 0;
    this.flash = -1;
    if (was === 'typhoon') E.P.gale?.({ on: false });
    E.P.storm = w === 'typhoon' ? 1.5 : wet ? 0.8 : 0;
    if (this.halos) this.halos.visible = false;
    if (w === '4am') U.uLate.value = 0.86;
    if (w === 'dark') this.camp.blackout.begin();
    else this.camp.blackout.clear();
    if (S.di != null && E.worlds()[S.di]) {
      E.enter(S.di, S.road); // the district's own values, exactly
      this.dress();
    }
  }
  /** The season has turned on the road (js/seasons.js): a night of heavy snow goes on as heavy rain, or the other way about */
  turn() {
    if (this.on !== 'rain') return;
    const wet = !this.snowy,
      { E } = this.camp;
    E.rain(wet); // comes and goes by itself
    E.P.storm = wet ? 0.8 : 0;
    this.soft = true;
    this.fading = !wet;
    this.wait = 8 + this.rand() * 20;
    this.flash = -1;
    this.rumble = U.uBolt.value.w = 0;
  }
  /** Free roam again (roam() has just switched the rain off) */
  roam() {
    if (this.want() === this.on) {
      if (this.on !== 'clear') this.camp.E.rain((this.on === 'rain' && !this.snowy) || this.on === 'typhoon');
    } else this.sync();
  }
  /** Any event is about to start. A 4 a.m. time trial from free roam keeps its bonus through restarts */
  start(ev) {
    const restart = this.late === ev.id && this.camp.mode !== 'roam';
    this.late = ev.type === 'time' && (restart || (this.camp.mode === 'roam' && this.on === '4am')) ? ev.id : null;
  }

  // ---------- every step ----------
  step(dt) {
    this.sync();
    const { E, body } = this.camp,
      { S } = E;
    if (this.fading && S.rain < 0.004) {
      S.rain = 0;
      this.fading = false;
    }
    if (dt <= 0) return;
    this.quiet += dt;
    this.camp.blackout.step(dt);
    if (this.on === '4am') U.uLate.value = Math.min(1, U.uLate.value + dt / 1600); // one sign after another goes out, slowly
    if (this.on === 'typhoon') this.blow(dt);
    if ((this.on === 'rain' && !this.snowy) || (this.on === 'typhoon' && this.camp.storm.eye < 0.5)) this.thunder(dt);
    if (!this.forced && !this.off && this.may()) {
      if (body.speed > 3) this.driven += dt;
      if (this.night === 'typhoon') {
        // it ends when it has gone over, and leaves a clear sky behind it
        if (!this.next && this.camp.storm.over) this.next = 'clear';
      } else if (!this.next && this.driven >= this.due) this.next = pickNight(this.rand, this.night, this.camp.seasons?.now);
      if (this.next && S.tun > 0.999 && this.depth() <= SWAP + 20) {
        this.night = this.next;
        if (this.night === 'typhoon') this.camp.storm.begin();
        this.camp.hideouts?.night(); // what has fallen stands again
        this.next = null;
        this.restart();
        this.apply(this.want(), false);
      }
    }
    if (this.on !== 'clear' && this.said !== this.on && this.camp.mode === 'roam' && body.speed > 6 && S.tun < 0.5) {
      this.said = this.on;
      E.toast?.(this.badge().line);
    }
    if (this.on === 'clear') this.said = null;
    this.dress();
  }
  /** Metres from the nearer end of a road that ends in tunnels */
  depth() {
    const { S } = this.camp.E,
      path = this.camp.path;
    return path.open ? 1e9 : Math.min(S.s, path.len - S.s);
  }
  thunder(dt) {
    const { E } = this.camp,
      b = U.uBolt.value;
    if ((this.wait -= dt) <= 0) {
      const gale = this.on === 'typhoon';
      this.wait = gale ? 7 + this.rand() * 13 : 22 + this.rand() * 40;
      const a = this.rand() * Math.PI * 2;
      b.x = Math.cos(a);
      b.y = Math.sin(a);
      this.rumble = gale ? 0.4 + this.rand() * 2 : 1.5 + this.rand() * 2.5;
      this.flash = E.calm ? -1 : 0; // no flash for those who ask for less motion
    }
    if (this.rumble > 0 && (this.rumble -= dt) <= 0) E.P.sfx?.('thunder', 1 - E.S.tun * 0.7);
    if (this.flash >= 0) {
      const t = (this.flash += dt);
      b.w = t > 1.8 ? 0 : smooth(t / 0.3) * (1 - smooth((t - 0.3) / 1.5)); // one slow swell, far off
      if (t > 1.8) this.flash = -1;
    }
  }
  /** One step of the typhoon: where it is, how hard it blows here, what its rain does. In the eye it stops */
  blow(dt) {
    const { E, storm } = this.camp;
    storm.step(dt, !this.forced && this.may() && this.camp.body.speed > 3);
    E.rain(storm.eye < 0.5);
    E.P.storm = 1.5 * storm.k;
    E.P.gale?.({ on: true, k: storm.bare, gust: storm.gust, hit: storm.hit, pan: -storm.side, inside: E.rig?.inside?.() ? 1 : 0 });
  }
  /** Write the night's look, from the district's own values. A clear night writes nothing. (Every step: nothing is allocated.) */
  dress() {
    const w = this.on;
    if (w === 'clear') return;
    const { E } = this.camp,
      D = E.worlds()[E.S.di];
    if (!D) return;
    // full outside, nothing deep in a tunnel, so a change there cannot be seen and fog is driven into
    const k = w === 'dark' ? this.camp.blackout.dark : this.outside(),
      f = D.def.fog,
      sky = U.uSky.value,
      amb = U.uAmb.value;
    if (w === 'rain' || w === 'typhoon') {
      const gale = w === 'typhoon' ? this.camp.storm.k : 0;
      const k1 = w === 'typhoon' ? k * (1 - 0.75 * this.camp.storm.eye) : k; // the sky opens over the eye
      for (let i = 0; i < 5; i++) tint(sky[i], D.sky[i], 1, WET_SKY, k1);
      U.uFog.value.set(mix(f[0], f[0] * (f[0] < 0.001 ? 2.6 : 1.7) * (1 + gale * 0.9), k), f[1], mix(f[2], Math.min(1, f[2] * 1.3), k));
      U.uStorm.value = w === 'typhoon' ? k * Math.max(0.15, 1 - this.camp.storm.eye) : this.soft ? k * E.S.rain : this.snowy ? 0 : k;
    } else if (w === 'fog') {
      // the district's own horizon colour, richer and darker: layers of it, never grey. A warmer, brighter band low down
      const a = D.sky[1],
        b = D.sky[2],
        r = a[0] * 0.6 + b[0] * 0.4,
        g = a[1] * 0.6 + b[1] * 0.4,
        bl = a[2] * 0.6 + b[2] * 0.4,
        lum = r * 0.3 + g * 0.5 + bl * 0.2,
        q = 0.027 / (lum + 1e-4);
      for (let i = 0; i < 5; i++) {
        const c = D.sky[i],
          h = D.sky[0],
          m = FOG_SKY[i],
          warm = FOG_WARM[i];
        sky[i].set(
          mix(c[0], Math.max(0, mix(lum, r, 1.35)) * q * m + h[0] * warm, k),
          mix(c[1], Math.max(0, mix(lum, g, 1.35)) * q * m + h[1] * warm, k),
          mix(c[2], Math.max(0, mix(lum, bl, 1.35)) * q * m + h[2] * warm, k),
        );
      }
      U.uFog.value.set(mix(f[0], 0.0136, k), mix(f[1], 1.5, k), mix(f[2], 1, k));
      U.uMist.value = k;
    } else if (w === 'dark') {
      for (let i = 0; i < 5; i++) {
        const c = D.sky[i],
          m = mix(1, OUT_SKY[i], k);
        sky[i].set(c[0] * m, c[1] * m, c[2] * m);
      }
      U.uFog.value.set(f[0], f[1], f[2]);
    } else {
      for (let i = 0; i < 5; i++) {
        const c = D.sky[i],
          to = BLUE[i],
          t = BLUE_MIX[i] * k;
        sky[i].set(mix(c[0], to[0], t), mix(c[1], to[1], t), mix(c[2], to[2], t));
      }
      U.uFog.value.set(mix(f[0], f[0] * 0.8, k), f[1], f[2]);
    }
    const m = w === 'rain' || w === 'typhoon' ? WET_AMB : w === 'fog' ? FOG_AMB : w === 'dark' ? OUT_AMB : LATE_AMB;
    tint(amb[0], D.amb[0], 0.8, m, k); // 0.8 and 0.7 as in main.js's enter()
    tint(amb[1], D.amb[1], 0.7, m, k);
  }
  /** 0 deep in a tunnel, 1 in the open */
  outside() {
    return smooth((this.depth() - SWAP - 20) / (TUN - SWAP - 20));
  }
  /** Just before the picture is drawn, after the lamps are chosen */
  frame(cam) {
    this.dress();
    if (this.on !== 'fog') return;
    const { E } = this.camp,
      D = E.worlds()[E.S.di];
    if (!D) return;
    if (!this.halos) E.scene.add((this.halos = halos()));
    const h = this.halos,
      { at, col } = h.userData,
      c = cam.position,
      k = this.outside(),
      R = HALO_REACH,
      p = at.array,
      q = col.array;
    let n = 0;
    for (const l of D.near ? E.lampsNear(c.x, c.z, R, c.y) : D.lights) {
      const d = Math.hypot(l.x - c.x, l.z - c.z);
      if (d >= R || n >= HALOS) continue;
      const top = Math.max(l.c[0], l.c[1], l.c[2], 1e-3),
        v = (k * Math.min(top, 2.5) * (1 - smooth((d - R * 0.6) / (R * 0.4)))) / top;
      p[n * 4] = l.x;
      p[n * 4 + 1] = l.y;
      p[n * 4 + 2] = l.z;
      p[n * 4 + 3] = clamp(l.r * 0.16, 1.4, 3.6);
      q[n * 3] = l.c[0] * v;
      q[n * 3 + 1] = l.c[1] * v;
      q[n * 3 + 2] = l.c[2] * v;
      n++;
    }
    h.geometry.instanceCount = n;
    at.needsUpdate = col.needsUpdate = true;
    h.visible = n > 0 && k > 0;
  }

  // ---------- what it pays ----------
  /** Note on the skill chain which of its points this night likes */
  feat(chain, name, pts) {
    if (QUICK[this.on]?.includes(name)) chain.night = (chain.night || 0) + pts;
    // anything done in a blackout counts, and twice with your lamps off
    if (this.on === 'dark' && this.camp.blackout.dark > 0.5) chain.night = (chain.night || 0) + pts * (this.camp.blackout.lamps ? 1 : 2);
  }
  touch(knock) {
    if (knock) this.quiet = 0;
  }
  /** Extra fans for a banked chain. r: what the bank paid */
  banked(chain, r) {
    if (!['rain', 'fog', 'dark', 'typhoon'].includes(this.on)) return 0;
    if (this.on === 'rain' && !this.snowy && this.camp.E.S.rain < 0.5) return 0; // the player switched the rain off
    const share = this.on === 'fog' && this.quiet >= CLEAN ? 1 : clamp((chain.night || 0) / chain.points, 0, this.on === 'dark' ? 2 : 1),
      fans = Math.floor((r?.fans || 0) * BONUS * share);
    this.camp.career.state.fans += fans;
    return fans;
  }
  /** Extra money for a speed trap at 4 a.m. */
  trap(r) {
    const cash = this.on === '4am' ? Math.round((r?.cash || 0) * BONUS) : 0;
    this.camp.career.state.cash += cash;
    return cash;
  }
  /** Extra money for a time trial started from free roam at 4 a.m. out: what finishing paid. Medals and records do not change */
  timed(ev, out) {
    if (this.late !== ev.id || !out?.medal) return 0;
    const cash = Math.round((out.cash || 0) * BONUS);
    this.camp.career.state.cash += cash;
    return cash;
  }
}

// ---------- lamps as soft balls of light ----------
const HALOS = 220,
  HALO_REACH = 170;
function halos() {
  const g = new THREE.InstancedBufferGeometry(),
    at = new THREE.InstancedBufferAttribute(new Float32Array(HALOS * 4), 4),
    col = new THREE.InstancedBufferAttribute(new Float32Array(HALOS * 3), 3);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('at', at.setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('col', col.setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...U },
      // pulled towards the eye so a wall behind a lamp does not cut its glow in half
      vertexShader: `attribute vec4 at; attribute vec3 col; varying vec3 vC; varying vec2 vK; varying float vA;
      void main(){ vec4 v=viewMatrix*vec4(at.xyz,1.); float d=length(v.xyz); float pull=min(at.w*1.2,d*.5); v.xyz*=(d-pull)/max(d,.01); v.xy+=position.xy*at.w*2.2*(d-pull)/max(d,.01); vK=position.xy; vC=col; vA=smoothstep(5.,26.,d); gl_Position=projectionMatrix*v; }`,
      fragmentShader: `precision highp float; varying vec3 vC; varying vec2 vK; varying float vA; ${GLSL}
      void main(){ float r=dot(vK,vK); float a=(exp(-r*30.)*.4+exp(-r*5.)*.13)*max(1.-r,0.); gl_FragColor=vec4(vC*a*vA*(1.-uTun),1.); }`,
    }),
  );
  m.frustumCulled = false;
  m.userData = { at, col };
  return m;
}
