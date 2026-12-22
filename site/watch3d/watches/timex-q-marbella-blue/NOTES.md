# Q Timex Marbella 40.5 mm, blue dial, ref. TW2Y81400: notes on the 3D model

A Claude Opus 5.6 build on branch `sporaktu/timex-q-falcon-eye`, started 2026-12-22 15:40 EST. Research and every source:
`research/watch3d/timex-q-marbella-blue.md`. Its flat dial is "Blue grooved dial, four-bolt bezel"
(`?dial=timex-q-marbella-blue&full=1`).

## Which watch

- **Q Timex Marbella 40.5 mm, TW2Y81400**: steel, blue grooved dial, four bolts in the bezel, integrated steel bracelet. $219 on
  timex.com, sold out there on the day and open to back orders.
- The owner asked for "the steel and blue timex that look kind of like the royal oak or nautilus", then "the timex q". This is the one Q
  Timex with bolts in a faceted bezel, a grooved blue dial and a bracelet that grows out of the case.
- Ruled out: the Q Timex Falcon Eye (TW2W62400: brown dial, woven bracelet), its chronograph (TW2W33700: no bolts), the other Marbellas
  (TW2Y81500 two-tone with a black dial; the 34 mm models), the Timex Legacy.
- Timex's product pages refused every request (429). Name, reference, price, text and pictures come from its own shop feed;
  thickness, lug to lug, crystal and movement from press and two retailers.

## What differs from the task

- The task guessed the Falcon Eye, 38 mm, $199. Timex calls its dial "chocolate brown", and the US shop does not list it.
- **No battery hatch**: the back is one engraved plate, a globe under lettering, and that is what is built.
- 40.5 mm, no day and no date.
- **Eight and seven links a half, not the ten and nine counted in Timex's side picture.** The picture shows the bracelet as sold, for a large
  wrist; two links are out of each half, as a jeweller would do, so that the loop sits like a worn watch. The wrist view adds links back.
- **The links are flat blocks with bevelled ends,** as on the real watch. The owner's standing note asks for links "slim and rounded on
  the outside, not squared-off blocks", and says to compare with a real side-on photo: Timex's own side picture shows flat outer
  faces with a 45 degree bevel 0.78 wide at each end. The bevels and the short pin steps keep the draped band smooth.

## How it was built

The lead (Claude Opus 5.6, high effort for design, medium for execution) read the pictures, wrote the research, `dims.js`, `band.js`,
`letters.js`, `solids.js`, `finish.js`, the bezel, dial and hands. Three builders (Claude Opus 5.6, medium) wrote the case and crown, the
bracelet and clasp, and the back. Two runners (Claude Haiku) searched and saved pictures. No mesh, photo or font file was added.

## What is modelled

- **Case**: a circle at 3 and 9 with straight flanks leaning 20.2 degrees, a level brushed top that breaks into the lugs' sloping face, one
  broad polished bevel along each lug, drilled lugs, the notch between them, and a flat cut into the flank behind the crown.
- **Bezel**: a brushed flat, a polished slope cut by four slanted planes either side of 12 and 6 and a fifth for the crown, a brushed
  upright band. Four hexagonal bolts in round holes, all turned alike, as on the maker's picture.
- **Crown**: a polished six-sided nut standing on a point, with a domed end and an outlined Q cut into it.
- **Dial**: a plate with twelve cut grooves, uneven as they are on the watch, four of them stopping short beside the print; a flat ring with ticks; print as
  thin solid shapes; thirteen applied markers with cut corners and a bar of lume.
- **Hands**: hour and minute batons with lume, a needle with a lumed paddle for a tail.
- **Back**: a mirror-polished disc with the globe and all the lettering matt on it, inside a broad polished slope.
- **Bracelet**: H-shaped links joined by separate centre plates, two pins to a link; the first plate with its two square pockets and
  ball-ended pulls (a quick release). **Clasp**: arched cover with TIMEX, two push buttons, bracket, two curved blades and a hinge.

