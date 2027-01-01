# 63 Car mastery

## For STATE.md
**Car mastery** (愛車, js/mastery.js, js/mastery-ui.js, mastery.css; campaign only, a card on "Your rise", a line in the garage and at the dealer). Every car learns from being driven: kilometres, clean kilometres, slides, near misses, chains, events, battles, traps, zones, dares, escapes, takedowns, fares and jobs. Two things each car likes count twice (long slides, near misses, high speed, deliveries, the police, races, mountain roads, city streets, rain and snow, clean kilometres).
- Ten levels: 1 it says something and it is in its book, 2 its own effect, 3 money, 4 it pops or its turbo flutters when the gas is let go, 5 one of two effects (may be changed at any time), 6 a horn of its own on H, 7 its own effect doubled, 8 a silver frame round the plate (can be taken off), 9 the choice stronger and money, 10 its last test.
- The last test is a race, duel, slide, run, delivery or jump made for that car (25 of them, each on another event's road). Won: mastered, with both choices at once, a gold frame, its seal, its own words, ¥100,000 to ¥1,500,000, 2,000 fans, and for the first one paint 15, Old silver. Driving it again pays nothing.
- Mastered together: 3 every car learns a third faster, 6 repairs 10 % cheaper and bays 10 % better, 12 5 % more money and fans on the open road, all 22 that can be bought one knock in each chain is forgiven and chains are worth 10 % more.
- It counts by model: a found, won or bought car of the same model is one page, and what is known stays when the car is sold or lost. Effects are those of the car being driven alone.
- First level after about two minutes, level 10 after 34 to 40 minutes of mixed driving (worked out), all 25 cars about 16 hours.
- A save from before counts the kilometres in the cars' books and the pages of the car book, once, up to level 9, and gets the gifts of those levels with one line.
- The screen: a shelf of all cars as photographs of the real models in their own paint and parts, the chosen one large, a ring of ten for each, unowned cars as dark shapes. Saved as `state.rise.mastery`, 1,293 bytes with everything done.

## For CLAUDE.md
Tools:
| `tools/mastery.mjs` (`SHOW=1`) | Car mastery: every car's row and last test, levels, gifts once, choice, sets, sold and found cars, old and broken saves, how long it takes (Node, exits with 1) |
| `tools/page/mastery.js PART=rules\|keys\|shots`, `PART=tests WHICH=momo+oni SKILL=0.84 SEEDS=1` | In the game: learning, sound, horn, frame, rewind, the test started and won through the screen; every button by arrow keys; stills (also `TOUCH=1 W=390 H=844` and `W=844 H=390`); `tests`: last tests driven by the automatic drivers in the stock car, one or two a run |

Code map:
| js/mastery.js | Car mastery, pure (Node): `CARS` (effects, likes, horn, words, last test of each), `AT`, `GAIN`, `UNIT` (the balance), `learn`, `choose`, `master`, `judge`, `perks`, `SETS`, `testOf`, `frameOf`, the save |
| js/mastery-ui.js, mastery.css | The same in the game (`camp.rise.parts.mastery`): what teaches the car, the sound, the result; the shelf and its photographs (`shoot`), `masteryLine` for garage and dealer, `testFor` and `timeFor` (the seconds asked for) |

Things that bite:
- A new car that can be bought needs a row in `CARS` (js/mastery.js) with its own last test: `tools/mastery.mjs` says so. Drive it with `PART=tests`.
- The last tests borrow the place of an event (`like`). Moving or changing that event changes the test; what the event has for itself alone is taken out by `PLAIN`.
- The level reached (`g`) never falls, the points (`x`) go back with a rewind: pay by `g`.
- `timeFor` shuts the slip roads for the sum, as an event does, or the shortest way is another one in free roam.
- A race of js/rise-ui.js may bring `times`: `pars` in js/campaign.js takes them. Such races have an id of their own here (`mastery-<model>`), and js/ghost.js keeps no run of an event it does not know.
- `parts.frame` is now 1 brass, 2 black, 3 silver, 4 gold; mastery goes before the other two.
- The shelf moves the focus itself (`root.move`, asked by `move` in js/menu.js).
- After a change to handling run `PART=tests WHICH=all` in pieces.

## Checked
tools/mastery.mjs, history, physics (the same as the older build), `check.sh quick`, the screen at the three sizes and by arrow keys (before the last merge).
Last tests with the automatic drivers in the stock car: won by nearly all; Oni and Tempesta came close, Tengu and Shuten were lost (they hit the walls 14 to 30 times), all four made easier afterwards and not driven again.

## Not checked by anybody
- `check.sh keys` and `page/rise.js` after the merge, and the phone layouts after their last correction (the car no longer under the text, the car whole on a phone on its side).
- The flutter, the pops and the horns have not been heard, only called. Real touches on the shelf (taps are plain buttons), a gamepad on it.
- No person has driven a last test: the automatic drivers touch the walls 10 to 30 times a lap on the ring, so those duels may be easy for somebody who drives clean. The tests in tuned cars follow your parts, and were not driven.
- How long it really takes: the minutes are worked out.
- The real frame rate while the 25 pictures are taken (one every 30 ms or more, only with the screen open).
