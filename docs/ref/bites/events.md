# Things that bite: events, rivals and traffic

- With house mode on, races and menus play house (`raceMusic` in js/main.js), and a house station is left alone.
- `camp.rules(dt)` is a method (how an event ends): the house rules are `camp.house`.
- A traffic car with `hold` (js/gigtraffic.js, house nights) keeps its line, which is not the middle of a lane, and changes no lanes. It is on Rewind's tape and ends in `camp.drop`, in `release`, and when it comes on to a street. The patterns are for roads with two lanes each way; `narrow` roads, downtown and the pass only get fewer cars (`street`).
- `camp.draft` is set to 0 in `race` before anything else returns: the big map has no slipstream, and one brought from the ring would stay for good.
- A house rule that depends on where the player looks or shifts (`gears`, `view`) is lost for an event in `step` of js/rules.js. The number of cars on any road goes through `camp.house.busy(dens)`, the police of the open road through `camp.house.law`.
- A new kind of race against somebody must be right in `paced()` (js/rules.js): it says both whether the rivals' rule moves them and whether it pays. Whoever is moved by something else than `r.pace` needs `camp.house.pace(ev)` there.
- `camp.wide` says whether the new moves and the multiplier for variety count: free roam, no battle. A new move must stay behind it, because `feat(..., true)` fills the nitro and events are balanced without.
- Downtown is `di` 3 (`DOWN`): `S.road` says which of its roads the car is on. It is not on the loop, so `G`, `local`, `loop`, `off` and `DEFS[3]` do not exist there. Use `camp.path` and `camp.road`.
- `camp.idle` says whether something may start in free roam: ask it, and add a line there for anything new that keeps the player busy. In free roam `camp.rivals` holds the rivals out for a drive.
- City runs are the events with `road`: `to` (a goal, any way there) or `limit` (seconds). `camp.free` is true in free roam and in them: forks are open, `gone` and `finish` are not used. With `course` (roads in order) only that way is open, and `route` keeps to it. Their `dist` is stored and `tools/net.mjs` checks it against the route.
- A slip road's car is in `camp.ramps.cars`, not in `E.traffic`: nobody sees it unless told. The ring's traffic asks `ramps.kerb()`; at the foot of an exit the car joins the street's traffic at its stop line, before the crossing. Something new that keeps clear of traffic near a slip road must ask too.
- Events with `city` are street races (js/cityrace.js): they have `road`, `course`, `rounds` and `to` (the line), but are not city runs, so runs.js, tools/net.mjs and `onlyCarFor` skip them. They are closed to traffic; rivals there have not been balanced for any.
- Chance in `camp.traffic` and `camp.race` comes from Rewind's tape. Something called from inside them that draws only for
  show must be set aside, as fx and sounds are in the `Rewind` constructor.
- `Rig.update` takes `st.film(road, st)`: a camera given from outside. Keep it to `road()` so walls and roofs still hold.
- A new marker, building or find on a road: `tools/taxi.mjs` checks that taxi places stay 30 m clear of them.
- Events with `shadow` have `rivals: []`: their driver is not in `RIVALS`, so nothing else meets them. Code that reads
  `e.rivals[0]` for a duel must look at `e.shadow` first.
- A change to how rivals or the player drive moves the balance: run `page/shadow.js` with both habits.
- An open race's rivals each have their own line: use `cr.of(r)`, `cr.limOf(r)` and `cr.progress(r)`, never `cr.T`, for a rival.
- Events with `open` have no `city`, `course` or `to`. `keen` on the event is how strong its rivals are: after a change to handling or to these events, run `PART=rate`.
- A new downtown road or junction changes the ways: run `tools/openrace.mjs`.
- While `camp.jump.on`, `Campaign.update` does nothing but `jump.step`, with `mode` still `'roam'`. Something new that should go on
  meanwhile (weather, traffic) needs a line there; something that counts for the player's car must not.
- A new meet is an entry in `PLACES` (js/meet.js) and one in `SHOPS` with `kind: 'meet'`. On the garage road `put` keeps `lat` within 2.1, so the marker has its own `lat` near where the car can be.
- `HOME` in js/legend.js is a place at the kerb: `tools/legend.mjs` wants it 30 m clear of everything else on its road. A new start spot or marker on Yasukuni-dori can fail it.
- The keeper is not in `RIVALS`: events with `legend` have `rivals: []`, as those with `shadow` do.
- A new marker, find or building near a road: `tools/cats.mjs` wants every cat 30 m clear of them, and `page/cats.js PART=clear` wants nothing inside a cat or between it and the road. Run `clear` after changing a district.
- An event with `only` may be entered in that car alone; with `fleet` everybody drives that model, stock. `keen` is how strong the rivals are.
- `hand` in slips.js is steep for a slow car: 0.05 is about 100 m at the end of a race.
- A traffic car with `parked` stands at the kerb (a speed check, `KERB` in js/police.js): js/campaign.js and js/city.js send traffic round it. A new place where nobody may stand goes into `room`.
- A new place goes at the end of `PLACES` and its road at the end of `ROADS`: stored ghosts know a road by its number.
- A zone's gates need 30 m of room from every marker, find, taxi place and junction: run `tools/zones.mjs` after adding either.
- Drift zone points come from `feats()` in campaign.js (`zones.slid`). A change to how drift scores changes the zone limits:
  run `page/zones.js PART=drive`.
