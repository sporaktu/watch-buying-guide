# Horage DecaFlux PR, Sunray Blue: how this model was made

## Which watch

The **Horage DecaFlux PR in Sunray Blue**: 40 x 9.98 mm, 46 mm lug to lug, 22 mm between the lugs, 316LMo steel, a sapphire with
a blue anti-reflective coating over a blue sunray dial, light blue lightning seconds hand, Horage's own K3 automatic with its
power reserve hand on the back, on the three-link steel bracelet with the HMAC sliding clasp. **Horage prints no reference
number for it on any page we opened**, so none is given. Facts, pages, scales and samples are in
`research/watch3d/horage-decaflux.md`.

## What differs from the task

- **The DecaFlux of 2025 is no longer the current one.** Horage lists that three-hander under "Legacy Timepieces". Its place is taken
  by the DecaFlux PR (power reserve on the back) and the DecaFlux Date. The PR is the one that matches the task's words, so it is the
  one built. The task's figures (40 mm, 9.98 mm, K3, tinted crystal, lightning hand) all hold for it.
- **Ruled out:** the 2025 three-hander (red-tipped blue seconds hand, no power reserve hand), the DecaFlux Date (date at 3, no sunray
  blue), and the PR in Polished Black (red coating) and in White Polished, the "Pioneer Edition".
- **"Lightning" is Horage's word on one page and "Thunderbolt" on another**; they mean the same hand.

## How it was built

| Part | File | Who |
|---|---|---|
| Sizes, bracelet loop, finishes, lettering, wordmark, assembly, dial, hands, bezel and crystal | `dims.js`, `band.js`, `finish.js`, `letters.js`, `emblem.js`, `index.js`, `dial.js`, `hands.js`, `bezel.js` | the lead, Claude Opus 5.6 |
| Case, lugs and crown; the back's ring and its engraving | `case.js`, `back.js` | a Claude Opus 5.6 builder |
| Bracelet, end links; clasp | `bracelet.js`, `clasp.js` | a Claude Opus 5.6 builder |
| K3 movement, rotor, power reserve | `movement.js` | a Claude Opus 5.6 builder |
| Searches, picture downloads, the baseline run | none | Claude Haiku runners |

Started 12:59 on 22 December 2026. Research, measuring, sizes and placeholders were committed at 13:31; the lead's dial, hands and bezel
at 13:45; the three builders, working side by side, at 14:02, 14:09 and 14:22; then came the checks. Much of the wall time was the
render queue, shared with about ten other builds.

## What is modelled

- **Dial:** a sunray plate that goes from near black to bright teal in a streak which wanders as the watch turns, white print, twelve
  applied markers (four batons, eight wedges), each a bevelled rhodium frame with a dark line round its white lume.
- **Hands:** hour and minute with house-shaped tips and lume, the lightning seconds hand as one bent blade, its dark round hub.
- **Bezel and crystal:** a wide domed ring with turned lines, a polished band under it, the blue ring that seals the crystal, a flat
  sapphire with a bevelled edge and a weak blue return.
- **Case:** one side profile swept round each side, brushed upright on the flank and carried on into the four lugs; polished domed lug
  tops, round lug ends and underside; the bezel's seat cut back between the lugs so the end links run up under it. The crown has twelve
  faceted teeth and a satin end with Horage's block H as twelve sunk pits.
- **Back:** a sloping brushed ring with its engraving, a pale polished lip, the sapphire and a dark wall behind it.
- **Bracelet:** 12 links on the 12 o'clock half and 11 on the other, three rows, arched outside and flat inside. The outer rows are
  polished on top; the centre row, the flanks and the wrist side are brushed. Pin holes in the flanks of the last seven and the last six.
  End links with their sloping polished cut, quick-release slot, spring bar and lever.
