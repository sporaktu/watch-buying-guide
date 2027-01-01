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

## How it was built

Claude Opus 5.6 led and built the foundation, the rooms the steel mirrors, the finishes and the bracelet's figures. Six Opus 5.6
builders made the case, the dial, the bracelet, the front and back (bezel, crystal, hands, glass back), the clasp and the movement.
Haiku runners fetched pages and pictures. The first lead stopped at a usage limit on 22 December 2026, with the parts built. A second
lead of the same model mended the bracelet on the wrist and the polish in the display case, and finished the checks.

## What is modelled

- **Case** (`case.js`): round mid-case, four lugs with a broad polished top, a brushed face inside it and a brushed flank; the fluted
  crown on its tube, with the emblem.
- **Bezel** (`bezel.js`): polished ring and the domed sapphire, with the U under it.
- **Dial** (`dial.js`): the blue disc in four quarters brushed two ways, crosshair, raised emblem and hour dots, print, a steel ring of
  300 ribs, eleven hours of applied markers (two at 12), the date in its frame at 3.
- **Hands** (`hands.js`): dauphine hour and minute hands with sunk lume, a round seconds hand with a counterweight.
- **Back** (`back.js`): a polished steel ring of fifteen flats with a rounded lip, its flange, and the flat sapphire.
- **Movement** (`movement.js`, with its plan and heights in `plan.js` and its lettering in `letters.js`): striped bridges, circular-grained plates, two
  barrels, train wheels, jewels, screws, the balance with its hairspring under a cock, and the rose gold micro-rotor in its opening. All of it is
  built whole, under the rotor too.
- **Bracelet** (`band.js`, `bracelet.js`): 15 hinged rows a half, each of four stepped bricks between two side bars, plain plates on the
  wrist side, one slotted screw.
- **Clasp** (`clasp.js`): two more rows a side, the black plate with the emblem, and inside it the centre block, two push tabs and two
  folded wings.

## Wording on the watch

Dial: UNIVERSAL, GENÈVE, POLEROUTER DATE, MICROTOR, SWISS, MADE. Movement: UNIVERSAL, GENEVE, SWISS, CAL. UG-110, P41, 28 TWENTY-EIGHT
JEWELS; UNIVERSAL GENEVE on the rotor. The U emblem is on the dial, crystal, crown, clasp plate and movement. All of it was read off the
maker's and press pictures. The minute hand hides the last three letters of DATE on every picture found, so their spacing is an
estimate. Nothing is engraved on the back's ring, because no picture shows what is there. The rotor's "Au 916" belongs to the UG-100;
both pictures of the UG-110 leave that place blank.

## Straps

None. The bracelet is part of the watch.

## Behaviour

Hands and date follow the reader's clock; the seconds hand steps eight times a second (4 Hz) and the balance swings at the same rate.
The rotor's heavy side settles to the bottom as the watch is turned. There is nothing to press. Nothing moves by itself when the clock
is pinned. On the wrist the bracelet gains whole links: seven at 193 mm.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Hour and minute hands | `F.lume` | #8fd6ff | 0.5 | Where it is: the maker's page. Colour and strength: estimates, no lume picture was found |

The markers, the dots and the seconds hand have none.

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

## Light

`about.light` is unchanged. The steel is the kit's, copied, with the room it mirrors changed: the kit's studio is dark with a few lamps,
and this watch's broad polish read as black slabs in it.

In the display case, the light readers see, the kit replaces those rooms with its own, black between small lamps. Two finishes needed
help there. Both changes are off in the studio, at night and on the wrist:

- The lug tops and the back's polished ring mirrored the black: in the three-quarter view the lower lug read 32 of 255 near its tip, a
  hole on the page, and the ring 37. `fillInCase` in finish.js lays a soft light under the lamps on both.
- The clasp's flat polished faces were all white from the bracelet view or all black from the clasp view, at any strength of the sharp
  lamps. They take the case's soft lamps, at 0.055 of their studio light.

