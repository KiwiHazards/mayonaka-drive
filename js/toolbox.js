// Chase tools as data: what each does, for how long and what it costs, and the saved part. No DOM and no three.js, so career.js can use it.
// What happens on the road is in tools.js.
/** cool: seconds before it can be used again. time: how long it works. range: metres. price: at the bar, racer's tools only */
export const TOOLS = {
  spikes: {
    side: 'police',
    name: 'Spike strip',
    short: 'Spikes',
    cool: 14,
    time: 5,
    range: 85,
    text: 'Lands on the road ahead of them. Soft tyres for five seconds.',
  },
  block: {
    side: 'police',
    name: 'Road block',
    short: 'Block',
    cool: 32,
    time: 16,
    range: 260,
    text: 'Two patrol cars across their road, with one gap.',
  },
  lamp: {
    side: 'police',
    name: 'Helicopter lamp',
    short: 'Lamp',
    cool: 34,
    time: 14,
    range: 900,
    text: 'Finds them anywhere but in a tunnel, and wears them down.',
  },
  lock: {
    side: 'police',
    name: 'Engine lock',
    short: 'Lock',
    cool: 24,
    time: 2.4,
    range: 45,
    text: 'Stops the engine of the car in front of you for two seconds. Have them in your headlamps.',
  },
  tracker: {
    side: 'police',
    name: 'Tracker',
    short: 'Tracker',
    cool: 46,
    time: 40,
    range: 60,
    text: 'Sticks to their car. For forty seconds you know where they are, jammer or not, and they cannot get away.',
  },
  jammer: {
    side: 'racer',
    name: 'Jammer',
    short: 'Jammer',
    cool: 36,
    time: 9,
    range: 0,
    price: 450000,
    text: 'Their radio goes quiet. For nine seconds they lose sight of you in half the distance and half the time.',
  },
  pulse: {
    side: 'racer',
    name: 'Short pulse',
    short: 'Pulse',
    cool: 30,
    time: 2.2,
    range: 45,
    price: 850000,
    text: 'Cuts the engine of the nearest police car for two seconds. It has to be within 45 metres.',
  },
  decoy: {
    side: 'racer',
    name: 'Decoy lights',
    short: 'Decoy',
    cool: 40,
    time: 7,
    range: 0,
    price: 650000,
    text: 'Two tail lights drive on without you. Best with your own lights off.',
  },
};
export const SHELF = Object.keys(TOOLS).filter(id => TOOLS[id].price);
export const POLICE = Object.keys(TOOLS).filter(id => TOOLS[id].side === 'police');
/** The saved part: {own: [...], carry: [up to two]}, or null when nothing has been bought. Whatever is broken in it is dropped */
export function cleanTools(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.own)) return null;
  const own = SHELF.filter(id => d.own.includes(id));
  if (!own.length) return null;
  const carry = Array.isArray(d.carry) ? [...new Set(d.carry)].filter(id => own.includes(id)).slice(0, 2) : own.slice(0, 2);
  return { own, carry };
}

/** What you take along on a night patrol: two of the five. Remembered while the game is open */
export const trunk = { kit: ['spikes', 'block'] };
