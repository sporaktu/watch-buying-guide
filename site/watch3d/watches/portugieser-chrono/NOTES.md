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
  a sapphire window, and behind it calibre 69355 as separate parts (see "The movement" below): perlaged plates, the
  automatic bridge with circular Geneva stripes and its engraving, column wheel and levers, two gilt winding wheels,
  the balance with its spring under a black-polished cock, the escapement, jewels, screws, and the skeleton rotor
  with its two framed legends and roundel.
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
- The movement runs. The balance swings at 4 Hz (28,800 beats an hour) and its spring breathes with it; the escape
  wheel steps a tooth-half on every beat and the pallet fork flicks across; the fourth wheel turns once a minute.
- The rotor hangs: it is a damped pendulum pulled toward whatever is down on the screen, so it swings as the watch
  is turned and settles with its weight low. The two gilt winding wheels turn with it.
- The pushers show at the back too: each start and stop indexes the column wheel by a seventh of a half turn and
  rocks the operating lever; a reset flicks the hammer.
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
- **The crown's emblem and the back's engraving are normal maps** from blurred height fields, not cut geometry.
- **The movement's finishes are worked out per pixel, not painted.** Perlage, Geneva stripes, graining and the
  rotor's sunray come from `kit/finishes.js`: each leans the surface and turns the direction the light smears in,
  so the patterns move as the watch turns. The movement's engraving is a black-and-white drawing the same material
  reads: where it is inked the metal is dark and its edges lean like the walls of a cut. It is not cut geometry.
- **The shadows inside the movement are drawn**, as soft dark shapes lying a hair above the plates under each
  bridge, lever and wheel. The studio's one shadow-casting lamp is on the dial side and cannot reach in here.
- **Nothing under the bridges is modelled**, and the wheels that show do not mesh tooth for tooth.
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
- Left off rather than invented: the serial number on the back and the movement number on the bridge (the picture
  shows a placeholder, 2345678). The small second roundel on the bridge is now drawn, as the large one reduced.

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
- Ten sliver triangles at the cut corners of the 12 and the 6 face the wrong way; they are too small to see.
- **One unexplained sighting.** In one early trial shot, before the numerals existed, some blue parts drew in the
  page's colour while a hand in the same material drew blue. It has not appeared in any shot since, and no cause
  was found. **Seen once more on 2026-12-10:** in one scale-2 run the blue strap's alligator skin drew in the
  page's colour on both pieces while its stitching and edges drew, for that one page load. Its geometry, normals
  and the alpha of its map were checked and are sound; the same shots repeated three times (scale 1 and 2) drew it
  correctly. Both sightings look like a material failing to draw for one load, not a fault of the model.

## The movement (calibre 69355), rebuilt 2026-12-10

The first build had a likeness of the movement in `back.js`. It was replaced by `movement.js` (609 lines) and
`engrave.js` (60), built on the new `kit/finishes.js`. `back.js` keeps the case back and the window.

### Sources

- **Layout:** IWC's own straight-on picture of the back, as published by Fratello (the red-gold IW371604, same
  calibre): https://www.fratellowatches.com/iwc-portugieser-chronograph-watch-with-display-case-back/ . Every
  position in `movement.js` written `P(x, y)` is a pixel of the 800-pixel crop of that picture's window, at 32.3
  pixels a millimetre, so it can be checked against the picture.
- **What the rotor hides in that picture:** photographs of a steel IW3716 with the rotor elsewhere, Watch I Love:
  https://watchilove.com/2020/02/hands-on-iwc-portugieser-chronograph-iw3716xx-with-in-house-calibre/ ; macros of
  the bridge engraving and of the balance cock, SJX:
  https://watchesbysjx.com/2020/07/iwc-portugieser-chronograph-3716-review.html ; the movement with rotor and
  winding bridge taken off, Webchronos: https://en.webchronos.net/features/73440/ .
- **Figures:** 30 mm (29.89 by Ranfft), 7.0 mm high, 27 jewels, 28,800 beats an hour, 46 hours, column wheel,
  two-way pawl winding: https://wiki.grail-watch.com/index.php/IWC_69355 , https://ranfft.org/caliber/12766-IWC-69355 ,
  https://watchbase.com/iwc/caliber/69355 . Some pages say 33 jewels; the movement itself is engraved TWENTY-SEVEN
  (27) JEWELS, and that is what is drawn.

### What is there

