// The Chuo Expressway (di 6): the first road of the big map, out of the west tunnel from Shinjuku towards Tama.
// Six kilometres, three lanes each way, 88 m of climb. Pure data: its line, height and lanes. Its look: js/districts/chuodo.js
import { TUN } from './road.js';
import { farRoad } from './farroad.js';

export const CHUODO = 6;
/** The open road from its far end to the tunnel that joins the city: 0 is north, 90 east. Bends for 300 km/h */
const LINE = [[500], [70, 900], [650], [110, 800], [900], [84, 1000], [700], [120, 900], [600], [96, 1200], [185]];
const OPEN = 6000, // metres between the two tunnels, bends included (tools/places.mjs measures it)
  LEN = OPEN + 2 * (TUN + 30);
/** Places by metres from the far end */
export const PLACE = {
  shut: TUN + 72, // in an event the road ends here: blocks right across, clear of the tunnel to the Tama valley
  top: [TUN + 72, 520], // level at the far end, the highest place
  crest: 2575, // the one crest on the way
  valley: [3900, 4300], // the low bridge
  level: 5550, // from here to the city it is level: the road shows its mirror again
  gantries: [900, 1900, 2950, 4100, 5200, 5900],
};
export const road = farRoad({
  line: LINE,
  // down from the far end to the city, 88 m lower: one long hill, a crest, a second hill and a dip before the level run in
  climb: [
    [0, 0],
    [420, 0],
    [520, -0.045],
    [1500, -0.045],
    [1650, 0],
    [1900, 0],
    [2050, 0.035],
    [2500, 0.035],
    [2650, 0],
    [2700, 0],
    [2900, -0.05],
    [3700, -0.05],
    [3900, 0],
    [4300, 0],
    [4450, 0.02],
    [4750, 0.02],
    [4900, -0.03],
    [5350, -0.03],
    [PLACE.level, 0],
    [LEN + 9, 0],
  ],
  zero: LEN,
  lanes: [[TUN, LEN - TUN, 3, 120]],
  gates: [[PLACE.shut, -1]],
});
export const { path, half, lane, lanes, laneAt, walls, grade, nearest, ground, mirror } = road;
/** What the sky and the air are like out here: fewer lamps, more stars */
export const LOOK = {
  sky: ['#4a3348', '#2a2850', '#161c46', '#0b1034', '#05071c'],
  amb: ['#56689e', '#3c3850'],
  fog: [0.0013, 1.2, 0.8],
  moon: [0.42, 0.52, -0.74],
};
