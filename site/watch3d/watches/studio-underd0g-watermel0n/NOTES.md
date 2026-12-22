# Studio Underd0g 01Series Watermel0n: notes on the 3D model

A Claude Opus 5.6 build on branch `sporaktu/studio-underd0g-watermel0n`, started 2026-12-22 15:41 EST. Research and every source:
`research/watch3d/studio-underd0g-watermel0n.md`. The dial it belongs to is "Watermelon chronograph"
(`?dial=studio-underd0g-01series-watermel0n&full=1`).

## Which watch

- The **Watermel0n of the third generation (Gen3), 01WMB**, on sale since November 2024 and still in the maker's core range, on the black
  Epsom calfskin strap it comes on.
- The maker's shop answers plain requests for its product page with "too many requests". The specification was read in the Internet
  Archive's copy of that page (2026-12-20), and the price in the shop's own open product feed (2026-12-22).

## What differs from the task

- The size, the movement, the glass back, the colours and the leather strap were right. **The US price is $850**, not about £550 to £600
  turned into dollars: £600 is the British price (it was £550 until some time after July 2025). It is above the $500 the set was meant for.
- The movement is the **ST-1901B**, a black-plated version made for Studio Underd0g, not the plain ST-1901. The dial says "ST-1901".
- The dial is not simply green and pink: yellow-green and green rings round a pink that goes from dusty rose in the middle to watermelon
  red at the edge, over a skin like crumpled leather. The hour markers are seeds.

## How it was built

- A lead (Claude Opus 5.6) read the sources, solved where the movement's parts stand from four photographs, wrote the sizes, the lettering,
  the hands, the back, the stopwatch, the finishes and the assembly, and judged the pictures. Four builders (Claude Opus 5.6) wrote the
  case with bezel and crown; the movement; the strap and buckle; and the dial. Runners (Claude Haiku) fetched pages and pictures.
- The movement's places are a solve, not an eye's guess: 34 points marked in four photographs of the calibre, taken from different
  angles, give their places in millimetres to about 0.05 mm and their heights less surely.

## What is modelled

- **Case:** brushed band and lug flanks in one skin, brushed lug tops, a polished bevel that widens to each tip, polished step round the
  back, spring bars. **Bezel:** an upright polished wall and a leaning facet in two planes over a dark hairline. **Crystal:** a tall dome
  with a clear, thick edge. **Crown:** 32 pointed flutes, the barred zero sunk in its end. **Pushers:** plain polished blocks that travel.
- **Dial:** the outer ring with its scales, a brighter green step with sixty dashes, the sunk pink plate with its skin and its fade,
  eleven raised seeds (none at 3), the ringed small seconds, the minute counter in three greens.
- **Hands:** five, each with its own pipe and height; lume lies in the hour and minute hands as inserts.
- **Back:** the lettered ring with every letter cut in as geometry, six key slots, the hollow slope, a flat sapphire.
- **Movement:** black plate and bridges with steps, wells and sunk holes; ratchet wheel; the train where it shows; three-armed balance,
  hairspring, striped cock, swan neck, index and shock spring; driving, clutch, runner, sliding and minute-counter wheels; the column wheel
  with 14 ratchet teeth and 7 pillars; hammer, operating lever, clutch lever, blocking lever, jumper and springs; the striped chronograph
  bridge with its two jewels; every blued screw the pictures show.
- **Strap and buckle:** two pieces with pebbled relief, stitching, nine real holes, two loops, lining; the signed pin buckle and its tang.

## Wording on the watch

- **Dial:** Studio Underd0g; Bicompax; ST-1901; Assembled in Great Britain; Base 1000 and the tachymeter's 27 speeds; 10 to 60 on the
  small seconds; 5 to 30 on the minute counter. The zero of the name is drawn as the maker draws it: an oval with a bar across.
- **Back:** Studio Underd0g, ASSEMBLED IN, GREAT BRITAIN, ST-1901B MOVT., 01WMB 2405, WR 5ATM. "2405" is the batch on the photographed
  watch; it may differ on others.
- **Crown:** the barred zero. **Buckle:** Studio Underd0g, in two lines.
- **The movement carries no wording** that any picture shows.

## Straps

One strap, the black Italian Epsom calfskin the watch is sold on, 20 mm at the lugs to 16 at the buckle. The maker sells three lengths
at one price; the standard one is drawn, closed on its seventh hole for a wrist of about 190 mm. The steel mesh and the other
leathers are separate purchases and are not built.

## Behaviour

- **Time:** hour and minute hands creep; the small seconds at 9 moves in six steps a second (21,600 an hour).
- **Stopwatch:** the pusher at 2 starts and stops, the one at 4 sets back to zero and does nothing while the stopwatch runs, as on the
  real one. The long hand steps six times a second. The 30-minute counter moves over to the next minute in the last moments of each minute.
- **Behind the glass:** the balance swings and its spring breathes at 3 Hz; the driving wheel turns once a minute; a push turns the
  column wheel by one tooth and swings the clutch wheel in or out; the runner in the middle and the counter's wheel turn with the hands.
- **Held time** (`&time=`): nothing moves.

## Lume

| Part | Material | Colour at night | Strength | Source |
|---|---|---|---|---|
| stripes of the hour and minute hands | C3 Super-LumiNova [M] | yellow-green `#8dffa8` | 0.9 | [P] "hands only" (Worn & Wound, first generation), "luminous hands" (a dealer, this generation); the hue is the grade's, not read off a picture |

Nothing else glows: the seeds are glossy black drops, and the white ends of the stopwatch's hands are paint. Two shop texts say the
markers glow as well. No picture of this watch at night was found to settle it.

## Tricks, stated