- **Clasp:** the arched cover with a sunk H, two domed push buttons in its sides, the two-rail blade, the inner blade with HORAGE.
- **Movement:** plate, stepped ring with its screws, three sandblasted dark grey bridges with bevels and slots, the power reserve's
  window with its hand, jewels, screws, gold and steel wheels, setting parts, the four-armed free-sprung balance with its dark
  hairspring and gilt shock spring, and the rotor: a mosaic of brushed tiles with a brighter H, two slots, a castellated nut and a
  centre disc with three screws.

## Wording on the watch

| Where | Words | Read off |
|---|---|---|
| Dial | HORAGE in its block letters; DECA FLUX; CHRONOMETER; OFFICIALLY CERTIFIED; BIEL left and BIENNE right of 6; 60, 05, 10 to 55 round the edge | the shop's front photograph |
| Crown, clasp cover | the block H | the shop's three-quarter photograph; the cover's from the Date page, out of focus |
| Clasp, inner blade | HORAGE in block letters | the shop's three-quarter photograph and the open clasp's |
| Case back | DECA FLUX, DF0224, 10ATM, HORAGE, CHRONOMETER, CERTIFIED and an arrow | the shop's photograph of this back. **DF0224 is that watch's own number**; every real one has another |
| Bridges | TWENTY-SIX (26) JEWELS | the same photograph |
| Bridges, under the rotor | HORAGE, CALIBRE K3, SWISS MADE, Si2 INSIDE in a box | Horage's render of the K3 and its close photographs of the bridge |

**Left plain:** the small serial on the strip beside the balance (not legible), a few marks at the movement's rim near 3 o'clock, and
the "+" and "-" on the clasp's slider, which the closed blades cover.

## Behaviour

- The hands follow the reader's clock. The K3 beats 3.5 times a second, so the seconds hand steps seven times a second.
- The balance swings and the rotor hangs, turning as the watch is turned. A press on the back glass spins the rotor.
- The power reserve hand stands still where it stands in the shop's photograph; it does not follow a real reserve.
- With the clock pinned (`&time=`) nothing moves.
- On the wrist (W) the kit lays the bracelet round the arm. There is nothing to press from the front and only one bracelet.

## The flat dial and the still

The flat dial is baked from the model. Its face is a new entry in `site/dials.js`, "Blue sunray, lightning seconds hand". The movement's
group is named `back movement`, so the bake leaves it out.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Hour and minute hands, twelve markers | `F.lume` | `#3fe07a` | 0.9 | Inferred. No picture of this watch in the dark was found; Horage writes "SLN W2 GL Superluminova (white in daytime and green lume in dark)" |

The seconds hand does not glow: Horage names lume for the hour and minute hands and the markers only.

## Straps

One: the steel bracelet. The shop offers no other for this watch. The bracelet is as sold, with all its links (12 on the 12 o'clock half,
11 on the other), so it hangs larger than on a wrist; the wrist view takes links out.

## Tricks, stated

- **The dial's sunray is worked out in the shader** from the lamp and the eye, in the colours sampled off the shop's photographs, and not
  by reflecting the room. One streak follows the key lamp.
- **The ring round the dial mirrors the print** by arithmetic: each point of the polished ring looks up what lies in its mirror line on
  the dial. On the real watch the numerals and BIEL BIENNE seen in that ring at a tilt are the same reflection, not a second print.
- **Polished faces have their own small room to reflect** (`finish.js`), pale with a few dark bands, so that none turns black against the page.
  In the display case they keep a floor of that room.
- **The back's glass returns a fifth of what the kit's sapphire does**, so that the studio's lamp panel does not veil the movement, and
  in both glasses the lamps' own glint is turned down to an eighth.
- **The crystal is two thin additive shells**, not refracting glass. Its reflection is a little softened, or the edges of the studio's
  lamp panels show in steps on the glass from close by.
- **Every link's top is shaped for its own two joints**, so the band is exactly smooth. Real links are all alike.

## Light

Unchanged: the kit's lamps, exposure and room.

## Estimates

