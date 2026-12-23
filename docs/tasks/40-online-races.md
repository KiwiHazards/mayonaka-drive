# Task 40: Racing online (not now)

Written down so that nobody starts it by accident. It needs a server that costs money every month, accounts, and somebody to look after it.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- Two to six players in one race or free roam.
- Do [friend ghosts](33-friend-ghosts.md) first: most of the fun, none of the cost.

## How to build it
- Before any code, the owner decides: who pays, who may play with whom (friends by code only is much safer than strangers), and no chat.
- Smallest version: two friends, one duel, a room code, WebRTC between the two with a small service that only introduces them.
- Each side drives its own car and sends place and speed 15 times a second; the other is drawn a little in the past. Contact between cars is switched off at first.
- The artifact may not be allowed to connect to anything: the website only.

## Files
None yet.

## Done when
- The owner has said yes to the cost and the rules above.
