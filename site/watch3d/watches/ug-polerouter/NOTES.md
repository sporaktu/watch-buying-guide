# Universal Genève Polerouter Date, ref. UGPO002

## Which watch

The 39 mm steel Polerouter Date with the blue dial, on the steel four-row bracelet. Figures and their sources:
`research/watch3d/ug-polerouter.md`. The maker's page gave the sizes, the calibre and the wording of the finishes; press
pictures gave the movement's layout and the bracelet's rows. No side-on photograph, no closed clasp, no case-back ring and no
lume photograph was found.

## What differs from the task

- The task expected a silver or black dial on the steel bracelet. No such watch is sold: the only steel Polerouter on a
  bracelet has the blue dial, and the coordinator chose it.
- The back is glass, so the movement is built.
- The real 6 o'clock half has 20 rows of bricks. The model has 15 hinged rows and two on the clasp a half, so that the loop
  closes at the size the site's other watches are worn at. The 12 o'clock half could not be counted: the case hides its first rows
  on every picture. It is built like the other.

## Tricks, stated

- Light: each kind of steel mirrors a small painted room of its own (`rooms.js`) instead of the studio, which is too dark for
  broad polish. The rooms stand still while the camera moves.
- The lamps' glints on this watch's steel are cut by day (`finish.js`).
- The disc, ribs, markers, date frame and hands work out their reflection in the shader, so the display case (kit/display.js)
  could not hand them its lamps and cut their light to an eighth: the ring came out nearly black. `inCase` in finish.js gives the
  share back through the sparkle tag, and `lampFlash` lets the lamps show on top. Check this watch with `light=case` as well.
- The crystal mirrors a soft light of its own too. With the kit's glass, the studio's square key lamp left a straight, jagged
  line across the dial and the minute hand from low angles. It looked like a fault in the dial and was not.
- Hands: 8.1, 12.2 and 12.1 mm long, read on two pictures each. Their light is painted in hands.js from the maker's front picture, so
  changes in rooms.js do not move it. The lume lies in a pocket with a dark sloped wall. Thicknesses and heights are estimates.
- The small U over the centre is on the underside of the crystal, not on the hands. On three tilted pictures it stands upright and
  shifts against the hub, and it works out 2.4 to 2.5 mm above the hour dots, which is where the crystal is.
- On the real watch the ribbed ring shows a second time, faintly, in the edge of the crystal, hour markers included. It looks like
  an outer track on the dial and is not one: it has the same 300 ribs and is missing from the tipped pictures.
- The bricks are stepped on purpose, as the real ones are: each has a bevel at one end and a pale slope down each long side, with
  0.10 mm of dark between. The smooth outline the site asks for is judged on the side bars and the curve of the whole band.
- The plate at the clasp's closing end is black with the emblem in steel, as on the maker's flat-lay picture. It is not a steel
  face gone dark.

## Estimates

- How the 9.5 mm of height is split between back, case, bezel and crystal.
- The back's steel ring. No picture shows it whole, so it is a plain polished slope with a flat lip beside the glass: no key notches
  and no lettering.
- The rotor's radius. It measures 11.6 on the maker's picture, but it stands nearer the camera there and could not turn at that size.
  It is 10.85, inside the 11.05 opening cut round it in the bridges, and `checkDims()` fails if it is made too large to turn.
- The movement's heights: the maker shows it straight on only. One hard fact holds them: the rotor turns the whole way round, so
  nothing inside its sweep may stand in its way. The lower half of the second barrel and of the grey bridge is hidden by the rotor on
  every picture and is a guess, as is how far the balance swings. The two casing tabs are left out and their screws kept.
- The hands stand about 1 mm higher over the dial at the hub than a fit to three tilted pictures suggests. The minute hand has to
  pass over the date frame, whose own height is an estimate.
- The bracelet's thickness (2.4 mm), the seam between two rows, and the joints and undersides of the plates at the wrist.
- The colour the lume glows.
- The closed clasp. The maker shows it only open, so the lengths of the arms, frames and centre block are read off that picture, good
  to about 15 %, and how deep they fold is an estimate. Folded, the frames run on under the last links to about 17 mm from the middle.
- The case from the side and from below: no picture shows either. The lugs' inner faces, the roll of their edges and the hollow
  behind the crown are estimates; the outline from the front agrees with the picture to 0.1 to 0.2 mm.
- The crown has 15 flutes. No picture shows it whole, so the count comes from the spacing of the 6 or 7 ribs each one shows (15.4,
  16.8 and 14.1); 16 cannot be ruled out. The depth of the flutes and the height of the domed end are estimates.
- One slotted screw head, on the first free link of the 6 o'clock half, is all a picture shows. The other bars are left plain.

## Checks

- Baseline, the GMT-Master II: 736,705 triangles, 253 draw calls, exit 0 (NVIDIA RTX 5090).
- Front view against the maker's front picture, each outline divided by its own blue disc: width 6 mm above and below the middle
  +1.7% and +0.7%, at the lugs +0.9% and +1.0%, at the lug tips +2.9% and +0.1%, crown end -1.2%, crown height +0.6%. The dial's
  rings, markers, lettering and hands line up with it at one scale.
- Finished watch, strict six views: exit 0, 618,336 triangles, 127 draw calls, 87 geometries, 21 textures, 0 warnings (NVIDIA RTX
  5090). The count takes in the shadow pass. With the thickness broken on purpose, on the stand-in parts: exit 1.
- Loop check: pass as written; fails with 3 segments a half.
- Bracelet, real part: 110,226 triangles in 8 meshes, no black faces, 0 warnings. Rays through all 14 joints of a half found a notch
  of daylight 0.14 mm deep at the band's outer edge; it is closed to 0.04 mm, the bars' own rounded ends.
- Ribbed ring: at the size visitors see it (about 5 px/mm) 300 ribs fall under a pixel each and beat against the pixels. The shader now
  averages over one whole rib from a fixed start once ribs are that small. It does not show in 2x pictures, so judge the ring at 1x.
- Movement, real part: 83,214 triangles in 25 meshes. Swept through a whole turn in node, the rotor keeps at least 0.11 mm of air to
  every other part; the check's self-test covers parts below, beside, above and in the way.
- Clasp, real part: 36,272 triangles in 6 meshes. Measured against the bracelet's real mesh, the folded frames keep at least 0.09 mm of
  air on both halves; pushed 0.4 mm toward the links on purpose, the same check fails.
- Case, real part: 59,320 triangles in 5 meshes. In node: 0.05 mm under the bezel, 0.10 mm of air each side of the end links, 0.37 mm
  between crown and case.
- Movement in node: at four tilts of the watch the rotor's heavy side settles within 0.2 degrees of straight down, the balance swings
  back and forth 4 times a second, and a frozen build stands still.
- From the front, median brightness of 255, maker against model: links 200 against 192 at 12 and 193 against 192 at 6; lug tops 231
  against 245 and 219 against 241; lug tips 106 against 132; bezel 245 against 239 at 12. The bezel's dark sweeps stay too pale: 56
  against 106 at 4, 10 against 91 at 9.
- Blue, red/green/blue at 9.5 to 11.3 mm, maker against model: upper right 0/75/113 and 0/75/118, lower right 0/81/120 and
  0/69/109, lower left 0/39/61 and 0/44/72, upper left 0/84/125 and 0/98/152. Nearer the middle the upper right is lighter than
  the maker's: 0/35/56 against 0/73/116.
- Seen from below, the dial looks straight into the upper lamp and all four quarters went one bright blue: median 213, where the maker's
  brightest hundredth is 196. dial.js caps the light by tilt, so the front view keeps its fitted figures.
