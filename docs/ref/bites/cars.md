# Things that bite: cars, parts and the garage

- Traffic body and glow meshes end with parts for the campaign only (mirror glass, indicators, stop lamps), cut off by draw range in casual mode. Add new traffic parts there.
- Nothing in the garage is paid for on the first press: call `buy(what, price, run, opts)` in menu.js and put `payBar()` in the panel's foot. Tune, Extreme mods and the parts and gear of Car health have no bar: `buyTwice(what, price, run, { key })` and `askAgain(key)` under the button, the second press of the same button pays (a double click too, a held key never). Whatever else changes the car there calls `settle()`. `parts` is what is fitted, `had` the better level still owned: value a car by `career.ownedParts`, rate it by `parts`.
- A car's paint shader is patched only when it first gets a design. Change kit.js `alb=vC*uPaint;` and `wear` throws.
- Give a car its parts through `career.worn(id)`, or it loses its design.
- Paints above `LOOK_MAX.paint` are prizes: 8 is the story's, 9 (`SHADOW_PAINT`) is theirs.
- A car's look goes through `career.worn(id)`, or it shows no wear.
- js/wear.js goes in just before `vec3 spec,amb=` in the car material, the same anchor js/finds-look.js uses. Each puts itself before the anchor and keeps it, so layers stack in the order they were added. The paint layer (js/livery.js) goes in first, so wear lies on top. Wear reads `alb`, `gloss`, `mode` (7 paint; 0 black trim, scratches and scuffs only) and `vO`.
- A change to `PACE`, a line's `pace` or the parFn needs `PART=record` and tools/train-fit.mjs again, then the medals.
- Snow tyres that are owned are not always fitted: ask `camp.seasons.tyres`, never `car.snow`.
- Snow lies on anything that faces up and does not glow. A new interior needs `SHELTER` (as in js/districts/garage.js).
- A rating is printed with `digits(pi)` (js/myths.js): past X the badge has two digits, `pi` itself has four. `isMyth(id)` before anything that assumes nine parts or a shop price.
- `CAR_IDS` is the seven. Something for every car that can be bought needs `[...CAR_IDS, ...LOT_IDS]`.
- A new car needs a row in: `HULL` (crash.js), `CAR` and `PLATE` (fitted.js), `DOOR` (wear.js), `CARS` (setup.js), `STYLE` (mirrors.js), comfort (taxi.js), `hand` (slips.js). `page/hull.js`, `page/fitted.js` and `page/interiors.js` say what is wrong.
- The Hakobi's `top` (182) is its gearing, long on purpose: with short gears it hunts between gears while rolling backwards and fails a 180. It really reaches 149 (`real`, shown at the dealer).
- The radio names a car by its paint: a new paint far from the colours `colourOf` knows gets the nearest word. `tools/chase.mjs` prints nothing for it; look at `COLOURS`.
- A new car is a file in js/cars and a line in js/cars/index.js. Its `no` is the next free number: the order of every list comes
  from it, not from the order of the lines. Never give a new car `first: true`: the seven are counted by the story, the titles
  and `CAR_IDS`.
- A car's file imports nothing but another car's file. Its body and cabin are functions that are handed their tools
  (`KIT` in js/fleet.js, `TOOLS` in js/interiors.js) and are called the first time the car is shown.
- `LOT_IDS` and `isLot` mean "beyond the seven", not "second-hand": ask `isUsed(id)` or `groupOf(id)` for the group.
- A record with `shape: 'tsubame'` wears that car's body, wheels and cabin and is its own car in everything else.
- What several cars share must not go with one of them: geometry kept by `once()` in js/fleet.js, by the bodywork cache of
  js/fitted.js and by js/mythcars.js is marked `userData.kept`. Something parented into a car from outside sets
  `userData.guest` on its group (the gauges of js/cockpit.js do).
- Building a car draws chance numbers (three.js names what it makes). A car built in the place of one let go is built with
  `Math.random` set apart (`apart` in js/fleet.js), so that traffic does not change: keep new builds inside `buildCar`.
- The coupe of casual mode is `garage.royale` in main.js and is never let go.
- At the dealer only one group's rows are on the page: a test opens the group first (`[data-k="group-used"]`), then the row.
- The pictures of `page/car.js` are taken close on the car (the place and camera of page/paintwear.js). From further off, at
  s 478, one to three pixels of the street moved between two stills of the same car now and then; where that comes from was
  not looked into.
