# Mayonaka drive: rules and code map

Browser game: three.js r180 (vendored), plain ES modules, WebGL2, no build step, no dependencies, no assets. All geometry, textures, music and sound are made by code.
Start with STATE.md (what is true now) and HANDOFF.md (what to do next). Update STATE.md whenever you finish something.

## Rules
- **Keep what exists.** Casual mode must not change at all. Existing campaign events, cars, prices and default handling stay as they are. New work adds.
- Mood: Kingo Hamada's "Midnight Cruisin'", 1980s city pop, jazz bars, sodium lamps, neon on wet asphalt. Premium HD pixel art in full 3D: strong silhouettes, layered light, no flat empty walls.
- Invent every brand, car, person and song. Real Tokyo place names are fine. Correct, natural Japanese only.
- UI copy: plain, short, sentence case, English with small Japanese accents, no em dashes. Never name an AI model or tool in game files.
- No network calls (but two, asked for by the owner, on the website only: js/sync.js, off until they set it up, and js/update.js, which asks the site itself whether a newer build is online), bundling or minifying. The page runs in a sandbox: refer to its own files by relative path.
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
| `tools/crash.mjs [OLD_DIR]`, `tools/page/{hull,reverse}.js` | Reversing, three-point turn, walls and car against car for all seven cars, with limits (exits with 1); the models measured against their hitboxes; reversing in the game from keys and gamepad |
| `tools/slides.mjs [OLD_DIR]`, `tools/page/slides.js` | Drifting for all seven cars from keys and stick: start, hold, swing over, exit, 90, 180, donut, turn from reverse, no spins without the handbrake, dry and wet, three step sizes (exits with 1); 90s at every downtown junction and 180s in the game, with chase camera stills |
| `tools/page/pass.js`, `tools/hills.mjs` | Mountain pass: driving it in traffic, joints, cameras, recovery, wheels on the ground, draw calls; hills in the physics (Node only) |
| `tools/page/hills.js` | What was built for flat roads, on the pass and with the police about: gold ghosts on the slope, nights, the ending and speed test from the lookout, a barn find that waits for the police, no broken shapes downtown |
| `tools/page/passruns.js`, `tools/page/passpolice.js`, `tools/passdriver.js` | Its events against their medals; nobody follows you up there; its automatic driver. `DRAINS=1`: it takes the hairpins on their drains |
| `tools/glyphs.py` | Japanese characters in use that the `jp` string in main.js lacks (prints nothing when all are there) |
| `tools/page/flicker.js` | Flashing lights, measured: pixels that jump with time, with the car creeping, and with a far near plane (surfaces fighting for depth); heat maps. `PLACES=[...] FRAMES=30` |
| `tools/page/legible.js ONLY_ARG=signs` or `glow` | Downtown lettering at 40, 80 and 150 m against what was painted; how much of Ginza and Akihabara burns out, clear, rain and fog. Compare two builds |
| `tools/screens.mjs`, `tools/keys.mjs`, `tools/save.mjs` | Menus as screenshots (desktop and phone), keyboard flow, saves against a stub |
| `tools/setup.mjs`, `tools/grid.mjs`, `tools/net.mjs` | Setup sliders and mechanic, downtown layout, road network: Node only |
| `tools/ramps.mjs`, `page/ramps.js`, `page/rampchase.js`, `page/ramptraffic.js`, `page/barriers.js WHERE=ramps` | Slip roads: maths and routes (Node), driven both ways and at random, police over them, traffic on them, nothing standing in the way |
| `tools/page/rampview.js ID=chuo-exit\|hakusan-entry\|kuramae-exit\|showa-entry\|wangan-out STEP=30 [FROM=190 TO=250] [SEASON=winter]`, `tools/page/barriers.js WHERE=ramps [DIS=1\|2\|3\|7] [OLD=1]` | A slip road as the driver sees it, a still every few metres; anything standing in one, bends and Wangan end included (`DIS`: one world, to run them side by side; `OLD=1` leaves in what the bends are emptied of) |
| `tools/page/rampcars.js PART=through\|models MINUTES=10 SEED=1 SHOT=0` | Slip roads' cars against everybody else: no car in another (a lorry, a bus) where an exit leaves, an entry joins and an exit meets its street, every car drawn once, fixed chance numbers; every traffic model every 10 m of every slip road against road, walls and roof |
| `tools/city.mjs` | Downtown traffic alone, in Node |
| `tools/gps.mjs`, `tools/page/gps.js` | Map, guidance and minimap at three screen sizes; the dot on every road |
| `tools/racemap.mjs` | The maps in events: opponents' marks against the road network, the race route and finish, your destination afterwards |
| `tools/page/{turns,forks,routes,events,downtown,passes}.js` | Every junction and turn; every fork; driving routes through the whole city; the 24 loop events with fixed random numbers, to compare with an older build; downtown's draw calls |
| `tools/page/tofu.js` | Every tofu run driven with on/off keys by five kinds of driver: times, spill and where it came from, medals; `IDS=moves` what single moves and hits spill |
| `tools/page/{runs,errands}.js`, `tools/router.js` | City runs driven through traffic against their medal times; their edge cases (quit, retry, recover, saves); the automatic driver that follows a route |
| `tools/downtown.mjs`, `tools/hide.mjs` | Downtown stills without the game; proof that hidden cells were not visible |
| `tools/lessons.mjs OUT W H 0 look` or `drive` | Title, panel, How to play and start-up again; or every lesson done by driving. 1 in place of 0 for a phone |
| `tools/page/shutdown.js` | Street shutdowns: courses driven against their times, every fence rammed, no traffic, all open again afterwards |
| `tools/ghost.mjs`, `tools/page/{ghost,ghost-events,ghost-edges,gold}.js` | Ghosts: curve error and storage in Node; every timed event recorded and replayed; `events.js` with ghosts replaying; gap, quit, bad data |
| `tools/page/{nights,nightpay}.js` | Changing nights: clear exactly clear again, changes only in tunnels, thunder, the 4 a.m. bonus; ten minutes of pay on each night. `shot({night})` and `camp().nights.choose` force one; `NIGHT=fog` on `events.js` |
| `tools/page/together.js` | Ghosts, nights and barn finds at once: a find opened on every kind of night, a time trial from it, leaving |
| `tools/page/police.js` | Police. `WHAT=notice` what a patrol minds, `state` caught, escaped, refused, saved, `chase PLACE=ring\|city LEVEL=1..4 WHO=average RUNS=10` share of escapes, `soak MINUTES=10` cars in walls, stuck or NaN |
| `tools/page/beat.js PLACE=ring\|city MINUTES=15` | How often free roam turns into a chase, with an automatic driver, and which patrols came. Runs on an older build too: compare over an hour or so, single runs differ a lot |
| `tools/force.mjs`, `tools/page/force.js PART=tools\|cars\|menu\|kerb` | Police garage: rules, prices, saves (Node, exits with 1); in the game: engine lock and tracker both ways, all four police cars stock and upgraded, card and garage by their buttons (W, H, TOUCH), speed checks on five roads with traffic going round them |
| `tools/page/depot.js PART=shots\|rules ONLY=all STEP=0` | The police garage in 3D. shots: every car, tool and upgrade with the real screen, by name (`ONLY=car-special+tool-lock`, `STEP=3` for an upgrade's third step; also `TOUCH=1 W=390 H=844` and `W=844 H=390`). rules: taking a car, the boot, paying, arrow keys, light and sky put back, draw calls, four visits with nothing left on the card. Give all three arguments |
| `tools/page/squad.js KINDS=[2,3] LIT=1 LEVEL=0` | Stills of the police cars from three sides |
| `tools/patrol.mjs`, `tools/page/patrol.js PART=drive ID=patrol1 WHO= RUNS= KIT=`, `tools` or `rules` | Hot pursuit pack: its events, the tools you buy, saves (Node, exits with 1); in the game: how often the automatic driver stops them all and who gets stuck; every tool by each side, cooldowns, where none may work; the police car given and taken back, quitting |
| `tools/page/blackout.js PART=rules\|events\|hide\|shots LAMPS=off LEVEL=2`, `police.js WHAT=chase DARK=lit\|unlit` | Blackouts: one fade, no flicker, tunnels stay lit, nothing left behind; round a corner and wait with lamps off or on, how often the police find you; pictures of every place |
| `tools/page/pursuitcost.js` | Draw calls of a whole frame with four police cars and the helicopter, lit and in a blackout |
| `tools/page/cityrace.js`, `tools/citypilot.js` | Every street race driven against its rivals; `PART=rules` for how they start and end; the automatic driver that follows a course |
| `tools/page/duel.js` | Every duel: a win or loss only at the finish, crashes and gaps never end it |
| `tools/page/battle.js`, `tools/racer.js` | Highway battles: every way one can end; who wins and how long it takes, by chapter and driver level; free roam with rivals about. The automatic driver that threads through traffic |
| `tools/page/meet.js`, `tools/meet.mjs OUT W H keys\|touch\|pad\|visits` | The car meet in the game: who comes, what they say, offers, "Show yours" and its save, draw cost. A walk-through by real keys, touch or a made-up gamepad with stills; 40 visits counted for leftovers (exits with 1) |
| `tools/page/jobs.js IDS=all HOW=win TRIES=1 TOP=26 CARS=own` | The jobs from the bar with an automatic driver. HOW=win, fail (every way to lose), quit (left at any moment), story (both sides, saves, bad saves) |
| `tools/line.mjs [IDS=] [CARS=] [MODS=slicks]` or `grip`, `tools/page/line.js WHAT=stills\|drive` | The GPS lines: every event and random routes, with a driver who obeys only the colours; the cornering table (Node, both exit with 1). In the game: stills; when it shows, no gaps through tunnels, forks and crossings |
| `tools/leadline.mjs [N=] [SEED=] [SHOW=1]` | How the lines begin at the car: random poses on every road, a driver who turns round by the line alone, calm while sliding, spinning and driving past, the route on the maps (Node, exits with 1) |
| `tools/gauges.mjs money`, `shop OUT`, `gps OUT W H [1]` or `look OUT W H [1]` | Gauge clusters and GPS lines: buying, fitting and broken saves (Node only); the garage screens by keyboard; every cluster on the road at three revs, with a check that nothing lies over it. 1 for a phone |
| `tools/page/mirrors.js` | Door mirrors and the gauges on the dashboard: pictures from the seat and outside, rivals, traffic, a found car; `VIEW='"rules"'` checks that the dashboard shows what is fitted |
| `tools/page/popups.js`, `tools/page/signals.js` | Pop-up lamps shut, half and open from every side; downtown indicators over a drive, hazards, casual triangle counts, every traffic model signalling and braking |
| `tools/finds.mjs`, `tools/page/finds.js` | Barn finds: money and saves over random runs, pacing (Node); clearance of each place and the drive from rumour to car, in the game |
| `tools/myths.mjs`, `tools/page/myths.js` | The cars past class X: ratings, trials, duels, modifications, saves (Node); their screens in the game |
| `tools/stash.mjs`, `tools/page/stash.js` | Hidden parts: rules and saves (Node); clearance of each place, picking it up, a picture of each |
| `tools/touch.mjs` | Phone: real touches from the title to the road, nothing lying over a button, gas and brake. Run it at 390 844 and 844 390 after touching the HUD or menus' CSS |
| `tools/page/streetline.js` | The racing line along the street races downtown: no gap, no jump, a picture of each |
| `tools/page/clash.js` | Rivals against traffic in the loop races: overlaps (must be 0), crashes, times. Also runs on an older build |
| `tools/parts.mjs`, `tools/buys.mjs OUT W H` | Buying parts and going back to older ones at random, Node only; trying on, asking and paying in the garage by keyboard, desktop or phone (both exit with 1) |
| `tools/gen.mjs [save] [drivers only=slider] [parts FROM COUNT]`, `tools/page/gen.js` | Gen: broken saves, three made-up drivers in three cars (his setups against factory and a poor one, on a drive he does not know), his parts against random and greedy ones. Slow: run the parts side by side, `parts` in fifties (exits with 1). In the game: hire, drive, report, fit, reload, put back |
| `tools/page/{workshop,parts3d,fitted}.js` | The shop: 30 visits, every view, framing (run with W and H at the three sizes); all 36 parts as stills with limits; bought parts on all seven cars, back to stock, inside the hitboxes |
| `tools/replay.mjs`, `tools/replay.mjs touch [W H]`, `tools/page/replay.js PART=exact\|restore\|cuts DI=0..5\|shots` | Film replays: moments, length, tape accuracy and memory (Node, exits with 1); every button by real touches (needs a server); in the game: places, everything put back, no camera in a car or behind a wall, pictures |
| `tools/taxi.mjs`, `tools/page/taxi.js RUN=all\|tour\|moods\|rewind\|roads\|lines` | Night taxi: words, places, moods, money, stories, saves (Node, exits with 1); in the game: somebody waves, every place driven to, every mood both ways, lines measured (run `lines` with TOUCH=1 at both phone sizes) |
| `tools/sync.mjs [N] [SEED]`, `browser [OUT]` | One save on every device against a made-up GitHub: N random sequences (Node, exits with 1); the same in the game, no request without a set-up, stills. Never calls the real API |
| `tools/livery.mjs`, `tools/page/livery.js PART=check\|cars\|kits\|designs\|stickers`, `tools/paintshop.mjs W H [OUT]` | Custom paint: codes, saves and where paint lands (Node, exits with 1); no change without a design, test pattern on all cars, body kits, ready-made designs, sticker sheet; the paint shop by real keys or touch (needs a server, exits with 1) |
| `tools/shadow.mjs`, `tools/page/shadow.js PART=rate HABIT=same,mix SEEDS=4 PACE=0.9 ONLY=all SKILL=x LIFT=x`, `flow` or `shots` | The rival who learns you: counters, saves, lines against numbers (Node, exits with 1); in the game: how often a driver who repeats or mixes wins, the rules, pictures. About 5 minutes for one habit |
| `tools/page/paintwear.js` | Custom paint and wear on one car, whichever came first, and each taken off again: 0 pixels may differ |
| `tools/history.mjs [lines]`, `tools/page/history.js PART=cars\|rules\|menus` | Your car remembers: books, size, broken saves, pink slips, every line (Node, `lines` prints them; exits with 1); all seven cars new and worn as stills, a drive written only at its end, the garage, book and meet |
| `tools/keymap.mjs`, `browser [OUT] [screen\|drive\|kept]` | Your own keys: broken settings and swaps (Node, exits with 1); in the game: the screen by keyboard, every action on a changed key, no old key name in any shown text (nothing is drawn but for stills) |
| `tools/train.mjs`, `tools/train-fit.mjs`, `tools/page/train.js PART=drive\|pace\|record\|rules\|check\|plan\|way\|station\|shots` | The last train. Node: timetable, doors, hold, rewind, medals, pay, saves (exits with 1). Balance: `record` drives once, train-fit runs the drives through any timetable. In the game: the lines driven, rewind and leaving, the track against every triangle of the ring districts (`check`, about 8 minutes), a new plan (`plan`, about 10; `DIS=0` for one district), pictures |
| `tools/slideboost.mjs`, `tools/page/slideboost.js PART=drift\|laps\|shots` | Slide boost: off changes nothing, gain per step, real slides, what takes it away, where it works (Node, exits with 1); in the game: drift scores, seconds saved, the smoke |
| `tools/gutter.mjs` (`CARS=all`) | The gutter trick: speed through each hairpin with and without its drain, nothing by chance, too fast and too late, on/off keys, the save (Node, exits with 1) |
| `tools/openrace.mjs`, `tools/page/openrace.js PART=rate\|rules\|ways\|shots\|menu\|flicker`, `tools/openpilot.js` | Pick your own way: every way and order, leg times (Node, exits with 1); in the game: win rate and rivals (`KEENNESS=` tries another strength), rules, ways timed, pictures; the automatic driver that picks a way |
| `tools/seasons.mjs [OLD_DIR]`, `tools/page/seasons.js PART=rules\|turn\|garage\|drive\|shots STILLS=1` | Seasons: date, the year that turns, saved choice, snow tyres on and off, the eight events, older events untouched (Node, exits with 1); what each season switches on and off and the grip, a year driven through without a jump (`turn`, `STILLS=1` for pictures), the buttons in garage and Settings, the events driven, stills |
| `tools/jumpin.mjs`, `tools/page/jumpin.js PART=cycle\|rules\|rate\|season\|stills IDS= RUNS= SEASON=` | Jump into traffic: how the kinds feel, rules, pay, the save (Node, exits with 1); in the game: in and out on every road, every challenge won and lost, how often an average driver wins, pictures |
| `tools/page/meet.js MEETID=meet-bay\|meet-roof`, `tools/meet.mjs OUT W H keys\|touch\|pad\|visits [meet-roof]`, `tools/meetsave.mjs` | Both car meets in the game: who comes, what they say, offers, "Show yours" and its save, draw cost. A walk-through by real keys, touch or a made-up gamepad with stills; 40 visits counted for leftovers. The save in Node (all exit with 1) |
| `tools/legend.mjs [RUNS=30] [SEED=1]`, `tools/page/legend.js PART=sound\|flow\|rules\|shots` | The engine found by ear: loudness and side from 200 places, a driver with only the loudness or only the glow, saves and the race (Node, exits with 1); in the game: sound files and spectra at four distances, three nights and the race, what it waits for, rewind, stills |
| `tools/intro.mjs OUT W H phone\|desk logos\|save\|new` | The start-up: logos; an old player's start screen, one press into the campaign, account, loading a save, casual and back; a new player |
| `tools/nightly.mjs`, `tools/page/nightly.js PART=a\|b\|c\|shots` | Tonight's list: 400 days per save, broken saves, no double pay, pay beside events (Node); every kind met once in the game, the screen in every style, the driving line |
| `tools/messages.mjs`, `tools/page/messages.js PART=flow\|all\|rate`, `tools/page/rematch.js WHO= LEVEL= CAR= PACE= SKILL=0` | Messages: texts, pacing, money, saves (Node); in the game; how often the automatic driver wins on the loop; rematches downtown and on the pass driven over the line |
| `tools/dawn.mjs`, `tools/page/dawn.js PART=rules\|frame\|drive` | Dawn times and the car book: rules and saves (Node); targets missed and met in the game, book goals, the plate frame on all cars, events driven to their targets (`THIN=0` clears the road) |
| `tools/notes.mjs`, `tools/page/notes.js` | Event notes: counting, words and saves (Node); ends, leaving, starting again in the game |
| `tools/slips.mjs [N]` | Pink slips, Node only: N (10,000) random sequences of stakes, wins, losses, quits, page closes, crashes, broken saves, failed writes and two devices; cars and money always add up (exits with 1) |
| `tools/page/slips.js PART=flow`, `meet` or `rate RACES= DRIVERS= SEED= TUNE={}` | Pink slips in the game, with real reloads; the same from a real car meet; how often the automatic driver (0.9 is average) wins, per car |
| `tools/page/interiors.js` | Cabins from the seat, looking down, through the side windows, a barn find; `VIEW='"check"'` measures hidden gauges, hands, windscreen, triangles, casual mode |
| `tools/page/perf.js`, `tools/page/lod.js AREAS='[0,1,2,3]' SAVE=0 DRIVE=1`, `tools/page/lighten.js` | Cost by pass and memory of the geometry, to compare two builds; pictures with the thinner lists off and on, and creeping; that casual mode keeps its districts whole |
| `tools/seen.mjs`, `tools/page/unseen.js PART=0 LIMIT=50000` | Works out what can be seen from each stretch of Shinjuku (run it after any edit to that district, a few minutes); every camera and weather with the hidden buildings left out and drawn: 0 pixels may differ |
| `tools/fast.mjs`, `tools/page.mjs OUT page/fast.js WHICH=jump1 CAR=tsubame HOW=good SHOTS=1` | Drag races and the bridge jump: who wins with which driving, speeds needed (Node); one driven to its end in the game |
| `tools/preload.mjs [write]` | The list of modules in index.html. Run it with `write` after adding, removing or first importing a file in js/; `check.sh quick` says when it is out of date |
| `tools/thumbs.mjs`, `TOUCH=1 W=390 H=760 tools/page.mjs OUT page/tilt.js` | Touch options: tilt in every way of holding the phone, automatic gas, broken settings (Node); steering by tilt in the game |
| `tools/quality.mjs [OLD_DIR]`, `tools/page/speed.js` | The quality controller on made-up frame times (exits with 1); the speed test stepped by hand, everything as it was afterwards (`W=480 H=270`) |
| `tools/chapter5.mjs OLD_DIR`, `tools/page/chapter5.js` | Old saves unchanged by the chapter 5 events (Node); those events driven beside the finale |
| `tools/ending.mjs OUT W H [1]`, `tools/page/ending.js` | Pictures of the ending; that it restores everything, from downtown too, and when it may start |
| `tools/page/joined.js` | Features built apart, together: a changing night through the garage and a meet, a found car in the workshop and at a pink slip, a find that waits for a battle |
| `tools/page/shops.js` | Downtown shops: clearance, guidance, drive up, buy, leave, stills |
| `tools/tandem.mjs`, `tools/page/garage.js PART=walls\|cameras\|events\|door\|cost\|shots SNAP=0 KEYS=0 PHOTO=0 SHOTS=[]` | Hoshimi Parking, tandems and crowds. Node: the scoring, and three kinds of driver against the medals (good gets gold, hanging back or bumping does not; exits with 1); `record` makes js/tandemruns.js again, needed after a handling change. In the game: walls at any speed, all cameras, the events driven, the door, stills |
| `tools/rewind.mjs`, `tools/page/rewind.js PART=exact TIMES=100`, `soak`, `rules`, `counts` or `shots` | Rewind: the recorder alone (Node); the same drive after a rewind to a millimetre; free roam with everything on; where it is off, records, money, the button; stills with a check that nothing lies under it (exits with 1 in Node) |
| `tools/radio.mjs`, `tools/page/radio.js PART=sound\|flow` | Stations, bars, ranges and chords of the new tunes, song length, settings and rules (Node, exits with 1); loudness, peaks and sound files of all tunes; the panel by keyboard, favourites, race music, pictures (W, H) |
| `tools/page/ownmusic.js` | "My own music" in the radio: the game's music gone in events and the garage, the car still heard (measured), every way back, a skip while paused; stills (also with `TOUCH=1` at both phone sizes) |
| `tools/page/miniradio.js PART=look` or `race` | The small radio: beside the minimap at every size, names fit; its keys in the middle of a race with gas and nitro held, what plays after a restart, that it leaves by itself |
| `tools/band.mjs [OLD_DIR] [TABLE=1]`, `tools/page/band.js PART=record\|sound\|rules`, `tools/bandscenes.js` | The band that follows your driving: which parts play over made-up and recorded drives, four bars, solo notes, on the beat, unchanged without it (Node, exits with 1); recording a drive into tools/banddrive.json, sound files of Sodium Lamp Avenue, the switches and fans in the game |
| `node --import ./tools/reads.mjs tools/taxi.mjs` | Listens in on another Node test and checks that each save it makes can be read back whole. Run it over a few tests after adding a field to the save: js/sync.js leaves a save alone that this copy would cut down |
| `tools/harm.mjs` (`SHOW=1`) | Damage per part: where a blow goes, how many it takes, what it does to the car, random blows, the tape (Node, exits with 1) |
| `tools/kintsugi.mjs`, `tools/page/kintsugi.js` | The gold tree: every seam reachable, scars, saves (Node, exits with 1); in the game: scars from an event, all of it filled, what it does in a crash, a fire |
| `tools/mechanic.mjs` | The mechanic: bills, money, saves, the truck's fee, a damaged car sold (Node, exits with 1) |
| `tools/bays.mjs`, `tools/page/bays.js PART=rules\|shots ONLY=all` | Repair bays, tougher parts and a cup's damage: places, crew, prices, saves (Node, exits with 1); in the game: every bay slowly, too fast, twice; the hot engine; none in an event; stills |
| `tools/page/ownharm.js` | Your own car's damage in the game: struck, kept, whole again at events and the garage, nothing in a borrowed car; what it does to the drive, a wreck in every kind of event, the three modes |
| `tools/takedown.mjs`, `tools/page/takedown.js PART=rules\|duels\|races\|shots COUNT=50 WHO=push\|clean` | Takedowns: what counts as a push, the slow shot's rules, who can be taken down (Node, exits with 1); in the game: rules and rewind, forced pushes in duels, 50 races by the automatic driver, pictures |
| `tools/page/bossclass.js` | Boss duels in every class: that they may be entered, and the boss's ideal speed beside yours. Run it after a change to handling, to `fit` or to `addRival` |
| `tools/page/bosses.js ONLY=all\|duels\|tandems\|hills` | Every duel, drag race, battle, pink slip and rematch: how many shoves wreck them, that it counts as a win, nobody spun; real shoves in the tandems and on the mountain roads |
| `tools/stamps.mjs`, `tools/page/stamps.js` | The stamp book: every stamp reachable and none from an empty save, pay once, broken saves (Node, exits with 1); in the game: the line on the road, the book by keyboard, stills and a sheet of all seals (also with `TOUCH=1` at both phone sizes) |
| `tools/cats.mjs`, `tools/page/cats.js PART=clear\|reach\|flow\|shots ONLY=` | Lucky cats: places against the roads and all that stands there, pay, saves (Node, exits with 1); in the game: nothing inside a cat and each seen from the road, every one driven to from 100 m, the paw, the line, the gold cat, stills |
| `tools/lot.mjs`, `tools/page/lot.js PART=screens\|race\|drive` | The second-hand lot: prices, chapters, laps against their class, swaps, saves, events (Node, exits with 1); in the game: dealer, garage, book and cards as whole pages, buying by the buttons; the truck race and that the next race has its own cars; both time trials driven |
| `tools/chase.mjs`, `tools/page/chase.js PART=flow\|fit\|shots\|sound`, `tools/page/mirrorcost.js` | A chase told as events: 400 made-up chases against the grammar, every radio line filled and within the HUD's width, colours and names of every car, one line at a time, no chance drawn, the report and its save (Node, exits with 1). In the game: a unit put out in free roam, the slow shots, a road block called and passed, card, Records, the switch, a "Shake them" and a patrol; every line measured in the real font (run `fit` with TOUCH=1 at both phone sizes too); stills; sound files of both sirens and the horn. What a rear-view strip would cost with a full chase on |
| `tools/places.mjs` | The list of places and a far road, Node only: old numbers kept, the join at the tunnel and the lanes of the fork, length, lanes, width, height, walls, the wall across the end, mirror, ways there (exits with 1) |
| `tools/page/far.js PART=drive\|memory\|shots SPEED=45 TIMES=10` | The Chuo Expressway in the game: built on the way out of Shinjuku, to its end and back in traffic, what moves in the tunnel, draw calls, the longest frame of building; in and out TIMES times with what is on the graphics card counted; stills and the minimap |
| `tools/car.mjs [ID ...]` (`FAST=1`), `tools/car.mjs browser [ID ...] [PART=sound]`, `tools/page/car.js ID= PART=check\|stills\|memory\|roof\|sound VISITS=10` | The one test of a whole car. Node: its record, rating and class, a lap against its class, buying, parts and swap, saves, setup sheet, book, taxi and pink slips, its event, slides and walls for that car alone (`FAST=1` leaves those two out). In the game: model against hitbox and roof spot, parts on and off, paint, design, wear, cabin, mirrors, dealer and garage cameras, a race and its film, let go and built again. One table each, exits with 1. `stills` and `tools/same.py A B` compare two builds pixel by pixel; `memory` counts geometries and textures over dealer visits; `sound` writes each engine voice as a sound file |
| `tools/dealer.mjs [W H] [OUT]` | The dealer's groups by real keys, a made-up gamepad and touch or mouse: up to the groups, across, in, down, back; nothing over a button, the focus never under the row of groups. Run it at 1280 720, 390 844 and 844 390 (exits with 1) |
| `tools/same.py A B` | Counts the pixels that differ between `A-*.png` and `B-*.png` (exits with 1) |
| `tools/dyno.mjs`, `tools/page/dyno.js` | Dyno figures against a straight-line drive (Node, exits with 1); in the game: the screen, before and after, the garage's sell buttons, the car book |
| `tools/sell.mjs [N]`, `tools/page/testdrive.js PART=all\|stills` | Selling: random buy, sell, stake and reload, money and references (Node, exits with 1); test drives ended every way with nothing counted, stills |
| `tools/zones.mjs`, `tools/page/zones.js PART=drive\|rules\|shots` | Speed and drift zones: data against the roads, stars, pay, saves (Node, exits with 1); in the game: what each class reaches (`TRAFFIC=0`), what must not count, gates and screens |
| `tools/school.mjs [IDS=a4,s2] [ONLY=rules\|drive]`, `tools/page/school.js PART=drive\|rules\|shots [IDS=]`, `tools/schooldriver.js`, `tools/school-sim.mjs` | Driving school. Node: rules, medals, pay once, saves, and a driver with on/off keys who must reach every gold (about 5 minutes, exits with 1). In the game: every test driven to a medal, every way to fail, going again, your own car back to the last number, draw calls, pictures. The driver; the campaign's own driving without a browser |
| `tools/cups.mjs`, `tools/page/cups.js PART=flow\|rate\|rewind\|shots`, `rate CUPS=sodium+neon PACES=[0.9,1] TRIES=10 CARX=auto TUNE={}`, `shots WHAT=menus\|road\|shelf` | Night cups: points, ties, the save at every moment, broken saves, pay once (Node, exits with 1); in the game: a whole cup with real reloads and buttons, how often the automatic drivers win, rewind in a round, stills (W, H, TOUCH) |
| `tools/aside.mjs`, `W= H= TOUCH=1 tools/page.mjs OUT page/overlap.js PART=menus\|cards\|hud SNAP=0 SECS=50 PIECE=0 OF=4 ONLY=all` | Nothing over anything else. Node: where pieces of the HUD and pins of the map go when their place is taken (exits with 1). In the game: every menu by pressing every button, with a new and a full save; `cards`: the same from every card that opens on the road; every situation on the road with its longest words; what lies over what, words cut off or out of their box, and what is held back for want of room. Give all the names; run the pieces side by side (8 for the menus). At 1280 720, 1024 640, and with TOUCH=1 at 390 844 and 844 390 |
| `tools/soundload.mjs [SECONDS=50] [TUNE=3]` | The work the sound makes over a long listen, tune alone and with everything on: it must not grow (needs a server, exits with 1). Run it alone, it measures time |
| `tools/wanted.mjs [RUNS=300] [SEED=1]`, `tools/page/wanted.js PART=flow\|shots` | Bounty and the wanted board. Node: bounty from random reports, the levels and how many chases they take, every prize exactly once, tools no worse and `TOOLS` untouched, the board over months and chapters, who leaves a message, old and broken saves, `reads`, the police boxes 30 m clear of everything else at a kerb, no chance drawn (exits with 1). In the game: caught and away, the card, nothing under it (run it with TOUCH=1 at both phone sizes too), an event gives nothing, two decoys, the board and the frame at the bar, Records, the boxes (nothing of the world inside, seen from the lane, one mesh, painted again only for a change), the message; stills |
| `tools/hotrace.mjs`, `tools/page/pursuitrace.js PART=rate IDS=all WHO=good\|average\|poor TRIES=10 OWN=`, `rules`, `cost`, `shots`, `trace` or `pace`, `tools/pursuitdriver.js` | Hot pursuit races. Node: the events, every gap against every car, heat, whom the police go for, pay (exits with 1). In the game: place, how often caught, rivals stopped, who stands still and why; joining, you through every gap and over the spikes, stopped, a rival stopped, the field at a block, tools, again, left; draw calls at every road block; pictures; one race told as it goes. The driver is racer.js, who also sees the police and hears where the gap is |
| `tools/page/wangan.js PART=way\|drive\|fast\|memory\|events\|shots SPEED=60 TIMES=5 ONLY=03-toll,06-tube` | The Wangan line in the game: out by the slip road and back by the tunnel in every lane; the whole road both ways in traffic and flat out (bad values, leaving the road, cars in one another, lorries out of the kerb lane, draw calls and triangles every 400 m against 550 and 1.1 M, the longest frame of building); in and out TIMES times with every geometry that stays on the card named; the three traps and two events driven; stills |
| `tools/places.mjs`, `tools/net.mjs`, `tools/ramps.mjs` | Now also: the Wangan's length, lanes, heights and bends, its one-way joint and its events' distances, the slip road between two worlds |
| `tools/page/daikoku.js PART=way\|drive\|memory\|meet\|events\|shots TIMES=5 ONLY= SEED=1` | Daikoku pier in the game: down the loop and back on to the Wangan TIMES times, and past the exit in an event; its road both ways in three places across (bad values, leaving the road, breaks, a camera in a wall, draw calls and triangles against 550 and 1.1 M, the longest frame of building); what stays on the card, by name; the meet; both events driven, with cones and gates counted; stills. Give all four arguments every time |
| `tools/gymkhana.mjs` | The gates of the stack gymkhana: both GPS lines and the gold ghost go through every one without a cone, cones and gates cost what they should, once (Node, exits with 1) |
| `tools/places.mjs`, `tools/ramps.mjs`, `tools/meetsave.mjs`, `tools/page/meet.js MEETID=meet-daikoku`, `tools/page/wangan.js PART=events` | Now also: the pier's line, height, walls and ways there; its slip roads; its field in the save; its meet; the Tempesta's event, and the lane to Daikoku counted as road |

| `tools/page/police.js WHAT=units RUNS=6 ONLY=head\|bike\|roll\|corner\|drop` | The heavy unit, the white bike and what the police do together, on an empty road: each met, beaten by its weak point and lost to without it. Says BAD when one is not what it should be. `LOG=1` tells each go |
| `tools/page/police.js WHAT=chase HEED=1` | The same driver, but he does what the Heat box says: a late change of lane, the wheel against a push. Without it he holds his lane against everything |
| `tools/page/units.js ONLY=all` or `head`, `bike`, `roll`, `corner`, `drop` | Stills of the same with the real HUD and the radio's line (also `TOUCH=1 W=390 H=844`) |
| `tools/mix.mjs`, `tools/page/mix.js ONLY=all MINUTES=2 SEED=1 NEW=1` | The new traffic: shares, places, no chance number in events, bodies on and off at random (Node, exits with 1); in the game: some minutes of free roam in each place (`ring+city+both+pass+chuo+wangan`), cars in one another, lorries and scooters where they may not be. `NEW=0`: the old thirteen alone |
| `tools/page/haulers.js KINDS=[0,1,2,3,4]`, `tools/page/mixcost.js` | The five models from three sides with size and triangles; draw calls of whole frames with all thirteen cars close ahead, old bodies and new. The second runs on an older build too |
| `tools/page/tama.js PART=way\|drive\|memory\|crossing\|events\|card\|shots SPEED=26 TIMES=5 ONLY= SEED=1 CARS=stick\|keys LINE=0.3` | The Tama valley in the game: in from the Chuo and out by both ways TIMES times, all of it in one go, the ends shut in an event; the whole road both ways in traffic with ten cameras, draw calls and triangles; what stays on the card, by name; 300 arrivals at the level crossing, a car parked on the track, traffic at it; its five events and two traps driven; the name cards; stills (also `TOUCH=1 W=390 H=844`). Give all the arguments every time |
| `tools/places.mjs`, `tools/ramps.mjs`, `tools/leadline.mjs`, `tools/page/far.js`, `tools/page/tofu.js`, `tools/page/overlap.js ONLY=place` | Now also: the valley's length, heights, bends, tunnels, ways there and its level crossing with made-up cars; routes to it counted apart; a narrow far road; the Chuo's open end; tofu runs on a country road; the name card |
| `tools/hideouts.mjs` | Hiding places and falling things: 30 m clear of everything else, walls of every place for every car, in and out, who is under a thing, the way past for every car, a queue of traffic round it both ways, the save (Node, exits with 1) |
| `tools/page/hideouts.js PART=hide\|search\|falls\|door\|list\|cost\|hud\|shots ONLY=all STILLS=0` | In the game: every place driven into with on/off keys, lamps on and off with a police car passing; the search in seconds; every thing hit, missed, who is under it, the traffic afterwards, an event, the next night; the garage door; tonight's list; draw calls with and without; the screen (also `TOUCH=1 W=390 H=844`); pictures. `ONLY=wash+rail`. Give all three arguments |
| `tools/page/shonan.js PART=way\|drive\|memory\|train\|events\|card\|shots SPEED=20 TIMES=5 ONLY= SEED=1 CARS=stick\|keys` | The Shonan coast in the game: in from the Wangan and out by both ways TIMES times, all of it in one go, the ends shut in an event; the whole road both ways in traffic, cameras, draw calls and triangles; what stays on the card, by name; the train beside a car; its three events and two traps driven; the name card; stills (also `TOUCH=1 W=390 H=844`). Give all the arguments every time |
| `tools/places.mjs`, `tools/net.mjs`, `tools/ramps.mjs`, `tools/page/wangan.js` | Now also: the coast's length, heights, bends, ways there and its train; the Wangan's end is open road (`ONLY=10-end,19-shut` in `shots` shows it open and shut) |
| `tools/patrol.mjs`, `tools/page/patrol.js PART=drive ID=lone1\|call1\|join1 RUNS=20 WHO=average`, `rules`, `cost ID=join3+lone4+call4 SECS=60`, `shots ONLY=menu+lone+call+join` | Now also: the second pack of night patrols and the rank. Node: places, lengths, tunnels, road blocks, pay, points, what each rank opens. In the game: how often the automatic driver wins and with which medal (`LONG=400`: a call without its limit, with the road it is on), jammer, fines, medals by number, your own car back; draw calls; stills (also `TOUCH=1 W=390 H=844`) |
| `tools/page/kurokami.js PART=way\|drive\|memory\|events\|shots SPEED=20 TIMES=5 ONLY= SEED=1 CARS=stick\|keys LINE=0.3` | Mt Kurokami in the game: round the corner from the lake road, up and back five ways at several speeds and three step sizes, cars thrown at the mouth, everything shut in an event; the whole road both ways in traffic with ten cameras, draw calls and triangles; what stays on the card; its six events and two traps driven; 24 stills (also `TOUCH=1 W=390 H=844`). Give all the arguments every time |
| `tools/places.mjs`, `tools/ramps.mjs` | Now also: the mountain's length, height, bends, snow, walls and ends, its turn-off driven over at random (place, heading, corners against the banks), what stands on it; routes to it counted apart |
| `tools/page/passchase.js PART=rate RUNS=26 SEED=5 SKILL=0.75 DRAINS=0 KEYS=1 CARX=raiden NOS=0 SLIP=0 REACT=0.6 FULL=0 LOG=1`, `rules`, `shots`, `trace` or `push` | The chase down the pass: how often the automatic driver gets away and how far behind the two are (`FULL=1`: all parts; give every argument), with and without the drains, and every step of a police car that is off the road, in a wall, in the air or in a drain; its rules and draw calls; stills with the real HUD (also `TOUCH=1 W=390 H=844`); one go or one push told. Give all the arguments every time |
| `tools/hotrace.mjs`, `tools/page/passpolice.js`, `tools/page/rewind.js PART=exact ONLY=passchase`, `tools/page/overlap.js ONLY=hot-pass`, `tools/passdriver.js` | Now also: its road block, waiting places, pay and times; two police cars in the event and none before or after it; the same drive after a rewind; its longest words; the driver's `law` (knows road blocks and cars of theirs), `slip` and `react` |
| `tools/page/shibuya.js PART=way\|drive\|memory\|events\|card\|shots SPEED=20 TIMES=5 ONLY= SEED=1 CARS=stick\|keys` | Shibuya in the game: in by its slip road and out by both tunnels TIMES times, its neighbours' tunnels, the exit and the ends shut in an event; the whole road both ways in traffic, cameras, draw calls and triangles; what stays on the card, by name; its six events and two traps driven; the name card; stills (also `TOUCH=1 W=390 H=844`). Give all the arguments every time |
| `tools/places.mjs`, `tools/ramps.mjs`, `tools/mix.mjs`, `tools/page/rampview.js ID=shibuya-out` | Now also: Shibuya's length, heights, bends, crossing and ways there; routes to it counted apart; its scooters; a slip road between two worlds shows its own other half |
| `tools/page/skyline.js PART=way\|loop\|shots TIMES=3 ONLY=all SPEED=30` | The way between the coast and Mt Kurokami in the game. way: every turn into it and out of it at five speeds and three step sizes, cars thrown at both mouths, both shut in an event, the level crossing with a car before it, on it and driving at it. loop: the large loop both ways round, TIMES rounds, every change of world driven, textures, geometries and programs after each round and what is new on the card. shots: 25 stills by name (`ONLY=c07,m04`, `map` for the full map; also `TOUCH=1 W=390 H=844`). Give all the arguments every time |
| `tools/places.mjs`, `tools/net.mjs`, `tools/ramps.mjs` | Now also: both mouths of the skyline driven over at random, its tunnels, its level crossing with made-up cars, the length of the large loop both ways; its tunnel on the map passes under the Wangan line once and square; routes over it counted with the mountain's |
| `TRACE=1 W=480 H=270 tools/page.mjs OUT page/frames.js LEGS=all TIMES=3 PACE=none\|task\|draw\|real SPEED=40 HEAPS=1`, `tools/gctable.mjs` | What stops the game on the way from one place to the next: 18 stretches, each through its change of world. The longest frame and what was done in it, what is left to clear up, whether the place stood in time; with `TRACE=1` the browser's collections on each stretch and what they spent their time on. Give all the arguments. About a minute a round |
| `tools/page/geometry.js ONLY=all\|city\|tama+shonan` | Every mesh of every place of the big map, the city with its slip roads and the old pass as sums over its bits, written to `OUT-meshes.png` (a text file). Run it on two builds and compare with `cmp`: for any change to how things are built that must not change what is built |
| `tools/downhills.mjs` (`TABLE=1`) | Hills downtown: crossings level and at one height, tunnels, railway, slip roads, the ground between the streets, every crest at 100 to 260 km/h with every car, three step sizes, a slide over a crest (Node, exits with 1) |
| `tools/page/downhills.js PART=ride\|cost\|shots ONLY=all SEED=1` | The hills in the game. ride: every hill both ways at 60, 145 and 200 km/h, place, air, cameras and traffic against the ground. cost: draw calls and triangles along them. shots: 35 stills by name (`ONLY=05-side+34-autumn`; also `TOUCH=1 W=390 H=844`). Give all three arguments every time |
| `tools/page/rewind.js PART=exact ONLY=hill` | Now also: a rewind over a crest, in the air |
| `tools/damagechart.mjs`, `tools/page/damagechart.js WHAT=rules\|shots\|looks\|sheet` | The damage chart. Node: levels, every part of every car drawn inside its picture (exits with 1). In the game, with made-up damage: whom it is about, stills of seven states (also `TOUCH=1 W=390 H=844`), every car on one sheet (`DPR=2` for sharp pictures). `tools/page/overlap.js PART=hud ONLY=damage`: nothing under it |
| `tools/page/asakusa.js PART=way\|drive\|memory\|events\|card\|shots SPEED=20 TIMES=5 ONLY= SEED=1 CARS=stick\|keys NIGHT=0\|1` | Asakusa in the game: in by its slip road and out by both tunnels TIMES times, its neighbours' tunnels, the way in and the ends shut in an event; the whole road both ways in traffic, cameras, draw calls and triangles; what stays on the card, by name; its six events and two traps driven; the name card; stills (`ONLY=07-,14-`, five letters or more; `NIGHT=1`: the paper lanterns; also `TOUCH=1 W=390 H=844`). Give all the arguments every time |
| `tools/page/barriers.js WHERE=far DIS=13 OLD=0` | Any road of the big map from wall to wall up to 2 m high. `WHERE=ramps DIS=13`: Asakusa's end of its slip road, `DIS=3` the other end |
| `tools/places.mjs`, `tools/ramps.mjs`, `tools/net.mjs`, `tools/mix.mjs`, `tools/page/frames.js LEGS=asakusa+asakusa-home` | Now also: Asakusa's length, bends, bridges over the river, ways there, a year of lantern nights; its slip road off a street; its scooters; its two stretches |
| `tools/upgrades.mjs`, `tools/quick.mjs OUT W H` | Quick upgrades: random garages of every car, prices, ratings, the cheapest way against every set there is (Node, half a minute); the buttons by keyboard, or by touch at the phone sizes (needs a server; both exit with 1) |
| `tools/classfit.mjs [BRUTE=6]`, `tools/quickdown.mjs OUT W H` | Quick downgrade: random garages of every car, each class, nothing lost, against every set there is (Node, seconds); the buttons on Tune and on an event's card, by keyboard or touch (needs a server; both exit with 1) |
| `tools/rules.mjs`, `tools/page/rules.js PART=flow\|rate IDS=street2,race2 SEEDS=3 PACE=1`, `tools/rulesui.mjs OUT W H` | House rules and the pay rate. Node: every set of rules, where each counts, what everything pays, saves (exits with 1). In the game: each rule arrives, locked in events, battles, chases and cups, paid as said (`flow`); how an automatic driver does under each rule for rivals (`rate`, give all arguments, one event a run). The screen, card, HUD and results by keyboard or touch with stills (needs a server, exits with 1) |
| `tools/page/dents.js PART=rules\|look\|road\|sound\|all ONLY=police+swift+rival+hero` | Damage you can see: whom it is on, gone with the harm (0 pixels), smoke, a film; stills of each state, of the road with a chase smoking, of every car wrecked. Give both arguments `sound`: every noise of a wreck as a sound file, beside the engine |
| `tools/page/spills.js PART=rules\|shots ONLY=all\|flat+pool+trail+lamps+tune+mechanic+display` | Oil, coolant and fuel on the road, tyres going flat, warning lamps, the repair kit: who leaks what, one puddle where it stands, one burst, the lamps, the kit by key and finger (`rules`); stills (also `TOUCH=1 W=390 H=844`). Give both arguments |
| `tools/harm.mjs`, `tools/page/overlap.js PART=hud ONLY=damage-lamps` | Now also: every level of the on-board gear against the one below, a sound car unchanged by it, the repair kit; all lamps lit beside everything else on the HUD |
| `tools/chains.mjs`, `tools/page/chains.js PART=rules\|pay\|try\|shots MINUTES=8 ONLY=all SEED=1 [WHO=racer] [CARX=tsubame]` | Skill chain and dares. Node: every move, multiplier, pay, saves (exits with 1). In the game: free roam against events, a dare met, missed, cut off, rewound; what both bring in an hour (runs on an older build too); the timed dares driven at (`try`); stills (also `TOUCH=1 W=390 H=844`). Give all the arguments |
| `tools/sway.mjs`, `tools/page/sway.js PART=shots\|others\|hurt\|rules CARS=royale+gekko SU=3` | Bodies on their springs. Node: every car's lean, dive, squat and settling, the same at 20 to 144 steps a second, no wing on a tyre, no bumper in the road (exits with 1). In the game: stills from side and front of a soft and a stiff car (the last of CARS gets suspension parts SU); rivals, traffic, police; with damaged wheels; physics untouched, rewind, film, a calm seat. Give all three arguments |
| `tools/page/headshadow.js PART=shots\|creep\|rules ONLY=all SIDES=on\|both` | Shadows from the headlamps: ten stills by name (`ONLY=dark+tunnel`, `SIDES=both`: each without them too) with draw calls and triangles; how many pixels flash while the car creeps, without and with; when there is a map and when not, a new size, heavy traffic, the switch, casual mode, no graphics error. Give all the arguments |
| `tools/real.mjs [OLD_REPO_DIR] [CARS=]`, `REAL=both\|abs\|none node tools/slides.mjs` | Real handling: off it changes nothing to the last bit; tyres, brakes, locking, spinning, weight, the tape, a lap with and without (Node, seconds, exits with 1); the slides with the rule on |
| `tools/page/real.js ONLY=all\|disc+road+lock+spin+hud+sound+film CARX=tsubame` | Its looks: discs, smoke, marks, display (also `TOUCH=1 W=390 H=844`), its noises as sound files beside the engine. Give both arguments, two or three parts a run |
| `tools/puddles.mjs` | Puddles: none under a roof, all inside the road, the shader's text against the numbers of the physics, filling and drying, nothing changed without the rule, no spin on a straight road for any car (Node, exits with 1) |
| `tools/page/puddles.js ONLY=all` or `town+fast+seat+passpool` | Stills of puddles and spray by name, with how much water is under the wheels (about 6 s each) |
| `tools/fuel.mjs` (`SHOW=1`) | Fuel: what a tank lasts in every car, money, saves, a sold car, the stations 30 m clear of everything else, 2,112 cars thrown about on the forecourts and driven out again, a way there from every road (Node, 12 s, exits with 1) |
| `tools/page/fuel.js PART=shots\|fill\|roof\|sound ONLY=tower+pier SHOTS=road+in RAINY=0\|1\|2` | Stills of the stations (`road side in front far back up`), dry, in rain or both; `fill`: filled up, the can, what was paid, what the pump is told; `roof`: each station with and without its shelter (`RAINY=1` rain, `2` snow); `sound`: the pump as a sound file, beside an engine at idle. Give all four arguments. In rain not more than four stations a run |
| `tools/club.mjs`, `tools/page/club.js PART=shots\|screen\|rules\|drive\|flash\|cost ONLY=all` | House mode. Node: when it opens, switches, broken saves, its stations shut and open (exits with 1). In the game: stills as always, vivid, nitro soft and full; its page by the buttons and what races play (also with `TOUCH=1` at both phone sizes); the same drive with it `ONLY=off` and `ONLY=on`; how much the picture flashes (`ONLY=full`). Give both arguments |
| `tools/page/radio.js PART=sound SONGS=Acid` | Now also: one tune alone as a sound file, by a word of its name, or `old` for the first six |
| `tools/update.mjs [OUT] [start\|menu]` | "Update available": rules (Node), then a copy of the game on a server that lets files be kept for ten minutes, as the website does: a release, the button on the start screen and in the menu, the new files really running (exits with 1) |
| `tools/skills.mjs` (`SHOW=1`) | Driver level and skills: the curve, the trees and what they add up to, old, new and broken saves, 12,000 random moves read back; the shops, mechanic, rumours, bays, bounty, money and the push out of a slide with a perk and without (Node, exits with 1) |
| `tools/page/skills.js PART=perks\|road\|screen` | In the game: every perk of the road off, on and off, all 0 in an event; driver points, the moment of a level, a rewind, an old save, the result card; the trees by arrow keys and taps, nothing cut off, pictures (`screen` also with `TOUCH=1` at both phone sizes, up to two minutes) |
| `tools/turf.mjs [RUNS=300] [SEED=1]` | Take over Tokyo: areas, course lengths, whole careers at random (nothing paid twice, no area lost, two or three in reach), nights, raids, rewind, old and broken saves, the boards 30 m clear (Node, seconds, exits with 1) |
| `tools/page/turf.js PART=drive ONLY=roppongi+bay WHAT=0+1+2+boss+raid PACE=0.95 CARX=auto TRIES=1`, `PART=rules`, `PART=screens` | In the game. drive: its races from start to finish by the automatic drivers, about half a minute each to two minutes an area (also `ONLY=final`). rules: all 61 started, rivals move, lost; deeds, lines, boards. screens: the map by arrow keys, every card, a boss race by its buttons, stills (also `TOUCH=1` at both phone sizes). Give all six arguments every time |
| `tools/crew.mjs [N=400] [SEED=1] [SHOW=1]` | Your crew: people, lines, places of their favours 30 m clear, joining, seats, stories paid once, random and broken saves (Node, exits with 1) |
| `tools/page/crew.js PART=all\|blocker+tow+fixer+phone+key+rules+menu\|chase\|shots RUNS=6` | In the game: every move called and what it does, nothing left behind, none in an event, the key, the screen by arrow keys (about a minute alone on the machine); `chase`: escapes with and without a blocker; `shots`: stills of five moves with the real HUD. Give both arguments |
| `tools/mastery.mjs` (`SHOW=1`) | Car mastery: every car's row and last test, levels, gifts once, choice, sets, sold and found cars, old and broken saves, how long it takes (Node, exits with 1) |
| `tools/page/mastery.js PART=rules\|keys\|shots`, `PART=tests WHICH=momo+oni SKILL=0.84 SEEDS=1` | In the game: learning, sound, horn, frame, rewind, the test started and won through the screen; every button by arrow keys; stills (also `TOUCH=1 W=390 H=844` and `W=844 H=390`); `tests`: last tests driven by the automatic drivers in the stock car, one or two a run |
| `tools/home.mjs [N] [SEED]` (`SHOW=1`) | Your own garage: prices, random buying, looks and cars, old and broken saves, `reads` after each action, the plan of every step without overlap (Node, seconds, exits with 1) |
| `tools/page/home.js PART=shots\|rules ONLY=all` | The same in the game. shots: every step, thing, look and view by name (`ONLY=place3+thing-bar+look-wall2+crew`, also `TOUCH=1 W=390 H=844` and `W=844 H=390`; about 5 s each). rules: way in and out, buying, keys, everything put back, what stays on the card, draw calls against the police garage. Give both arguments |
| `tools/again.mjs [RUNS=60] [SEED=1]` (`BASE=/dir` | the first night against an older build): beginning again with five kinds of save, three more nights, broken saves, random lives with a reload after each step, sync both ways, the copy, gold seams (Node, exits with 1). `tools/page/again.js`: its screen in the game. |
| `tools/rep.mjs [SEED=1]` | points, pace of the ranks, names, invitations, fame, lines, broken saves (Node, exits with 1). `tools/page/rep.js PART=screen|count|invites SNAP=0 ONLY=all`: screen, counting, every invitation broken and kept. Give all three arguments. |
| `tools/page/rise.js` | The core of Your rise in the game: the button, seven screens, a race on the fly to its result, the line on the road, the save read back (also `TOUCH=1` at both phone sizes) |
| `tools/sheet.py`, `tools/diff.py` | Contact sheet, image difference |

A headless browser renders at about 1 fps, so fades and countdowns take many real seconds: wait for state, never for time, or step the campaign by hand with `camp().update(1/60)`. `?dev` in the URL turns the loop off. It cannot judge real frame rate, sound or handling feel: say so instead of guessing.

Under `?dev` the loop is off, so fades never finish: a page test calls `C.E.shop(...)` once first, and later fades happen at once.

## World
Metres, y up, road at y=0, driving on the left. `s` = metres along the current road, `lat` = metres right of its centre, `psi` = car heading against the road. Lanes: ours −5.4, −2.1; oncoming +2.1, +5.4. Half width 7.6, pavement to 12.2, buildings from 12.4.
Only one district is shown at a time. `di` 0 Roppongi (street, 2220 m), 1 Shinjuku (expressway, 2520 m), 2 Tokyo Bay (bridge, 2580 m). Every road begins and ends with the same 300 m tunnel curving right at 1/200, and the district is swapped 150 m in (`SWAP`), unseen. So an end tunnel can only lead into a start tunnel. The loop is 6420 m.
`di` 3 is downtown: eight straight roads and 16 junctions in the middle of the loop, all in js/net.js. In free roam the kerb lane of a tunnel fork leads into it. Crossing a junction hands the car from one road's `s, lat` to the other's (`handOver`).

The mountain pass (`di` 4, road `pass`, js/passroad.js) is the one road with hills: `path.climb` gives it height, `path.y(s)` and `path.slope(s)` read it, `path.pos` includes it. It is about 5 m wide each side (`half(s, side)`), has one lane each way, one tunnel at the bottom (`dead`) and a car park at the top. It is built on first use, never in casual mode. Police, highway battles and story cars do not go there (`carry`, `Police.due`, `Runner.through`); `WALL`, lanes at 5.4 and `LIMITS` in js/police.js only fit `di` 0 to 3. Events there may have `dir: -1` for downhill, and `to` together with `limit`.

The garage (`di` 5, road `garage`, js/garageroad.js) is Hoshimi Parking: a ramp, a spiral of five turns (radius 24 m, 151 m a turn) and an open roof, 920 m. Floors lie over floors, so x and z alone do not say where you are: use `s`, or `nearest(x, z, near)`. It has no traffic, police or weather. You enter by a door on Showa-dori (s 390) through a fade, not by a crossing: `route` knows the door only for ways that begin or end inside.

## Code map
| File | What |
|---|---|
| js/main.js | Boot, casual driving and traffic, HUD deck, input, showroom, the frame loop, `window.__drive` test hooks. `buildDistrict`, `enter`, `pickLights` (12 nearest lamps), `drive` (casual only), `makeCampaign`, `showroom`, `bind` (keys) |
| js/campaign.js | `Campaign`: free roam, both-way traffic, rivals, events, skill chains, markers, `swap`, `hud()`. `G/local/where` convert between loop metres and a district's `s` |
| js/drive.js | `Body`: tyre, engine and wall physics in road space (`touch` is the answer to any wall, `reach` the car's outline, `loose` 0 to 1 and `swing` the slide: while `loose` is 0 the car simply grips); `profile`, `accel`, `lapTime` for rivals and par times |
| js/crash.js | `HULL`: every car's hitbox. `collide`: car against car, used by campaign.js `bump` and city.js `contact` |
| js/nights.js | Changing nights in free roam: which night, its looks blended from the district's own values, thunder, fog halos, bonuses. `?dev` starts clear |
| js/battle.js | Highway battles: rivals cruising the loop in free roam, the challenge by headlights, line-up, rules, result. `camp.battle`, `challenge(rivalId, stake)`. campaign.js `race` still moves the cars, to the speed set in `r.goal` |
| js/meet.js, meet.css | The car meet at Shiokaze Parking (Tokyo Bay, s 2030): the place, who is there, talk, its camera, lamps and screens. `camp.meet`; push to `camp.meet.offers` to add a button on a rival's car |
| js/slips.js | Pink slips: who offers, what may be staked, the race (an event made on the fly, `ev.slip`), quitting. `camp.slips`, `offer(rivalId)`, `start(rivalId, carId)`. Cars move only in career.js `settle` |
| js/career.js | Pure data and money: cars, parts, `specOf`, events, rivals, traps, shops, `Career` (state, prices, medals) |
| js/menu.js, campaign.css | Campaign screens and HUD, keyboard focus. `SCREENS`, `mapScreen`, `drawMap`, `hud` |
| styles/city.css | The one look of the campaign's menus, Living city, over campaign.css (`data-look="city"` set in menu.js) |
| js/title.js | The start screen's picture: the player's car drives itself, `SPOTS` and `SHOTS`. `S.show` is true meanwhile |
| js/aside.js | The pieces of the HUD step out of each other's way, six times a second: `ORDER` (who keeps its place), `NARROW` (who only goes up and down), `place` (pure, Node). Messages over a menu go beside the panel or into its head |
| js/pins.js | The pins of the full map spread out: `spread` (pure, Node), with a rank for each pin; what finds no room becomes a dot or waits until the map is nearer |
| js/setup.js, js/drift.js, js/tuner.js, tuner.css | Car setup (data and limits), what the mechanic reads from your driving, the setup screen |
| js/gen.js | Gen for a night: what he notes while you drive, what he says about it, the search for a setup (`work`) and for parts (`fitting`), all as generators run a few ms a frame. Saved as `state.gen`, only once hired. Screens and the road line: js/tuner.js. `LAP`'s bends are a copy of the loop's: tools/gen.mjs checks them |
| js/workshop.js, js/workshop/room.js | The garage screens' place: Night Owl Tuning, its lamps, mirror floor, a camera view for each screen (`focus(what, level)`, called by menu.js `preview`) and the stand that shows a part. The dealer still stands on the street |
| js/parts3d.js, js/parts3d/*.js | `piece(part, level)`: the 36 parts as models for the stand, built when first asked for. Names of the levels: `PART_LEVELS` in career.js |
| js/fitted.js | What bought parts look like on a car, the player's and rivals': `h.setParts(parts)`. Looks only. `{}` must leave a car exactly as built |
| js/gauges.js, gauges.css | Gauge clusters for the campaign, drawn in code: `STYLES` (a baked `face`, a `live` part), `Cluster` (needles, sweep, redraws only on change), `createGauges` (road), `createBench` (garage preview). Prices and ownership: `GAUGES` in career.js. Casual mode always has the plain #dash |
| js/guide.js | The GPS upgrades: the line on the road (`createGuide`) and its preview in the garage (`createGuideBench`). Which is fitted: kind `gps` in `GAUGES`. The way comes from `camp.course` or `menu.gps.following` |
| js/racingline.js | That line as pure data (Node too): `chart` of the way, `lay` the line, `pace` its speeds, `advise` blue, yellow or red. Its cornering table follows js/drive.js: after a handling change run `tools/line.mjs grip` |
| js/leadline.js | From the nose of the car on to the way, for the road and the maps: `leadOn` steers the line, `createTurn` keeps one turn round (shared: `gps.turn`), `createFollow` for the road, `createMapLine` for the maps (pure, Node) |
| js/ramps.js | The four slip roads between the expressways and downtown as pure maths (Node): where they lie, height, width, walls, when a car goes over from one road to the next. Places to change: `SITES` |
| js/onramps.js | The slip roads in the campaign (`camp.ramps`): built and opened in free roam, closed in events (`open`), the change of world in the covered bend (`swap`), their traffic, lamps, what police need there |
| js/districts/ramps.js | How they look: road, barriers, boards, covered bend, houses at the mouth; `carve` makes the room for them with shorter index lists, given back when they close |
| js/cockpit.js | The fitted cluster on the dashboard, with the boost gauge and shift light, from the canvas of gauges.js |
| js/interiors.js | The seven campaign cabins: `interiorOf(id)` gives seat, front, door, odds, wheel, hood, radio. Built into the cabin by `heroCabin` and `createHero` in cars.js. The casual coupe keeps its first cabin (`h.campaign`) |
| js/quality.js | Picture quality that follows frame times, down and up, and the battery saver; `PER_LEVEL` for what a level sets on the pipeline |
| js/speedtest.js, speedtest.css | The speed test (deck or `?speed`): six fixed scenes, the result card. Nothing is sent and nothing of the player's changes |
| js/ending.js, ending.css | The ending after the finale: daybreak on the bridge, rivals' lines, tally, credits; restores everything afterwards. `uDay` and `uSun` in kit.js are 0 everywhere else |
| js/popups.js | Pop-up headlamps of the Tsubame and Kagero: lids, housings, wells, hinge. `hero.popUp(0..1 or null)` holds them for pictures |
| js/mirrors.js | Door mirrors of the campaign cars: `STYLE` per car, `mirrorShells`, `mirrorGlass`. Traffic mirrors: `pane` in cars.js |
| js/net.js, js/districts/grid.js | Road network and routes; downtown's plots and drawing helpers made from it |
| js/districts/downtown.js | Joins downtown's parts into `world[3]`, places the tunnel forks: `buildDowntown`, `buildForks` |
| js/districts/{streets,junction,viaduct,forks,blocks}.js, quarters/ | The parts: ground and signals, railway, dividers and signs, buildings |
| js/districts/quarters/shops.js, shoplots.js | Downtown's two garages and dealer, drawn within 420 m; the frontage they take, used by blocks.js and streets.js |
| js/shutdown.js | Fences and signs for events with `closed`. What is open is `streets`, `courseOpen` and `armOpen` in net.js |
| js/police.js | `Police` (`camp.police`): patrols, warning, heat, road block, fines, Shake them events, siren and map marks. `HEAT` and `LIMITS` hold the balance of a chase, `BEAT` and `ROUND` how often who is about, `FORCE` the four kinds of car (0 patrol, 1 interceptor, 2 special, 3 unmarked) |
| js/blackout.js | Power cuts and the headlamp switch: `camp.blackout`. `cut`, `restore`, `power(x, z)` (the same sum as `power()` in kit.js, uniform `uOut`), `shows` how far off the police see you, `eyes` and `search` for police in the dark. Balance: `HIDE`. A light with its own supply (cars, signals, bay) needs `own: true` in its material |
| js/toolbox.js, js/tools.js | Hot pursuit tools. Data, prices, shelf, save (Node too); using them: `camp.tools`, `use(id, by)`, `legal` says where they may work. Bought in js/bar.js |
| js/heli.js | The police helicopter and its lamp: `camp.heli`, `call(who, seconds)`, `lit` |
| js/patrol.js | Night patrols (events of type `patrol`): a `Job` with its own rule, the police car you drive (`UNITS`), the runaways (`RUNNERS`, `HOLD`: how long boxed in until one gives up), road blocks. Its cars are `Runner`s of jobs.js |
| js/pursuit.js | `Chaser`: a car that hunts the player on any road, knows nothing about police. `hunt` steps them all, `carry` takes them through tunnels |
| js/squad.js, js/squad-fast.js | Police car models: patrol car, interceptor; Pursuit Special, unmarked car, the ram bar |
| js/force.js, js/force-ui.js | The police garage (`state.force`): which police car you take on night patrols and its upgrades, pure (Node); the row on a patrol's card and the screen `force` |
| js/depot.js, depot.css | The police garage as a place (`camp.depot`, a `Workshop` of its own): turntable, bays, the stands for tools and upgrades, cameras, lamps, the pictures on the cards (`photo`). `show({...})` is called by js/force-ui.js through the action `depot` |
| js/depot/room.js, js/depot/tools3d.js | Its room; `gadget(id, level)`: the eight tools as models |
| js/squad-dress.js | `dress(car, type, no)`: the fine parts of a police car seen from near (lamps, mirrors, wheels, number, badges). For the garage and the one you drive on a night patrol, never for the police in traffic |
| js/passroad.js, js/passdrive.js | Mountain pass: plan, height, width, camera limits; its traffic and the rival of its duel |
| js/districts/{pass,passland,passplaces}.js | Its world: road and sky; land, woods, distant city; lamps, signs, tea house, shrine, vending machines, lookout |
| js/garageroad.js, js/garagedoor.js, js/districts/garage.js | Hoshimi Parking: plan, height, walls and camera limits (Node too); its door on the street, going in and out, what a long slide is worth; its world, built the first time you go in |
| js/tandem.js, js/tandemruns.js | Tandem drifting (events with `lead`): `points` is the whole scoring, `Partner` the rival, who replays a recorded run at a pace to suit your car, `Tandem` joins them to the campaign (`camp.duo`). The runs are made by tools/tandem.mjs |
| js/crowd.js | Crowd nights: `STANDS` (where, per event), `Praise` (when a slide wins fans), the figures, rail and parked cars. `camp.crowd` |
| js/city.js | Downtown traffic: signals, queues, turns, collisions |
| js/cityrace.js | Rivals on a fixed course through downtown: street races and duels, the start grid, wrong turns, recover, the course for the maps. `camp.cr` while one runs |
| js/runs.js | Gold times for city runs, from the shortest route |
| js/gps.js, gps.css | Minimap, next-turn card, full map with destinations. Made by menu.js, reached as `menu.gps` |
| js/saves.js | localStorage plus a private per-user cloud copy (`window.claude.use('db')`); never writes before it has read |
| js/intro.js, js/pixels.js, intro.css | Start-up: studio logos, autosave notice, start screen, the change into the campaign (`showStart` shows it again). CSS moves only, because the city is being built meanwhile. Skipped by `?dev`; goes away by itself when driving starts |
| js/lessons.js, lessons.css | First-drive lessons (one card at a time, checks what the car does) and the How to play window |
| js/story.js | The story of the bar Last Chorus: people, scenes, `JOBS` and their order, the save's `story` (`cleanStory`, `next`) |
| js/jobs.js | Rules of the bar's jobs: `RULES` per kind, `Job` (cars, goal, HUD line, ways to fail), `Runner` (a pursuit.js car that finds its own way through the whole city). Hooks: `this.job` in campaign.js |
| js/bar.js, js/faces.js, story.css | The bar, scene card and end of a job; their portraits, crest and room, drawn in code |
| js/blackcars.js | The black sedan and the limousine, built from the traffic's parts (`E.black(id)`) |
| js/account.js | Save account window (driver name, save now, save codes), autosave icon, FPS counter (Y) |
| js/fleet.js, js/cars.js | Seven campaign cars, rival builds, looks; the casual coupe and traffic models |
| js/goldghost.js | The gold ghost: line, speeds and timing, as the same points a stored ghost has (Node too); `REF`, the stock car of each class |
| js/nightly.js, js/nightly-ui.js, nightly.css | Tonight's list: data, dealing, rules, pay (Node too); the screen and the line on the road, `camp.nightly`. A new kind needs a line in MAKE, POOLS, GAIN, HEARS, `words` and `cleanTask`. A test sets the date with `time.now` |
| js/messages.js, js/messages-ui.js, messages.css | Messages from rivals and rematches: texts, pacing, places, prizes, how hard (`SKILL`), save (Node too); the card, the screens, `camp.mail` |
| js/dawn.js, js/carbook.js, js/dawn-ui.js, dawn.css | Goals after the ending: dawn targets and the car book (no DOM), their cards, pages and note. A car's parts go to `setParts` through `career.worn(id)`, so the plate frame stays on |
| js/notes.js | Your notes on every event: goes, first medal and gold, the last go. `career.ended` (an event's end, around `finish`) and `career.left`; `state.notes`, only once there is one. Shown on the event card, results and Records |
| js/ghost.js | Ghost races: recording, the stored runs (own localStorage keys, never the save), the see-through car, the gap, the card and result lines. Raise `PHYSICS` when a driving change makes old runs wrong |
| js/fx.js | Tail-light trails, smoke, sparks, underglow, event beacons |
| js/render.js | Pipeline: HDR, bloom, road mirror, speed smear, flares, pixel / sharp / tape looks |
| js/kit.js | `Path`, `Mesher`, `Chunks`, `Atlas` (signs), night and glow materials, lamp shader code |
| js/lod.js, js/pack.js | Campaign only, from its first start (`lighten()` in main.js): thinner index lists of the district meshes, borrowed by each view (`pipe.lod`, `pipe.reflect`, set per level in quality.js; `material.userData.whole` keeps a mesh complete), and less memory (`release` drops the page's copy of what is on the card, `pack` puts tint and fx of downtown and the pass in a table) |
| app.webmanifest, art/icon-*.png | Name and icons for the home screen of a phone, when the game is served as a website |
| js/phone.js | Phones: a quick second tap or two thumbs never zoom the page (the tap still counts as a click), and the screen stays on while driving |
| js/drag.js, js/leap.js | Drag races (start, gear changes, the rival's settled race) and the bridge jump (flight, ramps, the gap). `Campaign.fast` holds the one being driven |
| js/thumbs.js | Touch controls the player may change, read in `Campaign.read`: automatic gas, tilt steering, button size, see-through, hand. Rows in Settings |
| js/update.js | The website version only: "Update available". `createUpdate(kit)` (pure, Node): `check`, `load` (fetches every file anew, then reloads); `update`, the one the game uses; the event `update-news` |
| sw.js | The website version only: a copy for playing offline, network first. Started by js/phone.js, never in the artifact |
| js/rewind.js, rewind.css | Rewind. `Tape` (a ring of frames, `Reel` writes and reads one list; knows nothing of the game), `world` (everything that goes back), `Rewind` (`camp.rewind`: when allowed, ten frames a second, chance numbers, the button) |
| js/radio.js | Stations, settings, what plays next (no DOM): `CASUAL_RADIO`, `STATIONS`, `createRadio` |
| js/radio-ui.js, radio.css | The radio panel; its own window over the game, so it needs no campaign menu |
| js/miniradio.js, miniradio.css | The small radio beside the minimap for a keyboard, in the campaign: up for some seconds after a radio key, the game goes on. Its keys: `radioKey` in main.js and `keyOf` in js/radio.js. `radio.skip` goes on from the player's own song while race music plays; `radio.picked` keeps that choice when the same event starts again |
| js/tunes.js | The stations' songs. `extra: true` keeps one out of race and menu music; `mode: 'radio'` is played by `play3` in music.js |
| js/bandleader.js | The band follows your driving, rules only (Node): `createLeader` (parts, `POINTS`, `HOLD`, the sax), `onTime`, `createGroove` (`camp.groove`: what the car does, fans on the beat) |
| js/replay.js, replay.css | Film replays. `Replay` (`camp.replay`): records on a `Tape`, `plan` casts the angles, `step` and `show` pose the cars, `leave` puts everything back, the buttons |
| js/director.js | Pure: `moments`, `cut` (which stretches, how long, how slow), `SHOTS` and `SUITS` (the angles), `inside` (a point in a car) |
| js/taxi.js, js/taxi-lines.js, js/taxi-ui.js, js/taxi-faces.js, taxi.css | Night taxi: places, mood rules, measuring, pay and save (Node too); everything said; the passenger at the kerb, the line, the black car, Records, `camp.taxi`; portraits built with faces.js |
| js/readable.js | `reads(save)`: can this copy of the game take that save without losing anything? |
| js/sync.js | One save on every device (website only): rules, `decide`, backups, GitHub's contents API. `fetch` and storage handed in. The window and the question are in account.js |
| js/livery.js | Designs: data, cleaning, codes, ready-made ones, painting the canvas (Node too); `wear` patches the car's paint shader, `attach` gives `h.setDesign` |
| js/stickers.js | The 40 stickers, drawn in code: `STICKERS`, `raster(i)` |
| js/livery-ui.js, livery.css | The paint shop screen (`menu.js` screen `livery`), dragging and pinching on the car |
| js/shadow.js, js/shadow-lines.js | The rival who learns you, pure (Node): habits, forgetting, the save's `shadow`, what their car does (`drive`), every line |
| js/shadow-drive.js | The same on the road (`camp.shadow`): watching, their car, the card, what the menus show |
| js/history.js | Each car's book and wear: entries (packed into one string), the drive waiting to be written (`Drive`), repair, words, meet remarks (pure, Node). `add(car, id, kind, ...)` writes a line, a new kind needs a line in `KINDS`, `words` and tools/history.mjs |
| js/history-ui.js | The story in the garage and under the car book page, and the repair button. Styles in dawn.css (`.hs-*`) |
| js/wear.js | Wear as a layer in a car's paint shader. Called from fitted.js `setParts(parts)` with `parts.wear`, which `career.worn(id)` adds; `{}` turns it off. Door shut lines per model are copied in `DOOR` |
| js/keys.js, js/keys-ui.js, keys.css | Which key does what (`ACTIONS`, `actionOf`, `assign`, saved on the device) and the words for keys (`nameOf`, `namesOf`); Node too. The screen under Settings |
| js/train.js, train.css | Last train: stations in order (`LINES`), the timetable (`Run`, pure), the event (`camp.train`), the line of stations on the HUD |
| js/districts/tracks.js | Its railway: `PLAN` (where the track runs, made by `tools/page/train.js PART=plan`), track, stations, train |
| js/slideboost.js | Slide boost, an option: `SlideBoost` (`camp.slideboost`): charge, push, the smoke's `tint`, where it is allowed, `used` (no best for that run). `STEPS` and `PUSH` hold the balance |
| js/gutter.js | The drains in the six hairpins of the pass: where they are, the hold on a car (`Hook`, after each physics step), what happens when it lets go (`tell`), Haruka's words (`LESSON`). Data and rules also in Node |
| js/districts/gutter.js | Their look, all in one place: GLSL drawn into the pass's road surface (`SURFACE`, `WET`) and the studs |
| js/openrace.js | Races with no set road (events with `open`, `checks`, `free`): ways over junctions, `solve`, a track per rival, the follower, the player's lights and guidance. A subclass of `CityRace` |
| js/openlights.js | The lights on the checkpoints |
| js/seasons.js | Seasons: which one, how they turn while you drive (`LONG`, `TURN`, `shares`), what it costs in grip (`wetOf`, `Seasons.wet`), falling things and uniforms per frame, snow tyres' price. `camp.seasons`; `force(s)` or `shot({season})` for tests |
| js/districts/avenue.js | The ginkgo avenue on Yasukuni-dori, hidden without a season |
| js/jumpin.js, js/jumpin-lines.js | Jump into traffic, pure (Node): the kinds of car and their specs, tasks, `Run` (the four rules), pay, `cleanJumps`; the twelve drivers |
| js/jumpin-ui.js, jumpin.css | The same in the game (`camp.jump`): the rise, choosing, the borrowed car in the hero's place (`E.lend`), the way there, handing the car back, what stands on the screen |
| js/meet.js, meet.css | The car meets: `PLACES` (a place is data: where, who may come, talk, praise, camera, scene), walking round, offers, screens. Shiokaze Parking is `BAY` here. `camp.meet`; push to `camp.meet.offers` to add a button on a rival's car |
| js/meet-roof.js | The meet on the roof of Hoshimi Parking: `ROOF` (its data, people, talk and scene) |
| js/hearing.js | What is heard of a car among downtown's buildings: `hear` (level, side, walls) and `glow` (pure, Node) |
| js/legend.js | Follow the sound: the car, its keeper and lines, its nights and way about, the save (`cleanLegend`), pure (Node) |
| js/legend-world.js, legend.css | The same in the game (`camp.legend`): the car, his shutter, sound, glow, offer and cards |
| js/road.js | Road surface shader, tunnels, lamp posts |
| js/cams.js | Ten cameras, in road space |
| js/districts/*.js | The three districts (big files: grep, read by range) |
| js/music.js | Six tunes, engine, tyres, effects |
| js/finds.js | Barn finds, pure data and rules: the six finds, rumour pacing, restoring steps and their money. `modelOf(carId)` is the model of any car (a found car has its own id, `find-<model>`) |
| js/myths.js, js/mythcars.js, js/myths-ui.js | The three cars nobody sells (YY, ZZ): data, trials, rating and modifications (no DOM); bodies and `KIT`; the Legends and Extreme mods screens |
| js/finds-world.js, js/finds-look.js, js/finds-ui.js, finds.css | Their places at the kerb and the reveal; the dust, rust, primer and interior light on the car; rumour card, Rumours page, restoring rows in the garage |
| js/stash.js, js/stash-world.js, js/stash-ui.js | Hidden parts that are not road legal: data, levels and rules; the props with a red lantern; the card, Rumours rows and Back room screen. Fitted parts are `state.cars[id].mods`, found ones `state.stash`; both only exist once there is something in them |
| js/harm.js | Damage of police cars, runaways and rivals, pure (Node): `PARTS`, `whole`, `health`, `strike` (a blow and where), `wear` (a part by itself), `settle` (what it does to the car), `bruise`, `sap` (your own car, `camp.harm`), `live` (loose steering, hot brakes, misfires, leaks), `keep` (Rewind's tape). The balance is at the top |
| js/bays.js, js/bays-world.js | Repair bays (`camp.bays`). Data and the crew's rules (Node): `BAYS`, `SLOW`, `TIME`; the signs, the light and the words on the road |
| js/mechanic.js | The mechanic (Node): `pack`, `unpack` (damage saved per car), `bill`, `towFee`, words. Screen `mechanic` and card `towed` in js/menu.js; `tow`, `stow`, `unstow` in js/campaign.js |
| js/kintsugi.js, js/kintsugi-ui.js, kintsugi.css | The gold tree: `NODES`, `LINKS`, `effects` (becomes `camp.harm.kin`), scars and the save `state.kintsugi` (pure, Node); the bowl. Earned through `camp.scar(key)` |
| js/guard.js | Tougher parts as data (Node): `GUARDS`, prices, weight, `shares` (how much of a blow gets through, `harm.guard`). Saved as `state.cars[id].guard` |
| js/guard.js | Now also the on-board gear (`GEAR_IDS`, `helps`, `says`, `gear(car)`): bought like tougher parts, but it eases what damage does instead of keeping it out. Becomes `camp.harm.gear` in `fit` |
| js/warnlamps.js, warnlamps.css | Warning lamps and the repair kit's button on the HUD: `LAMPS` (when each is amber, red, acting), `symbol`, `symbolOf(part)` for menus, `warnings(camp)` |
| js/takedown.js | Takedowns: the push, the spin, fans and nitro, the slow shot and its camera. `camp.takedown` |
| js/clash.js | Rivals on the loop hitting traffic and each other, and what it does to the driver |
| js/stamps.js, js/stamps-ui.js, stamps.css | The stamp book: the sixty rules, pages, pay and save (pure, Node); seals, the screen, and `camp.stamps`, the line on the road |
| js/cats.js | Lucky cats, pure (Node too): the thirty places, pay, `take`, `cleanCats`, `pawNear` |
| js/cats-world.js | The cat and its settings built in code, the pooled mesh and light (`camp.cats`), finding, the gold cat (`shelf`, called by workshop.js). The paw and the map pins are in gps.js |
| js/lot.js | The second-hand cars as data: `LOT_IDS`, cars, swaps, `LOT_FROM` (chapter), `LOT_SAYS`, book goals, their three events |
| js/chase.js | The chase as plain events, pure (Node): `createWire` (`camp.police.wire`: `tell`, `listen`, `begin`, `next`, `patrol`, `frame`, `finish`), `order` (the grammar), `createReport`, `rows`, `cleanChase`, `keep` (the bests in `state.chase`) |
| js/police-lines.js, js/police-radio.js | Everything the police say (`LINES`, `UNITS`, `ROADS`); which line, when and for how long, pure (Node): `createScanner`, `RANK`, `colourOf`, `fill`, `WORST` (the longest words a line must hold) |
| js/chase-ui.js, chase.css | The same in the game (`camp.chase`): the line, the report card, sparks at a blow, the held touch on the Heat box, `chaseFacts` and `chaseRecords` for menu.js |
| js/places.js | Every place of the map: `PLACES`, `farOf(di)` (its road, or null in the city), `isFar`, `lonely`, `homeRoad`, `apart`. Pure |
| js/farroad.js | A road of the big map as maths (Node): `farRoad({line, climb, zero, lanes, shut})` gives path, `half`, `lanes`, `laneAt`, `walls`, `grade`, `mirror` |
| js/chuodo.js, js/districts/chuodo.js | The Chuo Expressway: its line, height and lanes; its land, signs, houses and the closed end |
| js/districts/far.js | Builds any far place a piece at a time: road, barriers, lamps, land, sign bridges (`farSteps`, `gantry`, `board`) |
| js/fartraffic.js | Traffic on a far road: any number of lanes, overtaking, lanes that end, the queue at a shut end |
| js/worlds.js | `E.places`: when a far place is begun (`leadOf`), a few milliseconds a frame (`tend`), `drop` gives everything back, `prime` readies its shaders when the campaign opens |
| js/cars/index.js, js/cars/*.js | One line and one file for each car that can be bought. A record: `id`, `no` (its place in every list), `group`, `from`, `stats` (its CAR_STATS row), `swap`, `book`, `hull`, `roof`, `setup`, `door`, `mirror`, `parts` (where bought parts go), `wing`, `lamps`, and for a car past the seven `body(kit)`, `cabin(tools)`, `events(o)`, `says`, `tag`. No imports, so Node reads them too |
| js/carlist.js | The registry: `RECORDS`, `recordOf`, `FIRST_IDS`, `EXTRA_IDS`, `BUY_IDS`, `GROUPS`, `groupOf`, `fromOf`, `inGroup`, `shapeOf`, `rows(key)` (one field of every record as a table) |
| js/lot.js | Now only the old names over the registry: `LOT_IDS`, `isLot`, `isUsed`, `LOT_FROM`, `LOT_SAYS`, `lotEvents`, and what career.js, proto.js and carbook.js fill their tables with |
| js/dealer.js | The dealer's groups: `grouped({ h, open, owns, pick, line })` gives the row of group names and the rows of the open group. The row of one car is still made in js/menu.js (`carLine`) |
| js/voices.js | Engine voices as data: `VOICES`, read by `engineRig` in js/music.js; `UNHEARD` names the ones no car has yet |
| js/testdrive.js, testdrive.css | Test drives from the dealer (`camp.tdrive`): start, clock, the salesman's lines, giving your car back |
| js/dyno.js, js/dyno-ui.js, dyno.css | The dyno: figures from drive.js (pure, Node); the print-out screen |
| js/sell.js | Selling a car: price, who may be sold, the save's `sold` (pure, Node) |
| js/zones.js | The sixteen zones, stars, pay, the save's `zones`, the judge of a try. Pure (Node) |
| js/zones-world.js, zones.css | The gates (built per district on first use), the HUD line, `camp.zones`, the rows in Records |
| js/school.js | The driving school, pure (Node): `LICENCES`, `TESTS` (where, steps, medal times), `lay` (cones and steps on the road), `Run` (clock, cones, gates, boxes, the ways to fail), `award`, `cleanSchool`, the prize paints |
| js/school-ui.js, school.css | The same in the game (`camp.school`): its sign, the school's car, cones that fly, boxes and lights, the step while a test is on, the HUD, its screens (`school`, `schoolresult`, `schoolpause`) and the licence cards |
| js/cups.js | Night cups, pure (Node): `CUPS` (rounds, field, pay, `base`: how strong the field is), `FORM`, `skills`, `times` for rounds against the clock (`CLOCK`), `raceFor` (the event of the next round), `settle`, `cleanCup`, `cleanCups` |
| js/cups-ui.js, cups.css | The same in the game (`camp.cup`): starting and ending a round, leaving, the screens, road pictures, the cup in 2D and on the shelf (`shelf`, called by js/workshop.js) |
| js/cup-faces.js | The fifteen rivals' portraits, from the parts of js/taxi-faces.js |
| js/cars/kamome.js, js/cars/kirara.js, js/cars/fubuki.js | The three new cars of part B, each a record with its body, wheels, cabin and event |
| js/fleet.js | `open: true` in a car's spec: no roof, no glass behind the screen (hero, rival and lining); `wingMirror: z` in a spec: mirrors on stalks on the front wings (`mirrorAt(S, c)`) |
| js/interiors.js | A car's cabin is also handed `collar`, `eyeVent`, `round` and `stripe` |
| js/wanted.js, js/wanted-lines.js | Bounty and wanted level, pure (Node): `bountyOf`, `LEVELS`, `PRIZES`, `toolOf` (your tool at your level), `bank` (a chase into `state.wanted`), `board`, `others`, `cleanWanted`, `BOXES` (the police boxes); the rivals' two lines each for the board |
| js/wanted-ui.js | The lines under the report card, Records, the board and the tools' rows at the bar |
| js/wanted-world.js | The two police boxes and their notice boards (`camp.chase.boxes`): `raise`, `step`, `shows`, `picture` |
| js/wangan.js | The Wangan line as data (Node too): `PLACE` (where everything stands, by metres from the city), `ISLE` (the toll islands), `LINK` (the slip road from Odaiba), the road itself from `farRoad` |
| js/districts/wangan.js | What stands along it, each piece a generator that builds a little a frame: `first` (every sign drawn once), `part(ctx, a, b)` (calls the pieces for a stretch), `planes` (four from a pool), `done` (slip road end, what is hidden when far off). `DRESS` is what js/districts/far.js is given |
| js/hotrace.js | Hot pursuit races (events with `hot`): `HotRace` (`camp.hot`), in place of `Police.step` while one runs: joining, whom each car goes for (`cost`), rivals stopped, road blocks (`layout`, `raise`, `cross`), how the field follows you (`band`), its words, its tape (`keep`) |
| js/ramps.js `link`, js/onramps.js | A slip road may now join two worlds: an exit on one road and an entry on another that share one covered bend (`X.far`). The four in the city are `RAMPS.filter(x => !x.far)` |
| js/cars/inazuma.js, js/cars/miyabi.js, js/cars/yadokari.js | The three new cars of part C, each a record with its body, wheels, cabin and event |
| js/fleet.js | `tall` in a car's record (metres) becomes `h.tall` of the built car: js/main.js hands it to the cameras as it does a borrowed lorry's |
| js/cars/tempesta.js, js/cars/falkner.js, js/cars/stallion.js | The three imports of part D, each a record with its body, wheels, cabin and event |
| js/drive.js | `spec.rearward` (0 to 1, the Falkner alone; `rearward` in a record's `stats`, handed on by `specOf` in js/career.js): weight behind the back wheels. In `Body.sub` it puts more load on the back tyres and lets them go when the gas is lifted in a bend. No state of its own |
| js/daikoku.js | Daikoku pier as data and maths (Node too): one line from the first covered bend to the second, cut into the road `daikoku` and its slip roads `daikoku-off`, `-down`, `-up`, `-on`; `SPOT` (where everything stands), `GATES`, height, walls, `rise` (the camera on the way down), `beside` (the Wangan's walls where the lanes open), `edgeAt`, `laneAt` |
| js/districts/daikoku.js | Its look, each piece a generator that builds a little a frame; `upThere` is the two lanes up on the Wangan, built with the Wangan's last part |
| js/meet-daikoku.js | The meet: data, people, talk, scene, the rows of parked cars (`lowCar`, one mesh) |
| js/gymkhana.js | Gates of cones (`camp.gym`, events with `gates`): `Judge` (pure, Node too: gates, cones, `fine`), the cones, those knocked over, the two posts of light at the next gate |
| js/cars/tengu.js, js/cars/oni.js, js/cars/mame.js | The three cars of part E, each a record with its body, wheels, cabin and event |
| js/fitted.js | `deck` in a record's `parts`, for a car with `mid`: where the bought engine scoop and turbo slats go, `scoop: [z, length, half width, height, on the roof]`, `slats: [x, z, width, length]`. Without it they stand where they did |
| js/tactics.js | What the police do together in a free roam chase (`camp.police.tactics`): the heavy unit head-on (`head`), the rolling block (`roll`), the push at the rear corner (`corner`, `lean`), the helicopter's strip (`drop`), room for them in the pack, what the Heat box says meanwhile. The balance is at the top: `COMMIT`, `WAIT`, `AGAIN`, `BREATH` |
| js/squad-heavy.js | Models of the heavy unit (kind 4) and the white bike with its rider (kind 5), who leans by `turn` in the pose |
| js/haulers.js | The five models, made with the tools of js/cars.js (`all.night`), built when the campaign starts (`E.haulers()`) |
| js/mix.js | Who drives where: `RULES`, `SHARE`, `allowed`, and `Mix` (`camp.mix`): `wear` before a car appears, `bare` when it leaves, `follow` through a tunnel, `plain` for everybody as before |
| js/tama.js | The Tama valley as data and maths (Node too): its line by named corners, height, width, short tunnels, `PLACE` (where everything stands), who may drive in, the crossing's place and its clock in an event (`road.tick`, `road.halt`) |
| js/levelcrossing.js | A level crossing with a late train, pure (Node): `Crossing`: bell, bars, train, who must wait |
| js/districts/tama-land.js | The valley's ground as a function (`ground`), its meshes, water, woods, fields |
| js/districts/tama.js | What stands along it, each piece a generator that builds a little a frame: village, dam, bridge, tunnels, signs, lay-bys |
| js/districts/tama-rail.js | The railway, the crossing and the train as models |
| js/placecard.js, placecard.css | The name of a place of the big map on the way in (`camp.card`) |
| js/hideouts.js | Hiding places and falling things as data and rules (Node too): `PLACES`, `THINGS`, the numbers (`SEARCH`, `LOOK`, `WAIT`, `BEHIND`, `HOLD`), `walls` of a place, `solid`, `round` (what a car of the traffic does about a fallen thing), the save |
| js/hideouts-world.js | The same in the game (`camp.hideouts`): opened and shut with the slip roads (`set`), whose walls count (`near`), hidden or not (`safe`, `look`), the hint, the fall, the wait at the garage door (`siege`, `post`), a new night (`night`) |
| js/hideouts-look.js | Their look: `LOOKS` per place, `FALLS` per thing, one sheet of signs |
| js/shonan.js | The Shonan coast as data and maths (Node too): its line, height and width, `PLACE` (where everything stands), the track and its halts, `LOOK`, when the train is called |
| js/coasttrain.js | The green train, pure (Node): `CoastTrain`: calls, halts, doors, company for whoever drives beside it, `due` for a timetable |
| js/districts/shonan-land.js | Shore and hills as cross-sections, surf, open sea, island, lighthouse, the sky of the place (`buildSky`), plants, far lights (`stars`) |
| js/districts/shonan.js | What stands along it, each piece a generator that builds a little a frame: railway, halts, houses, diner, harbour, hotel, bridge, inns, lookout, closed mountain road, the moving train |
| js/patrol.js | Now also `LONER`, `CALL`, `JOIN`: the rules of an event's `duty`; `dress` puts you into the police car; `FINE`: seconds for a touch |
| js/patrolrace.js | `Raid`: a pursuit race with you in the police car (a `HotRace` with other rules): who races (`RACERS`), stopping, the extra road block you call, the words |
| js/siren.js | Who has a siren on (`listen`, once a step) and what a car of the traffic does about it (`giveWay`, `crossing`). Asked by js/campaign.js and js/city.js |
| js/force.js | Now also the rank: `RANKS`, `POINTS`, `rank`, `TOOL_AT`, `brings`; `better(tool, state, rank, id)` |
| js/kurokami.js | Mt Kurokami as data and maths (Node too): its line, height, `PLACE` (where everything stands), snow (`road.snow`, `drift`), the way in (`WAYIN`), `COAST` for the later join |
| js/turnoff.js | A side road that leaves the middle of a far road (`way` in js/places.js), pure (Node): `turnoff({main, at, side})`: its line, the mouth with rounded corners, walls of both roads there, `pass` (from one road's metres to the other's) |
| js/districts/kurokami.js | What stands along it, each piece a generator that builds a little a frame: gate, town, bath, bridge, look-out, summit |
| js/districts/kurokami-land.js | Its ground as a function (`land`), woods, grass, snow, river, steam, falling flakes |
| js/districts/kurokami-way.js | The turn-off's look, built with the Tama valley: mouth, signs, tunnel in the hill |
| js/passdrive.js | `duelRoad(di)`: a duel now runs on the pass or on any far road with `narrow` |
| js/passchase.js | The chase down the pass (events with `hot.hill`): `Down`, a `HotRace` with the numbers of a road with one lane each way: `WAITS`, `block`, who does what (`send`), the push in a hairpin (`corner`), its words. The balance is at the top |
| js/hotrace.js | Now also what a race on another road may change: `spot`, `plan`, `stock`, `crew`, `dir`, `roads`, `pathOf`, `beyond`, `pin` (what counts as stopped), `mine` and `orders` (the lists for the tape) |
| js/pursuit.js | Now also a `Chaser` on Tsukimi Pass: `KEEP` (places across it), `brim` (how far out it may drive: rail and drains), the hill, walls of js/passroad.js, `order.fix` (a place across the road it must keep to; 99 for none) |
| js/shibuya.js | Shibuya as data and maths (Node too): its line, height and width, `PLACE` (where everything stands), `LINK` (the slip road from Shinjuku), where the wet mirror is on, camera limits, `LOOK` |
| js/districts/shibuya.js | What stands along it, each piece a generator that builds a little a frame: avenue, Harajuku, station, crossing, railway, Dogenzaka, hotels, Yamate-dori |
| js/districts/shibuya-town.js | The parts it is made of: `house`, side lanes, big houses, trees, people |
| js/districts/shibuya-paint.js | Everything painted: shops, names, signs, posters on one sheet; the eight pictures of the screens and their slow change (`STAND`, `OVER`) |
| js/mason.js | `Mason`: a `Mesher` for places built while driving. Same calls, same result, but it writes into typed arrays used again and again, so there is little garbage |
| js/skyline.js | The way between the Shonan coast and Mt Kurokami as data and maths (Node too): `SEASIDE` and `SNOWSIDE` (both from js/turnoff.js), how far it is to the change of world, the level crossing (`crossing`, `BARS`, `U0`) |
| js/districts/skyline.js | What both ends share: `sideRoad` (asphalt, kerbs or banks, tunnel, poles, lamps, boards, tall signs), `blocks`, `paintCrossing`, `barriers` (bars, lamps and bell of the crossing). Called by `mountain` in js/districts/shonan.js and `coast` in js/districts/kurokami.js |
| js/turnoff.js | Now also `round` (radius of the corners), `level` (metres level before the climb), `flip` (metres grow towards the mouth), `swing` (chase and far camera may stand over the mouth); `across`, `place`, `reach`, `frame`, `clear`, `bars` |
| js/mason.js | `Mason` and `Yard`: a `Mesher` and `Chunks` (js/kit.js) for places built while driving, straight into typed arrays that are used again; `Sheet`: the same for land and stone walls; `tidy`. All far places use them; the city still uses `Mesher` |
| js/districts/ramps.js | Now also `carving` and `hollowing`: `carve` and `hollow` a little at a time (generators) |
| js/damagelook.js, js/damagelook-ui.js, damagelook.css | How the charts and bars look and when the bars show: `CHOICES`, `look`, `choose` (kept in the browser); the screen `damage` under Settings; one block of styles per look, after damagechart.css |
| js/damagechart.js, damagechart.css | The damage charts: `createDamage` (`camp.damage`: whom they are about, reads `harm` only; `HOLD`: how long they stay), `createDamageChart` (`.hud-harm`, your own car `.hud-harm.own`), `createHealthBars` (the small bars over the cars) |
| js/damageplan.js | Its drawing and numbers, pure (Node): `PARTS`, `level`, `health`, `drawing` (paths of a car from above by part), the police cars' plans |
| js/hills.js | Downtown's hills as data and maths (Node too): `HILLS` (knots per street), `hill(x, z)` the ground anywhere in the city, `stand(g, x, z, h)` a car on it, `bumpy`, `level` (builds the city as if it were flat), `Crest` (`camp.crest`: a car that leaves the road) |
| js/districts/grid.js | Now also `Lifted`, the `Mesher` of downtown: a house stands level, what stands out from it below 2.6 m follows the slope, the street layer (`soft`) follows it point by point |
| js/asakusa.js | Asakusa as data and maths (Node too): its line, height and width, `PLACE` (where everything stands), the river (`riverAt`, `RIVER`, `WATER`), `SITE` (the slip road from Harumi-dori), `lanternNight` |
| js/districts/asakusa.js | What stands along it, each piece a generator that builds a little a frame: Mukojima, lanes, avenue, gate, shops, temple, tower, lanterns |
| js/districts/asakusa-town.js | The parts it is made of: houses, shops, gate, hall, pagoda, bath, boats, trees |
| js/districts/asakusa-river.js | Water, quays, terraces, the three bridges, boats, floating lanterns |
| js/districts/asakusa-paint.js | Everything painted: shutters, names, signs, the gate's guardians, leaves, on one sheet |
| js/upgrades.js | Quick upgrades: `offers(career, id)` (best next part, next class, all the money, parts in store), `fit` pays for a set. Pure (Node). The block on the Tune screen: `quickUpgrades` in js/menu.js |
| js/classfit.js | Quick downgrade: `stages(career, id)` (the strongest set of owned parts for each class), `setFor` an event's class, `wear` fits it. Pure (Node). `lapOf` is the measure: the loop and ten blocks of streets. The buttons: `quickDowngrade` and the event card in js/menu.js |
| js/rules.js | House rules (掟) and the pay rate (歩合), `camp.house`: `RULES` (every option with its per cent), `COUNTS` (where a rule counts), `rate(set, at)`, `pay(yen, pct)`, `PACE` (rivals), `shut()` (why they are locked now), `choose`; `force` for tests. The sums are pure (Node). Saved as `state.rules`, only what is not standard |
| js/rules-ui.js, rules.css | Its screen `rules`, opened from Settings, and the rate on an event's card and the results |
| js/dents.js | Damage you can see (`camp.dents`): a layer in the car's shader (creased, scraped bodywork, dead lamps, tyres gone), the pose of the wheels, smoke and sparks. Only reads `harm`. The balance is at the top Also cracked and missing glass (`web`), bumpers and bonnet that come loose (`Piece`), steam, flames, and what is heard (`sound`, played by `wreckRig` in js/music.js) |
| js/spills.js | Oil, coolant and fuel on the road: one ring of quads, one draw call, made by js/fx.js (`fx.spills`), fed by `leaks` in js/dents.js. `drop`, `pool` (a puddle that grows) |
| js/chains.js | The skill chain's rules, pure (Node): `KINDS` (what counts as a different move), `multOf`, `TIERS`, `Moves` (`camp.moves`: the moves that take more than one step) |
| js/chain-ui.js, chain.css | How it looks: `createChainHud` (the panel, made by js/menu.js), `createChainShow` (`camp.chain`: light on the road, colour of the trails, gleam at the edge) |
| js/dares.js, js/dares-ui.js | Dares: `KINDS` (where each fits, what it asks, its clock), pay, save, pure (Node); when one comes up, the line `#dare` (`camp.dares`, `force({k, level})` for tests) |
| js/sway.js | How bodies move on their springs, campaign only, looks only: `tune` (a car's springs), `Body` (your car, pure), `Nod` and `short` (everybody else), `hang` (wheels in the air), `Sway` (`camp.sway`: `step` after each step of the drive, `frame` once a frame). The balance is at the top |
| js/headshadow.js | Shadows from your headlamps (`pipe.heads`): `SHADE` (what headLight() in kit.js asks, and the campaign's beam `headBeam`), `HeadShadow.frame` once a frame before all else, `ready` (shaders of a new place), the balance at the top (`LAMPS`, `BULB`, `DARK`, `CARS`, `SIZES`) |
| js/real.js | Real handling, pure (Node): `Real` (`camp.real`, on the player's body as `body.real` while the rule is on): `hold` (loads and grip), `push` (engine), `stop` (brakes), `side`, `work` (heat and wear), `mark` (what each wheel leaves), `begin`, `leave`, `keep`. The balance is at the top |
| js/real-ui.js, real.css | What is seen and heard of it (`camp.feel`): the discs, `four` for js/fx.js, the sounds, the display |
| js/puddles.js | Puddles, pure (Node): `lay(id)` the table of a road, `depth`, `Puddles` (`camp.puddles`: `fill`, `set`, `step`, `wheels`, `feel` for js/drive.js). The balance is in the constants above the class |
| js/poolshape.js | The shape of a puddle in numbers and in GLSL side by side, how the water looks, `pooled` (every road surface passes through it) |
| js/splash.js | What is seen and heard (`camp.splash`): switches the shader part on and off (`live`), sheets, drops, mist, wakes, windscreen, sound; `SPRAY` per level of picture quality |
| js/fuel.js | Fuel as data and rules, pure (Node): `STATIONS`, `CHAINS`, `tankOf`, `burn`, prices, `walls` of a forecourt, the save (`levelOf`, `setLevel`, `cleanFuel`), `nearest`, `LINES`. The balance is at the top: `LOW`, `LIMP`, `CHASE`, `CAN`, `FILL` |
| js/fuel-look.js | Their look: the station, its ground (a road material with the canopy's light in it), pole, people, can, what is cut out of the city for them |
| js/fuel-world.js | The same in the game (`camp.fuel`): `SITE` (how each fits its place), raising them, serving, use, the empty tank (`input`), the can, `hud` |
| js/fuel-ui.js, fuel.css | The gauge by the speed, the pump's display with the attendant's words, the pump sign for the maps |
| js/club.js | House mode, pure (Node): ten medals open it (`NEED`), its switches in the save (`state.club`, only what differs). Called "club" in the code because `camp.house` is the house rules |
| js/club-look.js | Its picture: the pieces of shader that render.js puts into the last pass behind `#ifdef HOUSE`, the trails (`echoPass`), the lasers. Made when first switched on |
| js/club-ui.js, club.css | `camp.club`: `frame` once a frame (`look` for the pipeline, `trip` 0 to 1 while nitro burns, `trail` for fx.js), being told that it is open, the screen `club` under Settings |
| js/perks.js | The effects skills, crew, cars, garage and name may give, with the limit of all together: `EFFECTS`, `sum`, `say`. Asked as `camp.perk(id)` (0 in an event) or `career.perk(id)` |
| js/rise.js, js/rise-ui.js, rise.css | Your rise: the seven parts joined. Save (`state.rise.<part>`, `part`), prize paints 15 to 18; in the game `camp.rise` (`hear`, `say`, `keep`), `race` for a race made on the fly (`ev.rise`, never in `EVENTS`), the screen with seven cards, results |
| js/skills.js | Driver level and skills, pure (Node): `TREES`, `NODES`, `XP` and `worth` (what brings how much), `learn`, `forget`, `seed` (an older save's level), `perks`. The balance is at the top |
| js/skills-ui.js, skills.css | The trees (`place`: where a lamp hangs in each of the three shapes), the card, and the road: driver points, a new level, what a rewind takes back |
| js/turf.js | Take over Tokyo, pure (Node): `AREAS` (neighbours, gift, crew and their lines, races, boss), `FINAL`, `areaAt(di, road, s)`, `hit` (a deed) and `undo`, `inReach`, `night` (rent and raids), `raceOf`, `settle` (the only place that pays), `clean`. The balance is at the top and in `SKILL` |
| js/turf-crests.js | The thirteen crews' crests and your eight, as paths: `crest` for the page, `stamp` for a canvas |
| js/turf-ui.js, turf.css | The map, the cards, the screen before a boss, your crest, the picture on the result; what is said on the road |
| js/turf-world.js | The seven boards along the roads: `SPOTS` |
| js/crew.js | Your crew as data and rules, pure (Node): `PEOPLE` (move, effects, favour, race), `MOVES`, `KINDS` of favours, `join`, `seat`, `ride`, `count`, `finish`, `story`, `perks`, the save |
| js/crew-lines.js | Everything they say |
| js/crew-road.js | The road (`camp.rise.parts.crew`): the key, the button `#crewb`, `START` and `STEP` of the six moves, `Mate` (their car, a `Chaser` nothing can hurt), favours counted while driving |
| js/crew-ui.js, crew.css | The card, the four seats, a page for each, the race for a friend |
| js/crew-faces.js | Portraits: js/cup-faces.js and four more |
| js/mastery.js | Car mastery, pure (Node): `CARS` (effects, likes, horn, words, last test of each), `AT`, `GAIN`, `UNIT` (the balance), `learn`, `choose`, `master`, `judge`, `perks`, `SETS`, `testOf`, `frameOf`, the save |
| js/mastery-ui.js, mastery.css | The same in the game (`camp.rise.parts.mastery`): what teaches the car, the sound, the result; the shelf and its photographs (`shoot`), `masteryLine` for garage and dealer, `testFor` and `timeFor` (the seconds asked for) |
| js/home.js | Your own garage, pure (Node): `STEPS`, `THINGS` (price, step, effect, words), `LOOKS`, buying, which cars stand in it (`parked`, `bringIn`), the save (`clean`), `news` |
| js/home-ui.js, home.css | Its screen: six tabs over the place, laid out with the police garage's styles (`.dp-*`), and the line on the road |
| js/home/den.js | The place (`camp.den`, a `Workshop` of its own): `show({view, item, tier, looks})`, cars, camera, lamps, train, the cards' pictures (`photo`) |
| js/home/plan.js | Where everything stands for each step, pure (Node): arches, bays, `SIZE` and place of each thing |
| js/home/{shell,things,trophies,floor,paint,photo}.js | Vaults, walls and lamps; the twenty things; the wall of what you won; the floor's shader with its mirror; everything painted; a picture of one object for a card |
| js/rep.js, js/rep-lines.js, js/rep-ui.js, rep.css | Your name: four ways to be known, ranks, invitations, fame (pure, Node); what rivals say; the screen and the road |
| js/again.js, js/again-ui.js, again.css | Another night, the story again with all you own (pure, Node); beginning, the copy of the save, its screen |
| js/clubnights.js | The house campaign, pure (Node): `FLOORS` with their nights, `TINTS`, `SHOWS`, what is won (`hasSong`, `hasTint`, `hasShow`), `settle`, `Set_` (one night: people, clock, stars). Saved as `state.club.nights` |
| js/gig.js, gig.css | A night on the road (`camp.gig`): the floor on the HUD, start, end, `result` for the screen `clubresult` |
| js/club-screen.js, js/clubrooms.js, js/sleeves.js | The screens `club` and `clubresult`; the drawn floors; the covers of the records |
| js/flow.js, js/flow-ui.js, flow.css | Flow state (`camp.flow`, `k` 0 to 1 for the picture): rules and the automatic driver (Node too); charging, the meter, handing the car over |
| js/clubtunes.js | The house songs, `mode: 'house'`, played by `playHouse` in js/music.js. `acid` is a line of sixteen steps |

## Things that bite
- `camp.house` is the house rules, `camp.club` is house mode.
- Whoever lists house songs asks `radio.has(title)`: a record not won yet must not be played or hearted, but for the night that gives it.
- While `camp.gig.on` or `camp.flow.on`, `camp.idle` is false. A new colour or show needs its shader in js/club-look.js as well as its line in js/clubnights.js.
- A station with `club: true` is on the dial only when `radio.heard(station)` says so: ask it wherever stations are listed. A list may be empty for a save that has not opened house mode.
- Casual mode draws with `pipe.fin`, house mode with `pipe.house`: one text, one set of values, another define. Anything for house mode in that shader goes behind `#ifdef HOUSE`.
- Whatever house mode builds while driving goes through `aside()` (js/seasons.js), or the traffic's chance moves: `page/club.js PART=drive` shows it.
- With house mode on, races and menus play house (`raceMusic` in js/main.js), and a house station is left alone.
- `state.cars[id].harm` is a car's damage from free roam, `camp.harm` that of the car on the road. `stow` writes it (free roam only), `unstow(id)` puts it on. Something that ends an event or changes the car goes through `roam` or `fit`, or damage from an event reaches the save.
- What a gold seam does goes through `harm.kin`, only on your own car, and must do nothing for a sound one. A new effect needs a field in `effects` (js/kintsugi.js) and its reader; a new counter of the damage goes into `keep` (js/harm.js).
- The damper, shaft, tank and wires of a `harm` act only in `live`: rivals and police have the numbers but feel nothing.
- `career.repair(id)` is wear (js/history.js), `career.fixParts(id, parts)` is damage.
- A test that drives in free roam can now be towed: stub `C.E.towed` and set `C.towing = false`, as tools/page/police.js does.
- `PARTS` in js/harm.js is the order of the damage a cup keeps (`state.cup.harm`): add new parts at the end only, and `cleanCup` drops an older list.
- Two threads added characters to the `jp` string at the same place: keep both when merging.
- Under `?dev` `S.camp` is false until `D.startCampaign()`: without it a still looks as if every car drove towards higher `s`.
- Money the player earns by driving goes through `rules.pay(yen, career.payPct(at))`, `at` being the event, `'road'` or `'battle'`; show the same sum before it is earned. Not through it: taxi, driving school, tonight's list, finds, cats, stamps, sales, agreed stakes. Fans, medals and bests never change with the rate.
- `camp.rules(dt)` is a method (how an event ends): the house rules are `camp.house`.
- A house rule that depends on where the player looks or shifts (`gears`, `view`) is lost for an event in `step` of js/rules.js. The number of cars on any road goes through `camp.house.busy(dens)`, the police of the open road through `camp.house.law`.
- `camp.manual` is one of the house rules and is saved. Setting it in a test writes `state.rules`.
- A new way of being busy in free roam needs a line in `shut()` of js/rules.js, or the rules can be changed in the middle of it.
- A new kind of race against somebody must be right in `paced()` (js/rules.js): it says both whether the rivals' rule moves them and whether it pays. Whoever is moved by something else than `r.pace` needs `camp.house.pace(ev)` there.
- `camp.wide` says whether the new moves and the multiplier for variety count: free roam, no battle. A new move must stay behind it, because `feat(..., true)` fills the nitro and events are balanced without.
- A new chain move needs a line in `KINDS` (js/chains.js, at the end); a number in `Moves` that changes what is paid goes into `KEPT`, or a rewind counts it twice.
- `camp.chained` is how the last chain ended; the panel and the road read it. Under `?dev` dares come only after `camp.dares.force()`.
- Traffic drives at 72 km/h at most and a slipstream needs 80: nobody can sit behind it for long. Keep that in mind for dares.
- `s` of a light trail's vertex (js/fx.js) holds 32768 more for the player's own, which take the chain's colour.
- Menu colours: write `var(--ui-row, #2b2340)` in the menu CSS, not the bare colour: styles/city.css sets them for `.cm[data-look]`, and a new screen gets them by itself.
- The deck is a panel (`body.panel`, button `#more`, key O), closed while driving. The HUD shows only what matters now: money and nitro fade when nothing changes (`.calm` in menu.js).
- `D.path`, `S.di` and `% 3` assume three districts in a ring. Casual mode needs that to stay true for 0 to 2.
- Downtown is `di` 3 (`DOWN`): `S.road` says which of its roads the car is on. It is not on the loop, so `G`, `local`, `loop`, `off` and `DEFS[3]` do not exist there. Use `camp.path` and `camp.road`.
- Downtown and the forks are built when the campaign starts, never in casual mode: `E.forks` is null before that. Forks open only in free roam, and have signs but nothing in the road: the lane you are in at the swap point picks the way.
- Traffic body and glow meshes end with parts for the campaign only (mirror glass, indicators, stop lamps), cut off by draw range in casual mode. Add new traffic parts there.
- Signs: never lay one surface a centimetre over another, they flicker at a distance. Draw the whole face as one picture. Sign modes 1, 5 and 8 are drawn a few centimetres nearer in depth (`VERT` in kit.js) and outside cameras have their near plane at 0.3 m (cams.js) for this; check new places with `tools/page/flicker.js`. No sign blinks at random.
- The centre barrier (`mid` groups) is hidden in campaign mode for every district, including those built later (`arrive()`).
- Menu fades block input and take time: `S.fade`, `hop`. Resume from a shop must go through `fade()`.
- Space and Enter must not trigger focused deck buttons while driving (driving keys blur them).
- `par` times come from `career.parFn` (a simulated reference car plus a traffic allowance), not from fixed numbers.
- `camp.idle` says whether something may start in free roam: ask it, and add a line there for anything new that keeps the player busy. In free roam `camp.rivals` holds the rivals out for a drive.
- Rival cars are built in `battle.ready()`, behind a fade. Never build one while driving: `camp.spare(car)` says whether one is free.
- Nothing in the garage is paid for on the first press: call `buy(what, price, run, opts)` in menu.js and put `payBar()` in the panel's foot. `parts` is what is fitted, `had` the better level still owned: value a car by `career.ownedParts`, rate it by `parts`.
- A save is replaced with `career.replace(saved)`, never by assigning over the state: some keys exist only when there is something in them.
- City runs are the events with `road`: `to` (a goal, any way there) or `limit` (seconds). `camp.free` is true in free roam and in them: forks are open, `gone` and `finish` are not used. With `course` (roads in order) only that way is open, and `route` keeps to it. Their `dist` is stored and `tools/net.mjs` checks it against the route.
- A `Mesher` is built once. Once the campaign has started, district geometry other than positions and indices cannot be read after the first draw, and a restored graphics context reloads the page.
- What the city has standing in a slip road's covered bend is taken out only while the player is in there (`hollow`, `dig`). It skips instanced meshes and whatever is added to a world later: run `tools/page/barriers.js WHERE=ramps` after building near one.
- A slip road's car is in `camp.ramps.cars`, not in `E.traffic`: nobody sees it unless told. The ring's traffic asks `ramps.kerb()`; at the foot of an exit the car joins the street's traffic at its stop line, before the crossing. Something new that keeps clear of traffic near a slip road must ask too.
- Something that adds fields to a `Chaser` or `Runner` (js/patrol.js) must not reuse a name the class has: `back`, `to`, `dodge`, `still` and others are its own, and nothing complains.
- Events with `late` (the hot pursuit pack) count for nothing: not the finale's tally, the dawn title or tonight's list.
- Events with `city` are street races (js/cityrace.js): they have `road`, `course`, `rounds` and `to` (the line), but are not city runs, so runs.js, tools/net.mjs and `onlyCarFor` skip them. They are closed to traffic; rivals there have not been balanced for any.
- Anything new that changes the drive (a field of the body, a rival, a traffic car, a counter that pays) must be added to
  `world` in js/rewind.js, or a rewind gives a different result. `tools/page/rewind.js PART=exact` shows it.
- Chance in `camp.traffic` and `camp.race` comes from Rewind's tape. Something called from inside them that draws only for
  show must be set aside, as fx and sounds are in the `Rewind` constructor.
- The first three tracks of `Music.TRACKS` are casual's, the next three are chosen by place in `raceMusic` and ending.js: add new tunes at the end, with `extra: true`, and put each on a station.
- The radio panel counts as an open menu through `actions.covered` (menu.js `isOpen`).
- `P.turn(n)` is asked by the scheduler before every step; the radio uses it to put on the next song. `P.tune(i, 'song')` has no tuning noise, `'join'` follows on in time.
- While `P.quiet` ("My own music", set only by `P.hush`) `P.start` starts no tune: ask `P.on`, never assume it after a start. Call `P.start` before `P.tune`, never after: a tune put on while the music is off stays silent.
- `play3` (station songs) takes `b.parts = { base, comp, lead, extra }`, all in when not set: meant for task 23. `play2` (race and menu) has its own intensity layers as before.
- Every instrument call in `step`, `play2` and `play3` (music.js) goes through `part(b, name)`: a new one must too, or it plays whatever the car does. With `b.parts` unset it is `b.I`. `b.parts` is now the leader's answer (bass, drums, brush, keys, guitar, tune, colour, solo), no longer `{ base, comp, lead, extra }`.
- A new one-shot sound in js/music.js goes through `b.once(...)`, with `b.own(...)` round every node made by hand (`G`, `F`, `P` and `osc` do it themselves). Without it finished notes stay in the graph and the work grows until the sound crackles and breaks off. Something that stays (a bus, a rig) must be made outside `once`.
- `groove.hit` is called from `camp.traffic` (near misses): it must draw no chance numbers. `row` and `idle` are on Rewind's tape.
- `P.band` is set every frame by `conduct()` in main.js; `leader.free` means the whole band from the next bar.
- A rival is out while `r.down > 0`; `r.wary` stays for the race. Both are in RIVAL in js/rewind.js. The slow shot sets `camp.pace` and a camera through `film` in main.js, as a replay does; a film replay comes first.
- A film shows only what `list` in js/replay.js records. Something new that moves or lights up during a race, duel, time trial,
  drag or jump must be added there and posed in `show`, or it stands still or is missing in the film.
- Watching sets `camp.mode` to `'replay'`. Anything in main.js that runs by mode must treat it like a menu.
- `Rig.update` takes `st.film(road, st)`: a camera given from outside. Keep it to `road()` so walls and roofs still hold.
- A new marker, building or find on a road: `tools/taxi.mjs` checks that taxi places stay 30 m clear of them.
- `camp.put` sends a passenger away (`taxi.moved`); a test that repositions during a ride uses `body.place`.
- Anything new that a ride measures goes into `keep` in js/taxi-ui.js, or a rewind leaves it behind.
- `P.duck(k)` turns the music alone down; never set the volume for an effect.
- `figures(cheer, lift)` in js/crowd.js is shared with the passenger.
- The local save has a `from` key (js/sync.js). `saves.put` keeps it; anything that writes `mayonaka.campaign` another way drops it and the next start asks "Which save?".
- A stored save is taken only if `Career` loses nothing of it (`keeps` in js/sync.js). A change that removes or lowers a saved field on loading makes a device refuse an older file as "newer": keep the field, or raise `v` and handle it.
- `#menus > .cm-screen` takes every pointer. The paint shop switches that off for itself so the car can be touched.
- The player's car is on layer 1: a raycaster needs `layers.enableAll()`.
- The menu's key handler swallows Enter before a text field sees it: the code field is in a form.
- A car's paint shader is patched only when it first gets a design. Change kit.js `alb=vC*uPaint;` and `wear` throws.
- Give a car its parts through `career.worn(id)`, or it loses its design.
- Events with `shadow` have `rivals: []`: their driver is not in `RIVALS`, so nothing else meets them. Code that reads
  `e.rivals[0]` for a duel must look at `e.shadow` first.
- A new habit or counter goes into `SEEN` in js/shadow-drive.js, or a rewind counts it twice.
- A change to how rivals or the player drive moves the balance: run `page/shadow.js` with both habits.
- Paints above `LOOK_MAX.paint` are prizes: 8 is the story's, 9 (`SHADOW_PAINT`) is theirs.
- What a drive counts for the book goes into `Drive` (in rewind's `counters`), never straight into the save while driving. `camp.written()` writes it.
- A car's look goes through `career.worn(id)`, or it shows no wear.
- js/wear.js goes in just before `vec3 spec,amb=` in the car material, the same anchor js/finds-look.js uses. Each puts itself before the anchor and keeps it, so layers stack in the order they were added. The paint layer (js/livery.js) goes in first, so wear lies on top. Wear reads `alb`, `gloss`, `mode` (7 paint; 0 black trim, scratches and scuffs only) and `vO`.
- Never compare `e.key` for a driving action and never write a key's letter in a text: add the action to `ACTIONS` in js/keys.js, read it with `actionOf(codeOf(e), 'camp' | 'casual')` and name it with `nameOf(id)`. A text that stays on screen listens for `keys-changed`.
- A new action needs a standard key that nothing read in the same place already has, or `clean` turns every changed setting down.
- A later build may give a new action a key that some player has chosen: the player's choice stays and the new action goes to a free key (`giveWay`).
- js/keys-ui.js adds its key listener as the file loads, so that it hears a key before menu.js does.
- A change to `PACE`, a line's `pace` or the parFn needs `PART=record` and tools/train-fit.mjs again, then the medals.
- After any change to a ring district's geometry run `tools/page.mjs OUT page/train.js PART=check`. If it fails run `PART=plan`
  and paste the plan into js/districts/tracks.js. A few metres in Shinjuku are laid by hand (`HAND` in the test).
- Slide boost's state is in `world` of js/rewind.js (`KEPT` in js/slideboost.js): a new field that changes the drive goes there.
- A new kind of event is without Slide boost until `allowed()` in js/slideboost.js names it.
- Smoke kinds 3, 4, 5 in js/fx.js are the three colours; `car()` takes `tint`.
- A gutter is paint in the road's shader, not geometry. road.js takes `def.puddle`, a line after its puddles, and `def.bare`, where neither snow nor leaves may lie: the drains use both.
- The `Hook`'s numbers are in rewind's `world` (`NUMS` of js/gutter.js): a new field there needs to be in that list.
- An open race's rivals each have their own line: use `cr.of(r)`, `cr.limOf(r)` and `cr.progress(r)`, never `cr.T`, for a rival.
- Events with `open` have no `city`, `course` or `to`. `keen` on the event is how strong its rivals are: after a change to handling or to these events, run `PART=rate`.
- A new downtown road or junction changes the ways: run `tools/openrace.mjs`.
- Under `?dev` there is no season unless one is chosen or forced, so that tests do not turn with the calendar.
- Two seasons can be there at once: `seasons.weigh()` gives the share of each, `seasons.now` only the stronger one. What must not jump asks `weigh()`. `seasons.turned()` is called when `now` changes on the road.
- Snow tyres that are owned are not always fitted: ask `camp.seasons.tyres`, never `car.snow`.
- `seasons.year = 2640` in a page test starts the turning year under `?dev` (autumn into winter); `null` stops it.
- `uSeason` all zero must stay exactly the old picture: every season branch in a shader goes behind `season()` or its own component.
- Foliage is tagged by adding 0.25 to its mode (`fx.z`): read modes with `Math.round`, never compare them for equality.
- Snow lies on anything that faces up and does not glow. A new interior needs `SHELTER` (as in js/districts/garage.js).
- Something built for the seasons goes through `aside()`: three.js draws names from `Math.random`, and the traffic's chance must not move.
- An event's road wetness is `wetOf(e)`, not `e.rain` (par times, gold ghosts, city runs, tools/ghost.mjs).
- While `camp.jump.on`, `Campaign.update` does nothing but `jump.step`, with `mode` still `'roam'`. Something new that should go on
  meanwhile (weather, traffic) needs a line there; something that counts for the player's car must not.
- `camp.put` ends a jump at once, unless jumpin-ui.js itself is moving the car.
- `camp.fit()` does nothing during a jump: `fit(true)` gives the player's own size, weight and engine back. `PART=cycle` compares them.
- A traffic car with `taken` set is in the player's hands: the pools must not use it again.
- `body` is the borrowed car during a jump: anything that reads it to count something of yours must ask `camp.jump.on`.
- A new meet is an entry in `PLACES` (js/meet.js) and one in `SHOPS` with `kind: 'meet'`. On the garage road `put` keeps `lat` within 2.1, so the marker has its own `lat` near where the car can be.
- `quiet: true` on a shop keeps tonight's list from sending anybody there.
- The roof meet hides downtown's street layer (`world[3].low`) while it is open, for draw calls. Something new that must be seen from the roof cannot go in that group.
- On a roof nothing shelters from snow. Paint that must stay dark in winter needs a little emit (black gives no light).
- A rating is printed with `digits(pi)` (js/myths.js): past X the badge has two digits, `pi` itself has four. `isMyth(id)` before anything that assumes nine parts or a shop price.
- `HOME` in js/legend.js is a place at the kerb: `tools/legend.mjs` wants it 30 m clear of everything else on its road. A new start spot or marker on Yasukuni-dori can fail it.
- The keeper is not in `RIVALS`: events with `legend` have `rivals: []`, as those with `shadow` do.
- `P.legend` must be called every frame it sounds; `camp.legend.room` takes your own engine down, only while `camp.legend.following`.
- A stamp is a rule over the save: something that renames or drops a saved field changes what is inked. Run `tools/stamps.mjs`. Never add a count only for a stamp.
- A new stamp id is fine; never reuse or rename one, `state.stamps.got` holds them. A removed one makes `reads` refuse an older file.
- More than ten signs in the pause menu stand in two even rows, three across on an upright phone (end of styles/city.css). It holds sixteen; look at it at all sizes when a sign is added.
- A new marker, find or building near a road: `tools/cats.mjs` wants every cat 30 m clear of them, and `page/cats.js PART=clear` wants nothing inside a cat or between it and the road. Run `clear` after changing a district.
- `perches` in js/finds.js: where walkers keep to the far side of a cat. Empty outside the campaign.
- `CAR_IDS` is the seven. Something for every car that can be bought needs `[...CAR_IDS, ...LOT_IDS]`.
- An event with `only` may be entered in that car alone; with `fleet` everybody drives that model, stock. `keen` is how strong the rivals are.
- A new car needs a row in: `HULL` (crash.js), `CAR` and `PLATE` (fitted.js), `DOOR` (wear.js), `CARS` (setup.js), `STYLE` (mirrors.js), comfort (taxi.js), `hand` (slips.js). `page/hull.js`, `page/fitted.js` and `page/interiors.js` say what is wrong.
- The Hakobi's `top` (182) is its gearing, long on purpose: with short gears it hunts between gears while rolling backwards and fails a 180. It really reaches 149 (`real`, shown at the dealer).
- A cabin's `hood.cup` moves the boost gauge where a pillar or a wide hood would hide it.
- `hand` in slips.js is steep for a slow car: 0.05 is about 100 m at the end of a race.
- tools/seasons.mjs and tools/legend.mjs now also leave out events with `only`, which come after theirs.
- Anything that wants to know what a chase did listens to `camp.police.wire`; nothing reads police.js's insides. A listener must draw no chance and change nothing of the drive: `tools/chase.mjs` counts `Math.random` over the scanner and wants 0.
- A new kind of event on the wire needs a line in `KINDS` and in `order` (js/chase.js), a rank in `RANK` and words in js/police-lines.js, or the radio is silent about it.
- A radio line must fit with the words in `WORST` (js/police-radio.js) inside `FIT` letters: a longer car, colour or road name goes into `WORST` first, then `tools/page/chase.js PART=fit` at 390 px.
- The radio names a car by its paint: a new paint far from the colours `colourOf` knows gets the nearest word. `tools/chase.mjs` prints nothing for it; look at `COLOURS`.
- A police car put out in free roam is not on Rewind's tape: a rewind is refused while the police warn or chase, and the tape is cleared. Only the slow shot's `kind` was added to `TAKE` in js/rewind.js.
- Film replays record no police, as before: a unit put out is not in a film.
- `P.siren(q)` takes `q.kind` (1: the Interceptor's). One of the two sounds at a time.
- A chase begins only from `watch` in js/police.js, by an officer who has you in view. `reported` only brings the next patrol sooner. Something new that should start one goes through `pursue`.
- A traffic car with `parked` stands at the kerb (a speed check, `KERB` in js/police.js): js/campaign.js and js/city.js send traffic round it. A new place where nobody may stand goes into `room`.
- A new kind of police car needs a row in `FORCE`, `SPECIAL` or `HEAT` (js/police.js), `SQUAD_SPECS`, `HULL`, a cost in js/chase.js and a call sign in js/police-lines.js. `unit(kind)` answers null when all of a kind are out.
- Runaways on night patrols are made for the car the event comes with (`j.like`), not for the one chosen in the police garage: a better car makes it easier, on purpose.
- The report card and `state.chase` are for free-roam chases only (`!camp.ev`).
- A new place goes at the end of `PLACES` and its road at the end of `ROADS`: stored ghosts know a road by its number.
- Above downtown, ask `farOf(di)` or `ROAD[id].far` for width and walls: `WALL`, 7.6 and lanes at 5.4 are the city's.
- A far place is gone when the player is away: nothing may keep a mesh, a light or a marker of it. What it owns besides
  geometry and materials goes into the world's `owns`.
- Something that sends a car through a tunnel by itself asks `remote(exits(road, dir)[1])` first (jobs.js `through`).
- A page test must not name a variable like one of its `NAME=VALUE` arguments: tools/page.mjs replaces the word everywhere.
- The frame times of a headless run are not the game's: say how loaded the machine was.
- A new car is a file in js/cars and a line in js/cars/index.js. Its `no` is the next free number: the order of every list comes
  from it, not from the order of the lines. Never give a new car `first: true`: the seven are counted by the story, the titles
  and `CAR_IDS`.
- A car's file imports nothing but another car's file. Its body and cabin are functions that are handed their tools
  (`KIT` in js/fleet.js, `TOOLS` in js/interiors.js) and are called the first time the car is shown.
- `LOT_IDS` and `isLot` mean "beyond the seven", not "second-hand": ask `isUsed(id)` or `groupOf(id)` for the group.
- A record with `shape: 'tsubame'` wears that car's body, wheels and cabin and is its own car in everything else.
- A car can be let go: never keep a built car in a variable of your own across a fade. Take the player's from `E.hero()` and a
  rival's from `camp.poolCar(id)` each time. Something that holds a pool car while the player is in free roam must be in
  `camp.rivals` or `camp.meet.taken`, or `camp.thin()` takes it.
- What several cars share must not go with one of them: geometry kept by `once()` in js/fleet.js, by the bodywork cache of
  js/fitted.js and by js/mythcars.js is marked `userData.kept`. Something parented into a car from outside sets
  `userData.guest` on its group (the gauges of js/cockpit.js do).
- Building a car draws chance numbers (three.js names what it makes). A car built in the place of one let go is built with
  `Math.random` set apart (`apart` in js/fleet.js), so that traffic does not change: keep new builds inside `buildCar`.
- The coupe of casual mode is `garage.royale` in main.js and is never let go.
- At the dealer only one group's rows are on the page: a test opens the group first (`[data-k="group-used"]`), then the row.
- The row of groups is sticky. A list under a sticky row needs `scroll-padding-top`, or the focused row hides under it; below
  500 px of height it is not sticky.
- `tools/page.mjs` replaces `NAME=VALUE` words anywhere in a script: with `ID=` no other word in tools/page/car.js may contain
  "ID" in capitals.
- js/popups.js has a function `rows` of its own: there the registry's is imported as `byCar`.
- The plates are drawn on the atlas in the old order (the seven and the three nobody sells, then the cars beyond the seven):
  a new car's plate comes last.
- The pictures of `page/car.js` are taken close on the car (the place and camera of page/paintwear.js). From further off, at
  s 478, one to three pixels of the street moved between two stills of the same car now and then; where that comes from was
  not looked into.
- tools/lot.mjs is about the lot's three and fails as soon as a fourth car beyond the seven exists (three lines). It needs to
  ask `isUsed` when the first import comes.
- `tools/crash.mjs` and `tools/slides.mjs` take `CARS=id,id` from the environment, and without it run the seven and every car beyond them.
- js/fleet.js: `buildCar` gives every car `h.dispose()`; `built()` and `kept()` say what stands built and what is shared. js/lotcars.js and js/lotcabins.js are gone.
- While `camp.tdrive.on`, `Campaign.update` does nothing but `tdrive.step`, as in a jump. Anything that should go on meanwhile needs a line there.
- A car that can be sold can be missing from `state.cars`: never assume an id there. A new thing that keeps a car id must be handled in `sellCar` (career.js) and tried by tools/sell.mjs.
- A barn find is put back into the garage on load unless `state.sold` has it.
- A change to Body.step's gear shift or forces changes the dyno; run tools/dyno.mjs.
- A zone's gates need 30 m of room from every marker, find, taxi place and junction: run `tools/zones.mjs` after adding either.
- A zone runs only while `camp.idle`. A test that drives for long should stub `camp.legend.step` and `camp.police.step`, or
  one of them ends the try.
- Drift zone points come from `feats()` in campaign.js (`zones.slid`). A change to how drift scores changes the zone limits:
  run `page/zones.js PART=drive`.
- While `camp.school.on`, `Campaign.update` does nothing but `school.step`, with `mode` still `'roam'`. As with a jump: something new that counts for the player's car must not run there.
- `camp.put` ends a test at once, unless js/school-ui.js itself is moving the car (`moving`). `camp.fit()` does nothing during a test: `fit(true)` gives the player's own car back.
- `own.body` holds every number of the player's `Body` while a test is on. A new field of `Body` is kept by itself; an object in one is shared, not copied.
- Paints 11, 12 and 13 are the school's prizes: `isPrize` and `paintsOf` in js/school.js. Paint 14 is the wanted board's. The next new paint is 15.
- The medal times come from `tools/school.mjs`: after a change to handling, to the three stock cars or to the roads under a test, run it again.
- A new marker or find on the Roppongi road must stay clear of s 1585. The street is crowded: list what stands on it before placing anything (cats, zone gates, shops, traps, events, finds, stash, taxi places).
- The sign's and cones' meshes are built with a private `Math.random`, so the traffic's chance does not move.
- A round is an event with `cup` made by `raceFor`; it is not in `EVENTS`. Whatever counts something at the end of an event must leave `ev.cup` out, as it does `ev.slip`.
- `state.cup.live` is set while a round is on the road. A save loaded with it settles that round as left (js/career.js). js/readable.js looks past it.
- `ev.times` are the five's times, in the field's order: the medal numbers of such a round are the first, third and fifth of them.
- After a handling change run `PART=rate` for the cups; `base` and `CLOCK` in js/cups.js hold the balance. The field follows by `follow` (js/cups.js), not by the loop races' band.
- The ring is closed to traffic in the cups: five rivals at even pace and traffic made the result chance.
- A car entered in a cup under way (`state.cup.car`) cannot be sold (js/sell.js `canSell`): something new that holds on to a car id needs a line there.
- Three things lend the player a car: jump into traffic, the dealer's test drive (`camp.tdrive`) and the driving school (`camp.school`). Wherever campaign.js or main.js asks one of them, it asks all three.
- A new piece of the HUD needs a line in `ORDER` (js/aside.js) and a situation in tools/page/overlap.js, or it may lie over another. js/aside.js moves pieces by their margins: never set a margin from script on something in `ORDER`, and do not animate one.
- A piece with no room gets the class `no-room` and is not seen until there is some: what must always be seen belongs near the top of `ORDER`.
- An open car keeps a whole greenhouse in its shell (`g`), because the cabin, the eye and the screen are placed from it: only
  the drawing of roof, side and rear glass is left out. Its roof spot is the rail over the screen.
- A rival with `from` on their row in `R` (js/career.js) is out from that chapter with no event to their name: `FIRST` and
  `chapterOf` in js/messages.js read it. Such a rival still needs `OLD_LINES` (js/history.js), `TEXT` and `PLACE`
  (js/messages.js) and `TALK` (js/meet.js), or tools/history.mjs and tools/messages.mjs fail.
- `page/car.js` wants a mirror's glass further out than the body. Wing mirrors lean out over the wing's edge for that
  (`mirrorAt`): do not move them inboard.
- The hull of a record is what `page/car.js` measures, tail pipe and leaning tail included: measure, then write it down
  (the Kamome's middle is 2 cm behind the origin).
- A dial or switch on a dashboard between x -0.1 and 0.1 lies behind the radio stack: put small things further towards the
  passenger.
- `page/cityrace.js` and `page/drift.js` do not give the player a car: for an event with `only`, a copy that calls
  `career.addCar` first was used (not committed).
- A bounty is banked in one place: the report's callback in js/chase-ui.js, through `career.bounty(report, month)`. Only `counts(how, inEvent)` says whether a chase counts. The month is the player's own date (`time.now` of js/nightly.js).
- `state.wanted.top` is this month's best and falls back when the month changes; `total` and `best` never fall. `rang` holds who has already left a message about the board.
- The player's better tools are `toolOf(state, id)`, used only for `by === 'player'` outside an event (js/tools.js `use`). An event, a patrol and the police always get `TOOLS[id]`.
- Paint 14 (`PAINT` in js/wanted.js) is a prize: `paintsOf` in js/career.js gives it from wanted level 5 and js/menu.js hides its swatch before. A new prize paint takes the next number.
- The two-tone `Patrol` (the last of `TWO` in js/livery.js) and the sticker with `prize` are refused by `career.setDesign` without their level (`prizeIn`). They are not refused on loading, so a save keeps them. There are 41 stickers now: forty on the sheet and one that is won.
- `parts.frame` is 1 for the car book's brass frame and 2 for the black one: `career.worn(id)` gives 2 from wanted level 3 unless it is switched off at the bar (`state.wanted.off`).
- The police boxes are added to `world[3].group` after the district is built, with chance set aside (`aside`). Something new at a kerb on Hibiya-dori or Showa-dori: `tools/wanted.mjs` wants 30 m between it and a box, and `tools/page/wanted.js` wants nothing of the world inside one. tools/cats.mjs and tools/taxi.mjs do not know the boxes: the check is on this side.
- `tools/page/flicker.js` does not step the campaign, so the boxes are not there in it: call `C.chase.boxes.raise()` first (tools/out/flicker-boxes.js was a copy with that line).
- A message of kind `board` never carries an offer. `tell(state, id, kind)` in js/messages.js owes one from outside a race.
- A new rival who writes messages needs two lines in `BOARD_LINES` (js/wanted-lines.js), at the same place as in `TEXT` of js/messages.js: tools/wanted.mjs compares the order.
- A far place's events and traps carry `far: true`: tonight's list, the last-events filters of tools/seasons.mjs and tools/legend.mjs and the menu's place name ask it. Events out there are `beside` and `late`.
- `race()` in campaign.js has no rivals on a far road: it only runs `rules`. An event there is you and the clock.
- The gold ghost and the racing line keep the lane beside the centre line on a far road: `ROAD[id].lane` there is the kerb lane, the lorries' (js/goldghost.js).
- `box(x, y0, z, w, h, d, skip)`: `skip` names the faces to leave out; `''` draws all six, and the default leaves the bottom out.
- A mesh of a far place is hidden beyond 3.3 km only if it has `userData.at` (chunks get it in js/districts/far.js). Something put in one big mesh is either always drawn or, with `at`, gone when its middle is far: build by chunk (`ctx.chunks.at(s)`, `ctx.lands.at(s)`).
- A piece of a far place must `yield` often: one step is the shortest a frame of building can be. Drawing signs counts too.
- `w.reach` says how far along a far road stands; js/worlds.js builds with `LATE` (30 ms a frame) while the car is beyond it.
- A sixth entry of `ISLE` (js/wangan.js) would be a low wall between the two ways on the bridges; it was taken out, because the lines of js/leadline.js know no wall in the middle of a road. js/fartraffic.js `gate` takes only blocks shorter than 60 m for a toll gate.
- A slip road's site may ask for `lane` (metres it runs beside the others, 45) and `taper` (metres it opens over, 55) and name its own `boards`: the Wangan's exit has `lane: 0, taper: 50` because nothing longer fits between the gate at 2070 and the cat at 2245. Something new on the bay's kerb between 2073 and 2243 clashes with it: `tools/zones.mjs` and `tools/cats.mjs` say so.
- Its near board stands behind the drift zone's finish gate (s 2088): in front of it, it hid the gate's own board.
- `leadOn` (js/leadline.js) looks up to 19 places ahead along the way for an edge or a corner it has to turn in for, in both directions. On a slip road the way changes roads, and `off`, `dl` and `dr` are measured from the middle of another road from there on: compare them over a change of `leg` only after shifting them.
- The lines know the islands of a toll gate only where a turn begins (`createTurn`, `blocks` of a far road). Run `tools/leadline.mjs` with several seeds after a change there: one seed can miss a fault.
- `advise` (js/racingline.js) is called with the speeds from `pace` in tools/line.mjs, but with js/guide.js's own copy (`own`) in the game: a new field that `advise` reads must be copied in `speeds` there. Only `tools/page/line.js WHAT=drive` shows it when it is missing.
- Places of a way are not all 1.5 m apart (9 m at the mouth of a slip road): go along it in metres with `move` (js/leadline.js), not by counting places.
- From the slip road onto the Wangan `route` goes on 60 m past the join before it doubles back (the stop with `round` in js/net.js): a turn at the tip of the slip road left a break of 25 m in the line.
- Events of a far place stand before the cars' own events (`only`), which must be last in `EVENTS` (tools/car.mjs).
- The slip road's covered bend has a radius of 90 m: an automatic driver takes it at 27 m/s or less, and the tunnel home at 40.
- The planes' height is given over the road at s 3900; nothing taller than a lamp post may stand under their way down (lat 3600 to −640 there).
- New signs out there: their characters must be in the `jp` string (`方頭` were added).
- A record's `tall` lifts the outside cameras only in the campaign, and for whichever car stands in the hero's place
  (`hero` in js/main.js). A car taken in traffic has its own (`camp.jump.tall`), which comes first. With a test drive or
  the school's car it was not tried.
- A loop race with `fleet` takes its rivals' strength from `skills: { id: n }` (or `skill`) on the event: `keen` is read
  only by street races. In `miyabi1` they are 0.78, 0.8 and 0.83.
- The automatic driver of page/events.js is a poor yardstick for a loop race: at 0.9 it is last in `race4` in a stock
  Suisei by 230 to 660 m, and in the Miyabi it touches a wall ten to thirteen times a lap.
- Bought side skirts stand 8 cm out from the flank. A body whose arches flare less than about 0.025 is narrower than its
  skirts by more than `page/car.js` allows ("parts fitted"): the Miyabi's `flare` is 0.03 for that.
- A one-box van is drawn with `bed: true` and `cowl` as the Hakobi is, though it has no bed: that only means no bonnet and
  boot lines. Its door's shut line runs round the front arch and is drawn in its own `detail`.
- `node tools/car.mjs browser ID PART=sound` writes every voice once, at that voice's own redline, as
  `tools/out/car-voice-NAME-wav.png`: there is no file per car.
- `tools/shot.mjs` with `d: 5` did not show Hoshimi Parking (it showed a ring road): for the car park use `C.put(5, s, lat)`
  in a page script. Why was not looked into.
- `page/garage.js`, `page/drift.js` and `page/passruns.js` give the player fixed cars: for another car a copy with
  `career.addCar` was used (not committed).
- `rearward` is read in two places of `Body.sub` (js/drive.js) and is nothing for a car without it: `tools/physics.mjs`
  must stay identical. Its local name there is `tail`. It keeps no state, so rewind's `world` needs nothing. After a change
  to it run `CARS=falkner node tools/slides.mjs` (no spin without the handbrake) and `page/passruns.js IDS=falkner1 CARS=falkner`.
- A rival who writes messages must have `from` 4 or lower: tools/messages.mjs wants `chapterOf(id)` between 1 and 4.
- `tools/page/interiors.js VIEW='"check"'` measures what hides a fitted cluster, the boost gauge and the shift light. A
  fitted cluster stands at x 0.18 to 0.54, y 0.838 to 0.972 in the cabin's own space: nothing of a dashboard may lie in
  front of it there (the Stallion's band of wood stops at the hood for that). The eye looks down on the hood, so a low
  brow hides the top of a tall cluster: about 0.99 keeps one row of eight. A wheel smaller than about R 0.18 puts its rim
  across the cluster; one of 0.19 or more with a low hood hides the shift light. `hood.cup` moves the boost gauge.
- That check is run only for the cars named in `CARS=`: the Miyabi fails it today (42 % of the taxi cluster hidden by its
  hood, the shift light 56 %). It was not touched.
- `tools/fast.mjs` does not know `only`: it tries the Stallion's drag race in every car. Its `pace` (0.998) was set so that
  the tool passes and a good run in the Stallion wins by about a metre.
- `tools/page/fast.js` stops at `document.querySelector('#title').style`: there is no such element any more. A copy with
  that line guarded was used (not committed).
- `tools/dealer.mjs` names the groups that hold a car: `new used import` now.
- The police radio names a car by the second word of its name; where that is a number ("Falkner 93 Turbo") it says the maker (`modelWord` in js/police-radio.js). `tools/chase.mjs` wants one capitalised word of letters for every car.
- A body whose front wheels stand further out than the wing above them shows the tyre from in front: the Tempesta's `wx`
  is 0.775 at the front for that, with a wheel of 0.305.
- The Tempesta is 2.04 m wide: in the narrow gaps of the Wangan's toll gate (2.70 m) it has 0.33 m a side. A fourth
  island, or a wider car, needs that sum done again.
- The Tempesta's event starts at `w1`, behind the toll gate, and runs to Daikoku (`dist` 10420): `wangan2` starts at `w2`.
- tools/page/events.js seeds each event by its place in the list: events after a new one get other chance numbers and other lines. To compare with an older build, leave the new kind out of `LOOP` in a copy.
- js/gps.js `outside(id)` says whether a road lies out on the big map: a far place's slip roads carry no `far` of their own, and one that is missed makes the full map open far too wide. After a new place run `tools/gps.mjs` (alone, it measures time).
- tools/patrol.mjs is about the first seven events with `late` (its own pack): later packs carry the mark too.
- tools/racer.js takes `still: true`: it brakes for a standing car and leaves the lane of a slow one. Without it the driver is as before. It has no reverse: tools/page/pursuitrace.js backs out for it after 1.2 s at a stand.
- A page test that moves the car with `body.place` must add the jump to `camp.gone` and set `camp.lastG` itself: a jump of more than 60 m is not counted, and everything in a pursuit race is placed by `gone`.
- Stills from a page test: set `D.rig.snap = true` before `D.frame`, or the chase camera is still on its way; the plain speed and gear are written by the loop, which does not run there.
- js/worlds.js sets `visible = true` on every top object of a part once it is on the card. Something that must start hidden goes inside a group whose own children are switched: the blocks across Daikoku's lanes stood there in free roam until they were put inside the lane's group.
- Daikoku's exit lane stays open road in an event up to the blocks at its tip (s 13009): the Wangan is 15.5 m wide on the left there, not 11.05. A test that asks `far.half` calls a car in it "outside": ask `edgeAt(laneAt(s), s)`.
- `daikoku-on` joins the far side of the Wangan and counts backwards (`X.fr`, `flip`): code that walks `RAMPS` for a road's left side must leave those out or count with `X.fr.s` and `X.fr.lat`.
- `path.rise(s)` lifts the chase and far cameras only (js/cams.js), and not in a film. Only the pier has it.
- `island: true` on a far road: one way, nobody coming the other way, no way in or out but slip roads. `quiet: true`: js/fartraffic.js puts nobody on it.
- `GATES` must leave room for three lines (lane guide in the middle, gold ghost 2.1 m left of it, racing line): after moving one, or after a change to handling or to the racing line, run `tools/gymkhana.mjs`, then `page/daikoku.js PART=events`. A gate where the car brakes for a hairpin catches a sliding tail even when the line fits: the third stood at s 1249 and cost every driver three cones; it is at 1232 now.
- The fine is put on `camp.time` in `end()`, before the time is compared with the medals; until then the HUD adds it.
- The pier's lands and the Wangan's are both up at once (`holds` in js/places.js): the only way out leads through the Wangan.
- `tools/leadline.mjs` fails its row for `daikoku` with seeds 1, 2 and 3: see the report 45d.
- A mid-engined car shorter than the Gekko needs its own `deck`: the usual scoop (z 1.34 to 1.90) hung out over the Mame's
  tail. `page/car.js` says so as "parts fitted".
- The `setup` of a record is what the sheet starts from, not a change: `split` or `diffPower` there do nothing to the
  physics of a stock car. A slide that fails in tools/slides.mjs has to be cured in `stats`.
- A light four-wheel-drive car with much power cannot do the donut of tools/slides.mjs with all parts on: it is past
  12 m/s before the tail comes round (js/drive.js, `low`). At 1,010 kg the Oni failed with every figure tried except a grip
  near 1.0; at 1,200 kg and 200 kW it holds. The margin is small: 206 kW fails. Run `CARS=oni node tools/slides.mjs` after
  any change to its row.
- `tools/car.mjs` compares laps at three driver levels (0.8, 0.9, 1): aero helps the weak driver most and can break the 1 %
  limit there while the middle one is far from it.
- A city run whose shortest way goes through the tunnel from Hibiya-dori to Yasukuni-dori (`branch` in tools/net.mjs) gives a
  gold ghost that crawls at 1.3 m/s in the tunnel (tools/ghost.mjs then fails). `mame1` first went that way; its goal is now
  Kuramaebashi-dori s 360. The ghost itself was not mended.
- `tools/page/runs.js` drives without overtaking and gives the player a car by chapter: for an event with `only` a copy was
  used that adds the car and passes `true` as the router's last argument (not committed).
- The Tengu is 2.01 m wide and 4.94 m long, the longest nose-to-tail after the Stallion: 0.35 m a side in the toll gate's
  2.70 m gaps. Its event starts behind the gate.
- `u.duty` on a police unit: a car with one (`head`, `roll`, `corner`, `leave`, `gone`) is told what to do by js/tactics.js and left out of `command`, of boxing and of "stopped". A loop over the units that gives orders must skip it.
- `order.mode = 'lane'` (js/pursuit.js) keeps a car to `lat` in direction `dir` with no target; `bold` makes it blind to its own colleagues, or the heavy unit would brake for the cars that follow you.
- `frail` on a Chaser: any knock at all puts it out, before js/takedown.js hears of it. `slim` lets it ride at 3.75, between two lanes. `tough` is how much a blow hurts.
- `h.harm` (every Chaser, `r.harm` on a rival) is the only record of damage: `hurt`, `nerve` and `shock` are gone. On a rival it is null when nothing may hurt him (`mortal` in js/takedown.js): ask before reading it.
- `tough` multiplies a blow: 0.3 lets a third through, 0 makes a car armoured. A patrol's `grit` is the same number. `quarry` is how hard your car hits somebody you hunt.
- `knock(v, by, f, r)` wants to know where on the car: 1 forward is its nose, 1 right its right door. Without it the nose takes it.
- Damage by a tool goes through `wear`, never straight into a part, or nobody notices that the car is finished.
- `camp.harm`, your own car's damage: the drive reads it only as `body.worn`, set around `drive` in js/campaign.js when `camp.damageMode` is 'full'. There `hit` counts the blows your own car takes.
- The mode is `camp.house.damage` ('full', 'show', 'off'; full without it). `camp.damage` is the chart. `page/police.js OWN=show` compares.
- Your car can be wrecked only while `camp.mortal` (events, battles, free roam after the lessons). A new kind of event needs an end for it in `ail` (js/campaign.js): `job.end`, `battle.end` or `end(false, WRECK)`.
- What damage does to your own car while driving is `live(h, dt, now, faults, spread)` in js/harm.js, called just before the drive with `body.worn` set. Rivals and police never get it. Its results are 0 or 1 for a whole car: `tools/physics.mjs` must stay identical. A new number it keeps goes into `whole` and `keep`; it draws no chance (`roll`).
- Your own car ends only by `mortal` of `bruise`: 'last' (standard), 'never', 'any' (`camp.house.wreck`). `sap` never ends it but with 'any'. `camp.house.blows`, `faults`, `spread` are read with standards when missing.
- `fit` on an event is no limit (`cls` is): the class its rival was made for. A boss event has no `cls`, so ask for `e.cls || e.fit` where their car matters.
- Everybody you race takes damage (`mortal` in js/takedown.js). `firm`: who is never spun, `BOSSES` anywhere and anybody in a duel or tandem. A duel ends when `r.harm.out`. A tandem's partner is `camp.duo.foe`, not in `camp.rivals`. On a mountain road `r.dir` is set and `shove` is as the driver sees it.
- A wreck (`camp.harm.out`) gets its input replaced just before the drive in js/campaign.js (`SEIZED`): something new that pushes the car must ask `harm.out`.
- `STOUT` in js/harm.js is for rivals in races, `BOSS` for bosses, `grit` for night patrols, `CHASED` and `RAM` for blows to your own car. A test that drives several chases must make the car whole between them.
- `harm.hit` counts the player's blows and may go back with a rewind or a new start: compare for a change, not for more.
- After a change to PER, SHRUG, SLAM or a `grit` run `page/patrol.js PART=drive` (`GRIT=0.8` tries another) and `page/police.js WHAT=chase` with 36 or more a side.
- The glare of the heavy unit is a mesh of its own (`shine` in js/squad-heavy.js) and asks in `onBeforeRender` whether the camera stands in front: drawn from behind it lies over the whole view of whoever drives the car on a night patrol.
- The wheels of the bike are four instances for two wheels, back to back, because a wheel has its hub cap on one side only.
- `tactics.lamp`, not `heli.lit`, says whether the helicopter may lay a strip: its light trails a car by speed / 4.5 metres and `lit` ends at 8.5.
- A new thing the police do together needs a kind in `KINDS` and `order` (js/chase.js), a rank, lines, an entry in `WAIT` and `AGAIN`, and a case in `WHAT=units`.
- `tactics.keeps(lane)` is asked by the ring's traffic (js/campaign.js) before a new car goes on the road; it is asked after the chance is drawn, so nothing else changes. Downtown's traffic does not ask.
- With 18 chases a side the share of escapes moves by 17 points by chance alone (one standard deviation), with 36 by 12. Compare 36 or more.
- `WHAT=chase` prints `together`: how often each was tried. The automatic driver there knows nothing of any of them and holds its lane against the heavy unit.
- A hot pursuit race is `type: 'race'` with `hot`: ask `e.hot` (or `camp.hot`) before `e.type` where the police matter. It is `late`
  and `beside`, `FIRST` and `chapterOf` leave it out, and tools that number the loop events put it last.
- While `camp.hot`, police.js hands every step to js/hotrace.js, and police, hunters, tools and helicopter are on Rewind's tape: a new
  field of `Chaser`, of a unit or of js/heli.js that changes the drive goes into its lists (`CHASER`, `UNIT`, `HELI`, `RIVAL`),
  or `page/rewind.js PART=exact ONLY=pursuit,pursuit5` fails. Chance there only inside `rewind.enter` and `leave`.
- A block's `at` is metres driven from the start: moving a start spot moves its road blocks. `tools/hotrace.mjs` says when one is near a tunnel.
- The side of a gap is `sides(blocks, n)` for the n-th start of that event since the page was opened: `side` in js/career.js is the first
  one only. A test that starts an event twice must read `camp.hot.now.gap`.
- Nobody is stopped in a gap (`CLEAR`): a rival standing there shuts the road for everybody. The traffic waits `QUEUE` metres off both ways.
- The race moves the rivals before `hunt` moves the police: what compares the two in between adds the police car's step (`meet(r, dt)`).
- An optional event that asks for a class must be left out in `onlyCarFor` (js/slips.js), or it holds somebody's car back from a sale.
- `own` of the event is how strong its field is: after a change to handling, traffic or pursuit run `PART=rate`. Ten goes are few: the
  podiums of the same build differ by two or three either way with another `SEED`.
- In a page test change district with `C.E.enter(di)`, without a road: a wrong name there leaves the police on another road than you.
- `t.ty`, `t.o` and `t.len` of a traffic car can change each time it appears (`t.guise`, 0 is its own body). Do not keep them
  across a drop. A new place that lets cars appear calls `camp.mix.wear(t, road)` after its own chance and `bare(t)` when it
  refuses; every way to take a car off the road goes through `camp.drop`.
- `wear` draws one chance number in free roam and none in an event. Anything that must have the old cars calls `mix.plain()`.
- A car in the player's hands (`taken`) keeps its body whatever drops it. `hand()` in js/jumpin-ui.js clears `taken` first.
- A traffic model may name its own `mass`; without one it goes by length, as before.
- The scooter's meshes lie one group deeper than those of other cars, because it leans.
- `const { random } = Math` at the top of a file (js/tools.js, police.js, tactics.js, jobs.js, patrol.js, openrace.js) keeps the
  browser's own chance: neither a page test's fixed numbers nor Rewind's tape reaches it.
- In `D.shot` a traffic entry may name a model: `traffic: [[80, -5.4, 1, 'Dekotora']]`.
- `tools/jumpin.mjs` now counts fourteen people, one each for the lorry and the night bus.
- `gates: [[s, way]]` in a far road's record: blocks right across, there only while `road.open()` is false (js/net.js hands it `streets.ramps`). They replace `shut` where a road goes on.
- `later: true` in js/places.js puts a place's road behind all the older ones: stored ghosts know a road by its number.
- `home` in js/places.js is a second joint, a way back only: nobody can drive into the valley from Shinjuku.
- `narrow: true` on a far road: the racing line, markers at the kerb and tools/leadline.mjs treat it as the pass. `calm`, `thin` and `most` slow and thin out its traffic (js/fartraffic.js).
- On the valley's road whoever comes from the Chuo drives towards lower `s`: the own lane is `lat` +2.1 then.
- The ground is one function: what is built beside the road asks `ground(x, z)`. A corner of its grid that pokes through a wall or a bridge is put right with `steep` there, not by moving the wall.
- The train passes only when the bars are down and nobody is between them: a test that leaves a car on the track waits for ever for it, on purpose.
- `ease` on an event loosens its par times (js/runs.js): on a narrow road there is no room to overtake or to be wrong once. After a change to handling run `page/tama.js PART=events` and `page/tofu.js IDS=tama2`.
- `SHARE.tama` in js/mix.js: a new long model must not get on this road without a drive through its bends and tunnels.
- `D.pose` does not move the camera: a test that checks cameras calls `rig.update` too. tools/page/wangan.js does not, so its count of cameras in a wall says nothing.
- The full map puts a far road's name to the right of it when the road lies at the left edge (js/gps.js `brim`).
- `camp.hideouts.set(false)` runs before `camp.ramps.open(false)` and `set(true)` after `open(true)`: both thin the same meshes and must give them back in that order.
- What the city has standing in a hiding place is taken out with `carve` while the places are open: run `page/hideouts.js PART=shots` after building near one. Walkers in Roppongi go indoors there (`lanes` in js/finds.js).
- A new marker, find or zone needs 30 m from every place and thing: `tools/hideouts.mjs` says so. It found the start of a race from main 5 m from the emergency bay, which then moved to s 565.
- `path.hold` keeps the outside cameras behind the screen with the car. It is set on the path the camera uses (`w.own || w.path` of `E.worlds()[di]`), which in Shinjuku is not `camp.path`.
- `round` must give both cars of a pair the same answer to "whose turn is it", or each waits for the other for ever. The long lorries of js/haulers.js showed that. After a change to it, or a new long model, run `PART=falls` a few times: the traffic there is by chance.
- A test that widens the road (`C.half = () => 400`) must shut the places too: `C.hideouts?.set(false)`.
- The rewind tape is cleared when a thing falls and when a new night puts it up again. A chase clears it anyway.
- `h.held` on a Chaser: it stands and sees nobody. `still` and `back` are kept at 0 meanwhile, or it would reverse on the spot.
- The siege keeps units from being sent home for being too far off (`inside` in js/police.js), and nobody new is sent.
- `S.kerb` lifts the player's car on to the pavement in a hiding place. It is a picture only: the physics knows nothing of it.
- `tools/page/hideouts.js PART=cost` compares a frame that stands still (six passes, the reflections take turns), and only counts it when nothing else came or went.
- On the coast the sea is on the left going out: the own lane is `lat` -2.1 to higher `s`. The ground beside the road is made of rows across it: ask `groundAt(s, lat)`, on the island `island(x, z)`.
- `shonan` must stay behind `kurokami` in js/places.js (`di` 11, `later: true`): nothing here asks for its number in a list, but stored ghosts know a road by it.
- js/worlds.js makes every top object of a part visible: what is switched (the blocks at the ends) goes inside a group.
- The train moves in `road.tick`, which the campaign's traffic step calls: a test that empties `C.traffic` stops it.
- The land's material is drawn from both sides, because the hills of one bay are seen from behind out on the bridge. A row that ends on dry land needs its last point under water, or the sky shows through.
- `ease` of the three events was set by one automatic driver: after a change to handling run `page/shonan.js PART=events`.
- `tools/check.sh casual` starts servers on PORT and PORT + 1: with another agent's server on that port it compares with the wrong build and says nothing.
- A night patrol may have `duty`: `lone` and the old ones have `runners`, `join` has `racers` and `target`, `call` has neither. Ask before reading `e.runners.length`.
- `join` scores like a drift (`target`, best is a number of cars): notes, dawn times, results and Records ask for it by name.
- During a join both `camp.job` and `camp.hot` are set, and `camp.ev.hot` is not: code about the six pursuit races must ask `ev.hot` or `!camp.job`.
- `camp.pars` gives an event with `times` its own three times. The five times of a cup's round are picked only with `ev.cup`.
- `giveWay` answers with one shared object: use it at once, never keep it. It draws no chance numbers, and must not.
- `listen` leaves out every event but night patrols (`camp.ev && !j`).
- A change to siren.js moves every chase: run `page/police.js WHAT=chase` with 36 runs a side.
- `camp.tools.mute`: the player is jammed. Something new that tells where somebody is must look at it.
- A route for a call must not be shorter by turning round: from the ring's tunnels the city is a short cut. Every start and goal here was tried for that; a new one should be too.
- Under `call` and `join` the car keeps its siren for the traffic even in the unmarked car (`known`).
- tools/router.js takes a ninth argument, the lane it keeps to, and does not overtake in the last 190 m before a fork.
- `camp.far` is the far road under the wheels, a side road too; `farOf(S.di)` is the place's own. `camp.mainS` is the place along the place's own road. What builds, lights or draws by distance asks `mainS`.
- The change between lake road and side road happens in `Campaign.turnOff`, not in the slip road code: heading and `lat` change there, the place in the world does not. It draws no chance.
- `kurokami-way` must stay behind every place's road in `ROADS`. A stored ghost never lies on it.
- `single: [from, to]` in a far road's record: one lane, however wide. Without it a lay-by of 2.6 m counts as a second lane, and buses pull into it and squeeze back into whoever draws level.
- `road.snow(s)` (0 to 1) of a far road is its own snow in every season: `Seasons.wet()` takes the greater of it and the season's. Par times, the gold ghost and duel rivals read it too.
- A new kind of rival road needs `narrow`: `passRival` and `passRace` take the road from `duelRoad`.
- `tools/gps.mjs`, `tools/racemap.mjs` and every other tool with a browser use port 8123 unless `PORT` is given: in a worktree that tests somebody else's build. Compare a file from the server with your own first.
- `page/passruns.js` prints times rounded, and a rival's strength is drawn at the start: to compare two builds step by step, set the seed again just before `C.start`.
- `e.hot` now has two kinds: with `hot.hill` it is no race, has no rivals and lies on the pass. Code about the six races must ask `e.hot && !e.hot.hill`.
- `Down` sets `camp.gone` from the place on the road each step: a test that moves the car there only needs `body.place` and `camp.hot.aim()`.
- An event may have `grades`: silver and bronze as shares of the gold time (`career.grades(e)`). The first number must stay 1, because the result, the menu and the gold ghost all take `career.par(e)` as gold. To loosen gold use `ease` (js/runs.js). A `hot` event never ends with "Out of time".
- On the pass the two are rated in `out` and eased in `ease` (js/passchase.js) from the gap alone, so nothing of it is on the tape: their `spec` is worked out again every step before they move. `QUICK` says from which car on, `EVEN` how good beside yours, `NEAR`, `FURTHER`, `HASTE` the pull. With `EVEN` at 1.2, or the Raiden counted as fully quick, a good driver in it was caught 5 times of 5.
- `h.margin` is set by `send` each step there: 0.05 in the gap of the road block. With 0.4 a block car that you had clipped shut the gap for them, and they stood in front of it for ten seconds.
- `Raid` in js/patrolrace.js extends `HotRace`: look there before giving `HotRace` a new name.
- Whoever is put out in it is not replaced, and nobody is sent home for being far behind.
- A field of `Down` that changes the drive goes into `OWN` in js/passchase.js, or `rewind.js PART=exact ONLY=passchase` fails.
- The two brake for fast bends at 0.85 of their grip (`k < 0.02` in js/pursuit.js). With more they brushed the rail, and the drains no longer decided it: 11 to 15 of 52 goes with drains were caught instead of none.
- A police car knocked towards a drain is shifted back at 2.5 m/s (`walls_`): nobody else may use them.
- After a change to handling, to js/pursuit.js or to the drains run `page/passchase.js PART=rate` with and without `DRAINS=1`.
- `page/passruns.js IDS=all` now drives this event too, with a driver who knows nothing of the police. It draws nothing from the others: their lines are the same.
- `later: 2` in js/places.js puts a place's roads behind the `later: true` ones and behind js/turnoff.js's: `shibuya`, `shibuya-out`, `shibuya-in` are the last three. The next place goes behind them.
- On Shinjuku only s 2030 to 2190 had room for an exit: 30 m from every zone gate, cat and hiding place. Something new there clashes with it.
- The map has little room left. Shibuya lies in the pocket between the Chuo and the valley's tunnel (`put` in js/places.js, `map` in its `LINK`). tools/net.mjs wants no kink over 0.08 a metre and tunnels 80 m from other roads, tools/ramps.mjs at most 16 m of map for 4 m of slip road: that is why 450 m of it are under cover.
- `pace` in a `LINK` is how fast the traffic goes under the cover (12.5 without it).
- Shinjuku's end now has two places ahead, Shibuya and the valley. js/worlds.js lets them take turns, one step of work a frame.
- `STANDS` entries with `there: true` (js/crowd.js) have their people in the place itself: only the counting of fans is added.
- A room behind a shop front has a ceiling of its own (`K.recess`): the wall above it needs no underside, or the two flicker.
- js/mix.js: a road named in `SHARE` lets the town models in, scooters too.
- tools/net.mjs throws random points: now and then one lands at `wangan-in` s 216 (2.56 m, limit 2.5) and the run fails (one of about ten did). That slip road is as it was before this part.
- `WAYS` in js/places.js lists every side road: `way` and `also` of a place. A place may have one of each. Code that asks for `p.way` alone misses the second.
- `shonan-way` is flipped: its tunnel is at its start and its mouth at s 412. Code that thinks a side road begins at its mouth asks `far.flip`, or uses `far.metres(s)` (metres out from the main road) and `far.clear(s)`.
- `camp.mainS` is the place on the main road while the car is on a side road; the coast's train and the mountain's flakes ask it.
- The train may be held: `train.guard` (js/coasttrain.js) is the metres to where it must wait. In an event it keeps its timetable, and the bars follow the train.
- The coast's rows of ground beside the road end in the sea behind the hills. Between s 4595 and 5025 they end on land, because the tunnel comes out under there.
- `ctx.crown` for `buildTunnels` (js/road.js): colours of what lies on the tunnel's mouth. Without it everything is as before.
- tools/ramps.mjs and tools/leadline.mjs draw their samples over all roads: a new road gives every row other samples.
- Never make a canvas per thing drawn. A dead canvas costs the browser far more to close than the memory it held, in one piece, at some later moment. Use one again, as `Atlas.text` does.
- In a far place use `Mason` and `Yard`, not `Mesher` and `Chunks`. Their `p` and `i` have only `length` (and `i.push`): nothing can be read back from them before `mesh()`.
- `Mason` and `Sheet` work a number out in exactly the order `Mesher` does. After a change to either run `page/geometry.js` on both builds.
- `done` of a far place may be a generator (js/districts/far.js). Anything heavy in it must `yield`.
- js/lod.js works in arrays it uses again (`scratch`): they are valid only until the next `yield`. `parts` without a fourth argument gives an array of its own.
- `land` in js/districts/tama-land.js is asked hundreds of thousands of times: it hands numbers on in `V`, not as arguments, because each one handed over was garbage.
- Under `?dev` only one district of the ring stands at the start, and the others are built when somebody first goes there: 4 to 5 s for Shinjuku. The game builds all of them behind the loading screen. A page test that measures time enters 0, 1 and 2 first and then calls `startCampaign`.
- Downtown is still drawn as if flat, with y counted from the ground, and lifted by `makeLayer`. A mesh that is not made there, or is placed later, adds `hill(x, z)` itself, or takes `path.pos`, `frame` or `faceRoad`, which have it. `y = 0` is no longer the street.
- Something broad that stands level on a slope floats at its lower side: give it a foot (js/wanted-world.js does).
- `Path.pos` of a downtown street asks `path.ground` beyond 12 m to the side: there the ground is another street's too.
- A new hill must keep 20 m level at each crossing, 300 m at the tunnels and level road under the railway: `tools/downhills.mjs` says so.
- `Crest`'s numbers are on Rewind's tape (`FLIGHT`): a new field that changes the drive goes there.
- A change to `HILLS` moves the ideal times of downtown events, and the gold ghosts: compare the times, then run `tools/ghost.mjs`.
- `hide` in js/districts/grid.js looks wider to the side from up on the hill: after raising one run `tools/hide.mjs`.
- A film shows only the longest flight slowly (js/director.js): the crests give several short ones.
- There is no rewind across the end of Hakusan-dori into its slip road (as before): a test that drives there says "worst 800000 mm".
- The cards of the police garage are `car-<id>`, `tool-<id>` and `up-<key>`, its tabs `tab-cars`, `tab-tools`, `tab-work`: a test opens the tab first. Both ways in open on the cars.
- A card there has a canvas that moves into the next card drawn: it takes no pointer, or a click would lose the focus and Enter the car.
- The beams and glare of police cars (renderOrder 2) are hidden in the police garage: from near they lie over the whole picture.
- `Workshop.enter` is split into `arrive` and `night`, because the depot uses both: a change there moves both places. A test that shuts the menu by `M.close()` must call `C.depot.leave()`.
- A new police car needs a row in `POLICE` (js/damageplan.js), or the damage chart draws a plain car of its size. Cars that can be bought get theirs from `planOf` in js/fleet.js.
- The roads `asakusa`, `asakusa-in-c`, `asakusa-in-h` are the last three. The next place goes behind them.
- `X.out` marks a slip road that leaves the end of a street downtown for another place (`p.street`). It is one road in RAMPS with both ends, and has no `far`: code that looks for far slip roads by `far` alone misses it.
- What hangs over a street needs 2 m of room up to the kerb: `T.tree(..., up)` lifts a crown. `barriers.js WHERE=far` says so.
- The mirror is one level plane for road and river. Up on the bridges the road has none (`level` in `DRESS`).
- A quad whose first three corners lie in one line has no direction, and gives white patches on the car (it reaches the car's reflections).
- `asakusa2` stands or falls with `skill` 0.82: at 0.84 a Momo driven a little slower loses it, at 0.8 it wins by 40 to 70 m. After a change to handling run `page/asakusa.js PART=events ONLY=asakusa2` at SPEED 18, 18.7 and 20.
- The first 260 m past its start tunnel (to s 560) can only be reached by turning round after the slip road, as at Shibuya. No event or marker stands there.
- `road.tonight(now)` of a far place, if there is one, is what the name card says instead of the name.
- js/upgrades.js adds up what each part does alone (`front`), because a part's worth in `strength` (js/career.js) hardly depends on the others. A rating formula where parts work on each other breaks that: `tools/upgrades.mjs` says so.
- js/classfit.js has a small driving sum of its own (`lapOf`): a change to gears, turbo lag or nitro in js/drive.js belongs there too. A garage is worked out once and kept (`keyOf`): whatever new thing changes how strong a car is goes into that key.
- A police car's and a black car's material is a copy of the traffic's that shares its uniforms (`twin` in js/dents.js). Something that wraps such a car in an object of its own hands on `fine`, as `unit` in js/police.js does, or no damage shows on it.
- `vec4 p=vec4(position,1.);` and `p=instanceMatrix*p;` in `VERT` of js/kit.js are anchors of js/dents.js: change them and `teach` throws.
- A loose bumper or bonnet is the car's whole mesh drawn again with the rest left out in the shader (`piece` in js/dents.js): something bought that sits on the car as its own mesh in the skin's material goes with it only if it lies in the body unturned and unmoved (`sources`).
- `piece` cuts by place on the car (46 cm of each end, below `uCut`): a new car with a very high or long bumper needs its own `uCut`. Look at it with `page/dents.js PART=all`.
- `P.wreck(i, q)` (0 your own car, 1 the nearest other) must be called every frame it sounds, and put down like `P.engine` where driving stops.
- Painted glass (police, traffic) is known by mode 1, gloss over 0.8 and a glow under 0.35: a sign on a car with those numbers would crack too.
- A new look for the damage chart is a line in `CHOICES` (js/damagelook.js) and a block in damagelook.css; it may not be larger than the standard one (`page/damagechart.js WHAT=looks`). A new part inside the car goes into `INNER` and both drawings in js/damageplan.js.
- js/dents.js is asked once a frame, from `poseHero` in js/main.js, not in the step: it may draw chance, and it keeps nothing the drive reads. A new sort of car with a `harm` needs a line in `each`.
- `leaks` in js/dents.js takes speed from how far the car moved since the last frame: a test that poses twice without moving makes it think the car stands. Spills are looks only, nobody slips on them, and they are not in films' tapes or Rewind's.
- `harm.gear` is like `harm.kin`: set by `fit`, never on the tape; the kits used (`kits`, `patch`, `patchP`) are. A new effect needs a field in `helps` (js/guard.js) and its reader in js/harm.js, neutral when missing.
- `squash` in js/dents.js works on world positions of the wheel's mesh and needs `uTyre`, read from the wheel's geometry: a wheel whose tyre is a mesh of its own needs the same material.
- A film notes damage only when it changes (`hurts` in js/replay.js), beside the tape.
- `S.pitch`, `S.roll` and `S.heave` come from `camp.sway` alone. Nothing the physics read may ask them. A new field of `Body` in js/sway.js that lasts from step to step goes into `KEPT`, or a rewind shows another body.
- Everybody else's movement is added in their own `update` from `o.sway` (rivals) or `o.fine.sway` (traffic, police). Do not also give them a `roll` or `pitch` for the same lean.
- `camp.sway.frame` leaves out whoever is further than 95 m from the camera: a page test that draws no picture must move `D.rig.cam` itself.
- A new car needs nothing but its record: arch, hub and wheels are read from its shell (`shapeFor` in js/fleet.js). Run `tools/sway.mjs`.
- The cabin camera's share of the movement is in js/cams.js (0.4 pitch, 0.42 roll): more than that trembles over a long drive.
- `HEADSHADOW` is put on and taken off materials while the game runs (`dress`, `strip`). Copying a material's `defines` is fine; replacing them loses the shadows.
- A thing throws a shadow if its material is solid (not transparent, writes depth). Its twin for the map takes the material's own vertex shader and, except for the night material, its whole fragment shader for the holes. A solid shader must therefore end in `gl_FragColor` inside a plain `void main()`.
- A surface that is a floor and nothing else is left out of the map by `uReflMat` in its shader (roads, junctions).
- A new sort of car sets `group.userData.throws = true`, or it is drawn whatever the number of cars, and is not lit by the headlamps.
- `uNoHead` of bodywork is 1 in casual mode and on your own car; js/headshadow.js sets it to 0 on the others.
- The shader must always have a map, or the graphics card reports an error: at the lowest levels there is one of 128 x 64 that is never drawn.
- js/headshadow.js imports nothing from kit.js: kit.js reads `SHADE` from it.
- Every hook in js/drive.js is behind `real`. Something new there that changes brakes or grip has to be given to `real.stop` or `real.hold` too, or it does nothing with the rule on.
- A new number of `Real` that lasts from step to step goes into `KEPT` or `LISTS`, or a rewind gives another drive.
- After a change to handling or to the balance run `tools/real.mjs` and `REAL=both node tools/slides.mjs`.
- A film packs the marks of the four wheels into one number (`marks`, -1 without the rule). Its tape is at 2.63 MB of 2.7 allowed in tools/replay.mjs.
- `embers` and `four` in the state for `fx.car` are the player's alone: rivals have neither.
- A car whose wheels are not `hero.parts.wheels` (the police car on a night patrol) shows no glowing discs.
- A road surface has puddles only through `pooled(material, path)` (js/poolshape.js). `path` must be the very line in js/net.js, or the road's id. The ring's surfaces are given their id, because main.js makes lines of its own. A surface that draws several roads needs an offset (`uPoolFrom`, as Daikoku has).
- The define `POOLS` is on the ring's roads only while the campaign runs. Casual mode compiles the old text.
- Change the shape in `rim` and in `POOL_SHAPE` together: `tools/puddles.mjs` compares them.
- `body.pool` is set only around `drive` in js/campaign.js, together with `body.real`: grip is taken in `Real.wade`, so a pool without `real` only brakes and pulls.
- `fill` and `was` of `camp.puddles` are on Rewind's tape.
- Something new that throws spray and is not in `fx.car` calls `splash.car(id, {m, wheels, speed}, dt)`. The chance there is splash.js's own.
- `page/soak.js` now and then says `bad` with a few dozen frames: the car was in the lane of the exit to Shibuya (Shinjuku s 2030 to 2190), where the road is wider than its limit of 8.2 m. Not a broken value.
- A new marker, find, zone or hiding place needs 30 m from every station: `tools/fuel.mjs` says so.
- `camp.fuel.set(true)` runs before the slip roads and hiding places open and `set(false)` after they shut: all three thin the same meshes.
- A station's materials carry `userData.whole`: js/lod.js measures in the mesh's own space, and without it hoses, posts and bushes vanish.
- A place of the big map is built a part at a time; `dress` in js/worlds.js puts its station up as soon as the ground round it stands.
- Use the forecourt's walls through `camp.fuel.near()`, as `camp.hideouts.near()`; both are asked in `drive` and in `shoved`.
- Something new that lends the player a car must not use fuel: look at `usable()`, asked in `step` of js/fuel-world.js.
- After a change to power or weight in a car's `stats` run `tools/fuel.mjs`: a tank must last 16 to 48 minutes there.
- Rain and falling leaves or snow are a field round the camera: what is under a roof is left out in the shader by `SHED` (js/render.js), one roof at a time, the nearest station's. Another open roof must be set there too.
- `glide` in js/music.js skips a value it has sent before: a knob that is also set by hand (`setValueAtTime`) must be moved by hand every time.
- Anything new that pays or counts for driving is told once through `career.tell(kind, data)`: that is how the parts of Your rise hear of it (`hear`).
- A race made on the fly has `ev.rise` and is not in `EVENTS`: what looks an event up by id must stand that.
- The crew's key is ' (Quote), the repair kit has ;. New paints start at 19.
- A new perk needs its hook asked through `camp.perk(id)` (0 in an event) or, for the garage, `career.perk(id)`; js/career.js asks `this.road?.(id)` for what belongs to the open road (`cash`, `fans`). 0 must leave the number as it was, to the last bit.
- `tank(more)` in js/campaign.js makes the nitro bottle bigger: `spec.bottle` is its own size, and `fit()` puts that back. Read `spec.nitro` for what fits in now.
- `camp.limped` is 1 once a wreck has limped on; the mechanic, a garage or another car sets it to 0. It is on Rewind's tape, as `skill.spared` (a knock forgiven) is.
- The skill `exit` pushes through js/slideboost.js with that option off, and in a chase too: `push` has the option's share and the skill's apart.
- Something that pays without `career.tell` brings no driver points. Races of no event tell `race` at the end of `end()` in js/campaign.js.
- `spec` numbers in js/skills.js must leave room under the limits of js/perks.js for crew, cars and garage: `tools/skills.mjs` says so.
- `camp.chain.flash([r, g, b])` runs one ring of light round the car.
- `settle` pays only for what `raceOf` may offer now (in reach, not won, hold at 0 for a boss). A test that hands in a result must set the area up first.
- `look(state)` is for reading, `open(state)` makes the save's part. Writing to what `look` gives is lost without a save part.
- A deed on the road is noted in a log and taken back by a rewind. A new kind needs a line in `DEEDS` and `worth`, and must not draw chance.
- Time and drift races have an id of their own (`turf-<area>-<n>`), because par times are kept by id. They record no ghost (`ev.rise` in js/ghost.js).
- A race on a far road with a rival must be a duel on a `narrow` road. On the Wangan line and the pier only clock and drift races work.
- The name of a course's goal must not be reachable by turning round: `tools/turf.mjs` compares the shortest way with the length given.
- Races on the closed streets need `traffic: 0`: the shared `race()` puts 0.25 there, and the cars stand in the course.
- `out.art(kit)` of a part's `done` puts a picture on the result card (js/rise-ui.js).
- A new marker on a road with a board must keep 30 m from it.
- A police unit with `duty === 'crew'` is held by the blocker: js/police.js leaves it alone, it sees nothing. `release` in js/crew-road.js gives all of them back; whatever ends a move must go through `finish`.
- The car of a mate comes from the pool and is held in `camp.meet.taken` while it is out. Cars are built in `ready()` only: `roam()` calls it behind a fade, the screen while the game stands. It also sends home whoever is out.
- While a mate's car is out nothing can be rewound (`why` in js/rewind.js). The moves by telephone do not stop a rewind; what a favour has counted goes back with it.
- `PEOPLE[id].ask.at`: the places of favours must stay 30 m from traps, shops, cats, stations and events (tools/crew.mjs).
- A new kind of favour needs a line in `KINDS` (js/crew.js) and somebody who calls `did(kind, n)` in js/crew-road.js.
- The screen stands straight (`rotate: 0deg` in crew.css): with the tilt of the other cards the arrow keys took the next seat for the row below.
- `#crewb` is in `ORDER` and `NARROW` of js/aside.js.
- A new car that can be bought needs a row in `CARS` (js/mastery.js) with its own last test: `tools/mastery.mjs` says so. Drive it with `PART=tests`.
- The last tests borrow the place of an event (`like`). Moving or changing that event changes the test; what the event has for itself alone is taken out by `PLAIN`.
- The level reached (`g`) never falls, the points (`x`) go back with a rewind: pay by `g`.
- `timeFor` shuts the slip roads for the sum, as an event does, or the shortest way is another one in free roam.
- A race of js/rise-ui.js may bring `times`: `pars` in js/campaign.js takes them. Such races have an id of their own here (`mastery-<model>`), and js/ghost.js keeps no run of an event it does not know.
- `parts.frame` is now 1 brass, 2 black, 3 silver, 4 gold; mastery goes before the other two.
- The shelf moves the focus itself (`root.move`, asked by `move` in js/menu.js).
- After a change to handling run `PART=tests WHICH=all` in pieces.
- `camp.den` is made by `create` of js/home-ui.js: js/main.js asks for it in `showroom` and `leaveShow` and needs it there.
- The player's car is out of sight in there; what you see is a copy made with `detail: 'rival'`. A new thing about a car's looks must work through `setLook` and `career.worn(id)`, or the copy does not show it.
- Draw calls: what need not be mirrored by the floor is on layer 3, what paintwork need not mirror on layer 1. A new mesh goes into the one of the shell or of the things, not beside them.
- A new thing needs a row in `THINGS` (js/home.js), a size and a place (js/home/plan.js) and a builder (js/home/things.js). `tools/home.mjs` says when two stand in one another.
- `clean` of a part of the rise is called before the cars are read: `state.cars` is empty there.
- A test that pays must wait 380 ms before it presses `pay` (the guard against double taps).
- `state.done` and `state.story` are all time. This night's medals are `career.now(id)`, its chapter `career.storyChapter()`, its bar `career.story`. `career.chapter()` is the furthest ever: what has been unlocked asks that one, so nothing is locked again.
- A new saved field needs nothing for another night: `begin` writes only `state.rise.again`. tools/again.mjs compares all the rest to the letter.
- An invitation has an id of its own, `rep-d1`: ideal times are kept by id. No ghost is recorded for events with `rise`.
- A new rival who writes messages needs four lines in js/rep-lines.js.
- A placeholder cars file (cars-stub.js) and districts/stub.js document the interfaces; 2d-prototype/ is the first version, kept for reference.

## Saving usage
The big files cost a lot to read. Grep for a symbol, then read that range. Give a sub-agent one task file from docs/tasks, the files it owns, and its own git worktree. Batch screenshots, stop when it is good.
