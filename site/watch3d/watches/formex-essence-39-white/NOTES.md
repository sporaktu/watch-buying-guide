# Formex Essence 39 Automatic Chronometer COSC, Alpine White, ref. 0339.1.6613.101: notes on the 3D model

A Claude Opus 5.6 build on branch `sporaktu/formex-essence-39-white`, started 2026-12-22 12:40 EST. Research and every source:
`research/watch3d/formex-essence-39-white.md`. The dial it belongs to is "Ribbed white dial, blue batons"
(`?dial=formex-essence-39-alpine-white&full=1`).

## Which watch

- The **Essence ThirtyNine Automatic COSC in Alpine White, ref. 0339.1.6613.101**, on its steel bracelet, as sold since 2026.
- Ruled out: the Essence FortyOne and the carbon Leggera (other cases), and the 39 of before 2026 (SW200-1, a crown that
  pushes in, an older clasp).

## What differs from the task

- The task's figures hold: 39 by 10, blued hands, steel bracelet. The two 2026 reviews say 10.5 thick; the maker's 10 is
  built, and a level side picture reads 9.8.
- **The movement is the SW200-2 Power+** (65 hours), not the SW200-1 of earlier Essences.
- The markers, the applied mark and the print are blue as well as the hands. The hands' blue is a little
  greener than the markers': set between the hue on the maker's front and the greener one on its macros.
- **The case suspension does not show or move.** Four springs sit between the upper and the lower case; from outside there are
  only the four socket screws and the dark line under the bezel, and both are built.

## How it was built

- The lead (Claude Opus 5.6) wrote the research file, `dims.js` (every shared size), `band.js` (the bracelet as numbers),
  `finish.js`, `letters.js` (the dial's squared capitals), `logo.js` and `index.js` first, with placeholder parts, and then
  built the bezel, the dial, the hands and the clasp.
- Three agents on the same model built the rest at the same time: `case.js` with the crown; `bracelet.js` with `link.js`;
  `back.js` with `movement.js`. A Claude Haiku agent did the searches and fetched the pictures.
- 1 hour 45 minutes from the start to the finished checks.
- Nothing in `site/watch3d/kit/` or `tools/` was changed.

## What is modelled

- **Case:** brushed steel, 39 across, 45.5 from lug to lug, 10 thick with the glass. A level brushed shoulder runs round the
  bezel to a curved crease, flatter than the bezel's own circle; outside it the lugs fall away as part of a cone. Polished bevels
  along the flanks.
- **Bezel:** brushed straight from 12 to 6, not in circles; a broad polished slope with four round pockets cut in it, and a
  socket screw standing in each, every hexagon turned as in the maker's front picture.
- **Crown:** ten broad teeth and a slightly domed polished end, the mark sunk in it with a matt floor.
- **Dial:** matt white, with **nineteen real grooves**, one every 1.37 mm; seven of them stop short round the mark, the name, the
  two lines of text and the date, each where it stops on the maker's close-ups. A raised minute ring; applied blue markers with
  cut facets, two at 12, a short one at 6; the applied mark; the date in its bevelled opening.
- **Hands:** blue, faceted, with a sunk bar of lume; a needle with a broad counterweight for the seconds.
- **Back:** an angular plate with four slotted screws and four pins, a lettered ring, and a sapphire window over the SW200-2,
  built as real parts under Formex's skeleton rotor.
- **Bracelet:** three rows of short links laid like bricks, **nine on each half**, brushed, with a polished bevel along each
  outer edge. A slotted screw in the flank of the four links next to the clasp and of the first link. The end links have the two
  quick-release slides and two screws on the wrist side.
- **Clasp:** a butterfly clasp, shut: two halves that meet under the wrist, the folded blades under them, a button on each side.

## Wording on the watch

- Dial: the mark (applied), FORMEX, ESSENCE, CHRONOMETER, SWISS MADE; the date.
- Crown: the mark. Clasp: FORMEX on the half towards 12, its feet towards 12; the mark on the half towards 6.
- Back ring: STAINLESS STEEL, ESSENCE, SAPPHIRE CRYSTAL, three waves and 100M, the mark. On the plate by the crown: 0339.1.6613.
  Fratello's white watch reads 0339.1.661 there and a faint last digit. Monochrome's back picture is of the blue watch, 0339.1.6631.
- Rotor: SWISS MADE, the mark, BIEL / BIENNE.
- **Left plain:** the place opposite the crown where each watch has its own number (4894 on the press watch); the blades and the
  slide of the clasp, whose lettering, if any, no picture shows.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Bars in the twelve markers | `F.lume` | `#18c4f0` | 1 | Fratello's picture at dusk, (5, 226, 243) |
| Bars in the hour and minute hands | `F.lume` | `#18c4f0` | 1 | the same; the maker names BGW9 |

White by day. The mark, the print, the ticks, the date and the seconds hand do not glow. The tag holds a little less green than
the picture, because the page lays the glow's halo over the glow and fills the colour up.

## Tricks, stated

- **The shade in the grooves and round the date is painted** (vertex greys in `dial-shapes.js`, a soft edge on the date's disc in
  `dial.js`). The grooves are real, but the page's own shadow is too coarse for a slot 0.36 wide.
- **The dial's white is a little cool** (`#e5ebf2`), and so is the lume. The display-case light is warm and turned a neutral white
  to ivory; with this one the dial's middle reads (233, 234, 235) there and (242, 244, 248) in the original light.
- **Every link follows one smooth line through the screws** (`band.js`). The real links are flat, and drawn so they would step at
  each joint of a loop this tight.
- **The polished steel also mirrors a dim, soft room** (`RoomSteel` in `finish.js`), on every polished part and the bezel's inner
  wall. The page's room is black behind the reader, and the bezel's broad slope read (20, 20, 20) from the front. The added light
  follows the lamps' strength and is gone at night and on the wrist.
- **The movement's plates give back less of the room than they mirror** (`calm` in `movement.js`), or the soft box behind the watch
  would bleach every bridge that faces it.
- **A dark core fills every gap,** so the lines between links show dark metal and never the page behind.
- **The engravings on the clasp are real sunk surfaces,** with the grain of their floors turned across, so they answer the light
  where the plate does not.

## Behaviour

- The hands show the reader's time. The seconds move in eight steps a second (28,800 an hour, the maker's 4 Hz). The date is
  the reader's date.
