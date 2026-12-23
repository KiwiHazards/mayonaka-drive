# Task 41: Radio stations and a better music panel

The owner's words: "can we also make a better music popup menu with different stations n such and a better ui for that".

Read [19-start-here](19-start-here.md) first: its rules apply.

## What it is
- A radio panel of its own, reached from the deck and by a key: a car stereo of the 1980s with a tuning dial, frequency, station name and logo drawn in code, song title, level meter that follows the real sound, play and pause, volume, previous and next song, previous and next station.
- Five or six invented stations, each with a frequency, a colour, a short line about it and its own list of songs: for example city pop, late jazz bar, bossa and kissaten, expressway (the race tunes), night study (slow and soft). Sort the tunes that exist into them and write new ones, so that every station has at least three. The new ones are composed in code like the others in js/music.js, all original.
- Presets: a tap on a station changes to it, with the short tuning noise that exists. A heart marks favourite songs, and a Favourites preset plays only those.
- Songs follow each other by themselves after two or three times through. Settings in the panel: Next song by itself, and Race music in events (on: as now, off: your station stays on).
- Station, song, favourites, volume and those switches are remembered on the device (localStorage, checked on load), not in the campaign save.
- When a song or station changes while driving, its name shows briefly at the edge, never in the middle of the road.

## Limits
- Casual mode keeps its deck, its sound and its three tunes exactly as they are. Build the panel so that one constant would switch it on there as well: the owner may ask for it.
- Automatic race and menu music (`raceMusic` in main.js) keeps working, and gives the player's own station and song back afterwards.
- Works by keyboard (arrows, Enter, Escape), touch (44 px) and mouse at 1280x720, 390x844 and 844x390, and with every menu style. No flashing; the meter is still with reduced motion.
- Task 23 comes next and lets parts of a tune join in by intensity. Keep new tunes in the same form as the present campaign ones, so that it can use them.

## Files
New: js/radio.js (stations and rules, no DOM), js/radio-ui.js, radio.css, js/tunes.js for new songs if music.js would grow too much, tools/radio.mjs, tools/page/radio.js. Hooks: music.js, main.js, index.html, lessons.js.

## Done when
- tools/radio.mjs: every song in a station, every bar of every tune sixteen sixteenths long, notes in the range of their instrument and mostly from the chord or scale, broken settings dropped.
- Each new tune rendered to a sound file (OfflineAudioContext in the browser), no clipping, loudness within 3 dB of the present ones. Only a person can judge how it sounds: leave the files in tools/out.
- Pictures at the three sizes.
