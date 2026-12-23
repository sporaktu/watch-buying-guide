# Rolex Oyster Perpetual 36, all versions: notes on the 3D model

A tribute model for a site that makes no money. Every shape is drawn in code; no picture, font file or outline of the maker's is in
it. Measures: `dims.js` and `dial-size.js`. Sources: `research/watch3d/oyster-perpetual-family.md`.

## Which watch

The 11 references of the Oyster Perpetual 36 in Rolex's 2026 catalogue, listed in `models.js`: ten in Oystersteel (126000) and one in
steel with a yellow gold bezel and crown (126003). All have the smooth bezel and the Oyster bracelet. It opens as 126000-0014, the
black dial. The case back is solid, so there is no movement to show.

## Shared with the 41, and its own

The part files are in `site/watch3d/families/oyster-perpetual/`; the 41's NOTES.md describes them. `index.js` here only names the watch.

- **Shared as it is:** how each part is made, the finishes and the light rooms they mirror, the gold, the coronets, the engraving, the
  lume, the dials' colours, the letter mosaic, the clasp and the back's make.
- **The 36's own measures:** case 35.8 mm across at 9 to 3, 11.7 thick, 43.1 from lug tip to lug tip, 20 mm between the lugs; the lugs'
  fall and lean; bezel, crystal, dial and rehaut radii; every line of print, the markers, squares and minute marks, the hands'
  lengths; the bracelet's widths and the way its first link leaves the case.
- The dial is not the 41's made smaller: the print is nearly the same size, so it fills more of the dial, and the markers' frames have
  mitred ends where the 41's end square.
- **Only on the 36:** the turquoise blue dial.

## The bezel

A slope, not a dome, with a white seat round a narrower crystal, as on the current 41: see that watch's notes.

## The bracelet's first link

On Rolex's side view the first link leaves the lugs about 11 degrees flatter than the lug's top runs at its tip, so its rounded end
stands a little proud of the lug. The family's usual limits for a smooth run from lug to link would refuse that, so this size has its
own (`LIMITS` and `leave` in `dims.js`). Seven links above the clasp and five below, as on the 41.

## Estimates

- The 100 under the coronet on the gold crown (126003): seen on the 41's (134303), no picture of the 36's crown was found.
- Heights inside the case (dial, hands, rehaut) and the whole wrist side of the clasp: no picture shows them.
- The bracelet's width at the clasp and the clasp cover's width.
- The case's heights are read off a retailer's side view 1,080 pixels wide, good to about 0.1 mm.
