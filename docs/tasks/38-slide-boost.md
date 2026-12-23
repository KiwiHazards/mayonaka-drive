# Task 38: Slide boost

From kart racers: hold a slide, get a push when you straighten up. For players who like it, never for everybody.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- Off at first. Settings: Slide boost. Hold a slide for 1, 2 or 3 seconds and get a small, medium or large push on leaving it cleanly.
- The colour of the rear smoke shows how much is ready: mint, amber, pink. Nothing more on the screen.
- Works in free roam, drift events and races against the computer. Not in duels, pink slips, time trials or ghosts, so that records stay comparable.

## How to build it
- Charge from angle and speed, lost on a hit or a spin. The push is a short extra force, like `kick` in js/drag.js, never above the car's top speed.
- The physics stays bit for bit the same with it off.

## Files
New: js/slideboost.js, tools/slideboost.mjs. Hooks: campaign.js, fx.js (smoke colour), one row in Settings.

## Done when
- Off: tools/physics.mjs and tools/slides.mjs identical.
- On: a drift event can be won with it but it is not the only way; compare scores with and without.
