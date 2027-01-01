# Things that bite: night cups

- A cabin's `hood.cup` moves the boost gauge where a pillar or a wide hood would hide it.
- After a handling change run `PART=rate` for the cups; `base` and `CLOCK` in js/cups.js hold the balance. The field follows by `follow` (js/cups.js), not by the loop races' band.
- A car entered in a cup under way (`state.cup.car`) cannot be sold (js/sell.js `canSell`): something new that holds on to a car id needs a line there.
- `camp.pars` gives an event with `times` its own three times. The five times of a cup's round are picked only with `ev.cup`.