## Wording on the watch

| Where | Words |
|---|---|
| Dial | the Q, TIMEX, QUARTZ, SINCE 1972 |
| Crown | the Q, in outline |
| Back, over the top | WATCHMAKERS EST. 1854 |
| Back, right side | STAINLESS STEEL |
| Back, left side | WR 50M, the CE and UKCA marks |
| Back, across the globe | DESIGNED & / ENGINEERED by, TIMEX |
| Clasp cover, and the wrist side of the blade | TIMEX |

TIMEX, the Q and QUARTZ are outlines drawn for this watch (`letters.js`); the small lines use the site's own Jost, whose figures and
letters differ a little from Timex's. No reference or serial number can be read in any picture, so none is built.

## Straps

One: the steel bracelet, the only one this reference is sold on. No `about.straps`.

## Behaviour

- The hands show the reader's time. The seconds hand steps once a second, as a quartz watch's does; no source states it.
- No date. The bezel is fixed and its bolts are decoration. Nothing can be pressed.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Bars in the twelve markers (two at 12) | `F.lume` | `GLOW` in `finish.js` | 0.7 | **inferred**: no picture of it glowing exists |
| Bars in the hour, minute and seconds hands | `F.lume` | the same | 0.7 | the same |

Timex says only "Luminant" on hands and markers. By day the lume is a pale yellow green, which is the usual look of
green-glowing lume, so green is built.

## Light

`about.light` is not set: the kit's lamps, exposure and room are used as they are.

## Tricks, stated

- **The polished steel also mirrors a dim, soft room** (`RoomSteel` in `finish.js`). The page's rooms are nearly black between the lamps, and a flat
  facet that mirrored only that read as a hole. The added light follows the lamps' strength and is gone at night and on the wrist.
- **The floor of a groove is painted a shade darker** than the plate, and the lip that faces 12 a shade lighter: the page's own shadow is too coarse for a
  slot 0.26 wide.
