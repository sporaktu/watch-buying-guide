# Rolex Oyster Perpetual 41, all versions: notes on the 3D model

This watch is the 41 mm size of the Oyster Perpetual family (`site/watches.js`), with the 36 in `../oyster-perpetual-36/`. It began as
one watch, the green 124300-0005, built for the benchmark. The first part of this file is about the family; from "The first build"
on, it describes that green watch as it was built, and holds for the parts all versions share.

## The family's parts

They are in `site/watch3d/families/oyster-perpetual/`. Each part file is a function of a size (`size.js`): it takes its measurements
from the size's `D`, and any figure written into it goes through `size.own(part, name, value)`, where value is the first watch's. A
new size is a `dims.js`, a `models.js`, an `index.js` and a `bracelet.js` of its own.

- `build.js` keeps two groups of parts and makes a group again only when the version needs it: the body (case, back, bezel, crystal,
  rehaut, bracelet, clasp) and the face (dial and hands). Changing the dial leaves the body standing.
- `faces.js` lists the dials, `mosaic.js` the letter dial, `finish.js` the metals and the light rooms they mirror. The yellow gold's
  curve and the brushed dial's shader are shared with the Datejust family (`families/datejust/finish.js`, `families/rolex-sunray.js`).

## Two bodies in one size

Rolex recut the 41 in 2025 (124300 to 134300): narrower lugs that end in a sharper point, a slightly narrower bezel and case, a crown
about a sixth larger with a hollow shoulder, and "Superlative Chronometer" a little higher on the dial. So this size has two sets of
measurements: `dims.js` for the discontinued green, which stays as it was built, and `dims-134300.js` with `dial-134300.js` for the
ten current versions. A row of `models.js` names its body.

The watch opens as the green 124300-0005, marked discontinued with its last price (`gone: true`: a choice never moves to it by itself
while one still sold fits as well).

## The bezel

The first build's bezel is a quarter of an ellipse. On a retailer's side view of the current 41 it is a slope of about 54 degrees at the
foot, slightly bowed, over a thin rim, and the 36's is the same at 50 degrees (`SLOPE` in the two size tables). The crystal is narrower
than the opening, with a white seat round it: that is the even pale ring on Rolex's front pictures. The black reflection is placed where
those pictures have it (`BAND` in `bezel.js`), so it is right from the front and drifts as any reflection would when the watch turns.
The first build keeps its dome, because it is a benchmark build: a retailer's side view of the 124300 shows a slope there too, so this is a
known fault of the green one.

## In the display case

The display case takes a material's own light room away, and polished steel turned from its lamps went black there. The family's polished
metals keep a floor of light in the case, and only there (`Polished` and `LEAST` in `finish.js`). This holds for the green one too.

## Estimates in the current body

- Heights inside the case (dial, hands, rehaut), and all of the clasp: no picture shows them. The press calls the new clasp slimmer
  and gives no figure, so it is the first watch's.
- The case's heights are read off a retailer's side view 1,080 pixels wide, good to about 0.1 mm.

# The first build: the green 124300-0005

A tribute model for a site that makes no money. Every shape is drawn in code; no picture, font file or outline of the
maker's is in it.

## Which watch

Rolex Oyster Perpetual 41 in Oystersteel, reference 124300, green dial 124300-0005: launched 2020, replaced by the
134300 in 2025. Smooth domed polished bezel, no date, no crown guards, calibre 3230 at eight beats a second, three-piece
Oyster bracelet with a folding Oysterclasp. The green is gloss lacquer, not sunray. Sources, measurements and what could
not be fetched: `research/watch3d/oyster-perpetual-41-opus56.md`.

## What differs from the task

- The task gives the bezel's ring as 0.136 of the dial's diameter. On the maker's picture that is the whole steel ring
  from the dial's edge to the bezel's edge (rehaut, crystal edge and dome together: 0.1355). The polished dome alone is
  0.077. The model has both, and checks both (`bezelRatios` in `dims.js`).
- The case is 39.8 across, not the nominal 41: it follows the maker's picture, on which every other part was measured.

## How it was built