- **Heights.** Horage gives 9.98 mm over all and nothing else. How that splits into back, mid-case, bezel and crystal follows the
  shop's three-quarter photograph, whose camera we solved from the case's known sizes; each height is good to about 0.3 mm. The
  drawing on Horage's page is not to scale (its own circle makes the lugs 17 mm apart and not 22), so only its labels were used.
- **Heights inside the watch:** the hands, the markers (0.42 above the dial), the crystal's thickness, the back sapphire and everything in
  the movement. Horage gives 4.2 mm for the whole K3.
- **The bracelet.** Pitch 6.5, thickness 3.05, width at the clasp 15.8: from the same solved photograph, which reads 6 to 8 percent small
  at the far end, so good to about 0.3 mm. The gap between the rows (0.08) is a guess.
- **The bezel's dome** and how far the slopes of the hands fall: by eye.
- **Green lume**: from Horage's words, not from a picture.

## Known faults

- The clasp's inner HORAGE and the back's engraving are shaded, not cut; at a very low angle DECA FLUX and the number read thin.
- The big screw by the balance is a tenth of a millimetre small (r 0.83 for 0.92), so that it stays inside the ring.
- The shock spring over the balance is simplified to three tongues.
- The cover's H is read off a picture that is out of focus: its height (6.0) and its place are good to about half a millimetre.
- The photographed bracelet lies flatter than ours, so from straight in front ours looks narrower beyond the third link.

## Not done

- No second strap: none is sold for this watch.
- The clasp does not open, and the crown does not pull out.

## Measures

| What | Figure |
|---|---|
| Triangles | 502,627 |
| Draw calls | 76 |
| On screen after | 2.0 s |
| Frame rate while turned | 60 a second (the screen's own limit in this browser) |
| Case | 40.0 x 9.98 mm, 46.0 lug to lug, by `checkDims()` |
| Outline against the shop's front photograph | within 3% at fifteen heights from 30 mm above to 30 mm below the middle, lugs within 2%; shot from 520 mm, the farthest the viewer goes, because from close by perspective pulls the lugs in. One more height cannot be read: pale steel meets the white page |
| Bracelet | 23 links, 185.9 mm round with the head, 21.9 to 15.8 mm wide, largest turn at a joint 20.1 degrees |

## Checks run

NVIDIA RTX 5090 through ANGLE, headless Chromium, 1440 x 900 at scale 2, clock 10:08:30.

- Six views in the studio light, in the display-case light and at night, and fourteen close-ups: strict runs, exit 0, no warnings.
- `checkDims()` is empty, and was seen to fail on a copy with the crystal raised. The loop check passes, and was seen to fail with six
  segments.
- `tools/behave.mjs` (own script): the hands show the machine's time, the seconds hand steps in sevenths, a press on the back glass
  spins the rotor. The W key puts the watch on the wrist and takes it off again.
- `tools/random-pick-check.mjs`: passes, and all 52 listed watches came up in 300 random picks. `tools/stamp.mjs` stamps a copy of the site without complaint.
- Compare view beside and over the Horage Supersede, and with the bracelets hidden: right sizes in the labels, clean console. The bare case
  first showed an open gap between the lugs and a sharp corner inside each lug's tip; both are closed.
- Wrist view from four places, flat dial from the still at 10:08:30 and at 23:59:58 on the 1st of a month, and running: clean console.
- Polished faces in the six views (`darkfaces.mjs`, own script), in the studio light and in the display case: only the ring round the dial is
  over the limit, because it mirrors the near-black dial (44 of 255 at its darkest), as on the photograph. A few spots, six blocks at most in
  a view, lie in and beside the shaded grooves between the crown's teeth, and two on the dark slope of each lumed hand.
- The GMT-Master II draws 736,705 triangles in 253 draw calls before and after. No kit file was touched.

## Not checked

- Phones and tablets, Safari and Firefox.
- The side view against a real side-on photograph: none was found. It was laid beside a side view worked out from the shop's
  three-quarter photograph.
