# Rolex Explorer 36, ref. 124270: notes on the 3D model

A Fable 5.2 build on branch `sporaktu/explorer-fable`, cut from `e36e9a7` and merged up to `f7f188c` (the zoom and
slow-turn change). Built on 2026-12-10, started 17:34 EST. Research and every source:
`research/watch3d/explorer-124270.md`. The dial it belongs to is "Expedition 3-6-9"
(`?dial=expedition-3-6-9&full=1`).

## Which watch

- The current 36 mm Explorer, **124270**: Oystersteel, black lacquer dial, smooth polished bezel, no date, Oyster
  bracelet. A research agent confirmed the reference and its figures before `dims.js` was written.
- **The 40 mm 224270 shares the design**: the same dial layout, hands, calibre 3230 and clasp, scaled up (40.0
  across, 11.6 thick, 21 between the lugs, about 47.5 lug to lug). It is not modelled. Building it would mean a second
  `dims.js` and `band.js`; the part files take their sizes from those two.
- **The clasp is an Oysterlock, not a plain Oysterclasp.** The task named an Oysterclasp with Easylink. Rolex's
  own description, quoted by its retailer, is a "folding Oysterlock safety clasp with Easylink 5 mm comfort extension
  link": a cover with a fold-over safety catch. That is what is built.

## How it was built

- I wrote the research file, `dims.js` (every shared size and the seams between parts), `band.js` (the bracelet as
  numbers, with the solved loop and its checks), `coronet.js` (the emblem) and `index.js` (assembly) first, with
  placeholder parts, so the loop check passed and could fail from the first commit.
- Five agents on the same model then built the parts at the same time, each owning its files: `case.js`;
  `bezel.js` with `back.js` and `hands.js`; `dial.js`; `bracelet.js`; `clasp.js`. I looked at their pictures,
  settled what they asked of the shared figures (a thicker lug tip, the lume dot's place, a flatter run into the
  clasp), assembled the watch and checked the seams.
- Cheaper agents did the web research, fetched the reference photographs, and ran the six views, close-ups,
  comparisons and behaviour checks.
- Nothing in `site/watch3d/kit/` was changed. Outside this folder and the research file, the only change is the one
  line in `site/watch3d.js` that registers the watch.

## What is modelled

- **Case:** one outline a side from lug tip to lug tip, 36.0 across; polished flanks that roll under; brushed tops
  with the grain along the lugs, meeting the flank at a sharp edge; lug ends that roll over; spring bars.
- **Crown:** 6.0 across, 24 flutes, on a tube, with the coronet over one bar in relief on its end (Twinlock).
- **Bezel:** smooth, polished all over, 35.4 across: an upright band and a domed slope.
- **Crystal:** flat, 0.9 proud of the bezel, with a gasket ring under its edge.
- **Dial:** gloss black; printed wording and a 60-place minute track; an applied coronet; applied surrounds filled
  with lume for the triangle at 12, the 3, 6 and 9, and eight batons. The numerals are cut geometry with their
  counters open to the dial. The rehaut is engraved `ROLEX` all round.
- **Hands:** Mercedes hour hand, sword minute hand, seconds hand with its lume dot and round counterweight.
- **Case back:** plain and solid: a polished slope, 132 flutes, a brushed cone and flat centre.
- **Bracelet:** three-piece solid links, each one rigid piece (two outer bars and a centre bar set half a link
  along), five a side, joined by screws with slotted heads on one flank. Brushed tops, polished flanks. It tapers
  from 19 to 14.6 mm, mostly by the outer rows. Solid end links fill the gap between the lugs. Draped as a closed
  loop for a wrist of about 180 mm.
- **Clasp:** one body across the seam: a cover with a raised centre band and chamfers, a fold-over safety catch
  with the coronet, knuckles at both ends, two blades and the Easylink link on the wrist side.

## Behaviour

