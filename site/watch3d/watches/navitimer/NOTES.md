# Breitling Navitimer B01 Chronograph 41, blue and cream: notes

Two parts. The first covers the head and the bracelet, rebuilt on 2026-12-21 on branch `sporaktu/navitimer-rework`
because the watch looked flat, and finished on 2026-12-22 with the real clasp, polished steel that stays light, and the
case back's outline. The second, "The movement behind the back", is the notes of 2026-12-10 on the calibre and the case
back's wording, which this rework left alone.

# The rework of 2026-12-21

## Which watch

A steel Navitimer B01 Chronograph 41 of the 2022 generation, deep blue with cream sub-dials and a cream slide rule
ring. **Breitling does not make that one in 41 mm steel, as far as we could find.** The colours were the owner's brief
for the first build, so they stay; the shapes, sizes and lettering are read off Breitling's picture of the plain blue
41 (AB0139241C1A1, whose sub-dials and ring are black). `research/watch3d/navitimer.md` has the table of real
versions, every source, and every figure with its mark (maker, press, measured, estimate).

## Why it looked flat

Seen beside the photographs, in order of how much each one cost:

1. **Everything on the dial lay in one plane.** The sub-dials were 0.28 mm deep on one level, the slide rule ring was
   a flat washer level with the dial, and the dial plate cast no shadow, so nothing ever fell into the sub-dials.
2. **The cream was twice as wide as it should be.** The fixed scale was printed black on cream. On every real
   pale-ringed Navitimer it is white on the dial's own colour, and only the outer ring is pale.
3. **Nothing told a hollow from a surface.** The room's light reaches the floor of a hole as easily as its rim,
   because reflected light in this renderer ignores what stands in the way.
4. **The applied parts were flat strips.** Bars, hands and wings had level tops, so each one reflected a single tone.
5. **The bezel was a string of round beads.** The real one is a polished ring with 56 satin scallops cut into it.
6. **The lugs had no bevel.** The broad polished bevel beside the brushed flank is what gives the real case its edge.

## What changed

- `dial.js`, new: the blue plate has a rolled edge and casts shadows; the ring climbs outward at about 14 degrees with
  a dark gap at its foot; each sub-dial is cut on two levels, a smooth track and a grooved middle; the date opening is
  cut through both, with walls. Hollows are darkened toward their walls (see Tricks).
- `applied.js`, new: ridged bars with a block of lume at the outer end, and the pierced wings.
- `hands.js`, new shapes: roof-shaped hour and minute hands with the lume set into them, on low hubs that
  sit one on another; the red needle with a steel hub and arrow; steel sub-dial hands. The clock and
  stopwatch are as they were.
- `case.js`, new: lugs with a ridge, a polished bevel and a brushed flank; the scalloped bezel; the crystal's body and
  edge; a crown with 24 pointed teeth and a raised script B; pushers with a collar.
- `numerals.js`, new: the watch's own wide, square-shouldered figures.
- `dims.js`: new figures, and `checkDims()`, which puts a line in the report's warnings when parts would collide.
- `bracelet.js`, new: links 8 mm long and curved along their length, where the first build had flat 3 mm ones. The three
  polished rows sit half a link out of step with the four brushed ones, and the end link's polished fingers hold the
  first pin. Slotted screws show on the crown side only, because no picture shows the other flank clearly. Seven
  brushed links a half, as on Breitling's rolled-up picture.
- The butterfly clasp, measured on Fratello's and aBlogtoWatch's pictures, each laid straight on a millimetre grid: the
  two outer rows run on as bars to a seam in the middle, and a polished plate, 8.9 mm along the bracelet and 12.1
  across, stands over the five inner rows with the script B engraved in it, its top toward the crown. Two brushed release
  buttons on the flanks, polished blades underneath.
