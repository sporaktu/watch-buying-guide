# Tudor Black Bay Pro, opaline dial (black-bay-pro-opaline)

## Which watch

Tudor Black Bay Pro, ref. M79470-0004: opaline dial, yellow 24-hour hand, fixed steel 24-hour bezel, riveted steel bracelet with the
T-fit clasp. 39 mm across, 14.6 thick, 20 between the lugs, calibre MT5652. Sources and measurements: `research/watch3d/black-bay-pro-opaline.md`.
Ruled out: 0001 to 0003 (black dial), 0005 (opaline on fabric), 0006 (opaline on rubber and leather).

## What differs from the task

- The reference, size, fixed bezel and yellow hand in the task line were right.
- The back is solid steel, so there is no display back and no movement to build.
- The straps are separate references (0005, 0006), not options of this one.

## How it was built

The lead (Claude Opus 5.6) measured the pictures and wrote `dims.js`, `band.js`, `finish.js`, `numerals.js`, `bezel.js`, `back.js` and
`index.js`. Three Opus 5.6 builders wrote `case.js`; `bracelet.js` and `clasp.js`; `dial.js` and `hands.js`. A Haiku runner searched.
`emblem.js` (shield and rose) comes from the Black Bay 58 GMT; the method of several parts was learned there, the numbers are this watch's.

## What is modelled

- **Case** (`case.js`): mid-case with four lugs whose ends are cut on a slant, brushed tops with the grain leaning 45 degrees
  off the lug, a polished bevel that is widest at the tips and thins to almost nothing at 3 and 9, and tall polished flanks; a
  screwed-down crown with 24 cut flutes and the Tudor rose in relief.
- **Bezel and crystal** (`bezel.js`): fixed, satin, brushed outwards, with the 24-hour scale really cut into the face and filled black;
  polished outer wall and inner chamfer; a tall domed crystal with a round shoulder, on a polished seat and a dark gasket.
- **Dial** (`dial.js`): domed opaline plate with a fine grain; print drawn stroke by stroke; eleven raised markers of luminous ceramic in
  black surrounds, the triangle at 12, batons at 6 and 9 and dots at the rest; the sloped date window over a white disc; the polished
  rehaut.
- **Hands** (`hands.js`): yellow 24-hour hand with its lozenge, snowflake hour hand, pointed minute hand and seconds hand with a small
  lozenge, finely grained black, each on its own hub in a stepped stack.
- **Back** (`back.js`): solid steel, a ring of 144 teeth, a slope brushed in circles, a flat centre brushed straight, the lettering cut.
- **Bracelet** (`bracelet.js`): two end links and 13 links (7 on the half at 12, 6 at 6), three rows, domed rivets on the first three
  links of each half, slotted screws or pins on the removable ones after them.
- **Clasp** (`clasp.js`): the T-fit clasp closed: cover with two rails and a centre panel, end piece with the shield and its polished lip,
  and inside it the slide with its spring, four sprung pins and four slots, and the two folding blades.

## Wording on the watch

- Dial: shield, TUDOR, GENEVE; 200m:660ft, CHRONOMETER, OFFICIALLY CERTIFIED; SWISS and MADE either side of 6 o'clock.
- Bezel: 24, 2, 4 and so on to 22, a stroke at each odd hour.
- Back, twice round: CALIBRE MANUFACTURE, shield, TUDOR GENEVE, shield.
- Crown: the Tudor rose. Clasp: the shield. Inside the first link at 12: 72540.
- Left off: the serial number under a lug (5K98671 belongs to the one watch photographed) and a second mark inside the first link, read
  only as something like RP11, which looks like a batch code.

## Straps

One, the steel bracelet.

## Behaviour

- Hour, minute and seconds hands show the reader's time; seconds move in 8 steps a second (28,800 an hour).
- The yellow hand goes round once in 24 hours and shows UTC against the bezel, as on the site's other GMT watches.
- The date follows the calendar. The bezel is fixed, so nothing on this watch can be pressed.

## Lume

| Part | Glows |
| --- | --- |
| Triangle, two batons, eight dots | yes |
| Hour, minute and seconds hands | yes, inside their black frames |
| Yellow hand | its lozenge only |
| Dial, bezel numerals, date, yellow paint | no |

All one green, `#3fe585` at strength 0.3 (`GLOW` in `finish.js`). The colour is inferred: the only night picture found is of the black-dial
version, which has the same markers and hands (Gear Patrol, 2022).

## Tricks, stated

- The polished steel mirrors rooms painted for it, and in the display case keeps a dim copy of its room under the lamps (`LitSteel` in
  `finish.js`), so that no polished face goes black.
- The satin steel is the kit's own, with scratches 0.85 as deep and a neutral grey (`satin` in `finish.js`).
- Rivet domes have a room of their own with one soft light, and mirror the display case's blurred lamps: in the links' banded room they
  showed a pinwheel, and in the case's sharp one they glittered.
- The opaline dial and other matt pale parts take the display case's soft room at full strength; at the case's own share they went tan.
- Each link's top is shaped for its own two joints; real links are all alike.
- Nothing in WebGL's one pass mirrors the dial, so the minute marks and SWISS MADE seen in the polished rehaut are painted there, upside
  down and faint.
