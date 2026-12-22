# Casio Vintage A1000D-7: how this model was made

## Which watch

The Casio Vintage **A1000D-7** (sold as A1000D-7EF in Europe): 39.6 x 38 x 7.3 mm, polished and brushed steel, a white
mother-of-pearl dial round a positive (dark on light) display, module 3479, on its three-row steel bracelet with the
one-touch 3-fold clasp. Facts, sources, scales and samples are in `research/watch3d/casio-a1000d.md`. Casio's own page shows the
front only; side, back and clasp were measured on the retailer Helveti's photographs and Ben's Watch Club's review.

## What differs from the task

- **It is not "all-steel".** The case, back and bracelet are; the dial is mother-of-pearl ("Mother of pearl face", Casio).
- **There is no movement to show.** The back is solid steel and the module is electronic.
- Ruled out: A1000DN-7 (hairline steel dial and links, a cloth band in the box), A1000A-7 (hairline, multi-row band),
  A1000ACD-7 (the A.P.C. version), A1000MA-7 and A1000M-1B (mesh bands), A1000G-9 (gold-coloured), A1100D-1 (another case).

## How it was built

| Part | File | Who |
|---|---|---|
| Sizes, bracelet loop, finishes, wordmark, segments and display, assembly, back and its engraving, the flat-dial rule | `dims.js`, `band.js`, `finish.js`, `solids.js`, `logo.js`, `segments.js`, `display.js`, `index.js`, `back.js`, `engrave.js` | the lead, Claude Opus 5.6 |
| Case, lugs, guards, buttons | `case.js` | a Claude Opus 5.6 builder |
| Bezel and glass; mother-of-pearl, window, print | `bezel.js`, `dial.js`, `print.js` | a Claude Opus 5.6 builder |
| Bracelet; clasp | `bracelet.js`, `clasp.js` | a Claude Opus 5.6 builder |
| Searches, pictures, the baseline run | none | Claude Haiku runners |

One run on 22 December 2026, from 11:12 to about 12:55: research and the shared sizes 35 minutes, the parts 45 minutes with three builders at
once, the rest looking, correcting and checking.

## What is modelled

- **Case:** a steel body cut from flat faces, each edge a 0.1 mm polished round: the sloping brushed front above and below the
  bezel with its 18 mm notch, mirror flanks, three guards a side (polished bevel, satin face, under-bevel), four notches and three
  buttons that slide in. The underside is brushed and arches down under the lugs.
- **Bezel:** two polished tiers with the fine line between them, the ring brushed from 12 to 6, a flat glass, the polished wall
  under it.
- **Dial:** mother-of-pearl whose layers lighten, darken and turn a little pink or green as the watch moves; CASIO as raised metal
  letters; the window's polished frame, its walls and the shadow they throw.
- **Display:** every segment is its own small plate 0.2 mm in front of the reflector, with its faint shadow behind it. The digits
  are black from the front and blue from the side, as in Helveti's macro.
- **Back:** the polished frame, four cross-head screws, the raised plate with its engraving cut in.
- **Bracelet and clasp:** three rows, 10 links on the 12 o'clock half and 9 on the other, end bars, the folded edge showing as an
  oval line on each flank, the butt joint on the wrist side; the clasp's cover with CASIO stamped in, two push tabs, two folded blades,
  hinge, stud and square hole.

## Wording on the watch

| Where | Words | Read off |
|---|---|---|
| Dial | CASIO (applied metal letters), ILLUMINATOR (slanted), WATER, WR in its shield, RESIST | Casio's front picture |
| Display | the signs PM and 24H, the alarm's bars, the hourly signal's bell | Casio's front picture; 24H from Ben's Watch Club's night picture |
| Back | CASIO; 3479 in a box, A1000; STAINLESS STEEL; WATER RESISTANT; MADE IN CHINA; DW; LIGHT, MODE and START/STOP beside their buttons | Helveti's photograph of the back |
| Clasp | CASIO on the cover | Helveti's and Ben's photographs |

"DW" is on the watch Helveti photographed and is probably a factory's mark, so another example may carry other letters. The buttons
carry no mark. The manual also names an SPL sign for a held split time; its place on the display is not shown in any source found, so
it is left out.