At night the kit leaves a tint drawn by a shader a tenth of its light, and the room 0.006 of its own, so the crystal's edge shone as a
grey ring round the dark dial. One slope of the date frame faced the night view's moon and read 130 of 255. Both now go down with the
room (`roomLevel` in finish.js); in every other light they are as they were.

## Estimates

- How the 9.5 mm of height is split between back, case, bezel and crystal.
- Every height of the back's steel ring; its plan is measured ("The case back", below).
- What is marked [E] among the movement's heights below, the low ring its bearing is screwed to, and how far the balance swings. The two casing tabs
  are left out, their screws and the recesses these stand in kept.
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

## The movement's heights

Rebuilt 2027-01-01 at their real depth; before, the picture it was drawn from was taken for a straight one, and every height was an estimate. In mm over
the striped bridges, positive toward the glass. [R]: the maker's picture, tilted 18 degrees, and two frames of the maker's film, their cameras solved together;
good to about 0.15, the balance to 0.3. The published height is 3.8 mm.

| Part | Height | |
|---|---|---|
| Rotor's face; its plate's thickness; its rim's | 0.84; 0.54; 1.20 | [R] 0.81 to 0.94; [E]; [R] 1.17, and 1.3 on the film |
| Cock; balance's stone | 0.55; 0.40 | [R]; [R] 0.32 |
| Bearing's middle | 0.50 | [R] 0.45 to 0.52 |
| Brushed plate under the hub; grey bridge | -0.18; -0.43 | [R] -0.18 to -0.28; [R] -0.44 |
| Winding wheel; click | -0.60; -0.92 | [E]; [R] -0.85 |
| Circular-grained plates | -0.80 | [R] -0.78 |
| Balance's rim | -0.88 | [R] -0.5 to -0.9 |
| Recess and step under the rotor | -0.95; -1.22 | [E] |
| Third wheel; fourth wheel | -0.97; -1.36 | [R] its stone -0.95; [E] |
| Barrels: lid; teeth | -1.08; -1.19 | [R] -1.14; [R] |
| Floors | -1.95 and -2.90 | [E] |

The rotor's axis is at (3.48, 2.36) from the movement's middle and its radius 11.43, so its rim passes 15.6 from the middle, inside the plate's 16 and the
back glass's 15.7. That middle lies 0.48 mm toward 12 from the one first read off the maker's picture (`MID` in plan.js): at a slant, a plate that lies deep
looks like one that lies off, and only the round window on films of real watches tells the two apart.
`tools/movement-depth.mjs --check` compares the built shapes with these. The shade under the rotor and in the wells is
`site/watch3d/kit/movement-shade.js`, and it follows the rotor round.

**With the rotor off** its bearing goes too. The half under it is drawn from frames of real watches whose rotors stand elsewhere (see the research file):
the second barrel, the train bridge with its opening over the fourth wheel, the click and the jewels there. Those are early pieces with 26 jewels; where both
show a part they agree with the maker's picture of the 28 jewel movement, which is the one built.

**The stripes** run from dark at one edge to light at the other with a hard step to the next: the cutter's scratches lie aslant over each (`leaning()`).

## The case back

Its plan is measured on five frames of real watches, four of them nearly straight on and one at a slant (the films in the research file), solved together
with the movement behind the glass; the fit is good to 1.3 px, about 0.05 mm. In mm from the middle: glass to 15.7; a rounded lip to 16.5; a polished slope
to an edge of **fifteen** flats, 18.4 to their middles and 18.8 to their corners; a round flange to 19.2. It carries no lettering. Where a corner stands is
taken from one watch: the ring is screwed in, so it stops anywhere. Heights are estimates: the frames look down on it, and the one at a slant is good to 0.2
to 0.5 mm. The wider lip presses a little further out on the wrist than the old ring did, and the bracelet moves there by a twentieth of a pixel.

## Known faults