Built on 2026-12-21 by Claude Opus 5.6, following `docs/watch3d-playbook.md`. A lead agent chose the reference, measured
the maker's front picture, wrote `dims.js`, `band.js`, `finish.js`, `coronet.js` and `index.js`, and judged the
pictures. Seven builder agents wrote one part file each at the same time (`back.js` by Claude Sonnet 5.6, the rest by
Opus 5.6); the first was done after 10 minutes and the last after 18. Cheaper runner agents did the web searches and the
baseline pictures. Four look rounds followed. First commit to settled look: about 45 minutes.

The first review of the pull request then asked for four fixes, which the lead made alone: the dial washing out to pale
green from the lower right, a clasp that looked see-through, hands with black halves, and missing engravings. While
looking for the engravings, a dealer's photographs of the closed clasp and the case back turned up, so both were
corrected to them.

The second review asked for the photographs' link count and a clasp inside that is not black. The bracelet went from
five links a side to seven above the clasp and five below, the clasp's inside became brushed steel, its long edges
polished steel, and the hands' dark facets were softened.

## What is modelled

- Head: mid-case with four lugs (brushed tops, polished flanks), screw-down crown with 5 raised points and a bar on its
  end, domed bezel as one turned section with a gasket line under it, flat sapphire as two thin shells and an edge.
- Dial: gloss plate, print, 46 minute marks, 11 square pips, 11 markers (8 single, 3 pairs) as bevelled frames round
  sunk lume, applied coronet, engraved rehaut, steel ledge.
- Hands: two facets each with a centre ridge, lume strips on the hour and minute hands, cap with a pin, stepped post.
- Bracelet: end links, then seven links on the 12 o'clock half and five on the 6 o'clock half, in three rows, rounded
  across and along, taper 20.94 to 16.2. The joints of the last three links above the clasp and the last two below
  show a slotted screw head on one side (9 o'clock on the upper half, 3 o'clock on the lower) and a plain pin end on
  the other. The clasp lies within 3 degrees of level under the wrist, about 7 mm nearer 6 o'clock than the middle,
  and the longer half wraps further round.
- Clasp: cover in two pieces parted by a curved split, with a raised middle row and the coronet, side walls, two folding
  blades, hinges, catch, Easylink link.
- Back: plain screw-down back: a flat ring brushed in circles, a narrow ring of tool flutes, a smooth step, a satin
  disc.

## Wording on the watch

- Dial: the applied coronet, `ROLEX`, `OYSTER PERPETUAL`, `SUPERLATIVE CHRONOMETER`, `OFFICIALLY CERTIFIED`, and
  `SWISS`, a small coronet, `MADE` on the edge at 6.
- Rehaut: `ROLEX` over and over, a letter to a minute, with a coronet at 12.
- Crown: the coronet over one short bar; over 100 on the two-tone (134303), as a retailer's side view shows it. Clasp cover: the coronet, its points toward the split.
- Between the lugs at 12: `124300`, and `ORIG. ROLEX DESIGN` under a milled slot. The end link covers all of it, as on
  the real watch, so it shows only with the bracelet hidden.
- Case back: nothing, as on two photographed 124300s.
- Left off: the serial number in the rehaut at 6, which is one watch's own and is not invented here, and whatever is
  engraved inside the clasp, which no picture of a real 124300 showed. The wall between the lugs at 6 is plain for the
  same reason.

## Straps

The Oyster bracelet only, closed as on a stand; it does not open.

## Behaviour

Hours and minutes run on, the seconds hand steps eight times a second. No date, no turning bezel, nothing to press. The
crown is screwed down.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Hour markers' pads | `F.lume` | #3a8cff | 1 | Chromalight, blue (Monochrome) |
| Hour and minute hands' strips | `F.lume` | #3a8cff | 1 | the same |
| Pips, print, seconds hand | none | | | the maker's front, a night photograph of a sibling dial |

## Tricks, stated

- **Polished sides mirror a white tent.** The site's studio is dark at the sides and turned the flat polished flanks and
  link edges near-black; photographs show them white. The case's flanks and the links' edges mirror a small light room
  of their own (`sideLight` in `finish.js`), 30% darker straight on so the bracelet does not melt into the pale page.
  The crown's flutes keep the site's studio.
- **The clasp mirrors a darker room** (`claspLight`). In the white tent its polished parts took the page's own colour
  and looked like holes. The cover's long edges and its inside have a brighter room of their own (`coverLight`), so
  that they stay lighter than the blades. A steel core sits behind the blades, and by day the lamps' glint on the
  blades is cut by 90%: from the lower right it burnt them white.
