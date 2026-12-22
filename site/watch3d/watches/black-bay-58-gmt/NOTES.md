# Tudor Black Bay 58 GMT: notes on the 3D model

## Which watch

Tudor Black Bay 58 GMT, reference M7939G1A0NRU-0001: 39 mm steel case, black and burgundy 24-hour bezel, black dial
with cream lettering and gilt markers, calibre MT5450-U, on the three-row steel bracelet with rivets and the "T-fit" clasp.
Sources, picture list and every measured figure: `research/watch3d/black-bay-58-gmt-m7939g1a0nru.md`. The figures come
from the maker's own product page and from its transparent product pictures (59.08 pixels to the millimetre), the side
heights and the link shapes from a side-on press photograph.

The same head is also sold on a rubber strap (-0002) and on a five-row bracelet (-0003). The 41 mm Black Bay GMT
(M79830RB, blue and burgundy bezel) is another watch.

## What differs from the task

Nothing in the reference: every detail the task gave was right.

- The two halves of the bracelet are not the same: seven links on the 12 o'clock side, six on the 6 o'clock side,
  counted on a side-on photograph. The clasp therefore sits off-centre, towards 6 o'clock, and level.
- The clasp is 18 mm wide, a little wider than the 16 mm links that run into it.

## How it was built

Lead: Claude Opus 5.6 (research, dimensions, the bracelet's loop, finishes, emblems, assembly, all fixes). Part files:
Claude Opus 5.6 builders, no more than three at a time. Searches and downloads: Claude Haiku runners.
About two hours and a quarter from start to the first submission on 21 December 2026, then one review round.

## Straps

One: the riveted steel bracelet it is sold on. The rubber strap and the five-row bracelet are not built.

## Behaviour

- The hands show the reader's own time. The seconds hand steps eight times a second (28,800 beats an hour).
- The 24-hour hand shows Coordinated Universal Time (UTC) against the bezel at rest, so in most time zones it stands
  apart from the hour hand. The real watch shows whichever second zone its owner has set.
- The bezel turns both ways in 48 clicks a turn. Press its toothed edge for one click, or drag the edge round. The
  figure 48 comes from one review; the maker does not state it.
- The date is today's.

## What is modelled

- **Head.** 39 mm case, 47.8 mm from lug to lug and 12.8 mm thick over the crystal: mirror flanks, brushed lug tops
  with a widening polished bevel, screw-down crown with 22 teeth and the rose, box crystal, grey inner ring.
- **Dial.** Domed, black, radially brushed; gilt print (cream lettering, gilt track), raised gilt frames round cream lume,
  sloped date window. All 31 dates are drawn and fit.
- **Hands.** Snowflake hour, minute, 24-hour and seconds hands: gilt frames with bevels and thickness, lume lying below
  the face of the frame, and the hubs stacked on a post.
- **Bezel.** 120 teeth with brushed lands and polished scoops, a polished rim, a matt two-colour insert.
- **Bracelet.** Three rows, thirteen links that step from 19.2 to 16 mm wide, polished sides with rivet heads, flat pin
  ends and slotted screws, and three-row end links between the lugs.
- **Clasp.** Closed and rigid: brushed cover with its grooved centre panel, the safety catch with the shield, polished
  sides, and inside it the wide blade with its arched window, the narrow blade and the "T-fit" block.
- **Back.** Solid, as on the real watch: brushed outer ring, a ring of 144 fine teeth, the engraved ring, a brushed centre.

Proportions checked by laying our front, taken from 300 mm away, over the maker's front picture at the same scale:
bezel, bezel numerals and dots, colour split, hour markers, minute track, all dial print, date window, hands, crown,
lugs and end link. All of them fall on each other, well inside 3%.

## Wording on the watch

Checked letter by letter against the maker's pictures (dial, bezel) and press close-ups (crown, back, clasp, lugs).

| Where | Text or emblem |
|---|---|
| Dial, top | shield, "TUDOR", "GENEVE" |
| Dial, below the hands | "GMT", "MASTER CHRONOMETER" |
| Dial, bottom edge | "SWISS MADE" |
| Bezel | gilt triangle at 24, even numerals 2 to 22, a gilt dot at each odd hour |
| Crown | the TUDOR rose in low relief |
| Case back ring | "CALIBRE MANUFACTURE", shield, "TUDOR GENEVE", shield, all of it twice |
| Under a lug at 12 o'clock | "7939G1A0" |
| Clasp | shield in relief on the safety catch; shield, "TUDOR", "GENEVE" on the inner blade |

Left plain because no picture shows them clearly: the serial number under the other lug at 12 o'clock and the small
stamps inside the clasp.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Hour markers (triangle, dots, batons) | the kit's lume, tagged once in `finish.js` | cream by day (#efedd0), mint green at night (#2be494) | 0.28 | maker's front picture by day; the median of the lit lume in a Fratello photograph in the dark |
| Snowflake hour, minute and 24-hour hands, seconds disc | the same | the same | 0.28 | the same |
| Bezel, dial print, date | print and enamel, no lume | dark at night | none | dark in the same photograph |

At strength 0.9 the green clipped to cyan; 0.28 draws it at the measured colour.

## Tricks, stated

- The inner ring round the dial is a real cone, but the marks it mirrors are painted on it.
- The polished sides (case flanks, link sides, clasp sides) mirror the kit's studio with a round pale card added at each
  side of the watch (`flankRoom` in `finish.js`). The studio's own walls end just below the crown, which left the half of
  the flank towards 6 o'clock black. In that room the studio's strong strip behind the watch is turned down to 14%, because
  from three-quarters it filled the whole flat flank and burned it white. The display-case light puts its own room in place.
- The fine dial lettering is painted paler than the large, and both paler than they look, because a thin stroke loses
  light to the black round it. Each was set by comparing it with the maker's front picture.
- The opening view is this watch's own (13 degrees round, 14 up). The kit's looks through the loop at the wrist side of the
  clasp, which is closed.
- The mirror flank cannot reflect the crown, so a soft shade is painted on the case round it.
- Each link's top is shaped for the two joints it sits between, so that the draped bracelet reads as one band. Real links
  are all alike.
- Dark fillers behind the gaps between links stop daylight from showing through. From the side a steel-grey one shows
  between the rounds of two links, where the real bracelet shows its centre row.
- The recess behind the end links' centre row is lined dark, because the lit bezel shone through it from the wrist side.
- The catch's lip and slope carry some painted shading, because the room's reflections cut them into hard bands.
- The crown's teeth are polished softer and lit brighter than the rest of the polished steel.
- The hands' gilt is a little brighter than the markers', so that it stays gold when the watch is tipped. On the real
  watch the thin hands go nearly black at some angles.

## Light

Unchanged. The display-case light (`?display=1`) came to the site after this watch was tuned; nothing was set for it.

## Estimates

No source gives these; they were chosen to look right against the pictures. In the code they carry the mark [E].

- Heights inside the watch: the dial (7.2 above the case's underside line), its dome (0.25), the rehaut's top, the rise
  of the markers (0.36), the depth of the date (0.42), the hands' heights and thickness (0.13), the crystal's thickness.
- The case: the slope of the polished bevel, the thin polished edge under the flank, the round on the crystal's shoulder.
- The bracelet: the angle at which it leaves the case (40 degrees down), the share of the clasp on each side of the
  centre (chosen so the two unequal halves meet level), the gaps between links and rows.
- The shapes of the date figures other than 2, 7 and 8, which are the ones the pictures show.

## Known faults

- The inside of the clasp follows a photograph of the rubber-strap version, the only clear one found. The steel
  bracelet's clasp may differ inside.
- The folded blades show for about 7 mm past the end of the clasp cover, under the last link.
- Seen straight on, the sunk fields of the shield on the catch look a little lighter than the plate round them; on the
  maker's picture they are darker. A dark strip about 0.6 mm wide beside the catch is left out.
- The engraving on the back and on the inner blade grows faint where a lamp is mirrored in the steel.
- The dial turns slightly blue when tipped, and the inner ring has more contrast than the maker's.
- "7939G1A0" under the lug is in a rounder letter than the real, narrower one.
- The polished flanks and the clasp's blades are a little softer than a true mirror, because a full mirror shows the studio
  picture's own pixels as steps.
- The crown's teeth are greyer from the front than on the maker's studio picture.
- With `gl=0` (no 3D at all) the flat dial always shows the date it was baked with, the 26th.

## Not done

- The clasp does not open, and the crown does not pull out or set the hands.
- The rubber strap and the five-row bracelet.

## Measures

3,271 lines of code in 12 files. 627,322 triangles counting the shadow pass, 155 draw calls, 19 textures.

| Part | Triangles | Draw calls |
|---|---|---|
| Case, crown, crystal | 145,830 | 27 |
| Bezel | 91,616 | 15 |
| Dial | 56,824 | 8 |
| Hands | 16,924 | 23 |
| Back | 6,336 | 5 |
| Bracelet | 219,540 | 64 |
| Clasp | 90,252 | 13 |

The rows add up to the whole. The page is ready 2.5 to 2.7 s after it is opened (three fresh pages, on a busy machine).

## Checks run on the finished watch

All on one machine: headless Chromium, NVIDIA GeForce RTX 5090 (ANGLE, OpenGL ES 3.2), window 1440 x 900, clock held at
10:08:30 on 26 November 2026, Asia/Tokyo, unless the row says otherwise.

| Check | Result |
|---|---|
| Six views by day, strict | exit 0, no warning, no console message |
| Six views at night, strict | exit 0; only the markers, the hands and the seconds disc glow |
| Dimensions (`checkDims`) | no failure; a crystal set 0.3 too high was reported, then put back |
| Six views in the display case (`display=1`), strict | exit 0; the dial stays readable, and no part needed a sparkle tag |
| Bracelet loop (`tools/watch3d-loopcheck.mjs`) | pass: 13 links, seam level, largest joint 36.3 degrees; the trials `head12=11` and `head6=20` fail |
| Bezel with real pointer events | one click on from 3 o'clock, one click back from 9, a drag of 45 degrees turns it 45, a drag on the insert turns the whole watch |
| Live clock, no held time | hour, minute and 24-hour hand and the date agree with the machine's clock |
| Flat dial, with and without `gl=0` | clean console, hands at 10:08:30 |
| GMT-Master II | exit 0, 736,705 triangles and 253 draw calls, as before this build |
| `node tools/data.mjs --check`, `node tools/embeds.mjs --check` | exit 0 |

Close-up cameras besides the page's six views, as azimuth, elevation, distance, then the point looked at (x, y, z):
dial 0,0,40,0,0,7 · print 0,0,30,0,5.4,7.4 · date 0,0,30,10,0,7.4 · hand stack 40,62,30,0,0,8 · numerals
0,0,30,13,11,8.7 · bezel edge 60,18,30,14,-12,8 · crystal 90,6,42,0,0,9 · crown 90,10,30,20,0,3.5 · lug 28,38,34,9,19,4 ·
flank 90,0,62,0,0,2 · end link 0,48,34,0,24,2 · links 90,0,58,0,30,-16 · clasp from outside 200,-12,70,0,-8,-48 · clasp
from the side 90,0,58,0,-8,-46 · back engraving 180,0,34,0,10,-2 (back and case only) · underside 0,-88,140,0,0,-20 ·
three-quarter -35,42,75,0,0,4. The page does not let the camera nearer than 30 mm.

The print's colours were measured in a head-on picture (camera 0,0,150) against the same strokes in the maker's front
picture: the shield and every line of lettering are within about 0.04 of the maker's green-to-red and blue-to-red
ratios, and 5 to 16 levels (of 255) darker in red.

## Not checked

- Firefox, Safari, a phone, and the frame rate.
- The inside of the steel bracelet's clasp, against a picture of that clasp.
- The number of bezel clicks and of bezel teeth, against the maker.

## Review round 1, paused

Rendering was stopped at 22:58 on 21 December 2026 because the PC was too hot. All four points are built. One small change came
after the last pictures: `flankRoom` in `finish.js` keeps the flank below the crown grey from three-quarters (commit
ac5fb69c). Still to do once rendering is allowed: look at that change (camera 40,18,150,0,0,-4), the six views by day and at
night once more, and the share picture (`node tools/embeds.mjs --watches black-bay-58-gmt`). Everything else in the table
above was run on the round's code and passed.
