# Task 54: Hot pursuit, the second pack

The owner's words: "police and chase upgrades. I want more of that Need for Speed Hot Pursuit feel across some sections of the game, and those sections of gameplay to be more fun and exciting."

The police are there and they work: patrols, a warning, five levels of heat, road blocks, spikes, a helicopter's lamp, blackouts to hide in, three tools for each side, four nights in a patrol car. What is missing is the drama round them. A chase today is a line of text and cars behind you. In the games the owner means, a chase is a race with the police in it, a radio that talks about you, road blocks you see coming and choose a gap in, cars you put into the wall in slow motion, a number that climbs, and a second career on the other side.

This is a plan for several branches and pull requests, not one. **Part A comes first and alone.** After it the parts are one pull request each. Suggested order: A, B, C, D, E, F, G. C is the heart of it: if time is short, do A, B and C.

Read [19-start-here](19-start-here.md) and [agents](agents.md) first: their rules apply. Read CLAUDE.md, and in STATE.md the sections Police, Hot pursuit pack and Lights out, Hidden parts and tougher "Shake them", Takedowns, Film replays, Rewind.

## Before you start
- Tasks 46 to 52 are being built in another session (new cars, driving school, zones, stamp book, lucky cats, night cups, test drives). Task 53 (the car plan) is another person's. Look at the open pull requests first.
- Task 45 (the big map) is planned and not built. Everything here must work on today's map. Where a part says "when the Wangan line exists", leave a line in your report and build nothing for it.

## What there is, and where
| | File | |
|---|---|---|
| Who comes, heat, fines, road block, "Shake them" | js/police.js | `HEAT`, `LIMITS`, `PACK`, `PLACES`, `BOX`: the balance. `hud()` is the one line on the screen |
| A car that hunts | js/pursuit.js | `Chaser`, `hunt`, `carry` through tunnels, `sight`. Knows nothing about police |
| Their two cars | js/squad.js | Patrol and Interceptor |
| Night patrol, you in a police car | js/patrol.js | `UNITS`, `RUNNERS`, `NERVE`. Runaways are `Runner`s of js/jobs.js |
| Tools | js/toolbox.js, js/tools.js, js/heli.js | spikes, road block, helicopter lamp; jammer, pulse, decoy. `legal` says where |
| Hiding | js/blackout.js | lamps off, `shows`, `search` |
| A shove that counts, the slow shot | js/takedown.js | rivals in races; police only in "Shake them" |
| Events | js/career.js | type `shake` (five), `patrol` (four), three in blackouts |
| Tests | tools/page/police.js, patrol.js, blackout.js, pursuitcost.js, tools/patrol.mjs | `WHAT=chase ... RUNS=10` gives the share of escapes |

Where the police do not go today: the mountain pass, Hoshimi Parking, into events other than their own. `WALL`, the lanes at 5.4 and `LIMITS` only fit `di` 0 to 3.

## What the owner has decided, and what follows here
- No health bars. So a police car shows what it has taken (a lamp out, a bonnet up, smoke, a crooked line) and a chase shows its state in plain words, as now.
- Fines never take more than 4 % of your money and never a car. Being caught in an event ends the event. That stays.
- Nothing flashes at random. Police lamps turn in their own steady rhythm, as now; nothing new strobes. Reduced motion (Settings) switches off every slow shot and camera move of this plan.
- On a phone nothing lies over the middle of the road, and a new button needs a very good reason.
- Fun and possible first, then hard. Every new event is won by the average automatic driver in a fair share of tries before it goes in; the shares are in the report.
- Only add. The nine police events there are (five `shake`, four `patrol`) keep their rules, times and pay. They get the new sights and sounds of part A. If part A or C moves the automatic driver's share in any of them by more than 15 points, find out why and put it right.
- Free roam chases may change: that is what was asked for.

## Part A: a chase you can hear and see (first, alone)
The ground for everything else. No new rules of who wins.

