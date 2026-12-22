# Task 13: the mountain pass (taken, being built on branch add-pass)

Out of the city: a narrow road through cedars, hairpins, mist in the hollows, and all of Tokyo glowing below. A place for drifting, tofu runs and quiet night drives. Campaign only.

## The road
- About 3 to 4 km, a new world, `di` 4, built like downtown only when the campaign needs it and never at casual boot. Casual mode's three districts in a ring stay exactly as they are.
- Two lanes, one each way, clearly narrower than the city (about 4.5 to 5 m each side). The game takes one road width for granted in many places (`HALF`, `WALL`, `LANE`, the road shader, traffic, recovery, cameras, js/cams.js): give a road its own width and go through every one of them. City roads must keep their exact numbers.
- Bends with rhythm: fast sweepers, S bends, at least five hairpins that suit a handbrake turn, one straight, one short tunnel or snow shelter. Tight enough for the slides, wide enough for a rival to pass somewhere. Check that the path never crosses itself or comes too close to itself, since the road is flat in the engine.
- The road really climbs. `path.climb()` in js/passroad.js gives it a height and a gradient (4 to 9 %, about 3 % in the hairpins, level at the tunnel and at the car park, one dip near the top; 144 m in all), and gravity along the road is in the physics (`env.slope` in js/drive.js, absent on every other road). Every other road stays at y = 0. Anything put beside or on this road takes its height from `path.at/pos/frame` or `ground(x, z)`. Let the land show it too: slopes rising on one side and falling away on the other, tree tops below the rail, the city far down.
- Reached from the ring: the `north` joint has a free branch when driving forward, so `starts: ['bay', 'pass']` would do. At the top a car park to turn round in, wide enough for donuts. Any better joining is fine if every road still reaches every other (`tools/net.mjs`), the signs name it and the ring in events never forks.
- On the plan, minimap, full map and guidance like any other road.

## What it looks like
Cedars and bamboo in layers, mossy concrete walls, guard rails with reflectors that light up in the headlights, convex mirrors at blind bends, few sodium lamps with moths of light and long dark between them, a shrine gate with lanterns, a closed tea house, one row of vending machines, a tunnel mouth with old lettering, mist lying in the hollows, stars, and the city as a carpet of light seen from the lookout at the top. The dark must still have shape and colour, never flat black. Signs hold steady and never flash.

## What to do there
Append to the events, changing none that exist: a time run up, a drift run through the hairpins, a tofu run down, a wet or misty one later on, and one duel downhill with the streets closed (`closed: true`) if rivals can be made to drive this road. Rivals drive by loop metres today, so give them a line on this road in a clean way or leave the duel out and say so. One speed trap. Light traffic: a kei truck, a night bus, a taxi far from home.

## Done when
- `tools/check.sh quick`, `keys`, `casual /tmp/base` pass, and tools/page/events.js shows the old events unchanged.
- An automatic driver goes up and down 20 times, in traffic: no bad value, never outside, no camera inside a slope or tree in all ten cameras; joints both ways from every lane; recovery everywhere.
- Medal times are reachable without being given away, for the cars of that chapter.
- At most 350 draw calls and 1.1 M triangles at the worst spot.
- Screenshots of ten places on desktop and three on a phone, polished until they are beautiful.
