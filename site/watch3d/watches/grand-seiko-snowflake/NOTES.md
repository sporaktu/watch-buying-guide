# Grand Seiko Snowflake SBGA211: notes on the 3D model

Built by Claude Opus 5.6 on branch `sporaktu/gs-snowflake`. Research, every source and every figure's mark:
`research/watch3d/grand-seiko-snowflake.md`. The numbers the parts use: `dims.js` (head) and `band.js` (bracelet).

## Which watch

- Grand Seiko SBGA211, the "Snowflake": High-Intensity Titanium case and bracelet, 41.0 mm across, 49.0 lug to lug, 12.5
  thick, white snow dial, Spring Drive calibre 9R65, glass back. On Grand Seiko's US site the page's address says
  `sbga211g` and its heading says SBGA211; the address without the G does not exist there.
- The current dial says "Grand Seiko" under an applied GS. The older SBGA011, with SEIKO at 12, is another watch.

## What differs from the task

- The power-reserve hand is read from Seiko's own manual: it points down and left (about 8 o'clock) when full and straight
  up when empty. There are no words or numbers on the scale.
- The dial is not painted: Grand Seiko says the white comes from a special silver plating.
- The seconds hand is tempered steel, blued by heat.

## How it was built

- Lead: Claude Opus 5.6, extra-high effort (figures, snow, dial, hands, finishes, lettering, checks, commits). Builders:
  three Claude Opus 5.6 agents (case, bezel and crystal; movement and back; bracelet and clasp). Research runners: Claude
  Haiku 5.5. The first lead stopped at a usage limit; a second Claude Opus 5.6 run finished it from the files.
- The flat face is `Snow-textured dial` in `site/dials.js`, drawn after this watch long before the model. Its still is baked
  from the model.
- `dims.js` and `band.js` were written first and every part reads its sizes from them. Where a builder needed a size they do
  not hold, it is marked NOT IN DIMS in that file with its source.

## What is modelled

- `case.js`: brushed tops, mirror-polished shoulders and flanks (the Zaratsu planes), the stepped ring between the lugs,
  drilled lug holes, spring bars, the screw-down crown with its raised GS.
- `bezel.js`: polished cone, the inner ring, the dual-curved crystal.
- `dial.js` with `snow.js`: the snow plate, print, applied GS and markers, date frame and ring, the sunk power-reserve fan
  with its ribs, grooves, two blocks and hand.
- `hands.js`: dauphine hour and minute hands with flat tops and bevels, the blue seconds hand and its bright cap.
- `movement.js`: striped bridge, outer arc bridge, glide wheel under its cock, jewels in gold settings, ratchet wheel and
  click, rotor on its bearing. `back.js`: engraved ring, ribbed groove, six notches, glass.
- `bracelet.js` and `clasp.js`: six full links and a short one on each half, end links, folding clasp with two buttons.

### The snow

`snow.js` works out heights in mm from one seed: soft swells, low scalloped ledges 1.5 to 2 mm apart, fine upright fibres
1 to 2 mm long and about 0.19 mm apart, a few short crinkles that rise to the right, and the fine tooth of the silver plating.
The plate itself is bent by the swells; the finer layers reach the light through a normal map made from the same heights, and
a second map holds how much sky each hollow sees. The layers were set beside the maker's front picture, the same patch of dial
at the same scale and under the same light: on a patch clear of hands
and markers the shading varies by 0.038 here and 0.035 there. It is this model's own pattern: the
real dial is stamped, and no photograph was used as a texture. The plate is lifted a little in the display case, whose dim, warm
light would turn it grey.

## Wording on the watch

- Dial: GS (applied), Grand Seiko (raised print), SPRING DRIVE (navy), and along the lower edge JAPAN 9R65-0BL0 T 2.
- Crown: GS, upright with the dial up. Clasp: GS, raised in a sunk panel, its tops towards 6. So it stands on its head in the
  Back and Clasp views, where 12 is up. That is how the real one lies: Monochrome's picture of the clasp shows the movement
  behind it, with the gold settings on the 12 o'clock side, and the letters' tops point the other way.
