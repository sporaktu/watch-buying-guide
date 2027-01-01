# Farer Pembroke III (Field Watch Series III, 40 mm): notes on the 3D model

The Fable 5.2 build of this watch, on branch `sporaktu/pembroke-fable`, cut from `e408471` and merged up to
`7100452` (the night view). Built on 2026-12-11, started 00:36 EST. Research and every source:
`research/watch3d/farer-pembroke-iii.md`.

## Which watch

- The owner gave the maker's page, https://farer.com/products/pembroke-iii . The Pembroke III is one of four Field
  Watch Series III models launched on 19 November 2026 (Lomond III, Lomond Midnight, Pembroke III, Pembroke
  Midnight). It has **one dial**: fully lumed ivory with navy print, a pointer date round a sloped ring, in a 40 mm
  steel case. That is the watch built. The Pembroke Midnight (navy PVD case) is a separate model and is not built.
- It ships on a **navy sailcloth strap** with a steel pin buckle, plus a second strap of the buyer's choice: Navy or
  Tan St. Venere leather, Pilot Blue Granolo leather, Denim, Grey or Brown suede, Navy rubber, or a Milanese mesh
  bracelet (£20 more). The model wears the sailcloth by default; the viewer's Strap list switches to the Tan
  St. Venere leather (`?strap=tan`). The other six are not built: see "Not done".
- farer.com refused every direct request (429, then a 403 wall), so the maker's spec table was not read on the page
  itself. Figures marked [M] come from the maker's own text as carried by its shop feed and by the press pieces
  written from its release.

## How it was built

