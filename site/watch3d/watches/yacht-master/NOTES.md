# Rolex Yacht-Master 40, ref. 126622: notes on the 3D model

The Fable 5.2 build, on branch `sporaktu/yachtmaster-fable`. Built on 2026-12-10, started 18:56 EST. Research, every
source and every measurement: `research/watch3d/yacht-master-126622.md`.

The watch is the 126622-0001: Oystersteel case, a turning bezel in 950 platinum with its scale in relief, the slate
("dark rhodium") sunray dial with a light-blue seconds hand and model name, on the three-row Oyster bracelet with
the Oysterlock clasp. On the site it is the face "Slate dial, platinum bezel" (`?dial=slate-dial-platinum-bezel`).

## How it was built

- I wrote the research file, `dims.js` (every shared size and the seams between parts), `band.js` (the bracelet as
  numbers, with its loop solved), `coronet.js` (the emblem) and `index.js` (assembly and the bezel's behaviour) first.
- Five agents on the same model then built one part each, at the same time, from those files: `case.js`, `bezel.js`,
  `dial.js` with `hands.js`, `bracelet.js`, and `clasp.js` with `back.js`. I looked at their pictures, ruled on the
  figures they disputed, assembled the watch and checked the seams and the close views.
- Web searches and the photograph hunt were done by Sonnet agents, as were the final six-view run, the check that
  the other watches still draw the same, and the pointer test of the bezel.
- Nothing in `site/watch3d/kit/` was changed. Outside this folder and the research file the branch adds one face
  line to `site/dials.js` and one row to `WATCHES` in `site/watch3d.js`.
- I did not open the other teams' branches. Their watches came in only through merges of `main`.

## What is modelled

- **Case:** one polished body from lug tip to lug tip with both crown guards. The lug tops are polished, as on the
  real watch (the GMT's are brushed), and crowned across their width so they mirror a gradient and not one tone;
  the flank's rounded section runs into the top through a soft radius.
- **Crown:** Triplock: 24 flutes, the emblem and three dots in relief on its end.
- **Bezel:** 60 polished scallops, one to a minute; a polished outer rim; a blasted ground; and the scale as real
  solids standing 0.24 mm off the ground with polished tops: the triangle, 10 to 50, six long bars, and single
  minute bars in the first quarter. It turns.
- **Crystal:** flat, chamfered, standing proud of the bezel; the date lens as a dome on top.
- **Dial:** a metallic slate plate brushed in rays, with the print in the same 4096-pixel picture (137 pixels a
  millimetre); applied white-gold markers with lume; the applied emblem; the engraved rehaut; a date window with
  depth.
- **Hands:** Mercedes hour hand, minute hand, light-blue seconds hand with its lume disc and tail disc, roofed so
  the polished faces catch light.
- **Case back:** flange, 144 flutes in real geometry, a smooth ring and a straight-grained centre disc. No wording.
- **Bracelet:** three rows of solid links, two pitches long and staggered by one, brushed outer rows and polished
  centre row, tapering from 20 to 17 mm, with fitted end links, draped in a closed loop; screw heads on the three
  outer pairs nearest the clasp on each half.
- **Clasp:** one body across the seam: cover with the polished centre strip, fold-over catch with the emblem, two
  blades, the Easylink link, centre knuckles at the two last pins.

## Behaviour

- Hour, minute and seconds hands show the reader's time; the seconds hand moves in 8 steps a second.
- The date shows today's date.
- The bezel turns both ways. The real one has 120 clicks of 3 degrees. One click is too small a move to see as the
  answer to a press, so **a press on the grip edge turns it one minute of the scale (6 degrees, two clicks)**:
  clockwise on the 3 o'clock side, back on the 9 o'clock side. A drag that starts on the grip edge turns the bezel
  with the pointer in real 3-degree clicks. A drag that starts anywhere else turns the watch.

## Numbers

| | |
|---|---|
| Triangles, as the page reports them (shadow passes counted) | 1,232,199 |
| Draw calls | 103 |
| Geometries, textures | 60, 12 |
| Triangles by part, as each part reports its own | case 148,450; bezel 188,067; back 27,008; bracelet 208,792; clasp 19,803 |
| Dial and hands, as the page counts those two alone (shadow passes in) | 79,167 |
| Warnings, console errors | none |

For comparison, by the same counter the GMT is 823,217 triangles and 285 draw calls, the Navitimer 394,401 and 311.

## Sizes: what is sourced and what is not

Sourced (maker or two agreeing sellers; see the research file): 40 mm across, 11.6 thick, 47.1 lug to lug, 20
between the lugs, calibre 3235 (so 8 steps a second and an instant date), polished case, blasted bezel ground with
polished relief, Oyster bracelet with brushed outer and polished centre links, Oysterlock and Easylink.

Measured on photographs, good to about 0.3 mm (0.1 for small widths): every radius of the bezel and dial, the
scale's figures, the wording's places and sizes, the hands, the lug outline, the crown, the bracelet's pitch (5.1)
and the clasp's length.

Estimates, with nothing behind them but judgement:

- **Every height except the 11.6 total.** The stack is the GMT model's, lowered 0.4 mm. Whether 11.6 counts the
  date lens is not known; here it is the crystal's flat top to the back's lowest point, and the lens adds 0.9.
- **The bezel's section:** how deep the ground lies under the rim (0.22), the relief's height (0.24), the depth
  and length of the scallops.
- **Scallop count, 60.** Counted as five in 30 degrees; a second method gave 54 to 59.
- **Bezel clicks, 120.** Commonly said; not on a page I would cite.
- **Bracelet width at the clasp, 17.0.** Sellers say 16; the flat photograph measured 17.4, give or take 0.6.
- **Link thickness** (3.2), the links' end shapes, and everything under the clasp's cover (no photograph of the
  open clasp was found; the blades and Easylink are built as the GMT model's, by knowledge of the type).
- **The back's rings** inside the flutes, and the lug crown (0.22).
- **Colours:** slate plate, light blue (#45aee0 off the photograph), platinum a touch whiter than the steel.

Where a builder measured something different from `dims.js`, the built figure stands and is marked `// LEAD:` in
its file: the blasted ground runs in to r 15.5 (not 15.7; the inner polished lip is a sliver); long bars are 1.0
wide and minute bars 0.5; single-minute bars stand at 1 to 4, 6 to 8 and 12 to 14 only (the "10" takes the places
of 9 and 11); the Mercedes ring is 2.6 across its rim; the seconds hand's tail disc is centred 4.7 out. The research
file gives the minute hand as 12.05 and the seconds hand as 13.1 as measured; `dims.js` rounds them to 12.1 and
13.0.

The clasp is shorter in sight than measured: the photograph gave cover 25 and catch 8.5, but the draped links
leave 28.2 mm between the last outer links, so the catch is 8.2, the cover in sight 19.7, and the 25 counts the
cover's tongue under the catch.

## Tricks, stated

- **The date lens does not bend light.** The date is drawn at its magnified size on the dial under it. Square on
  and up to about 30 degrees off this reads right; further round, the lens's outline slides off the date window,
  which a real lens would not let it do. The GMT model has the same limit.
- **The relief on the bezel has a shaded corner** 0.16 mm wide round every figure, wider than the real dark line.
  Without it the pale figures on the right of the bezel vanish against the pale ground in the front view.
- **The rehaut** has leaned normals and its own small light tent so the engraving reads, as on the GMT.
- **The bracelet's gaps are shut with dark fillers**, a sheet in each hairline and a bar between links of a row,
  rather than with modelled pins and bores. A test of 1.44 million straight lines through the gaps found none that
  passes through the band, except in the outer 0.2 mm at the band's edge.
- **The links are not separate objects.** The draped pose is baked and the geometry merged by finish, one set a
  half, drawn twice. Nothing on the bracelet moves, and this is what keeps it to 6 draw calls.

## Where it falls short of the photographs

- **Bezel tones.** In a studio photograph every polished figure is near white on a mid-grey ground. In this stage's
  dark room the tops mirror the room, so they are dark at 6 o'clock and mid grey at the top and right, and the
  ground is lighter than the real one. It reads, and it is how the watch looks in a dim room, but it is not the
  catalogue look. The 2 of 20, the 0 of 40 and the bars at 12 to 14 are the weakest in the front view.
- **Scallops.** From the side at 30 mm they read more as upright flutes than as thumbnail scoops, each hollow ends
  in a small bright ring, and almost no plain band shows below them.
- **Side view.** Square from the side the polished flank is mostly dark with thin highlights, as on the GMT.
- **Lug tops.** The crown is less than 0.22 near the bezel (it would poke through), and the outer edge of the top
  sits about 0.1 below the figure in `dims.js`. A small dark speck shows near one lug tip's edge in some views; it
  moves with the view, so it is taken for a reflection of the room, not a hole.
- **Crown guards** look a little bulkier than the photographs, and the underside's bottom edge is sharp.
- **Dial.** The bright wedges of the sunray stand near 1:30 and 8:30 in the front view, where the photograph's run
  from 12 to 6: that follows from where the stage's lamps are. The painted rays show as streaks at 30 mm, coarser
  than real brushing. At a glancing angle the dial pales to silver and the wording loses contrast.
- **Hands.** The polished blades go near black in oblique views where they mirror the dark room; the hubs'
  chamfers show broken arcs.
- **Screw heads** show on one edge for the 12 o'clock half and the other edge for the 6 o'clock half. That is what
  the clasp photograph shows too (slots on one half, plain ends on the other), but it comes here from the second
  half being the first turned round, not from a count of the real bracelet's screws.
- **Clasp sides.** Edge on at 40 mm the catch's arm reads as a plain slab standing off the cover's side, and the
  hinge ends by the last links are simple rounds.
- **Not checked from inside the loop:** the stage's camera guard keeps the camera outside the bracelet, so the
  inner faces of the last links by the clasp were looked at with the clasp alone.
- **The first outer links** hang about 1.8 mm below the lug undersides at their tips.

## Checks

- `tools/watch3d-shots.sh --scale 2` (the six views and seven close-ups, strict): exit 0, no warnings, no console
  errors, on the graphics card. Run at commit `6ae6a06`; the only changes since are merges of `main` that touch
  the two registration lines, after which the hero view and the live page's console were checked again.
- The bezel under a real pointer in headless Chromium: one press at 3 o'clock moves the triangle 6 degrees
  clockwise, five presses 30, five at 9 o'clock bring it back, a drag round the edge from 3 to 6 carries it 90
  degrees with the watch still facing front, and a drag that starts on the dial turns the watch and not the bezel.
- `node tools/watch3d-loopcheck.mjs . yacht-master`: passes (20 pins, 18 links, 125.8 mm, largest joint turn
  21.6 degrees, 0.14 mm least clearance between links of a row); with `segments=5` it fails, as it should.
- The other watches: no file of theirs or of the kit differs from `main`. The Navitimer's and the GMT's six views
  were shot from `main` and from this branch and compared with `tools/watch3d-compare.py`. The GMT is within the
  limits on every view. The Navitimer is within them on five and over on `back` (1,749 pixels, largest difference
  203), which is what `main` shot twice gives against itself (1,731 and 203): that view's own noise.
- `?parts=case,bezel` (development only) builds just those parts and turns a part's failure into a warning. The
  six-view run is made without it, so any failure there is an error.

## For whoever tends the page

This branch's face and the Portugieser's make forty-five faces in `site/dials.js`; the comments at the top of that file and at the head of `D`,
and the table in `README.md`, still say forty-three. I left them, as they are outside this job's files.

## Night view: the lume (2026-12-11)

Tag in `index.js`: `M.lume.userData.lume = { color: '#3a8cff', strength: 1 }`. Rolex's Chromalight glows blue.

- Glowing: `marker lume`, `hour hand lume`, `minute hand lume`, `seconds hand lume` (the disc).
- The seconds disc's lume is not confirmed by a source; the model already had it as lume, and it is kept.
- Sources: https://www.bobswatches.com/pre-owned-rolex-yacht-master-40-slate-chromalight-dial-ref-126622.html ;
  https://majestixcollection.com/blog/watch-review/rolex-yacht-master-40-126622-review/

## Bracelet link shape (2026-12-20)

The owner's note on every Oyster on the site: "The links have more of a curve on the outside to prevent that
squared off look ... The real one is more elegant and sleek." The links were flat-topped blocks with a thin chamfer,
so the bracelet wrapped the wrist as a polygon of plates. The link's shape now comes from the kit
(`kit/link.js`, `OYSTER`; `docs/watch3d-playbook.md` section 4.1 has the measured ratios and their sources): every
link is cut from one smooth line through the solved loop (`bandLine`), so each is the gentle arch it is on the
watch and the outer face of the whole bracelet is one curve with hairline joints; the ends are eased by a small
radius, the edge between the brushed top and the polished side is a true radius, and the side face stands out in a
slight dome. This watch's own figures (pitch, widths, taper, thickness, end links, clasp) are unchanged unless
listed below. Where an earlier section of this file describes the links' shape or gives the counts, this section
replaces it.

- Changed figures: none in `band.js`. The local sweep and profile helpers in `bracelet.js` moved to the kit.
- Brushed outer links, polished centre links (satin on the wrist side), polished sides.
- Measures: 1,154,199 triangles in 103 draw calls (before: 1,232,199 in 103); bracelet 168,472 triangles in 6
  meshes; `bracelet.js` 370 lines (was 568).
- Checks, graphics card (ANGLE, NVIDIA RTX 5090), strict six views and two link close-ups
  (`links-side=90,0,60,0,30.2,-10`, `links-top=0,68,60,0,30.2,-10`): exit 0, 0 warnings. Loop check: passes (20
  pins, 18 links, 125.8 mm, largest joint turn 21.6 degrees, 0.14 least room between links of a row).
- Before and after: `~/Pictures/watch3d/oyster-bracelet/yacht-master-before-after.jpg`.
