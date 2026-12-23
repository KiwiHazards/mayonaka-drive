# Task 32: Custom paint

Make a car your own.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- In the garage: two-tone, stripes, a number, up to six stickers from a set of 40 drawn for this game, each with place, size, turn and colour.
- Every design has a code to copy and paste, so friends can share it.
- Only invented names and drawings. No text field: a number of up to three digits is enough and nothing has to be moderated.

## How to build it
- Draw into one 512 x 512 canvas for each car on screen and use it as one more map in the paint shader. Sharp pixels, no smoothing.
- Sides, bonnet, roof and boot by projection from the left, right and top. Check every car body and body kit.
- Save as small numbers with the car's look, cleaned on load. The code is the same numbers in text, checked before use.
- On a phone: drag the sticker on the car itself, pinch for size. All of it also works with buttons.

## Files
New: js/livery.js, js/stickers.js, js/livery-ui.js, tools/livery.mjs, tools/page/livery.js. Hooks: cars.js, fleet.js, menu.js, career.js.

## Done when
- All cars from four sides with a test pattern: nothing mirrored, stretched or on the glass.
- 1,000 broken codes: none does anything but say so.
- No change to a car without a design.
