# State

Last updated 2 January 2027.

## Standing rule: merge straight into `main`
The owner's word, 1 January 2027: "yes for all things in this project just merge em straight away". It holds for every agent and session.
- Finished work goes into `main` at once. Do not ask first and do not leave it on a branch.
- Ship first, long checks after (the owner, the same day: "can't we just skip checks n ship"). Before the push only `node tools/pick.mjs quick` (half a minute: syntax, names that do not exist, does the game start), because one typo stops the whole website from loading. After the push `node tools/pick.mjs SINCE=<commit before it>` runs the tests that fit the change; it does not hold the push up. If one finds a fault, mend it and push again, and tell the owner.
- This file says what is new, and what had not been checked yet when it went out. Half-done work stays on its branch.
- Before that: `git fetch origin main`, merge it into your branch, settle conflicts so that both sides' work stays. Then `git push origin HEAD:main`. Never force-push `main`. If somebody was quicker, fetch and merge again.
- `main` is the live website, a minute or two after the push. Every push shows players "Update available", so push whole pieces of work, not every small commit.

## Standing rule: casual mode is no longer looked after
The owner's word, 1 January 2027: "we don't need casual mode maintenance". It is kept as legacy, not removed. Do not test it, compare it or hold work back for it. What older sections below say about keeping it the same is history.

Repository: https://github.com/KiwiHazards/mayonaka-drive (public), default branch `main`.

## Live
Since 29 December 2026 the website also has tasks 46 to 52 and, from the same day, the slip road fix, the police radio and chase report (task 54 part A), cars as records with the dealer in groups (task 53 part A) and the first road of the big map, the Chuo Expressway (task 45 part A). Since 30 December it also has fewer police chases, two new police cars, their tools and the police garage. Since the evening of the 29th it also has six more cars and two rivals (task 53 parts B and C), bounty and the wanted board (task 54 part B) and the Wangan line (task 45 part C). Later on the 30th came the UI without overlaps and the hot pursuit races (task 54 part C). On 30 December 2026, at the owner's word, it also got the last six cars and two rivals (task 53 parts D and E), hot pursuit races and more kinds of police (task 54 parts C and D) and Daikoku pier (task 45 part D). On 31 December the deeper skill chains and the dares followed. None of it has been judged by a person for feel, sound or frame rate.

Website, https://kiwihazards.github.io/mayonaka-drive/ (what is on `main`): since 24 December 2026 with film replays, night taxi, one save on every device, takedowns, custom paint, cars that remember, the mystery rival, your own keys, last train, slide boost, the gutter trick, pick your own way, seasons, jump into traffic, the second car meet and follow the sound (the owner has listened to its engine and likes it). Nothing else here has been judged by a person for feel, sound or frame rate.

Two artifacts are called "Mayonaka drive: Tokyo", one in each of the owner's accounts. A Claude session reaches only the one of its own account; the other answers "not found".
- https://claude.ai/artifact/GJPEsApWwxb2zoU4AJbgwU (slug `7be66de6-1979-4d86-8b72-dff940cf1113`, private to its owner). Version `1798675132-eb6f`, updated on 30 December 2026 at the owner's word: the game at commit b60dc47 (Asakusa), the same as `main` and the website. Earlier that day it held version `1798608025-c087` (commit c912f19), and before that `1798577692-d073` (commit e20f47f). Before that it held version `1798571240-891f`, level with the website. To update it: `git diff --name-status <commit it holds> HEAD -- index.html '*.css' js styles thumb.png vendor`, send what changed with `publish_files` in patch mode and name deleted files in `remove`.
- https://claude.ai/artifact/WRfDi1CqaMZNJMfxJpdX91 (public). Version `1798133426-84b4`: the game at commit 565ea0f, the YY and ZZ cars included. Not updated since: the sessions of 29 December could not reach it.
Newest part: lessons and How to play, a clean screen while driving, the race map, reversing, hitboxes and walls. Drifting is new too: the handbrake turns the car for as long as it is held (90s and 180s), slides hold at 25 to 50 degrees and swing over, all in `swing` and `loosen` in js/drive.js, checked by `tools/slides.mjs`. While no slide is on, the physics are bit for bit what they were. Its feel has not been judged by hand. Before that: start-up screens (HZRDS Studios, Chameleon Camps, autosave notice, start screen), save account, autosave icon, FPS counter. Start-up smoothness and its sounds have not been judged on real hardware.

## Slip roads stay standing in events (request #25, 2 January 2027)
The owner, through Request in the game: "right on tokyo bay i think the ramp goes msising during events". It did: an event hid every slip road and put the old wall back.
- The six beside the expressways (Tokyo Bay three, Shinjuku three) now stay, shut by a row of red and white blocks with amber lamps. A car is stopped exactly where it was before, so times and ghosts still hold.
- Still hidden in the three last train races, because the railway runs through the same place, and at their lower ends downtown.
- Checked with `tools/page/rampshut.js` on all six. Not judged by a person: looks at speed, and frame rate on a real graphics card.

