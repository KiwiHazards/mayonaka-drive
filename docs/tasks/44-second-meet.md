# Task 44: A second car meet

Read [19-start-here](19-start-here.md) first: its rules apply.

- On the roof of Hoshimi Parking (js/garageroad.js), beside what is there already: another crowd than at Shiokaze Parking. Drifters, Shin and his people, younger cars, louder lamps; other talk.
- The same offers as at the first (look closer, challenge, show yours, pink slips), through js/meet.js: make its place data instead of writing it a second time. `shown` counts for each meet by itself, and an old save keeps its value for the first.
- A challenge from here is raced where that is possible: a highway battle on the loop as now, or a tandem against Shin on the ramps if js/tandem.js allows it cheaply.
- Not while an event of the garage runs, and it must not stand in the way of driving there.

Done when: tools/page/meet.js and tools/meet.mjs pass for both places, tools/page/garage.js still passes, at most 300 draw calls.
