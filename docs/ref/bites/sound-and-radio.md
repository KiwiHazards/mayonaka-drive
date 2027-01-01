# Things that bite: sound and radio

- Whoever lists house songs asks `radio.has(title)`: a record not won yet must not be played or hearted, but for the night that gives it.
- A station with `club: true` is on the dial only when `radio.heard(station)` says so: ask it wherever stations are listed. A list may be empty for a save that has not opened house mode.
- The first three tracks of `Music.TRACKS` are casual's, the next three are chosen by place in `raceMusic` and ending.js: add new tunes at the end, with `extra: true`, and put each on a station.
- `P.turn(n)` is asked by the scheduler before every step; the radio uses it to put on the next song. `P.tune(i, 'song')` has no tuning noise, `'join'` follows on in time.
- While `P.quiet` ("My own music", set only by `P.hush`) `P.start` starts no tune: ask `P.on`, never assume it after a start. Call `P.start` before `P.tune`, never after: a tune put on while the music is off stays silent.
- `play3` (station songs) takes `b.parts = { base, comp, lead, extra }`, all in when not set: meant for task 23. `play2` (race and menu) has its own intensity layers as before.
- Every instrument call in `step`, `play2` and `play3` (music.js) goes through `part(b, name)`: a new one must too, or it plays whatever the car does. With `b.parts` unset it is `b.I`. `b.parts` is now the leader's answer (bass, drums, brush, keys, guitar, tune, colour, solo), no longer `{ base, comp, lead, extra }`.
- A new one-shot sound in js/music.js goes through `b.once(...)`, with `b.own(...)` round every node made by hand (`G`, `F`, `P` and `osc` do it themselves). Without it finished notes stay in the graph and the work grows until the sound crackles and breaks off. Something that stays (a bus, a rig) must be made outside `once`.
- `P.band` is set every frame by `conduct()` in main.js; `leader.free` means the whole band from the next bar.
- `P.duck(k)` turns the music alone down; never set the volume for an effect.
- `P.legend` must be called every frame it sounds; `camp.legend.room` takes your own engine down, only while `camp.legend.following`.
- `P.siren(q)` takes `q.kind` (1: the Interceptor's). One of the two sounds at a time.
- `node tools/car.mjs browser ID PART=sound` writes every voice once, at that voice's own redline, as
  `tools/out/car-voice-NAME-wav.png`: there is no file per car.
- `P.wreck(i, q)` (0 your own car, 1 the nearest other) must be called every frame it sounds, and put down like `P.engine` where driving stops.
- `glide` in js/music.js skips a value it has sent before: a knob that is also set by hand (`setValueAtTime`) must be moved by hand every time.
