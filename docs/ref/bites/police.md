# Things that bite: police, chases and hot pursuit

- The damper, shaft, tank and wires of a `harm` act only in `live`: rivals and police have the numbers but feel nothing.
- A test that drives in free roam can now be towed: stub `C.E.towed` and set `C.towing = false`, as tools/page/police.js does.
- `camp.chained` is how the last chain ended; the panel and the road read it. Under `?dev` dares come only after `camp.dares.force()`.
- Something that adds fields to a `Chaser` or `Runner` (js/patrol.js) must not reuse a name the class has: `back`, `to`, `dodge`, `still` and others are its own, and nothing complains.
- Events with `late` (the hot pursuit pack) count for nothing: not the finale's tally, the dawn title or tonight's list.
- Under `?dev` there is no season unless one is chosen or forced, so that tests do not turn with the calendar.
- Anything that wants to know what a chase did listens to `camp.police.wire`; nothing reads police.js's insides. A listener must draw no chance and change nothing of the drive: `tools/chase.mjs` counts `Math.random` over the scanner and wants 0.
- A new kind of event on the wire needs a line in `KINDS` and in `order` (js/chase.js), a rank in `RANK` and words in js/police-lines.js, or the radio is silent about it.
- A radio line must fit with the words in `WORST` (js/police-radio.js) inside `FIT` letters: a longer car, colour or road name goes into `WORST` first, then `tools/page/chase.js PART=fit` at 390 px.
- A chase begins only from `watch` in js/police.js, by an officer who has you in view. `reported` only brings the next patrol sooner. Something new that should start one goes through `pursue`.
- A new kind of police car needs a row in `FORCE`, `SPECIAL` or `HEAT` (js/police.js), `SQUAD_SPECS`, `HULL`, a cost in js/chase.js and a call sign in js/police-lines.js. `unit(kind)` answers null when all of a kind are out.
- Runaways on night patrols are made for the car the event comes with (`j.like`), not for the one chosen in the police garage: a better car makes it easier, on purpose.
- The report card and `state.chase` are for free-roam chases only (`!camp.ev`).
- A change to Body.step's gear shift or forces changes the dyno; run tools/dyno.mjs.
- A zone runs only while `camp.idle`. A test that drives for long should stub `camp.legend.step` and `camp.police.step`, or
  one of them ends the try.
- `camp.idle` is false in a warning or a chase, `camp.roaming` is the same question without the police: dares ask that one.
- A bounty is banked in one place: the report's callback in js/chase-ui.js, through `career.bounty(report, month)`. Only `counts(how, inEvent)` says whether a chase counts. The month is the player's own date (`time.now` of js/nightly.js).
- The player's better tools are `toolOf(state, id)`, used only for `by === 'player'` outside an event (js/tools.js `use`). An event, a patrol and the police always get `TOOLS[id]`.
- `parts.frame` is 1 for the car book's brass frame and 2 for the black one: `career.worn(id)` gives 2 from wanted level 3 unless it is switched off at the bar (`state.wanted.off`).
- The police boxes are added to `world[3].group` after the district is built, with chance set aside (`aside`). Something new at a kerb on Hibiya-dori or Showa-dori: `tools/wanted.mjs` wants 30 m between it and a box, and `tools/page/wanted.js` wants nothing of the world inside one. tools/cats.mjs and tools/taxi.mjs do not know the boxes: the check is on this side.
- `tools/page/flicker.js` does not step the campaign, so the boxes are not there in it: call `C.chase.boxes.raise()` first (tools/out/flicker-boxes.js was a copy with that line).
- A new rival who writes messages needs two lines in `BOARD_LINES` (js/wanted-lines.js), at the same place as in `TEXT` of js/messages.js: tools/wanted.mjs compares the order.
- The police radio names a car by the second word of its name; where that is a number ("Falkner 93 Turbo") it says the maker (`modelWord` in js/police-radio.js). `tools/chase.mjs` wants one capitalised word of letters for every car.
- tools/patrol.mjs is about the first seven events with `late` (its own pack): later packs carry the mark too.
- A page test that moves the car with `body.place` must add the jump to `camp.gone` and set `camp.lastG` itself: a jump of more than 60 m is not counted, and everything in a pursuit race is placed by `gone`.
- Stills from a page test: set `D.rig.snap = true` before `D.frame`, or the chase camera is still on its way; the plain speed and gear are written by the loop, which does not run there.
- `u.duty` on a police unit: a car with one (`head`, `roll`, `corner`, `leave`, `gone`) is told what to do by js/tactics.js and left out of `command`, of boxing and of "stopped". A loop over the units that gives orders must skip it.
- `order.mode = 'lane'` (js/pursuit.js) keeps a car to `lat` in direction `dir` with no target; `bold` makes it blind to its own colleagues, or the heavy unit would brake for the cars that follow you.
- `frail` on a Chaser: any knock at all puts it out, before js/takedown.js hears of it. `slim` lets it ride at 3.75, between two lanes. `tough` is how much a blow hurts.
- `tough` multiplies a blow: 0.3 lets a third through, 0 makes a car armoured. A patrol's `grit` is the same number. `quarry` is how hard your car hits somebody you hunt.
- `STOUT` in js/harm.js is for rivals in races, `BOSS` for bosses, `grit` for night patrols, `CHASED` and `RAM` for blows to your own car. A test that drives several chases must make the car whole between them.
- After a change to PER, SHRUG, SLAM or a `grit` run `page/patrol.js PART=drive` (`GRIT=0.8` tries another) and `page/police.js WHAT=chase` with 36 or more a side.
- `tactics.lamp`, not `heli.lit`, says whether the helicopter may lay a strip: its light trails a car by speed / 4.5 metres and `lit` ends at 8.5.
- A new thing the police do together needs a kind in `KINDS` and `order` (js/chase.js), a rank, lines, an entry in `WAIT` and `AGAIN`, and a case in `WHAT=units`.
- With 18 chases a side the share of escapes moves by 17 points by chance alone (one standard deviation), with 36 by 12. Compare 36 or more.
- `WHAT=chase` prints `together`: how often each was tried. The automatic driver there knows nothing of any of them and holds its lane against the heavy unit.
- A hot pursuit race is `type: 'race'` with `hot`: ask `e.hot` (or `camp.hot`) before `e.type` where the police matter. It is `late`
  and `beside`, `FIRST` and `chapterOf` leave it out, and tools that number the loop events put it last.
