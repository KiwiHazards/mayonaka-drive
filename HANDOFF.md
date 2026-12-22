# Handoff

## The request being worked on
The owner's words: "Keeping what we have now can we add a more advanced drift tuner and mechanic allowing more precision, add more sections of the map to make it an interconnected grid, and make an interactive minimap/guidance gps. use sonnet agents for these tasks since they already have stuff to go off".

Work stopped before any of it was built because the usage limit was close. Standing preferences from the same person: keep casual mode as it is, aim for "Forza Horizon level", optimise usage, use Sonnet agents for these tasks with well-scoped briefs, show screenshots of progress.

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

Tasks 1, 3 and 4 are done on `claude/modest-cannon-52gq4z` (see STATE.md). Left: 2, 5, 6.

## Putting downtown in the game (rest of task 2)
Start from that branch; it already has `js/net.js`. Keep net.js the only source of roads, names and signals: grid.js reads `ROADS`, `JUNCTIONS`, `DOWN`, `quarter` and `signal` from it.
`js/districts/downtown.js` only has to join the parts, as `tools/downtown.html` does:
```js
const grid = makeGrid(), lights = [], a = makeLayer(lights, { atlas: 1024 }), b = makeLayer(lights, { atlas: 2048 });
const streets = buildStreets(a, grid), blocks = buildBlocks(b, grid.BLOCKS, grid); a.finish(); b.finish();
// each frame: a.hide(cam.position); b.hide(cam.position); streets.update(dt, t, info); blocks.update(dt, t, info)  info: {x, z, a, rain, beat, cam}
// mirror: pipe.render(..., { roads: streets.roads })   sky, haze, light: LOOK in grid.js
```
- `lights` have x, y, z and no s: `pickLights` needs its search by position.
- Tunnel forks: `buildFork(path, at, {toward, left, right})` in forks.js draws them. Placing them in every tunnel and colliding with them is still to do.
- See it without the game: `node tools/downtown.mjs OUT '[{"x":117.9,"z":200,"a":0}]'`, or open `/tools/downtown.html?walk`.

## How to run a task
```bash
git worktree add ../mayonaka-drift -b drift-tuner && cd ../mayonaka-drift && python3 -m http.server 8141
```
Give the agent the brief, CLAUDE.md, and that folder and port. It commits on its branch and reports: what exists, test numbers, what is untested. Then merge, run `tools/check.sh all /tmp/base` (made with `git worktree add /tmp/base 28e5ac2`, the live build), and update STATE.md.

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
