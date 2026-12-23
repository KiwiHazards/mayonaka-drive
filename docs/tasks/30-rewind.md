# Task 30: Rewind

The best help for a small mistake, above all on a phone.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- Hold Rewind and the last eight seconds run backwards; let go to drive on from there. Three times an event, free in free roam.
- Not in duels, pink slips, highway battles, police chases, drag races or ghosts' records. A run with a rewind can win any medal but no dawn target.
- The world goes back with you: rivals, traffic, tofu, score and clock.

## How to build it
- A ring of snapshots, ten a second, in typed arrays made once. Between two of them, blend.
- One list of what is kept: the body's fields, rivals, traffic, police off. Each module gets `keep(out)` and `back(in)`.
- Clear the ring when a road is swapped in a way that cannot be undone, or handle the swap: test it in tunnels and at crossings.
- R is recover: use Backspace, X on a gamepad held, and on a phone a small button by the minimap for three seconds after a crash.

## Files
New: js/rewind.js, tools/rewind.mjs, tools/page/rewind.js. Hooks: campaign.js, main.js.

## Done when
- Rewind and drive the same input again: the same result to a millimetre, 100 times, also across a tunnel and a crossing.
- No memory made per frame. Turned off in every event named above.
