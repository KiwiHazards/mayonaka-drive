# Task 52: Test drives, the dyno, and selling a car

Read [19-start-here](19-start-here.md) and [agents](agents.md) first: their rules apply.

Three small things the garage and the dealer lack.

## Test drive
- At Harbour Motors, "Test drive" beside "Buy" for any car you do not own. Ninety seconds in that car, stock, on the road outside (Tokyo Bay), with traffic. A clock at the right under the speed; a key or the on-screen button brings it back early.
- `E.lend` (js/jumpin-ui.js) puts a borrowed car in the hero's place, and `camp.fit(true)` gives your own size, weight and engine back. Nothing the drive does counts: no money, records, kilometres, book, wear, nightly list, skill chain, police heat. A crash costs nothing. `camp.idle` gets a line; no event, taxi or battle starts meanwhile.
- Afterwards the dealer's screen is open again on that car, with one line from the salesman that fits how you drove it (top speed reached, a slide, a wall).

## Dyno
- In Night Owl Tuning, a screen "Dyno" 馬力測定 for the car you are in: a power and torque curve over revs, peak figures, and four times worked out by the game's own physics (js/drive.js `accel`, `profile`): 0 to 100 km/h, 0 to 400 m, 100 to 200 km/h, top speed. Drawn on a canvas in the style of a 1980s print-out: thin lines, dot grid, monospace figures.
- "Before" in a second colour: the same car as it was when you last opened the dyno (kept in memory for the visit, and the stock car when there is nothing yet), so a new part shows what it did. A run takes two seconds of sweep with the needle and the engine's sound rising (the existing engine voice; nothing new in js/music.js beyond a hook if one is needed).
- The numbers are the truth: a Node test compares them with the car driven in a straight line.

## Selling
- In the garage's list of cars, "Sell" for any car but the one you are in, your last one, a legend (js/myths.js), and one staked or wanted by a pink slip. The price is a share of `career.carValue` (60 %, found cars by their restoring stage as js/finds.js values them). Asked twice (`buy(...)` shows how a first press only asks).
- The car, its parts, design and setup go; its page in the car book and its notes stay, marked sold. Buying the same model again starts a new car. Everything that points at a car id (`state.car`, slips, messages, the shadow rival, Gen) must survive its car being gone: grep for `state.cars[`.

Done when: `node tools/dyno.mjs` (figures against a straight-line drive for all seven cars and three tuned ones, within 1 %; exits with 1), `node tools/sell.mjs` (random buying, selling and loading: money always adds up, no broken reference; old and broken saves; exits with 1), `tools/page/testdrive.js` (drive, time out, come back early, nothing counted, your car exactly back, stills) pass; `tools/buys.mjs`, `tools/parts.mjs`, `tools/slips.mjs 2000` still pass; `tools/check.sh keys`, `tools/touch.mjs` at both phone sizes.