- Main plate and three raised plates round the edge with perlage (spots 0.92 mm apart, overlapping); a darker
  straight-grained deck at the upper left for the chronograph levers.
- The automatic bridge: circular Geneva stripes 1.8 mm wide about the rotor's axis, polished bevels, two screws,
  five rubies set straight into it and one for the escape wheel; engraved ADJUSTED, TO FIVE (5) POS., TWENTY-SEVEN
  (27) JEWELS, C. 69355, INTL. WATCH CO. and the small Probus Scafusia roundel, all where the pictures have them.
- Column wheel of seven pillars under its cap and screw, the operating lever with its beak, two more levers, the
  hammer, a wire spring.
- Two gilt winding wheels showing past the bridge; fourth and third wheels by the balance; a 20-tooth escape wheel
  and pallet fork.
- The balance: gilt three-armed wheel, a spring of 11 turns in grey-blue, the black-polished three-footed cock,
  the cap jewel in a gilt seat, the index with its two pins.
- The rotor: skeleton with its two openings, sunray grain, polished bevels, the two framed legends MADE IN
  SWITZERLAND and IWC SCHAFFHAUSEN, the large Probus Scafusia roundel, and the bearing with three screws and a ruby.
- Nine jewels show (the real count of 27 is mostly out of sight, here as on the watch). Screws are polished steel,
  as in the pictures; this calibre has no blued screws.

### Estimates

- **The balance's place.** IWC's picture hides it under the rotor's edge. Its centre is put at P(621, 483) from the
  steel watch's photographs, which are oblique: it could be out by half a millimetre.
- All heights. No side view of the bare movement was found; levels are set so that the parts overlap in the order
  the pictures show (plate, deck, raised plates, bridge, rotor) within the 2.5 mm between the plate and the glass.
- The chronograph levers' exact outlines, and the hammer and wire spring: traced as well as the picture's shadows
  allow. How far each moves when a pusher is pressed is invented (1 to 5 degrees); no film of this calibre working
  was found.
- The column wheel has seven pillars here. The pictures show it half covered; the research count was "about six".
- The balance spring is the kit's grey-blue. One macro reads it as gold-coloured, which may be the gilt wheel
  mirrored in it; it was left grey-blue.
- The escape wheel, fork, third and fourth wheels: right kind and roughly the right place, sizes and tooth counts
  estimated. The winding wheels' tooth counts (42 and 32) are counted from tooth pitch in the picture, not known.
- The rotor's winding ratio to its two wheels (2.6 and 3.1) is for show.
- Colours: rhodium is toned down (0xbfc1c5) so that the stripes do not bleach under the studio lamps.

### Where it falls short

- **The rubies** are a pinker red than the kit's (0xa30a4e), toward the magenta of IWC's picture, which is a
  rendering; the photographs of the steel watch show a plainer red.
- **The perlage** reads as fish scales from the crown side and more like knurling from the other side; the real
  spots are shallower still and show a spiral of fine scratches in each that these do not have.
- The engraving has no depth of its own: at the 3.5 times view its edges are a line of light and dark, not a wall
  with a floor. The picture's engraving is also slightly bolder than this lettering.
- The big bridge is one flat level. The real one steps down toward the centre and has countersinks round its
  jewels and screws; here the jewels sit in plain holes.
- The deck at the upper left is simpler than the watch: the picture shows more springs and a second layer of levers
  in shadow there.
- Under the balance only the fourth and third wheels and the escapement are modelled; the photograph of the watch
  without its rotor shows more of the train and the barrel's edge.
- The hairspring is flat rings that tighten and loosen; it has no stud end or terminal curve.
- The wheels do not mesh: each turns at its own right speed, but teeth are not lined up with their neighbours.
- No hacking and no winding: pulling the crown does nothing here, and the rotor's swing does not wind anything.

### Checks run on the movement (2026-12-10, after the merge of main at 22:10)

- **The kit's six-view tool on this watch** with four extra views of the back (two at 47 mm, one at 90 mm, one
  straight on): exit 0, no console message, no warning, on the graphics card (renderer string checked).
