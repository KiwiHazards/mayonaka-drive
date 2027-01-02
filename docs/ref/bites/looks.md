# Things that bite: looks: building, shaders and signs

- While `camp.gig.on` or `camp.flow.on`, `camp.idle` is false. A new colour or show needs its shader in js/club-look.js as well as its line in js/clubnights.js.
- Casual mode draws with `pipe.fin`, house mode with `pipe.house`: one text, one set of values, another define. Anything for house mode in that shader goes behind `#ifdef HOUSE`.
- Whatever house mode builds while driving goes through `aside()` (js/seasons.js), or the traffic's chance moves: `page/club.js PART=drive` shows it.
- `s` of a light trail's vertex (js/fx.js) holds 32768 more for the player's own, which take the chain's colour.
- Downtown and the forks are built when the campaign starts, never in casual mode: `E.forks` is null before that. Forks open only in free roam, and have signs but nothing in the road: the lane you are in at the swap point picks the way.
- Signs: never lay one surface a centimetre over another, they flicker at a distance. Draw the whole face as one picture. Sign modes 1, 5 and 8 are drawn a few centimetres nearer in depth (`VERT` in kit.js) and outside cameras have their near plane at 0.3 m (cams.js) for this; check new places with `tools/page/flicker.js`. No sign blinks at random.
- A `Mesher` is built once. Once the campaign has started, district geometry other than positions and indices cannot be read after the first draw, and a restored graphics context reloads the page.
- Two seasons can be there at once: `seasons.weigh()` gives the share of each, `seasons.now` only the stronger one. What must not jump asks `weigh()`. `seasons.turned()` is called when `now` changes on the road.
- `seasons.year = 2640` in a page test starts the turning year under `?dev` (autumn into winter); `null` stops it.
- `uSeason` all zero must stay exactly the old picture: every season branch in a shader goes behind `season()` or its own component.
- Something built for the seasons goes through `aside()`: three.js draws names from `Math.random`, and the traffic's chance must not move.
- On a roof nothing shelters from snow. Paint that must stay dark in winter needs a little emit (black gives no light).
- tools/seasons.mjs and tools/legend.mjs now also leave out events with `only`, which come after theirs.
- A far place is gone when the player is away: nothing may keep a mesh, a light or a marker of it. What it owns besides
  geometry and materials goes into the world's `owns`.
- The plates are drawn on the atlas in the old order (the seven and the three nobody sells, then the cars beyond the seven):
  a new car's plate comes last.
- The sign's and cones' meshes are built with a private `Math.random`, so the traffic's chance does not move.
- `box(x, y0, z, w, h, d, skip)`: `skip` names the faces to leave out; `''` draws all six, and the default leaves the bottom out.
- A mesh of a far place is hidden beyond 3.3 km only if it has `userData.at` (chunks get it in js/districts/far.js). Something put in one big mesh is either always drawn or, with `at`, gone when its middle is far: build by chunk (`ctx.chunks.at(s)`, `ctx.lands.at(s)`).
- The planes' height is given over the road at s 3900; nothing taller than a lamp post may stand under their way down (lat 3600 to −640 there).
- New signs out there: their characters must be in the `jp` string (`方頭` were added).
- A one-box van is drawn with `bed: true` and `cowl` as the Hakobi is, though it has no bed: that only means no bonnet and
  boot lines. Its door's shut line runs round the front arch and is drawn in its own `detail`.
- The glare of the heavy unit is a mesh of its own (`shine` in js/squad-heavy.js) and asks in `onBeforeRender` whether the camera stands in front: drawn from behind it lies over the whole view of whoever drives the car on a night patrol.
- `wear` draws one chance number in free roam and none in an event. Anything that must have the old cars calls `mix.plain()`.
- The scooter's meshes lie one group deeper than those of other cars, because it leans.
- The land's material is drawn from both sides, because the hills of one bay are seen from behind out on the bridge. A row that ends on dry land needs its last point under water, or the sky shows through.
- `giveWay` answers with one shared object: use it at once, never keep it. It draws no chance numbers, and must not.
- `road.snow(s)` (0 to 1) of a far road is its own snow in every season: `Seasons.wet()` takes the greater of it and the season's. Par times, the gold ghost and duel rivals read it too.
- `page/passruns.js` prints times rounded, and a rival's strength is drawn at the start: to compare two builds step by step, set the seed again just before `C.start`.
- Never make a canvas per thing drawn. A dead canvas costs the browser far more to close than the memory it held, in one piece, at some later moment. Use one again, as `Atlas.text` does.
- In a far place use `Mason` and `Yard`, not `Mesher` and `Chunks`. Their `p` and `i` have only `length` (and `i.push`): nothing can be read back from them before `mesh()`.
- `Mason` and `Sheet` work a number out in exactly the order `Mesher` does. After a change to either run `page/geometry.js` on both builds.
- Downtown is still drawn as if flat, with y counted from the ground, and lifted by `makeLayer`. A mesh that is not made there, or is placed later, adds `hill(x, z)` itself, or takes `path.pos`, `frame` or `faceRoad`, which have it. `y = 0` is no longer the street.
- A loose bumper or bonnet is the car's whole mesh drawn again with the rest left out in the shader (`piece` in js/dents.js): something bought that sits on the car as its own mesh in the skin's material goes with it only if it lies in the body unturned and unmoved (`sources`).
- `squash` in js/dents.js works on world positions of the wheel's mesh and needs `uTyre`, read from the wheel's geometry: a wheel whose tyre is a mesh of its own needs the same material.
- `HEADSHADOW` is put on and taken off materials while the game runs (`dress`, `strip`). Copying a material's `defines` is fine; replacing them loses the shadows.
- A thing throws a shadow if its material is solid (not transparent, writes depth). Its twin for the map takes the material's own vertex shader and, except for the night material, its whole fragment shader for the holes. A solid shader must therefore end in `gl_FragColor` inside a plain `void main()`.
- A surface that is a floor and nothing else is left out of the map by `uReflMat` in its shader (roads, junctions).
- A new sort of car sets `group.userData.throws = true`, or it is drawn whatever the number of cars, and is not lit by the headlamps.
- The shader must always have a map, or the graphics card reports an error: at the lowest levels there is one of 128 x 64 that is never drawn.
- A station's materials carry `userData.whole`: js/lod.js measures in the mesh's own space, and without it hoses, posts and bushes vanish.
- Rain and falling leaves or snow are a field round the camera: what is under a roof is left out in the shader by `SHED` (js/render.js), one roof at a time, the nearest station's. Another open roof must be set there too.
- A material may be shared by single and repeated meshes: js/twins.js sees to it that this costs nothing. No mesh ever holds a stand-in, so look for and patch the real material as always. After an update of three.js check that it still draws through `renderBufferDirect`, and count the look-ups (`getProgramCacheKey`): 0 a frame in a race.
- `new THREE.Vector4()` has w = 1: give all four numbers to a uniform that must be nothing.
- js/headshadow.js draws every opaque NormalBlending shader again; particles that should cast nothing use `NoBlending`.
- A transparent DoubleSide material is drawn twice unless it has `forceSinglePass`.
