# 62 Your crew

## For STATE.md
**Your crew** 仲間 (js/crew.js, js/crew-lines.js, js/crew-road.js, js/crew-ui.js, js/crew-faces.js, crew.css, campaign only). 23 rivals can ride with you, four at a time.
- Who: anybody you have beaten in a highway battle, a rematch or their own race, once you have the fans or the driver level for them. An old save finds all of them willing at once, told in one line on the road. They are asked on their page, never by themselves.
- Each gives one or two effects of js/perks.js (four tenths of it with one lamp, all with five) and has one move, called on the road with ; (right stick pressed, or the button over the arrows on a phone). A tap calls the one shown beside the minimap, holding changes to the next.
  - Blocker 足止め: only in a chase. He is ahead of you, lets you by and holds everybody within 95 m behind him for 9 to 16 s. They do not see you meanwhile.
  - Tow 先導: comes past and pulls ahead, 26 to 38 s. In the wake: slipstream (0.96), a pull of its own and nitro. Full gas on the bay: 173 km/h alone, 196 behind her, in a stock Tsubame.
  - Fixer 応急修理: once a night. Below 80 km/h beside you for 3.2 s: all eighteen parts back to 45 % of their damage with one lamp, to nothing with five, a fire out, and the nitro filled.
  - Spotter 見張り: patrols (also on other streets), speed checks, road blocks with the side of the gap, speed traps, with metres.
  - Scout 聞き込み: guides you to a car or part you have heard of, else to the nearest lucky cat.
  - Caller うまい話: a place 700 to 2,300 m away against the clock, ¥32,000 to ¥150,000 through the pay rate.
- Loyalty is five lamps: 8, 24 and 45 km with them in a seat and their story of three steps (a favour on the road, a race for them, what they tell you). All 23 stories: ¥13.5 million and 32,890 fans, each paid once.
- Saved as `state.rise.crew`: `in` (id: step, km, count), `four`, `told`. Nothing until somebody has joined or was announced.
- Free roam in the city only; the scout works everywhere. Nobody comes in an event, a battle, a meet, on a slip road or out on the big map.

## For CLAUDE.md
Tools:
| `tools/crew.mjs [N=400] [SEED=1] [SHOW=1]` | Your crew: people, lines, places of their favours 30 m clear, joining, seats, stories paid once, random and broken saves (Node, exits with 1) |
| `tools/page/crew.js PART=all\|blocker+tow+fixer+phone+key+rules+menu\|chase\|shots RUNS=6` | In the game: every move called and what it does, nothing left behind, none in an event, the key, the screen by arrow keys (about a minute alone on the machine); `chase`: escapes with and without a blocker; `shots`: stills of five moves with the real HUD. Give both arguments |

Code map:
| js/crew.js | Your crew as data and rules, pure (Node): `PEOPLE` (move, effects, favour, race), `MOVES`, `KINDS` of favours, `join`, `seat`, `ride`, `count`, `finish`, `story`, `perks`, the save |
| js/crew-lines.js | Everything they say |
| js/crew-road.js | The road (`camp.rise.parts.crew`): the key, the button `#crewb`, `START` and `STEP` of the six moves, `Mate` (their car, a `Chaser` nothing can hurt), favours counted while driving |
| js/crew-ui.js, crew.css | The card, the four seats, a page for each, the race for a friend |
| js/crew-faces.js | Portraits: js/cup-faces.js and four more |

Things that bite:
- A police unit with `duty === 'crew'` is held by the blocker: js/police.js leaves it alone, it sees nothing. `release` in js/crew-road.js gives all of them back; whatever ends a move must go through `finish`.
- The car of a mate comes from the pool and is held in `camp.meet.taken` while it is out. Cars are built in `ready()` only: `roam()` calls it behind a fade, the screen while the game stands. It also sends home whoever is out.
- While a mate's car is out nothing can be rewound (`why` in js/rewind.js). The moves by telephone do not stop a rewind; what a favour has counted goes back with it.
- `PEOPLE[id].ask.at`: the places of favours must stay 30 m from traps, shops, cats, stations and events (tools/crew.mjs).
- A new kind of favour needs a line in `KINDS` (js/crew.js) and somebody who calls `did(kind, n)` in js/crew-road.js.
- The screen stands straight (`rotate: 0deg` in crew.css): with the tilt of the other cards the arrow keys took the next seat for the row below.
- `#crewb` is in `ORDER` and `NARROW` of js/aside.js.

## Checked
tools/crew.mjs, harm, bays, kintsugi, keymap, aside, physics (identical), `check.sh quick`, casual mode (0.0), `page/rise.js`, every part of `page/crew.js`, each at least once. With a blocker an automatic driver got away from heat 3 in 7 of 8 chases, without one in none of 8; after that he was given a longer wait (300 s, was 200) and a shorter hold (9 s, was 11), and it was not measured again. Characters missing in the `jp` string: 導聞.

## Not checked by anybody
- The last fix (a blocker with no police near him yet stopped the game's step with an error) was only read and checked for syntax; `page/crew.js PART=all` has not been run to its end since.
- `check.sh keys` as a whole: on a busy machine `saves-d` ran out of time; alone, with SLOW=3, it passed.
- Real frame rate, how the wake feels at the wheel, the sounds, a real thumb on the phone button, `page/overlap.js`.
