# Task 11: changing nights (track B, second)

Free roam is not the same every night. Some nights bring heavy rain, fog, or an empty city at 4 a.m., and pay extra.

## The nights
| Night | Looks and sounds | Drives | Bonus |
|---|---|---|---|
| Clear | As today | As today | None |
| Heavy rain | Harder rain, deeper reflections, wipers, thunder far away now and then | Wet grip, as wet events today | More fans for slides and near misses |
| Fog | Lamps as soft balls of light, skyline gone, neon glowing through | Dry, but you see about 120 m | More fans for top speed and clean driving |
| 4 a.m. | Hardly any traffic, half the signs dark, first blue at the horizon | Dry | More money for speed traps and time events started from free roam |

1. The night is chosen when a campaign session starts, clear about half the time, and changes slowly after 15 to 20 minutes of driving, through a tunnel so that the change is never seen.
2. One quiet line says so when it begins: "Fog tonight. Clean driving pays more." A small icon in the pause menu. Nothing permanent on the driving screen.
3. A switch in Settings: changing nights, or always clear.
4. Events keep their own weather (`ev.rain`), traffic and pay exactly as now, so their times and medals mean the same for everyone. The 4 a.m. money bonus is added after the result, on a line of its own.

## Build it on
- `E.rain(on)`, `S.wantRain`, `S.rain` and `roamRain` in js/main.js and js/campaign.js. `uRain`, `uFog`, `uAmb`, `uSky` in js/kit.js (`U`); each district sets its own in `def`, so blend from those values and put them back.
- Traffic density: `dens` in `traffic(dt)` in js/campaign.js and in `cityTraffic` in js/city.js, 0.8 in free roam.
- Dark signs: use the material's own per-sign `seed`, with a slow fade. Signs must never flash. That was a fault the owner reported.
- Fog must not wash out the picture: this game lives on dark blacks and strong colour. Look at it in all four places.

Put it in js/nights.js. Casual mode stays pixel for pixel as it is: `tools/check.sh casual` proves it.

## Done when
- Every night in all four places, driven through a change, with screenshots side by side.
- After each night the values are exactly those of a clear night again, also after an event, a shop and the title screen.
- Traffic, police and rivals still work with little traffic. Bonus money and fans are measured over 10 simulated minutes and stay within 1.5 times a clear night.
- Lightning is soft: no full-screen flash, and none with `prefers-reduced-motion`.
