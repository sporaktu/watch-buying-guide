# Horage Supersede Date, Cenote Blue: notes

Built 2026-12-22. Marks: [M] the maker's page, [P] named press, [R] read off a picture, [E] estimate. The figures and how they were read:
`research/watch3d/horage-supersede.md`. The part contract: the top of `index.js`.

## Which watch
Horage Supersede Date, Cenote Blue dial, 904L steel, integrated bracelet with polished centre links, K2 movement with the standard
gold-plated tungsten rotor. Horage gives it no reference number on any page we could open. Ruled out: the Black Coral dial, the GMT and GMT G2,
the Dual Time; brushed centre links and rubber straps are options of this same watch.

## What differs from the task
- 39.5 mm is right. There is no reference number to give.
- Thickness: 10.28 mm, from the Date page's own sentence and the press. The same page's specification list said 10.28 up to its copy of August 2024 and
  9.85 from that of March 2025. No page says what either measures.
- The spec list and the manual say the bezel turns one way, the page's story says both ways. Built as one way: it turns
  anticlockwise on the page and never back.

## How it was built
Lead: Claude Opus 5.6, extra-high effort (research reading, dims, band, logo, room, finishes, glass, back, hands, markers, dial, bezel, review).
Builders: three on Opus 5.6 (case with crown and end links; movement; bracelet and clasp). Runners on Haiku: maker's pages, press, baseline shots.

## What is modelled
Mid-case with slanted brushed tops, a polished chamfer from nothing to 1.1 mm along each lug, lug screws, crown guards, screw-down crown with 16 teeth, flat-topped with sloping sides,
and the raised H of twelve separate blocks; bezel with two rows of 60 polished lands parted by frosted cuts, polished quarter with cut marks, sunk frosted ring with raised
bars, 30 and 45, lume pip; domed sapphire; a polished rehaut that shows the dial's blue, minute strokes and markers, painted on it; sunray dial, applied markers, date frame and disc; three hands; the K2 movement in parts
behind sapphire; engraved case-back ring; bracelet of eight links a half with fixed centre bar in the end link; HMAC clasp with cover, pushers,
adjusting slide and two blades.

