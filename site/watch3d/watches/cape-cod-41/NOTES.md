# Hermès Cape Cod, 41 mm, by default W044344WW00

One size of the Cape Cod range. The part files are shared by the sizes and stand in `site/watch3d/families/cape-cod/`; this folder holds the
41 mm's measurements (`dims.js`) and versions (`models.js`). How the parts are built, their wording and their finish are in the Small's notes
(`site/watch3d/watches/cape-cod-31/NOTES.md`). Every figure's source is in `research/watch3d/cape-cod.md`.

## The versions

- Steel, opaline silvered dial, quartz with seconds and date, pin buckle, single tour: W044344WW00 on natural Barenia, W044350WW00 on étoupe
  Swift, W044347WW00 on black Barenia, W055346WW00 on navy, W055436WW00 on black alligator.
- Steel, checkered dial, automatic with the date at 6, folding clasp, single tour: W055453WW00 on étoupe Swift, W403851WW00 on matte green
  alligator, W055360WW00 on Havana alligator, W055461WW00 on matte abyss blue alligator.
- Titanium, anthracite dial, automatic, folding clasp, single tour on rubber: W408196WW00 black, W408275WW00 blue, W408276WW00 yellow,
  W408277WW00 orange.

## What is this size's own

- Three sets of heights stand in `dims.js`: the quartz case's, and under `deep` the steel automatic's and the titanium one's. A part file is
  made once for each and never sees the difference (`families/cape-cod/size.js`).
- The titanium case has its own part file (`titanium.js`): one brushed surface on top with no crease between rails and body, blasted flanks, a
  bright bevel round the crystal, a larger crown.
- The automatics have a window in the back with the movement behind it (`window.js`, `movement.js`), and a folding clasp (`folding.js`). The
  rubber straps are in `rubber.js`.
- The dials: twelve numerals less the one the date takes. The quartz one has a square minute track, the steel automatic a center of small
  raised squares, the titanium one a sunk, grained center in a brushed field.

## What is estimated

- The quartz case's heights: the Large's, scaled to this size. No side view of the 41 mm in steel could be read.
- The steel automatic's heights and its whole back. Hermès says it has a sapphire back; no picture of it was found. The plate is the titanium
  one's in steel, left without engraving.
- The titanium watch is 10.36 mm thick by the press. Its case was solved from five press photographs, which give 8.8 mm from the plate to the
  top of the case; the rest is shared between the window behind and the crystal in front.

## Behaviour

The date shows today's day. The quartz watch's seconds hand goes once a second; the automatics' beats eight times a second.

## Lume

Super-LumiNova on the titanium watch's numerals and hands, by the press; its color is not given anywhere I could read, so it glows a
pale blue-green [E]. Nothing on the steel versions glows.

## Known faults and what is not done

What the Small's notes say holds here too. For this size alone:

- The folding clasp is built from one press photograph of the rubber strap's clasp. Its outer side, and how it holds a leather strap, are
  estimates; the steel clasp copies the titanium one.
- The serial number on the titanium back is one read in a press photograph.
- The chain relief under the rubber is painted with light and shade, not cut.
- The movement's far side, the wheels under the bridges and most of the winding work are not modelled.

## The movement's heights

Rebuilt 2026-12-31 at their real depth, the same in steel and in titanium. In mm from the bridges' tops, plus toward the back glass. [M]: measured on
SJX's slanted macro and Monochrome's nearly straight picture of the titanium watch, their cameras solved together from jewels and screws (0.8 pixels in
both, at 34 and 42 to the millimetre); good to about 0.15. [E]: an estimate.

| Part | Height | |
|---|---|---|
| Rotor's face | +0.8 | [M] |
| Bearing's hub | +0.5 | [M] |
| Rotor: plate, and weight at its rim | 0.35 and 1.1 thick | [E] from a teardown of Vaucher's VMF 3002, of the same family |
| Cock's jewel | -0.17 | [M] |
| Balance's rim | -1.1 | [M] to 0.2 |
| Outer plate, by its screws | -0.8 | [M] |
| Main plate | -2.0 | [E] |
| How far all of it lies under the glass | | [E] |

`tools/movement-depth.mjs --check` compares the built shapes with these. The shade is `site/watch3d/kit/movement-shade.js`: it follows the rotor round.

**With the rotor off** its bearing goes too. No picture of an H1912 without its rotor was found; the grained sink, the boss with three threaded holes
and the jewel are the H1837's, which a photograph of its bare bridge shows. The small wheel's 20 teeth are counted on the H1912 itself.

## Measures

The front beside Hermès's W044344WW00: case edges within 0.35 mm (2.2%), lug height 0.4% short, crown 1.1% short. The quartz watch on a strap has
507,106 triangles and 66 draw calls, the steel automatic 565,793 and 101, the titanium one 350,118 and 89. Since the movement has its real depth
the titanium one has 347,817 and 96.

## Checks run, and what was not checked

The same for all four sizes: see the Small's notes (`site/watch3d/watches/cape-cod-31/NOTES.md`).
