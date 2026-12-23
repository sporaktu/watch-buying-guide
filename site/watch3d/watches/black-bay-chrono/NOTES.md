# Black Bay Chrono 41: notes on the 3D model

Thirteen versions since 2026-12-22 (`models.js`), all on one head. This first part is about them; from "The first version" on, the
notes are those of the watch as it was first built, and still hold for it unless this part says otherwise.

## The versions

| References | Case | Dial | Band |
| --- | --- | --- | --- |
| M79360N-0024 (opens first), -0013, -0014, -0019, M79360B-0002 | steel | turquoise, black, white, pink, blue | five-link, T-fit |
| M79360N-0011, -0012 | steel | black, white | riveted, T-fit |
| M79363N-0001, -0007 | steel and gold | black, champagne | riveted, gold middle row |
| M79363N-0003, -0006 | steel and gold | black, champagne | black fabric |
| M79363N-0002, -0008 | steel and gold | black, champagne | brown leather with a pad |

- **What a change of version rebuilds:** `index.js` has three units, the face (dial, hands), the ring (bezel) and the band. Case, back,
  crystal, crown and pushers stay. The crown and pushers only change metal, because the stage holds on to them as what the reader presses.
- **The stopwatch belongs to `index.js`,** not to the hands, so it runs on through a change of version.
- **Dials** are rows of one table, `DIALS` in `finish.js`. Colours are medians of Tudor's front pictures, put through `seen()`, which
  gives the paint that shows as that colour under the stage's light. The print and the track lie in the same place on all thirteen fronts.
- **Gold** is the family's curve in `families/tudor/gold.js`, shared with the Black Bay One 41.
- **The turquoise dial** keeps every value it had. Its meshes are the same to the vertex and nine pictures were the same to one level.

## The bands

- **Riveted** (`rivet-band.js`, `rivet-bracelet.js`, on `families/tudor/rivet-link.js`): 7 and 6 links in steel, 6 and 6 with the gold
  middle row. Pitch 10.4 mm. The steel one has the shared T-fit clasp. The gold one has the older clasp in Tudor's band pictures: a plain
  brushed cover with a pointed end and a flip lock with TUDOR.
- **Black fabric** (`fabric.js`): the family's fabric strap with its own row of cloth and a longer frame.
- **Brown leather** (`bund.js`): nap leather with cream stitches, a shaped pad under the case, a strip across each end of the pad that the
  strap runs under, two keepers, a pointed tail, and the family's folding clasp. The loop is the family's `hybrid-line.js` turned half
  round, because here the short piece with the clasp hangs at 12.

## Estimates in the versions

- **The pad's thickness, 2.0 mm, and everything about its underside.** No picture shows it from beneath or from the side. Its outline is
  measured from the upright picture of 79363N-0002. The strap's thickness (3.2 to 2.3 mm) is an estimate too.
- The cross strips' thickness (1.1 mm) and how they rise beside the strap.
- The older gold clasp's heights, its sides and its inside.
- The rivets' and links' thickness, and the inside of every folding clasp.
- Under Tudor's lens the case measures 47.4 mm from lug tip to lug tip and here it is 50. What lies beyond the lugs is therefore 1.3 mm
  further from the middle here than in the picture.
- **Steel.** Since 22 December 2026 all steel but the hands' and the frames' on the dial is the Tudors' shared `families/tudor/steel.js`: its polish mirrors pale
  painted rooms with dark bands and keeps a share of them in the display case. With the kit's own, flanks and link sides were nearly black in both lights and
  the watch read as titanium. The Black Bay One 41's notes ("The steel") say how it works.

## Known faults in the versions

- The clasps do not open, and the T-fit does not slide.
- The leather is one repeating picture of 24 mm. It has no creases or wear.
- The rehaut of the pale dials mirrors them from the front, where Tudor shows it as bright steel (as on the first version).
- On a wrist the middle of the pad stays flat: only its two ends bend round.

## The first version, M79360N-0024 "Flamingo Blue"

The Fable 5.2 build, on branch `sporaktu/bbchrono-fable`. Built on 2026-12-10, started 17:32 EST. Research and
every source: `research/watch3d/black-bay-chrono-m79360n-0024.md`.

Open it at `?dial=turquoise-chronograph&full=1`.

## What the research changed

