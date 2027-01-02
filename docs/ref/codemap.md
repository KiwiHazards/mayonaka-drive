# Code map

Grep for the file or the feature. New files go at the end.

| File | What |
|---|---|
| js/main.js | Boot, casual driving and traffic, HUD deck, input, showroom, the frame loop, `window.__drive` test hooks. `buildDistrict`, `enter`, `pickLights` (12 nearest lamps), `drive` (casual only), `makeCampaign`, `showroom`, `bind` (keys) |
| js/campaign.js | `Campaign`: free roam, both-way traffic, rivals, events, skill chains, markers, `swap`, `hud()`. `G/local/where` convert between loop metres and a district's `s` |
| js/drive.js | `Body`: tyre, engine and wall physics in road space (`touch` is the answer to any wall, `reach` the car's outline, `loose` 0 to 1 and `swing` the slide: while `loose` is 0 the car simply grips); `profile`, `accel`, `lapTime` for rivals and par times |
| js/crash.js | `HULL`: every car's hitbox. `collide`: car against car, used by campaign.js `bump` and city.js `contact` |
| js/nights.js | Changing nights in free roam: which night, its looks blended from the district's own values, thunder, fog halos, bonuses. `?dev` starts clear |
| js/typhoon.js | The typhoon, one of the nights: `TRACKS` over the map (`eyeAt`), `strength`, `calm`, `gusts`, `openness` of each road, an event's own storm (`scene`), prizes. `camp.storm`: `k`, `bare` (with how open the road is), `eye`, `side`, `along`, `wx, wz`; `push` after each step of the car. Looks: js/typhoon-look.js |
| js/typhoon-look.js | The typhoon's look: spume, flying and rolling things, waves, lightning; sets `uGale`, `uCloud`, `uFork`, `uZap`, `uFlick` and the rain's `uWind`, `uDrift` |
| js/battle.js | Highway battles: rivals cruising the loop in free roam, the challenge by headlights, line-up, rules, result. `camp.battle`, `challenge(rivalId, stake)`. campaign.js `race` still moves the cars, to the speed set in `r.goal` |
| js/meet.js, meet.css | The car meet at Shiokaze Parking (Tokyo Bay, s 2030): the place, who is there, talk, its camera, lamps and screens. `camp.meet`; push to `camp.meet.offers` to add a button on a rival's car |
| js/slips.js | Pink slips: who offers, what may be staked, the race (an event made on the fly, `ev.slip`), quitting. `camp.slips`, `offer(rivalId)`, `start(rivalId, carId)`. Cars move only in career.js `settle` |
| js/career.js | Pure data and money: cars, parts, `specOf`, events, rivals, traps, shops, `Career` (state, prices, medals) |
| js/menu.js, campaign.css | Campaign screens and HUD, keyboard focus. `SCREENS`, `mapScreen`, `drawMap`, `hud` |
| styles/city.css | The first look of the campaign's menus, Living city, over campaign.css (`data-look="city"`) |
| js/uilook.js, styles/sleeve.css, styles/deck.css | The looks to choose from (Settings, Menu look; kept in the browser): `LOOKS` mix (sleeve menus, stereo on the road), sleeve, deck, city (the first one, styles/city.css). `data-look` on the menus, `data-menus` and `data-road` on the page. `arrange` the pause menu, `equalizer` the parts, `createSpeedo` the speed (`D.speedo`). tools/page/uilook.js takes the pictures |
| js/title.js | The start screen's picture: the player's car drives itself, `SPOTS` and `SHOTS`. `S.show` is true meanwhile |
| js/aside.js | The pieces of the HUD step out of each other's way, six times a second: `ORDER` (who keeps its place), `NARROW` (who only goes up and down), `place` (pure, Node). Messages over a menu go beside the panel or into its head |
| js/grandloop.js | The grand loop (`loop1`, 47 km): its way from `route()` through eight places, the run, splits, gold times, results rows |
| js/pins.js | The pins of the full map: `gather` (pure, Node). A pin always stands exactly at its place; where several would overlap, the highest rank stands for all and carries their number, and they come apart as the map comes nearer |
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
| js/laptop.js, js/laptopcab.js, laptop.css | The onboard computer: what it notices (`Watch`), says (`SAYS`) and draws, for the road (`APPS`) and in large print for the cabin and phones (`NEAR`); the laptop standing in the cabin |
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
| js/request.js | Request in the pause menu: `address` (the filled in GitHub form, Node too) and the window. Sends nothing itself. Read what came in with tools/requests.mjs |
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
| js/mechanic.js | The mechanic (Node): `pack`, `unpack` (damage saved per car), `bill`, `towFee`, words. Screen `mechanic` in js/carhealth-ui.js, card `towed` in js/menu.js; `tow`, `stow`, `unstow` in js/campaign.js |
| js/kintsugi.js, js/kintsugi-ui.js, kintsugi.css | The gold tree: `NODES`, `LINKS`, `effects` (becomes `camp.harm.kin`), scars and the save `state.kintsugi` (pure, Node); the bowl. Earned through `camp.scar(key)` |
| js/guard.js | Tougher parts as data (Node): `GUARDS`, prices, weight, `shares` (how much of a blow gets through, `harm.guard`). Saved as `state.cars[id].guard` |
| js/carhealth.js | How healthy and how tough a car is (Node): `condition` (health as the bar on the road, a word, the worst part), `toughness` (a crash test with js/harm.js against an ordinary car: `less`, shields, per part, crashes to a wreck), `bestNext`, `guardFor`/`gearFor` (what belongs to a part), `callouts` (where the lines of the drawing end, none crossing) |
| js/carhealth-ui.js, carhealth.css | Screen `mechanic`, Car health 車両診断: three ratings that are also the lists (repairs, tougher parts, gear), the drawing of js/damageplan.js with its names. `healthButton`: the way in from Tune and the setup. What is open lies in `sel.health` of js/menu.js |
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
| js/warehouse.js | The skill floor of Warehouse 88, rules only (Node too): the oval and its ramps, the 24 moves in their families with their words, the cars that come out, `Lesson`, what it pays, the save (`floor`). Its `di` is `HALL`, 88 |
| js/skillfloor.js | The same in the game (`camp.school.floor`): the club's car, in and out, the practice cars, the chain without pay, the card `#skillcard` (lessons.css) and the screen `skillfloor` |
| js/districts/warehouse.js | Its picture: hall, stage, crowd, arches, lasers, ramps. Built on the first visit, then kept |
| js/tricks.js | Spins and whips read off how the car turned (Node too): `Tricks`, owned by `Moves` in js/chains.js. Its numbers are on the rewind tape (`KEPT`) |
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
| js/dares.js, js/dares-ui.js | Dares: `KINDS` (where each fits, what it asks, its clock), pay, save, pure (Node); when one comes up, the line `#dare` (`camp.dares`, `force({k, level})` for tests). They go on in a police chase (`camp.roaming`) and pay `times(heat)` as much |
| js/sway.js | How bodies move on their springs, campaign only, looks only: `tune` (a car's springs), `Body` (your car, pure), `Nod` and `short` (everybody else), `hang` (wheels in the air), `Sway` (`camp.sway`: `step` after each step of the drive, `frame` once a frame). The balance is at the top |
| js/headshadow.js | Shadows from your headlamps (`pipe.heads`): `SHADE` (what headLight() in kit.js asks, and the campaign's beam `headBeam`), `HeadShadow.frame` once a frame before all else, `ready` (shaders of a new place), the balance at the top (`LAMPS`, `BULB`, `DARK`, `CARS`, `SIZES`) |
| js/real.js | Real handling, pure (Node): `Real` (`camp.real`, on the player's body as `body.real` while the rule is on): `hold` (loads and grip), `push` (engine), `stop` (brakes), `side`, `work` (heat and wear), `mark` (what each wheel leaves), `begin`, `leave`, `keep`. The balance is at the top |
| js/real-ui.js, real.css | What is seen and heard of it (`camp.feel`): the discs, `four` for js/fx.js, the sounds, the display |
| js/puddles.js | Puddles, pure (Node): `lay(id)` the table of a road, `depth`, `Puddles` (`camp.puddles`: `fill`, `set`, `step`, `wheels`, `feel` for js/drive.js). The balance is in the constants above the class |
| js/poolshape.js | The shape of a puddle in numbers and in GLSL side by side, how the water looks, `pooled` (every road surface passes through it) |
| js/splash.js | What is seen and heard (`camp.splash`): switches the shader part on and off (`live`), sheets, drops, mist, wakes, windscreen, sound; `SPRAY` per level of picture quality |
| js/fuel.js | Fuel as data and rules, pure (Node): `STATIONS`, `CHAINS`, `tankOf`, `burn`, prices, `walls` of a forecourt, the save (`levelOf`, `setLevel`, `cleanFuel`), `nearest`, `LINES`. The balance is at the top: `LOW`, `RESERVE`, `CHASE`, `CAN`, `FILL` |
| js/fuel-look.js | Their look: the station, its ground (a road material with the canopy's light in it), pole, people, can, what is cut out of the city for them |
| js/fuel-world.js | The same in the game (`camp.fuel`): `SITE` (how each fits its place), raising them, serving, use, the reserve and the empty tank (`reserve`, `empty`), the can, `hud` |
| js/fuel-ui.js, fuel.css | The gauge by the speed, the pump's display with the attendant's words, the pump sign for the maps |
| js/club.js | House mode, pure (Node): ten medals open it (`NEED`), its switches in the save (`state.club`, only what differs). Called "club" in the code because `camp.house` is the house rules |
| js/club-look.js | Its picture: the pieces of shader that render.js puts into the last pass behind `#ifdef HOUSE`, the trails (`echoPass`), the lasers. Made when first switched on |
| js/club-ui.js, club.css | `camp.club`: `frame` once a frame (`look` for the pipeline, `trip` 0 to 1 while nitro burns, `trail` for fx.js), being told that it is open, the screen `club` under Settings |
| js/clubnights.js | The house campaign, pure (Node): `FLOORS` with their nights, `TINTS`, `SHOWS`, what is won (`hasSong`, `hasTint`, `hasShow`), `settle`, `Set_` (one night: people, clock, stars). Saved as `state.club.nights` |
| js/gig.js, gig.css | A night on the road (`camp.gig`): the floor on the HUD, start, end, `result` for the screen `clubresult` |
| js/gigtraffic.js | Who is on the road while a house night is played: `PLANS` (how many cars and which patterns, by what the floor likes), `wave` (a pair, a slalom, a line on the beat, somebody quick to sit behind), `crowd` (puts them on the road, for the ring and the wide roads), `share` (all other roads: only fewer cars), `release` |
| js/club-screen.js, js/clubrooms.js, js/sleeves.js | The screens `club` and `clubresult`; the drawn floors; the covers of the records |
| js/flow.js, js/flow-ui.js, flow.css | Flow state (`camp.flow`, `k` 0 to 1 for the picture): rules and the automatic driver (Node too); charging (`charge`, the bar; `stock`, 0 to `CUPS` cups saved up, which knocks never touch), the meter, handing the car over |
| js/clubtunes.js | The house songs, `mode: 'house'`, played by `playHouse` in js/music.js. `acid` is a line of sixteen steps |
| js/clean.js | What counts as a knock, one rule for everything that wants to be driven clean and for the skill chain on the open road: `KNOCK` (3.5 m/s), `Knocks` (`camp.knocks`, once a second), `after` (what a knock takes off a clean drive) |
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
| js/fanclub.js, js/fanclub-ui.js, js/fanhouse.js, js/fanclub/room.js, fanclub.css | Fan club: rules and data; road and page; the live house in 3D (`camp.live`) |
| js/luck.js, js/luck-ui.js, js/luck/{make,room,machines,figures}.js, luck.css | Fukubiki Hall: tickets, odds and save; `camp.luck` and the page; the room, its machines and the 24 figures |
| js/twins.js | Fewer shader look-ups: repeated meshes (InstancedMesh) are drawn with a stand-in that reads everything from the real material. `useTwins(r)` wraps the renderer's `renderBufferDirect` once, in js/render.js |
| js/cars/armour.js | What the six armoured cars share: finishes, `forge` (plates, arches, hooks, skid plate), `steelWheel`, `cabin` with its cage. Not a car |
| js/cars/kabuto.js, tsumuji.js, inoshishi.js, kamoshika.js, yokozuna.js, yajiri.js | The armoured cars of Tekkotsu Works, each a record with body, wheels, cabin, event and `armour` (read by `armourOf` in js/guard.js, used in `bruise` of js/harm.js) |