- **Each motion, by number.** The movement was built in a real browser page and its `tick` driven with made-up
  clocks; the angles were read off the parts that `back.moving` names. Balance: 8 zero crossings a second (4 Hz),
  131.8 degrees either side. Escape wheel: 9 degrees a beat, 72 a second (20 teeth). Fork: 8 flips a second, 11
  degrees either side. Fourth wheel: 90 degrees in 15 s. Rotor: settles, and after the camera is rolled a quarter
  turn swings past and settles 90.0 degrees round; the winding wheels turn 234 and 279 degrees with it. Start:
  column wheel 25.71 degrees on, operating lever dips to 2.2 degrees and rests at 1.1; stop: another 25.71 and the
  lever returns to 0; reset: the hammer flicks 5.5 degrees and returns; a second reset at zero moves nothing.
  With the clock frozen nothing moves between two ticks.
- **A live shot** (clock running) of the back at 47 mm: the rotor hangs low, the engraving it covered shows, no
  console message.
- **Beside the photograph:** the straight-on render without the strap was laid beside IWC's picture at the same
  scale and compared in doubled crops with a grid; outlines, letters, jewels and screws were moved until they fell
  within about 0.15 mm of the picture.
- **Drawn each frame, before and after:** 786,031 triangles in 103 draw calls, 69 geometries, 39 textures before;
  799,743 triangles in 122 draw calls, 88 geometries, 39 textures after. Still parts are merged by material; only
  the twelve moving parts and the rotor's three materials draw apart.
- **Once unexplained:** in 2 of about 35 loads while the kit file and the stage were being changed under it (22:06
  and 22:10), every gilt grained part (the winding wheels, fourth wheel, balance rim) drew grey, with everything
  else right. Twenty-two loads in a row afterwards, and every one since, drew them gilt. No cause was found. The
  gilt grain and the steel grain share one shader program and differ only in colour; that is the place to look
  if it comes back.
  After the kit's last changes twelve more loads in a row were counted for gold-coloured pixels: all twelve gilt.
- **Against main, six views** (main at 40094ff): hero 13 pixels differ and front 14 (largest difference 1), and
  bracelet 9: unchanged. Side (414), back (9,926) and clasp (1,388) differ where the case back shows.
- **The circular stripes** had a seam where the angle wraps round (the scratches did not meet along one radius);
  the kit now gives each ring a whole number of scratches.
- Not done here: the pushers pressed with a real mouse on the live page; the wiring from pusher to movement is
  three lines in `index.js` and the same `chrono` the hands read.

### Lettering and the grey wheels, checked again 2026-12-10

- **The engraving is not mirrored, and nothing was changed.** The back was built on its own and drawn straight on
  from outside, then laid beside the photograph of the steel watch with 12 o'clock up. On the bridge, "ADJUSTED TO
  FIVE (5) POS." and "TWENTY-SEVEN (27) JEWELS" are upside down with 12 up on the real calibre and here: they run
  round the bearing with their feet toward the rim, and read left to right once the watch is turned half round.
  "C. 69355" and "INTL. WATCH CO." on the lower half are upright. The rotor's "IWC SCHAFFHAUSEN", "MADE IN
  SWITZERLAND" and the "PROBUS SCAFUSIA" seal turn with the rotor; with the rotor turned to where the photograph
  has it, each line and the seal fall the same way up as in the photograph. The ring's four lines match it too.
- **The grey wheels were not reproduced.** Twenty fresh loads of the back view at 3.5 times: all twenty gilt, the
  same 4,027 gold-coloured pixels, no pixel differing from the first load by more than 8. What the two old grey
  pictures show: the wheels are drawn whole, with their teeth and grain, in a neutral steel colour (the upper
  winding wheel averages 84, 90, 101 where the good load has 156, 131, 73), the steel-grained column wheel is
  identical in both, and the plain gold settings stayed gold. So for that load the gilt grain material had a
  steel colour; nothing was blank or missing. Three's own code was read (r187, `setProgram`): two materials
  sharing a program each keep their own uniforms and the colour is sent again whenever the material changes, so
  the shared program alone does not explain it. Both grey loads fall in minutes when the kit's shader source was
  being edited for the stripe seam and main was being merged into the working folder the page was served from.
  That is a coincidence in time, not a mechanism: the cause is still unknown, and nothing was changed for it.

## Not done

- No README change. (The first build had no release note either; the strap switch has one.)
- Not checked on Safari, Firefox or a real phone.
- No frame-rate measurement, on this graphics card or a weaker one.

## Measures

- Started 17:32 EST, finished 20:15 EST on 2026-12-10: 2 hours 43 minutes. Five part-building agents ran in
  parallel for part of it; cheaper agents did the lookups, the measuring and the picture runs. Main was merged in
  three times while the watch was being built, and the final checks were run again after the last merge.
