// The start screen's picture: the player's own car driving itself round Tokyo, filmed by the cinematic camera.
// It is the casual drive without the player, so it needs no roads, lamps or cars of its own. js/intro.js draws the name over it.
const HOLD = 13, // seconds in one place
  DIP = 0.45, // and out of it, through black
  SPOTS = [
    [0, 0.12],
    [2, 0.36],
    [1, 0.42],
    [0, 0.6],
    [2, 0.7],
    [1, 0.7],
  ]; // district, how far round it
/** Every shot keeps the car in the lower half of the picture, under the name. u: seconds into the shot, k: the side with room for a camera,
 *  tall: on an upright phone, which sees little to the sides. Returns the camera's place, what it looks at, the lens and the tilt (js/cams.js) */
const SHOTS = [
  // beside the back wheel, the street opening up ahead
  (u, st, road, k, tall) => [
    road(-6.2 - u * 0.12 - tall * 1.6, st.lat + k * (1.7 + u * 0.05 - tall * 0.5), 0.95),
    road(tall ? 0.5 : 3, st.lat + k * 0.3 * (1 - tall), 1.8 - tall * 0.3, 99),
    50,
    0,
  ],
  // in front, looking back at its face
  (u, st, road, k, tall) => [
    road(6.8 + u * 0.1 + tall * 1.6, st.lat + k * (1.9 - u * 0.12), 0.8),
    road(tall ? 0.6 : -2, st.lat + k * 0.2 * (1 - tall), 1.6 - tall * 0.2, 99),
    46,
    0,
  ],
  // high behind, over the roofs of the other cars
  (u, st, road, k) => [road(-10.5 + u * 0.2, st.lat + k * 0.8, 4.2 - u * 0.1), road(5, st.lat, 1.1, 99), 50, 0],
];
/** kit: {S, rig, cine: the camera's number, speed: m/s, car(): show the player's car, go(di, share of the road): put it there} */
export function createTitle(kit) {
  const { S, rig } = kit;
  let t = 0,
    n = 0,
    was = 0;
  const film = (st, road) => SHOTS[n % SHOTS.length](t, st, road, st.lat > -3.75 ? -1 : 1, rig.cam.aspect < 1 ? 1 : 0);
  const place = () => {
    const [di, at] = SPOTS[n++ % SPOTS.length];
    kit.go(di, at);
    S.v = S.cruise = kit.speed;
    S.lane = null;
    S.vl = S.pitch = S.roll = S.heave = S.rush = 0;
    rig.snap = true;
    t = 0;
  };
  return {
    /** The camera the player had chosen, which is the one to save */
    get cam() {
      return was;
    },
    on() {
      if (!S.show) was = rig.i;
      S.show = true;
      kit.car();
      rig.set(kit.cine);
      rig.film = film;
      place();
    },
    off() {
      if (!S.show) return;
      S.show = false;
      S.fade = 0;
      S.v = S.cruise = 0;
      rig.film = null;
      rig.set(was);
      rig.snap = true;
    },
    update(dt) {
      if (!S.show) return;
      if (S.run || S.camp) return this.off(); // somebody drives
      t += dt;
      if (t >= HOLD) place();
      S.fade = Math.max(0, 1 - t / DIP, 1 - (HOLD - t) / DIP);
    },
  };
}
