# Mayonaka drive: rules and code map

Browser game: three.js r180 (vendored), plain ES modules, WebGL2, no build step, no dependencies, no assets. All geometry, textures, music and sound are made by code.
Start with STATE.md (what is true now) and HANDOFF.md (what to do next). Update STATE.md whenever you finish something.

## Rules
- **Keep what exists.** Existing campaign events, cars, prices and default handling stay as they are. New work adds.
- **Casual mode is legacy and no longer looked after** (the owner, 1 January 2027: "stop caring about casual mode we'll just keep that legacy"). It stays in the game as it is: do not remove it. No work on it, no checks or comparisons of it, and a change for the campaign may change it too. Older notes that say it must not change no longer hold.
- Mood: Kingo Hamada's "Midnight Cruisin'", 1980s city pop, jazz bars, sodium lamps, neon on wet asphalt. Premium HD pixel art in full 3D: strong silhouettes, layered light, no flat empty walls.
- Invent every brand, car, person and song. Real Tokyo place names are fine. Correct, natural Japanese only.
- UI copy: plain, short, sentence case, English with small Japanese accents, no em dashes. Never name an AI model or tool in game files.
- No network calls (but two, asked for by the owner, on the website only: js/sync.js, off until they set it up, and js/update.js, which asks the site itself whether a newer build is online; js/request.js only opens a GitHub page for the player), bundling or minifying. The page runs in a sandbox: refer to its own files by relative path.
- New Japanese characters must be added to the `jp` string in `boot()` in js/main.js, or signs may draw before the font has them.
- Format after editing: `npx prettier@3 --write "js/**/*.js" "*.css"`. Statement per line keeps reads, edits and merges cheap.

## Run and test
```bash
python3 -m http.server 8123
```
Before a push (half a minute), then after it:
```bash
node tools/pick.mjs quick
```
```bash
node tools/pick.mjs SINCE=<commit before the push>
```
It runs only the tests that fit the changed files and says whether a failure is new. Do not run more than that for a small change.
`tools/check.sh all /tmp/base` runs everything and compares with an older build (see the comment in the script for making `/tmp/base`). Needs Node 22, Python with Pillow, and Playwright with Chromium.
In Claude's cloud container Playwright is already installed: do not install it again.

A headless browser renders at about 1 fps, so fades and countdowns take many real seconds: wait for state, never for time, or step the campaign by hand with `camp().update(1/60)`. `?dev` in the URL turns the loop off. It cannot judge real frame rate, sound or handling feel: say so instead of guessing.

Under `?dev` the loop is off, so fades never finish: a page test calls `C.E.shop(...)` once first, and later fades happen at once.

## Where the rest is
Too long to load every time, so it lies in docs/ref. **Grep it for your file or feature before you edit**, and read only what matches.

| File | What |
|---|---|
| docs/ref/tools.md | Every test tool with its arguments. Run the ones for what you changed |
| docs/ref/codemap.md | Every file and what it owns |
| docs/ref/bites/*.md | Things that bite, by topic: rewind, police, driving-line-and-gps, night-cups, big-map, cars, damage, sound-and-radio, menus, save, looks, events, rise, everything-else |

```bash
grep -rhn "cups.js\|camp.cup" docs/ref | cut -c1-600
```
Add new tools, files and traps there, not here.

Core files: js/main.js (boot, frame loop, input), js/campaign.js (`Campaign`: free roam, events), js/career.js (data and money), js/menu.js (screens, HUD), js/drive.js (physics), js/net.js (roads and routes), js/places.js (big map), js/kit.js and js/render.js (materials, picture).

## The traps that catch everybody
- Something new that changes the drive, or a counter that pays, goes into `world` in js/rewind.js. Something called from `camp.traffic` or `camp.race` that draws chance only for show is set aside with `aside()` (js/seasons.js).
- New events go at the end of `EVENTS` but before the cars' own (`only`), which stay last. Roads and places go at the end of their lists: stored ghosts know a road by its number.
- `D.path`, `S.di` and `% 3` assume the three districts of the ring. Ask `farOf(di)` for width and walls out on the big map.
- Money earned by driving goes through `rules.pay`. New save fields are cleaned on load and exist only once there is something in them.
- A new piece of the HUD needs a line in `ORDER` (js/aside.js). A new key goes into `ACTIONS` (js/keys.js). Menu colours: `var(--ui-row, #2b2340)`.
- A new file in js/ needs `node tools/preload.mjs write`.
- Never make a canvas, mesh or light per frame. Build cars only behind a fade.

## World
Metres, y up, road at y=0, driving on the left. `s` = metres along the current road, `lat` = metres right of its centre, `psi` = car heading against the road. Lanes: ours −5.4, −2.1; oncoming +2.1, +5.4. Half width 7.6, pavement to 12.2, buildings from 12.4.
Only one district is shown at a time. `di` 0 Roppongi (street, 2220 m), 1 Shinjuku (expressway, 2520 m), 2 Tokyo Bay (bridge, 2580 m). Every road begins and ends with the same 300 m tunnel curving right at 1/200, and the district is swapped 150 m in (`SWAP`), unseen. So an end tunnel can only lead into a start tunnel. The loop is 6420 m.
`di` 3 is downtown: eight straight roads and 16 junctions in the middle of the loop, all in js/net.js. In free roam the kerb lane of a tunnel fork leads into it. Crossing a junction hands the car from one road's `s, lat` to the other's (`handOver`).

The mountain pass (`di` 4, road `pass`, js/passroad.js) is the one road with hills: `path.climb` gives it height, `path.y(s)` and `path.slope(s)` read it, `path.pos` includes it. It is about 5 m wide each side (`half(s, side)`), has one lane each way, one tunnel at the bottom (`dead`) and a car park at the top. It is built on first use, never in casual mode. Police, highway battles and story cars do not go there (`carry`, `Police.due`, `Runner.through`); `WALL`, lanes at 5.4 and `LIMITS` in js/police.js only fit `di` 0 to 3. Events there may have `dir: -1` for downhill, and `to` together with `limit`.

The garage (`di` 5, road `garage`, js/garageroad.js) is Hoshimi Parking: a ramp, a spiral of five turns (radius 24 m, 151 m a turn) and an open roof, 920 m. Floors lie over floors, so x and z alone do not say where you are: use `s`, or `nearest(x, z, near)`. It has no traffic, police or weather. You enter by a door on Showa-dori (s 390) through a fade, not by a crossing: `route` knows the door only for ways that begin or end inside.

## Saving usage
The big files cost a lot to read. Grep for a symbol, then read that range. Give a sub-agent one task file from docs/tasks, the files it owns, and its own git worktree. Batch screenshots, stop when it is good.
