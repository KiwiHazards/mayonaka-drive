# Task 53: The car plan

From ten cars you can buy to twenty-two, each a kind of car the game does not have yet, plus more to see in traffic. The owner's words: "a lot more cars", and for the police side "more of that Need for Speed Hot Pursuit feel": so the late game gets imported exotics worth being chased in.

This is a plan for several branches and pull requests, not one. **Part A comes first and alone.** After it, parts B to E are one pull request each, in any order, and part F at any time.

Read [19-start-here](19-start-here.md) and [agents](agents.md) first: their rules apply. Read CLAUDE.md, and in STATE.md the sections on class X, the legends and (once it is there) the second-hand lot.

## Before you start
- **Task 46 is built** (on the branch `claude/ecstatic-knuth-18wlex`; wait until it is in `main`, or branch from there). It adds the first three cars beside the seven and with them the way a new car is entered: js/lot.js (data: `LOT_IDS`, chapters, swaps, book goals, events), js/lotcars.js (bodies), js/lotcabins.js (cabins), and one row each in `HULL` (js/crash.js), `CAR` and `PLATE` (js/fitted.js), `DOOR` (js/wear.js), `CARS` (js/setup.js), `STYLE` (js/mirrors.js), comfort (js/taxi.js) and `hand` (js/slips.js). `CAR_IDS` is still the seven: everything that can be bought is `[...CAR_IDS, ...LOT_IDS]`. Events may have `only` (that car alone) and `fleet` (everybody drives that model). Read docs/reports/46.md and "Things that bite" in CLAUDE.md. Tests: `tools/lot.mjs`, `tools/page/lot.js`; `page/fitted.js` and `page/slips.js PART=rate` take `ONLY=car,car`.
- Tasks 47 to 52 are being built in another session (driving school, zones, stamp book, lucky cats, night cups, test drives with dyno and selling). Do not build them again. Task 54 (police and chases) is another person's: what you owe each other is under "Shared with task 54".
- Look at the open pull requests first, so nothing is built twice.

## The cars today
| Class | Have | Kind |
|---|---|---|
| D | Hoshi Momo Turbo, Hayama Tsubame GT, Hoshi Hakobi 360 (46) | kei turbo fwd, light coupe rwd, kei truck |
| C | Ginza Royale, Kitano Kagero 180, Hayama Shirakaba Turbo (46) | big saloon, turbo coupe with pop-up lamps, awd estate |
| B | Musashi Suisei RS | rotary coupe |
| A | Kitano Raiden R, Aoyama Shinkiro (46) | awd six, mid-engined wedge |
| S | Aoyama Gekko | supercar |
| past X | three legends, won, not bought | |

Thin: class B, class S, front-wheel drive, open cars, anything heavy, anything foreign, anything old.

## The new cars
Names are proposals. Japanese brands are the game's six (Hoshi, Hayama, Ginza, Kitano, Musashi, Aoyama). The foreign makers are invented: before using one, search that no car maker of that name exists or existed, and pick another if one does. Correct, natural Japanese for every `jp`.

| Part | Car | Kind | Class | Drive | What it is for |
|---|---|---|---|---|---|
| B | Hayama Kamome カモメ | two-seat roadster, roof down | D | rwd | the pass. The first open car: the driver's head and the cabin are seen from outside |
| B | Hoshi Kirara 16V キララ | hot hatch | C | fwd | downtown. Lifts a rear wheel, tucks in off the gas |
| B | Musashi Fubuki 2000 フブキ | boxy coupe of the early 1970s, carburettors, wing mirrors on the wings | C | rwd | old iron: slow steering, a long slide, the best sound in the game |
| C | Kitano Inazuma 4WD イナズマ | short rally saloon, box arches, roof vent | B | awd | wet nights, snow, the pass |
| C | Ginza Miyabi GT 雅 | long twin-turbo grand tourer, heavy, digital dashboard | B | rwd | the expressways: slow to turn, very fast in fifth |
| C | Hayama Yadokari ヤドカリ | one-box van, lowered, engine under the seats | C | rwd | the drift van: tall, narrow, comic, and good at it |
| D | Bellavia Tempesta (Italy) | V12 wedge, doors that open upward, wide as a lane | S | rwd | the poster on the wall. Hard to see out of, hard to place |
| D | Falkner 93 Turbo (Germany) | rear-engined coupe, round lamps, whale tail | A | rwd | lift off in a bend and it turns round. The one that bites |
| D | Marlowe Stallion 7.0 (America) | big V8 coupe, long bonnet, live axle | B | rwd | all power, no brakes, no grip: a drag car that must be coaxed round bends |
| E | Aoyama Tengu LM テング | a Le Mans car made road legal: long tail, covered rear wheels | S, near X | rwd | top speed, and aero that only works when fast |
| E | Kitano Oni S4 オニ | rally special, mid engine, awd, air scoops on the roof | A | awd | violent boost, short gears |
| E | Hoshi Mame Sport マメ | kei sports car, mid engine, gullwing doors | D | rwd | the smallest hull in the game: gaps nobody else fits |

