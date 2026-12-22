# Task 1: drift tuner, mechanic and more precise drifting

Read CLAUDE.md first. Work in your own git worktree (HANDOFF.md). You ADD depth; everything that exists keeps working and feeling the same.
You own: js/drive.js, js/setup.js (new), js/drift.js, js/tuner.js, tuner.css, and in js/career.js only what is needed to store and validate a setup.
Do not edit campaign.js, main.js or menu.js: they already call you (see Hooks). If a hook is wrong or missing, say so in your report.

## What the player should get
1. **Setup sheet per car** (js/setup.js, pure data and logic). Fine sliders with real units and small steps, grouped. Suggested:
   - Steering: max lock 28..60 deg (step 1), steering speed, return speed, caster / self steer
   - Alignment: front camber, rear camber, front toe, rear toe (deg, step .1)
   - Tyres: pressure front, rear (bar, step .05)
   - Springs: front, rear stiffness; front, rear anti-roll bar; ride height if it earns its place
   - Differential: lock on power %, lock off power %, preload (awd: also front/rear power split)
   - Brakes: front/rear bias %, pressure %, handbrake strength %
   - Gears: final drive, each gear ratio (step .01), with resulting km/h per gear shown
   - Controls: throttle ramp for keys, steering linearity, gamepad dead zone, slide help 0..100 % (how much the car steadies itself: 0 is raw)
   Each has a default per car. **Defaults must give bit-identical physics to today**: `node tools/physics.mjs /tmp/base` must say identical for
   all seven cars (this is the most important test). Every slider must do something physically sensible,
   monotonic and noticeable, with a real trade-off, no strictly best end. Nothing may explode at any combination of extremes (fuzz it: no NaN, speed bounded, car recoverable).
   A setup never changes the class rating, costs nothing, and is saved in `state.cars[id].setup` as only the values that differ from default. Career's constructor must
   validate and clamp a stored setup, and old saves without one must load. `career.spec(id)` returns the spec with `spec.setup` set (resolved numbers), `specOf(id, parts)`
   without a setup must behave as default. Rivals use specOf without a setup. Add career methods: setup(id), setSetup(id, key, value), resetSetup(id), and up to 3 named save slots per car.
   Presets: Street (default), Drift, Grip, Wet, High speed; relative to each car, fwd and awd included.
2. **More precise drifting** (js/drive.js): new inputs already wired: `inp.clutch` (F key, or gamepad X): clutch kick, drive is cut while held, revs flare, and on release a short torque
   spike breaks the rear loose; `inp.fine` (Z key held): halves steering and throttle for keyboard finesse; `inp.pad` true when a gamepad is connected. Left-foot braking, lift-off and flick
   entries should all work as real techniques to start a slide. Holding a chosen angle, changing it by a few degrees, and linking left to right should feel controllable. At default setup without clutch or fine pressed the
   physics stay bit-identical.
3. **Slide gauge** (createSlideGauge in js/tuner.js, data from DriftLog.hud in js/drift.js): while sliding, a compact pixel-art gauge: current angle in whole degrees, target band that suits the speed, how much steering lock is left,
   front and rear slip bars. It must be readable at a glance and hide itself when not sliding. Free screen spot: bottom centre, above the lower edge, max 240 px wide, must not cover the car (middle of the
   screen) nor the minimap (bottom left 150 px) nor the speed (bottom right 330 px). On phones (max-width 760px) smaller and higher.
4. **The mechanic** (js/drift.js report + the setup screen): an invented character who reads the player's last minutes of driving: DriftLog records per step cheap running stats (best and average angle, steadiness, time out of steering lock,
   front pushing wide, rear wheelspin, spins, entry speed, bottoming the gearbox on the limiter, locked brakes, how slides were started). The screen shows two to four plain findings, each with the measured number and ONE precise suggested change
   with an Apply button, for example "You ran out of steering lock 6 times. Lock 38 to 43 degrees." Say so honestly when there is too little data. Findings must be true to the data and the suggestion must actually help: prove it in a test for at least four of them.
5. **Setup screen** (createTuner in js/tuner.js): opens in the side panel from the garage and from the pause menu ("Mechanic") mid-drive without moving the car, so a change can be felt at once. Groups as tabs or accordion rows, each slider: name, value with unit,
   minus/plus fine step buttons, range input, marker at the default, a one line explanation of what it changes for the focused one. Works with mouse, touch, keyboard (Left/Right adjusts the focused range; menu.js already lets inputs keep their keys, look at its keydown handler)
   and reads well at 1280x720 and 390x844. Also: preset row, reset, save slots, and a small live readout computed from the physics (for example steady drift angle at 70 km/h, 0 to 100, 100 to 0 distance, balance from front to rear) with the change against the previous value.
   Keep the look of campaign.css (reuse its classes; new styles in tuner.css with the prefix `tn-`; slide gauge `hud-slide`).

## Hooks already in place
- campaign.js: `this.log = new DriftLog()`; every physics step `log.step(dt, body, input, env, S)` (S.rain, S.tun, S.t), then `log.take()` returns an array of {name, pts} one-off skill feats (use sparingly: for example a slide held within 4 degrees for 2.5 s "Clean hold", a linked
  switch "Clean switch"; about 150 to 350 points); `log.hud(body)` is passed to the gauge's `update(x)` every frame (null hides it).
- main.js: actions.driftLog() returns the log. `act('changed')` saves the career and refits the car: call it after changes (throttle while dragging).
- menu.js: `createTuner(kit)` gets { h, icon, button, panel, row, badge, statBars, career, act, sound, say, pop, go, carName, render } and must return { screen(id) } giving a DOM node, normally `panel('side', title, jp, body, foot)`; `createSlideGauge({ h })` returns { el, update(x) }.
  Read how `tune(id)` and `row` in menu.js work. render() rebuilds the screen, so while a slider is dragged update in place instead.

## How to test
`tools/physics.mjs OLD_DIR` (identity and figures), `tools/page.mjs OUT page/drift.js CAR=kagero` (automatic drift driver), `tools/screens.mjs` as a pattern for screenshots.
drive.js, setup.js and career.js import cleanly in Node, so sliders, fuzzing and the mechanic's proof need no browser.
The drift score balance of existing events must stay: at default setup the driver scores 5.9 to 6.5 points per metre in tsubame and kagero.

## Report
Under 250 words: what exists, exact results of the identity test, the fuzz test and the mechanic's proof, anything unfinished, any hook problem.
