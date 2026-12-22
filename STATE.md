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

## Asked for, not started
The owner's latest request, in HANDOFF.md: drift tuner and mechanic, a grid of new roads, an interactive map with GPS. Only the plug-in points and the designs exist. No feature code was written.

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
Traffic cars overlap each other now and then in long drives. Every campaign car has the same dashboard in cockpit view.
