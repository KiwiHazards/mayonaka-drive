# Task 14: the workshop, and parts you can see

The owner's words: "can u add better 3d visuals for the mechanic shop n car upgrades? this means 3d pieces for the upgrades n such. allow downgrading to older parts too". Standing wishes: "Forza Horizon level", premium HD pixel art in full 3D, casual mode unchanged.

Today the garage screens show your car standing in the street at Roppongi. After this task they show it inside Night Owl Tuning (ふくろう整備), with the part you are looking at on a stand beside it, and that part visible on the car too.

The base commit has the downgrade rules, the new Tune screen and every hook. Three pieces are stubs, one per agent. **Edit only the files you own.** If a shared file needs a change, write it in your report.

| Piece | Owns | Interface (already called by the game) |
|---|---|---|
| A. Room | js/workshop.js, tools/page/workshop.js | `camp.workshop`: `enter() leave() focus(what, level) aim(cam, dt, w, h) lamps() roads on` |
| B. Parts on the stand | js/parts3d.js, tools/page/parts3d.js | `piece(part, level)` returns one THREE.Object3D, kept, `userData.size = [w, h, d]` |
| C. Parts on the car | js/fitted.js, tools/page/fitted.js | `fitted(id, kit)` returns `setParts(parts)` |

The names of all 36 levels are `PART_LEVELS` in js/career.js: model what the name says. Level 0 is the factory part and is shown too, since people can go back to it. Each level must be told apart from the last at a glance, by silhouette and not only by colour.

## Rules for all three
- Read CLAUDE.md first (rules, "Things that bite"), then js/kit.js (`Mesher`, `Atlas`, `nightMaterial`, `glowMaterial`, `lin`). js/meet.js is the closest thing to copy from: a place with its own lamps, camera and mirror floor. Grep and read ranges; js/cars.js and js/fleet.js are big.
- Everything is made by code. No image, model or library. Invented brands only; any Japanese must be correct and natural, and new characters go in your report (they must be added to `jp` in main.js).
- Looks: strong silhouettes, bevels and layered detail on what the camera is near, warm sodium against cool neon, wet shine. No flat empty walls. No surface a centimetre over another (it flickers): draw a face as one picture, or give a real gap or a real intersection. Nothing blinks at random.
- Build once, on first use, and keep it. No allocation per frame. Dispose of nothing that is shared.
- Look at your work: take stills at 1280x720, 390x844 and 844x390, read them, improve, repeat. Judge as a picky art director would. Batch several views into one sheet (`tools/sheet.py`).
- Playwright is installed; never install it. The headless browser is slow (about 1 frame a second), so keep scripts to about a minute, wait for state and not time, and run one browser at a time: two other agents share four cores.
- Format with `npx -y prettier@3 --write` on your own files. Commit on your branch with small clear messages. Do not push, do not touch `main`, STATE.md, HANDOFF.md or CLAUDE.md.
- Report: what exists, numbers, screenshots (absolute paths), what is unsure, changes wanted in shared files, and two or three sentences for STATE.md.

## A. The room
- A small, crowded Tokyo tuning shop late at night, true to scale (say 9 by 11 m, 3.6 m high), the car in the middle on a painted bay. Roll-up shutter half or fully open on a wet lane with neon and a lit sign, so there is depth and colour outside. Polished concrete that mirrors (see `Meet.deck`, `roadMaterial`).
- Things to fill it: a two-post lift or pit, engine hoist, red tool chests with drawers, pegboard of spanners, tyre rack, shelves of boxes and oil tins, compressor, workbench with a vice and a radio, stool, kettle, calendar and shop clock, posters with invented brands, fluorescent tubes, one warm work lamp, a neon owl as the shop's mark. Gen (ゲンさん), the mechanic, in overalls, standing or leaning where he does not hide the car.
- Use real geometry near the camera, atlas pictures for flat things (posters, labels, calendar).
- `enter()` puts the player's car there with `C.put(...)`. Put the room well away from every road and building (for example a large negative lat in district 0, like the meet's `LAT`), hide the district's group while inside and show it again in `leave()`; also hide traffic, forks and markers that would show. `leave()` must be safe to call at any time, twice, and before `enter`.
- `focus(what, level)`: 'car', a part id, 'paint', 'wheels', 'wing', 'glow', 'gauges', 'setup'. It is called on every redraw of the menu, so do nothing when nothing changed. The camera glides (about half a second) to a view for each. For a part it stands so the piece on its stand is large and sharp in front, and the part of the car it belongs to is behind it: engine and turbo at the nose, gearbox and weight at the side, tyres, brakes and suspension by a front wheel, aero low at the front corner, nitro at the tail. The stand (a heavy turntable or trolley, lit from above) moves with it and turns slowly. When the level changes the piece changes with a quick, calm move, no flashing. 'setup' shows Gen by the car; 'gauges' the driver's door.
- Dragging and zooming (`C.E.rig.drag`: x, y, zoom) must work in every view, held to angles that stay inside the room and off the walls. Respect prefers-reduced-motion: cut instead of gliding.
- The menu panel covers the left 540 px or so on desktop, the lower half or more on an upright phone, and the left part of a phone on its side: open the Tune screen at all three sizes, measure `.cm-panel`, and shift the picture as `Meet.aim` does, so the car or piece sits in the middle of what is left. The piece must fit wholly in that space at every size: use `userData.size`.
- Seven cars, 3.4 to 4.7 m long: check the shortest and longest (momo, royale) and the lowest (gekko).
- Limits: 220 draw calls for the whole frame inside, 0.9 M triangles, no more than 12 lamps.
- Until piece B arrives `piece()` gives plain boxes of growing height. Do not wait for it.
- tools/page/workshop.js: enters and leaves 30 times by every way out (road, map travel, event, dealer, title) and checks the district is back, nothing left visible, geometry count steady; every focus at both ends of the size range, piece inside the free area; draw calls. Prints `ok` and `FAIL` lines.

