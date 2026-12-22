# Task 12: barn finds (track B, third)

Forgotten cars stand somewhere in the city, under dust and sheets. Rumours lead to them. Bring them home and restore them.

## How it plays
1. Five to six finds. Each begins with a **rumour**: two lines and a rough picture, such as "A shutter near the river that has not opened since the Olympics." Rumours come from winning events, passing 100 km, beating bosses and visiting shops, about one for every chapter and a half hour of play.
2. A rumour marks a **search area** on the map, a soft circle about 400 m wide. No exact pin. Closer in, a quiet sign tells you: a half-open shutter with a lamp, a sheet moving in the wind, a cat.
3. Stop there. The shutter goes up, dust in the headlights, the shape under the sheet. One short, skippable scene.
4. The car is towed to Night Owl Tuning. **Restoring** takes four steps, each paid with money, each visible on the car: clean, body, engine, paint. Total cost is clearly below buying the same model, so that finding it was worth it.
5. The finished car is a special version of a car the game already has: its own colours, wheels and interior light that cannot be bought, and a line of history. It drives like its model with one or two parts already fitted.

## Build it on
- Existing models in js/fleet.js with `setLook`. A new model is not needed. Dust and rust as a look: a duller, rougher paint through the existing materials.
- `SHOPS`, `TRAPS` and `marks()` in js/campaign.js for places on the road; js/gps.js for a new kind of map mark (the circle).
- The places: small sheds, garages and arches at the kerb in the three districts and downtown, added only when the campaign runs and never moving a building, event or shop. Check that nothing already stands there (`tools/grid.mjs` downtown).
- State in `Career`: which rumours are heard, which cars are found, and the restoring step. If the player already owns that model, a find is kept beside it: today `cars` is keyed by model, so give finds their own ids that point to a model (for example `find-tsubame`) and go through every place that reads `CAR_STATS[id]`, or make the find an exclusive look for the model. Choose the simpler one that never loses a car, and say which you chose.

Put it in js/finds.js.

## Done when
- Every find is reached from its rumour alone, by the automatic driver along a route to the area and then by hand to the spot.
- The whole chain with saving and loading at each step, not enough money, and an old save.
- Screenshots of each place from the road, the reveal, and the car after each restoring step.
- An average player hears the first rumour within about 30 minutes.
