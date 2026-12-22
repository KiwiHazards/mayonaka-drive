# Task 4: city blocks

Read CLAUDE.md and docs/tasks/2-road-network.md; the network must be merged first. You own js/districts/blocks.js (new), called by downtown.js as `buildBlocks(ctx, blocks)`, where each block is a rectangle {x0, z0, x1, z1, quarter} already set back 12.4 m from the road centres. Look at how js/districts/roppongi.js builds shopfronts and reuse its ideas (`Mesher.building`, `atlas.sign`, painted interiors); do not import from it.

Four quarters that are told apart at a glance at 150 km/h:
- **Jimbocho** (north-west): low, warm, wooden. Second-hand bookshops with shelves on the pavement, jazz cafes with a lit basement stair, coffee, instrument shops.
- **Akihabara** (north-east): tall and electric. Stacked vertical signs, radio parts stalls, arcades, cyan, magenta and green.
- **Shimbashi** (south-west): smoke and red lanterns. Grills under the railway arches, office blocks with a few late windows, steam.
- **Ginza** (south-east): wide, calm and rich. Department stores, a clock tower on the corner of the main junction, tall glass signs, white and gold light.

Corners matter most, because cars drift round them: every junction corner gets a designed building facing both ways, never a blank side wall. Side alleys with depth between buildings. No two identical fronts next to each other.
Limits: build under 1 s, under 900 k triangles in all with a cheap version for far blocks, one shared atlas of 2048, lamps only where they earn it. Check from the chase camera at every junction. Report under 200 words with numbers and the best shots.
