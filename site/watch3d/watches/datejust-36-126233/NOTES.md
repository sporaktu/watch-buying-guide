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

## The smooth bezel

It is a dome, where the 41's is a cone: on the side view its slope falls from 58 to 25 degrees between rim and crest. So its black fields
sweep across the ring in curves. What it mirrors was read off Rolex's front picture of 126200-0002, each pixel put back to the direction it
shows, and is painted by direction. Inside the black groove a narrow lip of the bezel's own metal runs in to the crystal.

## The bezel set with diamonds

52 brilliants, counted by unrolling Rolex's front pictures of all three metals and fitting an even spacing: 52 fits three times better
than any other number, with a stone at 12. They sit in a channel between two polished rims, on a slope of 28 degrees, held by four beads
in each gap. In the studio light most of a stone's tone is painted, by the direction of each facet; in the display case the kit adds
glints and fire. No two stones are turned the same way, so no lamp fills a whole row.

## Behaviour and lume

As on the 41: eight beats a second, the date at midnight. The bars and the hands of those dials glow, and so does the bar at 9 of the
slate dial with green numerals. The Roman and the diamond dials do not, hands included; Rolex shows no night picture of them.

## Prices

`site/data/watch-prices.json` has an entry for each reference, all US list prices. rolex.com refuses plain programs, so they come from
saved copies of Rolex's own pages and from two authorized dealers' pages read on 22 December 2026. 166 were read for the version itself.
48 take the figure of a version that costs the same (same metal, bezel, bracelet and kind of dial), and their note says so.

## Taken apart

By the 41's own file (`../../families/datejust/apart.js`): the same calibre, with this case, dial and bracelet. What the notes of the 41 say of its parts holds here. The place of the spring bars and the
length of the crown tube follow the size of the case. All 214 versions come apart.

## Known faults

- The Oyster's first link leaves the lugs about 7 degrees steeper than on Rolex's side view: laid flatter, the end link's top steps.
- The Oyster's end-link seam sits about 0.6 mm further out than Rolex's. The Jubilee's first large beads sit about 1.5 mm further in.
- The clasps' width (17 mm) and the coronet's size are estimates: the only pictures found, Hausmann's of the Oyster clasp on
  126200-0002 and 126203-0058, are taken at an angle. The design agrees with them; the real coronet stands out more. No picture
  of the 36's Jubilee clasp was found.
- The dark band along the case's flank is thinner than on the maker's side view, on both sizes.
- The settings' four beads on the bezel are round; Rolex's are cut to small claws, seen from closer than about 40 mm.
- On the diamond dials the claws of each setting are flat tabs, where Rolex's are bright rounded beads, and the bevels shine less.
- The mother-of-pearl is quieter than Rolex's: fewer and softer clouds. How the real one changes as it turns was not studied.
- Of the 214, 17 are known only from their picture in the 2026 catalogue, which does not prove they are sold. The research file names them.
- The faults the 41's notes list for the shared parts hold here too.

## Checks run on the finished watch

- Every one of the 214 shot from the front and looked at beside Rolex's picture of the same reference: metal, bezel, bracelet and dial are
  right on each. No version failed, none gave a warning, and the console stayed clean.
- 643,191 to 812,597 triangles, 95 to 126 draw calls, about 0.55 s to change a version, never more than 63 geometries and 25 textures at once.
- `tools/watch3d-loopcheck.mjs` passes for the Oyster and the Jubilee.
- Back, side, clasp and display case looked at on three versions, night on four, not on all.
- The 41 shot from six sides in four versions before and after its parts were shared: 23 of 24 pictures are the same to 1 in 255. The other
  differs in 0.1% of its pixels, where the older picture caught a part mid-change.

Not checked: a real phone (only the phone layout in a desktop browser), and the watch in hand.
