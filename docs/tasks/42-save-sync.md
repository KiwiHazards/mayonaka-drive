# Task 42: One save on every device

The owner's words: "can u find a way to continue just my save across platforms". It is for the owner alone, not a service for players.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What is true now
- In the artifact the save follows the Claude account (js/saves.js, `window.claude.use('db')`), on every device where that person opens it.
- On the website (GitHub Pages) it stays on the device; the home screen app and Safari each have their own. A code in Save account moves it by hand.
- The artifact's page cannot reach the network, so nothing automatic can join the two. Between them the code stays the way.

## What it is
- Save account on the website gets "Sync my devices". It is off until its owner sets it up, and players who never open it see no change and cause no request.
- The save is kept as one file in a private GitHub repository of the owner's (GitHub's contents API, which answers pages from other addresses). The owner makes a fine-grained key that can read and write the contents of that one repository and nothing else, and types repository and key into each device once. Short steps are shown beside the fields.
- The key is kept in localStorage of that device only. It is never in the save, a save code, the page, an address, a log or a message, and the field is a password field. "Stop syncing here" removes it.
- Refuse to sync to a repository that is not private: ask the API and say so.
- On start: read, and take the newer save. While playing: write at most once a minute, and when the page is hidden or closed as far as the browser allows.
- Never lose progress. The API wants the version (`sha`) that is replaced: if another device wrote in between, read again. If both have gone on since the last common one, ask which to keep, with driver name, chapter, money and time of each, and keep the other as a backup on the device.
- Offline or an expired key: the game goes on as before, with a small plain note in the window, not on the road.
- Hidden inside the artifact (`window.claude`), where a line says that the save follows the account already. Make "Move a save by code" easier there and here: copy, paste and load each in one press.

## Files
New: js/sync.js (rules, `fetch` and storage handed in, so it runs in Node), tools/sync.mjs. Hooks: saves.js, account.js, intro.css.

## Done when
- tools/sync.mjs against a made-up server: 5,000 random sequences of two or three devices playing, going offline, closing in the middle, wrong answers, 401, 403, 404, 409, 422, 429, 500, broken files. No progress is ever lost without a question and nothing throws.
- No request at all without a set-up (checked in the browser), and tools/save.mjs passes as before.
- sw.js never stores an answer from the API.
