# Rolex Datejust 36, all versions: notes on the 3D model

A tribute model for a site that makes no money. Every shape is drawn in code; no picture, font file or outline of the maker's is in
it. Measures: `dims.js`, `dial-size.js`, `oyster-size.js`, `jubilee-size.js`. Sources: `research/watch3d/datejust-36-126233.md`.

## Which watch

The 214 references of the Datejust 36 in Rolex's 2026 catalogue, listed in `models.js`:

| Family | Metal and bezel | Versions |
|---|---|---|
| 126200 | Oystersteel, smooth | 16 |
| 126234 | white Rolesor, fluted | 30 |
| 126284RBR | white Rolesor, diamonds | 30 |
| 126203 | yellow Rolesor, smooth | 24 |
| 126233 | yellow Rolesor, fluted | 24 |
| 126283RBR | yellow Rolesor, diamonds | 24 |
| 126201 | Everose Rolesor, smooth | 22 |
| 126231 | Everose Rolesor, fluted | 22 |
| 126281RBR | Everose Rolesor, diamonds | 22 |

Every dial is sold on the Oyster and on the Jubilee. It opens as 126233-0017: yellow Rolesor, fluted bezel, Jubilee, champagne dial
with diamonds. The case back is solid, so there is no movement to show.

This folder first held a build of 126233-0017 alone, made for the comparison of AI models. That version is now one of the 214 and is
built from the shared parts; the old files are in the history up to pull request 147.

## Shared with the 41, and its own

The part files are in `site/watch3d/families/datejust/`; the 41's NOTES.md describes them. `index.js` here only names the watch.

- **Shared as it is:** the crown, the screw-down back's teeth, the total height from back to crystal, the coronet, the finishes and
  what they mirror, the gold, 19 of the 28 dials' grounds and print colours, how links, clasps, markers and hands are made.
- **The 36's own measures:** case 35.8 mm across (41: 39.8), lug gap 20 mm (21), lug to lug 43.5 mm (47.4), bezel, crystal, dial and
  rehaut radii, 76 flutes (74), every line of print, the bars, numerals, settings and tracks, the hands' lengths, the Cyclops's place,
  both bracelets' widths and tapers. The dial is not the 41's made smaller: the print and the date are the same size, the bars narrower.
- **Only on the 36:** the bezel set with diamonds (`gem-bezel.js`), mother-of-pearl, the Roman dials whose VI and IX are set with
  stones, and nine dials the 41 is not sold with.

## The bezel set with diamonds

52 brilliants, counted by unrolling Rolex's front pictures of all three metals and fitting an even spacing: 52 fits three times better
than any other number, with a stone at 12. They sit in a channel between two polished rims, on a slope of 28 degrees, held by four beads
in each gap. In the studio light most of a stone's tone is painted, by the direction of each facet; in the display case the kit adds
glints and fire. No two stones are turned the same way, so no lamp fills a whole row.

## Behaviour and lume

As on the 41: eight beats a second, the date at midnight. The bars and the hands of those dials glow, and so does the bar at 9 of the
slate dial with green numerals. The Roman and the diamond dials do not, hands included; Rolex shows no night picture of them.

## Prices

`site/data/watch-prices.json` has an entry for each reference, taken from saved copies of Rolex's own pages because rolex.com refuses
plain programs. 155 come from the version's own page. 57 take the figure of a version that costs the same (same metal, bezel, bracelet and
kind of dial), and say so. Two are unknown: 126281RBR-0035 and 126281RBR-0037.

## Known faults

- The Oyster's first link leaves the lugs about 7 degrees steeper than on Rolex's side view: laid flatter, the end link's top steps.
- The Oyster's end-link seam sits about 0.6 mm further out than Rolex's. The Jubilee's first large beads sit about 1.5 mm further in.
- The clasps' width (17 mm) and coronet are estimates. No picture of a 36's clasp from above was found.
- The dark band along the case's flank is thinner than on the maker's side view, on both sizes.
- The settings' four beads on the bezel are round; Rolex's are cut to small claws, seen from closer than about 40 mm.
- The faults the 41's notes list for the shared parts hold here too.

@CHECKS@
