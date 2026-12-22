# Task 2: road network

Read CLAUDE.md first. Turn "three stretches in a ring" into a network, without changing the ring or casual mode. Deliver it with plain placeholder visuals; tasks 3, 4 and 5 build on it.
You own js/net.js (new), js/campaign.js, js/main.js, js/cams.js and a plain first js/districts/downtown.js. Everything below is a design, not code that exists.

## The new area: downtown (di 3)
A real street grid in one continuous world, kind `street`, in the middle of the loop. Four avenues run north-south at x = −370, −130, 120, 350 and four streets run east-west at z = −350, −120, 130, 370 (north is −z). 16 junctions, 9 blocks, about 6 km of road.
Four quarters: north-west Jimbocho (bookshops, jazz cafes), north-east Akihabara (electric signs), south-west Shimbashi (railway arches, grills), south-east Ginza (department stores, clock tower).
Every road is a straight `Path` (use its `start` argument). Outer roads end in L corners and T junctions with each other. Two roads are gated, that is, both ends run into the standard tunnel: one avenue A heading north (x = −130 or 120), one street B heading east (z = −120 or 130). Their paths are `[[TUN+30, 1/200], [about 940, 0], [TUN+30, 1/200]]` with the start heading chosen so the straight part lines up, so they swap unseen like the ring does.

## Forks
An end tunnel can only lead into a start tunnel (same curve). With ends listed first:

| Joint | Ends arriving | Starts leaving |
|---|---|---|
| West | Roppongi | Shinjuku, B |
| North | Shinjuku, A | Bay |
| South | Bay, B | Roppongi, A |

Driving forward out of an end you choose among the starts; driving backward out of a start you choose among the ends. At most two choices, made by lane at the swap point: the driver's kerb lane (lat about −5.4 forward, +5.4 backward) takes the branch, any other lane stays on the ring.
Make it visible: a lit divider about .5 m wide and 40 m long at lat ±3.75 centred on `SWAP`, the same in every tunnel so the swap stays unseen, with overhead signs before it naming both destinations. Collide with it. In events on the ring the route is fixed: no dividers, no forks, exactly as today. Casual mode never sees any of this.

## Turning at junctions
The car keeps living in road space (`s`, `lat`, `psi`). Inside a junction box (within 7.6 m of the crossing on both roads) the side wall is open. When the car leaves its road sideways, or passes the end of its road, hand it to the crossing road: project position to the new `s` and `lat`, and change `psi` by the difference in road heading. Speed, slip and spin are untouched because they are in the car's own frame. The drivable shape is then a cross, and each road's own wall clamp handles the corners.
On a hand-over also shift `rig.lagYaw` by the same angle and reset `rig.lagLat`, or the camera swings. `road()` in cams.js clamps to the current road, so open that clamp near junctions.

## What else must change
- `D.path` becomes the current road inside downtown; `S.di` stays 3 and `S.road` names the road. Do not add downtown to `DEFS`-driven ring maths: `% 3`, `this.paths`, `off`, `loop`, the route buttons and casual `go` keep meaning the ring.
- `pickLights` searches by `s` along one road: downtown needs a search by position (a coarse cell grid).
- Traffic cars need a road of their own. Cars on crossing streets must be solid too: turn them into the player's frame, with length and width swapped. A simple signal phase per junction (avenues, then streets) makes traffic stop and keeps cross traffic apart. Dropping cars out of sight at a hand-over is fine, visible popping is not.
- `put(di, s, lat, v)` needs an optional road. Saved casual position after leaving the campaign must stay in 0 to 2.
- Markers, traps, shops and `spots` may lie in downtown: give each `road` as well as `di` and `s`.
- Frustum culling only: chunk per block, and hide blocks far beyond the fog. Aim for under 1.2 M triangles and 300 draw calls (`tools/page/cost.js`).

## js/net.js, pure data and maths, no DOM or three.js scene
- `ROADS` {id, di, name, jp, path, from, to}, `JUNCTIONS` {id, name, roads: [{road, s}]}, `JOINTS` (the table above)
- Plan: one flat map of the whole city in metres. `plan(road, s, lat = 0)` gives {x, y, a}. Downtown sits at the origin at true scale. The open-air part of each ring road keeps its true shape, moved and turned to stand around it: Roppongi south-west, Shinjuku north-west, Bay from the east round to the south-east. Tunnels are smooth curves joining the pieces, since nobody can see out of them. No two open-air roads may cross. For reference the open-air chords are about 1500, 1740 and 1590 m.
- `nearest(x, y)` gives {road, s, d}; `route(from, to)` gives the shortest way as a list of {road, a, b} plus turns {at, kind: left | right | straight | branch, name}, respecting the joint table, either direction of travel, cheaper to continue than to turn round.

## Done when
- `tools/check.sh all /tmp/base` passes and casual mode is still pixel-identical; the 24 events play as before.
- A scripted car goes through all 16 junctions in every legal direction and all forks both ways: no NaN, never out of bounds, world position and heading continuous to 1 cm and .1 degree across every hand-over.
- `route` connects every road with every other in both directions; print a table.
- Screenshots of a turn from the chase camera, before, during and after, and one of a tunnel fork.
