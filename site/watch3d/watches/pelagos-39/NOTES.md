# Tudor Pelagos 39, ref. 25407N: notes on the 3D model

A Claude Opus 5.6 build on branch `sporaktu/pelagos-39`, started 2026-12-21 18:24 EST. Research and every source:
`research/watch3d/pelagos-39.md`. The dial it belongs to is "Titanium snowflake diver"
(`?dial=titanium-snowflake-diver&full=1`).

## Which watch

- The **Pelagos 39, 25407N** (dealers write M25407N-0001), the only Pelagos 39 on sale. Ruled out, because each is
  another size or another watch: the 42 mm M25600TN and M25600TB, the left-hand M25610TNL, the FXD M25707B and
  M25717N, the FXD GMT M2542G, the FXD Chrono M25827KN and the 43 mm Ultra M2543C1A7NU.
- The maker's words come from Tudor's own press brochure. **tudorwatch.com answered 403** and was not worked around, so
  its product page was not read. Thickness, lug to lug and lug width are the watch press's figures.

## What differs from the task

- Nothing in the task was wrong. Three things in it are now exact: the dial's finish is Tudor's "black sunray satin
  finish"; the only red on the watch is the word PELAGOS; and the rubber strap has titanium end pieces and a pin buckle.
- One reviewer describes polished bevels on the lugs. Tudor's brochure says "entirely satin-brushed case", and that is
  what is built.

## How it was built

