# Task 7: highway battles (track A, first)

Flash your lights at a rival in free roam and race from where you are. No start line, no menu. Whoever pulls far enough ahead wins.

## How it plays
1. Now and then a rival cruises the loop in free roam, at a natural speed, with their own look and glow. One at a time, two at most on the expressway. They are marked on the minimap.
2. Get within about 25 m behind or beside them. A one-line prompt appears: name, car, stake. Flash the headlights (a new key and gamepad button that are free, and a touch button that exists only while a rival is in range) to challenge. They answer with their hazard lights, or refuse if you are far too slow or fast for them.
3. Three seconds to line up while both roll at about 80 km/h, then go. The driver in front chooses the way.
4. **Win** by being 200 m ahead, or by leading at the end of 5 km. Lose the same way. The gap in metres is the only thing on screen, with who leads. Stopping, turning round or entering a shop gives up.
5. Pays money and fans in line with a short event of the same chapter, less for beating the same person again on the same night. The rival remembers: after a loss they are faster next time, up to a limit.

## Build it on
- `this.rivals`, `addRival`, `race(dt)` in js/campaign.js. Rivals drive by loop metres (`g`, `prof`), so battles stay on the loop: `camp.free` opens the tunnel forks, so close them for a battle as events do (`E.forks.show(null)`), and say nothing starts downtown.
- `RIVALS` in js/career.js: 14 drivers with cars, looks and skill. Offer those of the player's chapter and the one before.
- `LANE`, `see` and `block` in `race(dt)` already make rivals overtake and give way. `mapState()` feeds the maps.
- `band` holds rivals near the player in events. Keep it gentle here, or the gap can never open: someone clearly faster must be able to win in 1 to 3 minutes.

Put the rules in js/battle.js: find, offer, line up, run, result. Task 8 will call `battle.challenge(rivalId, stake)`, so make that a clean function.

## Done when
- With an automatic driver (tools/page/pilot.js), battles end in a win, a loss, a tie broken at 5 km, a surrender, a crash, a district change and in the middle of a tunnel, each leaving free roam in order. Report how long they take and who wins at three driver levels, for each chapter.
- 20 simulated minutes of free roam: no overlap, no bad value, no rival left behind in the scene.
- Screenshots: a rival ahead with the prompt, the battle from behind, the result.