- Behind the glass the balance swings at that rate and the rotor hangs as the watch is turned. At a frozen time, used for
  pictures, all of it holds one pose.
- One bracelet and no strap list. Formex also sells the watch on leather, nylon and rubber with a carbon clasp.
- `?parts=case-bezel-dial` builds only the parts named, for looking at one part.

## Straps

One: the steel bracelet. No `about.straps`.

## Light

`about.light` is not set: the kit's lamps, exposure and room are used as they are.

## Estimates

- The older 39 (before 2026) gave the heights of the side view, only where the 2026 picture shows the same line.
- The back glass is taken as 0.8 thick and the rotor's boss as level with the plate: the boss appears 0.43 above the plate in three
  pictures, which is what a flat sapphire that thick would lift it by.
- Depths no picture shows: the grooves (0.1), the crown's mark, the recess behind the crown, the engravings on the clasp.
- In the movement: three arms on the balance (one shows), the still ring of the rotor's bearing, the wheels where bridges hide them.
- The folded blades inside the clasp, drawn from two pictures of it half open.

## Known faults

- **The clasp does not open,** and its fine adjustment does not slide. The watch shows it shut with the adjustment in.
- The blued screws of the movement are a little brighter than in Monochrome's picture, and the reversing wheels paler.
- The crown wheel's corner of the movement is simplified.
- Enlarged five times, very faint dots show along the lower lips of some grooves.
- In the page's original light the bezel's polished slope is, seen square on, nearly the grey of its brushed top. In the
  display-case light, which readers get, it shows bright lamps.
- The dark line between the bezel and the end link's middle piece is thinner than in the maker's picture.

## Not done

- No opening clasp, no winding crown, no quick release that works, no moving case suspension.
- Each watch's own number on the back, and a small stamp beside the balance that no picture shows sharply.
- The leather, nylon and rubber straps.

## Front proportions against the maker's picture

Square on, the maker's picture as WatchTime prints it (12.16 pixels to the mm) beside ours from 500 mm away. The scale is set so that
the case is 39 across in both.

