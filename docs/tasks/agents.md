# For every agent building one of tasks 23 to 52

You work alone in your own git worktree, on your own branch. Others build other tasks at the same time and one session joins them, so small hooks matter more than elegance.

1. Read CLAUDE.md, docs/tasks/19-start-here.md, your brief, and in STATE.md only the sections that concern you (`grep -n '^## ' STATE.md`). The big files: grep, then read a range.
2. Stay in your worktree: every path you edit is absolute and begins with it, every command begins with `cd` to it. Scratch files go in its `tools/out`, never in a folder shared with others. Never touch another one, `main`, or the remote: do not push, do not open a pull request, do not use GitHub. Commit on your branch as you go, and always before you stop.
3. Shared files (campaign.js, main.js, menu.js, career.js, index.html, lessons.js) get small hooks. Nothing there is moved, renamed or reformatted.
4. Do not edit STATE.md, CLAUDE.md, HANDOFF.md or 19-start-here.md, they would clash. Write `docs/reports/NN.md` instead, with: the section for STATE.md; the lines for CLAUDE.md's tool table, code map and "Things that bite"; what nobody has checked.
5. The machine has four cores for all of you. Use the port you were given (`PORT=... tools/check.sh ...` also takes the one after it), run one browser at a time, and use `SLOW=5` when things time out. Stop only servers you started, by their process id.
6. Before the last commit: `npx prettier@3 --write` on the js and css files you changed only, `node tools/preload.mjs write` if a file was added, `python3 tools/glyphs.py` prints nothing, `tools/check.sh quick`, `tools/check.sh keys`, `node tools/touch.mjs` in both phone sizes if HUD or menus changed, `tools/check.sh casual BASE` at 0.0, `node tools/physics.mjs BASE` identical (BASE is the folder with the live build that you were given), and your own test.
7. Look at your pictures yourself, at 1280x720, 390x844 and 844x390. Not good enough: do it again.
8. If the brief cannot be done as written, build the nearest thing that works and say so. Never weaken a test or a limit to make it pass.
9. End with a short report: what works, numbers from the tests, what failed or was left out, the names of your three best pictures, your last commit.

No sentence in a commit, a comment or the game names an AI model.
