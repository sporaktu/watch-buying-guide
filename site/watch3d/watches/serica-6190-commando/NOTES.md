# Serica 6190 Commando: notes on the 3D model

Built by Claude Opus 5.6 on branch `sporaktu/serica-6190`. Research, measurements and every source:
`research/watch3d/serica-6190.md`. The numbers the parts use: `dims.js` (head) and `band.js` (bracelet).

## Which watch

- The **Serica 6190 Commando Field Chronometer** as the maker's page opens on it: crown at 3 o'clock, standard length
  bracelet, 6190-COMMANDO-3H-STD.
- The page's other choices are not built: the crown at 9 o'clock (sold out that day), the bracelet Small or Extra long, an
  engraving on the back and solid end links. There is no dial or strap colour to choose.
- The sister dials (M.S.L., TXD, California, Denali) are separate products.

## What differs from the task

- It comes on a **steel ladder bracelet** (a Bonklip), and it is a certified chronometer with no date.
- The back is **solid**: no movement can be seen, so none is built.
- Its only SERICA is small, at the foot of the dial. There is no name under the 12.

## How it was built

- Two agents of the same model took turns. The first wrote the research, `dims.js`, `band.js`, `finish.js`, `index.js`,
  `bezel.js` and a first `bracelet.js`, and stopped at a usage limit; its three builders had measured but saved no parts. The
  second repaired the bracelet, wrote the clasp and put the watch together, while two builders wrote the case with the back
  and the dial with the hands. Cheap runners had done the web searches and downloads.
- Nothing in `site/watch3d/kit/` or `tools/` was changed.

## The bracelet

It is not a bracelet of links with a clasp in the middle, so the kit's link tools do not fit it. The maker's film shows how it
closes, and it is built that way:

- Two ladders of brushed rungs joined by polished wire loops. The short one, 8 rungs, hangs from the lugs at 12 and ends in a
  ring. The long one, 41 rungs, comes from the lugs at 6, goes round under the wrist, up through the ring, folds back over it
  and runs down again outside itself. The clasp at its end hooks round any of its own rungs.
- So the bracelet is **double between the ring and the clasp**, as on the real watch.
- Neither ladder tapers: 17.2 over the rungs, 19.2 over the loops.
- Where the clasp hooks is the wearer's choice. Here 10 rungs lie in front, which fits a wrist of 193 mm and puts the clasp
  level under it, a little off-centre.
- The clasp is the one of 2026, with a groove pressed across its cover, as on the maker's newest picture of this watch. The
  maker's older front picture and every press picture show an earlier, shorter one.

## What is modelled

- **Case** (`case.js`): 38 mm, lyre lugs with a brushed top and flank and a polished facet between them that widens to the whole
  lug at its tip, a slanting polished cut at each lug's end, polished undersides, the brushed step round the bezel's foot, the
  crown with its 24 teeth and plain polished dome.
- **Bezel and crystal** (`bezel.js`): brushed upright band, polished bevel, flat top brushed from 12 to 6, a domed crystal with an
  inside face.
- **Back** (`back.js`): a flat steel lid, circular brushed, six key slots, a fine turned line and the engraving.
- **Dial** (`dial.js`, `numerals.js`, `words.js`): black enamel, raised lume numerals 1 to 12, four bars, two dots, printed
  minute and five-minute marks.
- **Hands** (`hands.js`): arrow hour hand and minute hand, both with lume, the plain seconds hand and its hub.
- **Bracelet and clasp** (`bracelet.js`, `clasp.js`, `band.js`): every rung with its rolled edges and hooks, every wire loop, the
  spring bars in their tubes, the ring, the clasp's cover, hook plate, cheeks, hinge pin and badge.

## Wording

Everything written on the watch was read from the maker's pictures:

- Dial: CHRONOMÈTRE, 200m=660ft, L SERICA, SWISS L.
- Back: CHRONOMÈTRE - 200m / 660ft - MONTRES SERICA - FAB. SUISSE -, and 6190.
- The back in the maker's picture also carries that one watch's own number, 05242/0643. It is **left off**: a number of our own
  would be invented.