- The lead (Claude Opus 5.6) wrote the research file, `dims.js` (every shared size), `band.js` (the bracelet as numbers),
  `finish.js` (this watch's materials) and `index.js` first, with placeholder parts, so the checks passed and could be
  seen to fail from the first commit.
- The lead also made `hands.js` and `back.js`. Four agents on the same model built the rest, at most three at once:
  `case.js`; `dial.js` with `bezel.js`; `bracelet.js` with `clasp.js`; `strap.js` with `buckle.js`. Three Claude Haiku
  agents and one Claude Sonnet agent did the searches, photographs and screenshots. The lead set each part beside
  photographs and changed the links' rounding, the bezel's teeth and the crown's finish.
- The computer restarted at 19:23 EST during the work. Nothing committed was lost.
- Nothing in `site/watch3d/kit/` or `tools/` was changed.

## What is modelled

- **Case:** satin titanium, 39 across the middle, 47 from lug to lug. Tall flat flanks with a narrow bevel along the top
  edge, a scoop either side of the crown, and `25407` engraved under the lug at 12.
- **Crown:** 24 pointed flutes, bead-blasted, the Tudor shield in relief on its end.
- **Bezel:** a titanium ring with 128 teeth that overhangs the case; a satin ceramic insert, brushed outwards from the
  centre, with its whole scale in lume: the triangle with its ring, bars every 5 minutes, single minutes to 15, and 20
  30 40 50.
- **Dial:** a flat black disc with a satin sunray and a matt 45 degree flange carrying the minute track. The markers are
  solid blocks. PELAGOS is raised, glossy and red; the rest of the print is white.
- **Hands:** snowflake hour hand, sword minute hand and a seconds hand with a small diamond, each an off-white frame round
  a sunken bed of lume. The hubs, the bases of the hands and the seconds counterweight are black, as on the real watch.
- **Case back:** solid, with its engraved ring, a coin edge of fine teeth and a plain satin centre. The movement cannot be
  seen, so none is built.
- **Bracelet:** three rows of slim links with round ends, six a side, narrowing from 20.6 to 15.9. Slotted screws only in
  the links nearest the clasp. The end links carry the quick-release levers in their slots.
- **Clasp:** a curved cover with a raised centre band, the lift bar, the catch plate with the engraved shield, the T-fit
  link with PUSH (hidden under the cover at this setting, as on the real watch), two folding blades and the pressed slots.

## Wording on the watch

- Dial: shield, TUDOR, GENEVE (no accent in any photograph); PELAGOS; 200m-660ft with the m and ft in italics;
  CHRONOMETER; OFFICIALLY CERTIFIED; SWISS and MADE either side of the bar at 6.
- Case back: TUDOR GENEVE, shield, CALIBRE MANUFACTURE, shield, and the same again.
- Crown and clasp catch: the shield. T-fit tab: PUSH. Under the lug at 12: 25407.
- **Left plain:** the serial number, which the real watch carries under another lug. It belongs to one owner's watch, so
  none is invented. Also the small codes on the wrist side of the first outer links, which no photograph shows clearly.

## Straps

Two, chosen from the strap list under the dial or with `&strap=rubber`:

- **`bracelet`**, the titanium bracelet, and the default: it is what the watch comes on.
- **`rubber`**, the black rubber strap Tudor puts in the box: titanium end pieces either side of a rubber centre, a raised
  centre band, ribs shaped like the snowflake hand underneath, a keeper, and a titanium pin buckle engraved with the shield.
  Tudor also supplies a piece that lengthens it to 110 mm; that is not modelled.

The change frees the old strap's shapes and pictures each time.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| The 12 dial markers | `F.lume` | `#6fe9f0` | 1 | Tudor's brochure; night photographs |
| Hour hand, minute hand, the diamond of the seconds hand | `F.lume` | `#6fe9f0` | 1 | the same |
| Bezel triangle, bars and minute marks | `F.lume` | `#6fe9f0` | 1 | the same |
| Bezel numerals 20 30 40 50 | `F.lumeDim` | `#6fe9f0` | 0.75 | a little weaker in the photographs |

Nothing else glows: not the ring in the bezel's triangle, the minute track, the print, the hubs or the rest of the
seconds hand.

## Titanium

The metal is `makeTitanium(M)` from `kit/materials.js`: darker, warmer and matter than the kit's steel, with a fine short
grain. `satin` is on the links, end links, clasp, buckle, case, bezel ring and case back; `blasted` on the crown (a shade
paler, with a faint tooth) and the grounds of the engravings. Measured on the picture, as sRGB, against the photographs:

| Where | Tudor's front pictures | Titanium | The first build | The site's steel Explorer |
|---|---|---|---|---|
| Links at 12, from the front, middle tone | (167,164,159), (168,165,160) | (170,164,156) | (195,190,183) | (241,242,246) |
| The same, brightest half per cent | 209, 210 | 192 | 238 | 247 |
| Three links close up, brightest half per cent | - | 203 | 241 | 247 |

The studio lights a watch from above, so from the front the links at 6 are much darker (77,76,75) than those at 12. The
steel watches do the same. Tudor's picture is lit evenly at both ends.

In the display-case light the links at 12 are (115,109,100), against (131,130,129) on the steel Explorer: as dark as in
the darker photographs, but browner (red to blue 1.35, against 1.12), mostly because its lamps are warm. A more neutral
base colour (`0x928f8a`) was tried: the clasp then turned plain grey in the studio light.

A thin edge seen almost along its surface can still turn pale, as any metal does. The bezel ring's lower chamfer, 0.1
high, did so in a hard white line; it is lit as part of the wall above it (`bezel.js`, `plain`).

## Light

`about.light` is unchanged. In the display-case light the dial stays readable and no material needs a
`sparkle` tag: everything on this watch is satin, blasted or matt, so little of it flashes, as on the real one.

## Behaviour

- Hour and minute hands show the reader's time and move smoothly. The seconds hand moves in 8 steps a second (28,800 an
  hour, calibre MT5400).
- There is no date. The crown is screwed down. The bezel does not turn on the model.
- At the frozen time used for pictures (10:08:30) the hands stand at 304.25, 51 and 180 degrees.
- The strap list swaps the titanium bracelet (as the watch comes) for the black rubber strap (`&strap=rubber`).
- `?parts=case,back` builds only the parts named. It is for looking at one part, and is read from the address the page
  was opened with, because the page tidies unknown settings out of the live address.

## Tricks, stated

