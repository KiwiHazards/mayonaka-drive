# Task 18: After the ending (暁の部)

Something to chase once the finale is won. Nothing is reset and nothing that was earned changes.

## What it is
1. **Dawn times.** Once `state.done.final` is there, every event has a fourth target above gold, "Dawn" (暁). Time, tofu, run, shutdown and shake events: a time that a very good driver in a well-built car of that class can reach. Drift: a score. Races and duels: win against rivals who are quicker than they were, or win by a margin, whichever can be done without changing the event itself. Set the targets from `career.par` or the gold target by one factor per type, and check them with the automatic drivers in tools/: skill 0.9 is an average player, so most dawn targets should need more than that but be shown to be possible.
   Medals and `done` stay exactly as they are. Dawn results are stored apart: `state.dawn`, present only once there is one.
2. **The car book** (愛車手帳). For each of the seven cars, four goals that suit its character (weight, engine, drive, story in CAR_STATS): for example a drift chain in the light ones, a top speed on the bridge in the fast ones, a class limit won in the slow ones, distance driven together. The goals can be worked on from the start of the campaign, not only after the ending, and a found car counts as its model (`modelOf`). All four: a mark by the car's name and one small thing you can see on it that needs no new asset system (for example a plate frame or a small sticker), looks only, that can be switched off. Stored apart: `state.book`.
3. When all dawn times or all seven books are done, one line in Records and a title. No cutscene.

## Where it shows
- Event card and results: the dawn target next to the medals, only after the finale. Map: a small mark on events with it.
- Records: a "Car book" button that opens the page. Garage: the open car's four goals in a few words, if there is room. No new entry in the pause menu.
- One short notice after the ending says that dawn times are open. Give any element on the road the class `notice` and never show one while `#rumour`, `#tip` or another `.notice` is up.

## Files
Yours: js/dawn.js and js/carbook.js (data and rules, no DOM, run in Node), js/dawn-ui.js, dawn.css, tools/dawn.mjs, tools/page/dawn.js. Hooks of a few lines in career.js (save, finish), campaign.js, menu.js, fitted.js if the small thing on the car belongs there, index.html (css).
A broken save must never break loading. Ghosts, gold ghosts, par times and rewards of existing medals stay as they are.

## Done when
- tools/dawn.mjs: every event has a target harder than gold and possible; books for all cars; saves, broken saves, a save without the finale looks exactly as before.
- tools/page/dawn.js: a sample of every event type driven to its dawn target or shown to be reachable by the right car and driver, one just missed, a book goal of every kind reached, the small thing on all seven cars and inside the hitbox.
- Screens at 1280x720, 740x360 and 390x844 in the classic look and in all four menu styles.
