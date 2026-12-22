# anOrdain Model 1 Porcelain, 38 mm: notes on the 3D model

A Claude Opus 5.6 build on branch `sporaktu/anordain-model-1`, started 2026-12-21 20:47 EST. Research and every source:
`research/watch3d/anordain-model-1-porcelain.md`. The dial it belongs to is "White porcelain, cobalt calligraphy numerals"
(`?dial=anordain-model-1-porcelain&full=1`). This folder is also the Model 1's shared code: another Model 1 is its own `index.js`,
size table, hands and dial, and calls `assemble()` here.

## Which watch

- The **Model 1 Porcelain in the 38 mm case with the La Joux-Perret G101**, the version the maker's page opens on, on the black
  leather strap its pictures show (Giedra black).
- anordain.com answers plain requests with "too many requests", so its pages were read in Orca's built-in browser.

## What differs from the task

- The task asked for the movement if the real back is glass. It depends on the version: with the G101 the back is solid steel, with
  the A1 (anOrdain's decorated G101) it is glass. The watch opens on the G101, as the page does. Options has the A1, whose movement
  is built as parts.
- The task spoke of enamel for both dials. The maker calls this one glazed porcelain: a fired white body under a clear glaze. The
  model is built that way. The Plum Fumé is the one in vitreous enamel, on silver.
- "Slightly pooled edges": the maker's pictures show the face falling away outside the track to a rounded rim, and a raised lip of
  glaze round the centre hole. Both are modelled, and the glaze is deeper at the rim.

## Wording on the watch

- **Dial:** anOrdain; PORCELAIN; the numerals 12, 2, 4, 6, 8, 10 and the small minute figures. Nothing else is printed on it.
- **Crown:** the raised A standing in an O. **Buckle:** the same emblem.
- **Back, both versions:** anOrdain twice, OLD CRAFTS, NEW HANDS.
- **Left plain:** the stamp between the lugs, the small number in one key slot, and the words under the A1's balance. Pictures show
  them, but none lets them be read for certain.
- **The middle of the closed back is plain** by choice, not for want of a picture. The maker engraves a map or a text there free of charge,
  as the buyer asks. The two photographs found, a map of Skye and one of Scotland, show what those two owners chose.

## Lume

None. No picture or text of the maker's names any, so the watch goes dark at night.

## Tricks, stated

- **The dial's glass** is one drawn surface. Its shader bends the line of sight into the glaze, follows it to the body underneath and
  shades that, less what the glaze swallows on the way there and back. The print is a height map on top, not separate solids.
- **The glass over the dial** mirrors little on purpose: a dome gathers every lamp into it, and the real one has three anti-reflective
  layers. Two faint grey-blue shells give its edge a body, since the kit's glass only adds reflections.
- **No polished face goes black:** the darkest reflections of the polished parts are lifted to a grey (`lifted()` in `finish.js`). A real
  mirror-polished face can look black.
- **The glass of the back** mirrors as little as the front one, or a lamp in it would hide the movement.
- **The balance** beats at 4 Hz and swings 268 degrees each way. The rotor swings at most 9 degrees and settles where the maker's
  picture has it, so that the balance stays in sight.
- **A darker floor** lies behind the closed back's face so that no light shows through a slot's seams.
- **The strap** starts out flatter from the case than it might hang by itself, which keeps it from bending back in the wrist view.
- **The seconds hand** moves in eight steps a second, the movement's 4 Hz [M].

## How it was built

- A lead (Claude Opus 5.6) read the sources, wrote the sizes, the dial, the hands, the finishes and the assembly, and judged the
  pictures. Three builders (Claude Opus 5.6) wrote the case, crown and bezel; the back, strap and buckle; and the movement. Two
  runners (Claude Haiku) fetched pages and pictures.
- The maker's own line drawing (front and side at one scale) gave the case. The dial's print was drawn as outlines of its own over a
  straightened press picture, then laid over the maker's front picture to check it.

## What is modelled

- **Case:** satin flank with the grain along it, four lugs with a polished top, bevel and the small facet at each inner corner, the two
  pointed shoulders the crown sits between, spring bars, a crown with 40 teeth and the raised emblem, a domed polished bezel with the
  dark seam and the thin bright line that runs in it, the pale ring round the dial, the seal, a domed sapphire.
- **Dial:** a white body under a layer of clear glaze, the raised cobalt print, the lip round the centre hole, the rounded rim.
- **Hands:** three, blued, with rolled edges and stacked hubs, and the pinion's end with its small hole.
- **Backs:** the closed steel back (G101) and the glass one (A1). Each has six real key slots with sloping blasted floors, the
  engraving, a polished edge and a dark seam at the case. They are two parts, not one with another middle: slots and lettering sit at
  other places on them in the pictures.
- **The A1 movement**, behind the glass, as solid parts at their own heights: dark galvanised bridges with fine curved stripes over a
  pebbled ground, the open rotor with 14 curved fins (13 openings, 12 degrees apart, in both photographs), its ball race and three
  blued screws, the bright reversing wheel, the gilt balance with its hairspring and regulator, jewels, wheels showing through the
  openings.
- **Strap:** both leathers with their lining, painted edges, waxed stitches, holes and two keepers, quick-release pins with their levers,
  anOrdain stamped in the lining, the pin buckle with its emblem.

## Straps

One: black calf, 18 mm at the lugs and 16 at the buckle [E], black stitches, tan lining. The stamped name is on the 12 o'clock piece and
reads towards the watch [R]. The maker sells many more leathers; none of them is under Options.

## Behaviour

- The hands follow the reader's clock; there is no date. Options swaps the closed back for the A1 and its glass one, and `?ref=A1`
  opens on it. Behind the glass the balance beats and the rotor swings as the watch is turned. The wrist view uses the strap's own
  loop. Nothing on the watch is pressed.

## Light

`about.light` is left alone. The enamel's shader takes the page's room, its lamps and its shadows from three.js as any other surface
does, so the ordinary light, the display case and night need nothing special.

## Estimates

- Depth of the glaze (0.24 mm, and 0.2 more at the rim), the height of the print, the emblem's relief (0.12), the low corner of the facet at
  each lug's root, the ends of the spring bars, how strongly each layer of glass mirrors. None is published.
- Where the drawing and a photograph disagreed by more than 0.1 mm the part says which it follows (`NOT IN DIMS` in the code).

- The heights of the movement's levels (photographs show their order, not their amounts), the parts the rotor hides, and tooth counts,
  which could be off by one.
- The strap's length, thickness and taper, and the depth of the engraving.

## Known faults

- Reflections break up at the outer corner of each lug's tip.
- The thin bright line along the lower edge of the facet at the lugs' roots is missing.
- The jewels show small speckled highlights in the display-case light. The gilt and the rotor's steel hub look dull seen straight on and
  brighten at an angle.
- Behind the glass back, from a low angle, a dark crescent shows between the movement's edge and the window: the case's inside.
- **Once in all the pictures taken, a frame of the Plum Fumé came out without its dial and back**, though a hand was drawn (display-case
  light, `cam=0,-25,34,0,13,4.6`, 1100 by 1100 at scale 1.5, on a page that had just shown other pictures, the graphics card busy). Both
  watches are put together by this folder's `assemble.js`, so it could happen here too. The same camera 30 times over five fresh loads
  at 600 by 600 was always right, and so was it twice more at the same size on a page used before. The cause was not found.

## Not done

- The maker's other leathers, custom engraving, the A1 stamped words that no picture shows whole.

## Measures

| | Closed back (G101) | Glass back (A1) |
| --- | --- | --- |
| Triangles | 521,662 | 641,446 |
| Draw calls | 81 | 134 |
| Geometries | 44 | 83 |

One dial canvas of 4096. The page shows the watch 2.3 s after loading (2.8 s with the A1) on an RTX 5090. Of the triangles, the strap has
107,548, the A1 99,125, the bezel with its glass 54,800.

## Checks run

On 2026-12-22, on the graphics card, window 1440 by 900, clock 10:08:30.

- The six views by day and at night, strict: no messages or warnings. The day run with the hour hand set 0.45 mm too high failed, as it should.
- The page's console, for both versions: no messages.
- Versions switched back and forth three times: what is on the graphics card goes back to the same numbers. An unknown version is refused.
- The wrist view on and off, at 175 and 193 mm. Close-ups in the display-case light and the original one.
- The GMT-Master II is unchanged: 736,705 triangles and 253 draw calls before and after.
- `checkDims()`, `tools/data.mjs --check`, `tools/embeds.mjs --check`; the flat dial with and without WebGL.

## Not checked

- Frame rate, a phone, Firefox and Safari.
- Colours against a real watch: all of them come from pictures.