| Measure, mm | Picture | Ours |
|---|---|---|
| Markers at 3 and 9, outer end | 13.07 | 12.77 |
| Markers at 3 and 9, inner end | 9.15 | 9.24 |
| Crown reaches | 21.77 | 21.96 |
| Half width 8 from the middle | 17.61 | 17.78 |
| Half width 12 from the middle | 16.13 | 16.28 |
| Half width 16 from the middle | 14.61 | 14.80 |
| Top of the mark above the middle | 7.27 | 7.19 |
| Crystal's rim | 14.89 | 15.05 |

With the camera of the maker's smaller picture fitted as well, the outline is 0.06 mm off on average up to 19 mm from the middle.
The lugs' ends are less sure: 20 to 21 mm from the middle ours are 0.1 to 0.2 narrower a side at the top and 0.4 to 0.5 at the
bottom in WatchTime's copy, while Monochrome's back picture makes them 0.1 wider. They were left between the two.

## Measures

18 JavaScript files, 2,528 lines. The page counts 441,741 triangles, 100 draw calls, 67 geometries and 20 textures (13 in the
original light, 22 by night). The watch shows 1.5 seconds after the page opens.

| Part | Triangles | Meshes |
|---|---|---|
| Case and crown | 42,153 | 5 |
| Bezel, screws and crystal | 48,128 | 9 |
| Dial | 24,162 | 8 |
| Hands | 3,140 | 10 |
| Back and movement | 79,214 | 22 |
| Bracelet and end links | 55,416 | 8 |
| Clasp and blades | 16,569 | 8 |

The page's own count adds the shadow pass, so many parts are in it twice.

## Checks run on the finished watch

Renderer for every picture and page check but the flat dial: the graphics card (ANGLE, NVIDIA GeForce RTX 5090, OpenGL
ES 3.2).

- `checkDims()`: nothing wrong. With the crystal set 0.8 too high the page reported `dims: thickness is 10.80, not 10`.
- `node tools/watch3d-loopcheck.mjs . formex-essence-39-white`: PASS; seen to fail with `segments=6`.
- `tools/watch3d-shots.sh --scale 2`, strict, in the display-case light, the original light and at night: exit 0 each, no
  console message, no failed request, no warning.
- No polished part goes black in the six views, in the display-case light and the original one: no block of 10 by 10 pixels under 60 of 255. With
  the dim soft room (see Tricks) switched off, 36 to 277 blocks a view are darker (display case); with a part missing the check fails.
- On the wrist (wearer, above, side, and at dusk) at 193 mm: the bracelet follows the arm, no warning.
- The page under a real pointer: dragging, zoom, reset, night and day and the six views all do what they should; reset gives
  the same picture back to within 0.02%. The same script fails when it presses nothing.
- The clock: at 10:10:30 the hands stand at 305.25, 63 and 180 degrees; running, they move, and so do the balance and the
  rotor; at a frozen time nothing moves. The date was looked at on six days, over midnight and at the end of February.
- The flat still, baked with the software renderer (SwiftShader) in zone Asia/Tokyo for this watch alone. The flat page has a
  clean console.
- `node tools/data.mjs --check` and `node tools/embeds.mjs --check`: exit 0.
- The GMT-Master II before and after: 736,705 triangles, 253 draw calls, exit 0.

Close-up cameras (azimuth, elevation, distance, then the point looked at), for the next person to repeat:
`dial=0,0,60,0,0,6` `mark=0,0,32,0,5.5,6` `window=0,0,32,0,-9,6` `tilted=40,10,70,0,0,6` `low=-12,-32,52,-3,-8,6`
`screw=-35,30,36,-13,13,6` `crown=62,12,48,20,0,4` `endlink=20,-40,60,0,-20,2` `lugs=35,25,62,8,17,2`
`links=-35,35,80,0,24,-14` `word=180,0,36,0,2,-47` `emblem=180,0,36,0,-5,-47` `button=120,-20,45,6,0,-47`.
The back wants `?parts=back-case`, because the stage never lets the camera inside the bracelet: `back=180,0,80`
`balance=180,0,34,0,6,0` `letters=180,0,34,11,3,0`.

## Not checked

- No phone, no touch screen, and no browser but Chromium. The frame rate was not measured.
- Twice during the build one picture of many came out without its brushed steel. It did not come back, and none of the final
  pictures shows it; the cause was not found.
- No real watch was at hand: every shape comes from photographs and Formex's own pictures.
