# Rolex Yacht-Master 40, all versions: notes on the 3D model

The first part, of 22 December 2026, covers the five versions and what the watch is made of now. The second, "The first build", is the notes of
the watch as it was built on 10 December for 126622-0001 alone; where the two differ, the first part is right. Research:
`research/watch3d/yacht-master-family.md` for the range, `research/watch3d/yacht-master-126622.md` for the first build.

## Which watches

Every Yacht-Master 40 on Rolex's own pages in 2026, listed in `models.js`: 126622-0001 (slate dial, platinum bezel), 126622-0002 (bright blue),
126621-0001 and -0002 (steel and Everose gold, chocolate or black dial) and 126655-0002 (Everose gold, black Cerachrom bezel, black Oysterflex). It
opens as 126622-0001, drawn exactly as before: the pictures of it from before and after the change have no differing pixel in day and night light, and
in the display case they differ by no more than two pictures of the old build do.

## How a version is put together

`about.options` (site/watch3d/kit/options.js) holds the axes metal, bracelet and dial and the references; `?ref=126655-0002` opens one. Every version is
one Rolex sells; a choice that is not sold moves to the nearest that is, and the line under the watch says so. A change builds only the units it
touches and frees the old ones:

| Unit | Parts | Changes with |
|---|---|---|
| body | case, crown, back | metal of the case |
| ring | bezel | metal of the bezel's scale and grip |
| face | dial, hands | dial, metal |
| band | Oyster and its clasp, or Oysterflex and its clasp | bracelet, metals |

The parts are shared by the sizes of the Yacht-Master and stand in `site/watch3d/families/yacht-master/`; this folder holds what is the 40's own.
All files below without a folder are there.

- `build.js` puts the parts together and changes versions. `size.js` turns a watch's `dims.js` into the size the parts are made for: a figure that
  stands in a part file is the 40's, and another size gives its own under the same name (`size.own`).
- `finish.js` says which part of a version is of which metal. Gold is the steel's own reflections taken through two colours, one for the shadows and
  one for the lights, with the Datejust's curves (`golden` in `site/watch3d/families/datejust/finish.js`).
- `faces.js` has a row for each dial. Slate, blue and chocolate are brushed in rays; the black is a plain fine-grained coat. The colours of blue,
  chocolate and black were fitted to Rolex's fronts of the same watches, with the slate dial as the measure of how this page's light changes a colour.
- `bezel.js` makes the scale in platinum, in Everose (blasted ground, polished figures) or in black Cerachrom (matt ground, polished figures).
  **Stated trick:** those black figures mirror a room painted for them (`scaleroom.js`), light and dark round the ring as on Rolex's fronts; in the
  site's own light they went as dark as the ceramic beside them. The platinum and Everose scales have none.
- `turn.js` is the bezel's behaviour, unchanged.
- `site/watch3d/kit/oysterflex.js` is the strap. It stands in the kit because Rolex wears it on the Daytona and the Sky-Dweller too.
- `?parts=`, a tool of the first build, is gone.

## The Oysterflex

One moulded strap in two halves, from the round case wall between the lugs to the two screws of the clasp, so that the clasp hangs where it hangs on
the bracelet. A raised rib runs down the middle and on between the clasp's gold wings; beneath, the strap is hollow with two cushions. OYSTERFLEX
stands in the wall of the 6 o'clock half on the crown side, and the coronet, ROLEX, 350501 and the length's letter on its wrist side.

- `solveOysterflex` works the strap out as numbers, `checkOysterflex` refuses one that touches the bezel or the case back, bends too tightly or stands
  off the lugs, and both run without a browser.
- **On the wrist** the two halves are longer or shorter for a bigger or smaller wrist and the clasp stays whole, as with the real strap, which is
  sold in lengths (`lengthen` in `site/watch3d/kit/wrist.js`).
- The clasp is the Oyster's in gold. Rolex fits the gold watch with the Glidelock; closed, as here, it does not show.
- Estimates: the strap's thickness and its width at the clasp are read off pictures, and the cushions' depth off Rolex's film. No published figure was found.

## Wording

As on Rolex's pictures: the slate dial prints YACHT-MASTER in light blue, the others in red; ROLEX is in rose on the chocolate and black dials. Everything
else is white. The rehaut's engraving and its serial number at 6 are the first build's.

## The steel case from above, corrected on 22 December 2026