- In the maker's back picture the words stand upright with the crown on the right: either the version with the crown at 9, or
  a watch lying upside down. Here 12 is up, the crown is at 3, and seen from behind it is on the left.
- The clasp has Serica's emblem and no words. The crown is plain: the side picture and the film show nothing on it.
- The letters are drawn as pen strokes measured on the pictures, because Jost, the site's only font, is narrower than Serica's
  letters and shapes some of them differently.

## Straps

The steel ladder bracelet only. The watch is sold with it.

## Behaviour

- The hands follow the visitor's clock. The seconds hand makes 8 steps a second, as the Soprod M100's 28,800 beats an hour do.
- With the time pinned (`?time=`) nothing moves.
- Nothing can be pressed: the back is solid and the watch has no other function.
- `?parts=case,back` on the address builds only those parts, for looking at one by itself.

## Lume

Read from the maker's night picture. Super-LumiNova C3, `#50ee87`.

| Part | Glows |
| --- | --- |
| Numerals 1 to 12 | yes |
| Bars at 12, 3, 6 and 9, and the two dots at 12 | yes |
| Hour and minute hands | yes, a little weaker |
| Seconds hand, minute marks, words, bezel, crown | no |

## Tricks, stated

- **Polished steel never goes black** (`F.steel` in `finish.js`). The display case is nearly black between its lamps, so the
  ring's ears, the lugs' undersides and the clasp's cheeks went black between two glints, where every photograph shows grey; in
  the classic light parts of the bezel's bevel and the lugs' edges did the same. So this steel also mirrors a dim, soft room.
  It goes out with the light at night, and is off on the wrist.
- **The engraving** on the back is a normal map with darker floors on a thin skin over the lid, not cut geometry.
- **Leaning normals.** On the lugs' facet, end and underside and on the crown's dome, the surface direction leans a little more
  than the shape does, so that these small faces catch a light.
- **The dial's enamel** has its under-layer's shine turned off (`dial.js`); with it on, the lamps spread into a grey haze over the
  black. The clear skin on top does all the mirroring.
- **The hands' tops** are the kit's satin steel in its rhodium colour with almost no grain (`hands.js`), as in the maker's film.
- **The lume's colours** are set a little cooler than the maker's picture, because the display case's lamps are warm: from the
  front the numerals then come out at (230, 225, 209), against the maker's (228, 223, 207).
- **The case under the dial** is empty: nothing there can be seen.

## Light

The kit's own, unchanged. The watch was judged in the display-case light, the one readers get, and checked in the classic one.

## Estimates

- The dial's height, the lume's and the hands' heights above it, and the crystal's underside.
- Print 0.025 high, the hands' bevels 0.05, their lume 0.03 below the steel, and the tubes they sit on.
- The minute hand's last 1.5 mm, which a minute mark hides in the maker's picture: taken from two sister watches.
- The back lid's outer zone, leaning from z -2.10 to -1.70 (give or take 0.1), the key slots' floor at z -1.2, the round
  shape of the rim under the case, the hollow at the lugs' roots, and the finish on the lugs' inner faces.
- The first rung beside each lug, and the inside of the clasp: how the hook plate meets the cover is not visible in any picture.
- How far the bracelet stands off a wrist, since it is drawn closed in the air.

## Known faults

- The dial is not quite as black as in the maker's picture: 15 to 20 of 255 from the front against 0 to 7, about 31 tilted and
  50 to 60 at very low angles. The crystal's reflection and the enamel's could not be told apart.
- The brushing on the bezel's flat top is fainter than in the maker's front picture: it is the kit's steel, whose grain became
  finer while this watch was being built.
- The crown's dome and the lugs' undersides show several separate lamp dots, where the maker's pictures show one soft gradient.
- The recess round the crown's tube, seen from the back, is only a small collar.
- The letters on the back fit the maker's within 0.2 degrees round the ring, but an H and two of the S's are about 0.6 out.
- In a tilted night view the enamel mirrors the kit's night lamp and the hands' steel reads mid grey. Only the lume glows.
- The clasp's inside is partly a guess, as above.
- The maker's side picture shows the watch on a thinner, chain-like band, so the bracelet's thickness comes from the
  bracelet's own pictures.

