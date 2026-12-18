# Rolex GMT-Master II, ref. 126710BLRO, on the Jubilee bracelet: research for the 3D model

Written 2026-12-10, before modelling. The model follows this file; `site/watch3d/watches/gmt-master-ii/dims.js` and
`band.js` hold the same figures as code. Units are millimetres. Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock
is +X, and z = 0 is the underside of the mid-case.

Each figure is marked:

- **[S]** stated on a page that was fetched and read (address given);
- **[P]** measured by me on a press picture (which one, and how, below);
- **[E]** my estimate, with its reason. Every [E] is repeated in the model's `NOTES.md`.

## Sources

Pages, fetched on 2026-12-10 by a research agent (quotes are as the fetch tool returned them and may be condensed).
Rolex's own pages (rolex.com, newsroom.rolex.com) refused the fetcher, so nothing here is from Rolex directly.

| # | Page | What it gives |
|---|---|---|
| 1 | https://deployant.com/review-the-year-of-the-pepsi-hands-on-with-the-rolex-gmt-master-ii-ref-126710-blro/ | 40 mm Oystersteel case; bezel turns both ways in 24 clicks; "blue upper and red lower bezel insert"; dial "in a black laquer"; coronet between SWISS and MADE at 6; outer links brushed, inner three polished; Oysterlock clasp with the 5 mm Easylink; 100 m |
| 2 | https://www.bobswatches.com/rolex/gmt_master_ii-126710 | about 12 mm thick, about 48 mm lug to lug, 20 mm lug width; platinum-coated numerals (PVD); 24 clicks; Mercedes hour hand, red 24-hour hand with a triangular tip; blue Chromalight; 28,800 beats an hour, 70 hours |
| 3 | https://wornandwound.com/then-now-the-rolex-pepsi-gmt-master/ | "40mm in diameter, 12mm thick, and under 48mm from lug tip to lug tip" |
| 4 | https://timeandtidewatches.com/a-month-on-the-wrist-with-the-rolex-gmt-master-ii-pepsi/ | 49.5 mm across the end links; the bracelet "tapers gently down to the clasp" |
| 5 | https://timeandtidewatches.com/hands-on-the-rolex-gmt-master-ii-pepsi-ref-126710-blro/ | "one-piece but two-colour ceramic bezel" |
| 6 | https://www.fratellowatches.com/rolex-gmt-master-ii-reference-126710/ | bracelet type 69200, five-piece links; calibre 3285 with 70 hours; Easylink up to 5 mm |
| 7 | https://www.identifywatch.com/p/SS8p7SGqLCQSurZANuF9 (an app-generated page; weak) | Cyclops 2.5x; Triplock crown, coronet with three dots; solid screw-down fluted back with no engraving; applied white-gold markers with Chromalight; recessed numerals coated in platinum |
| 8 | https://grymrkt.co/watches/rolex/gmt-master/126710blro | the lower dial lines. It says "GMT-MASTER II" is red; every picture below shows it white, so that is not used |

Pictures, looked at and measured but not saved in the repository:

| | Picture | Shows |
|---|---|---|
| P1 to P5 | Rolex's five press pictures in Monochrome's launch article, `https://monochrome-watches.com/wp-content/uploads/2018/03/Rolex-GMT-Master-II-Pepsi-126710-BLRO-Steel-Jubilee-Calibre-3285-Baselworld-2018-N.jpg`, N = 1 to 5, each 2100 by 1400 (fetched 2026-12-02, all opened) | P1 the bracelet and lugs from the front; P2 the whole head from the front; P3 and P4 three-quarter views; P5 the head low from the 3 o'clock side, the crown end-on |
| W1 | `https://cdn.swisswatchexpo.com/productphotos/4/23/rolex-gmt-master-ii-pepsi-bezel-jubilee-steel-mens-watch-126710-unworn-42624_71878.jpg` | the case back, clasp and the side of the bracelet |

How I measured.

- **P2** is scaled at the bezel: the tooth tips at 9 o'clock are 480 pixels from the insert's centre, taken as 20.0 mm,
  so 24.0 pixels a millimetre. The picture is not square-on (2.2 per cent wider across than up and down, the camera
  about 12 degrees below the axis), so radii are read along the 9 o'clock line. Allow 0.15 mm either way; more for
  parts well below the bezel.
- **P1** is scaled at the lugs: 20.0 mm between their inner faces.
- **P5** gives heights only roughly: the camera is about 37 degrees above the horizon (from the crown's end, 160
  pixels wide and 127 tall) and I corrected for depth by hand. Heights from it are [E], not [P].
- I have already been wrong twice reading these pictures (a dial edge of 12.9 and a crown of 6.4, both too small), so
  every [P] figure is one reading, not a fact.

## Dimensions

