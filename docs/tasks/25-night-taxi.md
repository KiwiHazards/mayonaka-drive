# Task 25: Night taxi

Small stories between races, good for a few minutes on a phone.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- From chapter 2, people wave at the kerb in free roam. Stop, hear one line, drive them where they want to go.
- Moods: in a hurry (time), wants a thrill (near misses, speed), sleepy (smooth, no hits), sad (a quiet way round, the radio low), lost (they say the way as you go), and one who does not want to be followed.
- How you drove decides how the story ends: two endings each. Eight regulars come back over several nights, each with a short story in five rides. About 40 strangers' lines between them.
- Pay by distance and mood, plus a tip. A car's seats and ride count: a hard race setup makes the sleepy ones grumble.

## How to build it
- Mood is a list of small rules on things the game already measures (feats, hits, jolt from the tofu tray, speed). Data, no code per passenger.
- Portraits: faces like js/faces.js. Talk is one line at the top, never in the middle of the road, and never needed to drive.
- At most one waiting passenger near you. None during a chase, a battle or an event. The words must be gentle, funny and short.

## Files
New: js/taxi.js, js/taxi-lines.js, js/taxi-ui.js, tools/taxi.mjs, tools/page/taxi.js. Hooks: campaign.js, career.js (`state.taxi`), menu.js (Records).

## Done when
- Every mood ends both ways; every place asked for can be reached.
- No line longer than two short lines on a phone.
- An hour of taxi pays less than an hour of events in the same chapter.
