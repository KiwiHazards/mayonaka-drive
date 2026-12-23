# Task 31: Seasons

The same roads, four ways.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- Spring: cherry blossom along the river and falling petals. Summer: heavy warm rain, fireworks over the bay far off. Autumn: yellow ginkgo leaves on Yasukuni-dori. Winter: snow in the air, on roofs and along the kerb.
- By default the season follows the date. A switch in Settings: by the date, or always one of them. Campaign only.
- Grip: snow a little less than rain, leaves only at the kerb. Snow tyres in the garage take most of it away. Existing events keep the grip and times they have now: season events are new ones, two each.

## How to build it
- One set of uniforms (petals, leaves, snow cover), used by the shared shader. Zero must be exactly today's picture.
- Falling things: the rain system in js/render.js with other shapes. Snow cover: by the normal's upward part, with a fine edge, never on the driving line.
- Trees: colour by season in their material. No second set of models.

## Files
New: js/seasons.js, tools/page/seasons.js. Hooks: kit.js, render.js, nights.js, career.js.

## Done when
- At zero every casual frame is identical.
- Frame cost in heavy snow not above heavy rain.
- Lane marks can be read in every season, on desktop and phone.