- **Steel in recesses is greyed by hand** (the bolts' holes, the ring round the lume, the seams between links).
- **Dark sheets and blocks fill every gap in the bracelet**, so a seam shows dark metal and never the page behind.
- **The bracelet is worn, not as sold**: eight and seven links a half, not ten and nine, two taken out of each as a jeweller would.
- **The crystal is two thin shells** with no real thickness or bending of light.

## Estimates

- 9.5 mm thick and 50 mm from lug to lug are press figures. Timex publishes neither where it could be read; its side picture gives 9.57 and 50.0.
- Heights inside the crystal: the dial's level, the markers' height, the stack of the hands. No picture shows them.
- Depths no picture shows: grooves (0.08), the Q on the crown (0.05), TIMEX on the clasp (0.10), the lugs' drilled holes.
- The clasp's parts under its cover, and everything on the 9 o'clock side of the bracelet, which is copied from the other.
- The colour of the lume at night, and that the seconds hand steps once a second.

## Known faults

- The links are flat blocks with bevelled ends, so the worn bracelet shows a small angle at each link. Timex's own side picture shows the same.
- Brushed steel in the studio light is cooler and darker than in Timex's pictures. That is the page's own light, the same for every watch.
- The back's mirror is shaded to four fifths, so that the etched wording reads from every side; Timex's sweeps from black to white and loses some words.
- The end of the crown is mid-grey where Timex's picture has it white, and its Q shows only as fine lines.
- Up to 8 in a hundred spots of the back's wording are faint at some angles in the display-case light.
- The hinge's pin fills more of the open curl than on Timex's side picture, and a few tiny dark specks show at link corners from the side.
- Small readings kept as they were: the crease where the top breaks reads 20.5 to 20.6 (built 20.7), and each flank is about 0.1 wider at y 18.9.

## Not done

- No reference or serial number on the back: none can be read in any picture.
- The clasp does not open and the crown does not pull out.
- The movement (Timex M684, by a shop's page) is behind a closed back and is not built.

## Front proportions

Timex's front picture at 14.39 pixels a millimetre against the model from 520 mm away, both scales fixed (not fitted). Millimetres.

| Measure | Timex | Model | Off |
|---|---|---|---|
| Markers at 3, 6 and 9, inner end | 9.96 | 9.92 | -0.4% |
| Markers at 3, 6 and 9, outer end | 14.09 | 14.07 | -0.1% |
| Blue ends, dark ring begins | 15.18 | 15.20 | +0.1% |
| Minute ticks, inner end | 13.55 | 13.62 | +0.5% |
| Bolts from the middle | 17.63 | 17.63 | 0.0% |
| Half width at the middle, 9 o'clock side | 20.25 | 20.27 | +0.1% |
| Half width 8 above / below | 18.65 / 18.65 | 18.72 / 18.60 | +0.4 / -0.3% |
| Half width 16 above / below | 15.73 / 15.73 | 15.72 / 15.72 | -0.1% |
| Half width 20 above / below | 14.27 / 14.27 | 14.28 / 14.16 | 0.0 / -0.8% |
| Half width 24 above / below | 12.60 / 12.67 | 12.81 / 12.69 | +1.6 / +0.1% |
| Crown reaches | 23.39 | 23.50 | +0.4% |

Colour of the dial: Timex's blue is 1.96 to 2.23 times its red over four pictures; the model's is 2.11 in the display case and 2.04 in the studio.

## Measures

1,943 lines in 18 files. The page counts 326,895 triangles (shadows included), 72 draw calls, 47 to 48 shapes and 8 to 17 textures (two are this watch's, both on the back).
By part: clasp 105,950; bracelet 74,042; bezel, bolts and crystal 36,300; case and crown 18,553; back 13,932; dial 7,721; hands 2,556. On screen 1.2 to 1.7 s after opening.

## Checks run on the finished watch

All on the graphics card (ANGLE, NVIDIA GeForce RTX 5090), 22 December 2026.

| Check | Result |
|---|---|
| Six views, strict, studio light, display case and night | exit 0 each, no warnings |
| `checkDims()` | nothing; made to fail once with a wrong thickness (exit 1) |
| Loop check | pass, 149 mm round, links 8 and 7; made to fail once with a wrong pitch (exit 1) |
| Polished faces gone black, both lights, six views, the back's mirror included | none; the darkest hundredth is 75 of 255 |
| Back's wording against its ground, five angles in each light | reads; see Known faults |
| Wrist at 160, 193 and 215 mm | deepest 0.25 mm (limit 0.29) |
| Hands against the machine's clock; seconds rest on whole seconds | pass |
| Dragging, the six view buttons, day and night with a real pointer | pass |
| Flat dial from its still, at 23:59:58 and live, without 3D | clean |
| Console on opening, by either name | clean |
| Phone version (`?quality=light`), six views and two close-ups | clean; dial print and back wording still read |
| `data.mjs --check`, `embeds.mjs --check` | pass |
| GMT-Master II, before and after | the same 736,705 triangles and 253 draw calls |

Close-up cameras: dial=0,0,45,0,0,5 numerals=0,-20,34,0,-6,5 hands=-25,-20,36,0,0,6 bezel=25,25,48,12,12,7 glass=60,10,60,8,0,7 crown=62,18,46,21,0,3
crownface=90,5,42,21,0,3 lug=35,35,52,12,-19,3 flank=90,8,95,12,0,1 firstlink=12,40,60,0,26,2 side=90,2,120,8,20,-14 threelinks=90,3,60,10,-37,-20
claspout=180,0,75,0,-8,-52 claspin=20,-62,95,0,-6,-46 button=100,-6,55,9,-8,-50 hinge=70,-20,60,6,10,-46 backtilt=150,18,95,0,0,-2 under=180,28,95,0,20,-8 q=90,0,31,23,0,3

## Not checked

Frame rate (the card was shared by about ten builds), Firefox, Safari, a real phone.