- **The lacquer's clear coat is held down**, both its reflection of the studio and the lamps' highlight on it. Left
  alone, the two washed the dial out to a pale green from the lower right.
- **The bezel mirrors its own white room** with one black flag, placed to match the maker's front. The shading of its
  inner roll is tipped up to 20 degrees near 3 o'clock, and the lamps' direct highlights on it are cut by 95% by day.
- **The dial's metal** (frames, coronet, pips, rehaut, ledge), the hands, the hands' cap and the crown's end each mirror
  a small room of their own. The rehaut and ledge ignore the warm lamps, and the rehaut's shading leans to the viewer,
  so that it reads as steel and not as a tinted ring.
- **The hands' facets** are shaded as if they leaned 12 degrees, and 4 degrees outward along the hand; the metal leans
  about 5. Both facets are bright from the front, and one turns mid-grey, not black, as the watch tips.
- **The green** is painted at 0.74 of the measured colour, because the studio lights it brighter; on the screen it
  measures 7, 111, 64 against the maker's 0, 113, 66.
- **The markers' reflection** in the lacquer is a mirrored copy seen through a slightly clear plate. The end bevels of
  the frames are toned darker. The pips are frosted white, not polished.
- The crystal is two faint additive shells, with nothing bent through it.

## Light

Unchanged.

## Estimates

Marked [E] in the research file and in the part files: the case's and the lugs' heights, the crystal's height above the
bezel, the clasp's wrist side and the case back's heights. The outside of the clasp and the radii of the case back come
from one dealer's photographs. No square-on side view, crown end-on or open clasp was found.

By part:

- Case: edge radii, the roll of the lug ends, flutes 0.35 deep, the crown's coronet, bar and relief, satin inner lug
  faces. The crown narrows behind x 20.32 to 19.98; its end disc sits at x 22.35.
- Bezel: roll radius 0.5, skirt radius 19.2, gasket at z 7.86.
- Dial: relief of the markers, pips and coronet, depth of the engraving, the ledge's curve.
- Hands: thickness 0.16, 0.15 and 0.12, the cap's dome, the pin, the post's steps.
- Bracelet: edge radius 0.04, end radii 1.10 above and 1.15 below, that exactly three links above
  the clasp and two below carry screws, and the screw heads' sizes.
- Clasp: its sizes, read off slanted photographs: where the split falls, the middle row's 0.2 step, the coronet's height
  of 4.5. The whole wrist side is drawn from how a folding clasp with an extension link has to work.
- Back: every height; 144 flutes 0.17 deep, dome 0.14.

## Known faults

- Missing engraving: the serial in the rehaut at 6 (minutes 26 to 34 are blank) and whatever is inside the clasp.
- The clasp's wrist side follows no picture of a real one.
- To lie level between seven links and five, the loop is flat under the wrist and turns harder at its corners: 33 degrees
  at the two joints below the clasp, 32 to 33 at two joints of the upper half, 8 to 11 beside the clasp above. The limit
  of 33 is this build's own estimate; no source for how far a real joint turns was found. With 12 links the bracelet is
  155.4 mm round. A third photographed 124300 has six links above, probably with one taken out.
- The dial is one even green; the maker's picture darkens to 0, 93, 52 toward 6.
- From the front the upper lugs and the first links above them are paler and flatter than on the maker's picture, and
  the lower ones a little darker and bluer.
- The bezel is darker than the maker's in a band about 20 degrees above 3 o'clock.
- The case is 2% wider on the screen than on the maker's picture at 9 to 3 (20.28 against 19.90 half width), from the
  nearer camera.
- Which long bevel of a marker is black does not match the maker's at every hour. Tiny light dots show in the rehaut's
  letters at 4x, and the coronet's edge is slightly jagged at three-quarters.
- One facet of a hand turns mid-grey at some tipped headings. A hand pointing near 336 or 156 degrees shows two bright
  facets.
- The third row of seams at 6 sits 2 to 3 mm (outer rows) and 6 mm (centre row) higher than on the maker's flat-laid
  picture, because this bracelet is closed and curves away.
- The highlight near a link's end stops at a hard line in the brushing. A thin line shows where the end link meets the
  case from below. The clasp knuckle's rim glints raggedly from inside at 32 mm.