## Behaviour

There are three buttons; the notch at 2 o'clock is empty on the real watch too.

The display is live: 12-hour time, day and date by the reader's clock, PM from noon, no leading zero on the hour. The buttons do what the
manual says. LIGHT (10 o'clock) lights the display; in the stopwatch it holds a split or, stopped, clears. MODE (8 o'clock)
steps through time, alarm, stopwatch and time setting. START/STOP (4 o'clock) switches 12 and 24 hours, steps the alarm and hourly
signal, starts and stops the stopwatch. In time setting the seconds flash; nothing can be set, because the watch shows the
reader's own clock.

## The flat dial and the still

This was the first watch here without hands. `site/watch3d/flat.js`, `site/watch3d/stills/still.js` and `tools/flat-stills.mjs` learned one
opt-in rule for it: a child of `hands` with `userData.shown` is drawn only when the rule says so (`docs/watch3d-lessons.md`, "A digital display").
`segments.js` holds the one table that lights the segments in 3D and writes those rules, and `checkSegments()` reads back every
hour, minute, second, date and day from them.

The flat dial is cut out as a circle as wide as the case is at 9 o'clock. This case is longer than it is wide, so the frozen build
carries one triangle without area at the radius of the lug tips (`index.js`), and the whole head shows.

Other watches are not touched by it. The stills of all 38 other watches on `main` at the time were baked twice from the same tree, once
with `main`'s own three files and once with this branch's: every pair came out byte for byte the same. Many of the committed stills
differ from both bakes (the Explorer's among them), because they are older than the kit's present steel; that is not this change's doing,
and none of them is committed here.

## Lume

None on the real watch.

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| The display's reflector | `F.ground` | #e4edff | 0.22 | "LED: White" (Casio); how cool a white is an estimate |

The night view shows the display as with LIGHT held down. The one photograph of the light in the dark shows blue, but on the
dark-display version of the watch.

## Straps

One: the steel bracelet it is sold on. Casio sells no other for it.

## Tricks, stated

- **Mirrors.** This watch's polished steel is nearly all flat, and a flat mirror shows one small patch of the kit's room, often a black
  one. `mirror()` in `finish.js` adds a pale room of its own under the kit's: folds of light grey with two dark cards, and for the guards' bevels a light on either side. The kit's lamps
  and flashes are unchanged and lie on top of it. On the wrist, where there is a real room all round, it is off.
- The polished flat faces (guards, middle links) are drawn with normals that lean a few degrees, so that a gradient runs across them.
  Their shape stays flat.
- The mother-of-pearl holds back the brightest light and takes only a tenth of a lamp's colour, so that it does not burn out or go tan.
- The wall under the glass, the window's walls and CASIO's letters are steel with a colour and roughness of their own, matched to Casio's
  front picture, and do not get the pale room above. The glass's narrow polished edge reflects more than the kit's glass (0.6), so that it
  shows as a line.
- The display's reflector and the wall under the glass have a second colour for the display-case light, whose lamps are warm (`COL.groundCase`;
  `shown` in `bezel.js`, with a broader reflection). Without it they came out tan and cream there.
- The digits' change to blue follows the angle between the dial and the camera; it is not worked out from polarised light.
- Dark fillers lie behind the gaps between links.
- Links are drawn for their own two joints, so that the band is one smooth curve; real links are all alike.

## Light

`about.light` is unchanged.

## Estimates

- **Heights.** Casio gives 7.3 mm over all. How it splits into back, mid-case, bezel and glass was read off one side picture that is
  not quite square to the case: each height is good to about 0.2 mm.
- **The glass:** 1 mm thick, 0.15 above the ring. The mother-of-pearl, the window's frame and the display under it: up to 0.3 out.
- **The bracelet's underside, the clasp's blades and hinge:** sizes from two photographs taken at an angle, good to about 0.3 mm.
- **The bracelet's width at the clasp** (15.5) and the thickness of a link (2.1): about 0.3.
- **Links.** 12 and 11 whole outer links were counted on the watch as sold; two are taken out of each half here, as for a wrist.
- **The light** stays on 1.5 seconds; the manual gives no time. The alarm's factory setting is taken as 12:00 PM.
- **The day's letters** SU, SA, FR and MO follow photographs. TU, WE and TH, the T's and the W's, are worked out from the same
  segments, and may differ a little on the real display.
- **The colour of the night view** follows Casio's word "White" and a cool white LED.

## Known faults

- No side-on photograph of the bracelet was found. Its side view was compared with Helveti's two pictures at an angle.
- On the front view the right-hand guards show grey with a white line, where Casio's picture has them nearly white: the kit's studio has
  no light there.
- In the front view the mother-of-pearl is a little bluer than Casio's picture, by 8 to 11 of 255 in blue below and left of the window; the
  other channels are within 10. In the display-case light it is greyer and stays neutral.
- In the display-case light the wall under the glass is lighter below (170, Casio's 132) and darker above (102, Casio's 139) than on Casio's picture.
- Seen from below in the studio light, a lamp's reflection whitens the dial's left edge.
- Seen dead from the side at about 34 mm, the dark filler in the gap between two outer links covers a sliver of the link's round end.
- The square hole that takes the clasp's stud is only a dark patch between the closed blades.
- The satin on the guards is a little coarser than in the photographs.
- A pressed button's head sinks 0.05 to 0.15 mm into the floor of its notch, and the round recess milled about each button is left out.
- The drawn dial in `site/dials.js`, which readers see only if the still cannot load or takes longer than 0.4 seconds, shows the
  display without digits, because the drawing code can only turn hands.
- The drawn bracelet or strap a reader can switch on behind the flat dial (`site/band.js`) brings lugs of its own, and they stand out
  beside this case.
- With reduced motion set, the flat dial leaves the seconds out, as it leaves out other watches' seconds hands.

## Not done

- No other strap: the bracelet is the only one sold with it.
- The time and alarm cannot be set. The hourly signal and the alarm make no sound.

## Measures

2,049 lines in 16 script files. 190,179 triangles and 181 draw calls in the hero view, shadow pass included; 8 textures in the studio light,
15 in the display case. By part: bracelet and clasp 151,864 triangles in 19 draw calls, bezel and dial about 15,300 in 20, case 11,656 in 7,
back about 10,600; most of the remaining draw calls are the display, where each segment is a part of its own. On the screen 1.8 seconds after the page opens
(NVIDIA RTX 5090).

## Checks run on the finished watch

Headless Chromium on the graphics card (ANGLE, NVIDIA GeForce RTX 5090), 1440 x 900 at scale 2, clock 10:08:30 on 26 November 2026,
zone Asia/Tokyo, after `main` with the finer brushing was merged.

- Six views, strict: in the studio light, in the display-case light (`light=case`) and at night (`night=1`): no warning, no console message.
- `checkDims()`, `checkSegments()` and the bracelet's loop check: empty. Each was seen to fail: a glass 1 mm too high stopped the strict run with
  "thickness is 8.30, not 7.3"; the loop with `segments=3` cannot close.
- The buttons under a real pointer, 18 checks: light, modes, 12 and 24 hours, alarm signs, stopwatch with split and clear, back to the time.
- The flat dial, live and from its still (`gl=0`), at 10:08:30, at 23:59:58 on 1 November, and running: the time is right and the console is clean.
- The wrist view from all four places, and at night.
- Front view beside Casio's front picture at one scale: outline of case, bezel, ring and window, buttons, guards, every line of print, digit sizes.

Close-up cameras (`name=az,el,dist,x,y,z`): dial=0,0,60,0,0,4 lcd=0,0,34,0,-0.6,4 tilt=38,18,60,0,0,4 guards=62,8,48,17,0,2
button=-70,10,34,-18,6,2 lug=28,38,42,9,17,1 links=88,4,46,8,27,-10 profile=90,4,80,0,0,-4 cover=180,0,46,0,-3,-49
blades=35,-62,150,0,0,-42 backface=146,8,150,0,0,-2 underside=200,-20,60,0,12,-2

## Not checked

Frame rate; Firefox, Safari and phones.
