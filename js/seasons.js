// Seasons: the same roads, four ways. Campaign only. All of the rules live here; the looks are drawn by the shared shaders
// (uSeason in kit.js, fireworks and falling things in render.js). With no season every uniform is nothing and the picture,
// and the driving, are exactly as before.
import { U, V3 } from './kit.js';
import { TOP } from './garageroad.js';

export const ORDER = ['spring', 'summer', 'autumn', 'winter'];
export const SEASONS = {
  spring: { name: 'Spring', jp: '春' },
  summer: { name: 'Summer', jp: '夏' },
  autumn: { name: 'Autumn', jp: '秋' },
  winter: { name: 'Winter', jp: '冬' },
};
/** The date, so that a test can set it */
export const time = { now: () => new Date() };
/** March to May is spring, and so on round the year */
export const seasonOf = d => ORDER[Math.floor(((d.getMonth() + 10) % 12) / 3)];
/** The saved choice. Only there while the player has picked one season over the date */
export const cleanSeason = v => (ORDER.includes(v) ? v : null);

// Grip is told in the measure of js/drive.js's env.wet: 1 is a road in the rain
export const SNOW = 1.15, // a little less grip than rain
  TYRED = 0.3, // with snow tyres
  LEAVES = 0.8; // fallen leaves, only at the kerb
export const SNOW_TYRES = {
  name: 'Snow tyres',
  jp: 'スノータイヤ',
  price: 80000,
  text: 'Most of the grip back on snow. No change anywhere else.',
};
/** How wet the road of an event is, for par times, gold ghosts and rivals */
export const wetOf = e => (e.season === 'winter' ? SNOW : e.rain ? 1 : 0);

const FALL = { spring: [1, 560], autumn: [2, 340], winter: [3, 1400] }, // shape and how many
  HEAVY = 2400, // a night of heavy snow: fewer than the 2600 streaks of heavy rain
  BY_LEVEL = [1, 1, 0.8, 0.6, 0.45, 0.35], // picture quality, js/quality.js
  LINE = {
    winter: 'Snow on the road: a little less grip out here. Events are as before.',
    autumn: 'Fallen leaves are slippery at the kerb. Events are as before.',
  };

export class Seasons {
  constructor(camp) {
    this.camp = camp;
    this.forced = null; // tests and stills: a season, '' for none, null to let go
    this.told = null;
    this.driven = 0;
    this.sync();
  }
  /** What the player picked: a season, or null to follow the date */
  get choice() {
    return this.camp.career.state.season || null;
  }
  set choice(v) {
    const s = this.camp.career.state;
    if (cleanSeason(v)) s.season = v;
    else delete s.season;
    this.changed();
  }
  /** The season it is, or null. ?dev has none unless one is chosen, so that tests and stills do not turn with the calendar */
  get now() {
    if (this.forced != null) return this.forced || null;
    return this.choice || (this.camp.E.dev ? null : seasonOf(time.now()));
  }
  force(season) {
    this.forced = season;
    this.changed();
  }
  changed() {
    this.sync();
    const n = this.camp.nights;
    if (n?.on === 'rain') n.apply('rain'); // a night of rain is a night of snow in winter
    if (this.camp.mode === 'roam') this.camp.marks();
  }
  /** career.js shows a season's events only in their season */
  sync() {
    this.camp.career.season = this.now;
  }

  // ---------- grip ----------
  get tyres() {
    return !this.camp.jump?.on && !!this.camp.career.car?.snow; // never in a borrowed car (js/jumpin-ui.js)
  }
  /** Whether the season may touch the grip: free roam, and the season's own events. Never a battle, a duel or any event from before */
  grips() {
    const c = this.camp;
    if (c.mode === 'roam') return !c.battle.on && !c.E.lesson?.();
    return !!c.ev?.season;
  }
  /** env.wet of js/drive.js, as far as the season is concerned */
  wet() {
    const { far, body } = this.camp,
      own = far?.snow ? this.lying(far.snow(body.s)) : 0;
    return Math.max(own, this.tonight());
  }
  /** Snow that lies on a mountain road in every season (`snow` of js/kurokami.js): less of it with snow tyres on */
  lying(snow) {
    return snow * (this.tyres ? 0.35 : 1);
  }
  tonight() {
    const now = this.now;
    if (!now || !this.grips()) return 0;
    const { S } = this.camp.E;
    if (now === 'winter') return (this.tyres ? TYRED : SNOW) * (1 - S.tun);
    if (now === 'autumn' && this.leafy(S.di) && Math.abs(this.camp.body.lat) > (S.di === 4 ? this.camp.half() - 1.2 : 6.25))
      return LEAVES * (1 - S.tun);
    return 0;
  }
  /** The same for the GPS line, which lies along the lane: snow, never the leaves at the kerb. With a margin, so that its
   *  advice holds for the hardest cars on the steepest bends (tools/line.mjs WET=1.15 SEE=1.75, and WET=0.3 SEE=0.6) */
  lineWet() {
    const { far, body } = this.camp,
      ahead = far?.snow ? this.lying(Math.max(far.snow(body.s), far.snow(body.s + (Math.cos(body.psi) < 0 ? -170 : 170)))) : 0,
      w = Math.max(ahead, this.now === 'winter' ? this.tonight() : 0);
    return w && w + (w > 1 ? 0.6 : 0.3);
  }
  /** Where trees stand beside the road: the street, downtown and the pass. Not the expressway or the bridge */
  leafy(di) {
    return di === 0 || di === 3 || di === 4;
  }

