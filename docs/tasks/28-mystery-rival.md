# Task 28: A rival who learns you

One driver who studies how you drive and uses it.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- A driver without a name, from chapter 3. Six duels, one after another, on a new road each time. Before each a short message shows that they have been watching: "You always brake late at Shibaura."
- They learn four habits: which side you pass on, how early you brake, where you use nitro, and how you defend. The more often you do it, the better they are ready for it.
- You win by doing something else. After each duel you see in one sentence what they had learned.
- The last duel shows who it is, and wins their car's paint. They never crash, as with every boss, and there are no health bars.

## How to build it
- Keep counters only: a few numbers with slow forgetting, updated in ordinary events. Nothing leaves the device.
- Each habit changes one thing in the rival's driving: the lane they cover, where they brake, when they save nitro. Limits on each, so they are never faster than their car.
- Tell the truth: the message must be what the numbers say.

## Files
New: js/shadow.js (habits, runs in Node), js/shadow-lines.js, tools/shadow.mjs, tools/page/shadow.js. Hooks: campaign.js, career.js, messages.js.

## Done when
- A test driver who always does the same thing wins less each duel; one who mixes it wins about as often as at first.
- No message ever says something that the counters do not show.
