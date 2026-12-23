# Task 15: hire Gen for a night

The owner's words: "allow hiring gen for a day to track ur driving and optimize the tune and setup similar to what we have now but upgrade his mechanics".

Today Gen (ゲンさん) reads the last three minutes of one drive and offers up to four single changes (js/drift.js `report`, shown under Notes in js/tuner.js). That stays, free, exactly as it is. New: pay him, he rides along, learns how you drive, then builds a whole setup and says which parts to fit.

## You own
js/gen.js (new: all the logic, plain data and maths, importable in Node), js/tuner.js, tuner.css, js/drift.js, tools/gen.mjs, tools/page/gen.js. In js/career.js, js/campaign.js and js/menu.js make only the few small additions named below, each in one place. Edit no other file; ask in your report.

## The hire
- "Hire Gen for a night". The game has no days, so a night is **20 minutes behind the wheel**, counted only while a campaign car is being driven by the player (not in menus, countdowns, photo mode, fades or casual mode). It carries over closing the page. Say this in the words on screen: "A night is 20 minutes of driving. The clock stops when you do."
- One price, ¥60,000, constant `HIRE` in js/career.js. Early events pay less than later ones, so check it against `EVENTS` and say in the report what share of a chapter 1, 2 and 3 event it is. Paying goes through `buy(what, price, run, opts)` and `payBar()`, already in the tuner's kit (see their comments in js/menu.js and how `gauges(id)` uses them): the first press asks, the second pays. Offered under Notes, and as a button in the open car of the garage (row of actions in `garage()`).
- One hire at a time. After the night ends his last report stays to be read and used until the next hire, for the cars he rode in.
- Save: `state.gen`, present only once he has been hired; validated on load like `gauges` and `slip` (junk in, clean out, never an exception, money and cars untouched); small (under 6 KB) since the save also goes to a cloud copy. Old saves load unchanged, and a save with `gen` still loads if a car in it was sold or lost.

## What he tracks (upgrade on DriftLog, which stays as it is for the free notes)
Per car, over the whole night, in compact sums and small histograms, fed once per physics step from the same place as `this.log.step` in campaign.js, no allocation per step:
- speed histogram and time per gear; time on the limiter, by gear; launches (wheelspin seconds, 0 to 60 km/h time); shifts
- corners as events: a corner starts and ends by lateral load or path curvature; for each, entry, lowest and exit speed, front and rear slip, whether the front pushed or the tail stepped out, on or off throttle, braking while turning, wall hits; grouped slow / medium / fast
- slides: count, angle, wobble, how started, time out of lock, spins
- braking: how hard, how long, pushed wide while braking
- wet and dry apart where it matters; keys or pad; what kinds of driving (event types, free roam, downtown)
- event results that night in this car
From these: a plain picture of the driver ("You brake late and turn in hard. Most of your night was fast bends at 140 to 180 km/h.") where every sentence is true to the numbers and shows one.

## What he does with it
- **The setup.** He searches the setup sheet (js/setup.js sliders, only keys that car has) for the car's fitted parts. Score each candidate by driving it: a small automatic driver steps `Body` (js/drive.js) off screen through test pieces built from *this player's* histograms (their corner speeds and radii, launches, top speeds, wet share, slides if they slide), with the input style they use (keys on or off, or pad). Coordinate search from the present setup and from the matching preset, a few hundred short runs, spread over frames (a few ms each) behind a "Gen is working" line, with a result that is the same for the same data. Aim about 5 s of real time at most; measure it.
- The player picks the aim, his suggestion is chosen by default from the driving: **Quick** (time over their corners and straights), **Slide** (holds the angle they like, more room before the lock runs out, no spins), **Easy** (steadier: fewer wide moments and spins, small loss of pace).
- Keep it honest and drivable: penalise going to a slider's end, leave alone every slider that makes no measurable difference, no more than 12 changes, never a setup that is worse than the present one on its own test, no spins added under rough input (add noise and late reactions to the driver). If he finds nothing better than about 0.5%, he says so.
- **The sheet he hands over**: before and after for four to six figures on *their* test (seconds over their corners, 0 to 100, 100 to 0, slide angle, wide moments), then the changes grouped, each with from, to and one short reason tied to a number from their night. Buttons: "Fit it", "Put mine back" (the setup from before is kept until the next one is fitted; survives closing the page), and save into a slot as "Gen" when one is free. Everything goes through `career.setSetup`/`applySheet`-style methods that validate; add one method if needed.
- **The tune (parts).** For the car and a class limit (chips: the car's own class by default, and each class above up to S): the best combination of parts *already owned* (`career.ownedParts`, `ownedLevel`, `fitPart` is free, `compare`, `rating`) for the chosen aim that stays in the class, with before and after, "Fit these: free". This is worth having because older parts can go back on: a car just over a limit can be brought under it in the least harmful way. And one next part to buy: most gain on their test per yen, with its price and a button that opens the Tune screen at that part. Never buys by itself.
- He must be right: his pick has to beat (a) factory, (b) the present setup, on the test, and also on a longer independent check drive (js/drive.js on real loop curvature `career`/`campaign` paths, or `lapTime` where that is meaningful). Parts do not change by hidden numbers: use `specOf`.

## On the road
A very small line while he rides: his name and minutes left, in the calm style of the HUD (fades when nothing changes), and at most one short spoken line every two minutes or so, only when true and useful and never in an event's countdown, a battle or while sliding ("Gen: you keep running out of lock."). Free spot: look at tools/page/battle.js, tools/gauges.mjs `look` and tools/racemap.mjs for what is where; nothing may overlap at 1280x720, 390x844, 844x390. The element is made in js/tuner.js (`createRide({ h })` returning `{ el, update(x) }`, like `createSlideGauge`) and mounted and updated next to the slide gauge in js/menu.js. When the night ends: one line, "Gen has got what he needs. See him at the garage."

## Rules
CLAUDE.md applies: sentence case, short plain words, no em dashes, correct natural Japanese (new characters go in your report, to be added to `jp` in main.js), never name an AI tool. Physics, event par times, rivals and prices do not change; `tools/physics.mjs` must say identical. Casual mode is untouched. The panel must read well and be fully usable by keyboard, touch and gamepad at the three sizes; look at your own stills.

## Checks (scripts about a minute each)
- tools/gen.mjs, Node only: hire, pay, time runs out only while driving; 5,000 broken saves; size of the save; three made-up drivers (grip, slider, clumsy keys player) in three cars (front, rear, four wheel drive): the driver picture matches who they are, the setup beats present and factory on the test and on the independent drive, no more spins with rough input, same result twice, time taken; the parts pick stays in class and beats a random or greedy pick over 200 random garages. Prints ok / FAIL, exits with 1.
- tools/page/gen.js: hire, drive with the automatic driver (js used by tools/page/pilot.js or tools/router.js), report, fit, put back, reload in between; stills of the panel and the road line.
- Also run tools/setup.mjs, tools/parts.mjs, tools/slips.mjs 1000, tools/gauges.mjs money, tools/physics.mjs.
