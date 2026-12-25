# Omega Seamaster Diver 300M Chronograph "007 First Light", ref. 210.32.44.51.01.002: notes on the 3D model

Built by Claude Opus 5.5, 2026-12-25. Sources: `research/watch3d/seamaster-first-light.md`.

## How it was built

The case and bezel are the 42 mm Diver 300M's (`../seamaster-007/`), copied and changed. The whole head is drawn in that
watch's units and scaled by `PLAN = 44/42`. The chronograph's case is deeper, so the mid-case is stretched upward by
`LIFT = 1.25` about z = 0. The crown, valve and pushers aren't stretched, only raised. The bezel, dial and hands are raised
by `RAISE`. Figures this watch measures itself are given in real millimetres and divided by `PLAN` (`real()` in
`dims.js`). The strap is outside the head, in real millimetres. `checkDims()` checks the published 44 / 17.20 / 21 and
the stacking.

| File | What it builds |
|---|---|
| `dims.js` | every figure, the dial's layout, the strap's stripes, and the checks |
| `case.js` | mid-case and lugs (brushed), crown and helium valve, the two pushers' fluted collars and ceramic caps, the lug engravings |
| `bezel.js` | the steel ring, the ceramic insert with its enamel scale, the pip, the crystal |
| `dial.js` | the polished ceramic disc with waves and print painted and in relief, the sunk subdials, the bronze ring and its print, markers, date |
| `hands.js` | hour, minute and small seconds (group `hands`); the chronograph's sweep and the counter's two hands (group `chrono hands`) |
| `chrono.js` | the stopwatch as numbers: start/stop, reset only when stopped, 7 steps a second, a 60-minute and 12-hour counter |
| `engrave.js` | the wide, square letters of the back's engraving, as strokes |
| `back.js` | the wave-edged ring, the domed sapphire with 007 and FIRST LIGHT, the visible face of the calibre 9900 and its rotor |
| `mark.js` | the 007 and its pistol, copied from the 007 Edition's back |
| `strap.js` | the strap's two halves, each folded round its spring bar; the keepers (007, FIRST LIGHT, OMEGA); the holes; the titanium pin buckle |

## Behaviour

- The chronograph is running when the watch appears, from zero, so its seconds hand sweeps. With the time pinned, and so
  in the flat still, it rests at zero.
- The subdials' marking rings are bowls (`bowl()` in dial.js): level at the grooved floor, curving up to the dial.
- The pusher at 2 starts and stops the chronograph, and the one at 4 resets it while it is stopped. Pressed while it
  runs, the reset pusher goes in only a third of the way and does nothing. On reset the hands fly home in 0.24 s.
- The bezel turns one way, by drag or click, as on the 007 Edition.
- The rotor hangs: it swings as the watch is turned.
- With frozen time, the chronograph stays at zero and nothing moves by dt.
- `?parts=case-back` builds only the named parts, for looking at one alone.

## Tricks, stated

- The calibre 9900 is only what shows through the glass: Geneva waves, screws, rubies, openings and red words, placed off
  Omega's back picture turned upright. The openings are cut through the plates (an alpha map with `alphaTest`, a real wall
  round each), and the tops of a few wheels, levers and posts stand in them. They are placed by eye and don't work or move,
  so the watch gets no movements.json entry.
- The three openings in the rotor have a dark floor of their own that turns with it.
- The shade beside the bridge's edge, the rotor's middle and its hollow is painted.
- The lugs are the pattern's, drawn out along their length past `lugStretchY` to Omega's 52.80. The spring bars stay where the
  front picture has them.
- The strap is NATO in style only: two halves, with nothing under the case. The first build ran it under the back like a
  true NATO; Omega's product film shows the back clear and corrected it.
- The holes are dark discs on the cloth, not cut through it.

## Estimates

- `LIFT` (how the 17.20 splits between the mid-case and the rest) is a guess that makes the total match.
- The crown's shoulders are the 007 Edition's, scaled.
- The pushers are not shown screwing down: nothing says they do.
- The wrist is about 60 wide and the loop about 191 mm round inside.
- The keepers and the buckle are placed off the film by the strap's width: good to a millimetre or two.

## Known faults

- FIRST LIGHT on the glass and the red words on the movement are in Jost; Omega's FIRST LIGHT has flared strokes.
- The buckle carries the raised Ω the film shows. Omega's text calls it a "Seamaster buckle"; no picture shows that name.

## Checks run

- `checkDims()`: all hold. The strap's solver: clears both spring bars and the back, and closes round the wrist.
- Six strict views and close-ups (`tools/watch3d-shots.sh --scale 2`): no console errors, no report warnings.
  468,483 triangles. Wrist and hand checks (`tools/wrist-depth.mjs`, `tools/held-depth.mjs`): pass on both arms. On Windows the shots were taken with a copy of `watch3d-shot.mjs` that sets the
  time zone over DevTools, because Chrome there ignores `TZ`.
- The flat still: three turning hands (60 s, 3600 s, 43200 s), with the chronograph hands baked in at zero.
- `chrono.js` in node: 90 s gives a sweep of 180 degrees; reset is refused while running; the hands fly home.
