# Task 37: Jump into traffic

From Driver: San Francisco: any car on the road can be yours for a minute.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- Hold a button and the view rises over the street. Choose any car in traffic: a truck, a van, a taxi, a kei car. You are in it for one short challenge, then back in your own car, which has waited.
- Challenges that suit the car: a truck that must not brake hard, a taxi against the clock, a kei car through a gap, a delivery van on time. About 12, one to two minutes each.
- Story: these are the night's other drivers, and each has one line to say. Rewards are small, in fans. Free roam only.

## How to build it
- Traffic cars have a hull and a look but no Body. Give each kind a spec for js/drive.js: mass, power, grip, gears. A truck should feel like a truck.
- Your own car stands at the kerb, with its hazard lamps on, and cannot be hit.
- One camera move, 0.8 s up and 0.8 s down; a cut with reduced motion. On a phone tap the car.

## Files
New: js/jumpin.js, js/jumpin-lines.js, tools/jumpin.mjs, tools/page/jumpin.js. Hooks: campaign.js, traffic in main.js and city.js, cams.js.

## Done when
- In and out 200 times on every kind of road: your car is always where it was, and the save never knows about the other.
- Each challenge done and failed once.