- Back ring: WATER RESIST.10BAR, TITANIUM, 9R65-0AE0, A4 in a box, the horseshoe mark for magnetic resistance, MADE IN
  JAPAN J.
- **The serial number is left off.** The pictures show single owners' watches, and a made-up number would be invented text.
- Movement: SEIKO TIME CORP. 2, THIRTY JEWELS and 9R65A JAPAN on the bridges; GS and Grand Seiko on the rotor.
- **No gold lion on the back.** One press picture shows it, but that watch carries another dial code (9R65-0DG0).
- Inside of the clasp: left plain. No picture of it was found.

## Behaviour

- Local time, and the day of the month in the window.
- The seconds hand glides. Its angle follows the time to the millisecond, so there is no beat to see: one picture frame
  turns it about a tenth of a degree.
- The rotor hangs: turn the watch over and its heavy side swings down. Press the back to spin it. What is pressed is an unseen
  disc over the back, met from behind only: the stage asks only the pressable parts whether the pointer meets them, so with
  the movement itself a drag begun on the dial spun the rotor. A press on the clasp or the bracelet in front of it does nothing.

## Lume

None. Nothing on this watch glows, so the night view shows it dark.

## Straps

None. The watch is sold on its titanium bracelet, and that is the only one built.

## Light

`about.light` is not set: the page's lamps are unchanged in both lights. What the materials do with them:

- Snow: under a lamp, white snow runs far past what a screen can show and its relief goes with it. Its shader lets the
  brightest part climb slowly instead of cutting it off, and puts back the relief that this squeezes out, worked out from the
  angle between each grain and the key lamp. So the dial keeps its relief as the watch turns. Most of the lamps' warm tint is
  taken off. In the display case the shading is also drawn out about its usual brightness. The floor of the power reserve
  is treated the same way.
- On the wrist (W key) the room is far dimmer than the studio, and the snow, whose own colour is a mid grey, came out grey
  beside the other white dials. There its light is raised 1.7 times (`WRIST` in
  `dial.js`), by day and at dusk. Pictures at 1.5 and 1.9 both read white with the snow still
  showing; by 2.3 the snow washed out.
- Titanium and rhodium: the lamps' tint is taken off, and titanium is given its own, a little warmer than steel. In the case, whose room is
  nearly black between the lamps, a polished flat stops at dark grey.

## Tricks, stated

- The snow's fine relief is a normal map, not geometry; its slopes are drawn 2.7 times as steep as the
  heights, so the relief shows on a screen as it does in the maker's picture.
- The crystal is two see-through shells that only add light.
- The mirror-polished titanium, the brushing and the bright markers reflect a pale room of this watch's own in the ordinary
  light, so no polished face goes black. The display case puts its own room in.
- The glide wheel turns eight times a second on the real watch. Its arms fade while it runs, as they do to the eye.
- The power-reserve hand stands just under full. It does not run down.

## Estimates

- Not on any picture found: the crystal's thickness, the depth of the date ring, the movement's thickness and the heights of
  its bridges, the underside of the end links, the folding blades inside the clasp.
- Heights on the dial come from parallax between two pictures: about 0.1 mm either way.
- The bracelet's length adds to about 190 mm; the maker says 193.
- The snow's heights are not measured. They were set until the shading matched.
- On the back: every step in height between layers of the movement, the depth of the notch floors, the way the glide wheel
  turns, and the small wheel and copper coil at the right edge, which rest mainly on the maker's one picture.
- On the bracelet: the line where the end link meets the first link, judged by eye, and the depth of the clasp cover's walls.

## Known faults

- Display case, back: where the polished ring mirrors a lamp, a few of its letters fade in the glare. The lamps drift, so
  the spot moves.
