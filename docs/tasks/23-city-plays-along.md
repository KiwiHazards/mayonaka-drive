# Task 23: The city plays along

The music is made in code while you drive (js/music.js), so it can answer your driving. No other racing game does this. Start with one tune and let the owner listen before doing the rest.

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- The band follows you. Cruising: bass, brushes, soft keys. Faster: the drums open up. A long slide: a sax solo until it ends. Nitro: the whole band. Being hunted: the bass alone, then drums.
- On the beat: a gear change, a near miss or the start of a slide close to a beat counts as On time. Several in a row build a chain worth fans. Never a penalty.
- The street answers softly: lamps and signs already follow the beat a little (`uBeat`). Let them breathe with the band. No flashing.
- Campaign only, with a switch: Music follows your driving, on or off. Casual mode's music does not change.

## How to build it
- Every part of a tune has an intensity at which it joins. Changes happen at the next bar with a short fade, never in the middle of one.
- One number for how hard you are driving, smoothed over about two seconds, from speed, slide, traffic passed and police. Parts have different points for coming in and going out, so nothing flutters.
- The solo is made from the chords being played, with phrases that end when the slide does.
- Judge On time by the audio clock, not by frames, and allow about 90 ms either way. On a phone the sound is late: use `outputLatency` where there is one.

## Files
New: js/bandleader.js (rules, runs in Node), tools/band.mjs. Hooks: music.js, campaign.js, one row in Settings.

## Done when
- tools/band.mjs: from recorded drives, which parts play when; no part comes and goes within four bars; every solo note fits its chord.
- Rendered to sound files for the owner to listen to: cruise, fast, slide, chase. Only a person can judge this one.
