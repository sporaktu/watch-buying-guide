# Chopard Happy Sport 33 mm: how this model was made

## Which watch

The 33 mm automatic Happy Sport, reference 278608-3002 first: steel, silver dial with a guilloché center, five loose diamonds, on its steel
bracelet. Nine more versions are under Configure. Facts, sources, scales and samples are in `research/watch3d/happy-sport-33.md`. Everything was
measured on Chopard's own front, back, side and clasp pictures of each reference (3307 by 4677 pixels, 46.4 pixels a millimetre on the front).

| Reference | Metal | Dial | Loose stones | On | Crown |
|---|---|---|---|---|---|
| 278608-3002 | steel | silver, guilloché | 5 diamonds | steel bracelet | sapphire |
| 278608-3001 | steel | silver, guilloché | 5 diamonds | blue alligator | sapphire |
| 278608-3010 | steel | ivory, guilloché | 5 diamonds | gray-green alligator | green tourmaline |
| 278608-3012 | steel | mother-of-pearl | 3 diamonds, 2 pearl hearts | navy denim | sapphire |
| 278608-6002 | steel and rose gold | silver, guilloché | 5 diamonds | two-tone bracelet | sapphire |
| 278608-6001 | steel and rose gold | silver, guilloché | 5 diamonds | blue alligator, semi-matte | sapphire |
| 278608-6013 | steel and rose gold | turquoise mother-of-pearl | 5 diamonds | light blue alligator | aquamarine |
| 278608-4001 | steel and yellow gold | silver, guilloché | 5 diamonds | blue alligator, semi-matte | sapphire |
| 275378-5001 | rose gold | silver, guilloché | 5 diamonds | blue alligator | sapphire |
| 275378-5011 | rose gold | silver, guilloché | 2 diamonds, 3 rubies | red alligator | ruby |

## What differs from the task, and from the maker's own words

- Left out because stones are set in the bezel, case or dial: 278608-3003, -3009, -6003, -6004, 275378-0001, -0002, -1003, -5003, -5004, -5010 and
  278640-3002. Chopard's text for -3009 does not say so; its picture shows a diamond-set bezel.
- Left out because they are another watch: 278640-3001, -3003, -4001 and -4002, "Happy Sport The First", quartz, 9.68 mm thick, seven stones, another
  dial and another bracelet.
- The outer links are mirror-polished, like the center ones, not brushed: Chopard's front picture at full size shows no grain on them and the same hard
  black reflections.
- 275378-5011's crown: Chopard writes "ruby cabochon", its picture shows a cut stone. Cut here.
- 275378-5001's crown: Chopard writes aquamarine, its picture shows a deep blue stone, the same as the sapphires. Blue here.
- Chopard counts 149 parts in the movement, Monochrome 159. aBlogtoWatch gives 12.65 mm of thickness, Chopard 10.84. Chopard's stand.

## How it was built

A lead made the research file, the dimensions, the loose stones and their motion, the stone shader, the straps and buckle, the case back and the
metals' light. Builders made the case, crown, bezel and crystals; the bracelet and clasp; the dials and hands; the movement.

## What is modelled

- **Loose stones** (`stones.js`, `motion.js`, `gem.js`): each diamond and ruby is a whole round brilliant, 57 facets, in a closed setting with a milled
  edge that stands on a point. They lie between the two sapphires, over the hands, in a round room 0.1 mm higher than they are. Hearts are
  plates of shell in a polished rim.
- **Case** (`case.js`), **crown** (`crown.js`), **bezel and crystals** (`bezel.js`): one polished body with the lugs grown out of it, an octagonal stud on
  each lug, a crown with ten flats and a cut stone, a plain domed bezel, the bright wall round the dial that mirrors the numerals.
- **Dials** (`dial.js`, `dial-paint.js`, `dial-light.js`, `marks.js`): 120 curved ridges in relief, white and turquoise mother-of-pearl, applied Roman
  numerals and waisted batons, hands with their needle.
- **Bracelet and clasp** (`band.js`, `bracelet-links.js`, `bracelet.js`, `clasp.js`): 22 links on 42 pins, three rows, slotted screws on the last four a
  side, steel hinge pieces in the gaps, a folding clasp that closes on a hairline between two half links.
- **Straps** (`strap-path.js`, `strap.js`, `strap-skin.js`, `buckle.js`): three glossy alligators, two semi-matte or matte ones, a woven denim, each with its own
  scales or weave, lining, thread, two loops and a pin buckle.
- **Case back** (`back.js`, `engrave.js`): the polished ring, six slotted screws in their seats, the engravings traced from Chopard's pictures.
- **Movement** (`movement.js`, `movement-parts.js`, `movement-finish.js`): calibre 09.01-C as seen through the glass, its outlines traced on Chopard's
  picture: three striped bridges, the outer plates with their screws, pins and jewels, the gold balance with its spring, cock and regulator, and the
  striped rotor on its toothed bearing with a sunburst hub. The lettering is raised.

