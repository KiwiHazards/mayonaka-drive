# Task 10: ghost races (track B, first)

Race your own best run. On every time trial and city time run, a see-through copy of your car drives your best time.

## How it plays
1. Your best finished run of each timed event is kept. Next time the ghost starts with you.
2. It is a pale, slightly glowing copy of the car you drove then, without collisions, shadow, lamps or sound. It fades out when it is close to your car, so that it never hides the road.
3. The gap to it, ahead or behind in seconds, is one small number next to the time, updated a few times a second.
4. On the event card: "Ghost: 1:42.31, your best" with a switch. On by default, remembered.
5. Beating it replaces it. The result shows by how much.
6. If time allows: gold ghosts, a run made once by the automatic driver at gold pace and stored as data, for players with no run yet.

## Build it on
- Timed events: type `time` in js/career.js. On the loop use loop metres (`G`, `gone`), in the city `road`, `s` and `lat` (events with `road`). Note `handOver` and `swap`: a ghost changes road and district too, and is only visible in yours.
- Record 5 samples a second: place, side offset, heading, and a flag for the brake lights. Play back with smooth curves. Store as small whole numbers packed into text. Aim for under 3 KB for each event.
- **Do not put ghosts into the main save.** That save is copied to the cloud and must stay small. Use a separate localStorage key, throw away the oldest above about 60 KB, and carry on quietly if storage is full or blocked.
- A ghost belongs to its event's length and the game's physics version. If either changes, ignore it rather than show a wrong one.
- `buildCar(id, { detail: 'rival' })` in js/fleet.js for the car. One extra material, made once.

Put it in js/ghost.js. Drift and tofu runs get no ghost.

## Done when
- Record and replay through tunnels, all three districts and downtown junctions: never more than 0.5 m from the recorded car, no jump at a road change.
- Recording makes no garbage while driving, and the timing of the event is the same with ghosts on or off (tools/page/events.js against `main`).
- Quit, retry, corrupt data, full storage.
- Screenshots: ghost ahead, beside, and on the phone.