- The crystal does not bend light. Its thick wall is a painted grey body with the bright and dark lines seen in the maker's low view, and
  it thins out as the eye rises (`bezel.js`).
- The crystal's two shells may add only so much light where they lie flat (`capGlare` in `bezel.js`), or a lamp wipes the pale dial out.
- The links' side faces are flat but shaded as a dome 0.02 high.

## Light

The kit's light is unchanged. The three-quarter view is this watch's own (`about.views`), turned a little so that the head hides the inside
of the clasp.

## Estimates

- **The dial's depth** (`dialZ`) and all heights under the crystal. They cannot be read through the domed glass; they are held between the
  movement's published thickness and the crystal, both checked by `checkDims()`.
- **The case's height curve.** The side photograph was scaled by 47 mm between the flank's tips, but the lugs' ends are slanted and the
  flank itself ends about 45 apart. So the lugs' top line may lie up to 0.3 too far out near the tips, and heights on the flank may be up
  to 3 percent large. The thickness (14.6) and the length over the lugs (47) are published and hold.
- **The crown's 24 flutes**: the maker's close-up alone allows 24 to 26, the front picture alone 23 or 24.
- **The number of teeth on the back, 144.** Counted by phase over the clear three quarters of the ring on one photograph; 142 to 146 fit
  nearly as well.
- **Depths** of the bezel's engraving, the back's teeth and lettering.
- **The clasp's inside**: the T-fit slide, its spring, pins and slots and the edges of the two blades come from press photographs, their
  levels are chosen. No picture of this model shows the wide blade's face, so its fork, its window and their widths are those of the
  Black Bay 58 GMT's T-fit clasp in this repository.
- **The end link's wrist side**: the depth of the bar across the slot and of the steel behind it. The square notch in one block is a shaded
  patch, not a cut.
- **The hubs of the hands**: widths from a photograph, heights chosen so that each hand clears the next by 0.1 or more.
- **Colours** of dial, lume, yellow and black: set so that the rendered pixels come near the maker's front picture and Worn & Wound's close-up.

## Known faults

- The rim round the ends of the links shows several small glints in the display case, where photographs show one long one.
- The clasp is 18.5 wide over its pin ends, 18.3 on the maker's picture: the flanks are a little domed and the pins stand proud.
- From very near (40 mm) in the studio light, the brushed sliver of the case under the bezel beside 3 o'clock shows small light and dark patches.
- Without WebGL (`&gl=0`) the flat dial shows the date baked into the still, 26, not today's.
- The graphics card of the PC this was made on now and then leaves a part out of one frame, on this watch and on others (a check of 80
  frames found it on the Black Bay 58 GMT too). The cause was not found.

## Not done

- The clasp does not open and its adjustment does not slide.
- The crown does not unscrew.

## Measures

- 756,155 triangles, 86 draw calls, 61 geometries, 18 textures (the three-quarter view, shadow pass included). By part: bracelet
  188,724 triangles, clasp 68,386, case and crown 67,860, dial 32,523, hands 10,214; the rest is bezel, crystal and back.
- Ready in 2.7, 2.2 and 2.3 seconds on three fresh pages, and 60 frames a second at 1440 by 900 in the display case.
- Front view against the maker's front picture, both scaled on the minute ring: half width of the case at 12.5, 17, 20 and 22 from the
  middle +0.5, +0.7, +1.2 and +1.0 percent; crown's reach 0.0; edge at 9 o'clock -0.9; round markers' distance +0.3; bezel strokes'
  inner and outer ends +0.1 and -0.2; OFFICIALLY CERTIFIED -1.1; TUDOR -2.7 (most of it the halo of that picture's sharpening).
  The round markers' black ring is 12 percent larger than on that picture on purpose: two photographs give the size used
  (`research/watch3d/black-bay-pro-opaline.md`).
- Bracelet loop: 168.8 round, largest turn of a joint 36.9 degrees, no failure.

## Checks run on the finished watch

On the graphics card (ANGLE, NVIDIA GeForce RTX 5090).

- Strict six views (`tools/watch3d-shots.sh`) in the display case, in the studio light and at night: exit 0, no warning, no console message.
- `checkDims()` empty, and seen to fail on purpose (thickness 14.4: the run stopped with exit 1). `tools/watch3d-loopcheck.mjs` passes, and
  was seen to fail with three segments.
- Polished parts in the display case, all six views, found by an ID picture: no patch under 60 of 255; the darkest 1 percent is 73, in the
  clasp view.
- Hands at set times, dates over midnight and month ends, the 24-hour hand on UTC, 8 steps a second, a press moves nothing: all pass.
- On the wrist (?wrist=1): from the wearer, from above, from the side and at dusk, no warning.
- Flat dial with and without WebGL, and the 3D page: consoles clean. `tools/random-pick-check.mjs` passes.
- GMT-Master II: exit 0, 736,705 triangles and 253 draw calls, the same as before this branch.
- `node tools/data.mjs --check` and `node tools/embeds.mjs --check` pass.

## Not checked

- Firefox, Safari, and a phone.
