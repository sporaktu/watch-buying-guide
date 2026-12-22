# Jaeger-LeCoultre Master Control Chronograph Calendar, Q4138130: how this model was made

## Which watch

Steel, 40 mm, silver sunray dial, on the steel bracelet: **Q4138130** on the maker's own product page. Facts, sources, scales and
samples are in `research/watch3d/jlc-master-control-chronograph-calendar.md`. Almost everything was measured on the maker's straight-on front,
back and side pictures (8000 px square) and its angled picture of calibre 759; the clasp on aBlogtoWatch's and Monochrome's
photographs. Not to be had: a picture of the lume glowing, the bracelet's inside at the clasp straight on.

## What differs from the task

- **The reference is Q4138130, not Q413812J.** The old address leads to the collection page now. The press used Q413812J for the first
  steel-bracelet version (2022, 2023), which looks the same in its pictures. Ruled out: Q4138431 (steel on calfskin, no bracelet), the 2020
  watch on leather (4138420), the pink gold one.
- Right as given: 40 mm by 12.05 mm, silver sunburst dial, polished H-links with brushed centres, open back.
- The chronograph track runs at quarter seconds; the scale on the flange is a pulsometer for 30 beats, not a tachymeter.
- The strap it also comes with (calfskin, in the box) is not built.

## How it was built

Claude Opus 5.6 led and built the foundation, the hands, the markers, the case back, the bracelet and the clasp. Three Opus 5.6
builders made the case and bezel, the dial, and the movement. Haiku runners fetched pages and pictures. 22 December 2026, from 10:49.

## What is modelled

- **Case** (`case.js`): the satin flank with a hairline chamfer above and a polished one below; four lugs with polished tops, a polished bevel
  and a cut corner, each face its own grid between two shared edges; the fluted crown (22 teeth) with JL cut in its cap; two rectangular
  pushers that really move 0.7 mm; four dimpled correctors.
- **Bezel** (`bezel.js`): an upright polished wall and one straight slope, the plain satin wall inside, the domed sapphire.
- **Dial** (`dial.js`): sunray field, two sunk sub-dials with circular grooves 0.1 mm apart, the date ring round the moon phase, the
  pulsometer flange, all print on one 4096 canvas (122 px a mm), the frame with the day and month windows, the moon disc with its stars.
- **Markers, hands** (`markers.js`, `hands.js`, `facets.js`): flat facets with a hair of bow in their normals, so each one goes light or dark as
  a whole. The hour and minute hands have one brushed and one polished half, as the real ones, and a narrow lume strip beside the ridge.
- **Back** (`back.js`): the polished ring with its cone, two grained panels with raised lettering, four slotted screws, sapphire.
- **Movement** (`movement.js`): calibre 759 as real parts: striped bridge with its gilt lettering, grained deck, column wheel and levers, jewels,
  blued screws, a beating balance, and the openworked pink gold rotor. Places are read off the maker's straight-on back picture.
- **Bracelet** (`band.js`, `solids.js`, `links.js`, `bracelet.js`): six H-links a half and the half link under the clasp. The kit's bracelet bends once a link;
  this one bends at two pins (4.15 apart in a link, 3.0 across a joint), so `band.js` has its own solver and its own checks: seam closed,
  clasp level, gaps, steps between neighbours, width, wrist size.
- **End links** (`endlink.js`) with their slotted quick-release knobs; **clasp** (`clasp.js`): two brushed plates, the polished JL tile across
  the seam, two push-buttons and a screw in each flank, the folded blades inside.

## Wording on the watch

The marks (`JAEGER-LECOULTRE`, JL) are outlines traced from the maker's front picture (`logo.js`), never set in a font. The serif lettering is
Liberation Serif (SIL Open Font License) as outlines in `serif.js`, so it looks the same on every computer.
Every line is listed in the research file. The number on the back, `1234567`, is the one on the maker's own picture. Nothing is
written inside the clasp or on the bracelet: no picture shows any there.

## Straps

None. It is sold on the bracelet; the strap in the box is not built.

## Behaviour

- Hour, minute and running seconds follow the reader's clock (28,800 beats an hour, eight steps a second); so do the day, the month, the date
  hand and the moon, whose place is worked out from the date.
- Upper pusher starts and stops the chronograph, lower one resets it, only when stopped: no picture or text says it has a fly-back.
- A press on the back swings the rotor. With the clock pinned nothing moves.
- The four correctors in the flank do nothing.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Dots at 12, 3, 6, 9 | `F.lume` | `#7fe3a1` (day `#f0f1ee`) | 1 | where: Monochrome, Fratello; colour is an estimate, no picture shows it glowing |
| Strips on the hour and minute hands | `F.lumeStrip` | `#7fe3a1` | 0.7 | the same |

Nothing else glows. Neither the chronograph hands nor the small hands carry lume in any picture.

## Tricks, stated

- **The dial's tone is worked out, not reflected.** Mirrored from the studio or the display case a pale brushed dial went white or tan. The
  shader works out what each point should show, as sampled on the maker's picture, and multiplies it by the light that falls there. Hands
  still cast shadows on it and it goes dark at night.
