// Seasons: the same roads, four ways. Campaign only. All of the rules live here; the looks are drawn by the shared shaders
// (uSeason in kit.js, fireworks and falling things in render.js). With no season every uniform is nothing and the picture,
// and the driving, are exactly as before.
import { U, V3, clamp } from './kit.js';
import { TOP } from './garageroad.js';
import { HALL } from './warehouse.js';

export const ORDER = ['spring', 'summer', 'autumn', 'winter'];
export const SEASONS = {
  spring: { name: 'Spring', jp: '春' },
  summer: { name: 'Summer', jp: '夏' },
  autumn: { name: 'Autumn', jp: '秋' },
  winter: { name: 'Winter', jp: '冬' },
};
/** The seasons turn while you drive: each lasts LONG seconds at the wheel in free roam, and the change from one to the next takes
 *  TURN of them, half on either side. A whole year is an hour of driving */
export const LONG = 900,
  TURN = 240;
/** The date, so that a test can set it */
export const time = { now: () => new Date() };
/** March to May is spring, and so on round the year */
export const seasonOf = d => ORDER[Math.floor(((d.getMonth() + 10) % 12) / 3)];
/** The saved choice. Only there while the player has picked one season, or the date, over seasons that change */
export const cleanSeason = v => (v === 'date' || ORDER.includes(v) ? v : null);
/** Seconds of the year driven so far, saved as `year`: only ever grows, and only there once it has begun */
export const cleanYear = v => (Number.isInteger(v) && v >= 0 && v < 1e12 ? v : null);
/** A year begins in the season of the date, just as that has come in fully */
export const yearFrom = season => ORDER.indexOf(season) * LONG + TURN / 2;
/** Which season it is at a moment of the year: the stronger one while two change over */
export const seasonAt = year => ORDER[Math.floor(year / LONG) % 4];
/** How much there is of each season (0 to 1, together 1, in the order of ORDER) at a moment of the year, written into w */
export function shares(year, w) {
  const at = year % LONG,
    i = Math.floor(year / LONG) % 4,
    half = TURN / 2,
    // the share of the neighbour: the season before in the first two minutes, the one to come in the last two
    x = at < half ? (half - at) / TURN : at > LONG - half ? (at - LONG + half) / TURN : 0,
    k = x * x * (3 - 2 * x);
  w.fill(0);
  w[i] = 1 - k;
  if (k) w[(i + (at < half ? 3 : 1)) % 4] = k;
  return w;
}

// Grip is told in the measure of js/drive.js's env.wet: 1 is a road in the rain
export const SNOW = 1.15, // a little less grip than rain
  TYRED = 0.3, // with snow tyres
  LEAVES = 0.8; // fallen leaves, only at the kerb
export const SNOW_TYRES = {
  name: 'Snow tyres',
  jp: 'スノータイヤ',
  price: 80000,
  text: 'Most of the grip back on snow. No change anywhere else.',
  off: 'Your snow tyres are in the garage.',
};
/** How wet the road of an event is, for par times, gold ghosts and rivals */
export const wetOf = e => (e.season === 'winter' ? SNOW : e.rain ? 1 : 0);

const FALL = { spring: [1, 560], autumn: [2, 340], winter: [3, 1400] }, // shape and how many
  HEAVY = 2400, // a night of heavy snow: fewer than the 2600 streaks of heavy rain
  NONE = [0, 0, 0, 0],
  BY_LEVEL = [1, 1, 0.8, 0.6, 0.45, 0.35], // picture quality, js/quality.js
  LINE = {
    winter: 'Snow on the road: a little less grip out here. Events are as before.',
    autumn: 'Fallen leaves are slippery at the kerb. Events are as before.',
  },
  // said as each begins to show, two minutes before it is the stronger one
  COMING = {
    spring: 'The snow is melting. The first cherry trees are out.',
    summer: 'The last petals are falling. The nights are getting warm.',
    autumn: 'The nights are cooler. The first leaves are turning.',
    winter: 'The first snow is falling. The road will get slippery.',
  };

