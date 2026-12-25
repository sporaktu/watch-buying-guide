# Rolex Lady-Datejust 28, every version without set stones: notes on the 3D model

A tribute model for a site that makes no money. Every shape is drawn in code; no picture, font file or outline of the maker's is in
it. Measures: `dims.js`, `dial-size.js`, `oyster-size.js`, `jubilee-size.js`, `president-size.js`. Sources:
`research/watch3d/lady-datejust-28-279174.md`.

## Which watch

The 88 references of the Lady-Datejust 28 in Rolex's 2026 catalogue that carry no stones, listed in `models.js`:

| Family | Metal and bezel | Bracelets | Versions |
|---|---|---|---|
| 279160 | Oystersteel, smooth | Oyster, Jubilee | 14 |
| 279161 | Everose Rolesor, smooth | Oyster, Jubilee | 10 |
| 279163 | yellow Rolesor, smooth | Oyster, Jubilee | 10 |
| 279171 | Everose Rolesor, fluted | Oyster, Jubilee | 10 |
| 279173 | yellow Rolesor, fluted | Oyster, Jubilee | 10 |
| 279174 | white Rolesor, fluted | Oyster, Jubilee | 14 |
| 279175 | Everose gold, fluted | President, Jubilee | 10 |
| 279178 | yellow gold, fluted | President, Jubilee | 10 |

Left out on purpose: every version with diamonds on the dial, the bezel or the case. The catalogue has 291 pictures of the 28; 203 of
them show set stones. It opens as 279174-0001: white Rolesor, fluted bezel, Jubilee, pink dial. The case back is solid, so the calibre
2236 is not to be seen.

## Shared with the 41 and the 36, and its own

The part files are in `site/watch3d/families/datejust/`; the 41's NOTES.md describes them. `index.js` here only names the watch.

- **Shared as it is:** how the case, the crown's teeth, the back's tool flutes, the coronet, the markers, the hands and the date lens
  are made, the finishes, and the gold of the two-metal versions.
- **The 28's own measures:** all of them. It is not a smaller 36. Beside the 36 the case is 28.1 mm across (35.8), 14 mm between the lugs
  (20) and 33.6 mm from tip to tip (43.5), but only 0.95 mm thinner. The crown is slimmer and no shorter. The smooth bezel's dome is
  flatter, the fluted one has 62 flutes (76). The print and the date are larger for their dial. The lugs' flanks lean in further
  toward the top. The reference between the lugs stands under the slot, not over it.
- **Only on the 28:** solid yellow and Everose gold, down to the back and the blades of the clasp (`finish.js`); the President bracelet and
  a Jubilee whose links run on over a hidden Crownclasp (`president.js`, `crownclasp.js`); Roman dials without minute marks; the pink dial.

## The bracelets

- **Oyster:** six links above the clasp and five below. The Oysterclasp has its own cover, 27 mm long.
- **Jubilee and President:** one unbroken chain of 23 links. Of the clasp one sees only a small coronet that stands on the band and opens
  it. A dealer's President, laid on a ruler, has 25 links. This one is two shorter, for a wrist of about 150 mm.
- The President has three rows of half-round links, brushed outside and polished in the middle.

## Behaviour and lume

As on the 41 and the 36: eight beats a second, the date at midnight. The bars and the hands of the bar dials glow. The Roman dials do
not: Rolex's pages name Chromalight on the bar dials only.

## Prices

`site/data/watch-prices.json` has an entry for each reference, all US list prices. rolex.com refuses plain programs, so they come from
saved copies of Rolex's own pages and, for two versions, from an authorized dealer's pages read on 24 December 2026. 68 were read for
the version itself. 20 take the figure of a version that costs the same (same metal, bezel, bracelet and kind of dial), and their note
says so.

## Known faults

- The lugs are 0.3 to 0.6 mm too wide at the very corner of their tips. The rest of the outline is within 0.05 mm of Rolex's picture.
- The dark band along the case's flank stops a little short of the lug tips.
- The Oyster's links far from the case look shorter from the front than on Rolex's pictures: Rolex lays the band flatter there than in
  its own side view, which this one follows. Its outer rows are about 0.2 mm narrower at the second link.
- The Jubilee and the President follow Rolex's side view too, so below the case their links look shorter from the front than on its pictures, with
  weaker steps of black and white. The President's first joints sit 0.5 mm too far out, and no side view of a real one was found.
- From behind, the polished rows of the Jubilee and the President show thin dark lines the photographs lack.
- No picture of an open clasp of a 28 was found. The inside of both clasps, their blades and hinges, is an estimate.
- The dark sides of the gold hands are black; Rolex's are dark brown. The applied coronet is flatter than the real one.
- On the white Roman dial the left wall of the date window is too pale.
- That the Roman dials do not glow rests on the pages naming no Chromalight; no night picture of one was found.
- The light the date lens throws on the dial below it is not made.
- The faults the 41's notes list for the shared parts hold here too.

## Checks run on the finished watch

- Every one of the 88 shot from the front and looked at beside Rolex's picture of the same reference: metal, bezel, bracelet and dial are
  right on each. None failed, none gave a warning, and the console stayed clean.
- 496,146 to 831,750 triangles, 102 to 127 draw calls. Each dial builds and paints in under half a second.
- The 41 and the 36, five versions each from six sides and every one of their 50 dials from the front and close, are the same as on main
  to 1 in 255 in all 160 pictures. Twenty old addresses of the two open the same watch, version and title as before.
- The eleven other watches that load a file of the Datejust family (Explorer, GMT-Master II, Yacht-Master, Oyster Perpetual, Tudor Black Bay), 31
  versions from four sides, are the same as on main to 1 in 255 in all 124 pictures.
- `tools/wrist-depth.mjs` passes on the feminine arm (125, 150, 200 mm) and the masculine one (160, 193, 215 mm), `tools/held-depth.mjs` on
  both, each with an Oyster, a Jubilee and a President. The deepest is the case back, 0.25 mm into the skin.
- `tools/watch3d-loopcheck.mjs` passes for all three bracelets, `tools/webkit-options-check.mjs` for all three sizes.
- `tools/fit-check.mjs` with this watch in place of the 41 (29 window sizes), and the random choice, guide, pick card, loading dial and cloth checks pass.
- Six sides, close-ups and the display case looked at on six versions, night on three, not on all.

Not checked: a real phone (only WebKit with a phone's profile), `tools/app-check.mjs`, and the watch in hand.