## Requests from inside the game (2 January 2027)
Asked for by the owner: "add a feature request thing in the game itself and all those requests come here where u just build em".
- Request (要望) in the pause menu: type what the game should have, and GitHub's form for a new issue opens, filled in with the place, the car, the screen size and the build. The player presses Create there, so they need a GitHub account, and the request is public. No key and no network call in the game.
- `node tools/requests.mjs` lists the open ones. The owner's are built and go live at once. Anybody else's are shown to the owner first, because the website is public and what is built goes straight to it.
- Windows over the menu (save account, How to play, Request) now get every key: the menu used to eat Space, Enter and Escape there.
- Checked with real keys at 1280 x 720 and 390 x 844 (`tools/request-page.mjs`), with GitHub answered by the test. The first real request (#25) came through the same day.

## Flow states are saved up in cups (2 January 2027)
Asked for by the owner: a full bar fills "one small slurpee icon below it", up to three, and a crash does not take one away.
- Three paper cups of crushed ice under the flow meter. A full bar fills one and begins again at nothing. With three full, the bar rests until one is used.
- A knock still takes from the bar, never from a cup. The key (`]`), D-pad left or a touch on the meter uses one cup; the bar stays as it is.
- Rewind puts cups back as they were. Like the bar before, cups are not in the save: a reload empties them.
- js/flow-ui.js (`stock`), `CUPS` in js/flow.js. `tools/page/flow.js WHERE=cups` checks the rules. Looked at in 1280 x 720 and on a phone both ways; not played by a person, so whether three is too generous is open.

## Kurokami Motors opens from both lanes (2 January 2027)
- The garage on Mt Kurokami gave no prompt on the way down: 7.5 m from the far lane, and a shop reached 6.5 m. It has `reach: 11` now (js/career.js, read by `look` in js/campaign.js).
- `page/shops.js` put the car downtown for every shop and took meets for dealers. It now uses each shop's own district. It still says FAIL for two markers: `shadow4` (and `kirara1`) start 2 m from the Akiba garage, `open2` 2 m from the Ginza dealer. There the shop gets the prompt, not the event. Not mended.

## Car health (車両診断, 2 January 2027)
Asked for by the owner: "a different menu for the tougher parts and repair gear with a well designed damage schematic and rating system to make it easy to understand a car's health and durability".
- One screen for repairs, tougher parts and on-board gear. Left the car from above as a blueprint, all 18 parts named and coloured. Over it three ratings that are also the three lists: **Health** (per cent, as the bar on the road), **Toughness** (1 to 5 shields), **On-board gear** (fitted of 7).
- Toughness is not made up: the game crashes this very car by its own rules and compares it with an ordinary one. Ordinary 1 shield, every tougher part 4, armoured cars 4 to 5. A crash test says how many crashes at 43 km/h it takes at nose, sides and tail. A part shows its effect before it is paid for, and "Best next" is the most for the money.
- Pressing a part on the drawing opens its repair, what protects it, or the gear made for it.
- Ways in: Mechanic in the pause menu (not in the middle of a race), Repairs in the garage, Tune (the long lists are no longer there), and after a tow. Prices, effects and saves are as they were.
- js/carhealth.js, js/carhealth-ui.js, carhealth.css, `tools/carhealth.mjs`, `tools/page/carhealth.js`. Looked at in all three menu looks, upright and sideways phone. Not judged by a person.

## Dares in a police chase (2 January 2027)
Asked for by the owner: "don't make dares disappear when police chase starts and add a multiple if they do while being chased (by heat number)".
- A dare that is up stays up through a warning and a chase, and new ones come up in a chase too. Getting caught, a wreck, a battle or a trip still ends it without loss.
- Met in a chase, cash and fans are multiplied by the heat at that moment: heat 1 pays as always, heat 2 twice, heat 5 five times (`times` in js/dares.js). The line says "x3 pay". At most ¥3,520,000 and 1,760 fans before the house rules.
- Checked: `tools/chains.mjs`, `page/chains.js PART=rules`, `page/overlap.js PART=hud ONLY=dare` at four sizes (with a chase on). **Not judged by a person:** whether five times is too much, and how busy the screen is in a chase.

## Traffic of the house nights (2 January 2027)
The owner's words: "in the house mode challenges make decrease the traffic and put it into better patterns to do the skills".
- While a night of the house campaign is on, on average 2 to 7 cars instead of 10 (js/gigtraffic.js), and no buses or lorries in the patterns. Cars far off go home when the night begins.
- On the loop and the wide roads (Chuo, Wangan) they come in patterns that suit the floor, with empty road between: pairs to go between, slaloms of three for a weave, lines spaced to the beat, one quick car to slipstream (ordinary traffic was always too slow for that), single cars with a lot of room for drifts. Few cars come the other way.
- Downtown, narrow roads and the pass: fewer cars, never two abreast when they appear (downtown), on the pass nobody ahead of you to be stuck behind.
- The house rule for traffic still makes it thinner or thicker. People needed for the stars, free roam and events are as they were.
- Mended on the way: a slipstream brought from the loop never ended on the big map.
- A test driver (moved across the road, not steered) got more moves and fewer knocks than before with nearly every floor. Not judged by a person: how it feels, and whether the stars are too easy now.
- Found, not mended: `page/rewind.js` exact on the Chuo Expressway is not the same after a rewind. It was so before this; not known whether the game or the test is at fault.

## Upgrades paid for on their own button (2 January 2027)
Asked for by the owner: a double click on the upgrade button buys, no second box that asks.
- On Tune (parts, quick upgrades, engine swap), on Car health (tougher parts, gear) and on Extreme mods the first click shows "Click again to confirm" in small letters under the button (tap or press, by what you play with), the second click pays. The bar at the foot is gone there. Every other shop keeps it.
- A double click counts even when the panel moves under it. A held key does not pay. Anything else you press calls it off.
- Checked: `tools/quick.mjs` in three sizes, `tools/buys.mjs`, `page/xclass.js`, `page/myths.js`, `page/joined.js`.

## Typhoon night (台風, 2 January 2027)
One more changing night, from five medals on: about one night in eight, never in winter. The first one comes by itself, and Settings has "Typhoon: call one".
- It moves over the big map in about 12 minutes (three ways, js/typhoon.js). Both maps show its eye and where it goes. Gusts are announced a second before they push the car; open roads (bay, Wangan, Shonan) feel all of it, streets half, tunnels nothing. In the eye the rain stops: a prize once for each typhoon, and another for staying in it for a minute of driving.
- Three events with a storm of their own: `storm1` tofu run, `storm2` one lap against the clock, `storm3` race. No times of its own in the save besides `typhoon: {met, eyes, rides}`.
- Measured with an automatic hand: on the Wangan at 170 km/h at most 2.2 m off its line (0.8 m without wind), on the bay bridge at 140 km/h it touches walls in the bend that it just makes without wind. So slow down there. Nobody has judged the feel or the sound.
- The look (js/typhoon-look.js, docs/reports/67.md): slanted rain, spray, a front of leaves before each gust, newspapers, umbrellas and lanterns in the air, forked lightning, waves over the sea walls, and the eye with stars, a moon and its wall of cloud. At most 3 more draw calls. Clear and rainy nights are pixel for pixel as before. Seen as stills and one gust in six steps, never in real motion.
- The long checks passed after the push (`fast` and `damagechart` failed before too). Ten minutes of driving: fans 1.05 times a clear night, money the same, prizes of the eye apart.

## Armoured cars (装甲車, 2 January 2027)
Asked for by the owner: "a whole new strain of cars meant to take much more damage and beating before getting damage or breaking down? ones for drifitng, high speed, ramming, and more".
- A fourth group at the dealer, by an invented maker, Tekkotsu Works (鉄骨工房). Six cars, each with its own job, body, cabin, book page, engine swap and event:

| Car | Job | Class, price, chapter | Damage that gets through | Hits |
|---|---|---|---|---|
| Kabuto | The first one, a small 4x4 | D 284, 980,000, 1 | 50% | x1.25 |
| Tsumuji | Drifting, rollers on its corners | C 466, 3.2 million, 2 | 45%, 20% at sides and tail | x1.1 |
| Inoshishi | Ramming, a pickup with tusks | C 457, 4.1 million, 2 | 40%, 12% at the nose | x1.9 |
| Kamoshika | Bad roads, a tall 4x4 | B 547, 6.6 million, 3 | 42%, far less at wheels and suspension | x1.35 |
| Yokozuna | Taking everything, 2,560 kg | B 542, 13.8 million, 4 | 25% | x1.6 |
| Yajiri | High speed, 336 km/h | S 835, 21.6 million, 5 | 45%, one blow never costs more than a third | x1.3 |

- An ordinary car is a wreck after 11 blows of 12 m/s at the nose, these after 31 to 215. Light knocks do nothing to them. Tougher parts from Tune add to it. Ordinary cars take what they always took.
- The armour counts only in your own car, and hitting harder holds for police cars and rivals.
- Events `kabuto1`, `tsumuji1`, `inoshishi1`, `kamoshika1`, `yokozuna1`, `yajiri1`. Driven by the automatic driver: kabuto1 won, kamoshika1 silver, yajiri1 gold, the two "Shake them" won now and then. `tsumuji1` was not driven: its targets are those of the other drift events of its length.
- Car mastery has a page for each (js/mastery.js): what they learn from, a gift, two choices, a horn and a last test, each won by the automatic driver. "The whole board" still asks for 22 mastered cars, now any 22 of the 28 on sale, so that nobody loses it.
- Not judged by a person: how they feel, how they sound, and whether they make chases too easy.

## The skill floor of Warehouse 88 (技の床, 2 January 2027)
Asked for by the owner: "a tutorial inside a rave warehouse with the different skill moves and how to do them", then "more skills like tail whip 360 spinout", then pay and prizes for them.
- An indoor oval of 972 m round a stage with a crowd, in the club's own car. A card names one move at a time, its keys and how; cars come out to practise on; two ramps roll out for the jump. Any move can be picked from the list or skipped. R (or Again) starts it again.
- 24 moves in five families (`FAMILIES` in js/warehouse.js). New: tail whip, fishtail, spinout save, handbrake turn, 360, 720, donut, J-turn, sideways pass (js/tricks.js). They count in the skill chain of free roam too, not in races or battles.
- Clean hold: 1.5 s instead of 2.5 (the owner: impossible). Everywhere, not only in the hall.
- Pay: 10,000 yen a move, 100,000 a family, once; moves learned before that was there are paid on the next visit. The 60,000 for all of them is gone. All 24 give the club's Kagero as it stands in the hall (who has a Kagero chooses: its look and parts on theirs, or its worth) and the colour Hands up for House mode, which itself still opens at ten medals.
- Ways in: pause menu, How to play, the Warehouse 88 page and the locked door of House mode. Open from the first car on.
- Tests: `tools/floor.mjs` (pay), `tools/chains.mjs` (spins in three cars), `tools/page/floor.js` (a scripted driver learns them in the hall).
- Not judged by a person: how hard each move feels, the music there, frame rate with the crowd.

## Easier clean driving, chains and challenges (1 January 2027)
The owner's words: "clean driving is impossible is there any way we can lax what that means possibly thru an upgrade system", then "chains n challenges should be easier to do".
- One rule (js/clean.js): under 3.5 m/s (about 12 km/h into the wall or car) it is a brush and never counts. It was 0.6 m/s for tonight's list and the fan club, and any contact at all for clean kilometres. A knock takes 1 km off a clean drive instead of all of it. Invitations count touches by the same rule.
- Chains on the open road: a knock breaks them from 3.5 m/s (was 2.6), they wait 4 s (was 3), and a knock in the last second pays out. In events nothing changed.
- Dares: a quarter more time, lower numbers at the harder levels, a knock in the clean one takes 30% back instead of losing it. Tonight's list and fan requests: lower numbers for clean drives, near misses, slides and chains, same pay. What is on a list already keeps its number.
- New sixth skill tree, **Clean** (js/skills.js): harder knocks allowed, less lost for each, one knock allowed in an event that must be clean, chains that wait longer and forgive up to two knocks (three with a car's own), more time for dares.
- Checked: Node tests of everything touched, `page/skills.js` perks and screen in four sizes, `page/nightly.js` a and c, `page/rewind.js` counts and exact, `page/chains.js` rules. **Not judged by a person:** whether it is easy enough now. Turn `KNOCK` and `BACK` in js/clean.js, `WAIT` in js/campaign.js, `TIME` in js/dares.js.
- Known from before: `page/skills.js PART=perks` says "cash: 0 again is as before" is wrong, on the old build too.

## Onboard computer (1 January 2027)
Asked for by the owner: an old laptop wired to the car that flashes an error when a part is damaged, in the cockpit too.
- js/laptop.js draws one screen on one canvas. On the road it is a laptop at the right edge (laptop.css), which opens for about 5 s after damage and takes the place of your own damage chart while open. In the cockpit it stands on an arm beside the radio (js/laptopcab.js), always on, in large print because the picture there is only some 150 pixels wide. Phones get the large print too.
- Every part of js/harm.js has a code and three errors. Also: overheating, fire, hot brakes, and a full blue screen for a wreck.
- Themed things: it starts up when you change car, has three programs (diagnosis, engine log, police band with the distance of the nearest police car), a screen saver when standing, a progress bar for the repair kit, a pressure warning on long nitro, torn rows when jammed or with bad wiring, and dead lines and a crack as the car gets worse.
- Key: - (`pc` in js/keys.js), or a finger on it: closes errors, then the next program. Settings, Damage display: on damage, always, cockpit only, off; grey, green or amber.
- Flashes twice a second at most, and not at all with reduced motion.
- Not judged by a person: its sounds, and whether 5 s is right.

## Fukubiki Hall (福引会館, task 66, 1 January 2027, shipped before the long checks)
The owner's words: "add wheel spins and stuff like that that's well themed to the game (great graphics though)". Pause menu. Report with all odds: docs/reports/66.md.
- The midnight wheel (1 ticket, a token at the latest on the 25th spin), the drum (3 tickets), capsules (1 ticket, 24 figures in three sets, a full set pays a token), a shelf for them. Two paints are only won here.
- Tickets are won by playing, one free a night, never sold. The prize is drawn, paid and saved before the show, and the odds stand on the page.
- The fan club and the hall are both places of their own: `camp.live` and `camp.luck`, named side by side wherever the police garage is.
- Checked: `tools/luck.mjs`, both rooms one after the other in the game, one spin paid once, the pause menu in all three looks at 1280x720. **Not checked:** 844x390, sound, a gamepad, frame rate. Not built: stickers as prizes, figures on the dashboard.

## The grand loop (大周遊, `loop1`, task 63, 1 January 2027, shipped before the long checks)
Report: docs/reports/63.md. Chapter 5, against the clock, 47 km: Tokyo Bay, Wangan, Shonan, Mt Kurokami, Tama, Chuo Expressway, Shinjuku and back. Any class, light traffic, no police, 9,000,000 yen and 6,000 fans, splits at each place.
- Gold pace from 138 km/h (D, 20:26) to 186 (ZZ). An automatic Gekko drove all of it from the final line (bay s 1334) in 17:21, silver.
- **Not checked:** the whole way in traffic, rain or with damage, trains at the two crossings, touch, and whether the gold times suit a person.

## Fan club (ファンクラブ, task 65, 1 January 2027, shipped before the long checks)
The owner's words: "can we add smth to do with fans?", then "crazy good graphics" and prototype tokens for money with a limit by tier. Pause menu and Records. Report: docs/reports/65.md.
- Seven levels from 1,000 to 250,000 fans; fans are never spent. A live house in 3D: your car on the stage, a crowd that grows with the level, photo wall, posters, token counter.
- **Tokens for money:** 0, 1, 2, 3, 5, 8, 12 a night by level, from 4,000,000 yen, each further one that night a quarter more. A clock put back gives nothing.
- Groups of fans at the kerb on the ring and downtown, one request at a time, three sponsors with a sticker each.
- Checked: `tools/fanclub.mjs`, a token bought and a group greeted in the game, the page at 1280x720 and 390x844. **Not checked:** a request met and a deal paid in the game (Node only), a phone on its side, frame rate.
- Next: the groups at the kerb are too small and dark to notice.
- Second round (`docs/reports/65.md`): the groups at the kerb stand in a pool of light with a lit banner in the car's paint, beams and light sticks; a neon heart overhead grows with distance and is seen from 100 m. Not checked: frame rate on a real device.

## Two night cups, Over the top, a better driving line (tasks 60 to 62 and 64, 1 January 2027, shipped before the long checks)
Briefs in docs/tasks/60-loose-ends.md, reports in docs/reports/60.md, 61.md, 62.md and 64.md.
- **Old town cup** 下町杯 (chapter 4, class B: Shibuya, downtown, Asakusa) and **Snow and sea cup** 雪と海の杯 (chapter 5, class A: Shonan, Mt Kurokami up and down). An average automatic driver wins 11 and 10 of 20.
- **Over the top** 峠越え (`hot8`, chapter 5): a race down Tsukimi Pass against Haruka and Rei, two Interceptors after you. The average automatic driver won 11 and 12 of 20 on an earlier build, 3 of 5 on the last one.
- **Driving line**: `node tools/line.mjs` ends "all good" (was 14 wrong), also on the joined build. Left: `daikoku` in tools/leadline.mjs, where 20 to 23 of 24 turn in one sweep instead of all.
- **View**: the windscreen reaches the roof from the seat; in the campaign a zoom stays as set (64).
- Checked on the joined build: the game starts, rounds 1 and 3 of the one cup and 1 and 2 of the other start and drive, `tools/cups.mjs`, `tools/hotrace.mjs`.
- **Not checked yet:** `tools/check.sh all`, rewind in the new cup rounds and in `hot8`, phone sizes, how any of it feels, sounds or runs on a real screen.
- Known from before: `page/events.js PART=1 OF=2` stops with an error at js/sway.js:365, in the build before Kintsugi too.

## Speed fixes and a tidy-up (1 January 2027)
Asked for by the owner. Times are from a headless browser with software drawing: trust the direction, not the figures.
- The shaders for headlamp shadows downtown and on the pass are made while loading (`buildCampaign` in js/main.js). First entry: 690 and 773 ms before, under 100 now, no new shader.
- Making room for the slip roads passes over what is far from them (`reachOf` in js/districts/ramps.js): 5.9 s before, 3.7 now. The index lists came out identical.
- Positions are worked out once a frame, not once per view (js/render.js): about 1.1 ms a frame before, 0.3 now.
- About 150 unused variables, imports and small functions, two placeholder files and two dead blocks of styles are gone. The small radio now hides while a car is chosen in traffic (a wrong name in jumpin.css).
- Checked before it went out: the game starts, all city roads, every place of the big map and all 22 cars are built without an error. The pictures (19 stills, 0 pixels differ) were compared before the tidy-up. Run after it went out: all Node tests, the long drives, keys and saves, and casual mode in all three districts (0 pixels differ).
- Tests that were already failing before: `leadline` and `line` (task 60). `band` is mended: it lacked the new instruments of house music.
- Mended on the way: the repair kit's row in Tune never said which key to press. It asked `touch`, a name js/menu.js does not have; in a browser that is the page's element with that id, so nothing threw.
- **Shader look-ups** (js/twins.js), the last of the four: three.js searched for a shader 43 times a frame in `race2` and 6 downtown, now 0. Garbage in the race 524 KB a frame before, 337 now. 34 stills of places, a race, paint, wear and damage are the same to the pixel.
- `notes` is mended: it compared two careers that each drew their own scratches for a car they won. `fast` now tries the night parade with the three cars that may enter it, before it tried none. It still fails, and rightly: `parade3` is won by a good driver in 14 of 15 cases, by hundredths of a second, where the rule is at most 80%. A `pace` of 0.99 in place of 1 would do. Not changed, because existing events stay as they are: the owner decides.

## Menu looks (1 January 2027)
Settings, Menu look: Mixed (what everybody starts with), Record sleeve, Car stereo, and Living city, which is the look from before. Kept on the device. Mixed has the sleeve's menus and the stereo's speed on the road. One typeface per look. A bought gauge cluster stays as it is, casual mode never has any of it.
Looked at as pictures: fourteen screens at 1280 x 720, the main ones at 390 x 844 and 844 x 390; `check.sh quick` passes. Shipped before the long checks, at the owner's word. Afterwards an eighth of `page/overlap.js` PART=menus in both menu looks and an eighth of PART=hud with the stereo on the road, at 1280 x 720 and 390 x 844: what it found is mended (money beside the sleeve's pause menu and the stereo's clipped Back button are meant). Not run yet: the rest of it, the other two sizes, keys and saves, dealer, quick, touch. Joined with house mode's campaign and Your rise on the way to `main`: pause menu, house mode's floors and all seven pages of Your rise looked at in the sleeve and the stereo; the game starts. A style meant for every look must say `[data-look]`: some pages of Your rise said `city` and fell apart in the others. The workshop, police garage, paint shop, meet and bar have not been looked at in the new looks.

## Warning lamps, on-board gear, leaks and flat tyres (1 January 2027)
The owner's order: damage should be easier to see and, with full damage on, easier to live with.
- **Warning lamps** (js/warnlamps.js) at the right edge: thirteen symbols, amber when hurt, red when nearly gone, pulsing while it is acting up. The same symbols stand beside the parts at the mechanic and in Tune. Settings, Damage display switches them off.
- **On-board gear** in Tune under the tougher parts, two levels each: repair kit, brake ducts, reserve tanks, backup computer, tyre inflator, chassis control, fuel cut-off. All of it weighs 53 kg; the class stays. The repair kit (key `;`, D-pad right, or its button) brings the worst working part down to 30% in 2.5 s while you drive, once or twice per event, chase or visit to the garage.
- **On the road** (js/spills.js, js/dents.js): a hurt engine drips oil from 50%, a holed radiator coolant and a holed tank fuel from 30%. Streaks while driving, a puddle where the car stands, a splash at the blow. Tyres sag and bulge from 30%, burst at 80%. Rivals and police too. Nobody slips on any of it.

Checked: physics identical with a sound car; each gear level against the one below; lamps and button at four screen sizes with everything else on the HUD. Not judged by a person: how the numbers feel, the burst's sound, frame rate.

## "Update available" (1 January 2027)
Asked for by the owner. The website notices when a newer build is online (js/update.js) and says "Update available. Reload to see changes": a button on the start screen and in the pause menu, and one message on the road. Not in the pause menu while an event, battle, stake, chase or borrowed car would be lost. The campaign is saved first.
- GitHub Pages stamps all files anew with each release, so the page's own `Last-Modified` is enough: no version number to keep. A push that changes only notes shows it too.
- It asks 4 s after loading, every 5 minutes, and when the page is looked at again. Only the headers of index.html, from the game's own address.
- Browsers keep the files for ten minutes, so the button first fetches every file anew, then loads the page. Without a connection it says so and nothing changes.
- Never in the artifact, in `?dev` or on a local server (`?updates` switches it on there). Checked with `tools/update.mjs`.
- Who has the page open from before this release sees nothing until they have loaded it once by hand.

## No drift gauge any more (1 January 2027)
At the owner's word the panel that came up while sliding (angle, target band, Lock, Front and Rear bars) is gone, with its switch under Touch controls on phones. Driving, drift points and what the mechanic reads from your driving (js/drift.js) are as they were.

#### Your rise (成り上がり, tasks 60 to 65, 1 January 2027)
The owner's words: "whats some more upgrades and progression things ... for different aspects", "just all 6 using subagents n ship em quick but high quality n fun", then "can't we just skip checks n ship". A button in the pause menu, seven cards. What each does is told in docs/reports/rise-*.md, in full.
- **Driver skills** (60): driver points for everything, levels 1 to 40, five neon trees (Impact, Drift, Police, Street racer, Garage). Kintsugi stays the tree for taking damage and is one button away.
- **Take over Tokyo** (61): twelve areas held by twelve crews; their hold falls by what you do there and by three short races, then the boss. Rent each night, raids with three nights to answer, a last race.
- **Your crew** (62): 23 beaten rivals may join, four ride with you, six moves called with ' (right stick pressed, a button on phones), loyalty and a story each.
- **Car mastery** (63): ten levels for every car and a last test of its own.
- **Your garage** (64): a place in 3D under the railway in five steps, twenty things, your cars, a trophy wall.
- **Your name** and **Another night** (65): four ways to be known, sixteen invitations, fame after Moonrise; the story again with everything kept and a copy of the save.
- All effects work on the open road only, never in an event. An older save starts with what it has earned.
- **Checked after joining**: the game starts, an older save loads and reads back, page/rise.js, tools/again.mjs (23,114 checks), tools/sync.mjs, tools/keymap.mjs, syntax of every file, three screens looked at on a laptop's size.
- **Not checked after joining** (shipped first, at the owner's word): tools/check.sh, physics and casual against `main`, page/overlap.js, the phone screens, frame rate, sound, feel. Each report lists what its part had not checked. Likeliest faults: the boards of the crews on the road were never seen; the blocker of the crew was mended last and not run again; the last tests of Tengu, Shuten and Oni and some invitations may be too hard.

#### House campaign and flow state (1 January 2027, shipped before it was checked)
House mode is now a campaign: a club of six floors (B2 to the roof), three nights on each. A night is a set of 80 to 130 seconds in free roam: driving fills the dance floor, each floor likes something else, one to three stars. Rules: js/clubnights.js, on the road: js/gig.js.
- **To win:** 18 records (24 with the six that come with the door), four more stations (Alley Two-Step 79.1, Mirrorball FM 81.2, Slow Tide 83.5, Platform Zero 85.8), 13 colours, 7 light shows for nitro, with a soft light on the road that matches.
- **One key** (`[`, or Colours on the deck): a tap for the next colour, held for the next light show.
- **Menu:** the building with its floors, the crate of records, the lights, how a night ended, a sign in the pause menu.
- **Flow state** (`]`, D-pad left on a gamepad, a touch on the meter): chain moves fill it, then an automatic driver for 12 to 18 seconds with nitro that does not run out. It does no damage to your car.

Seen: the menu at 1280 x 720, colours and shows downtown in stills. `tools/radio.mjs` and `tools/club.mjs` passed before the merge. Songs -14.5 to -17.2 dB, no clipping.
**Flow state tuned (1 January 2027):** over the same traffic the old build hit something 10 times in 95 goes on the ring, this one 0 in 96, and 2 in 96 on seeds, a car (Raiden) and a player without hands on the wheel that it was not tuned on. As fast and as close as before (182 to 195 km/h, 36 near misses in 8 goes; 40 before). What it was: the wheel went back in the middle of a fast bend, and oncoming drivers swerved into whoever passed them on their kerb side. Now the driver waits up to 11 s for a straight, off the gas; **steering takes the wheel at once**. While it lasts the ring's traffic keeps 0.55 m further to its kerb, swerves away from you, and nobody new appears within 290 m. Older numbers from `tools/page/flow.js` (9 in 22) counted crashes of a test player who never steered.
**Known:** downtown 2 wall hits in 24 goes (one place, Sotobori-dori by its end, seed 11 or 12), the coast 1 in 8; the wait for a straight is often the full 11 s on the ring.
**Not checked:** the whole put together in the game; flashing of the new shows and of flow (Ripples first); a night played to its end, and its targets; menu, meter and colour chip on a phone; `tools/physics.mjs`, `tools/band.mjs` (its `NAMES` need `sub vox saw strings whistle hiss filt space`), `tools/page/club.js PART=screen` (old button names). Nobody has listened to the songs.

## House mode (1 January 2027)
Opens with medals in ten different events (`NEED` in js/club.js); a save that has them already is told once in free roam. Settings, House mode. Off until somebody wants it. It brings:
- Two stations, Basement Mirai (82.3, deep house) and Warehouse 88 (88.4, piano and acid), with three songs each. They are not on the dial before. While the mode is on, races and menus play house too, unless race music is off.
- Vivid colours. A switch of its own.
- Nitro: trails that change colour, edges that bend and fold into mirrors, lasers over the road, flames, road light and tail light trails in all colours, in time with the music. The middle of the picture stays clear, it is gone within a second. Full, soft (nothing bends) or off; soft to begin with where the device asks for less motion. No trails at the two lowest picture levels.

Checked: casual mode 18 pictures at 0.0 against `main`; the same twelve seconds of driving with it on and off; the whole picture never flashes, the worst twelfth 0.3 times a second (car standing, not a medical test); 10 more draw calls at most; songs -14.9 to -16.6 dB, no clipping; the page and the radio at three sizes. Nobody has listened to the songs, driven with the effects or measured the frame rate on a real graphics card.

After merging `main` (31 December) `tools/line.mjs` reports 14 lines wrong and `tools/leadline.mjs SEED=1` three. All are on places that `main` added (Mt Kurokami, Shonan, Shibuya, Asakusa) or on Daikoku, and `main` alone has them too (15 and 7). Not mended.

## Yellow in slow bends (31 December 2026)
`tools/line.mjs` ended with `inazuma1 lane guide, gekko: 3.06 m outside the line at 1178`. It says "all good" now; the test is as it was.
- **What was wrong** in `advise` (js/racingline.js): yellow, "hold your speed", reached up to a fixed amount of work for the brakes.
  At 30 m/s that is 1% too fast, in a hairpin at 10 m/s about 10%, and a fifth more push sideways than the bend was reckoned with.
- **Now** red also comes when the car is more than 5% too fast (`TOUCH`). This changes only the colours below about 14 m/s.
- Following the colours, the Gekko is 1.9 m off at most in that event and as quick (109.9 s, 109.8 before). All other events stay
  within the limit, most within half a second of before, `last5` 2 s slower.
- **Between dry and wet, and on bald tyres** the Gekko was still 2.4 to 3.2 m off. The share that is only yellow now shrinks with the grip,
  from 5% in the dry to 2.5% in the rain (`WETTER`, `LEAST`). And a car driven by its back wheels is not told to floor it in a bend
  where that would spin them (`SPIN`, `REAR`, `STRAIGHT`). `line.mjs` is all good by itself, with `WET=0.6`, `0.75`, `0.9`, `MODS=slicks`,
  `SNOW=1`, `WET=1.15 SEE=1.75`, `WET=0.3 SEE=0.6` and with the five other cars.
- Times of the default run change by 1.1% at most; at `WET=0.9` one, `tandem4`, by 6.3%, and it is 2.1 m off there (limit 2.3).
- Open: bald tyres at `WET=0.8` (up to 2.8 m), and wetter than rain without the seasons' margin (`WET=1.05`, `1.1`: up to 2.5 m).
- `tools/page/line.js WHAT=drive` had 2 wrong from Chuo-dori to the bay, for two reasons. The test never went on to a slip road
  as the game does (`ramps.step`), so its car lost the line. And at the mouth of a slip road, where places of the way are 9 m
  apart, the line really began 3.9 m ahead of the nose: `move` in js/leadline.js now goes by metres. All good since.
- Not judged: whether the colours feel right to a person driving.

## The line from the car's nose (30 December 2026)
`tools/leadline.mjs` passed or failed by its seed: a few lines in 1700 came closer than half a car to an edge, up to 5 m over.
It passes with seeds 1 to 5 now. The test and its limits are as they were.
- **What was wrong** in `leadOn` (js/leadline.js): it looked only a few metres ahead for a narrowing road or a corner, and only when
  driving the way's direction; at the change from one road to another on a slip road it compared edges measured from two different
  middles; and near the end of a turn it could switch sides at every step.
- **Now** it looks up to 19 places ahead in both directions, turns in as sharply as the corner needs, shifts the edges at a change
  of road, and a point put back inside the edge no longer makes a step too long. A line takes less time than before.
- A turn is no longer begun towards an edge the nose already touches, nor into the islands of the Wangan's toll gate.
- Crossways in the lane of an exit, just before the tip where it leaves and with the nose past it, the line goes round the other way
  over the road (`blind`): forwards there is no way past the tip.
- **Route:** back to the city from the slip road onto the Wangan (js/net.js) goes 60 m past the join and turns round there. It
  turned at the tip of the slip road before, with 25 m missing in the line. The card says "Turn round" with its distance (js/gps.js).
- Open: a car set down at speed right in front of a toll island can still be led against it, as before. Deep in the lane of an exit, in
  the last few metres before the tip, only reversing or the exit itself helps, and the line still cuts the tip: 421 of 14,336 places
  tried right there, 2,060 before. With 24 other seeds of the random places three lines in about 41,000 were 2 to 4 cm over the limit.
- `tools/line.mjs` ended with 1 wrong, `inazuma1 lane guide, gekko`, before this and after it: put right the next day, see below.
- Not judged: how the line looks and feels to a person driving.

## Kintsugi, more damage inside the car, five tougher parts (31 December 2026)
The owner's words: "add some new upgrades cuz of the damage stuff, allowing our racer to keep taking hits keep going, add more advanced/realistic damage systems/areas, and the upgrade system should be interesting in the sense that racers will want to go down all (maybe a skill or tech tree)".
- **Four more parts take damage** (js/harm.js): suspension (floats in bends), driveline (shakes, loses drive), fuel tank (leaks, starves the engine in bends), wiring (engine and headlamps cut out for a moment). They never finish a car, and do nothing to rivals or police, so the balance of chases did not move.
- **Fire**: a badly hurt engine with a badly holed tank. It eats the engine while you stay on the gas; lift off and it dies.
- **Five more tougher parts** under Tune (js/guard.js): rally dampers, fuel cell, sealed wiring, forged shafts, braided lines.
- **Kintsugi** (金継ぎ, js/kintsugi.js, js/kintsugi-ui.js): a cracked bowl with 21 seams to fill with gold, in four branches (take less, keep running, keep straight, mend on the move), linked across, with one last seam in the middle that needs all four ends. It counts in every car of yours, never in a police car, and does nothing for a sound car.
- It is paid with **scars** (傷跡), not money: win a medal, a battle or a chase from heat 2 on in a battered car. One to three by how little is left; each event and each rival gives its best only once, a chase up to two every time. A wreck gives none. All of it costs 54.
- With a whole branch, gold shows in the folds of your dents. There is a switch for it.
- **Guesses the owner should judge**: every number, above all what a scar takes, and whether the four new areas make a hurt car too hard without the tree.
- Heavy crashes until a wreck, all blows at the hardest: 5 without the tree, 15 with all of it (page/kintsugi.js).
- Checked: tools/harm, bays, mechanic, cups, damagechart, takedown, rewind, replay, physics, sync and kintsugi in Node; page/kintsugi.js in the game; stills of the screen at three sizes. Fewer checks than usual, at the owner's word. Not run: how often the automatic drivers win races and chases now, flicker, casual mode's comparison. A film does not show a fire. Nobody has driven it.

## Fuel and petrol stations (task 59, the last of the real pack, 31 December 2026)
**Petrol stations** (js/fuel.js, js/fuel-look.js, js/fuel-world.js, campaign only). Eight of them, by two invented chains, アカツキ石油 (red) and ナミマ石油 (green): Roppongi 1120, Tokyo Bay 795, Yasukuni-dori 838, Harumi-dori 127, the foot of the pass 490, Shibuya 5612, the Tama valley 11560 and the Shonan coast 3420. Bright canopy with its light and lamps on the forecourt, hoses hanging from the ceiling, price board, kiosk, tyre rack, vending machines, bushes, attendants. They belong to the city whether the rule is on or not; with it off cones stand across the way in and nobody serves. The petrol station that was drawn in Shibuya gave its place to one of them. About 16,300 triangles and 7 draw calls each.

**Fuel** (house rule 燃料, free roam only). The tank runs down by gas, revs, speed, weight and power; a chase uses half; events, battles and borrowed cars none.
- Ordinary driving (a little over half gas at 120 km/h): 24.7 minutes on average over the 22 cars, 16 (Tengu) to 30 (Hakobi). Flat out it is well under 70 % of that.
- Below a fifth: a lamp in the gauge, one line with the nearest station, that station at the rim of the minimap. With the map hidden by the house rules the line names no station and there is no minimap; the full map still opens.
- Reserve (asked for by the owner, 2 January 2027: an empty car could be driven for ever): the last 8 % of the tank, `RESERVE` in js/fuel.js, 1.3 to 2.4 minutes of ordinary driving at full power. The gauge says Reserve, one line names the nearest station, and the onboard computer opens and flashes twice a second with how much is left, in the cockpit too. Its key puts it away until the tank is dry.
- Empty: the engine stops, forwards and back, and the car rolls to a halt (about 300 to 500 m from 130 km/h). Press Enter: a man brings a can, a fifth of a tank, for ¥5,000 or what you have. He comes wherever the car stands, before any marker beside it and with a passenger too, but not while the police are after you.
- Not judged by a person: whether 8 % is the right size, and whether two minutes of flashing is too much.
- Stop under the roof: it fills in 7.5 s from empty, with yen and litres running; not with the police behind you. ¥5,168 to ¥11,730 for a whole tank at Tower View.
- Saved as `state.cars[id].fuel`, 0 to 999, only when not full. A save from before is full. A sold car takes it along, a new one is full.
- The full map shows the stations while the rule is on, with chain, prices and "Set destination"; the first row of its list leads to the nearest with one press.

All eight upgrades of docs/tasks/55-real-pack.md are on the main line. Not judged by a person: frame rate, pulling in at the wheel, how long a tank feels (worked out, not driven), a chase past a forecourt, a rewind while filling, snow and films.

Since then: no rain, snow, petals or leaves fall under a station's roof (`shelter` in js/fuel-world.js, `SHED` in js/render.js), and the pump is heard: nozzle, motor, petrol running, a click for each litre, a ring for each tenth, the shut-off (`pumpRig` in js/music.js). Nobody has listened to it.

## Puddles you can feel (task 56 of the real pack, 31 December 2026)
- **Puddles (task 56).** 6,876 places of standing water on every road under the sky: in the ruts, at the kerb, wide sheets across a lane, at the foot of downtown's hills and under its railway. None under a roof, on a crossing, on lying snow, on the short ways between two places or on the helix of Daikoku pier. They are always at the same places. Rain fills them in about half a minute, they dry in about three minutes, and a rainy event or night that is put on at once has them at once.
- They are drawn in the campaign's road shader from the same table of numbers the physics reads: dark water, a clear picture of the neon in it, rain rings, rings and foam behind wheels, a damp edge. On hills and streets without the level mirror they show the picture round the car that its paint uses.
- Every wheel in water throws sheets, drops and mist, lit by lamps, headlamps and tail lights: yours, rivals, police, and traffic within 55 m. Water lands on the windscreen (cockpit) and on the lens (bonnet and bumper cameras). The rush and the thump can be heard.
- Only with the house rule for real handling: above about 80 km/h a wheel in deep water floats (up to 62 % of its grip in front, 44 % behind), the water brakes the car and turns it to the wet side, and cools tyres and discs a little. Without the rule: looks, spray and sound only.

Not judged by a person: frame rate (up to eight more texture reads a pixel near by), the sound, the pull in the hands. No stills of the far places but the pass, none at phone sizes or in snow, no film looked at.

## Real handling (task 55 of the real pack, 31 December 2026)
**Real handling (task 55, real pack).** A house rule, off as standard (+15 %; no traction control +5 %; brakes that can lock +15 % as before). Off, the physics are bit for bit as before.
- Each of the four tyres has a heat and wears: cold ones hold 8 % less, 78 to 112° is best, overheated ones lose up to 16 %. New ones with every event (a night cup keeps its set) and at the garage. Rain cools them.
- Brakes heat front and rear and fade from about 390° (standard) to 600° (best). The engine holds the car back when the gas is let go. With damaged brakes the worse of the two fades counts, never both.
- Brakes that lock: each wheel by itself, and no steering on locked front wheels. With the rule off, the simple lock of the front wheels works as it did. Keys press the pedal at once to 60 % and then harder over a second.
- No traction control: the driven wheel with less weight on it spins first. In a slide the control stays out of the way.
- Weight leans by height, width, springs and roll bars, and a tyre's grip grows less than its load.
- Seen: discs that glow from dull red to yellow in every wheel, in stock and bought sizes, with their light on spokes and road; smoke and skid marks from the very wheel; a small display by the speed only while there is something to say. Heard: locked wheels, spinning wheels, the hammering of anti-lock brakes. Rewind and films keep all of it.

120 to 0 km/h with a full pedal, metres (0 to 100 for the Gekko: 3.2 s as ever, 3.4 with traction control, 3.7 without):

| Car | rule off | anti-lock | locked | locked in the rain | with a careful foot |
|---|---|---|---|---|---|
| Momo | 55 | 54 | 64 | 84 | 57 |
| Tsubame | 54 | 53 | 63 | 83 | 57 |
| Raiden | 44 | 43 | 49 | 64 | 46 |
| Gekko | 41 | 40 | 45 | 58 | 42 |

A lap of 3.5 km by an automatic driver is 0.3 to 1.8 % slower with both aids, 0.8 to 3.2 % without. Fourteen laps wear 9 % off the tyres and cost no time.

Not judged by a person: how it drives and sounds. No event was driven to its medals with the rule on; medal times are the same, so gold is a little harder. With both aids off 3 of 19507 slide checks miss narrowly (a wet 180 in the Hakobi, 90s in the Tengu at 30 frames a second); left as it is. The film tape is 2.63 MB for three minutes with 18 cars, the test's limit went from 2.6 to 2.7.

## Shadows from your headlamps (task 58 of the real pack, 31 December 2026)
**Shadows from your headlamps** (js/headshadow.js, campaign only). Cars, rails, posts, people, signs, walls and trees in the beam throw soft shadows over road, pavement, walls and woods, and they sweep as you pass. One depth map a frame, 2048 x 1024, seen from between the lamps, 74 m deep, your own car left out; the road is not in it, so it cannot speckle. A second map of 128 x 64 says how near the nearest thing is: from it come the two shadows of the two lamps, close together at a thing's foot and further apart and softer with distance. Every surface is compared with where its own plane would be, so walls at a flat angle neither speckle nor leave a gap.
- The campaign's beam is stronger than before (`headBeam`): with the old one no shadow could be seen between the neon. Hot middle, more light on the road at a flat angle, the edge climbs to the left as on Japanese cars. Traffic, police and rivals are now lit by your lamps (they were not at all).
- Contact shade under every car: black at the tyres, almost no light under the floor, a wide soft edge.
- Quality: level 0 full map and 6 looks a lamp, levels 1 to 3 half the size and 4 looks, 4 and 5 none. At most 10 cars (6 at half size), the nearest, are drawn into the map. Settings: "Headlamp shadows: on / off"; off gives back the old shaders, the old beam and the old shade.
- Casual mode: the shaders are compiled without the define, as before.

Whole frame, all passes, 1280 x 720, `sharp`, four cars or fewer: draw calls and triangles without -> with

| Place | Calls | Triangles |
|---|---|---|
| Shinjuku, lorries ahead | 398 -> 426 | 2,976k -> 3,248k |
| Roppongi | 336 -> 356 | 1,744k -> 1,905k |
| Yasukuni-dori | 457 -> 475 | 1,166k -> 1,237k |
| Pass, bend | 335 -> 360 | 559k -> 608k |
| Pass, woods | 490 -> 527 | 817k -> 901k |
| Tunnel | 178 -> 195 | 446k -> 506k |
| 13 cars in the beam ("Heavy" traffic) | the map alone: 36 | 246k |

(`full: true` draws all six sides of the reflections, so these frames are dearer than one on the road.)

Not judged by a person: frame rate, desktop or phone, and how it looks at speed. Not looked at one by one: snow, rain, films, pop-up lamps, the police garage, the big map.

## Bodies on their springs (task 57 of the real pack, 31 December 2026)
Asked for by the owner with seven other realistic upgrades (docs/tasks/55-real-pack.md), with few tests on purpose.
In the campaign, always on, looks only: the physics are bit for bit as before and casual mode is as before to the pixel. Every car has its own springs, dampers and roll bars from its record, its weight, its height, the setup sheet and its suspension parts (js/sway.js).
- Your car and a borrowed one: lean, dive, squat, rebound; sinking as it lands, wheels that hang down before they leave the road; waves in the road, expansion joints on the expressways, the rails in the Tama valley, blows from walls, a nudge at each change of gear, the engine rocking it at a stand, a tremble from a bent wheel (`harm.jerk`).
- Wheels stay on the road: the body is lifted before a wing would touch a tyre.
- Headlamp beams, cabin camera and mirrors go with it. The view takes 0.4 of it, so that a long drive from the seat stays calm.
- Rivals, police, runaways, slip road cars and traffic within 95 m have a cheap version, worked out from how they move on the screen. Films show it with nothing more on their tape than your own body's height.

At 9 m/s2 in a bend and 9.5 m/s2 of braking (degrees; seconds until still):

| Car | lean | dive | still | with race coilovers |
|---|---|---|---|---|
| Hakobi | 6.3 | 3.7 | 0.9 | 3.4, 1.8, 0.4 |
| Royale | 6.2 | 2.9 | 1.0 | 2.5, 1.3, 0.4 |
| Yadokari | 5.9 | 2.6 | 0.8 | 2.4, 1.1, 0.3 |
| Mame | 4.9 | 2.5 | 0.7 | 1.8, 1.1, 0.2 |
| Gekko | 2.1 | 1.3 | 0.7 | 0.7, 0.5, 0.2 |
| Tengu | 1.6 | 1.0 | 0.6 | 0.5, 0.4, 0.1 |
Not judged by a person: how it feels, on a real screen or over a long drive in the seat. Frame times not measured. Not driven: the pass, the car park, the big map.

## Everybody you race alone can be wrecked (31 December 2026)
The owner's word: "yes but add to duels n rival too". It replaces "as before, no damage" two chapters down.
- Damage and wrecks now in every duel, race for pink slips, rematch, drag race and tandem, against anybody, the rival who learns you and the keeper too. Damage slows them.
- **Five shoves** into a wall or a car for an ordinary rival, nine for a boss, the rival who learns you and the keeper. In a duel nobody spins, there are no fans and no slow shot (`firm` in js/takedown.js): one spin would settle it. In races with a field all is as before.
- **A wreck wins the duel** at once, with no dawn time and no best time. The event card of every duel says so.
- **Tandems**: the partner follows a recorded line and goes into no wall, so the shove itself is the blow. Each touch still costs 100 points. A wreck ends the run and the points so far count.
- **Guesses, not judged by the owner**: pink slips and rematches included, no spin, the numbers, what a wreck means in a tandem.
- Checked: tools/takedown.mjs, tools/harm.mjs, page/bosses.js (every duel wrecked; real shoves in the tandems, on the mountain roads and in a drag race), page/takedown.js duels, page/rewind.js exact in a tandem. Not driven: a whole duel against a rival who is being shoved.

## Boss duels in a car of any class (31 December 2026)
The owner's words: "make boss fights any class too". Gen and Kaoru asked for class B or lower, Emi for A or lower. No boss asks for a class now.
- **Changed on 1 January 2027**: the owner found the bosses impossible. Their car grew with yours above the class they were made for, so upgrades bought nothing. It no longer grows.
- **Their car shrinks for a slower one** from chapter 3 on (`fit` in js/career.js, `addRival` in js/campaign.js). For Gen and Kaoru a slower car has the old odds, which were fair already.
- How much longer the boss needs for a lap than a good driver in your car, by ideal speeds (`tools/page/bossclass.js`; under 1.00 the boss is quicker; easing by the gap comes on top):

| Boss | D | C | B | A | S | X |
|---|---|---|---|---|---|---|
| Gen | 1.08 | 1.15 | 1.22 | 1.24 | 1.34 | 1.47 |
| Kaoru | 1.02 | 1.08 | 1.13 | 1.15 | 1.23 | 1.33 |
| Emi | 1.04 | 1.05 | 1.05 | 1.04 | 1.11 | 1.20 |
| Tetsuya | 1.06 | 1.04 | 1.04 | 1.04 | 1.05 | 1.14 |
| Sayo | 0.95 | 0.94 | 0.93 | 0.92 | 0.92 | 1.07 |

- Before any class was let in, Sayo was 0.81 against a class D car and Tetsuya 0.88. Sayo is still quicker than a good driver below class X, as she was from the start.
- **Guess, not judged by the owner**: that bosses shrink for a slower car. Not driven through: whole duels; only the ideal speeds were compared.

## Bosses can be wrecked (31 December 2026)
The owner's word: "add damage to the bosses as well". It replaces "bosses cannot be damaged" further down.
- Gen, Kaoru, Emi, Tetsuya and Sayo take damage in races, highway battles, their duels (the finale too), rematches and races for pink slips. Damage slows them.
- **Tougher**: nine shoves into a wall or a car, an ordinary racer takes five (`BOSS` in js/harm.js, 0.3 of a blow). A shoved boss keeps hold of the car: no spin, no fans, no slow shot.
- **A wrecked boss is a win**, at once in a duel. It gives no dawn time, because nobody was outrun. The event card of a boss duel says so.
- **As before, no damage**: ordinary duels, pink slips and rematches against anybody else, drag races, tandems, and the two whose races are about something else (who learns you, the keeper).
- **Guesses, not judged by the owner**: nine shoves, that a wreck wins, that they never spin, and who stays protected.
- Checked: tools/harm.mjs, tools/takedown.mjs, page/bosses.js, page/takedown.js (rules, duels). `page/duel.js PART=rules` fails for kuro6 and asakusa2, as it did before. Not driven: a whole boss duel by the automatic driver, rewind.

## Follow the sound: a night that seemed never to end (reported by the owner)
- The bar counted seconds in earshot and stood at 95 % after about half a minute, while the way to the shutter takes one and a half to
  five minutes. From 120 m behind the car stood and waited, still saying "Stay with it": followed like that a night never ended.
- The bar is now the share of the way to the shutter that is driven (`progress` in js/legend.js). While the car waits, the bar stands and the
  line says "It is waiting for you, ahead. Get closer". Between 55 and 120 m behind it goes a little faster than before (11 and 8 m/s, were
  9 and 5). It no longer adds a detour on the second night for somebody who follows closely.
- **Measured** (Node, automatic followers 15 to 200 m behind): every night ends at the shutter, the bar is over 90 % only for the last 13 to
  40 s and does not go back. How long a driver by ear needs is as before. `tools/legend.mjs` with other seeds than 1 can fail
  "found in under eight minutes" by chance, on older builds too. Not judged by hand. In `main` since 31 December 2026.

## Deeper skill chains and dares (31 December 2026)
Asked for by the owner: free roam more fun, the chain deeper and more exciting to look at, then dares. In `main`, so on the website, since 31 December 2026 at the owner's word.
- **Skill chain** (js/chains.js): nine new moves in free roam: By a whisker (under 0.4 m), Between two cars, Weave, Slingshot (out of a slipstream
  and past), Close to the wall, Slide round the corner (downtown), Airtime, Clean kilometre, Past the train (Shonan coast). Different moves
  raise the multiplier from 6 to at most 10. **Events and highway battles are as before**: no new moves, at most 6, because each move fills the nitro.
- **How it looks** (js/chain-ui.js, chain.css): the panel counts up what the chain would pay, the newest move with its points, a step with its own colour:
  Warming up 暖機 1,000, In the flow 好調 4,000, On fire 絶好調 12,000, Untouchable 無敵 30,000, Legend 伝説 80,000. On the road the tail light
  trails take that colour and grow, a pool of light lies under the car, a ring runs out over the asphalt at each new step, and the edge of the picture
  gleams on the side of a near miss. Banked: the money in the panel. Lost: the number tips and falls. Two new sounds. Nothing blinks; with reduced
  motion only the colours stay. The pops "Near miss" and "points" in the middle are gone, but for battles, where the panel is hidden. One more draw call.
- **Dares** (挑戦, js/dares.js, js/dares-ui.js): about once a minute of free driving one line comes up. Doing it takes it, leaving it costs nothing.
  Fourteen kinds, only where they fit. Pay ¥30,000 to ¥352,000, up to twice that for five in a row, through the pay rate. Harder by chapter and after three in
  a row. A battle or a trip ends one without loss (the police did too until 2 January 2027). Switch in Settings, count in Records, `state.dares` in the save.
- **Measured**: 63 lines of `tools/page/events.js` without the police events are identical to the build before; the police events differ from run to run
  on the old build too. Casual mode 0.0. Rewind exact to 0 mm. Chains bring about ¥0.3 to 0.6 million an hour with an automatic driver (0.2 to 0.3 before). That driver
  (not a good one) meets about half of the easiest dares it tries, a third of the middle ones, few of the hardest.
- **Not judged**: how it feels, sounds and runs on a real machine. Dares that need aim (weave, slingshot, between two cars, corner, train) were tried by rules only.
- **Joined with the damage work and the house rules of the same day, then with headlamp shadows, bodies on their springs, real handling and puddles**: a wreck on the open road ends a dare and the chain, and none comes up until the truck has been.
  Run again on the joined build: chains, rules, harm, mechanic, rewind (0 mm in 20 scenarios), overlaps and touch at the phone sizes, keys, saves, casual 0.0.
- Known before and still so: `tools/notes.mjs` (one line, a random seed), `tools/page/history.js PART=rules` ("like new again") and two `join` scenes of
  `page/overlap.js` complain on the old build too.

## Wrecked means finished (31 December 2026)
The owner's words: "when it says im wrecked i can still move often". A wreck had no gas, but holding the brake put reverse in (27 km/h), a finished event drove it on by itself, and after a battle it limped on.
Now a wreck has no engine at all: it grinds to a halt, hardly steers, and stays there until the event ends or the truck comes, after a battle too. The engine falls silent. The truck's card is called "Towed in", because the car runs again there.
Before that point the game never says wrecked: "Your car only limps now". `page/ownharm.js` holds gas, nitro and brake on a wreck in free roam, an event and a battle.

## A damaged car goes wrong like a real one (31 December 2026)
The owner's words: "get the damage more advanced maybe steering n more realistic things" and "some things shouldn't be completely lethal but rather other issues to the car wtv is realistic".
- **Your car limps on.** A finished engine or frame, or tyres gone, no longer end the drive. Only another heavy crash (about 12 m/s into a wall) into an engine or frame that is already finished does. Spikes and engine locks never do. Police and rivals are as before.
- **Steering**: a loose rack with up to a tenth of play, a wheel that sits crooked to the worse side, a bent front wheel that shakes from 50 km/h.
- **Brakes**: damaged ones get hot in a few seconds of braking, do up to 40 % less, glow, and pull to the worse side. They cool in nine seconds.
- **Engine**: from 45 % it misfires (a cough from the pipe), from 50 % it loses oil and gets worse on the gas, up to 80 %. **Gearbox**: from 50 % it slips for a moment now and then.
- **Tyres**: a wheel at 45 % goes flat on the way, up to 80 %, where it runs on its rim. **Bodywork**: torn panels cost some top speed and grip at speed.
- A line on the screen says each once, the chart's word says what is wrong now (Hot, Brakes, Flat, Oil). Mechanic and How to play say the same.
- Rules: `live` in js/harm.js. Switches for House rules: `camp.house.blows`, `faults`, `spread`, `wreck`; the standards hold while they are not there.
- **Guesses, not judged by the owner**: all numbers, and that only a second heavy crash ends it. How it feels at the wheel cannot be judged here.
- Checked: tools/harm.mjs, physics (sound cars identical), takedown, cups, bays; page/ownharm.js (a car with everything at 85 % still keeps its lane), page/rewind.js ONLY=battered, page/damagechart.js.

## A wreck ends free driving, and the mechanic (31 December 2026)
The owner's words: "allow damage to end u in free driving and cause a mechanic repair" and "make the damage n cosmetic stuff repairable in mechanic similar to the other things".
- **A wreck in free roam ends the drive.** The car rolls 2.2 s, then a truck takes it to the nearest garage. In a chase the police are there first: the fine, and the chase is over.
  The truck costs a tenth of your money, 10,000 yen at most. It gets the car running (no working part worse than 65 %), so somebody without money can always drive on.
- **Damage from free roam stays on the car** and is saved with it (`state.cars[id].harm`), one state for each car. Events still start with a sound car and leave nothing behind.
- **Mechanic** (修理, a button on each car in the garage): every damaged part a row with its price, working parts, then bodywork (dents, glass, bumpers, lamps), then wear.
  One part, one group or everything. A whole wreck costs 2 to 5 % of the car's price. A garage no longer repairs for nothing on the way in. Paying an arrest's fine still does.
- Repair bays work in a chase only. A damaged car sells for less. No wreck during the first lessons.
- Blows count in full in free roam, but 0.4 in a chase, as before: the automatic driver was not wrecked once in 28 chases, so a chase ends that way only after many hard hits.
- **Guesses, not judged by the owner**: the truck's price, all repair prices, that an arrest mends the car.
- Checked: tools/mechanic.mjs, sell, slips, harm, bays; tools/page/ownharm.js (three wrecks, one in a chase); the screens at desktop and phone size.

## Repair bays, tougher parts, damage through a cup (31 December 2026)
The owner's word: "yes do 1-4 n 6 n 7. add more advanced damage". This is the rules' share of it; sound, glass and bumpers, and the chart's looks are parts of their own.
- **More advanced damage** (js/harm.js): four parts inside the car. They never put a car out, each fails in its own way: the cooler lets the engine run hot when you stay on
  the gas (ease off and it cools), the gearbox shifts slowly and at 0.75 loses top gear, the brakes grip less, the steering turns less. Police cars and runaways have them too.
- **Pit stops** (js/bays.js, js/bays-world.js): twelve repair bays at the kerb, sign 修理. In a chase, below 40 km/h for a second and a half, the worst part is put right. Each
  bay once per chase, free. The Heat box and the map say where the next one is. None in events.
- **Tougher parts** (js/guard.js): roll cage, run-flat tyres, big radiator, two steps each, under Tune. They weigh something and do not move a car's class. Not for the three
  cars nobody sells.
- **Night cups**: damage stays on the car from round to round. Between rounds the Cups screen offers repairs, for one part or all, or you race on as it is. A wreck is towed in at 0.65.
- How to play has a line on each.
- **Guesses, not judged by the owner**: all places, prices and weights; that a bay is free. Not judged by a person: how it feels.
- Checked: tools/harm.mjs, tools/bays.mjs, tools/page/bays.js, physics as before with a sound car.

## More house rules, more pay for realistic driving (31 December 2026)
- The owner's word: "add more controballe settings n bump up pay rate for more realistic driving". New rules, and new figures for two old ones; these replace the table below:
  | Rule | Choices |
  |---|---|
  | Traffic | light −5, standard, heavy +10 (0.5 and 1.6 times as many cars, wherever an event has any) |
  | Police | off −20, lenient −10, standard, strict +15 (open road only: speed, patience, how soon the next one comes; events as before) |
  | Rewinds | three, one +10, none +20 (were 5 and 10) |
  | Gears | automatic, manual +10 (was 5) |
  | Brakes | anti-lock, they can lock +15 (`env.locks`, `skid` in js/drive.js: held down hard for half a second, the front wheels lock: 82 m instead of 66 from 144 km/h, and hardly any steering) |
  | View | any, driver's seat +15 (another camera in an event loses it for that event, on the open road while it is on) |
  | Your damage | off −25, chart only −20 (were 20 and 15), full |
  | Crashes | light −5 (0.6), standard, hard +15 (1.5): how much of each blow counts on your car |
  | Faults | none −6, mild −3, full: how strongly loose steering, misfires and the like are felt |
  | Slow leaks | off −3, on: damage that gets worse while you drive |
  | Wrecks | never −5, last straw, at once +20 |
  | Map and driving line | shown, hidden +10 (minimap, turn card, line on the road; the full map still opens) |
- "Realistic" lays out all of them at once, rivals untouched and wrecks at "last straw": 195% in a race, 190% on the open road. Highest 255%.
- The four rules under damage show and count only with full damage. What they do is in js/harm.js (`camp.house.blows`, `faults`, `spread`, `wreck`).
- New seal from 180%: 極 Master.
- **All figures are guesses, not judged by the owner.** With the standard rules nothing changes: physics identical for every car.
- With a keyboard the brake is all or nothing, so brakes that lock want short presses. How that feels has not been tried by a person.

## House rules and the pay rate (31 December 2026)
- Asked for by the owner: settings that change how hard the driving is change the money too, plainly shown, with a Japanese touch, and "more locked".
- Settings, "House rules" (掟): rivals, your damage, rewinds in an event, gears, slide boost, police. Each choice says what it adds or takes;
  together they make the **pay rate** (歩合), 100% with the standard rules, 45 to 155% in a race. A seal names it: 楽 easy, 並 regular, 辛 hard, 鬼 demon.
- | Rule | Choices |
  |---|---|
  | Rivals | relaxed −25, standard, hard +20, demon +40 (4% slower, 2% and 4% faster) |
  | Your damage | off −20, chart only −15, full |
  | Rewinds | three, one +5, none +10 |
  | Gears | automatic, manual +5 |
  | Slide boost | on −10, off |
  | Police | off −20, on (open road only) |
- A rule counts only where it matters: a time trial pays nothing for harder rivals. It is money only, never fans, medals or bests.
- Seen on the event's card (with what it is made of), under the race line and beside the money when it is not 100%, and on the results.
- "More locked" was read as: laid out first, in force only once sealed, and not to be changed in an event, battle, chase, cup, taxi ride or
  borrowed car. The gears key works at any time; going to automatic in an event loses the 5. **This reading is a guess.**
- Pink slips keep their rivals as they are: a car is at stake. Drag races and tandems have rivals of their own and do not count either.
- With the standard rules every event pays and drives as before (events compared with the older build, casual mode 0.0). Two changes for old
  players: whoever has slide boost on now earns 10% less with it, whoever has the police off 20% less on the open road. Manual gears are now remembered.
- An automatic driver under relaxed, standard, hard, demon: won the duel street2 by 341, 233, 211, 76 m on average; places in street3 1 1 1 1, 1 1 1 1, 3 2 2 1, 1 2 2 2.
- **The damage rule sets `camp.house.damage`.** What it does to the car is in js/harm.js and js/campaign.js, see "Damage counts on your own car". Both were tested together. A wreck in a cup's round
  is last there (1 point), and rivals do not take a wreck in front for a win.
- Not judged by a person: whether the figures are fair, and how the demon rivals feel.

## Damage you can see (31 December 2026)
- On police cars, runaways, rivals who can be damaged and the player's own car, from the same `harm` as the chart: js/dents.js.
- **Engine**: smoke from under the bonnet from 25 % damage, pale, then grey, then black. It comes from the back of a mid- or rear-engined car.
  Thinner for your own car, thinnest from the seat, so that you can see the road. It replaces the few puffs there were before.
- **Bodywork and frame**: the struck end or side is pushed in and creased, paint down to the metal, the lamp at that corner goes out. A bent
  frame leaves the body crooked on its wheels.
- **Wheels**: a damaged one leans and wobbles; past 80 % the tyre is gone, that corner sits low and the rim throws sparks.
- Whole again when the damage is: at the garage, at events, after a rewind. Also when "Your damage" is switched off in the house rules. A film shows the damage of each moment.
- **Glass**: each pane cracks from 35 % of its side and falls out from 72 %. From the driver's seat the cracks start on the passenger's side.
- **Bumpers and bonnet**: from 55 % of an end its bumper hangs by one corner and drags with sparks, past 92 % it flies off; the bonnet is loose
  from 70 % of the front. One more draw call each and pass, within 75 m only. No bonnet on vans.
- **Fire** from a finished engine (88 %). Radiator, brakes and steering: steam and coolant, glowing discs, front
  wheels that point apart.
- **Sound**: misfires and knocking, a flapping tyre, a rim, a dragged bumper, squealing brakes, a grating gearbox, for your own car and the
  nearest other wreck within 48 m. Measured 7 to 19 dB under the engine; nobody has judged it by ear.
- Dents, glass, lamps and bumpers come from the four sides alone (`LOOKS` in js/dents.js), so a mechanic can put them right by themselves.
- Looks and sound only. Casual mode: 0.0 difference to the build before; a sound car: 0 pixels.
- Not shown: loose doors. Not judged: feel, sound by ear and frame rate on a real machine.

## The police garage in 3D
- A place of its own instead of a list: cars on a turntable with the others in their bays, tools on a lit stand, upgrades on a bench, the ram bar on the car's nose. Opened from the card of a night patrol, and from the Garage screen.
- Tabs Cars, Tools and Upgrades. Drag to turn the car, "Lights" for the siren lamps, arrow keys and Enter. Pressing the chosen card again takes the car or puts the tool in the boot.
- Police cars have finer models there and when you drive one on a night patrol. The police in traffic are as before.
- Prices, ranks, what opens when and how the cars drive did not change. Casual mode: 0.0 difference to the build before.
- Measured: 103 draw calls a frame, nothing left on the card after four visits, nothing over anything else at four screen sizes.
- Not judged: frame rate and feel on a real machine. In `main`, and so on the website, since 31 December 2026.

## Looks for the damage charts and bars (31 December 2026)
- Settings, Damage display (損傷表示): six looks for the charts (line drawing, blueprint with figures, pocket screen without colours, neon,
  repair sheet, small), five for the bars over cars (line, blocks, neon, number, four lamps) and when those bars show: after a hit (as
  before), always, never. Each is shown there as it is on the road. The first of each is what there was. Kept in the browser, not in the save.
- "UI styles for the damage" were the owner's words; that they are looks to choose from is our reading.
- The chart draws radiator, gearbox, brakes and steering as soon as `PARTS` in js/harm.js has them. The worst of them gets a fifth line. At
  `heat` 0.6 your own chart comes up for its 4.5 seconds and says "Hot".
- **Checked**: every look on the road at 1280x720, 390x844 and 844x390, none larger than the standard one, nothing under or over it; the
  screen by its buttons. With and without the new parts. Not judged: how well each reads at speed.

## Damage charts and health bars (31 December 2026, second version)
- A line drawing from above of the police car or racer you have just hit (left edge), and one of **your own car** when it takes a blow
  (right edge, over the speed): engine, frame, four sides of the body, four wheels. Each goes from quiet green through yellow and orange
  to red, and is an empty broken line when it is gone. js/damagechart.js, js/damageplan.js, damagechart.css.
- **Over the cars themselves** a bar of 38 by 4 px (30 by 3 on a phone) with what is left of them, when they take damage, whoever did it.
  It lies under every other piece of the HUD and is not drawn beyond 90 m.
- **All of it goes by itself 4.5 s after the last blow**, faded out, and does not come back for old damage. Asked for by the owner: 4 to 5
  seconds, small enough not to distract.
- On a desktop a chart has four short bars beside the drawing (engine, frame, body, wheels); on a phone the drawing, the name and one bar.
  Every car has its own outline, axles and engine place. The police have theirs in js/damageplan.js.
- **It only shows.** It reads `harm` on a police car, a runaway or a rival, and `camp.harm` for the player's car (shape at the top of
  js/damagechart.js). Both come from the health system (js/harm.js), and so do
  `PARTS` and `health` of js/damageplan.js. In `main`, and so on the website, since 31 December 2026.
- Nobody has judged it while driving.

## Quick upgrades in the garage
- On top of the Tune screen, "Quick upgrade" (おすすめ), js/upgrades.js. Up to three buttons, each with the rating it leads to:
  **best next** (the single part with the most rating for its price, among those there is money for), **up to class X** (the cheapest set
  that reaches the next class) and **all your money buys** (the highest rating for the money there is). With better parts taken off
  earlier the first is **put your best parts back**, free, and no single part is offered until that is done.
- One press shows what is in it, each part's price, the bars before and after, and whether the class changes; the next one pays, for the
  whole set at once. The focus stays there: Enter, Enter buys the best next part, and again for the one after.
- What is recommended goes by the rating on the badge, so by what each part costs on that car. Its row says "Best next".
  Prototype parts take a token: never in a set, and only recommended when money alone buys nothing more. Nothing for the three cars nobody sells.
- Prices, parts and the save are as they were: a set is bought through `buyPart`. A line in How to play.
- **Measured:** 1,200 random garages over all cars: every price and rating as said, nothing lost, never more than the money; in 100 of
  them against every possible set, always the cheapest way to the next class and at most one point under the best for the money.
  5 ms at most to work out. By keyboard at 1280x720 and by touch at 390x844 and 844x390. Casual mode 0.0 in 18 pictures, physics as before.
- **Not checked by anyone:** whether upgrading this fast makes the first chapters too easy: money lasts as long as before, but goes to
  the parts that count.

## Quick downgrade in the garage
- Under "Quick upgrade" on the Tune screen, "Quick downgrade" (クラス別), js/classfit.js: a button for each class the car can be in, with
  the rating it leads to and how many parts change. One press fits the strongest set for that class from parts already bought. Free, and
  every part stays with the car. The highest class is simply everything there is.
- The card of an event that wants a weaker car has "Fit class C setup: free" beside Start, so nobody has to go to the garage for it.
- "Strongest" is measured, not read off the badge: the time for a lap of the loop and ten blocks of streets with gear changes, turbo lag,
  nitro, hidden parts and the weight of tougher parts. Tougher parts stay on. Setup sliders are not counted. Nothing for the three cars nobody sells.
- **Measured:** 6 random garages for every car: always the class it says, nothing paid or lost; 12 garages against every set there is: the best one
  each time. 36 ms on average for a new garage, 94 at most, then remembered. By keyboard at 1280x720, by touch at 390x844 and 844x390.
- **Not checked by anyone:** how the sets feel, and whether the balance between loop and streets is right for the pass.

## Asakusa and the river (task 45, part F)
- Asakusa (浅草, `di` 13, road `asakusa`, js/asakusa.js) is 5.4 km of old low town, campaign only: Mukojima, lanes 5 m wide each way
  between small houses with a public bath and a corner shrine, the avenue, a red gate with its great lantern, the street of closed
  shops with painted shutters, the temple and its pagoda, the red bridge, the road at water level, the blue bridge, the other bank,
  the yellow bridge, an invented tower of paper light.
- **There:** drive east along Harumi-dori, over Showa-dori, and straight on (boards before the crossing). The street goes into a
  house, 530 m under cover, and comes up beside the kerb lane in Mukojima. **Back:** the Mukojima end tunnel leads to Shinjuku from
  the inner lane and downtown to Hibiya-dori from the kerb lane; the tunnel behind the tower to Tokyo Bay from the inner lane and to
  Tsukimi Pass from the kerb lane. Both tunnels are ways out only. No fade, no teleport. Shut in every event.
- **The river** shows boats, both banks, bridges and the tower in its own mirror, from the road and from the bridges.
- **Night of paper lanterns:** Friday evening until six on Saturday morning by the player's own date. Lanterns float down the river and
  hang over the wide streets, and the name card says so. Looks only, no chance drawn, off under `?dev`.
- **Six events**, `far`, `beside`, `late`: `asakusa1` "Under the great lantern" (time, C, 1810 m), `asakusa2` "Small is quick" (duel, C,
  970 m of lanes against Shin's Raiden: a stock Momo wins it), `asakusa3` "Supper on the water" (tofu, B, 2000 m), `asakusa4` "Bank to
  bank" (drift, B, 1500 m), `asakusa5` "With the stream" (time, A, the other way, 2400 m), `asakusa6` "Three bridges before dawn"
  (time, any class, 4170 m). Two speed traps: "Lantern street" (s 2050) and "Water level" (s 3060).
- **The best places for pictures:** the gate (s 1764), the shops (1960), the pagoda (2200), the water (2850 to 3000), the blue bridge (3290), the tower over the river (3800).
- No jobs from the bar, police, helicopter, dealer, garage, meet or barn find, as at the other far places. Rewind is off there, as on the other far roads.
- Measured (headless): at most 297 draw calls and 697k triangles in traffic; nothing left on the card after leaving.
- Mended on the way: a far place's thinner lists (js/lod.js) kept what stood in a slip road's covered bend, so at a lower picture quality a house could stand in it.

## Real health for police cars and racers
The owner's order of 30 December 2026: real health in place of the old ways to stop a car. js/harm.js, pure. The chart that draws it is a separate part.
- **Ten parts**, each 0 (whole) to 1 (gone): engine, frame, front, rear, left, right and four wheels. A blow goes to where it lands. Bodywork that is gone
  lets more through to what lies behind it.
- **What it does**: a bad engine has no power and smokes, a bent frame wanders and grips less, a bad wheel drags the car to its side, all of it costs speed.
- **Out** when the engine or the frame is gone, or two wheels. Damage stays: nothing mends in a chase or a race.
- **What causes it**: your blows most, then walls, traffic, a police car that rams you, colleagues least. A shove that is meant and ends in a wall or a car does 0.9
  of a blow whatever its speed. Spikes cut all four wheels, an engine lock hurts the engine, something that falls on a car finishes it.
- **Police**: a unit takes two good shoves now, one before. The heavy unit takes a third of every blow. The white bike still gives up at a touch.
- **Night patrols**: the runaways' "nerve" is gone. They stop when their car is wrecked, or when you hold them boxed in for three seconds. Following alone does nothing.
- **Races and highway battles**: a rival you hit is damaged, slower, and after two or three takedowns wrecked: he rolls to the kerb and is out (60 fans). In a battle
  that is your win. His own crashes with traffic do not hurt him.
- **Your own car** (`camp.harm`): the same ten parts from walls, traffic, police, rivals, spikes and an engine lock. See "Damage counts" below.
  Whole again at the start and end of an event, on a visit to the garage, after an arrest and with another car. Not saved. Nothing counts in a borrowed car.
- Rewind gives it back to the last digit. Casual mode is untouched (0.0 in 18 frames).
- **Guesses the owner should judge**: bosses, duels, pink slips, rematches and tandems cannot be damaged; two shoves for a police car; following
  alone does nothing on a patrol; a wrecked battle rival is a win. The two of the bar's jobs with a story car (the limousine, Shota) stay as they were.

| Automatic driver, average | Before | Now |
|---|---|---|
| Free roam chases, 80 a side: got away / caught | 30 / 38 | 33 / 31 |
| Hot pursuit races, 30: podiums | 17 | 17 |
| Chase down the pass, 20: caught | 4 | 1 |
| Night patrols 1 to 4, 40: won | 27 | 33 |
| Lone runaways, 40: won | 32 | 27 (34 in another 40) |
| Joining a pursuit race, 30 before, 12 now: won | 28 | 11 |

- That driver only follows and never rams on purpose. A person who rams will find patrols quicker than these numbers say. Not judged by a person: feel, sound.
- Three of about 80 hot pursuit races never ended, none of 42 on the old build: two lorries wait side by side for a road block and the automatic driver stays behind them. You can go round.
- `page/cityrace.js PART=rules` fails one row (`tonari drove back`), as it did before this part.
- Checked: check.sh quick, casual, physics identical; Node harm, takedown, patrol, force, hotrace, rewind, chase, wanted, messages, history, hideouts, slips, lot, shadow, cups; in the
  game patrol (rules, tools, drive), force, chase (flow, fit), police (units, state, chase), takedown (rules, duels, races), pursuitrace, passchase, passpolice, battle, openrace, jobs, hideouts (falls), rewind exact.
- Not run: soaks, touch, the tests of the places, stills.

## Damage counts on your own car, and everybody is tougher
The owner's word of 31 December 2026, after playing the part above (its numbers are the older ones, these hold).
- **Your own car slows and pulls as parts break** (`Body.worn` in js/drive.js): a bad engine has less power and nitro, a bent frame less grip, a bad wheel drags and pulls to
  its side. A whole car drives exactly as before.
- **A wreck ends the event**: engine or frame gone, or two wheels. The car rolls 2.2 s without its engine, in which a rewind saves it, then the event is over with no place.
  In a highway battle a wreck loses the battle, in a race for pink slips the race. No single crash does it: four at full speed, about eleven at 12 m/s.
- **Free roam never wrecked you** (no longer so, see above). No part goes past 0.7, the car limps on, and any garage puts it right. So does the fine after an arrest. Blows there count 0.4, because the police
  ram again and again. In the police car on a night patrol they count half: ramming is its work.
- **The player may turn it back**: `camp.house.damage` is 'full', 'show' (only drawn) or 'off'. The setting, its screen and what it does to the pay: js/rules.js.

| How much it takes | Before | Now |
|---|---|---|
| A police car, shoved into a wall or a car | 2 | 3 |
| A rival in a race or a battle, takedowns | 2 to 3 | 5 |

| Automatic driver, average | Before | Now |
|---|---|---|
| Free roam chases: got away / caught | 33 / 31 | 56 / 73 (83 / 54 with damage only shown) |
| Night patrols 1 to 4, 40: won | 33 | 36 |
| Lone runaways: won | 61 of 80 | 45 of 62 |
| Joining a pursuit race, 12: won | 11 | 11 |
| Chase down the pass, 26: caught, without drains and with them | not driven so | 8 and 0 |

- All 77 events driven by a clumsy driver who hits something about every 14 seconds: wrecked in 8 of them. Measured before the last numbers for patrols and free roam.
- A chase is somewhat harder than before, because your own damage slows you. The lone runaways' `grit` went up to make up for the tougher cars.
- A chase whose player had just left downtown for a road without crossings could stop the game (`reinforce` in js/police.js). Put right.
- **Guesses the owner should judge**: every number above; no wreck in free roam; an arrest mends the car; no place after a wreck. Not judged by a person: how the pull and the loss of power feel.
- Checked: check.sh quick, casual 0.0, physics identical; Node harm, takedown, patrol, force, hotrace, rewind, chase; in the game ownharm, police (units, state, chase), patrol (rules, tools,
  drive), takedown (rules, races), pursuitrace rules, passchase, battle rules, rewind exact for pursuit, pursuit5 and passchase.
- Not run: touch, stills, soaks, the hot pursuit races' podiums again, the cups' balance.

## Hills downtown (task 45, part B)
- Four of the eight streets have hills, js/hills.js. Chuo-dori, Showa-dori, Harumi-dori and Sotobori-dori stay flat.

| Street | What | Height | Steepest |
|---|---|---|---|
| Kuramaebashi-dori | up from Suidobashi to Ochanomizu (s 40 to 168), down to the railway (268 to 353), a dip to the river (518 to 636) | 7.5 m, −3.3 m | 12.1 % |
| Hibiya-dori | up from the south to Ochanomizu (962 to 1118), down to the north tunnel (1180 to 1280) | 7.5 m | 10.4 % |
| Hakusan-dori | one crest (518 to 640) | 3.9 m | 8.8 % |
| Yasukuni-dori | three waves (546 to 660, 702 to 780, 950 to 1034) | 3.5 m, 1.2 m, 1.2 m | 8.5 % |

- **The top is 7.5 m, not 14.** Between Ochanomizu and the north tunnel there are only 140 m, and the railway's girders stand 6.4 m over
  Kuramaebashi-dori 185 m further on. 14 m would need 20 % and more.
- Every crossing is level for 20 m each way and both streets meet there at one height. Tunnels, slip roads and the streets under the railway are level.
- **Three crests lift a car**: Ochanomizu towards the railway, Hakusan-dori both ways, Yasukuni-dori's first wave. At 140 km/h 0.2 to 0.35 s in the air, at 240 km/h 0.9 s
  and up to 2 m high. In the air there is no grip and no steering; the car comes down in the direction it flew. Shake, sound, dust and sparks by how hard it lands.
- No event time had to be changed: the largest change of any downtown event is 0.64 %.
- Rivals, police and traffic follow the ground and never fly.

## Shorter stops while driving (task 55)
- The long frames (100 to 390 ms) near a change of world were **ours**, and most of them are gone. There were three kinds:
  1. **The browser clearing up after us**, 96 to 387 ms at a time, anywhere, also where nothing was being built. Three quarters of it was
     closing dead canvases: every word on every sign had been drawn on a canvas of its own. Now all words share one.
  2. **Shibuya's covered bend**, 155 to 330 ms in one piece each time Shibuya was built (Shinjuku s 1520 to 1530 and 2158 to 2164). The
     room for it is now made in small steps.
  3. **What building a place leaves to be cleared up**: about half as much as before in most places, because the places are now built in
     arrays that are used again.
- Over six rounds of 18 stretches there were 61 frames over 50 ms before and 27 after. The browser's full clearing takes 44 ms on average
  instead of 204, and 14 to 23 ms of the processor's time instead of 129 to 141.
- What is built is the same to the last bit. Casual mode is unchanged.

## The skyline: the large loop is closed (task 45, part J)
- The two closed roads are open and are one way, js/skyline.js: road `skyline` leaves the Shonan coast at s 4925, `shonan-way` leaves Mt
  Kurokami at s 8471. 536 m from road to road, steepest 7 %. The world changes in the middle of the tunnel, by driving, no fade.
- **At the sea** it crosses the railway by a level crossing. A bell and red lamps, 4 s later the bars, then the train. A bar that is down
  is a wall from outside; whoever is between the two may always drive out. The train waits for as long as somebody stands on the rails.
  Then up through a cutting into the hill. Tall lit signs 黒髪山, boards 130 m before from both sides.
- **In the snow** it leaves to the left when you come from Tama, between the last hairpins and the car park, down a cutting between snow
  poles. Tall lit signs 湘南, boards 500 m, 90 m and 60 m before. At the foot a board says 新宿 left, 奥多摩湖 right.
- **The large loop works both ways round without turning round and without a stop**: Tokyo Bay, Wangan line, Shonan coast, Mt Kurokami, Tama
  valley, Chuo Expressway, Shinjuku. 47.0 km with the coast first, 46.4 km with the mountains first.
- In every event both mouths are shut by blocks. The full map shows the loop: the tunnel runs behind the mountain and passes under the
  Wangan line once. Routes and GPS lines go over it when that is shorter, in free roam only.

## Shibuya and Harajuku (task 45, part E)
- Shibuya (渋谷, `di` 12, road `shibuya`, js/shibuya.js) is 6.7 km of city street, campaign only: Aoyama, Omotesando under its
  zelkovas, the Harajuku corner, a narrow shopping lane, Koen-dori, the great crossing, a street under the railway, Dogenzaka
  uphill, the hotel hill and down to Yamate-dori.
- **One continuous road, not a small net.** Only downtown (`di` 3) has a net with junctions, traffic and signals behind it. The other
  four arms of the crossing are dressed and closed by rails, with people waiting behind them. Nobody stands on the road.
- **There:** the kerb lane exit in Shinjuku at s 2058, just before its end tunnel, then a slip road with 450 m under cover. From
  Roppongi: through the tunnel into Shinjuku and to the same exit. **Back:** the Aoyama end tunnel leads to Roppongi; the Yamate end
  tunnel to Shinjuku from the inner lane, downtown to Yasukuni-dori from the kerb lane. Both tunnels are ways out only. No fade, no
  teleport. In every event blocks stand at both ends and the exit is shut.
- **Screens and signs** are steady: a picture stands 17 s and goes over into the next in 5 s. Every shop and brand is invented.
- **Traffic:** up to 13 cars about you, with night buses, flower vans and scooters. The signals are steady and hold nobody.
- **Six events**, `far`, `beside` and `late`: `shibuya1` "Everybody is still up" (time, B, 4840 m), `shibuya2` "All eyes on the crossing"
  (drift, B, 60 s round the crossing, a crowd night), `shibuya3` "Room service" (tofu, B, 3450 m), `shibuya4` "No vacancy" (drift, A,
  1080 m on the hotel hill), `shibuya5` "Under the zelkovas" (time, A, the other way, 4930 m), `shibuya6` "Green all the way" (time, any
  class, 5570 m). Two speed traps: "Under the zelkovas" on the avenue and "Past the diner" on Yamate-dori.
- **The best places for pictures:** the crossing (s 3440), under the railway (3590), Dogenzaka (3960), the avenue (1180), the arch (2235).
- No police, helicopter, garage, dealer, meet or barn find. Rewind is off there, as on the other far roads.
- Measured (headless): at most 233 draw calls and 498k triangles in traffic; nothing left on the card after leaving.

## A chase on the mountain (task 54 part G)
- **"Down the mountain" 下り一本** (`hot7`, chapter 4, any class, no traffic): from the lookout of Tsukimi Pass to the tunnel, 2.9 km and six hairpins. Two Interceptors stand in the dark at the edge of the car park, wake as you go by and stay after you all the way. Getting there is enough for a medal, the time decides which: about 1:46, 1:52 and 2:33 in the Raiden (gold was 1:42 at first). Pulled over means out, with no fine and nothing lost.
- **They keep up with whatever you drive.** Rated to your car when it is quicker than a stock Suisei, and driving a little better the further back they are. A drain or a clean bend opens 40 to 100 m, and it closes again on the way to the next one.
- **What they do:** one sits on your bumper, comes past on a straight and slows you down, the other closes up behind. In a hairpin the one behind puts its nose in on the inside of your rear corner and turns you round after about half a second: "At your rear corner, take the drain". The wheel the other way holds the car. Slower than 29 km/h with one of them beside you for 1.6 seconds, and you are stopped.
- **The drains are yours alone.** Whoever is down in one leaves no room for that push, and they have to go round the outside. The one road block stands on the straight below the tea house, with its gap on the valley side.
- The jammer makes them hang back, the pulse and the decoy work as elsewhere. Rewind works in it, three times, and is exact. It has a film replay and no ghost.
- Free roam on the pass has no police, as before.

## Mt Kurokami (task 45, part H)
- Mt Kurokami (黒髪山, `di` 10, road `kurokami`, js/kurokami.js) is the second, faster pass: 9.0 km, one wide lane each way, 420 m of climb,
  steepest 7.3 %, tightest bend 46 m, never nearer than 105 m to itself. Free roam and its own events, never in casual mode.
- **There:** in the Tama valley, on the lake's north shore, a real turn-off with tall lit signs 黒髪山. You turn off the lake road by hand;
  a short side road climbs into a tunnel, and the world changes inside it. **Back:** the same way, or on over the summit: its
  last tunnel comes out at Tokyo Bay, or downtown on Yasukuni-dori from the kerb lane. That tunnel is a way back only. No fade, no
  teleport. In every event the turn-off and both ends are shut by blocks.
- **What stands there, going up:** a toll gate, cedar woods, a spring, shrine steps with red gates, a hot spring town of wooden inns, lanterns
  and steam with a public bath, a red bridge, six hairpins, a look-out, grass, then snow, a weather station, a torii and a car park.
- **Snow** lies on the last kilometre in every season. White patches begin about 200 m before any is under the wheels, and a line says "Snow
  ahead" some 180 m before, once per visit. Snow tyres take most of it away. The GPS lines allow for it.
- **Six events**, `far`, `beside`, `late`: `kuro1` "Up to the snow line" (time, A, 7940 m), `kuro2` "White breath" (time, B, 1430 m, on snow), `kuro3`
  "Hot tofu, cold hands" (tofu, B, 4780 m), `kuro4` "All six, sideways" (drift, A, 2200 m down), `kuro5` "All the way down" (time, any class,
  8060 m), `kuro6` "Sixth bend" (duel, 4110 m down, against Ginji Yuasa). Two speed traps, one of them on snow.
- **Ginji Yuasa** (湯浅銀次) of the new crew Sixth Bend, son of an inn keeper, drives a Raiden. He is out from chapter 4, writes messages and comes to meets.
- **A garage** in the hot spring town: Kurokami Motors (黒髪自動車整備).
- At most three cars about you, cedar lorries and flower vans among them. No police, helicopter, meet, barn find or rewind there.
- `PLACE.coast` (s 8471) is a closed road down to the sea, ready to be joined with `PLACE.mountain` of js/shonan.js.

## The police side (task 54 part F)
- **Rank 1 to 10** from the medals of the fifteen night patrols: gold 3 points, silver 2, bronze 1; rank 10 at 41 of 45. Medals from before count. It stands on the card of every night patrol and in the police garage, with what Sergeant Okabe has to say about it and what the next rank brings. Worked out from the medals: nothing new in the save.
- **What a rank brings:** the Unmarked car (2), the Pursuit Special (3) and the Heavy unit (3) if your number of medals has not opened them already, and "Special no. 2" (8), a tuned Pursuit Special. Spikes, road block, helicopter, engine lock and tracker work at level 2 and 3 from ranks 4 to 10: ready sooner, further, longer. The old rule still opens what it opened.
- **Interceptor, four events** (`lone1` to `lone4`, chapters 2 to 5): one fast runaway alone on the ring, 7.7 to 12.2 km to the last tunnel before Saitama, Yamanashi or Kanagawa. They jam you for seven seconds (the minimap shows 圏外, the line on the road and the radio go, no road block or helicopter) and cut your engine.
- **Rapid response, four events** (`call1` to `call4`): no runaway, a place to be in time, 3.0 to 4.1 km. Two seconds for every car you touch, five for a wall.
- **Races from the other side, three events** (`join1` to `join3`, chapters 3 to 5): you wait at the kerb in the police car, five or six racers come past, and you stop as many as you can before the line. Road blocks, colleagues and gaps are those of the pursuit races.
- **Traffic makes room for a siren:** they pull over to their kerb and slow down, and downtown they wait at a crossing until you are through. For your own siren on a night patrol and for every police car on a night patrol or in a chase in free roam. Not in the six pursuit races and not in "Shake them", which are as they were. In a chase on the ring they hear it later (38 m instead of 95) and hardly slow down.
- The police side now says "they" of a runaway in the radio's lines, messages and tool texts.

## The Shonan coast (task 45, part I)
- The Shonan coast (湘南, `di` 11, road `shonan`, js/shonan.js) begins where the Wangan line used to be closed, at Yokohama: 7.8 km
  of coast road, one lane each way, the sea on the left and Mt Fuji ahead. Free roam and its own events only, campaign only.
- **There:** on along the Wangan to its far end and through its last tunnel, in any lane; the world changes in the dark. **Back:** the
  same way, or on round the island into its tunnel, which comes out in Roppongi, or downtown on Hibiya-dori from the kerb lane.
  That second tunnel is a way back only. No fade, no teleport. In every event blocks stand at both ends and at the Wangan's.
- **What stands there, outward:** beaches with surf, a rocky cape, the Moonlight diner, a surf shop and a coffee shop, a fishing
  harbour with boats, a town with the Hotel Minamikaze, a 550 m bridge, and an island with a torii, inns, a lookout with
  telescopes and a lighthouse. Every business is invented. It is the end of the night: the sky is lighter in the east, so the way
  back leads into the dawn. That is the place's own `look`; `uDay` and `uSun` stay 0.
- **The green train:** two carriages on a single track beside the road, three halts (Shiomizaka, Shirahama, Isobe). In free roam
  it comes when somebody drives along the shore and leans towards his speed; in events it runs to a timetable. It is in film replays.
- **Traffic:** at most four cars about you, slow. No police, no rivals, no helicopter.
- **Three events**, `far`, `beside` and `late`: `shonan1` "Into the light" (time, B, 6510 m, from the island back towards the dawn),
  `shonan2` "The first train" (time, any class, 4425 m, against the train to Isobe, due after 142 s), `shonan3` "Breakfast on the island" (tofu,
  B, 5265 m). Two speed traps: "Salt in the air" on the beach and "Out to the island" on the bridge.
- **The best places for pictures:** the beach at s 600, the cape (1680), the diner (2620), the harbour (4400), the bridge (6170), the lookout (6975).
- Ready for later: `PLACE.mountain` (s 4925) is the closed foot of a road up to Mt Kurokami, on the right.
- Rewind is off there, as on the other far roads. No garage, dealer, meet or barn find.
- Measured (headless): at most 310 draw calls and 326k triangles; nothing left on the card after leaving.

## The road on your side (task 54 part E)
- **Twelve hiding places**, each with a small green lantern at its mouth: Roppongi (building site, behind the food stalls, lantern lane), Shinjuku (emergency bay, behind the billboard, road works), Tokyo Bay (row of lorries, boat yard, container stack), downtown (under the railway on Kuramaebashi-dori, car wash on Showa-dori, shrine fence on Hibiya-dori). Each is a lane of its own behind something that stands at the kerb. Get out of sight, roll in, lamps off, stand still: they give up in a third of the time (heat 1 to 5: 1.3, 1.7, 2.3, 3.0, 3.6 seconds in place of 4, 5, 7, 9, 11). It works on any night.
- A police car that drives past the mouth looks in from 26 m: lamps on and it has you, lamps off and it drives on. If they see you turn in, it does not count.
- The Heat box leads you to the nearest place until you have used one ("Hide on the left, 60 m"), then says "Lights off (L)", "Further in", "Stand still". On a phone the Lights button appears there. A place you have used is on the full map as a green lantern. Save: `hideouts`, only once there is one.
- **Hoshimi Parking in a chase:** they do not come in. They stand at the door for 40 seconds ("They wait outside"), then the heat falls by one and they drive off. Come out before that and they are still there; go up again and the forty seconds begin again. If nobody saw you go in, nobody waits.
- **Eight things that fall:** shop signs on two legs, scaffolding and water tanks (two each), pipes on a trailer, a tower of crates. The leg with red and white bands under a work lamp is the one to hit, at 30 km/h or more. It costs you 2 to 3 km/h. In 1.5 seconds it lies across the lanes of its side: whoever is right under it is out, everybody within 40 m behind stands for ten seconds and then has to find the way round. It lies there until the next night. The other half of the road stays free (more than 8 m), traffic goes round in one line, no road block is put near it.
- **Not in events**, "Shake them", pursuit races, night patrols, jobs, battles or on drives for the school and the dealer: the places are shut and the legs stand firm.
- **Tonight's list** has "Lose a chase by hiding" and "Bring one down on them". The radio has lines for a car that has gone to ground, a look into a place, the door of the car park and what fell.

## The Tama valley (task 45, part G)
- The Tama valley (多摩, `di` 9, road `tama`, js/tama.js) begins where the Chuo Expressway used to be closed: 13.5 km of country
  road, one lane each way, from 0 to 120 m high. Free roam and its own events only, campaign only, never in casual mode.
- **There:** on along the Chuo to its far end and through its last tunnel; the world changes in the dark. **Back:** either the
  same way, or on to the end of the forest road above the lake: its old tunnel comes out in Shinjuku, or downtown on
  Hibiya-dori from the kerb lane. That second tunnel is a way back only. No fade, no teleport. In every event both ends are
  shut by a row of blocks, and so is the Chuo's far end.
- **What stands there, from the Chuo's side:** rice fields with water and stars, greenhouses, a village with farmhouses, shops, a
  shrine and a level crossing, the river and its gorge, a dam in floodlights with the road over its top, five kilometres round the lake
  with short tunnels, a red bridge and a tea house, then cedar woods and a timber yard. Every lit sign is an invented business.
- **The level crossing:** a late train of two carriages. Bell and lamps, 4 s later the bars, then the train. A closed bar is a
  wall from outside; whoever is caught between the bars can always drive out, and the train waits short of the road until
  nobody stands there. It is in film replays.
- **Traffic:** at most four cars about you, slower than elsewhere; cedar lorries and flower vans, no night bus and no dekotora.
- **Five events**, `far`, `beside` and `late`: `tama1` "Round the lake" (time, B, 5320 m), `tama2` "Last block of the night" (tofu, B,
  6705 m up the gorge to the tea house, light traffic), `tama3` "River of smoke" (drift, B, 1855 m, 1400 / 2600 / 4200),
  `tama4` "Beat the bell" (time, A, 4820 m, the train crosses after 90 s), `tama5` "The whole valley" (time, any class, 11580 m, light
  traffic). Two speed traps: over the dam, and in the fields.
- **A name card** on the way in, large, at the left edge for 2.6 s, the first time in each session: the valley, the Chuo, the
  Wangan and Daikoku (js/placecard.js).
- Ready for part H: `PLACE.mountain` is a lay-by on the lake's north shore (right going to higher `s`) with a closed road up Mt Kurokami.
- Rewind is off there, as on the other far roads. No police, no rivals, no meet, no barn find.
- Measured (headless): at most 319 draw calls and 264k triangles; nothing left on the card after leaving.

## More to see in traffic (task 53, part F)

| Model | What | Size (hitbox) | Speed it keeps | Where |
|---|---|---|---|---|
| Night bus 夜行バス 月見草号 | coach to Aomori, three axles, curtains, a moon over evening primroses on its tail | 12.01 x 2.52 m | 60 to 72 km/h | ring, bay, far roads |
| Flatbed lorry 平ボディ 宵風運送 | four-tonner with cedar, green lamps on the roof | 8.77 x 2.26 m | 46 to 60 | ring, bay, far roads |
| Dekotora デコトラ 不夜城 | painted panels, a crown, a castle on the tail, rows of lamps that glow steadily | 10.09 x 2.51 m | 52 to 66 | ring, bay, far roads, most on the Wangan |
| Flower van 宵花堂 | kei van of a florist | 3.36 x 1.43 m | 40 to 56 | everywhere but the pass |
| Scooter そば 宵月 | delivery box and rider, leans into bends, foot down when it stands | 1.86 x 0.72 m | 34 to 46 | downtown's streets only |

- They drive in free roam only. A car that is about to appear may put on one of ten bodies that stand ready, and takes it off
  when it leaves: the thirteen cars of the pool, their order and their draw calls stay. In an event nobody new appears.
- Share of the cars that appear: ring 40 % new, bay 43 %, Chuo Expressway 47 %, Wangan 54 % (24 % dekotora), downtown 44 %
  (30 % scooters). On the pass nobody new.
- Lorries and the night bus keep the kerb lane and never go downtown or up the pass. Scooters never leave downtown and ride
  0.7 m nearer the kerb.
- Jump into traffic has fourteen people and eight kinds. New: Genzo, temple carpenter, in the lorry (cones, tail and all)
  and Natsuko, driver of the night bus (nobody aboard may wake up). 60 fans each, saved as the others. The lorry pulls hard
  and early, the bus is the longest and slowest to answer. A dekotora counts as a truck, the flower van as a kei van. In the
  lorry or the bus the tunnels do not lead downtown.

## More kinds of police (task 54 part D, the rest)
- **Free roam only.** Everything is called on the radio and named in the Heat box before it happens, one thing at a time, with at least twelve seconds between two. The cars take places of the pack (`PACK`): when it is full, those furthest behind drop out of the chase first.
- **Heavy unit 大型車** (heat 4, once a chase; again only if you turned off before it met you): a tall black and white 4x4 with a steel bar on its nose. It comes at you head-on in your lane, on the ring from about 300 m and downtown on a straight without a turn just ahead. It follows you across the road until it is 2.1 seconds away and then cannot turn: a second blast of its horn and "Change lane now". It comes only down a clear lane, with every lamp on, and no new traffic goes into that lane meanwhile. Change earlier and it is in front of you again; stay and it stops you dead. After a head-on the others keep their distance for six seconds, so there is time for reverse. Then it drives off and is not seen again.
- **White bike 白バイ** (from heat 2, downtown only, one at a time): a police motorcycle with a rider in blue who leans into the bends. It rides between the lanes about 14 m behind you and sees further than a car, so nobody loses you while it is there. It never boxes, rams or counts for "stopped". No quicker than 86 km/h: any straight leaves it behind. A touch puts it out: the rider rolls to the kerb and puts a foot down. Nobody falls, and there is no slow shot of it.
- **Rolling block** (from heat 3, the two expressways): two cars ahead of you slow down side by side to a crawl. The other side of the road is open.
- **Push at the rear corner** (from heat 3): a quick car sits at your rear quarter for about a second, then steers in and the tail goes. Counter-steer and you keep the car, brake as it lines up and there is no push, do nothing and you are turned round.
- **Spikes from the helicopter** (heat 5): with its lamp on you for two seconds it lays a strip ahead. Leave the light (a tunnel, the railway, more than about 170 km/h) or steer round.
- **The police garage** has a fifth car, the heavy unit: open after three night patrols with a medal, heavier, as quick as a tuned patrol car, each knock counts half as much again.
- Radio call signs: Iwao 1 (heavy unit), Shiro 1 and 2 (white bikes). The new lines say "they".

## The last three cars and a rival (task 53, part E)

| Car | What | Class, rating | Price | From | Lap, average driver | Voice | Event |
|---|---|---|---|---|---|---|---|
| Aoyama Tengu LM 青山テング (`tengu`, 20) | endurance racer with number plates, mid engine, covered back wheels, rear drive | S 886 | ¥23,800,000 | chapter 5 | 92.2 s (Gekko, best of S: 89.2) | `vee` | `tengu1` Long tail ロングテール: the Wangan from the tube to Yokohama side, against the clock |
| Kitano Oni S4 北野オニS4 (`oni`, 21) | road version of a rally car whose class was struck out, mid engine, four-wheel drive, all boost | A 710 | ¥9,600,000 | chapter 4 | 103.1 s (best of A: 101.9) | `four` | `oni1` The stage that never ran 幻のステージ: up the pass to the lookout |
| Hoshi Mame Sport 星マメスポーツ (`mame`, 22) | kei car with the engine behind the seats, 3.23 m long and 1.36 m wide | D 308 | ¥620,000 | chapter 2 | 141.6 s (best of D: 125.9) | `kei` | `mame1` Between the mirrors すり抜け上手: across the centre in traffic |

- The Tengu: 430 kW, 1,080 kg, grip 1.1, aero 1.2, 368 km/h. Little grip when slow, much when fast. Long level tail with
  a fin at each corner and a plank between them, an air box out of the roof, twin lamps under glass in the wings, round
  covers over the back wheels, gold sixteen-blade wheels at the front, four pipes. Cabin: a low square box of a hood,
  labelled switches, a red pull, two thin seats against the bulkhead. The swap is a 3.5 litre twelve.
- The Oni: 200 kW, 1,200 kg, grip 1.42, turbo 1 (nobody else has that much lag), 250 km/h, five gears. Boxes over the
  wheels, two horns on the roof, a tray of a wing behind them, four round lamps in a black band and two yellow ones below,
  a mouth with blades in each flank, red mud flaps. Cabin: folded sheet metal, a boost gauge as big as the rev counter, a
  roll cage, a trip meter, three-spoke wheel. The swap adds a blower and takes most of the lag away.
- The Mame: 58 kW, 690 kg, 174 km/h, `steer` 1.25. Bean lamps, bean vents, bean holes in the wheels, two rows of slots in
  the deck, yellow plate. Cabin: three dials in cans, a red foot to the dashboard, red seats with a white stripe, a paper
  bag of beans. The swap is an 800 triple.
- Natsuki Shirase 白瀬夏希 (`natsuki`, crew Night Stage) drives a tuned Oni (rated A 767): out on the loop in chapters 4 and 5, at the
  meets, among those who offer pink slips, with messages, a rematch on the Shinjuku side, two lines for the board, a
  portrait, three lines as a car's old owner and one at dawn. She is in no event.
- The doors do not open. The Mame's gullwing doors are drawn as cut lines and a hinge pad, as the Tempesta's are.
- The page's description in index.html counts twenty-two cars.

## Daikoku pier (task 45, part D)
- Daikoku pier (大黒ふ頭, `di` 8, road `daikoku`, js/daikoku.js) hangs on the Wangan line: 2.5 km of road of its own, one way
  round. Free roam and its own events only, campaign only, never in casual mode.
- **There:** on the Wangan towards Yokohama the exit opens on the left at s 12950 (where the closed sign stood; the board now
  says parking). A short covered bend changes the world, then a loop of 1.9 turns (radius 42 m) comes 20 m down to the pier.
  The chase camera stands higher on the deck and the first turn, so that the car park is seen over the wall.
- **Back:** the road goes on past the car park and through the port, climbs again and joins the Wangan at s 13230 on the far
  side, towards Tokyo. No fade, no teleport. In every event both lanes are shut by a row of blocks.
- **The car park:** rows of bays, lamp masts, a rest house with vending machines and a noodle counter, a lorry yard, the
  ramps on their columns round it. No traffic, no police.
- **The meet** (`meet-daikoku`, before the rest house, s 870, open from the start): up to 8 real cars with yours, and 24 to 32
  parked ones in the rows, other ones each night: 32 to 40 in sight. Talk, offers and "Show yours" as at the other two; the
  save has `shownPier` once a car has been shown there.
- **The container port:** one road 22 m wide in four straights between the stacks, joined by three hairpins round the masts,
  with cranes. It is a single way through, not a net of roads with crossings.
- **Two events**, both chapter 3, class B, `beside`, `late` and `far`: `daikoku1` "Stack gymkhana" (time, 1070 m, eleven gates
  of cones; a cone costs 1 s, a gate left out 2 s; pays 1.5 M) and `daikoku2` "Down the loop" (drift down the loop, 1500 /
  3400 / 5800 points; pays 1.4 M).
- Rewind is off there, as on the Wangan. No place name card on arrival: nobody had built one.
- Measured (headless, software rendering): at most 304 draw calls and 436k triangles; the longest frame of building the
  pier 29.5 and 43.9 ms in two runs; after six visits nothing of the pier, its meet or its cones is left on the card.

## Joined, 30 December 2026
`main` as of commit 072037a (fewer chases, the police garage, the sound that broke off, Follow the sound) is merged into the branch `claude/festive-rubin-7bjxoy`, which has besides it the three imports (task 53 part D). All of this section is on `main` since later that day. Run with everything in: `tools/check.sh quick`, casual 0.0 in 18 frames, Node car (19 cars, 335 checks), chase, patrol, force, city, legend, soundload, wanted, messages, takedown, rewind, replay, seasons, stamps, nightly, lot, cups, places, net, history, meetsave; in the game `page/pursuitrace.js PART=rules`, `page/chase.js PART=flow`, `page/police.js WHAT=notice`, `page/force.js PART=tools` and `cars`, `page/rewind.js PART=exact ONLY=pursuit`, `page/wanted.js PART=flow`. The wanted test looked for tonight's line, which is only there on some dates: it now runs on a fixed one. A pursuit race has its own police (js/hotrace.js): the new Pursuit Special, unmarked car, tracker and engine lock are not in it.

Then Daikoku pier (task 45 part D). Run with it in, all passing: check.sh quick, casual 0.0 in 18 frames, Node car, places, net, ramps, meetsave, gymkhana, patrol, stamps, zones, cats, taxi, seasons, legend, chase, wanted, nightly; in the game `page/daikoku.js PART=way` twice and `page/meet.js MEETID=meet-roof`. One frame of building the pier took 84.5 ms there (limit 50), with other browsers on the machine; on the part's own branch it was 29.5 and 43.9 ms, and measured again after the last join 33.1 ms. `tools/leadline.mjs` fails three rows, `daikoku` among them (the guidance line jumps up to 2.5 m as a turn round begins in the loop).

Then the last three cars and their rival (task 53 part E). Run with them in, all passing: check.sh quick (19,507 slide checks, all twenty-two cars), casual 0.0 in 18 frames, Node car (389 checks), lot, wanted, messages, history, chase, dyno, sell 200, slips 300, stamps, cups, seasons, legend, meetsave, places, gymkhana, patrol, nightly; 1,600 saves read back whole (`reads` over sell and wanted; over taxi it looks at none); in the game `car.mjs browser oni mame`, the dealer at 390x844, `page/pursuitrace.js PART=rules`, `tools/gps.mjs`. The map test found two faults, both put right: since Daikoku pier the full map opened on the whole of the big map, with the city as a heap of pins in one corner (its slip roads were not taken for far roads), and the driving school's row read "undefined". The same test allowed ten presses of Page Down in a list that is now 134 rows long (a sixth of the rows now) and clicked where a new pin stands. In the pursuit test one rival stood level with the player at the line; it starts further back.

Then more kinds of police (task 54 part D). Run with them in, all passing: check.sh quick, casual 0.0 in 18 frames, Node car, chase, patrol, force, wanted, takedown, rewind, replay, city, stamps, nightly; in the game `page/police.js WHAT=units RUNS=2`, `page/force.js PART=menu`, `page/pursuitrace.js PART=rules`, `page/chase.js PART=flow`. What to watch: downtown at heat 5 the test driver, who holds his lane against everything, got away 4 times in 36 (10 before); one who listens to the calls 6 times. Chance alone moves such a share by about 12 points. How often a chase begins was not touched.

Last, `main` was merged in twice: "Nothing over anything else" with the emptied slip roads, then its hot pursuit races. This branch had built that part too (docs/reports/54c.md of commit ccf5024, never on the website or in an artifact). Two versions cannot stand side by side, so the one that was live stayed and the branch's own was taken out; it is in the history up to commit 9dfbfae. The new police units of task 54 part D are not in those races (`!camp.ev`).

Run on exactly this build, passing: check.sh quick, keys (SLOW=5) and casual (0.0 in 18 frames); physics as the live build of before; Node hotrace, car, aside, chase, patrol, force, wanted, takedown, rewind, replay, legend, seasons, stamps, nightly, messages, history, lot, sell, slips, cups, meetsave, places, net, ramps, zones, cats, taxi, gymkhana, dawn, sync; in the game `police.js WHAT=units`, `chase.js PART=flow`, `rewind.js PART=exact ONLY=pursuit`, `daikoku.js PART=way`, `barriers.js WHERE=ramps DIS=1`, `overlap.js PART=hud ONLY=police` at 1280 720 and 390 844, touch at 390 844, a plain start without a page error, `gps.mjs` but for its limit on drawing time (1.77 ms for the wide map on a busy machine, limit 1.5; the live build of before gave 1.40 and 1.58 in two runs, and each draw costs the same on both; the short mode takes minutes now because there are 30 roads instead of 21). `pursuitrace.js PART=rules IDS=all SEED=1` has one failure of 120 (hot4, the field through the last block): `main` alone gives the same one, and with `IDS=hot4` by itself it passes on both. Not run on this build: soundload and `barriers.js DIS=7` (both passed one merge earlier), the other slip roads, the menus of `overlap.js` with the new cars and events, `PART=rate` of the races, soaks.

After the push to `main` (c912f19), on this branch only: more to see in traffic (task 53 part F). Run with it in: check.sh quick, casual 0.0 in 18 frames, physics, Node mix, jumpin, city, car, hotrace, chase, patrol, force, takedown, rewind, replay, wanted, seasons, legend, stamps, nightly, taxi, places, net, ramps, aside, all passing; in the game `rampcars.js` (both parts, 5 minutes), `signals.js` (10 minutes), `clash.js` (14 races: a rival inside a car for one step in hot4, none in the others), `mix.js` on the ring, downtown and the Wangan (2 minutes each, nobody in another), `jumpin.js PART=cycle IDS= RUNS=1` (one road), `rewind.js PART=exact ONLY=pursuit`, `police.js WHAT=units` pass; `pursuitrace.js PART=rules` has the one failure `main` has. Not run on it: `page/events.js` (done on the part's branch against its base), `jumpin.js PART=rules`, `flicker.js`, film replays with the new cars, the memory of their bodies.

Then the Tama valley (task 45 part G), on this branch only. Run with it in, all passing: check.sh quick, casual 0.0 in 18 frames, physics, Node places, net, ramps, car, hotrace, mix, jumpin, chase, patrol, wanted, rewind, replay, seasons, legend, stamps, nightly, messages, dawn, taxi, cats, zones, meetsave, gymkhana, aside, sync, ghost; in the game `tama.js PART=way`, `drive`, `memory`, `crossing` and `wangan.js PART=way`. Long single frames while a place is built are NOT solved: 150 to 330 ms, also with no other test of this session running (one agent's browser was). Traced: they are the browser clearing memory (161 to 312 ms a time, most of it its own objects, `heap.embedder_tracing_epilogue`), not a step of building; the branch before the valley (962daeb) has them too, 191 ms while driving to the Chuo. Whether a real computer or phone stutters there is unknown: drive from Shinjuku to the valley and watch. If it does, make less garbage while building (437 MB went in one collection). `leadline.mjs` has one more complaint than before, in the valley (a jump of 1.59 m in one frame with seed 1, limit 1.2). Not run: its events again, `flicker.js`, the valley in rain, fog and snow.

Then the places to hide (task 54 part E), on this branch only. Run with it in, all passing: check.sh quick, casual 0.0 in 18 frames, physics, Node hideouts, chase, patrol, force, wanted, takedown, hotrace, places, net, ramps, zones, cats, taxi, finds, stash, rewind, replay, nightly, school (rules only), legend, stamps, mix, aside, sync, car (`FAST=1`); in the game `hideouts.js PART=hide`, `search`, `door`, `falls`, `rampcars.js PART=through` (5 minutes), `barriers.js WHERE=ramps DIS=1`, `police.js WHAT=state` and `units`, `chase.js PART=flow`, `rewind.js PART=exact ONLY=pursuit`, `clash.js` (as before: one step in hot4), `overlap.js` hud police on a phone, `touch.mjs` 390 by 844, a plain start. Not run on it: `police.js WHAT=chase` (whether chases got easier), `pursuitrace.js`, the valley's tests, `pursuitcost.js`.

At the owner's word, `main` and the artifact were both brought to 76e0556: new traffic, the Tama valley, the places to hide. Run on it before that: check.sh keys, `tama.js PART=way`, `wangan.js PART=way`, `touch.mjs` 844 by 390, soundload, all passing (one frame of 122 ms while the Chuo was built, see above).

Then the Shonan coast (task 45 part I), on this branch only. Run with it in, all passing: check.sh quick, casual 0.0 in 18 frames, physics, Node places, net, ramps, car, hideouts, hotrace, mix, seasons, legend, stamps, nightly, messages, dawn, taxi, cats, zones, rewind, replay, meetsave, gymkhana, aside, sync, ghost; in the game `shonan.js PART=way`, `drive`, `memory`, `events` (on/off keys), `wangan.js PART=way` and `events`, `tama.js PART=way`, `daikoku.js PART=way`, a plain start. `flicker.js` at three places of the coast, built first by hand: 0 pixels fight for depth, 5 to 38 jump a frame. Long single frames as described above: 420 ms once on the coast. Until part H is in, `PLACES` has no entry 10. Not run: `gps.mjs` to its end, the coast in rain, fog and snow, `overlap.js` there, flicker in the Tama valley (tried, but the test drew an empty valley).

`tools/check.sh` now stops when its port or the next one is held by a server of another folder: before, casual mode could be compared with somebody else's build without a word.

Then the police career (task 54 part F), on this branch only. Run with it in, all passing: check.sh quick, casual 0.0 in 18 frames, physics, Node patrol, force, city, chase, wanted, takedown, hotrace, hideouts, car, places, net, mix, seasons, legend, stamps, nightly, messages, dawn, history, rewind, replay, sell, cups, aside, sync, taxi; in the game `patrol.js PART=rules`, `police.js WHAT=state` and `units`, `rewind.js PART=exact ONLY=pursuit`; lone1 driven 4 times (2 won) and join1 3 times (2 won) with the final limits. Gold in the four calls can be reached: a quick automatic driver (`WHO=quick`, 6 goes each in traffic) got it twice in call1; in call2, call3 and call4 it never did, but its time without the seconds added for cars and walls was under gold in its best go (64 of 82 s, 112 of 120, 133 of 145), and on an empty road it had gold in call3 and call4 with one wall. `tools/city.mjs` had crashed since part E was joined; it was not run then. Not run: `clash.js`, `pursuitrace.js` rate, `overlap.js` again, the other new events with the final limits.

Then Mt Kurokami (task 45 part H), on this branch only. Run with it in, all passing: check.sh quick, casual 0.0 in 18 frames, physics, Node places, net, ramps, car, mix, seasons, legend, stamps, nightly, messages, dawn, history, rewind, replay, wanted, patrol, hills, taxi, cats, zones, hideouts, aside, sync, slips, sell; in the game `kurokami.js` way, drive (226 draw calls at most, one frame of 312 ms), memory (0 left behind), `tama.js` way and crossing, `rewind.js PART=exact ONLY=pursuit`, `overlap.js ONLY=place` on desktop and phone, the start; a film of `kuro6` (played back to 0.02 cm) and 100 cuts of films out there, none with a camera in a car or behind a wall. `kurokami.js PART=events` gave the report's times, points and medals again, with 1 to 17 touches of a wall in five of the six and none in the tofu run. `line.mjs` on `kuro1`: its driver fails the racing line with the usual hands (TRACK 0.2 and 0.18) and follows it with 0.16, 0.14 and 0.12, so it is the driver who swings up at 160 km/h, not a break in the line; a person should still drive it. `page/hills.js` fails one row, "spring1: seen 139 times" (it wants 150), and does so in the same way on the build before the mountain. `notes.mjs` 1 WRONG as before. Not run: flicker, seasons and tofu out there, rain and fog, leadline and gps on the joined build.

Then the chase down Tsukimi Pass (task 54 part G), on this branch only. Run with it in, all passing: check.sh quick, casual 0.0 in 18 frames, physics, Node hotrace, patrol, force, chase, wanted, takedown, hideouts, gutter, hills, places, net, car, rewind, replay, nightly, stamps, seasons, legend, dawn, aside, sync, slips, ghost; in the game `passchase.js PART=rules`, `passpolice.js`, `police.js` state and units, `rewind.js PART=exact` for passchase and pursuit, the start; `passruns.js` gives every older pass event exactly as the build before. **Weak, being worked on:** in a fast car with nitro nobody chases you. The Gekko at 0.95 of its tyres (5 goes each) left the two 314 to 318 m behind, 400 to 405 m with the drains, and had them close for one second. No gold there either: 97.6 to 99.4 s against 95, with 16 or 17 touches of a wall.

Then Shibuya and Harajuku (task 45 part E), on this branch only. Run with it in, all passing: check.sh quick, casual 0.0 in 18 frames, physics, Node places, net, ramps, mix, car, hotrace, seasons, legend, stamps, nightly, dawn, taxi, cats, zones, hideouts, wanted, patrol, rewind, replay, aside, sync, tandem, finds, stash, ghost; in the game `shibuya.js` way, drive (222 draw calls and 486k triangles at most), memory (0 left behind), events (every time and medal as in the report), `far.js PART=drive`, `wangan.js PART=way` and `tama.js PART=way` (js/worlds.js builds two places ahead in turn now), `rampcars.js PART=through`, `barriers.js WHERE=ramps DIS=1`, `overlap.js ONLY=place`, the start. The limits of `shibuya4` were lowered at the joining from 1000, 2000, 3300 to 900, 1700, 2700: per metre they asked for half as much again as the other long winding drifts, and the driver who gets gold there (`kuro4`) got bronze here; with the new ones his 1998 is silver. Nobody has driven gold there. **Weak:** single frames of up to 678 ms in Shinjuku while places are built or taken down, with next to nothing built in them. Not run: leadline and gps on the joined build, seasons, rain, fog.

Then the road between the coast and Mt Kurokami (js/skyline.js), on this branch only: the large loop of 47.0 km (coast first) or 46.4 km (mountains first) can be driven without a stop. Run with it in, all passing: check.sh quick, casual 0.0 in 18 frames, physics, Node places, net, ramps, racemap, mix, car, seasons, legend, stamps, nightly, dawn, taxi, cats, zones, hideouts, rewind, replay, aside, ghost, sync, hotrace, patrol; in the game `skyline.js` way and loop (three rounds each way, 42 changes of world, textures and programs level, 840, 841, 842 geometries the second way round), `kurokami.js`, `shonan.js` and `shibuya.js` way, `shonan.js` train and events, `overlap.js ONLY=place` on a phone, the start. One limit in tools/ramps.mjs is looser for a route that begins by turning round (0.101 for 0.09): tried on the live build too, 248 lines of 2390 bend more than 0.09 there, the same ones on both, so the road is not the cause.
**Mended at this joining:** join1 to join3 (races from the police side) had crashed as they began since the chase down the pass was joined (c575161): `HotRace` had got a getter `lost`, a name js/patrolrace.js uses itself. It is `beyond` now. `tools/racemap.mjs` found it; run it, and one join, whenever js/hotrace.js changes.
**Weak:** `leadline.mjs` 5 lines of about 1,500 wrong with seed 1 and 7 with seed 2 (the live build 0 and 2), up to 5.38 m over an edge (live 5.27); frames of up to 586 ms while places are built.

Then the second round of the chase down Tsukimi Pass, on this branch only: what is said above about the Gekko leaving the two 314 to 405 m behind, and about no gold, no longer holds. Driven again at the joining with the very good driver and nitro in a Gekko, four goes each: furthest 65 to 72 m without drains (three gold, one caught), 78 to 90 m with them (four gold). The average driver in a Raiden without drains, eight goes: seven silver, one bronze, none caught. Run with it in, all passing: check.sh quick, casual 0.0 in 18 frames, physics, Node hotrace, patrol, rewind, dawn, nightly, ghost, stamps, `passchase.js` rules, `rewind.js PART=exact` for passchase and pursuit, join2, the start; notes.mjs has its known 1 WRONG. **Weak:** they are seldom within 12 m of a very good driver (1 to 5 s a go), and seldom push. Not run: rain, snow, cars past class X, a phone, join3 again, the other pursuit races driven again.

Then the cure for the long frames (task 55), on this branch only. What is said above about frames of 150 to 680 ms while places are built, and about their cause not being known, no longer holds. Measured again at the joining, `page/frames.js` over all 18 stretches twice each, side by side with the build before (4091c36): frames over 50 ms 8 instead of 18, the longest 130 ms instead of 365, the browser's full clearings 0.35 s together instead of 2.16 s. `page/geometry.js ONLY=all` on both builds: every line the same. Also run, all passing: check.sh quick, casual 0.0 in 18 frames, physics, Node places, net, ramps, rewind, hideouts, hills; in the game `rewind.js PART=exact ONLY=pursuit`, `barriers.js WHERE=ramps DIS=1`, `hideouts.js PART=falls`, `shibuya.js PART=way`, the start. **Weak:** eight frames of 51 to 130 ms are left, most of them once each at places that did not repeat; the first drive after starting still has one at Tokyo Bay s 1734 (tonight's list). Nobody has seen any of this on a real device.

Then hills downtown (task 45 part B), on this branch only. Run with them in, all passing: check.sh quick, physics, Node downhills, net, grid, city, ramps, places, openrace, cats, taxi, zones, hideouts, legend, finds, stash, wanted, seasons, rewind, replay, tandem, hotrace, patrol, ghost, dawn, nightly, car. In the browser, passing: casual mode (18 pictures, 0.0), page/downhills.js ride (0 bad), rewind exact over a hill and in a pursuit, all three legend nights with two sets of traffic, jump into traffic cycle, test drives, police state, lucky cats clear, the start-up; page/turns.js gives the counts of the build before it. page/cityrace.js PART=rules has one failure, "tonari drove back", and has it on the build before the hills too. Two page tests were mended: legend.js (its driver stood nose to nose with a queue for ten minutes; it now presses R after 15 s, and takes SEED) and cityrace.js (it forgot the cars that events with `only` need). Not run: page/downhills.js cost and shots on the joined build (they were run on the branch), city chases, races and city runs driven to the end, gps, notes, fast, page/hills.js, overlap, crowd nights. Nobody has driven the hills on a real device.

**Asakusa (45F), joined after the hills.** The joined code is the branch's, file for file, so what docs/reports/45f.md measured counts here
too. Run again or for the first time after joining: 21 Node checks (quick, physics against the live build, net, grid, city, places, cats,
taxi, zones, hideouts, legend, finds, stash, wanted, seasons, rewind, replay, ghost, dawn, nightly, car), all pass; the start as a player;
`page/asakusa.js PART=way` with another seed (12 of 12 in, 16 of 16 out, nothing bad); `page/legend.js PART=flow`; `page/rampchase.js` (18 of 32
kept, 16 to 18 before). Asakusa in rain, fog and snow, looked at in twelve stills: right. A chase that goes into its slip road: the police
follow under the cover and lose you at the change of world, as at the other far places. `page/flicker.js` with six places there: 0 or 1 pixel
fights for depth. Not run: page/replay.js, page/rampcars.js and tools/slips.mjs, and tools/gps.mjs to its end. Nobody has driven it on a real device.

## The three imports and a rival (task 53, part D)

Joined on 30 December 2026 (session branch only). Run on the joined build: `tools/check.sh quick` (16846 slide checks, physics identical), `FAST=1 node tools/car.mjs` (19 cars, 335 checks, 0 failed), Node lot, wanted, messages, history, meetsave, stamps, cups, chase, places, net, zones, cats, seasons, legend, sell 200, slips 300, dyno, nightly; `tools/car.mjs browser falkner tempesta` (16 of 16), `tools/dealer.mjs 390 844`, casual mode 18 pictures at 0.0. At the join the police radio named the Falkner "93": `modelWord` in js/police-radio.js now gives the maker where the model is a number. Not run on the joined build: everything the report below lists as not run, and the page tests of the meets and cabins.

The dealer has a third group, Imports 輸入車, with three cars from makers that do not exist. Each has its own body, wheels,
cabin, engine swap, car book page, voice and one event that only it may enter (at the very end of EVENTS, needed for nothing).

| Car | What | Class, rating | Price | From | Lap, average driver | Voice | Event |
|---|---|---|---|---|---|---|---|
| Bellavia Tempesta ベラヴィア テンペスタ (`tempesta`, 17) | V12 wedge from Italy, 2.04 m wide and 1.07 m high, rear drive | S 815 | ¥19,800,000 | chapter 5 | 97.9 s (Gekko, best of S: 89.2) | `v12` | `tempesta1` Twelve on the Wangan: the whole Bayshore line to Daikoku against the clock, lorries on it |
| Falkner 93 Turbo ファルクナー93ターボ (`falkner`, 18) | rear-engined turbo coupe from Germany, round lamps on raised wings, whale tail | A 698 | ¥12,400,000 | chapter 4 | 104.8 s (Raiden and Shinkiro, best of A: 101.9) | `flat6` | `falkner1` Do not lift: down the pass against the clock |
| Marlowe Stallion 7.0 マーロウ スタリオン7.0 (`stallion`, 19) | big V8 coupe from America, long bonnet, live axle, 5.02 m long | B 558 | ¥6,900,000 | chapter 4 | 117.7 s (Suisei, best of B: 106.1) | `v8` | `stallion1` A quarter mile, American: a drag race against Yuki |

- The Tempesta: 335 kW, 1,490 kg, 315 km/h, `steer` 0.98. A blade of a nose with the lamps in panes on the bonnet's edge,
  a black tail with slashed red and amber lamps, a louvred engine cover with boxes on the shoulders, gold five-arm wheels,
  two black lines along the flank into a gill. Cabin: a letterbox of a screen, a square hood with a gold edge, toggles, a
  drilled wheel; almost nothing to see behind. It is 14 cm wider than the Gekko: see "What was measured" for the room it has.
- The Falkner: 235 kW, 1,195 kg, 268 km/h, turbo 0.9, and `rearward: 1`, which no other car has: lift off in a bend and the
  tail comes round; stay on the gas and it holds. Raised wings that end in round lamps with the bonnet falling between them,
  a red band across the tail, a rubber-edged tray of a wing, black wheels with a bright rim. Cabin: a low round brow, check
  cloth, a four-spoke wheel; the wings show from the seat.
- The Stallion: 300 kW, 1,640 kg, grip 1.0, brake 0.96, `slide` 0.9, no aero: the most power in class B and the slowest
  of that class round the ring. A forward-leaning nose with two round lamps a side in a dark mouth, a domed bonnet with
  two matt stripes, chrome blade bumpers, side pipes, louvres over the back glass, a ducktail, six red cells across the
  tail. Cabin: a wide flat brow, a band of wood, a pistol-grip lever, a thin wood wheel; its ride counts as soft for the taxi.
- All three voices that no car had are now in use: `UNHEARD` in js/voices.js is empty. The swaps: Tempesta `v12`, Falkner
  `flat6`, Stallion `v8` (each its own engine, bigger).
- Tatsuo Kuga 久我辰雄 (`kuga`, crew Kuga Imports) drives a tuned Falkner (rated A 794). He is in no event: `from: 4` on his
  row puts him out on the loop for highway battles in chapters 4 and 5, at the car meets, among those who offer pink slips,
  and he writes messages with a rematch that starts on Tokyo Bay and two lines for the wanted board. He has a portrait in
  js/cup-faces.js, lines at the meets, three lines as a car's old owner and one at dawn.
- Left out: the Tempesta's doors do not open (see "What is left"). "Three found on the road" (no barn find of these cars).
- The page's description in index.html now counts nineteen cars.

## Hot pursuit races (task 54 part C, in `main` and so on the website since 30 December 2026)
Six races that the police join, chapters 2 to 5, never needed for the story: Uninvited 招かれざる客, Dark at the kerb 路肩の影,
Rain check 雨の検問, The narrow side 狭い方へ, All cars, all wards 全車緊急 and Shiosai run 潮騒ラン (two laps in the rain, heat five,
helicopter, four road blocks). On the map they are violet, with their own filter. Everything is in `js/hotrace.js`.
- **They chase everybody.** After about a kilometre they come from behind, or stand dark at the kerb until the field goes by. Each
  car goes for whoever is nearest and has fewest on him. A rival who is slow beside one for 2.4 s is out for good, never a boss, and
  never once three cars are left: those they let go again. You: stopped as in any chase, "Pulled over", no place, no money, no fine.
- **Road blocks**, two to four in each, called 400 m ahead by radio and on the HUD, with a slanting row of steady flares to the gap.
  The gap is somewhere else each time you start the event. From chapter 4 the easy gap has spikes in it and the other is 2.4 m wide.
  Rivals go through one at a time and one of them may hit the tail. The traffic waits 130 m off on both sides.
- **Tools** from the bar work here as they are sold. From chapter 3 one rival has a short pulse, for the police only.
- **Medals by place, pay as a race of its chapter**, and finishing is worth a bounty as a chase of that length and heat is.
- **Rewind** three times, exact to 0.000000 mm with police, road block and helicopter about. Film replays show the police too.
- Numbers, limits and what nobody has judged yet: docs/reports/54c.md.

## Nothing over anything else (in `main`, and so on the website, since 30 December 2026)
The owner asked for a UI where things do not overlap. Every menu (by pressing every button, new and full save) and 87
situations on the road were measured with `tools/page/overlap.js` at 1280 720, 1024 640, 390 844 and 844 390 (the last two by
touch; the menus not at 1024 640). Before: 14, 18, 22 and 27 pairs of HUD pieces lay over each other, and messages covered buttons in
nearly every menu. Now none at any of these sizes. Found later and put right with the hot pursuit races: on an upright phone
tonight's list and the names under a skill chain ran off the edge of the screen; they take two rows now.
- **On the road** the pieces make room for each other (`js/aside.js`): turn card, messages, cards, police, radio lines, gauges.
- **Menus**: messages stand beside the panel or in its head for a moment, the save icon at the top right.
- **Pause menu**: fourteen signs did not fit; now two even rows with the chapter's panel in view, on phones too.
- **Full map**: pins no longer pile up in the city centre. Each stands exactly at its place; those that would overlap gather under one pin with a number, and pressing it brings the map nearer (`js/pins.js`). The map takes most of the screen and the details take the list's place (both from 1700 px), you are the minimap's arrow above every pin, and a picked place shows the whole way there. `route()` may turn round on the road when nothing else leads to a place: the first few hundred metres of Shibuya and Asakusa had no route at all.
- Also: "undefined." on the HUD at the start of a patrol, "undefined" in the map's list at the driving school, car tags on top of
  each other when choosing whose car to take, the cost line of the chase report.

On a phone on its side with everything up at once there is not room for all: then the skill line, a message or, in the drift
events of the pass, the turn card waits. Casual mode is pixel for pixel what it was. `tools/patrol.mjs` fails one check, on
`main` too: its list of later events is out of date.
Measured again after joining the wanted board, the Wangan line, the six cars, the new Follow the sound and the police garage: still none.
Also every card that opens from the road (`PART=cards`: all event cards, results, bar, story scenes, pink slips, pulled over, police garage),
which the first round had left out. It found a message lying on the speaker's name in story scenes, and the longest title against the
money on a narrow phone: both put right.
Judged from pictures and measurements only, not on a real phone.

## Fewer chases, faster police (29 December 2026, asked for by the owner)
In `main`, and so on the website, since 30 December 2026.
**Fewer chases** (js/police.js). A chase now needs an officer who sees you. A patrol is about every two minutes or so: half of them are speed checks standing dark at the kerb, a third cruise, and on the expressways the rest are unmarked cars in the traffic. Speed counts only while you are in view (95 m ahead of them, 48 m in their mirrors, a speed check looks both ways): brake in time and nothing happens. Small knocks no longer count, 6 m/s does. Three hard knocks no longer bring a chase out of nowhere, only the next patrol 80 s sooner. After a chase it is quiet for 200 s (won) or 260 s (fined); it was 25 and 75. "Shake them" and night patrols keep their rules, times and pay.
Automatic driver, 30 minutes on the ring and 30 downtown on each build: 16 chases before, 2 now. It averages 70 km/h, so somebody who drives flat out will meet more.
**New police cars** (js/squad-fast.js). Pursuit Special 特別追跡車: a low black and white wedge, one from heat 4, two at heat 5. Unmarked car 覆面: a plain dark saloon, a red lamp comes up on its roof.
**New tools.** For them: a tracker from heat 4 (they know where you are for 9 s, a jammer kills it) and an engine lock at heat 5 (1.7 s dead ahead of a Special and your engine stalls for 1.6 s; the Heat box warns you). For you on night patrols: engine lock and tracker, so two of five go in the boot.
**Police garage** 警察車庫 (js/force.js, js/force-ui.js), on the card of every night patrol. The Unmarked car opens after two patrols with a medal, the Pursuit Special after three. Four upgrades with three steps each, 13,150,000 in all: engine, tyres and brakes, ram bar, radio and tools. 0 to 100 km/h stock and fully upgraded: Interceptor 4.6 and 4.0 s, Unmarked 4.3 and 3.7, Special 3.1 and 2.7. Saved as `state.force`, only once there is something in it.
- Checked: casual 0.0 in 18 frames, physics identical, `check.sh quick`, keys, saves, `tools/force.mjs`, `tools/chase.mjs`, `page/force.js` (all parts, menu also at both phone sizes), police notice, state and soak, chase flow and fit, blackout rules, takedown and rewind rules, hull, patrols with the default car against the build before (patrol1: 15 of 16 won, 17 to 36 s; before 16 of 16, 16 to 40 s), draw calls (581 at most, without any police on the road).
- Escapes on the ring, quick driver, six runs each within 120 s: heat 4 was 3 away and 3 caught, now 4 away, none caught, 2 still running; heat 5 was 3, 2 and 1, now 3, 0 and 3. Too few to say more than "about as hard".
- `tools/patrol.mjs` says BAD at "seven, one after another" and at the pay of fubuki1 (1,610,000 of 1,720,000). Both are so on `main` without this work; not looked into. `tools/city.mjs` had stopped with an error since jump into traffic and works again.
- In one soak in four or so, a spinning police car stood about 0.1 s inside the player's.
- Open, and so on `main` without this work: in some soaks a police car goes over the wall line at its edge for a second or more (worst seen on `main`: Shinjuku, s 1770 to 1800, lat to -12.8 of 8.2). `page/police.js WHAT=soak` now says who and where. Perhaps the slip roads' mouths; not looked into.
- Not checked by a person: how often it feels, whether a speed check is seen in time, the new cars in a real chase, sound, real frame rate.

## Slip roads with things standing in them (30 December 2026, reported by the owner)
In `main`, and so on the website, since 30 December 2026.
Houses stood across the covered bends, and a hillside lay over the end of the slip road to the Wangan line. The room for a slip road
was only cut 70 m into its bend, and the test looked at the bend by itself, so it never saw them.
- Fixed: `hollow` in js/districts/ramps.js empties the whole bend while the player is in it (`dig` in js/onramps.js) and puts everything back when they leave, so nothing is missing from outside. At the Wangan end the land on the left is level where the slip road comes out (`BED`, `level` in js/districts/wangan.js) and no house stands within 18 m of it.
- `tools/page/barriers.js WHERE=ramps` now feels every bend against the whole world up to the ceiling, the open parts too, and the Wangan end. With `OLD=1` (as it was) it finds houses in the bends of chuo-exit, hakusan-entry, kuramae-exit and wangan-in; now nothing on any of them.
- Checked: ramps.mjs, places, net, zones, cats, taxi, wanted, ramptraffic, rampcars (both parts), wangan `way`, `drive` and `memory`, far `memory`, `ring` and `down` of barriers.js, casual 0.0 in 18 frames, physics identical, everything back in events (three times open and shut). Stills of all five with `tools/page/rampview.js`.
- The same on `main` without this: page/ramps.js 142 of 144 (showa-entry backwards at 60 m/s and few steps a second), leadline.mjs "2 wrong". rampchase kept 16 of 32, 18 before; it differs from run to run.
- Costs about 0.25 s once, while the campaign loads.
- Not checked by a person: a real drive through each.

## The sound that crackled and broke off
Reported by the owner: glitches from the speaker, then no sound at all. Every note, drum hit and effect left its parts in the audio
graph after it had rung out, until the browser cleared its memory. The tune alone went from 0.17 to 0.57 of a processor core within
80 seconds. Now each sound is taken off the desk when its last source ends (`once` and `own` in js/music.js) and the work stays at
0.15. The sound itself is the same to within 0.0008. Also new: `watch` starts the sound again, every two seconds at most, when it has
stopped or its clock stands still, without waiting for a touch or a key.
- Checked: `tools/soundload.mjs` (fails on the build before), `watch` with a stopped and a frozen clock, band.mjs, radio.mjs, keymap.mjs, check.sh quick and keys, the sound files of radio.js and chase.js.
- Not checked: a real loudspeaker or phone. The complete cut was not reproduced here, only the growing work that leads to crackling.

## Three more new cars and a rival (task 53, part C)

Harbour Motors sells three more new cars. Each has its own body, wheels, cabin, engine swap, car book page and one event that
only it may enter (at the end of EVENTS, `beside` and `late`: needed for nothing).

| Car | What | Class, rating | Price | From | Lap, average driver | Voice | Event |
|---|---|---|---|---|---|---|---|
| Kitano Inazuma 4WD 北野イナズマ4WD (`inazuma`, 14) | short rally saloon, box arches, mud flaps, two yellow lamps on the bumper, a flap on the roof, four-wheel drive | B 554 | ¥4,300,000 | chapter 3 | 114.4 s (Suisei, best of B: 106.1) | `four` | `inazuma1` Special stage: up the pass in the rain against the clock |
| Ginza Miyabi GT 銀座 雅 GT (`miyabi`, 15) | long, low, heavy twin-turbo grand tourer, no pillar between the side windows, two colours, rear drive | B 585 | ¥6,400,000 | chapter 4 | 114.1 s | `six` | `miyabi1` Grand touring: four Miyabi, one lap of the ring from Shinjuku |
| Hayama Yadokari 葉山ヤドカリ (`yadokari`, 16) | lowered one-box van, engine under the seats, driver over the front wheels, rear drive | C 387 | ¥1,120,000 | chapter 2 | 125.6 s (Kagero, best of C: 117.2) | `triple` | `yadokari1` Shell game: a drift on the bridge |

- The Inazuma is the wet and winter car: 162 kW, 1,190 kg, grip 1.2, four-wheel drive, only 226 km/h. Its tail lamps are red
  outlines with the small lamps inside, its wheels six gold spokes. Cabin: three more dials in a pod, a trip meter, bucket seats.
- The Miyabi is the expressway car: 206 kW, 1,560 kg, 282 km/h, `steer` 0.9. Six small lamps in a band of dark glass across
  the nose, three red lines across the tail, disc wheels. Cabin: a band of dark glass with light bars across the dashboard,
  ten sliders, a telephone, buttoned velour. Its ride counts as soft and comfortable for the taxi.
- The Yadokari is the drift van: 132 kW, 1,160 kg, `slide` 1, 1.78 m tall and 1.6 m wide. Two square lamps a side in a black
  mask, tall tail lamps beside the rear glass, a round window in the blind side, a sunset stripe, a ladder, steel wheels in
  the body's colour. Cabin: an upright dashboard close under the screen, a big thin wheel, the gear lever on the column, a
  bead seat cover, a futon and a board in the back. Its record has `tall: 0.3`: the outside cameras look that much higher.
- No voice of `UNHEARD` was used (flat6, v8 and v12 are still without a car). The swaps: Inazuma `four`, Miyabi `vee`,
  Yadokari `rotary`.
- Chiaki Mikage 御影千秋 (`chiaki`, crew Velvet Hour) drives a tuned Miyabi GT (rated A 696). She is in no event: `from: 4` on
  her row puts her out on the loop for highway battles in chapters 4 and 5, at the car meets, among those who offer pink
  slips, and she writes messages with a rematch on the Shinjuku expressway. She has a portrait in js/cup-faces.js, lines at
  the meets, three lines as a car's old owner and one at dawn.
- Left out: "three found on the road" (no barn find of these cars). The Miyabi's event is on the ring, not on the Chuo
  Expressway.

## The Wangan line (task 45, part C)
- The Wangan line (湾岸線, `di` 7, road `wangan`, js/wangan.js) is the first new place of the big map: 14.5 km from Tokyo
  Bay towards Yokohama, 13.9 km of it open, three lanes each way (20.3 m between the walls), bends of 1500 m and wider,
  4 % at the steepest. Free roam and its own events only, campaign only, never in casual mode.
- **Out:** on the Tokyo Bay boulevard the kerb lane opens into an exit at s 2103 (gore at 2212), just before the tunnel,
  announced by two boards (湾岸線 横浜, at s 1853 and 2088) and one at the gore. The slip road is 387 m and goes into
  the hill through a portal of its own beside the tunnel's; its bend (radius 90 m, good for about 100 km/h) is covered
  from 110 to 283 m, and the change of world happens in the middle of the cover. It joins the Wangan's kerb lane at
  s 590. No fade, no teleport.
- The exit stands in the one stretch of the boulevard's kerb with room: behind the drift zone's last gate (2070) and
  before the cat `harbour` (2245), 30 m clear of both. So its lane opens in 50 m and does not run beside the others for
  45 m first, as the four in the city do. Nothing that existed was moved: no cat, no zone, no gate.
- **Back:** towards Tokyo the road ends in the usual tunnel: the inner lane comes out on Tokyo Bay, the kerb lane on
  Yasukuni-dori. Nobody enters the Wangan by tunnel. In an event the exit on the boulevard is shut by a row of blocks.
- Along it, from the city: container port with cranes and ships (1250 to 2150), toll gate with five islands to thread
  (2330), airport with hangars, tower, terminal, aircraft on the apron and four coming in across the road (3100 to 4750),
  the tunnel under the fairway with two rows of lamps every 11 m (5330 to 6520, no barrier in it), the works with columns,
  tanks, chimneys, two flares and two pipe bridges (6750 to 8450), two cable-stayed bridges 26 m up with a low wall in
  the middle (9443 to 10850), Yokohama across the water with its wheel (11200 to 12700), the closed exit to Daikoku
  (12950, left), hills with houses, and the shut end (14143). Seven sign bridges, five invented firms on boards.
- Traffic is js/fartraffic.js: lorries and buses keep to the kerb lane, nobody changes lane in the toll gate, a queue at
  the shut end.
- To do there: three speed traps at the end of `TRAPS` (`trap-haneda` s 3600, `trap-tube` s 5925, `trap-span` s 10150),
  and two events at the end of `EVENTS`, both `beside`, `late` and `far`: `wangan1` "Under the fairway" (chapter 3, class A
  or lower, 5820 m in light traffic, pays 1.95 M) and `wangan2` "Top end" (chapter 4, any class, 6200 m of empty road,
  pays 3.56 M). The top speed run is a timed run on an empty road, not a new kind of event. Par times come from
  `career.parFn`.
- Rewind is off out there, in free roam and in the events ("Not on this road yet"). No police, battles, takedowns,
  rivals, meet, garage or dealer on it.
- The road is built in six parts on the way; meshes more than 3.3 km along the road are not drawn. When the car is put
  where nothing stands yet (an event start), building takes 30 ms a frame instead of 3 until it does.
- The land beside a far road faced down since part A (js/districts/far.js): turned over. The Chuo Expressway's hills
  show now.
- Measured (headless, software rendering, another headless browser at work on the machine most of the time):
  draw calls 133 to 326 (limit 550), triangles 89k to 353k (limit 1.1 M); 589 geometries and 33 textures with the place
  up against 318 and 23 without; after five visits everything of the place is given back but two shapes that every
  visit uses again. The longest frame of building was 30 to 58 ms: see the report.
- Left: places for part I (the coast road goes straight on behind the wall at s 14143, through the tunnel that already
  stands there) and part D (Daikoku leaves at s 12950 on the left, where the rings and the closed sign stand).

After the join the low wall in the middle of the two bridges was taken out (js/wangan.js): the guidance line sent a car facing the wrong way through it, and it stood 0.23 m from the inner lane. Nothing stands between the two ways now, as everywhere in the campaign. The plan (docs/tasks/45-map-expansion.md, part C) asks for that wall on bridges: it is the owner's to decide whether it comes back, and then js/leadline.js must learn of it (restore the `ISLE.push` line in js/wangan.js).

## Bounty and the wanted board (task 54 part B)
- **Bounty 懸賞金.** A free roam chase you get away from is worth a bounty, worked out from its report (js/wanted.js `bountyOf`): what the heat reached is worth (¥30,000 to ¥320,000), ¥300 a second times the heat for the first five minutes, ¥50,000 and ¥10,000 a heat level for every unit put out, ¥40,000 for a road block passed, ¥15,000 for spikes missed. Caught: nothing, the fine as before. An event's chase: nothing. It is fame, not money: `state.wanted` holds the total, the count and the five best chases, only once there is one. It stands under the report card (on a phone on its side, beside it) and in Records.
- **Wanted level 手配度**, 1 to 10 from the total (table in docs/reports/54b.md). Each level gives one thing, and none of them changes a race: a sticker, the tools' second and third levels (your own, in a free roam chase only: a jammer of 12 and 15 s, a pulse of 60 and 75 m, decoys of 10 s and then two sets), a black plate frame, the paint Getaway 逃げ足 (number 14), and at level 10 the ready-made design Black and white パンダ for any car. The level starts nothing and makes nothing harder.
- **The board 手配書** at Last Chorus: this month's ten best chases. Nine are made up from the fifteen rivals who leave messages, with their own cars; who is on it changes with the month, the sums rise with the chapter (the first place is about ¥531,000 in chapter 1 and about ¥1,180,000 in chapter 5, six per cent either way by the month). Your row is your best chase this month. Go past somebody and they leave a message about it, each of them once ever (kind `board` in js/messages.js, two lines each, never a rematch with it). Under the board: the ten levels and the switch for the plate frame.
- **Police boxes 交番.** Two small ones, built the first time you drive downtown: Hibiya-dori 1225 (Jimbocho) and Showa-dori 660 (Akihabara), on the left pavement. One mesh each, not drawn beyond 260 m, a steady red lamp. The notice board beside each is one picture on a canvas: road safety week until wanted level 3, then your car from the side in its paint, its colour and model in words and your bounty. It is painted again only when the car, its paint or the sum changes.
- **How to play** has two lines about it under Police.
- **Left out:** the retired patrol car at a police auction (as agreed), and the kind "Raise your bounty by N" for tonight's list: it would change what is dealt on which day and needs the police switched on, so it is not small.

## Three new cars and a rival (task 53, part B)

Harbour Motors sells three more new cars. Each has its own body, wheels, cabin, engine swap, car book page and one event that
only it may enter (at the end of EVENTS, `beside` and `late`: needed for nothing).

| Car | What | Class, rating | Price | From | Lap, average driver | Voice | Event |
|---|---|---|---|---|---|---|---|
| Hayama Kamome 葉山カモメ (`kamome`, 11) | two-seat roadster, roof down, rear drive | D 348 | ¥680,000 | chapter 2 | 129.5 s (Tsubame, best of D: 125.9) | `four` | `kamome1` Wind in your hair: down the pass against the clock |
| Hoshi Kirara 16V 星キララ16V (`kirara`, 12) | hot hatch, front drive | C 412 | ¥1,350,000 | chapter 2 | 123.3 s (Kagero, best of C: 117.2) | `triple` | `kirara1` Sixteen valve cup: four Kirara, two laps of closed streets |
| Musashi Fubuki 2000 武蔵フブキ2000 (`fubuki`, 13) | boxy early seventies coupe, mirrors on the wings, rear drive | C 390 | ¥2,200,000 | chapter 3 | 125.6 s | `carb6` | `fubuki1` Old iron sideways: a drift in Roppongi |

- The Kamome is the first open car: `open: true` in its spec leaves out the roof, the glass behind the screen and the lining.
  The player's driver is the figure every car has; a rival's Kamome has the light build's driver in a pale jacket, with hair,
  in a deeper tub with seats in the trim's colour. Rain and snow do nothing in the cabin.
- The Fubuki's mirrors stand on the front wings (`wingMirror` in its spec) and are seen from the seat.
- The voices `carb6` and `triple` are now in use (`UNHEARD` in js/voices.js is three shorter).
- Isao Tachibana 橘勲 (`isao`, crew Six Throats) drives a tuned Fubuki. He is in no event: `from: 3` on his row puts him out on
  the loop for highway battles in chapters 3 and 4, at the car meets, among those who offer pink slips, and he writes messages
  with rematches in Roppongi. He has a portrait in js/cup-faces.js, lines at the meets, three lines as a car's old owner and
  one at dawn.
- Left out: "three found on the road" (no barn find of these cars), and the Kirara's lifted rear wheel as something seen (its
  front drive and low `slide` are what the physics already has).

## Cars as records (task 53 part A)
**Cars as records (task 53, part A).** Every car that can be bought is one record in `js/cars/<id>.js`, listed by one line in
`js/cars/index.js` and read through `js/carlist.js`. The tables that were kept by car (CAR_STATS, the engine swaps, the car
book's pages, HULL, the setup sheets, door lines, mirrors, pop-up lamps, where bought parts go, wing heights, lamps, ride
comfort, the pink slip handicap, the plate's text, the roof spot) are built from the records under their old names. The lot's
three have their body, wheels, cabin and events in their own files too (`js/lotcars.js` and `js/lotcabins.js` are gone); the
seven keep their bodies in js/fleet.js and their cabins in js/interiors.js, under the same id.
`CAR_IDS` is still the seven. `LOT_IDS` now means every car beyond the seven; `isUsed(id)` says whether one is second-hand.
Each record has `roof: { y, z, half }`, the flat top of the model as measured, for whatever is put on a roof later (task 54).

A car is built when it is first shown and let go when it has not been for a while. In the garage and at the dealer the car
being looked at, your own, the coupe of casual mode and the last three others stay; on the road only the first three do.
Rival cars: the ten handed out last stay, the rest are let go each time free roam begins (behind the fade). A car built in the
place of one let go draws no chance numbers, so traffic is what it would have been.

The dealer lists its cars in groups (`js/dealer.js`): New 新車, Second-hand 中古車, Imports 輸入車. The names stand in one row
at the top that scrolls sideways when it must; under it are the cars of the open group, which scroll with the panel. A group
with no car is not shown, so there are two today. Imports open with chapter 4 (`GROUPS` in js/carlist.js).

Engine voices are rows in `js/voices.js`. Five new ones exist and no car uses them yet: `carb6`, `flat6`, `v8`, `v12`,
`triple`. The owner has not heard them: sound files are made by `node tools/car.mjs browser PART=sound`.

`node tools/car.mjs [ID]` and `node tools/car.mjs browser [ID]` are the one test of a whole car, in Node and in the game.

Not done in part A, measured and not run: docs/reports/53a.md. In short: the seven keep their bodies in js/fleet.js, ten dealer visits were counted (not forty), and nobody has heard the five new voices.

## The big map, part A (task 45)
- js/places.js is the list of places: number, kind, roads, neighbours, how heavy, whether it is kept. `di` 0 to 5 are what
  they were. A far place (`kind: 'far'`) is built on the way there and taken down afterwards.
- The first one is the Chuo Expressway (`di` 6, road `chuodo`): out of the west tunnel backwards from Shinjuku or
  Yasukuni-dori in the kerb lane (lat above 3.75), 6 km to a shut end, and back into the same joint (inner lane to
  Shinjuku, kerb lane to Yasukuni-dori). Free roam only: in an event or a jump the branch is shut (`swap` in campaign.js).
- It is `lonely`: no police, battles, takedowns, story cars, jump-in or blackout. No events, markers, shops or finds.
- Driving uses the pass's hill physics (`far` as `hill` in `Campaign.drive`); traffic is js/fartraffic.js.
- Nothing was added to `world` in js/rewind.js: far traffic uses the fields the ring's traffic has (the lane comes from
  `t.lane`), and the rewind draws it through `camp.poseCar`. Not measured with `tools/page/rewind.js PART=exact`.
- Measured (headless, software rendering, other work on the machine at the same time):
  - draw calls out there 76 to 221 (the level run near the city with the road mirror is the dearest), 79k to 245k triangles;
  - one build: 525 pieces over 92 to 120 frames, 270 to 660 ms in all; the longest frame of each of ten builds was
    26, 142, 11, 23, 164, 15, 16, 11, 270 and 20 ms. The three long ones fell on a different piece each time, pieces that
    take a few milliseconds in the other builds, so they are stalls of the machine or the garbage collector and not one
    heavy piece. **The 50 ms limit is therefore not shown to hold in every build**: measure on a quiet machine and a phone;
  - ten times in and out: 296 geometries, 29 textures, 37 programs after each of the last five (425, 31 and 37 inside).
    The first four visits still add what the game makes once and keeps;
  - through the tunnel: lat, heading and speed move 0.013 at most in the step of the change (0.013 in the old tunnel from
    Shinjuku to the Bay), the camera against the car 0.46 to 1.13 m (0.61 to 1.13 in the old tunnel: the game's own snap);
  - one drive out and back in traffic, 30,745 steps: 0 bad values, 0 times outside the road, 0 overlaps in traffic.
- Nobody has driven it by hand, on a phone, or judged feel, sound or frame rate.

## Joined, 29 December 2026
On one branch (`claude/festive-rubin-7bjxoy`): the slip road fix, task 54 part A, task 45 part A, task 53 part A, and tasks 46 to 52 from `claude/ecstatic-knuth-18wlex` (second-hand lot, driving school, zones, stamp book, lucky cats, night cups, test drives, dyno, selling). Live on the website since 29 December 2026 (pushed to `main` at the owner's word).

Run on the joined build, all passing: check.sh quick (physics of the seven identical to the live build), casual 0.0 in all 18 frames, keys and saves; in Node lot, car (10 cars, 193 checks), sell 300, dyno, zones, school, cups, stamps, cats, chase, places, net, taxi, legend; in the game page/testdrive.js PART=all, car.mjs browser for the Shirakaba, page/far.js PART=drive (longest frame while building 43 ms), page/chase.js PART=flow, page/school.js PART=rules, page/lot.js PART=screens.

Two tests were changed for the join, not the game. page/chase.js stood on the brake pedal to be caught, which at rest is reverse into the car behind: it stands on the handbrake now. page/testdrive.js compared the model object before and after a drive, and clicked a dealer row without opening its group: it compares which car, and opens the group.

Rewind is off on the Chuo Expressway ("Not on this road yet"): its traffic is not on the tape.

Joined later the same day on the branch `claude/festive-rubin-7bjxoy`, in `main` and on the website since the evening of 29 December 2026: task 53 part B (three cars and a rival). Run with them in, all passing: check.sh quick, casual 0.0 in 18 frames, car.mjs for all thirteen (227 checks), lot, history, messages, meetsave, stamps, cups, chase, car.mjs browser for the Kamome and the Fubuki. touch.mjs passed at both phone sizes on the build that went live.

Then task 54 part B (bounty, wanted levels, the board, police boxes). Run with it in, all passing: check.sh quick, casual 0.0 in 18 frames, keys and saves, touch at 390x844, wanted (123,299 checks) and its saves read back whole, car.mjs for all thirteen, lot, chase, livery, messages, meetsave, stamps, nightly, history, cups, sell 200, slips 300; in the game page/wanted.js PART=flow (50 of 50) and page/chase.js PART=flow. For the join the new rival Isao got his two lines for the board, and tools/wanted.mjs counts the cast from the people of js/messages.js instead of a fixed 15.

Then task 45 part C (the Wangan line). Run with it in, all passing: check.sh quick, casual 0.0 in 18 frames, places, net, ramps, car.mjs for all thirteen, lot, chase, wanted, zones, cats, taxi, finds, stash, legend, seasons, stamps, nightly, cups, ghost; in the game page/wangan.js PART=way (out 8 of 8, back 12 of 12) and PART=events, page/far.js PART=drive (one frame of building took 163 ms with a load average of 8 and three browsers running; 43 ms when the machine was quieter), page/wanted.js PART=flow, page/zones.js PART=rules, and a still of a bridge without its wall. tools/leadline.mjs fails at the default seed with it in (two lines closer than half a car to an edge, 1.27 m at most); the build before it fails the same check at seeds 2 and 3 (5.27 m), so the weakness is older than the road and is not put right.

Then task 53 part C (the Inazuma, the Miyabi, the Yadokari and the rival Chiaki). Run with them in, all passing: check.sh quick (14,185 slide checks, all sixteen cars), casual 0.0 in 18 frames, car.mjs for all sixteen (281 checks) and in the game for the Yadokari and the Miyabi, dealer.mjs at 390x844, lot, wanted and its saves, messages, history, meetsave, stamps, nightly, cups, chase, places, net, zones, cats, seasons, legend, slips 300, sell 200, page/wanted.js PART=flow. For the join Chiaki got her two lines for the board.

Joined to `main` with the sound fix (ee9dd44) the same evening. Run on that build, all passing: check.sh quick, casual 0.0 in 18 frames against the build before, keys and saves, touch at both phone sizes, soundload; in Node wanted, places, net, ramps, chase, zones, cats, sell, cups, stamps, school (rules), taxi, radio, band, keymap, lot, messages; in the game page/wanted.js PART=flow and page/wangan.js PART=way. The merge abf48cf on that branch had dropped the four sections above and these paragraphs from this file; they are back.

Not run on the first joined build: soaks, touch, the police, patrol and slip road tests in the game, the cups' and school's drives, events.js, rewind exact.

The rest of that day, written while it was on the branch only (all of it is on `main` since that evening):

Joined later the same day, on the branch only and not on `main`: task 53 part B (three cars and a rival). Run with them in, all passing: check.sh quick, casual 0.0 in 18 frames, car.mjs for all thirteen (227 checks), lot, history, messages, meetsave, stamps, cups, chase, car.mjs browser for the Kamome and the Fubuki. touch.mjs passed at both phone sizes on the build that went live.

Then task 54 part B (bounty, wanted levels, the board, police boxes), also on the branch only. Run with it in, all passing: check.sh quick, casual 0.0 in 18 frames, keys and saves, touch at 390x844, wanted (123,299 checks) and its saves read back whole, car.mjs for all thirteen, lot, chase, livery, messages, meetsave, stamps, nightly, history, cups, sell 200, slips 300; in the game page/wanted.js PART=flow (50 of 50) and page/chase.js PART=flow. For the join the new rival Isao got his two lines for the board, and tools/wanted.mjs counts the cast from the people of js/messages.js instead of a fixed 15.

Then task 45 part C (the Wangan line), on the branch only. Run with it in, all passing: check.sh quick, casual 0.0 in 18 frames, places, net, ramps, car.mjs for all thirteen, lot, chase, wanted, zones, cats, taxi, finds, stash, legend, seasons, stamps, nightly, cups, ghost; in the game page/wangan.js PART=way (out 8 of 8, back 12 of 12) and PART=events, page/far.js PART=drive (one frame of building took 163 ms with a load average of 8 and three browsers running; 43 ms when the machine was quieter), page/wanted.js PART=flow, page/zones.js PART=rules, and a still of a bridge without its wall. tools/leadline.mjs fails at the default seed with it in (two lines closer than half a car to an edge, 1.27 m at most); the build before it fails the same check at seeds 2 and 3 (5.27 m), so the weakness is older than the road and is not put right.

Then task 53 part C (the Inazuma, the Miyabi, the Yadokari and the rival Chiaki), on the branch only. Run with them in, all passing: check.sh quick (14,185 slide checks, all sixteen cars), casual 0.0 in 18 frames, car.mjs for all sixteen (281 checks) and in the game for the Yadokari and the Miyabi, dealer.mjs at 390x844, lot, wanted and its saves, messages, history, meetsave, stamps, nightly, cups, chase, places, net, zones, cats, seasons, legend, slips 300, sell 200, page/wanted.js PART=flow. For the join Chiaki got her two lines for the board.

Not run on the joined build: soaks, touch, the police, patrol and slip road tests in the game, the cups' and school's drives, events.js, rewind exact.

## A chase you can hear and see (task 54 part A)
- **One place that knows what happened.** `camp.police.wire` (js/chase.js, pure): a chase tells its story as plain events (`KINDS`: start, wave, seen, lost, found, heat, join, knock, crash, out, block, through, spikes, flat, missed, heli, tool, boxed, caught, away, warn, calm, duty, runner, end, tick). Written to from police.js, pursuit.js, tools.js and patrol.js. Between chases only `warn`, `calm` and `end` get through. `order(log)` is the grammar a test can hold a story against. Listeners draw no chance and change nothing of the drive.
- **The police radio** (js/police-radio.js, js/police-lines.js, js/chase-ui.js): one green line at a time, three seconds, a breath between, never two. A road block, being caught and getting away cut in; small talk older than 2.5 s is dropped. 174 lines in their own file, chosen by counting, never by chance. Words come from what is true: colour and model of the car you sit in (lot cars, found cars and the three legends too), road and compass direction, speed, heat, which unit, the distance to a road block (to 50 m). The `radio` effect clicks with each, at 0.22. On a night patrol HQ talks to you instead. Settings: "Police radio: on/off" (kept on the device, `mayonaka.policeradio`).
- **A unit that has had enough.** A police car put out now slews across the lane, half its lamp bar goes dark and the other half keeps turning, sparks at the blow, smoke as before, and it stands there until the chase ends. In free roam too: a shove that is meant (the rule js/takedown.js has: wheel held into it) that ends in a wall or traffic within two seconds puts a unit out for the rest of that chase (now the second one does: see Real health). Heat rises by the 14 points a wreck always gave. Cars that come later are no slower.
- **The slow shot for the police.** The takedown's 1.2 s at a third speed, only in a calm moment, never within 15 s of the last: for a unit put out, for a road block passed clean through its gap, and, from in front looking back, for the moment a free-roam chase is lost. Off with reduced motion and with the slow shot switched off.
- **A look behind.** No mirror strip: measured, it costs too much (below). The key there was (`rear`) stays, and on a phone a finger held on the Heat box looks behind ("Hold: look behind" stands in the box).
- **The report.** After a free-roam chase you got away from, a card at the left for nine seconds: time, top speed, units put out, road blocks passed, spikes missed, cost to the city 被害額, heat reached. Caught: the same rows on the "Pulled over" screen. The best of each is `state.chase` (only once there is one) and stands in Records. No pay beyond what `HEAT` paid. A "Shake them" keeps its own result screen and counts for nothing here.
- **Sound.** The Interceptor has its own siren (a quick yelp, higher, a narrower horn): you hear the nearest car's, and your own on a patrol in the Interceptor. `P.blast(pan, vol)` is a heavy unit's long horn, for part D: nothing calls it yet.
- Measured and not run: docs/reports/54a.md. Shares of escapes were compared at two heats only (the same as before in both), the nine police events were not driven again, and nobody has heard the sirens or felt the slow shots.
## Tasks 46 to 52 joined (29 December 2026)
In `main` and in the first artifact above since 29 December 2026: three new cars, the driving school, zones, the stamp book, lucky cats, night cups, test drives with the dyno and selling. Each has its section below.

Put right while joining:
- The school, a lucky cat and a zone's far gate had all taken the same gap on the Roppongi street (s 1165 to 1170). The school now stands at s 1585.
- The school and the dealer's test drive both lend a car: wherever campaign.js or main.js asks one, it asks both, and jump into traffic.
- A car entered in a cup under way cannot be sold (js/sell.js); selling it would have dropped the cup on the next load.
- No stamp is inked while you sit in a borrowed car (the jump cycle test found the save changed).

| Check on the joined build | Result |
|---|---|
| `tools/physics.mjs` against the live build | The seven identical |
| `tools/check.sh casual` against the live build | 0.0 |
| `tools/page/events.js`, all three parts, against the live build | Every line the same; two lines more, the estate's and the wedge's time trials |
| `tools/check.sh quick` and `keys`, `tools/touch.mjs` at 390 844 and 844 390 | Pass |
| Node: `lot`, `school`, `zones`, `stamps`, `cats`, `cups`, `dyno`, `sell`, `taxi`, `legend`, `finds`, `stash`, `nightly`, `parts` | Pass |
| In the game: `school.js PART=rules`, `cups.js PART=flow`, `zones.js PART=rules`, `cats.js PART=flow`, `stamps.js`, `testdrive.js PART=all` (with the three lot cars), `lot.js PART=screens`, `rewind.js PART=exact TIMES=20` | Pass |
| `tools/page/jumpin.js PART=cycle`, 200 jumps a run | First run: one save differed in its stamps (put right, above) and once on Showa-dori your own car stood 118 m from where it was left, moving, with kilometres counted. Four more runs (seeds 7, 8, 9, 10) passed, as did four of the live build |

Open: the car that rolled on Showa-dori. Seen once in 1000 jumps, not seen in 800 of the live build, never explained. If it shows again: wrap `camp.put` and the jump's `abort` in the test and print who called.

Failing in the live build as well, not looked into: `tools/notes.mjs` ("money, fans and medals as without them"), `tools/ghost.mjs` ("a gold ghost takes too long to work out", on a busy machine), `tools/gps.mjs quick` (minimap draw time in the software renderer), and by the school agent's report `tools/chapter5.mjs` and `tools/page/shops.js`.

Not run on the joined build: the long drives of each task (`school.js PART=drive`, `cups.js PART=rate`, `zones.js PART=drive`, `cats.js PART=reach`), `tools/buys.mjs`, the stills at three sizes. Each passed on its own branch.

## The second-hand lot, three new cars (task 46)
**The second-hand lot (中古車).** Harbour Motors has a second heading under the seven: Hoshi Hakobi 360 (星ハコビ360, kei truck, D, rear drive, ¥280,000, from chapter 1), Hayama Shirakaba Turbo (葉山シラカバ ターボ, estate, C near the top, all-wheel drive, from chapter 2) and Aoyama Shinkiro (青山シンキロウ, mid-engined wedge, A, rear drive, from chapter 4). They have what the seven have: nine parts with looks, engine swap, setups, gauges, paint and stickers, wear and book, pink slips, own cabins and mirrors, goals in the car book. Each has one event at the end of EVENTS, only for that car: a street race where everybody drives the truck, a loop time trial in traffic for the estate, a loop time trial on a closed road for the wedge. The events count for nothing else (`late`, `beside`). `CAR_IDS` is still the seven; the three are `LOT_IDS`. Casual mode knows nothing of them.

Figures: Hakobi 0 to 100 in 9.8 s, top 149; Shirakaba 5.5 s, 240; Shinkiro 3.7 s, 294. Stock lap against the best of the class: Shirakaba 117.9 s (117.2), Shinkiro 101.9 s (101.9). Rating stock and with everything: 226 to X 920, 517 to X 927, 747 to X 982.

Checked:
- physics.mjs against the live build: the seven identical. Casual mode: 0.0 on all 18 frames. The seven in the campaign (stock, all parts, from the seat): 0.0 on 21 stills.
- crash.mjs, slides.mjs (8867 checks), page/hull.js, page/fitted.js (all ten), page/interiors.js, page/mirrors.js, page/paintwear.js, page/livery.js and page/history.js PART=cars, line, net, slips, jumpin, taxi, dawn, history, nightly, openrace, seasons, legend, xclass, touch at both phone sizes, check.sh quick and keys: all pass.
- 200 jumps into traffic with the truck as the player's car: put back exactly.
- Automatic driver: truck race won by about 120 m at pace 0.95 and 70 m at 0.85 (Ginza sprint: 280 m at 0.95). Shinkiro trial 111.9 s, gold 110.6. Shirakaba trial 161.8 s, bronze, gold 143.9: that driver is poor in traffic. Pink slips for an average driver: Hakobi 4 of 10, Shirakaba 4 of 8, Shinkiro 7 of 10.

Not checked by a person:
- Real frame rate, sound (each uses engine sounds the game had) and how the three feel in the hand.
- Gold in the estate's time trial by a person: the automatic driver only got bronze.
- A whole film replay, the car meets and the title picture with these three: they share the code of the seven and were not watched.
- The truck's "Top speed" bar in the garage follows its gearing (182), not the 149 it reaches.

## The stamp book (task 49)
スタンプ帳, under the pause menu beside Records. Sixty ink stamps on ten pages of six (First nights, Racing, Sliding, The city, The pass, After dark, People, Cars, Collector, Secrets), round or square, red, indigo or green, drawn in code on one canvas when the book is first opened. Every stamp is a rule over the save as it is (js/stamps.js), so an older save finds what it has done. Secrets show "???" until earned.
- Save: `state.stamps = {got, paid, book}`, only once there is something. `got` is what has been shown: a shown stamp stays inked even if the thing is gone (a car lost on pink slips, a broken run of nights).
- Pay, once each, money only: pages ¥150,000 rising to ¥800,000 (¥3,850,000 in all), and ¥3,000,000 more for the whole book. Paid when the book is opened or, in free roam, within a second of the page being full.
- On the road: "Stamp: First gold" for three seconds, free roam only, not while a message, the skill count or a card is up. On a phone it is bright text under the speed; on a desk it stands at the right over the speed (there is no room under it there). More than five new at once (an old save) are one line, "Stamps: 23 new".
- Keys: arrows go stamp to stamp and past the edge to the next page; Page Up, Page Down, Home, End; the two arrow buttons, the dots, a swipe.

| Check | Result |
|---|---|
| `tools/stamps.mjs` | Every one of the 60 earned from a save of its own after cleaning, none from an empty save; 300 random saves; an old save paid once over five reloads; the whole book once; broken fields. All right |
| `node --import ./tools/reads.mjs tools/stamps.mjs` | 38 saves looked at, 0 not read back whole |
| `tools/page/stamps.js` at 1280x720, 390x844, 844x390 | All right: line said once and for 3 s, not beside another card or in an event, book by keyboard |
| `check.sh quick`, `keys`, `casual` against the live build; `physics.mjs` | Pass; casual 0.0 on 18 frames; physics identical |
| `touch.mjs` at 390x844 and 844x390 | All right |

`tools/notes.mjs` has one WRONG ("money, fans and medals as without them") on the live build as well as here: it was there before this task and was not looked into.

Not checked by a person:
- A real phone: swipe (tried with made-up pointer events only), how the small two-character seals read, the line's place beside real thumbs.
- A real gamepad (the d-pad goes through the same `move` as the arrow keys, not run here).
- The line over a fitted gauge cluster on a desk was placed by the CSS numbers, not seen with the cluster drawn.
- Whether the pay (¥6,850,000 for everything) sits well with the economy, and whether any stamp feels too hard.
- Sound (the payment uses the existing bank and buy sounds).

## Lucky cats (task 50: js/cats.js, js/cats-world.js)
Thirty beckoning cats (招き猫) stand about the city: six on each ring district, eight downtown, four on the pass. In free roam
(`camp.idle`), come within 2.5 m of one at under 40 km/h: it hops, two soft bells ring, and one line says
"Lucky cat 7 of 30  +¥..." (where all the campaign's short lines show: top middle on a desktop, at the right on a phone). Its
light goes out; the cat stays where it is. Pay: ¥4,000 for the first and ¥600 more for each next one, with ¥60,000, ¥150,000
and ¥400,000 more at 10, 20 and 30 (¥991,000 in all). Within 80 m of one not yet found the minimap shows a small paw at its
rim; the full map marks the found ones with paws. At thirty a gold cat stands on a shelf over the shutter of Night Owl Tuning.
Nothing else depends on cats. A rewind does not take a cat or its money back, as with speed traps. Save: `state.cats`, a list
of ids, only once there is one; unknown ids are dropped. Not in casual mode.

Street cats stand on pedestals on the pavement so that they look over the guard rails; on the expressway and bridge they sit
on the parapet; on the pass they are on the rail side (the other side is rock). Roppongi's walkers pass behind them. One mesh
for the cats nearby and one for their light: two more draw calls a frame, in every district (not drawn into the wet road or
the cars' reflections).

Checked: `node tools/cats.mjs` passes (30 places, nothing of the game within 36 m along the road; 500 random orders of pay
and saves; old and broken saves). In the game `page/cats.js`: `clear` (no world geometry inside any cat or its setting, each
seen from the kerb lane 12 m back), `reach` 30 of 30 picked up by an automatic driver from 100 m, `flow` (paw, not at speed,
the line, the bell, the hop, hidden in events, rewind, gold cat, a fresh load keeps them), stills of all thirty.
Casual mode 0.0 against the live build and physics identical.
Also run and passing: `check.sh quick` and `keys` (with the save tests; `keys` timed out once while the machine was heavily
loaded and passed on the second go), `page/events.js` all three parts the same as the live build, `touch.mjs` at 390 844 and
844 390, `taxi.mjs`, `finds.mjs`, `stash.mjs`, `legend.mjs`, `nightly.mjs`.

Not checked by a person:
- Feel of looking for them, the bell's loudness, and frame rate on a real phone.
- From 60 m the warm light reads on the pass and in quieter streets; among Roppongi's neon it is easy to miss, and the paw
  is what leads there.
- A player's car wider or longer than the Tsubame was not driven to the cats (the Node test uses the narrowest car's width).
- The automatic driver touches a wall lightly on the way to two cats (office, shrine).

## Test drive, dyno, selling (task 52)
- Test drive: at Harbour Motors, "Test drive" beside "Buy" for any car you do not own. Ninety seconds in it, stock, with traffic, outside the shop. The clock is under the speed (over it on a desk); Enter, the button or the pause menu brings it back early. Nothing counts and a crash costs nothing. Back at the dealer, on that car, the salesman says one line about how you drove.
- Dyno 馬力測定: under the car you are in, in the garage. Power and torque over revs, peak figures, 0-100, 0-400 m, 100-200 and top speed from the game's own physics, on a print-out. The second colour is the last run of this visit, or the car as built. The engine is heard while the rollers turn.
- Selling: "Sell" in the garage for any car but the one you are in, your last one, a legend, one staked and a slip prize. Price 60% of what it is worth, to the nearest ¥1,000. Parts, paint and setup go; its page and story stay, marked sold. A sold model bought again is a new car. A sold barn find does not come back.
- Save: `state.sold = {id: {tale?}}`, only once something is sold.
- A found car is worth all its restoring steps plus parts bought beyond those it came with, so restoring one and selling it loses money. A car still being restored cannot be sold.

| Check | Result |
|---|---|
| `tools/dyno.mjs` | Seven cars and three tuned, within 0.80% of a straight-line drive at 60, 120 and 144 frames |
| `tools/page/dyno.js` at 1280x720, 390x844, 844x390 | All seven against the campaign's own drive: 0.00% apart at 60 frames; before and after, selling, the car book |
| `tools/sell.mjs 3000` | 3,000 sequences of 80 moves: money always added up, no broken reference; old and broken saves |
| `tools/page/testdrive.js` | Six cars timed out, key, button, pause menu, crash, ended from outside: save, money, car and counts as before |
| `buys.mjs`, `parts.mjs`, `slips.mjs 2000`, `history.mjs`, `jumpin.mjs`, `jumpin.js` cycle and rules | Pass |
| `check.sh quick`, `keys`, `casual` against the live build; `physics.mjs`; `touch.mjs` both phone sizes | Pass; casual 0.0; physics identical |

One limit: at 30 frames a second the car itself is up to 1.6% off the dyno's times, because gear shifts are counted in whole frames. That is the game's physics as it was; the dyno uses steps of 1/60.

Not checked by a person:
- A real phone or gamepad; how the engine on the dyno sounds; how the test drive feels.
- The automatic driver in the page test hits walls and traffic a lot, so only the wall line was seen in a real run; the other salesman lines were not each seen in the game.
- Tonight's list may still ask for a model that has just been sold, until the next night.
- Whether 60% is a good price for the economy.

## Speed zones and drift zones (task 48)
Sixteen stretches of free roam judge how you drove them, three stars each. No menu and no start: drive between
the first pair of light posts and you are in one, go out through the far pair and the result and stars stand for three seconds.
Speed zones (blue) judge the average speed, drift zones (pink) the slide points, counted as drift events count them.

- Where: one of each kind on the three ring districts, three speed and three drift downtown, one speed and two drift on the
  pass, one drift in Hoshimi Parking. Data: `ZONES` in js/zones.js.
- A try ends without a word on: the wrong way (it never starts), turning back, reversing, leaving the road, a police warning or
  chase, a menu, an event or battle, a jump into traffic, recover, a rewind.
- Each star pays once (¥60,000, ¥120,000, ¥300,000). 16, 32 and 48 stars pay ¥400,000, ¥1,000,000 and ¥2,500,000 once.
- A best is never lowered. A go on which Slide boost pushed is not kept, as in events.
- Records lists all sixteen once the first has been driven, with stars and best. The full map shows them from then on, with
  "Drive there" putting the car before the first gate.
- Save: `zones` (best per id), only once there is one. Unknown ids and senseless numbers are dropped on loading.

### Zone stars: what was measured

`tools/page.mjs OUT page/zones.js PART=drive TRAFFIC=0`, clear road, stock kagero (C), suisei (B), gekko (S). Best of the
driver's ways; km/h or points.

| Zone | Stars | C | B | S |
|---|---|---|---|---|
| zs-roppongi | 155/175/200 | 168 | 183 | 209 |
| zs-shinjuku | 150/165/185 | 158 | 170 | 189 |
| zs-bay | 165/190/215 | 177 | 195 | 224 |
| zs-moat | 165/185/210 | 173 | 190 | 218 |
| zs-chuo | 135/150/175 | 143 | 156 | 179 |
| zs-harumi | 160/180/205 | 170 | 186 | 215 |
| zs-pass | 115/130/140 | 127 | 135 | 147 |
| zd-roppongi | 1000/1550/2100 | 2219 | 2193 | 2120 |
| zd-shinjuku | 900/1400/1850 | 1955 | 1989 | 1884 |
| zd-bay | 1000/1500/2000 | 2128 | 1848 | 1931 |
| zd-corner | 700/1050/1450 | 1535 | 1369 | 1144 |
| zd-kuramae | 1050/1650/2200 | 2333 | 2124 | 1706 |
| zd-showa | 850/1300/1750 | 1833 | 1772 | 1925 |
| zd-moon | 1000/1550/2050 | 2187 | 1612 | 1732 |
| zd-shrine | 950/1450/1950 | 2079 | 2221 | 1271 |
| zd-hoshimi | 1200/1900/2550 | 2684 | 2758 | 2774 |

**The brief could not be followed as written for drift zones.** It asks for one star at class C, two at B, three at S. Drift
points do not rise with class (class C is the car that slides best), so drift stars are shares of the class C car's best
(about 0.45, 0.7 and 0.93). The check is that the C car gets at least two and three can be had.

Speed stars are a little under what each class reached on a clear road. With traffic the same driver does worse: in
Shinjuku's speed zone C and B got no star (113, 124) and S one (156). That run was made before the Roppongi start gate moved
30 m and two drift limits were lowered.

### Zone tests

- `node tools/zones.mjs`: 16 zones, nearest marker to a gate 30 m, 1153 checks, 0 failed.
- `page/zones.js PART=drive TRAFFIC=0`: 0 failed. `PART=rules`: 0 failed (32 wrong-way runs, the ways that end a try, pay once,
  save, gates 2 meshes and 5 draw calls). `PART=shots`: 0 failed.
- `page/rewind.js PART=exact`: all passed. `check.sh casual`: 0.0. `check.sh quick` and `keys`: passed. `physics.mjs`: identical.
- `touch.mjs` 390 844 and 844 390: passed on a last run each. Under load its "gas held" line failed some runs (9 to 13 km/h
  against more than 12); the live build passed the runs made beside them.
- `gps.mjs quick`: one failure, the minimap's drawing time on a software renderer; the live build fails the same line with the
  same figures. The full `gps.mjs` with screenshots timed out under load and was not completed.
- taxi, legend, nightly, myths, seasons, finds: passed.

Not checked by a person:
- Frame rate, sound and how a zone feels by hand. A person with a keyboard, pad or phone may find the stars easy or hard.
- A gamepad on the map and Records screens.
- The garage's long-slide multiplier is not applied to Hoshimi's zone (plain drift points are).
- Police can notice the speeding a speed zone asks for, which ends the try. How often that happens was not measured.
- Downtown has one zone that turns a corner; the other five there are straights.
- Gates were looked at in stills only, on clear nights, not in rain, fog, snow or a blackout.

## Driving school (task 47)
- Yoake Driving School (夜明け教習所) stands on the street in Roppongi (s 1585) from chapter 1: a lit board, cones and its own marker. Stop there and press the action key.
- Three licences, B, A and S, with five tests each. A opens with a medal in every test of B, S with every test of A. The cars are the school's: Momo, Kagero and Gekko, stock, white over green with a lit 教習中 plate on the roof.
- Tests: Stop in the box, Slalom, Lane change, Wet brakes, Back into the bay; Two long bends, Square corners, There and back, Hold it round, Tunnel flat out; Two hairpins, One floor sideways, Figure of eight, All of it, One clean lap.
- A cone falls over and costs a second, a missed gate two, a wall ends the test. Boxes are judged by the outline of the car. Lights stand at the next gate or box.
- Going again takes one key (R), one tap (Again, where Jump is otherwise) or Again on the card, with no fade. Leaving puts you back at the school in your own car, with every number as it was.
- Each medal pays once. All gold in a licence gives a paint nobody else has: Young leaf, First light or Daybreak. The licences are shown at the school and in Records.
- No rewind, ghosts, film, police, taxi, tonight's list, car book, wear or GPS line during a test. `state.school` exists only once there is a medal.

Numbers:
- `tools/school.mjs`: 304 rule checks, 0 failed. Every gold is reached by the driver with on/off keys (five bold drivers per test, 3 to 5 of them get gold). Careful drivers get silver or gold in most (one of three hit a wall in All of it); in One clean lap and Lane change two of three get bronze. Without sliding there is no medal in Hold it round and One floor, sideways.
- `page/school.js PART=drive`: all 15 tests end in gold in the game too, most within a few hundredths of the first driver in Node, Slalom and All of it 0.7 s quicker, One clean lap 1 s slower. One clean lap is the closest: 119.57 with a cone, against 120 for gold.
- `PART=rules`: all pass. Your own car, save, counts, camera and weather are the same after leaving at once, a wall, out of time, the pause, another district, downtown, the pass, the garage and rain. Going again takes under a millisecond of script.
- At most 19 more draw calls during a test (18, 18, 19, 16 in four of them).
- Real loop, real fades, keys at 480x270 and touch at 390x844: drive up, open, start, go again, pause, hit a wall, card, back to the school.
- Physics identical to mayo-live. Casual mode 0.0. `check.sh quick`, `check.sh keys`, `touch.mjs` at both sizes, `glyphs.py` pass. Also gone through: taxi, stash, finds, legend, jumpin, history, keymap, nightly, messages, seasons, rewind, livery, meetsave, dawn, shadow, sync, slips, slideboost, parts and net.

Not as the brief had it, and limits:
- One clean lap takes about two minutes, longer than the 15 to 45 seconds of the others. It is the last test of the last licence.
- Changing to another test has the usual short fade, because it may be in another district. Going again never has.
- In winter snow still lies on the road to look at during a test, but the grip is always the test's own.
- The money and fans, and the book entry, of the drive before a test are written when it begins, as at the end of any other drive.
- Gold in Stop in the box, Wet brakes, Back into the bay and There and back was also reached by the careful drivers, so these are the easy golds.

Not checked by a person:
- How the tests feel to a person, whether the medal times are fun for one, and a real phone, gamepad or graphics card. The times come from an automatic driver.
- How the sounds of cones and gates fit.
- The Japanese (names of the tests and licences) by a native reader.
- Every test on a phone by eye: the slalom, the lists and the cards were looked at there.

## Night cups (task 51)
- Cups 杯 in the campaign menu, from chapter 1: five championships against the same five rivals each. Sodium (class C or lower, three rounds on the ring), Neon (B, four rounds, two downtown), Touge (A, up the pass, down it in the rain, down Hoshimi Parking), Wangan (A, four rounds, one of them two laps), Moonrise (S, five rounds over everything, after the finale). Each opens with its chapter.
- Points 10, 7, 5, 3, 2, 1. A table after every round with a line from the rival just in front of or behind you. A round you leave gives nothing and the cup goes on. One car for the whole cup; parts and setup may change.
- Every rival has a form that is written on the cup's card and holds through the cup: quick in the rain, starts fast then fades, at home downtown. How good a night they have is drawn when you enter.
- Rounds on the pass and in the garage are driven alone against the five's times, which follow from your car and parts, never from how you drive.
- The cup under way is in the save. Free roam between rounds. The first three are paid, once; the winner's cup stands on the shelf at Night Owl Tuning and in Records. Driven again it pays less.
- Rounds count for nothing else: no best time, medal, ghost, car book line, night bonus or tonight's list.

Numbers:
Whole cups by the automatic drivers, in a car of the cup's class without parts, different luck each time (`PART=rate`). 0.9 is an average driver.

| Cup, car, tries | driver 0.9 | driver 1.0 | driver 0.8 |
|---|---|---|---|
| Sodium, Tsubame, 10 | won 5, podium 10 | won 8, podium 10 | won 0, podium 4 |
| Neon, Suisei, 4 | won 3, podium 4 | won 4, podium 4 | won 0, podium 1 |
| Touge, Raiden, 6 | won 4, podium 6 | won 5, podium 6 | won 0, podium 6 (never above 2nd) |
| Wangan, Raiden, 6 | won 2, podium 6 | won 2, podium 6 | won 2, podium 6 |
| Moonrise, Gekko, 6 | won 1, podium 6 | won 3, podium 6 | won 0, podium 5 |

- Wangan hardly tells the drivers apart: on the closed ring a class A car is flat out for most of the way, whoever drives.
- Neon was measured before the "wakes up late" form was made a little weaker (Nao, its last driver).

Tests, on this branch against the live build:
- `tools/cups.mjs`: 21,854 checks, 0 wrong. With `tools/reads.mjs` in front, every save it makes is read back whole.
- `page/cups.js PART=flow`: a whole Neon and Touge cup with buttons and real reloads: all right. `PART=rewind`: ring, street, pass and garage, three rewinds each, a fourth refused, the same drive again to the millimetre.
- `page/events.js`: every line the same as the live build's. `physics.mjs` identical. Casual mode 0.0 in all 18 pictures.
- `check.sh quick`, `check.sh keys`, `touch.mjs` at 390 844 and 844 390: pass. Also `sync`, `slips`, `nightly`, `messages`, `history`, `shadow`, `dawn`, `ghost`, `net` in Node.
- `tools/notes.mjs` says 1 WRONG ("money, fans and medals as without them"), here and on the live build alike.

Not as the brief had it, and limits:
- The pass and the garage are rounds against the clock.
- The ring rounds are closed to traffic. With traffic the automatic drivers' places were decided by crashes, not by pace.
- Rivals are never slower than 0.9 of their pace and never faster than 1.03 of it because of you.
- In `PART=flow` most rounds are ended by the test; the driven ones are in `PART=rate`.

Not checked by a person:
- How close the rounds feel with a person at the wheel, and with bought parts. The rates are the automatic drivers', in stock cars.
- A real phone, graphics card or gamepad.
- The Japanese names of the cups and rounds by a native reader.
- The rate for a cup driven in a car below its class: it should be hard.

## Rewind
Hold Backspace (X held on a gamepad, or the button by the minimap for three seconds after a crash) and the last eight seconds
run backwards at 1.5 times; let go to drive on. Free in free roam, three times in races, time trials, drift events and tofu
runs (tandems and street races among them). Off in duels, pink slips, rematches, highway battles, police chases, Shake them,
hot pursuit, drag races, the bridge jump and the bar's jobs. A rewound run wins medals and money as usual, but sets no best
time or score (an event first won that way says "no time yet" until a clean run), keeps no ghost and judges no dawn target. Rivals, traffic, tofu, score, clock and skill chain go back too,
and money a chain or a crowd had already paid comes back out. So do the counts: tonight's list, near misses, kilometres
(stats and car book) and the crowd's praise. How to play has two lines on it.

The same input after a rewind gives the same drive (0.000000 mm, 100 times each through a tunnel, a turn at a crossing,
weaving in traffic and a loop race; 20 times each for a time trial, street race, tofu, tandem and the pass).

What goes back is one list, `world` in js/rewind.js. Chance: the numbers traffic and rivals draw are noted and drawn again.
Sparks, sound and weather looks draw their own and are not kept.

Slip roads take cars out of `E.traffic` and put them back at its end: the tape keeps which cars they have and the order of the rest (`traffics`). On a slip road itself Rewind is off ("Not on a slip road"), and rolling through the mouth of the parking garage clears the tape.

Limits:
- The tape is cleared by travel, the garage, a new event, a change of night, a rival arriving or leaving in free roam, and a
  police chase. Nothing before that can be gone back to. In a busy stretch of free roam this may make the eight seconds shorter.
- Downtown, which cars are spawned depends on where the camera is. The camera is not put back, so far-off traffic may differ
  after a rewind in the real game. The tests run without a moving camera.
- The mechanic's notes, Gen's watching and the pacing of barn find rumours do not go back.
- A task on tonight's list that is met in seconds then rewound stays met and paid, once. Speed trap money likewise (a record).
- A gold medal won with a rewind counts for the finale and tonight's list like any other.

Garbage: the ring is made once and nothing accumulates, but writing a frame leaves about 6 KB of short-lived numbers (10
frames a second) and showing one 0.5 KB. A sampling profile puts over 90% in the generic field read `o[k]` in `fields`, where
the engine boxes each decimal; not in `Reel.value`, closures or `indexOf`. Removing it needs a written-out copy function per
kind of object, losing the one list, so it was left. tools/rewind.mjs fails above 9000 bytes kept or 1500 shown.

Not checked by a person:
- How it feels: speed of running back, the eight seconds, the 450 ms before X counts (a touch of X is still the clutch).
- A real phone (the touch button was driven by made-up pointer events) and a real gamepad.
- Real frame rate. See the garbage note below.
- Downtown in the real loop, for the camera point above.
- Police patrols that are about (not chasing) stay where they are while the rest goes back.

## Small radio for laptops
Asked for by the owner: change songs in the middle of a race. With a keyboard, in the campaign: comma and full stop (printed < and >) go back and skip, M plays or pauses, N and B change station, at any time on the road. A small radio slides in beside the minimap for 3.6 s and leaves by itself; I shows it for 6 s, I again opens the whole radio, which pauses the game. Its buttons work by mouse and never take the focus. The keys go by place on the keyboard, so they work with Shift (nitro) held.
While race music plays, a skip goes on from the player's own song, and that choice stays when the same event is started again. Phones and casual mode are as they were. `tools/page/miniradio.js` passes at 1280x720, 960x540 and 844x480. Not judged by a person: whether 3.6 s is the right time.

## My own music (31 December 2026, in `main`)
Asked for by the owner, who has no developer account for a music service: a switch in the radio, "My own music". The game then plays no music anywhere in the campaign (races, garage, bar, ending) while the player's songs come from another app; engine, tyres and effects stay. Kept in `mayonaka.radio` as `own`, off by default. Play, a skip, a station or a song in the radio brings the game's music back. Casual mode knows nothing of it.
- `P.hush(on)` in js/music.js. On a phone it also sets `navigator.audioSession.type = 'ambient'`, so that both may sound at once. **Not tried on a real iPhone**: headless Chromium has no such setting.
- Mended on the way, campaign only: a skip or another station while the radio was paused said it was playing but was silent (`P.start` must come before `P.tune`). Casual mode's previous and next still do that, because casual must not change.
- Checked: tools/radio.mjs; tools/page/ownmusic.js at 1280x720, 390x844 and 844x390 (loudness measured).

## Radio (task 41)
- Campaign only. A car stereo of the 1980s: Radio in the deck, a tap on the deck's display, or key I. The game stands still behind it, like behind a menu. `CASUAL_RADIO` in js/radio.js switches it on in casual mode too; casual keeps its deck, sound and three tunes.
- Five stations, three songs each: Blue Hour 76.5, Night Desk 78.2, Neon City 80.0, Komorebi Kissa 84.7, Wangan Express 86.9. Nine new tunes in js/tunes.js, in the campaign form (sections S).
- Tuning dial, station logos drawn in code, level meter from the analyser, play, previous and next song and station, volume (the deck's own), six preset keys (five stations and Favourites), song list with hearts.
- Songs follow by themselves after two or three times through. "Next song by itself" and "Race music in events" are switches. Station, song, favourites and switches are kept in localStorage `mayonaka.radio`, checked on load, never in the save.
- Race, garage and ending music work as before and give the player's station and song back. The new tunes are never picked for them.
- In the campaign the deck's arrows and the keys N and B now change station (they stepped through the six tunes before), and the song's name shows at the right edge instead of bottom centre.
- Checked: `node tools/radio.mjs` all pass (5000 broken settings, none got through). Loudness of the nine new tunes -1.4 to +1.0 dB from the mean of the six old ones, no sample at full scale. tools/page/radio.js flow passes at 1280x720, 390x844 and 844x390 (arrows reach every control, all at least 44 px). check.sh quick, keys and casual (0.0), touch.mjs in both sizes, physics identical.

Not checked by a person:
- How any of the new tunes sounds. Sound files of all nine are in tools/out (radio-*.wav, 16 bars each).
- A real iPhone: feel of the taps and the volume slider, safe areas, frame cost of the meter.
- Real touches inside the panel (the test clicks and measures the sizes). A gamepad cannot open or move around the panel.

## The band follows your driving (task 23)
- Campaign only, on by default. Switch "Music follows your driving" in the radio panel (beside the other two) and in Settings; kept in `mayonaka.radio`, not in the save. Casual is as before.
- Bass, keys and the song's tune play at every speed. Standing still: brushes, and the tune a little further back. Only a chase takes the tune away; the sax may rest it.
- Speed is the energy (smoothed over about 1.5 s): the full kit by 60 km/h (hard only from about 130), guitar by 85, pad, ride and small things by 130, everything up a little from 170 and with nitro. Downtown and the pass count at 0.7 of the loop's speeds, the garage at 0.45 (`PACE`). In events the drums stay in.
- Parts change on a bar line with a short fade and hold at least four bars. Nitro: the whole band. Hunted: the bass alone, drums after four bars, a guitar from heat 3 after twelve.
- A slide held 1.2 s: a sax solo from the next beat, made of the chord's notes, ending on a closing note at most a beat after the slide. The tune rests to the end of that bar.
- On time: a near miss, the start of a slide or a manual gear change within 90 ms of a beat (allowing `outputLatency`). Every third in a row pays fans: 20, 40, then 60. Off the beat starts the row again, nothing else. A rewind takes back the row and its fans.
- Lamps and signs show less of their beat when the band is thin, never more than before.
- Follows all 15 tunes (station, race, menu and the first three). The whole band, as written, while the radio panel is open, in the garage and in the ending.
- The pause menu has a Radio button; closing the radio returns to it.
- Checked: `node tools/band.mjs` (15 tunes over four made-up drives and one recorded: no part comes and goes within four bars, 800 solo notes all in their chords, outside a chase the tune sounds 100% of the time, and without the band all tunes play note for note as before). `tools/page/band.js PART=rules` at 1280x720, 390x844, 844x390. check.sh quick, keys and casual (0.0), touch.mjs in both sizes, physics identical, radio.mjs, radio.js flow, rewind.mjs and page/rewind.js exact, counts and rules.

Not checked by a person:
- How any of it sounds: the balance of the sax and the extra brushes, whether the fades are smooth, whether four bars feels slow.
- Whether 60, 85, 130 and 170 km/h are the right speeds for the kit, guitar, pad and lift (`POINTS`, `TOP`), and `PACE` for the slower roads.
- On time by hand: whether 90 ms is fair, and the delay on a real phone or Bluetooth. Safari has no `outputLatency`; `baseLatency` or nothing is used.
- The recorded drive is by the automatic driver, with its slides held on the road by the script and the chase kept going by it.
- A real iPhone.

## Class X (js/proto.js, js/career.js)

- **Scale.** `strength(id, parts, mods)` is the raw figure, `shown(raw)` what is on the badge, always three digits: below 800 as it was, raw 800 to 1000 is S 800 to 899, raw 1000 up is X 900 to 999, levelling off. Classes come from the shown number (`CLASS_FROM`). Compare builds with `strength` only when 899 against 900 matters.
- **Level 4 of every part** ("X" in the shop, `X_LEVEL`): money and one prototype token. Levels 0 to 3 of `specOf` are bit for bit what they were. Looks: the level 3 shape in violet (`prototype()` in js/parts3d.js, `proto()` in js/fitted.js).
- **Tokens** are never stored as a balance. Earned is worked out from the save: five bosses, six barn finds at stage 5, and `state.proto.runs` (police shaken off at heat 5 in free roam, once a night). Spent is `state.proto.spent`, on load at least the tokens sitting in cars. So old saves have theirs at once, and nothing can be earned twice.
- **Engine swaps** (`SWAPS`): one per car, after Moonrise, a token and money. Kept as `parts.swap = 1`; it changes the car's base row, so it counts whole. Taking it out is free.
- **X events** zero1 to zero6 have `least: 'X'`, open once Moonrise is won or an X car is owned (`career.xOpen`), and ignore the chapter. No other event changed: an X car is asked for what an S car was (`career.parClass`), slips and highway battles count X as S. Rivals of the crew Zero Hour (tomo, kiko, rei) carry their own `parts` and send no messages.
- **Gold in class X** is timed with a Gekko at level 2 (`refSpec('X')` in js/goldghost.js), because no stock car is X.
- **Badge** `.cm-cX` in campaign.css uses !important on purpose: the menu styles colour badges with stronger selectors.
- **Tests**: `node tools/xclass.mjs [OLD_DIR]` (scale, tokens, saves, prices, driving figures), `page/xclass.js` (shop screens, LOOK=neo and so on), `page/xevents.js` (events with the automatic driver, which hits walls in some bends with any car), `page/police.js WHAT=shake SHAKE=zero4`.

## The three cars nobody sells: YY and ZZ (js/myths.js, js/mythcars.js, js/myths-ui.js)

- **The cars.** Ginza Shuten (chapter 3, YY 18), Aoyama Hannya (chapter 4, YY 63), Musashi Kaguya (after Moonrise and with the other two, ZZ 21). Each has its own body, wheels, paint and number plate, and takes four extreme modifications that change how it looks and drives. All four on: YY 99, ZZ 43, ZZ 99.
- **The number.** Past X the badge has two digits (`digits(pi)`). Inside it goes on: 1000 to 1099 is YY, 1100 to 1199 is ZZ (`mythShown`). Ordinary cars still stop at X 999. Print a rating with `digits`, never `pi` itself.
- **The way there.** Trials (`MYTHS[].trials`) are read from the save's own records, so nothing is stored and an older save has its share. All done: the keeper asks once (`career.mythCall`, saved in `state.myths`) and the duel (`myth1` to `myth3`, flag `myth`) opens. Winning it is the only way to own the car. They cannot be bought, sold, staked or given ordinary parts. A save that has the duel but not the car gets it back; one that has the car but not the duel loses it.
- **Keepers** (domon, kiyo, teru) drive cars tuned to yours (`tuneKeeper`): 3% more power for its weight, 1.5% less grip. They send no messages and are met in no other story event.
- **Modifications** are `parts.m1` to `m4`, one token and money each, then on and off for nothing. Looks: `KIT` in js/mythcars.js.
- **The night parade**: parade1 to parade3, `least: 'YY'`, open with the first of the cars. Gold is timed with a stock Shuten or Kaguya.
- **Screens**: Legends in the menu from chapter 2 (a car nobody has told you about is a black shape with its lamps lit), Extreme mods in place of Tune. Their bars there use a longer scale (`bars(s, true)`).
- **Tests**: `node tools/myths.mjs`, `page/myths.js` (W=390 H=760 too), `page/hull.js`. Casual frames 0.0 against the build before. Not judged by a person: how the duels feel, how long the trials take, 450 km/h on a real phone. The automatic driver hits walls at that speed and loses the duels, as it loses the bosses.
- `tools/gps.mjs` did not finish in 105 s on the machine used, with the build before either.

## Hoshimi Parking stands in the street

- One place in one city. Its ramp leaves Showa-dori at s 390 towards the west (js/garageroad.js: `AT`, `DOOR`; `own`/`inCity` turn between the ramp's own frame, which js/districts/garage.js is laid out in, and the city). It still has its own number, di 5; `town(di)` in js/net.js says 3 for it: use that wherever "is he downtown?" is meant (police, helicopter, lights out, tools, lines).
- In and out: js/garagedoor.js. `near()` = the mouth's own walls count (`mouth()` in js/garageroad.js, one shape for both roads), `pass()` = the car's place is counted along the other road from now on (in at 4 m past the kerb line's start, out at 2 m). `E.roll` in js/main.js swaps road and lights without touching the picture. No marker, no fade, no button.
- The mouth is open in free roam only (chases too). In events a shutter and a barrier close it, never on top of a car.
- Front: js/districts/mouth.js. js/districts/blocks.js draws the houses in the way into nothing, so the houses after them stay as they were; js/districts/streets.js and junction.js leave the drive clear and cut the pavement.
- Built while driving there (within 420 m), a piece a frame (`towerSteps` in js/main.js, `garageSteps` in js/districts/garage.js, `packing` in js/pack.js). Inside, downtown is drawn too; `look()` hides the garage's upper floors from the street and parking floors far from the camera; `info.far` draws less of the city low on the ramp.
- Police come to the mouth and wait while they can see you; round the first bend you get away. Traffic outside goes on.
- Width of the ramp 15 m (`HALF`), and `flow` in js/drive.js makes a slide easier to keep on its floor: `tools/climb.mjs` says who can hold one over the whole length.
- Tests: `tools/mouth.mjs` (in and out at all speeds and angles), `tools/climb.mjs`, `tools/page/garage.js PART=door|walls|cameras|events|cost`, `tools/page/barriers.js WHERE=garage|down|ring|pass` (is anything standing where one drives?).

## Slip roads between the expressways and downtown (wip-ramps)

Four, free roam only, each 372 to 421 m with 12 m of height, at most 6.6 % steep, bends of 46 to 52 m radius, one covered bend of about 170 to 210 m:

| id | from | to | tip on the ring |
| --- | --- | --- | --- |
| chuo-exit | Shinjuku | Chuo-dori | s 1808 |
| hakusan-entry | Hakusan-dori | Shinjuku | s 868 |
| kuramae-exit | Tokyo Bay | Kuramaebashi-dori | s 802 |
| showa-entry | Showa-dori | Tokyo Bay | s 392 |

- Every slip road is two roads in `ROADS`: `x-h` in the ring's world and `x-c` in the city. Both contain the same covered bend, so the world changes in the middle of it (`Onramps.swap`) while nothing else can be seen. `u` = metres along the whole slip road the way traffic goes, `s = u - R.u0`.
- Files: js/ramps.js (maths, `SITES`), js/onramps.js (`camp.ramps`), js/districts/ramps.js (looks, `carve`).
- `streets.ramps` is true in free roam only. In events the original walls, houses and lamps are back and the roads are closed. Lap lengths, par times and rivals are unchanged; casual mode never sees them.
- `carve` gives district meshes shorter index lists. Two slip roads can cut the same mesh: open in order, close in reverse order.
- Built and drawn once when the campaign opens (`prepare`), about 1.3 s on the test machine. The change of world itself takes about 1 ms at most.
- One way for traffic and routes, but they can be driven both ways. `route({lat})` leaves out an exit less than 60 m ahead unless the car is already in its lane.
- Police follow down, up and the wrong way. About half the chases keep a car after the slip road; above 30 m/s you can shake them there.
- Their cars and everybody else's: along the kerb lane, where an exit's car leaves it and an entry's car joins it, the ring's traffic sees them (`Onramps.kerb`) and they keep behind whoever is ahead; an entry's car waits for a gap before it moves over (`GIVE`). At the foot of an exit a car slows to its stop line and is the street's own car from there, so it takes the crossing by the street's rules. Before, both sides were blind to each other: a car from an exit was put into the middle of the crossing, into a lorry or bus that was turning there, the two waited for each other for good and every next car drove into the pile; at an entry cars moved over into a bus. `tools/page/rampcars.js` watches six places for ten minutes each: 52 s with one car in another before (29 s of them with a lorry or bus, 2.2 m deep), 0 s now; the longest wait at an exit's line is 35 s.
- Lorries and buses take no slip road (`leaveRing`, `rise`), though they would fit: 2.6 m inside the walls and 1.7 m under the roof at the worst (`PART=models`).

Open:
- A crash into the tip of the barrier can push the car up to about 2 m in one step.
- Where you have to turn round on a slip road (8.4 m wide) the line on the road shifted up to 3 m from one frame to the next. Since 30 December 2026 it is about 1 m at most (see The line from the car's nose); `tools/leadline.mjs` still allows 3 m there.
- Rivals in highway battles do not follow: the battle ends when you take an exit.
- Not tried on a phone.
- `where` still gives a place to an entry's car past the end of the city's half of the road. Only cars you have passed driving an entry the wrong way get there, behind you in the bend; not seen in a picture.
- Opening the campaign takes about a fifth longer than before (16 s instead of 13 on the test machine, with software drawing).

## Film replays
After a race, duel, time trial, drag race or the bridge jump (pink slips and rematches too) the results have **Watch it**:
a film of 30 to 60 seconds. It always has the start, the end, the biggest slide, the closest pass and any jump; a short race,
drag or jump is shown again slowly from other places. A director looks ahead in the recording, picks an angle that is clear
for the whole shot and cuts on the half bar of the tune. Pause, Camera (the director, then each of the game's cameras), Slow,
Photo from any moment, Leave. Keys Space, C, S, P, Esc and arrows; touch; a gamepad can pause, change camera and leave.

Recording: every car's place ten times a second in floats, at most three minutes (the newest), about 2.3 MB with a full
road. Never saved, thrown away on the next event or on driving off. Nothing else costs anything until Watch it is pressed.
No physics, traffic, clock or money runs while watching, and everything moved is put back.

**Slip roads and the parking garage's door:** both are shut during every event (`Campaign.shut` calls `ramps.open(false)`,
`Door.step` lowers the shutter), and only events are recorded, so a film crosses neither. As a guard, should a car get
through, the tape starts again on the other side. The downhill time trial inside the garage (`down4`) has its film.

Checked (headless): places within 0.01 cm of the race over seven events; 100 cuts in each of districts 0 to 5 with no camera
in a car and no wall between a director's camera and the car; money, save, cars, district and camera as before after leaving
at any moment; real touches on every button at 390x844 and 844x390; casual 0.0 and physics identical against the live build.

Not checked by a person:
- How it looks moving: the timing of the cuts to the music, whether the angles are good television.
- A real iPhone, a real gamepad, real frame rate, and the time the director takes to plan on a phone (it runs once, on the
  press of Watch it).
- A film after a pink slip race or a rematch (the button is hooked to their screens the same way).

## Takedowns
js/takedown.js. In a race (loop or street) or a highway battle, shove a rival into a wall or a car and he spins
once, limps and gathers himself for 3.5 s. It counts when he hits within two seconds of your push. A push has to be meant:
the wheel held at least 0.6 into his side with 1.5 m/s of sideways speed, or the gas into his tail at 5 m/s more than his.
Round a corner downtown there is no side push. Worth 30 + 10 x chapter fans (rewind takes them back) and 0.6 s of nitro,
with 150 fans more at the third. A rival who has been taken down keeps away from you. Never bosses (gen, kaoru, emi, tetsuya,
sayo), duels, pink slips, rematches, tandems, drag races, jobs or free roam. Police only in Shake them. Since then a takedown also damages the car for good: see Real health.

The slow shot: 1.2 s by the clock at a third speed from a camera beside him, the car steering itself. It waits for a calm
moment (up to 1.2 s), is left out if there is none, is never closer than 15 s to the last one, and the brake or handbrake
ends it at once. Off with reduced motion, or in Settings. A film of a race shows takedowns.

The feel of a shove, the slowed sound and a film of a takedown have not been judged by a person.

## Night taxi (task 25)
From chapter 2 somebody waves at the kerb in free roam (Roppongi and the eight downtown streets, 25 named places). Stop beside them and the line at the top is theirs; Enter or a tap on the usual sign takes them. The GPS leads there (your own destination comes back afterwards), and stopping there pays.

- Six moods, each a few rules on what is measured (`MOODS` in js/taxi.js): in a hurry (time, at most one knock), wants a thrill (near misses, slides, past 80 km/h), sleepy (no knocks, gentle weight), feeling low (by way of a quiet place, no knocks, under 90 km/h, no slides; the radio is turned down for the ride), knows the way (no destination shown, they call the turns; at most 1.45 times the shortest way), being followed (a black sedan drives where you have just been; lose it by 220 m).
- Eight regulars, five rides each, two endings (pleased three times in five or not). Each is met once per page load ("a night"). 42 strangers' lines. 217 lines in all, the longest 61 characters.
- Pay by distance, mood and chapter, plus a tip. A soft car (Royale) helps sleepy riders; a hard one (Gekko, Raiden, level 3 suspension, stiff springs) makes them grumble and the limit is tighter.
- A marker (shop, event, meet) with somebody in the back: the first press says so, the second lets them out. An event, the map's travel, the pass, being caught by police or 7 minutes end a ride without a fare. While somebody is aboard `camp.idle` is false.
- Records has the count and each regular met, with where they wait next or how their story ended. Two lines in How to play.
- Save: `state.taxi = {n, good, earned, reg: {id: [rides, pleased]}}`, only once a ride has been finished.
- Rewind takes back what a ride measures (time, knocks, near misses, slides, speed, the quiet place, the turns called, the black car). A pick-up and the end of a ride clear the tape, so no fare, story or passenger happens twice (`cut` in js/taxi-ui.js, as the garage door does).
- A ride goes on over a slip road and into the parking garage; neither counts as a corner for the black car. The pass still ends a ride. Rewind is off on slip roads as before.
- For a passenger who feels low only the music is turned down (`P.duck` in js/music.js, its own gain): the volume set and saved is never touched.
- On phones the turn card is hidden for the few seconds a line is up, so nothing stacks down onto the road.

Checked, on the branch joined with the live build and film replays (compared with /workspace/mayo-live): `tools/taxi.mjs` (every mood passes and fails; all 600 trips between places have a route with and without the slip roads, and 75 ways back from the expressways go over one; places 30 m clear of markers, the garage mouth and the slip roads; an hour of taxi at its very best 3.9 / 5.5 / 7.1 / 8.6 million yen in chapters 2 to 5 against 13.5 / 21.5 / 26.5 / 35.3 for events won again). `tools/page/taxi.js` (all 25 places; every mood both ways; a rewind with a passenger drives again 0.000 mm apart; over a slip road and into the garage and out; no line over two lines at 1280x720, 390x844, 844x390). The line and the small radio do not overlap at 1280x720 and 844x480. check.sh quick and keys, touch.mjs in both sizes, casual 0.0, physics identical, rewind.mjs, replay.mjs, rewind.js rules.

Known: `tools/page/rewind.js PART=exact` reports one failure, "ramps: no car on a slip road", with and without night taxi (the same on claude/exciting-mendel-942r96 alone; `ONLY=ramps` passes). The hurry and thrill rides in the page test get three goes, because the automatic driver is sometimes boxed in or run into; the goes are printed.

Not checked by a person:
- By a person: whether the limits feel fair with keys, touch or a pad (the automatic driver is the only one who has tried), above all the time allowed, the thrill goal, how gentle "sleepy" wants you to be, and how hard the black car is to lose in real traffic.
- The radio turned down, by ear (a quarter of its own loudness).
- Frame rate on a phone. The cost is one figure, one light pool and, for one mood, one black sedan (built the first time, while stopped).
- A real phone under load: where the line lands while the turn card, money and map are all up.

## One save on every device (task 42)
On the website, Save account has "Sync my devices": the save is kept as `mayonaka-save.json` in the owner's private repository (GitHub contents API), with a fine-grained key that stays in `localStorage['mayonaka.sync']` of each device. Off until set up: no request is made and nothing else changes. Hidden in the artifact.
- Read at start-up (asked for as the page opens; the start screen waits at most 6 s after the city is built), and when the start screen or the page is returned to; written at most once a minute while playing, and once when the page is hidden or closed (`keepalive`).
- No clocks decide. The local save carries `from` (the version it grew from); the file carries the hashes of earlier versions. Only one side gone on: that side wins, silently. Both, or a file that does not descend from this device's: "Which save?" with driver, chapter, money, cars, km and time. Never asked or replaced while driving: a question at start-up sits over the start screen; one found later waits for Sync now in Save account (refused while an event, chase or stake is on), and the campaign begins again from the taken save.
- Whatever is replaced is kept on the device (`mayonaka.backup`, six, chosen-over ones last to go) and can be loaded under "Move a save by code". No room for a backup: nothing is replaced.
- Refuses a repository that is not private (checked before every write, except the one on closing, which uses the last check), classic keys, a file it cannot read, and a file from a newer copy of the game: anything this copy would drop or cut down on loading (`keeps`), such as a new field, a car, or class X parts.
- Move a save by code: Copy, Paste and Load are one press each; the save that was there is kept.
- sw.js stores only the game's own files and font.

Checked: `tools/sync.mjs 5000` with seeds 1, 2 and 3 (two or three devices, about 90,000 pieces of progress and 12,000 questions each run, offline, closing mid-request, 401/403/404/409/422/429/500, rate limit, broken file, public repository, full storage): nothing lost without a question, nothing thrown, the key only ever in the request header. Breaking the rules on purpose (never ask, no descent check, no backup) makes it fail. `tools/sync.mjs browser`: no request without a set-up, hidden with `window.claude`, two devices through the window, expired key, stop.

Not checked by a person:
- The real GitHub: every answer here is made up from its documentation. In particular CORS, the `keepalive` write on closing, and what a fine-grained key gets when a permission is missing.
- A real iPhone or home screen app: paste button, password field, whether the closing write gets through (if not, the next start sends it).
- The set-up steps against today's GitHub pages (names of buttons).
- Two copies of the game of different ages against one repository (checked only with a made-up unknown field; the older copy stops syncing until reloaded).
- Two tabs of the game open on one device still share one local save, as before; syncing asks before the older tab writes over the repository.

Not done: no line in How to play (it is for the owner alone, and players who never open it see no change).

Not checked by a person:
- How it feels: whether a shove is easy enough on keys, touch, tilt and a pad, and whether 3.5 s and the slow shot are right.
  The automatic driver is not a person. A player who steers hard into a rival by accident can take him down.
- The sound at a third speed, and real frame rate.
- Police takedowns in a long chase: rules are tested, but the automatic driver almost never does one (nine Shake them
  runs: one shove, no takedown). police.js WHAT=shake differs between two runs of the same build, so it cannot show fairness.
- A film replay of a takedown watched on screen (only the choice of moments is tested).

**Paint shop** (garage, Look, "Paint shop: stickers and stripes"). Free. Per car: two-tone (7 areas), stripes (8 kinds), a number up
to 999 in three styles, up to six of 40 stickers (side, place, size, turn, mirror, colour), 12 ready-made designs, and a code
(`YK-…`, at most 118 characters) to copy or type in. Undo takes back the last whole change (a ready-made design, a typed code,
taking everything off). On a phone a sticker is dragged on the car and pinched; everything also has buttons.

The design is saved with the car as `cars[id].design`, a short list of numbers, only when there is one. It is cleaned on load; a
broken one is dropped. It is drawn on one 512x512 canvas per car on screen, which the paint shader reads by projection from the
left, right, top, nose and tail. Only painted panels take it: glass, wheels, carbon bonnets, unpainted roofs and bumpers do not
(the Gekko's black roof shows nothing). Rivals, ghosts, the police car and the casual coupe have none.

Not checked by a person:
- A real phone: dragging, pinching, and copying the code with the clipboard inside the claude.ai sandbox.
- A gamepad in the paint shop.
- Pictures of a design on the start screen, in a film replay and in the car's own door mirrors; at the car meet the design was on
  the car but too far off to judge. They all use the same car model.
- Frame cost on a slow phone of repainting the canvas while a sticker is dragged.

### A rival who learns you (task 28)
A driver with no name counts four habits and drives six duels with them, from chapter 3. Events `shadow1` to `shadow6` at the
end of `EVENTS` (late, beside, closed streets): First page to Last page, each opened by winning the one before, on four loop
roads and two downtown courses. ¥1.9m to ¥2.4m and 1,400 to 1,900 fans. A card on the road says they have written; the line
is on the event card and in Messages, worked out from the counters at the moment you read it. After each duel one sentence
says what they had learned and how often you did it that night. Winning the sixth gives their name (Mio Kazuhara, who counts
cars for the city) and their paint, Last count. They are never taken down. Films record the duels.

| Habit | Counted as | What their car does with it |
|---|---|---|
| Side you pass on | a car beside you going from ahead to behind | ahead of you, sits towards that side |
| Braking | each brake for a bend: late or with room to spare | carries more (up to 10%) into bends |
| Nitro | each burn over 0.4 s: first or second half of the run | keeps theirs for that half and answers yours |
| Somebody behind you | you move across within 2 s, or hold your line | behind you, shows one side and takes the other, or goes straight for the room |

Counted in races, duels and time trials driven to their end (their own duels too). Not in events left early, drag races,
jumps, jobs, highway battles or free roam. Braking is not counted in downtown time trials. A count fades to 95% with each new
one of its kind. A habit starts above 6 in 10 and four sightings. Tonight's driving counts at once: do the other thing once
and they are unsure, twice and they are caught out (they lift). Duel 1 is at half strength, duel 6 at full.
Their car is matched to yours (`TUNE` in js/shadow-drive.js, `skill` in js/shadow.js, `lift` per event) and never pulls
harder than it can.

Checked with tools/page/shadow.js (racer.js and citypilot.js at pace 0.9, four runs a duel, each driven again from the same
numbers with nothing counted):

| | Wins, counted | Wins, nothing counted |
|---|---|---|
| Takes turns at each habit | 20 of 24 | 20 of 24 |
| Always the same (left, late, early nitro, moves across) | 10 of 24 | 19 of 24 |

By duel for the one who repeats: 2, 4, 0, 3, 1, 0 of 4. (Duel 4 has since been turned round, because you set off facing away from its course, and measured again: six runs each, takes turns 5 of 6, the same 6 of 6 but 76 m less in hand than with nothing counted.) It gets harder overall but not evenly: the roads differ.
Node: tools/shadow.mjs, 151,641 checks (forgetting, saves, every line against its counters, the events). In the game
(`PART=flow`): counted only at the end, a rewind takes back the tally, no pull above the car's, a film, the card, the save.
Each of the six ends rightly: far behind and wrecked do not end it, the line does. Casual 0.0, physics identical, keys, touch
at both sizes.

Not checked by a person:
- Whether a person feels the cover, the feint and the saved nitro. Only numbers say they do something.
- Whether a person's braking falls into late and early as the automatic driver's does.
- Sound, frame rate, real phones. The card on a phone sits where the answering machine's card does, over the upper road.
- The balance for other cars than a Kagero with level 2 engine, tyres and nitro, and for a slower or faster driver.
- Without a nitro bottle the nitro habit is never counted and they have none either.

## Your car remembers (task 27)
Every campaign car keeps a book (`state.cars[id].tale`, only once there is something in it): how it came (first car, bought, found, won on pink slips, with three lines from the old owner), first win, bosses, dawn targets, the car book completed, highway battles and takedowns (once a rival), worst hit, longest slide, most close calls, longest jump, police heat shaken off, night taxi rides, distance marks, nights out, pink slips lost and won back, repairs. At most 40 lines a car, the least important go first. It is told under the goals in the garage and on the car book page.
- What a drive does (hits, slides, close calls, takedowns, kilometres, wear) is held back and written only at an end: an event's end or leaving it, a garage, meet or title visit, closing the page. rewind.js keeps those counters, so what is taken back never reaches the book.
- Wear is looks only: stone chips on the nose and behind the front wheels (from kilometres and knocks), scratches along the sill and scuffed corners (from walls), a panel that does not quite match after a hit of 7 m/s or more. One more layer in the paint shader (js/wear.js), seeded by the car; no new draw calls, geometry or textures. Never in casual mode.
- Garage: "Repair" (¥15,000 to ¥60,000, asked twice like everything there), or leave it. A repair is a line in the book.
- Car meet: showing a car with a book pays 2 extra fans a line (6 more if worn, 60 at most), and whoever stops says something about a real line of it.
- Speed, setup, rating and worth are untouched.

Checked: `tools/history.mjs` (seven full books 4.2 KB; broken and random tales cleaned without throwing; save round trip and sync's test; spec, rating, setup and value identical; pink slips carry the books); `tools/reads.mjs` over it and ten other tests, all read back whole; `page/history.js` rules in the game; `page/rewind.js PART=exact TIMES=20` with the pending counters added to what is compared, 0.000000 mm and all equal; physics identical to live; casual mode 0.0; keys, saves, touch at both phone sizes; stills of all seven cars.

Not checked by a person:
- A real screen: whether the wear reads as honest at the pixel size on a phone, and how often a real player earns each mark. The thresholds (`wearOf`, `PANEL_HIT`) are guesses checked only with made-up drives.
- Frame rate on an iPhone (the layer only runs on car paint pixels).
- The lines, by a reader who did not write them.
- Two devices merging books: sync takes one save whole, as before.

Left out or different:
- A rival driving a car won from you shows no wear (their book still comes back with the car).
- Cars already owned before this have no "how it came" line.
- The 6 KB is for the seven models; all thirteen cars with 40 lines each would be about 8 KB.
- Changed tests: `page/slips.js` compares a won-back car without its book (which has grown by two lines, checked separately); `page/rewind.js` compares more.

## Your own keys (task 43)
Campaign, Settings, Keys (not shown on a phone without a keyboard): 36 actions in four groups (Driving, Car, Radio, Screens). Press Enter (or click) on a key, then the new one. Gas, brake, left and right have two keys each, the rest one. A key already in use changes places with the old one and says so. "Back to standard" is at the foot.
- Keys are read by `code` (their place), so every layout works; the letter printed on the key is shown where `navigator.keyboard.getLayoutMap` answers. On a French or German keyboard the standard driving keys are now the same places as on an English one.
- Kept in `localStorage['mayonaka.keys']`, only what was changed. Anything wrong in it and every key is the standard one.
- Fixed: Escape and Tab open the menu, Escape goes back, Enter chooses, arrows move about in menus, 1 to 0 pick a camera. Enter can only be the key for "Start an event, enter a shop", which may also be moved off it.
- Casual mode uses the changed keys too (it has no screen of its own for them).
- Every text that names a key follows: How to play, lesson cards, the sign on the road, Settings' list, the gear and first-drive messages, the drag race card, the Rewind button, the small radio, the film's camera and photo buttons, the tool in the HUD.
- The gamepad is as it was.

Checked: `tools/keymap.mjs` (1,000 broken settings give the standard keys; 20,000 random changes never leave a key with two jobs); `browser`: the screen by keyboard alone, every action on a changed key in casual and campaign, 19 shown texts with no old key name, a reload, broken settings. `tools/check.sh quick` and `keys` pass, casual frames against the live build 0.0, physics identical, `tools/touch.mjs` in both phone sizes, `page/miniradio.js PART=race`, `page/radio.js PART=flow`, `tools/lessons.mjs ... drive`.

Not checked by a person:
- A real keyboard with another layout (French, German, Japanese), and what `getLayoutMap` answers there; checked only with a made-up one. Inside the claude.ai frame the browser may not tell, then the English names are shown.
- The sound of choosing a key, and how quick it feels.
- A Mac (Option and Command are left to the browser).

### The last train (task 24)
Three events, a race against the final train: Shore line (chapter 2, class B, 3 stations, bay), Moon line (chapter 3, class A,
4 stations, Roppongi), Night loop (chapter 4, class S, 5 stations, Shinjuku). Appended to EVENTS, `late` and `beside`: needed
for nothing, and they hold no car back from a pink slip.
- A raised track beside the three ring roads (over the oncoming side in Roppongi, on frames from kerb to kerb), shown only
  while a line is raced. Seven cars of one mesh with lit windows, passengers, sliding doors. No driver AI.
- Five stations: platform and canopy behind the track, and over the road a lit gate with the station's name. That gate is the
  line to reach. Somebody waves at the last station; a line before and a line of thanks after, on the card and the results.
- The train leaves with you: 1.5 s after you reach a station, or when its doors' time is up. The next station's doors are
  counted from there: the reference driver's leg time x 1.36 (Shore), 1.3 (Moon), 1.55 (night loop). Between stations it runs
  for where it expects you to be, from the leg you drove last. It is a pure function of the event's clock and the arrival
  times, so rewind and film replays need nothing else. It never jumps: it passes a station it cannot make. The doors are held
  one second for a car within 70 m. Late, you find it standing open, then leaving (it goes on behind the result).
- Medals are seconds early, added over all legs (silver / gold: 17 / 26, 20 / 31, 32 / 50). Missing a train is no medal.
- At most one car or so of traffic your way at a time (`traffic: 0.08`, `apart: 150` metres between two going your way).
- Film replays: `train` is in TYPES, the train's clock is on the tape (`tt`).
- A line of stations with a count down sits under the event's clock (one line on a phone held sideways).
- A save gets nothing new, only the usual `done`, `notes` and dawn entries for the three ids; they come back after loading.

Not checked by a person:
Real frame rate, and whether building a district's track the first time it is seen hitches. Sound (the train has none of its
own; the chime on reaching a station is its bell). Medal times and the balance by a person.

## Slide boost (task 38)
Settings, "Slide boost", off at first, kept in `localStorage['mayonaka.slideboost']` (not in the save). Hold a slide for 1, 2 or 3 seconds, straighten up cleanly, and get a push along the nose. Rear smoke and a patch of light under the rear wheels turn mint, amber, pink with the step ready. A soft vibraphone note for each step, a breath of air and a low chord for the push. Nothing else on screen. Film replays keep the colour.
- Works in free roam, drift events and races against the computer (loop and downtown). Off in duels, highway battles, pink slips, rematches, jobs, time trials, tofu, drag races, the jump, tandems, the mystery rival, hot pursuit and during a police warning or chase.
- A sliding second counts in full from about 20 degrees and 60 km/h up, less when shallower or slower; under 40 km/h not at all. Once the wheel is let go only an angle above 27 degrees still counts. Swinging to the other side keeps the charge. Lost on a hit, a spin, a near stop, or if the car is not straight within 1.6 s. The brakes, the handbrake or a new slide end a push. Never pushes past the top gear's speed.
- Records: an event in which a push was given sets no best and no dawn time, like a rewound run (one line in `Campaign.end`). Medals and pay as usual. It says so once: "Slide boost: no best set this run".

Numbers:
- Speed over the same car without it, flat road from 80 km/h, steps 1, 2, 3: Momo (650 kg) +5.3, +10.4, +14.5 km/h; Raiden (1450 kg) +5.1, +8.5, +12.6. Metres gained within 2 s: 3.4, 6.4, 8.4 and 2.5, 5.1, 7.3. Off the line of the car without it: at most 0.09 m (all seven cars).
- Seconds saved with a push out of every bend, as if each had been slid (automatic driver, alone on the road; a real player will slide fewer):

| Course | Car | without | step 1 | step 2 | step 3 |
|---|---|---|---|---|---|
| Downtown, street1 course, 16 bends | Tsubame | 169.6 s | 2.3 | 4.4 | 6.2 |
| Same | Raiden | 150.0 s | 1.7 | 3.3 | 4.5 |
| Pass, up, 7 bends | Tsubame | 122.1 s | 0.8 | 1.5 | 2.1 |
| Same | Raiden | 107.1 s | 0.7 | 1.1 | 1.5 |

- Drift events, mean of six automatic drivers, points without / with it on and driving the same / straightening on purpose at 1 step / at 2 steps. Without it: gold 6 of 6 in all four loop events.

| Event (gold) | off | on | at 1 | at 2 |
|---|---|---|---|---|
| drift1 (3100) | 4764 | 4764 | 2379 | 3024 |
| drift2 (4000) | 6323 | 6322 | 2929 | 3703 |
| drift3 (4400) | 6443 | 6843 | 3078 | 4530 |
| drift4 (5300) | 8281 | 7153 | 4595 | 5572 |
| pass2 (3200) | 1170 | 1171 | 1169 | 1169 |

So it can be won with it and is not needed. On the loop an event ends by distance, so a driver who goes faster scores less: cashing in costs points. drift4 "on" is lower because that driver's left-right weave starts hitting the walls after gaining speed; giving it 10 to 18 km/h with the option off does the same, so it is the driver. No automatic driver does well on pass2.

Checked: `tools/slideboost.mjs` 219 checks; `tools/physics.mjs` and `tools/slides.mjs` identical to the live build with it off; `tools/page/rewind.js PART=exact ONLY=boost,race`: 0.000000 mm with pushes in the stretch; casual frames 0.0; `tools/touch.mjs` in both phone sizes; `check.sh quick` and `keys`; pictures at 1280x720, 390x844, 844x390, dry and rain.

Not checked by a person:
- Feel: the size of the push, whether 1, 2, 3 seconds come often enough on real roads, keys against touch.
- The sounds by ear (measured only: peaks 0.06 to 0.11, nitro is 0.22).
- A real phone, and frame rate with the extra smoke.
- A gamepad.

## The gutter trick (task 36)
The six hairpins of Tsukimi Pass have an open drain along the inside edge. Inside wheels in it, wheel turned in, little slide, over 25 km/h: the car is held on the tighter line and takes the bend about 8 % faster. Only on the pass; js/drive.js is untouched (the hold turns the car from outside, after each physics step).
- Seeing it: pale concrete lips, a dark bed with water shining in it (it mirrors the lamps, dry or wet), painted arrows on the last 36 m into it from either side, amber studs along it that light up in the headlamps, red ones and an iron grate at each end. No HUD sign.
- Feeling it: the body leans in, a low scrape while it holds. A clean one is "Clean hook", 250 points into the skill chain.
- Letting go: easing the wheel is silent. Too fast ("Too fast for the gutter") or still turned in where the grate is ("Left the gutter too late") gives a small jolt, 4 % of the speed. A jolt only comes after it has been pulling hard, so a car that brushes it gets nothing. A tofu run loses a little water to a jolt.
- Haruka tells you about it under the result of her duel (pass5), once (`state.gutter`). In her duel and rematches her car goes into the drains; her times and decisions are what they were.
- Car book: a fifth line on each car, "Extra: 20 clean gutter hooks on the pass". Neither the plate frame nor the title waits for it. Car's story: "first clean hook", once.
- Unchanged: ghosts (`PHYSICS` stays 1: a stored run is only replayed, and the gold ghost is worked out without gutters), the GPS line (it does not use them), medals, dawn times.

Checked: `tools/gutter.mjs CARS=all`, speed held through each hairpin, both ways, dry and wet: with the drain 4.6 to 9.6 % faster than without on the same line, mean 8.2 (light and heavy car below). Too fast and too late each let go in 12 of 12. Lanes, crawling, handbrake, slanting across: no jolt, and in the lane the car is where it was to the last bit. On/off keys 139 of 168 clean (all seven cars; 45 of 48 for Tsubame and Royale). Save round trip and sync's test. `page/rewind.js PART=exact ONLY=gutter,pass TIMES=40`: 0.000000 mm. Physics and slides identical to live, casual 0.0, keys, touch at both phone sizes, history, dawn, ghost, line, rewind, notes, messages tests.

## Speed through each hairpin
km/h, without the drain > with it, on the same inside line (`node tools/gutter.mjs`). Hairpins by their metres; u up, d down.

| Car | 913 u/d | 1255 u/d | 1520 u/d | 1742 u/d | 1966 u/d | 2237 u/d |
|---|---|---|---|---|---|---|
| Tsubame, dry | 37>40, 37>40 | 37>40, 37>40 | 36>39, 36>39 | 36>39, 36>39 | 40>42, 39>42 | 39>42, 39>42 |
| Royale, dry | 36>39, 36>39 | 36>39, 36>39 | 35>38, 35>39 | 35>38, 35>39 | 39>41, 39>42 | 38>42, 38>42 |
| Tsubame, wet | 33>35, 33>35 | 33>36, 33>36 | 32>35, 32>35 | 32>35, 32>35 | 35>38, 35>38 | 35>38, 35>38 |
| Royale, wet | 32>35, 32>35 | 32>35, 32>35 | 31>34, 31>34 | 31>34, 31>34 | 34>37, 34>37 | 34>37, 34>37 |

## The events of the pass
`page/passruns.js` with on/off keys (share of the tyres 0.75), same driver on its usual line: with the drains switched off pass1 117.2 s, pass3 112.4 s, pass5 111.1 s; with them there (it brushes them by chance) 115.7, 112.7, 110.8. So gold (120 s on pass1) is at most about 2 s easier, and dawn times (0.93 of gold) stay sensible. With `DRAINS=1` it takes them on purpose and gets 6 clean in pass1, pass2, pass3, pass5 and tandem3, 3 in pass4 (rain): that driver is slower overall in this mode (it crosses the road and brakes early), so its times say nothing about the trick.

Not checked by a person:
- A person at the wheel: how easy the drain is to find with a thumb or a key, whether 0.07 s to take hold and the jolt feel right. The limits come from automatic drivers.
- Tilt steering and a gamepad stick in the drain.
- The scrape and the jolt by ear.
- A real screen at night, on a phone: whether the arrows and studs are seen in time at speed; frame rate (a few more instructions for every road pixel of the pass).
- Haruka's words by a reader who did not write them.
- Snow or autumn beside the drain (task 31 is built separately).

## Pick your own way (task 35)
Three races across downtown with no set road, against three rivals and with traffic: `open1` "Pick your own way" (chapter 2, 4 lights, class B), `open2` "Six lanterns" (chapter 3, 6 lights, two in any order, class A), `open3` "The whole centre" (chapter 4, 8 lights, four in any order). At the end of `EVENTS`, `late` and `beside`: no tally, no story, never hold a car back from a pink slip.
- A tall soft light with a ring on the road stands on every checkpoint (amber next, teal any order, rose finish, violet later); 15 m round it takes it. It moves slowly and never blinks. Streaked in rain, wider in fog.
- The GPS card, minimap and road line show one good way and make it again when you leave it. Unchecked lights are marks on the maps. Only the tunnel forks are closed.
- Rivals: one takes few corners, one the shortest streets, one the best by time and changes his way towards yours. Takedowns, rewind (0.000000 mm) and film replays work in these races. The rival who learns you does not count them.

Choosing a way, in the game, alone on the road, one driver (skill 0.9) in the class's stock car:

| Race | Fewest corners | Shortest |
|---|---|---|
| open1 | 3265 m, 5 corners, 92.0 s | 3242 m, 12 corners, 118.8 s |
| open2 | 4908 m, 11 corners, 151.7 s | 4902 m, 13 corners, 158.8 s |
| open3 | 5444 m, 12 corners, 167.5 s | 5431 m, 16 corners, 181.7 s |

By leg (`node tools/openrace.mjs`, modelled):

| To | Fewest corners | Shortest |
|---|---|---|
| Ochanomizu (open1) | 845 m, 26.3 s | 839 m, 32.7 s |
| Higashi-Ginza (open1) | 1325 m, 35.6 s | 1312 m, 50.6 s |
| Iwamotocho (open2) | 1578 m, 48.4 s | 1571 m, 55.8 s |
| Ginza 8-chome (open3) | 1322 m, 38.8 s | 1335 m, 47.0 s |
| Shiodome (open3) | 1302 m, 39.4 s | 1295 m, 46.0 s |

In all three whole races the way with the fewest corners is also the quickest there is. The shortest is 7 to 27 s slower. The player's choice is real against the GPS-like instinct for short streets and in the free-order parts, but there is no event where a way with more corners wins.

Checked (game, traffic on, automatic driver at skill 0.9):
- 132 races, 396 rival runs: longest stop 5.0 s, no car corner through a wall or fence, none unfinished, no broken numbers.
- The driver won 67 of 132 (21/44, 23/44, 23/44). Results vary by about 15 points between sets of 12.
- A rival within 60 m for 75, 60 and 59 % of a race on average (worst single race 40, 15, 19 %), within 200 m for 98, 88, 88 %. A rival takes a light within 60 m of you 4.5, 8.0 and 7.6 times a race.
- `page/openrace.js PART=rules`: order and free order, the finish waits, recover, pause, takedown and back on the way, retry, quit, pink slips. `page/rewind.js PART=exact ONLY=open`, `page/replay.js PART=exact` (0.00 cm).
- Lights: no more flashing pixels than without them (far, near, rain), 2 draw calls each.

Older test failures seen, the same on the base commit 90864e8: `page/cityrace.js PART=rules` fails `dark3` (card length) and stops with an error in the mystery rival's street events (rival at u = -25, speed NaN; not looked into whether the game itself can get there); `page/duel.js PART=rules` stops with an error. `page/cityrace.js PART=drive` needs `CAR=x`. `tools/gps.mjs` fails its draw-time limit on the busy machine.

Not checked by a person:
- A person driving: whether the lights are read in time, whether the choice is felt, whether about half is right. The automatic driver often needs recover after a crash.
- Real frame rate, a real phone.
- Rewind across the moment the following rival changes his way was not aimed at on purpose.
- Sound: taking a light uses an existing effect.

## Seasons (task 31)
Campaign only. Since 31 December 2026 (in `main`, and so on the website) the seasons **change as you drive**: 15 minutes at the wheel in free roam each, a year in an hour, beginning with the season of the player's date. The change takes four minutes: trees turn bough by bough, leaves and petals gather, snow settles and melts, and the grip goes with it. One line says what is coming, two minutes before the new season is the stronger one. Time stands still in events, menus and at a stand. A season's own event always has all of its season. A night of heavy rain goes on as heavy snow when winter comes, and back. Settings has one button: changing, by the date (as before), or always one. Saved: `year` (seconds driven, only grows) and `season` only while something else than changing is chosen. Balance: `LONG` and `TURN` in js/seasons.js.
Checked: `tools/seasons.mjs`, `tools/page/seasons.js PART=rules|turn|garage`, rewind exact while snow comes (`YEAR=2640`), full seasons as the build before (stills at 24 places; the bay differs from run to run on both builds), casual 0.0, the GPS line on half-melted snow. Not judged by a person: whether 15 minutes is the right length, and how the change looks at a real frame rate.
- **Spring**: pink blossom on the trees of Roppongi, the bay, downtown and the pass; petals falling and lying.
- **Summer**: green trees, warmer sky, a wet sheen, rain nights more often, fireworks far off in one quarter of the sky.
- **Autumn**: a gold ginkgo avenue on Yasukuni-dori, gold leaves falling and drifted at the kerb.
- **Winter**: snow in the air, on roofs, trees, pavements and kerbs, dark wheel tracks and clear lane lines. A rain night is a night of heavy snow. Under the parking garage's floors nothing lies or falls.
- **The avenue** (js/districts/avenue.js) stands on Yasukuni-dori in every season and only then.
- **Grip** (free roam and the season's own events only): snow is `env.wet` 1.15, a little less than rain; snow tyres 0.3; autumn leaves 0.8 at the kerb only. Every event from before, its ghosts, duels, pink slips, the bar's jobs and battles are unchanged. Said once on screen.
- **Snow tyres**: ¥80,000 a car, in the garage, asked before paying. Once bought the same button takes them off and puts them back on, for nothing. `state.cars[id].snow`, only once bought, and `snowOff`, only while they are off.
- **Eight events**, two a season, at the end of `EVENTS`, open in their season only, chapter 2 pay, `late` and `beside`: Blossom climb, Petal slides, Fireworks night, Sudden shower, Gold avenue, Leaf sweeper, First snow, White slides.
- The GPS colours are told the snow is slipperier than it is, so that their advice holds for the hardest cars on the steepest bends.

Checked (software rendering): casual mode 0.0 against mayo-live, physics identical. With no season, campaign stills at 14 places match the base build pixel for pixel, apart from random rain streaks and fog at 0.0005, which differ by as much between two runs of the base. `tools/seasons.mjs`, `tools/page/seasons.js PART=rules|drive`, `tools/line.mjs` and `SNOW=1`, Rewind `PART=exact` in winter. No depth fighting (`flicker.js`, winter and autumn). Interleaved frame times: heavy snow is not above heavy rain in Roppongi (497 to 523 ms) or Shinjuku (614 to 621). On Yasukuni-dori it is (882 to 799), almost all of it the avenue's trees, which stand in every season (about 55 more draw calls, 50,000 triangles).

Not checked by a person:
- A real phone or graphics card: frame rate, and the fine snow and leaves on a high-density screen.
- How snow feels to drive. The drift targets of the three season drifts and Fireworks night's rivals are by comparison with older events: the automatic driver does not slide, and came third and fourth in the race.
- Police and rivals in free roam do not slow down for snow.
- Film replays in a season by eye (time stands still meanwhile, so a film shows the season the run was driven in).

**Jump into traffic (task 37).** In free roam, hold `/` or the Jump button: the view rises over the street, you take a car in the
traffic for one short challenge (twelve drivers, six kinds of car, four rules), and come back to your own car at the kerb. Fans
only; the save gains `jumps`. Nothing of your car or career counts meanwhile.

Not checked by a person:
- How it feels in real time: the rise, the slow city while choosing, the weight of the truck and bus. Only stills and stepped tests.
- Real frame rate and sound.
- A real person at any challenge. Whether the Japanese words in the lines read well to a native speaker.
- Real touch on the Jump button (held) and on a car; a gamepad.
- Every driver in every district, at night kinds other than clear, or in a blackout.

## Rooftop meet (task 44)
- A second car meet on the open roof of Hoshimi Parking (屋上会), from chapter 2. Drive up and stop by the marker, as at Shiokaze Parking. Sodium, teal and violet lamps, strings of bulbs, tyre marks, a radio cassette, a heater with a kettle, somebody sweeping rubber, steam off a cooling bonnet, gusts and ticking engines.
- Shin is always there, with other drifters you have met. Five new regulars with their own talk, and one rare one. Somebody may mention, once, a car with its lamps off.
- A drifter's car offers the tandem on the ramps (Nao, Shin), a race on the loop (from the roof you are taken to Tokyo Bay and brought back) and pink slips, under the same rules as at the first meet.
- "Show yours" is judged by drifters: slides, wear, loud paint, parts and looks. It is counted by itself (`shownRoof`, only once used).
- The meet at Shiokaze Parking is as it was for the player. Its place is now data, and so is the roof's.
- Tonight's list sends nobody to the roof.

Not checked by a person:
- A real phone, graphics card or gamepad on the roof; frame rate there.
- How the gusts and ticking engines sound.
- The Japanese (names, banner and the words in the talk) by a native reader.
- The roof with snow by eye in every weather; it was looked at on a clear winter night.

## Follow the sound (task 29)
Changed on 29 December 2026, live on the website, not in the artifacts yet (the owner asked what it was for): it now asks before anything happens. The question says what you win; "Follow it" (Enter) or "Not tonight". Unanswered for 14 s, it goes home and does not ask again for 8 km. Until you say yes the music and your own engine stay as they are and the car does not run from you. Before, it did both to anybody downtown: the music was down for 269 of 480 s of ordinary driving.
While you follow it, a line at the top says which night, where it is ("Getting closer, on your left") and how far this one has got, with Stop. Saying yes on the first night turns Show sounds on. The cards at the shutter count the nights and name the prize. Rumours in the menu has a row for it, with "Listen for it" to call it out again.
Some nights an engine is heard somewhere downtown, with no marker or circle on the map. It is Musashi Tonari, a silver car kept by Tetsuo Onda (Onda Engine Works, a shed on Yasukuni-dori). Followed home three times, it can be raced once.
- When: after 3 events cleared or 15 km, after 12 s of free driving downtown. The next night comes 3 km of driving later, or at once in a new session, so nobody waits days. A night nobody follows comes back after 8 km, or when called from Rumours. It never starts in an event, a job, a battle, a police chase or search, a taxi ride, a barn find scene, a car meet, a jump into traffic, the garage, the pass or the expressways, and goes home if one of those begins.
- Where it leads: only downtown's eight streets (no forks, slip roads or pass), so it can always be followed. Within 60 m and not behind buildings, or within 30 m, it drives off. It waits for you if you fall back.
- Sound (the stepping back only while you follow it): a six with its own voice, loudness by the air or along the streets (whichever is louder), duller behind buildings, side by stereo, echo between walls and in tunnels. The music steps back to 0.2, rain and wind to half, and your own engine by 12 dB off the throttle and 3 dB flat out. In mono the loudness alone leads there.
- Show sounds: a warm glow with two rings at the screen's edge, on its side, brighter and larger the nearer. On from the first night you follow it; Settings turns it off. No pulsing with reduced motion.
- At the shutter: a few lines each night; the door is down, half up, then open with his face and name.
- The prize: event "Follow the sound" (two laps of closed streets against him, `late` and `secret`, listed nowhere until three nights are done). Winning gives the engine voice (a button in the garage, per car) and the paint Far roar. No eighth car and no change in performance.
- Saved as `state.legend`, only once there is something in it.

Not checked by a person:
- Nobody has tried the question and the line by hand: whether 14 s is right, and whether the line gives too much away.
- Nobody has listened to the sound. It was judged by spectra and levels only: whether it is beautiful, whether it gives goose bumps, how the echo and the dulling behind walls feel.
- No phone speaker, no headphones, no mono device.
- Nobody has driven it by hand: whether the pace it flees at feels right, and how hard it is to find for a person.
- The words and his portrait have had no second reader.
- On a phone the card at the shutter lies at the bottom, over where the pedals are, until "Go on" is tapped. It was not seen with the pedals showing.
- Frame rate on real hardware.

## Lines that begin at the car (road and maps)

- js/leadline.js is the one place for it, pure and tested in Node (`tools/leadline.mjs`). `leadOn` walks from the nose, steering as a car would, on to the way laid by js/racingline.js; `createTurn` decides when to turn round, to which side and how far ahead, and keeps to it; `createFollow` serves the road, `createMapLine` the minimap and the full map (in pixels, from the arrow's point, the way back beside the arrow, with an arrowhead).
- One turn is shared: `gps.turn`. The road line updates it when it is showing (`turn.fed`), otherwise js/gps.js does. The card reads it: "Turn round" with the metres to where the turn begins.
- `lay` in js/racingline.js also returns `h`, `dl`, `dr` (heading and drivable limits); after a change to road widths run `tools/leadline.mjs` and `tools/line.mjs`.
- The line is no longer hidden when you face the wrong way: it turns round, in events too. `now.F` in js/guide.js is for tests.
- On the full map the car is an arrow turned to its heading, standing on its place.
- A slide does not start a turn: it begins beyond 115 degrees from the way and ends below 60.
- Drawing the minimap costs a little more than before (about 0.1 to 0.3 ms a picture here, on a busy machine). Not tried on a real phone.

## Sound, GPS, nitro and police, after playing on a phone
- **Nitro:** an empty bottle got a sliver back each frame and any sliver gave the full push, so holding the button never ran out. Now it stays shut (`Body.dry`) until the button is let go and 0.25 s is back in it. A 2 s bottle, held for 40 s: 40 s of push before, 4 s now.
- **Sound (js/music.js):** notes missed while the page was busy are left out instead of all sounding at once (26 at once before, 0 now); a knob only gets an order when its value changes (`glide`, 60 frames: 2340 orders before, 119 now); the engine, tyres, sirens and road stop while the page is hidden (`b.road`); the sound comes back after a call or the lock screen (`wake`); no stuck screech or engine in photo mode; race tunes no longer go over full scale; the headlamp switch has its sound.
- **GPS (js/gps.js, gps.css):** round and sharp minimap, painted at three pixels a unit and at most 30 times a second; roads as on a real map (`paintPlan`, also for the full map), places off the map are lights on the rim, locked events are small dots. The turn card is smaller, and on a phone it says only which way, how far and which road.
- **Police (js/police.js):** no warning first, except for driving without lamps. Speeding, a crash, the wrong side or hidden parts start a chase at once; three hard knocks in half a minute bring them without a patrol about (`reported`). Five levels of heat in free roam (`PACK`: 2, 3, 4, 5, 6 cars, and two more for a road block from heat 3); points come twice as fast, a wrecked police car adds 14. Left alone: heat 2 after 27 s, 3 after 82 s, 4 after 157 s, 5 after 211 s. (How often and who sees you changed later: "Fewer chases, faster police" above.) The "Shake them" events keep their old numbers. Automatic driver: a quick one got away in 7 of 8 chases from heat 1 and 2 of 3 from heat 4, an average one downtown in 1 of 4 (2 of 4 before).
- `tools/gps.mjs`: the limit for painting the minimap went from 0.5 to 1.5 ms, as it has nine times the pixels now (0.6 to 1.1 ms here without a graphics card). "arrows reach a place in the list" failed only because the test gave up after 60 presses while the list has 70 rows. Night Owl Tuning was 69 presses away: Page Up, Page Down, Home and End now move through any list in the menus (`leap` in js/menu.js), seven presses.
- The chase display (`.hud-law`) sits at the left edge under the minimap (above it with a mouse), clear of the turn card: heat as a number and five lamps, a red and a blue lamp taking turns once a second during a chase, still while they are losing you and for people who ask for less motion.
- Not checked by a person: how the chases feel, the sound on a real iPhone, frame rate with six police cars.

## Hot pursuit pack and Lights out (tasks 21 and 26)
**Blackouts** (js/blackout.js): a new kind of night. A quarter goes dark street by street in one slow fade and comes back after three to four minutes. A chase on such a night brings the power cut within 9 seconds. L switches your headlamps; phones get a Lights button only in a blackout. Lamps off in the dark, police see you at a fifth of the distance; brakes and nitro give you away, their headlamps find you, and once they have lost you they search side streets. Three events: By headlight (3), Shake them in the dark (3), Sparks in the dark (4).
**Night patrol** (js/patrol.js): four events, chapters 2 to 5, the last in a blackout. You drive a police car and wear down one to four street racers until they pull over. No bar: they slow, weave and smoke. The car is given back afterwards.
**Tools** (js/toolbox.js, tools.js, heli.js): two carried, one button (U or D-pad up: tap uses, hold changes; one extra button on a phone). Police: spikes, road block, helicopter lamp. Racer, bought under the counter at Last Chorus: jammer 450,000, pulse 850,000, decoy 650,000. They work in patrols and in free roam chases only. At heat 3 and up the police may lay spikes, at heat 4 the helicopter comes; tunnels and covered streets hide you from it.
Checked: casual mode 0.0 and physics identical, before and after joining with task 20, `check.sh quick` and `keys`, touch at both phone sizes, old saves, notes, dawn, nights, jobs, police notice and state.
Hiding, automatic driver, round a corner and stop, heat 3: got away 12 of 32 times with lamps off, 1 of 24 with lamps on. Heat 2: 8 of 8 against 5 of 8. "Shake them in the dark": 0 of 2 with lamps always on, 4 of 6 with lamps off when out of sight.
Patrols, average automatic driver after the last tuning: 10 of 10, 5 of 7, 6 of 10, 7 of 16. A poor one won 1 of 4 in each of the last two. One runaway stood stuck in the last 70 runs or so; since then he is put back in his lane, and 18 runs had none.
Four police cars and the helicopter: 26 to 80 draw calls more than the same lit street without them, 549 at most. A blackout on the same frame: the draw calls stay within 40 of the lit street, more often fewer.
Not checked by a person: whether it feels tense, all sounds (rotor, pulse), frame rate on real hardware, how dark it is on a real phone in daylight (looked at with pictures dimmed to 40%), and gamepad buttons on a real pad.

## Drag races, the bridge jump and a stronger nitro (task 20)
Six optional events at the end of `EVENTS`: drag1 to drag4 (duels with `drag: true`, js/drag.js) and jump1, jump2 (type `jump`, scored in metres flown, js/leap.js). Drag: the gas holds a needle, green at the start is a good launch; then the handbrake button (Shift on a phone), E or the gamepad's A changes gear, and the car does it by itself, late, after half a second on the limiter. The rival's race is worked out before the start from both cars and `pace`, and he cannot crash. Jump: the middle of the bay bridge is raised, flight is ballistic, a third of normal speed in the air (`Campaign.pace`; not with reduced motion), falling short ends the event.
Nitro in the campaign shows more: wider view, the camera drops back and trembles, longer flames, stronger streaks. Its push is what it was. Casual mode 0.0.
Checked: `tools/fast.mjs` (all cars, four part levels: a poor run never wins, a good one about half from chapter 2 on, a perfect one nearly always), `tools/page/fast.js` for all six, desktop and both phone sizes. Stock cars on jump1: momo 56 m (silver), tsubame 72 m (gold). Not judged by a person: how the timing feels, sound, frame rate.
The other tasks up to 40 are planned in docs/tasks/19-start-here.md.

## Tried and dropped: leaving out hidden buildings in Shinjuku
A baked list of what each 10 m of road can see: with a safe margin it saved only 6 to 7% of a frame's triangles (the blocks are 90 m long, so most show somewhere) and a few pixels still differed. An iPhone holds 60 fps in five of six scenes of the speed test and 56 in Shinjuku with heavy traffic, so it was not worth it.

## Website and home screen
The files run as they are on any web server. GitHub Pages serves `main` at https://kiwihazards.github.io/mayonaka-drive/, a minute or two after every push. On an iPhone: Safari, Share, Add to Home Screen opens it full screen with its own icon.
There is no cloud copy of saves there: they stay on the device, and the home screen app and Safari each keep their own. Save account, "Move a save by code" carries one over.

## On a phone
js/phone.js: a quick double tap or two thumbs never zoom the page, and the screen stays on while driving. A tap on the minimap makes it large, the next opens the full map (K still goes near, wide, off). In the campaign a thumb can slide from button to button, and from the gas on to drift or nitro with the gas still held; held buttons light up. The saving icon stands beside the menu button, controls on the map and at the mechanic are 44 px. Checked with `tools/touch.mjs` upright and on its side, casual 0.0. Not checked on a real iPhone.
Settings, Touch controls (js/thumbs.js, phones only, campaign only, kept in localStorage `mayonaka.touch`, all off at first): automatic gas (braked to a stop in free roam the car waits for a tap on the gas), steering by tilting, button size, see-through, left hand. Tilt was checked with made-up readings only (`tools/thumbs.mjs`, `tools/page/tilt.js`): feel, an iPhone's permission window and whether the artifact may read the sensor are open. When it may not, the option says so and stays off.
Skill points and messages on a phone are plain bright text at the right under the speed, never in the middle (end of campaign.css); inside menus messages are as before.
Loading: index.html lists every module (`tools/preload.mjs write` after adding a file), about 13% sooner on a simulated 120 ms connection. The website keeps a copy for playing offline (sw.js, network first); menu styles never opened online are missing there.

## Hidden parts, tougher "Shake them", rivals that crash
Eight parts that are not road legal (js/stash.js), one to three jobs' worth at a time: each finished job for the bar raises your level (0 to 6) and brings the tips for that level. A tip is a red circle on the map and an entry under Rumours; in it stands a red lantern by a locker, crate, drums or a small shrine. Stop there and the part is the garage's. Fit up to three per car in Garage, Back room. They change the car as driven and its rating, but not what rivals, police and par times are measured by. Police notice the loud ones from further away, and fines are half as high again.
"Shake them" events now come in groups (2, 3 and 4): lose one and a hotter one follows from close behind, with road blocks from the third group on or at heat 4. A police car put out of it takes 4 s off the clock. Times are new; old medals stay, old times that cannot be beaten are dropped.
Rivals on the loop now collide with traffic and with each other (js/clash.js), slew, lose speed and get going again. Downtown has no races with rivals and traffic yet, and the pass duel has no other cars.
Checked: `tools/stash.mjs`, `tools/page/stash.js`, `tools/page/clash.js` (five races: 0 steps inside a car, before up to 61), police notice, state and soak, finds, slips, saves, styles, gps, quick; casual 0.0. The automatic driver, which does not try to hide, got away in some runs of shake1 and none of shake2 and shake3 (about half in the old ones). Difficulty and feel not judged by a person.

## Start-up and menus, one way in
- The logos cover the building of the whole campaign (`buildCampaign` in js/main.js) and the reading of the save. The account's copy is waited for (6 s) only after the building, so a busy phone is not taken for a silent account.
- The start screen shows the player's own car driving itself round the ring (js/title.js: `SPOTS`, `SHOTS`), with driver, chapter and car under the name. One press opens the campaign under the flash (`intro-go` in the press for the sound, `intro-cut`, `intro-over`). There is no title card any more.
- Casual drive and Save account are in the campaign's menu (hub, and the first car screen). A save code can be loaded while driving about, not in an event, a chase or a battle (`busy`). Title in the casual deck and Leave to title go to the start screen.
- The menus have one look, Living city (styles/city.css, always loaded). The other styles, their unlocks and pictures (art/ui) are gone; `style` in an old save is ignored.
- Checked: `tools/intro.mjs` (new and old player, phone both ways, desktop), saves, touch in both sizes, keys, lessons, tonight's list, police, class X; casual frames 0.0. Not checked: a real phone, how long the start takes there, sound of the first press.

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

## Tokyo Drift pack (task 22)
Hoshimi Parking, a parking garage with a spiral up five floors to an open roof, by a door on Showa-dori in Akihabara (stop at the marker, Enter). Five events: Five floors up, one long slide (chapter 2), a time trial down (4), and tandems with Nao (2), Kaoru on the pass (3) and Shin (4): follow a rival's slide closely, then lead. Crowds behind rails at drift2, city3 and the garage's drifts win up to a fifth of the event's fans for clean slides close by. None of the five is needed for the story.

| Check | Result |
|---|---|
| Walls, 520 throws at up to 280 km/h, both ways, three step sizes, twice | 80,604 steps, nobody out; one corner 12 cm deep for one step. R always puts the car right |
| Ten cameras, 22,920 places | None in a wall or floor, none outside the building |
| Tandem by automatic driver, stock cars | Good follower: gold in every event, in most cars. Hanging back or bumping: never gold |
| Events in the game | climb2 gold with 11,000 to 15,000 points (gold 7,000), down4 48.4 s (gold 51); on/off keys: gold up, silver in the tandem |
| Draw calls in the garage | 129 at most, 0.3 million triangles |
| Joined with task 20, against `main` | Casual 0.0, physics identical, the loop events (`events.js`) the same, story order and battle prizes the same. Pass events differ by tenths with traffic only: new objects use up random numbers |

Not checked by a person: how hard it is by hand (the automatic drivers slide far better than most people, so the drift medals may be too hard or too easy), the sound of the cheer, frame rate, real phones and gamepads. Royale, Raiden and Gekko are poor at following Shin when driven by the automatic driver.

## Next
The big map: docs/tasks/45-map-expansion.md, part A first. The owner gives it to another agent.

Tasks 7 to 15 (tracks A and B, the mountain pass, cabins and downtown shops), the police and the bar's story are built and joined, see their sections.

## Street races downtown
js/cityrace.js: four events against rivals on closed streets, optional like the rest. Ginza square (chapter 2, race, 4 laps), Lightning stairs (2, duel with Hideo), Outer streets (3, race), Switchbacks (4, duel with Emi). `tools/page/cityrace.js`: an automatic driver that keeps its line and ignores the others won 3 of 3, 3 of 3, 1 of 3 and 0 of 3. Against a clean lap alone the rivals are about as quick as those on the loop in the same chapter. Not judged by a person: the first two may be easy. A rival held against an inside corner can overlap a car driven into it for a moment.

## Less to draw in the campaign
js/lod.js, js/pack.js. Small unlit parts under a pixel are left out far away and in reflections, and the page no longer keeps a second copy of what is on the graphics card. Starts with the campaign; casual mode is drawn and kept as it always was. Triangles a frame, all passes: Roppongi 1.09 to 0.88 M, Chuo-dori 0.79 to 0.58 M, Shinjuku 1.42 to 1.24 M, bay and pass 2 to 6% less; draw calls the same. In 36 views at most 0.08% of the pixels change visibly. Not measured: frame rate on a real graphics card. The three loop districts are not packed, because that moved one casual pixel.

## Tonight's list
Three things a day from the player's local date (js/nightly.js, screens js/nightly-ui.js), one easy, one middling, one hard, 12 kinds, only what this save can do now. Pays 0.33, 0.5 and 0.75 of the chapter's shortest event; all three pay 0.15 more, growing to 0.35 over five days in a row. A half-done list is kept over midnight; a clock set back keeps the list. Saved as `state.nightly`, only once dealt. Not judged by a person: the targets, and whether it is worth doing.

## Messages and rematches
Rivals leave messages (js/messages.js, `state.mail`, only once there is one) after races, at least 6 km and 4 minutes of driving apart, and ask for up to three rematches each, made on the fly (`id: 'rematch-duel'`, `ev.mail` 1 to 3, never in EVENTS, no medal). A win pays 80%, 45% and 60% of a duel of their chapter; a loss costs nothing.
Automatic driver on a closed road: first about 75% won, second 35%, third 15% on the loop. `tools/page/rematch.js` drives Hideo, Gen (downtown) and Haruka (pass) over the real line: 4 of 5, 1 of 5, 0 of 5, mostly within 100 m. Known: a battle given up leaves no message.

## After the ending
Every event has a dawn target (暁, js/dawn.js) above gold, and each of the seven cars has four goals in the car book (愛車手帳, js/carbook.js, open from the start). All four put a brass frame on the rear plate, which can be switched off. Saved as `state.dawn` and `state.book`, only once there is something.
Dawn targets are set by `K` per type, and by `SET` for eight events where the drivers could not do that much. Not shown possible by the automatic drivers: boss2, boss3, race5, duel3, boss4 and final (win by 30 m) and shake1 (71 s). On a cleared road an average driver met 15 of 33 sampled, so tofu, city runs and shutdowns may be soft.

## Notes on events
Every event card says how often you tried, how often you left early, on which go the first medal and gold came, and how the last go went ("1.6 s off gold", place, car). Results say which try it was. Records has "Copy my event notes": all of it as plain text, to judge the difficulty by. Leaving in the first 10 s is not counted. Medals won before this have no notes. Money, fans and medals are untouched (`tools/notes.mjs` compares).

## Signs and glow downtown
Road boards are one painted picture each with larger names, still readable at 150 m where only the arrow was left before. Shop signs keep their lettering at 40 m, and Ginza and Akihabara no longer burn out: pixels that are pure white went from 0.94% to 0.04% of the stills on a clear night (`tools/page/legible.js`). Done in the downtown material only (`town: true` in kit.js, define `TOWN`); the loop districts and casual mode compile without it. Roppongi's walkers stay out of the picture of the barn find there (`hush` in finds.js). Shimmer (`tools/page/flicker.js`, 11 places): with the car standing about two fifths less, creeping the same in total, better at some places and worse at others (Akihabara, Jimbocho). Cost: four reads of the sign picture for each downtown pixel instead of one, not timed on a real graphics card.

## Joining tracks A and B, the police, the story and the pass
What only shows when they are together, and is fixed: a barn find or the ending cannot be used to get out of a chase, and no patrol drives through a reveal; police cars keep their own lamps, without the traffic indicators; the bar gets no shop building; ghosts follow the road's height and slope, and the gold one paces itself on the climb; on a closed loop the gold ghost takes the racing line. `tools/page/hills.js` and `tools/page/joined.js` check all of it.

## Gauges
Garage, Gauges: seven clusters (40,000 to 2,400,000 yen) besides the free standard one, five light colours, and four extras (shift light, boost gauge with peak hold, start-up sweep, speed chime). Bought once, fitted per car; a new car starts with those of the car you came in. Saved as `gauges` (owned) and `cars[id].gauge` (fitted), both checked on load. A cluster with a nitro bar replaces the separate one. Check with tools/gauges.mjs.

## GPS lines on the road
Garage, GPS: besides the free map, the road line (150,000 yen, a blue line in your lane, all the way) and the racing line (600,000 yen, the fastest way through each bend for the car as it is, yellow to ease off, red to brake from the speed it is doing). Bought once, fitted per car, saved with the gauges (`gauges`, `cars[id].gauge.gps`). They follow the destination on the map, or the way of an event or battle; with neither, facing the wrong way, in photo mode or in casual mode there is no line. The racing line uses the whole width only in events without traffic, otherwise it stays on our side.
js/racingline.js works the line out (data only, Node too), js/guide.js draws it.

| Check | Result |
|---|---|
| `tools/line.mjs` with Tsubame, Suisei and Gekko | All good: every event, 800 random routes each, no gap or kink. A driver who only obeys the colours stays within 2.3 m of the line, and is faster on nearly every event than one with the plain line |
| `tools/page/line.js` | All good: four drives through tunnels, forks and crossings on the line alone; when it shows and when not; stills looked at |
| `tools/gauges.mjs` money, shop, gps (1280x720, 390x844) | All good: buying, too dear, fitting, reloading, broken saves |
| `tools/check.sh` in parts, `net`, `gps`, `racemap`, `styles` | Pass. Physics identical, casual mode 0.0 against `main` |

Joined with the hidden parts: the racing line counts them, bald slicks in the rain too (`MODS=slicks`).

Laying more of the line takes 5 to 20 ms in Node, once every 340 m or so. Not judged by a person: whether that is ever felt, how braking on red feels, the brightness on a real screen, frame rate on a phone, whether the prices are right.

## Changing nights
Task 11, js/nights.js. A campaign session picks clear (half the time), heavy rain, fog or 4 a.m.; after 15 to 20 minutes of driving it changes, about 170 m inside a tunnel (never downtown, which has none, and never during a lesson). One line names the night, the pause menu shows a small mark, Settings can keep every night clear (`nights: {off: true}` in the save, only while off). Events, shops, the title and casual mode are clear; `events.js` gives the same 24 results on every night, casual frames are identical to `main`.
Rain: wet grip, longer streaks, deeper puddles, darker sky, far thunder with a soft patch of light (none with reduced motion). Fog: about 120 m, a glow round each lamp, far lights lost. 4 a.m.: traffic 0.15 instead of 0.8 (about 2 cars instead of 10), some signs and windows dark, blue at the horizon. Bonuses are 40% on top: fans for slides and near misses (rain), for Flat out or a chain banked after 30 s without a touch (fog), money for speed traps and for time trials started from the road (4 a.m.).
In ten simulated minutes (`tools/page/nightpay.js`) the bonus made the same drive pay at most 1.40x money and 1.29x fans. Raw totals differ more at 4 a.m. because an empty road means about half as far again and more speed traps reached.
Not judged by a person: how often nights feel right, sounds, frame rate of the fog halos on real hardware.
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
   - menu.js: `createTuner(kit)` for the setup screen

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
Downtown: three corner designs per quarter repeat, the narrow upright signs are only readable up to about 40 m, parked taxis and bicycles are simple.
Lifting off the gas alone does not start a slide at the default setup (it would change today's handling).
Traffic cars overlap each other now and then in long drives. `events.js` draws its random numbers after the cars are made, and three.js uses `Math.random` for the id of every object: adding or removing one mesh can shift rival times with no change in behaviour.

## Ghost races (task 10)
Every finished time trial and city time run leaves a ghost: a see-through copy of the car that drove it, with the gap in seconds beside the clock, "Ghost: ..." and a switch on the event card, and "Beaten by" or "behind" on the result. All in js/ghost.js. Ghosts are in localStorage `mayonaka.ghosts` (switch in `mayonaka.ghost`), at most 60,000 characters, oldest out first, never in the campaign save. Stored points are chosen at the finish so that the curve stays within 0.3 m of a 20 Hz recording (not a fixed 5 a second). js/fleet.js gained `spare: true`, so the ghost's car leaves the game's own caches as they were.

| Check | Result |
|---|---|
| All 10 timed events (the three closed courses too) replayed against where the car was, 60 frames a second | Worst 0.33 m, 3.4 degrees; no jump at any road change or tunnel |
| `tools/ghost.mjs`: downtown corners, crossings, tunnels, hits, spins, recover | Worst 0.28 m |
| Size | 417 to 2407 characters an event (the longest is two laps, 339 s) |
| `tools/page/events.js` against `main`, recording, and with ghosts replaying (`ghost-events.js`) | All 24 the same |
| Gap against the first run's own clock at the same place | Loop 0.02 s, city 0.29 s |

Gold ghosts (js/goldghost.js): every timed event also has a gold-tinted car that finishes at the gold time for your class. It is worked out at the start and never stored. The event card picks Your best, Gold or Off (localStorage `mayonaka.ghost.pick`; Off is still `mayonaka.ghost`). The default is your best once you have one, gold until then. On the loop it keeps to our side of the road, and in fast classes runs up to 13% quicker than its simulated profile. Checked by `tools/ghost.mjs` and `tools/page/gold.js`. If a stored run is damaged in its points only, the card still offers it but the gold car drives.
Nobody has judged by hand how the ghost looks in motion, how it fades, or whether the city gap reads well when you take another way than the ghost did.

## Barn finds
Six cars under sheets, one each in Roppongi (s759), Jimbocho (hibiya s1290), Ginza (harumi s624), Tokyo Bay (s530), Shinjuku (s1130) and Akihabara (yasukuni s1278). Campaign only.
- A rumour (two lines and a picture, then on the map as a circle about 400 m wide, and under Rumours in the menu) comes from events won, kilometres driven, bosses beaten and shop visits, at least 32 km after the last. In `tools/finds.mjs`'s average player: minutes 8, 28, 48, 68, 88, 108.
- Stop beside the lit shutter (kerb side, or press the prompt): a short scene, skippable with Enter, Esc, Space, tap or a gamepad button. The car is towed to Night Owl Tuning.
- Restoring is clean, body, engine, paint: 8, 17, 20 and 10 per cent of the model's price (55 in all). The car is yours after the fourth step.
- A found car is its own car (`find-<model>`), beside the model: its own colour, wheels, cabin light and one or two parts fitted. `modelOf(id)` gives the model; anything that moves cars between owners must move or delete `finds.at` with it, or the car is given back on the next load.
- Save: one field, `finds: { at: {id: 0 heard, 1 found .. 5 done}, visits, km }`. An old save gets an empty one.
- Not checked by a person: how the scene and the sounds feel on real hardware, frame rate, touch on a real phone, a real gamepad.

## Track B joined
Ghosts, nights and barn finds merged over `main` at 881e903. Two faults showed only once they were together, both fixed: a best time set in a found car had no ghost (now drawn as its model), and stopping at a find dropped tonight's weather before the fade (the night now stays through the scene).

| Check on the joined build | Result |
|---|---|
| `tools/page/ghost-events.js` against `main`'s `events.js` | All 24 loop events the same, with ghosts replaying |
| `tools/page/together.js`: finds on rainy, foggy and 4 a.m. nights, time trials from them | Pass |
| `check.sh` quick, keys and casual | Pass; physics identical, casual difference 0.0 on 18 frames |
| `nights`, `nightpay`, `finds`, `ghost`, `ghost-edges`, `errands`, `forks`, `routes`, `gps`, `soak` both ways, `city.mjs`; `shutdown` the same as `main`; all 8 duel rules | Pass |
| Money at 4 a.m. | The bonus is 1.40x. The same ten minutes at full speed paid 4.3x a clear night in all: an empty road reaches more speed traps, which pay once per star, so it comes sooner and is not extra |

Known: a passer-by can walk through the Roppongi reveal. Raise `PHYSICS` in js/ghost.js whenever the driving changes, or old ghosts will be unfair.

## Door mirrors and the gauges in the car
js/mirrors.js: seven shapes of door mirror. The glass reflects what is round the car (the live reflections the paint uses); from the driver's seat it looks up the road behind in the picture already drawn for the rear-view mirror, so no view is drawn twice. Rivals and ghosts have a light version. The six traffic models have glass at the end of their mesh (`pane` in cars.js), left out by draw range in casual mode. The casual coupe keeps its first mirrors (`h.campaign`).
js/cockpit.js: the dashboard shows the cluster fitted in the garage, from the same canvas as the one on the road. Boost gauge and shift light stand beside it. With the standard cluster, and in casual mode, the car keeps the display it was built with.
Also fixed: the Gekko's wheel arch stuck up through its bonnet.

| Check | Result |
|---|---|
| Casual coupe and six traffic models against `main` (881e903) | Every drawn triangle the same; `check.sh casual` 0.0 on 18 frames |
| `tools/page/mirrors.js`: every cluster on every car, change of car, standard again, back to casual | Pass |
| `check.sh` quick and keys, `gauges.mjs` money and look, `hull`, `finds` | Pass; physics and hitboxes the same |

## Pop-up lamps and traffic signals
Tsubame and Kagero have modelled pop-up lamps (js/popups.js): lid along the bonnet, housing, reflector, lens, dark well. Downtown traffic indicates from 42 m or 3 s before a turn until it is through (`indicatorOf` in js/city.js only reads). Campaign traffic shows hazard lights when hit hard and stopped, and brake lamps while it stands in a queue. Loop traffic never changes lane, so it has no turn signals. Casual mode draws none of the new parts.
`tools/page/signals.js`: 80 turns, every one signalled on the correct side, none when going straight. The city's traffic drives exactly as before (`tools/city.mjs`). Nobody has seen the flashing or the lids moving in real time.

## Shops downtown
Two garages (Akihabara on Yasukuni-dori, Shimbashi on Harumi-dori) and a dealer (Ginza on Chuo-dori): `SHOPS` entries with `road`. A garage opens the workshop as any garage does; the Ginza dealer is its own showroom (`camp.stop`). Leaving puts you back where you stopped, facing the same way. The farthest point downtown is 714 m by road from a garage.

## Interiors
Each campaign car has its own cabin (js/interiors.js): dash, hood over the gauges, wheel, centre stack, console, seats, door cards and small things of its owner. The dashboard cluster and shift light follow each hood. The hoods still hide the top 11 to 24 % of the tallest clusters (25 % before). Rivals and casual mode are unchanged.

## Speed test and picture quality
Speed test (deck, or `?speed` in the address): six scenes in about 45 s, then a card with figures to copy. Use it to judge real machines: nothing here has been seen running on a graphics card. Quality is Auto (steps down, and now up again), High or Low, with a battery saver at 30 frames a second, stored in `mayonaka.quality`. Campaign has two more levels, 4 and 5; casual keeps its four. A phone that holds pages at 30 to save power keeps its good picture. On a busy machine `tools/keys.mjs` and the saves run out of time: `SLOW=6 tools/check.sh keys`.

## Chapter 5 and the ending
Chapter 5 has seven events: the finale, unchanged, and six beside it (flag `beside`) that are not needed for it: a race with old rivals, a duel with Gen, a drift in the rain, a last tofu run, a lap of the closed loop and a run through closed streets. Targets were set with the automatic driver; no person has judged them. After the first finale win the ending plays (about 64 s, any key skips it); saves that had already won find it in the menu. `state.ending`: 0 not offered, 1 offered, 2 watched. Such a save now shows 1 of 7 events in chapter 5 instead of 1 of 1.
