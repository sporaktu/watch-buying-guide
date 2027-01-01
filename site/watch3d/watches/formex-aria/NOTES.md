# Formex Aria Manufacture Chronometer, Ardesia Grey, ref. 0513.1.5133.100: notes on the 3D model

A Claude Opus 5.6 build on branch `sporaktu/formex-aria`, started 2026-12-21 20:38 EST and paused from 20:49 to 00:03 because
the computer was too hot. Research and every source: `research/watch3d/formex-aria.md`. The dial it belongs to is "Pleated
slate dial, copper batons" (`?dial=pleated-slate-dial-copper-batons&full=1`).

## Which watch

- The **Aria in Ardesia Grey**. The task asked for the black dial: **Formex sells no black Aria.** There are three dials,
  Denso Blue (the one the maker's page leads with), Selva Green and this slate grey, the darkest, which one magazine's
  captions call black. One size (40), one metal (grade 5 titanium), always on the titanium bracelet.
- Changing the colour later is three numbers: `COL.dial` and `COL.sub` in `finish.js`, and the flat drawing in `site/dials.js`.

## What differs from the task

- **No case suspension.** The task expected Formex's sprung case; this model is 6.9 thick and has none.
- **The clasp's fine adjustment does not show.** It is inside the two clasp links and slides them apart by up to 3 a side.
  Closed, as built, nothing of it can be seen but the seam.

## How it was built

- The lead (Claude Opus 5.6) wrote the research file, `dims.js` (every shared size), `band.js` (the bracelet as numbers),
  `finish.js` (this watch's materials), `logo.js` (the logo and the name as outlines) and `index.js` first, with placeholder
  parts. The lead also built the bracelet and the clasp: `link.js`, `engrave.js`, `bracelet.js`, `clasp.js`.
- Three agents on the same model built the rest at the same time: `case.js` with `bezel.js`; `dial.js` with `hands.js`;
  `back.js` with `movement.js`. Claude Haiku agents did the searches and fetched the pictures.
- A small program outside the site drew the parts in plain node, without a browser, because about ten builds were waiting for
  one graphics card. The browser was used to judge finish, light and the whole watch.
- Nothing in `site/watch3d/kit/` or `tools/` was changed.

## What is modelled

- **Case:** brushed grade 5 titanium, 40 across, 45.45 from lug to lug, 6.9 thick with the glass. The top falls away to the lugs
  from a soft crease; a polished chamfer runs along each side and widens to 1.2 at the lugs; a polished bevel runs under the
  flank. At 12 and at 6 the end of the case has the trapezoid notch with a polished bevel that every link repeats.
- **Bezel:** brushed straight up and down, not in circles, with a polished slope and a low brushed band below it.
- **Crown:** coin edge, the logo raised in its sunk end.
- **Dial:** slate grey, matt, folded along a crease at every hour so each twelfth catches the light by itself. Twelve identical
  applied rose-gold markers, each in a pocket cut in the dial; the applied logo in a shallow dish; the small seconds sunk, with
  60 pleats; copper print.
- **Hands:** rose gold, slotted, with a lume bar; a needle for the seconds.
- **Back:** a cushion-shaped titanium plate held by four slotted screws, with a sapphire window over calibre FX01, built as real
  parts: four bridges (the balance has its own) in dark grey with polished bevels and straight brushing, their sunk grained fields, rubies in polished
  sinks, screws, gold train wheels in the two openings, the silicon escape wheel, the free-sprung balance under its skeleton
  bridge, and the tungsten micro-rotor with the logo.
- **Bracelet:** titanium, **12 links on each half**, each one piece across the whole width: brushed top, polished chamfers,
  brushed sides, a notch at the end away from the head in which the next link's tongue shows. Five links on each half, those next to the
  clasp, have a slotted screw in one side. The end tabs lie between the lugs with two quick-release pins each.
- **Clasp:** the two longer links that meet under the wrist, each with a polished V-groove; under them the folded butterfly
  blades and a push button on each side.

## Wording on the watch

- Dial: the logo; SWISS and MADE either side of the marker at 6. Nothing else is printed on the real dial.
- Crown: the logo. Clasp: FORMEX on the link towards 12, the logo on the link towards 6; TITANIUM on one blade, on the face
  that lies against the links, so it can be read only from inside.
- Movement: FORMEX, CHRONOMETER, SILICON TECH, the logo on the rotor, and `0000` where each watch has its own number, as on
  the maker's press watch.
- **Left plain:** the case back's ring, which carries no words in any picture; the wrist side of the blades, which no picture shows.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Bars in the twelve markers | `F.lume` | `#38ef70` | 1 | the maker's night picture |
| Bars in the hour and minute hands | `F.lume` | `#38ef70` | 1 | the same |

By day the lume is burnt orange. The logo, the print, the small seconds and its hand do not glow.

## Tricks, stated

- **The shade on the tongues in the notches is painted** (`shade` in `link.js`, vertex greys), and those faces take no shadow from
  the page. The slot is so narrow that the page's soft shadow broke up into grain there. The flat strips on the links' wrist
  side are treated the same way.
- **The copper's colour is over 1** (`F.copper`, linear 1.18, 0.7, 0.48). Small level faces mirror only the dim middle of the
  page's room; with the metal's own colour they came out brown.
- **A dark core fills every link,** so the hairlines between links show dark metal and never the page behind.
- **The side screws stand 0.03 proud** and their slots are as deep as that: the link's side has no hole.
- **The engravings on the clasp are real sunk surfaces** (`engrave.js`), cut along the letters' edges, with floors a shade
  darker than the panel; not a painted picture.
- **The movement's plates level off before white.** The page's lamp stands behind the watch where a real case back faces the
  wrist, and the bridges mirrored it as one white sheet. `movement.js` caps what they reflect, and the back glass shines less.

## Behaviour

- The hour and minute hands show the reader's time. The small seconds move in 7 steps a second (25,200 an hour, as the maker
  gives for calibre FX01). There is no date.
- Behind the glass the balance, the fork, the escape wheel and the train turn together at that rate, and the rotor swings as
  the watch is turned. At a frozen time, used for pictures, all of it holds one pose.
- There is one bracelet and no strap list: Formex sells this watch on its bracelet only.
- `?parts=case-bezel-dial` builds only the parts named, for looking at one part. It is read from the address the page was
  opened with.

## Estimates

- **How the bracelet hangs.** Pitch, widths and the count of links are measured; the shape of the closed loop is chosen. The
  joints turn 8.7 to 13.5 degrees and the band is 149 long. In the maker's front picture the band lies flatter below the lugs,
  so ours looks narrower from about 26 mm out (see the table).
- **Which side the screws are on:** seen on the 3 o'clock side of the half with the logo; the other half's are put on the 9
  o'clock side, as the same part turned round.
- **Heights inside the glass:** the dial's face (2.5), the depth of its folds (0.12), the markers' and hands' heights and the
  slopes of their side facets. No picture shows them.
- **The blades' wrist side** and how the arms fold together under them.
- **The movement's hidden levels:** marked [E] in the table below. Positions and outlines were traced. The tooth counts of the
  train, the pallet bridge and whatever the bridges hide are also estimates.

## Known faults

- **The clasp does not open** and the fine adjustment does not slide.
- The movement's screw heads are slightly domed where the real ones are flat; flat ones mirrored the dark side of the page's
  room and went black.
- The rubies are one even purple, without the dark depth of real stones.

## The movement's heights

Rebuilt 2026-12-31 at their real depth. In mm toward the glass, with the bridges' tops at 0.72. [R]: measured on Monochrome's
slanted photograph of a real watch (`press-monochrome-01`), its camera solved from sixteen jewels and screws whose places are
on the plan (1.6 pixels at 32 to the millimetre), good to about 0.15. [K]: as in the Horage K2, which this calibre is built on
and whose own picture was measured the same way (`../horage-supersede/NOTES.md`).

| Part | Height | |
|---|---|---|
| Rotor's face; foot of its weight | 0.74; -1.24 | [R] the face 0.65 to 0.8; [K] 2.0 deep at the rim |
| Rotor's plate, over the toothed wheel | 0.74 to -0.86 | [E] |
| Big screw of the bearing, face | -0.75 | [R] |
| Toothed wheel under the rotor, top | -1.08 | [R] -1.1 to -1.2 |
| Winding wheel, sunk in the floor | -1.46 | [R] -1.57 |
| Floor of the rotor's well | -1.50 | [R] -1.5 to -1.8 |
| Centre wheel; fourth wheel | 0.28; 0.30 | [R] 0.1 to 0.35; 0.2 to 0.35 |
| Balance's rim | 0.04 | [R] 0.04 to 0.3 |
| Barrel, third wheel, escape wheel | -0.18, -0.24, -0.86 | [K], [E] |
| Main plate | -1.90 | [E] |

The same photograph gives the toothed wheel 67 teeth and the winding wheel 41, and shows what is in the bearing: one big
slotted screw in a collar, with an open clip round it. `tools/movement-depth.mjs --check` compares the built shapes with these.
The shade under the rotor, in the well and along the bridges' walls is `site/watch3d/kit/movement-shade.js`, and it follows the
rotor round.

**With the rotor off** its toothed wheel stays, with the two threaded holes the rotor's screws go into, the bearing's screw
and the well's whole floor. No picture of an FX01 without its rotor was found, so the floor's hidden half is plain [E].

The metals were matched to three photographs: the plates are a neutral to cool grey, the rotor is a third brighter.

- In the page's original light the polished bevel of the case's notch at 6 can turn a flat grey from the front: it is a mirror
  that then shows the page's plain background. In the display-case light it reads as polished metal.

## Not done

- No opening clasp, no winding crown, no quick release that works.
- None of the small codes inside the bracelet; no picture shows any.

## Titanium

The kit's satin titanium (`makeTitanium`) is grade 2, tuned for the Tudor Pelagos. The Aria is grade 5, which Formex's pictures
show a shade paler and more neutral, so `finish.js` sets its colour (`#a2a09d`) and a slightly lower roughness (0.42) on this
watch's own copies. Polished parts are a copy of the kit's polished steel, a little darker and warmer (`#bdbab6`).

## Front proportions against the maker's picture

Half widths of the outline in mm at a height above the centre, the mean of both sides, in the maker's square-on picture (as
printed by aBlogtoWatch, 33.75 pixels to the mm) and in ours. The case is within 0.25 mm. Past the lugs our band turns away from
the viewer sooner, so it looks narrower; along the band itself the links' widths are as measured on the photographs.