- A new marker or find on the Roppongi road must stay clear of s 1585. The street is crowded: list what stands on it before placing anything (cats, zone gates, shops, traps, events, finds, stash, taxi places).
- A round is an event with `cup` made by `raceFor`; it is not in `EVENTS`. Whatever counts something at the end of an event must leave `ev.cup` out, as it does `ev.slip`.
- The ring is closed to traffic in the cups: five rivals at even pace and traffic made the result chance.
- `page/cityrace.js` and `page/drift.js` do not give the player a car: for an event with `only`, a copy that calls
  `career.addCar` first was used (not committed).
- A far place's events and traps carry `far: true`: tonight's list, the last-events filters of tools/seasons.mjs and tools/legend.mjs and the menu's place name ask it. Events out there are `beside` and `late`.
- `race()` in campaign.js has no rivals on a far road: it only runs `rules`. An event there is you and the clock.
- A sixth entry of `ISLE` (js/wangan.js) would be a low wall between the two ways on the bridges; it was taken out, because the lines of js/leadline.js know no wall in the middle of a road. js/fartraffic.js `gate` takes only blocks shorter than 60 m for a toll gate.
- Its near board stands behind the drift zone's finish gate (s 2088): in front of it, it hid the gate's own board.
- `leadOn` (js/leadline.js) looks up to 19 places ahead along the way for an edge or a corner it has to turn in for, in both directions. On a slip road the way changes roads, and `off`, `dl` and `dr` are measured from the middle of another road from there on: compare them over a change of `leg` only after shifting them.
- A loop race with `fleet` takes its rivals' strength from `skills: { id: n }` (or `skill`) on the event: `keen` is read
  only by street races. In `miyabi1` they are 0.78, 0.8 and 0.83.
- The automatic driver of page/events.js is a poor yardstick for a loop race: at 0.9 it is last in `race4` in a stock
  Suisei by 230 to 660 m, and in the Miyabi it touches a wall ten to thirteen times a lap.
- `tools/shot.mjs` with `d: 5` did not show Hoshimi Parking (it showed a ring road): for the car park use `C.put(5, s, lat)`
  in a page script. Why was not looked into.
- `tools/fast.mjs` does not know `only`: it tries the Stallion's drag race in every car. Its `pace` (0.998) was set so that
  the tool passes and a good run in the Stallion wins by about a metre.
- tools/page/events.js seeds each event by its place in the list: events after a new one get other chance numbers and other lines. To compare with an older build, leave the new kind out of `LOOP` in a copy.
- tools/racer.js takes `still: true`: it brakes for a standing car and leaves the lane of a slow one. Without it the driver is as before. It has no reverse: tools/page/pursuitrace.js backs out for it after 1.2 s at a stand.
- `GATES` must leave room for three lines (lane guide in the middle, gold ghost 2.1 m left of it, racing line): after moving one, or after a change to handling or to the racing line, run `tools/gymkhana.mjs`, then `page/daikoku.js PART=events`. A gate where the car brakes for a hairpin catches a sliding tail even when the line fits: the third stood at s 1249 and cost every driver three cones; it is at 1232 now.
- `tools/car.mjs` compares laps at three driver levels (0.8, 0.9, 1): aero helps the weak driver most and can break the 1 %
  limit there while the middle one is far from it.
- `tools/page/runs.js` drives without overtaking and gives the player a car by chapter: for an event with `only` a copy was
  used that adds the car and passes `true` as the router's last argument (not committed).
- The Tengu is 2.01 m wide and 4.94 m long, the longest nose-to-tail after the Stallion: 0.35 m a side in the toll gate's
  2.70 m gaps. Its event starts behind the gate.
- Your car can be wrecked only while `camp.mortal` (events, battles, free roam after the lessons). A new kind of event needs an end for it in `ail` (js/campaign.js): `job.end`, `battle.end` or `end(false, WRECK)`.
- `fit` on an event is no limit (`cls` is): the class its rival was made for. A boss event has no `cls`, so ask for `e.cls || e.fit` where their car matters.
- Everybody you race takes damage (`mortal` in js/takedown.js). `firm`: who is never spun, `BOSSES` anywhere and anybody in a duel or tandem. A duel ends when `r.harm.out`. A tandem's partner is `camp.duo.foe`, not in `camp.rivals`. On a mountain road `r.dir` is set and `shove` is as the driver sees it.
- `tactics.keeps(lane)` is asked by the ring's traffic (js/campaign.js) before a new car goes on the road; it is asked after the chance is drawn, so nothing else changes. Downtown's traffic does not ask.
- A block's `at` is metres driven from the start: moving a start spot moves its road blocks. `tools/hotrace.mjs` says when one is near a tunnel.
- The side of a gap is `sides(blocks, n)` for the n-th start of that event since the page was opened: `side` in js/career.js is the first
  one only. A test that starts an event twice must read `camp.hot.now.gap`.
