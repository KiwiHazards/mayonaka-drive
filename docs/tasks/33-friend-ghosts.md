# Task 33: Friend ghosts

Race a friend without a server.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- After a time trial: Send your ghost. It gives a code, or a link on the website, that a friend opens to race your run.
- Up to ten friends' ghosts are kept. Their name is one of a list of made-up driver names that the sender picks: no free text, nothing personal.
- The result can be sent back the same way.

## How to build it
- js/ghost.js already stores a run. Pack it: place and angle at five points a second, differences, then base64. Aim for under 4 KB for three minutes.
- Put a version and a checksum in it. Treat every code as hostile: check lengths and ranges before using any of it, and never put any of it into HTML.
- Physics may change later: a ghost is only a picture of a run, so an old one still plays, with a note of its version.
- The link keeps the code after the #, so it is never sent to a server.

## Files
New: js/share.js, js/share-ui.js, tools/share.mjs. Hooks: ghost.js, menu.js (results and event card).

## Done when
- Packed and unpacked runs stay within 15 cm and 1 degree.
- 10,000 damaged codes: no crash, no change to the save.
- Copy and paste works on an iPhone, in the website and in the artifact.
