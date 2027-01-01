# 64. Your own garage

Pause menu, Your rise, Your garage. A rented lock-up under the railway in Yurakucho that grows in five steps to a headquarters: you go into it, and what you buy is standing there.

## What was built
- **Five steps**, each another arch: Lock-up (¥120,000, one car), Double bay (¥600,000, two), Workshop (¥1.8M, three), Clubhouse (¥4.8M, four), Headquarters (¥11M, six, with a turntable). Any step can be looked at before it is paid for. Until the lock-up is rented a red board says it is to let.
- **Your own cars** stand in it with their paint, designs and parts: the one you drive first, then those you chose ("Bring it in"), then the dearest. "Drive this one" changes cars there and then.
- **Twenty things**, each with its place in the room. Most have a use (effects of js/perks.js), the cat and the clock have none. One you do not own is shown in its place as a light outline. The cat, the telephone and the scanner answer, the neon sign has four texts, the jukebox opens the radio.
- **Looks**: five walls, five floors, five kinds of light. Each step brings its own, older ones stay yours, later ones can be bought ahead. Going to one tries it on.
- **The trophy wall** fills by itself: a medal for each, the five bosses, cups, licences, cars known well (from level 5), areas taken.
- **The crew corner**: a bench, table, jackets and darts. Portraits appear with `crew.members(state)`.
- A train passes now and then: its windows light the big window, the floor trembles in the mirror, bulbs on old wires dip.
- One line on the road when the next step can be paid for, once for each step.

## Decisions
- No marker on the street: a free 30 m of kerb was not searched for. The way in is the pause menu, where the other six parts are.
- All cars in the room are the plainer models rivals drive, yours too. With the full model the picture took 193 draw calls, with the plain one 100.
- It is a place only in free roam. During an event, chase, battle, test drive, ride or lesson the screen says so and shows nothing.
- Steps ¥18.3M, things ¥16.6M together.

## Numbers
- `tools/home.mjs`: 8,000 random actions, no money lost or paid twice, save read back whole after each; the plan of all five steps without overlap.
- `tools/page/home.js PART=rules`: in from the pause menu, buying, arrow keys, another car driven, light and sky put back, 0 geometries of its own and no more textures after five visits. Draw calls of a whole frame 55 to 100, the police garage 77 to 101 in the same run.

## For STATE.md
**Your own garage (task 64).** Pause menu, Your rise, Your garage: a lock-up under the railway in five steps (¥120,000 to ¥11M), one to six of your cars on show, twenty things with small uses, fifteen looks, a trophy wall that fills from the save, a crew corner, a train overhead. Saved as `state.rise.home`, only once there is something in it. Not judged by anybody: real frame rate, the sound of the train, whether the prices feel right over a long game.

## For CLAUDE.md
Tool table:

| Tool | Use |
|---|---|
| `tools/home.mjs [N] [SEED]` (`SHOW=1`) | Your own garage: prices, random buying, looks and cars, old and broken saves, `reads` after each action, the plan of every step without overlap (Node, seconds, exits with 1) |
| `tools/page/home.js PART=shots\|rules ONLY=all` | The same in the game. shots: every step, thing, look and view by name (`ONLY=place3+thing-bar+look-wall2+crew`, also `TOUCH=1 W=390 H=844` and `W=844 H=390`; about 5 s each). rules: way in and out, buying, keys, everything put back, what stays on the card, draw calls against the police garage. Give both arguments |

Code map:

| File | What |
|---|---|
| js/home.js | Your own garage, pure (Node): `STEPS`, `THINGS` (price, step, effect, words), `LOOKS`, buying, which cars stand in it (`parked`, `bringIn`), the save (`clean`), `news` |
| js/home-ui.js, home.css | Its screen: six tabs over the place, laid out with the police garage's styles (`.dp-*`), and the line on the road |
| js/home/den.js | The place (`camp.den`, a `Workshop` of its own): `show({view, item, tier, looks})`, cars, camera, lamps, train, the cards' pictures (`photo`) |
| js/home/plan.js | Where everything stands for each step, pure (Node): arches, bays, `SIZE` and place of each thing |
| js/home/{shell,things,trophies,floor,paint,photo}.js | Vaults, walls and lamps; the twenty things; the wall of what you won; the floor's shader with its mirror; everything painted; a picture of one object for a card |

Things that bite:
- `camp.den` is made by `create` of js/home-ui.js: js/main.js asks for it in `showroom` and `leaveShow` and needs it there.
- The player's car is out of sight in there; what you see is a copy made with `detail: 'rival'`. A new thing about a car's looks must work through `setLook` and `career.worn(id)`, or the copy does not show it.
- Draw calls: what need not be mirrored by the floor is on layer 3, what paintwork need not mirror on layer 1. A new mesh goes into the one of the shell or of the things, not beside them.
- A new thing needs a row in `THINGS` (js/home.js), a size and a place (js/home/plan.js) and a builder (js/home/things.js). `tools/home.mjs` says when two stand in one another.
- `clean` of a part of the rise is called before the cars are read: `state.cars` is empty there.
- A test that pays must wait 380 ms before it presses `pay` (the guard against double taps).

Characters for the `jp` string: 友栄休作寝床感憩接杉柱棚槽漆煉球瓦鈑鋼陣未

## Not checked
- Real frame rate, sound of the train, how the prices feel over 15 to 25 hours.
- The crew corner with people in it, areas and mastery plates with real data: those parts were stubs when this was built.
- A gamepad.
- After the merge with the newest main: `tools/check.sh` (quick, keys, casual) and `tools/physics.mjs` against the older build were not run; the work was shipped before that.
