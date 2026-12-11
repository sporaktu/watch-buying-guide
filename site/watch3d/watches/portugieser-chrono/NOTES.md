# IWC Portugieser Chronograph, ref. IW371605: notes on the 3D model

The Fable 5.2 build of this watch, on branch `sporaktu/portugieser-fable`, cut from `e36e9a7` and merged up to
`00f89e4`. Built on 2026-12-10, started 17:32 EST. Research and every source:
`research/watch3d/portugieser-chrono-iw3716.md`.

## The watch asked for is not a catalogue watch

- The task named a steel Portugieser Chronograph with a silver dial, blue hands and numerals, **a brown alligator
  strap and a steel pin buckle**, "believed ref IW371605".
- IW371605 is that head (41 mm, 13.1 mm thick, sapphire back, calibre 69355). The factory fits it with a **blue**
  alligator strap on a **folding clasp**. No steel reference with this dial was found on brown alligator with a pin
  buckle.
- The first build followed the task: the IW371605 head, with a brown alligator strap and IWC's steel pin buckle
  (part IWA17440, which the seller lists for Portugieser straps).
- **Since 2026-12-10 (owner's request, branch `sporaktu/portugieser-strap`) the watch wears the factory strap by
  default:** navy blue alligator on IWC's steel folding clasp. The brown strap and pin buckle stay as a second
  choice in the viewer's Strap list (`?strap=brown` in the address). See "Straps" below.

## How it was built

- I wrote the research file, `dims.js` (every shared size and the seams between parts), `band.js` (the strap as
  numbers, with a check that can fail), `finish.js` (the blue, the silver, the leather) and `index.js` (assembly and
  behaviour) first, with placeholder parts, and committed them.
- Five agents on the same model then built one part each, at the same time, from those files: `case.js`, `dial.js`,
  `numerals.js` with `hands.js`, `strap.js`, and `back.js` with `buckle.js`. I looked at their pictures, sent the
  strap back once, assembled the watch and fixed what the assembled pictures showed.
- Cheaper agents did the web lookups, the measuring of photographs and the picture runs.
- Nothing in `site/watch3d/kit/` was changed. Outside this folder and the research file the branch adds one line to
  `site/dials.js` (the flat face "Silver Portugieser", which the coordinator approved) and this watch's entry in
  `WATCHES` in `site/watch3d.js`.

## What is modelled

- **Case:** a satin caseband, a groove and a thin polished bezel turned as one piece; four lugs swept down from the
  caseband to squared tips, with polished tops, satin flanks and a polished chamfer between them; a closed underside.
- **Crystal:** a shallow dome with an arched edge, standing 2.3 mm over the bezel.
- **Crown:** 18 rounded teeth, a raised rim, and the emblem in relief on its end (PROBUS, SCAFUSIA and IWC in a
  pointed oval).
- **Pushers:** a collar, a stem and a mushroom cap at 2 and 4 o'clock. They work.
- **Dial:** silver with a fine grain; two sunk sub-dials with concentric grooves; all wording printed; a sloped
  flange carrying the quarter-second scale (240 marks) and its figures; 60 blue beads.
- **Numerals:** all twelve, applied, each traced from the photograph with its counters cut through; the 12 and the 6
  are cut off by the sub-dials, as on the watch.
- **Hands:** leaf hour and minute hands with a ridge, a chronograph needle with its tail, two sub-dial needles, and
  the hub stack with its steel pin.
- **Case back:** a ledge with four slotted screws, a satin ring engraved with the wording read from the photograph,
  a sapphire window, and behind it the movement: plate with perlage, striped bridges with their engraving, column
  wheel, levers, jewels, screws and the rotor with its two framed legends and roundel.
- **Strap, blue (default):** two padded pieces of navy alligator with baked scales, 126 tone-on-tone stitches in
  their grooves, near-black edge paint, a black lining, eight real holes 7.2 mm apart, two keepers and two spring
  bars, draped in a closed loop that runs over the clasp's blades and folds round its pin bar.
- **Folding clasp (blue):** see "Straps" below.
- **Strap, brown:** two padded pieces of brown alligator with baked scales, 132 stitches in their grooves, painted
  edges, a lining, seven real holes, two keepers and two spring bars, draped in a closed loop.
- **Buckle (brown):** a polished frame with end-blocks, a pivot bar the strap folds round, a tang through the fourth
  hole, and IWC on the far bar.

## Straps

- `index.js` offers `about.straps` (blue, brown). The head (case, dial, numerals, hands, back) is built once; each
  strap is its own group (`strap.js` with `clasp.js` for blue, `strap.js` with `buckle.js` for brown) with its own
  report. `setStrap(id)` builds the new strap, puts it in place of the old one and only then frees the old one's
  geometries and its own materials and textures, never the kit's shared ones (`M.*`). A request made while another
  is building wins; a strap finished after the watch was freed is freed at once.
- The viewer (`site/watch3d/kit/stage.js`) knows nothing about this watch: any watch whose `about.straps` lists two
  or more straps gets a Strap list beside the view list, on the page and in full screen. The choice goes into the
  address as `&strap=<id>` unless it is the first (the default), and a watch picked from the list starts on its
  default strap. `tools/watch3d-shots.sh --query strap=brown` shoots it.
- `band.js` keeps `STRAP` (brown, unchanged) and adds `FOLD_STRAP`: the long piece goes under the folding clasp's
  blades, rises onto them and runs level under the cover, then folds round the pin bar along a circle about it (a
  soft maximum of the level run and the circle, so there is no kink). It is skived to 2.1 mm at the end and has 0.22
  mm of air where the pieces lap (1.9 mm with 0.16 mm let the short piece's stitching touch the long piece).
- `clasp.js`, IWC's triple folding clasp, sized from a 1920 px macro of the real clasp (34.8 px per mm, strap 18 mm):
  a brushed D-shaped cover 21.3 mm wide and 13 mm long (curve radius 12, corners 3.2, polished 0.28 mm chamfers),
  a rounded slot 18.1 by 3.6 mm whose lower edge steps round the medallion, a round medallion 5.6 mm across with
  PROBUS / IWC / SCAFUSIA engraved, two posts at the strap's edges by the cover's straight edge, the pin bar, and two
  blades under the strap (stack 5.5 mm in side view). One hole shows through the slot, as on the watch.
- Colours: the navy is sampled from a lit studio picture of the strap ((44, 48, 60) lit, (20, 23, 32) in shade);
  the lining near black (22, 22, 25), as the seller's back view shows.

## Behaviour

- Hour and minute hands show the reader's time. The small hand at 6 is the running seconds; it moves in 8 steps a
  second, as a 28,800-beat movement does.
- **The chronograph works.** The upper pusher (2 o'clock) starts and stops it. The lower pusher (4 o'clock) sends
  the hands back to zero, and only when it is stopped, as on the watch. The long centre hand counts seconds and the
  small hand at 12 counts minutes up to 30.
- The chronograph is at rest when the watch first shows. Each pusher slides in 0.6 mm while it is held.
- The hands fly back in about a fifth of a second, the short way round.
- The rotor behind the window sways slowly.
- At the frozen time used for pictures (10:08:30 in Tokyo, 26 November 2026) nothing moves and the chronograph
  stands at zero.

## Tricks, stated

- **The flange's shading leans.** The real flange is lit by the dial beside it and the crystal over it. Lit by the
  kit's studio alone, with true normals, it read 193 at 12 o'clock against 250 at 6. Its shading normals lean in 12
  degrees instead of the true 40, which brings that to 227 and 243. The geometry is true.
- **The crystal has a faint body** (a grey-blue tint that grows where the glass turns away from the eye), so its
  arched edge shows against the pale page; the kit's glass alone only adds reflections. This build's copy of the
  kit's sapphire also reflects less (`specularIntensity` 0.09 against 0.2), because a domed crystal always mirrors a
  lamp somewhere.
- **The strap's scales, creases and stitch grooves are one painted height field** for each piece, not cut
  geometry. It drives the colour, the normal map, the occlusion and a small real displacement of the surface. The
  stitches themselves, the holes, the keepers and the edges are geometry.
- **The crown's emblem, the back's engraving and the movement's engraving are normal maps** from blurred height
  fields, not cut geometry.
- **The movement is a likeness.** Its layout follows the photograph (rotor, bridges, column wheel, the engravings
  and where they sit), but the levers and wheels are approximate and nothing under the bridges is modelled.
- **Canvases are drawn in software** (`willReadFrequently`): on this machine a large canvas drawn on the graphics
  card came back blank without a message.
- **The strap's texture is 4096 by 3072**, above the 2048 the lessons file suggests, so that the scales and
  stitching hold when the reader zooms in.

## Estimates

Every figure marked [E] in the research file is an estimate. The ones that shape the model most:

- **All heights but the total.** Only 13.1 mm is stated. The split (back 2.3, caseband 6.3, groove 0.9, bezel 1.3,
  crystal 2.3) is read from one profile picture that is not square-on and scaled to that total.
- The crystal's dome and its edge: the profile picture shows a low box of glass; the model's arch is 0.85 mm wide.
- The lugs' profile and their plan outline, from two pictures. Lug to lug is 47.0, which one source states.
- The crown: 18 teeth counted on one picture; 5.8 across.
- The pushers' caps, 5.0 across.
- Eight of the twelve numerals sit where the photograph has them (radii 13.7 to 14.5), not on one circle. The foot
  of the 2 is hidden by the minute hand in every picture found; it is inferred from the 2 of the 12.
- The hands' heights above the dial, and the order of the stack.
- The wording's typeface. The watch's sans is close to Helvetica; the model uses Jost, so A, M, G and R differ a
  little. IWC is drawn as outlines from the photograph.
- The case back's screws are 1.5 mm across, smaller than the picture's, to stay on the ledge.
- The strap: 19.8 mm at the lugs narrowing to 18 at the buckle; pieces 115 and 66 mm long; 4.4 mm thick at the
  padding, 2.8 at the bars and 2.4 at the ends; seven holes 6 mm apart; the scale layout follows a picture of an IWC
  brown alligator strap made for another reference. The blue strap uses the same scale layout and padding, pieces
  112 and 58 mm long, eight holes 7.2 mm apart.
- The folding clasp's blades and the underside of its cover: no side view was found. Their thickness (1.2 mm cover,
  1.6 mm blades) is estimated; the plan sizes are measured.
- The buckle's thickness and underside: no side view was found. Plan sizes are from the seller's picture.
- Colours: the blue is matched to the median of the photograph's hands (22, 53, 92); the brown to one strap picture.
- Left off rather than invented: the serial number on the back, the movement number on the rotor, and the small
  second roundel on the movement, which could not be read.

## Known faults

- **The bezel reads dark from straight in front.** It is a polished ring and mirrors the kit's dim room; the
  photographs were taken in a light tent and show it pale. From any other angle it reads as steel.
- The seat ring under the crystal's rim is near black; the photograph shows a mid grey band there (r 19.05 to 19.4).
- Lug tops and the dial are pale against the pale page; the dial has only its grain and the sub-dials to set it off.
- At low angles the dial's print washes out under the crystal's reflection sooner than on the watch.
- The shadow slot round the dial is a 0.2 mm grey band; the watch shows a thinner line with a bright lip.
- The strap's scales are drawn by rule and are more regular than skin. Round the holes the grain reads a little
  like orange peel at grazing angles. The keepers show few creases. There is no stitching on the lining side.
- The tip of the long piece stands slightly off the short piece instead of lying on it.
- The clasp's blades are plain plates; the real ones have a push-button release and IWC's spring catch, not
  modelled. The cover's medallion is flat engraving, not the raised relief of the real one.
- The blue strap has no "DABB" maker's mark on its lining.
- The buckle's pivot bar has no grooves and its tang is slimmed from 1.6 to 1.44 mm where it passes the hole.
- The sub-dial hands' steel pins are plain domes; the photograph shows a slot in each.
- The crown's IWC letters are hand-drawn serif shapes, not the watch's own lettering. The pusher collars stand only
  0.26 mm proud.
- The rotor's sway is a plain sine, not a weight falling under gravity as the watch is turned.
- Ten sliver triangles at the cut corners of the 12 and the 6 face the wrong way; they are too small to see.
- **One unexplained sighting.** In one early trial shot, before the numerals existed, some blue parts drew in the
  page's colour while a hand in the same material drew blue. It has not appeared in any shot since, and no cause
  was found. **Seen once more on 2026-12-10:** in one scale-2 run the blue strap's alligator skin drew in the
  page's colour on both pieces while its stitching and edges drew, for that one page load. Its geometry, normals
  and the alpha of its map were checked and are sound; the same shots repeated three times (scale 1 and 2) drew it
  correctly. Both sightings look like a material failing to draw for one load, not a fault of the model.

## Not done

- No README change. (The first build had no release note either; the strap switch has one.)
- Not checked on Safari, Firefox or a real phone.
- No frame-rate measurement, on this graphics card or a weaker one.

## Measures

- Started 17:32 EST, finished 20:15 EST on 2026-12-10: 2 hours 43 minutes. Five part-building agents ran in
  parallel for part of it; cheaper agents did the lookups, the measuring and the picture runs. Main was merged in
  three times while the watch was being built, and the final checks were run again after the last merge.
- Lines in this folder: 3,900 of JavaScript in 11 files (strap 814, back 643, dial 531, case 476, numerals 386,
  buckle 325, hands 242, dims 186, band 164, index 93, finish 40), plus this file. Research file: 202 lines.
- Lines added to or changed in `site/watch3d/kit/`: none. The kit is used as it stands.
- Drawn each frame: 786,031 triangles in 103 draw calls, 69 geometries, 39 textures (the GMT: 823,217, 285, 109
  and 13; the Navitimer: 394,401, 311, 132 and 21). The strap and the case are the heaviest parts, at about 143,000
  and 148,000 triangles.
- Frame rate was not measured.
- **The strap switch (2026-12-10, 21:42 to about 23:00 EST):** `clasp.js` 212 lines, `strap.js` 826, `band.js` 204,
  `index.js` 171, `finish.js` 60. Outside the folder: `site/watch3d/kit/stage.js` (the strap contract, the
  full-screen list and the report after a swap, about 100 lines), `site/watch3d.js` (the page's list and the
  address, about 60), one line in `site/index.html`, and `--query` in `tools/watch3d-shots.sh`. Blue: 752,083
  triangles in 111 draw calls, 70 geometries, 39 textures; the clasp is 5,788 triangles.

## Checks run on the finished watch

All on the branch after the last merge from main (`00f89e4`), in headless Chromium on this machine's graphics card
(the renderer string was checked: not software drawing).

- **The six views with the kit's own tool, twice:** exit 0 both times, no console message, no warning. The two sets
  differ by at most 98 pixels and 1 level.
- **Close-ups:** ten at three times the page's size and ten from about 3.5 times nearer than the set views (48 mm
  against 166), through the page's `cam` address: no console message in any.
