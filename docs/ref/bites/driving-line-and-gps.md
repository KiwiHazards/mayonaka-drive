# Things that bite: driving line and GPS

- The lines know the islands of a toll gate only where a turn begins (`createTurn`, `blocks` of a far road). Run `tools/leadline.mjs` with several seeds after a change there: one seed can miss a fault.
- `advise` (js/racingline.js) is called with the speeds from `pace` in tools/line.mjs, but with js/guide.js's own copy (`own`) in the game: a new field that `advise` reads must be copied in `speeds` there. Only `tools/page/line.js WHAT=drive` shows it when it is missing.
- Places of a way are not all 1.5 m apart (9 m at the mouth of a slip road): go along it in metres with `move` (js/leadline.js), not by counting places.
- `tools/leadline.mjs` fails its row for `daikoku` with seeds 1, 2 and 3: see the report 45d.
- tools/ramps.mjs and tools/leadline.mjs draw their samples over all roads: a new road gives every row other samples.