| Height | Picture | Ours |
|---|---|---|
| 4 | 19.64 | 19.56 |
| 8 | 18.70 | 18.54 |
| 12 | 17.28 | 17.26 |
| 16 | 15.93 | 15.93 |
| 20 | 14.54 | 14.49 |
| 22 | 13.72 | 13.78 |
| 24, first link | 12.90 | 12.70 |
| 26 | 12.20 | 11.78 |
| 28 | 11.60 | 10.96 |
| 30 | 11.10 | 10.19 |

## Measures

18 JavaScript files, 2,222 lines. The page counts 744,443 triangles and 126 draw calls since the movement has its real depth; before it 742,883 triangles, 127 draw calls, 89 geometries and 20 textures (13 in the
original light, 22 by night). The watch shows 2.8 seconds after the page opens.

| Part | Triangles |
|---|---|
| Case and crown | 22,312 |
| Bezel and crystal | 24,720 |
| Dial | 45,222 |
| Hands | 3,376 |
| Back and movement | 79,519 |
| Bracelet, end tabs and pins | 134,948 |
| Clasp and blades | 118,709 |

The page's own count adds the shadow pass, so many parts are in it twice. The clasp is heavy because its letters are cut
into the surface.

## Checks run on the finished watch

Renderer for every picture and page check but the flat dial: the graphics card (ANGLE, NVIDIA GeForce RTX 5090, OpenGL
ES 3.2).

