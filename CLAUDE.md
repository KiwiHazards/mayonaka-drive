# Mayonaka drive: rules and code map

Browser game: three.js r180 (vendored), plain ES modules, WebGL2, no build step, no dependencies, no assets. All geometry, textures, music and sound are made by code.
Start with STATE.md (what is true now) and HANDOFF.md (what to do next). Update STATE.md whenever you finish something.

## Rules
- **Keep what exists.** Casual mode must not change at all. Existing campaign events, cars, prices and default handling stay as they are. New work adds.
- Mood: Kingo Hamada's "Midnight Cruisin'", 1980s city pop, jazz bars, sodium lamps, neon on wet asphalt. Premium HD pixel art in full 3D: strong silhouettes, layered light, no flat empty walls.
- Invent every brand, car, person and song. Real Tokyo place names are fine. Correct, natural Japanese only.
- UI copy: plain, short, sentence case, English with small Japanese accents, no em dashes. Never name an AI model or tool in game files.
- No network calls, bundling or minifying. The page runs in a sandbox: refer to its own files by relative path.
- New Japanese characters must be added to the `jp` string in `boot()` in js/main.js, or signs may draw before the font has them.
- Format after editing: `npx prettier@3 --write "js/**/*.js" "*.css"`. Statement per line keeps reads, edits and merges cheap.

## Run and test
```bash
python3 -m http.server 8123
```
```bash
tools/check.sh quick
```
`tools/check.sh all /tmp/base` runs everything and compares with an older build (see the comment in the script for making `/tmp/base`). Needs Node 22, Python with Pillow, and Playwright with Chromium.
In Claude's cloud container Playwright is already installed: do not install it again.

| Tool | Use |
|---|---|
| `tools/shot.mjs OUT '[{"d":0,"s":690,"cam":"chase"}]' 1280 720` | Stills of any place, camera, car, weather. Options are listed above `shot()` in main.js |
| `tools/page.mjs OUT page/x.js [NAME=VALUE]` | Run a script inside the game: `D` hooks, `C` campaign, `S` state, `step(sec, keys, fn)`, `snap(name)`. `pilot.js` is an automatic driver |
| `tools/page/{soak,drift,balance,cameras,cost}.js` | Long drives, drift score, event times, all ten cameras, draw calls |
| `tools/physics.mjs [OLD_DIR]` | Car figures; proves two builds have identical physics |
| `tools/screens.mjs`, `tools/keys.mjs`, `tools/save.mjs` | Menus as screenshots (desktop and phone), keyboard flow, saves against a stub |
| `tools/setup.mjs`, `tools/grid.mjs`, `tools/net.mjs` | Setup sliders and mechanic, downtown layout, road network: Node only |
| `tools/downtown.mjs`, `tools/hide.mjs` | Downtown stills without the game; proof that hidden cells were not visible |
| `tools/sheet.py`, `tools/diff.py` | Contact sheet, image difference |

A headless browser renders at about 1 fps, so fades and countdowns take many real seconds: wait for state, never for time, or step the campaign by hand with `camp().update(1/60)`. `?dev` in the URL turns the loop off. It cannot judge real frame rate, sound or handling feel: say so instead of guessing.

## World
Metres, y up, road at y=0, driving on the left. `s` = metres along the current road, `lat` = metres right of its centre, `psi` = car heading against the road. Lanes: ours −5.4, −2.1; oncoming +2.1, +5.4. Half width 7.6, pavement to 12.2, buildings from 12.4.
Only one district is shown at a time. `di` 0 Roppongi (street, 2220 m), 1 Shinjuku (expressway, 2520 m), 2 Tokyo Bay (bridge, 2580 m). Every road begins and ends with the same 300 m tunnel curving right at 1/200, and the district is swapped 150 m in (`SWAP`), unseen. So an end tunnel can only lead into a start tunnel. The loop is 6420 m.

## Code map
| File | What |
|---|---|
| js/main.js | Boot, casual driving and traffic, HUD deck, input, showroom, the frame loop, `window.__drive` test hooks. `buildDistrict`, `enter`, `pickLights` (12 nearest lamps), `drive` (casual only), `makeCampaign`, `showroom`, `bind` (keys) |
| js/campaign.js | `Campaign`: free roam, both-way traffic, rivals, events, skill chains, markers, `swap`, `hud()`. `G/local/where` convert between loop metres and a district's `s` |
| js/drive.js | `Body`: tyre, engine and wall physics in road space; `profile`, `accel`, `lapTime` for rivals and par times |
| js/career.js | Pure data and money: cars, parts, `specOf`, events, rivals, traps, shops, `Career` (state, prices, medals) |
| js/menu.js, campaign.css | Campaign screens and HUD, keyboard focus. `SCREENS`, `mapScreen`, `drawMap`, `hud` |
| js/setup.js, js/drift.js, js/tuner.js, tuner.css | Car setup (data and limits), what the mechanic reads from your driving and the slide gauge's data, the setup screen |
| js/net.js, js/districts/grid.js | Road network and routes; downtown's plots and drawing helpers made from it |
| js/districts/{streets,junction,viaduct,forks,blocks}.js, quarters/ | Downtown, not in the game yet |
| gps.css | **Placeholder** for the map |
| js/saves.js | localStorage plus a private per-user cloud copy (`window.claude.use('db')`); never writes before it has read |
| js/fleet.js, js/cars.js | Seven campaign cars, rival builds, looks; the casual coupe and traffic models |
| js/fx.js | Tail-light trails, smoke, sparks, underglow, event beacons |
| js/render.js | Pipeline: HDR, bloom, road mirror, speed smear, flares, pixel / sharp / tape looks |
| js/kit.js | `Path`, `Mesher`, `Chunks`, `Atlas` (signs), night and glow materials, lamp shader code |
| js/road.js | Road surface shader, tunnels, lamp posts |
| js/cams.js | Ten cameras, in road space |
| js/districts/*.js | The three districts (big files: grep, read by range) |
| js/music.js | Six tunes, engine, tyres, effects |

## Things that bite
- `D.path`, `S.di` and `% 3` assume three districts in a ring. Casual mode needs that to stay true for 0 to 2.
- The centre barrier (`mid` groups) is hidden in campaign mode for every district, including those built later (`arrive()`).
- Menu fades block input and take time: `S.fade`, `hop`. Resume from a shop must go through `fade()`.
- Space and Enter must not trigger focused deck buttons while driving (driving keys blur them).
- `par` times come from `career.parFn` (a simulated reference car plus a traffic allowance), not from fixed numbers.
- A placeholder cars file (cars-stub.js) and districts/stub.js document the interfaces; 2d-prototype/ is the first version, kept for reference.

## Saving usage
The big files cost a lot to read. Grep for a symbol, then read that range. Give a sub-agent one task file from docs/tasks, the files it owns, and its own git worktree. Batch screenshots, stop when it is good.