## Wording on the watch

| Where | Words |
|---|---|
| Dial | Chopard (script), AUTOMATIC, SWISS MADE |
| Case back, all | » HAPPY SPORT «, Chopard (script) |
| Case back, some | STAINLESS STEEL (278608-3010, -3012, -6013, -4001); 8608 (278608-3012, -6001, -6013, -4001); Au750 and two hallmarks (275378) |
| Rotor and bridge | Chopard (script), CHOPARD, TWENTY-SEVEN, JEWELS. Chopard's pictures show only EVEN and LS beside the rotor; the rest is inferred from its 27 jewels |
| Buckle | Chopard (script) |
| Strap lining | 16/14, 070 and 105 (its width and lengths), Chopard (script) |

Left out: the number 131941 stamped on the movement in two of Chopard's pictures, because it belongs to one watch. The two hallmarks are too small in the
picture to draw as more than outlines. The clasp's inside is plain: no picture shows it open.

## Behavior

- **The stones** slide and spin as the watch is turned, knock against each other and the wall, and come to rest. They are worked out as solid
  bodies in the plane, 240 steps a second. Tested in a real page with a real pointer: each stone slid 117 to 184 mm and spun 3 to 17 turns while the watch was
  dragged about; the deepest overlap was 0.0002 mm; all lay still within six seconds. They cannot meet the hands: the lower sapphire lies between.
- The hands follow the reader's clock. The seconds hand makes seven steps a second (25,200 an hour), as the balance does.
- The balance beats at 3.5 Hz and the rotor swings when the view is turned, then settles. With the clock pinned both stand as in Chopard's picture.
- There is no date and nothing on the watch can be pressed.

## Lume

None. Nothing on the watch glows, so the night view shows only its outline.

## Tricks, stated

- **Gravity.** On the page the watch stands still and the camera goes round it. So "down" for the stones is worked out from the camera, as for a
  reader who looks down at the watch in the hand at 52 degrees. Straight from the front the stones lie at 6 o'clock; seen from one side they run
  to the other. Gravity is a ninth of the real one, or they would be gone before the eye followed.
- **The stones' light** is traced: for each point the line of sight is bent into the stone, followed from facet to facet up to seven times, and
  reads the room where it comes out, red and blue a little apart.
- **The metal's light.** The steel is the kit's own polished and satin steel. Its settings are a color a touch whiter and one of three rooms drawn
  for this watch (`room.js`) to mirror: one for the case and its flat faces, one for the bezel, black from 2 to 5 and from 7 to 10 o'clock, and one for the
  links, in which each link runs from gray to white and ends in a dark line. Two shared helpers do the rest (`families/datejust/`): `calm()` takes half
  of the studio's hard lamps off. In the display case it mirrors the case alone: its faces are round, so each meets a lamp somewhere and goes dark beside it.
  Gold, the hands and the numerals, and polished metal that stands over the dial have a shader of this watch's own (`light()` in `finish.js`, `dial-light.js`),
  because the kit has no metal that mirrors a dial. On the wrist all of it mirrors the wrist's own room and nothing else.
- **The steel hands and numerals** have a slanting edge 0.05 mm wide that is drawn dark, darkest towards 6. On a silver dial that line is what sets them
  apart in Chopard's pictures. The gold ones need none and have none.
- **The wall round the dial and the settings** mirror a picture of the dial taken from above, not the dial itself.
- **The dial, numerals and hands** send the color of Chopard's picture times how much light falls there (`dial-light.js`), so a lamp cannot wash them out.
- **The movement's finishes** are worked out per pixel, with no painted picture, and lit mostly by lamps that go with the reader's eye, because
  the page's own light is too even to bring out a stripe.
- **The flat still** of the dial draws the hands over the stones; on the watch the stones pass over the hands.
- **The bezel** casts no shadow. Its shadow drew a hard crescent on the dial, which no picture shows.
- **Engravings** on the back and the buckle are laid 0.02 mm over the metal as gray shapes with a dark line round them, which is how they look. They are
  not cut into it.
- **Links** are all made for their own two pins; a real bracelet's are alike.

## Light

`about.light` is unchanged. Our front view in the studio light beside Chopard's front picture, 0 to 255:

| Place | Ours | Chopard |
|---|---|---|
| Bezel, halfway across, from 12 round by 3 in steps of 45 degrees | 224, 175, 22, 142, 246, 142, 21, 175 | 236, 178, 44, 162, 253, 163, 32, 206 |
| Outer links, darkest twentieth, middle, lightest twentieth | 96, 178, 243 | 69, 184, 250 |
| Center links, the same | 82, 180, 241 | 55, 183, 246 |
| Lugs | 227 to 235 | 218 to 252 |
| Numerals | 199 to 227 | 188 to 228 |
| Dial | 228 | 208 to 230 |

The Back view stands a little further off than the stage's own and looks at the middle of the loop (`about.views`): the stage's cut off the clasp and the
buckle of a loop this small. The other five views are the stage's.

