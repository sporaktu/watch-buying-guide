# Brew Metric, Retro Dial, ref. METRIC-BLK: notes on the 3D model

A Claude Opus 5.6 build on branch `sporaktu/brew-metric`, started 2026-12-22 15:45 EST. Research and every source:
`research/watch3d/brew-metric.md`. The dial it belongs to is "Black cushion chronograph, teal ring" (`?dial=brew-metric&full=1`).

## Which watch

- Brew Watch Co. **"Metric - Retro Dial Chronograph Watch", SKU METRIC-BLK**, US$475, in stock on 2026-12-22. 36 mm steel cushion case,
  tapering steel bracelet, black dial, closed steel back, Seiko VK68.
- The maker's product feed gave the name, reference, price, description and pictures. The product page refused automated readers (429)
  on two occasions, so the maker's own block of figures is unread: thickness, lug to lug, crystal and movement are Time+Tide's.

## What differs from the task

- Nothing in the watch: 36 mm, cushion, steel bracelet, VK68, $475 and a closed back were all right.
- The dial carries no maker's name. The bean pressed into it at 3 is the only mark, as on the real one.

## How it was built

- One lead (Opus 5.6) wrote the dimensions, band, finishes, stopwatch, bean, assembly, the case back and the second version. Three
  Opus 5.6 builders wrote two parts each: bracelet and clasp, case and bezel, dial and hands. Two Haiku runs did all the searching.
- The maker's front and three-quarter pictures are renders of one model. Their cameras were solved (0.13 and 0.19 pixels off), so
  points seen in both could be placed in space. Colours and finishes are from photographs, not from the renders.

## What is modelled

- `case.js`: head, lugs, slots, quick-release spring bars, crown with 15 cut slots and a sunk bean, two pushers in their wells.
- `bezel.js`: the brushed cushion bezel, the dark mirror frame round the dial, the flat crystal and its gasket.
- `dial.js`: plate, sloping seconds ring with its 300 marks, markers, dots, both counters with cut grooves, bean, date disc.
- `hands.js`: hour, minute, running seconds; the stopwatch's centre seconds and minute counter. `chrono.js` is what drives them.
- `back.js`: plate, rim, lettering, drip tray, bean and four slotted screws, all with real depth.
- `bracelet.js`: 22 full-width links (11 a half), each hung on a 6 mm tongue under the plate before it, as on the real one; arrows on
  the links that come out. `clasp.js`: cover, side walls and folding blades.
- `looks.js`: the two versions. `emblem.js`: the bean's outline, traced from the case back.

## Wording on the watch

- **Dial:** 60, 15, 30, 45 in the counter; the date; the coffee bean at 3.
- **Case back:** BREW METRIC; STAINLESS STEEL; WATER RESIST 50M; HYBRID CHRONO; the bean over a ribbed drip tray.
- **Crown and clasp cover:** the bean.
- **Left plain:** the clasp's folding blades. The maker's pictures show no engraving on them.

## Straps

- The steel bracelet only: both versions are sold on it. The maker's leather, suede and rubber straps are separate products.

## Behaviour

- **Upper pusher** starts, stops and starts the stopwatch again. **Lower pusher** sets it to zero, also while it runs, as Seiko's VK68 manual
  says. The orange hand moves five times a second, the counter creeps with it, and it stops by itself at 60 minutes.
- The black hand at 6 is the running seconds and jumps once a second. The date is live.
- With the time pinned (`&time=`) nothing moves by itself.

## Lume

| Part | By day | At night | Source |
|---|---|---|---|
| dots, marker strips, hour and minute hand strips | cream green | green, `#5fe08a`, 0.7 | Super-LumiNova (The Lost Spring Bar); its colour at night is an estimate |
| everything else | | does not glow | |

## Versions

- **Retro Dial, METRIC-BLK** (the default) and **Steel Dial, METRIC-SS**, both US$475, through the Configure panel. The maker's two front
  pictures lie on each other mark for mark, so the second one is the same dial in other colours: brushed dial, white ring with blue
  marks, black counter segments, blue stopwatch hands, black outer halves on the hour and minute hands, black dots that do not glow.
- **Teal & Yellow, METRIC-TEAL-SS, is not here.** Its ring has numerals, there is no date and no dots, and both counters are dark: it
  needs a dial of its own.

## Tricks, stated

- The links' joints have a dark bar inside, so no daylight shows between plates.
- Each link's surfaces of one finish are tied together by triangles without area, and its side face has a corner wherever the facet above it has
  one: the wrist view moves separate pieces, and bends every corner, by itself.
- The dark frame round the dial is a mirror at about a quarter of full strength, with a floor under its darkest reflections so that it never
  goes black; photographs show it from nearly black to mid grey, the shop's render white.
- Polished steel mirrors a small painted room of this watch's own in the studio light, so that no face goes black.

## Estimates

- The lume's colour at night. That the Steel Dial glows at all: the review names lume on the Retro Dial only, and the maker's picture shows the
  same cream strips in the Steel Dial's markers and hands. The heights inside the crystal and between the hands. The depth of the wells, slots and engraving.
