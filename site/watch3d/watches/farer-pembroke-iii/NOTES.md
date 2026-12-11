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
- Cheaper agents (Sonnet) did the web lookups, the picture downloads and the picture runs.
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
- **Case back** (`back.js`): solid, circular-brushed, six tool slots in its sloped rim, the ring wording and the
  frosted centre disc with the mountain, FARER and the waves, engraved by a height map.
- **Straps** (`strap.js`, `band.js`): two-piece, 20 mm at the lugs tapering to 18, on quick-release spring bars,
  draped in a closed loop and buckled on the fourth hole; two keepers.
- **Buckle** (`buckle.js`): a steel pin buckle, brushed with polished chamfers, with its tang through the strap.

## Wording on the watch

All taken from the maker's render or the press pictures; nothing is invented.

- Dial: `FARER`, `UNIVERSAL`, `150m 492ft`, `SWISS MADE`, the hour numerals and the dates 1 to 31. There is no
  "AUTOMATIC" on this dial.
- Case back ring: `FD3.1-0-042 • BRITISH DESIGN • SWISS MADE SAPPHIRE GLASS • 316L ST/STL • 15ATM`. The first group
  was read on the Pembroke Midnight's back; on the only picture of the steel watch's back a lug hides it. It may
  differ on the steel watch.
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
- **Case back:** the mountain, snow caps and waves are drawn from the pictures by eye, not traced.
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
- **Case back:** the mountain and waves are drawn by eye; the snow caps are pale grey, not frosted white; the six
  slots are faint in the whole-back view.
- **Crown letter:** the model's "A" stands with 12 o'clock up. Press pictures show it with its apex toward the dial
  on a screwed-down crown, which is only where that crown happened to stop.
- **Crystal:** near edge-on (under about 8 degrees) its top goes white and veils the dial.
- A small black patch on the polished chamfer at each lug tip's outer corner is the studio's black flag mirrored.
- **Still, flat dial:** the stored still shows the date hand on the 26th until the model has baked.
- **Not checked:** frame rate on a real graphics card (this machine's headless browser draws in software), a
  phone, and the tool `watch3d-loopcheck.mjs`, which expects a bracelet (the strap's own checks in `band.js` and
  `strap.js` stand in for it and all pass).

## Not done

- The other six straps and the Milanese bracelet. Navy St. Venere, Pilot Blue Granolo and the three suedes would be
  new looks on the same strap; the rubber strap and the mesh bracelet need their own geometry.
- The Pembroke Midnight, Lomond III and Lomond Midnight.
- The movement: the back is solid, so nothing of the SW221-2 is modelled.
- The crown does not unscrew or set the hands.

MEASURES