- Hour, minute and seconds hands show the reader's time. The seconds hand moves in 8 steps a second (calibre 3230).
- Nothing else on this watch is worked by the reader: there is no date and no turning bezel, and the crown is
  screwed down. `press` is empty.
- Drag turns the watch; wheel, buttons, keys and pinch zoom; left alone it turns slowly by itself (all from the kit).
- At the frozen time used for pictures (10:08:30) the hands stand at 304.25, 51 and 180 degrees.

## Tricks, stated

- **The crystal reflects less than the kit's glass** (`GLASS` in `bezel.js`, set on this build's own copies of the
  kit's materials). At the kit's setting the flat crystal turned the black dial navy.
- **The dial's lacquer reflects about half what real lacquer would** (`specularIntensity: 0.55` in `dial.js`). A true
  gloss read slate grey under this studio.
- **The rehaut's shading is leaned back** (its shape is not), so the polished ring mirrors the studio rather than
  reading as a black gap.
- **Dark fillers in the bracelet's slits and dark washers round its screws** shut gaps the page showed through.
  They are flat black, not real depth.
- **The crystal's edge has a faint glass body** so that it shows against the pale page.
- **Canvases are drawn in software** (`willReadFrequently`), as on the GMT: with the graphics card nearly full, a
  large canvas drawn on the card can come back blank.
- There is no `about.light` and no `about.views`: the studio, lamps, exposure and the six views are the kit's.

## Estimates

Every figure in the research file is marked stated, measured or estimate. The ones that shape the model most:

- **All heights but the total.** Thickness is stated (11.55 used, from 11.5 to 11.7). Mid-case 5.4, bezel 3.1 and
  the lug's fall of 3.9 are proportions read off one close photograph of the two-tone 124273, which has the same case.
- **The lug tip is 3.4 thick**, a little more than a link (3.2), so that the first link does not hang far below it.
- **Crown:** 6.0 across where the photograph measures 5.8. Its end mark was legible in no photograph; a steel
  Twinlock crown carries the coronet over one bar, and that is drawn.
- **Case back:** diameters from a photograph in perspective (within 5 per cent); 132 flutes counted over the far
  half of the ring (fair range 128 to 138); flute depth and heights by eye.
- **Crystal thickness 1.9, rehaut height 1.4,** and every height inside the crystal (dial, markers, hands), which
  are stacked with 0.15 or more between each.
- **Bracelet:** pitch 10.2 and thickness 3.2 are measured off a photograph of the bracelet lying tilted along an
  inch rule. The corner rolls, the crowns of the bars and the screw sizes are by eye.
- **How the bracelet hangs.** With only five 10.2 mm links a side, the joints open 19.5, 29.6, 35.0, 31.7 and 22.2
  degrees from lug to clasp. The kit's default limit of 24 degrees was set for small links; `band.js` sets 40 for
  this bracelet. The first link leaves the end link pointing 42 degrees down.
- **Clasp:** cover 24.9 long and 16.2 wide (measured, stated); 36 pin to pin is an estimate. Everything on the wrist
  side is an estimate: no photograph of the open clasp was found, so the blades follow how a Rolex folding clasp
  works and carry no wording.
- **The print's type.** `ROLEX` is drawn letter by letter after the photograph; the other lines are set in Jost at
  the measured sizes, not the maker's own letters. Wording under the hands in the photograph was placed by estimate.
- **The serial on the rehaut at 6** (`7R2K81N5`) is invented, to show the engraving; it is no real watch's number.
- **Colours** by eye from the dealer photographs. The lume is white, as it is by day.

## Known faults

- Seen square from the side, the polished flank reads dark above and light below; from three-quarter views it is
  right. The GMT has the same fault.