- **The dial is raised about 0.5 mm** (6.6 above the case's underside, not 6.1). A real crystal bends light, so a dial
  looks nearer than it is; this crystal does not bend light, so the dial is moved instead.
- **The crystal's flat faces are thin additive shells,** not a glass body: they add reflections and never tint the dial. Its
  upright edge and bevel have a dark see-through body that comes in only as the watch turns side on, and a thin pale line
  at the corner. Without it the edge added its reflections to the pale page and turned white. The line goes out at night.
- **The dial and the black hubs reflect less than real lacquer and black metal would.** At full strength both turned
  light grey when the watch was tipped, where the photographs stay near black.
- **Each bracelet link's arch is bent part of the way to suit its own two joints** (`FOLLOW = 0.62` in `bracelet.js`), so
  the draped band reads as one smooth curve. Real links are all alike; with none of this the seams step more than the
  kit's smoothness check allows. The arch the links start from is the photographed one.
- **The rubber gives off a trace of its own light** (0.024). Without it the page's lighting turned the lower half blue-black.
  It goes out at night. The rolled end of its centre band is painted a little lighter, and the end pieces' faces towards
  the rubber are matt black, because as metal they caught a white glint.
- **Dark fillers stand behind the bracelet's gaps,** and between the last links and the clasp, so the page does not show
  through. They are flat black, not depth.

## Estimates

- **The links' side shape** is traced, not guessed: four links in two side photographs, levelled and laid over the model,
  agree with it to about 0.03 mm (3.26 thick, 0.37 of a link's length; both ends equally round; the outer face arched
  to a radius of 16 to 20). `reach` in `band.js` sets the rows half a link apart, as on Tudor's flat picture.
- **How the bracelet hangs.** Pitch, link length, widths and the count come from Tudor's full-length picture (27.9
  pixels a millimetre). The shape of the closed loop is chosen: its joints turn 9, 14, 20, 21, 21 and 40 degrees from lug
  to clasp. The last is over the kit's usual limit of 24; the real clasp is curved and its ends point 21 degrees off the
  line between its pins, so the eye sees about 19. `band.js` sets the limit to 43 for this bracelet.
- **The clasp is at its shortest T-fit position,** 44.8 from pin to pin, set so the cover meets a full centre link as in a
  photograph of it closed. Tudor's flat picture shows it drawn out, 49.6. The cover is 35.6 along its curve; if that
  figure was really a straight measure, the cover is about 1 mm too long.
- **Six links a side,** as in Tudor's full-length picture. One owner's watch, sized to fit, has 6 above and 4 below. The
  kit's loop solver makes both halves alike, which also keeps the clasp level and centred.
- **Every height but the total.** Thickness is published (11.8). The split between case (6.1), bezel (2.7), crystal and
  back (1.7) was read off photographs taken at a slant, so each could be 0.2 mm out.
- **Every height inside the crystal.** Hands and markers are stacked with 0.1 mm or more of air between them.
- **The rubber strap's thickness** (3.8 at the lugs, 2.75 further on), the depth of its grooves, and how it bends round the
  wrist. Its widths, holes and end pieces were read off photographs. It is buckled in the eighth of its 11 holes, because that
  gives a loop close to the bracelet's. The loose keeper sits slightly askew, as in one photograph.
- **Colours** were sampled off Tudor's square-on press picture and then judged by eye against photographs.

## Known faults

- **The clasp does not open.** No photograph shows how its catch pivots. The spring and its carriage inside are left out.
- **The plain drawing behind the flat dial prints 10 on its bezel,** where the real watch has a bar. The page shows this
  watch's own baked still instead, which is right, with or without WebGL; the drawing appears only if the still does not
  load. All dive bezels in `site/dials.js` share that drawing, and changing it would touch other watches.
- The rubber strap's lower half is darker than in Tudor's picture, about `#17181a` against `#262626`.
- The third raised shape on each wrist side of the rubber is a guess: the pictures show only where it starts. The spring
  bars in its end pieces are plain turned pins.
- The slanted joint between the two keepers is fainter than in the photograph.

## Not done

- No opening clasp, no turning bezel, no unscrewing crown.
- No movement: the case back is solid.
- No serial number, and none of the small codes inside the bracelet.

## Front proportions against Tudor's picture

Widths of the outline in units of the bezel's width, the mean of the upper and lower halves, measured with a circle fitted
to the bezel's edge. Tudor's front picture (2000 pixels, bezel 983 across) against ours from 300 mm (bezel 473 across).
Seven of the eight are within 3%. The last is lower on the bracelet, where ours bends away sooner than Tudor's.

