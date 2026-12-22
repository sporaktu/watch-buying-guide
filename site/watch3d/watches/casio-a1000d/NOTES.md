# Casio Vintage A1000D-7: how this model was made

## Which watch

The Casio Vintage **A1000D-7** (sold as A1000D-7EF in Europe): 39.6 x 38 x 7.3 mm, polished and brushed steel, a white
mother-of-pearl dial round a positive (dark on light) display, module 3479, on its three-row steel bracelet with the
one-touch 3-fold clasp. Facts, sources, scales and samples are in `research/watch3d/casio-a1000d.md`. Casio's own page shows the
front only; side, back and clasp were measured on the retailer Helveti's photographs and Ben's Watch Club's review.

## What differs from the task

- **It is not "all-steel".** The case, back and bracelet are; the dial is mother-of-pearl ("Mother of pearl face", Casio).
- **There is no movement to show.** The back is solid steel and the module is electronic.
- **Three buttons, not four.** The notch at 2 o'clock is empty on the real watch.
- Ruled out: A1000DN-7 (hairline steel dial and links, a cloth band in the box), A1000A-7 (hairline, multi-row band),
  A1000ACD-7 (the A.P.C. version), A1000MA-7 and A1000M-1B (mesh bands), A1000G-9 (gold-coloured), A1100D-1 (another case).

## Behaviour

The display is live: 12-hour time, day and date by the reader's clock, PM from noon, no leading zero on the hour. The buttons do what the
manual says. LIGHT (10 o'clock) lights the display; in the stopwatch it holds a split or, stopped, clears. MODE (8 o'clock)
steps through time, alarm, stopwatch and time setting. START/STOP (4 o'clock) switches 12 and 24 hours, steps the alarm and hourly
signal, starts and stops the stopwatch. In time setting the seconds flash; nothing can be set, because the watch shows the
reader's own clock.

## The flat dial and the still

This was the first watch here without hands. `site/watch3d/flat.js`, `site/watch3d/stills/still.js` and `tools/flat-stills.mjs` learned one
opt-in rule for it: a child of `hands` with `userData.shown` is drawn only when the rule says so (docs/watch3d-playbook.md, 2.3).
`segments.js` holds the one table that lights the segments in 3D and writes those rules, and `checkSegments()` reads back every
hour, minute, second, date and day from them.

## Lume

None on the real watch.

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| The display's reflector | `F.ground` | #e4edff | 0.62 | "LED: White" (Casio); how cool a white is an estimate |

The night view shows the display as with LIGHT held down. The one photograph of the light in the dark shows blue, but on the
dark-display version of the watch.