## Wording on the watch
Dial: HORAGE, K2-DATE, CHRONOMETER, OFFICIALLY CERTIFIED, BIEL, BIENNE. Bezel: 15, 30, 45. Back ring: HORAGE, SWITZERLAND, an arrow, 904L,
200m/660ft, SG0000 (the serial on the maker's own picture), SUPERSEDE. Crown and clasp: the H of blocks. Clasp blade: HORAGE. Rotor's well: 3TJQ69S7, the number on the watch Fratello photographed.
Movement, in gold: HORAGE in blocks, CALIBRE K2, TWENTY-FIVE (25) JEWELS - SWISS MADE along the ratchet wheel's window; the rotor carries the H of
blocks over a grid. The maker's own drawing says TWENTY-THREE (23); every photograph of a real watch says 25, so 25 is built. Letters are drawn as strokes or as the maker's blocks (`strokes.js`, `logo.js`), not set in a font.

## The movement's heights
Rebuilt 2026-12-31 at their real depth. In mm toward the glass, with the ribbed bridge's face at 0.60. [R]: measured on Horage's slanted picture of the
bare K2 (`13-k2-movement`), its camera solved from fifteen jewels and screws whose places are on the plan (1.8 pixels at 43 to the millimetre), good to
0.1 to 0.2. The same picture makes the whole movement 2.7 to 3.0 high, which agrees with the 2.9 Horage gives the K2 without a complication; with the
date it is 3.6, and the rest lies on the dial's side.

| part | height | |
|---|---|---|
| ribbed bridge, grid bridges | 0.60, 0.62 | [R] level to 0.02 |
| screws' heads down their holes | 0.17 under the face | [R] |
| rotor's face; foot of its weight | 0.70; -1.30 | [R] 2.0 deep at the rim; the face read 0.65 to 0.72 |
| rotor's plate, over the toothed wheel | 0.70 to -0.90 | [E] |
| toothed wheel under the rotor, top | -1.02 | [R] |
| floor of the rotor's well | -1.50 | [R] |
| reversing wheel, in a pocket of that floor | -1.39 | [R] that it lies under the rotor's foot; [E] the figure |
| second wheel, top | 0.18 | [R] |
| fourth wheel, under the bridge | 0.17 | [R] |
| balance's rim; its spring | -0.22; -0.13 | [E] under the fourth wheel, which the picture shows it pass |
| third wheel, barrel, escape wheel, lever | -0.36, -0.30, -0.98, -0.81 | [E] |
| main plate | -1.90 | [E] |
| outer face of the back's glass | 1.45 | [E] |

`tools/movement-depth.mjs --check` compares the built shapes with these. Seen through the maker's own camera the built movement lies on its picture. Two
things of that drawing are not built, because photographs of real watches show otherwise: its 23 jewels, and its reversing wheel's place, 16 degrees
further round. The barrel's teeth show in the window of the well's wall, as in the drawing.

The wrist view lays the bracelet by the lowest parts near the head's middle, and here those are the movement's: 0.05 mm on the rotor's face moved the Dual
Time's bracelet by a pixel. Look at the wrist again after changing the rotor's face or the grid bridges.

The shade under the rotor, in the wells and along the walls is `site/watch3d/kit/movement-shade.js`; it follows the rotor round.

**The bridges' colour** is a neutral anthracite: "black gold plating and yellow gold lettering" on https://www.horage.com/k2. Set on 31 December 2026 from photographs of real
watches, by their brightness against the brushed steel of the case back ring (linear light): ribbed bridge about 0.5 in daylight (aBlogtoWatch 7 and 14), and from near black to
silver with the angle alone; the blasted floor of the grid the steadiest, mostly 0.2 to 0.7. Ours in the display case: 0.47 and 0.41. Numbered watches in owners' and reviewers'
videos (SG0400, SG0461) agree with the press samples. The pale silver-grey bridges on Horage's product pages are renders. For the Dual Time the only certain source is Horage's own
video of it, which shows the same black.

**The rotor's two fixings** are round bores through it, with a stepped steel end at the foot of each and no slot (Fratello 10; the same on watch SG0461).

**With the rotor off** the toothed wheel and the bearing stay. The rotor is held on that wheel at two bores, and two holes are left in it: the clearest photographs of the
Formex FX01, which is built on the K2, show the wheel run on under the rotor's screws. No picture of a K2 without its rotor was found, so the holes' size, the post under the
bearing and the two turned steps in the well's floor are estimates; the screw, the reversing wheel, the serial number and the barrel's
window in the wall are on photographs.

## Straps
The steel bracelet only. The maker also sells rubber straps and brushed centre links; not built.

## Behaviour
Time, date and a seconds hand at seven steps a second (3.5 Hz). The hour hand runs as the real one does; its setting
in whole-hour jumps ("Jump Set Hour Hand") is not modelled, as nothing on the page sets the time. A press on the back swings the rotor. Under gravity the rotor hangs as the watch is turned. The bezel turns one way: a press on its
teeth moves it one minute anticlockwise, a drag along them takes it round minute by minute, and dragging clockwise does nothing (`ring.js`). The
page says nothing of the click, so one minute a click is [E].

## Lume
| part | material | colour | source |
|---|---|---|---|
| markers, hands, seconds square | F.lume | turquoise | [R] three pictures of it glowing; the maker says blue |
| bezel pip | F.pip | green | [M] |

## Tricks, stated
- The dial's blue is not one paint in the light. For each lamp the shader works out how squarely the ray's grooves lie to it, and picks one of three
  blues read off the maker's picture by that. So the two wedges are there at every angle, and no angle washes the dial out.
- The engraving on the back is ribbons lying 0.012 mm proud whose normals are those of a groove. The cut marks of the bezel are likewise surfaces with
  a frosted finish, not holes.
- Crystals are thin additive shells and reflect less than real glass would, so that the dial and movement stay visible.
- The bezel's polished quarter is a shallow cone, which a plain room leaves one flat grey. Its reflection is hung with soft strips about 25 degrees
  apart (`BANDS`), so part of its arc is always light and part dark, as in the photographs, and the cut marks show dark on one and light on the other.
- The steel mirrors the light rooms it shares with the Dual Time (`site/watch3d/families/supersede/`), so polished faces run from light to dark as the watch turns. Until 27 December 2026 it had a pale room of its own that kept them one even gray.
- Shade in the joints of the bracelet and case is baked in vertex colours.

## Light
`about.light` unchanged.

## Estimates
Depths in section (hands, markers, bezel cuts, dial layers; the movement's are in the table above), the crystal's dome height, lug underside, clasp inside, hidden wheels' tooth counts.
Bracelet's droop angle at the lugs (40 degrees on the wrist).

## Known faults
- The brushed steel is a little darker than the GMT-Master II's in the display case.
- The markers keep the kit's own metal; the Dual Time's mirror a light room written for them. Side by side the two read alike.
- The end link's fixed centre bar stands 0.28 mm under the slope of the lugs at y 21.2: the band leaves at 40 degrees, the lugs fall at 43.
- The escape wheel looks dark blue and flat; the lever and the balance's shock spring are simple shapes.
- The hub of the wheel beside the rotor goes nearly black at some angles in the display-case light.
- The clasp's slide has no plus mark and its toothed rails are short.

## Not done
The date jumping at midnight in one step; the adjusting clasp's movement; the rubber straps.

## Measures
235,440 triangles and 91 draw calls since the movement has its real depth, no warnings (NVIDIA GeForce RTX 5090, 1440 x 900 at 2). Before it 244,927 and 97, with
82 geometries and 11 textures: movement 83,574 triangles, bracelet
and clasp 70,189, back 30,418, bezel 12,556, case and crown 11,142, hands 2,006.

## Checks run
- Six views in both lights and at night, and the wrist view (193 mm from all four places and at night; 160 mm from the wearer's): consoles clean.
- `tools/watch3d-loopcheck.mjs`: PASS. `checkDims()`: nothing. `tools/data.mjs --check` and `tools/embeds.mjs --check`: ok.
- Real pointer events on the running watch: three presses on the teeth turn the bezel three minutes; a 60 degree drag anticlockwise turns it ten; dragged
  clockwise it stays; a press on the dial leaves it alone; a press on the back swings the rotor. Hour and minute hands right at 23:59:59, 00:00:01 and 09:30.
- The flat still, and the flat dial with and without WebGL: no console messages.

## Not checked
On a phone; frame rate on a weak machine. The movement's number is on one press photograph; its gilt colour is not confirmed. No photograph shows the closed
clasp's inside or the case with the bracelet off.