1. **One place that knows what happened.** A chase tells its story as plain events: seen, lost, found again, heat up, a unit joins, a unit out, a road block set (road, s), spikes laid, the helicopter up, a tool used, boxed, caught, away. One small emitter on `camp.police`, written to from police.js, pursuit.js, tools.js and patrol.js. The radio, the report, the cameras, bounty (part B) and tests all listen to it; none of them reads police.js's insides. Nothing listening may draw chance from the tape or change the drive (CLAUDE.md: Rewind).
2. **The police radio.** A voice you read: one line at a time at the right under the speed, small, in the green of an old display, gone after three seconds, never two at once, the important ones first (a road block ahead beats chatter). Lines come from what is true: your car's colour and model ("white Tsubame"), the road and direction ("north on Hibiya-dori"), your speed, the heat, who is out. A road block is called with its distance, and that is how you know it is coming. About 120 lines in their own file (as js/taxi-lines.js), short, dry, a little Japanese (了解). With each a radio click (the `radio` effect that exists), turned down. In a patrol car you hear your own side. A switch in Settings.
3. **A unit that has had enough.** Today a police car put out of a "Shake them" is gone. Now it shows: sparks at the hit, a lamp bar half dark, smoke, it slews across a lane and stops with its lamps still turning. In free roam too: a hard enough shove into a wall or traffic, by the rule js/takedown.js has for a push that is meant, puts a unit out for the rest of that chase. Units that come later are not slower for it. Heat rises for each.
4. **The slow shot for the police.** js/takedown.js has it for rivals: 1.2 s at a third speed, the car steering itself, only in a calm moment, never closer than 15 s to the last. The same for a unit put out, for a road block broken at its gap, and (from behind, looking back) for the moment a chase is lost. `film` in js/main.js: a replay comes first, then this.
5. **A look behind.** While a chase is on, the rear-view is what matters. A small mirror strip at the top (desktop and landscape phones only, off in the cockpit camera which has its own) drawn with the road mirror's means if the cost allows (`pipe.reflect`), else a key and a held touch that looks back. Measure: at most 15 % more frame cost while a chase is on, none otherwise. If it cannot be had for that, build the key alone.
6. **The report.** After a chase, one card: how long, top speed, units put out, road blocks passed, spikes missed, cost to the city 被害額 (a made-up sum that grows with everything you broke), heat reached. Best of each in Records. No pay yet beyond what `HEAT` pays today: part B makes it count.
7. **Sound.** The siren exists. Add a second, different siren for the Interceptor and a long horn blast for the heavy unit of part D, within js/music.js's means (`P.duck`, `part()` are explained in CLAUDE.md). A headless browser cannot judge sound: write sound files and ask the owner to listen.

Done when: `node tools/chase.mjs` (your test: the emitter's order over made-up chases, every line's words filled in, no line longer than the HUD holds at 390 px, exits with 1); `tools/page/police.js WHAT=state`, `chase` at every heat, and `soak` pass with shares within 15 points of before; `tools/page/rewind.js PART=exact` passes; `tools/page/pursuitcost.js` within the limit below; stills of the radio, a unit out and the report at three sizes; casual 0.0, physics identical.

## Part B: bounty and the wanted board
A reason to let a chase run instead of ending it.

- **Bounty** 懸賞金 is worked out from a chase's report when you get away: time, heat, units out, blocks passed. Caught: nothing, and the fine as today. It is fame, not money: `state.wanted`, a total and your five best chases, only once there is one.
- **Wanted level** 1 to 10 from the total. Each level gives something that changes no race: a tool's second or third level (longer jam, wider pulse, two decoys), a plate frame, a sticker, a paint above `LOOK_MAX.paint` nobody else gives, and at 10 the retired patrol car at a police auction (with task 53's `tools/car.mjs` if that exists, else a prize body kit for the Royale).
- **The board** at Last Chorus (js/bar.js): this month's ten best chases in the city, nine of them made up from the rivals (their names, cars and sums rise as chapters pass), yours among them. Beat the one above you and they send a message (js/messages.js has the means).
- **A poster.** At the police boxes 交番 downtown that exist in the scenery (or two new small ones, built once), a wanted poster shows your car's shape and colour from wanted level 3. One picture drawn on a canvas, not a model.
- The level never makes free roam harder by itself. Heat does that, as today.