- The dial is black face-on and veils grey at glancing angles, because the flat crystal mirrors the studio.
- At low angles the hour hand's polished spokes and its lume both go near white, and the Mercedes pattern washes out.
- The crown is taller than the mid-case and the flank rolls under, so from below the crown's neck can be seen.
- The crown's end face shows a faint circular grain from the way it is turned; the real one is plain satin.
- The grain on the rolled lug ends is stretched.
- The first link and the end link's centre tab reach 0.8 to 1.0 below the lug's underside at the tip.
- The gap between the end link's shoulders and the first link is a little wider than in the photograph.
- A photograph of the back shows screws only in the links near the clasp (the removable ones). The model puts a
  screw at every joint.
- The end link's underside is a plain floor without spring-bar slots; the engraving between the lugs is left out.
- The clasp's walls are 2.8 tall where the photographs suggest 3.5 or more; the catch is 10.35 long, not 10.6; the
  knuckles at the hinge end are about 5.5 long against 4.5. From inside the loop the inner blade reads near white.
- The coronet on the clasp and crown is squatter than the photographed emblem.
- The back's flutes are plain V cuts where the real ones are slightly teardrop-shaped, and its polished slope looks
  closer to satin in the photograph.
- The crystal's laser-etched coronet at 6 is left out.
- There is a small step in the silhouette of the case's underside corner by the lug at 12, seen from underneath.
- The upper lug tops and the first links above them are pale in the front view and come close to the page's colour.

## Not done

- No release note in `site/releases.js` and no README change.
- The clasp does not open and the Easylink does not extend.
- Not checked on Safari or a real phone.

## Measures

- Started 17:34 EST, finished 19:10 EST on 2026-12-10: 1 hour 36 minutes. The five part-building agents ran in parallel for
  about 50 minutes of it, with cheaper agents for the lookups and checks.
- Lines in this folder: 2,944 of JavaScript in 11 files (bracelet 630, dial 573, clasp 489, case 334, bezel 246,
  hands 209, band 130, dims 125, back 105, coronet 53, index 50), plus this file. Research file: 169 lines.
- Lines added to or changed in `site/watch3d/kit/`: none.
- Drawn each frame: 537,355 triangles in 153 draw calls, 65 geometries, 9 textures (the Navitimer: 394,401, 311,
  132 and 21; the GMT: 823,217, 285, 109 and 13).

## Checks run on the finished watch

All on this machine's graphics card (`ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5090/PCIe/SSE2, OpenGL ES 3.2)`).

- The six views with the kit's own tool, strict, twice: exit 0, no console message, no warning; the two sets
  differ by at most 119 pixels and 1 level. One further run stopped part way because the browser could not get a
  graphics context (the card was nearly full, with other builds running); it passed when run again.
- Nine close-ups at 40 to 70 mm (dial, numerals, crown, lug, clasp, links, case back, bezel), sixteen shots round the watch
  from below and above, and the end links from underneath on the final code: no page colour through a seam.
- The loop check on the watch's own `buildBracelet`: passes (12 pins, 10 links, largest joint turn 35 degrees);
  fails with `segments=3`, so it can fail.
- Switching between the three watches five times round: one 3D canvas, and each watch's triangle, geometry and
  texture counts the same on every visit.
- Live clock: at 18:51 the hands showed 18:51 and moved between two shots 2.6 seconds apart.
- Zoom buttons, wheel and a 150-pixel drag each change the picture; reset returns the first view exactly.
- Left alone for 6 seconds it starts to turn, and kept turning for 100 seconds with no console message.
- Firefox 161, headless, on hardware WebGL: the watch draws, no console message.
- **Navitimer and GMT unchanged.** The branch's `site/` differs from main's only by this folder and the one line in
  `site/watch3d.js`. Both watches report the same triangles, draw calls, geometries and textures on the branch as on
  main. Pixel comparison of the six views was noisy on this machine: two runs of main's own code differed by up to
  3,037 pixels in a view (Navitimer back), and branch against main differed by no more than that (at most 2,506).
  On a rerun the GMT's views matched main's within 6 pixels and 1 level.
- Not done: Safari, a real phone, a frame-rate measurement.

