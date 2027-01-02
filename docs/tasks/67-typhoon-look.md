# Task 67: what the typhoon looks like

The typhoon (`js/typhoon.js`) is a new kind of night beside heavy rain, fog, 4 a.m. and blackouts (`js/nights.js`). Its rules, wind, map mark, sound and events are somebody else's. You make the picture, and it must be the best-looking weather in the game: the owner asks for "crazy good graphics". Mood: 1980s Tokyo, sodium lamps and neon torn about by wind and water. Premium HD pixel art in 3D.

## What you read, every frame, from `camp.storm`
`on`; `k` 0-1 strength here; `bare` = k times how open the road is, 0 in tunnels; `open`; `eye` 0-1 in the calm middle; `gust`, `hit`, `warn` 0-1 (warn comes a second before hit: show it, so that the driver sees a gust coming); `wx, wz` unit vector in the world where the wind blows to; `side` -1..1 to the left or right of the road.
Lightning: `U.uBolt` (x, y direction, w brightness) is driven by `Nights.thunder`. `camp.E.calm` true: no flashes and less motion.

## What to build
New file `js/typhoon-look.js`: `createStorm({scene, E, camp})` with `frame(dt, cam, level)`, called from `frame()` in js/main.js beside `camp.seasons.frame`. Everything is made once, on first use, through `aside()` (js/seasons.js), never per frame.
1. **Rain that flies**: the streaks of `rainField` (js/render.js) lean and move with the wind (a wind uniform, nothing when there is no typhoon), longer and thicker in gusts; sheets of spray that race over the wet road along (wx, wz), and white water off roofs, rails and lorries.
2. **Gusts you see coming**: on `warn` a front of spray and leaves crosses the road from the windward side.
3. **Things in the air**: leaves, newspapers, plastic bags, a convenience store umbrella turned inside out, now and then a paper lantern or a sign board rolling along the pavement. Instanced, lit by the lamps, never solid, never in front of the camera for long.
4. **Lightning with a shape**: now and then a real forked bolt behind the skyline, with its light on clouds, wet road and houses. None with `calm`.
5. **Sky**: low torn clouds racing with the wind; the eye: a round hole with stars and a moon, a towering wall of cloud all round lit from inside by lightning, a light mist over steaming roads, things settling to the ground.
6. **Sea**: on the bay bridge, the Wangan and the Shonan coast waves break over the wall and throw white spray onto the road (looks only).
7. **Power**: on a hit near you some signs flicker, a transformer on a pole goes off in blue-green once in a while, far off.

## Limits
- Without the typhoon the picture is pixel for pixel as before: every new uniform is nothing then. Mirror passes, the rear mirror and the probe leave particles out (see `uMirror` in the shaders there).
- Level of quality `level` 0-5 (js/quality.js) cuts counts, as `BY_LEVEL` in js/seasons.js. At most 6 more draw calls and 9,000 more triangles at level 0. No new lights, no canvas or mesh per frame, no allocation per frame.
- Visibility: at 200 km/h the road, bends and other cars must still be read 120 m ahead. Nothing under a roof or in a tunnel (`SHED`, `uTun`).
- You own js/typhoon-look.js and may edit js/render.js, js/kit.js (uniforms) and js/main.js (the call, and the uniforms of rain). Leave js/typhoon.js, nights.js, gps.js, music.js, campaign.js and career.js alone; if you need a value from the storm, say so in the report.

## Check
Stills by `tools/page.mjs` with a page script (see docs/ref/tools.md): `C.nights.choose('typhoon')`, then set `C.storm` values by hand (`k`, `eye`, `gust`, `hit`, `warn`, `side`, `wx`, `wz`, `bare`) before drawing. Call `C.E.shop('garage'); D.menu().close(); C.workshop.leave(); C.roam(); C.put(di, s, -2.1)` first, otherwise fades never end.
Look at: Roppongi, the bay bridge, the Wangan, the Shonan coast, downtown, from outside and from the seat, in the wall and in the eye. Look at every picture yourself and improve it until it is beautiful, in batches, not one by one.
`tools/page/typhoon.js`: PART=shots and PART=same (a clear night and a rainy night give the same pixels as with the typhoon's code left out). `node tools/pick.mjs quick` at the end. Report in docs/reports/67.md, under a page.