- Lines in this folder at the first build: 3,900 of JavaScript in 11 files (strap 814, back 643, dial 531, case
  476, numerals 386, buckle 325, hands 242, dims 186, band 164, index 93, finish 40), plus this file. Research
  file: 202 lines. After the movement was rebuilt: back 212, movement 609, engrave 60, index 96.
- Lines added to or changed in `site/watch3d/kit/` by the first build: none. The rebuilt movement uses the new
  `kit/finishes.js`, which was written alongside it for this watch and the Navitimer.
- Drawn each frame at the first build: 786,031 triangles in 103 draw calls, 69 geometries, 39 textures (the GMT:
  823,217, 285, 109 and 13; the Navitimer then: 394,401, 311, 132 and 21). With the rebuilt movement: 799,719
  triangles in 122 draw calls, 88 geometries, 39 textures. The strap and the case are the heaviest parts, at about
  143,000 and 148,000 triangles.
- Frame rate was not measured.
- **The strap switch (2026-12-10, 21:42 to about 23:00 EST):** `clasp.js` 212 lines, `strap.js` 826, `band.js` 204,
  `index.js` 171, `finish.js` 60. Outside the folder: `site/watch3d/kit/stage.js` (the strap contract, the
  full-screen list and the report after a swap, about 100 lines), `site/watch3d.js` (the page's list and the
  address, about 60), one line in `site/index.html`, and `--query` in `tools/watch3d-shots.sh`. With the movement
  merged: blue 765,795 triangles in 130 draw calls, 89 geometries, 39 textures; brown 799,743, 122, 88, 39. The
  clasp is 5,788 triangles, the blue strap 136,832, the brown strap and buckle 142,962 and 33,264.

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

### Strap checks, 2026-12-10 (branch `sporaktu/portugieser-strap`, main merged at `40094ff`, then at `a2d2bf5`)

Headless Chromium on the graphics card (RTX 5090 renderer string, not software drawing).

- **Six views, each strap:** exit 0, no console message, no warning, blue (default) and `--query strap=brown`, plus
  three clasp close-ups each at twice the page's size, run again after merging the movement (`a2d2bf5`). Blue:
  765,795 triangles, 89 geometries, 39 textures. Brown: 799,743, 88, 39.
- **Brown is the brown of main** (checked against `40094ff`, before the movement was merged): the six brown views and main's six Portugieser views differ only where the page
  now shows the Strap list (607 pixels in a 129 by 40 box); the watch's pixels are identical, as are the counts.
- **The Explorer is unchanged:** its six views from main and from this branch are pixel-identical.
- **Switching, on the page and in full screen** (a script choosing in each Strap list): brown, blue, brown, blue.
  Each strap's triangle, geometry and texture counts are the same on every visit and equal to those on arriving at
  `?strap=brown`, so nothing is left behind. The address gains `&strap=brown` and loses it for blue; the page's and
  full screen's lists follow each other. No warnings.
- **Pictures after a switch equal pictures on arrival:** the clasp view of each strap, reached by switching, is
  pixel-identical to the same view loaded with that strap, on the page and in the browser's real full screen
  (entered by a mouse press on the button; the full-screen Strap list showed and worked there). In one later run
  the page's blue pair differed in 0.4% of pixels, all inside the case-back window: the rotor sways with the
  running clock on the page, so the two pictures caught it at different angles; the strap's pixels matched.
- **Three choices in a row without waiting** (brown, blue, brown) end on brown with brown's counts.
- **Another watch and back:** picking the Explorer hides the Strap list and drops `strap=` from the address;
  picking the Portugieser again shows it on the blue strap.
- The strap solver's own checks: lap room 0.01 mm (blue) and 0.048 (brown), fold room 0.10; the clasp's: cover gap
  0.12 mm over the leather, blade room 0.125, post room 0.10, slot to hole 0.85, stack 5.5 mm.

## Night view: no lume (2026-12-11)

The Portugieser Chronograph IW371605 has no lume on its hands or markers, so nothing here is tagged with
`userData.lume`: at night the watch goes dark with the room and only the moonlight's edge on the case shows. The
movement behind the sapphire back goes dark too (its ruby's glow and the dusk over the plates are turned down).

- Sources: https://dmarge.com/iwc-portugieser-chronograph ("no lume applied to the hands or markers") ;
  https://shop.sandiegojewelrybuyers.com/pages/watches/iwc-portugieser-chronograph-iw371605 ("Lume: None")