The first build's steel case was 19.6 mm from the middle to the flank at 9 o'clock, so the bezel hid it. Rolex's fronts of the 126622 and the 126621 (one outline, to the
pixel) show 0.7 mm of case outside the bezel there. The bezel was right, the case too narrow, and its lugs up to 0.8 mm too wide a side. The outline
now follows Rolex's, left side, to 0.02 mm on average and 0.04 at most (`flankX()` in `families/yacht-master/size.js`); the lug's end has a crisp corner and runs back 0.22 mm to it; the
flank's top edge is 0.42 inside the outline, not 0.7, for the band Rolex's picture shows beside the polished top.

- The gold 126655 is another case: on Rolex's front its bezel hides it. It keeps the outline it was built with, as `metals` in `dims.js`.
- On the crown side Rolex's lugs are up to 0.5 mm narrower than on the other at |y| 12 to 16. The model is the same on both sides.
- The 37 and the 42 need no such change: on Rolex's fronts of all seven the bezel hides the case at 9 o'clock, as it does here.

## What is wrong and was kept

- **The lug tops** fall earlier than Rolex's side view shows. The default watch was to stay as it was, so this was not changed; the 37 and the 42 were
  measured on their own.
- **The gold case's lugs** are wider than on Rolex's front of the 126655: by about 0.7 mm a side at |y| 18. Its bezel hides the case at 9 o'clock there as here.
- Everything under "Where it falls short of the photographs" below still holds for all five.

---

# The first build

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
- (Gone since 22 December 2026.) `?parts=case,bezel` (development only) builds just those parts and turns a part's failure into a warning. The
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
  `FOLLOW = 0` builds that, and on this loop it fails the band check (tops wander 0.132 of the thickness, step
  0.063), because the loop's turns run from a few degrees to its largest.

This watch needed more than the others. Its band hinged every 5.1 mm, with the outer pairs and the centre links as
separate links two pitches long; a real Oyster hinges once a link. The loop is solved again at one screw a link.

- Changed figures, `band.js`: `pitch` 5.1 to 9.41 and `segments` 9 to 5 (five links a half); `head` 17.0 to 15.85
  (the clasp's rods move in, so that its body still ends at 14.1, a gap short of the last links' rounds; the 1.15
  it gave up went to the links, and the loop is still 125.8 mm round); `taperLength` 45.9 to 47.05; `thicknessUp`
  and `thicknessDown` 1.65 and 1.55 to 1.6 and 1.6 (still 3.2 thick, now even about the screws: 0.34 of the pitch,
  heavier than the 0.28 measured on the Oyster Perpetual's bracelet, kept because the clasp and the end link are
  fitted to it); `endGap` 0.14 to 0.15; `maxTurn` 35 degrees; `rowsOf` gave way to `barsOf`.
- The last link is the one exception to the layout: the clasp holds screw 5 with a centre knuckle, so that link's
  outer bars are round at both ends and its centre bar crisp at both (`knuckleLink`'s `both` and `between`).
- `clasp.js`: its two knuckles are true rounds of the band's radius about their rods; `sag` 0.75 to 0.652 (the same
  curve, measured at the nearer rods); the bar under each wedge is 0.35 shorter; its clearance checks are made
  against the last link's real bars. Cover, catch, blades, emblem and their sizes are unchanged: 19.7 of cover in
  sight, 8.2 of catch, 28.2 between the last links.
- The end link: its tongue ends in a round about screw 0, which the line of its top runs into without a corner; the
  shoulders stop a gap short of the first link's rounds.
- Brushed outer links, polished centre links (satin on the wrist side), polished sides. Slotted screw heads on the
  three links nearest the clasp on each half, each in the middle of its link's round end.
- Measures: 1,044,135 triangles in 103 draw calls (before: 1,232,199 in 103); bracelet 112,760 triangles in 6
  meshes; `bracelet.js` 341 lines (was 568).
- Checks, graphics card (ANGLE, NVIDIA RTX 5090), strict six views and two link close-ups
  (`links-side=90,0,60,0,30.2,-10`, `links-top=0,68,60,0,30.2,-10`): exit 0, 0 warnings. Loop check: passes (12
  pins, 10 links, 125.8 mm, largest joint turn 33.4 degrees). Band check: tops wander 0.032 of the thickness, step
  0.021, rows differ 0.015. Least room between two bars of a row 0.15.
- Not repeated: the first build's test of 1.44 million straight lines through the gaps (see "Tricks, stated"). The
  fillers are laid out on the same rule (inside the steel on both sides of every slot), and the views show no
  page through the band.
- Before and after: `~/Pictures/watch3d/oyster-bracelet/yacht-master-before-after.jpg`.
