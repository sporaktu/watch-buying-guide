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
- Case: Explorer's rails and lugs, gold Twinlock crown with coronet.
- Bezel: fluted (60 flutes) yellow-gold face, flat crystal with a cyclops dome over the date.
- Dial: champagne sunray canvas, ten diamond markers in gold settings, gold coronet at 12, printed wording,
  rotating date disc, rehaut engraved ROLEX.
- Hands: gold dauphine hour and minute, slim seconds with counterweight.
- Bracelet: five-row Jubilee, outer rows steel, inner three gold, pins at every joint, end links.
- Clasp: folding clasp across the seam, steel cover with gold centre band, gold coronet on the catch, two blades.
- Back: plain fluted steel back (Explorer's).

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
- The date disc is a canvas texture on a disc, rotated by tick().
- The rehaut engraving is a repeating canvas texture on a sloped ring.

## Light
Unchanged (no `about.light`).

## Estimates
See the research file's table. Height split, bezel flute count, marker radius, date window size, bracelet
pitch/segments/clasp length and gold colour are all estimates.

## Known faults
To be filled after the look-at-it rounds.

## Not done
Reference photographs were not downloaded; proportions were not measured against the maker's front picture.

## Measures
To be filled on the final commit.

## Checks run on the finished watch
To be filled. Close-up cameras: dial=0,0,45,0,0,8 crown=75,25,40,20,0,3 lug=40,35,50,14,-18,3 side=90,5,60,20,0,3.

## Not checked
Frame rate on a graphics card, Firefox, Safari, a phone.
