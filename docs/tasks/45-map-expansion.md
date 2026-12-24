# Task 45: the big map

From one night district to a whole region: about 19 km of road today, about 75 km when this is done. The owner's words: "a huge map expansion", "the map being so level is hurting", "exits on the highways", and earlier the wish for more countryside and roads with three lanes.

This is a plan for several branches and pull requests, not one. **Part A comes first and alone.** After it, parts B to I can be built side by side, one agent each.

## The map today
| Place | `di` | Road | Height |
|---|---|---|---|
| Roppongi, Shinjuku, Tokyo Bay | 0, 1, 2 | a ring of 2220, 2520 and 2580 m, joined by tunnels | flat |
| Downtown | 3 | eight streets, 7.6 km, 16 crossings | flat |
| Tsukimi Pass | 4 | 3.3 km | climbs 144 m |
| Hoshimi Parking | 5 | 0.9 km, stands in downtown | five floors |
| Four slip roads | 1, 2 and 3 | 370 to 420 m each | 12 m |

On the plan all of it lies within x -1276 to 1901 and z -1340 to 1226 (js/net.js, metres).

## The new map
| Part | Place | Road | What it is for |
|---|---|---|---|
| B | **Downtown gets hills** | the streets there are | crests, dips, jumps you feel, nothing new to load |
| C | **Wangan line** 湾岸線, from Tokyo Bay to Yokohama | 14 km, three lanes each way | flat out. A class X car does 435 km/h: this is the only road long enough for it |
| D | **Daikoku pier** 大黒 | 5 km: a spiral interchange, a big car park under it, a container port | meets, open drifting, hide and seek with the police |
| E | **Shibuya and Harajuku** 渋谷 | 7 km | the great crossing, steep narrow streets, crowds behind rails, screens |
| F | **Asakusa and the river** 浅草 | 6 km | old town, lanterns, lanes 5 m wide, bridges in a row over the Sumida |
| G | **Tama valley and the lake** 多摩 | 15 km | countryside: rice fields, villages, level crossings, a lake road with tunnels |
| H | **Kurokami mountain** 黒髪山 (invented) | 9 km | a second, faster pass: toll road, hot spring town, snow at the top |
| I | **Shonan coast** 湘南 | 8 km | sea on one side, a small train on the other, an island over a bridge |

How they join: C runs on from Tokyo Bay and passes D on the way to its far end; I begins where C ends; G leaves Shinjuku to the west; H climbs from the end of G and comes down to I. So there is one very large loop, about 60 km, besides the ring: Bay, Wangan, coast, mountain, valley, Shinjuku. E lies between Shinjuku and Roppongi with a way out to both. F joins downtown at Kuramaebashi-dori and Yasukuni-dori.

## Part A: the ground everything stands on (first, alone)
Today every world is built once and kept, and many files count to five. That does not carry nine more places on a phone.

