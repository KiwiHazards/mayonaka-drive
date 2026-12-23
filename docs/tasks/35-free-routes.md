# Task 35: Pick your own way

From Midnight Club: checkpoints, and no fixed road between them.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- Races across the city centre against three rivals. Four to eight checkpoints, in order, any way you like. Later ones in any order.
- A tall soft light stands on each checkpoint and the GPS line shows one good way, not the only one.
- Rivals choose different ways: one is careful, one takes the short streets, one follows you. Three events (chapters 2, 3 and 4), with traffic.

## How to build it
- js/net.js has routes and js/cityrace.js has rivals on closed courses. Rivals with traffic downtown do not exist yet: js/pursuit.js can drive any road and stops for others, so start from that.
- A route costs its time and some chance, so rivals do not all choose the same.
- At a crossing the rival must slow, turn and hand over the way the player's car does.

## Files
New: js/openrace.js, tools/openrace.mjs, tools/page/openrace.js. Hooks: campaign.js, career.js, gps.js.

## Done when
- Every order and way between checkpoints can be driven.
- 100 rival runs: none stuck for more than 6 s, none through a wall.
- The shortest way is not always the fastest: show the times.
