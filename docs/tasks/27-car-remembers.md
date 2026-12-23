# Task 27: Your car remembers

An old car with a story should be worth more than a new one.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- Each car keeps a book of what happened to it: first win, bosses beaten, worst hit, longest slide, close calls, nights out, jumps, who it was won from. At most 40 entries; the least important go first.
- Wear you can see: stone chips, a scratched sill, a slightly different panel after a big hit. It never makes the car slower.
- Repair it at the garage, or leave it: some people like it. A repair is an entry too.
- At a car meet people talk about real things from its book, and a car with history gets more fans for being shown. A car won by pink slips brings its old owner's entries.

## How to build it
- Entries are {kind, value, where, night}, with the text made when it is read. Data in Node, no DOM.
- Wear as one more layer in the car's paint shader, from a seed kept with the car, so it looks the same every time. Off in casual mode.
- The car book (js/carbook.js) is about goals. Show the story on the same page under it, not in a new menu.

## Files
New: js/history.js, tools/history.mjs, tools/page/history.js. Hooks: career.js (`state.cars[id].tale`), campaign.js (events and feats), meet.js, garage pages in menu.js.

## Done when
- 40 entries for all cars stay under 6 KB of save; broken entries are dropped and the car stays.
- The setup, speed and value of a car do not change by a single number.
