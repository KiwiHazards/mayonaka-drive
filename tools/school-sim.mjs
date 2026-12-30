// One car on the real roads in Node, stepped by the campaign's own code (Campaign.prototype.drive, walls, swap), for tools/school.mjs.
import { Campaign } from '../js/campaign.js';
import { Body } from '../js/drive.js';
import { Hook } from '../js/gutter.js';
import { Crest } from '../js/hills.js';
import { specOf } from '../js/career.js';
import { HULL } from '../js/crash.js';
import { ROAD, DOWN, RING, streets, courseOpen } from '../js/net.js';
import { Run, licence } from '../js/school.js';
import { driver } from './schooldriver.js';

export const DT = 1 / 60;
const none = () => {};
export class Car {
  constructor(id, t) {
    this.S = { di: 0, road: null, tun: 0, rain: 0 };
    const S = this.S,
      c = (this.c = Object.create(Campaign.prototype));
    const b = new Body(specOf(id, {}), HULL[id][1], HULL[id][0]);
    b.off = HULL[id][2];
    Object.assign(c, {
      E: { S, traffic: [], rig: { turn: none }, setRoad: r => (S.road = r), enter: (di, r) => ((S.di = di), (S.road = r)), defs: [{ kind: 'street' }, { kind: 'express' }, { kind: 'bridge' }], forks: null, P: {}, pop: none },
      body: b,
      paths: RING.map(r => ROAD[r].path),
      off: [0, 0, 0],
      loop: 1,
      ramps: { on: false, hill: () => null, step: () => false },
      door: { near: () => null },
      gutter: new Hook(),
      crest: new Crest(),
      hostiles: [],
      mode: 'roam',
      battle: {},
      jump: { on: false, lent: false },
      tdrive: { on: false },
      school: { on: true },
      arrive: none,
      marks: none,
    });
    this.b = b;
    this.t = t;
    this.start();
  }
  start() {
    const { t, b, S } = this;
    S.road = t.road;
    S.di = ROAD[t.road].di;
    streets.open = t.course ? courseOpen(t) : null;
    b.nitro = b.spec.nitro;
    b.place(t.s, t.lat, t.v || 0, 0);
    this.c.gutter.reset();
    this.c.crest.rest();
  }
  step(dt, inp) {
    const { c, b, S } = this,
      path = c.path;
    S.tun = path.open ? 0 : Math.max(1 - Math.min(1, Math.max(0, (b.s - 300 + 24) / 30)), Math.min(1, Math.max(0, (b.s - ROAD[c.road].mouth + 6) / 30)));
    const env = { curve: s => c.path.curve(s), half: c.half(), wet: this.t.rain ? 1 - S.tun : 0, draft: 0, manual: false };
    b.hit = null;
    c.drive(dt, inp, env);
    const h = c.gutter.out;
    if (h) ((c.gutter.out = 0), h > 1 && c.gutter.jolt(b));
    c.swap();
  }
}
/** Drive a test with a plan. o: the driver's habits. log: see every step */
export function go(t, plan, o = {}, see) {
  const id = licence(t.licence).car,
    car = new Car(id, t),
    run = new Run(t),
    drive = driver(plan, { ...o, wet: t.rain ? 1 : 0, road0: t.road, cones: run.cones });
  let n = 0;
  while (!run.end && n++ < 60 * 400) {
    const inp = drive(car.b, car.c.road, DT);
    car.step(DT, inp);
    run.step(DT, car.b, car.c.road, inp);
    see?.(car, run, inp, n);
  }
  streets.open = null;
  return { ...run.end, i: run.i, run, car };
}
