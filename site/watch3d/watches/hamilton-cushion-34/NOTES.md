# Hamilton American Classic Cushion Mechanical, 34 mm, by default H36149710

Built on 1 January 2027. One of two sizes. The part files are shared and stand in `site/watch3d/families/hamilton-cushion/`; this folder holds the
34 mm's measures (`dims.js`) and versions (`models.js`). Every figure's source, with the pictures it was read off, is in
`research/watch3d/hamilton-cushion.md`. Marks: [M] Hamilton, [S] ETA's sheets for the 7001, [P] press, [R] read off a picture, [E] estimate.

## Which watch

| Ref | Case | Dial | Strap | US price |
|---|---|---|---|---|
| H36149710 | steel, bezel and flanks engraved and filled with black | silver sunray, slanting outlined numerals | black | $995 |
| H36129730 | steel | black, upright square numerals | black | $995 |
| H36139520 | steel with a yellow PVD coating | beige, upright square numerals | brown | $1,095 |

The 30 mm's three are in `site/watch3d/watches/hamilton-cushion-30/`. Hamilton lists no other.

## What differs from the task

- The task calls H36149710's dial white. Hamilton does too, but on every photograph it is a silver sunray, and it is drawn and named so.
- Only that version is engraved, and both the bezel's slope and the flank of the middle case are.
- The strap's lining is pressed with the width, HAMILTON and a date code; the black strap's buckle carries FH0526 428 and STAINLESS STEEL inside. No
  photograph shows the inside of a yellow buckle, so that one is left plain.

## The stack, in mm

Hamilton gives 8.1 over everything, ETA the movement's 2.50 and the dial's 0.40. The rest was read off two side-on photographs and two slanted
ones whose cameras were solved.

| From the front | mm | Mark |
|---|---|---|
| crystal, in the middle | 1.50 | [E] |
| air and hands, down to the dial | 1.77 | [R], the rest |
| dial | 0.40 | [S] |
| movement | 2.50 | [S] |
| air over the back glass | 0.93 | [R], the rest |
| back glass | 1.00 | [E] |
| **together** | **8.10** | [M] |

Two checks that were not put in: the steel alone measures 1.85 (back) + 2.6 (middle) + 2.55 (bezel), which leaves 1.1 for the crystal over the ring;
and the back's face lies 1.94 over the bridges on Hamilton's picture, where the stack gives 1.93. (The back glass lies 0.06 under the steel's face,
so the depth tool, which measures from the glass, reads 1.87.)

## The crystal's shape

A low dome, cut to the cushion: a sphere of 120 mm on the 34, 98 on the 30. Nobody states it. The evidence:

- On both side-on photographs the crystal's wall stands about 0.3 mm over the ring in the middle of a side and about 0.1 at a corner. A flat crystal
  would stand the same all round.
- The camera of those photographs looks from about 3 degrees under level, and the crystal's top does not show over its edge: a tall dome or a box would.
- Reflections bend across it in Time+Tide's slanted pictures.
- The same dome brings the height to Hamilton's 8.1.

Good to about 0.25 mm of height in the middle. `tools/lens-check.mjs` holds for both sizes.

## The movement

The H-42, hand-wound: there is no rotor, so the page shows no rotor control. Each real part is its own named mesh. The levels stand at the head of
`site/watch3d/families/hamilton-cushion/movement.js`, each marked sourced, read or estimated, and in `tools/movement-heights.json`. The plan comes from
ETA's drawings and from Hamilton's own slanted picture of a loose H-42, laid flat with its camera solved. What is the H-42's own, not the bare
7001's: bridges brushed straight, a matt outer slope, the winged star and HAMILTON, a later regulator. The balance beats at 21,600 an hour.

It has no entry in `site/data/movements.json`: that list is for a movement with more to it than a stock calibre behind glass.

## The back

Measured twice. The first reading took the scale of one photograph 6 % too small, which drew the letters and the window too large. Hamilton's pictures
of both sizes' backs were then laid flat round the middle with their cameras solved on the movement's own jewels and screws (rms 1.0 and 1.4 px), and
the two sizes agree: letters with their foot at radius 11.08 and 0.78 high, dots at 11.37, the window's edge at 10.6, screw holes 1.75 across. The plate
rolls down softly to a fine seam 0.8 inside its wall, and the wall has a roll of its own. The ring inside the window is pale on the yellow version too.

## Wording on the watch

Dial: winged star, HAMILTON, SWISS MADE; 60 10 20 30 40 50. Crown: winged star. Back: WATER RESISTANT 5 bar/72.5 psi, SWISS MADE, and the version's
case number. Movement: SEVENTEEN 17 JEWELS SWISS, winged star, HAMILTON, - and +. Buckle: HAMILTON; inside the steel one FH0526 428 and STAINLESS STEEL. Lining: 18,
HAMILTON, DD0626.

## Light and metal

