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
and the back's face lies 1.94 over the bridges on Hamilton's picture, where the stack gives 1.93.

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

## Wording on the watch

Dial: winged star, HAMILTON, SWISS MADE; 60 10 20 30 40 50. Crown: winged star. Back: WATER RESISTANT 5 bar/72.5 psi, SWISS MADE, and the version's
case number. Movement: SEVENTEEN 17 JEWELS SWISS, winged star, HAMILTON, - and +. Buckle: HAMILTON; inside the steel one FH0526 428 and STAINLESS STEEL. Lining: 18,
HAMILTON, DD0626.

## Light and metal

All the metal is the kit's `M.polished` with settings and four rooms of this watch's own (`rooms.js`): slope, body, round, plate. The slope's tones
were read round Hamilton's front of H36129730, so each side runs from light to dark and the corners show. The real room and the wrist put their own
light in place of these. There is no steel tone of its own.

The yellow is a curve over the same steel (`finish.js`), fitted to 114,000 pixels of two Hamilton pictures that differ only in the metal. It is a
coating, and the page says so.

## Tricks, stated

- The strap's pressed name is laid in two sheets: the hand view takes any piece of a strap longer than 25 mm for half of it.
- The ring that holds the movement shows only at a slant; no photograph shows it, so it is a plain ring [E].
