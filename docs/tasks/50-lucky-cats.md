# Task 50: Lucky cats

Read [19-start-here](19-start-here.md) and [agents](agents.md) first: their rules apply.

招き猫. Thirty small beckoning cats stand about the city, on a ledge, by a vending machine, under a stair, at the foot of a lamp. Find one, drive up to it, and it is yours. Something to look for on every drive.

- **Thirty places**: six on each ring district, eight downtown, four on the pass. Each with a short name ("Behind the tofu shop"). Data in a file Node can load (say js/cats.js), like the places of js/stash.js.
- **The cat**: about 60 cm, white, red collar, gold bell, one paw up, built in code once and drawn from a pool (one mesh for all that are near, at most 3 draw calls). A soft warm glow at its feet so it reads at night from 60 m, no blinking. It must look good close up from the chase camera: this is pixel art in 3D, strong shape, a few clean colours. js/stash-world.js shows how a prop with a lantern is placed at the kerb and picked up.
- **Finding**: within 2.5 m of it at under 40 km/h, in free roam (`camp.idle`). Check first where a car can get to: the kerb, the pavement, how `touch` in js/drive.js keeps a car in. A cat nobody can reach is a fault. The cat hops once, the bell rings (an existing effect in js/music.js, turned down; add no new sound unless one line does it), and one line shows at the right under the speed: "Lucky cat 7 of 30".
- **Help**: within 80 m of one not yet found, the minimap shows a small paw at its edge in the right direction, nothing more. The full map shows the found ones as pins.
- **Pay**: each cat a little money, more for each next one; at 10, 20 and 30 a bonus. At 30 the gold cat: it sits on the shelf in Night Owl Tuning (js/workshop/room.js) from then on. Nothing else depends on cats.
- **Rewind**: a cat picked up stays picked up (as speed trap money does). Say so in the report.
- Save: `state.cats` (a string or list of found ids), only once there is one; checked on load, unknown ids dropped; readable by `reads` (tools/reads.mjs).
- Places must be 30 m clear of every marker, shop, find, stash and taxi place on their road (`tools/taxi.mjs`, `tools/finds.mjs`, `tools/stash.mjs`, `tools/legend.mjs` check theirs and must still pass), and out of the way of slip roads, crossings, the garage door and the tunnels' first 300 m.
- Not in casual mode. Snow lies on things that face up (js/seasons.js): look at a cat in winter.

Done when: `node tools/cats.mjs` (places against the road network and everything else that stands there, pay adds up over random orders, saves old and broken, exits with 1) and `tools/page/cats.js PART=reach|flow|shots` (every cat driven to and picked up by an automatic driver from 100 m away, the paw on the minimap, a reload keeps them, a still of every cat) pass; at most 3 more draw calls in any district; `tools/touch.mjs` at both phone sizes.
