# 61 Take over Tokyo

## For STATE.md
**Take over Tokyo** 縄張り (js/turf.js, js/turf-ui.js, js/turf-crests.js, js/turf-world.js, campaign only, in Your rise). Tokyo is twelve areas, each held by a crew with a name, a colour, a crest, a boss and a mouth: Black Meter in Roppongi, Paper Tigers in Jimbocho, Loose Ties in Shimbashi, Velvet Rope in Shinjuku and eight more.
- Whatever you already do in an area (events, traps, zones, chains, dares, battles, escapes, takedowns, taxi) lowers the crew's hold. One kind counts twice there and one half. Three short races in each area take 20, 22 and 24 % off and pay once. At 0 the boss calls; beat them and the area is yours.
- An area brings rent every night (¥30,000 to ¥120,000, three nights at most wait for you) and one small effect. Two or three areas can always be chosen from.
- Now and then another crew comes for one of yours: three nights to answer. Losing or not answering costs grip and the rent that waits, never the area. Below half the grip, rent and effect are halved until you have done something there.
- With all twelve and Moonrise won, The Twenty-Fifth Hour race you once round the whole ring for ¥12,000,000, 5 % more money and fans, and a paint (16, Edo purple).
- The map: neon areas in the colour of their holder, by arrow keys, pad and touch. Your crest is one of eight in six colours. It also hangs on seven lit boards along the city's roads, in the place of the crew's.
- A night is 30 km or a new date. A raid is drawn from the number of the night, not by chance.
- An old save starts with holds down to 20 by its medals, trap stars and zones, and owns nothing yet.
- Balance, measured with the automatic drivers in stock cars without nitro: downtown the short duels are won by a driver at 0.96 of his pace and nearly even at 0.92, bosses are lost by 40 to 80 m of 5,700. On the far roads nearly all are won, the Shonan boss lost by 3 to 12 m. On the ring with traffic the automatic driver loses most, by less than in duel1 and boss1.

## For CLAUDE.md
Tools:
| `tools/turf.mjs [RUNS=300] [SEED=1]` | Take over Tokyo: areas, course lengths, whole careers at random (nothing paid twice, no area lost, two or three in reach), nights, raids, rewind, old and broken saves, the boards 30 m clear (Node, seconds, exits with 1) |
| `tools/page/turf.js PART=drive ONLY=roppongi+bay WHAT=0+1+2+boss+raid PACE=0.95 CARX=auto TRIES=1`, `PART=rules`, `PART=screens` | In the game. drive: its races from start to finish by the automatic drivers, about half a minute each to two minutes an area (also `ONLY=final`). rules: all 61 started, rivals move, lost; deeds, lines, boards. screens: the map by arrow keys, every card, a boss race by its buttons, stills (also `TOUCH=1` at both phone sizes). Give all six arguments every time |

Code map:
| js/turf.js | Take over Tokyo, pure (Node): `AREAS` (neighbours, gift, crew and their lines, races, boss), `FINAL`, `areaAt(di, road, s)`, `hit` (a deed) and `undo`, `inReach`, `night` (rent and raids), `raceOf`, `settle` (the only place that pays), `clean`. The balance is at the top and in `SKILL` |
| js/turf-crests.js | The thirteen crews' crests and your eight, as paths: `crest` for the page, `stamp` for a canvas |
| js/turf-ui.js, turf.css | The map, the cards, the screen before a boss, your crest, the picture on the result; what is said on the road |
| js/turf-world.js | The seven boards along the roads: `SPOTS` |

Things that bite:
- `settle` pays only for what `raceOf` may offer now (in reach, not won, hold at 0 for a boss). A test that hands in a result must set the area up first.
- `look(state)` is for reading, `open(state)` makes the save's part. Writing to what `look` gives is lost without a save part.
- A deed on the road is noted in a log and taken back by a rewind. A new kind needs a line in `DEEDS` and `worth`, and must not draw chance.
- Time and drift races have an id of their own (`turf-<area>-<n>`), because par times are kept by id. They record no ghost (`ev.rise` in js/ghost.js).
- A race on a far road with a rival must be a duel on a `narrow` road. On the Wangan line and the pier only clock and drift races work.
- The name of a course's goal must not be reachable by turning round: `tools/turf.mjs` compares the shortest way with the length given.
- Races on the closed streets need `traffic: 0`: the shared `race()` puts 0.25 there, and the cars stand in the course.
- `out.art(kit)` of a part's `done` puts a picture on the result card (js/rise-ui.js).
- A new marker on a road with a board must keep 30 m from it.

## Not checked by anybody
- Cut short to ship: tools/page/rise.js, tools/check.sh, physics, touch and overlap were not run on the last state, nor the phone screens again after the last style edits.
- How the races feel, and the balance with nitro, parts and a human at the keys. The ring races with traffic were judged only against older events with the same automatic driver.
- Rent and raids over real evenings; whether 30 km is a good night.
- A real phone, a real gamepad, the frame rate of the map's glow on a weak phone.
- The boards were seen standing and at their places, not looked at from every camera and season.
