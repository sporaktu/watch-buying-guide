# Doxa Sub 300 Aquamarine: notes on the 3D model

Built by Claude Opus 5.6 on branch `sporaktu/doxa-sub-300-teal`. Research, every source and every figure's mark:
`research/watch3d/doxa-sub-300-aquamarine.md`. The numbers the parts share: `dims.js`. The lettering: `glyphs.js`.

## Which watch

- Doxa Sub 300 Aquamarine, ref. 821.10.241.10: turquoise dial, 42.5 mm steel cushion case, domed crystal, on the steel
  beads-of-rice bracelet. It is the plain steel Sub 300 whose dial is closest to teal. The Sea Emerald is a dark green
  with gold hands; the other turquoise Doxas are the Sub 300T, the Sub 300 Carbon and other families.

## What differs from the task

- The task said the depth scale is orange. On the Aquamarine it is turquoise, like the dial; orange belongs to the
  orange-dialled Professional. The scale counts metres.
- The case back is closed steel, so there is no movement to build. It carries a sailing boat, engraved.
- The fish on the crown is turquoise on this watch, not orange. On the clasp it is engraved in line, without colour.

## How it was built

- One model wrote every part; cheap runners did the web searches and picture downloads before the pause for an
  overheating PC. The second dispatch asked for no helpers.
- The first agent stopped at a usage limit with the shapes finished. A second one of the same model merged main, settled
  the display-case light, tested the bezel in the browser and made the final checks.
- Shapes were checked with a small previewer that needs no browser and laid over Doxa's front picture at one scale.
- Nothing in `site/watch3d/kit/` was changed.

## What is modelled

- **Case:** the cushion outline as two long arcs, a brushed conical top, polished flanks and lug ends, the cut the crown
  stands in, and the wall between the lugs.
- **Crown:** fluted, a domed polished end with Doxa's jumping fish filled in turquoise.
- **Bezel:** turns one way (drag its edge). Thirty toothed lands with full-height cuts between them, a smooth skirt, a
  black groove, the depth scale outside it in turquoise and the minutes inside it in black.
- **Crystal:** the tall straight wall and the dome. The band of dial colour seen round the dial from the front, and the
  pale ring inside it, are drawn (see Tricks).
- **Dial:** turquoise, raised indexes of two black bars with a lume bar between, minute track, crosshair, framed date
  with its lume dot, all print.
- **Hands:** the small hour hand, the broad minute hand, the seconds hand with its square lume frame, in matt black.
- **Bracelet:** end links with five tongues, nine edge links a half, brushed, and five rows of polished beads, half a
  link out of step. The taper is all in the first links, as on the real one. Pin holes in the last links.
- **Clasp:** bowed brushed cover with the fish in line, the safety lock with DOXA and its V-shaped edge, four holes in the
  side, the folded blades inside.
- **Back:** a cone with six slots, the wording ring, and the medal with the boat and DOXA.

## Wording on the watch

- Dial: DOXA, automatic, SUB 300, aquamarine, SWISS MADE.
- Bezel outside: 60 55 50 45 40 35 30 25 20. Inside: 5 to 55 by fives.
- Back: DOXA SUB 300, 00000, PATENTED BEZEL 3505808, CERTIFIED CHRONOMETER, 30ATM, SWISS MADE; DOXA in the medal.
  00000 is the number on the pictured example.
- Crown: the fish. Clasp: DOXA and the fish. **Inside of the clasp: left plain**, no picture of it was found.

## Straps

One: the steel beads-of-rice bracelet the owner asked for. Doxa also sells the watch on turquoise rubber; not built.

## Behaviour

- Local time, eight beats a second, the day of the month in the window.
- The bezel turns anticlockwise only, in 120 clicks. Doxa publishes the direction, not the number of clicks. [E]
- The clasp does not open.

## Lume

| Part | Material | Colour | Source |
| --- | --- | --- | --- |
| Indexes, all three hands, the dot at the date | F.lume | green, `#18da74` | Time and Watches', Beans and Bezels' night pictures |
| The pip on the bezel | F.dot | faint, its own turquoise | the same pictures, of other dial colours |

The strength is 0.32 on the lume and 0.07 on the pip: higher, the glow clips on the screen and the green turns cyan.
The bezel's figures, the print and the date do not glow. The night pictures show the orange, black and silver dials; none
of the Aquamarine was found.

## Tricks, stated

- The crystal here does not bend light, so the dial sits about 1.2 mm above where it must be, at the depth it is seen at.
- The strip of dial colour with white blocks that the crystal's wall shows from the front is painted on a ring.
- The boat, the wording on the back and both engravings on the clasp are drawn on maps whose surface is tilted to look
  cut; the metal under them is smooth.
- Dark sheets inside the bracelet stop daylight showing between beads.

## Light

- In the studio light the polished steel mirrors a pale room of this watch's own (`room.js`), as on the SeaQ. The kit's
  studio is dark with a few lamps, and the beads, flanks and link sides, all broad mirrors, went navy or black in it.
  The dark line that room draws down each bead is mid grey for the flanks, the bezel's skirt and the link sides: on a broad
  face it became a black band.
