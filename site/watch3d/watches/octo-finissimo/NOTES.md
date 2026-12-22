# Bulgari Octo Finissimo Automatic, reference 103297: how this model was made

## Which watch

The satin-polished steel one with the black matte dial: 40 mm, 6.40 mm thick, calibre BVL 138 behind sapphire, on its steel
bracelet. Facts, sources, scales and measurements are in `research/watch3d/octo-finissimo.md`. Bulgari's live page refuses
scripts; its figures come from the Internet Archive's copy of that page of 17 September 2025. Shapes were measured on
Bulgari's own straight-on back, true side and flattened front pictures.

## What differs from the task

- The reference, 40 mm, 6.40 mm, the matte black dial and the BVL 138 are right. The launch reports' 5.25 mm is wrong: the
  maker's page says 6.40, and Monochrome's author confirms the correction.
- **The links are flat, not rounded.** They are satin blocks with sharp edges, round only at the ends of their flanks. The
  standard for "one smooth band" is Bulgari's side picture, where the flat links stand at small angles to each other.
- **No lume.** The watch has none, so nothing glows in the night view.
- **No strap switch.** Steel comes on the bracelet only.

## How it was built

Claude Opus 5.6 led, wrote the foundation (`dims.js`, `band.js`, `solid.js`, `finish.js`, `logo.js`) and built the case, crown,
bezel and case back. Three Opus 5.6 builders made the movement, the bracelet with its clasp, and the dial with its hands. Haiku
runners fetched pages and pictures. 22 December 2026, from 11:46.

## What is modelled

- **Case** (`case.js`): a corner built once and mirrored to all four: satin top, polished bevel and riser, satin lower step, the big mirror
  facet, the upright polished face, the foot and the S-curved underside; brushed flanks with clipped corners; polished hoods at 12 and 6;
  notches cut through for the bracelet's tabs; a crown of eight pairs of raised blocks with a black ceramic insert.
- **Bezel** (`bezel.js`): the polished octagon, the round bezel's polished band and radially brushed cone, the domed sapphire.
- **Dial, hands** (`dial.js`, `hands.js`): the sand-blasted ring with its eight-sided opening, the grained black dial, applied batons, 12, 6 and
  BVLGARI, printed small seconds; ridged skeleton hands.
- **Back** (`back.js`): the plate turned round the axis, eight screws with five-sided sockets, the engravings, the sapphire.
- **Movement** (`movement.js`, `movement-parts.js`, `rotor.js`): bridges with stripes and polished bevels, wheels, jewels, screws, the balance and its
  bridge, and a micro-rotor that turns.
- **Bracelet and clasp** (`band.js`, `links.js`, `bracelet.js`, `clasp.js`): nine links a half on one pin each, end links with tabs, a
  two-part folding clasp with its blades.

## Wording on the watch

See the table in the research file. Left blank: the back plate's fourth corner, which carries a serial number on the real watch. Left plain: the
crown's insert and the inside of the clasp, where no picture shows any engraving.

## Straps

None.

## Behaviour

The hands follow the reader's clock; the small seconds step six times a second (21,600 an hour), and the balance swings at that rate. A press on
the back or the movement spins the micro-rotor, one way and then the other. Nothing moves by itself when the clock is pinned.

## Lume

None on the watch, none in the model.

## Tricks, stated

- The polished steel mirrors a room drawn for this watch (`ROOM` in `finish.js`), not the site's studio: white panels of unequal width with dark ones between, so
  that a facet flashes within a few degrees and two neighbours seldom match. In the display case it keeps half of that room under
  the lamps; without it the flat faces go black there. On the wrist that share is off.
- The big facets are flat in outline and bowed in their normals by 2 to 3 degrees at the edges, so that a reflection slides across
  them. Every sharp edge carries a hair-thin polished line, 0.05 mm wide.
- The front glass reflects less than the kit's, or it greys the black dial at a slant.
- The black dial and the blasted ring get their tooth from their normals only.
- The case's inner wall, the gaps and the engravings' floors are dark or grey surfaces, not computed shadows.
