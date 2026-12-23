# State

Last updated 23 December 2026.

Repository: https://github.com/KiwiHazards/mayonaka-drive (public), default branch `main`.

## Live
Artifact "Mayonaka drive: Tokyo", https://claude.ai/artifact/WRfDi1CqaMZNJMfxJpdX91 (public). Everything in `main` up to the commit that wrote this line, version `1797993505-8690`.
Newest part: lessons and How to play, a clean screen while driving, the race map, reversing, hitboxes and walls. Drifting is new too: the handbrake turns the car for as long as it is held (90s and 180s), slides hold at 25 to 50 degrees and swing over, all in `swing` and `loosen` in js/drive.js, checked by `tools/slides.mjs`. While no slide is on, the physics are bit for bit what they were. Its feel has not been judged by hand. Before that: start-up screens (HZRDS Studios, Chameleon Camps, autosave notice, start screen), save account, autosave icon, FPS counter. Start-up smoothness and its sounds have not been judged on real hardware.

## Police
js/police.js decides who comes, js/pursuit.js drives them, both used by the black cars of the bar's jobs too. Free roam only, after two finished events, never in a lesson or a highway battle: a warning first, then a chase with four levels of heat. Fines never take more than 4% of your money, never a car. Three "Shake them" events. A switch in the menu. Meets and battles cannot start until the police are calm (`Campaign.idle`). Checks: `tools/page/police.js` WHAT=notice, state, chase, soak.

## The bar and its jobs
Last Chorus on Sotobori-dori opens with chapter 2: nine jobs and a story with two sides (js/story.js, jobs.js, bar.js, faces.js, blackcars.js). `tools/page/jobs.js` IDS=all HOW=win, fail, quit or story. Hardest for the automatic driver: "Nine years slow" (1 of 5) and "Old rules" (3 of 5); the last duel's pace is `RULES.duel` in js/jobs.js.
Checked after joining with battles, meets, pink slips and the workshop: casual mode 0.0, physics identical, and the scripts of both sides. Balance runs (win, soak) were made before that join. Not judged by hand: difficulty, sirens, frame rate in a four car chase.

## Street shutdowns
Events with `closed: true` have no traffic, and fences across the side roads. On the loop: Closing time, Graveyard grand prix and Moonrise (fences in Roppongi, where the side streets are). Downtown: three new timed courses (shut1 to shut3) with one way round. `tools/page/shutdown.js`: an automatic driver finishes all three with silver or bronze, all 141 rams at 47 fences held. Difficulty has not been judged by hand.
The barriers in the tunnel forks are gone: signs only, the lane picks the way.

## Mountain pass (task 13)
Tsukimi Pass, 3.3 km, 144 m of climb, six hairpins, by the kerb lane of the north tunnel from Shinjuku. Real hills with gravity in the physics. Five events (chapter 2: up; 3: drift, tofu; 4: rain, duel with Haruka) and a speed trap.
Automatic driver, keyboard, stock cars, seconds or points (gold, silver, bronze): Up to the moon 115 (120, 128, 139); I, ro, ha 1,900 to 2,070 points (3,200, 2,000, 1,000); Breakfast in the valley 108 to 113 (124, 133, 144); Rain on the moon 109 to 114 (114, 122, 132); the duel is lost by 3 to 35 m.
24 round trips in traffic with six cars: no bad value, no stop. Not checked: feel, sound and frame rate on real hardware; gold in the drift.

## Next
Tasks 7, 8 and 9 (track A) are built. Tasks 10 to 12 (track B) are open: docs/tasks/7-12-start-here.md. The mountain pass (task 13) is built on branch `add-pass`, see below.

## Gauges
Garage, Gauges: seven clusters (40,000 to 2,400,000 yen) besides the free standard one, five light colours, and four extras (shift light, boost gauge with peak hold, start-up sweep, speed chime). Bought once, fitted per car; a new car starts with those of the car you came in. Saved as `gauges` (owned) and `cars[id].gauge` (fitted), both checked on load. A cluster with a nitro bar replaces the separate one. Check with tools/gauges.mjs.

