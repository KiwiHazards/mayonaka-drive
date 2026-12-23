# Task 34: Takedowns

From Burnout: the rival who goes into the traffic.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- In races and highway battles, push a rival into traffic or a wall and he spins out for some seconds. A short slow shot of it from the side, then back to you.
- Worth fans and a little nitro. Three in a race: a small bonus.
- Bosses and duel rivals can never be taken down, and the police only in Shake them. The slow shot is off with reduced motion, and in Settings.

## How to build it
- js/clash.js already has rivals that crash. Add who pushed last, and count it for two seconds.
- The shot: at most 1.2 s, the game at a third of its speed (`pace` in campaign.js), with the player's car steered by itself while it lasts. Never twice in 15 s, never when the player is about to hit something.
- Rivals must not become targets only: after one takedown a rival keeps away from you.

## Files
New: js/takedown.js, tools/takedown.mjs. Hooks: clash.js, campaign.js, cams.js, crash.js.

## Done when
- In 50 races by the automatic driver: how often, how long the rival is out, and that the player never crashes because of a shot.
- Duels: zero in 200 forced pushes.