- `checkDims()`: nothing wrong. With the crystal set 0.5 too high the page reported `dims: thickness is 7.40, not 6.9`.
- `node tools/watch3d-loopcheck.mjs . formex-aria`: PASS; seen to fail with `segments=5`.
- `tools/watch3d-shots.sh --scale 2`, strict, in the display-case light, the original light and at night: exit 0 each, no
  console message, no failed request, no warning.
- On the wrist (`&wrist=1`, `&from=above`, `&from=side`, and `&night=1`) at 193 mm: the bracelet follows the arm, no warning.
- The page under a real pointer: dragging, zoom, reset, night and day and the six views all do what they should; reset gives
  the same picture back to within 0.04%. The same script fails when it presses nothing.
- The live clock: all three hands within a second of the computer's time. The same script fails with the clock 40 s late.
- The flat still, baked with the software renderer (SwiftShader) in zone Asia/Tokyo: three hands, each turning at its own
  steady rate. It was baked for this watch alone with `tools/flat-stills.mjs`'s own code, because heat stopped the bake of all
  24. The flat page has a clean console with and without WebGL.
- `node tools/data.mjs --check` and `node tools/embeds.mjs --check`: exit 0.
- The GMT-Master II before and after: 736,705 triangles, 253 draw calls, exit 0.

Close-up cameras (azimuth, elevation, distance, then the point looked at), for the next person to repeat:
`dial=0,0,45,0,0,4` `dial-tip=35,20,45,0,0,4` `dial-left=-40,-15,45,0,0,4` `logo=10,15,30,0,11,2.5`
`subdial=0,0,30,0,-8,2.5` `notch=0,-40,40,0,-24,0` `crown=75,10,40,20,0,1` `end-tab=125,-22,60,2,19,-3`
`movement=140,-8,62,0,0,-1` `movement-low=150,-35,60,0,0,-1` `clasp-text=180,5,32,0,0,-52`.
The stage never lets the camera inside the bracelet, so a close-up of the back from straight behind shows the clasp instead:
look at the movement from the side, or hide the band with `?parts=case-bezel-back`.

## Not checked

- No phone, no touch screen, and no browser but Chromium. The frame rate was not measured.
- The clasp's fine adjustment and the wrist side of its blades: no picture of either was found.
- No real watch was at hand: every shape comes from photographs and Formex's own pictures.
