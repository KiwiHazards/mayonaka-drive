# Task 26: Lights out

A power cut over part of the city. Good together with task 21.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- Some nights a quarter loses its power for a few minutes: signs, windows and street lamps go dark. Only cars, the moon and emergency lamps are left.
- A switch for your headlights. Off: the police see you from much less far, and you see almost nothing. Traffic and rivals keep theirs on.
- Three events: a race by headlight (chapter 3), a Shake them in the dark (3) and a drift run (4). Fans count for more in a blackout.
- Power goes and comes back in one slow fade, street by street. Never flickering: some players are sensitive to it, and the owner has asked for no flashing signs.

## How to build it
- One uniform for how much power there is, by distance along the road, in the shared shader code (GLSL in js/kit.js). 1 must give exactly today's picture, and casual mode always has 1.
- js/nights.js already chooses fog, rain and so on: add the blackout there, and to its list of kinds.
- How far police see is one number in js/police.js. Lamps off, no brake lights and distance change it.

## Files
New: js/blackout.js, tools/page/blackout.js. Hooks: kit.js, nights.js, police.js, campaign.js, main.js (headlight key L, a button on phones only during a blackout).

## Done when
- With power at 1 every casual frame is identical (0.0).
- The road can still be read with headlights on, in every quarter, on a dim phone: check pictures at 40% brightness.
- Frame cost not higher than now.
