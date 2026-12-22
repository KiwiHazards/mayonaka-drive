# Task 8: car meets (track A, second)

A parking area at night: engines off, lights on, people round their cars. A place to look, talk and find someone to race. Think of an expressway rest stop at 1 a.m. in 1989.

## How it plays
1. A parking area beside the road, entered like a shop: stop at its marker. A pin on the map with English and Japanese names. Two places if time allows: one by the bay, one under the expressway. Shops and events must not move.
2. Inside: the player's own car parked among 5 to 7 others under sodium lamps, with a vending machine, wet asphalt and the city behind. The camera drifts slowly and you step from car to car.
3. Each car shows its owner, model, class and one line of talk. Lines change with what you have done: beaten them, lost to them, bought the same car.
4. From there: **Challenge** (a highway battle, task 7), **Look closer** (orbit the car), **Show yours** (once a night, a small gain in fans by how much work is in the car).
5. Who is there changes each visit and with the chapter. Now and then a rare car, or a rumour for task 12 if that exists.

## Build it on
- `showroom` in js/main.js shows cars in the world for the garage and dealer. `SHOPS` and `shop(...)` are how a place is entered and left. Leaving must go through `fade()`.
- js/fleet.js `buildCar(id, { detail: 'rival' })` and `setLook`. Reuse the pool in js/campaign.js.
- Screens: `SCREENS` in js/menu.js. Keep the text small at the bottom and the picture large.
- Build the place once, when first visited, with `Mesher` and the materials of js/kit.js. Only 12 lamps can light a scene.

Put it in js/meet.js. Offer a list `meet.offers` that task 9 can add to.

## Done when
- Entering and leaving 20 times leaves nothing behind (count objects and textures) and always puts the player back on the road.
- At most 350 draw calls and 1 M triangles (tools/page/cost.js).
- Keyboard only, touch only and gamepad walk-throughs.
- Screenshots of the place, one car close up and a talk line, on desktop and phone. This one is about mood: keep polishing until it is somewhere you would want to stay.