All the metal is the kit's `M.polished` with settings and five rooms of this watch's own (`rooms.js`): slope, body, round, plate, and end for the crown's flat face. The slope's tones
were read round Hamilton's front of H36129730, so each side runs from light to dark and the corners show. The real room and the wrist put their own
light in place of these. There is no steel tone of its own.

The yellow is a curve over the same steel (`finish.js`), fitted to 114,000 pixels of two Hamilton pictures that differ only in the metal. On the watch it
then read a little too yellow, so its green was taken down by 4 %. On the bezel's slope the middle tones are now within half a degree of hue of Hamilton's
front in the display case and within a degree or two in the real room. Over the whole slope Hamilton's is 41.5, ours 42.7 and 39.3. Half of Hamilton's slope is nearly white: a comparison
that leaves the brightest pixels out makes the yellow look too green. It is a coating, and the page says so.

## Tricks, stated

- The strap's pressed name is laid in two sheets: the hand view takes any piece of a strap longer than 25 mm for half of it.
- The ring that holds the movement shows only at a slant; no photograph shows it, so it is a plain ring [E].

## How it was built

One lead, three builders (case with engraving, crown and crystal; dials and hands; movement) and runners for the research and the lists. The lead
measured, and built strap, buckle, back, metals and rooms.

## Behaviour

Hour, minute and small seconds hand show the real time. The small seconds runs in steps of a sixth, as 21,600 beats an hour do. The balance swings
and the train turns at its true rates. Nothing is pressed: the watch is wound by hand at the crown, and the crown does not turn here.

## Lume

| Part | Color | Source |
|---|---|---|
| square numerals, hands of the beige and black dials | green | Hamilton's night picture of H36129730 |
| numerals and hands of the silver dial | green | no night picture; Hamilton's press text, Fratello and Time+Tide call them Super-LumiNova |
| Roman dial: hands only | green | its numerals are black print |

The small seconds hand, the print and the track do not glow.

## Estimates

- The crystal's thickness and dome, the back glass, the ring round the movement, the recesses' depth (0.12), the leaves at 9 and 12 (they repeat those
  at 3 and 6), the lower ends of the leaves (good to 0.15 mm).
- In the movement: third, fourth and escape wheel, barrel, the floors of the recesses, the balance's arms and spring, and the 270 degree swing.
- Behind the hands on every picture: part of the 10's 0, the left shoulder of the silver 2, parts of HAMILTON.
- The strap's length and holes, from a flat picture of all six watches, good to about 2 mm.

## Where the sources disagree

- ETA puts the small seconds 6.45 under the middle; on all six of Hamilton's fronts the circle stands at 6.57 to 6.63. The dial follows the
  pictures, so the hand's pin is about 0.16 mm off the wheel that carries it.
- The black dial's small seconds hand is bright steel on the photographs; the other dials' is black.
- Hamilton's names for the pictures of H36109710 and H36109720 are swapped. The dials here follow the reference on the product page.

## Known faults

- The black hide is a few levels darker in the display case than on Hamilton's fronts (16 to 33 of 255, theirs 35 to 46).
- The silver sheen is gentler than in Hamilton's video, and the silver small seconds are bright at 3 and 9, where one picture has 12 and 6.
- Seen from the crown's side, the bezel's upright wall is darker than on the photographs: that is the room it mirrors.
- The jewels lack the depth of real stones, and the words on the movement are a little darker than on the photographs.
- On the wrist under the desk lamp a round shadow edge crosses the dial, plainest on the silver one. `kit/dome.js` measures a crystal at 17, 62 and 107
  degrees, where this cushion is nearly round, and never at its corner, so it takes it for round. The crystal's own shape and heights are right. It
  waits on a change to the kit.

## Not done

The view taken apart. Winding at the crown.

## Measures

3,122 lines in the 31 shared files and the two watches' own. Engraved 34: 822,850 triangles, 178 draw calls; the other 34s about 422,000 and 176; the
30s 419,000 to 444,000. The first build takes 1.1 to 2.4 s on an RTX 5090.

## Checks run

Headless Chromium on an NVIDIA RTX 5090, unless it says node.

- `checkDims()` in node, both sizes; seen to fail on a wrong height.
- `tools/wrist-depth.mjs` at 160, 193, 215 mm and on the feminine arm at 125 and 150, both sizes: deepest 0.25 mm. `tools/held-depth.mjs`: head 0.02,
  band 0.00. `tools/cloth-check.mjs`: 450 sleeves clear, nearest 0.40 mm.
- `tools/movement-depth.mjs --check`, `tools/later-check.mjs`, `tools/lens-check.mjs`, `tools/light-check.mjs`, `tools/price-check.mjs`.
- Versions put on one after another against fresh ones: no pixel differs, nothing left behind.
- Six views of all six versions in the display case and the real room, close-ups, wrist, palm and night: no warnings.

## Not checked

A phone, Safari, Firefox, a slow graphics card. The watch against a real one in daylight.