- `emblem.js`, new: the script B as two pen strokes, for the clasp (engraved) and the crown (raised).
- `finish.js`, new: polished steel that never goes black in the display case (see Tricks).
- `back.js`: the ring has the real back's twelve flats, where it had six notches, and the two small jets near 5 o'clock.
  `movement.js`: untouched.

## Wording on the watch

BREITLING, 1884, NAVITIMER, MPH, KM, NAUT., STAT., SWISS, MADE: all printed, spelled and placed as in Breitling's front
picture. The wings carry no letters. The crown carries the script B, set with its top toward 12 (a real crown stops at
any angle), and the clasp's plate the same letter, engraved. The real clasp also has BREITLING on a blade that shows only
when it is open; this clasp does not open, so that is left off. The case back is described in the second part.

## Behaviour

Unchanged: the hands follow the clock at eight beats a second, the upper pusher starts and stops the stopwatch, the
lower one resets it, and the date follows the calendar. The bezel and the crown do not turn.

## Lume

| Part | Material | Colour | Strength |
|---|---|---|---|
| Blocks at the ends of the hour bars, and at 3, 6 and 9 | `M.lume` | `#a8f5b0` | 0.6 |
| Strips in the hour and minute hands | `M.lume` | `#a8f5b0` | 0.6 |

Nothing else glows. The sources are under "Night view: the lume" in the second part; the shape of the lume on the
bars changed with the rework (a block at the outer end, not a strip along the bar).

## Tricks, stated

- **Painted shade in the hollows.** The dial's surface sheet carries, in its red channel, how much of the room each
  spot can see (`aoMap`). It is painted, not worked out: darker toward the walls of the sub-dials, at the foot of the
  ring, and round the feet of the bars and wings. It dims only the room's light; the shadows of the key lamp are real.
- **A shade plane in the date window,** dark along the edges, stands for the shadow of the opening's walls on the disc.
- **The crystal is three shells,** and its body is a painted shader that shows only from the side. Both glass shells
  have a ceiling on how bright a reflection may get, so that glare cannot wash the dial out.
- **The steel on the dial takes the display case at 1.6 times its strength** (`dialSteel` in `applied.js`). A flat facet
  shows one spot of the room, and most of that room is dark, so bars and hands went grey where the photographs show
  them bright. The original light is not changed by it.
- **Broad polished faces take no cast shadow** (bezel ring, lug tops and bevels, polished links). A mirror shows none,
  and the steps of the shadow map showed on them.
- **The hands' faces fall by 13 degrees.** At 22 the minute hand's left face threw the main lamp straight at the front
  view at ten past ten, and the whole hand went white.
- **Polished steel has a dim room of its own in the display case** (`finish.js`). A flat polished face shows one small
  patch of the room, and the case is a dark room with small lamps, so the polished links, the crown's cap and the ends of
  the pushers read 18 to 25 of 255, against 11 for the page behind them. Under the case's lamps they now also reflect slow
  bands of grey. It follows the lamps down at night, and is off in the original light and on the wrist.
- **The clasp's B is laid on the plate, not cut into it:** a frosted floor between two dark edges whose normals lean in.
- **The plate is flat but its normals fan out by 4 degrees,** so that light runs over it instead of filling it at once.
- **The dark fillers between the rows are in short pieces that share no corner,** so the wrist view can tell link from
  link. Joined up, they made it take the bracelet for a strap and stretch it.
- **The lugs' polished faces swell by 0.05 to 0.07 mm,** so that a reflection runs along them.
- **The slide rule ring has a quarter of a normal sheen.** At 4 o'clock it climbs toward the main lamp, and at full
  strength the shine turned the black figures from 13 to 17 grey (ink 88 of 255 in the display case, now 52).
- **The date's figures are 1.72 mm high,** a little smaller than the 2.0 mm in Breitling's picture.

## Estimates

The slope of the ring, all heights (sub-dials 0.22 and 0.42 mm deep, bars 0.64 high, the stack of hands), the depth of
the crystal's edge, and how much lower the grooved middle of a sub-dial lies than its track. No source gives them. They
were chosen from slanted press pictures. The cream is warmer than the real silver-white. On the clasp: how far the plate
stands over the rows (0.3 mm), the rounding of its edge, and the shape of the blades underneath.

