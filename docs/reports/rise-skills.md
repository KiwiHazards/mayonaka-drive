# 60 Driver level and skills

## For STATE.md
**Driver level and skills** (js/skills.js, js/skills-ui.js, skills.css; pause menu, Your rise, Driver skills). Everything on the road brings driver points: events by medal (400, 300, 220; a better one later the difference, the same again a little), battles, duels made on the fly, chains, dares, stars of traps and zones, escapes by heat, takedowns, police cars put out, taxi, jobs, 8 a kilometre. They make levels 1 to 40 (130 points for level 2, 100,060 in all: level 10 in the first hour, 40 after about 17 hours of an average player, a sum on paper). A level brings a skill point, every fifth one two: 48 in all, and the five trees cost 95.
- **Five trees of eleven**: Impact (Bruiser, Breakthrough), Drift (Style, Speed), Police (Ghost, Outlaw), Street racer (Slipstream, Nerve), Garage (Mechanic, Dealer). A first skill for a point, then two ways of five for 1, 1, 2, 2 and 3. One after another; both ways of a tree may be taken. Taking all points back is free, not with the police behind you.
- **The screen**: the trees as neon tubes on a dark wall. A lamp is dark, lit from outside (open, a ring calls) or burning, with current running up the tube. A card for the lamp in hand: what it gives, what that adds up to with everything else you own, the way it lies on. Three shapes: all five side by side (1000 x 560 and up), one from the ground up, one on its side. Arrow keys, pad and touch (a tap shows, the second learns).
- **Beside Kintsugi**: the seams of js/kintsugi.js are about a hurt car lasting longer, so the Impact tree is about dealing blows and driving through. A button on the screen leads there. `hurt` (15 % at most from skills) multiplies with the seams. No skill gives `limp`; its hook in js/campaign.js still works.
- **A new level** waits for a quiet moment on the open road: one line, a run of notes, a ring of light round the car, light at the edges. The result card of an event says what it brought.
- **Every effect of js/perks.js works in the game** (hooks in campaign, police, pursuit, tools, bays, slideboost, harm, career, sell, mechanic, finds, wanted) and is nothing at 0: 23 of them tried off, on and off again.
- An older save starts at the level its medals, stars, kilometres, chases, battles, rides and jobs are worth, once.
- Saved as `state.rise.skills = { xp, got }`, only once there is something in it.

## For CLAUDE.md
Tools:
| `tools/skills.mjs` (`SHOW=1`) | Driver level and skills: the curve, the trees and what they add up to, old, new and broken saves, 12,000 random moves read back; the shops, mechanic, rumours, bays, bounty, money and the push out of a slide with a perk and without (Node, exits with 1) |
| `tools/page/skills.js PART=perks\|road\|screen` | In the game: every perk of the road off, on and off, all 0 in an event; driver points, the moment of a level, a rewind, an old save, the result card; the trees by arrow keys and taps, nothing cut off, pictures (`screen` also with `TOUCH=1` at both phone sizes, up to two minutes) |

Code map:
| js/skills.js | Driver level and skills, pure (Node): `TREES`, `NODES`, `XP` and `worth` (what brings how much), `learn`, `forget`, `seed` (an older save's level), `perks`. The balance is at the top |
| js/skills-ui.js, skills.css | The trees (`place`: where a lamp hangs in each of the three shapes), the card, and the road: driver points, a new level, what a rewind takes back |

Things that bite:
- A new perk needs its hook asked through `camp.perk(id)` (0 in an event) or, for the garage, `career.perk(id)`; js/career.js asks `this.road?.(id)` for what belongs to the open road (`cash`, `fans`). 0 must leave the number as it was, to the last bit.
- `tank(more)` in js/campaign.js makes the nitro bottle bigger: `spec.bottle` is its own size, and `fit()` puts that back. Read `spec.nitro` for what fits in now.
- `camp.limped` is 1 once a wreck has limped on; the mechanic, a garage or another car sets it to 0. It is on Rewind's tape, as `skill.spared` (a knock forgiven) is.
- The skill `exit` pushes through js/slideboost.js with that option off, and in a chase too: `push` has the option's share and the skill's apart.
- Something that pays without `career.tell` brings no driver points. Races of no event tell `race` at the end of `end()` in js/campaign.js.
- `spec` numbers in js/skills.js must leave room under the limits of js/perks.js for crew, cars and garage: `tools/skills.mjs` says so.
- `camp.chain.flash([r, g, b])` runs one ring of light round the car.

## What nobody checked
- After Kintsugi came in: tools/check.sh (quick, keys, casual), page/rise.js and page/rewind.js were not run again (all fine before it). The screen at 1280 x 720 was not run again after the Impact tree; both phone sizes were.
- `glyphs.py` lists characters that the `jp` string in js/main.js still lacks.
- Handling, sound and light have not been judged by a person: whether the push out of a slide (up to 14 m/s2 times 0.3 for under a second) feels good, whether the new sounds `level` and `learn` please.
- The pace of the levels is a sum on paper, not a night's driving.
- How far Ghost with every other source of `sight` and `hide` (limits 35 and 40 %) empties a chase: no `page/police.js WHAT=chase` was run with perks on.
- `tools/wanted.mjs` ("the prize paint is the last of the paints") and `tools/notes.mjs` ("money, fans and medals as without them") each fail one line, with and without this part: they fail the same on the core it was built on.
