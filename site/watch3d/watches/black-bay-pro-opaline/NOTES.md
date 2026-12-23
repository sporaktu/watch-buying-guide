# Tudor Black Bay Pro (black-bay-pro-opaline)

## Which watch

Tudor Black Bay Pro, ref. M79470-0004: opaline dial, yellow 24-hour hand, fixed steel 24-hour bezel, riveted steel bracelet with the
T-fit clasp. 39 mm across, 14.6 thick, 20 between the lugs, calibre MT5652. Sources and measurements: `research/watch3d/black-bay-pro-opaline.md`.
That is the version it opens with. `models.js` lists what can be chosen; Tudor sells six (two dials on three bands):

| Reference | Dial | Band | Built |
| --- | --- | --- | --- |
| M79470-0004 | opaline | riveted steel bracelet | yes, the first |
| M79470-0001 | black | riveted steel bracelet | yes |
| M79470-0002, -0005 | black, opaline | black fabric strap | yes |
| M79470-0003, -0006 | black, opaline | hybrid leather and rubber strap | yes |

Case, bezel and back are built once. The face (dial, hands) and the band are units of their own, built again only when a version needs
another (`index.js`). What the dials differ in is a row each in `FACES` (`finish.js`: paints, materials, rehaut) and `MARKS` (`dial.js`: sizes).

## What differs from the task

- The reference, size, fixed bezel and yellow hand in the task line were right.
- The back is solid steel, so there is no display back and no movement to build.
- The straps are separate references, so they are versions of the watch, not straps to swap.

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

## The black dial

Measured the same way on Tudor's two upright fronts (0001 and 0004, both at the scale of the minute ring), then on the press photographs of
the black one; Beyond the Dial's picture 11 was laid flat on its eight round markers.

- **The same on both, so one drawing:** every line of print (0.02 or less), the minute ring, minute marks and hour blocks (0.01), the date
  window, the hands' outlines (0.05), the yellow, the hubs. Only the paints differ: cream print, and the depth line in yellow.
- **The markers are raised blocks of the same luminous ceramic, not print**, with nothing round them. The round ones are as big as the
  opaline's ceramic without its black ring (radius 1.01). The long ones have ends of their own: 9.49 to 13.17 from the middle.
- **The hands' frames are cream paint, grainy like the black, not bright steel.** On Tudor's front the frame is 248 247 210, the lume's own
  hue, and in the press macros it is warm and matt beside the grey steel of the bezel. The roots are black out to 1.7 from the middle, and
  so are the cap and the seconds hand's tail. A darker line on the lume along the frame is the frame's shadow, painted.