- I wrote the research file, `dims.js` (every shared size and the seams between parts), `band.js` (the strap as
  numbers, with a check that can fail), `finish.js` (colours, the lume tags, the straps' looks) and `index.js`
  (assembly, the strap switch) first, with placeholder parts, and committed them.
- Five agents on the same model then built one part file or pair each, at the same time: `case.js`; `bezel.js` with
  `back.js`; `dial.js`; `hands.js` with `buckle.js`; `strap.js`. Each measured the maker's render again for its own
  part and reported where `dims.js` was wrong. I folded those corrections back into `dims.js`, assembled the watch
  and fixed what the assembled pictures showed.
- Cheaper agents (Sonnet and Haiku) did the web lookups, the picture downloads and the picture runs.
- Nothing in `site/watch3d/kit/` was changed. Outside this folder and the research file the branch adds one design
  to `site/dials.js` (the flat face "Ivory pointer date"), one row to `site/watches.js`, the flat still, a release
  note and two counts in `README.md`.

## What is modelled

- **Case** (`case.js`): one turned mid-case with a barrel flank brushed up and down, 40.0 across at its belly,
  polished chamfers at its top and bottom edges; four lugs swept round the outline measured on the maker's render,
  brushed on top, with a wide polished chamfer down the outer edge that grows out of the case's own chamfer, flat-cut
  tips and a blind spring-bar hole in each inner face.
- **Crown** (`case.js`): a screw-down crown at 3, 6.95 across, with 20 round-bottomed flutes, a polished rim, and a
  frosted bronze cap carrying Farer's "A" in relief.
- **Bezel** (`bezel.js`): a polished hairline step; one row of 120 knurled teeth as real geometry (V-grooves cut
  through a girdle, seen from above as a sawtooth edge); a plain brushed wall and a brushed sloped top; a polished
  inner chamfer.
- **Crystal** (`bezel.js`): flat sapphire standing 0.45 over the bezel, with a chamfered, ground edge.
- **Dial** (`dial.js`): the flat ivory face is lume and carries nothing; the navy print lies over it as its own
  layer (minute track with blocks at the fives, a triangle at 12, bars at 3, 6 and 9, numerals 1 2 4 5 7 8 10 11,
  FARER, UNIVERSAL in a bluer ink, "150m 492ft", SWISS MADE either side of 6); the arrow emblem under the triangle
  is raised tone-on-tone geometry; the sloped ring round it carries the date scale, 1 at 12 o'clock, 28 to 31 in
  red, 9 to 23 turned to read from outside, with a fine sunk stroke between dates.
- **Hands** (`hands.js`): navy sword hour and minute hands with lume panels; a needle seconds hand with a lume
  lollipop, a blue-painted tip and a wedge counterweight; under them all, the pointer-date hand, a hair-thin ivory
  needle ending in a red open "A"; a navy centre pin.
- **Case back** (`back.js`): solid, brushed in circles, six tool slots with frosted floors in its sloped rim. The ring
  wording, the motto, the circle, the mountain and the sea are sunk and frosted; the mountain's shaded faces, FARER and
  the wave lines stand in them at the face's height. All of it is bare steel, engraved by a height map.
- **Straps** (`strap.js`, `band.js`): two-piece, 20 mm at the lugs tapering to 18, on quick-release spring bars,
  draped in a closed loop and buckled on the fourth hole; two keepers.
- **Buckle** (`buckle.js`): a steel pin buckle, brushed with polished chamfers, with its tang through the strap.

## Wording on the watch

All taken from the maker's render or the press pictures; nothing is invented.

- Dial: `FARER`, `UNIVERSAL`, `150m 492ft`, `SWISS MADE`, the hour numerals and the dates 1 to 31. There is no
  "AUTOMATIC" on this dial.
- Case back ring: `FD3.1-042 • BRITISH DESIGN • SWISS MADE  SAPPHIRE GLASS • 316L ST/STL • 15ATM`, as on Farer's own
  straight view of a steel Series III back, where the first group is plain to read. It had `FD3.1-0-042` until
  2026-12-31, misread on a small picture. A reviewer's Midnight reads `FD3.3-042`. What the figures stand for is not
  known, and Farer may show one sample back for every steel model.
- Case back disc: `ON LAND AND WATER`, `FARER`.
- Crown: the "A".
- Buckle and strap lining: left plain. No picture of the Series III buckle was found, and the lining's stamp could
  not be read.

## Straps

| id | name in the list | what it is |
|---|---|---|
| `sailcloth` | Navy sailcloth | the strap the watch ships on: woven navy cloth over a narrower pebbled lining, tone-on-tone stitching 2.4 mm in from the edge, the holes in one long smooth stitched patch |
| `tan` | Tan leather | Farer's Tan St. Venere: grained tan leather, thick golden slanted thread, lighter full-width lining |

Both use the same buckle and the same loop (`band.js`), with their own thicknesses. Switching frees only what the
strap made.

## Behaviour

- Hour and minute hands move smoothly on the reader's time; the seconds hand steps eight times a second (the Sellita
  SW221-2 beats at 28,800 an hour).
- The red A points to the reader's date and jumps at midnight. Date n stands at (n − 1) × 360/31 degrees clockwise
  from 12.
- Nothing is clickable: the crown screws down and there are no pushers.
- On the flat dial the hour, minute and seconds hands turn as sprites; the date hand is baked into the dial's
  picture, as a date disc is, and baked again when the day changes (it is kept out of the `hands` group for this:
  see `hands.js`). The stored still (`site/watch3d/stills/farer-pembroke-iii.webp`) shows the 26th, the tool's
  date, until the model has baked, as the other watches' stills show their date discs.

## Lume (night view)

Tags in `finish.js`; the site's night view reads them.

| part | material | glow | strength | source |
|---|---|---|---|---|
| the dial's whole flat face | `dial face` (clone of `F.dialLume`) | `#2fe39a` green | 0.7 | Super-LumiNova X1 over the full dial [M]; colour sampled on the maker's lume render |
| hour and minute hands' panels | `F.handLume` | `#b4ffd9` pale green | 1 | the same render: the hands glow brighter and paler than the dial |
| seconds hand's disc | `F.discLume` | `#a9ecff` blue-white | 1 | Super-LumiNova BGW9 [M: "seconds lollipop in BGW9"] |

- Not glowing: the print, the emblem, the sloped date ring and its figures, the date hand and its A, the hands'
  frames. On the maker's lume render the ring stays dark.
