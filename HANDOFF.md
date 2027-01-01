# Handoff

**New work, December 2026:** tasks 7 to 15 are built, and with them gold ghosts, door mirrors, cabins, lamps and indicators, downtown shops, a speed test, chapter 5 beside the finale and an ending. See STATE.md for each. Four street races and duels put rivals downtown. Tasks 16 (tonight's list), 17 (messages from rivals and rematches), 18 (after the ending) and notes on every event are built too.

**Next:** tasks 20, 21, 22 and 26 (fast pack, hot pursuit, Tokyo Drift, lights out) are built, see STATE.md. The rest of tasks 23 to 40 are planned, start at docs/tasks/19-start-here.md.

## The request being worked on
The owner's words: "Keeping what we have now can we add a more advanced drift tuner and mechanic allowing more precision, add more sections of the map to make it an interconnected grid, and make an interactive minimap/guidance gps. use sonnet agents for these tasks since they already have stuff to go off".

Work stopped before any of it was built because the usage limit was close. Standing preferences from the same person: casual mode is legacy and needs no more care (1 January 2027), aim for "Forza Horizon level", optimise usage, use Sonnet agents for these tasks with well-scoped briefs, show screenshots of progress.

## Tasks, in order
| # | Task | Brief | Needs | Owns |
|---|---|---|---|---|
| 1 | Drift tuner, mechanic, precise drifting | docs/tasks/1-drift-tuner.md | nothing | js/drive.js, js/setup.js, js/drift.js, js/tuner.js, tuner.css, setup parts of js/career.js |
| 2 | Road network: junctions, tunnel forks, plan coordinates | docs/tasks/2-road-network.md | nothing | js/net.js, js/campaign.js, js/main.js, js/cams.js, a plain js/districts/downtown.js |
| 3 | Streets of the new grid | docs/tasks/3-streets.md | 2 | js/districts/downtown.js, js/districts/junction.js |
| 4 | City blocks, four quarters | docs/tasks/4-blocks.md | 2 | js/districts/blocks.js |
| 5 | Interactive map and GPS | docs/tasks/5-gps.md | 2 | js/gps.js, gps.css, map parts of js/menu.js |
| 6 | Put together, balance, check, make live | below | 1 to 5 | everything |

1 and 2 can run side by side. After 2, tasks 3, 4 and 5 can run side by side. If usage is short, do one at a time: 1 is useful alone and can go live alone.
Task 2 is the hard one and touches shared files, so one agent should do it alone. The others own separate files on purpose.

Tasks 1 to 6 are built, checked and in `main` (see STATE.md). Left: update the artifact, step 4 of task 6 below. The artifact belongs to the account that made it; another account's Claude gets "not found" for it.

## Ideas for later
- Difficulty needs a person: Records has "Copy my event notes". Try the dawn targets no automatic driver reached (list in STATE.md) and change `K` and `SET` in js/dawn.js.
- The renderer's gains (STATE.md) are counted, not timed: nobody has measured frame rate on a real graphics card since.
- Rivals downtown in traffic: js/cityrace.js only runs closed courses.
- If frame rate is poor on real hardware, start with downtown: `tools/page/passes.js` shows draw calls by pass.

## How to run a task
```bash
git worktree add ../mayonaka-drift -b drift-tuner && cd ../mayonaka-drift && python3 -m http.server 8141
```
Give the agent the brief, CLAUDE.md, and that folder and port. It commits on its branch and reports: what exists, test numbers, what is untested. Then merge, run `tools/check.sh all /tmp/base` (made with `git worktree add /tmp/base 994f8cb`, the live build), and update STATE.md.

## Task 6: finish and make live
1. Hide or finish anything that still says "Coming soon".
2. Add life to the grid: speed traps, and runs with a destination instead of a fixed route ("get to X by any road", types time and tofu) guided by the GPS, plus one drift run. Do not change the 24 existing events. Races with rivals stay on the loop unless task 2 leaves an easy way to route them.
3. `tools/check.sh all /tmp/base`, then `tools/screens.mjs` at 1280x720 and 390x844, then a soak through every junction and fork both ways.
4. Update the artifact in STATE.md. Only the owner's Claude can do it (claude-artifacts tools). Order: `get_artifact` for the live version, `list_files`, then `publish_files` with that version as `base_version`, files at the same relative paths. Send index.html, *.css, thumb.png, js/** and vendor/** (vendor is unchanged, so it can be left out). Leave out cars-stub.js, districts/stub.js, 2d-prototype, tools, docs and *.md. The `db` and `user` capabilities are already declared and carry over. Then write the new version and its commit hash in STATE.md (tags cannot be pushed from Claude's cloud container).
5. Say "updated the artifact" to the owner, never "published". Show screenshots and list honestly what nobody has tested.

## Decisions already made
- "Drift tuner and mechanic" is read as three things: a fine setup sheet, a mechanic character who reads your driving and suggests exact changes, and more precise drift controls. Default setup must stay bit-identical to today.
- The new area is a real street grid with junctions, in the middle of the existing loop, not a fourth stretch of loop.
- The map and GPS share one flat plan of the whole city, so nothing jumps when a district is swapped inside a tunnel.