- The back's disc goes nearly white from below at some angles. The crown's shoulder is paler than in the photograph.
- The site's flat drawing in the picker draws a pair of markers at 12, where the watch has its coronet: the shared
  drawing code has no setting for that and this build may not change it.

## Not done

The clasp does not open; the crown does not unscrew.

## Measures

- 825,822 triangles and 141 draw calls as the stage counts them (shadow pass included; limits 850,000 and 300), 83
  geometries, 19 textures.
- Triangles and draw calls by part, counted the same way by hiding one part at a time: case 192,016 and 18; bezel 76,800
  and 6; dial 85,912 and 12; hands 12,140 and 15; bracelet 217,678 and 66; clasp 181,372 and 16; back 59,904 and 8.
- 12 JavaScript files, 2,853 lines.
- Front view against the maker's picture (mm): dial radius 15.51 (15.52), bezel's edge 19.66 (19.72), case half width
  20.28 (19.90), crown's end 22.63 (22.53), whole steel ring 0.1337 of the dial's diameter (0.1355), dial 7, 111, 64
  (0, 113, 66). Hands at 10:08:30: 304.25, 51 and 180 degrees.
- Bracelet's outside: ripple 0.057 (limit 0.10), step 0.041 (0.05), mismatch 0.015 (0.04) of the thickness. Tip to tip
  47.378.

## Checks run on the finished watch

Every picture: NVIDIA GeForce RTX 5090 through ANGLE (OpenGL ES 3.2), window 1440 x 900 at scale 2, clock pinned to
10:08:30 unless said, time zone Asia/Tokyo.

| Check | Result |
|---|---|
| Strict six views, day | exit 0, no message, no warning |
| Strict six views, `night=1` | exit 0, no message, no warning; only the markers' and hands' lume glows |
| The close-ups below | exit 0, no message, no warning |
| Scripted mouse in the full-screen page: drag, zoom in and out, reset, night and day, all six views | every step changed the picture, no message |
| Live clock, two pictures 5 s apart | right local time, the seconds hand moves, no message |
| `checkDims` | empty; seen to fail with a raised crystal: "dims: thickness is 12.20, not 11.70", exit 1 |
| `node tools/watch3d-loopcheck.mjs . oyster-perpetual-41-opus56` | PASS: 155.4 mm round, clasp 3 degrees off level, largest turn at a joint 33 degrees, 20.94 to 16.2 mm wide; seen to fail with the clasp leaning 15 degrees, with joints held to 26 degrees, with 2 links below and with links 11.5 long |
| `checkBand` | empty; seen to fail with the links' curve switched off |
| Flat dial, with 3D and with `gl=0` | clean console; shows this dial and these hands (still baked with the software renderer) |
| `node tools/data.mjs --check`, `node tools/embeds.mjs --check` | exit 0 |
| GMT-Master II six views | the watch is unchanged; after main's Benchmarks link came in, the pictures match plain main's; no shared code was edited |

Close-up cameras used each round (`name=az,el,dist,x,y,z`):

```
rehaut-12=0,14,30,0,15,6.5
coronet-12=0,0,30,0,11.8,6.2
name-lines=0,0,30,0,6.2,5.9
six=0,-12,30,0,-14,6
three=20,0,30,11.5,0,6
hub=-15,20,30,0,0,7
hands-34=35,20,42,0,2,6.5
crown-end=90,0,30,22.5,0,3.1
crown-34=55,15,36,21,0,3.5
lug-tip=60,35,34,14,20,3
lug-under=70,-25,38,14,-20,1
endlink-12=0,35,36,0,21,3
links-6=0,-25,42,0,-28,-2
edge-side=90,0,45,0,18,2
band-side=90,0,160,0,0,-21
clasp-out=180,-15,45,0,-7,-45
clasp-side=90,0,45,0,-7,-44
back-flutes=160,15,46,0,0,-2
clasp-coronet=180,-15,40,0,-10,-46
```

## Not checked

- Against the real watch, or a side-on, crown-end or open-clasp picture: none was found. The bracelet's edge was
  compared with the link edges visible in three three-quarter photographs of silver-dial 124300s.
- On a phone, on a slow graphics card, or in Safari and Firefox.
- By a person's hand, or by touch: the drag, the buttons and the view list were worked by a script sending mouse events.
