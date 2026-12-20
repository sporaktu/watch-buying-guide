# Rolex Datejust 36, ref. 126233-0017: notes on the 3D model

Built solo (one agent, no subagents) on branch `sporaktu/datejust-musey`, 2026-12-19. Research:
`research/watch3d/datejust-126233.md`. The maker's page returned 403, so the dimensions are from search
results only and the model was built from the Explorer template (same 36 mm Oyster case family).

## Which watch
Rolex Datejust 36, ref. 126233-0017: Oystersteel and yellow gold, champagne dial with ten diamond hour
markers (coronet at 12, date at 3), fluted yellow-gold bezel, Jubilee bracelet, calibre 3235.

## What differs from the task
Nothing: the catalogue matches the task line (126233-0017, champagne diamond, Jubilee).

## How it was built
One agent wrote every file in order: dims/band/finish/index, then case, bezel, dial, hands, bracelet, clasp.
The Explorer's case and back were adapted; the rest was written fresh for the Jubilee and the diamond dial.

## What is modelled
- Case: rails and lugs adapted from the Explorer template (same 36 mm Oyster family), gold Twinlock crown with coronet.
- Bezel: fluted (60 flutes) yellow-gold face, flat crystal with a raised Cyclops dome over the date.
- Dial: champagne sunray canvas, ten diamond markers in gold settings, gold coronet at 12, printed wording,
  date card showing the current day, rehaut engraved ROLEX.
- Hands: gold dauphine hour and minute, slim seconds with counterweight.
- Bracelet: five-row Jubilee, outer rows steel, inner three gold, pins at every joint, end links.
- Clasp: folding clasp across the seam, steel cover with gold centre band, gold coronet on the catch, two blades.
- Back: plain fluted steel back, adapted from the Explorer template.

## Wording on the watch
ROLEX, DATEJUST, SUPERLATIVE CHRONOMETER, OFFICIALLY CERTIFIED, SWISS MADE on the dial; ROLEX on the rehaut;
coronet on the crown, dial and clasp. Nothing invented.

## Straps
One: the Jubilee bracelet it ships on.

## Behaviour
Hands from the clock; seconds steps 8 times a second; date disc shows the current date. Nothing pressable.

## Lume
None. The diamond dial's markers and gold hands do not glow, so no material is tagged and the night view is dark.

## Tricks, stated
- Crystal: two additive shells, no transmission (kit pattern).
- Diamonds are faceted bevelPlates with a clear stone material, not real gem geometry.
- The date window is a canvas card repainted by tick() when the day changes (a ring of 31 numbers cannot fit
  the 3.4 x 2.6 mm window legibly); the Cyclops dome is a superellipse crystal shell with a rim glint, not a
  magnifying lens.
- The rehaut engraving is a repeating canvas texture on a sloped ring.

## Light
Unchanged (no `about.light`).

## Estimates
See the research file's table. Height split, bezel flute count, marker radius, date window size, bracelet
pitch/segments/clasp length and gold colour are all estimates.

## Known faults
- The bracelet underside reads dark in the below-front bracelet view: the underside faces are in shadow and the
  dark backing plates show between the bars. The tops read two-tone steel and gold.
- The end link is a straight block across the lug's S-curve; it meets the lug without a gap but does not follow
  its curve.
- The crystal reads flush or slightly recessed in side views; the report's crystalProud is 0.9 mm (glassTop 9.4
  against bezelTop 8.5), but the additive crystal shell is pale against the gold bezel.
- The lug close-up shows dark shading under the lug that reads as a separate fin; the case geometry is one
  continuous rail, checked in code.
- Dimensions are from search results only (the maker's page returned 403); no reference photographs were
  downloaded, so proportions were not measured against the real watch.

## Not done
Reference photographs were not downloaded; proportions were not measured against the maker's front picture.

## Measures
1,542 lines across 12 files in site/watch3d/watches/datejust-126233/. Final hero report (close7, GPU renderer):
397,954 triangles, 139 draw calls, 73 geometries, 10 textures, 0 warnings. By part where reported: case
82,896 triangles, bezel 57,842, back 19,488; dial, hands, bracelet and clasp do not report their own counts.
Bracelet: 20 pins, 18 links, 165.2 mm, max joint turn 17.9 degrees, widths 20 mm at the lugs and 16 mm at the
clasp. Case: 36.0 mm across, 44.0 mm lug tip to lug tip, crown 24 flutes at r 3.0.

## Checks run on the finished watch
- node --check on all 12 part files: pass.
- dims checkDims(): empty (thickness 11.7, lug tip to tip 44.0, between lugs 20.0).
- node tools/watch3d-loopcheck.mjs . datejust-126233: pass (20 pins, 18 links, 165.2 mm, max turn 17.9 deg).
- node tools/data.mjs --check: pass.
- Strict six views (tools/watch3d-shots.sh --scale 2, GPU renderer, clock 10:08:30, date 2026-11-26): all 11
  shots (six views plus close-ups) report datejust-126233, 0 warnings, empty console; final set close7.
- Close-ups inspected one at a time with a one-off vision model: dial, crown (gold, fluted, coronet, attached),
  lug, side, front, bracelet, date (cam 0,0,30,11,0,9: raised Cyclops rim, legible "26").
- Flat still: TZ=Asia/Tokyo WATCH3D_RENDERER=software node tools/flat-stills.mjs — 4 hands, rates 43200 s,
  3600 s, 60 s, still; only this watch's .webp and data.js changed.
Close-up cameras: dial=0,0,45,0,0,8 crown=75,25,40,20,0,3 lug=40,35,50,14,-18,3 side=90,5,60,20,0,3 date=0,0,30,11,0,9.

## Not checked
Frame rate on a graphics card, Firefox, Safari, a phone.
