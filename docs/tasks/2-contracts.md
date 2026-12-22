# Contracts for tasks 2 and 5

Read with 2-road-network.md. js/net.js is frozen: only the lead changes it. If something here is wrong, say so in your report; do not work around it.

## Words
- Ring: di 0 to 2, roads `roppongi`, `shinjuku`, `bay` (`RING[di]`). Downtown: di 3 (`DOWN`), eight roads. World x, z downtown = plan x, y.
- Open road: `path.open` is true, no tunnels. Gated: `hibiya` and `yasukuni`, both ends run into the standard tunnel.
- Crossing: `ROAD[id].cross`, each `{s, j, road, cs, back, on}`: `back` / `on` say whether this road goes on below / above the crossing. Ring roads have none, so `crossAt()` is always null there.
- Signal time is `S.t`, everywhere: lamps and cars both call `signal(j, axis, S.t)`. Only junctions with `j.lights` have signals. The others are two-armed corners.

## State
- `S.di` is 3 downtown. `S.road` is always a road id from net.js, on the ring too (`RING[S.di]`). It is set at boot as well.
- `DEFS`, `E.defs`, `camp.paths`, `off`, `loop`, `G`, `local`, `where`, `% 3` stay ring only. `E.defs[S.di]` is undefined downtown: guard it.

## main.js lends to Campaign (E)
- `enter(di, road)`: shows a world. `road` defaults to `RING[di]`, and to `hibiya` downtown. Sets `S.di`, `S.road`, `D.path`.
- `setRoad(road)`: same world, other road. Sets `S.road` and `D.path` and nothing else: no rebuild, no hiding.
- `forks`: a getter. **Null until the campaign has started**, because downtown and the forks are built then and not at casual boot. Always write `E.forks?.show(...)`.
- `worlds()` may now return four entries.

## main.js to Rig.update
`st` also has `road: S.road`. cams.js uses `st.path.open` and `crossAt(st.road, s)`. Casual passes a ring road, for which both do nothing.

## world[3] and js/districts/downtown.js
- Default export `buildDowntown(tools)` returns world[3]: every field of the other worlds (`mid, def, path, group, rm, lights, live, sky, amb, mat`) plus
  - `rms`: all its road materials (`rm` is the first). `pipe.render` gets `D.rms || [D.rm]`; `warm()` must clear `uRefl` on all of them.
  - `near(x, z, r)`: array of lamps within r metres of a place, from a coarse cell grid. pickLights uses it instead of the search by `s`.
  - `mid` is an empty group. `def.kind` is `'street'`. `live.update(dt, t, info)` drives the signal lamps from `signal()`.
- Also exports `buildForks(tools)` returning `{ group, show(road) }`: dividers (`FORK`) and overhead signs at both ends of that road, in ring tunnels and gated ones. `show(null)`, an open road or an unknown one hides them all. main.js adds `group` to the scene.
- Dividers are the same in every tunnel, also where only one way leads on, so the swap stays unseen. Signs stand 50 m either side of the swap point and face the driver who still has the choice: at the end of a road they show `exits(road, 1)`, at its start `exits(road, -1)`, named with `exitName`.

## js/city.js
- `cityTraffic(camp, dt)` moves, spawns, collides and poses all traffic downtown. `clearCity(camp, r)` drops cars within r metres of the player by world distance (no r: all).
- Campaign calls them when `S.di` is 3: from `traffic(dt)` and `clearTraffic(r)`. Cars are the objects in `E.traffic`, with `t.road` added. All other fields keep their meaning: `s`, `lat`, `v` (signed along the road), `dir`, `len`, `wid`, `mass`, `lane`, `on`, `o`.
- city.js may use `camp.E`, `camp.body`, `camp.path`, `camp.bump(o)`, `camp.feat(...)`, `camp.drop(t)`, `camp.ev`, `camp.mode`. `bump` works in the player's road frame: `o = {s, lat, v, vl, len, wid, mass}` and it changes `s, lat, v, vl`.
- At a swap from or into downtown Campaign shifts the cars on the player's own road by the same `ds` and sets their `t.road` to the new road, and drops all others.

## Campaign
- `camp.path`: getter, the current road's path. The ring uses `camp.paths[di]`, downtown `ROAD[S.road].path`.
- `put(di, s, lat, v = 0, road)`: same defaults as `enter`. When only the road differs it calls `setRoad`.
- Forks: `E.forks?.show(this.mode === 'roam' ? S.road : null)` in `marks()` and after a hand-over, `show(null)` in `leaveMode()`. Collide with dividers in `roam` only. `pick(road, dir, lat, fixed)` with `fixed` true in every mode but `roam`.
- Swap forward: `s -= L - 2 * SWAP`. Swap back: `s += newL - 2 * SWAP`.
- `camp.hud()` adds `car: { road, s, lat, psi, v }`.
- Things on the map (`EVENTS`, `SHOPS`, `TRAPS`, `spots`) may have `road`. Without it they lie on `RING[di]`. A spot is near only when its road is the player's.

## Hand-over at a crossing
- The drivable shape is a cross. With reach rl across and rs along the current road (AABB of the turned car), a place is free if `|lat| + rl <= WALL` or `|s - c.s| + rs <= WALL`. In the second arm `lat` may only leave on the side where the crossing road goes on (its own `back` / `on`), and the current road's own end is a wall where its arm is missing.
- When `|lat| > HALF` (7.6) inside the box: `p = reproject(S.road, c.road, b.s, b.lat)`, `b.s = p.s`, `b.lat = p.lat`, `b.psi += p.turn` (kept within ±π). `u`, `w`, `r` stay.

## js/gps.js
- `createGps(kit)` returns `{ setTarget, clear, target, mini, screen, update(dt, car) }` as in 5-gps.md. `car` is `camp.hud().car`, `null` when there is no HUD.
- js/menu.js creates it and offers it as `menu.gps`. New lines needed in main.js and campaign.js are listed in the report, not edited in.

## Test hooks
- `shot({d: 3, road: 'chuo', s, lat, ...})` works like the other districts.
- New test scripts: tools/page/turns.js and tools/page/forks.js (driving), tools/city.mjs (traffic), tools/page/downtown.js (world), tools/gps.mjs (map).