- **The pushers, with real mouse presses on the live page,** read off the pictures by the angle of the seconds
  hand's tip: at rest 0; reset at rest changes nothing; start, and 3.1 s later the hand reads 3.1 s; reset while
  running is ignored (4.5 s and still going); stop holds at 4.6 s; reset returns to 0; a second run of 2.1 s reads
  2.1 s. After a run of 63 s the seconds hand reads 3.1 s and the minute counter stands at 11.5 degrees (one minute
  is 12). A pusher held down is photographed pushed in.
- **The live page:** hour and minute hands showed the machine's time; the slow turn set out by itself; the wheel and
  the zoom buttons changed the watch's size; a mouse drag turned it; no console message.
- **The flat face** "Silver Portugieser" draws with no console message.
- Opening this watch fetches from no other watch's folder.
- **Switching between four watches five times:** one 3D canvas throughout, and each watch's triangle, draw-call,
  geometry and texture counts the same on every visit.
- **The other watches are unchanged.** `git diff origin/main` shows no line changed in the kit or in any other
  watch's folder. The Navitimer, GMT, Explorer and Black Bay Chrono were also photographed three times from main
  and three times from this branch, six views each: in every view some pair, one from each, matches to within 46
  pixels, and in 16 of the 24 views exactly. The same site photographed twice differs by more than that in some
  views (up to a few thousand pixels, where a reflection lands differently), so this comparison cannot show more.
