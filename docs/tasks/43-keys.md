# Task 43: Choose your own keys

Read [19-start-here](19-start-here.md) first: its rules apply. Keyboard only: the owner does not want work on gamepads.

- Settings, Keys: every driving action with its key, press Enter on one and then the new key. Two keys an action where there are two now. A key already in use changes places, and says so. "Back to standard".
- By `code`, so it works on every keyboard layout, shown by the letter printed on it where the browser says so. Escape and Enter in menus cannot be changed.
- Every text that names a key (How to play, lessons, prompts, settings) shows the one chosen. Find them all with a search, and put them through one function.
- Kept on the device (localStorage), checked on load. Casual mode: with nothing changed it is what it is.

New: js/keys.js, tools/keymap.mjs. Hooks: main.js (`bind`), campaign.js, menu.js, lessons.js.
Done when: tools/keys.mjs passes as it is; every action driven by a changed key in the browser; 1,000 broken settings give the standard keys.