1. **A list of places.** One table: `di`, roads, neighbours, sky, how to build it, how heavy it is. `di` 0 to 5 keep their numbers; new ones go on from 6. Go through every `di === `, `DOWN`, `RING`, `% 3`, `< DOWN` and `town(di)` (js/net.js, campaign.js, main.js, city.js, police.js, pursuit.js, onramps.js, gps.js, battle.js, nights.js, heli.js, tools.js). Casual mode needs `% 3` for 0 to 2 to stay as it is.
2. **Building while driving.** Hoshimi Parking already does it: `towerSteps` in js/main.js, `garageSteps` in js/districts/garage.js, `packing` in js/pack.js build a piece a frame from 420 m away. Make that general. At 120 m/s, 420 m are 3.5 s, so the distance must follow speed and the size of the place.
3. **Taking places away again.** New, and the most important part for an iPhone. Keep the place you are in, its neighbours on the way, and drop the farthest above a limit. Free geometry, textures and lamps, and prove it: 60 changes round the big loop with memory level at the end.
4. **Changes of world out of sight,** rolling, without a fade: in a tunnel or a covered bend, as `Onramps.swap` and `garagedoor.js` do. Position, heading, speed and camera go over exactly (`tools/mouth.mjs`, `tools/ramps.mjs` show how to test it). Rivals, traffic, police and the helicopter go over too or are given up cleanly.
5. **Roads of any width.** `half(s, side)` and `lane` exist for the pass, the garage and the slip roads. Now also three lanes each way: traffic, overtaking rivals, recovery, start grids, road blocks, the racing line and the road shader. City roads keep their exact numbers.
6. **Hills anywhere.** `path.climb`, `path.y(s)`, `path.slope(s)` and `env.slope` work on the pass. Crossings, traffic, signals, police, markers, lamps, the road mirror (`mirrored` in js/main.js switches it off on slopes), jumps over crests and the GPS line need them too. This is also the ground for part B.
7. **A map that can hold it.** Minimap unchanged. The full map gets three steps (region, district, street), names only where they fit, pins gathered into a number when far out. `route` must stay under 2 ms on a phone with four times the roads: search over places first, then inside them.
8. **Going far.** "Drive there" on the full map already exists for known places. Let garages, meets and car parks you have been to once be such places.

Done when a plain test road of 6 km, a different width and a hill, is joined to the ring, built on the way, taken down again, and everything below holds. It stays in as the first piece of part C.

## Limits, for every part
| | Limit | Now |
|---|---|---|
| Draw calls, worst place, with traffic | 550 | 549 with four police cars and the helicopter |
| Triangles a frame | 1.1 M | 1.09 M was Roppongi before thinning, 0.88 M after |
| Longest frame while building or changing | 50 ms on the test machine | 24 to 56 ms at the garage |
| Start-up | no longer than today | all of today's campaign is built behind the logos |
| Memory after the big loop, three times round | no more than after the first time | not measured yet: measure first |
| Files | 400 KB more in all, drawn in code | no downloaded models or pictures |

Before part A ends, run the speed test (`?speed`) with the new road as a seventh scene on the owner's iPhone. If it falls under 55 there, stop and make it lighter before anything else is built.

## The places
**B, downtown hills.** The kerb line of Ochanomizu climbs to 14 m, Kuramaebashi-dori dips to the river, Yasukuni-dori rolls. Crossings stay level for 20 m each way. Two or three crests lift a car at 140 km/h and set it down straight. Buildings step with the ground (js/districts/blocks.js), shops and their doors stay reachable. Every downtown event is driven again: medal times move only if the road is slower or faster by more than 1 %. Agree with whoever holds parts E and F: they join these streets.

**C, Wangan line.** Long straights and bends that can be taken at 300 km/h, 20 m wide, a low wall in the middle on bridges only and **none in tunnels**. Three things to see each minute: the airport with planes coming in, the refinery all in lights, the double bridge with its towers, toll gates to thread, a tunnel under the water whose lamps run past like a drum. Speed traps, highway battles (`battle.js`) over 10 km, a top speed run. Exits to Daikoku and the coast with the boards of js/districts/ramps.js.

**D, Daikoku pier.** You come down a spiral with the whole car park turning below you. The largest car meet, 40 cars from a pool, different each night. Beside it the container port: an open area with lanes made by stacks, for free drifting and a gymkhana event. An open area is new: today everything is a road with an `s`. Build it as a net of wide short roads first, and only if that feels wrong as real open ground.

**E, Shibuya.** The great crossing with six ways in and people waiting behind rails, never on the road. Dogenzaka climbs, Spain-zaka falls in steps beside you, one street under the railway. Many big screens: they show steady pictures that change slowly, never flash. Street races and a night of the crowd (js/crowd.js).

**F, Asakusa.** The red gate and its lantern, a street of closed shops, tram-width lanes for the small cars: the Momo should win here. Red, blue and yellow bridges, a river road at water level, an invented tall tower. A paper-lantern night once a week. The bar's jobs reach it.