- Nobody is stopped in a gap (`CLEAR`): a rival standing there shuts the road for everybody. The traffic waits `QUEUE` metres off both ways.
- An optional event that asks for a class must be left out in `onlyCarFor` (js/slips.js), or it holds somebody's car back from a sale.
- `own` of the event is how strong its field is: after a change to handling, traffic or pursuit run `PART=rate`. Ten goes are few: the
  podiums of the same build differ by two or three either way with another `SEED`.
- In a page test change district with `C.E.enter(di)`, without a road: a wrong name there leaves the police on another road than you.
- `t.ty`, `t.o` and `t.len` of a traffic car can change each time it appears (`t.guise`, 0 is its own body). Do not keep them
  across a drop. A new place that lets cars appear calls `camp.mix.wear(t, road)` after its own chance and `bare(t)` when it
  refuses; every way to take a car off the road goes through `camp.drop`.
- A traffic model may name its own `mass`; without one it goes by length, as before.
- In `D.shot` a traffic entry may name a model: `traffic: [[80, -5.4, 1, 'Dekotora']]`.
- `gates: [[s, way]]` in a far road's record: blocks right across, there only while `road.open()` is false (js/net.js hands it `streets.ramps`). They replace `shut` where a road goes on.
- `narrow: true` on a far road: the racing line, markers at the kerb and tools/leadline.mjs treat it as the pass. `calm`, `thin` and `most` slow and thin out its traffic (js/fartraffic.js).
- The ground is one function: what is built beside the road asks `ground(x, z)`. A corner of its grid that pokes through a wall or a bridge is put right with `steep` there, not by moving the wall.
- `ease` on an event loosens its par times (js/runs.js): on a narrow road there is no room to overtake or to be wrong once. After a change to handling run `page/tama.js PART=events` and `page/tofu.js IDS=tama2`.
- The full map puts a far road's name to the right of it when the road lies at the left edge (js/gps.js `brim`).
- A new marker, find or zone needs 30 m from every place and thing: `tools/hideouts.mjs` says so. It found the start of a race from main 5 m from the emergency bay, which then moved to s 565.
- `round` must give both cars of a pair the same answer to "whose turn is it", or each waits for the other for ever. The long lorries of js/haulers.js showed that. After a change to it, or a new long model, run `PART=falls` a few times: the traffic there is by chance.
- A test that widens the road (`C.half = () => 400`) must shut the places too: `C.hideouts?.set(false)`.
- The train moves in `road.tick`, which the campaign's traffic step calls: a test that empties `C.traffic` stops it.
- `ease` of the three events was set by one automatic driver: after a change to handling run `page/shonan.js PART=events`.
- The change between lake road and side road happens in `Campaign.turnOff`, not in the slip road code: heading and `lat` change there, the place in the world does not. It draws no chance.
- A new kind of rival road needs `narrow`: `passRival` and `passRace` take the road from `duelRoad`.
- `tools/gps.mjs`, `tools/racemap.mjs` and every other tool with a browser use port 8123 unless `PORT` is given: in a worktree that tests somebody else's build. Compare a file from the server with your own first.
- `e.hot` now has two kinds: with `hot.hill` it is no race, has no rivals and lies on the pass. Code about the six races must ask `e.hot && !e.hot.hill`.
- `h.margin` is set by `send` each step there: 0.05 in the gap of the road block. With 0.4 a block car that you had clipped shut the gap for them, and they stood in front of it for ten seconds.
- `page/passruns.js IDS=all` now drives this event too, with a driver who knows nothing of the police. It draws nothing from the others: their lines are the same.
- `pace` in a `LINK` is how fast the traffic goes under the cover (12.5 without it).
- js/mix.js: a road named in `SHARE` lets the town models in, scooters too.
- `shonan-way` is flipped: its tunnel is at its start and its mouth at s 412. Code that thinks a side road begins at its mouth asks `far.flip`, or uses `far.metres(s)` (metres out from the main road) and `far.clear(s)`.
- The mirror is one level plane for road and river. Up on the bridges the road has none (`level` in `DRESS`).
- The first 260 m past its start tunnel (to s 560) can only be reached by turning round after the slip road, as at Shibuya. No event or marker stands there.
- `embers` and `four` in the state for `fx.car` are the player's alone: rivals have neither.
- The define `POOLS` is on the ring's roads only while the campaign runs. Casual mode compiles the old text.
- A new marker, find, zone or hiding place needs 30 m from every station: `tools/fuel.mjs` says so.
- **The grand loop** (`loop1`, `grand: true`) has `streets.ramps` on, so nothing there may take that to mean free roam. Its start line is at bay s 1334: run zones, cats, bays, hideouts and stash after moving it, little of the bridge is free. No rewind, ghost or resume: 19 minutes are too long to keep.
