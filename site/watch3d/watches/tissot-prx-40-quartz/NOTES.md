# Tissot PRX 40 mm quartz

Research with every source: `research/watch3d/tissot-prx-40-quartz.md`. Figures: `dims.js` and `band.js`, each marked
[M] the maker, [P] press, [R] read off the maker's pictures, [E] estimated.

## Which watch

Ref. T137.410.11.041.00: PRX 40 mm, quartz, blue dial, steel bracelet T605.046.447. US list $450 on
https://www.tissotwatches.com/en-us/T1374101104100.html , read 2026-12-22. The same case, movement and bracelet is sold with
four more dials at the same price, all behind Configure: black T137.410.11.051.00, light green T137.410.11.091.01,
purple T137.410.11.401.00, red T137.410.11.421.00. Ruled out as other watches: the Powermatic 80 (T137.407, glass back), the
35 mm (T137.2xx), the chronographs (T137.417, T137.427).

## What differs from the task

The task believed about $395; the maker asks $450. The reference, the size, the closed back and the integrated bracelet were
right. The maker's page does not name the calibre; three reviews name the ETA F06.115.

## How it was built

One lead (Claude Opus 5.6) wrote the research, dimensions, bracelet loop, finishes, lettering and version table; three builders
(Claude Opus 5.6) wrote case and back, dial with hands and bezel, bracelet with clasp; two Claude Haiku 5.5 runners searched.
2026-12-22, started 15:43.

## What is modelled

Mid-case with sloping lug tops, polished chamfer, brushed flanks and a 12 mm slot; toothed crown with a raised T; the gap and
the round polished bezel; sapphire with a bevelled edge; steel rehaut that mirrors the ring of the dial; sunray or upright
brushed plate, outer minute ring, twelve applied markers with sunk lume, bevelled date window and a date disc that follows
the date; hour, minute and seconds hands; closed back with its ring of engraving; both end links with their release pins,
twenty links, two half links, the two clasp links, push buttons and folding blades.

## Wording on the watch

Dial: TISSOT, 1853, PRX, SWISS MADE. Crown: T. Clasp: TISSOT on one side of the seam, 1853 on the other. Back, read off the
maker's own picture: TISSOT, 1853, then round the edge STAINLESS STEEL, 987 BLV 123 (the serial number of the maker's sample),
the Swiss Made mark, WATER-RESISTANT 10bar (100m /330ft), T137410 A, SAPPHIRE CRYSTAL. TISSOT, 1853, PRX, the crown's T and the
Swiss Made mark are drawn from the maker's photographs, not from a font.

## Straps

None: the steel bracelet is what these references ship on. The five dials are options (`models.js`).

## Behaviour

The seconds hand steps once a second, as a quartz hand does; the minute hand creeps with it; the date follows the clock's date.
The end-of-life signal (a jump every four seconds) is not shown. Nothing can be pressed: the crown only sets.

## Lume

| Part | Material | Colour | Strength | Source |
| --- | --- | --- | --- | --- |
| twelve marker strips, hour and minute hand slots | `F.lume` | #74e6cf | 0.75 | [M] Super-LumiNova on the hands; [P] all twelve markers; colour inferred from a press night photo of a dark-dial sibling |

The seconds hand, the date and the print do not glow ([P] "The central seconds hand is not lumed.").

## Tricks, stated

- The plate, the print and the rehaut are given the colour the screen has to show; the scene's light only scales it. The lit
  wedges are worked out from where the light and the eye stand, not from real grooves.
- The rehaut's reflection of ring, ticks and SWISS MADE is painted by its shader; it is not a real mirror.
- The polished steel mirrors a small painted room of its own, and keeps a least light in the display case so that no
  polished face goes black.
- The crystal is two thin shells, not a solid slab.

## Light

Unchanged. `about.views` moves the hero and back cameras back so the long bracelet stays in the frame.

## Estimates

- The clasp's blades, hinges and catches [E]: no picture of an open clasp could be found. They carry no text, because none could
  be read.
- Which half of the clasp carries TISSOT [R]: the 6 o'clock half. Two readings agree: the thumb's side in a press wrist picture,
  and the pin holes, which the maker's angled picture shows on the flank left of TISSOT and the underside picture does not show
  on the crown's flank. Both words so stand upside down in the clasp view, which has 12 at the top.
- The pin holes in the clasp links' crown flank, and those of the end links on the 9 o'clock side [E]: no picture shows them.
- Ten full links and one half link on each half [R], counted from the maker's flat, angled and underside pictures laid
  together, since no single picture shows a whole half end to end.
- The date numerals other than the 8 [E], drawn to match the 8 in the maker's picture; two-figure dates set narrower.
- The slope of the minute ring, the depth of the markers, the hands' sections [E].
- Thickness of the glass over the bezel, depth of the date window, heights of hands and markers [E], within about 0.2 mm.
- Lume colour [E]: no night photo of the blue dial was found.

## Known faults

- The clasp's inside is plain: see Estimates.
- The end link's flank is one flat face; the maker's underside picture shows a slight fold near each end of it.
- The bezel's bevel is more even than on the maker's front, where its inner edge goes white at 2 and 10 o'clock (about 166 here).
- The blue wedge at 3 and 9 fades a little faster than the maker's towards 4 and 8 o'clock.
- The light green dial's straight brushing is a little weaker than the maker's (contrast 5.8 against 6.9).
- The case's brushing is fainter than on the maker's front from 150 mm: any stronger, and the steel read as wood grain.
- The brushed flank is a little darker towards 6 o'clock in the original light (about 140 of 255 where the maker's profile has 160).

- The T on the crown mirrors a dark card with half its stem from some angles; the maker's is even steel there.
- The round pocket behind the crown is grey steel; on the maker's front it is black.
- The bracelet's cream and blue-grey links are the site's studio light on brushed steel (the GMT-Master II shows the same range);
  the maker's three-quarter picture is a neutral mid-grey, and our case top is paler than that one, though right against the front.
- The bracelet's pieces overlap instead of meeting edge to edge, and about 1,000 small triangles on hidden side walls have
  normals that disagree with their face. Nothing of it was seen in any picture.

## Not checked

- The links' side profile against an edge-on photograph: none was found. It was read off the maker's underside picture.
- The back's lettering was laid out from angles measured on the maker's picture and compared by eye, not by overlay.
- Firefox, Safari, a real phone, the frame rate.

## Not done

The clasp does not open, the crown does not pull out, the bracelet's quick releases do not move. Nothing of the movement is built:
the back is closed.

## Measures

The model's front from 250 mm laid over the maker's front (38.2 px a mm): the case's half-width at 19 heights from the lug tips
to 3 o'clock agrees within 0.19 mm, 1% (13.77 for 13.94 at y 21, 18.33 for 18.34 at y 8, 20.00 for 20.01 at y 0). Read off the
same picture and built to it: dial opening 15.6, minute ring from 14.25, ticks 14.3 to 14.95, markers 11.03 to 15.09 long and
0.65 wide (1.31 at 12), hour hand 9.55 and minute hand 14.03 long, seconds hand 15.09, bezel 18.5, lug slot 12.0 wide, TISSOT
1.23 high on y 7.03, PRX 0.96 high on y -6.61. The stack adds up to the maker's 10.40 (`checkDims()`). Lug to lug is 43.7 here
against 43.4 to 44.0 on the maker's pictures and 44 to 44.6 in the press; the table of sizes gives the press's 44.6.