- **The date disc is cream** (243 242 212 on Tudor's front, 230 231 230 with the opaline dial), the window's slopes are the dial's black.
- **The rehaut is darker** and mirrors the cream marks: 121 on Tudor's front where the opaline's is 147. Estimate: its painted tones.
- **The lettering is taken in by 0.015** all round (`thin`): pale ink on black spreads when the texture is blended. The share of ink in the
  lines of print is 0.36 to 0.43 so, against 0.37 to 0.42 on the photograph; the shield is thinner, 0.30 against 0.37.
- **The crystal's reflection is screened over this dial, not added** (`glass` in `FACES`, `wear` in `bezel.js`). Added, a cream hand under a
  lamp's reflection went past white and the display case drew a flare on it.
- **Measured on the render**, front view, against Tudor's front: plate 26 30 34 (33 35 38; the photographs are darker, 16 15 18), markers
  238 233 203 (239 238 209), hour blocks 235 231 200 (230 229 202), yellow hand 224 182 22 (220 179 33).
- **Still different**: the date window's lower slope is 47 where Tudor's front has 89, and the rehaut is 90 to 115 at four places
  where Tudor's has 150 to 168 (its median round the ring is 121).
- **The glow** is seen on Tudor's own night close-up of 0001 and on Beyond the Dial's: the eleven markers and the lume in all four hands. The
  hour blocks, the print, the date and the hands' frames stay dark there, although they are the same cream by day.

## Wording on the watch

- Dial: shield, TUDOR, GENEVE; 200m:660ft, CHRONOMETER, OFFICIALLY CERTIFIED; SWISS and MADE either side of 6 o'clock.
- Bezel: 24, 2, 4 and so on to 22, a stroke at each odd hour.
- Back, twice round: CALIBRE MANUFACTURE, shield, TUDOR GENEVE, shield.
- Crown: the Tudor rose. Clasp: the shield. Inside the first link at 12: 72540.
- Left off: the serial number under a lug (5K98671 belongs to the one watch photographed) and a second mark inside the first link, read
  only as something like RP11, which looks like a batch code.

## Straps

The steel bracelet is this folder's. The other two are Tudor's shared parts in `families/tudor/`, built from this watch's `strapsize.js`.

- **Fabric** (`fabric-*.js`, the cloth `black`). The stripe is 1.8 wide. The buckle is not the Ranger's: straight shoulders, and a raised plate engraved with
  the shield (`FRAME` in `strapsize.js`); how far it is raised is an estimate. The back is nearly as wide as the case, so the cloth drops at 54 degrees behind the bars.
- **Hybrid** (`hybrid-line.js`, `hybrid-strap.js`). Widths, stitches, holes, keepers and the clasp's place are measured on three of Tudor's pictures; every thickness is
  an estimate. The long piece is 142 where Tudor's reads 122: the loop is made for a 193 mm wrist, and at 122 the tip would end inside the keepers.
  Three of the seven holes lie under the clasp and are left out. As on Tudor's front, the lugs' corners beside the straight end stay open.
- **Folding clasp** (`folding-clasp.js`, a function of figures). Outside measured, inside plain and estimated: no picture of it was found.
- **On the wrist** the hybrid's short piece slides with its clasp and keepers. The kit draws the fabric strap, one length of cloth, shorter or longer instead: to 0.49 of
  its modelled length over the part that gives at 160 mm, 0.87 at 193, 1.23 at 215.
- **The leather's pyramids** stand in rows at 45 degrees to the strap, 0.65 on a side: read off Tudor's band picture by how often the pattern repeats.
- **The blacks** were taken down after the first round (54 for the cloth and 77 for the leather, seen from the front). On one patch of each front, before and after: cloth 62 and 25 above the case, 18 and 5 below it; leather 88 and 55, 44 and 30. Tudor's fronts have 3 and 29, with hard contrast.

## Behaviour

- Hour, minute and seconds hands show the reader's time; seconds move in 8 steps a second (28,800 an hour).
- The yellow hand goes round once in 24 hours and shows UTC against the bezel, as on the site's other GMT watches.
- The date follows the calendar. The bezel is fixed, so nothing on this watch can be pressed.

## Lume

| Part | Glows |
| --- | --- |
| Triangle, two batons, eight dots | yes |
| Hour, minute and seconds hands | yes, inside their frames |
| Yellow hand | its lozenge only |
| Dial, bezel numerals, date, yellow paint | no |

All one green, `#3fe585` at strength 0.3 (`GLOW` in `finish.js`). The colour is read from pictures of the
black-dial version (Gear Patrol, 2022; Tudor's night close-up of 0001 has 78 207 127); for the opaline it is inferred from them.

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

- With the black dial: 740,456 triangles, 95 draw calls, 67 geometries, 18 textures (a close view).
- With the opaline: 756,155 triangles, 86 draw calls, 61 geometries, 18 textures (the three-quarter view, shadow pass included). By part: bracelet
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

## Checks run when the versions came

- M79470-0004 against pictures of the watch before the change: hero and front in the studio light, the display case and at night differ by at most
  1 of 255; so does the same version after a switch from M79470-0001. Side, back, bracelet and clasp were compared one build earlier.
- `&quality=light` warns that the back's engraving has only 71 pixels a millimetre; it did before the change too.

- With the straps: M79470-0004 after -0003, -0002 and -0005 equals the first pictures in all six views (at most 1 of 255). No warnings on any version.
- `tools/wrist-depth.mjs` on 160, 193 and 215 mm: PASS for the bracelet, the fabric and the hybrid strap; deepest 0.25.
- Every face of the straps, buckle and clasp looks outward. `clasp.js` has 52 small near-black faces that do not, in the fillers behind its gaps.

## Not checked

- `?parts=` in a browser since the parts are built in units, and two quick changes of version overtaking each other.

- Firefox, Safari, and a phone.