- **The reference is M79360N-0024, and it came out in January 2025, not 2024.** The 2024 watch is the pink dial.
- **It is sold only on the five-link steel bracelet** (22 mm at the lugs, 18 at the T-fit clasp), so that is what
  is built. There is no strap version to choose between.
- **The bezel does not say TACHYMETER.** It reads 60, UNITS PER HOUR on two lines, then 500 down to 65.
- **The dial key is `turquoise-chronograph`, not `flamingo-blue-chrono`.** `site/dials.js` already had a flat face
  "after the Tudor Black Bay Chrono" under the name "Turquoise chronograph". By the coordinator's decision the 3D
  watch is mapped to that face (one line in `site/watch3d.js`) and no second face was added. Its colour `#63cfd3`
  is close to the hand-held photographs, so the line is unchanged.

## How it was built

- I wrote the research file (from a Sonnet agent's findings and 25 saved photographs), `dims.js` (every shared size
  and the seams between parts), `band.js` (the bracelet as numbers), `emblem.js` (the shield and the rose),
  `chrono.js` (the stopwatch's logic) and `index.js` (assembly and behaviour) first, and committed them.
- Seven agents on the same model then built one file each, at the same time, from those: `case.js`, `bezel.js`,
  `dial.js`, `hands.js`, `back.js`, `bracelet.js` and `clasp.js`. Each shot its own part and compared it with the
  photographs. I committed each file as it arrived, assembled the watch, moved the dial agent's measured figures
  into `dims.js`, enlarged the bezel print after measuring the press picture, and ran the checks below.
- Screenshots, the click test and the comparisons were run by Haiku agents; I read the pictures.
- Nothing in `site/watch3d/kit/` was changed. Main's zoom and slow turn (pull request 37) were merged in before the
  final checks.

## What is modelled

- **Case:** two mirrored rails from lug tip to lug tip, each one polished surface from foot to brow with the
  bevel that widens toward the lug tips; brushed tops and underside; satin lug inner faces; the round wall between
  the lugs. Crown with 40 flutes and the rose in relief on its end. Box sapphire crystal with a visible wall, on a
  steel seat and a black gasket.
- **Pushers:** a fixed foot, a threaded neck, and a fluted collar and button on a slide. They unscrew, plunge and
  screw back down.
- **Bezel:** fixed steel ring and a sloped black insert. The scale is drawn at 102 pixels to the millimetre:
  60, UNITS PER HOUR, 500 to 65, with the dots and marks of the real insert.
- **Dial:** a domed plate pierced by the two sub-dials and the date; printing at 130 pixels to the millimetre;
  sunk sub-dials with a matt band and a grooved inner disc; eight round markers and the triangle as turned metal
  surrounds filled with lume; the date disc under a bevelled window; the rehaut.
- **Hands:** Snowflake hour hand, minute hand, chronograph seconds needle with a red arrow tip, two sub-dial
  needles, stacked centre bosses.
- **Back:** screw-in back with 142 small teeth, satin cones, a flat plateau with straight grain, and the engraving
  (shield, TUDOR GENEVE, shield, CALIBRE MANUFACTURE, twice round) cut 0.05 mm deep.
- **Bracelet:** the full loop, 17 segments a half, five rows: the two outer rows brushed, the three inner ones
  polished, each link domed, with both end links fitted to the case.
- **Clasp:** satin cover with polished chamfers and a raised mirror-polished centre panel, the safety catch with
  the shield cut into it, the hinge knuckles, and the T-fit track and blades on the wrist side.

## Behaviour

- Hour, minute and date follow the reader's clock. The date flips at midnight, at once.
- At rest the stopwatch is at zero and both pushers are screwed down.
- **Upper pusher:** starts and stops the stopwatch. **Lower pusher:** resets it.
- The first press unscrews that pusher's collar (0.45 s), then the button plunges and acts by itself. Later presses
  act at once.
- Reset while the stopwatch runs does nothing, as on the real movement (no flyback): the button only goes in a
  third of its travel.
- On reset both hands fly home the short way in 0.24 s. Start is ignored during that time.
- The seconds hand moves in eighths of a second (the movement beats 8 times a second). The 45-minute counter at 3
  creeps rather than jumps.
- Three seconds after the stopwatch is back at zero and nothing is held, both collars screw back down.
- With the time frozen for a screenshot nothing moves by itself: a press jumps collars, buttons and hands to where
  they are going.
- The small seconds at 9 runs with the clock. The crown does nothing.
- `?parts=case,back` builds only the named parts. It is for looking at one part without the others in the way.

## Tricks, stated

- **The rehaut** does not mirror the dial. It carries the dial's own picture, read at the radius a 60 degree
  polished wall would mirror and tinted as steel. It is right from near the front and wrong from the side.
- **The crystal does not refract.** It is two thin shells and a tinted body, after the GMT's. Its reflection is
  turned down (0.09 outside, 0.04 inside) because the kit's strength veiled the pale dial.
- **Print height on the dial and the bezel is a surface map**, not geometry. The case back's engraving is a map
  too.
- **Shadow inside the sub-dials is painted**, the plate does not cast one.
- **The lettering is drawn here, not a font file:** TUDOR is its own slab-serif outlines; the other dial lines are
  Jost widened to the measured widths; the bezel and case back figures and letters are strokes or outlines written
  for this watch.

## Estimates

Tudor publishes the diameter (41 mm), the water resistance, the lug width (22 mm) and the movement. Everything else
is measured from photographs or judged. The research file marks each figure as stated, measured or estimated.

- Thickness: 14.4 mm is used (three reviews measured it; others give 14.2 and 14.1).
- Lug to lug: 50.0 mm, from reviews. The press picture measures 46.3 because of its perspective.
- Every height in the stack (case top, bezel, crystal about 2 mm proud of the insert, dial, the hands' levels).
- Crown 6.8 mm across, pusher collars 4.3 mm, buttons 3.3 mm, pushers at 30 degrees from the crown.
- How an unscrewed pusher looks: the collar turns twice and stands 0.8 mm further out with its button. No
  photograph of one was found.
- The dial's dome (0.25 mm), the depth of the sub-dials (0.3 mm) and the size of every marker.
- The dial's colour: sampled from review macros, which are deeper than Tudor's press render. Photographs disagree
  from pale mint to a full turquoise.
- GENEVE is drawn without an accent. The research text reported one; none shows in three photographs.
- Two unnumbered dots on the bezel where 190 and 170 would be, as the photographs show.
- Bracelet: link pitch 2.8 mm, 34 links, thickness 3.3 mm, loop length 137 mm plus the clasp's 42 mm. Clasp
  depth 5.5 mm.
- Case back: 142 teeth (counted 139 to 145), letters 0.95 mm high.

## Known faults

- **Polished flanks** show stair-stepped patches in their reflections at the closest zoom. The surface is smooth;
  the steps are the studio's lights.
- **The crown's rose** is crude: it reads as a spoked ring more than five petals.
- **Pusher collars** have squarer flutes than the real lobed ones.
- **The crystal** lays a mild pale wash over the far half of the dial at three-quarter angles.
- **Marker surrounds** read grey-black on their walls where the real ones pick up the dial's colour.
- **Sub-dial grooves** show a slight moiré at some distances, and the floors go lighter grey at oblique angles.
- **The dial's grain** is faint at the closest zoom.
- **Hands:** flat faces, lume as a pad 0.02 mm proud rather than inlaid, the red tip a flat arrow, no tails on the
  sub-dial hands.
- **Bracelet:** no pin ends or screw heads on the links' sides; link end faces are D-shaped rather than a
  symmetric oval; the end links' undersides are plain; the brushed outer rows go near white under the key light.
- **Clasp:** nothing opens. No ceramic balls, no wording (it is on a face folded out of sight), the cover stands
  0.24 mm proud of the links where they meet, and the catch plate is not joined to its hinge by arms.
- **Case back:** square-on the engraving reads as dark letters more than cut ones, and the grain is coarser than
  the photograph's.
- **The stage will not put the camera inside the bracelet's loop**, so the case back can only be seen at a slant
  with the bracelet on. `?parts=case,back` shows it square.
- **Dropped parts in test pictures.** On this machine, with its graphics card 93% full and fully busy with other
  work, headless Chromium now and then draws one picture with a part or a texture missing: the bezel insert without
  its print, the dial black, once the whole watch absent. 3 of 80 pictures of the still watch were like that. Main's
  own Navitimer did the same in 7 of 80, and the GMT in 0 of 80, so I take it to be the machine and not this
  watch, but I could not prove it. Not checked in a browser a person is looking at.

## Not done

- The crown does not pull or turn, and the bezel is fixed as on the watch.
- The clasp does not open and the T-fit does not slide.
- No release note in `site/releases.js` and no README change.
- Not checked on Safari, Firefox or a real phone.

## Measures

- Started 17:32 EST on 2026-12-10, finished 19:12 EST: 1 hour 40 minutes, with seven part-building agents in parallel for
  about an hour of it and cheaper agents for the research, the pictures and the checks.
- Lines in this folder: 3,543 of JavaScript in 12 files (case 507, bezel 328, dial 618, hands 197, back 443,
  bracelet 372, clasp 526, band 106, dims 189, emblem 94, chrono 55, index 108), plus this file. Research file:
  133 lines.
- Lines added to or changed in `site/watch3d/kit/`: none. One line changed outside this folder and the research
  file: the `WATCHES` line in `site/watch3d.js`.
- Drawn each frame: 729,418 triangles in 261 draw calls, 92 geometries, 14 textures (the GMT: 823,217, 285, 109 and
  13; the Navitimer: 394,401, 311, 132 and 21).
- Texture detail: dial 130 pixels to the millimetre, bezel 102, case back 151. The closest the stage zooms is
  30 mm; the default views stand 164 to 182 mm off.

## Checks run on the finished watch

All in headless Chromium on the graphics card (ANGLE, NVIDIA RTX 5090), run by helper agents.

- **The six views with the kit's own tool,** twice at normal size and once at double: exit 0, no console message,
  no warning. The two normal sets differ by at most 43 pixels and 2 levels.
- **Close-ups at 45 to 62 mm** (dial, date, bezel, three-quarter, pushers, links, case back, clasp catch, profile):
  no warning. One of the ten came back blank (see "Dropped parts" above); the same view drew properly in the run
  before.
- **Pushers, by real mouse clicks** on the live page from the front, found by the hand cursor the stage shows over
  them: start (the collar unscrews first, then the hand runs), reset while running (ignored, the hand keeps going),
  stop (the hand holds), start again (adds on), stop, reset (both hands home), and 4.5 seconds later both collars
  back down. Three runs; no console message.
- **Stopwatch logic** in node: 11 checks, among them 93 seconds reading 198 degrees in eighth-second steps, the
  counter wrapping at 45 minutes, and reset refused while running.
- **Live clock:** the hands showed the machine's time (18:53) and the date its day (10).
- **Zoom:** wheel notches over the dial zoom in to the stage's nearest and a double click goes back. The lettering,
  sub-dial figures and markers stay sharp at the nearest.
- **Slow turn:** left alone, the watch turned through front, side, back, clasp and underside over 100 seconds with
  nothing missing or showing through.
- **The other two watches against main's code:** the GMT's six views are within the tool's limits (at most 23
  pixels, 2 levels). The Navitimer's could not be shown the same by pictures: on this machine
  today main's code shot twice differs from itself beyond the tool's limits in four of the six views (up to 1,845
  pixels), and main against this branch differs by no more than that (three runs each). What stands for it: no
  file under `kit/`, `watches/navitimer/` or `watches/gmt-master-ii/` differs from main, and its hero and bracelet
  views match main's to 6 pixels and 1 level.
- `checkDims()` and the bracelet's `solveBand()` return no failures; both run on every load and would show as
  warnings.
- Not done: Firefox, Safari, a phone, or a look in a browser with a person at it.

## Night view: the lume (2026-12-11)

Tag in `index.js`: `M.lume.userData.lume = { color: '#9dff5a', strength: 0.8 }`. Tudor says "Grade A Swiss
Super-LumiNova", white by day; the Black Bay Chronos' lume glows green in owners' tests.

- Glowing: `marker lume`, `hour hand lume`, `minute hand lume` (the pads in the snowflake hour hand and the minute
  hand).
- Not glowing: the chronograph hands, the seconds hand, the sub-dials, the bezel. No source shows lume there.
- The green is inferred from other Black Bay Chrono references; no dark photograph of this Flamingo Blue
  (M79360N-0024) was found.
- Sources: https://monochrome-watches.com/tudor-black-bay-chrono-flamingo-blue-introducing-specs-price/ ;
  https://bladereviews.com/tudor-black-bay-chrono-review/ ("It's green lume") ;
  https://www.youtube.com/watch?v=rH0aRkTToTs
