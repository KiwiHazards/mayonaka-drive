# Tasks 20 to 54: start here

Plans for the next features, taken from the best racing games and some that are new. Read this page, then CLAUDE.md and STATE.md, then one brief. One task at a time, one branch and one pull request for each.

| Task | What | Size | Track |
|---|---|---|---|
| 20 | [2 Fast 2 Furious pack](20-fast-pack.md) | big | done |
| 21 | [Hot pursuit pack](21-hot-pursuit.md) | big | done |
| 22 | [Tokyo Drift pack](22-tokyo-drift.md) | big | done |
| 23 | [The city plays along](23-city-plays-along.md) | big | done |
| 24 | [Last train](24-last-train.md) | medium | done |
| 25 | [Night taxi](25-night-taxi.md) | medium | done |
| 26 | [Lights out](26-lights-out.md) | medium | done |
| 27 | [Your car remembers](27-car-remembers.md) | medium | done |
| 28 | [A rival who learns you](28-mystery-rival.md) | medium | done |
| 29 | [Follow the sound](29-follow-the-sound.md) | medium | done |
| 30 | [Rewind](30-rewind.md) | medium | done |
| 31 | [Seasons](31-seasons.md) | big | done |
| 32 | [Custom paint](32-paint-shop.md) | big | done |
| 33 | [Friend ghosts](33-friend-ghosts.md) | small | not wanted |
| 34 | [Takedowns](34-takedowns.md) | small | done |
| 35 | [Pick your own way](35-free-routes.md) | big | done |
| 36 | [The gutter trick](36-gutter-trick.md) | small | done |
| 37 | [Jump into traffic](37-jump-in.md) | big | done |
| 38 | [Slide boost](38-slide-boost.md) | small | done |
| 39 | [Film replays](39-replays.md) | big | done |
| 40 | [Racing online](40-online-races.md) | very big | not wanted |
| 41 | [Radio stations and music panel](41-radio.md) | big | done |
| 42 | [One save on every device](42-save-sync.md) | medium | done |
| 43 | [Choose your own keys](43-keys.md) | small | done |
| 44 | [A second car meet](44-second-meet.md) | medium | done |
| 45 | [The big map](45-map-expansion.md) | very big, in nine parts | part A built in part (docs/reports/45a.md: the Chuo Expressway, 6 km), part C built (docs/reports/45c.md: the Wangan line, 14.5 km), part D built (docs/reports/45d.md: Daikoku pier, the port as one road and not a net), part G built (docs/reports/45g.md: the Tama valley, 13.5 km), part I built (docs/reports/45i.md: the Shonan coast, 7.8 km), part H built (docs/reports/45h.md: Mt Kurokami, 9.0 km), part E built (docs/reports/45e.md: Shibuya and Harajuku, 6.7 km, as one road and not a net), mountain and coast joined (docs/reports/45j.md), so the large loop of 47 km can be driven both ways round, part B built (docs/reports/45b.md: hills on four downtown streets, 7.5 m at most and not 14), part F built (docs/reports/45f.md: Asakusa and the river, 5.4 km, in from Harumi-dori). All nine parts are built; the large loop as one long event is not |
| 46 | [The second-hand lot: three new cars](46-used-lot.md) | big | done |
| 47 | [Driving school](47-driving-school.md) | big | done |
| 48 | [Speed zones and drift zones](48-zones.md) | medium | done |
| 49 | [The stamp book](49-stamp-book.md) | medium | done |
| 50 | [Lucky cats](50-lucky-cats.md) | small | done |
| 51 | [Night cups](51-night-cups.md) | big | done |
| 52 | [Test drives, the dyno, selling a car](52-test-drive.md) | medium | done |
| 53 | [The car plan](53-car-plan.md) | very big, in six parts | built, all six parts (docs/reports/53a.md to 53f.md) |
| 54 | [Hot pursuit, the second pack](54-hot-pursuit-2.md) | very big, in seven parts | parts A to G built (docs/reports/54a.md to 54g.md; of part E the tight ways and of part G the race over the top are left out) |

**Being built now (December 2026):** the owner asked for all of them except 33 and 40, and for no work on gamepads beyond keeping what works. Agents follow [agents.md](agents.md); order: 41, 42, 30, 25, then 23, 39, 34, 24, 32, 27, then 28, 35, 31, 36, 38, then 37, 29, 43, 44.

Two people can work at once: track A is mostly rivals, police and driving, track B is mostly places, looks and sound. Suggested order for A: 21, 26, 30, 25, then the rest. For B: 23, 24, 22, 33, then the rest. Before starting, look at the open pull requests, so that nothing is built twice.

## To begin
Tell your assistant: "Read docs/tasks/19-start-here.md in KiwiHazards/mayonaka-drive and do task 21" (or another number).

```bash
git fetch origin main
```
```bash
git switch -c task-21-hot-pursuit origin/main
```

## What the owner has decided
- Casual mode never changes: not a pixel, not a sound. Everything here is for the campaign.
- Very little on the screen while driving, like other racing games. **On a phone nothing may cover the middle of the road**: messages and points are plain bright text at the right, under the speed. The drift gauge stays hidden there.
- No health or spirit bars. A duel is won on the road. Bosses never crash.
- Signs and lamps never flash at random. No barriers inside tunnels.
- Events should be fun and possible first, then hard. The tofu runs were once impossible, and the first Shake them too easy.
- Look and sound: jazz, late night, Tokyo, high quality pixel art.

## Rules for all of them
- Only add. Existing events, prices, rewards, times and their order stay as they are. New events go at the end of `EVENTS`, are never needed for the story, and pay no less than the cheapest event of their chapter.
- The feature lives in its own files. Shared files (campaign.js, main.js, menu.js, career.js) get small hooks, with nothing moved or reformatted.
- Only one activity at a time in free roam. Nothing starts during an event, a chase, a lesson or a menu.
- Keyboard, touch and gamepad, at 1280x720, 390x844 and 844x390. A new phone button needs a very good reason: reuse one that has no meaning at that moment.
- Must stay smooth on an iPhone: nothing made per frame, cars from a pool, no cost while it is not in use.
- New save fields are checked on load, small, and left out until there is something in them. A broken one never costs a player anything.
- Only invented names and brands. Plain, short words in sentence case, small Japanese accents, no long dashes. New Japanese characters: tools/glyphs.py.
- After adding a file in js/: `node tools/preload.mjs write`. Two or three lines in How to play (js/lessons.js).

## Handing it over
1. `tools/check.sh quick`, `tools/check.sh keys`, `tools/touch.mjs` in both phone sizes and `tools/check.sh casual BASE` pass, with your own test added to docs/ref/tools.md.
2. Pictures of it on desktop and phone, looked at.
3. A short section in STATE.md: what it does, what was checked with numbers, what nobody has checked. Feel, sound and frame rate cannot be judged in a headless browser.
4. A pull request. Do not push to `main`: it is the live website. The owner's session merges, puts it live and updates the artifact.