## B. Parts on the stand
36 pieces, true to size, origin under the middle on the ground, best side to -z, facing up as they would lie or stand on a turntable. Between 1,500 and 9,000 triangles each, at most three materials and three draw calls. Metal should look like metal under the room's lamps (carMaterial in js/cars.js has reflections; nightMaterial takes shine).
- engine: 0 inline four on a stand frame with a plain cam cover, belts, alternator; 1 adds a polished intake with a cone filter and a tubular exhaust header; 2 four open throttle trumpets and a red crackle cover; 3 bare race block, dry sump lines, gold and carbon, big headers.
- turbo: 0 the factory airbox and rubber pipe; 1 a small snail with a wastegate; 2 a big snail, with an intercooler and polished pipes; 3 two snails, manifold, deep race intercooler, screamer pipe.
- gearbox: 0 cast box with a long lever; 1 short lever, metal clutch disc and cover beside it; 2 ribbed case cut open on gears; 3 sequential box with a tall lever, straight-cut gears, billet case.
- tyres: 0 narrow road tyre on a steel wheel with cap; 1 sports tread; 2 semi-slick, few grooves; 3 a wide pair, nearly slick, lettered sidewall. Use neutral rims: the wheels themselves are bought under Look.
- suspension: 0 soft tall spring and damper; 1 short coloured spring; 2 threaded coilover; 3 coilover with remote reservoir, tubular arm and rose joints.
- brakes: 0 plain disc, sliding caliper; 1 slotted; 2 drilled and slotted, four-pot in colour; 3 big two-piece disc on a bell, six-pot.
- weight: 0 plush factory seat with door card and carpet roll; 1 one bucket seat with harness; 2 bare shell pieces: thin seat, roll hoop, stripped door card with a pull strap; 3 carbon bonnet leaning on a frame with a bucket seat.
- aero: 0 factory bumper; 1 bumper with lip; 2 lip and a side skirt on trestles; 3 splitter with stays, canards, diffuser.
- nitro: 0 an empty bracket and a coil of hose; 1 small bottle; 2 big bottle with gauge and braided line; 3 twin bottles, solenoids, purge.
- js/parts3d.js must stay out of first load: build a piece only when asked. Split into js/parts3d/*.js if it grows past 1,200 lines.
- tools/page/parts3d.js: draws all 36 on a plain floor under two lamps as a contact sheet, prints triangles, calls and size for each with limits, checks `size` matches the real bounds and nothing goes below the ground.

## C. Parts on the car
`fitted(id, kit)` is called once per car built, for the player's (hero) and for rivals (`coarse`). `setParts({})` or missing parts must leave the car exactly as built: casual mode uses the royale and must stay pixel-identical. It can be called on every menu redraw, so do nothing when nothing changed.
- engine: 1 a larger round tailpipe; 2 twin; 3 big single or twin with a heat-blued tip, and a bonnet vent. turbo: 2 an intercooler seen through the front opening; 3 a bigger one with pipes, and a vent.
- tyres: slightly wider and lower-looking tyres by level; suspension: the body sits 12, 24, 35 mm lower (body group only, wheels stay on the ground, no wheel through an arch at full steer), a little camber at 3.
- brakes: disc and coloured caliper behind the spokes, larger each level; discs turn, calipers do not.
- weight: 1 a bucket seat for the driver if it can be done cleanly in both builds, else skip and say so; 2 no rear bench or a roll hoop; 3 a carbon weave bonnet over the paint.
- aero: 1 front lip; 2 side skirts too; 3 splitter, canards and rear diffuser. They must follow each car's own shell (`Shell` methods, `edge` and `deckLip` in fleet.js show how) and suit its style, and sit with every wing in Look.
- nitro: bottles behind the rear glass or in the boot opening, seen from behind, and a small purge pipe at the bonnet edge for 3.
- Nothing may go more than 6 cm outside the hitbox (`HULL` in js/crash.js, measured by tools/page/hull.js); looks only, no physics. Cameras on the car (cockpit, bonnet, bumper, wheel) must not be blocked. The pop-up lamps must still open.
- Merge what can be merged: at most 4 extra draw calls on the player's car and 2 on a rival. Lazy: nothing built until a part is fitted.
- tools/page/fitted.js: all seven cars, stock and full, as contact sheets front, side and rear; every part and level set and unset at random and the car back exactly to stock (same visible meshes, same transforms, identical picture); hull limits; draw calls. Prints `ok` and `FAIL` lines.
