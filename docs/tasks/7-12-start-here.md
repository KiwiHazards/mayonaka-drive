# Tasks 7 to 12: start here

Six new campaign features, split between two people working at the same time. Each has its own brief in this folder. Read this page, then CLAUDE.md and STATE.md, then your brief. Do one task at a time, in the order given.

| Track | Order | Mostly touches |
|---|---|---|
| A, rivals | [7 Highway battles](7-highway-battles.md), [8 Car meets](8-car-meets.md), [9 Pink slips](9-pink-slips.md) | new js/battle.js, js/meet.js, js/slips.js |
| B, the city | [10 Ghost races](10-ghost-races.md), [11 Changing nights](11-changing-nights.md), [12 Barn finds](12-barn-finds.md) | new js/ghost.js, js/nights.js, js/finds.js |

A builds on itself: meets hand out battles, and pink slips are arranged at meets. B's three do not depend on each other.

## To begin
Tell your assistant: "Read docs/tasks/7-12-start-here.md in KiwiHazards/mayonaka-drive and do track A" (or B).

```bash
git fetch origin main
```
```bash
git switch -c track-a-highway-battles origin/main
```
Use one branch per task: `track-a-<task>` or `track-b-<task>`. If your tool insists on its own branch prefix, keep that and put the task name after it.

## Being built already: do not start these
These are on their own branches and will arrive in `main` while you work. They are not on GitHub until then.

| What | Will bring | So |
|---|---|---|
| Police | js/pursuit.js (a driver for one hostile car on any road), js/police.js, chases in free roam | Nothing of yours may start during a chase. Write one function that says whether something may start, so a police check is one line later |
| Yakuza story | js/story.js, js/jobs.js, a jazz bar, jobs, scenes with portraits | Leave story and jobs alone |
| Mountain pass | A narrow mountain road as a new world, `di` 4, with its own width: [13](13-mountain-pass.md) | Do not count on roads being `di` 0 to 3 or 7.6 m wide |
| Steady signs | Signs stop flashing: js/kit.js, js/districts | Leave sign materials alone |

Already in `main`: the gauge shop (js/gauges.js), calmer tofu runs, tunnel forks without barriers, and street shutdowns (`closed: true` on an event, js/shutdown.js).

Fetch `main` before each task and once more before you hand it over, and merge it into your branch yourself. If js/pursuit.js is there, use it. Do not write a second one.

## Rules for all six
- CLAUDE.md's rules come first. Casual mode must not change at all. Existing events, prices, rewards, unlocks and their order stay as they are: only add.
- Put your feature in its own new file. In the shared files (js/campaign.js, js/main.js, js/menu.js, js/career.js, js/lessons.js) add small, local hooks and do not reformat or move anything.
- Never run while an event, a lesson, a menu, a shop or photo mode is on. Only one activity at a time in free roam.
- The driving screen is minimal: show only what matters now, in one compact element, and only while it matters. No health or spirit bars. The owner had one removed: a race is won on the road.
- Opponents are real cars: they collide by js/crash.js, get held up by traffic and obey their own engine and tyres.
- Saves: new state lives in `Career` (js/career.js) and is checked on load. A save without your field loads exactly as before. Bad data never costs a player money, a car or a medal. Keep it small: the whole save is copied to the cloud.
- Everything works by keyboard, touch and gamepad, at 1280x720, 390x844 and 844x390.
- No allocation per frame, cars from a pool, no cost while the feature is not in use.
- Add two or three lines to How to play in js/lessons.js.

## Handing it over
1. `tools/check.sh quick /tmp/base`, `tools/check.sh keys` and `tools/check.sh casual /tmp/base` pass. The comment in the script says how to make `/tmp/base`.
2. Your own test script is in tools/ with a line in CLAUDE.md's table, and you have looked at screenshots on desktop and phone.
3. A short section in STATE.md: what it does, what was checked with numbers, what nobody has checked. Feel, sound and real frame rate cannot be judged in a headless browser: say so.
4. Push your branch. Do not push to `main`, and do not try to update the playable artifact: it belongs to another account, which merges the branches and updates it.