Stock, none may beat the best existing car of its class on `lapTime` by more than 1 %. Class always comes from `shown(strength(...))`: tune the numbers until the class in the table is what the badge says. Prices fill the gaps in the ladder (480,000 to 14,500,000 today); the imports cost more than a Japanese car of their class.

## Part A: the ground (first, alone)
Twelve more cars must not make the game slower to start or heavier to hold.

1. **A car is built when it is first shown.** Find what is built at start-up today (`buildCar` in js/fleet.js, the showroom, rivals in `battle.ready`, the title's picture) and what 46 did. From now on a body, its cabin and its parts' looks are made the first time the dealer, the garage, a race or a film needs them, behind the fade that is there anyway, and a car not seen for a while is freed again (geometry and textures, proved by counts before and after 40 visits to the dealer). Start-up time and memory after start-up: no higher than before this part, measured.
2. **One table per car.** After 46 a car is entered in many files (stats, hull, cabin, mirrors, door lines, paint, parts' looks, book, setup limits, cameras). Bring what can be brought into one record per car in the car's own file, read by those files, so a new car is one file and one line. The seven and 46's three keep their exact numbers: `tools/physics.mjs BASE` identical, `tools/page/hull.js`, `fitted.js`, `interiors.js`, `mirrors.js` unchanged pictures (0 pixels).
3. **One test that knows what a whole car is**: `node tools/car.mjs ID` and `tools/page/car.js ID=`, which run every per-car check there is for one car (rating and class, lap time against its class, buying, parts and swap, saves, hull against model, slides, walls, cabin, mirrors, parts on and off, paint, wear, book, garage and dealer cameras, a film) and print one table. Exits with 1. Every later part is done when this passes for its three.
4. **Engine voices.** Today: `kei`, `four`, `six`, `rotary`, `vee` (js/music.js). Add what the table needs as data, not as new code paths: a carburetted six, a flat six, a V8 with an uneven beat, a V12, a small triple. A headless browser cannot judge sound: write sound files (`tools/page/radio.js PART=sound` and `tools/page/legend.js PART=sound` show how) and ask the owner to listen before each goes live.
5. **The dealer can hold them.** Harbour Motors' screen today lists seven and 46's three. It needs groups (New, Second-hand 中古車, Imports 輸入車), each a row that scrolls, at 1280x720, 390x844 and 844x390, by keyboard, touch and gamepad. Imports open with chapter 4.
6. **The roof spot.** Every car's record gets `roof: { y, z, half }`: where a lamp bar or a taxi sign would stand, measured on the model. Task 54 uses it; nothing of yours does.

Done when the ten existing cars pass `tools/car.mjs` and `page/car.js`, start-up is no slower, and a made-up eleventh car (a copy of the Tsubame under another id, taken out again before the pull request) can be added by one file and one line.

## Parts B to E: three cars each
For each car:
- **Body** as js/fleet.js builds the seven: a silhouette that is known at 80 m in the dark, layered light, lamps that are the car's face, a plate, wheels that suit. No more triangles and draw calls than the heaviest of the seven. Put a still of each next to the seven (tools/shot.mjs, tools/sheet.py) and do again what does not hold up. Pixel art in full 3D: flat clean planes, strong edges, no noise.
- **Cabin** from the seat (js/interiors.js): its own dashboard, wheel and gauges' place, not a copy with other colours.
- **What makes it that car** in the driving, in numbers the physics already has (`steer`, `slide`, `turbo`, `aero`, `brake`, `drag`, drive, weight, gears). No new physics for one car, with two exceptions that part A may add as data if they are cheap and off for every existing car: weight to the rear (the Falkner turning round when the gas is lifted) and a roof that is open (wind sound, nothing else).
- **One event each**, at the end of `EVENTS`, only in that car, never needed for the story: on the road it was made for (see "What it is for"). Where rivals can be given the same body, a one-make race.
- **A rival who drives one.** Each part brings one new rival in `RIVALS` with a face (js/faces.js), a few lines, and one of the part's cars, tuned. They are out in free roam for highway battles from the chapter the car is sold in, come to a car meet, and can be raced for pink slips. They are in no story event.
- **Three found on the road**: after a part is in, its three cars also appear among the cars that rivals of old events may bring where their class fits and the event has no fixed cars. Only if `tools/page/events.js` still matches the live build in all 24 loop events; otherwise leave it.

Special to a part:
- **B** has the open car: decide once how a driver is shown (a simple figure, as the crowd's and the taxi's passenger in js/crowd.js `figures`) and what rain and snow do in the cabin (nothing is fine).
- **D** has doors that open upward: only in the dealer, the garage and the meet, as pop-up lamps are held for pictures (`hero.popUp`).
- **E**'s Tengu LM is near X stock: check `career.xOpen`, the X events and class X pars with it, and say what it does to them.

## Part F: more to see in traffic
Traffic today is a handful of models (js/cars.js). The campaign may have more; casual mode may not change by a pixel.

- A night bus, a kei van, a scooter with a delivery box, a flatbed lorry, and a **dekotora** デコトラ: a lorry dressed in rows of small lamps and painted panels, the king of the night road. Its lamps glow, they do not blink.
- Traffic body and glow meshes end with parts for the campaign only, cut off by draw range in casual mode (CLAUDE.md, "Things that bite"): new models go there. `tools/check.sh casual BASE` at 0.0 and `tools/page/signals.js` (casual triangle counts) prove it.
- Each has a size (`HULL`), a speed it keeps, a lane it likes: lorries and the bus stay in the kerb lane and never go downtown's narrow streets or the pass; scooters only downtown.
- Jump into traffic (js/jumpin.js `KINDS`) gets the lorry and the bus as kinds with their own feel and one challenge each.
- Chance must not move: `tools/page/events.js` matches the live build, `tools/city.mjs` and `tools/page/clash.js` pass (overlaps must be 0).

## Shared with task 54 (police and chases)
- Task 54 makes a police car out of any car by a design (black and white, js/livery.js) and a lamp bar on `roof`. So every car of yours needs `roof`, must take a design, and must not assume it is the player's.
- Its heavy police unit and unmarked car are its own models. If part F's flatbed is done first, tell them: their road block may use it.
- Both of you add to js/career.js and js/menu.js: only at the ends of lists, nothing moved, so the two merge.
- A retired patrol car you can buy (a police auction, once task 54's wanted level exists) is theirs to offer and yours to check with `tools/car.mjs`.

## Limits, for every part
| | Limit | Now |
|---|---|---|
| Triangles and draw calls of one car | no more than the heaviest of the seven | measure first (`tools/page/cost.js`) |
| Draw calls, worst place, with traffic | 550 | 549 with four police cars and the helicopter |
| Start-up | no longer than today | everything is built behind the logos |
| Memory after 40 visits to the dealer and garage | no more than after the first | not measured yet: measure in part A |
| Files | about 40 KB a car, drawn in code | no downloaded models or pictures |
| The seven, 46's three, casual mode, the 24 loop events | exactly unchanged | `tools/physics.mjs BASE`, `tools/check.sh casual BASE`, `tools/page/events.js` |

## What nobody can check in a headless browser
How each car feels, how it sounds, real frame rate. Say so in every report, and list for the owner what to try first: each new car for one lap of the ring and one run up the pass.
