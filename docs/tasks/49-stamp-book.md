# Task 49: The stamp book

Read [19-start-here](19-start-here.md) and [agents](agents.md) first: their rules apply.

スタンプ帳. Japan's stations and shrines hand out ink stamps for a little book. This one fills as you play: sixty stamps for things done, six to a page, each a round or square seal in red, indigo or green ink, drawn in code.

- **Sixty stamps, ten pages**: First nights, Racing, Sliding, The city, The pass, After dark (police, blackouts, taxi, last train), People (rivals, meets, the bar, messages), Cars (bought, found, tuned, painted), Collector (medals, golds, records), Secrets. Each has a name, a line that says how (secrets say "???" until earned), and a seal with one or two kanji or kana that fit.
- **Nothing new is stored to know them.** Every stamp is a function of the save as it is (medals, records, stats, cars, the fields other features keep). So an old save opens its book and finds what it has earned. Read js/career.js `Career` and its `clean*` functions for what exists; never guess a field. If a good stamp needs a count nobody keeps, leave that stamp out.
- **What is stored**: `state.stamps`, only once there is something: which stamps have been shown as new, and which pages have been paid. Checked on load, readable by `reads` (tools/reads.mjs).
- **Pay**: a page complete pays once, more for later pages, the whole book a larger sum. Money only: no part, car or event depends on a stamp.
- **The screen**: Stamp book in the campaign menu beside Records (js/menu.js `SCREENS`). A page looks like paper under a lamp: stamps earned are inked, a little turned, never two at the same angle; the rest are faint rings. Keyboard, touch and gamepad move page by page and stamp by stamp. `var(--ui-...)` colours as CLAUDE.md says, and styles/city.css for the look.
- **On the road**: when a stamp is earned, one short line at the right under the speed ("Stamp: First gold") for three seconds, only in free roam while nothing else is shown there, never during an event. At most one at a time, the rest wait.
- **Seals** are drawn on one canvas atlas made the first time the book opens (js/stickers.js shows the style of drawing in code). New Japanese characters go into the `jp` string (tools/glyphs.py prints what is missing).
- Pure rules in a file Node can load (say js/stamps.js), the screen in another (js/stamps-ui.js, stamps.css).

Done when: `node tools/stamps.mjs` (every stamp reachable from some save and not from an empty one; 300 random saves; an old save gets its stamps and its pay exactly once across reloads; broken saves; exits with 1) passes; `tools/page/stamps.js` (the book by keyboard, a stamp earned on the road shows its line once, stills) and `tools/screens.mjs` at 1280x720 and 390x844 look right; `tools/check.sh keys` and `tools/touch.mjs` at both phone sizes pass.
