# Q Timex Marbella 34 mm, gold-tone, grooved gold dial, ref. TW2Y82000

## Which watch
The small Marbella in all gold-tone steel: grooved gold dial, round gold bezel with four round bolts, H-link bracelet that runs
straight out of the case, quartz, US $229.00. Sources, figures and their marks are in
`research/watch3d/timex-q-marbella-gold.md`. Timex's catalogue feed and its eight pictures were read and measured; two shops
gave the thickness, the lug width, the movement and the kind of clasp. Marks: [M] the maker, [P] press or shop, [R] read off a
picture, [E] estimated.

Ruled out: the gold-tone Falcon Eye (not in Timex's catalogue), the 1979 Reissue (listed in steel only), the 1972 Time Machine
(TW2Y45200, a barrel case), the gold-tone Mini (expansion bands). The 40.5 mm Marbella is a watch of its
own: it has eight-sided bolts, other markers and a case that closes less.

Not found: Timex's own specification table (its product page answered "too many requests" on every try), a picture of the lume
glowing, a picture of the clasp open, the lug to lug from an opened page (42 is measured, 41.7, and quoted by a search result).

## What differs from the task
- The watch is 34 mm, not 38, and is a Marbella, not a Falcon Eye or a 1979 Reissue: neither exists in gold-tone.
- $229, a little over the $199 to $219 expected.
- Timex's front picture prints SINCE 1872 under QUARTZ, its two photographs SINCE 1972. The photographs are followed.

## Wording on the watch
- Dial: Q / TIMEX / QUARTZ / SINCE 1972.
- Crown: Q in a ring. Clasp: TIMEX on the cover and on the blade inside it. The blade carries a small mark after the name that
  no picture shows clearly; it is left off.
- Back, read from behind: TIMEX in the middle; round it WATCHMAKERS EST. 1854, STAINLESS STEEL, DESIGNED & ENGINEERED BY TIMEX, the
  CE and UKCA marks, WR 50M.

## Straps
Sold on this bracelet only; no strap list.

## Behaviour
Hour, minute and seconds hands from the clock; the seconds hand steps once a second, as a quartz watch does [E]. The bezel is
fixed, its bolts are decoration and the crown is pushed in, so nothing can be pressed or turned.

## Lume
| Part | Material | By day | By night | Strength | Source |
|---|---|---|---|---|---|
| Hour and minute hands, bar in each | "luminant" | pale yellow #e9d890 | green #7dffa0 | 0.55 | [M] that it glows, [R] the day colour, [E] the night colour and strength |
| The short end of the seconds hand | the same | the same | the same | 0.55 | lume-filled in every picture [R] |
| The bars in the eleven hour markers, two at 12 | the same | the same | the same | 0.55 | [M] "applied indices" |

Nothing else glows: not the squares on the ring, the print or the seconds hand's needle.

## Files
| File | What it holds |
|---|---|
| `dims.js`, `band.js` | every measured size; the bracelet's loop and its links' places |
| `finish.js`, `rooms.js` | the gold, the steel, the lume; the light room the polished metal mirrors |
| `wordmark.js` | TIMEX and the Q as outlines, used on dial, crown, clasp and back |
| `case.js`, `bezel.js`, `back.js` | case and crown; bezel, bolts and crystal; back and its engraving |
| `dial.js`, `hands.js` | dial, print, ring, markers; the three hands |
| `bracelet.js`, `clasp.js` | links, centre pieces, quick-release bars; end pieces, cover, buttons, blades |

## Tricks, stated
- **The brushed gold has a faint even light of its own** (`litGold` in `finish.js`). The kit's studio is dark below, so the links
  towards 6 came out at half the brightness of those at 12, where Timex's picture has both alike. It is put out at night.
- **The polished gold and steel mirror a light room of their own** (`rooms.js`), light gold with three soft darker bands. In the
  kit's studio small flat mirrors showed mostly black. The bands stand at 2, 6 and 10 o'clock, so that the crown's end, which
  looks straight out to 3, stays light.
- **The brushing is stronger than on the kit's steel** (`GRAIN_DEPTH`, `GRAIN_TONE`): Timex's gold has coarser streaks.
- **Brushed gold stays gold at a grazing angle** (`EDGE_WHITE`). A real metal turns to a white mirror there; the inside of the
  band came out silver grey, where Timex's side picture keeps it gold.
- **In the display case the brushed gold mirrors less of the lamps** than the kit's steel (0.58 for 0.8), or it washed out.
- **A thin pale gold lip rims the crystal's seat,** as in Timex's front picture; the dark line beside it stands for the gasket.
- **The dial is part metal, part lacquer** and keeps its tone when tipped. Its grooves are real relief, 0.035 deep, but the dark
  line of each is painted: lit as it lies, a ramp that narrow broke up into dashes.
- **The frames of markers and hands are a deeper gold than the case,** as in Timex's picture; with one gold for all, the hands
  melted into the dial.
- **The crystal reflects far less than real mineral glass** (0.05), so the dial does not wash out.
- **The back's pale field has a faint light of its own,** because it lies face down, away from every lamp.
- **Something dark lies in every joint of the bracelet,** in the slit under the bezel and across the bore, so no light shows through.
- **The bezel's top carries its own tangents.** Without them the shader works out the brushing per triangle and spokes show.

## Light
No `about.light`. `about.views` moves five of the six views (all but Front), because the stage's own cameras cut this long loop off
at the top or the right.

## Estimates
- **Heights:** the 9.0 total is the shops'. Timex's side picture reads 8.4 to 8.6, but its camera sits low. The dial's depth was read
  by fitting a camera to the angled photograph, good to about 0.3 mm.
- **Edge radii, the notch's chamfer, the crown's stem, the polished ring's height on the back.**
- **How deep the clasp's name is cut, the arch of a link's top, the depth of the quick-release pockets.**
- **How the bracelet hangs:** 10 full links on the 12 o'clock half and 9 on the other, plus an end piece each [R]; the largest turn at
  one joint is 16.4 degrees. In Timex's side picture the clasp hangs 2.4 degrees lower towards 12; here it is level.
- **The seconds hand's step, the night colour of the lume and its strength.**

## Known faults
- The bezel's brushing is lightest at 10 and at 4; in Timex's front picture it is lightest at 10 and darkest at 4. The lamps differ.
- One plane through its other three corners sets the case's polished cut corner, so it falls 0.73 at the flank, not the 0.8 read.
- The back's small opening lip, at about 1 o'clock seen from behind, is left out.
- The hands are 0.70 wide. Timex's front render reads nearer 0.94, its two photographs 0.70; the photographs are followed.
- In Timex's render every frame is dark from 3 to 8 o'clock and pale at 10 and 11; here each has a light and a dark side.
- In the display-case light the dial is a step darker than in Timex's photographs.
- The case may be up to 0.3 mm too narrow a side between 14 and 21 mm from the middle (see Measures).

## Not done
- The clasp does not open. The movement (M684, quartz [P]) is not modelled: the back is closed.

## How it was built
Lead on Claude Opus 5.6 (extra-high effort): research, sizes, loop, gold, bezel, wordmark, index, checks. Three builders on
Opus 5.6: case and back, bracelet and clasp, dial and hands. Runners on Haiku 5.5: search and the GMT baseline.
Start 15:40:56 on 2026-12-22 (stopped 15:49 to 15:50 while it was settled which Marbella was whose).

## Measures
My front view against Timex's front render, each at its own scale (17.07 px/mm at the bezel, 16.9 at the dial); mm; limit 3%.

| What | Timex | Here | Off by |
|---|---|---|---|
| Bezel, half width at the middle | 17.02 | 16.83 | -1.1% |
| Crown's reach from the centre | 19.54 | 19.17 | -1.9% |
| Case width 14 from the middle | 26.5 | 25.9 | -2.2% |
| Case width 18 from the middle | 23.4 | 22.8 | -2.3% |
| Case end, 21 from the middle | 20.6 | 20.2 | -2.0% |
| First link, width | 20.0 | 20.2 | +0.9% |
| TIMEX, width | 5.68 | 5.76 | +1.5% |
| QUARTZ, width | 5.50 | 5.54 | +0.6% |
| SINCE line, width | 3.49 | 3.50 | +0.4% |

The four rows from the case to the link have perspective taken out: those parts lie 5 to 6 mm deeper than the bezel, and Timex's
camera (about 225 mm away by its two scales) stands farther off than ours. In the raw pictures they differ by 2.3 to 5.6%.
Lettering, grooves, markers and hands lie on Timex's in an overlay, to about 0.05 mm.

## Checks
- Strict six views, by day and with `night=1`: exit 0, 0 warnings, 251,226 triangles, 59 draw calls (budget 850,000 and 300), NVIDIA GeForce RTX 5090.
- `checkDims()` and the bracelet loop check: empty, largest turn at one joint 16.4 degrees. Both were made to fail on purpose first.
- Wrist view at 160, 193 and 215 mm: deepest point 0.25, 0.25 and 0.269 mm in the skin, limit 0.29.
  The band by itself: bracelet 0.052, 0.059 and 0.269 mm, clasp just clear of the skin at all three (every drawn triangle, both halves).
- No polished face goes black in the six views, in the original light or the display case; one 10-pixel spot on the back ring is dark in the display case.
- The watch shows 1.5 s after the page opens (budget 6 s); before the dial's painting was sped up it took 8.9 s.
- Phone mode (`quality=light`, 2048 px textures): all six views load; SINCE 1972 stays readable.
- Flat dial, with the baked picture and with `gl=0`: clean console. Full page: clean console.
- The GMT-Master II is unchanged: exit 0, 736,705 triangles, 253 draw calls, as before the build. Kit and tools are untouched.
- Run again after the last change to the watch: six views (equal to the earlier ones within one level of brightness), console and flat dial. The other pictures were taken just before it.
- `node tools/data.mjs --check` and `node tools/embeds.mjs --check` exit 0.

## Not checked
- The watch in the hand: no owner's photograph of the 34 mm gold was found, only Timex's own pictures.
- Firefox, Safari and a real phone; the lighter phone mode was looked at in Chromium only.
