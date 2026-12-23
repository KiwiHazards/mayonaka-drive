# Task 22: Tokyo Drift pack

Drifting is already good. This gives it places and people.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- Garage climb: a parking garage with a tight spiral up five floors to an open roof over the city. Score for one long slide up, and a time trial down. Two events (chapters 2 and 4).
- Tandem: a rival drifts in front and you follow. Points for being close at the same angle, none while touching. Then you lead and he follows. Three events (chapters 2, 3 and 4).
- Crowd nights: on some drift events people and parked cars line the street. Clean slides close to them win fans; the crowd is behind a rail and can never be hit.

## How to build it
- The garage is a new small road with real height, like js/passroad.js (hills, own width, roof height for the camera). It opens from a downtown street through a short dark ramp.
- Tandem rival: replays a recorded good run (js/ghost.js has the format), sped up or slowed a little to stay near you. He never crashes.
- Scoring in one function with angle, gap and time, tested in Node. The crowd is flat pixel figures in one mesh, two frames of movement, with a cheer from js/music.js.

## Files
New: js/garageroad.js, js/districts/garage.js, js/tandem.js, js/crowd.js, tools/tandem.mjs, tools/page/garage.js. Hooks: net.js, campaign.js, career.js.

## Done when
- No wall can be passed on the spiral at any speed, both ways, and the camera never leaves the building.
- Tandem: a good follower gets gold, one who hangs back or bumps does not.
- The drift gauge stays hidden on phones.
