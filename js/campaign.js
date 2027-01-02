// Campaign mode: free roam, traffic on both sides, rivals, events, skill chains. main.js draws; drive.js moves the car; career.js keeps the money.
import { nameOf } from './keys.js';
import { THREE, Path, clamp, lerp } from './kit.js';
import { TUN } from './road.js';
import { Knocks } from './clean.js';
import { Onramps } from './onramps.js';
import { ROAD, RING, DOWN, SWAP, WALL, town, pick, exits, crossAt, reproject, route, streets, armOpen, courseOpen, remote } from './net.js';
import { GrandRun, grandPar } from './grandloop.js';
import { farOf, homeRoad, farRoadOf } from './places.js';
import { farTraffic, farPose } from './fartraffic.js';
import { cityRun } from './runs.js';
import { cityTraffic, clearCity } from './city.js';
import { PASS, walls as passWalls, half as passHalf, grade } from './passroad.js';
import * as tower from './garageroad.js';
import { Door } from './garagedoor.js';
import { Tandem } from './tandem.js';
import { Crowd } from './crowd.js';
import { passTraffic, passRival, passRace, duelRoad } from './passdrive.js';
import { Hook, tell } from './gutter.js';
import { arms } from './cams.js';
import { Body, profile, accel, lapTime } from './drive.js';
import { HULL, hull, box, collide } from './crash.js';
import { hunt, carry, callOff } from './pursuit.js';
import { Police } from './police.js';
import { DriftLog } from './drift.js';
import { Ghost } from './ghost.js';
import { SlideBoost } from './slideboost.js';
import { refSpec } from './goldghost.js';
import { tuneKeeper } from './myths.js';
import { createFindsWorld } from './finds-world.js';
import { createStash } from './stash-world.js';
import { createCats } from './cats-world.js';
import { FanHouse } from './fanhouse.js';
import { createFanclub } from './fanclub-ui.js';
import { createLegend } from './legend-world.js';
import { createHideouts } from './hideouts-world.js';
import { createBays } from './bays-world.js';
import { createFuel } from './fuel-world.js';
import { Club } from './club-ui.js';
import { createGig } from './gig.js';
import { crowd, release } from './gigtraffic.js';
import { createFlow } from './flow-ui.js';
import { HALF as FLOWING } from './flow.js';
import { KEEPER } from './legend.js';
import { createTaxi } from './taxi-ui.js';
import { createZones } from './zones-world.js';
import { ZONES } from './zones.js';
import { createJumpin } from './jumpin-ui.js';
import { createTestDrive } from './testdrive.js';
import { createSchool } from './school-ui.js';
import { HALL } from './warehouse.js';
import { createDawnNote } from './dawn-ui.js';
import { createNightly } from './nightly-ui.js';
import { Moves, NEAR, bitOf, kindsOf, multOf } from './chains.js';
import { createDares } from './dares-ui.js';
import { createStampLine } from './stamps-ui.js';
import { createChase } from './chase-ui.js';
import { createDamage } from './damagechart.js';
import { createPlaceCard } from './placecard.js';
import { knock, hurt } from './clash.js';
import { Takedown, limp } from './takedown.js';
import { pack, unpack, towFee } from './mechanic.js';
import { whole, bruise, sap, cool, live, heal, revive, patch, NAMES, BRINK, health, HOT, LEFT, COOKED, RAM, CHASED } from './harm.js';
import { shares, gear, armourOf, ramOf } from './guard.js';
import { warnings } from './warnlamps.js';
import { Nights } from './nights.js';
import { Typhoon } from './typhoon.js';
import { Blackout } from './blackout.js';
import { Ending } from './ending.js';
import { Job } from './jobs.js';
import { Patrol } from './patrol.js';
import { Raid, fieldOf, behindYou, WAITS } from './patrolrace.js';
import { listen, giveWay } from './siren.js';
import { PART } from './flow.js';
import { Tools } from './tools.js';
import { Heli } from './heli.js';
import { BAR, jobById } from './story.js';
import { Ride } from './gen.js';
import { Battles, FAR } from './battle.js';
import { Meet } from './meet.js';
import { Workshop } from './workshop.js';
import { Depot } from './depot.js';
import { Hall } from './luck-ui.js';
import { Slips } from './slips.js';
import { CupRun } from './cups-ui.js';
import { PLACES, follow } from './cups.js';
import * as history from './history.js';
import { complete as bookComplete } from './carbook.js';
import { createMail } from './messages-ui.js';
import { createRise } from './rise-ui.js';
import { edge } from './again.js';
import { Shadow } from './shadow-drive.js';
import { whoIs } from './shadow.js';
import { CityRace } from './cityrace.js';
import { OpenRace } from './openrace.js';
import { DragRace } from './drag.js';
import { Leap } from './leap.js';
import { Crest } from './hills.js';
import { LastTrain } from './train.js';
import { Gymkhana } from './gymkhana.js';
import { Rewind } from './rewind.js';
import { Replay } from './replay.js';
import { Puddles } from './puddles.js';
import { Dents } from './dents.js';
import { Sway } from './sway.js';
import { Mix } from './mix.js';
import { createGroove } from './bandleader.js';
import { Seasons, wetOf } from './seasons.js';
import { HotRace, band as hotBand } from './hotrace.js';
import { onThePass } from './passchase.js';
import { ALL3, CLASSES, Career, CAR_STATS, EVENTS, TRAPS, RIVALS, SHOPS, eventLength, specOf } from './career.js';
import { Real } from './real.js';
import { Feel } from './real-ui.js';
import { Rules } from './rules.js';
const SLIDE = 0.2; // seconds of nitro a second that a slide brings with all of js/perks.js `slidenos`: about what one brings without it
const ROLL = 2.2, // seconds a wreck rolls on before the event ends: time enough to rewind
  SEIZED = 0.6, // of the brakes: how hard it grinds to a halt
  WRECK = 'Your car is wrecked',
  flatOf = h => Math.max(h.fl, h.fr, h.rl, h.rr),
  // what is said about your own car: [id, begins, is over, words]
  GRIPES = [
    ['fire', h => h.fire > 0, h => !(h.fire > 0), 'Fire! Lift off the gas to starve it'],
    [
      'limp',
      h => Math.max(h.engine, h.frame) >= BRINK,
      h => Math.max(h.engine, h.frame) < BRINK,
      'Your car only limps now. Mind the walls',
    ],
    ['hot', h => h.heat > HOT, h => h.heat < HOT - 0.12, 'Engine too hot. Ease off the gas'],
    ['fade', h => h.fade > 0.55, h => h.fade < 0.2, 'Brakes too hot. Brake earlier'],
    ['rim', h => flatOf(h) >= 0.8, h => flatOf(h) < 0.8, 'A tyre is gone'],
    ['lost', h => h.lost, h => !h.lost, 'Top gear is gone'],
    ['flat', h => h.flat, h => !h.flat, 'A tyre is losing air'],
    ['leak', h => h.leak, h => !h.leak, 'The engine is losing oil'],
    ['drip', h => h.drip, h => !h.drip, 'The fuel tank leaks'],
    ['loose', h => h.steering >= 0.5, h => h.steering < 0.5, 'The steering is loose'],
    ['slips', h => h.slips, h => h.gearbox <= 0.5, 'The gears slip'],
    ['miss', h => h.miss, h => h.engine <= 0.45, 'The engine misfires'],
    ['damper', h => h.damper >= 0.5, h => h.damper < 0.5, 'The suspension is broken. It floats in bends'],
    ['shaft', h => h.shaft >= 0.5, h => h.shaft < 0.5, 'The driveline shakes'],
    ['dark', h => h.dark, h => h.wires < 0.3, 'The wiring cuts out'],
  ];
const { GARAGE } = tower,
  HALF = 7.6, // past this inside a crossing the car belongs to the other road
  LANE = [-5.4, -2.1, 2.1, 5.4],
  KERB = -5.4,
  WAIT = 4, // seconds a skill chain waits for the next move on the open road
  PLAIN = 3, // and in an event
  TOUCH = globalThis.matchMedia?.('(hover: none)').matches;
const TINT = {
    race: '#ff5a6e',
    time: '#8ff5dc',
    drift: '#ff8ad0',
    tofu: '#ffd27a',
    duel: '#ff7a3c',
    garage: '#7ab8ff',
    dealer: '#7ab8ff',
    meet: '#ffac52',
    bar: '#ff9ec4',
    job: '#ffd27a',
    trap: '#c8b6ff',
    shake: '#6ea8ff',
    patrol: '#ff4a3c',
    jump: '#ffb03a',
    school: '#8fe07a',
    hot: '#e25cff',
  },
  mod = (a, n) => ((a % n) + n) % n,
  sgn = x => (x < 0 ? -1 : 1);

