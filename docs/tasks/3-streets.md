# Task 3: streets of the downtown grid

Read CLAUDE.md and docs/tasks/2-road-network.md; the network must be merged first. You own js/districts/downtown.js and js/districts/junction.js (new). Task 4 fills the blocks, so leave everything beyond 12.4 m from a road centre to it, except things that span the road.

Build: wet asphalt with the same mirror, puddles and paint as road.js (`roadMaterial`; add a second material rather than changing the shared one, and pass it to the mirror through `roads:` in `pipe.render`). Junctions with rounded or chamfered kerbs, zebra crossings on all sides, stop lines, turn arrows, manholes, patched asphalt. Traffic signals that show the real phase from net.js, blue direction boards before junctions naming real quarters in Japanese and English, street lamps in a warmer or cooler tone per quarter, wires, guard rails, bicycles, vending machines, taxis at a rank. A railway viaduct over the Shimbashi side with a passing train. Tunnel mouths at the four gates. The lit dividers and overhead signs of the tunnel forks, for all tunnels in campaign mode. A far skyline so the ends of streets are never empty: end every long view on something bright.

Limits: nothing inside |lat| 7.6 below 5.2 m except the dividers. Build under 700 ms, under 350 k triangles for your part, `update` under .3 ms.
Check with `tools/shot.mjs` at eye level and from the chase camera, dry and in rain, in all four quarters. Report under 200 words with numbers and the best shots.
