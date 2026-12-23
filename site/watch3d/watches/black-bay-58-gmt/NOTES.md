# Tudor Black Bay 58 GMT: notes on the 3D model

## Which watch

Tudor Black Bay 58 GMT, reference M7939G1A0NRU-0001: 39 mm steel case, black and burgundy 24-hour bezel, black dial
with cream lettering and gilt markers, calibre MT5450-U, on the three-row steel bracelet with rivets and the "T-fit" clasp.
Sources, picture list and every measured figure: `research/watch3d/black-bay-58-gmt-m7939g1a0nru.md`. The figures come
from the maker's own product page and from its transparent product pictures (59.08 pixels to the millimetre), the side
heights and the link shapes from a side-on press photograph.

The same head is also sold on a black rubber strap (-0002) and on a five-link bracelet (-0003). All three are built and can be
chosen ("Straps", below). The 41 mm Black Bay GMT
(M79830RB, blue and burgundy bezel) is another watch.

## What differs from the task

Nothing in the reference: every detail the task gave was right.

- The two halves of the bracelet are not the same: seven links on the 12 o'clock side, six on the 6 o'clock side,
  counted on a side-on photograph. The clasp therefore sits off-centre, towards 6 o'clock, and level.
- The clasp is 18 mm wide, a little wider than the 16 mm links that run into it.

## How it was built

