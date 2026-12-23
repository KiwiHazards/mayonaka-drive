# Task 21: Hot pursuit pack

Police chases already exist (js/police.js, js/pursuit.js). This lets the player sit on the other side, and gives both sides tools.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- Night patrol: from chapter 2, a new event type in which you drive a patrol car and stop one to four street racers before they get away. Three medals by time. You use a police car for the event only, and never own it.
- You stop a racer by staying close beside or behind until he gives up, or by boxing him in. No health bar: his driving gets worse and his car shows it.
- Tools, two carried at a time, each with a cooldown. Police: spike strip, road block call, helicopter lamp. Racer: jammer (they lose sight sooner), short EMP (cuts the engine of the nearest police car for two seconds), decoy lights.
- In free roam the racer's tools are bought at the bar's back room and work on the police you already meet. At heat 4 a helicopter's lamp follows you: tunnels and the covered streets hide you from it.
- Spikes slow a car and make it slide for some seconds. They never end a run by themselves. Bosses are never affected in duels.

## How to build it
- Runaways: use the driver in js/pursuit.js turned round, with routes from js/net.js so they take corners, forks and tunnels. Do not write a second driver.
- One module for the tools: `use(name, by)`, with range, cooldown and effect as data, so police and player share it.
- The helicopter is a lamp, a sound and a shadow; the model needs to be seen only as a shape in the sky. Its light must not flicker.
- Controls: one button for the tool in hand, one tap on it to change. On a phone that is one extra button above Nitro, only while a tool is carried.

## Files
New: js/patrol.js, js/tools.js, js/heli.js, tools/patrol.mjs, tools/page/patrol.js. Hooks: police.js, campaign.js, career.js (events, tools owned), menu.js.

## Done when
- An automatic driver wins and loses each patrol at sensible rates; nobody gets stuck at a junction in 20 runs.
- Every tool used by each side, with cooldowns; a tool never works in a duel, a lesson, a battle or a pink slips race.
- Frame cost with four police cars and the helicopter measured by tools/page/passes.js.