- Sources: the maker's lume render (`02-PEMBOKE-lume.png` on its product page);
  https://timeandtidewatches.com/farer-field-watch-series-iii-introducing-2/ ;
  https://itsabouttime.email/farer-rebuilds-its-field-watch-around-a-new-movement-and-its-better-than-ever/
- One trick, stated. The site's glow is made for small lume parts: it draws the lume alone, blurs it and adds the
  blur over the frame. A whole face of lume laid that blur over its own print, so the ink read 85% as bright as
  the face and the face went cyan. The dial face therefore glows by its own light only and draws nothing in the
  blur's pass (`face.onBeforeRender` in `dial.js`); the hands' panels and the seconds disc take the blur as usual.
  Nothing in the kit was changed.

## Tricks, stated

- The crystal is two additive shells, as on the other watches, with a third pale layer for its ground edge and for
  the margin over the polished seat, which otherwise mirrored the dark room as a black crescent round the dial.
- The dial's print and the date scale are one painter run twice (colour 4096, surface 2048); relief is a normal
  map. Only the arrow emblem and the hands have real thickness.
- The dial is drawn 1% smaller than it measures on the maker's front render (`REN` in `dial.js`). The render is
  in perspective and the dial stands 3 mm nearer the camera than the case's belly, which sets the scale; the radii
  the other parts meet (`D.dialR`, `D.ringR1`) were kept.
- The case back's engraving is a height map, not cut geometry; its tool slots are geometry.
- The sailcloth's weave and the leather's grain are in the colour and normal maps only.
- The strap is a closed loop of fixed length, as if on a wrist about 60 mm across.
- The strap's long piece is 100 mm, shorter than a real one (about 115), so that its tail ends before the loop's
  widest point and does not stand above the strap in the Front view.

## Estimates

- **Heights.** No true side view exists. The stack was read off oblique press pictures (about ±25%) and stretched
  to the maker's 11.7 mm: back 1.2 proud, mid-case 6.6, bezel 3.45, crystal 0.45 over it. The lug's top line and the
  tip's thickness (2.5; the pictures suggest nearer 2.9) are estimates.