## Measures

| | Before | After |
|---|---|---|
| Triangles, as the page reports them (shadow passes counted) | 422,565 | 631,173 |
| Draw calls | 339 | 140 |
| Geometries, textures | 160, 20 | 99, 20 |
| Build and first compile on this PC's graphics card | 1.6 s | 1.9 s |
| Bracelet meshes | 98 | 7 |

The bracelet and clasp are 194,420 of the triangles, counted once. The code is twelve files and 2,609 lines, the back and
the movement among them. In the display case there are seven more textures, the room's.

## Checks run on the finished watch

On the graphics card (ANGLE, NVIDIA RTX 5090; the renderer string was read in every run), 720 by 720 at 2 device
pixels a pixel, clock frozen at 10:08:30 on 26 November 2026, zone Asia/Tokyo.

- **34 pictures from one list of cameras, before and after:** six views, eleven close-ups, a turn in six steps, ten
  views in the original light and one at night; seven more close-ups after, of the clasp and the case back among others. No console error, no warning in the report.
- **Beside Breitling's front picture,** half and half at one scale: sub-dials, bars, scales, hands, wings, crown and
  pushers meet at the seam. The crown's end is at 23.12 mm against 23.26, the bracelet's half width 26 mm down is 10.2
  against 10.4.
- **Beside the Ranger, Pelagos 39, Datejust 36 and Oyster Perpetual 41 (Opus)** at the same cameras.
- **On the kit as it stands,** with the display case as the default light (#88) and the brushed steel that mirrors the
  room (#92): looked at in both lights and at night. The one copy of the kit's steel here, for the bezel's scallops,
  keeps the kit's values.
- **The stopwatch, with a real mouse on the running watch:** the red hand runs; the upper pusher stops it and starts
  it again; the lower one sends it to 12. 60 frames a second, no error.
- **Every part's geometry, in node:** no broken or zero-area triangle in the head; rays from the front meet no face
  from behind but 11 on the two-sided bezel joints. The same check failed first, on a bezel top that was inside out.
- **Dimension checks** (`checkDims`): none fails as shipped; spoiling a figure by 3 mm is caught for 18 of the 34.
- **Bracelet loop** (`tools/watch3d-loopcheck.mjs`): passes, 30 pins, 28 links, 129.5 mm, largest joint turn 17.8
  degrees; with three links a half it fails, as it should. The kit's `checkBand` finds no fault in the links as placed:
  ripple 0.041 (limit 0.10), step 0.019 (0.05), mismatch 0.036 (0.04). It is not part of the build.
- **Polished faces in the display case,** measured in boxes on the six views (0 to 255; the page behind is 11). The clasp
  view's lower polished rows read 67 at their darkest tenth, where they read 18 to 25 before `finish.js`; the clasp's
  plate 141, the crown's cap 73, the pushers' ends 114.
- **Flat still:** baked by the site's tool in the software renderer, for this watch only; every other entry is as it was.
  Baked again on the finished watch: the same file, byte for byte.
- **On the real page, with the site's own tools:** `tools/watch3d-shots.sh` exits 0 with no warning in any view, in
  the display case (`--query light=case`) and in the original light; `tools/watch3d-console.mjs` passes with the clock
  running.
- **On the wrist** (`?wrist=1`, 193 mm): the bracelet closes round it at all three camera stops, and the view
  counts it link by link: five links added, each drawn out by 2.4 per cent, because the loop is built 35.8 mm short of
  that wrist. The clasp keeps its size. Going back to the front view brings back the same picture, pixel for pixel.
- **The flat dial** with and without WebGL (`&gl=0`), in the software renderer: nothing in the console. Run on
  the final still.

## Not checked

- **Other machines.** Phones, touch, slow graphics cards, and browsers other than Chromium.
- **The heights against a real watch.** Everything under Estimates was judged from pictures.
- **The left flank of the bracelet and the clasp's folded blades** against a photograph: none shows them shut.

# The movement behind the back (2026-12-10)

These notes cover the case back and the Manufacture Calibre B01 that shows through it, built on 2026-12-10 on
branch `sporaktu/movements-fable`. The first build of the rest of the watch is described in `docs/watch3d-lessons.md`,
written by the agent that built it.

## What changed

- `movement.js` (new) builds the calibre as real geometry. It replaces a flat picture of a movement that was
  decoration only.
- `back.js` now carries the wording of the real case back and holds the movement behind the glass.
- `index.js` passes the stopwatch to the back, so the chronograph parts follow the pushers.
- The finishes (perlage, Geneva stripes, graining, sunburst), the small parts (plates with bevelled edges, wheels,
  jewels, screws, column wheel, hairspring) and the motion helpers (beat, rotor) are in the new kit file
  `site/watch3d/kit/finishes.js`, shared with the Portugieser. No other kit file changed.

## Sources for the calibre

Looked up by a Sonnet agent; the pictures were read by me.

- **Layout, the main reference:** Breitling's own straight-on picture of the AB0139's back (2048 pixels, a
  rendering, not a photograph), from
  <https://www.breitling.com/us-en/watches/navitimer/navitimer-b01-chronograph-41-my22/AB0139211G1P1/>. Every
  outline in `movement.js` is a position measured on it in pixels and turned into millimetres (`px()`; 495 pixels
  is the window's radius).
- **Real photographs of the same back and rotor** (AB0138, the 43 mm watch):
  <https://www.ablogtowatch.com/hands-on-breitling-navitimer-b01-chronograph-43-watch/>, the straight-on back and
  the macro of the balance and bridge. Used for the colours of the metals, the gilt balance, the gold setting on
  the balance cock, the steel regulator and "BREITLING" on the cock's foot.
- **The movement stripped down** (2020 watch, same calibre):
  <https://www.thenakedwatchmaker.com/decon-breitling-navitimer-01>. Used for the column wheel (six pillars, a
  two-slot screw) and for what lies under the rotor.
- **Figures:** 47 jewels, 28,800 beats an hour (4 Hz), about 70 hours, 30.0 mm across and 7.2 mm high, column
  wheel and vertical clutch, ball-bearing rotor winding both ways, an index regulator: Breitling's page above,
  <https://reference.grail-watch.com/movement/b01/>, <https://calibercorner.com/breitling-caliber-b01/>.
- **Not this watch:** pictures of the older B01 with a solid half-disc rotor (Caliber Corner, Beyond the Dial)
  were set aside. The 2022 Navitimer has the open rotor modelled here.

## What is modelled

- **Main plate** with perlage, and a dark ring round the movement.
- **The striped bridge** in its measured outline, with Geneva stripes 1.37 mm wide at 42 degrees, polished bevels,
  eight rubies set straight into it in polished sinks, two screws, and the gold-filled wording "SWISS MADE" and
  "FORTY SEVEN 47 JEWELS". The real bridge does not name the calibre, so neither does this one.
- **Chronograph work from 12 round to 8 o'clock:** a steel plate with the column wheel (six pillars) in its
  opening, a coupling lever and a hammer that rock, three still levers and springs, a darker grained floor under
  them, and the gilt chronograph wheel (84 teeth) that shows by the bridge.
- **Going train and escapement:** gilt wheels with crossings where they show; the escape wheel (20 club teeth), a
  pallet fork with two ruby pallets, and a small bridge with a gold-set stone.
- **Balance:** a gilt wheel with four arms, a flat blued hairspring of nine turns, and the balance cock with its
  foot along the rim, a gold shock setting with its ruby, a steel regulator and a gold stud holder. "BREITLING" is
  on the cock's foot.
- **Rotor:** the open rhodium-plated rotor with stripes, two arms with two slots each, "BREITLING" in gold inside
  a cartouche, and a dark grained outer weight lettered "CHRONOMETRE OFFICIELLEMENT CERTIFIE"; a knurled bearing
  race and a hub with three screws and a centre stone.
- **Screws** are polished steel, not blued: that is what the photographs show.
- **Case back ring:** "AB0139 · 3 BAR" at the top, "CERTIFIE CHRONOMETRE" on the right, "MANUFACTURE EN SUISSE" on
  the left, all with their tops inward, as on the real back.

## Finishes

None of the finishes is a picture. Each is worked out for every pixel from where the pixel lies on the part: which
way the grooves run there (this steers the stretched highlight a grained metal shows), how the surface tilts, and
a slight change of tone. They fade out before they become finer than a pixel, so they do not shimmer from far off.

- Perlage: spots 1 mm across at a pitch of 0.5 mm, each overlapping the one ground before it.
- Geneva stripes on the bridge and the rotor; fine circular graining on the wheels; straight graining on the
  chronograph plate; a sunburst on the rotor's hub.
- Bevels (anglage) are real geometry on every plate and bridge edge, polished.
- Engraving is cut into the finish and filled with gold.

## Motion

Measured by building the movement on its own in a page and ticking it by hand (the script is not in the repo; the
figures are in "Checks").

- The balance swings at 4 Hz through 270 degrees each way; the hairspring winds with it.
- The escape wheel advances half a tooth at each beat, and the pallet fork flips with it. The fourth wheel goes
  round once a minute in the same steps.
- The rotor hangs toward the bottom of the screen and swings there as the watch is turned (a damped pendulum).
- The chronograph: each press that takes effect turns the column wheel 20 degrees (a third of the way from one
  pillar to the next, so start, stop and reset make one pillar). The coupling lever drops while the stopwatch
  runs. The hammer lifts at the start and falls at the reset. The chronograph wheel turns once a minute with the
  centre seconds hand and flies back with it.
- With the clock frozen (`?time=`), everything stands still and the rotor hangs straight, so two shots match.

## Numbers

| | Before | After |
|---|---|---|
| Triangles, as the page reports them (shadow passes counted) | 394,401 | 422,537 |
| Draw calls | 311 | 339 |
| Geometries, textures | 132, 21 | 160, 20 |

Everything that stands still is merged into one mesh for each metal (plate, bridge, grained, steel, polished,
gold, gilt, ruby, shadow), so the jewels, screws and bevels cost a draw call per metal and not per part. Each
moving part is one small group.

## What is estimated

- **Heights.** No source gives the height of any bridge or wheel. The stack (plate at 0.1 mm, bridge top at 0.72,
  balance cock at 0.92, rotor to 1.33, glass at 1.66) was chosen to look right from the side.
- **Whatever the rotor or a bridge hides in Breitling's picture:** the lower left of the plate, the wheels under
  the rotor's weight, the far ends of the levers.
- **Perlage.** The photographs show perlage on the main plate where it is uncovered by the stripped-down
  movement. Its pitch and spot size are judged by eye. The upper plates on the left are straight-grained in
  Breitling's picture, and are grained here.
- **Stripe width and angle** are measured from Breitling's picture, which is a rendering.
- **Tooth counts** other than the escape wheel's 20 are chosen to suit the wheel's size.
- **The column wheel has six pillars** after the stripped-down movement. Breitling's picture of the back shows
  more; I took the photograph over the rendering.
- **How far the levers move** (2.6 and 3 degrees) is chosen so the move can be seen and nothing collides.
- **Colours of the metals** are matched by eye to the photographs.

## Where it falls short

- **No straight-on view.** The stage keeps the camera outside a box round the whole watch, bracelet loop
  included, and straight behind the watch the clasp is in the way. The stock back view is about 37 degrees off
  the back's axis and zooms no nearer than 3.5 times (47 mm). The nearest to straight on is from below
  (`cam=160,-25,52,0,0,-8`), so a side-by-side with the straight-on reference is a comparison at two angles.
- **Glare.** The stage's lamps are strong enough to bleach a finished plate white when it faces them, so the
  finishes keep only 45 percent of the lamps' own mirror image (`glare` in the kit file). From below, the studio's
  soft box still washes out part of the plate.
- **The first frame may stall.** The movement adds about ten variants of the shader, and the stage compiles them
  in the first frame. It was not timed. `renderer.compileAsync` in `kit/stage.js` would spread the work; that file
  is outside this branch.
- **Not every jewel.** 47 is the calibre's count; most are out of sight. The model shows the ones Breitling's
  picture shows: eight in the bridge, and those at the escapement, the balance, the chronograph plate, the block
  at 9 o'clock and the rotor's hub. It does not claim a count.
- **The serial number at 6 o'clock is left off,** because each watch has its own. The six notches the ring had here at
  first, and the missing wing mark, were put right on 2026-12-22 (first part).
- **The balance is plain:** no timing weights or poising marks on the rim, a flat hairspring, and the shock
  spring is a ring and not the real clover shape. The regulator is a collar and a pointer, without its scale.
- **The chronograph is a show, not a mechanism.** The vertical clutch is out of sight on the real watch and is
  not modelled; the levers move by set angles and are not driven by the column wheel's pillars; the minute and
  hour counting wheels are not there.
- **The rotor winds nothing** and does not feel the watch being shaken, only which way is down on the screen.
- **Steel parts mirror a studio, not a room.** Up close the polished bevels and screws are right, but broad
  polished levers show the studio's soft boxes as plain bands.
- **Lettering on the rotor's weight** is paler metal showing through a tint, not engraved and filled.

## Checks

Run on 2026-12-10 on the graphics card (ANGLE, NVIDIA RTX 5090; renderer string checked in each run), with main
at 40094ff merged in.

- **Six views** (`tools/watch3d-shots.sh`, frozen at 10:08:30): exit 0, no console message, 0 warnings.
- **Against main, six views:** hero 0 pixels differ, front 4 (largest difference 1), bracelet 0: unchanged. Side
  (1,227), back (17,744) and clasp (4,597) differ where the case back shows: the ring, its wording and the
  movement behind the glass. Main disagrees with itself on those same three views from one run to the next (1,221,
  2,335 and 456 pixels), because the old picture of a movement did not stand still.
- **A blank canvas, found and fixed.** In one load of three while the graphics card was nearly out of memory, the
  rotor's plate drew black: the canvas its lettering is painted on came back blank, and a blank sheet reads as one
  large engraving. The same fault had been drawing the case back's ring black in every shot on this machine, on
  main too (2,600 stroked arcs of graining on a canvas kept on the card). Both canvases are now drawn by the
  processor (`willReadFrequently`), as the Portugieser's already were. The ring now shows as the grained steel
  with dark wording that `back.js` always asked for, and fourteen loads in a row of the back view matched each
  other (at most 14 pixels differing, none by more than 8).
- **The other five watches against main:** all six views of each within the comparison tool's limits.
- **Motion, by number** (the movement built alone in a page and ticked by hand): balance 8 zero crossings a
  second (4 Hz), peak 270 degrees; escape wheel 72 degrees a second (20 teeth, half a tooth a beat); fourth wheel
  6 degrees a second; rotor at rest 0, and after the camera is rolled a quarter turn it swings and settles 90.0
  degrees round; column wheel 20 degrees for each of start, stop and reset; coupling lever 2.6 degrees up at
  rest, down while running; hammer 3 degrees, back at reset; chronograph wheel 60 degrees after 10 s, back to 0
  at reset; frozen clock: rotor at 0 and nothing moves.
- **Close-ups** at the back view zoomed 3.5 times from both sides and from below: looked at beside Breitling's
  picture and the photographs, no console message.
- **Code review** by a second agent of the kit file and `movement.js`: no serious defect; the fly-back of the
  chronograph wheel (it unwound every minute run, the hand goes the short way), folded bevels on screws under
  0.35 mm, and three faults in the kit's `plate()` and shader that nothing here set off were fixed.
- **Not done:** the pushers pressed with a real mouse on the live page (the motion check fed the movement the
  same `chrono` object the hands use); frame rate on a slow machine.

## Lettering, checked again 2026-12-10

Asked whether the engraving reads mirrored through the glass. It does not, and nothing was flipped. Each line was
compared with the back built on its own and drawn straight on from outside (no bracelet in the way), beside
Breitling's picture and the photographs:

- **Nothing is mirror writing.** Every line reads left to right when its letters are stood upright.
- **Much of it is upside down or on its side with 12 o'clock up, as on the watch.** "AB0139 · 3 BAR" at the top
  of the ring has its tops toward the centre, so it reads upside down from above; Breitling's own picture shows
  it so. "SWISS" and "FORTY SEVEN 47" run down the bridge's left side and "MADE" and "JEWELS" slope down to the
  right. On the rotor, "BREITLING" and the rim's "CHRONOMETRE OFFICIELLEMENT CERTIFIE" are upright only while the
  weight hangs at 6; turn the watch and they turn with it.
- **What was wrong: the bridge was too small for its lettering.** Its lower left edge ran through "FORTY SEVEN
  47" and stopped short of "JEWELS", so only "FORTY S" showed and "JEWELS" was missing; with "SWISS" and "MADE"
  half under the rotor's arm, the line read as fragments. The edge now runs just outside the lettering, as the
  photographs with the rotor turned away show, and all four lines are there.
- **"BREITLING" on the balance cock's foot** had the foot's screw over its first two letters. The screw is now at
  the far end of the foot and smaller, and the name is whole. It is still larger and nearer the rim than the
  macro photograph shows.
- **Checks:** six views exit 0 with no console message and 0 warnings (422,565 triangles, 339 draw calls, 160
  geometries, 20 textures). Against main: hero 29 pixels differ and front 27 (largest difference 2), side 2,
  bracelet 0; back 312, all on the case back where the bridge and cock changed; clasp 87, of which 65 are on the
  case back (largest difference 157, over that view's limit of 150 for this reason) and 22 are the page's
  heading behind the watch, none by more than 8. Back view at 3.5 times from both
  sides, from below and at mid distance: no console message.
- **Still true:** the page has no straight-on view of the back, so on the page the small bridge lettering is
  always seen at a slant and partly under the rotor's arm, as on the watch.

## Night view: the lume (2026-12-11)

Tag in `index.js`: `M.lume.userData.lume = { color: '#a8f5b0', strength: 0.6 }`. The Navitimer B01 41
(AB0139211B1P1) has Super-LumiNova on the hour and minute hands and a sparing amount at the hour markers; it glows
green. Strength 0.6 because there is little of it, and it reads dimmer than the divers' lume beside it.

- Glowing: `marker lume`, `hour hand lume`, `minute hand lume` (one material, `M.lume`, in `dial.js` and `hands.js`).
- Not glowing: the chronograph hands, the slide rule, the sub-dials, the seconds hand. No source shows lume there.
- Colour by eye from the dealers' dark photographs ("glowing green luminescent hour markers and hands"); Breitling
  does not publish the grade.
- Sources:
  https://www.watchesofswitzerland.com/products/breitling-navitimer-ab0139211b1p1-17532562 ;
  https://topperjewelers.com/products/breitling-ab0139211b1p1 ("Super-LumiNova luminescent indexes, hour and minute
  hands") ; https://www.beyondthedial.com/post/hands-on-review-breitling-navitimer-b01/ ("sparing amount of
  Super-LumiNova") ; https://skeies.com/products/breitling-navitimer-b01-chronograph-41mm-cream-dial