Done when: `node tools/wanted.mjs` (bounty from random reports, levels, the board over chapters, saves old and broken, `reads`, pay and prizes exactly once, exits with 1) and `tools/page/wanted.js` (a chase won and lost, the card, the board, the poster) pass.

## Part C: hot pursuit races
The thing itself: a race with the police in it.

- **Events of type `pursuit`**, six of them, chapters 2 to 5, at the end of `EVENTS`, never needed for the story. A loop race as js/campaign.js `race` runs one (four to six rivals), point to point or laps. After a set distance the police join: from behind, from a side road, parked on the hard shoulder with lamps off until the field goes by.
- **They chase everybody.** A unit picks the nearest racer, you or a rival. A rival who is boxed or shoved out is caught: he pulls over and is out of the race (the takedown's `r.down`, but for good; never a boss). So the police can win you places, and you can leave a rival to them. You caught: the event ends, as in "Shake them".
- **Road blocks are the set pieces.** Two to four of them at fixed places in each event, called on the radio 400 m ahead: cars across the road, flares, one gap a car and a half wide, on a different side each time the event is driven. Rivals take the gap too, one at a time, and one of them sometimes does not make it. From chapter 4 spikes lie in the easy gap, and the other gap is between a car's tail and the wall: hit the tail and the car turns away (js/police.js `barricade`, js/crash.js).
- **Tools are allowed here** (`legal` in js/tools.js): yours from the bar, and from chapter 3 one rival carries one and uses it on the police, never on you.
- **The end**: first over the line among those still running. Medals by place. Pay as a race of its chapter and bounty as part B counts it. Rewind three times, as in races.
- **The last one, "Seacrest run"** (a better name is welcome), chapter 5: two laps of the whole ring at night in the rain, five rivals, heat rising to the helicopter, four road blocks. The showpiece.
- Later, in the same pull request or the next: two on downtown's closed courses (js/cityrace.js, with `Chaser`s, which find their own way downtown).
- Police and rivals in one race is new for js/clash.js (rivals hitting traffic and each other) and js/rewind.js (`world`): a unit is one more car there, and `tools/page/clash.js` must still say 0 overlaps.

Done when: `tools/page/pursuitrace.js PART=rate|rules|shots` (each event ten times with the average, good and poor automatic driver: the average one on the podium in at least four of ten and caught in no more than three; every way it can end; a rival caught, a rival through a gap, you through each gap) passes; `tools/page/events.js` matches the live build in all 24 loop events; `tools/page/rewind.js PART=exact` with a pursuit race added; `tools/page/pursuitcost.js` within the limit.

## Part D: more kinds of police
Heat today means more of the same two cars. Each level should look different in the mirror.

Built on 29 December 2026 (STATE.md, "Fewer chases, faster police"): the unmarked car, the Pursuit Special (its own model, not a body of js/fleet.js) and both on night patrols. Still open: white bike, heavy unit, the tactics, `WHAT=units`. The owner found chases too frequent: keep `BEAT` in js/police.js as rare as it is.

| Unit | From | What it does | Weak point |
|---|---|---|---|
| Patrol car (there) | heat 1 | follows, boxes | slow |
| Unmarked car 覆面 | heat 1, expressways only | a plain dark saloon in the traffic. A red lamp comes up on its roof when you pass it too fast: no warning first | it starts beside you, not behind: one burst and it is in the mirror |
| White bike 白バイ | heat 2, downtown only | a police motorcycle: through any gap in traffic, never boxes, never rams. Calls your place so nobody loses sight | no weight: a touch puts it out. Gone on any straight |
| Interceptor (there) | heat 3 | fast, comes alongside, pushes | light |
| Heavy unit | heat 4 | a big 4x4 with a bar on the nose. Comes towards you head-on down your lane, once, announced on the radio and by its horn | cannot turn: change lane late |
| Pursuit special | heat 5 | a sports car in black and white: any body of js/fleet.js with a police design (js/livery.js) and a lamp bar on the car's `roof` spot (task 53 part A gives every car one; until then measure the seven yourself in a small table). As fast as you are | only two of them, ever |

- The total stays what `PACK` allows: new units take places, they do not add cars. Draw calls are at the limit already.
- The bike needs a model with a rider and a way to lean; nothing else on two wheels exists. If it cannot be made to look right, leave it out and say so: a bad bike is worse than none.
- **Tactics**, each called on the radio first: a rolling block (two units ahead slow together, from heat 3, expressways); the push at the rear corner that turns you (a unit holds your rear quarter for a moment, then steers in: your car's `swing` is the physics for it, and counter-steer saves it); the helicopter laying spikes ahead of you where it has the lamp on you (from heat 5).
- Units are quick for what they are and a little quicker when you are (`spec(kind)` in js/police.js). Keep that: no unit may gain on a faster car on a clear straight by more than it does today.
- Night patrol (js/patrol.js `UNITS`) gets the heavy unit and the pursuit specials as cars you may be given.

Done when: each unit met and beaten by its weak point and lost to without it, in `tools/page/police.js WHAT=units`; shares of escapes at each heat within 15 points of before part D, or the new ones argued for; `tools/page/hull.js` for the new models; stills of each by night from the chase camera and in the mirror; `tools/page/pursuitcost.js` within the limit.

## Part E: the road on your side
Ways to end a chase that are not "drive faster".

- **Places to hide**, twelve: an alley mouth, under the railway, a car wash with its shutter half down, behind a row of lorries at the bay, the tea house's car park, the door of Hoshimi Parking. Out of sight, roll in, lamps off (L), stand still: the search ends in a third of the time. A unit that drives past the mouth looks in: lamps on and it has you. Marked on the full map once used. js/blackout.js has the means (`shows`, `search`); this works on any night.
- **Things that fall**, eight, in places with room: scaffolding at a building site, a tower of crates on the pier, a big shop sign on two legs, a water tank on stilts, a stack of pipes on a parked trailer. A marked leg to hit (red and white stripes, a work lamp). It comes down across the road behind you in a second and a half, puts out or holds up every unit within 40 m behind for ten seconds, and lies there until the next night. Not in tunnels (no barriers in tunnels), not where it could close the only way. Each is a few boxes that tip, drawn in the pixel style, with dust: no physics engine.
- **Tight ways**: three gaps only a small car fits (between bollards into a covered arcade, a footpath under the viaduct), by hull width (js/crash.js `HULL`). The white bike follows; nothing else does.
- **Hoshimi Parking** in a chase: they do not come in. Units wait at the door for 40 s, then heat falls by one. Coming out before that into their arms is your own doing.
- Rivals never use any of it. Tonight's list (js/nightly.js: a new kind needs its lines there) gets "Lose a chase by hiding" and "Bring one down on them".
- `tools/taxi.mjs`, `tools/finds.mjs`, `tools/stash.mjs` and `tools/legend.mjs` want their places 30 m clear of anything new.

Done when: `tools/page/hideouts.js` (each place: reach it, hide with lamps off and on, a unit passing; each falling thing: hit and missed, who is under it, there again next night; the tight ways by car) passes; at most 10 more draw calls in any district; stills of each by night.

## Part F: the other side, a second career
Four nights in a patrol car exist. Make it a ladder.

- **Rank** 1 to 10 for the police side from its medals, shown on the patrol screen: its own cars to be given (part D's), its own tools' levels.
- **Interceptor** (new, four events): one runaway in a fast car, alone, on a long way through the whole ring. He uses tools on you (a jammer makes your radio and map fail for some seconds, a pulse cuts your engine). Stop him before he reaches the tunnel to the next prefecture.
- **Rapid response** (new, four events): no runaway. A call across the city, a clock, lamps and siren on, traffic moving aside for you (js/city.js and the ring's traffic pull to the kerb when the siren is near: also true for every police unit from then on). Two seconds added for every car you touch, five for a wall.
- **Hot pursuit from the police side** (new, three events): one of part C's races, and you are in the unit that joins it. Stop as many as you can before the line; medals by how many.
- Runaways are never a rival of the story (js/patrol.js `RUNNERS`). Every way a patrol can end today still holds.

Done when: `node tools/patrol.mjs` and `tools/page/patrol.js PART=drive` for every new event (the average automatic driver's medals reported, nobody stuck in 20 runs), `PART=rules` for rank and what it gives.

## Part G: a chase on the mountain
Nobody follows you up the pass today (`tools/page/passpolice.js` proves it). The best chase road in the game has no chases.

- **Only in its own events at first**: "Down the mountain" (chapter 4, you chased from the lookout to the tunnel by two Interceptors, at night, no traffic) and "Over the top" (chapter 5, a hot pursuit race up and down). Free roam on the pass stays as quiet as it is unless the owner asks.
- The pass is 5 m wide each side with one lane each way: `PLACES`, `BOX`, lanes and `WALL` in js/police.js need their own numbers there, `Chaser` must hold the road on a slope (`path.y`, `path.slope`), `carry` must take units through the one tunnel. No road block in a hairpin; one on the long straight below the tea house, with its gap on the valley side.
- The six drains (js/gutter.js) are yours to use and not theirs: a unit stays out of them. That is the way to win.
- `tools/page/passpolice.js` then proves both: nobody in free roam, somebody in the two events.
- When the Wangan line of task 45 exists: three lanes each way is where part C's races and part D's heavy unit belong. Not before.

Done when: both events driven by `tools/passdriver.js` (and with `DRAINS=1`) at sensible shares; units never off the road, in a wall or in the air over 100 runs; `tools/page/pass.js` and `tools/page/hills.js` still pass.

## Shared with task 53 (the car plan)
- You need a `roof` spot on every car for the lamp bar; task 53 part A adds it. Until it has, keep your own small table for the seven and take theirs when it is there.
- A police design on a body goes through `h.setDesign` (js/livery.js) and parts through `career.worn(id)`-style calls as for any car; a car's paint shader is patched once (CLAUDE.md).
- Their flatbed lorry (part F there) may stand in your road blocks if it exists.
- Both of you add to js/career.js and js/menu.js: only at the ends of lists, nothing moved, so the two merge.

## Limits, for every part
| | Limit | Now |
|---|---|---|
| Draw calls, worst place, with a full chase | 550 | 549 with four police cars and the helicopter (`tools/page/pursuitcost.js`) |
| Frame cost of a chase over the same street without one | no more than today, plus 15 % for the mirror if it is built | 26 to 80 draw calls more |
| Cars in a chase | what `PACK` says today | 2, 3, 4, 5, 6 |
| Nothing per frame | no object made while a chase runs: units, flares, sparks, lines from pools | as now |
| Casual mode, physics, the 24 loop events | exactly unchanged | `tools/check.sh casual BASE` 0.0, `tools/physics.mjs BASE`, `tools/page/events.js` |
| The nine police events there are | shares within 15 points | `tools/page/police.js`, `patrol.js`, `blackout.js` |
| Rewind | the same input gives the same drive | `tools/page/rewind.js PART=exact`; chases clear the tape as now, pursuit races do not |

## What nobody can check in a headless browser
Whether a chase is tense, whether the radio is too much, every sound, real frame rate with six units, how a road block reads at 200 km/h on a phone. Say so in every report, and give the owner a list of three things to try first after each part: for A, pick a fight at heat 3 on the bay bridge and read the radio; for C, the first pursuit race; for D, the unmarked car on the Shinjuku expressway.
