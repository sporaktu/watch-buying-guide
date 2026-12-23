# Rolex Yacht-Master 37, all versions: notes on the 3D model

A tribute model for a site that makes no money. Every shape is drawn in code; no picture, font file or outline of the maker's is in it. Measures:
`dims.js`. Sources: `research/watch3d/yacht-master-family.md`.

## Which watch

The four versions Rolex sells (`models.js`): 268622-0002 in steel with a platinum bezel and the slate dial, which it opens on; 268621-0003 and -0004 in
steel and Everose gold with the chocolate and the black dial; 268655-0017 in Everose gold on the Oysterflex, with the black Cerachrom bezel. The case back
is solid, so there is no movement to show.

## Shared with the 40, and its own

The part files are in `site/watch3d/families/yacht-master/`; the 40's NOTES.md describes them. `index.js` here only names the watch.

- **Shared as it is:** how every part is made, the metals, the dials' colours, the Oysterflex, 60 scallops and 120 clicks.
- **The 37's own measures:** everything in `dims.js`. They were read off Rolex's front and a dealer's side view of the 37, each beside the same view of the
  40, so a figure is as good as the 40's it was compared with. It is not the 40 made smaller: the bezel is as tall, the date is larger beside the dial, and
  the lugs end in a sharper corner that slants more.
- **Its own way with the date:** the window reaches into the minute track, so the mark at 3 is left out (`DATE.onTrack` in `dims.js`), as on Rolex's dial.

## Where it falls short

- 10.5 mm thick as built. The one published figure that says how thick is 10.8 (The 1916 Company), others say 11.5 and 12; the side view was followed.
- The first links stand about 0.3 mm higher beside the lugs than in the dealer's side view.
- The clasp's width is worked out from the bracelet's; no source gives it. The clasp is the 40's, narrower.
- No open clasp of the 268622 or 268621 was found, so the inside follows the 40's.
- The bezel's scallops are the 40's: from the side they read as flutes more than as scallops, and its raised figures go dark where the light has nothing for
  them to mirror.
