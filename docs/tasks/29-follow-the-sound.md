# Task 29: Follow the sound

A legendary car that you find by ear.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- On some nights an engine can be heard far away. No marker, no circle, no text on the map. It gets louder and moves to the side it is on.
- Get near and it drives off: keep it in earshot for a while and it leads you to where it is kept. Three meetings on three nights, then it is yours to race for.
- For players who cannot hear it: Settings, Show sounds, a soft glow at the edge of the screen on the side it comes from. Offer it the first time.

## How to build it
- A sound with distance, side and walls: quieter behind buildings, echo in tunnels. The engine code in js/music.js can make its own voice.
- Its place is on the road network, moved by the timetable of the night. Distance is by road and by air, whichever is louder.
- Mix it so that the player's own engine does not cover it: when you lift, you hear it better. That is the game.

## Files
New: js/legend.js, js/hearing.js, tools/legend.mjs, tools/page/legend.js. Hooks: campaign.js, music.js, finds.js for the reward.

## Done when
- Loudness and side are right from 200 places in the city (Node).
- It can be found in under eight minutes by following a simple rule: go where it gets louder.
- Works in mono and with the sound off through Show sounds.