export class Seasons {
  constructor(camp) {
    this.camp = camp;
    this.forced = null; // tests and stills: a season, '' for none, null to let go
    this.told = null;
    this.driven = 0;
    this.part = 0; // of a second, on top of the saved year
    this.come = null; // the season whose coming has been told
    this.w = [0, 0, 0, 0]; // how much there is of each, see weigh()
    this.sync();
    this.was = this.now;
  }
  /** What the player picked: a season, 'date' to follow the calendar, or null for seasons that change as you drive */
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
    const c = this.choice;
    if (c && c !== 'date') return c;
    if (this.camp.E.dev && !this.turning) return null;
    return c || this.year == null ? seasonOf(time.now()) : seasonAt(this.year);
  }
  /** Seconds of the year driven, null before the first of them */
  get year() {
    const y = this.camp.career.state.year;
    return y == null ? null : y + this.part;
  }
  /** Tests: put the year at a moment, with ?dev as well */
  set year(v) {
    this.turning = v != null;
    const s = this.camp.career.state;
    if (v == null) delete s.year;
    else s.year = Math.floor(v);
    this.part = v == null ? 0 : v - s.year;
  }
  /** Whether time moves on: only while the seasons change by themselves, on the road in free roam */
  get moves() {
    return this.forced == null && !this.choice && (!this.camp.E.dev || !!this.turning);
  }
  /** How much there is of each season now, in the order of ORDER. A season's own event has all of it */
  weigh() {
    const now = this.now,
      c = this.camp,
      w = this.w;
    if (now && this.moves && this.year != null && (c.mode === 'roam' || !c.ev?.season)) return shares(this.year, w);
    w.fill(0);
    if (now) w[ORDER.indexOf(now)] = 1;
    return w;
  }
  force(season) {
    this.forced = season;
    this.changed();
  }
  changed() {
    this.sync();
    this.was = this.now;
    const n = this.camp.nights;
    if (n?.on === 'rain') n.apply('rain'); // a night of rain is a night of snow in winter
    if (this.camp.mode === 'roam') this.camp.marks();
  }
  /** The next season has become the stronger one while you drive: nothing may jump */
  turned() {
    this.was = this.now;
    this.camp.nights?.turn(); // heavy snow and heavy rain change over
    if (this.camp.mode === 'roam') this.camp.marks();
  }
  /** career.js shows a season's events only in their season */
  sync() {
    this.camp.career.season = this.now;
  }

  // ---------- grip ----------
  get tyres() {
    const c = this.camp.career.car;
    return !this.camp.jump?.on && !!c?.snow && !c.snowOff; // never in a borrowed car (js/jumpin-ui.js)
  }
  /** Bought for this car, but taken off */
  get stored() {
    return !this.camp.jump?.on && !!this.camp.career.car?.snowOff;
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
    if (!this.now || !this.grips()) return 0;
    const { S } = this.camp.E,
      w = this.weigh(),
      snow = this.snowy(w[3]);
    if (w[2] && this.leafy(S.di) && Math.abs(this.camp.body.lat) > (S.di === 4 ? this.camp.half() - 1.2 : 6.25))
      return Math.max(snow, LEAVES * w[2] * (1 - S.tun));
    return snow;
  }
  /** What there is of winter, on these tyres */
  snowy(share) {
    return share ? (this.tyres ? TYRED : SNOW) * share * (1 - this.camp.E.S.tun) : 0;
  }
  /** The same for the GPS line, which lies along the lane: snow, never the leaves at the kerb. With a margin, so that its
   *  advice holds for the hardest cars on the steepest bends (tools/line.mjs WET=1.15 SEE=1.75, and WET=0.3 SEE=0.6). While
   *  winter comes and goes it is told in eighths, rounded up, because the line's speeds are worked out again for each */
  lineWet() {
    const { far, body } = this.camp,
      ahead = far?.snow ? this.lying(Math.max(far.snow(body.s), far.snow(body.s + (Math.cos(body.psi) < 0 ? -170 : 170)))) : 0,
      w = Math.max(ahead, this.now && this.grips() ? this.snowy(Math.ceil(this.weigh()[3] * 8) / 8) : 0);
    return w && w + (w > 1 ? 0.6 : 0.3 + Math.max(0, w - TYRED) * 0.35);
  }
  /** Where trees stand beside the road: the street, downtown and the pass. Not the expressway or the bridge */
  leafy(di) {
    return di === 0 || di === 3 || di === 4;
  }

  step(dt) {
    this.pass(dt);
    this.sync();
    const c = this.camp,
      { S } = c.E,
      now = this.now;
    if (now !== this.was) this.turned();
    this.warn(c);
    if (!LINE[now] || this.told === now || c.mode !== 'roam' || c.body.speed < 6 || S.tun > 0.5 || c.E.lesson?.()) return;
    if ((this.driven += dt) < 7) return; // after what there is to say about tonight
    this.told = now;
    this.driven = 0;
    c.E.toast?.(
      now !== 'winter'
        ? LINE[now]
        : this.tyres
          ? 'Snow on the road. Your snow tyres are on.'
          : this.stored
            ? 'Snow on the road. ' + SNOW_TYRES.off
            : LINE[now],
    );
  }
  /** Time goes by while you drive in free roam, as it does for the nights (js/nights.js) */
  pass(dt) {
    const c = this.camp;
    if (dt <= 0 || !this.moves || !c.nights.may() || c.body.speed <= 3) return;
    if (this.year == null) this.year = yearFrom(this.now);
    const s = c.career.state,
      t = this.part + dt,
      whole = Math.floor(t);
    s.year += whole;
    this.part = t - whole;
    if (LONG - (s.year % LONG) > TURN / 2) return void (this.come = null);
    const next = ORDER[(ORDER.indexOf(seasonAt(s.year)) + 1) % 4];
    if (this.come === next || c.E.S.tun > 0.5 || c.body.speed < 6) return;
    this.come = next;
    c.E.toast?.(COMING[next]);
  }

  /** Said once on the way up, well before the wheels are on it */
  warn(c) {
    const snow = c.far?.snow,
      b = c.body;
    if (!snow) return void (this.warned = false);
    if (this.warned || (c.mode !== 'roam' && c.mode !== 'run') || b.speed < 6 || snow(b.s) > 0.02) return;
    if (snow(b.s + (Math.cos(b.psi) < 0 ? -190 : 190)) < 0.05) return;
    this.warned = true;
    c.E.toast?.(
      this.tyres
        ? 'Snow ahead. Your snow tyres are on.'
        : this.stored
          ? 'Snow ahead. ' + SNOW_TYRES.off
          : 'Snow ahead. The road is slippery.',
    );
  }

  // ---------- the look, every frame ----------
  /** field: render.js seasonField(), level: picture quality 0..5 */
  frame(cam, field, level) {
    const c = this.camp,
      { S } = c.E,
      now = c.workshop.on || c.depot.on || c.den?.on || c.live?.on ? null : this.now,
      rain = S.rain,
      [spring, summer, autumn, winter] = now ? this.weigh() : NONE;
    U.uSeason.value.set(winter && winter * (1 - 0.7 * rain), autumn, spring, summer);
    const town = c.E.worlds()[3];
    if (town?.trees) town.trees.visible = !!now;
    if (summer) this.aim();
    const heavy = now === 'winter' && c.nights.on === 'rain',
      [kind, many] = FALL[now] || [3, 0];
    let n = heavy ? HEAVY * c.nights.outside() + FALL.winter[1] * (1 - c.nights.outside()) : many;
    if (!this.leafy(S.di) && now !== 'winter') n *= 0.3;
    if (now !== 'winter') n *= 1 - 0.7 * rain;
    else n *= 1 - rain;
    // one kind falls at a time: the old season's thins out until the change is half done, then the new one's begins
    if (now) n *= clamp(2 * this.w[ORDER.indexOf(now)] - 1, 0, 1);
    // under the floors of the parking garage nothing falls
    if ((S.di === 5 && cam.position.y < TOP - 1.5) || S.di === HALL) n = 0; // under a roof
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
