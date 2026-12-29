# Task 46: The second-hand lot, three new cars

Read [19-start-here](19-start-here.md) and [agents](agents.md) first: their rules apply.

Three cars you can buy, each a kind of car the seven do not have. They are whole cars: every screen, camera and shop treats them like the seven.

| Car | What | Class | Drive | Where it sits |
|---|---|---|---|---|
| Hoshi Hakobi 360 星ハコビ360 | a kei truck: cab over the engine, a flat bed, tiny wheels. Light, slow, slides at walking pace | D | rwd | cheapest car in the game, below the Momo |
| Hayama Shirakaba Turbo 葉山シラカバ ターボ | a long turbo estate car, a sleeper | C, near the top of it | awd | between the Kagero and the Suisei |
| Aoyama Shinkiro 青山シンキロウ | a low mid-engined wedge of the early 1980s, fixed lamps | A | rwd, tail-happy | between the Raiden and the Gekko |

Names may be bettered, with correct, natural Japanese. Brands are the game's own six.

- **Data.** Their own file (say js/lot.js), given rows in `CAR_STATS` the way js/myths.js `registerMyths` does it, so `CAR_IDS` and every list of seven stay as they are. Unlike the legends they take all nine ordinary parts, level X, an engine swap, setups, gauges, paint, wear, a book, pink slips and the meets. Class comes from `shown(strength(...))`, not from the table above: tune the numbers until it fits. Stock, none may beat the best existing car of its class on `lapTime` by more than 1 %.
- **Bodies.** Their own file (say js/lotcars.js), built as js/fleet.js builds the seven: strong silhouette, layered light, lamps, plate, wheels that suit. No more triangles and draw calls than the heaviest of the seven. Hitbox in `HULL` (js/crash.js) measured against the model (`tools/page/hull.js`).
- **Everything a car has.** Go through every file that names `gekko` (`grep -lw gekko js tools`) and decide for each: cabin (js/interiors.js), mirrors (`STYLE`), door lines (`DOOR` in js/wear.js), where paint lands (js/livery.js), all 36 parts on the body and back to stock (js/fitted.js), the dashboard cluster, the car book's goals, setup limits, the garage and workshop cameras, the title picture, film replays, the taxi, jump into traffic handing back your own car.
- **Buying.** At Harbour Motors, in the same screen, under their own heading after the seven (中古車). The truck from chapter 1, the estate from chapter 2, the wedge from chapter 4. Through `buy(...)` and `payBar()` like everything else. An old save simply finds them for sale.
- **One event for each**, at the end of `EVENTS`, only in that car (`onlyCarFor`), never needed for the story. If rivals can be given the same body cheaply (`camp.spare`, `battle.ready`), the truck's is a race where everybody drives one. Otherwise time trials.
- Rivals and traffic do not drive them otherwise. Casual mode knows nothing of them.

Done when: `node tools/lot.mjs` (your test: ratings and classes, prices, buying at random, parts and swaps, saves old and broken, exits with 1) passes; `tools/physics.mjs` and `tools/check.sh casual` show the seven and casual mode unchanged; `tools/crash.mjs`, `tools/slides.mjs` and `tools/page/hull.js` pass with the three added; `tools/page/fitted.js`, `interiors.js`, `mirrors.js`, `paintwear.js`, `livery.js PART=cars` and `history.js PART=cars` cover them; stills of each from eight sides, the seat and the dealer, at the three screen sizes, looked at and good.
