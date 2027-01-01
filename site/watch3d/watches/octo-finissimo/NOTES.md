# Bulgari Octo Finissimo Automatic, reference 103297: how this model was made

## Which watch

The satin-polished steel one with the black matte dial: 40 mm, 6.40 mm thick, calibre BVL 138 behind sapphire, on its steel
bracelet. Facts, sources, scales and measurements are in `research/watch3d/octo-finissimo.md`. Bulgari's live page refuses
scripts; its figures come from the Internet Archive's copy of that page of 17 September 2025. Shapes were measured on
Bulgari's own straight-on back, true side and flattened front pictures.

## What differs from the task

- The reference, 40 mm, 6.40 mm, the matte black dial and the BVL 138 are right. The launch reports' 5.25 mm is wrong: the
  maker's page says 6.40, and Monochrome's author confirms the correction.
- **The links are flatter than the brief's "slim and rounded".** On the real watch they are satin blocks with fairly sharp edges, round at the
  ends of their flanks. The model keeps that shape but rounds the ends more than the maker's side picture (0.7 and 0.6 mm, against about
  0.4) and crowns the tops by about 0.2 mm, so that the draped band passes the kit's own limits for one smooth band.
- **No lume.** The watch has none, so nothing glows in the night view.
- **No strap switch.** Steel comes on the bracelet only.

## How it was built

Claude Opus 5.6 led, wrote the foundation (`dims.js`, `band.js`, `solid.js`, `finish.js`, `logo.js`) and built the case, crown,
bezel and case back. Three Opus 5.6 builders made the movement, the bracelet with its clasp, and the dial with its hands. Haiku
runners fetched pages and pictures. 22 December 2026, from 11:46 to about 14:05, in
four rounds of looking and fixing.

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

The hands follow the reader's clock; the small seconds step six times a second (21,600 an hour), and the balance swings at that rate. The
micro-rotor follows a drag, falls back as the watch turns, and can be parked or taken off (docs/watch3d-rotor.md). Nothing moves by itself when the clock is pinned.

## Lume

None on the watch, none in the model.

## Tricks, stated

- The polished steel mirrors a room drawn for this watch (`ROOM` in `finish.js`), not the site's studio: white panels of unequal width with dark ones between, so
  that a facet flashes within a few degrees and two neighbours seldom match. In the display case it keeps half of that room under
  the lamps; without it the flat faces go black there. On the wrist that share is off.
- The big facets are flat in outline and bowed in their normals by 2 to 3 degrees at the edges, so that a reflection slides across
  them. Every sharp edge carries a hair-thin polished line, 0.05 mm wide.
- The bezel's three bright sectors (at 12, half past 4 and half past 7, as on Bulgari's front picture) come from two soft lamps worked out in its
  own material (`Swept` in `finish.js`), as a share of the light already there. They turn with the view.
- The front glass reflects less than the kit's, or it greys the black dial at a slant.
- The black dial and the blasted ring get their tooth from their normals only.
- The back glass's reflection is capped, or a white patch hides the rotor's name in the display case.
- The case's inner wall, the gaps and the engravings' floors are dark or grey surfaces, not computed shadows.

## Light

`about.light` is unchanged. The watch brings its own room for polished steel (above); the satin, the dial and the movement use the kit's.

## Estimates

- Heights inside the head: dial face 3.42, applied parts' tops 3.56, flange 3.86, glass underside 4.27 mm; each could be 0.2 off.
- The movement: the levels marked [E] under "The movement's heights", the teeth of the wheels not named there, the balance's swing (4.6 rad each
  way), and the hairspring's turns (12).
- The clasp's inside: the blades' thickness (0.62) and their wave, the groove's depth (0.42), the engraving's depth (0.06). Its layout was
  read off the blue sister, 103431.
- The drape: the loop is 63 by 45 mm outside, a wrist of about 17 cm. Nine links a half, as on Bulgari's own pictures; full-size bracelets in
  press photographs show about thirteen.
- The small seconds' height above the dial, the screws' depth, the hands' slope (7 degrees).

## The movement's heights

Rebuilt on 1 January 2027: until then every height was a guess, the rotor was a thin plate with a hub that stood up over it, and nothing shaded.

Heights are in mm from the bridges' face, which lies 0.79 under the glass; less is deeper. [M] is measured on slanted photographs of real watches
(Fratello, Monochrome, three of aBlogtoWatch), their cameras solved from the screws and stones of the maker's straight back picture; good to about 0.15.