## The shop and parts you can see (task 14)
The garage screens are inside Night Owl Tuning (js/workshop.js, js/workshop/room.js): your car on the bay, a view for each screen, Gen by the bench, and the part you look at on a turning stand (js/parts3d.js, 36 models, one draw call each). Bought parts also show on the car, yours and rivals' (js/fitted.js); a rival wears the engine, tyres and brakes you would win from them in that chapter. Looks only: hitboxes and speeds are as before. The gearbox and the first turbo level show only on the stand. The dealer still stands on the street.
Any level bought stays with the car (`cars[id].had`) and older ones, or factory, go back on for nothing. Nothing in the garage is paid for on the first press: it shows, then a bar asks.

| Check | Result |
|---|---|
| `tools/page/workshop.js` at 1280x720 and 390x844 after merging, 844x390 before | All ok. 30 visits by five ways out. At most 89 draw calls and 0.21 M triangles without parts on the car |
| `tools/page/parts3d.js`, `tools/page/fitted.js` | 36 parts, 0 wrong; 170 ok, 0 failed: all seven cars go back to exactly as built, no number plate covered that stock shows |
| `tools/parts.mjs`, `tools/buys.mjs` | 3,000 random runs keep every part and yen; preview, ask, pay and back by keyboard at two sizes, a double tap pays nothing |
| A race with five rivals, driver's view and chase | 505 draw calls before, 526 with every part on. The fullest meet: 304 and 0.89 M triangles |

Nobody has judged the shop's frame rate, the drag and pinch by hand, or how the parts look at speed. On an upright phone the wide lens stretches the biggest parts a little.

## Hiring Gen (task 15)
From the garage or the mechanic's notes: ¥60,000 for a night, which is 20 minutes at the wheel; the clock stops in menus and carries over closing the page. He then says how you drive, offers a setup for an aim (Quick, Slide or Easy) with before and after and a measured reason for each change, and the best mix of the parts you own for a class. "Put mine back" undoes his setup. The free notes are as they were.

| Check (`tools/gen.mjs`, made-up drivers on factory setups, on a drive he does not search with) | Result |
|---|---|
| Grip driver: momo, tsubame, raiden | 1.9%, 4.5%, 10.0% better |
| Slider: the same cars | 7.6%, 7.7%, 3.3% better |
| Clumsy driver on keys | momo 1.2% better; he finds nothing worth changing on the tsubame, and nothing for Easy on the raiden, and says so |
| From a setup made worse | Better or level. The slider's raiden is 0.18% slower there (about 0.03 s a lap) though 1.4% better on his own test: the check calls within 0.25% level |
| 200 random garages, parts for a class | Never over the class, never beaten by a random or a greedy mix by more than 0.01% |
| 5,000 broken saves | No exception, cars and money untouched |

A search takes 3 to 14 s, spread over frames. The driver he tests with is a model: nobody has judged by hand whether his setups feel better.

## Highway battles (task 7)
Rivals cruise the loop in free roam, one at a time, two on the expressway. Close behind one, flash the lights (G, gamepad Y, or tap the sign) to race from where you are: line up at 80 km/h for three seconds, then 200 m ahead wins, or the lead after 5 km. Losing costs nothing. The first win over someone pays 0.6 of their chapter's smallest event, later ones 0.35, halved again each time in one night. Someone you have beaten comes back up to 6% faster. Results are kept in the save as `rec`.

| Check (`tools/page/battle.js`) | Result |
|---|---|
| 41 rules: win, loss, both ways after 5 km, stopping, turning round, crash, shop, event, all three district changes, inside a tunnel, refused, called off, by key, tap and gamepad | Pass, six runs of six |
| 225 battles by an automatic driver, 15 for each chapter and level (careful, average, quick) | Wins by chapter: 73%, 69%, 47%, 58%, 38%. Middle length 23 to 75 s, longest 161 s |
| 20 minutes of free roam | 0 of 538,885 car frames with a rival inside traffic, no bad value, no rival left behind |
| The 24 loop events with fixed random numbers | Identical to the build before |

The driver's level hardly changes who wins: this driver loses most of its battles by hitting traffic, not by pace, so the difficulty needs a person. Nobody has judged the feel, the sound or the frame rate.

## Car meets (task 8)
Shiokaze Parking on Tokyo Bay (marker at `di` 2, s 2030): stop there in free roam and press Enter (Start on a gamepad). Your car among 5 to 7 others, who change with the chapter and each visit, now and then a rare one. Drivers talk differently once beaten, once they have won, or if you drive the same car. Look closer, Challenge (a highway battle, back on the road) and Show yours: fans for the work in your car, once every 10 km, saved as `shown`. Menus now work on a gamepad everywhere. There is one meet so far.
`tools/page/meet.js` passes; `tools/meet.mjs` passes by keys, touch and a made-up gamepad at 1280x720, 390x844 and 844x390. The fullest meet is 294 draw calls and 0.86 M triangles. 40 visits leave nothing behind, and over 240 the number of shapes stops growing at the seventh.