/** E is what main.js lends us: {S, rig, held, traffic, P, fx, scene, U, defs, enter, district(), useCar, buildCar, setLayer, hero(), poseTraffic, fade(fn), rain(on), toast} */
export class Campaign {
  constructor(E, saved) {
    this.E = E;
    this.ramps = new Onramps(this); // slip roads between the expressways and downtown
    this.door = new Door(this); // the parking garage's
    this.crowd = new Crowd(this); // people at the rail
    this.duo = null; // the rival of a tandem
    this.career = new Career(saved);
    this.nights = new Nights(this);
    this.storm = new Typhoon(this); // one of them, js/typhoon.js
    this.seasons = new Seasons(this); // the time of year, see js/seasons.js
    this.blackout = new Blackout(this); // power cuts and the headlamp switch
    this.paths = E.defs.map(d => new Path([[TUN + 30, 1 / 200], ...d.segs, [TUN + 30, 1 / 200]]));
    this.off = [];
    let o = 0;
    for (const p of this.paths) {
      this.off.push(o);
      o += p.len - 2 * SWAP;
    }
    this.loop = o;
    const memo = {};
    this.career.parFn = (e, cls) =>
      (memo[e.id + cls] ||= e.grand
        ? grandPar(cls)
        : e.road
          ? cityRun(e, refSpec(cls), this.paths)
          : lapTime(refSpec(cls), g => this.curveG(g), this.loop, eventLength(e), {
              from: this.G(e.di, e.s),
              skill: e.type === 'tofu' ? 0.74 : 0.9,
              line: e.type === 'tofu' ? 1 : 0.62,
              wet: wetOf(e),
            }) *
              (1.09 + 0.32 * e.traffic) +
            1);
    this.mode = 'off';
    this.rivals = [];
    this.hostiles = []; // Chasers now on the road, whoever sent them: see pursuit.js
    this.pool = {};
    this.handed = 0; // counts cars given out of the pool, to tell which were used last
    this.skill = null;
    this.inp = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 };
    this.ev = null;
    this.job = null; // a job from the bar under way: see jobs.js
    this.time = 0;
    this.pace = 1; // how fast time passes: slower in the air of a bridge jump
    this.fast = null; // the drag race or the jump being driven (js/drag.js, js/leap.js)
    this.crest = new Crest(); // the car over the crests downtown (js/hills.js)
    this.gym = null; // the gates of the stack gymkhana (js/gymkhana.js)
    this.train = null; // the line being raced, see js/train.js
    this.menu = null;
    this.passed = {};
    this.v3 = new THREE.Vector3();
    this.wrong = 0;
    this.ghost = new Ghost(this); // your best run of a timed event, see js/ghost.js
    this.police = new Police(this);
    this.tools = new Tools(this); // spikes, jammers and the like, for both sides
    this.heli = new Heli(this);
    this.card = createPlaceCard(this); // the name of a place of the big map on the way in
    this.chase = createChase(this); // the police radio's line and the report after a chase (js/chase-ui.js)
    this.log = new DriftLog(); // reads every step: the angle gauge, clean-slide feats and the mechanic's notes
    this.gutter = new Hook(); // the car's hold on an open drain of the pass (js/gutter.js)
    this.finds = createFindsWorld(E, this); // barn finds
    this.stash = createStash(E, this); // hidden parts
    this.cats = createCats(E, this); // lucky cats
    this.fanclub = createFanclub(E, this); // fans at the kerb, requests, sponsors
    this.bays = createBays(E, this); // repair bays at the kerb (js/bays-world.js)
    this.hideouts = createHideouts(E, this); // places to hide from the police, and things that fall (js/hideouts-world.js)
    this.fuel = createFuel(E, this); // the tank and the petrol stations (js/fuel-world.js)
    this.legend = createLegend(E, this); // the engine you can only find by ear (js/legend.js)
    this.taxi = createTaxi(E, this); // night taxi
    this.zones = createZones(E, this); // speed and drift zones (js/zones-world.js)
    this.jump = createJumpin(E, this); // jump into traffic (js/jumpin-ui.js)
    this.tdrive = createTestDrive(E, this); // a car from the dealer for ninety seconds (js/testdrive.js)
    this.school = createSchool(E, this); // licence tests (js/school-ui.js)
    this.limped = 0; // a wreck has limped on (js/perks.js `limp`)
    this.harm = whole(); // your own car's damage, part by part (js/harm.js). What it does to the drive: `ail`
    this.wreckT = 0; // seconds since it was wrecked
    this.harmed = ''; // whose it is
    this.tale = new history.Drive(); // what this drive will put in the car's book, see js/history.js
    globalThis.addEventListener?.('pagehide', () => this.written() && this.E.flush?.());
    this.dawnNote = createDawnNote(this); // dawn times are open (dawn-ui.js)
    this.nightly = createNightly(E, this); // tonight's list
    this.knocks = new Knocks(); // what is more than a brush (js/clean.js)
    this.moves = new Moves((name, pts, once) => this.wide && this.feat(name, pts, once)); // what makes a chain varied (js/chains.js)
    this.chained = null; // how the last chain ended: {id, how: 'bank' or 'lost', total, cash}, for js/chain-ui.js
    this.dares = createDares(E, this); // short challenges in free roam
    this.stamps = createStampLine(this); // the stamp book's line on the road
    this.battle = new Battles(this);
    this.meet = new Meet(this);
    this.workshop = new Workshop(this);
    this.depot = new Depot(this); // the police garage
    this.live = new FanHouse(this); // the fan club's live house
    this.luck = new Hall(this); // Fukubiki Hall (js/luck-ui.js): built when first entered
    this.ending = new Ending(this);
    this.body = new Body({
      power: 1e5,
      mass: 1000,
      grip: 1,
      drive: 'rwd',
      drag: 0.36,
      aero: 0,
      brake: 1,
      steer: 1,
      slide: 0.5,
      turbo: 0,
      nitro: 0,
      gears: [15, 25, 35, 45, 55],
      shift: 0.2,
      redline: 7500,
    });
    this.slips = new Slips(this); // last, so it finds the meets
    this.cup = new CupRun(this); // night cups: several rounds against the same five (js/cups.js)
    this.mail = createMail(this); // messages from rivals and their rematches
    this.shadow = new Shadow(this); // the rival who learns you
    this.slideboost = new SlideBoost(this); // the option: a push out of a long slide
    this.house = new Rules(this); // the house rules: how hard it is and what that pays (js/rules.js)
    this.rewind = new Rewind(this); // hold to go back (js/rewind.js)
    this.real = new Real(); // real handling, only while the house rule is on (js/real.js)
    this.puddles = new Puddles(() => this.road); // standing water in the rain (js/puddles.js)
    this.feel = new Feel(this); // what is seen and heard of it (js/real-ui.js)
    this.dents = new Dents(this); // damage you can see, js/dents.js
    this.club = new Club(this); // house mode, js/club-ui.js
    this.gig = createGig(E, this); // its nights, js/gig.js
    this.flow = createFlow(E, this); // flow state: an automatic driver for a while (js/flow-ui.js)
    this.sway = new Sway(this); // how bodies move on their springs, js/sway.js
    this.replay = new Replay(this); // film replays of an event, see js/replay.js
    this.takedown = new Takedown(this); // rivals pushed into traffic or a wall, see js/takedown.js
    this.mix = new Mix(E, this); // night buses, lorries and scooters among the traffic (js/mix.js)
    this.damage = createDamage(this); // whom the damage chart is about
    this.groove = createGroove(this); // the band follows your driving (js/bandleader.js)
    this.rise = createRise(E, this); // levels, skills, crews and the rest (js/rise-ui.js)
  }
  get on() {
    return this.mode !== 'off';
  }
  /** What your rise does to the drive now: js/perks.js. 0 but in free roam in your own car */
  perk(id) {
    return this.rise.perk(id);
  }
  get manual() {
    return this.house.manual; // one of the house rules
  }
  set manual(on) {
    this.house.manual = on;
  }
  /** Any road may be taken: free roam and city runs. Battles and other events keep to the loop. */
  get free() {
    if (this.school?.on) return false; // a test keeps to its road
    return (this.mode === 'roam' && !this.battle.on && !this.battle.shut) || (!!this.ev?.road && !this.ev.open);
  }
  /** May something start in free roam now? The one place to ask: anything that keeps the player busy gets its line here. */
  get idle() {
    return this.police.state === 'calm' && this.roaming;
  }
  /** The same with the police after you or not: dares go on through a chase (js/dares-ui.js) */
  get roaming() {
    return (
      this.mode === 'roam' &&
      !this.battle.on &&
      !this.gig?.on &&
      !this.flow?.on &&
      !this.E.busy() &&
      !this.taxi?.riding &&
      !this.legend?.busy &&
      !this.jump?.on &&
      !this.tdrive?.on &&
      !this.school?.on
    );
  }
  /** The road the player is on */
  get road() {
    const S = this.E.S;
    return S.di < DOWN && !this.ramps.on ? RING[S.di] : S.road;
  }
  get path() {
    return this.E.S.di < DOWN && !this.ramps.on ? this.paths[this.E.S.di] : ROAD[this.road].path;
  }
  /** The road of the big map the player is driving, a side road of it too (js/turnoff.js), or null */
  get far() {
    return farRoadOf(this.E.S.di, this.road);
  }
  /** Where that is along the place's own road: on a side road the turn-off it left by */
  get mainS() {
    const f = this.far;
    return f?.spur ? f.at : this.body.s;
  }
  /** Ring only, like off, loop, local and where: downtown is not on the loop */
  G(di, s) {
    return di < DOWN ? mod(this.off[di] + s - SWAP, this.loop) : 0;
  }
  /** Where a place on the loop falls on the district now on screen */
  local(g, di = this.E.S.di) {
    let q = mod(g - this.off[di], this.loop);
    if (q > this.loop - SWAP) q -= this.loop;
    return q + SWAP;
  }
  where(g) {
    g = mod(g, this.loop);
    let i = 2;
    while (this.off[i] > g) i--;
    return [i, g - this.off[i] + SWAP];
  }
  curveG(g) {
    const [i, s] = this.where(g);
    return this.paths[i].curve(s);
  }
  half() {
    const S = this.E.S;
    if (S.di === PASS) return passHalf(this.body.s, sgn(this.body.lat));
    if (this.ramps.on) return ROAD[S.road].half(this.body.s, sgn(this.body.lat));
    if (S.di === HALL) return WALL;
    if (farOf(S.di)) return this.far.half(this.body.s, sgn(this.body.lat));
    if (S.di === GARAGE) return tower.half(this.body.s, sgn(this.body.lat));
    // the elevated roads are wider than their tunnels: they narrow over the length of the mouth, so nobody is moved over in one go
    return S.di === DOWN || this.E.defs[S.di].kind === 'street' ? WALL : lerp(8.15, WALL, S.tun);
  }

  // ---------- coming and going ----------
  enterMode() {
    this.E.lighten();
    this.mix.ready();
    const { S, U, rig } = this.E;
    this.mode = 'roam';
    this.fuel.set(true); // before the slip roads open: both take from the same meshes
    S.camp = true;
    this.splash?.live(true); // puddles on the roads
    U.uOpen.value = 1;
    this.E.worlds().forEach(w => w && (w.mid.visible = false));
    if (this.career.state.current) this.fit();
    rig.snap = true;
    this.nights.begin();
    this.nightly.begin();
    this.taxi.begin();
    this.rise.begin();
  }
  leaveMode() {
    this.jump.abort();
    this.mix.plain();
    this.tdrive.abort();
    this.school.leave();
    this.rewind.reset();
    this.ending.stop();
    this.blackout.clear();
    this.blackout.lit();
    const { S, U } = this.E;
    this.clearRivals();
    this.police.clear();
    callOff(this);
    this.E.fx.clearMarkers();
    this.E.forks?.show(null);
    this.E.fx.reset();
    this.splash?.live(false);
    this.mode = 'off';
    this.finds.leave();
    this.stash.leave();
    this.cats.leave();
    this.fanclub.leave();
    this.legend.leave();
    this.hideouts.leave();
    this.bays.leave();
    this.fuel.leave();
    this.door.leave();
    this.dawnNote.close();
    this.nightly.leave();
    this.dares.leave();
    this.gig.leave();
    this.flow.leave();
    this.moves.reset();
    this.stamps.leave();
    this.taxi.leave();
    this.zones.leave();
    this.mail.leave();
    this.rise.leave();
    this.nights.force(null);
    this.ev = null;
    this.shut(null);
    this.ramps.leave();
    this.fuel.set(false);
    this.skill = null;
    S.camp = false;
    S.yaw = 0;
    U.uOpen.value = 0;
    this.E.worlds().forEach(w => w && (w.mid.visible = true));
    this.E.P.engine?.({ on: false });
    this.E.P.skid?.(0);
    this.E.P.wreck?.(0, { on: false });
    this.E.P.wreck?.(1, { on: false });
    this.E.P.real?.({ on: false });
    this.E.P.pump?.({ on: false, hush: true });
  }
  /** Seat the player in the chosen car with its parts and paint */
  /** back: your own again after another's (js/jumpin-ui.js), which nothing else may cut short */
  fit(back) {
    const own = this.career.state.current;
    this.harm.guard = this.job?.patrol ? null : shares(this.career.state.cars[own], own); // tougher parts and armour: js/guard.js
    this.harm.plate = this.job?.patrol ? null : armourOf(own);
    this.harm.gear = this.job?.patrol ? null : gear(this.career.state.cars[this.career.state.current]); // what helps a damaged car
    this.harm.kin = this.job?.patrol ? null : this.career.seams(); // what the gold seams do: js/kintsugi.js
    this.real.seat(this.job?.patrol ? null : this.career.state.current);
    if (this.job?.patrol) return this.job.seat(); // a police car for the night
    if ((this.jump.lent || this.tdrive?.on || this.school.on) && !back) return; // somebody else's car for a minute
    const c = this.career,
      id = c.state.current,
      h = this.E.useCar(id, c.state.cars[id].look || {}, c.worn(id)),
      b = this.body,
      v = b.u;
    if (id !== this.harmed) this.unstow(id); // another car, with its own damage
    this.tank(0);
    const [length, width, off] = HULL[id];
    b.set(this.legend.seat(id, c.spec(id)), width, length);
    b.off = off;
    b.u = v;
  }
  put(di, s, lat, v = 0, road) {
    if (this.jump.on && !this.jump.moving) this.jump.abort();
    if (this.tdrive.on && !this.tdrive.moving) this.tdrive.abort();
    if (this.school.on && !this.school.moving) this.school.abort();
    this.slideboost.lose();
    const { S, rig } = this.E;
    road ||= RING[di] || { [PASS]: 'pass', [GARAGE]: 'garage' }[di] || homeRoad(di);
    if (di === PASS) lat = clamp(lat, -2.3, 2.3); // one lane each way
    if (farOf(di)) s = clamp(s, ROAD[road].from, ROAD[road].len - 2);
    if (di === GARAGE) ((lat = clamp(lat, -2.1, 2.1)), (s = clamp(s, 12, tower.path.len - 14)));
    if (S.di !== di) (ROAD[road].far?.expect?.(s), this.E.enter(di, road));
    else if (this.road !== road) this.E.setRoad(road);
    if (!(this.mode === 'run' && this.cr)) this.rewind.clear(); // travel is for keeps; a race's recover is not
    this.body.place(s, lat, v);
    this.gutter.reset();
    this.crest.rest();
    this.sway.rest();
    this.sync(0);
    rig.snap = true;
    this.police.clear();
    callOff(this);
    this.clearTraffic();
    this.nightly.moved();
    this.fanclub.moved();
    this.dares.moved();
    this.rise?.moved();
    this.gig.leave();
    this.flow.leave();
    this.moves.reset();
    this.taxi.moved();
    this.legend.moved();
    this.zones.cancel();
    this.arrive();
  }
  arrive() {
    this.E.shutdown?.at(this.E.S.di);
    this.E.worlds().forEach(w => w && (w.mid.visible = false));
    this.fuel.arrive();
    this.ramps.arrive();
    this.hideouts.arrive();
    this.E.fx.reset();
    this.finds.arrive();
    this.stash.arrive();
    this.cats.arrive();
    this.fanclub.arrive(); // after the cats: both tell walkers where not to go
    this.zones.arrive();
    this.marks();
    this.E.rig.snap = true;
  }
  marks() {
    if (this.jump.on) return this.jump.marks();
    if (this.tdrive.on) return this.E.fx.clearMarkers(); // nothing to stop at in the dealer's car
    if (this.school.on) return this.school.marks();
    // event lights: all of this world's, though only those on the player's road can be used
    const { fx, S } = this.E,
      road = this.road,
      roadOf = o => o.road || RING[o.di],
      pathOf = id => (ROAD[id].ring ? this.paths[ROAD[id].di] : ROAD[id].path);
    fx.clearMarkers();
    const add = (spot, kind, lat, as = kind) => {
      const on = roadOf(spot),
        p = pathOf(on),
        at = p.at(spot.s);
      if (on === 'garage' && lat === KERB) lat = 1.4 - tower.half(spot.s, -1);
      if (on === 'pass' && lat === KERB) lat = -Math.min(8, passHalf(spot.s, -1) - 2.4);
      if ((ROAD[on].far?.island || ROAD[on].far?.narrow) && lat === KERB) lat = -Math.min(-KERB, ROAD[on].far.half(spot.s) - 2.4); // Daikoku pier and the Tama valley: narrow roads
      fx.marker(spot.id, { pos: p.pos(spot.s, lat, 0), a: at.a, color: TINT[kind], kind, on: 1 });
      if (on === road) this.spots.push({ ...spot, kind: as, lat });
    };
    const here = o => town(ROAD[roadOf(o)]?.di) === town(S.di);
    this.near = null;
    this.spots = [];
    if (this.battle.on) {
      // nothing to stop for
    } else if (this.mode === 'roam') {
      const at = {};
      for (const e of EVENTS)
        if (here(e)) {
          const st = this.career.status(e.id).status,
            has = at[e.spot];
          // events share spots: the one picked on the map, then the first still open
          if (st !== 'locked' && (!has || e.id === this.wanted || (has.st === 'done' && has.e.id !== this.wanted))) at[e.spot] = { e, st };
        }
      for (const { e } of Object.values(at)) add(e, e.hot ? 'hot' : e.type, KERB, e.type);
      for (const s of SHOPS) if (here(s) && this.career.welcome(s)) add(s, s.kind, s.lat ?? KERB);
      for (const t of TRAPS) if (here(t)) add(t, 'trap', 0);
    } else if (this.job) {
      for (const p of this.job.lights) if (here(p)) add(p, 'job', 0, 'race');
    } else if (this.ev?.road) {
      const { type } = this.ev,
        to = this.grand ? this.grand.finish : this.ev.to;
      if (to && ROAD[to.road].di === S.di) add({ id: 'finish', ...to }, type, 0, 'race');
    } else if (this.ev && this.finish != null && S.di < DOWN) {
      const s = this.local(this.finish);
      if (s > 20 && s < this.path.len - 20) add({ id: 'finish', name: 'Finish', di: S.di, s }, this.ev.type, 0, 'race');
    }
    this.taxi.marks();
    this.E.forks?.show(this.free ? road : null);
  }
  /** Leave the shop, menu or results and drive */
  roam() {
    if (this.tdrive.on && !this.tdrive.moving) this.tdrive.abort();
    this.stop = null;
    this.clearRivals();
    this.police.clear();
    if (this.ev) this.unstow(this.career.state.current); // what an event did stays there
    if (this.ev) this.real.leave();
    this.ev = null;
    this.grand = null;
    this.shut(null);
    this.finish = null;
    this.mode = 'roam';
    this.count = null;
    this.rewind.reset();
    this.slideboost.reset();
    this.thin();
    this.battle.ready();
    this.rise.parts.crew.ready?.();
    this.blackout.lit();
    this.marks();
    this.E.rain(this.roamRain || false);
    this.nights.roam();
    this.E.P.intensity?.(0.6);
    if (!this.told && this.career.welcome(BAR) && !this.career.beat().done && !this.career.beat().wait) {
      this.told = true; // once a night is enough
      this.E.pop(`Someone is waiting at ${BAR.name}`, 'skill');
    }
  }
  recover() {
    if (this.school.on) return void this.school.again(); // a test starts over at once
    this.zones.cancel();
    if (this.cr && this.mode === 'run') return (this.dropSkill(), this.cr.recover()); // back on the course
    const b = this.body,
      face = Math.cos(b.psi) < 0 && this.free ? -1 : 1;
    let s = b.s;
    const path = this.path;
    if (this.E.S.di === GARAGE) s = clamp(s, 9, ROAD.garage.to - 4);
    else if (this.ramps.on) return this.ramps.recover(face);
    else if (path.open) {
      // every open road ends in a corner or a T: stay clear of its end walls
      const c = ROAD[this.road].cross,
        m = WALL - b.length / 2 - 0.05;
      s = clamp(s, c[0].s - m, c[c.length - 1].s + m);
    } else if (path.dead) s = Math.min(s, ROAD[this.road].to);
    else if (this.far?.spur) s = this.far.clear(s);
    else if (ROAD[this.road].far) s = Math.max(s, ROAD[this.road].from); // clear of the wall at its far end
    b.place(s, face > 0 ? -2.1 : 2.1, 0, face > 0 ? 0 : Math.PI);
    this.duo?.reset();
    this.dropSkill();
    this.clearTraffic(60);
    this.E.rig.snap = true;
    this.E.fx.reset();
    this.marks();
  }

  // ---------- events ----------
  /** Close the streets for an event, or open them all again */
  shut(ev) {
    streets.open = ev?.course || ev?.open ? courseOpen(ev) : null;
    const free = !ev && this.mode !== 'off';
    if (!free) this.hideouts.set(false); // inside the slip roads' opening and shutting: both thin the same meshes
    // the grand loop leads over slip roads, side roads and through the gates. The last train's track runs where the slip roads stand
    this.ramps.open(free || !!ev?.grand, !!ev && !ev.line);
    if (free) this.hideouts.set(true);
    this.E.shutdown?.show(ev?.closed || ev?.open ? ev : null); // open: only the tunnels out
    this.E.shutdown?.at(this.E.S.di);
    if (ev?.closed) this.E.pop('Streets closed. No traffic.', 'good');
  }
  start(id) {
    const ev = typeof id === 'object' ? id : EVENTS.find(e => e.id === id) || jobById(id), // an object is a race made on the fly
      { S } = this.E,
      c = this.career;
    this.clearRivals();
    this.rewind.reset();
    this.replay.reset();
    this.slideboost.reset();
    this.real.begin(ev);
    this.house.begin();
    this.takedown.reset();
    this.stow();
    whole(this.harm); // every event with a sound car
    this.shadow.begin(ev);
    this.nights.start(ev);
    this.ev = ev;
    this.grand = ev.grand ? new GrandRun(this) : null;
    this.shut(ev);
    this.mode = 'grid';
    this.nights.sync();
    this.time = 0;
    this.t0 = 3.6;
    this.score = 0;
    this.spill = 0;
    this.tray = { x: 0, y: 0, hit: 0, add: 0, pouring: 0 };
    this.count = null;
    this.skill = null;
    this.duo = null;
    this.blackout.lit();
    this.fit();
    this.body.nitro = this.body.spec.nitro;
    const field = ev.racers
        ? fieldOf(ev)
        : ev.legend
          ? [KEEPER]
          : ev.shadow
            ? [whoIs(c.state)]
            : (ev.rivals || []).map(r => RIVALS[r]).filter(Boolean),
      n = field.length,
      slot = i => [ev.s + (14 - i * 5.5) * (ev.dir || 1), [-5.4, -2.1][i % 2]];
    if (ev.racers)
      this.put(ev.di, ev.s, WAITS, 0); // you wait at the kerb, and they come past
    else if (ev.type === 'duel') this.put(ev.di, ev.s, -5.4, 0, ev.road);
    else if (ev.type === 'job') this.put(ev.di, ev.s, ev.kind === 'duel' ? -5.4 : -2.1, 0, ev.road);
    else this.put(ev.di, slot(n)[0], n ? slot(n)[1] : -2.1, 0, ev.road);
    this.mix.plain(); // an event has the traffic it always had
    if (ev.dir < 0) {
      // down the mountain
      this.body.place(this.body.s, 2.2, 0, Math.PI);
      this.sync(0);
    }
    this.g0 = this.G(ev.di, ev.s);
    this.dist = ev.dist || (ev.laps || 1) * this.loop;
    this.finish = ev.road ? null : mod(this.g0 + this.dist, this.loop);
    if (ev.road) this.ret = null;
    this.left = this.dist;
    this.leftT = 0;
    this.gone = this.gonePrev = 0;
    this.lastG = this.G(S.di, this.body.s);
    this.gone = this.lastG - this.g0;
    this.E.rain(!!ev.rain);
    this.wet = wetOf(ev);
    this.puddles.set(ev.rain ? 1 : 0);
    if (ev.season === 'winter') this.E.pop('Snow on the road: less grip', 'warn');
    if (ev.season === 'autumn') this.E.pop('Leaves at the kerb are slippery', 'warn');
    field.forEach((r, i) => {
      const [s, lat] = ev.racers ? behindYou(ev, i) : ev.type === 'duel' ? [ev.s, -2.1] : slot(i);
      this.addRival(r, ev, s, lat, i);
    });
    if (ev.city || ev.open) {
      const grid = i => (([s, lat]) => ({ s, lat }))(ev.type === 'duel' ? [ev.s, i < 0 ? -5.4 : -2.1] : slot(i < 0 ? n : i));
      this.cr = new (ev.open ? OpenRace : CityRace)(
        this,
        ev,
        field.map((_, i) => grid(i)),
        grid(-1),
      );
      this.left = this.dist = this.cr.dist;
      this.gone = this.cr.gone;
    }
    this.cls = c.parClass(ev); // the class gold is worked out for
    this.par = this.pars(ev);
    if (ev.type === 'job') this.job = new Job(this, ev);
    if (ev.lead) this.duo = new Tandem(this, ev);
    this.crowd.begin(ev);
    if (ev.type === 'train') this.train = new LastTrain(this, ev);
    if (ev.gates) this.gym = new Gymkhana(this);
    if (ev.type === 'patrol') this.job = new Patrol(this, ev);
    if (ev.drag || ev.type === 'jump') this.fast = new (ev.drag ? DragRace : Leap)(this, ev);
    if (ev.hot) this.hot = ev.hot.hill ? onThePass(this, ev) : new HotRace(this, ev);
    if (ev.racers) this.hot = new Raid(this, ev, this.job); // the same from the other side: js/patrolrace.js
    this.marks();
    if (ev.type === 'shake') this.police.stage(ev);
    this.E.P.intensity?.(0.3);
    this.ghost.begin();
  }
  /** A car of this model nobody is using, if there is one */
  spare(id) {
    return this.pool[id]?.find(h => !this.rivals.some(x => x.o === h) && !this.meet.taken.has(h));
  }
  poolCar(id) {
    let h = this.spare(id);
    if (h) return ((h.used = ++this.handed), h);
    h = this.E.buildCar(id, { detail: 'rival' });
    h.used = ++this.handed;
    this.E.setLayer(h.group, 1);
    this.E.scene.add(h.group);
    h.group.visible = false;
    this.dents.ready(h);
    (this.pool[id] ||= []).push(h);
    return h;
  }
  /** Rival cars nobody has driven for a while are let go (js/fleet.js): the last `keep` handed out stay. Only between drives */
  thin(keep = 10) {
    const free = Object.values(this.pool)
      .flat()
      .filter(h => !this.rivals.some(x => x.o === h) && !this.meet.taken.has(h));
    for (const h of free.sort((a, b) => (b.used || 0) - (a.used || 0)).slice(keep)) {
      for (const id in this.pool) this.pool[id] = this.pool[id].filter(x => x !== h);
      h.dispose?.();
    }
  }
  addRival(r, ev, s, lat, i) {
    const stranger = ev.shadow || ev.legend || ev.racers; // not one of RIVALS
    if (!stranger) r = { ...r, ...this.career.rivalCar(r.id, ev.cls || ev.fit) }; // what they drive now
    if (ev.fleet) r = { ...r, car: ev.fleet, parts: {} }; // everybody drives this one
    const o = this.poolCar(r.car);
    o.setLook(r.look || {});
    o.setParts(Object.keys(r.parts || {}).length ? r.parts : ev.fleet ? {} : this.career.rivalParts());
    o.group.visible = true;
    // rivals drive cars that fit the event: tuned to sit near the player, a little up or down by skill
    const st = this.career.state,
      me = r.like || specOf(st.current, st.cars[st.current]?.parts), // parts only: your setup must not change how fast rivals are
      own = specOf(
        ev.id && !ev.slip && !ev.mail && !ev.rise && !ev.fleet && !stranger ? RIVALS[r.id].car : r.car,
        ev.least ? { ...ALL3, ...RIVALS[r.id].parts } : {},
      ), // in the story a car they won does not change how quick they are
      under = ev.fit && !r.like && CLASSES.indexOf(this.career.rating().class) < CLASSES.indexOf(ev.fit),
      from = under && ev.chapter > 2 ? refSpec(ev.fit) : null, // a slower car than they were made for
      spec = { ...own },
      skill = r.skill + (ev.lift || 0), // old friends have been practising
      up = edge(st, ev), // another night (js/again.js): 0 in the first one and outside the story
      want = (ev.skills?.[r.id] ?? ev.skill ?? skill - 0.012 * (5 - ev.chapter)) + up,
      mix = (a, b) => a ** 0.6 * b ** 0.4;
    // in a lower class their car shrinks with yours. It never grows with a faster one: what you put into your car has to count
    const grown = q => (from ? q(own) * Math.min(1, q(me) / q(from)) : q(own)),
      push = x => x.power / x.mass,
      last = x => x.gears.at(-1);
    spec.power = mix(push(me), grown(push)) * own.mass * lerp(0.94, 1.04, clamp((skill - 0.8) / 0.22, 0, 1));
    spec.grip = mix(
      me.grip,
      grown(x => x.grip),
    );
    spec.aero = lerp(me.aero, own.aero + (from ? Math.min(0, me.aero - from.aero) : 0), 0.4);
    spec.brake = mix(
      me.brake,
      grown(x => x.brake),
    );
    const top = mix(last(me), grown(last)) / last(own);
    spec.gears = own.gears.map(g => g * top);
    if (up) ((spec.power *= 1 + up * 2), (spec.grip *= 1 + up));
    if (ev.slip) this.slips.tune(spec, me, own);
    if (ev.mail) this.mail.tune(spec, me, own, ev);
    if (ev.rise) this.rise.tune(spec, me, own, ev);
    if (ev.shadow) this.shadow.tune(spec, me, own);
    if (ev.myth) tuneKeeper(spec, me); // nobody can match these cars before they own one
    this.rivals.push({
      r,
      o,
      g: this.G(ev.di, s),
      gone: this.G(ev.di, s) - this.g0,
      lat,
      to: lat,
      v: 0,
      vl: 0,
      psi: 0,
      skill: want,
      spec,
      prof: profile(spec, g => this.curveG(g), this.loop, { skill: want, wet: this.wet }),
      think: i * 0.05,
      out: 0,
      brake: 0,
      len: HULL[r.car][0],
      wid: HULL[r.car][1],
      react: 0.1 + Math.random() * 0.35,
      pace: lerp(0.86, 1.02, clamp((want - 0.74) / 0.28, 0, 1)) * this.house.pace(ev), // the house rules (js/rules.js)
      pull: lerp(0.76, 1.05, clamp((want - 0.74) / 0.28, 0, 1)),
      mass: spec.mass,
      done: 0,
      rpm: 3000,
    });
    if (ev.di === PASS || (ev.type === 'duel' && duelRoad(ev.di) && ev.far)) passRival(this.rivals[this.rivals.length - 1], ev, this.wet);
    if (ev.shadow) this.shadow.ready(this.rivals[this.rivals.length - 1]);
    this.takedown.ready(this.rivals[this.rivals.length - 1], ev.type ? ev : null);
  }
  /** The drive so far goes into the car's book: only at an end, so a rewind never has to take a page back */
  written() {
    const s = this.career.state,
      id = this.tale.car || s.current;
    const done = history.commit(s, this.tale, id, bookComplete(s, id));
    if (done) this.save();
    return done;
  }
  clearRivals() {
    this.hot?.leave();
    this.hot = null; // a race the police join, see js/hotrace.js
    this.written();
    if (this.mode === 'run' && this.ev && this.career.left(this.ev.id, this.time)) this.time = 0; // for your notes
    this.slips?.left(); // a slip race still open is being left
    this.cup?.left(); // and so is a round of a cup
    this.battle.drop();
    this.takedown.stop();
    this.fast?.end();
    this.fast = null;
    this.train?.leave();
    this.train = null;
    this.gym?.leave();
    this.gym = null;
    this.openLights?.hide();
    this.cr = null; // the race on the streets downtown, see js/cityrace.js
    this.duo?.leave();
    this.duo = null; // a drift for two, see js/tandem.js
    this.crowd.leave();
    for (const r of this.rivals) r.o.group.visible = false;
    this.rivals = [];
    this.ghost.clear();
    if (this.job?.patrol) {
      this.job.stop();
      this.job = null;
      this.tools.reset();
      this.heli.clear();
      if (this.career.state.current) this.fit(); // back in your own car
    }
    this.job?.stop();
    this.job = null;
  }
  pars(ev) {
    // gold, silver, bronze
    if (ev.duty === 'join') return [...ev.target].reverse();
    if (ev.times && ev.cup) return ((t = [...ev.times].sort((a, b) => a - b)) => [t[0], t[2], t[4]])(); // a round of a cup: theirs
    if (ev.type === 'drift' || ev.type === 'jump' || ev.type === 'train') return [...ev.target].reverse();
    if (ev.type === 'duel' || ev.type === 'race' || ev.type === 'job') return null;
    if (ev.rise && ev.times) return ev.times; // a race of js/rise-ui.js that brings its own
    if (ev.type === 'shake' || ev.type === 'patrol') return ev.times;
    const t = this.career.par(ev);
    return this.career.grades(ev).map(k => t * k);
  }
  end(won, why) {
    if (this.mode !== 'run') return;
    const ev = this.ev,
      P = this.E.P;
    if (this.gym) this.time += this.gym.judge.fine; // cones and gates left out
    this.written(); // before a car can change hands
    this.mode = 'done';
    this.dropSkill(true);
    const out = !!why && (!!this.hot || this.harm.out); // stopped by the police, or wrecked: no place at all
    this.hot?.over(!out);
    const bounty = this.hot && !out && !this.job?.patrol ? this.chase.last?.bounty?.b : 0; // js/wanted.js: for getting away with it
    const good =
        ev.type === 'race'
          ? this.place <= 3 && !out
          : ev.type === 'duel' || ev.type === 'job'
            ? won
            : ev.type === 'drift' || ev.type === 'jump' || ev.type === 'train'
              ? won && this.score >= this.par[2]
              : ev.duty === 'join'
                ? won
                : won && this.time <= this.par[2],
      res = {
        place: ev.type === 'race' && !out ? this.place : undefined,
        time: this.time,
        score: ev.type === 'tofu' ? 1 - this.spill : Math.round(this.score),
        won: ev.type === 'race' ? !out : ev.type === 'duel' || ev.type === 'job' ? won : !why,
        why,
        ...(bounty ? { bounty } : {}),
        ...(this.grand ? { splits: this.grand.splits } : {}),
      };
    this.result = res;
    res.rewound = this.rewind.spoiled || this.slideboost.used; // neither run sets a best or a dawn time (career.finish)
    // how far ahead at the line, for the dawn targets of races and duels (dawn.js)
    if (ev.type === 'race' || ev.type === 'duel') res.lead = this.gone - Math.max(...this.rivals.map(r => (r.nicked ? 0 : r.gone)));
    if (ev.type === 'duel' && this.rivals[0]?.nicked) {
      // wrecked, not outrun: no dawn target, and a time that is no best
      res.lead = null;
      res.rewound = true;
    }
    if (this.gym) res.gym = this.gym.facts;
    res.ghost = this.ghost.finish(won && !why);
    if (ev.slip) this.slips.finish(won);
    if (ev.cup) this.cup.finish(won && !why);
    else if (ev.rise) res.rise = this.rise.finish(ev, won && !out, res);
    else res.mail = this.mail.raced(ev, won && !out); // who was raced may ring; a rematch is settled
    if (ev.slip || ev.cup || ev.mail || ev.rise) this.rise.hear('race', { ev, won: won && !why }); // no event of the list, so js/career.js tells nothing
    if (good && !ev.slip && !ev.mail) {
      const n = this.scar(ev.cup ? `c:${ev.cup.id}:${ev.cup.round}` : ev.id);
      if (n) res.scars = n;
      if (n && (ev.cup || ev.type === 'job')) this.E.pop(`${n} ${n > 1 ? 'scars' : 'scar'} for the gold tree`, 'good'); // its card has no row for them
    }
    res.shadow = this.shadow.end(ev, won); // your habits are counted, once the run is driven to its end
    if (ev.type === 'job') this.ret = { di: this.E.S.di, road: this.road, s: this.body.s, lat: this.body.lat };
    else if (ev.road) {
      // carry on in the city: where you arrived, or back at the start
      const at =
        ev.type === 'shake' || ev.type === 'patrol'
          ? { road: this.road, di: this.E.S.di, s: this.body.s }
          : ev.to && won && !why
            ? ev.to
            : ev;
      this.ret = { di: ROAD[at.road].di, road: at.road, s: at.s, lat: -2.1 };
    }
    P.sfx?.(good ? 'win' : 'lose');
    this.count = why ? null : ev.type === 'race' ? ['1st', '2nd', '3rd', '4th', '5th', '6th'][this.place - 1] : good ? 'CLEAR' : null;
    if (ev.times && this.cup.out?.place && !why) this.count = PLACES[this.cup.out.place - 1];
    if (why) this.E.pop(why, 'bad');
    this.endT = 1.9;
  }

  // ---------- one step ----------
  update(dt) {
    const { S, P } = this.E,
      b = this.body;
    if (!this.jump.on && !this.tdrive.on && !this.school.on) this.stamps.step(dt); // nothing is said but in free roam (js/stamps-ui.js), nothing inked in a borrowed car
    this.school.stand(); // its sign at the kerb
    this.card.step(dt);
    this.chase.step(dt); // the police radio's line and the report card: they only show
    if (this.mode === 'ending') return this.ending.step(dt); // it has the road to itself (js/ending.js)
    if (this.replay.on) return (this.groove.hold(), this.replay.step(dt)); // watching a film of it: nothing else moves
    if (this.jump.on || this.tdrive.on || this.school.on) this.puddles.step(dt, S.rain);
    if (this.jump.on) return (this.zones.leave(), this.bays.leave(), this.groove.hold(), this.jump.step(dt)); // in somebody else's car, or on the way: nothing of yours moves
    if (this.tdrive.on) return (this.zones.leave(), this.bays.leave(), this.groove.hold(), this.tdrive.step(dt)); // the dealer's car: the same
    if (this.school.on) return (this.zones.leave(), this.bays.leave(), this.groove.hold(), this.school.step(dt)); // a licence test, in the school's car
    if (this.rewind.step(dt)) return (this.flow.leave(), this.zones.cancel(), this.takedown.rest(), this.groove.hold()); // going back: nothing else moves
    this.nights.step(dt);
    this.seasons.step(dt);
    if (dt <= 0) return this.zones.still();
    this.puddles.step(dt, S.rain);
    this.finds.step(dt);
    this.stash.step(dt);
    this.cats.step(dt);
    this.hideouts.step(dt);
    this.bays.step(dt);
    this.legend.step(dt);
    this.dawnNote.step(dt);
    if (this.mode === 'show') {
      this.flow.leave();
      if (!this.tale.empty) this.written();
      this.sync(dt);
      return;
    }
    if (this.mode === 'grid') {
      this.t0 -= dt;
      const c = Math.ceil(this.t0 - 0.001);
      if (c <= 3 && c >= 1 && this.count !== c) {
        this.count = c;
        P.sfx?.('count');
      }
      if (this.t0 <= 0) {
        this.mode = 'run';
        this.count = 'GO';
        this.goT = 1;
        P.sfx?.('go');
        P.intensity?.(0.75);
        this.fast?.go();
        b.boost = b.thr > 0.5 ? 1 : 0;
      }
    }
    if (this.goT > 0 && (this.goT -= dt) <= 0) this.count = null;
    const i = this.read();
    this.tank(this.perk('nitro'));
    if (this.tools.stall > 0) i.gas = i.nos = 0; // a short pulse
    this.flow.input(dt, i); // flow state: somebody else drives
    const hold = this.mode === 'grid',
      done = this.mode === 'done',
      back = done && this.free && Math.cos(b.psi) < 0; // a city run can end on the way down a road
    let input = hold
      ? { ...i, gas: 0, brake: 1, steer: i.steer }
      : done
        ? {
            steer: back
              ? clamp((b.lat - 2.1) * 0.1 - (b.psi - Math.PI * sgn(b.psi)) * 2, -1, 1)
              : clamp((-2.1 - b.lat) * 0.1 - b.psi * 2, -1, 1),
            gas: 0.12,
            brake: 0.25,
            hand: 0,
            nos: 0,
          }
        : i;
    const env = {
      curve: s => this.path.curve(s),
      half: this.half(),
      wet: Math.max(S.rain * (1 - S.tun), this.seasons.wet()),
      draft: (this.draft || 0) * (1 + this.perk('draft')),
      manual: this.manual && !this.flow.on,
      locks: this.house.locks && !this.flow.on,
    };
    if (this.fast && !hold) input = this.fast.input(dt, input, env);
    if (!hold && !done) input = this.takedown.input(input, env); // held for the slow shot
    if (this.harm.out) {
      // a wreck: no engine, neither forwards nor back, wheels that hardly turn. It grinds to a halt and stays there
      input = { ...input, steer: input.steer * 0.4, gas: 0, nos: 0, brake: Math.max(input.brake, SEIZED), hand: 0, up: 0, down: 0 };
      b.rest = 0; // a held brake would put reverse in
      b.rev = false;
    } else if (this.fuel.empty) {
      // not a drop left: no engine either way, whoever drives. It rolls until it stands
      input = { ...input, gas: 0, nos: 0 };
      b.rest = 0;
      b.rev = false;
    }
    if (hold) {
      b.boost = i.gas;

      const revs = this.fast?.grid(dt, i);
      b.rpm =
        revs != null
          ? revs * b.spec.redline
          : lerp(b.rpm, 950 + i.gas * (b.spec.redline * 0.72 + Math.sin(S.t * 31) * 260), 1 - Math.exp(-dt * 8));
      b.u = 0;
      b.w = 0;
      b.r = 0;
      b.thr = i.gas;
    } else if (!this.fast?.fly?.(dt)) {
      b.worn = this.damageMode === 'full' ? this.harm : null; // only here: a borrowed car is a sound one
      if (b.worn) {
        const { house } = this,
          now = (this.felt ||= {});
        now.v = b.rev ? 0 : b.u;
        now.steer = b.steer;
        now.brake = input.brake;
        now.load = b.rev ? 0 : input.gas;
        now.side = (b.r * b.u) / 9.81; // the fuel runs to one side of a holed tank
        live(this.harm, dt, now, house?.faults ?? 1, house?.spread ?? true);
        if (this.harm.jerk) this.E.rig.shake = Math.max(this.E.rig.shake, Math.abs(this.harm.jerk) * 5);
      }
      b.real = this.house.real && !this.fast ? this.real : null;
      b.real?.aids(!this.house.locks, this.house.traction); // anti-lock is the rule for brakes, `locks`
      b.pool = this.house.real && !this.fast ? this.puddles : null; // water you can feel, only with that rule
      const own = b.spec;
      b.spec = this.flow.spec(own); // the same object but in flow state
      this.drive(dt, input, env);
      b.spec = own;
      b.worn = b.real = b.pool = null;
    }
    if (!hold && !done) this.storm.push(dt);
    tell(this, dt); // the gutters of the pass
    if (!hold) this.fast?.after(dt);
    if (!hold && !this.fast && !this.job?.patrol) {
      this.log.step(dt, b, input, env, S);
      for (const f of this.log.take()) this.feat(f.name, f.pts, true);
      (this.ride ||= new Ride()).step(dt, this, input, env, S); // Gen's night, when he has been hired
    }
    if (!hold) this.slideboost.step(dt, input, b);
    cool(this.harm, dt, hold ? 0.1 : Math.min(1, b.thr + (b.burning && !this.flow.on ? 0.3 : 0)), this.mortal ? COOKED : LEFT);
    if (b.hit) this.crash(b.hit.v, b.hit.side, 'wall', b.hit.z);
    this.ail(dt);
    this.swap();
    this.sync(dt);
    this.grand?.step();
    if (this.mode === 'roam') this.battle.update(dt);
    const lat = b.lat;
    this.rewind.enter(); // the chance numbers of traffic and rivals are noted, to be drawn again
    try {
      this.traffic(dt);
      this.ramps.traffic(dt);
      this.ramps.look();
      this.race(dt);
    } finally {
      this.rewind.leave();
    }
    if (this.mode === 'roam') this.battle.knocks(dt);
    if (this.hot) this.rewind.enter(); // there the police are on the tape too
    try {
      this.police.step(dt);
      this.tools.step(dt);
      this.heli.step(dt);
      hunt(this, dt);
    } finally {
      if (this.hot) this.rewind.leave();
    }
    this.takedown.step(dt);
    this.job?.step(dt);
    if (this.job?.dirty) {
      this.job.dirty = false;
      this.marks();
    }
    if (b.lat !== lat) this.shoved();
    this.ghost.step(dt);
    this.crowd.step(dt);
    this.door.step();
    this.feats(dt);
    this.zones.step(dt);
    this.groove.step(dt);
    this.knocks.step(dt);
    this.nightly.step(dt);
    this.fanclub.step(dt);
    this.dares.step(dt);
    this.gig.step(dt);
    this.flow.step(dt);
    this.taxi.step(dt);
    this.fuel.step(dt);
    this.slips.step();
    this.cup.step();
    this.mail.step(dt);
    this.rise.step(dt);
    this.shadow.step(dt);
    if (this.mode === 'roam') this.look(dt);
    if (this.padGo) {
      this.padGo = false;
      if (!this.E.busy()) this.action();
    }
    if (done && (this.endT -= dt) <= 0 && this.result) {
      const r = this.result,
        ev = this.ev;
      this.result = null;
      const out = ev.slip
        ? { slip: this.slips.out }
        : ev.cup
          ? { cup: this.cup.out }
          : ev.mail || ev.rise
            ? {}
            : ev.type === 'job'
              ? this.career.finishJob(ev.id, r)
              : this.career.ended(ev.id, r);
      if (!ev.slip && !ev.mail && !ev.rise && !ev.cup && ev.type !== 'job') history.ended(this.career.state, ev, out, r.score); // the car's book
      if (ev.id === 'pass5' && !this.career.state.gutter) this.career.state.gutter = out.teach = 1; // her lesson, once
      const bonus = ev.slip || ev.mail || ev.rise || ev.cup || ev.type === 'job' ? 0 : this.nights.timed(ev, out);
      const nightly = ev.cup || ev.rise ? null : this.nightly.finished(ev, out, r);
      if (!ev.cup && !ev.rise) this.fanclub.finished(ev, out);
      this.save();
      this.E.showResults(ev, { ...r, ...out, bonus, nightly });
    }
    this.career.state.stats.km += (b.speed * dt) / 1000;
    if (!this.job?.patrol) this.career.note('km', (b.speed * dt) / 1000); // the car book
    if (!this.job?.patrol) this.tale.step(dt, (b.speed * dt) / 1000, this.career.state.current);
    if (S.di === 2 && !this.job?.patrol && !this.flow.on) this.career.note('speed', b.speed * 3.6);
    if (!this.flow.on) this.career.state.stats.topKmh = Math.max(this.career.state.stats.topKmh || 0, Math.round(b.speed * 3.6));
    if ((this.saveT = (this.saveT || 0) + dt) > 12) this.save();
    this.house.step();
    this.rewind.record(dt);
    this.replay.tick(dt);
    this.jump.watch(dt);
  }
  save() {
    this.saveT = 0;
    this.stow();
    this.E.save();
  }
  read() {
    // keys, touch and gamepad
    const h = this.E.held,
      i = this.inp;
    let st = (h.right ? 1 : 0) - (h.left ? 1 : 0),
      gas = h.gas ? 1 : 0,
      br = h.brake ? 1 : 0,
      hand = h.hand ? 1 : 0,
      nos = h.nos ? 1 : 0,
      up = 0,
      down = 0,
      tool = h.tool ? 1 : 0,
      crew = h.crew ? 1 : 0,
      lamps = h.lamps ? 1 : 0;
    let pad = null;
    try {
      pad = [...(navigator.getGamepads?.() || [])].find(p => p?.connected && p.mapping === 'standard');
    } catch {}
    this.rewind.pad(pad); // X held
    if (pad) {
      const x = pad.axes[0];
      if (Math.abs(x) > 0.12) st = sgn(x) * ((Math.abs(x) - 0.12) / 0.88) ** 1.5;
      const B = k => pad.buttons[k]?.value || 0;
      gas = Math.max(gas, B(7));
      br = Math.max(br, B(6));
      hand = Math.max(hand, B(0) > 0.5 ? 1 : 0);
      nos = Math.max(nos, B(1) > 0.5 ? 1 : 0);
      up = B(5) > 0.5 ? 1 : 0;
      down = B(4) > 0.5 ? 1 : 0;
      if (B(3) > 0.5 && !this.y0) this.flash();
      this.y0 = B(3) > 0.5;
      // Start or Back does what Enter does at a marker; a press held over from a menu does not count
      const go = B(9) > 0.5 || B(8) > 0.5;
      if (go && this.go0 === false) this.padGo = true;
      this.go0 = go;
      tool = B(12) > 0.5 ? 1 : tool;
      crew = B(11) > 0.5 ? 1 : crew;
      lamps = B(13) > 0.5 ? 1 : lamps;
      if (B(14) > 0.5 && !this.f0) this.flow.press();
      this.f0 = B(14) > 0.5;
      if (B(15) > 0.5 && this.kit0 === false) this.patch();
      this.kit0 = B(15) > 0.5;
    }
    if (lamps && !this.l0) this.blackout.toggle();
    this.l0 = lamps;
    i.tool = tool;
    i.crew = crew;
    if (!pad && this.E.thumbs) ({ st, gas } = this.E.thumbs.drive(h, { st, gas }, this.mode, this.body.u));
    const u = up || h.up ? 1 : 0,
      d = down || h.down ? 1 : 0;
    i.up = u && !this.u0;
    i.down = d && !this.d0;
    this.u0 = u;
    this.d0 = d;
    i.steer = st;
    i.gas = gas;
    i.brake = br;
    i.hand = hand;
    i.nos = nos;
    i.clutch = h.clutch || (pad && pad.buttons[2]?.value > 0.5) ? 1 : 0;
    i.fine = h.fine ? 1 : 0;
    i.pad = !!pad;
    return i;
  }
  /** One step of the car: physics, the walls of a crossing and the hand-over to the crossing road */
  drive(dt, inp, env) {
    const b = this.body;
    const door = !this.tdrive?.on && this.door.near(); // at the mouth of the parking garage: its own walls, and the change from one road to the other
    const far = this.ramps.on ? null : this.far; // a road of the big map: its own width and hills
    let pass = this.E.S.di === PASS || this.E.S.di === GARAGE || !!far,
      hill = far || (this.E.S.di === PASS ? { grade, walls: passWalls } : tower);
    const slip = !pass && !door && this.ramps.hill();
    if (slip) ((pass = true), (hill = slip));
    const hide = this.hideouts?.near() || this.fuel?.near(); // a hiding place's lane, or something that fell: the walls there
    let c = this.E.S.di === DOWN && !door ? crossAt(this.road, b.s, 40) : null;
    if (this.E.S.di === DOWN) env.slope = this.path.slope(b.s); // the streets climb and fall: js/hills.js
    if (!c && !pass && !door && !hide) this.roll(dt, inp, env);
    else {
      // near a crossing: our own walls, in steps as fine as the tyres', so no corner can be jumped
      const n = Math.ceil(dt / 0.006),
        half = env.half;
      let hit = null,
        shifted = false,
        i = inp;
      env.half = 1e9;
      for (let k = 0; k < n; k++) {
        if (pass) env.slope = hill.grade(b.s, b.lat);
        else env.slope = this.E.S.di === DOWN ? this.path.slope(b.s) : 0;
        env.flow = pass && hill === tower ? tower.flow(b.s) : 0;
        this.roll(dt / n, i, env);
        if (this.E.S.di === PASS) this.gutter.step(b, dt / n, i, env.wet);
        shifted ||= b.shifted;
        const h = hide ? hide(b) : c ? this.walls(c) : this.door.near() ? tower.mouth(b, pass) : pass ? hill.walls(b) : b.hit;
        if (h && (!hit || h.v > hit.v)) hit = h;
        if (h) this.gutter.spoil();
        if (c && Math.abs(b.lat) > HALF && Math.abs(b.s - c.s) <= WALL) {
          this.handOver(c);
          c = crossAt(this.road, b.s, 40);
        }
        if (hill?.turnoff || hill?.spur) hill = this.turnOff(hill);
        if ((c || slip || far?.slip) && this.ramps.step()) {
          // on to a slip road or off it
          const on = this.ramps.hill() || farOf(this.E.S.di);
          pass = !!on;
          hill = on || hill;
          env.slope = 0;
          c = this.E.S.di === DOWN ? crossAt(this.road, b.s, 40) : null;
        }
        if (door && !hide && this.door.pass()) pass = this.E.S.di === GARAGE;
        if (i.up || i.down) i = { ...i, up: 0, down: 0 }; // one press, one gear
      }
      env.half = half;
      b.hit = hit;
      b.shifted = shifted;
    }
  }
  /** A step on the wheels, or through the air over a crest downtown (js/hills.js) */
  roll(dt, inp, env) {
    const b = this.body,
      q = this.crest;
    if (q.air) q.fly(b, dt, inp, env.half);
    else b.step(dt, inp, env);
    if (this.E.S.di === DOWN || this.E.S.di === HALL) q.landed ||= q.step(b, this.path, dt);
    else if (q.h || q.vy) q.rest();
  }
  /** What is seen and felt of it */
  crested(dt) {
    const { S, rig, P, fx } = this.E,
      b = this.body,
      q = this.crest;
    if (q.landed) {
      q.landed = false;
      const k = clamp(q.drop / 6, 0, 1);
      this.moves.flew(q.t);
      if (q.t > 0.12) {
        rig.shake = Math.max(rig.shake, 0.06 + 0.24 * k);
        P.sfx?.(k > 0.3 ? 'hit' : 'scrape', 0.2 + 0.5 * k);
        const m = this.E.hero().group.matrixWorld;
        for (const x of [-0.7, 0.7]) {
          const at = this.v3.set(x, 0.15, 1.4).applyMatrix4(m).clone();
          fx.dust(at, 0.35 + 0.5 * k);
          if (k > 0.35) fx.sparks(at, null, 8);
        }
      }
      q.t = 0;
    }
    if (this.fast) return;
    S.air = S.under = q.h;
    S.nose = q.nose(b, this.path, dt);
  }
  /** At the mouth of a side road (js/turnoff.js): over to its metres, or back. Returns the road to go on with */
  turnOff(road) {
    const b = this.body,
      way = road.turnoff || road,
      from = b.lat,
      turn = way.pass(b, !!road.spur);
    if (turn === null) return road;
    this.E.rig.turn(turn, from, b.lat);
    this.E.setRoad(road.spur ? way.main : way.id);
    this.passed = {};
    this.marks();
    return this.far;
  }
  /** The drivable shape at crossing c is a cross: this road and the other. Push the car back into it. Returns the hit, if any. */
  walls(c, b = this.body, road = this.road) {
    const [neg, pos] = arms(road, c, armOpen);
    let hit = null;
    const meet = (deep, nx, ny, open) => {
      if (deep <= 0) return;
      b.s -= nx * deep;
      b.lat -= ny * deep;
      const h = b.touch(nx, ny, open);
      if (h && (!hit || h.v > hit.v)) hit = h;
    };
    // where a road ends or is closed, a wall right across
    if (!pos) meet(b.lat + b.reach(0, 1) - WALL, 0, 1);
    if (!neg) meet(b.reach(0, -1) - b.lat - WALL, 0, -1);
    if (!armOpen(road, c, 1)) meet(b.s - c.s + b.reach(1, 0) - WALL, 1, 0);
    if (!armOpen(road, c, -1)) meet(b.reach(-1, 0) - b.s + c.s - WALL, -1, 0);
    // the four corner blocks. The car meets one flat on its side walls, or with its own side against the corner itself
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        const dx = c.s + x * WALL - b.s,
          dy = y * WALL - b.lat;
        let deep = b.reach(0, y) - dy * y,
          nx = 0,
          ny = y,
          open = 0;
        const least = (d, ax, ay, way = 0) => {
          if (d < deep) {
            deep = d;
            nx = ax;
            ny = ay;
            open = way;
          }
        };
        least(b.reach(x, 0) - dx * x, x, 0);
        if (deep <= 0) continue;
        const cs = Math.cos(b.psi),
          sn = Math.sin(b.psi),
          out = -sgn(dy * cs - dx * sn); // the corner is to our right: the way past it is to the left
        for (const [ax, ay, way] of [
          [cs, sn, out],
          [-cs, -sn, -out],
          [-sn, cs, 0],
          [sn, -cs, 0],
        ])
          if (ax * x >= 0 && ay * y >= 0) least(b.reach(ax, ay) - dx * ax - dy * ay, ax, ay, way);
        meet(deep, nx, ny, open);
      }
    return hit;
  }
  /** Another car has pushed us sideways: not into a wall */
  shoved() {
    const b = this.body,
      c = this.E.S.di === DOWN ? crossAt(this.road, b.s, 40) : null,
      hide = this.hideouts?.near() || this.fuel?.near();
    if (hide) return hide(b);
    if (c) return this.walls(c);
    if (this.door.near()) return tower.mouth(b, this.E.S.di === GARAGE);
    if (this.E.S.di === PASS) return passWalls(b);
    if (this.ramps.hill()) return this.ramps.hill().walls(b);
    if (farOf(this.E.S.di)) return this.far.walls(b);
    if (this.E.S.di === GARAGE) return tower.walls(b);
    const side = sgn(b.lat),
      max = this.half() - b.reach(0, side);
    if (Math.abs(b.lat) > max) {
      b.lat = side * max;
      b.touch(0, side);
    }
  }
  /** Count the car's place on the crossing road. Speed, slip and spin are in its own frame and stay. */
  handOver(c) {
    const b = this.body,
      p = reproject(this.road, c.road, b.s, b.lat),
      psi = b.psi + p.turn;
    this.E.rig.turn(p.turn, b.lat, p.lat);
    b.s = p.s;
    b.lat = p.lat;
    b.psi = psi - Math.round(psi / (2 * Math.PI)) * 2 * Math.PI;
    this.E.setRoad(c.road);
    this.passed = {};
    this.marks();
  }
  swap() {
    // tunnels join the roads, whichever way you drive; in free roam the lane picks the way at a fork
    const { S } = this.E,
      b = this.body,
      path = this.path;
    if (this.ramps.on) return this.ramps.swap();
    if (path.open) return;
    const L = path.len,
      dir = b.s >= L - SWAP && !path.dead ? 1 : b.s < SWAP ? -1 : 0;
    if (!dir) return;
    const from = this.road,
      branch = exits(from, dir)[1],
      away =
        (this.jump.on || this.tdrive.on || this.school.on || (this.ev && this.ev.road !== branch)) && (remote(branch) || this.jump.kept), // (nor a borrowed lorry into the city) a run through the city never strays up the mountain or out of town
      to = this.grand && this.mode === 'run' ? this.grand.swap(from, dir) : pick(from, dir, b.lat, !this.free || !this.E.forks || away);
    if (!to) return void this.grand.back(); // the grand loop goes its own way through every tunnel
    const di = ROAD[to].di,
      len = di < DOWN ? this.paths[di].len : ROAD[to].len,
      ds = dir > 0 ? -(L - 2 * SWAP) : len - 2 * SWAP,
      wasDown = S.di >= DOWN,
      down = di >= DOWN;
    b.s += ds;
    carry(this, from, to, ds, dir);
    if (di !== S.di) this.E.enter(di, to);
    else this.E.setRoad(to);
    for (const t of this.E.traffic)
      if (t.on) {
        if (wasDown && t.road !== from) {
          this.drop(t);
          continue;
        }
        if (!this.mix.follow(t, to)) {
          this.drop(t);
          continue;
        }
        t.s += ds;
        if (wasDown || down) t.road = to;
        if (from === 'pass') t.lane = t.dir > 0 ? LANE[1] : LANE[2];
        if (down && t.hold != null) {
          t.lane = Math.sign(t.lane) * (Math.abs(t.lane) > 3.75 ? 5.4 : 2.1);
          release(t); // no patterns on a street
        }
        if (t.s < 2 || t.s > len - 2) this.drop(t);
      }
    this.arrive();
  }
  sync(dt) {
    // hand the state to the renderer
    const { S } = this.E,
      b = this.body,
      p = b.spec,
      path = this.path;
    S.s = b.s;
    S.lat = b.lat;
    S.v = b.speed;
    S.vl = b.across();
    S.yaw = b.psi;
    S.beta = b.rev ? 0 : b.beta;
    S.rpm = (b.rpm * 7400) / p.redline;
    S.gear = b.rev ? 'R' : b.gear;
    S.brake = (b.rev ? this.inp.gas > 0.1 : this.inp.brake > 0.1) || this.mode === 'grid' ? 1 : 0;
    S.load = lerp(S.load, this.inp.gas, 1 - Math.exp(-dt * 9));
    S.steer = clamp(b.steer * 0.55 + clamp(b.beta, -0.6, 0.6) * (b.rev ? -1.1 : 1.1), -1, 1);
    S.ind = 0;
    S.sig = 0;
    S.clock += dt / 4;
    if (S.flash > 0) S.flash -= dt;
    S.tun =
      S.di === GARAGE
        ? tower.roofed(b.s)
        : this.ramps.on
          ? this.ramps.covered
          : path.open
            ? 0
            : Math.max(
                1 - clamp((b.s - TUN + 24) / 30, 0, 1),
                clamp((b.s - ROAD[this.road].mouth + 6) / 30, 0, 1),
                ROAD[this.road].far?.roofed(b.s) || 0,
              );
    this.nosT = clamp((this.nosT || 0) + (b.burning ? dt * 7 : -dt * 3), 0, 1);
    S.nos = this.nosT;
    this.crested(dt);
    this.sway.step(dt); // S.pitch, S.roll, S.heave
    S.rush = clamp((b.speed - 38) / 45, 0, 1) + this.nosT * 0.85;
    if (dt > 0 && (S.di >= DOWN || this.ramps.on)) this.lastG = null;
    else if (dt > 0) {
      const g = this.G(S.di, b.s),
        d = mod(g - (this.lastG ?? g) + this.loop / 2, this.loop) - this.loop / 2;
      this.lastG = g;
      if (Math.abs(d) < 60) this.gone += d;
    }
    this.train?.draw(); // the last train is where the clock says, while rewinding too
  }
  crash(v, side, what, z = -0.8) {
    if (this.jump.on) return this.jump.crash(v, side, what, z);
    if (this.tdrive.on) return this.tdrive.crash(v, what);
    if (this.school.on) return this.school.crash(v);
    const { rig, fx, P, S } = this.E,
      b = this.body;
    this.scr = this.scr || 0;
    const knock = this.knocks.hit(v, this.perk('brush')); // or only a brush: js/clean.js
    this.nights.touch(knock);
    this.nightly.touch(v, knock);
    this.fanclub.touch(v, knock);
    this.dares.touch(v, knock);
    this.rise.touch(v, knock);
    this.gig.touch(v);
    this.flow.touch(v);
    if (knock) this.moves.touched();
    this.taxi.touch(v);
    this.rewind.crashed(v);
    if (v > 1.2) this.slideboost.lose();
    this.takedown.crashed(v);
    // where: z is metres behind the middle. A wall says how far round the car it was, another car only which side
    const ahead = clamp((-2 * z) / b.length, -1, 1);
    this.hurt(v, ahead, side * (what === 'wall' ? Math.sqrt(1 - ahead * ahead) : 0.85));
    if (what === 'wall') this.job?.scraped?.(v);
    if (!this.job?.patrol) this.tale.crash(v, what, side, z, this.road);
    if (v > 1.2) {
      rig.shake = Math.max(rig.shake, Math.min(0.5, v * 0.045));
      P.sfx?.(v > 3.5 ? 'hit' : 'scrape', clamp(v / 14, 0.25, 1));
    } else if (S.t - this.scr > 0.16 && b.speed > 8) {
      this.scr = S.t;
      P.sfx?.('scrape', 0.35);
    }
    const m = this.E.hero().group.matrixWorld,
      at = this.v3
        .set((side * b.width) / 2, 0.45, z)
        .applyMatrix4(m)
        .clone();
    if (what === 'wall' && b.speed > 7) {
      const a = this.path.at(b.s).a,
        u = b.along();
      fx.sparks(at, new THREE.Vector3(Math.sin(a) * u * 0.55, 1.5, -Math.cos(a) * u * 0.55), Math.min(14, (2 + v * 3) | 0));
    }
    if (v > 4) fx.dust(at, clamp(v / 14, 0.2, 1));
    if ((this.mode === 'roam' ? knock : v > 2.6) && !this.safe() && !this.forgiven()) this.dropSkill();
    if (this.ev?.type === 'tofu') this.jolt(v);
  }
  /** What damage does to your own car: 'full', 'show' (only recorded and drawn) or 'off'. js/rules.js, the player's choice */
  get damageMode() {
    return this.house?.damage ?? 'full';
  }
  /** Can your car be wrecked now, and how easily (js/harm.js `bruise`)? Not during the first lessons */
  get mortal() {
    return (
      this.damageMode === 'full' &&
      (this.mode === 'run' || !!this.battle?.on || (this.mode === 'roam' && !this.E.lesson?.())) &&
      (this.house?.wreck ?? 'last')
    );
  }
  /** Your own car made whole: the fine after an arrest pays for that too */
  mend() {
    whole(this.harm);
    this.wreckT = this.limped = 0;
    const c = this.career.state.cars[this.career.state.current];
    if (c) delete c.harm;
  }
  /** Your car's damage in free roam goes into the save with the car (js/mechanic.js) */
  stow() {
    const s = this.career.state,
      c = s.cars[s.current];
    if (!c || this.mode !== 'roam' || this.ev || this.harmed !== s.current) return;
    const list = pack(this.harm);
    if (list) c.harm = list;
    else delete c.harm;
  }
  /** And back on to the car that stands there */
  unstow(id) {
    unpack(this.damageMode === 'off' ? null : this.career.state.cars[id]?.harm, this.harm);
    this.harmed = id;
    this.wreckT = this.limped = 0;
  }
  /** Wrecked in free roam: the drive is over. Whoever was chasing you has you, and a truck takes the car to the nearest mechanic */
  tow() {
    if (this.towing) return;
    this.towing = true;
    const s = this.career.state,
      di = this.E.S.di,
      shops = SHOPS.filter(p => p.kind === 'garage' && p.di === di && !(p.chapter > this.career.chapter())),
      far = p => Math.abs(p.s - this.body.s) + (p.road && p.road !== this.road ? 5000 : 0),
      shop = shops.sort((a, b) => far(a) - far(b))[0] || SHOPS[0],
      law = this.police.busy ? this.police.wrecked() : null,
      { last } = this.battle, // a battle that ended with it
      fee = towFee(s.cash);
    s.cash -= fee;
    this.dropSkill();
    this.save();
    this.E.towed({ shop, fee, lost: last?.why === WRECK ? last.name : null, ...law });
    if (last?.why === WRECK) this.battle.last = null; // said on the truck's card
  }
  /** A bigger nitro bottle by `more` of its size, or its own size again (js/perks.js `nitro`) */
  tank(more) {
    const b = this.body,
      p = b.spec;
    if (!more && p.bottle === undefined) return;
    const own = (p.bottle ??= p.nitro),
      n = own * (1 + more);
    if (p.nitro !== n) b.nitro = Math.min(b.nitro, (p.nitro = n));
  }
  /** A police car you have put out: a skill mends a little of your own (js/perks.js `mend`) */
  salvage() {
    const n = this.perk('mend');
    if (!n || this.damageMode === 'off' || !heal(this.harm, n)) return;
    this.E.P.sfx?.('buy');
    this.E.pop(`Takedown: ${Math.round(n * 100)}% repaired`, 'good');
  }
  /** How much harder your car hits others than an ordinary one: some are built for it (js/guard.js) */
  get ramming() {
    return this.job?.patrol || this.jump?.lent || this.tdrive?.on || this.school?.on ? 1 : ramOf(this.career.state.current);
  }
  /** How much of a blow gets through: less in a police car, whose work is ramming, and in a chase in free roam, where the police ram you again and again */
  get spared() {
    return this.job?.patrol ? RAM : this.mode === 'roam' && this.police.busy ? CHASED : 1;
  }
  /** A blow to your own car. ahead, right: where, as in js/harm.js */
  hurt(v, ahead, right) {
    if (this.damageMode === 'off' || this.flow.on) return; // flow state: somebody else drove it there
    const h = this.harm,
      was = health(h),
      { hit, agains, winds } = h;
    bruise(h, v, ahead, right, this.mortal, this.spared * (1 + this.perk('hurt')) * (this.house?.blows ?? 1));
    if (h.kin) this.mended(agains, winds);
    // a hard hit wakes the car up (js/kintsugi.js, Blood up)
    if (h.kin?.anger && h.hit > hit && v > 6 && !h.out && this.damageMode === 'full')
      this.body.nitro = Math.min(this.body.spec.nitro, this.body.nitro + h.kin.anger);
    this.ailing(was);
  }
  /** Damage by a tool: spikes, an engine lock */
  sap(part, n) {
    if (this.damageMode === 'off') return;
    const was = health(this.harm),
      { agains, winds } = this.harm;
    sap(this.harm, part, n * this.spared * (1 + this.perk('hurt')), this.mortal);
    if (this.harm.kin) this.mended(agains, winds);
    this.ailing(was);
  }
  /** What the gold seams have just saved is said */
  mended(agains, winds) {
    const h = this.harm;
    if (this.damageMode !== 'full' || (h.agains === agains && h.winds === winds)) return;
    this.E.P.sfx?.('unlock');
    this.E.pop(h.agains > agains ? 'Once more. The gold held' : 'Second wind', 'good');
  }
  /** Brought home broken: scars for the gold tree. key: what it was, null for the open road */
  scar(key) {
    if (this.damageMode !== 'full' || this.job?.patrol) return 0;
    return this.career.scarred(key, this.harm);
  }
  /** The repair kit: the worst working part is patched while you drive (js/harm.js `patch`) */
  patch() {
    const h = this.harm;
    if (this.damageMode !== 'full' || this.job?.patrol || h.patch > 0 || h.out) return;
    if ((this.mode !== 'run' && this.mode !== 'roam') || this.jump.on || this.tdrive.on || this.school.on || this.towing) return;
    const part = patch(h);
    if (part) {
      this.patching = [part, h.kits];
      return this.E.P.sfx?.('buy');
    }
    if (!h.gear?.kits) return this.E.pop('No repair kit on board', 'warn');
    this.E.pop(h.kits >= h.gear.kits ? 'The repair kit is used up' : 'Nothing bad enough to patch', 'warn');
  }
  ailing(was) {
    if (this.damageMode === 'full' && this.mode === 'roam' && !this.battle.on && was >= 0.35 && health(this.harm) < 0.35)
      this.E.pop(this.police.busy ? 'Badly damaged. Find a repair bay' : 'Badly damaged. A mechanic can repair it', 'warn');
  }
  /** Said once each, when something begins to go wrong in its own way. One line at a time, the worst first */
  gripe(h, dt) {
    const said = (this.griped ||= {});
    this.gripeT = Math.max(0, (this.gripeT || 0) - dt);
    for (const [id, on, off, text] of GRIPES) {
      if (said[id]) {
        if (off(h)) said[id] = false;
      } else if (on(h) && !h.out && !this.gripeT) {
        said[id] = true;
        this.gripeT = 3.2;
        this.E.pop(text, 'warn');
      }
    }
  }
  /** A wreck rolls on without its engine and then ends the event. Until then it can still be rewound */
  ail(dt) {
    const h = this.harm,
      chased = this.mode === 'roam' && this.police.busy;
    if (chased && !this.chased) h.agains = h.winds = h.kits = 0; // every chase begins with both of them ready, and full repair kits
    this.chased = chased;
    if (this.damageMode !== 'full') return;
    this.gripe(h, dt);
    if (h.out && !this.wreckT && !this.limped && this.perk('limp')) {
      this.limped = 1; // once, until the car has been to a garage
      revive(h);
      this.E.P.sfx?.('charge3');
      this.E.pop('Last legs. It limps on, once', 'good');
    }
    if (this.patching && !(h.patch > 0)) {
      if (!h.out && h.kits >= this.patching[1]) this.E.pop(`${NAMES[this.patching[0]][0]} patched`, 'good');
      this.patching = null;
    }
    if (!h.out) return void (this.wreckT = 0);
    if (this.slideboost.charge) this.slideboost.lose();
    const roam = this.mode === 'roam' && !this.battle.on;
    if ((this.mode !== 'run' && !roam && !this.battle.on) || this.towing) return;
    if (!this.wreckT) {
      this.dropSkill();
      this.E.P.sfx?.('deny');
      this.E.pop('Wrecked', 'bad');
    }
    if ((this.wreckT += dt) < ROLL) return;
    if (roam) return this.tow();
    if (this.battle.on) {
      this.battle.end(false, WRECK);
      this.tow(); // finished is finished: a battle is free roam too
    } else if (this.job) this.job.end(false, WRECK);
    else this.end(false, WRECK);
  }
  /** A knock to the tofu. Rubbing is free; a hit counts once however many steps it lasts, and no one hit takes more than a fifth. */
  jolt(v) {
    const t = this.tray,
      add = Math.min(0.2, (v - 1.5) * 0.03);
    if (add <= 0) return;
    if (t.hit <= 0) {
      t.hit = 1;
      t.add = 0;
    }
    if (add > t.add) {
      this.spill = Math.min(1, this.spill + add - t.add);
      t.add = add;
      t.pouring = 0.5;
    }
  }
  /** The water in the tray follows the car's weight about half a second behind, so taps on a key and kerbs do nothing: it takes a
   *  corner or a stop held hard, or a big slide, to send it over the side. */
  slosh(dt) {
    const b = this.body,
      t = this.tray,
      k = 1 - Math.exp(-dt / 0.5);
    t.hit -= dt;
    // the jerk of a hit is already paid for
    if (t.hit < 0.6) {
      t.x += (clamp((b.r * b.u) / 9.81, -1.5, 1.5) - t.x) * k;
      t.y += (clamp(b.ax / 9.81, -1.2, 1.2) - t.y) * k;
    }
    const load = Math.hypot(t.x, t.y),
      angle = b.speed > 6 && !b.rev ? Math.abs(Math.atan2(b.w, b.u)) * 57.3 : 0,
      rise = Math.max(0, load - 0.85) * 0.23 + (angle < 160 ? clamp((angle - 14) / 25, 0, 1) * 0.2 : 0);
    t.pouring = rise > 0.004 ? 0.25 : t.pouring - dt;
    // it settles quickly on a smooth stretch, slowly otherwise
    this.spill = clamp(this.spill + (rise || (load < 0.6 ? -0.025 : -0.01)) * dt, 0, 1);
  }
  /** Meet another car: see collide(). Returns how hard it was, in m/s. o: {s, lat, psi, v (along the road), vl, len, wid, off, mass} */
  bump(o, dt, who) {
    if (this.jump.ghost) return 0; // nobody is in the car
    const b = this.body,
      // as they were before the blow: whose push was it?
      was = who && [b.along(), b.across(), o.v, o.vl, o.s - b.s, o.lat - b.lat, o.psi || 0],
      hit = collide(b, o, dt);
    if (!hit) return 0;
    if (was && hit.v > 0.8) this.takedown.touched(who, ...was, hit.v);
    if (hit.v > 0.8) this.crash(hit.v, hit.side, 'car', hit.z);
    this.hitCar = Math.max(this.hitCar || 0, hit.v);
    this.job?.touched?.(hit.v, who || null);
    return hit.v;
  }

  // ---------- traffic ----------
  drop(t) {
    t.on = t.parked = false;
    t.hold = null; // the line it kept on a house night (js/gigtraffic.js)
    t.o.group.visible = false;
    this.mix?.bare(t);
  }
  clearTraffic(r) {
    if (town(this.E.S.di) === DOWN) return clearCity(this, r);
    for (const t of this.E.traffic) if (t.on && Math.abs(t.s - this.body.s) < (r ?? 1e9)) this.drop(t);
  }
  traffic(dt) {
    listen(this); // whose siren is on (js/siren.js)
    if (this.E.S.di === DOWN) return cityTraffic(this, dt);
    if (this.E.S.di === PASS) return passTraffic(this, dt);
    if (farOf(this.E.S.di)) return farTraffic(this, dt);
    if (this.E.S.di === GARAGE) return cityTraffic(this, dt); // nobody else is parking tonight, but the street outside goes on
    const { S, traffic, P } = this.E,
      away = this.ramps.ghost(), // the player is on a slip road
      b = away || this.body,
      face = Math.cos(b.psi) < 0 ? -1 : 1,
      dens = this.mode === 'show' ? 0 : this.ev ? (this.ev.traffic ?? 0.5) : this.battle.on ? 0.3 : this.nights.dens,
      max = Math.round(traffic.length * this.house.busy(dens)),
      L = this.paths[S.di].len,
      on = traffic.filter(t => t.on).length,
      flow = !!this.flow?.on, // the traffic parts for it, and nobody new turns up close ahead
      taken = (s, lane, dir) =>
        traffic.some(o => o.on && Math.abs(o.lat - lane) < 1.6 && Math.abs(o.s - s) < 26) ||
        (dir === face && this.ev?.apart && traffic.some(o => o.on && o.dir === dir && Math.abs(o.s - s) < this.ev.apart)) || // never a wall of cars
        this.rivals.some(r => Math.abs(this.local(r.g) - s) < 26 && Math.abs(r.lat - lane) < 2) ||
        this.ramps.kerb().some(o => Math.abs(o.lat - lane) < 1.6 && Math.abs(o.s - s) < 26) || // a slip road's car in the kerb lane
        this.hideouts?.lying.some(k => Math.abs(k.T.s - s) < 75) || // where something has come down
        this.police.tactics.keeps(lane) || // down which the heavy unit is coming
        (this.hot && !this.hot.clear(s)), // a road block
      night = this.gig?.on && this.mode === 'roam'; // a house night has fewer cars, in patterns (js/gigtraffic.js)
    if (night)
      crowd(this, dt, { b, face, road: this.road, lo: 6, hi: L - 6, pace: 16, tow: true, clear: (s, lat, dir) => !taken(s, lat, dir) });
    let n = on;
    for (const t of traffic) {
      if (!t.on) {
        if (night || t.taken || n >= max || Math.random() > dt * 3.2) continue;
        this.mix.wear(t, this.road);
        const lane = this.mix.lane(t, LANE[(Math.random() * 4) | 0]),
          dir = lane < 0 ? 1 : -1,
          own = ((t.ty.kmh[0] + Math.random() * (t.ty.kmh[1] - t.ty.kmh[0])) / 3.6) * 1.12,
          slow = (dir === face && own < b.speed + 1) || dir !== face,
          s = b.s + face * (slow ? (flow ? 290 : 170) + Math.random() * (flow ? 135 : 230) : -60 - Math.random() * 50);
        if (this.mode === 'grid' || s < 6 || s > L - 6 || taken(s, lane, dir) || this.mix.wrong(t, this.road, s, dir, face)) {
          this.mix.bare(t);
          continue;
        }
        Object.assign(t, {
          on: true,
          s,
          lat: lane,
          lane,
          own,
          v: own * dir,
          vl: 0,
          dir,
          brake: 0,
          ...hull(t),
          mass: t.ty.mass || (t.len > 8 ? 9500 : t.len > 6 ? 5200 : t.len < 3.6 ? 850 : 1350),
          yaw: 0,
          stun: 0,
          side: 0,
          mad: 0,
        });
        t.o.group.visible = true;
        n++;
      }
      let want = t.own;
      const dir = t.dir,
        look = (s, lat, v, len) => {
          if (Math.abs(lat - t.lat) > 1.9) return;
          const gap = (s - t.s) * dir - (len + t.len) / 2;
          if (gap > -1 && gap < 8 + Math.abs(t.v) * 0.7) {
            want = Math.min(want, Math.max(0, v * dir + (gap - 5) * 0.5));
            return true;
          }
        };
      let aside = 0; // round a car parked at the kerb, and out of the way of a siren
      for (const o of traffic)
        if (o !== t && o.on) {
          const gap = (o.s - t.s) * dir;
          if (!o.parked) look(o.s, o.lat, o.v, o.len);
          else if (o.lat * t.lane > 0 && gap > -8 && gap < 45) aside = Math.max(aside, Math.abs(t.lane) > 4 ? 1.2 : 0.25);
        }
      const past = (s, lat) => {
        // round one who stands at the kerb
        const gap = (s - t.s) * dir;
        if (lat * t.lane > 0 && gap > -8 && gap < 45) aside = Math.max(aside, Math.abs(t.lane) > 4 ? 1.2 : 0.25);
      };
      if (this.hot) want = Math.min(want, this.hot.held(t));
      for (const r of this.rivals) if (r.kerbed) past(this.local(r.g), r.lat); // pulled over, or wrecked
      for (const r of this.rivals) if (!r.kerbed && (r.v > 8 || r.sore > 0)) look(this.local(r.g), r.lat, r.v, r.len);
      for (const o of this.ramps.kerb()) look(o.s, o.lat, o.v, o.len); // those leaving by a slip road, or coming in from one
      const fallen = this.hideouts?.slot(t); // something lies across a side of the road: one line past it
      if (fallen) {
        if (fallen.aside) aside = fallen.aside;
        want = Math.min(want, fallen.want);
      }
      for (const h of this.hostiles)
        if (h.on && h.road === this.road) {
          if (h.kerbed) {
            past(h.s, h.lat);
            continue;
          }
          look(h.s, h.lat, h.along(), h.length);
          const gap = (t.s - h.s) * dir;
          if (h.speed < 1 && Math.abs(Math.sin(h.psi)) > 0.5 && gap < 0 && Math.abs(h.lat - t.lat) < 3.6)
            want = Math.min(want, Math.sqrt(Math.max(0, -gap - t.len / 2 - 6) * 10)); // a road block
          if (gap > 0 && gap < 50 && h.along() * dir > t.v * dir + 4) aside = Math.abs(t.lane) > 4 ? -1 : -0.6;
        }
      const give = giveWay(this.road, t.s, t.lane, dir);
      if (give) {
        if (aside <= 0) aside = Math.min(aside, give.aside);
        want = Math.min(want, t.own * give.slow);
      }
      if (flow && aside <= 0 && Math.abs(t.s - b.s - face * 110) < 130) aside = Math.min(aside, -PART);
      const mine = !this.jump.ghost && look(b.s, b.lat, b.along(), b.length);
      if (mine && dir * b.along() < -6 && !t.mad) {
        t.mad = 1;
        P.horn?.();
      }
      const dodge = mine && dir * b.along() < 4 ? (flow && Math.abs(t.lat - b.lat) > 0.3 ? sgn(t.lat - b.lat) : sgn(t.lane)) * 0.95 : 0; // oncoming drivers edge towards the kerb; in flow state away from you, whichever side you are
      if (t.stun > 0) {
        t.stun -= dt;
        want = 0;
        t.yaw += t.spin * dt;
        t.spin *= Math.exp(-dt * 2.4);
      } else t.yaw *= Math.exp(-dt * 2);
      const sp = t.v * dir;
      t.brake = want < sp - 0.8 || want < 0.3 ? 1 : 0; // held at a standstill counts, so queues show red
      t.v += clamp(want - sp, -(t.stun > 0 ? 7 : 9) * dt, 3 * dt) * dir;
      t.vl +=
        ((t.stun > 0 ? 0 : clamp((t.lane + dodge - sgn(t.lane) * aside - t.lat) * 1.6, -2.4, 2.4)) - t.vl) *
        (1 - Math.exp(-dt * (t.stun > 0 ? 2.5 : 5)));
      const kerb = WALL - t.wid / 2;
      t.lat = clamp(t.lat + t.vl * dt, -kerb, kerb);
      t.s += t.v * dt;
      const d = (t.s - b.s) * face;
      if (d < -130 || d > 430 || t.s < 2 || t.s > L - 2) {
        this.drop(t);
        n--;
        continue;
      }
      Object.assign(box, { s: t.s, lat: t.lat, v: t.v, vl: t.vl, r: 0, len: t.body, wid: t.wid, off: t.off * dir, mass: t.mass });
      box.psi = t.yaw + Math.atan2(t.vl, Math.max(6, Math.abs(t.v))) * dir;
      const hit = away ? 0 : this.bump(box, dt);
      t.s = box.s;
      t.lat = clamp(box.lat, -kerb, kerb);
      t.v = box.v;
      t.vl = box.vl;
      if (hit > 2.5) {
        t.stun = 2.2 + Math.random() * 2;
        t.spin = box.r;
        t.side = 9;
      }
      const rel = t.s - b.s,
        gap = Math.abs(t.lat - b.lat) - (t.wid + b.width) / 2;
      if (t.side && t.side !== 9 && sgn(rel) !== t.side && hit === 0) {
        const dv = Math.abs(b.along() - t.v);
        P.whoosh?.(clamp((t.lat - b.lat) * 0.3, -0.9, 0.9), clamp(dv / 55, 0.3, 1));
        this.groove.leader.passed();
        const near = gap < NEAR && dv > 12 && b.speed > 14,
          head = t.dir * b.along() < 0;
        if (near)
          this.feat(head ? 'Near miss, head-on' : 'Near miss', Math.round((head ? 300 : 160) * clamp(dv / 30, 0.6, 2.2)), true, 'near');
        this.moves.pass(sgn(t.lat - b.lat) * face, gap, head, near);
        t.side = sgn(rel);
      } else if (!t.side) t.side = sgn(rel);
      this.poseCar(t, dt);
    }
  }
  poseCar(t, dt) {
    const far = farOf(this.E.S.di);
    if (far) return farPose(this, t, dt, far.path);
    const g = t.o.group,
      p = this.paths[this.E.S.di].at(t.s);
    g.position.set(p.x + Math.cos(p.a) * t.lat, p.y, p.z + Math.sin(p.a) * t.lat);
    g.rotation.set(0, -p.a + (t.dir < 0 ? Math.PI : 0) - t.yaw - Math.atan2(t.vl, Math.max(6, Math.abs(t.v))) * t.dir, 0);
    const indicator = t.stun > 0 && Math.abs(t.v) < 1.5 ? 2 : 0; // hazard lights: hit hard and stopped
    t.o.update({ dt, speed: Math.abs(t.v), brake: t.brake, t: this.E.S.t, rain: this.E.S.rain, indicator });
  }

  // ---------- rivals ----------
  race(dt) {
    if (this.cr) return this.cr.step(dt);
    const { S, traffic, fx } = this.E,
      b = this.body,
      run = this.mode === 'run' || this.mode === 'done';
    if (this.mode === 'run') this.time += dt;
    if (this.duo) return this.duo.step(dt, run);
    if (this.rivals.length && (S.di === PASS || (this.ev?.far && duelRoad(S.di)))) return passRace(this, dt, run);
    this.draft = 0; // also out there, or the slipstream you left the loop with would never end
    if (farOf(S.di)) return this.mode === 'run' ? this.rules(dt) : undefined; // nobody races out there yet: you and the clock
    let ahead = 0;
    if (this.ramps.on) return;
    const vs = b.along(),
      dr = (s, lat, len) => {
        const gap = (s - b.s) * sgn(vs) - (len + b.length) / 2;
        if (gap > 0 && gap < 28 && Math.abs(lat - b.lat) < 1.5 && Math.abs(vs) > 22) this.draft = Math.max(this.draft, 1 - gap / 28);
      };
    const down = S.di === DOWN,
      road = this.road;
    for (const t of traffic) if (t.on && t.dir * vs > 0 && (!down || t.road === road)) dr(t.s, t.lat, t.len);
    for (const r of this.rivals) {
      const gapMe = r.gone - this.gone;
      if (gapMe > 0 && !r.nicked) ahead++;
      let s = this.local(r.g);
      if (r.sim) r.g = mod(r.g + this.fast.rival(r, dt), this.loop);
      else if (r.goal != null || (run && this.time > r.react)) {
        const ch = this.ev?.chapter || 1, // without an event js/battle.js sets the speed they aim for
          ease = 0.68 + 0.045 * ch - clamp((gapMe - 140) / 400, 0, 1) * (0.24 - 0.03 * ch),
          band = this.ev?.cup
            ? follow(gapMe)
            : this.hot
              ? hotBand(gapMe, this.hot.hot.own)
              : clamp(1 - (gapMe - 10) * (0.0031 - 0.0004 * ch), ease, this.ev?.type === 'duel' ? 1.05 : 1.04 + r.r.skill * 0.02);
        let want = r.goal ?? r.prof[Math.floor(r.g / 5) % r.prof.length] * r.pace * band * (r.done ? 0.55 : 1);
        if ((r.think -= dt) <= 0) {
          r.think = 0.14;
          const k = (this.curveG(r.g + 20 + r.v * 0.9) + this.curveG(r.g + 45 + r.v * 1.6)) * 420,
            line = clamp(-3.4 + k, -6.3, 1.6);
          let best = 1e9,
            to = r.to;
          for (const l of [-6.2, -5, -3.75, -2.4, -1, 0.8, 2.4, 4]) {
            let c = Math.abs(l - line) * 0.5 + Math.abs(l - r.lat) * 0.35 + (l > -0.5 && !this.ev?.closed ? 2.2 + l * 0.5 : 0);
            const block = (os, ol, ov, len, w) => {
              const g = os - s - (len + r.len) / 2,
                cl = r.v - ov;
              if (g < -len - r.len || Math.abs(ol - l) > (w + r.wid) / 2 + 0.45) return;
              const t = g / Math.max(cl, 0.5);
              if (g < 6 && g > -len - r.len) c += Math.abs(ol - r.lat) < 1.7 ? 6 : 14;
              else if (cl > 0 && t < 3.4) c += (3.4 - t) * 9;
            };
            for (const t of traffic) if (t.on) block(t.s, t.lat, t.v, t.len, t.wid || 1.8);
            for (const { g } of this.hideouts?.lying || []) block(g.s, g.lat, 0, g.hl * 2, g.hw * 2);
            for (const o of this.rivals) if (o !== r) block(this.local(o.g), o.lat, o.v, o.len, o.wid);
            block(b.s, b.lat, vs, b.length, b.width);
            this.hot?.look(block, r);
            c += this.takedown.shy(r, l, b.s - s, b.lat);
            if (c < best) {
              best = c;
              to = l;
            }
          }
          r.to = r.hold ?? to;
          r.jam = best;
        }
        const see = (os, ol, ov, len, w) => {
          const g = os - s - (len + r.len) / 2;
          if (g > -1 && g < 6 + (r.v - ov) * 1.1 && Math.abs(ol - r.lat) < (w + r.wid) / 2 + 0.1)
            want = Math.min(want, Math.max(ov + g * 0.8, 0));
        };
        for (const t of traffic) if (t.on) see(t.s, t.lat, t.v, t.len, t.wid || 1.8);
        for (const { g } of this.hideouts?.lying || []) see(g.s, g.lat, 0, g.hl * 2, g.hw * 2);
        see(b.s, b.lat, vs, b.length, b.width);
        for (const o of this.rivals) if (o !== r) see(this.local(o.g), o.lat, o.v, o.len, o.wid);
        if (this.hot) {
          this.hot.look(see, r);
          want = this.hot.pace(r, want, dt); // road blocks, soft tyres, or out of the race
        } else if (r.nicked) want = this.takedown.roll(r, dt); // wrecked
        if (r.harm && !r.nicked) want *= r.harm.pace; // what it has taken slows it: js/harm.js
        if (r.sore > 0) r.sore -= dt;
        const held = r.stun > 0;
        if (held) {
          // no hold of the car yet: it slews and rolls on
          r.stun -= dt;
          want = Math.min(want, r.v - 5 * dt);
          r.psi += r.slew * dt * 3;
        }
        const out = r.down > 0; // taken down: see js/takedown.js
        if (out) want = Math.min(want, limp(this.takedown.out(r), r.v, dt));
        if (r.most && !r.nicked) want = this.shadow.loop(r, want, dt); // the one who learns you: lane, speed and nitro
        const dv = want - r.v,
          a =
            dv > 0
              ? Math.min(dv / dt, (r.most ? this.shadow.pull(r) : Math.max(0, accel(r.spec, r.v)) * r.pull) * (r.harm?.pull ?? 1))
              : Math.max(dv / dt, -r.spec.brake * 9.81);
        r.brake = a < -2.5 ? 1 : 0;
        r.v = Math.max(0, r.v + a * dt);
        // at a stand after a crash it may still pull out round what it hit
        const vl = out
          ? r.vl * 0.9
          : held
            ? r.vl * 0.9
            : clamp(((r.veer ?? r.to) - r.lat) * 1.5, -1, 1) * Math.min(Math.max(r.v * 0.13, r.sore > 0 ? 1.4 : 0), 5.2);
        r.vl += (vl - r.vl) * (1 - Math.exp(-dt * 5));
        r.vl = this.takedown.adrift(r) ?? r.vl; // shoved: see js/takedown.js
        r.lat = clamp(r.lat + r.vl * dt, -7, 7);
        if (out) {
          // turning round takes more room: he comes off the wall
          const most = WALL - this.takedown.room(r);
          r.lat += clamp(clamp(r.lat, -most, most) - r.lat, -8 * dt, 8 * dt);
        }
        const k = this.curveG(r.g),
          ds = (r.v * dt) / (1 - k * r.lat);
        r.g = mod(r.g + ds, this.loop);
        r.gone += ds;
        r.steer = clamp(k * 30 + r.vl * 0.05, -1, 1);
        if (this.finish != null && r.gone >= this.dist && !r.done) r.done = this.time;
      }
      if (r.nicked && !this.hot) this.takedown.tow(r);
      if (run) this.clashes(r);
      if (run && this.hot) this.hot.meet(r, dt);
      const L = this.paths[S.di].len;
      s = this.local(r.g);
      const vis = s > 1 && s < L - 1 && Math.abs(s - b.s) < 700;
      r.o.group.visible = vis;
      if (!vis) continue;
      Object.assign(box, {
        s,
        lat: r.lat,
        psi: r.psi,
        v: r.v,
        vl: r.vl,
        len: r.len,
        wid: r.wid,
        off: HULL[r.r.car][2],
        mass: r.mass,
        r: 0,
      });
      const hit = this.bump(box, dt, r);
      if (box.s !== s || box.lat !== r.lat || hit) {
        r.g = mod(r.g + box.s - s, this.loop);
        r.gone += box.s - s;
        s = box.s;
        r.lat = clamp(box.lat, r.wid / 2 - WALL, WALL - r.wid / 2);
        r.psi += box.r * 0.08;
        r.v = Math.max(0, box.v);
        r.vl = box.vl;
      }
      dr(s, r.lat, r.len);
      const p = this.paths[S.di].at(s),
        g = r.o.group;
      r.psi =
        r.down > 0
          ? this.takedown.angle(r)
          : lerp(r.psi, Math.atan2(r.vl, Math.max(r.v, 5)) * 1.3 + this.curveG(r.g) * r.v * 0.045, 1 - Math.exp(-dt * 8));
      g.position.set(p.x + Math.cos(p.a) * r.lat, p.y, p.z + Math.sin(p.a) * r.lat);
      g.rotation.set(0, -p.a - r.psi, 0);
      g.updateMatrixWorld(true);
      r.o.update({
        dt,
        t: S.t,
        speed: r.v,
        steer: r.steer || 0,
        brake: r.brake,
        lights: true,
        rain: S.rain,
        pitch: 0,
        roll: 0, // and what js/sway.js adds
        indicator: r.haz > 0 || r.down > 0 ? 2 : 0, // both sides
      });
      fx.car(
        r.r.id,
        {
          m: g.matrixWorld,
          specs: r.o.specs,
          speed: r.v,
          slip: clamp(Math.abs(r.psi) * 2.2 - 0.25, 0, 0.6),
          lock: 0,
          throttle: r.brake ? 0 : 1,
          brake: r.brake,
          nitro: r.burn || 0,
          shift: false,
          rain: S.rain,
          tun: S.tun,
          player: false,
        },
        dt,
      );
    }
    if (this.mode === 'run') {
      const was = this.place;
      this.place = ahead + 1;
      if (was && this.place < was && this.rivals.length > 1 && this.time > 4) this.feat('Overtake', 400, true, 'near');
      this.rules(dt);
    } else if (this.mode === 'grid') this.place = this.rivals.length + 1;
  }
  /** A rival against traffic, and against the rivals after it in the list */
  clashes(r) {
    const { S, traffic } = this.E,
      s = this.local(r.g);
    if (S.di === DOWN || s < 1 || s > this.paths[S.di].len - 1) return;
    for (const t of traffic) {
      if (!t.on || Math.abs(t.s - s) > 12) continue;
      const k = knock(r, t, t.s - s, t.lat - r.lat, (r.len + t.body) / 2, (r.wid + t.wid) / 2);
      if (!k) continue;
      this.takedown.struck(r, k.hit, Math.abs(r.v - t.v));
      this.nudge(r, k.a);
      t.s += k.b[0];
      t.lat += k.b[1];
      if (k.hit > 2.5) {
        t.stun = Math.max(t.stun, 2 + Math.random() * 1.5);
        t.spin = -k.side * Math.min(1.6, k.hit * 0.07);
        t.side = 9;
      }
      this.felt(r, k);
    }
    for (let i = this.rivals.indexOf(r) + 1; i < this.rivals.length; i++) {
      const o = this.rivals[i],
        so = this.local(o.g);
      if (Math.abs(so - s) > 6) continue;
      const k = knock(r, o, so - s, o.lat - r.lat, (r.len + o.len) / 2, (r.wid + o.wid) / 2);
      if (!k) continue;
      this.nudge(r, k.a);
      this.nudge(o, k.b);
      if (k.hit > 5) hurt(o, k.hit * 0.6, -k.side);
      if (k.hit > 5) this.felt(r, { ...k, hit: k.hit * 0.6 });
    }
  }
  nudge(r, [along, across]) {
    r.g = mod(r.g + along, this.loop);
    r.gone += along;
    r.lat = clamp(r.lat + across, r.wid / 2 - WALL, WALL - r.wid / 2);
    r.v = Math.max(0, r.v);
  }
  /** What a rival's crash does to him, and what of it you hear and see */
  felt(r, { hit, side }) {
    hurt(r, hit, side);
    const d = Math.abs(this.local(r.g) - this.body.s);
    if (hit < 2.5 || d > 90 || !r.o.group.visible) return;
    r.crashes = (r.crashes || 0) + 1;
    this.E.P.sfx?.('hit', clamp(hit / 14, 0.25, 1) * (1 - d / 110));
    const at = this.v3.setFromMatrixPosition(r.o.group.matrixWorld).clone();
    at.y += 0.5;
    this.E.fx.dust(at, clamp(hit / 14, 0.2, 1));
    this.E.fx.sparks(at, new THREE.Vector3(0, 1.5, 0), Math.min(12, (2 + hit) | 0));
  }
  rules(dt) {
    const ev = this.ev,
      b = this.body;
    if (this.grand) return; // js/grandloop.js, on every road it has
    if (this.job) return; // jobs.js, patrol.js
    if (this.train) return this.train.rules(); // train.js
    this.gym?.step(dt);
    if (ev.type === 'duel') {
      // first to the finish, nothing else
      const r = this.rivals[0];
      if (r.harm?.out) return this.end(true, 'Their car is wrecked'); // js/takedown.js
      if (this.gone >= this.dist || r.done) this.end(this.gone >= r.gone);
      return;
    }
    if (ev.type === 'tofu') {
      this.slosh(dt);
      if (this.spill >= 1) return this.end(false, 'You spilled the tofu');
    }
    if (ev.type === 'shake') {
      // won or lost by police.js
      if (this.time > ev.times[2]) this.end(false, 'Out of time');
      return;
    }
    if (ev.limit) {
      if (this.time >= ev.limit) return this.end(true);
      if (!ev.to) return;
    }
    if (ev.to && !this.cr) {
      if (this.road === ev.to.road && Math.abs(b.s - ev.to.s) < 14) return this.end(true);
      if ((this.leftT -= dt) <= 0) {
        this.leftT = 0.25;
        this.left = route({ road: this.road, s: b.s, dir: Math.cos(b.psi) < 0 ? -1 : 1 }, ev.to)?.len ?? this.left;
      }
    } else if (ev.type === 'jump') {
      if (this.time > 60) this.end(false, 'The bridge has closed again'); // else js/leap.js
    } else if (this.gone >= this.dist) this.end(true);
    if (ev.type !== 'race' && this.par && ev.type !== 'drift' && ev.type !== 'jump' && !this.hot && this.time > this.par[2] * 1.3)
      this.end(false, 'Out of time');
  }

  // ---------- skill chains ----------
  /** The moves of js/chains.js and the multiplier for variety: in free roam, not in a race or a battle, which are balanced without */
  get wide() {
    return this.mode === 'roam' && !this.battle.on;
  }
  /** What a chain is multiplied by now */
  times(k) {
    return multOf(k.n, this.wide ? kindsOf(k.seen) : 0);
  }
  feat(name, pts, once, snd) {
    if (this.jump.on || this.tdrive.on || this.school.on) return; // not your car, not your points
    if (this.mode === 'done' || this.mode === 'grid') return;
    this.flow.feat(pts, once);
    if (this.flow.on) pts *= FLOWING; // he did it, not you
    const k = (this.skill ||= { points: 0, mult: 1, names: [], left: 1, n: 0 }),
      close = name.startsWith('Near miss');
    pts *= 1 + this.perk('points');
    k.seen |= bitOf(name);
    if (once) k.n++;
    k.mult = this.times(k);
    if (once) {
      this.body.nitro = Math.min(this.body.spec.nitro, this.body.nitro + 0.35 * (1 + (close ? this.perk('nearnos') : 0)));
      this.E.P.sfx?.(snd || 'skill', clamp(k.mult / 6, 0.2, 1));
      k.last = `${name}  +${Math.round(pts)}`; // the panel says it for a moment (js/chain-ui.js)
      if (this.battle.on) this.E.pop(name, 'skill trick'); // the panel is not there
    }
    if (close) (this.groove.hit(), this.tale.call(this.road)); // on the beat?
    k.points += pts;
    this.nights.feat(k, name, pts);
    this.nightly.feat(k, name);
    this.fanclub.feat(k, name);
    if (once) this.dares.feat(name);
    this.gig.feat(name, pts, once);
    this.taxi.feat(name);
    this.rise.feat(name, pts, once);
    k.left = 1;
    if (k.names[k.names.length - 1] !== name) {
      k.names.push(name);
      if (k.names.length > 4) k.names.shift();
    }
  }
  /** Waiting longer than the PLAIN seconds of an event is a gift, no risk: a knock in that time pays the chain out */
  safe() {
    const k = this.skill;
    if (!k || this.mode !== 'roam' || (1 - k.left) * this.waits < PLAIN) return false;
    this.dropSkill(true);
    return true;
  }
  /** Seconds a skill chain waits for the next move */
  get waits() {
    return (this.mode === 'roam' ? WAIT : PLAIN) * (1 + this.perk('chain'));
  }
  /** The first knocks of a chain do not end it, with the skills for that (js/perks.js `forgive`) */
  forgiven() {
    const k = this.skill,
      left = this.perk('forgive') - (k?.spared || 0);
    if (!k || left <= 0) return false;
    k.spared = (k.spared || 0) + 1;
    this.E.P.sfx?.('chime', 0.6);
    this.E.pop(left > 1 ? `Chain saved, ${left - 1} more in hand` : 'Chain saved, once', 'good');
    return true;
  }
  dropSkill(bank) {
    const k = this.skill;
    if (!k) return;
    this.skill = null;
    if (bank) {
      const total = Math.round(k.points * k.mult);
      if (total < 100) return;
      const r = this.career.bankSkill(total);
      this.career.note('chain', total);
      this.career.state.stats.skillBest = Math.max(this.career.state.stats.skillBest || 0, total);
      this.E.P.sfx?.('bank');
      this.nightly.banked(total);
      this.fanclub.banked(total);
      this.chained = { id: (this.chained?.id || 0) + 1, how: 'bank', total, cash: r?.cash || 0 };
      if (this.battle.on) this.E.pop(`${total.toLocaleString('en')} points  +¥${(r?.cash || 0).toLocaleString('en')}`, 'cash'); // the panel is not there
      const fans = this.nights.banked(k, r);
      this.rewind.bank(r?.cash || 0, (r?.fans || 0) + fans);
      if (fans) this.E.pop(`Tonight's bonus +${fans.toLocaleString('en')} fans`, 'cash');
    } else if (k.points > 150) {
      this.chained = { id: (this.chained?.id || 0) + 1, how: 'lost', total: Math.round(k.points * k.mult), cash: 0 };
      if (this.battle.on) this.E.pop('Chain lost', 'bad');
    }
  }
  feats(dt) {
    const b = this.body,
      v = b.speed,
      deg = Math.abs(b.beta) * 57.3,
      act = (name, rate, key) => {
        this[key] = (this[key] || 0) + dt;
        if (this[key] > 0.35) this.feat(name, rate * dt, false);
      };
    if (deg > 11 && v > 11 && b.u > 0) {
      const p = clamp(deg, 0, 48) * v * 0.24;
      act('Drift', p * 0.45, 'dT');
      this.zones.slid(p * dt); // a drift zone counts what a drift event counts
      if (this.mode === 'run' && this.ev.type === 'drift' && !this.ev.lead)
        this.score += p * dt * (this.ev.long ? this.door.worth(dt, b.s) : 1);
      this.dA = (this.dA || 0) + p * dt;
      this.career.note('slide', this.dA);
      if (!this.job?.patrol) this.tale.slid(this.dA, this.road);
      const more = this.perk('slidenos');
      if (more && !b.burning) b.nitro = Math.min(b.spec.nitro, b.nitro + dt * SLIDE * more);
    } else if (this.dT) {
      this.career.state.stats.driftBest = Math.max(this.career.state.stats.driftBest || 0, Math.round(this.dA || 0));
      if (this.dT > 1) {
        this.skill && (this.skill.n++, (this.skill.mult = this.times(this.skill)));
      }
      this.dT = this.dA = 0;
    }
    const face = Math.cos(b.psi);
    if (b.lat * face > 1.2 && v > 24) act('Wrong side', 55, 'wT');
    else this.wT = 0;
    if (this.draft > 0.25) {
      act('Slipstream', 60, 'sT');
      if (!b.burning) b.nitro = Math.min(b.spec.nitro, b.nitro + dt * 0.25);
    } else this.sT = 0;
    if (v > 58) act('Flat out', 40, 'fT');
    else this.fT = 0;
    if (!b.burning) b.nitro = Math.min(b.spec.nitro, b.nitro + dt * 0.06);
    if (this.wide && !this.jump.on) {
      const q = (this.seen ||= {});
      q.v = v;
      q.deg = b.u > 0 ? deg : 0;
      q.room = this.half() - Math.abs(b.lat) - b.reach(0, sgn(b.lat));
      q.draft = this.draft || 0;
      q.road = this.road;
      q.grid = this.E.S.di === DOWN;
      q.train = this.far?.company ?? null;
      q.car = b;
      q.gas = this.inp.gas;
      q.hand = this.inp.hand;
      this.moves.step(dt, q);
    }
    const k = this.skill;
    if (k && (k.left -= dt / this.waits) <= 0) this.dropSkill(true);
    if (this.ev && !this.ev.road && this.mode === 'run') {
      if (Math.cos(b.psi) < -0.2 && v > 4) this.wrong += dt;
      else this.wrong = 0;
    } else this.wrong = 0;
  }
  look() {
    // what is close by in free roam
    const b = this.body;
    this.near = null;
    for (const p of this.spots || []) {
      const d = p.s - b.s;
      if (p.kind === 'trap') {
        const k = p.id,
          side = sgn(d);
        if (this.passed[k] && this.passed[k] !== side && Math.abs(d) < 12 && !this.flow.on) {
          this.nightly.trapped(p.id, Math.round(b.speed * 3.6));
          const r = this.career.trap(p.id, Math.round(b.speed * 3.6));
          if (r) {
            const extra = this.nights.trap(r);
            this.E.P.sfx?.('trap');
            this.E.pop(`${p.name}: ${Math.round(b.speed * 3.6)} km/h${r.cash ? `  +¥${r.cash.toLocaleString('en')}` : ''}`, 'cash');
            if (extra) this.E.pop(`4 a.m. bonus +¥${extra.toLocaleString('en')}`, 'cash');
            this.save();
          }
        }
        this.passed[k] = side;
      } else if (Math.abs(d) < 13 && Math.abs(p.lat - b.lat) < (p.reach || 6.5) && b.speed < 24) this.near = p;
    }
    this.finds.look();
    this.stash.look();
    this.taxi.look();
  }
  /** Flash the headlights: a rival close by takes it as a challenge */
  flash() {
    this.E.S.flash = 0.5;
    if (this.jump.on || this.tdrive.on || this.school.on || this.flow.on) return;
    if (this.mode === 'roam') this.battle.ask();
  }
  spotOf(id) {
    return [...EVENTS, ...SHOPS, ...TRAPS, ...ZONES].find(e => e.id === id) || SHOPS[0];
  }
  action() {
    if (this.flow.on) return false; // nothing starts while somebody else drives
    if (this.legend.action()) return true;
    if (this.jump.action() || this.school.action()) return true;
    if (this.tdrive.action()) return true;
    const p = this.near;
    if (this.fuel.action()) return true; // before the marker it stands at: the car cannot be driven away from it
    if (this.mode !== 'roam' || !p) return false;
    if (this.police.busy) {
      this.E.P.sfx?.('deny');
      this.E.pop('Lose the police first', 'warn');
      return true;
    }
    if (this.taxi.action(p)) return true;
    if (p.kind === 'find') return this.finds.open(p.id);
    if (p.kind === 'stash') return this.stash.open(p.id);
    if (p.kind === 'garage' || p.kind === 'dealer') this.finds.visit();
    if (p.kind === 'garage') (this.real.reset(), (this.limped = 0)); // new tyres, cold brakes
    if (p.kind === 'garage' || p.kind === 'dealer') this.stop = p; // the showroom stays at this shop, if it is one downtown
    if (p.kind === 'garage' || p.kind === 'dealer' || p.kind === 'bar') this.E.shop(p.kind);
    else if (p.kind === 'meet') this.idle && this.E.meet();
    else if (p.kind === 'school') this.school.open();
    else this.E.card(p.id);
    return true;
  }

  // ---------- what the HUD needs ----------
  /** For the maps: every rival's true place on the road network, and the way a loop event goes */
  mapState() {
    return {
      rivals: this.job
        ? [
            ...this.job.hud().marks,
            // the stops still to make, but the one the line leads to
            ...(this.job.lights.length > 1 ? this.job.lights.filter(p => p.name !== this.job.goal?.name) : []).map(p => ({
              ...p,
              lat: 0,
              friend: true,
            })),
          ]
        : this.rivals
            .map(r => {
              if (this.cr) return { road: r.road, s: r.s, lat: r.lat };
              if (r.s != null) return { road: 'pass', s: r.s, lat: r.lat };
              const [di, s] = this.where(r.g);
              return { road: RING[di], s, lat: r.lat };
            })
            .concat(
              this.cr?.marks || [],
              this.duo ? [this.duo.mark] : [],
              this.train ? [this.train.mark] : [],
              this.police.marks(),
              this.taxi.mark() || [],
              this.rise.parts.crew.marks?.() || [],
            ),
      course: this.course,
    };
  }
  /** The way round the loop an event or a battle takes: {di, s, dist, gone}, a street race's own (js/cityrace.js), or null */
  get course() {
    const { ev, mode } = this;
    const run = mode === 'grid' || mode === 'run' || mode === 'done';
    if (run && this.cr) return this.cr.course();
    if (run && this.tools.mute > 0) return null; // a runaway is jamming you
    if (run && !ev.road) return { di: ev.di, s: ev.s, dist: this.dist, gone: this.gone };
    return this.battle.now?.at ? { ...this.battle.now.at, dist: FAR, gone: this.gone } : null;
  }
  rivalPrompt() {
    const r = this.mode === 'roam' ? this.battle.near : null;
    if (!r) return null;
    const c = this.career;
    return {
      key: 'g',
      show: this.inp.pad ? 'Y' : TOUCH ? 'Flash' : nameOf('flash'),
      text: `${r.r.name}, ${CAR_STATS[r.r.car].name}, ¥${c.prize(r.r.id).cash.toLocaleString('en')}`,
    };
  }
  hud() {
    const b = this.body,
      c = this.career.state,
      m = (this.map ||= { line: Array.from({ length: 30 }, () => [0, 0]) }),
      path = this.path,
      o = path.pos(b.s, b.lat),
      a = path.at(b.s).a + b.psi,
      cs = Math.cos(a),
      sn = Math.sin(a),
      to = (p, q) => {
        const x = p.x - o.x,
          z = p.z - o.z;
        q[0] = x * cs + z * sn;
        q[1] = -(x * sn - z * cs);
        return q;
      };
    const face = Math.cos(b.psi) < 0 ? -1 : 1;
    m.line.forEach((q, i) => to(path.pos(b.s + face * (i * 24 - 160), 0), q));
    const ev = this.ev,
      run = this.mode === 'grid' || this.mode === 'run' || this.mode === 'done',
      job = (run && this.job?.hud()) || null;
    return {
      ghost: this.ghost.label,
      train: (this.mode === 'grid' || this.mode === 'run') && this.train ? this.train.hud() : null,
      ride: this.ride?.hud(this) || null,
      job,
      mode: run ? (this.mode === 'grid' ? 'grid' : 'run') : 'roam',
      type: ev?.type,
      head: ev?.drag ? 'Drag race' : ev?.hot ? 'Hot pursuit' : run && ev?.cup ? this.cup.head(ev) : '',
      strip: (run && this.fast?.hud()) || null,
      cash: c.cash,
      rate: this.house.now,
      fans: c.fans,
      place: job ? job.place : this.rivals.length ? this.place || 1 : null,
      of: job ? job.of : this.rivals.length + 1,
      progress: job
        ? null
        : !run || ev.type === 'shake'
          ? null
          : clamp(ev.limit ? this.time / ev.limit : ev.to && !this.cr ? 1 - this.left / this.dist : this.gone / this.dist, 0, 1),
      time: job
        ? job.time
        : run && ev.limit
          ? Math.max(0, ev.limit - this.time)
          : this.time + (this.mode === 'run' && this.gym ? this.gym.judge.fine : 0),
      goal: job ? this.job.goal : (run && !this.cr && (this.grand?.goal || ev.to)) || this.taxi.goal || this.rise.parts.crew.goal,
      lap: (run && (this.grand?.label || this.cr?.lap)) || '',
      par: this.par && ev?.duty !== 'join' ? this.par[0] : null,
      jammed: !!run && this.tools.mute > 0,
      beat: ev?.times && ev.cup ? 'To beat ' : null,
      count: this.count,
      nitro: b.spec.nitro ? b.nitro / b.spec.nitro : null,
      dry: b.dry,
      duel:
        run && ev.type === 'duel' && this.rivals[0]
          ? { name: this.rivals[0].r.name, gap: this.gone - this.rivals[0].gone }
          : (run && this.duo?.hud) || null,
      skill: this.skill && { ...this.skill, points: Math.round(this.skill.points) },
      chained: this.chained,
      drift: run && ev.type === 'drift' ? Math.round(this.score) : null,
      spill: run && ev.type === 'tofu' ? this.spill : null,
      pouring: this.mode === 'run' && this.tray?.pouring > 0,
      damage: this.damage.hud(),
      warn: warnings(this),
      tyres: this.feel.hud(),
      police: this.mode === 'done' ? null : this.police.hud(),
      tool: this.mode === 'done' ? null : this.tools.hud(),
      wrongWay: this.wrong > 1.2 || !!this.cr?.wrong,
      prompt: this.fuel.prompt() || (this.near && this.mode === 'roam' ? { key: 'Enter', text: this.near.name } : this.rivalPrompt()),
      fuel: this.fuel.hud(),
      battle: this.mode === 'roam' ? this.battle.hud() : null,
      near: this.near && this.mode === 'roam' ? { name: this.near.name, kind: this.near.kind } : null,
      map: Object.assign(m, this.mapState()),
      car: { road: this.road, s: b.s, lat: b.lat, psi: b.psi, v: b.speed },
    };
  }
}
