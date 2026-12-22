# Stowa Marine Original 41, white dial, Arabic numerals: notes on the 3D model

Built 22 December 2026 on branch `sporaktu/stowa-marine-41`. Research, sources and every measurement:
`research/watch3d/stowa-marine-41.md`. Marks: [M] the maker states it, [P] the press or a photograph of the real watch, [R] read
off a named picture with a scale, [E] an estimate.

## Which watch

- STOWA **Marine Original arabic**, polished steel, white high-gloss lacquer dial, blued hands, small seconds at 6, hand-wound
  Unitas 6498-1 behind glass. The page prints no reference; its own data gives the stock number MAR04-2-10-N (N is the strap's
  length).
- Ruled out: the Roman dial (MAR09-2-10-N), the Bronze Vintage arabic, the version with a solid silver dial, the Marine Classic 40
  and 36, and the 2014 edition (brushed case, script logo on the dial, another crown).
- The maker's pictures are large renderings, not photographs. Shapes and print are measured on them; colours and finishes follow
  Monochrome's photographs of the real watch.

## What differs from the task

- Nothing in the figures: 41.0 mm across, 12.1 high, blued hands, small seconds and the movement behind glass are all as the
  maker states them. 12.1 is over the domed glass.
- **The bracelet.** The task wants the metal bracelet as the default where one is offered. The maker offers one with this watch,
  the "Milanaise metal strap", so the model wears it. Every picture found of this watch, the maker's and the press's, shows leather:
  the maker's own choice when the page opens is black leather with a folding clasp. The bracelet's shape comes from the maker's
  pictures of the bracelet alone and of the same bracelet on a 40 mm Flieger.

## How it was built

- The lead (Opus 5.6) wrote the research file, `dims.js` (every shared size, with a check that can fail), `band.js` (the bracelet
  as numbers: rows of wire, clasp bars and the closed curve they lie on), `finish.js`, `index.js`, `dial.js` and `hands.js`. The
  maker's straight front and three-quarter pictures were solved for their cameras together, which gives the heights.
- Three builders (Opus 5.6) wrote `case.js`, `crown.js`, `bezel.js` and `back.js`; `movement.js`; `bracelet.js` and `clasp.js`.
  Runners (Haiku) fetched the pictures and pages.
- Nothing in `site/watch3d/kit/` or `tools/` was changed.
- The leather strap with its folding clasp (`leather.js`, `leather-band.js`, `folding-clasp.js`) is the lead's too.

## What is modelled

- **Case** (`case.js`): the polished band with four long curved lugs in one piece with it. A lug's top and underside are turned faces
  about the middle of the watch and its tip is part of a cylinder about the same middle, as the maker's pictures show; every edge is a
  real round. Inside, a dark wall keeps light from passing behind the dial.
- **Crown** (`crown.js`): the onion crown with 36 deep V cuts, flat mirror sides and crisp ridges, and a plain sunk disc on its face.
- **Bezel and crystal** (`bezel.js`): one long convex slope, a small flat land, and a low domed sapphire whose mirror image grows as you
  look along it, as real glass does. The minute track shows faintly mirrored in the wall round the dial.
- **Dial** (`dial.js`): the flat glossy plate with the railroad track, numerals, emblem and STOWA. The small seconds is really sunk,
  0.18 deep behind a rounded step, with a canvas of its own (176 pixels to a millimetre; the dial has 112).
- **Hands** (`hands.js`): pear and leaf shapes with a thin rolled edge and an almost flat top, stacked hubs and steel pins. Dark blued
  steel, as in the photographs; the maker's renderings show a lighter blue.
- **Back** (`back.js`): the screwed ring with eight round-ended key slots, its wording cut round it, and the glass.
- **Movement** (`movement.js`, `movement-parts.js`, `movement-finish.js`): the Unitas 6498-1 in its "top" finish: striped bridges, the
  ratchet and crown wheels with their spiral brushing, blued screws, jewels in polished settings, swan neck regulator, screw balance
  with its hairspring, and under the gaps the centre, third and fourth wheels, escape wheel and pallet fork.
- **Mesh bracelet** (`bracelet.js`, `band.js`): 35 rows of round wire a side. Each row is a real spiral across the band, hooked into its
  neighbours and ground flat on both faces, which leaves the leaning ovals. A tube at each end holds the spring bar.
- **Mesh clasp** (`clasp.js`): eight solid bars with a small screw in each side, and inside them the butterfly: a centre box with a tab
  at each end and two polished blades.
