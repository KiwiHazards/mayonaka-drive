# Task 48: Speed zones and drift zones

Read [19-start-here](19-start-here.md) and [agents](agents.md) first: their rules apply.

Stretches of road in free roam that judge how you drove through them, three stars each. No menu, no start: you see the gate, you go.

- **Speed zone**: average speed between two gates, 400 to 900 m apart. **Drift zone**: slide points between two gates, 250 to 500 m, counted the way drift events count them (js/drift.js, `camp` skill and drift scoring: use what is there, do not write a second scoring).
- **Sixteen zones**: on each ring district one of each kind (6), downtown three speed and three drift on its long streets and corners (6), the pass two drift and one speed downhill (3), Hoshimi Parking one drift (1). Data in their own file, like `TRAPS` in js/career.js: `{ id, kind, name, di, road, s0, s1, stars: [a, b, c] }`.
- **In free roam only**, and only while `camp.idle`. Entering in the wrong direction, a rewind inside it, a police chase, a menu or leaving the road ends the try without a word. One zone at a time.
- **On the road**: a pair of slim light posts with a band of light over the lane at each end, in the zone's colour, built once per district from a pool, at most 6 draw calls. No surface a centimetre over another (see "Signs" in CLAUDE.md), nothing blinking.
- **On the screen**: while inside, one line (name, and speed or points) at the right under the speed; at the far gate the result and stars for three seconds. On a phone nothing over the middle of the road.
- **Stars**: thresholds from an automatic driver (`tools/page/pilot.js`, `tools/router.js`, `tools/page/drift.js` show the drivers there are) in a stock class C car for one star, B for two, S for three, checked in the game. Write the numbers you measured into the report.
- **Pay**: each star once, more for the third; a line in Records with the best of each; pins on the full map (js/gps.js) once driven through, all sixteen once the first is done. 16, 32 and 48 stars pay a bonus.
- Save: `state.zones` (best value per id), only once there is one; checked on load; a best is never lowered. Add what changes during a try to `world` in js/rewind.js or end the try on a rewind, as written above.
- `tools/taxi.mjs` wants taxi places 30 m clear of new markers, `tools/legend.mjs` the same for its place: keep gates away or the tests fail.
- Not in casual mode, not on slip roads, not while a season's event or any event runs.

Done when: `node tools/zones.mjs` (data against the road network: every zone on its road, the right length, clear of junction boxes, markers and tunnels' swap points; stars and pay once; saves old and broken; exits with 1) and `tools/page/zones.js PART=drive|rules|shots` (each zone driven both ways and through, the wrong ways that must not count, stills of gates by night at three sizes) pass; `tools/page/rewind.js PART=exact` still passes; `tools/touch.mjs` at both phone sizes.