## Night view: the lume (2026-12-11)

Tag in `index.js`: `M.lume.userData.lume = { color: '#3a8cff', strength: 1 }`. Rolex's Chromalight glows blue.

- Glowing: the dial's lume (one mesh: the triangle at 12, the 3, 6 and 9 and the eight batons), `hour hand lume`,
  `minute hand lume`, `seconds hand lume` (the dot).
- The seconds dot is lumed on one source's word only; the rest is in Rolex's own brochure: "the 3, 6 and 9 numerals
  are filled with a luminescent material emitting a long-lasting blue glow, like the hour markers and hands".
- Sources: https://assets.rolex.com/api/brochure/en-us/explorer/m124270-0001.pdf ;
  https://www.watchguys.com/pages/rolex-explorer-124270-review ;
  https://www.watchguys.com/blogs/watch-comparisons/rolex-explorer-114270-vs-124270

## Bracelet link shape (2026-12-20)

The owner's note on every Oyster on the site: "The links have more of a curve on the outside to prevent that
squared off look ... The real one is more elegant and sleek." A separate review (measured on photographs of real
bracelets) found the cause: every bar ran a quarter of a pitch past its screws, so its end swung out of the band as
the joint turned and the rows shingled, and the tops were not tangent to the ends. The bracelet is now laid out as
the real one is (`kit/knuckle.js`; `docs/watch3d-playbook.md` section 4.1 has the measured ratios and their
sources): one screw a link; the two outer bars end in a round about the link's own screw and stop crisp a gap short
of the next link's round; the centre bar is the mirror image, with its round about the next link's screw. A round
turns inside itself, so nothing leaves the band at any angle, and each link's top and underside are curves tangent
to both rounds: the outside of the bracelet is one smooth band crossed by seams, the rows' seams staggered by a
thickness and a gap (about 0.3 of the pitch, where they were half a pitch apart). The screw sits in the middle of
the round end. The brushing's grain runs on from link to link. `checkBand` runs in every build and fails it when
the tops wander more than 0.10 of the thickness about a smooth band, step more than 0.05 at a seam, or differ by
more than 0.04 between rows. Where an earlier section of this file describes the links' shape, their layout or
gives the counts, this section replaces it.

- **Trick, stated:** each link's top is made for the two turns its own joints have in this loop (`FOLLOW = 1`), so
  the band is exactly smooth. A real bracelet's links are all alike, made for one turn of about 20 degrees;
  `FOLLOW = 0` builds that, and on this loop it fails the band check (tops wander 0.168 of the thickness, step
  0.083), because the loop's turns run from a few degrees to its largest.
- Changed figures: `band.js` `endGap` 0.5 to 0.16 (0.016 of the pitch), and `barsOf` (the layout above). Pitch 10.2,
  3.2 thick, 19 to 14.6 mm are unchanged. The thickness is 0.31 of the pitch, heavier than the 0.28 measured on the
  Oyster Perpetual's bracelet; it stays, because the clasp and the end link are fitted to it and no measured figure
  for this reference was found.
- All links brushed, as the 124270's are; polished sides.
- Measures: 516,195 triangles in 153 draw calls (before: 537,355 in 153); bracelet 70,756 triangles; `bracelet.js`
  583 lines (was 630).
- Checks, graphics card (ANGLE, NVIDIA RTX 5090), strict six views and two link close-ups
  (`links-side=90,0,60,0,31,-12`, `links-top=0,65,60,0,31,-12`): exit 0, 0 warnings. Loop check: passes (12 pins,
  10 links, 138 mm, largest joint turn 35 degrees). Band check: tops wander 0.03 of the thickness, step 0.021,
  rows differ 0.015. Least room between bars 0.16.
- Still true: the first link hangs 0.91 below the lug's underside; the end link's centre tab now only 0.39.
- Before and after: `~/Pictures/watch3d/oyster-bracelet/explorer-before-after.jpg`.
