# Casio Vintage A1000D-7: how this model was made

## Which watch

The Casio Vintage **A1000D-7** (sold as A1000D-7EF in Europe): 39.6 x 38 x 7.3 mm, polished and brushed steel, a white
mother-of-pearl dial round a positive (dark on light) display, module 3479, on its three-row steel bracelet with the
one-touch 3-fold clasp. Facts, sources, scales and samples are in `research/watch3d/casio-a1000d.md`. Casio's own page shows the
front only; side, back and clasp were measured on the retailer Helveti's photographs and Ben's Watch Club's review.

## What differs from the task

- **It is not "all-steel".** The case, back and bracelet are; the dial is mother-of-pearl ("Mother of pearl face", Casio).
- **There is no movement to show.** The back is solid steel and the module is electronic.
- Ruled out: A1000DN-7 (hairline steel dial and links, a cloth band in the box), A1000A-7 (hairline, multi-row band),
  A1000ACD-7 (the A.P.C. version), A1000MA-7 and A1000M-1B (mesh bands), A1000G-9 (gold-coloured), A1100D-1 (another case).

## Wording on the watch

| Where | Words | Read off |
|---|---|---|
| Dial | CASIO (applied metal letters), ILLUMINATOR (slanted), WATER, WR in its shield, RESIST | Casio's front picture |
| Display | the signs PM and 24H, the alarm's bars, the hourly signal's bell | Casio's front picture; 24H from Ben's Watch Club's night picture |
| Back | CASIO; 3479 in a box, A1000; STAINLESS STEEL; WATER RESISTANT; MADE IN CHINA; DW; LIGHT, MODE and START/STOP beside their buttons | Helveti's photograph of the back |
| Clasp | CASIO on the cover | Helveti's and Ben's photographs |

"DW" is on the watch Helveti photographed and is probably a factory's mark, so another example may carry other letters. The buttons
carry no mark. The manual also names an SPL sign for a held split time; its place on the display is not shown in any source found, so
it is left out.

## Behaviour

There are three buttons; the notch at 2 o'clock is empty on the real watch too.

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

Other watches are not touched by it. The Explorer's still was baked twice from the same tree, once with `main`'s own three files and
once with this branch's: the same bytes. Both differ from the committed `explorer.webp`, which is older than the kit's present steel, so
that difference is not this change's.

## Lume

None on the real watch.

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| The display's reflector | `F.ground` | #e4edff | 0.62 | "LED: White" (Casio); how cool a white is an estimate |

The night view shows the display as with LIGHT held down. The one photograph of the light in the dark shows blue, but on the
dark-display version of the watch.