## Not done

- The crown at 9 o'clock, the other bracelet lengths, solid end links, and the sister dials.

## Measures

- 652,811 triangles with the shadow pass (338,601 without), 55 draw calls, 8 textures in the classic light, 15 in the
  display case and 17 at night. The watch shows after 1.3 s on this PC.
- Bracelet: made for a wrist of 193 mm; 8 rungs in the short ladder, 41 in the long one, 12 of those held in the double part;
  largest turn between two rungs 12.7 degrees; the two rows of the double part stay 1.0 to 1.4 mm apart; clasp 0.75 degrees off
  level under the wrist.
- Front view against the maker's front picture. Spans, because the maker's camera stood a little off the middle:

| Span | Off by |
| --- | --- |
| Width over the lugs at 20 mm, width of the case at 12 mm (against the width at 17 mm) | -0.5%, +0.3% |
| Lug to lug | -1.2% |
| Left edge at 9 to the crown's end; the crown's height | +0.2%, +1.2% |
| The dial's opening (against the distance between the bars at 3 and 9) | +1.6% |
| Five-minute marks across the dial, outer and inner ends | -0.1 to +1.3% |
| Numerals: 9 to 3, 8 to 4, 12 to 6, 11 to 5 | +0.3%, +2.2%, -0.1%, +0.1% |
| The dial against the outline | +0.7% |

## Checks run

Renderer ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5090/PCIe/SSE2, OpenGL ES 3.2); window 1440 x 900 at scale 2; clock
10:08:30. The full round was run again, on commit `c73ba9c2`, after the last merge that changed anything these checks see.

| Check | Result |
| --- | --- |
| Six views, strict: classic light, display-case light and night | exit 0, no warnings |
| Fifteen close-ups in both lights (cameras below), and the back without the bracelet in the way | exit 0 |
| Polished steel in the display case and in the classic light: blocks of 10 x 10 px darker than 60 of 255 | none in any of the six views; with the soft room (`F.steel`) off, all six fail |
| Dimensions (`checkDims`), and with the hub raised to 6.6 mm | hold; the raised hub fails |
| Bracelet (`tools/watch3d-loopcheck.mjs`), and with the fold pressed to 1.2 mm | pass; the pressed one fails |
| Behaviour: this PC's clock, 8 steps a second, a pinned time stands still, on the wrist and off twice | pass |
| On the wrist at 160, 193 and 215 mm, up to four stops | the bracelet follows the arm; 7 rungs out, 1 in, 6 in |
| Page console, day and night | clean |
| Flat dial, with and without WebGL | clean |
| Flat still | baked for this watch alone with a one-watch copy of `tools/flat-stills.mjs`, so the other watches' stills are untouched |
| GMT-Master II | 736,705 triangles, 253 draw calls, as on main |
| `tools/data.mjs --check`, `tools/embeds.mjs --check` | pass |
| Kit, tools and other watches | no change against main |

Close-up cameras (azimuth, elevation, distance, x, y, z):
`listing=-38,-22,118,4,-4,0`
`dial=0,0,60,0,0,6`
`words=0,-10,30,0,-6,6`
`numerals=-30,25,40,-4,4,6`
`hub=25,35,30,0,0,8`
`bezel=-40,30,60,-10,10,6`
`crown=62,12,48,20,0,4`
`lugs=35,25,70,8,16,2`
`springbar=20,45,45,0,24,-2`
`ring=90,0,60,0,33,-34`
`clasp-square=180,0,60,0,-2,-57`
`clasp-cheek=110,-12,50,8,-2,-57`
`inside=20,15,60,0,-3,-55`
`back-words=180,0,60,0,0,-4` (with `?parts=case,bezel,back`)
`flank=90,2,95,0,0,-2`

## Not checked

A phone, Firefox and Safari; frame rate.