  step(dt) {
    this.sync();
    const c = this.camp,
      { S } = c.E,
      now = this.now;
    this.warn(c);
    if (!LINE[now] || this.told === now || c.mode !== 'roam' || c.body.speed < 6 || S.tun > 0.5 || c.E.lesson?.()) return;
    if ((this.driven += dt) < 7) return; // after what there is to say about tonight
    this.told = now;
    this.driven = 0;
    c.E.toast?.(now === 'winter' && this.tyres ? 'Snow on the road. Your snow tyres are on.' : LINE[now]);
  }

  /** Said once on the way up, well before the wheels are on it */
  warn(c) {
    const snow = c.far?.snow,
      b = c.body;
    if (!snow) return void (this.warned = false);
    if (this.warned || (c.mode !== 'roam' && c.mode !== 'run') || b.speed < 6 || snow(b.s) > 0.02) return;
    if (snow(b.s + (Math.cos(b.psi) < 0 ? -190 : 190)) < 0.05) return;
    this.warned = true;
    c.E.toast?.(this.tyres ? 'Snow ahead. Your snow tyres are on.' : 'Snow ahead. The road is slippery.');
  }

  // ---------- the look, every frame ----------
  /** field: render.js seasonField(), level: picture quality 0..5 */
  frame(cam, field, level) {
    const c = this.camp,
      { S } = c.E,
      now = c.workshop.on || c.depot.on ? null : this.now,
      rain = S.rain;
    U.uSeason.value.set(
      now === 'winter' ? 1 - 0.7 * rain : 0,
      now === 'autumn' ? 1 : 0,
      now === 'spring' ? 1 : 0,
      now === 'summer' ? 1 : 0,
    );
    const town = c.E.worlds()[3];
    if (town?.trees) town.trees.visible = !!now;
    if (now === 'summer') this.aim();
    const heavy = now === 'winter' && c.nights.on === 'rain',
      [kind, many] = FALL[now] || [3, 0];
    let n = heavy ? HEAVY * c.nights.outside() + FALL.winter[1] * (1 - c.nights.outside()) : many;
    if (!this.leafy(S.di) && now !== 'winter') n *= 0.3;
    if (now !== 'winter') n *= 1 - 0.7 * rain;
    else n *= 1 - rain;
    // under the floors of the parking garage nothing falls
    if (S.di === 5 && cam.position.y < TOP - 1.5) n = 0;
    field.geometry.instanceCount = (n * (BY_LEVEL[level] || 1)) | 0;
    field.material.uniforms.uKind.value = kind;
    field.visible = field.geometry.instanceCount > 0;
  }
  /** The fireworks stay over one quarter of the sky of each district: ahead and to the left half way along its road */
  aim() {
    const c = this.camp,
      { S } = c.E;
    let a = -0.35; // downtown: north and a little west, over the streets
    if (S.di < 3) {
      const p = c.paths[S.di];
      a = p.at(p.len * (S.di === 2 ? 0.45 : 0.5)).a - 0.45;
    }
    U.uFire.value.copy(V3(Math.sin(a), 0, -Math.cos(a)));
  }
}
/** Make something for the seasons without moving Math.random on (three.js names its objects from it): traffic, rain and
 *  seeded tests stay exactly as they were */
export function aside(make) {
  const theirs = Math.random;
  let s = 1;
  Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  try {
    return make();
  } finally {
    Math.random = theirs;
  }
}
export function noSeason(field) {
  U.uSeason.value.set(0, 0, 0, 0);
  field.visible = false;
}