- While `camp.hot`, police.js hands every step to js/hotrace.js, and police, hunters, tools and helicopter are on Rewind's tape: a new
  field of `Chaser`, of a unit or of js/heli.js that changes the drive goes into its lists (`CHASER`, `UNIT`, `HELI`, `RIVAL`),
  or `page/rewind.js PART=exact ONLY=pursuit,pursuit5` fails. Chance there only inside `rewind.enter` and `leave`.
- The race moves the rivals before `hunt` moves the police: what compares the two in between adds the police car's step (`meet(r, dt)`).
- `const { random } = Math` at the top of a file (js/tools.js, police.js, tactics.js, jobs.js, patrol.js, openrace.js) keeps the
  browser's own chance: neither a page test's fixed numbers nor Rewind's tape reaches it.
- `h.held` on a Chaser: it stands and sees nobody. `still` and `back` are kept at 0 meanwhile, or it would reverse on the spot.
- The siege keeps units from being sent home for being too far off (`inside` in js/police.js), and nobody new is sent.
- A night patrol may have `duty`: `lone` and the old ones have `runners`, `join` has `racers` and `target`, `call` has neither. Ask before reading `e.runners.length`.
- During a join both `camp.job` and `camp.hot` are set, and `camp.ev.hot` is not: code about the six pursuit races must ask `ev.hot` or `!camp.job`.
- `listen` leaves out every event but night patrols (`camp.ev && !j`).
- A change to siren.js moves every chase: run `page/police.js WHAT=chase` with 36 runs a side.
- Under `call` and `join` the car keeps its siren for the traffic even in the unmarked car (`known`).
- `Down` sets `camp.gone` from the place on the road each step: a test that moves the car there only needs `body.place` and `camp.hot.aim()`.
- `Raid` in js/patrolrace.js extends `HotRace`: look there before giving `HotRace` a new name.
- A field of `Down` that changes the drive goes into `OWN` in js/passchase.js, or `rewind.js PART=exact ONLY=passchase` fails.
- The two brake for fast bends at 0.85 of their grip (`k < 0.02` in js/pursuit.js). With more they brushed the rail, and the drains no longer decided it: 11 to 15 of 52 goes with drains were caught instead of none.
- A police car knocked towards a drain is shifted back at 2.5 m/s (`walls_`): nobody else may use them.
- After a change to handling, to js/pursuit.js or to the drains run `page/passchase.js PART=rate` with and without `DRAINS=1`.
- Something broad that stands level on a slope floats at its lower side: give it a foot (js/wanted-world.js does).
- The beams and glare of police cars (renderOrder 2) are hidden in the police garage: from near they lie over the whole picture.
- A police car's and a black car's material is a copy of the traffic's that shares its uniforms (`twin` in js/dents.js). Something that wraps such a car in an object of its own hands on `fine`, as `unit` in js/police.js does, or no damage shows on it.
- Painted glass (police, traffic) is known by mode 1, gloss over 0.8 and a glow under 0.35: a sign on a car with those numbers would crack too.
