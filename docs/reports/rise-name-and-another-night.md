# 65: your name, and another night

## For STATE.md
- **Your name** (Your rise, 評判): four ways to be known (drifter, outlaw, racer, night driver), five ranks each with a title. It follows how you have driven lately; ranks never fall. Rivals write about it, people at the meets speak of it, the radio now and then. Sixteen invitations (four a way) with rules of their own, each kept or kept perfectly. Five ranks of fame after Moonrise. Top rank of any way: paint 18, Old gold.
- **Another night**: after Moonrise the story can begin again with everything owned. Only the book of the night starts over: chapters, this night's medals, the bar's story. Cars, money, fans, parts, best times, best medals, finds, stamps, cups, tools, house mode and other parts of Your rise stay. Story rivals get 1.4 % better a night (four nights at most), story pay grows by a quarter a night (double at most). Five keepsakes from the bosses, paint 17, Morning glow.
- A copy of the save is kept in this browser before a night begins (key `mayonaka.again`, six at most) and can be brought back from the screen.
- Gold seams and scars (js/kintsugi.js) stay, and so does `from`: an event pays only for a car brought home worse than ever before, in whatever night. Invitations count once each for scars like any event (`rep-d1` and so on).

## For CLAUDE.md
Tools:
- `tools/again.mjs [RUNS=60] [SEED=1]` (`BASE=/dir`: the first night against an older build): beginning again with five kinds of save, three more nights, broken saves, random lives with a reload after each step, sync both ways, the copy, gold seams (Node, exits with 1). `tools/page/again.js`: its screen in the game.
- `tools/rep.mjs [SEED=1]`: points, pace of the ranks, names, invitations, fame, lines, broken saves (Node, exits with 1). `tools/page/rep.js PART=screen|count|invites SNAP=0 ONLY=all`: screen, counting, every invitation broken and kept. Give all three arguments.

Code map: js/again.js (rules, pure), js/again-ui.js, again.css; js/rep.js (rules, pure), js/rep-lines.js (what rivals say), js/rep-ui.js, rep.css.

Things that bite:
- `state.done` and `state.story` are all time. This night's medals are `career.now(id)`, its chapter `career.storyChapter()`, its bar `career.story`. `career.chapter()` is the furthest ever: what has been unlocked asks that one, so nothing is locked again.
- A new saved field needs nothing for another night: `begin` writes only `state.rise.again`. tools/again.mjs compares all the rest to the letter.
- An invitation has an id of its own, `rep-d1`: ideal times are kept by id. No ghost is recorded for events with `rise`.
- A new rival who writes messages needs four lines in js/rep-lines.js.

## Faults known, and what nobody has checked
- New characters that tools/glyphs.py prints, not yet in the `jp` string: js/again-ui.js 章
js/again.js 匙札
js/rep.js 供友唱尋捕暗沸知良要退静験. Until they are added those signs may show in another font.
- Not run after the merge: tools/check.sh (quick, keys, casual), tools/physics.mjs, tools/page/rise.js, tools/page/again.js. The last one was fine at all three sizes before the merge.
- The ending in a later night was not watched in a browser. How often later nights are won was not measured: medal times are the same as in the first.
- The invitations were started, broken and kept by script at every rule, not won by driving: the automatic driver lost r1, r3, r4, n2 and o3 (it also loses the ordinary races). r1, n2 and o3 were made easier afterwards. Nobody has driven them by hand.
- The pill with an invitation's rule (#repline) was not measured against the rest of the HUD with tools/page/overlap.js.
- If the browser's storage is full there is no copy: beginning is refused once and then needs "I have a code, begin".
