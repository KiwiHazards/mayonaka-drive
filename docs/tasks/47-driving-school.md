# Task 47: Driving school, licence tests

Read [19-start-here](19-start-here.md) and [agents](agents.md) first: their rules apply.

Short tests of one skill each, in a car the school lends you, with bronze, silver and gold. The thing other racing games use to teach, and to be played again for one more tenth.

- **The school.** Yoake Driving School 夜明け教習所 (invented; a better name is welcome), a place you drive up to like a shop (`SHOPS`, a new `kind`), from chapter 1. Its screen lists three licences, B, A and S, five tests each. A opens with all of B at bronze, S with all of A.
- **A test** takes 15 to 45 seconds. It starts at once, standing or rolling as it needs, on a stretch of an existing road with no traffic. Retry is one key or one tap and takes under a second (no fade if it can be helped). Leaving puts you back at the school in your own car.
- **The fifteen**, to be bettered where the roads suggest something: stop in the box from 100; slalom; lane change at speed; one fast bend without a wall; brake in the wet; handbrake 180 into a box; a 90 degree corner downtown from speed; hold a slide round a marked bend; reverse into a bay; a tunnel bend flat out; two hairpins on the pass; one floor of Hoshimi Parking sideways; a full lap of nothing but clean lines in the fastest car; and two of your own.
- **Cones and boxes** are real: a cone that is hit falls over and costs a second (or fails the test, as the test says), a wall always fails, a box is judged by the car's outline (`reach` in js/drive.js). Cones come from a pool and cost nothing while no test runs. js/shutdown.js shows fences and signs on a closed road.
- **The car is the school's**, the same for everybody: one of the seven for each licence, stock, in school colours with a plate on the roof if that is cheap. `E.lend` (js/jumpin-ui.js) puts a borrowed car in the hero's place; your own car, its size, weight and engine come back afterwards (`camp.fit(true)`).
- **Medal times** come from a driver in Node who uses only on/off keys, then a margin: bronze is what a careful first try gets, gold needs the right line. Every gold must be reached by that driver with keys, and say so in the test.
- **Pay**: each medal once (bronze, silver, gold add up), a licence card on the school's screen and in Records, and for all gold in a licence a prize that changes no balance (a sticker, a plate frame, a paint above `LOOK_MAX.paint` that nobody else gives). Nothing in the story asks for a licence.
- Off during a test: rewind, ghosts, film replays, police, the taxi, the nightly list's counting, the car book and wear (`camp.jump.on` shows how a borrowed car is kept out of your counts). `camp.idle` gets a line.
- Screen while driving: the task in one short line, the clock, cones hit. On a phone nothing over the middle of the road.
- Save: `state.school`, only once there is a medal; checked on load; readable by `reads` (tools/reads.mjs).

Done when: `node tools/school.mjs` (rules, medals, pay once, saves old and broken, the key driver reaches every gold; exits with 1) and `tools/page/school.js PART=drive|rules|shots` (every test driven to a medal and failed each way it can fail; retry, leaving, your own car back exactly; stills at three sizes) pass; `tools/touch.mjs` at both phone sizes; at most 20 more draw calls during a test.
