# Glashütte Original SeaQ, 39.5 mm, blue dial, on the steel bracelet: notes

What is modelled, what is a trick and what is a guess. Marks as in `research/watch3d/glashutte-original-seaq.md`:
[M] the maker, [P] press, [R] read or measured on a picture, [E] my estimate.

## Which watch

Ref. 1-39-11-09-81-70: 39.5 mm steel case, blue sunray dial with the date at 3, blue ceramic bezel, closed engraved
case back, three-row steel bracelet, calibre 39-11. Sources and the list of the other blue references are in the
research file. The maker's site could only be read through a page fetcher, and its page for 81-70 now answers with the
page of 61-70, the version with a sapphire case back.

## What differs from the task

- The maker's current page is headed 61-70 and shows a display back. The task asks for the engraved back, so the model
  is 81-70. That 81 means the closed back and 61 the display back is my reading; no source says so in words.
- The steel bracelet is offered with the blue dial, as the task hoped. Fabric and rubber versions exist; they are not
  built.

## How it was built

By Claude Opus 5.6 as lead (which watch, measuring, bracelet solver, dimensions, case back, assembly, flat dial, all
looking) with three Opus 5.6 builders (case and bezel; dial and hands; bracelet and clasp) and Haiku runners for the
searches and pictures. A restart of the workspace stopped the builders once; they went on from their files.

## What is modelled

- **Head** (`case.js`, `bezel.js`): flank brushed upright, lug tops turned, polished bevel, polished band underneath,
  case number between the lugs, crown with 15 flutes and the raised double-G on a grained face; bezel of 120 grained
  hollows with polished ridges; ceramic insert with its scale as thin geometry; box crystal with a round shoulder.
- **Dial and hands** (`dial.js`, `dial-shapes.js`, `hands.js`): sunray whose light and dark wedges travel as the watch
  turns; the script wordmark and every line of print traced from pictures; applied numerals and bars, polished rims
  round a white filling; date window with bevelled sides over a turning disc; the grey ring round the dial with the
  dial's blue and the five-minute marks mirrored at its foot; three hands.
- **Case back** (`back.js`, `back-glyphs.js`): brushed ring with six key notches, sunk medallion with the trident, whose
  foot is the double-G, over waves, and the lettering round it, all raised geometry.
- **Bracelet and clasp** (`band.js`, `bracelet.js`, `clasp.js`): end links, seven outer links a half with two slotted
  screws each underneath (the first has one), polished centre links that are satin on the wrist side; folding clasp with
  the double-G plaque, a pusher on each side, and inside it blade, latch, eight-step rack and screwed corner plates.

## Wording on the watch

- Dial: "Glashütte" (script), "ORIGINAL", "GLASHÜTTE I/SA" with a small raised I, "MADE IN", "GERMANY".
- Bezel: 10, 20, 30, 40, 50.
- Back: "GLASHÜTTE ORIGINAL", "20 bar", "MADE IN GERMANY", "DIN 8306", "Nr. M2020"; under a lug 132897. Both numbers are
  those of the watch in the maker's picture.
- Crown and clasp: the double-G.
- Left plain, because no picture is sharp enough to read: the small text under the end links ("W00505..." and more) and
  on the clasp's blade.

## Straps

One: the steel bracelet. No strap menu.

## Behaviour

- Hands and date from the visitor's clock; the seconds hand makes 8 steps a second (28,800 A/h).
- A press on the bezel's toothed edge turns it one minute (two clicks) anticlockwise; a drag on the edge takes it along
  click by click, anticlockwise only. A drag that starts anywhere else turns the watch.

## Lume

| Part | Material | Colour by night | Strength | Source |
|---|---|---|---|---|
| Numerals, bars, five-minute rectangles, hands' fillings, seconds disc, bezel triangle | `F.lume` | `#3b77d8`; with the kit's halo it reads (85, 188, 255) | 0.8 | a press picture in the dark, median (79, 190, 253) |

The insert's numerals, bars and dots, the minute marks, the date and all print stay dark, as in the same picture. White
by day; the maker does not name the lume.

## Tricks, stated

- The kit's bracelet solver takes links of one length with a seam at y = 0. This bracelet has two pins to a link, 3.5 and
  6.5 apart in turn, and its clasp sits 3.5 toward 12, so `band.js` has its own solver and its own checks of length,
  joint angles and the seam. The page's `BRACELET` is that chain.
- The dial has almost no clear lacquer, and the ceramic insert mirrors the lamps at well under a real ceramic's
  strength. At full strength the dial went grey and part of the insert white where they faced the main lamp.
- The plaque on the clasp is a soft polish, not a mirror: a mirror there shows the page's dark side and hides the letters.
- The crystal is drawn as thin layers added over the picture. It does not bend what lies behind it; the real box crystal
  distorts the edge of the dial strongly.
- The grey ring's normals lean toward the viewer, or it would mirror the empty foreground and go black from the front.
- The marks mirrored in the grey ring are painted.

## Light

`about.light` is unchanged.

## Estimates

- Seven outer links on the 12 o'clock half (at least six can be counted; with seven the clasp hangs level).
- The dial's height (4.6), the hands' heights, and a flat dial: the bent bright edge in pictures is taken to be the
  crystal's.
- 120 clicks for the bezel's 120 hollows.
- How the clasp's leaves lie when it is shut; the first link's 0.46 rise to the end link.
- Depth of the crown's flutes, width of the polished bevel, size and exact place of the case number.

## Known faults

- The crystal is clear and thin where the real one is a thick lens; from the side it looks lighter than in the photograph.
  Its radius (16.1) may be about 0.3 too large.
- A picture of the clasp shows a full-width brushed piece at the cover's 12 o'clock edge; the model has ordinary links.
- The centre links are polished on top, as in the maker's picture; one press picture of a blue one shows them satin.
- The inside of the clasp goes near white from some angles.
- Some measured figures differ a little from `dims.js`; they are in the parts, marked NOT IN DIMS, with their picture.

