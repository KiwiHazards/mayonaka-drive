# Task 24: Last train

A race against the final train of the night.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- The train runs on raised tracks beside the road and stops at stations. Reach each station before its doors close. Three to five stations, about three minutes.
- You see it: lit windows sliding along beside you, ahead or behind. That is the clock, with a small line of stations at the top.
- Three lines (chapters 2, 3 and 4). Medals by how many seconds you were early in all. Somebody waits at the last station, with one line of thanks.

## How to build it
- First look for where the present districts already have tracks (Under the tracks on Harumi-dori, the loop in Shinjuku) and use those. Add track only where a line needs it.
- The train follows a timetable: place as a function of time, so it is always fair. Hold the doors a second longer when the player is close behind.
- Seven or eight cars as one repeated mesh, light in the windows, no driver AI.

## Files
New: js/train.js, js/districts/tracks.js, tools/train.mjs, tools/page/train.js. Hooks: campaign.js, career.js.

## Done when
- Every line can be done in a stock car of its class with bronze, and gold needs a clean run.
- The train never passes through a building or sign. Checked along its whole way with pictures.
