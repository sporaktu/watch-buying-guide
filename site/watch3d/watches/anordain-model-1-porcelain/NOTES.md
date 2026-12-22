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
  them, but none lets them be read for certain. The middle of the solid back is plain too: buyers have their own engraving put there.

## Lume

None. No picture or text of the maker's names any, so the watch goes dark at night.

## Tricks, stated

- **The dial's glass** is one drawn surface. Its shader bends the line of sight into the glaze, follows it to the body underneath and
  shades that, less what the glaze swallows on the way there and back. The print is a height map on top, not separate solids.
