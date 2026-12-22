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

- The task guessed the Falcon Eye, 38 mm, $199. It is brown and no longer in the US shop.
- **No battery hatch**: the back is one engraved plate, a globe under lettering, and that is what is built.
- 40.5 mm, no day and no date.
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