- **Two rooms of its own to reflect** (`room.js`). In the kit's studio the broad flat mirrors of this watch went black. The pale room is white
  crossed by eight unequal dark cards, never darker than 0.18; the other is for brushed steel. They follow the page's light.
  The bracelet's flat brushed centres mirror the cards too and are bowed 3.5 degrees in their normals: in the white room each was a
  single tone and looked matt.
- **Broad flat faces are bowed in their normals** by up to 2.4 degrees, so a reflection slides over them instead of switching.
- **In the display case every polished part keeps a floor of light** (`finish.js`, `onBeforeRender`), so none goes black: broad mirrors keep
  0.6 of the pale room and never less than 0.32, round and sloping polish (bezel, crown, lug bevels) 0.4 and 0.27. `F.bright`, `F.polished`,
  `F.polishedAO` and `F.rhodium` must not be cloned: the clone loses it.
- **On the wrist the steel is kept neutral.** It mirrored the wooden table and came out brown. `WRIST` in `finish.js` takes 72% of the room's
  colour out of what the steel reflects by day and lifts it by 1.22; at dusk it warms with the room. The dial has its own tone there, set by eye.
- The crystals reflect far less than real sapphire, so the dial and the movement stay readable.
- The movement's flat metals carry an even fill light, for the same reason.
- The clasp's blades are folded for good; they do not open. The movement behind the dial is not there: the two are never seen together.

## Light

`about.light` is not set: the stage's lights are unchanged. Only the reflections above are this watch's own.

## Estimates

- All depths inside: the dial's level, how far the sub-dials are sunk (0.10 to 0.13), the hands' stack, crystal thickness 1.3, every height in
  the movement, what the rotor hides (good to about 0.3 mm in plan).
- The thickness of each layer comes from the maker's side picture, taken from about 280 mm away: near parts read up to 7.7% larger. The
  total is the maker's 12.05. The flank may be about 0.3 mm too thick and the back about 0.4 mm too shallow.
- Lume colour at night, the balance's swing, how far the pushers travel, how hard the polished edges are.
- The bracelet's hang on a 160 mm wrist, and the clasp's inside where no picture is straight on.

## Known faults

- The brushing lines are fainter than on the maker's picture (1 against 12 levels of 255 on the end link, at the same scale). That is
  the kit's finer brushing, the owner's choice for every watch: an even satin from afar, the lines only close up.
- The date ring measures 0.1 mm lower on the picture than it is built.
- Press photographs show the date figures very dark blue; the maker's picture shows black, and black is built.
- The maker's lower lugs end in a black reflection in its front picture; here they stay grey.
- Very close, the corners of the pushers show small broken reflections. The refracted dashes at the crystal's foot are not built.
- The movement's deck is a little more even in tone than on the maker's picture.
- At night everything but the lume is almost black, the movement too.

## Not done

- The calfskin strap from the box. The serial number under the balance (the maker's picture shows one; it differs on every watch).
- Setting: the crown does not pull out, and the correctors do nothing.

## Measures

551,571 triangles, 217 draw calls, 128 geometries, 29 textures, no warnings (NVIDIA RTX 5090 through ANGLE, window 1440 x 900 at 2 device
pixels). On screen 1.6 s after opening. Bracelet: 12 full links and the two half links under the clasp, 160 mm round the wrist, 20.0 mm
wide at the case and 17.7 at the clasp.

Outline widths on our front view and on the maker's front picture, both in mm at the height of the crown's axis. The maker's lower
half stands nearer its camera than the upper, so the two halves are averaged:

| Measured | Ours, mm | Maker, mm | Difference |
|---|---|---|---|
| Outline 19 mm from the middle | 26.13 | 26.01 (25.63 above, 26.39 below) | +0.5% |
| Outline 21 mm from the middle | 25.09 | 25.07 (24.56 above, 25.58 below) | +0.1% |
| Outline 25 mm from the middle | 19.54 | 19.89 (19.52 above, 20.27 below) | -1.8% |
| Outline 26.5 mm from the middle | 19.26 | 19.66 (19.16 above, 20.17 below) | -2.0% |
| Middle to the crown's end | 22.73 | 22.89 | -0.7% |

## Checks run on the finished watch

On 2026-12-22, headless Chromium, clock 10:08:30 on 26 November 2026:

- Strict six views in the classic light, in the display case and at night: exit 0, no warnings. 34 close-ups in both lights.
- No polished part goes black in the six views in the display case (each part found by its own colour, blocks of 10 pixels).
- Live clock, 10 checks with real pointer presses: the stopwatch starts, stops and resets, the reset does nothing while it runs, the
  minute hand counts, day, month and date over year's end and a leap day, the rotor swings, and a pinned clock stands still.
- On the wrist: all four camera stops and dusk, no warnings. Flat dial with and without WebGL: clean console.
- `checkDims()` and the loop check pass; both were seen to fail on wrong numbers. Hands, dial, markers and crystal clear each other by
  0.14 mm or more.
- The GMT-Master II still draws 736,705 triangles in 253 calls; before main's new brushed steel came in, its six views were the same pixel for
  pixel (within 1 of 255) as before this watch was added.
- `tools/data.mjs --check` and `tools/embeds.mjs --check` pass.

## Not checked

Frame rate, Firefox, Safari, a phone. The date changing at midnight while the page is open.
