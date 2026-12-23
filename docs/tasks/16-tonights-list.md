# Task 16: Tonight's list (今夜の三本)

Three small things to do that change every real day, so there is a reason to come back after the events are done.

## What it is
- Every calendar day (the player's own clock, local date) has one list of three: one easy, one middling, one hard. The same date always gives the same list for the same progress, worked out by a small seeded generator. No network.
- Kinds, at least eight, mixing free roam and existing events, for example: pass a speed trap at a set speed; a drift or skill chain of so many points in a named place; so many near misses in one chain; a clean drive (no walls, no cars) of so many km; win a highway battle; clear a named event in a car of a class or lower, or with a named model you own; a city run without touching anything; reach a named place from another within a time in free roam; drive on a fog or rain night; a tofu run with so much left on the tray.
- Only what this player can do now: right chapter, open events, cars they own, chapter 2 and later for battles, the pass only when it is reached. Targets fit the car class and chapter. Never the bar's jobs, the finale, pink slips, or anything that needs the police to chase you.
- Reward: money and fans, near a third, a half and most of a short event of their chapter. All three done: a bonus. Days in a row with all three: a small count that is shown, and a bonus that stops growing after five days. Missing a day costs nothing but the count.
- A list started before midnight stays valid until the player has a new one: never take away something half done while they are driving. If the clock goes backwards, keep the list that is there. No reward twice for one day.

## Where it shows
- Pause menu (hub): one entry near the top, "Tonight's list", with how many are done. A screen with the three, their progress, reward, the row of days, and "Set destination" where a place is meant or "Go" for an event.
- While driving: a quiet line only while something relevant is moving (for example clean km), and a pop when one is done. Nothing permanent on the HUD.

## Files
Yours: js/nightly.js (data, generator, rules, no DOM, runs in Node), js/nightly-ui.js, nightly.css, tools/nightly.mjs, tools/page/nightly.js. Hooks of a few lines in career.js (save), campaign.js (step, events ending, feats), menu.js (entry and screen), index.html (css).
Save: `state.nightly`, present only once there is something in it, cleaned on load like the others (see `cleanStash`), and a broken one must never break the save.

## Done when
- tools/nightly.mjs: 400 days for saves of every chapter: always three, all possible for that save, never the same three two days running, rewards within limits, midnight, clock backwards, broken saves, no double pay. Economy: a week of full lists stays below what the same time in events of that chapter pays.
- tools/page/nightly.js: every kind finished once in the real game, by driving or stepping, and paid once.
- Screens at 1280x720, 740x360 and 390x844 in the classic look and in all four menu styles.