| Part | Figure | Basis |
|---|---|---|
| Diameter across the bezel's teeth | 40.0 | [S] 1, 2, 3 |
| Thickness, case back to the flat crystal | 12.0 | [S] 2, 3 (12.9 over the date lens is [E]) |
| Lug tip to lug tip | 48.0 | [S] 2, 3 |
| Between the lugs | 20.0 | [S] 2 |
| Across the end links | 49.5, so 24.75 a side | [S] 4; the model's end link reaches y 24.67 |
| Case flank at 3 and 9 o'clock | radius 19.7 | [E]: just inside the teeth |
| Case outline in plan | x 16.9 at y 13.3, 15.2 at 19, 14.0 at 22, 13.0 at the tip's outer corner | [P] P2 |
| Lug top face near the tip | about 4.0 wide 2 mm from the tip, 3.0 at the tip | [P] P1, P2 |
| Height stack | back to -2.1; mid-case 0 to 5.3; bezel 5.36 to 8.5 at its rim; insert 8.48 (outer) to 8.98 (inner); crystal top 9.9 | [E]: the 5.3 mid-case is from P5 (about 117 pixels at 21.9 a millimetre), the rest shared out to make 12.0 |
| Lugs in profile | top falls from 5.3 to 1.2 at the tip, underside from 0 to -1.5; 2.7 thick at the tip | [E] from P5: the lugs hook down and thin towards their tips |
| Crown | 6.9 across the flutes, end face at x 23.9, axis at z 2.9 | [P] P2 (6.8 on the picture, a little further from the camera than the scale); height [E] from P5. P5 alone reads nearer 6.4 |
| Crown flutes | 24 | [E]: about 12 show across the visible half in P2 and P5 |
| Crown guards | reach x 22.15 at y 4.5 each side; rounded shoulders that run back into the flank by about y 10.5 | [P] P2 for the reach; shape by eye from P2, P4, P5 |
| Bezel teeth | 60 | [P] P2: 5.86 and 5.91 degrees a tooth on the two clean quarters |
| Tooth tips and valleys | radius 20.0 and 19.45 | tips [S]; valleys [E] from P2 |
| Bezel insert | radius 15.33 to 18.9, a shallow cone | [P] P2 (inner edge 368 pixels; the colour ends at 18.5 and a dark band runs to 19.0, which I take as the insert under the rim's lip) |
| Crystal | radius 15.25, 0.9 proud of the insert, with a chamfer 0.4 wide | [P] P2 for the bright ring from 14.9 to 15.3; height [E] from P5 |
| Date lens | 7.0 across (9 to 3) by 5.6 (12 to 6), straight top and bottom, rounded ends, centre at x 9.3, rise 0.9 | [P] P2 for the plan; rise [E] |
| Dial | black to radius 13.3 to 13.4; minute marks from 12.6 to 13.25 | [P] P2 |
| Rehaut | radius 13.45 to 14.55 from the front, then a black gap to 14.8 | [P] P2 |
| Case back | radius 17.4 at the case, 2.1 deep | [E] |

## Bezel

- Turns both ways, 24 clicks a turn. [S] 1, 2. In the model each press of the toothed edge turns it one click.
- One-piece ceramic insert in two colours, gloss. [S] 5. Blue on the upper half and red on the lower when the triangle
  is at 12. [S] 1; P2, P5 show the colours meeting through the 6 and the 18.
- Even hours as numerals 2 to 22, tops outward; a dot at each odd hour; a triangle at 24 pointing to the centre. [P] P2.
- Numerals, dots and triangle are sunk into the ceramic and coated with platinum: pale, matt, a little grainy. [S] 2, 7;
  P1 shows the recess and its shaded edge.
- Numerals about 2.4 tall, centred at radius 17.1; dots 0.9 across. [P] P2.
- Colours [E] from P2 medians: red (121, 14, 27), blue (24, 47, 91) as photographed; the paint is set so the render
  comes near these under the kit's studio.
- Grip edge: 60 broad teeth with rounded tips and deep, dark, rounded valleys; polished. [P] P1, P5.

## Dial

- Gloss black lacquer. [S] 1.
- Applied white-gold markers with Chromalight: a triangle at 12 (3.1 wide at the top, from radius 11.1 to 7.35), bars
  at 6 and 9 (about 1.5 by 4.0, radius 8.2 to 12.3), dots at the other hours (2.4 across with their surrounds, centred
  at radius 10.3), nothing at 3. [S] 2, 7 for the kind; sizes [P] P2.
- Lettering, all white. [P] P2, P5.
  - Coronet centred at y +5.6, about 1.75 tall. The model's own drawing (`coronet.js`), not a traced logo.
  - `ROLEX` at y +3.7, capitals 0.9 tall, 6.6 wide: a serif wordmark, drawn as outlines in code so no font is needed.
  - `OYSTER PERPETUAL DATE` at y +2.55, capitals 0.55, about 8.6 wide.
  - `GMT-MASTER II` at y -4.6, capitals 0.62, 6.9 wide.
  - `SUPERLATIVE CHRONOMETER` at y -5.65, capitals 0.5, 8.6 wide; `OFFICIALLY CERTIFIED` at y -6.45, 6.5 wide.
  - `SWISS` coronet `MADE` at the foot of the dial, inside the minute marks at 6, capitals about 0.3. [S] 1, P2.
- Rehaut: polished steel, engraved `ROLEX` repeated round it, tops outward, reading clockwise, with a coronet at 12.
  The real ring carries the watch's serial at 6; the model leaves that blank and does not invent one. [P] P2, P5.
- Date: black numerals on white, at 3 o'clock, under the lens. Seen from the front through the lens the white window
  is 4.85 wide and the numerals about 2.3 tall. [P] P2. The kit's glass does not bend light, so the model draws the
  date at that seen size: a stated trick.

## Hands

- Mercedes hour hand, minute hand, seconds hand with a lume dot, red 24-hour hand with a triangular lume tip. [S] 2.
- Sizes [P] P2: hour hand tip at radius 7.4, its circle 2.2 across centred at 4.8; minute hand tip at 12.2, 1.2 wide;
  seconds hand tip at 12.1, dot 1.25 across at 6.9, counterweight to 4.5 behind; 24-hour hand's triangle about 3.4
  long and 3.2 wide with its apex near 12.5, on a thin red stem.
- Stack, from the dial up: hour, 24-hour, minute, seconds. [E]: P2 shows the seconds hand on top and the red stem
  under the minute hand; the order of the lower two is not visible.
- Calibre 3285: 28,800 beats an hour, so the seconds hand makes 8 steps a second. [S] 2, 6. The 24-hour hand turns
  once a day and shows UTC against the bezel at rest.

## Case, crown and back: finishes

| Surface | Finish | Basis |
|---|---|---|
| Case top and lug tops | brushed, grain along the lugs (12 to 6) | [S] 1 ("satin"); P1 for the grain |
| Case flanks, lug sides, crown guards' sides | polished, rounded in section so they band light above, dark below | [S] 1; P5 |
| Edge between lug top and flank | sharp, no chamfer | P1, P2 |
| Bezel teeth and rim | polished | P1, P5 |
| Crown | polished flutes; end with the coronet and three dots under it in relief | P5; [S] 7 |
| Case back | solid, screwed, plain: polished bevel, a ring of fine flutes, brushed centre, no engraving | [S] 7; W1 |
| Underside of case and lugs | brushed | W1; grain [E] |

## Bracelet and clasp

- Jubilee, type 69200, five-piece links. [S] 6. Outer links brushed, the three inner rows polished. [S] 1.
- Row widths at the lugs: 5.5, 3.0, 3.0, 3.0, 5.5. [P] P1 (190 and 103 pixels at 34.5 a millimetre).
- Rows 1, 3 and 5 are in step; rows 2 and 4 are half a link off. [P] P1.
- A visible link is about 5.5 to 5.9 long, so the pin pitch is 2.9. [P] P1, allowing for the bracelet curving away.
- Every link is rounded along the bracelet's length like a half-barrel, with deep dark valleys between links. [P] P1.
- Taper: 20 at the lugs to 16 at the clasp ([E] for the 16: no page that opened states it), and only the outer rows
  narrow, to 3.5; the centre rows keep 3.0. Spent within about 20 mm. [P] P1.
- Thickness about 3.0. [E].
- End links: solid, fitted between the lugs, their tops following the lug tops, reaching 0.7 past the lug tips. [S] 4.
- Clasp: Oysterlock folding clasp with the Easylink extension. [S] 1, 6. Modelled 32 long between its two pins, 16
  wide: a brushed cover with polished edges, a fold-over safety catch carrying a coronet, and folding blades beneath.
  Sizes and layout [E] from W1. No wording on the outside.

## The bracelet as numbers

Solved with `kit/loop.js` before any link was modelled (`band.js`, `solveBand()`), and checked with
`node tools/watch3d-loopcheck.mjs . gmt-master-ii`, which runs the watch's own `buildBracelet`:

```
how: the watch's own buildBracelet, run in node; the first pin is the one the page builds with
  first pin (y, z)      [23.28, -0.383]
  seam at the clasp     [0, -38.2541]
  pins, links           36, 34
  largest joint turn    12.1 degrees
  width at lug, clasp   20, 16 mm
  failures              none
PASS
```

Figures: pitch 2.9; 17 segments a half; the clasp's rigid half 16.0; the first segment leaves at -40 degrees; the
first pin is hung 1.7 under the lug-top curve at y 24.3. The loop is 64.4 wide and reaches z -38.3. With
`segments=8` the same check fails (a joint bends 33.3 degrees), so it can fail.

## Not confirmed

- Every height (no picture is a true profile), the lug profile, the case-back size, the crystal's thickness.
- The width at the clasp (16), the bracelet's thickness, the clasp's size and layout.
- The order of the hour and 24-hour hands in the stack.
- The crown: 6.9 from P2 against about 6.4 from P5.
- The count of crown flutes and of case-back flutes.
- Colours, which are matched by eye and by medians to one press picture.