- **Leather strap and folding clasp**: padded black calf with a black cord sunk along each side, seven holes, two keepers and a pale
  lining. The clasp has a polished frame and an end link outside, and a centre plate, two tabs and two blades inside.

## Wording on the watch

Every letter follows a picture; nothing is invented.

- Dial: the emblem with `STOWA` in dark grey, `1` to `12` without 6, `60 10 20 30 40 50` round the small seconds, `MADE IN GERMANY`.
  All are outlines traced from the maker's straight front picture.
- Back ring, clockwise: `No 001`, `5 ATM WATERPROOF`, `STAINLESS STEEL`, `HANDWINDING`, `SAPPHIRE CRYSTAL`, `STOWA. SINCE 1927`,
  `MADE IN GERMANY`, `MARINE ORIGINAL`. The number is each watch's own; 001 is the one in the maker's picture. The maker's rendering
  spells HANDWINDING wrong (HANDWINIDING); Monochrome's photograph of the real watch has it right, and so has the model.
- Movement: `SEVENTEEN` / `17 JEWELS`, `SWISS`, and the old script `Stowa` in gold.
- The script `Stowa` again on the folding clasp's frame and pressed large into the leather's lining.
- Left plain: the crown's face (plain in every picture) and the mesh clasp (no picture shows any engraving). One small mark on the main
  plate beside the balance is left out because it could not be read.

## Straps

| Id | Name | Shape | Sources |
|---|---|---|---|
| `mesh` | Steel mesh | 22 at the lugs, 20.9 wide, 3.3 thick, no taper; 35 rows of wire a side, eight clasp bars | [R] the maker's pictures of the Milanaise alone and on a 40 mm Flieger; lengths [E] |
| `leather` | Black leather | 22 at the lugs, 20 at the clasp; black cord, two keepers, folding clasp with the script | [R] the maker's three-quarter picture of this watch and the strap's own page |

- `?strap=leather` opens the watch on leather; the viewer's list changes it while it runs.
- The maker also sells it on black croco with a pin buckle: not built.
- The clasp sits level under the wrist on both bands.

## Behaviour

- The hands follow the visitor's clock. 18,000 beats an hour [P]: the small seconds takes five steps a second, the balance swings two and
  a half times a second, and the escape wheel, pallet fork and train follow the same clock.
- There is no date, nothing to press, and no rotor: the watch is wound by hand.
- With `prefers-reduced-motion` or a frozen time everything stands where the date puts it.

## Lume

None. The maker lists none and no picture shows any, so the night view leaves this watch dark but for its reflections.

## Tricks, stated

- The mesh is one row of wire drawn 70 times (instances), every other one turned half a turn. The outer spirals end in cut faces.
- A dark ribbon runs inside the mesh, so that no daylight sparkles through it. The real one lets a little through.
- The dial's print is read from a slightly sharper copy of its picture, so that the thin black track does not turn grey from afar, and the
  lacquer is tinted cool to come out white under the stage's warm lamps. The light its gloss may add is capped, so that the numerals stay
  readable when the dial mirrors a lamp at a slant; the same goes for the two crystals (a veil of a quarter of white at the most).
- The wall between dial and crystal mirrors the minute track, as on the maker's picture: that image is real geometry behind a grey wall
  one can see into (`bezel.js`, which repeats the track's sizes from `dial.js`). It does not show the hands.
- Polished steel has its darkest reflections lifted to a grey (`lifted()` in `finish.js`), and some flat polished faces have normals that
  bulge a little more than their shape, so that no face mirrors a single dark or blurred spot of the room.
- The engraving round the back is ribbons just over the metal with a groove's normals.
- The stripes and the spiral brushing change text inside the kit's brushed shader; if the kit's text changes they fall back to the kit's
  own brushing and say so on the console.

## Estimates

- Heights inside the case: dial, hands, crystal, movement and back glass. The outside adds up to the maker's 12.1.
- The lug's underside beyond y 19, the spring bars' place, the crown's height on the band (the two pictures give 2.1 to 3.3; half way up is
  built).
- All heights in the movement, the balance's swing (137 degrees either way) and the tooth counts of the wheels that are mostly hidden. On
  the photograph the ratchet wheel's teeth count 57 and the crown wheel's 36, which may be one out.
- The length of both bands: they are laid round the wrist the stage uses.

## Figures that are not in dims.js