- three.js does not bend light, so the crystal's thick edge is a painted grey body under added reflections.
- The leather's pebbles, the pink skin, the movement's stripes and the blasted steel are relief maps, not geometry. The engraved letters
  on the back, the crown and the buckle are geometry.
- Polished and dark parts have a floor under their reflections, so that no facet goes black where the room has nothing to show it.
- The clutch lever swings about the driving wheel's arbor, so that the two wheels stay in mesh.

## Light

Unchanged.

## Estimates

- **Heights** inside the case: dial, hands, movement, both sapphires. Only 12.9 over all and 10.1 without the crystal are published.
- **Case:** where the lugs start under the bezel, hole sizes, pusher collars, the depth of the crown's zero. The flutes could be 33.
- **Movement:** tooth counts except the column wheel's, thicknesses, everything under the balance, the hearts' shapes, the hidden ends of
  levers, the third arm of the balance (two show). Three fine wheels sit about 0.4 mm lower than the pictures suggest, so that the hammer
  clears the runner.
- **Strap and buckle:** padding, fold length, thickness of the frame and the tang, depth of the engraving, the stitching round the tip.
- **Back:** depth of the letters and the slots, the sapphire's thickness. The back screws on at any angle; the photographed watch's is copied.
- **Which parts glow**, and the hue: see Lume.

## Known faults

- The dial's skin has about four fifths of the fine contrast of the maker's photograph, and from very near its folds look rounder.
- The grooves of the small seconds are softer and more even than the real ones.
- Straight on, the strap's pebbles look flatter than in the maker's photograph, where the light rakes across them.
- The first stitch at each lug is doubled; on the strap's product card it is a small cross-stitch bar.
- The buckle's tang is 1.24 mm wide so that it passes its hole; the picture suggests about 1.5.
- The strap's folded end runs about 0.3 mm into the band's wall behind each spring bar, out of sight.
- In the movement the escape wheel and the spring beside it are simplified, and a few small parts at 6 o'clock are missing; most of
  that lies outside the glass.
- On a 160 mm wrist the strap's free end shows above the 12 o'clock lugs, as a long strap's does.

## Not done

- The mesh bracelet and the other leathers. Winding, setting and the crown's positions. The strap's quick-release levers: the maker says it
  has them, but only first-generation pictures show them.
- The small hooked marks beside the regulator's plus and minus, and some small parts at the movement's rim that lie outside the glass.

## Measures

- **Size:** 618,542 triangles, 193 draw calls, 17 textures with the studio light (budgets 850,000 and 300), of which the strap has 99,016
  triangles, the movement 97,881, the bezel and crystal 48,768. The page counts shadows as well. The files hold 2,572 lines of code.
- **Largest texture:** the dial's colour, 4096 px (2048 on phones and tablets, where the print still reads).
- **Against the maker's straight front picture** (`tools/propor.py` beside the proof sheets), each as a share of the pink plate's radius:
  minute counter's radius +0.1% and place -0.1%, seeds' circle -0.2%, small seconds' rails -0.8% and -0.7%, the green ring's outer edge
  +2.8% (the real dome's edge squeezes the ring in the photograph; its width was taken from the maker's flat card).
- **Case:** 38.5 across, 12.9 thick, 10.1 without the crystal, 44.5 lug to lug, 20 between the lugs: the maker's figures, checked by
  `checkDims()` each time the watch loads.
- **On the wrist:** at 160, 193 and 215 mm nothing lies deeper than 0.25 mm in the skin.

## Checks run on the finished watch

All on the graphics card (RTX 5090), while main kept moving, so not all on one commit. On f2594d8a (main at 4af12355): the six views in the studio light, the GMT-Master II, behaviour, flat dial, console, watch list and random pick. On 33ef406d: the display case, night and the wrist. On c1cd62d5: close-ups and dark faces; proportions and the light phone mode just before that. The watch's own code has not changed since c1cd62d5. The scripts lie beside the proof sheets, in `tools/`.

- **Six views, strict:** in the studio light, in the display case and at night: each exits 0 with no warning, no console message and no failed request; 618,542 triangles, 193 draw calls. The whole watch is inside every picture.
- **Close-ups:** 14 cameras, strict: exit 0.
- **Sizes and strap:** `checkDims()` and the strap's own check are empty. Both were seen to fail: a crystal 0.8 mm too high stops the strict run with "the thickness is 13.70, not 12.9"; a strap piece too short, or 21 mm wide, is named.
- **Behaviour:** 15 of 15 with a real pointer: the time, six steps a second, the balance, start, stop, start again, reset, no reset while running, the column wheel's step, the clutch, the runner.
- **Proportions:** seven against the maker's straight front picture, all within 3%.
- **Dark faces:** no polished face goes black in the six views, in the studio light or the display case: 0 dark blocks of 1,122 (Hero), 890 (Front), 871 (Side), 345 (Back), 213 (Clasp) and 1,356 (Bracelet).
- **On the wrist:** 160, 193 and 215 mm: deepest 0.25 mm in the skin (limit 0.29).
- **Flat dial:** with 3D and with `gl=0`: clean console.
- **List and random pick:** `tools/random-pick-check.mjs` passes; 300 picks land on all 54 listed watches.
- **Data and share pages:** `node tools/data.mjs --check` and `node tools/embeds.mjs --check` pass.
- **The GMT-Master II:** unchanged: 736,705 triangles, 253 draw calls, exit 0. No kit file, tool or other watch is touched.
- **Light phone mode:** `?quality=light`: no warning, the print reads (looked at on a PC).

## Not checked

- Against a real watch in the hand. A true side view of this generation, a close-up of its buckle or crown, the strap's underside and a
  picture at night were not found; the side is the first generation's, with this one's thinner band.
- On a real phone or tablet.
