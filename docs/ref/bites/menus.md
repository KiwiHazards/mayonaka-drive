# Things that bite: menus, HUD and input

- `data-look` on the menus is no longer always `city`: a rule meant for every look says `.cm[data-look]`. The road's look is `body.camp[data-road]`. A new screen must be looked at in sleeve and deck.
- Menu colours: write `var(--ui-row, #2b2340)` in the menu CSS, not the bare colour: styles/city.css sets them for `.cm[data-look]`, and a new screen gets them by itself.
- The deck is a panel (`body.panel`, button `#more`, key O), closed while driving. The HUD shows only what matters now: money and nitro fade when nothing changes (`.calm` in menu.js).
- Space and Enter must not trigger focused deck buttons while driving (driving keys blur them).
- The radio panel counts as an open menu through `actions.covered` (menu.js `isOpen`).
- `#menus > .cm-screen` takes every pointer. The paint shop switches that off for itself so the car can be touched.
- The menu's key handler swallows Enter before a text field sees it: the code field is in a form.
- While a `<dialog>` is open over the menu, the menu leaves every key alone: its listener is older than the windows' own, and used to eat Space, Enter and Escape typed there.
- Never compare `e.key` for a driving action and never write a key's letter in a text: add the action to `ACTIONS` in js/keys.js, read it with `actionOf(codeOf(e), 'camp' | 'casual')` and name it with `nameOf(id)`. A text that stays on screen listens for `keys-changed`.
- A new action needs a standard key that nothing read in the same place already has, or `clean` turns every changed setting down.
- A later build may give a new action a key that some player has chosen: the player's choice stays and the new action goes to a free key (`giveWay`).
- js/keys-ui.js adds its key listener as the file loads, so that it hears a key before menu.js does.
- `camp.put` ends a jump at once, unless jumpin-ui.js itself is moving the car.
- More than ten signs in the pause menu stand in two even rows, three across on an upright phone (end of styles/city.css). It holds 22 (`--cols`); look at it at all sizes when a sign is added.
- The row of groups is sticky. A list under a sticky row needs `scroll-padding-top`, or the focused row hides under it; below
  500 px of height it is not sticky.
- A new piece of the HUD needs a line in `ORDER` (js/aside.js) and a situation in tools/page/overlap.js, or it may lie over another. js/aside.js moves pieces by their margins: never set a margin from script on something in `ORDER`, and do not animate one.
- A piece with no room gets the class `no-room` and is not seen until there is some: what must always be seen belongs near the top of `ORDER`.
- An open car keeps a whole greenhouse in its shell (`g`), because the cabin, the eye and the screen are placed from it: only
  the drawing of roof, side and rear glass is left out. Its roof spot is the rail over the screen.
- That check is run only for the cars named in `CARS=`: the Miyabi fails it today (42 % of the taxi cluster hidden by its
  hood, the shift light 56 %). It was not touched.
- The fine is put on `camp.time` in `end()`, before the time is compared with the medals; until then the HUD adds it.
- A car in the player's hands (`taken`) keeps its body whatever drops it. `hand()` in js/jumpin-ui.js clears `taken` first.
- `tools/jumpin.mjs` now counts fourteen people, one each for the lorry and the night bus.
- The cards of the police garage are `car-<id>`, `tool-<id>` and `up-<key>`, its tabs `tab-cars`, `tab-tools`, `tab-work`: a test opens the tab first. Both ways in open on the cars.
- A card there has a canvas that moves into the next card drawn: it takes no pointer, or a click would lose the focus and Enter the car.
- `Workshop.enter` is split into `arrive` and `night`, because the depot uses both: a change there moves both places. A test that shuts the menu by `M.close()` must call `C.depot.leave()`.
- js/classfit.js has a small driving sum of its own (`lapOf`): a change to gears, turbo lag or nitro in js/drive.js belongs there too. A garage is worked out once and kept (`keyOf`): whatever new thing changes how strong a car is goes into that key.
- The player's zoom is `rig.kept[camera id]`, campaign only, saved on the device. `rig.drag.zoom` eases back to it, so a menu may set `drag.zoom` freely. Zoom by `rig.zoom(f, keep)`, over 1 is further away.