Each is marked `NOT IN DIMS` where it stands: the ring and lettering of the back (read off Monochrome's nearly straight photograph, where
the maker's slanted picture misleads), the movement's layout (the same photograph), the lug tips' rounds, the depth of the crown's cuts,
and the wire's own thickness (1.10; the 1.25 of `band.js` is the width of a leaning oval).

## Known faults

- At 30 mm the mesh's ovals show their corners, and beside their tips lie small kinks. Neighbouring wires run up to 0.07 mm into each other.
- The mirror images on the mesh clasp's blades and on the flat case band have slightly stepped edges close up.
- Seen straight on, the bridges are greyer and the step from stripe to stripe weaker than on the photograph, and the spiral on the
  winding wheels shows about two bright arms a band where the photograph has four. Tipped, they show five or six.
- The blued screws are bluer than the photograph's near black.
- The hands are darker and bluer than on the photographs: the hour hand's middle is (12, 37, 63) here, in the display case, against
  (49, 63, 78) and (54, 82, 99) on two of Monochrome's pictures. The maker's rendering has them much lighter, (60, 130, 186).
- In the studio light the bridges go dark slate when the back is tipped far down.
- In the studio light the bridges are almost white in the Back view, and the stripes faint. The display case, the site's own light, shows them.
- The dial is tinted against warm lamps, so it is neutral in the display case (237, 236, 236) but a touch blue in the studio light
  (246, 248, 251 straight on; 227, 227, 237 in the three-quarter view).
- On a 160 mm wrist the wrist view stretches one of the clasp's bars from 5.6 to about 6.1 mm.

## Not done

- The black croco strap with its pin buckle.
- The butterfly clasps do not open.
- The small mark on the main plate that could not be read.

## Measures

- Files: 20 JavaScript files, about 2,770 lines.
- On the mesh: 398,249 triangles as the stage counts them (shadows included), 104 draw calls. On the leather: 431,187 and 107. Limits:
  850,000 and 300.
- By part, plain triangles: movement 93,843; mesh 108,738 and its clasp 15,920; case 22,552; back 21,268; crown 17,664; bezel and
  crystal 13,720; leather strap 83,104.
- Textures: the dial 4096 square (112 px to a mm), the small seconds 2048 of its own (176 px to a mm); 16 textures on the mesh, 23 on
  the leather.
- Ready in 1.1 to 1.3 s and 60 frames a second on an RTX 5090.
- Against the maker's straight front picture, both scaled to the bezel's 41.0: the crown's end at 24.0 against 24.3, the lugs' tips at 23.1
  against 23.4, the track's circles at 16.33 and 17.27 against 16.36 and 17.31. All within 1.5 %. The two cameras stand at different
  distances, which moves the parts that lie lower.

## Checks run on the finished watch

All on 22 December 2026, on the last code with main merged in, Chromium without a window on an RTX 5090 (ANGLE, OpenGL ES 3.2).

- `tools/watch3d-shots.sh` strict, six views: exit 0 on the mesh and on the leather, each in the studio light, in the display case and at
  night. No warning, no console message. Close-ups from 34 mm up: exit 0.
- `checkDims()` empty; with the case set to 41.3 the strict run failed. `tools/watch3d-loopcheck.mjs` passes; with 40 segments it fails.
- A finish that a part asks for and nobody made now stops the movement and fails the strict run. This happened during the build: the
  gold script was drawn white for a while. Seen to fail on purpose since.
- Behaviour: hands right at 10:08:30, 0:00:00, 18:59:59 and 15:30:15; five steps a second; balance, escape wheel and pallet fork move; a pinned
  clock stands still; the strap changed three times each way leaves the same counts behind.
- Dark faces: in the six views, both bands, both lights, no patch of polished steel is black. The blued hands are the darkest metal
  (52 to 59 of 255 in places), which is their colour.
- Wrist view on both bands, and the mesh on a 160 mm wrist: clasp under the arm, weave unbroken. Compare view: true size, and Hide bracelets
  takes both bands off.
- Flat dial: live, from the still, and without WebGL at 23:59:58: clean, hands about their own centres.
- The GMT-Master II: 736,705 triangles, 253 draw calls, as before the build. Nothing in `site/watch3d/kit/` or `tools/` is changed.
- `node tools/data.mjs --check` and `node tools/embeds.mjs --check`: exit 0.

## Not checked

Firefox, Safari, a phone, a slower graphics card.
