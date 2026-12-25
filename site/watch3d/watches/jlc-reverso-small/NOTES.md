# Jaeger-LeCoultre Reverso Classic Small Monoface: notes on the 3D model

Built 24 and 25 December 2026 by Claude Opus 5.6. Sources, measurements and what could not be found are in
`research/watch3d/jlc-reverso-small.md`; every shared figure is in `dims.js`, `flip.js`, `band.js` and `links.js` with its mark.

Open it with `?dial=jaeger-lecoultre-reverso-classic-small&full=1`; another version with `&ref=Q2608142`. `&flip=0.5` shows the case turned
half over, `&flip=1` seated with its plain back up.

## Which watch

The small Reverso Classic Monoface as the maker lists it in the United States at the end of 2026: 35.78 mm from lug to lug, 21 mm wide, 7.4 mm
thick, 3 bar. Five references: Q2608442 (steel, hand-wound, blue alligator strap, folding buckle), Q2608142 (steel, hand-wound, steel bracelet),
Q2618541 (steel, quartz, blue alligator strap, pin buckle), Q2618141 (steel, quartz, steel bracelet), Q2602542 (pink gold, hand-wound, taupe
alligator strap, pin buckle). The maker also sells seven other straps for it; each is a version on the quartz Q2618541. Twelve versions in all.
The model opens on Q2608442.

## What differs from the task

- "Quartz or hand-wound": both are sold, and they do not look alike. The hand-wound watches have a centre of rays and an emblem set on the dial, the
  quartz ones a plain grained centre and a printed grey emblem. Their bracelets differ too: crisp cut corners against soft cushions.
- The small Duetto has a real second dial, but every current one carries diamonds, so none is here. There is no small Duoface.
- The maker lists a smaller Monoface Origin (32.5 by 16.3 mm, Q3878520 and Q3878120). It is another watch and is not here.
- The strap on the hand-wound steel watch closes with a folding buckle, the others with a pin buckle.

## What is modelled

- **The case that turns over** (`case.js`, `crown.js`, `crystal.js`): one body, alike front and back, with a round nose along a fine dark seam; three
  polished ridges and three sandblasted grooves at each end, running round over the sides; the window with its sandblasted slope; straight-brushed
  end faces with a sprung ball and two small holes; a plain mirror back; a 28-tooth crown with the raised emblem, sitting in a shallow round seat.
- **The carriage** (`carriage.js`): the plate with its rows of overlapping perlage, brushed bevels, the sandblasted end walls with the groove the case
  hangs in, the sloping lug blocks with the slot for the strap, and the brushed outside with its engravings.
- **The flip** (`flip.js`): the case slides 9.2 mm towards 3 o'clock, turns half a turn about a line on its 9 o'clock side with the crown rising, and
  slides home with the crown at 9. The hinge was found by laying a camera over two of the maker's pictures, 56 and 138 degrees into the turn.
- **The dial** (`dial.js`) and **hands** (`hands.js`): a field brushed from 12 to 6 inside a ribbon of small ribs, a sunk railway track whose strokes
  lie along their minute's ray, twelve numerals drawn from the maker's picture, 72 pairs of rays (or the grained centre), two blued lances with their hubs.
- **The straps** (`strap.js`, `buckle.js`): alligator in seven colours and ostrich with its quill bumps, two lengths, stitching, holes, loops; a
  folding buckle and a pin buckle.
- **The bracelet** (`bracelet.js`, `links.js`, `clasp.js`): five rows of polished bricks in two dresses and a folding clasp under the links.

## Behaviour

- Tap or click the case, or press V with the watch focused, and it slides out, turns over and seats itself. Again, and it turns back. Pressed while
  it is moving it stops where it is, so the carriage can be looked at; the next press sends it on. A drag still turns the watch.
- With reduced motion, or with the clock frozen, it jumps from one side to the other.
- Two hands and nothing else. The minute hand creeps; there is no seconds hand and no date.

## Lume

None on the real watch, none here.

## Tricks, stated

- The brushing, the rays and the grain of the dial are drawn in its shader, not cut into its surface. The ribs of its edge are built and also drawn.
- Bright light on the dial is held back so that it does not wash out as the watch turns, and a hand's shadow is made softer than the page's lamp gives.
- Polished faces are given a least light, so none goes black in the display case. Undersides and joints are darkened by vertex colours.
- The case hangs on nothing while it turns: the studs reach into their groove, but no spring holds them there.
- The bracelet's links are each bent as the band is where they hang, so the band runs smooth; real links are alike.
- A dark sheet lies along the bracelet's pins, so no daylight shows between its rows.

## Light

Unchanged: no `about.light`. The Hero, Back and Clasp cameras are moved so that the whole strap is in the picture.

## Wording on the watch

| Where | Text |
| --- | --- |
| Dial | the JL emblem; JAEGER-LeCOULTRE on a line with scrolled ends; SWISS and MADE either side of the 6 |
| Crown | the JL emblem, raised |
| Plain side of the case | nothing, as the maker says |
| Outside of the carriage | the emblem over JAEGER-LeCOULTRE near 12; the fish mark over 3 bar, the oval 1000 HOURS / JL / CONTROL seal and SWISS MADE near 6 |
| Folding buckle | the JL emblem, raised |
| Pin buckle, bracelet clasp | nothing: no picture of either was found |

The outside of the carriage is the one place where the words come from an older watch. No picture shows it on a 2026 reference, so it follows a
dealer's photograph of the model before this one, the Q2608440. That watch also has the reference 221.8.86 and a serial number there; both belong to
that watch alone and are left out.

## The flat dial and the still

