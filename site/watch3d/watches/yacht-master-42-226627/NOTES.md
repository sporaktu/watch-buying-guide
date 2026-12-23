# Rolex Yacht-Master 42, all versions: notes on the 3D model

A tribute model for a site that makes no money. Every shape is drawn in code; no picture, font file or outline of the maker's is in it. Measures:
`dims.js`. Sources: `research/watch3d/yacht-master-family.md`.

## Which watch

The three versions Rolex sells (`models.js`): 226627-0001 in RLX titanium on a titanium Oyster bracelet, which it opens on; 226658-0001 in yellow gold and
226659-0002 in white gold, both on the Oysterflex. All have the black Cerachrom bezel and the black dial, with YACHT-MASTER in white where the smaller sizes
print it in red or blue. The case back is solid, so there is no movement to show.

## Shared with the 40, and its own

The part files are in `site/watch3d/families/yacht-master/`; the 40's NOTES.md describes them. `index.js` here only names the watch.

- **Shared as it is:** how every part is made, the Oysterflex, the black bezel, 60 scallops and 120 clicks.
- **The 42's own measures:** everything in `dims.js`, read off Rolex's front and a dealer's side view beside the 40's.
- **Titanium** (`finish.js`): the kit's titanium, a little less brown. Brushed: case, lug tops, all three rows of links and their sides, the clasp with its
  middle strip, the back. Polished: the crown, the clasp's coronet, the bezel's grip, small edges. The wide chamfer along the lugs is in a fine satin, brighter than the
  flank. Sources disagree on it (Monochrome: satin; Time+Tide and Everest: polished); the close-ups by Fratello show a fine grain.
- **The titanium links' sides** are brushed straight along the link (`straightGrain` in `bracelet.js`), as in Fratello's close-ups. The kit's own grain runs
  round a link's outline, which shows as a ring on satin.
- **The black bezel's polished figures** mirror a room painted for them (`scaleroom.js`), light and dark round the ring as on Rolex's fronts: a stated trick,
  because in the site's own light they went as dark as the ceramic beside them.
- **Only on the titanium case:** a flat chamfer (`CHAMFER` in `case.js`) where the polished cases have a soft edge.

## Where it falls short

- 11.8 mm thick as built; published figures run from 11.5 to 12, most say 11.6. Lug to lug 49.7 as built; published 49.6 to 50.3.
- The clasp's width is worked out from the bracelet's; no source gives it. The titanium clasp's inside follows the steel one's and lacks the words RLX TITANIUM.
- On the real watch only the hollows of the grip are polished and the band between them is brushed; here the whole grip is polished.
- The bezel's scallops are the 40's: from the side they read as flutes more than as scallops.