- The bezel's dark sweeps are paler than the maker's: 106 against 56 at 4 o'clock, 91 against 10 at 9. Part of it is meant: the site
  wants no polished face to go black.
- The dial's upper right quarter is lighter than the maker's near the middle.
- The lug tops are brighter than the maker's from the front, by 14 and 22 levels of 255.
- The seconds hand's counterweight is too pale on its dark side: 108 against 43.
- A small notch where the lug's ridge meets the bezel is not modelled, and each lug tip has a thin pale crescent at its outer corner.
- The case's foot, an estimate, is a circle of 18.84, where the real one must reach the back's flange at 19.2. So the flange is drawn in to 18.86 under the
  flanks (`tucked()` in back.js) and has its real size only between the lugs.

## Not done

- The clasp does not open: no picture shows it well enough.
- The squared lug at the clasp's closing end, about 3 mm, is left out.

## Measures

15 files, about 3,340 lines. Before the movement was rebuilt the page counted 618,368 triangles and 127 draw calls, 87 geometries, 21 textures (NVIDIA RTX 5090 through
ANGLE). That takes in the shadow pass. The parts alone come to about 377,000:

| Part | Triangles | Meshes |
|---|---|---|
| Bracelet | 110,242 | 8 |
| Movement | 69,096 (83,214 before) | 29 (25) |
| Case and crown | 59,320 | 5 |
| Dial | 36,720 | 25 |
| Bezel and crystal | 36,568 | |
| Clasp | 36,272 | 6 |
| Back | 16,700 (13,152 before) | 6 |
| Hands | 1,564 | |

## Checks run on the finished watch

- Baseline, the GMT-Master II: 736,705 triangles, 253 draw calls, exit 0 (NVIDIA RTX 5090).
- Front view against the maker's front picture, each outline divided by its own blue disc: width 6 mm above and below the middle
  +1.7% and +0.7%, at the lugs +0.9% and +1.0%, at the lug tips +2.9% and +0.1%, crown end -1.2%, crown height +0.6%. The dial's
  rings, markers, lettering and hands line up with it at one scale.
- Finished watch, strict six views in the classic light, in the display case and at night, and nine close-ups from 30 to 120 mm: exit
  0, no warnings (window 1440 x 900 at 2 device pixels, clock 10:08:30). With the thickness broken on purpose, on the stand-in parts:
  exit 1.
- Behaviour, with a real pointer and real keys: a drag turns the watch, every view in the list moves the camera, night goes on and comes
  back to the same picture, W puts the watch on the wrist and takes it off, live hands and date follow the clock, and a page with a
  pinned clock stands still.
- On the wrist the kit finds the bracelet's links by itself: at 193 mm it adds 7 links 3.73 mm apart and stretches the rest by 2%; at 160
  mm none, at 220 mm 14. Before the dark tube inside the links was cut into one length a link, the kit took the bracelet for a strap
  and stretched it by 78%.
- Flat dial with and without WebGL: the still shows, clean console.
- Loop check: pass as written; fails with 3 segments a half.
- Bracelet, real part: 110,242 triangles in 8 meshes, no black faces, 0 warnings. Rays through all 14 joints of a half found a notch
  of daylight 0.14 mm deep at the band's outer edge; it is closed to 0.04 mm, the bars' own rounded ends.
- Ribbed ring: at the size visitors see it (about 5 px/mm) 300 ribs fall under a pixel each and beat against the pixels. The shader now
  averages over one whole rib from a fixed start once ribs are that small. It does not show in 2x pictures, so judge the ring at 1x.
- Movement, real part: swept through a whole turn in node, the rotor keeps at least 0.4 mm of air over what it passes; by plan.js it has 0.37 mm to the opening's
  wall.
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

## Not checked

Firefox, Safari, a phone. The date changing at midnight while the page is open. The side view, the closed clasp, the case back's ring and
the lume's colour, against the real watch: no picture shows them.
