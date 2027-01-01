# Things that bite: save, money and progress

- `career.repair(id)` is wear (js/history.js), `career.fixParts(id, parts)` is damage.
- Money the player earns by driving goes through `rules.pay(yen, career.payPct(at))`, `at` being the event, `'road'` or `'battle'`; show the same sum before it is earned. Not through it: taxi, driving school, tonight's list, finds, cats, stamps, sales, agreed stakes. Fans, medals and bests never change with the rate.
- `camp.manual` is one of the house rules and is saved. Setting it in a test writes `state.rules`.
- `par` times come from `career.parFn` (a simulated reference car plus a traffic allowance), not from fixed numbers.
- A save is replaced with `career.replace(saved)`, never by assigning over the state: some keys exist only when there is something in them.
- The local save has a `from` key (js/sync.js). `saves.put` keeps it; anything that writes `mayonaka.campaign` another way drops it and the next start asks "Which save?".
- A stored save is taken only if `Career` loses nothing of it (`keeps` in js/sync.js). A change that removes or lowers a saved field on loading makes a device refuse an older file as "newer": keep the field, or raise `v` and handle it.
- A stamp is a rule over the save: something that renames or drops a saved field changes what is inked. Run `tools/stamps.mjs`. Never add a count only for a stamp.
- A new stamp id is fine; never reuse or rename one, `state.stamps.got` holds them. A removed one makes `reads` refuse an older file.
- A car that can be sold can be missing from `state.cars`: never assume an id there. A new thing that keeps a car id must be handled in `sellCar` (career.js) and tried by tools/sell.mjs.
- `state.cup.live` is set while a round is on the road. A save loaded with it settles that round as left (js/career.js). js/readable.js looks past it.
- `ev.times` are the five's times, in the field's order: the medal numbers of such a round are the first, third and fifth of them.
- A rival with `from` on their row in `R` (js/career.js) is out from that chapter with no event to their name: `FIRST` and
  `chapterOf` in js/messages.js read it. Such a rival still needs `OLD_LINES` (js/history.js), `TEXT` and `PLACE`
  (js/messages.js) and `TALK` (js/meet.js), or tools/history.mjs and tools/messages.mjs fail.
- `state.wanted.top` is this month's best and falls back when the month changes; `total` and `best` never fall. `rang` holds who has already left a message about the board.
- The two-tone `Patrol` (the last of `TWO` in js/livery.js) and the sticker with `prize` are refused by `career.setDesign` without their level (`prizeIn`). They are not refused on loading, so a save keeps them. There are 41 stickers now: forty on the sheet and one that is won.
- A message of kind `board` never carries an offer. `tell(state, id, kind)` in js/messages.js owes one from outside a race.
- A rival who writes messages must have `from` 4 or lower: tools/messages.mjs wants `chapterOf(id)` between 1 and 4.
- An event may have `grades`: silver and bronze as shares of the gold time (`career.grades(e)`). The first number must stay 1, because the result, the menu and the gold ghost all take `career.par(e)` as gold. To loosen gold use `ease` (js/runs.js). A `hot` event never ends with "Out of time".
