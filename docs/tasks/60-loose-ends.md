# Tasks 60 to 63: what was left out

The owner said yes to these on 1 January 2027, with agents that cost little.

## Rules for all four
- docs/tasks/agents.md rules 2, 3, 4, 8, 9 and 10 hold. CLAUDE.md is short now: grep docs/ref for your files before you edit.
- **Read little.** Grep, then read a range of at most 150 lines. Never open STATE.md, js/career.js, js/campaign.js, js/main.js or js/menu.js whole. Cut long test output with `| tail -20 | cut -c1-200`.
- **Test little, but honestly.** Your own test, `tools/check.sh quick`, and what your part names below. The full run is done once, after everything is joined. Never weaken a test or a limit. Say what you did not run.
- A command that takes more than a minute goes in the background or is split into parts side by side: two at most, because others use the same four cores. One browser at a time. Stop only what you started.
- Stills: few, looked at once at 1280x720, and at 390x844 if HUD or menus changed.
- Casual mode, existing events, prices, times and handling stay as they are.
- At the end: prettier on your files, `node tools/preload.mjs write` if a file was added, `python3 tools/glyphs.py` prints nothing, commit, and `docs/reports/NN.md` (one page: what it does, numbers, lines for docs/ref, what nobody checked). Your final message: under 200 words.

## 60 The driving line on the new roads
Owns js/racingline.js, js/leadline.js. `node tools/line.mjs` (`IDS=kuro1,kuro3`) ends with 14 wrong, `node tools/leadline.mjs SEED=1` with 3.
- `kuro1` racing line: Tsubame and Suisei 12 m outside at about s 4200 and never arrive; Gekko 3.59 m at 6228. `kuro3`: Gekko 2.34 m at 3285. Look first at snow (`road.snow(s)`), steep descents and hairpins in `pace` and `advise`.
- `shonan1` lane guide: Gekko 2.36 m inside at 2149.
- Shibuya 1, 3, 4, 5, 6 and Asakusa 3 to 6: the racing line 0.10 m outside its room, all the same size, so one cause.
- leadline: a line 1.59 m over an edge, and `daikoku` does 20 of 24 turns in one sweep.
Done when both end with nothing wrong, leadline with seeds 1, 2 and 3 (side by side), the other events' times within 1 % of today, and `node tools/gymkhana.mjs` and `node tools/line.mjs grip` pass.

## 61 Two night cups on the big map
Owns js/cups.js, js/cups-ui.js, cups.css, tools/cups.mjs, tools/page/cups.js. Today's five never leave the ring, downtown, the pass and the garage. Add two at the end of `CUPS`:
- **Old town cup** (下町杯), chapter 4, class B: Shibuya, Asakusa, and one downtown street round.
- **Snow and sea cup** (雪と海の杯), chapter 5, class A: the Shonan coast, Mt Kurokami up, Mt Kurokami down. Needs no finale.
Rounds out there are against the clock (`timed`), because js/campaign.js has no rivals on far roads. Take start, goal, length and direction from the existing time events there (grep `shibuya1`, `asakusa1`, `shonan1`, `kuro1` in js/career.js). `clockOf`, `FORM`, `says`, the little road pictures (js/cups-ui.js about line 149 to 200), the save (`cleanCup` must accept and refuse as before) and the cup on the shelf need to know the new kinds. Far rounds must build their place behind the fade before the start and work after a reload in the middle of a cup. An older save must load unchanged.
Done when `node tools/cups.mjs` passes with cases for both, `page/cups.js PART=flow` and `PART=rate CUPS=` pass for both (an average driver should win about a third to two thirds of them), and stills of the menu, a start line in each new place and the shelf look right.

