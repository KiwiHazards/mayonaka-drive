# Task 9: pink slips (track A, third)

Rare races where the winner takes the other car. Always the player's choice, always clear about what is at stake.

## How it plays
1. A rival at a car meet offers it, at most once in a while and only from chapter 2, and only when the player owns at least two cars.
2. A card shows both cars side by side: class, parts, value, and in plain words what happens if you win and if you lose. The player picks which of their cars to stake.
3. Accepting takes a deliberate second step (hold the button, or type nothing and confirm twice). Never the default focus.
4. One race, on the loop, first to the finish. No retry.
5. **Win:** the car is yours with its parts and look. If you own that model already, take its value in money or its look instead. **Lose:** your car goes to them, with its parts. They drive it from then on, and once, later, they offer the chance to win it back.

## Safety, most important here
- A player can never end up without a car, and never lose the car they need: the last car, and the only car that fits the next story event, cannot be staked.
- Leaving, closing the tab or losing the connection in the middle: write the stake to the save before the start, and settle it on the next load. Decide it in one place. Suggestion: quitting counts as a loss only after the first 10 seconds, and a crash of the page never does. Explain it on the card in one line.
- Transfers are one step in `Career`: remove, add and save together. A car can never exist twice or vanish. A failed write must not lose it.
- Old saves and saves from another device keep every car.

## Build it on
`Career.addCar`, `cars`, `current` in js/career.js. `cleanLook`, `PARTS`, `specOf`. `start(id)` and `end(won)` in js/campaign.js: a slip race is an event made on the fly, so keep it out of `EVENTS`, medals and `status()`. Rules in js/slips.js, offered through task 8's `meet.offers`.

## Done when
- A Node test of `Career` runs 10,000 random sequences of offers, wins, losses, reloads and broken saves: cars and money always add up, and there is always at least one car.
- In the browser: win, lose, quit early, quit late, reload in the middle, win back.
- An average driver wins about half against a rival of their own class.