- **The strap's check can fail:** it passes as built, and reports three failures each with 30 segments or a
  40 mm short piece.
- `checkDims()` passes as built.

### Strap checks, 2026-12-10 (branch `sporaktu/portugieser-strap`, after merging main at `40094ff`)

Headless Chromium on the graphics card (RTX 5090 renderer string, not software drawing).

- **Six views, each strap:** exit 0, no console message, no warning, blue (default) and `--query strap=brown`, plus
  three clasp close-ups each at twice the page's size. Blue: 752,083 triangles, 70 geometries, 39 textures. Brown:
  786,031, 69, 39.
- **Brown is the brown of main:** the six brown views and main's six Portugieser views differ only where the page
  now shows the Strap list (607 pixels in a 129 by 40 box); the watch's pixels are identical, as are the counts.
- **The Explorer is unchanged:** its six views from main and from this branch are pixel-identical.
- **Switching, on the page and in full screen** (a script choosing in each Strap list): brown, blue, brown, blue.
  Each strap's triangle, geometry and texture counts are the same on every visit and equal to those on arriving at
  `?strap=brown`, so nothing is left behind. The address gains `&strap=brown` and loses it for blue; the page's and
  full screen's lists follow each other. No warnings.
- **Pictures after a switch equal pictures on arrival:** the clasp view of each strap, reached by switching, is
  pixel-identical to the same view loaded with that strap, on the page and in the browser's real full screen
  (entered by a mouse press on the button; the full-screen Strap list showed and worked there).
- **Three choices in a row without waiting** (brown, blue, brown) end on brown with brown's counts.
- **Another watch and back:** picking the Explorer hides the Strap list and drops `strap=` from the address;
  picking the Portugieser again shows it on the blue strap.
- The strap solver's own checks: lap room 0.01 mm (blue) and 0.048 (brown), fold room 0.10; the clasp's: cover gap
  0.12 mm over the leather, blade room 0.125, post room 0.10, slot to hole 0.85, stack 5.5 mm.