- The back ring's letters are darker than the grey of the photographs, so that they can be read in the display case.
- The movement's screw heads are fine satin with polished edges. The real ones are mirror polished; flat mirrors that small
  went nearly black in the display case.
- The two jewels in gold settings are rounder than the real ones.
- Display case, bracelet: the round pin ends show small dots of light.
- The bracelet's outline was compared with three-quarter pictures and close-ups. No true side-on picture of it was found.

## Not done

- The clasp does not open and the crown does not pull out. Only the rotor can be pressed.
- The serial number (see Wording).

## Proportions checked on the maker's front picture

The maker's head picture (1050 x 936, tilted 14.5 degrees about the 3-9 axis, case 613 px wide) with this model's sizes from
`dims.js` projected onto it at the same tilt. Every point fell on its part. The largest miss was 5 px, 0.8% of the case's
width, at the upper lug tip; the projection leaves out the picture's perspective.

- Case at 3 and 9, bezel at 3, 6, 9 and 12, end of the crown, lug tips up and down.
- Markers at 12, 6 and 9, outer and inner ends; date frame, left and right.
- GS, both ends of Grand Seiko and of SPRING DRIVE, the pivot of the power-reserve hand.

## Measures

- 2,813 lines in 15 files. 845,486 triangles (budget 850,000), 113 draw calls, 70 geometries, 11 textures.
- Triangles by part: bracelet 153,592, case 62,122 (crown 11,050 of it), bezel and crystal 29,760. The snow plate, the
  movement and the clasp hold most of the rest.
- Bracelet band (`checkBand`, in thicknesses of the link): wander 0.015 (limit 0.10), step 0.010 (0.05), rows apart 0.008 (0.04).

## Checks run on the finished watch

Pictures and page checks on commit b2f74825; only these notes changed after it. Renderer: ANGLE (NVIDIA GeForce RTX 5090, OpenGL ES 3.2),
window 1440 x 900, clock 10:08:30 on 26 November 2026, zone Asia/Tokyo.

- Six views (`tools/watch3d-shots.sh --scale 2`) in the display case, in the studio's light and at night: all 0 warnings.
- Close-ups with the cameras below, in both lights; on the wrist (wearer, above, side) by day, and at dusk (wearer, above).
- `tools/watch3d-console.mjs`, by day and at night: the watch showed after 2.6 s and 2.7 s on a busy PC, no messages.
- Press: the glass back spins the rotor; a press on the dial or the clasp does nothing.
- Glide: 183 frames in 3 s, 6.000 degrees a second, no frame where the hand stood still.
- `checkDims()` finds nothing, and does find a wrong lug to lug when one figure is spoiled. `tools/watch3d-loopcheck.mjs` passes, and
  fails with the clasp's cover made 25.0 long.
- Flat dial, with the lit renderer and with `gl=0`: no messages. The still was baked again and came out the same, byte for byte.
- `node tools/data.mjs --check` and `node tools/embeds.mjs --check` pass.
- The GMT-Master II was shot again as a control: six views, 0 warnings, 736,705 triangles and 253 draw calls, the same as before. About 1% of its picture differs from an older set, taken before several kit changes on main. This branch changes nothing in the kit or in that watch; of the tools, only `tools/embeds.mjs`.

Close-up cameras (`az,el,dist,x,y,z`): dialfront 0,0,62,0,0,4; snow -30,30,31,-6,3,4; tip 20,-50,34,4,3,5; lug
30,-20,40,12,-20,2; crown 70,15,45,22,0,3.3; links 60,20,60,8,30,-8; threelinks 90,0,45,8,30,-12. With
`parts=case,bezel,dial,movement,back`, so that the clasp is out of the way: back 180,0,75,0,0,0; rotor 180,0,36,0,-8,-1.3; tilt
205,25,75,0,0,0.

## Not checked

- Firefox, Safari, a phone, and the frame rate on a slow graphics card.
