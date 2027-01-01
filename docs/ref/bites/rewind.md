# Things that bite: rewind, film replays and ghosts

- A new chain move needs a line in `KINDS` (js/chains.js, at the end); a number in `Moves` that changes what is paid goes into `KEPT`, or a rewind counts it twice.
- Anything new that changes the drive (a field of the body, a rival, a traffic car, a counter that pays) must be added to
  `world` in js/rewind.js, or a rewind gives a different result. `tools/page/rewind.js PART=exact` shows it.
- `groove.hit` is called from `camp.traffic` (near misses): it must draw no chance numbers. `row` and `idle` are on Rewind's tape.
- A rival is out while `r.down > 0`; `r.wary` stays for the race. Both are in RIVAL in js/rewind.js. The slow shot sets `camp.pace` and a camera through `film` in main.js, as a replay does; a film replay comes first.
- A film shows only what `list` in js/replay.js records. Something new that moves or lights up during a race, duel, time trial,
  drag or jump must be added there and posed in `show`, or it stands still or is missing in the film.
- Watching sets `camp.mode` to `'replay'`. Anything in main.js that runs by mode must treat it like a menu.
- Anything new that a ride measures goes into `keep` in js/taxi-ui.js, or a rewind leaves it behind.
- A new habit or counter goes into `SEEN` in js/shadow-drive.js, or a rewind counts it twice.
- What a drive counts for the book goes into `Drive` (in rewind's `counters`), never straight into the save while driving. `camp.written()` writes it.
- Slide boost's state is in `world` of js/rewind.js (`KEPT` in js/slideboost.js): a new field that changes the drive goes there.
- An event's road wetness is `wetOf(e)`, not `e.rain` (par times, gold ghosts, city runs, tools/ghost.mjs).
- A police car put out in free roam is not on Rewind's tape: a rewind is refused while the police warn or chase, and the tape is cleared. Only the slow shot's `kind` was added to `TAKE` in js/rewind.js.
- Film replays record no police, as before: a unit put out is not in a film.
- The gold ghost and the racing line keep the lane beside the centre line on a far road: `ROAD[id].lane` there is the kerb lane, the lorries' (js/goldghost.js).
- A slip road's site may ask for `lane` (metres it runs beside the others, 45) and `taper` (metres it opens over, 55) and name its own `boards`: the Wangan's exit has `lane: 0, taper: 50` because nothing longer fits between the gate at 2070 and the cat at 2245. Something new on the bay's kerb between 2073 and 2243 clashes with it: `tools/zones.mjs` and `tools/cats.mjs` say so.
- `path.rise(s)` lifts the chase and far cameras only (js/cams.js), and not in a film. Only the pier has it.
- A city run whose shortest way goes through the tunnel from Hibiya-dori to Yasukuni-dori (`branch` in tools/net.mjs) gives a
  gold ghost that crawls at 1.3 m/s in the tunnel (tools/ghost.mjs then fails). `mame1` first went that way; its goal is now
  Kuramaebashi-dori s 360. The ghost itself was not mended.
- `harm.hit` counts the player's blows and may go back with a rewind or a new start: compare for a change, not for more.
- The rewind tape is cleared when a thing falls and when a new night puts it up again. A chase clears it anyway.
- On the pass the two are rated in `out` and eased in `ease` (js/passchase.js) from the gap alone, so nothing of it is on the tape: their `spec` is worked out again every step before they move. `QUICK` says from which car on, `EVEN` how good beside yours, `NEAR`, `FURTHER`, `HASTE` the pull. With `EVEN` at 1.2, or the Raiden counted as fully quick, a good driver in it was caught 5 times of 5.
- `Crest`'s numbers are on Rewind's tape (`FLIGHT`): a new field that changes the drive goes there.
- A change to `HILLS` moves the ideal times of downtown events, and the gold ghosts: compare the times, then run `tools/ghost.mjs`.
- A film shows only the longest flight slowly (js/director.js): the crests give several short ones.
- There is no rewind across the end of Hakusan-dori into its slip road (as before): a test that drives there says "worst 800000 mm".
- `leaks` in js/dents.js takes speed from how far the car moved since the last frame: a test that poses twice without moving makes it think the car stands. Spills are looks only, nobody slips on them, and they are not in films' tapes or Rewind's.
- A film notes damage only when it changes (`hurts` in js/replay.js), beside the tape.
- A new number of `Real` that lasts from step to step goes into `KEPT` or `LISTS`, or a rewind gives another drive.
- A film packs the marks of the four wheels into one number (`marks`, -1 without the rule). Its tape is at 2.63 MB of 2.7 allowed in tools/replay.mjs.
- `fill` and `was` of `camp.puddles` are on Rewind's tape.