## Pink slips (task 9)
From chapter 2, with two cars or more, a rival at a meet may race for keeps (js/slips.js). The card shows both cars, takes two presses and never focuses the risky one. One 4200 m race on closed streets, no retry. Leaving after 10 s (quit, title, closing or reloading) loses; a page crash never does, so killing the browser escapes a loss. Not to be staked: your last car, or your only car for an unfinished event. Winning a model you own gives money or its look. A rival who takes a car drives it, in story events only within the class limit and at their usual pace, and offers one chance to win it back. They are at every meet until you have tried, whatever the chapter. Cars move only in `Career.settle`; the save key is `slip`.

| Check | Result |
|---|---|
| `tools/slips.mjs`: 10,000 random sequences with quits, page closes, broken saves, failed writes, two devices | Cars and money always add up, always at least one car |
| `tools/page/slips.js PART=flow` and `PART=meet` | 40 and 19 checks pass, the second through a real meet with its buttons and fades |
| Automatic driver at 0.9 | Won 47% of 140 races, 35 to 60% by car. 26% at 0.86 and 60% at 0.94, so the driver decides |

Nobody has judged the feel, sound, frame rate or difficulty of either, nor tried a real gamepad, a real phone or the live cloud save. The Japanese has had no native check.

## Reversing, walls and hitboxes
Reverse steers as a real car does and needs 0.2 s at rest with the brake held. Below about 22 km/h, and always in reverse, `Body` rolls about its rear axle with no tyre model; above that, open-road driving is bit for bit what it was. Any wall is answered by `Body.touch`. Cars collide as the oriented boxes in js/crash.js. Checked by `tools/crash.mjs`, `tools/page/hull.js` and `tools/page/reverse.js`; how it feels has not been judged by a person.

## Tofu runs
The tray follows the car's weight half a second behind (`Campaign.slosh`): taps and kerbs do nothing; a corner or stop held hard past 0.85 g, a slide past 14 degrees, or a hit (`jolt`, once per hit, at most a fifth) spills. The bar reads "Spilling" and turns red while it rises. Medal times and rewards are unchanged. Measure with `tools/page/tofu.js`. Not yet tried by a person.

## Flashing signs
Billboards flashed because their pictures lay 2 cm over their backing, finer than the depth buffer at a distance (near plane 8 cm). Fixed: sign modes are pulled nearer in depth, outside cameras use a 0.3 m near plane, the random blackouts of modes 3 and 5 and of the event marker are gone, the star sign no longer goes dark. Measured with `tools/page/flicker.js`; not judged by a person in motion.

## How `main` got here
1. All source reformatted with Prettier. No behaviour change: see Checks.
2. Plug-in points for the next features. The "Coming soon" setup screen is gone: the drift tuner is behind it now.
   - campaign.js: `this.log = new DriftLog()`, stepped every physics step, `take()` feeds skill feats, `hud()` returns `slide`; inputs `clutch` (F, gamepad X) and `fine` (Z) feed the clutch kick and fine control
   - menu.js: `createTuner(kit)` for the setup screen, `createSlideGauge` in the HUD

3. The tasks below, merged from `claude/modest-cannon-52gq4z`.

## Tasks
| Task | State |
|---|---|
| 1 Drift tuner and mechanic, 3 streets, 4 blocks | Done, in `main` |
| 2 Road network | Done, in `main`. js/net.js, js/city.js, js/districts/downtown.js, and changes in campaign.js, cams.js, main.js |
| 5 Map and GPS | Done, in `main`. js/gps.js, gps.css |
| 6 Put together | Built, checked, in `main`. Live |

What a player gets: in free roam the kerb lane at a tunnel fork leads to or from the city centre; downtown has 8 roads, 16 junctions, working signals and traffic; a minimap (K), next-turn guidance, and a full map (J) where any pin or road can be the destination. The 24 loop events keep to the loop and no fork opens during them.

Downtown has six runs and four speed traps. Runs are guided by the GPS, any road may be taken, and you carry on from where you arrived:

| Run | Chapter | What |
|---|---|---|
| Across the centre | 1 | Time, Ginza to Jimbocho |
| Tofu for Yurakucho | 2 | Tofu, from Akihabara |
| Corner study | 2 | Drift, 75 seconds, anywhere |
| Harbour in a hurry | 3 | Time, out through the tunnel to Harbour Motors |
| Night shift supper | 4 | Tofu in the rain, to Night Owl Tuning |
| Beat the last train | 4 | Time, Shiodome to Suidobashi in heavy traffic |

| Check on the joined build | Result |
|---|---|
| Physics at default setup, 7 cars; casual mode, 18 frames | Identical to the live build |
| `tools/page/events.js`: all 24 events, automatic driver, fixed random numbers | Same time, place, distance, score and medal as the live build in all 24 |
| `tools/net.mjs`, `tools/grid.mjs`, `tools/setup.mjs` | Pass. Every road reaches every other |
| `tools/page/turns.js`: 16 junctions, 128 pairs of arms, two cameras, all ten cameras, 1500 crashes | No bad value, never out of bounds, camera never in a building; hand-over exact to under 0.0001 cm |
| `tools/page/forks.js`: 60 joint runs, 780 runs at the dividers, 40 simulated minutes | Pass |
| `tools/page/routes.js`: an automatic driver follows routes through real traffic, 2 x 20 simulated minutes | 33 of 33 trips arrive, 15 tunnel swaps, 46 hand-overs, no bad value, no car jumps |
| `tools/city.mjs`: 16 simulated minutes | 297 stop lines crossed, 0 on red, no overlap except cars the player had hit |
| `tools/gps.mjs`, `tools/page/gps.js` | Pass at 1280x720, 390x844, 844x390 |
| Soak both ways, drift score, keyboard flow, saves | Pass. Traffic on the loop still overlaps now and then (up to 340 of 9000 frames in one run), as before |
| Review by someone who built none of it | Five small faults found, all fixed: shoves through a divider (0 of 420 now), map and minimap keys in photo mode, an old shop return point, the turn card under the slide gauge |

Downtown takes 1.6 s to build in the container (behind the "Opening" fade). Heaviest frame of 64 views: 451 draw calls and 1.31 M triangles. The aim was 300 and 1.2 M; the heaviest event on the loop is 390 and 0.99 M.

Checked again after task 6: every line of the table above except `tools/city.mjs` (js/city.js did not change). Casual mode is still pixel-identical and the 24 loop events still match the live build exactly. New: `tools/page/errands.js` (16 edge cases of the runs) passes; `tools/page/runs.js` drives all six. On clear roads an automatic driver beats gold in all five timed runs; in traffic, where it never overtakes, it wins gold in the first two, bronze or nothing in the others. The drift targets come from an automatic drifter that scores about 13,000 in 75 s on the long straight; gold is 9,000. Nobody has judged the difficulty by hand.

Maps in events (branch fix-map): opponents are placed from their road, `s` and `lat`; loop events draw their route and finish; event markers only add light. `tools/racemap.mjs` and `tools/gps.mjs` pass. The black block on a real graphics card (NaN in the marker shaft) could not be reproduced in the software renderer.

## Earlier checks (before tasks 1, 3 and 4)
| Check | Result |
|---|---|
| Physics, all 7 cars, 240 s of random input against the live build | Bit-identical |
| Casual mode, 18 frames in 3 districts against the live build | Pixel-identical (difference 0.0) |
| 150 s drive each way round the loop | District swaps work, no bad values |
| Drift driver, tsubame, event drift1 | 6.8 points per metre (5.9 before the new slides; a point is now worth 0.24 instead of 0.33 per degree and m/s because slides are wider) |
| Restart, quit, title, casual start by keyboard and buttons | Pass |
| Saves: first save, new device, old local copy | Pass, against a stub database |

## Never checked by a person or on real hardware
Frame rate on a real graphics card, music and engine sound by ear, handling feel, a real gamepad, difficulty of chapters 3 to 5 (balanced with a clumsy automatic driver), the live cloud save.

## Known small things
Downtown: Akihabara and Ginza glow strongly up close, three corner designs per quarter repeat, far sign lettering is hard to read, parked taxis and bicycles are simple.
Lifting off the gas alone does not start a slide at the default setup (it would change today's handling).
Traffic cars overlap each other now and then in long drives. Every campaign car has the same dashboard in cockpit view.