## 62 Over the top
Owns js/passchase.js, tools/hotrace.mjs, tools/page/passchase.js, and small hooks in js/hotrace.js. Chapter 5, one new event `hot8` on Tsukimi Pass. First read docs/reports/54g.md (110 lines).
You race two rivals from the foot up to the lookout, turn round in the car park, and come down again to the tunnel, with the police joining at the top. If turning rivals round cannot be made safe, build the nearest thing that works, for example rivals who start at the lookout and a race down with both sides in it, and say so. Free roam on the pass stays without police. `tools/hotrace.mjs` says "first `hot` race" rules; `e.hot && !e.hot.hill` means the six old races. Road is 5 m a side with one lane each way: a car that stands must never shut it. A new number that changes the drive goes on Rewind's tape (`OWN`). Use class A or S and `late`, `beside` as its neighbours have; pay above `hot7`.
Done when `node tools/hotrace.mjs` passes, `page/passchase.js` (all arguments) gives the average driver a win in a third to two thirds of 20 goes with nobody off the road, in a wall or stuck, `hot7` has the same numbers as before, `page/passpolice.js` still finds nobody in free roam, and `page/rewind.js PART=exact` passes for it.

## 63 The grand loop
After 60 to 62 are joined. One event `loop1`, chapter 5: Tokyo Bay, Wangan, Shonan coast, Mt Kurokami, Tama valley, Chuo Expressway, Shinjuku, and on to the start, about 47 km. Read docs/reports/45j.md lines 90 to 100 for what it needs: gates open in this event alone, places built during it, distance across worlds, medal times from a route over far roads, what happens after a crash, nothing counted twice. New code in js/grandloop.js, small hooks elsewhere. No rivals, light traffic, no police. Checkpoints at each change of place with the split time; the results list the splits.

## 65 The fan club
The owner's words: "can we add smth to do with fans?" Today fans are won nearly everywhere and do nothing but open five boss races (28,000 is the most asked for). Make them something you see and use. They are never spent and never lost. New files js/fanclub.js (data and rules, pure, Node) and js/fanclub-ui.js (`camp.fanclub`), fanclub.css, tools/fanclub.mjs, tools/page/fanclub.js.
- **Levels** of the club (ファンクラブ), about seven, by fans: from 1,000 to 250,000. Each has a short name and brings one thing. A card once when a level is reached, in free roam only. An old save that is past several levels is told once, not seven times.
- **Fans at the kerb.** From level 1 small groups (three to six) stand at a few places a night, more with higher levels, phones up, with a banner in your car's paint. Slide cleanly past or sound the horn (`horn` in js/keys.js) near them: they cheer and you win a few fans, once per group a night. Use `figures` of js/crowd.js. Ring and downtown only. 30 m clear of every marker, find, cat, zone gate, station, hiding place and taxi place: have tools/fanclub.mjs prove it from the data.
- **Requests.** One at a time a fan asks for something ("My sister has never seen a real drift. Slide past the Ginza crossing for her."), about eight kinds built on what the campaign already counts (slides, near misses, a clean event, a medal in a given car group). Each pays fans and a little money once; a new one comes after some minutes or the next night.
- **Sponsors.** From a middle level three invented firms offer a deal, one at a time: a goal over several events, a fixed sum when it is done, and their sticker for the paint shop if that is simple (see `prize` in js/stickers.js and docs/ref/bites/police.md). Never a per cent on existing pay.
- **Page** "Fan club" under Records or the pause menu, whichever has room: level, what the next one brings, request, sponsor. Styles with `var(--ui-...)` as its neighbours have.
- Limits: nothing during events, chases, lessons or menus (`camp.idle`); no chance drawn inside `camp.traffic`; people built once with `aside()`, pooled, no cost with nobody near; fans won on the road go through `camp.rewind.bank`; the save field is cleaned on load and absent until used; not in casual mode.
Done when `node tools/fanclub.mjs` passes (levels, places, requests, sponsors, broken and old saves, nothing paid twice), the page test does a group, a request and a deal in the game, and stills of a group by night and the page (1280x720 and 390x844) look first-rate.