Lead: Claude Opus 5.6 (research, dimensions, the bracelet's loop, finishes, emblems, assembly, all fixes). Part files:
Claude Opus 5.6 builders, no more than three at a time. Searches and downloads: Claude Haiku runners.
About two hours and a quarter from start to the first submission on 21 December 2026, then one review round. The two other
bands were added on 22 December 2026 by one Claude Opus 5.6 builder in about an hour.

## Straps

The three Tudor sells, one axis in `models.js`; the first is shown until another is chosen. The head is built once, and only the
band and its clasp are changed (`setModel` in `index.js`).

| Reference | Band | Clasp | Tudor's US price, 11 August 2026 |
|---|---|---|---|
| M7939G1A0NRU-0001 | three-link steel bracelet with rivets | T-fit, satin | $5,525 |
| M7939G1A0NRU-0002 | black rubber | T-fit, satin | $5,275 |
| M7939G1A0NRU-0003 | five-link steel, the middle three rows polished | T-fit, middle plate polished | $5,650 |

**Five-link bracelet.** The same construction as the Black Bay Chrono's, so the links come from one file, `families/tudor/five-link.js`:
rows laid like bricks (1, 3 and 5 in step, 2 and 4 half a link off), the three middle rows polished, all of the taper in the
outer two. The figures are its own (`five-band.js`):

| Measure | Here | Chrono | How read |
|---|---|---|---|
| Visible link | 8.05 mm | 5.6 mm | 156 px at 19.44 px/mm on the front picture; 227 px at 28.3 on the flat clasp picture |
| A middle row, share of the width at the lugs | 0.148 | 0.145 | front picture |
| Width at the lugs, at the clasp | 19.85, 17.85 mm | 22, 18 mm | the picture reads 20.3 and 17.7 to 17.9; kept inside the lugs' 20 |
| Clasp, width and length | 19.7, 41.1 mm | - | flat picture |

**Rubber strap.** A raised centre band 8.86 mm wide between two flat wings, each behind a narrow groove. The wings widen from
15.8 mm to 19.7 and end square at the lugs' tips; the band alone runs on between the lugs to just outside the bezel, over a steel
end piece. No stitching and no holes. It closes with the same clasp as the three-link bracelet, with a cover 2 mm longer
(29.8 mm against 27.7, on the flat pictures at 28.7 and 28.3 px/mm).

**Clasp.** One file for the three, `families/tudor/tfit-clasp.js`. The rivet heads and screws are in `families/tudor/heads.js`.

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
  from three-quarters it filled the whole flat flank and burned it white. The display-case light puts its own room in place,
  dark between its lamps; there these sides keep a share of the Tudors' pale walls (`families/tudor/steel.js`), or the lower flank goes black.
- The fine dial lettering is painted paler than the large, and both paler than they look, because a thin stroke loses
  light to the black round it. Each was set by comparing it with the maker's front picture.
- The opening view is this watch's own (13 degrees round, 14 up). The kit's looks through the loop at the wrist side of the
  clasp, which is closed.
- The mirror flank cannot reflect the crown, so a soft shade is painted on the case round it.
- Each link's top is shaped for the two joints it sits between, so that the draped bracelet reads as one band. Real links
  are all alike.
- Dark fillers behind the gaps between links stop daylight from showing through. From the side a steel-grey one shows
  between the rounds of two links, where the real bracelet shows its centre row.
- The rubber gives off a very little light of its own by day. The stage's tone mapping crushes near-black, and Tudor's pictures show
  the band at 27 of 255, not at 0. A fine soft grain keeps it from looking like plastic film.
- The rubber is cut into lengths of 6 mm. The wrist view then adds or takes out whole lengths, as it does with links. No piece may be
  longer than 25 mm: it would take the band for one with a pin buckle and slide one half through the other. Each length is closed at
  its ends and runs 1 mm on inside the next, since on the wrist they are drawn a little apart.
- The polished middle of the five-link's clasp is one broad mirror and went black in the display case. There it wears the case's soft
  room (`sparkle` in `tfit-clasp.js`).
- Where the five-link's end link is cut to the round of the case, its brushing is laid by the true width and its shading is
  levelled; as built, both ran askew and showed rows of small triangles.
- The recess behind the end links' centre row is lined dark, because the lit bezel shone through it from the wrist side.
- The catch's lip and slope carry some painted shading, because the room's reflections cut them into hard bands.
- The crown's teeth are polished softer and lit brighter than the rest of the polished steel.
- The hands' gilt is a little brighter than the markers', so that it stays gold when the watch is tipped. On the real
  watch the thin hands go nearly black at some angles.

## Light

Unchanged for the head and the three-link bracelet: the display-case light (`?display=1`) came to the site after they were tuned.
Only the polished cover of the five-link's clasp is set for it ("Tricks").

## Estimates

No source gives these; they were chosen to look right against the pictures. In the code they carry the mark [E].

- Heights inside the watch: the dial (7.2 above the case's underside line), its dome (0.25), the rehaut's top, the rise
  of the markers (0.36), the depth of the date (0.42), the hands' heights and thickness (0.13), the crystal's thickness.
- The case: the slope of the polished bevel, the thin polished edge under the flank, the round on the crystal's shoulder.
- The bracelet: the angle at which it leaves the case (40 degrees down), the share of the clasp on each side of the
  centre (chosen so the two unequal halves meet level), the gaps between links and rows.
- The five-link bracelet: which links have a screw (four in each half are drawn), the thickness (3.4 mm, from the side views), and
  whether Tudor's flat picture of its clasp is at the same scale across as along: the catch looks 8% wider than the three-link's
  at the same length. It was taken at face value, because a 17.85 mm band needs a wider clasp than 18.1.
- The rubber strap: its thickness (2.7 to 2.8 mm), its length (cut to measure on the real one), how far the wings lie below the band
  (0.32 mm), the depth of the groove, and the steel behind the band's end, of which the pictures show only the edge.
- How each band hangs: the angle at the lugs and where it bends.
- The shapes of the date figures other than 2, 7 and 8, which are the ones the pictures show.

## Known faults

- The inside of the clasp follows a photograph of the rubber-strap version. The steel bracelets' clasps may differ inside.
- On a wrist of 215 mm the rubber's lengths do not follow one curve exactly: from beneath, one stands about 0.4 mm proud of the next at
  the bend, and at 160 mm a faint line crosses the strap near the clasp.
- The five-link's polished links show the room's panels as hard patches from close by.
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
- The share picture still shows the wrist side of the closed clasp beside the case. `tools/watch3d-shots.sh` takes it from one
  camera for every watch (`PREVIEW_CAM`, 28 degrees round), and the clasp is hidden only up to about 13; `about.views` does
  not reach it.

## Not done

- The clasp does not open, and the crown does not pull out or set the hands.

## Measures

Triangles count the shadow pass. 3,144 lines of code in 19 files here, and 1,007 in the four shared ones in `families/tudor/`.

| Version | Triangles | Draw calls | Textures |
|---|---|---|---|
| M7939G1A0NRU-0001, three-link | 627,322 | 155 | 19 |
| M7939G1A0NRU-0002, rubber | 457,958 | 141 | 20 |
| M7939G1A0NRU-0003, five-link | 778,942 | 310 | 19 |

A change of band takes 0.1 to 0.2 s. The first version by part:

| Part | Triangles | Draw calls |
|---|---|---|
| Case, crown, crystal | 145,830 | 27 |
| Bezel | 91,616 | 15 |
| Dial | 56,824 | 8 |
| Hands | 16,924 | 23 |
| Back | 6,336 | 5 |
| Bracelet | 219,540 | 64 |
| Clasp | 90,252 | 13 |

The rows add up to the first version. The page is ready 2.5 to 2.7 s after it is opened (three fresh pages, on a busy machine).

## Checks run on the finished watch

All on one machine: headless Chromium, NVIDIA GeForce RTX 5090 (ANGLE, OpenGL ES 3.2), window 1440 x 900, clock held at
10:08:30 on 26 November 2026, Asia/Tokyo, unless the row says otherwise.

| Check | Result |
|---|---|
| Six views by day, strict | exit 0, no warning, no console message |
| Six views at night, strict | exit 0; only the markers, the hands and the seconds disc glow |
| Dimensions (`checkDims`) | no failure; a crystal set 0.3 too high was reported, then put back |
| Six views in the display case (`display=1`), strict | exit 0; the dial stays readable, and no part of the first version needed a sparkle tag |
| Bracelet loop (`tools/watch3d-loopcheck.mjs`) | pass: 13 links, seam level, largest joint 36.3 degrees; the trials `head12=11` and `head6=20` fail |
| Bezel with real pointer events | one click on from 3 o'clock, one click back from 9, a drag of 45 degrees turns it 45, a drag on the insert turns the whole watch |
| Live clock, no held time | hour, minute and 24-hour hand and the date agree with the machine's clock |
| Flat dial, with and without `gl=0` | clean console, hands at 10:08:30 |
| GMT-Master II | exit 0, 736,705 triangles and 253 draw calls, as before this build |
| `node tools/data.mjs --check`, `node tools/embeds.mjs --check` | exit 0 |

The two bands added on 22 December 2026, through the render queue (NVIDIA GeForce RTX 5090), 1,400 x 1,400 pixels:

| Check | Result |
|---|---|
| The first version, nine pictures against those from before | no pixel differs by more than 1 of 255; three views again after changing to another band and back |
| The Black Bay Chrono, whose links are now shared, nine pictures | the same; its bracelet and clasp shapes are identical number for number |
| Loops | five-link 178.9 mm, largest joint 17.8 degrees; rubber 173.5 mm, 3.9 degrees for each millimetre; the three clasps hang within 0.1 mm of each other; no failure |
| The site's page | each reference opens with its own line and price; the picker changes the band; `?parts=` works; a phone's width |
| Wrists of 160, 193 and 215 mm, each new band | both are lengthened by whole links or lengths; lugs, clasp and undersides looked at |
| Display case, night, light quality | no black steel; nothing on the bands glows; at light quality the back's engraving warns that it is coarse, as it did before |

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
- The inside of the clasps part by part: they were only looked at beside Tudor's picture of the open five-link clasp.
- The bezel with a pointer again since the bands can be changed; its code was not touched.
- The number of bezel clicks and of bezel teeth, against the maker.