| part | height | |
|---|---|---|
| balance bridge's face | 0 | [M] |
| rotor's face, flat from the hollow to the edge | -0.13 | [M] |
| bottom of the rotor's hollow: a thin turned plate with a pointed ear on each side, and the bearing's screw | -0.83, -0.92 | [M] |
| rotor's underside | -1.13 | [E] |
| toothed ring under that plate | -1.33 | [M], weak |
| winding wheel beside it | -1.5 | [M] |
| floor of the rotor's recess | -1.73 | [M] two ways: its stones' place, and the wall's mirror image in it; good to 0.2 |
| wheels in the gaps, top and third | -0.45, -0.65 | [M], good to 0.2 |
| balance: rim's top, arms | -0.73, -0.89 | [M] |
| hairspring, between the balance and its bridge | -0.56 | place [M], height [E] |
| pallets' bridge, escape wheel, main plate, floor under the balance | -1.21, -1.33, -1.5, -1.95 | [E] |

- Teeth counted on the maker's picture: ring on the rotor's hub 56, winding wheel 45, top wheel 42, third wheel 51, crown wheel 28.
- The bearing: seven balls with a light cage between them, and the bite out of the winding wheel's cap, both as on the maker's picture.
- Found on the slanted pictures, where the rotor stands elsewhere: a third stone in the recess's floor, and a window in that floor over a gilt wheel. The
  wheel's spokes, five, are an estimate.
- The low ring the bearing is screwed to shows only with the rotor taken off, and is an estimate.
- The shade under the rotor, in the recess and in the gaps is `kit/movement-shade.js`; it follows the rotor.
- `userData.inside` on the back's glass holds four points of the wrist view's fit where the old rotor's edge set them, so that the watch lies there as before.

## Known faults

1. The bezel's sweep from light to dark is about 1.9 to 1; Bulgari's press picture, lit to be dramatic, shows 3.4 to 1.
2. The bridges' stripes roll from light to dark about half as strongly as in Bulgari's picture (44 grey levels against 95).
3. In the studio light the movement is a little blue (16 levels); in the display case it is neutral.
4. The far corner of each link is rounder than on the real one (`ROUND.far` in `links.js`), the price of the smooth band.
5. In the Side view from afar the wrist-side edge of a link or two breaks into fine teeth.
6. The end link stands slightly proud of the first link, because its face runs flush with the lug.

## Not done

The clasp does not open, the crown does not turn or pull, and links cannot be added. No other bracelet or strap: the steel watch has none.

## Measures

The movement has 91,442 triangles in 43 meshes (105,054 in 44 before its rebuild). By part (triangles, draw calls): case 19,184, 8;
bezel 20,128, 7; dial 13,588, 6; hands 4,512, 8; back 16,511, 8; movement 91,442, 43; bracelet 41,988, 7; clasp 17,790, 12. The page shows the
watch after 1.5 s here.

## Checks run on the finished watch

Headless Chromium on ANGLE, NVIDIA GeForce RTX 5090, 1440 x 900, clock at 10:08:30, 22 December 2026:

- strict six views, by day and with `night=1`: exit 0, 0 warnings; the strict run fails, exit 1, when a dimension is broken on purpose;
- loop check: PASS at the kit's own limits (ripple 0.062, step 0.042); it fails with `segments=3`; `checkDims()` holds;
- no polished face near black (the wall behind each link's tongue counts as a gap), in the six views, in the display case and in the studio light;
- behaviour: the hands at four pinned times, the pinned rotor still, six steps a second, the rotor turns and runs down;
- the wrist view from its four stops, and the W key; the random pick and the watch lists (`tools/random-pick-check.mjs`);
- the flat dial with and without WebGL (software renderer), the page's console by day and at night: no messages;
- the GMT-Master II unchanged (736,705 triangles, 253 draw calls); nothing under `kit/` or `tools/` touched;
- `node tools/data.mjs --check`, `node tools/embeds.mjs --check`.

Close-up cameras (azimuth, elevation, distance, target): dial 0,14,42,0,0,3.5; small seconds 0,20,34,-3,-4,3.5; corner 30,-28,42,13,15,2; lug
48,35,46,14,-16,2; crown 68,12,46,18,0,2; bezel -28,30,44,-12,-12,3; clasp 180,30,60,0,0,-30; side 90,4,130,0,0,-18; and with the bracelet off:
movement 180,0,75,0,0,0; rotor 172,-8,44,-9,8,0; balance 188,10,44,9,-9,0; engraving 172,8,46,15,0,0.

## Not checked

Frame rate, Firefox, Safari, a real phone. Whether 103297 was still sold in December 2026.