**G, Tama valley.** Dark, quiet, wide sky. Rice fields that mirror the stars, frogs, a village with one lamp per house, a level crossing where a late train can hold you up (see task 24 for the train), a dam, 5 km round the lake with short tunnels and leaves on the road. Long tofu runs. Barn finds belong here: three new places for finds.

**H, Kurokami mountain.** Two lanes, wider and faster than Tsukimi Pass, 420 m of climb. Toll gate, cedar woods, a town of steam and wooden inns half way, then grass, wind and snow on the last kilometre with less grip that the player can see before it matters. A rival crew of its own and a boss, a downhill duel, a time run each way. Roads must be more than 37 m apart from themselves, as on the pass.

**I, Shonan coast.** The end of the night: the sky a little lighter in the east. Surf, a road just above the beach, the small green train running alongside, an island with a lighthouse at the end of a bridge. Made for cruising with the radio on, three relaxed events and the best photo places.

## What to do in each place
- Six to ten events each, put at the **end** of `EVENTS`, opened by chapter or by driving there the first time. None is needed for the story. They pay no less than events of the same chapter and class now; class X events pay as js/proto.js says.
- One garage or dealer in C or D, G and I. Speed traps, a meet, crowd nights, tonight's list, rumours and hidden parts know the new places (`POOLS` in js/nightly.js, js/finds.js, js/stash.js).
- Police in B, C, D, E and F. In G, H and I a single patrol at most, no helicopter in the mountains.
- Arriving somewhere the first time: its name in large letters at the edge for two seconds, a line in the records, 1000 fans. On a phone never in the middle.

## What the owner has decided, and it holds here
- Casual mode never changes: not a pixel (`tools/check.sh casual BASE` at 0.0). New places are for the campaign only.
- On a phone nothing covers the middle of the road.
- No barriers inside tunnels. Signs, lamps and screens never flash at random.
- No teleports where a road could be: one drives there. No fades between places.
- Nothing stands on the road unless it is meant to: `tools/page/barriers.js` for every new road.
- Lines on the road and the map start at the nose of the car and show turning round: `tools/leadline.mjs`, `tools/line.mjs` with every new road.
- The menus have one look, Living city. No other styles.
- Saves from today load without loss, and new save fields are left out until there is something in them.
- Place names may be real, brands and people are invented.

## Order and who
| Step | Parts | Together? |
|---|---|---|
| 1 | A | alone, nobody else changes net.js, campaign.js or main.js meanwhile |
| 2 | B and C | two agents |
| 3 | D and E | two agents, D needs C |
| 4 | F and G | two agents, F needs B |
| 5 | H and I | two agents, need G and C |
| 6 | the big loop as one race of 60 km, balance, a last speed test | one |

Every part is its own branch and its own pull request, playable and finished when it is merged. Never merge half a place. The rewind of task 30 keeps a list of everything that moves (`world` in js/rewind.js, once it is in `main`): new things that move go into it.

## Done when, for each part
1. `tools/net.mjs`, `tools/line.mjs`, `tools/leadline.mjs`, `tools/check.sh quick`, `keys` and `casual BASE` pass, `tools/touch.mjs` in both phone sizes, and a test of its own in CLAUDE.md's table.
2. An automatic driver covers every new road 20 times each way in traffic, up to the top speed of the fastest car: never outside, no bad number, no camera inside a wall or hill in all ten views.
3. Every way in and out, both directions, at 10 to 120 m/s and 60, 30 and 15 steps a second: no jump in place, heading or camera.
4. Medal times that a careful driver reaches with a car of that class.
5. Ten pictures on a desktop and three on a phone, looked at and improved until each place could be a poster.
6. What was measured and what nobody has checked is written in STATE.md. Feel, sound and frame rate on a phone cannot be judged by the tests: say so.
