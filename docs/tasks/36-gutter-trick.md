# Task 36: The gutter trick

From the mountain stories: hook the inside wheels and take the bend faster.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- On Tsukimi Pass, some bends have an open gutter on the inside. Put the inside wheels in it and the car holds a tighter line, for about 8% more speed in the bend.
- Come in too fast or leave too late and it lets go with a jolt. A few points for each clean one, and a new goal in the car book.
- Haruka shows it: a short lesson after her duel. Her best line on the pass uses it.

## How to build it
- A gutter is data for a bend: from, to, side. When the inside wheels are in it at a small angle, add side force up to a limit. Nothing changes anywhere else, and tools/physics.mjs must stay identical.
- Show it: a dark channel with a wet shine, and the car leaning a little. Sound: a low scrape.
- Existing pass times: gold stays where it is. Check that dawn targets are still sensible.

## Files
New: js/gutter.js, tools/gutter.mjs. Hooks: passdrive.js, passroad.js, districts/pass.js, campaign.js, lessons.js.

## Done when
- Speed through each such bend with and without it, for a light and a heavy car.
- A keyboard and a phone player can do it: the automatic driver with key-only steering gets most of them.