## Estimates

No picture shows these, so they are judged by eye (`[E]` in the code):

- Heights in the head: both sapphires' thickness, the dial's and hands' heights, the room for the stones (each within about 0.2 mm).
- How deep a stone sits in its setting and the point it stands on.
- The ridges' steepness, the hands' slight dome, the numerals' slight lean. W, D, E and half the A of SWISS MADE lie under stones in every picture and
  were drawn after a press picture.
- The clasp's blades, catches and hinges, and the inside of its bow. The strap's thickness; the buckle's size, because two scales in Chopard's picture of it
  disagree by a fifth.
- In the movement, every height, the balance's swing, the gold wheel's teeth, and what lies under the rotor (it shows only when the rotor swings).

## Known faults

- In Chopard's front pictures the bracelet lies more open and reaches about 3 mm further up and down than ours. Its size round the wrist agrees with the side picture.
- The bow under the clasp is 1.04 mm thick and stands 1.18 mm in; Chopard's is about 1.7 thick and stands about 2 in. Kept thinner so that it does not
  sink into the wrist.
- The hollow behind the crown is dark gray where Chopard's is nearly black.
- The white mother-of-pearl is a little flatter than the maker's. The turquoise matches in color and character, not cloud for cloud.
- The upper half of a strap is lighter and the lower half darker than in Chopard's pictures, because the page's light comes from above; the mean agrees.
- The movement's grain has about two thirds of the contrast of Chopard's. When the rotor has swung far round, the plate it uncovers is plain.
- In the display case, which is a dark room, the lugs are 47 to 64 levels darker than in Chopard's picture and the end links up to 59.
- The dark line across each link is about half as wide as Chopard's and less black, and on the links next to the case it falls inside the link where
  Chopard's lies at its end.

## Not done

- The clasp and the buckle do not open. Pulling the crown is not modelled.
- No complication on the Common complications page fits: the watch has a center seconds hand and no date.

## Measures

3,496 lines in 29 files. On its bracelet 589,453 triangles (588,263 on the two-tone one) and 136 draw calls, on a strap 436,964 to 444,528 and 106 or 107. The movement has 52,876 triangles in 19 draw
calls. The first picture shows after 1.6 to 1.9 s. The longest paint is the turquoise dial at 0.40 s; the straps take 0.18 to 0.27 s and the guilloché 0.16 s.

## Checks run on the finished watch

NVIDIA RTX 5090 through ANGLE, window 1440 x 900 at 2 device pixels, clock pinned at 10:08:30 unless said otherwise.

| Check | Result |
|---|---|
| Strict six views (`tools/watch3d-shots.sh`), all ten versions; the display case; night; the phone version (`quality=light`) | exit 0, no warnings |
| `checkDims()`, the bracelet's loop, the strap's path, the stones' motion (whole test in node) | no failures; a thickness broken on purpose fails the page |
| Loose stones under a real pointer, three versions | slide 117 to 184 mm, spin 3 to 17 turns, deepest overlap 0.0002 mm, still after 6 s, 60 frames a second |
| Ten versions switched three times round | geometries and textures come back to the same count; 0.4 to 1.4 s a change |
| Wrist, feminine arm 125 and 150 mm, masculine 160, 193 and 215 mm, four versions (`tools/wrist-depth.mjs`) | back 0.25, strap at most 0.26, bracelet 0.08, clasp 0.00 mm into the skin; limit 0.29 |
| In hand and Case back (`tools/held-depth.mjs`), four versions | pass |
| The whole watch in the picture, twelve sets of six views, measured in pixels | at least 32 of 1,470 pixels free on every side |
| Its pick card's View in 3D button (`SHARE=20/20 node tools/picks-3d-check.mjs every`) | opens 278608-3002, clean console |
| Flat still and the page without WebGL | clean console, hands at 10:08:30 |
| `tools/data.mjs --check`, `tools/embeds.mjs --check` | pass |
| GMT-Master II, six views | exit 0, 736,705 triangles, 253 draw calls, as before |

Close-up cameras (az, el, distance, x, y, z): dial 0,0,60,0,0,4; hub 15,20,34,0,0,4.5; stones 0,-12,32,0,-10.5,6.5; stoneside 35,-30,40,4,-10,6; numerals
-10,14,36,0,9.5,3.5; bezeledge 62,10,42,13,4,5; glass 80,4,50,0,0,7; crown 72,16,36,17,0,1.5; lug 40,30,44,13,14,3; backring 150,14,46,0,9,-2; movement
143,6,70,0,0,-1; balance 212,18,40,-2,4,-1.5; bandside 90,4,60,0,-26,-24; claspclose 180,-4,60,0,0,-48; claspside 90,0,46,8,0,-48; endlink 10,30,46,0,18,1.

## Not checked

- Firefox, Safari and a real phone. The wrist checks were run for four of the ten versions; the other six share their shapes.
