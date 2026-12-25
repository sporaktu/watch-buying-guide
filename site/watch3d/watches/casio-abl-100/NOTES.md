# Casio Vintage ABL-100: notes

Research, sources and every measured figure: `research/watch3d/casio-abl-100.md`.

## Which watch

Casio Vintage ABL-100WEG-9A (US: ABL100WEG-9AVT), August 2024: gold-tone resin case, gold plate, gray display with dark figures, gold ion plated
steel bracelet with a sliding clasp, module 3565. Five sisters on a metal bracelet are versions of the same entry: ABL-100WE-1A, WE-1B, WE-2A,
WE-7A and WEGG-1B.

## What differs from the task

- The front of the watch at rest is the date screen. The number of steps and the step graph are on a second screen, which ADJUST calls up, so
  they are not both on the home screen. What the home screen does show of the steps is the bar from 0 to 100.
- The Bluetooth sign shows only while a phone is connected. It is not on at rest; hold MODE for three seconds to call the phone.
- "Six levels, last seven hours" is Casio's wording [M]. The manual's drawing has eight columns, seven past hours and the present one, and
  heights from nothing to five blocks: six levels with nothing counted as one.
- The clasp is not a folding clasp. It is a slider: one half of the bracelet runs through it, and the cover locks it at any link.
- There is a US list price from Casio, in archived copies: $99.95 (June 2025). Press gave $94.95 in 2026.
- On the silver versions the plastic case is the shiny part, a chrome plating, and the steel bracelet is the brushed one.
- 37.9 mm is the width over the guards. Over the buttons it is 39.8 mm [R].

## How it was built

Lead: sizes, bracelet as numbers, colors, finishes, rooms, segments, module, display, index. Three builders: case and bezel; bracelet and
clasp; dial and back.

- One module runs behind all versions, so a stopwatch runs on when the version is changed.
- `segments.js` is the one table of what can light up. The live display is one mesh; its index picks the lit pieces. The flat dial has its own
  pieces in the group `hands`, because that page can only switch things by the clock.
- The logo is `../casio-a1000d/logo.js` and the square capitals are `../casio-ga2100/letters.js`: the same maker's lettering. Everything else is
  this watch's own.

## Straps

None. All six versions wear the same bracelet, in gold, steel or black.

## Behaviour

- The time, the day and the date are the reader's; the seconds change each second. The 12-hour clock has a P after noon, no sign before it [M].
- ADJUST: date or steps; in the stopwatch lap and reset. LIGHT: the amber light, 1.5 seconds. MODE: stopwatch, timer, second time zone, alarm; held
  one second, back to the time; held three, the phone. SEARCH: start and stop; in the alarm the next one. All from the manual [M].
- The steps are a fixed 8,000 of 10,000, as in Casio's own picture of that screen; the graph is the manual's.
- The step screen's last column and the bar's next segment flash, as the manual says.

## Lume

None on the real watch. At night the model holds its real backlight on.

| Part | Material | Color | Strength | Source |
|---|---|---|---|---|
| reflector (dark figures) | `lightGround` | `#ffc440` | 0.42 | Casio's picture of the light, `ABL-100WE-1A_LED.png` [R] |
| figures (light figures) | `darkDigit` | `#ffc440` | 0.42 | the same light behind the other display [E] |

The LED sits at the left edge, so the light is brightest there and falls off to the right, in the night view and with the LIGHT button.

## Tricks, stated

- The links' tops are bent to the loop, each to its own two pins. Real links are all alike.
- The step screen, the second time zone (UTC) and the alarm (12:00) show made-up but plausible settings.
- The unlit segments come up only when the watch is seen from the side, and the lit ones lose a third there [P].
- The wrist view adds and removes links to fit; the real one slides its clasp along instead.
- Four boxes nobody sees stand round the buttons, so that a finger can hit them.

## Estimates

- Every height inside the 8.2 mm: the three solved cameras are good to 1 mm. No side-on photograph was found.
- The links' thickness (1.9 mm) and how round their ends are.
- The back of the gold watch: taken to be the chrome one's, in bare steel. The black watch's clasp plate is taken to say the same as the steel one's.
- The letters no picture shows on the display (among them G, and the figures 6 to 9 in the small blocks), drawn to match the ones that do.