| Checked | Tudor | Ours | Difference |
|---|---|---|---|
| Axis to the crown's tip | 0.579 | 0.574 | -0.9% |
| Case and lugs, 0.40 of a bezel width from the centre | 0.747 | 0.736 | -1.5% |
| 0.44 | 0.719 | 0.716 | -0.4% |
| 0.47 | 0.697 | 0.695 | -0.3% |
| 0.50 | 0.674 | 0.663 | -1.7% |
| 0.52, near the lug tips | 0.658 | 0.643 | -2.3% |
| Bracelet at 0.60 | 0.517 | 0.512 | -1.1% |
| Bracelet at 0.64 | 0.512 | 0.495 | -3.4% |

Along the band itself, link by link against Tudor's flat picture, the six links' widths are within 1.4%.

## Measures

13 files, 4,289 lines. On the bracelet 456,871 triangles, 129 draw calls, 60 geometries and 17 textures; on
the rubber strap 234,517, 78, 47 and 16. By night on the bracelet 456,871, 129, 61 and 26.
The dial's picture paints in 81 ms and the watch shows within about two seconds of opening the page.

| Part | Triangles | Allowed |
|---|---|---|
| Case and crown | 29,997 | 50,000 |
| Bezel and crystal | 50,876 | 75,000 |
| Dial | 5,626 | 35,000 |
| Bracelet and end links | 99,396 | 110,000 |
| Clasp | 41,717 | 50,000 |
| Rubber strap | 25,984 | 45,000 |
| Pin buckle | 4,068 | 20,000 |
| Hands, with their shadows | 8,607 | 15,000 |
| Case back, with its shadows | 12,464 | 30,000 |

The totals above are the page's own count, which adds the shadow pass, so most parts are in them twice. The table counts
each part once, except where it says otherwise.

## Checks run on the finished watch

Renderer for every picture and page check but the flat dial: the graphics card (ANGLE, NVIDIA GeForce RTX 5090, OpenGL
ES 3.2).

- `checkDims()`: nothing wrong; seen to fail with one size changed.
- `node tools/watch3d-loopcheck.mjs . pelagos-39`: PASS; seen to fail with `segments=3`.
- `tools/watch3d-shots.sh --scale 2`, strict: exit 0 on the bracelet and on the rubber strap, by day and by night,
  and on both in the display-case light. No console message, no failed request, no warning.
- The page under a real pointer: dragging, both zoom buttons, reset, night and day, and the six views all do what they
  should, and the watch returns to the same picture. The same script fails when it presses beside the buttons.
- The live clock: hands within a second of the computer's time. Bracelet and rubber strap swapped six times, with no growth
  in what the graphics card holds.
- The flat dial, with the software renderer (SwiftShader): clean console with and without WebGL.
- `node tools/data.mjs --check` and `node tools/embeds.mjs --check`: exit 0.
- The kit's own finishes against main's: all 18 entries of `makeMaterials` identical, textures byte for byte; the same
  comparison fails when one seed is changed. The GMT-Master II before and after: 736,705 triangles, 253 draw calls.

Close-up cameras (azimuth, elevation, distance, then the point looked at), for the next person to repeat:
`links=0,35,70,0,27,-4` `lug=40,35,55,14,-18,3` `crown=75,25,45,20,0,3` `caseback=150,20,75,0,0,0`
`catch=165,-25,60,0,-14,-46` `tfit=165,30,60,0,20,-44` `band=90,0,70,0,36,-20` `edge=90,0,40,8,0,8` `edgeb=75,25,40,8,-8,8` `dial=0,0,95,0,0,8` `text=0,-20,34,0,-6,6` `logo=0,20,34,0,6,6`
`teeth=62,28,40,17,-6,5` `crownend=90,0,32,22,0,2.5` `flank=-90,0,32,-19,0,4`; by night `nightdial=0,0,95,0,0,8`
`nighttilt=35,25,80,0,0,6`.

## Not checked

- No phone, no touch screen, and no browser but Chromium.
- Tudor's own product page, which answered 403.
- No real watch was at hand: every shape comes from photographs and Tudor's press pictures.
