# Task 20: 2 Fast 2 Furious pack

**Being built now by the owner's main session. Do not start it.** Drag races, a bridge jump and a stronger nitro.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- Drag races: four duels on straight roads (chapters 1 to 4). Hold the needle in the green for the start, change gear on the button, use the nitro.
- The bridge is up: two events (chapters 2 and 4). The middle of the bay bridge is raised, and the medal is metres flown. Slow motion in the air, none with reduced motion.
- Nitro in the campaign: the camera drops back, the view widens, longer flames, stronger streaks of light. The push itself does not change.
- On a phone the Drift button changes gear in a drag race. The needle sits at the top, never in the middle.

## How to build it
- A drag race is a `duel` with `drag: true`, so medals, dawn targets and notes work as they are. The rival's race is worked out before the start and cannot crash.
- A jump is a new event type `jump`, scored in metres. Height is only for the picture and the flight; the car stays in road space.

## Files
New: js/drag.js, js/leap.js, tools/fast.mjs. Hooks in campaign.js, main.js, cams.js, fx.js, menu.js, career.js, dawn.js, notes.js.

## Done when
- tools/fast.mjs: every race can be won and lost, every medal reached by a car that may enter.
- Both kinds driven to the end in the browser, screens on desktop and phone, casual mode 0.0.
