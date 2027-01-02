# Things that bite: damage, handling and physics

- `state.cars[id].harm` is a car's damage from free roam, `camp.harm` that of the car on the road. `stow` writes it (free roam only), `unstow(id)` puts it on. Something that ends an event or changes the car goes through `roam` or `fit`, or damage from an event reaches the save.
- What a gold seam does goes through `harm.kin`, only on your own car, and must do nothing for a sound one. A new effect needs a field in `effects` (js/kintsugi.js) and its reader; a new counter of the damage goes into `keep` (js/harm.js).
- `PARTS` in js/harm.js is the order of the damage a cup keeps (`state.cup.harm`): add new parts at the end only, and `cleanCup` drops an older list.
- `camp.put` sends a passenger away (`taxi.moved`); a test that repositions during a ride uses `body.place`.
- A new kind of event is without Slide boost until `allowed()` in js/slideboost.js names it.
- A gutter is paint in the road's shader, not geometry. road.js takes `def.puddle`, a line after its puddles, and `def.bare`, where neither snow nor leaves may lie: the drains use both.
- The `Hook`'s numbers are in rewind's `world` (`NUMS` of js/gutter.js): a new field there needs to be in that list.
- A traffic car with `taken` set is in the player's hands: the pools must not use it again.
- A car can be let go: never keep a built car in a variable of your own across a fade. Take the player's from `E.hero()` and a
  rival's from `camp.poolCar(id)` each time. Something that holds a pool car while the player is in free roam must be in
  `camp.rivals` or `camp.meet.taken`, or `camp.thin()` takes it.
- `tools/crash.mjs` and `tools/slides.mjs` take `CARS=id,id` from the environment, and without it run the seven and every car beyond them.
- `own.body` holds every number of the player's `Body` while a test is on. A new field of `Body` is kept by itself; an object in one is shared, not copied.
- The medal times come from `tools/school.mjs`: after a change to handling, to the three stock cars or to the roads under a test, run it again.
- `rearward` is read in two places of `Body.sub` (js/drive.js) and is nothing for a car without it: `tools/physics.mjs`
  must stay identical. Its local name there is `tail`. It keeps no state, so rewind's `world` needs nothing. After a change
  to it run `CARS=falkner node tools/slides.mjs` (no spin without the handbrake) and `page/passruns.js IDS=falkner1 CARS=falkner`.
- The `setup` of a record is what the sheet starts from, not a change: `split` or `diffPower` there do nothing to the
  physics of a stock car. A slide that fails in tools/slides.mjs has to be cured in `stats`.
- A light four-wheel-drive car with much power cannot do the donut of tools/slides.mjs with all parts on: it is past
  12 m/s before the tail comes round (js/drive.js, `low`). At 1,010 kg the Oni failed with every figure tried except a grip
  near 1.0; at 1,200 kg and 200 kW it holds. The margin is small: 206 kW fails. Run `CARS=oni node tools/slides.mjs` after
  any change to its row.
- `h.harm` (every Chaser, `r.harm` on a rival) is the only record of damage: `hurt`, `nerve` and `shock` are gone. On a rival it is null when nothing may hurt him (`mortal` in js/takedown.js): ask before reading it.
- `camp.harm`, your own car's damage: the drive reads it only as `body.worn`, set around `drive` in js/campaign.js when `camp.damageMode` is 'full'. There `hit` counts the blows your own car takes.
- The mode is `camp.house.damage` ('full', 'show', 'off'; full without it). `camp.damage` is the chart. `page/police.js OWN=show` compares.
- What damage does to your own car while driving is `live(h, dt, now, faults, spread)` in js/harm.js, called just before the drive with `body.worn` set. Rivals and police never get it. Its results are 0 or 1 for a whole car: `tools/physics.mjs` must stay identical. A new number it keeps goes into `whole` and `keep`; it draws no chance (`roll`).
- Your own car ends only by `mortal` of `bruise`: 'last' (standard), 'never', 'any' (`camp.house.wreck`). `sap` never ends it but with 'any'. `camp.house.blows`, `faults`, `spread` are read with standards when missing.
- A wreck (`camp.harm.out`) gets its input replaced just before the drive in js/campaign.js (`SEIZED`): something new that pushes the car must ask `harm.out`.
- A new police car needs a row in `POLICE` (js/damageplan.js), or the damage chart draws a plain car of its size. Cars that can be bought get theirs from `planOf` in js/fleet.js.
- A new look for the damage chart is a line in `CHOICES` (js/damagelook.js) and a block in damagelook.css; it may not be larger than the standard one (`page/damagechart.js WHAT=looks`). A new part inside the car goes into `INNER` and both drawings in js/damageplan.js.
- js/dents.js is asked once a frame, from `poseHero` in js/main.js, not in the step: it may draw chance, and it keeps nothing the drive reads. A new sort of car with a `harm` needs a line in `each`.
- `harm.gear` is like `harm.kin`: set by `fit`, never on the tape; the kits used (`kits`, `patch`, `patchP`) are. A new effect needs a field in `helps` (js/guard.js) and its reader in js/harm.js, neutral when missing.
- `S.pitch`, `S.roll` and `S.heave` come from `camp.sway` alone. Nothing the physics read may ask them. A new field of `Body` in js/sway.js that lasts from step to step goes into `KEPT`, or a rewind shows another body.
- Everybody else's movement is added in their own `update` from `o.sway` (rivals) or `o.fine.sway` (traffic, police). Do not also give them a `roll` or `pitch` for the same lean.
- `camp.sway.frame` leaves out whoever is further than 95 m from the camera: a page test that draws no picture must move `D.rig.cam` itself.
- Every hook in js/drive.js is behind `real`. Something new there that changes brakes or grip has to be given to `real.stop` or `real.hold` too, or it does nothing with the rule on.
- After a change to handling or to the balance run `tools/real.mjs` and `REAL=both node tools/slides.mjs`.
- A road surface has puddles only through `pooled(material, path)` (js/poolshape.js). `path` must be the very line in js/net.js, or the road's id. The ring's surfaces are given their id, because main.js makes lines of its own. A surface that draws several roads needs an offset (`uPoolFrom`, as Daikoku has).
- Change the shape in `rim` and in `POOL_SHAPE` together: `tools/puddles.mjs` compares them.
- `body.pool` is set only around `drive` in js/campaign.js, together with `body.real`: grip is taken in `Real.wade`, so a pool without `real` only brakes and pulls.
- A window of the onboard computer with `stay` (the fuel ones, `FUEL`) does not run out by itself: whoever opens it takes it away (`tankful`).
- The onboard computer (js/laptop.js) keeps its own memory of `camp.harm` and is ticked from `loop` in js/main.js, not from the HUD. A new part needs a row in `SAYS` and a box in `PLAN`; names in the cabin have room for 10 letters (`SHORT`, `near`). Its place in the cabin is measured from the driver's eye, not scaled with the car.
- `harm.plate` (the armour of your car) is like `harm.guard`: set by `fit`, read only in `bruise`, missing on ordinary cars. `harm.guard` already holds the armour's share times the bought parts.
- `camp.ramming` is how much harder your own car hits. A new place where your car hurts somebody must ask it (js/takedown.js, js/pursuit.js `knock`). It is 1 in a borrowed or police car.
- Toughness on the screen Car health is worked out by js/harm.js itself: a change to `bruise` or to a share in js/guard.js changes the shields. Run `tools/carhealth.mjs`. Gold seams are left out of it, they belong to the driver.
- The setup screen may be open in the middle of a race, Car health may not (it goes to the garage): `healthLink` in js/menu.js leaves its button out there.
