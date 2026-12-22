# State

Last updated 22 December 2026.

Repository: https://github.com/KiwiHazards/mayonaka-drive (public), default branch `main`.

## Live
Artifact "Mayonaka drive: Tokyo", https://claude.ai/artifact/WRfDi1CqaMZNJMfxJpdX91 (private to its owner), version `1797931790-101b`. That build is commit `28e5ac2` in this repository.
It has casual mode and the full campaign. Nothing after that commit is live.

## In `main`, not live
1. All source reformatted with Prettier. No behaviour change: see Checks.
2. Plug-in points for the next features, with placeholders behind them. **Do not make `main` live yet**: the garage and pause menu now show a "Mechanic" / "Setup" screen that only says "Coming soon".
   - campaign.js: `this.log = new DriftLog()`, stepped every physics step, `take()` feeds skill feats, `hud()` returns `slide`; inputs `clutch` (F, gamepad X) and `fine` (Z) are read but do nothing yet
   - menu.js: `createTuner(kit)` for the setup screen, `createSlideGauge` in the HUD
   - tuner.css and gps.css are linked and empty

## On branch `claude/modest-cannon-52gq4z`, not in `main`
| Task | State |
|---|---|
| 1 Drift tuner and mechanic | Done and wired in. `js/setup.js` (sliders, presets, defaults), `js/drift.js` (gauge data, feats, mechanic's findings), `js/tuner.js` (screen). No ride height slider. |
| 3 Streets | Done, not in the game yet. `js/districts/streets.js`, `junction.js`, `viaduct.js`, `forks.js` |
| 4 Blocks | Done, not in the game yet. `js/districts/blocks.js`, `quarters/*.js` |
| 2 Road network | Started on branch `road-network` (another account): `js/net.js` is merged here, turning, traffic and `downtown.js` are not written. `node tools/net.mjs` fails one check (`nearest` is up to 4.2 m off, limit 1 m). |
| 5 Map and GPS, 6 put together | Not started |

- `js/districts/grid.js` turns net.js into what the builders need: `makeGrid()` (roads, junctions, plots), `makeLayer()`, `phase()`, `LOOK`. Nothing in the game imports it yet.
- Fixed on the way: game keys no longer act while a campaign menu is open; rivals are matched to your car without its setup.
- "Clean switch" and "Clean hold" pay at most once every 25 s each: drift1 pays about 7% more than before, its score is the same.

| Check on that branch | Result |
|---|---|
| Physics at default setup, 7 cars, against the live build | Bit-identical |
| Casual mode, 18 frames | Pixel-identical |
| `tools/setup.mjs`: every slider, 1400 extreme setups, stored setups, mechanic | Pass. All six suggestions tested reduced the fault they name, the limiter one only slightly (70.0 to 65.1 s) |
| Soak both ways, keyboard flow, saves | Pass |
| `tools/grid.mjs`: layout | Pass |
| `tools/hide.mjs`: cells hidden behind buildings, 128 views | No visible change; most draw calls 447 before, 350 after, without car and traffic |

Downtown is about 920 k triangles in all and takes about 1.7 s to build in the container. It has only been seen in `tools/downtown.html`, never driven.

## Checks (all run on `main` on that date)
| Check | Result |
|---|---|
| Physics, all 7 cars, 240 s of random input against the live build | Bit-identical |
| Casual mode, 18 frames in 3 districts against the live build | Pixel-identical (difference 0.0) |
| 150 s drive each way round the loop | District swaps work, no bad values |
| Drift driver, tsubame, event drift1 | 5.9 points per metre, as before |
| Restart, quit, title, casual start by keyboard and buttons | Pass |
| Saves: first save, new device, old local copy | Pass, against a stub database |

## Never checked by a person or on real hardware
Frame rate on a real graphics card, music and engine sound by ear, handling feel, a real gamepad, difficulty of chapters 3 to 5 (balanced with a clumsy automatic driver), the live cloud save.

## Known small things
Downtown: Akihabara and Ginza glow strongly up close, three corner designs per quarter repeat, far sign lettering is hard to read, parked taxis and bicycles are simple.
Lifting off the gas alone does not start a slide at the default setup (it would change today's handling).
Traffic cars overlap each other now and then in long drives. Every campaign car has the same dashboard in cockpit view.
