# Task 39: Film replays

From Gran Turismo: see the race again as a film.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- After a race, duel, time trial, jump or drag: Watch it. 30 to 60 seconds of the best of it, cut like television, with the music.
- Pause, next camera, slow, and Photo from any moment. Leave at any time.
- The end of the race, the biggest slide, the closest pass and any jump are always in it.

## How to build it
- Record places of all cars ten times a second (as task 30, share the code). Play back by posing them; no physics runs.
- The cameras are in js/cams.js (`cine`). Add a director that looks ahead in the recording, so the camera is there before the moment happens and cuts on the bar.
- Traffic must be in the recording too, or cars will be hit by nothing. Limit: 3 minutes, about 2 MB in memory, thrown away on the next event. Never saved.

## Files
New: js/replay.js, js/director.js, tools/replay.mjs, tools/page/replay.js. Hooks: campaign.js, cams.js, menu.js (results).

## Done when
- Place in the replay within 5 cm of the race.
- No camera inside a wall or a car in 100 cuts on each district.
- Everything back as it was after leaving it.
