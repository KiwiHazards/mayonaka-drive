# Task 17: Messages from rivals, and rematches (留守番電話)

The people you race should remember you. It is the 1980s: they leave messages on the answering machine at Night Owl Tuning, and you hear them at any phone, so on the pause menu.

## What it is
- After you have raced someone (events, duels, highway battles, pink slips, street races), they may leave a message: about what happened, in their own voice, and sometimes with an offer of a rematch. Read who they are in `R` in career.js (car, crew, lines), and js/story.js for the people of the bar, so nothing contradicts them.
- At least three messages for every rival: after they lost to you, after they beat you, and one later that moves their own small story on. Short: two or three plain lines. Good writing matters more than quantity. Correct natural Japanese for the small accents only.
- Rematch: a duel made on the fly (an object given to `camp.start`, as js/slips.js does), one against one, somewhere that suits them: part of the loop for most, the downtown grid only if js/cityrace.js makes that easy, the pass only if js/passdrive.js does. They have learnt: a better set-up car within the same class as yours, a little quicker each time you win, three rematches at most each. The last one ends their story and gives something small and lasting: a line for the car meet or a sticker/paint idea that needs no new asset system; if in doubt, money and fans and a mark by their name in Records.
- Pacing: one message at a time, never within 6 km or 4 minutes of driving of the last, no more than two offers waiting. An offer waits as long as it likes: nothing expires, nothing is lost by saying no.
- Reward: near a duel of their chapter the first time, less for later ones. Losing costs nothing.

## Where it shows
- A card on the road when a message comes, like `createTip` in js/stash-ui.js: small, goes by itself, only when `camp.idle` and nothing else is showing. Give the element the class `notice` and never show one while `#rumour`, `#tip` or another `.notice` is up.
- Pause menu (hub): "Messages" only once there is one, with a count of new ones. The screen lists them newest first, with the rival's face if js/faces.js can draw it, and "Accept" or "Not now" on an offer. Keep the last 20.

## Files
Yours: js/messages.js (data and rules, no DOM, runs in Node), js/messages-ui.js, messages.css, tools/messages.mjs, tools/page/messages.js. Hooks of a few lines in career.js (save), campaign.js (a race ends, step), menu.js (entry and screen), index.html (css).
Save: `state.mail`, present only once there is something in it, cleaned on load, and a broken one must never break the save. Store ids and numbers, not text.
Leave highway battles, pink slips and the car meet's own offers as they are.

## Done when
- tools/messages.mjs: every rival has every message, random careers over 300 km: pacing holds, no more than two offers, three rematches at most, saves and broken saves, money within limits.
- tools/page/messages.js: a race ends, the message comes, is read, accepted, the rematch is driven to a win and to a loss, quit in the middle, reload with one waiting; every rival's rematch starts and can be won and lost.
- Screens at 1280x720, 740x360 and 390x844 in the classic look and in all four menu styles.