- The crystal mirrors a second, nearly dark room with one tall window. The studio's lamps bleached the tall dome white
  from every low view. A faint grey tint on its wall lets the glass be told from air on the pale page.
- The dial, the bezel's print and the enamel take less of the room than the kit gives (0.4), or the turquoise goes neon.
- In the display case the same parts use the case's lamps. Tags: the flanks, the bezel's skirt and outer ring, link sides,
  dial, print, enamel and the crown's dome take the soft room, because in the sharp one the flanks and skirt went black and
  the lamps burned out the depth figures. The beads keep the sharp room, half as strong again.
- The crystal's own shell mirrors almost nothing there, so no lamp lies over the date. A second thin shell carries only the
  dome's glint, so that the glass shows against black from the side.
- Nothing is changed for the wrist view, which lights every watch by its own picture.

## Estimates

- The clasp's height and bow, the drape of the bracelet, the heights of the hands and the
  apex of the crystal. No side-on picture of the whole watch and no manual were found.
- Which half of the bracelet carries the lock is not known; it is drawn on the 12 o'clock half.

## Known faults

- The crystal does not bend light. At a low angle the real dome shows the dial's edge twice and swollen; here it does not.
- The strip of dial colour on the crystal's wall is painted, so it does not slide as the watch turns.
- No picture of the clasp from inside was found: its blades are plain, and any engraving there is missing.
- The bezel's click count and the wetsuit extension's look are not confirmed. The extension is not modelled.
- On Doxa's front picture the upper half of the bracelet is 4 to 6% narrower than here (see Measures).
- At 10:08 the hour hand covers part of DOXA and "automatic", as it does on the real watch.

## Not done

- The turquoise rubber strap, the open clasp, the setting of the time by the crown.

## Measures

1,432 lines in 13 files. 690,952 triangles, 92 draw calls, 58 geometries, 20 textures by day, no warnings. Built
triangles by part, before shadows: bracelet 260,444, bezel 51,784, case 33,170, clasp 18,044, back 2,740, dial 2,156,
hands 800. Bracelet: 18 pieces on 38 pins, 165 mm round, 22.84 mm wide at the case and 19.84 at the clasp; no joint turns
more than 14.2 degrees.

The front drawn without perspective beside Doxa's front picture, each as a share of the black groove's radius:

| Measured | Doxa | Model | Difference |
|---|---|---|---|
| Case, half width at 9 | 1.312 | 1.313 | 0.0% |
| Case at the four corners | 1.374 to 1.473 | 1.379 to 1.463 | -0.9 to +0.8% |
| Crown's end | 1.462 | 1.458 | -0.3% |
| Dial at the pale ring | 0.755 | 0.764 | +1.1% |
| Turquoise, outer edge | 0.850 | 0.864 | +1.7% |
| Case, 21 mm above and below the middle | 0.821, 0.869 | 0.851, 0.850 | +3.7, -2.2% |
| Bracelet above, first and second link | 0.671, 0.627 | 0.696, 0.663 | +3.7, +5.7% |

The last two rows are over 3%. Doxa's own case is 6% wider at the bottom than at the top in that picture, so it was taken
with some perspective; the mean of the two is 0.6% from the model. The bracelet falls away from the camera there.

## Checks run on the finished watch

On 2026-12-22, Chromium 1440 x 900 at 2 device pixels, NVIDIA RTX 5090 (OpenGL ES 3.2 through ANGLE), clock 10:08:30:

- Strict six views in the classic light and at night: exit 0, no warnings, nothing in the console. The six also in the
  display case. No broad polished face is black in either light.
- Close-ups in both lights (azimuth, height, distance, target): dial 0,0,46,0,0,6; crown 60,14,44,20,0,3; lug
  40,25,60,12,20,0; side 90,2,60,0,-24,-6; beads 14,30,50,2,28,-2; medal 143,6,80,0,0,-2; tip -35,38,80,0,0,4; lock
  180,-4,70,0,4,-54; low 0,-72,120,0,-10,0; three to set beside the maker's: 0,0,150,0,0,4, 33,33,190,0,-4,-6 and
  90,40,150,0,0,-4. The dial, side, medal and the last three were not taken in the display case.
- A real pointer on the bezel's edge, live clock: a drag anticlockwise turned it 30 degrees, the same drag back did nothing,
  one press turned it 6 degrees, a drag from the dial left it alone. All six views answer. 61 frames a second in a window of
  1000 x 1000.
- Wrist view at 193 mm: wearer, 35 cm, above and side, console empty.
- `checkDims()` empty and the bracelet's loop check passes; both were seen to fail on wrong numbers.
- `tools/data.mjs --check` and `tools/embeds.mjs --check` pass. In the flat stills' list only this watch's entry is new.
- On screen after 1.3 s in full view, console empty. The flat dial with and without WebGL: console empty.
- The GMT-Master II draws the same as before this watch was added: 736,705 triangles, 253 draw calls.

## Not checked

Firefox, Safari, a phone. The date changing at midnight while the page is open.