- **Bezel teeth:** 120 by a frequency count on the render (120 to 122); the knurl's height 1.25.
- **Crown flutes:** 20 (14 to 18 were guessed on a press picture; 20 matches the render's spacing).
- **Spring bars** at 20.8 from the centre. The maker's "43 mm pin to pin" (21.5) would leave 0.5 mm of steel beyond
  the hole in a lug 22.0 long, so it was not used.
- **Case back's size:** 19.2 mm in radius, so that it nearly fills the mid-case's foot; the slope begins at 16.4, and the slots run
  from 17.1 to 19.0 and are 2.1 wide. All four are read on Farer's straight view, scaled by the 20 mm between the lugs; the
  plate against the circle on it was checked on two more pictures, one of them a reviewer's. It was 17.6 until 2026-12-31.
  How far the slope falls (0.65) is an estimate.
- **Case back:** the picture, the letters' widths and the words' places are traced on Farer's straight view (2026-12-31). The cuts' walls are
  as wide as the thin dark lines on that view (about 0.07 mm), and `trueWalls` gives them their slope in mm at every distance.
  How deep the cuts are (0.07) is an estimate, and so is which parts stand: it is read from the brushing, which runs on over them.
  No owner's photograph of a steel Series III back was found, only Farer's pictures and a reviewer's of the Midnight.
- **Strap and buckle:** thickness, taper (20 to 18), the seven holes, the two keepers, the tail's length, the
  lining and the whole buckle. The maker's renders show only the first 10 mm of strap from in front.
- **Typefaces:** the page carries only Jost. FARER is Jost with a hand-drawn A; the hour numerals 0 4 5 7 8 and
  all the date figures are drawn from outlines measured on the render; the depth rating is Jost sheared 13 degrees.

## Known faults

- **Steel tone from the front.** The lugs' brushed tops read near white (#f3f5f8) where the maker's render has
  them mid grey (#7c8388), and the bezel is paler than the maker's. This is the kit's steel in the kit's studio,
  the same on the other watches; neither was changed, and `about.light` is not set.
- **The knurl is quiet from above.** The 120 teeth are geometry and read clearly from the side and in close-ups;
  in the Front view at page size they show only as a fine sawtooth edge, where the maker's render shows a darker
  toothed band. In a dead side view both flanks of each groove are the same mid grey.
- **Dial colours** are within about 10% of the render but not even: the lamps light the left of the face more
  (ivory +2 to +24 a channel against the render, ink about +30 in red under the crystal's reflection). The sloped
  ring is evenly lit; the maker's falls into shade on the right.
- **Sailcloth** has no fibre fuzz and its yarn is finer and dimmer than the maker's coarse twill; the lining's
  pebble is very faint. The **tan leather's** grain is more regular than hide.
- **The emblem** under the 12 triangle is subtler than on the render. `150m 492ft` is soft in the Front view at
  twice the page's size (it is 0.4 mm tall) and sharp in any close-up.
- **Crown letter:** the model's "A" stands with 12 o'clock up. Press pictures show it with its apex toward the dial
  on a screwed-down crown, which is only where that crown happened to stop.
- **Crystal:** near edge-on (under about 8 degrees) its top goes white and veils the dial.
- A small black patch on the polished chamfer at each lug tip's outer corner is the studio's black flag mirrored.
- **Still, flat dial:** the stored still shows the date hand on the 26th until the model has baked (10 to 14 s in
  software drawing), and for good in a browser without WebGL (`?gl=0`), as the other watches' stills do with their
  date discs. Checked on 2026-12-11: the A moved from 26 to 11 once the bake was in.
- **Not checked:** frame rate on a real graphics card (this machine's headless browser draws in software), a
  phone, and the tool `watch3d-loopcheck.mjs`, which expects a bracelet (the strap's own checks in `band.js` and
  `strap.js` stand in for it and all pass).

## Taken apart

`apart.js` says what each part is and wears, [`docs/watch3d-apart.md`](../../../../docs/watch3d-apart.md) how it is opened and made. The movement's 63 parts in 72 pieces follow Sellita's
lists: the base movement the SW200-2's, the side of the hands and the date the SW221-1's.

- The movement sits where the crown puts it: the stem is 2.29 mm behind the dial's seat. The dial of the watch as shown then stands 1.3 mm higher than that seat. Both the dial's and the
  crown's height are estimates here (`dims.js`), so one of them is off; taken apart, nobody sees the gap, and put together the watch is as it was.
- The rotor weight is plain brushed steel. Farer may well have its name on it; no picture shows it.
- Blasted nickel plates, grey barrel and crown wheel, two dark polished screws: from photographs of the SW200 family taken apart.
- The centre, third and fourth wheels are grey with gilt teeth. Sellita's information sheet no. 33 says so of the SW200-2; those of the SW200-1 are gilt all over.
- The regulator lies in a recess of the balance bridge, flush with its top, and its corrector stands between the prongs of the fork, beside five marks with a + and a -. From the
  same sheet and the SW200-2's document.
- The plate is engraved with Sellita's lines and "SW221-2". That is inferred: the sheet shows "SW200-2" there, and an SW220-1 carries its own number; no picture of an SW221-2 was found.
  The date code that real ones carry as well is left out, because it differs from one movement to the next.
- Sellita's drawings are made of dots 0.064 mm apart, so a traced outline goes in steps. The edges were drawn again as the fewest lines and arcs that stay within 0.07 mm of them.
- The upper wheels of the two reversers have 28 teeth, from the pitch of the wheel they run in, not counted.
- A hair of the black gasket shows between the dial's ring and the crystal's seat, as on the watch, so that gasket is drawn while the watch is together too.

## Not done

- The other six straps and the Milanese bracelet. Navy St. Venere, Pilot Blue Granolo and the three suedes would be
  new looks on the same strap; the rubber strap and the mesh bracelet need their own geometry.
- The Pembroke Midnight, Lomond III and Lomond Midnight.
- A movement behind the back: the back is solid. The SW221-2 is there only when the watch is taken apart (below).
- The crown does not unscrew or set the hands.

## Measures

- **Time:** 00:36 to about 02:55 EST, 2 h 20 min from the owner's message to the pull request. Foundation committed
  at 00:57; the five parts landed between 01:25 and 02:10; assembly, three picture runs and fixes after that.
- **Size:** 4,120 lines in eleven files (`strap.js` 1,031, `dial.js` 716, `case.js` 553, `hands.js` 359, `back.js`
  331, `buckle.js` 284, `bezel.js` 227, `dims.js` 205, `band.js` 174, `index.js` 155, `finish.js` 85).
- **Triangles and draw calls**, read from the page's own report:

| | triangles | draw calls |
|---|---|---|
| Pembroke III on sailcloth | 408,644 | 123 |
| Pembroke III on tan leather | 389,500 | 115 |
| Rolex GMT-Master II, same run | 823,217 | 285 |

  By part: case 54,434; bezel and crystal 14,960; dial 3,082; hands 11,049; back 9,904; buckle 16,592; strap
  98,590 (sailcloth) or 89,018 (tan).
- **Textures:** the dial 4096 colour and 2048 surface; the back 4096 for height and polish and 2048 for its colour; each strap 4096 x 3072 colour and
  2048 x 1536 surface, painted in about 2 s.

## Checks run on the finished watch

All on 2026-12-11 with `WATCH3D_RENDERER=software` (ANGLE, SwiftShader: this machine's headless browser cannot use
the graphics card), 1440 x 900, clock pinned at 10:08:30.

- `tools/watch3d-shots.sh` strict (it fails on any console error or warning and on any entry in the watch's own
  report): exit 0 for the six views on sailcloth, the six on tan leather, the six in the night view, and
  the eighteen close-up cameras below on sailcloth with a further set on tan leather. `report.warnings` empty in every run.
- The same tool on the Rolex GMT-Master II on this branch: exit 0, 823,217 triangles, 285 draw calls. Nothing in
  `site/watch3d/kit/` or in another watch's folder is changed by the branch.
- `checkDims()` (dims.js) and `solveStrap().failures` (band.js) for both straps: empty.
- Strap switched each way three times (the strap builder's check): geometry and texture counts return to the same figures (69 / 20 on
  sailcloth, 65 / 20 on tan).
- `tools/flat-stills.mjs` (run with `TZ=Asia/Tokyo`, as the stored stills were made): the other six watches' entries
  and pictures come out byte for byte as stored; the Pembroke's is added (hour, minute and seconds hands and the
  centre pin as sprites).
- The flat dial (`?dial=farer-pembroke-iii`, and with `&gl=0`) and the GMT's flat dial: shown, no console errors or
  failed requests; the face list holds seven watches, the Pembroke among them.
- Hands at 10:08:30: hour 304.25, minute 51, seconds 180 degrees; date hand at 290.32 on the tool's 26th.

Close-up cameras (`?cam=`): dial `0,0,62,0,0,8`; numerals `0,0,34,-6.5,7,7`; ring `40,38,40,9,7,7.5`; date scale
at 6 `0,0,30,0,-13.5,7`; hand stack `25,40,30,0,0,8`; knurl `75,-15,30,18,-4,8`; bezel top `-20,-25,36,-10,-14,8`;
crystal edge `82,6,38,10,0,9`; back `205,-25,40,0,0,-1`; lug root `60,35,30,15,13,6`; lug top `20,40,42,13,17,4`;
crown `55,30,38,21,0,3`; profile `90,0,50,20,0,3`; weave `0,10,36,0,26,0`; keepers `25,70,60,0,26,-24`; lining
`110,-35,55,0,24,-6`; buckle `140,25,60,0,-4,-43`; under the buckle `215,-30,60,0,-4,-43`.