- The back's depth: its picture could only be solved to one or two pixels. It closes with the published 10.75 mm.
- The clasp: the cover's and walls' thickness, how far the buttons stand out, the bean's depth, the blades' thickness and bend, and the
  small lip that closes the cover's end at 6 o'clock (no picture shows the clasp closed from there).
- The bar between the lugs that carries the first link.
- How deep the brushed bar in the notch between the lugs is; its face was measured on the maker's front picture.
- Marker and hand sections, the date window's sill, the counters' groove profile and the pressed bean's depth.

## Light

- `about.light` is unchanged. `about.views` keeps the kit's six directions, with distances and middles worked out so that the whole
  watch stands in each picture.

## Known faults

- From very low angles in the studio light the crystal can go white, and at one of them the lamp flares over the hour hand.
- The orange and the yellow are a little paler in the studio light than in the display case, where they match the photographs.
- The wedge at each joint's top is a little wider than in Time+Tide's side photograph; it matches the maker's own picture.
- The clasp's side walls are about 0.6 mm lower than on Time+Tide's side photograph, so that nothing presses too deep into the wrist.
- The clasp's pins and holes sit where Time+Tide's side photograph has them; the maker's picture of the back puts them about 1.15 mm nearer
  the wrist.

## Not done

- The dial's other colours: gold cases, Bloom, Star, Taxi, Teal & Yellow. The clasp does not open. The crown does not pull out.

## Measures

- 14 files, 2,092 lines, 171 KB.
- 367,382 triangles and 94 draw calls in the page, shadows included; 57 geometries; 17 textures in the display-case light.
- Triangles by part, without shadows: case 52,106, bezel 36,096, clasp 34,893, bracelet 34,574, back 23,362, dial 21,322, hands 7,224.

## Checks run on the finished watch

All on 22 December 2026, on an NVIDIA GeForce RTX 5090, clock 10:08:30.

| Check | Result |
|---|---|
| Six views, strict, studio light and display-case light (tools/watch3d-shots.sh) | exit 0, 367,382 triangles, 94 draw calls, 0 warnings |
| Night view, strict; the Steel Dial by night as well | exit 0; only lume glows, and the Steel Dial's black dots do not |
| Sixteen close-ups, strict | exit 0 |
| Polished faces going black, both lights | none |
| Hands, running seconds, both pushers, reset while running, W key, with real pointer events | 13 of 13, and the W key |
| Configure panel: both dials, four changes back and forth | 6 of 6; geometries and textures return to what they were |
| Depth in the skin, the site's own tool (tools/wrist-depth.mjs, limit 0.29 mm, faces and corners) | 160 mm wrist: bracelet -0.05, clasp 0.00, case back 0.25; 193 mm wrist: bracelet -0.04, clasp 0.00, case back 0.25; 215 mm wrist: bracelet -0.03, clasp 0.00, case back 0.25. Below nought means clear of the skin. It noticed the bracelet and the clasp pushed in on purpose |
| Compare view, both versions beside the Sinn 903 | pass; labels show 36 x 10.75 x 41.5 mm |
| Random pick, 120 presses and 10 loads | pass |
| Flat dial, with 3D and without | no messages; the clock moves |
| Console and load | no messages; 1.2 s to load |
| The new home page at desktop and phone size, the share page and the Brew page | pass; the watch opens, nothing wider than the screen, no messages |
| Frame rate while turned | 60 a second; 95% of frames within 16.7 ms |
| checkDims, watch3d-loopcheck, data.mjs --check, embeds.mjs --check | pass; checkDims and the loop check were each seen to fail when broken on purpose |
| Phone mode (quality=light), six views, dial and clasp, strict | exit 0; the print stays sharp |
| GMT-Master II before and after | the same: 736,705 triangles, 253 draw calls. Measured at 17:14, before the last merges of main; this branch changes no shared code |
| git diff origin/main on site/watch3d/kit, tools, site/watch3d.js, site/watch3d/flat.js | nothing |

Close-up cameras (name=azimuth,elevation,distance,x,y,z):

```
dial=0,0,50,0,0,5
tilt=33,24,70,0,0,4
hands=-20,-30,38,0,0,6
counter=0,-8,30,-6.5,3.5,5
date=0,0,30,8,-8,5
crown=75,20,46,20,0,2.8
pushers=40,10,60,19,0,2.8
crown-end=90,0,34,20.8,0,2.8
lug=33,24,60,13,-20,1
profile=90,4,90,0,0,1
links=0,-30,70,0,-32,-6
band=90,0,150,0,0,-26
cover=180,0,75,0,-3,-58
blades=55,10,60,0,0,-46
plate=152,-24,72,0,0,-2
plate-tilt=205,22,70,0,0,-2
```

## Not checked

- Firefox, Safari, a real phone or tablet. The software renderer, apart from the flat still's bake.
- The model against a real watch in the hand.