The shared bake cuts a watch out as a circle as wide as its case is at 9 o'clock, which took the 12 and the 6 off this one. With the clock pinned the
watch therefore carries one triangle without area at the distance of the lug tips. It draws nothing. The Casio A1000D does the same.

## Estimates

- **Heights inside the case** (dial, hands, crystal, the slope's fall, the grooves' depth): within about 0.2 mm. The side pictures read 7.09 mm thick
  where the maker states 7.4, so every height read off them is stretched by 1.044. The maker gives no thickness for the quartz watches; their side
  picture reads the same, so they have the same case.
- **The carriage inside**: the heights of its walls (within 0.3 mm), the depth of the groove, seats and holes, and the stud. Both ends are made alike.
- **The bracelet's length and clasp**: the maker's pictures show neither. It has 17 pieces a half and a folding clasp hidden under links that run on.
- **The pin buckle**, all of it, and the thicknesses of the folding buckle's blades. Strap lengths are the maker's; the path round the bar is not.
- **The time the turn takes**: 0.75 seconds out, 1.5 over, 0.75 home.
- **The minute hand of the quartz watches** creeps like the other's; how far it really steps was not found.

## Known faults

- The outside of the carriage may not match the 2026 watches (above).
- There is no button for the turn, only the tap, the V key and the hint under the watch. A watch cannot add a button to the page's controls.
- The crown stands level with the middle of the case, as in the side pictures; in the maker's front picture it seems 0.4 mm lower.
- Seen from the side the bracelet's links bend a little less than the maker's, and their ends are less round.
- The green strap has about 20 levels too much red in its middle tone.
- The carmine strap's slanting folds are simpler than the real strap's, and a fine line shows at the very tip of the straps.
- The seal and "3 bar" on the carriage are set in a plain serif letter, not traced from the watch's own.
- The drawn dial, which shows only where neither the 3D model nor its still can, is a simple one: no rays, no ribbed edge.

## Not done

The movement, which no version shows; pulling or winding the crown; changing the strap by its levers.

## Measures

2,497 lines in 17 files of code, 236 KB, and these notes. A drawn frame, shadows included: 323,000 triangles in 64 draw calls on the folding buckle,
321,000 to 333,000 in 56 to 58 on the pin buckle, 523,000 in 51 and 562,000 in 49 on the two bracelets (budget 850,000 and 300). Textures: 16 to 28, the
largest the dial's and the strap's at 4,096 pixels; phones get 2,048. A strap takes about 0.6 seconds to paint. The watch shows after about 2 seconds.

## Checks run on the finished watch

On ANGLE, NVIDIA GeForce RTX 5090, OpenGL ES 3.2, window 1440 by 900 at scale 2, clock at 10:08:30 on 26 November 2026.

- The six views of all twelve versions, and at night and in the display case for the steel strap, steel bracelet and gold ones: strict, exit 0, no
  warnings. The 19 close-ups below, on the strap, the bracelet and in gold, and the case half over and fully turned: the same.
- `checkDims`, `checkFlip`, the strap's check and the bracelet's: nothing. Each was seen to fail when a figure was spoiled on purpose.
- The case never comes nearer than 0.4 mm to the carriage on its whole way round.
- The front against the maker's own at one scale: the twelve numerals lie within 0.04 mm of theirs and are 1.85 to 1.92 mm tall against 1.90 to 1.95.
- By real pointer events: a tap slides, turns and seats the case, a second brings it back, a tap in mid-way holds it, V does the same, a drag or a tap
  beside it does nothing; six versions three times round with nothing left in memory; a version changed while the case is open.
- WebKit with an iPhone 15's profile: loads in about 2 seconds, and a tap turns the case over and back.
- Skin depth on every band: at 160, 193 and 215 mm the deepest is the bracelet, 0.284 mm at 215 (limit 0.29); on the smaller arm at 125 and 150 mm the
  carriage, 0.25. Lying in either hand, dial up or turned over: 0.05 mm at most.
- No polished part goes black in the six views, in the studio light or the display case, on the strap and on the bracelet.
- The leathers against the maker's flat pictures, in the display case: the middle tone of each lies within 12 levels a channel (blue
  11, red 9, carmine 7, black 5, grey 9, taupe 4, ostrich 12), but for the green, which has 20 levels too much red. The lightest tones differ more: the
  maker's pictures are lit flat, ours by lamps. Creases follow the same pictures.
- The bracelet by the kit's own `checkBand` and its own limits: wander 0.016 of the thickness, steps 0.004, rows 0.014 (limits 0.10, 0.05 and 0.04).
- On the wrist in the evening the metal darkens with the room. It glowed at first: the light drawn into it took the evening for the display case.
- The GMT-Master II before and after: 736,705 triangles, 253 draw calls.

Close-up cameras (azimuth, elevation, distance, point looked at): dial 0,0,50,0,0,2; name 0,-8,32,0,3,2; numerals -18,22,32,-5,-5,2; hands
22,25,32,0,1,2; edge 30,-30,34,6,-8,2; low 20,-55,55,0,0,2; crown 90,6,32,12,0,0; ridges 25,35,34,4,11,1; lug 32,32,38,7,15,0; flank
90,2,60,8,0,-1; strap 18,36,46,0,24,-6; buckle 180,-10,56,0,0,-46; lining 75,-12,52,0,22,-22; stamps 212,0,44,0,2,-4; stamps-low
206,-8,38,0,-6,-4; edge-side 60,55,44,8,14,0. With `&flip=45e-2`: open-half 28,24,64,4,0,2; perlage 8,30,42,0,2,-1; wall -12,-28,36,0,10,-1.

## Not checked

Frame rate; Firefox; a real phone or Safari.
