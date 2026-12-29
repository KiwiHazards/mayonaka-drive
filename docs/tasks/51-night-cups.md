# Task 51: Night cups

Read [19-start-here](19-start-here.md) and [agents](agents.md) first: their rules apply.

A championship: the same five rivals over several rounds, points after each, a cup at the end. Until now every race stands alone; here a bad round can be made good and a rival becomes somebody you know.

- **Five cups.** Sodium cup ナトリウム杯 (class D and C, three rounds on the ring), Neon cup ネオン杯 (class B, four rounds, two of them street races downtown), Touge cup 峠杯 (three rounds: the pass up, the pass down, Hoshimi Parking), Wangan cup 湾岸杯 (class A, four rounds, long: two laps of the ring among them), Moonrise cup 月の出杯 (class S, five rounds over everything). Each opens with its chapter; the last after Moonrise. Better names are welcome.
- **A round** is an event made on the fly, the way js/slips.js makes one (`ev.slip`): it uses the kinds of race that exist (loop races in js/campaign.js `race`, street races in js/cityrace.js, the pass's duel car in js/passdrive.js), with a new course, direction, weather or night where the code allows it cheaply. It is not in `EVENTS`, counts for nothing else (as events with `late`), and writes no best time. Where only one rival can race (the pass, the garage), the round is a time trial and the rivals' times are settled as js/drag.js settles a rival's race.
- **The field**: five rivals from `RIVALS` per cup, cars that fit its class, each with form that holds through a cup: one is fast in the rain, one fades, one is quick downtown. Their pace follows yours a little, never so that slowing down helps.
- **Points** 10, 7, 5, 3, 2, 1. A table after every round: places, points, the gap to the leader, one line from the rival just in front of or behind you. Leaving a round gives no points; the cup goes on. One car for the whole cup, parts and setup may change between rounds.
- **A cup under way is saved** (`state.cup`): close the page between rounds and it is there. Free roam between rounds is allowed; "Next round" is on the cup's screen. Only one cup at a time; starting another asks first.
- **The end**: first, second and third pay; first also gives the cup itself, which stands on the shelf in Night Owl Tuning (js/workshop/room.js) and in Records. Won cups are `state.cups`. A cup can be driven again for a smaller sum.
- **The screen**: Cups in the campaign menu from chapter 1. Each cup a card: rounds as small pictures of their roads, the field's faces (js/faces.js) and cars, your best finish.
- Rewind works as in other races (three times). Film replays and ghosts are not needed. Rivals crash as they do in loop races (js/clash.js).
- Fair: with `tools/racer.js`, `tools/citypilot.js` and `tools/passdriver.js`, an average driver (0.9) in a car of the cup's class wins the first cup in about half of ten tries and is on the podium in most; a good one (1.0) wins most; a poor one (0.8) can still finish third now and then. Report the table.

Done when: `node tools/cups.mjs` (points, ties, tables, the save through every round, leaving and reloading at each moment, broken saves, pay exactly once, exits with 1) and `tools/page/cups.js PART=flow|rate|shots` (a whole cup driven, the rates above, stills of every screen at three sizes) pass; `tools/page/events.js` still matches the live build in all 24 loop events; `tools/check.sh keys` and `tools/touch.mjs` pass.