- js/fleet.js: `buildCar` gives every car `h.dispose()`; `built()` and `kept()` say what stands built and what is shared. js/lotcars.js and js/lotcabins.js are gone.
- A barn find is put back into the garage on load unless `state.sold` has it.
- Paints 11, 12 and 13 are the school's prizes: `isPrize` and `paintsOf` in js/school.js. Paint 14 is the wanted board's. The next new paint is 15.
- Three things lend the player a car: jump into traffic, the dealer's test drive (`camp.tdrive`) and the driving school (`camp.school`). Wherever campaign.js or main.js asks one of them, it asks all three.
- `page/car.js` wants a mirror's glass further out than the body. Wing mirrors lean out over the wing's edge for that
  (`mirrorAt`): do not move them inboard.
- The hull of a record is what `page/car.js` measures, tail pipe and leaning tail included: measure, then write it down
  (the Kamome's middle is 2 cm behind the origin).
- A dial or switch on a dashboard between x -0.1 and 0.1 lies behind the radio stack: put small things further towards the
  passenger.
- Paint 14 (`PAINT` in js/wanted.js) is a prize: `paintsOf` in js/career.js gives it from wanted level 5 and js/menu.js hides its swatch before. A new prize paint takes the next number.
- A record's `tall` lifts the outside cameras only in the campaign, and for whichever car stands in the hero's place
  (`hero` in js/main.js). A car taken in traffic has its own (`camp.jump.tall`), which comes first. With a test drive or
  the school's car it was not tried.
- Bought side skirts stand 8 cm out from the flank. A body whose arches flare less than about 0.025 is narrower than its
  skirts by more than `page/car.js` allows ("parts fitted"): the Miyabi's `flare` is 0.03 for that.
- `page/garage.js`, `page/drift.js` and `page/passruns.js` give the player fixed cars: for another car a copy with
  `career.addCar` was used (not committed).
- `tools/page/interiors.js VIEW='"check"'` measures what hides a fitted cluster, the boost gauge and the shift light. A
  fitted cluster stands at x 0.18 to 0.54, y 0.838 to 0.972 in the cabin's own space: nothing of a dashboard may lie in
  front of it there (the Stallion's band of wood stops at the hood for that). The eye looks down on the hood, so a low
  brow hides the top of a tall cluster: about 0.99 keeps one row of eight. A wheel smaller than about R 0.18 puts its rim
  across the cluster; one of 0.19 or more with a low hood hides the shift light. `hood.cup` moves the boost gauge.
- `tools/dealer.mjs` names the groups that hold a car: `new used import armour` now. Its two "on down its cars" lines failed before the armoured cars too (focus stops on the buy button).
- A body whose front wheels stand further out than the wing above them shows the tyre from in front: the Tempesta's `wx`
  is 0.775 at the front for that, with a wheel of 0.305.
- A mid-engined car shorter than the Gekko needs its own `deck`: the usual scoop (z 1.34 to 1.90) hung out over the Mame's
  tail. `page/car.js` says so as "parts fitted".
- The wheels of the bike are four instances for two wheels, back to back, because a wheel has its hub cap on one side only.
- js/lod.js works in arrays it uses again (`scratch`): they are valid only until the next `yield`. `parts` without a fourth argument gives an array of its own.
- js/upgrades.js adds up what each part does alone (`front`), because a part's worth in `strength` (js/career.js) hardly depends on the others. A rating formula where parts work on each other breaks that: `tools/upgrades.mjs` says so.
- A new car needs nothing but its record: arch, hub and wheels are read from its shell (`shapeFor` in js/fleet.js). Run `tools/sway.mjs`.
- The cabin camera's share of the movement is in js/cams.js (0.4 pitch, 0.42 roll): more than that trembles over a long drive.
- A car whose wheels are not `hero.parts.wheels` (the police car on a night patrol) shows no glowing discs.
- Something new that throws spray and is not in `fx.car` calls `splash.car(id, {m, wheels, speed}, dt)`. The chance there is splash.js's own.
- From the seat the roof lining is lifted (`heroLining(S, 1)`) and the windscreen is a taller one to match (`tallScreen`): both ask `brow` and `lifts` in js/cars.js. The two windscreens swap geometry between `screen` and the hidden `spare`. Casual mode keeps its short one.
- An armoured car is one with `armour` in its record: `all`, `keeps` (share per part), `skin` (blows below it do nothing), `most` (one blow never costs more), `nose`/`side`/`tail`, `ram`. `armourOf`, `ramOf`, `armourSays` in js/guard.js read it. No other file asks for a car's id.
- js/cars/armour.js is what the six share (`forge`, `steelWheel`, `cabin`), not a car: keep it out of js/cars/index.js.
- A car longer than about 5.2 m runs out of the dealer's picture.
- The dealer's groups fit in the row at 1280 px only because a closed one hides its Japanese name. A fifth group will not fit.
