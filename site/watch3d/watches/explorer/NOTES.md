# Rolex Explorer 36, both versions: notes on the 3D model

A tribute model for a site that makes no money. Every shape is drawn in code; no picture, font file or outline of the maker's is in
it. Measures: `dims.js`, `dial-size.js`. Sources: `research/watch3d/explorer-124270.md`.

## Which watch

The two references of the Explorer 36 in Rolex's 2026 catalogue, listed in `models.js`:

| Reference | Metal | What is gold |
|---|---|---|
| 124270-0001 | Oystersteel | hands and marker frames, white gold |
| 124273-0001 | Oystersteel and yellow gold (yellow Rolesor) | bezel, crown, centre links, the strip down the clasp and its coronet, hands, marker frames |

It opens as the 124270. The 40 mm 224270 is the family's other size, in `site/watch3d/watches/explorer-40-224270/`. All three have the black
dial, whose print is white on the two-tone watch too. The case back is solid, so there is no movement to show.

This folder first held a build made from dealers' photographs. Laid over Rolex's own front picture its dial was 7 per cent too wide,
the pale ring under the crystal's edge was missing and the bezel was a tall band where the real one is a thin edge and a straight
cone. It was built again from Rolex's pictures in December 2026; the old files are in the history.

## Shared parts

- **From the Datejust** (`site/watch3d/families/datejust/`): case, crown, back, bezel, crystal, bracelet links, the gold, what the metal
  mirrors. A dealer's side view of the 124270, laid over the same dealer's view of the Datejust 36, is the same case, crown and back
  line for line. What differs was measured again: the lugs are 19 mm apart, not 20, and their tips stand 0.07 mm further in.
- **The Explorer's own** (`site/watch3d/families/explorer/`): the dial and its print, the hands, the Oysterlock clasp, and `size.js`, which
  turns a size's measures into parts. The 40 mm uses the same files.

## Dial

Black lacquer. The 3, 6 and 9, the triangle at 12 and the eight batons are applied frames of polished gold filled with lume. The minute
marks at the unnumbered fives are only a little heavier than the others; on the 40 mm they are blocks. The seconds hand's lume dot,
the hour hand's three-pointed star in a circle and every line of print lie where Rolex's front picture has them.

## Bezel, bracelet, clasp

The bezel is smooth and polished: a narrow band that leans out and a straight cone. Its black and white fields are painted by direction, as
on the Datejust, so they stay put when the watch turns. The bracelet is the three-row Oyster, brushed on top, polished on the flanks;
the 124273's gold centre links are polished on top as well. The clasp is the folding Oysterlock with its safety catch and coronet. It
does not open, and the Easylink extension is not drawn.

## Polished flanks in the display case

The display case's room is nearly black between its lamps, and the tall flat flank below the crown mirrored only that: 32 of 255, with the
sides of the links and the clasp at 39 to 49. Rolex's side view has them pale. There, and only there, this steel keeps a dim copy of the room
it mirrors in the studio, under the lamps (`site/watch3d/families/explorer/caselight.js`): 103 below the crown, 135 above it, 105 to 111 on the
bracelet's sides. The studio light, night and the wrist view are as they were. The Datejust shares these parts and does not have this.

## Behaviour and lume

Eight beats a second (calibre 3230). No date, and the crown is screwed down, so nothing on the watch is worked by the reader. The lume is
Chromalight, blue: numerals, triangle, batons, the hour and minute hands and the seconds hand's dot.

## Not certain

- The clasp's width and length, the crystal's thickness and the heights under the crystal are estimates; no source gives them.
- The half-length link at the 12 o'clock end of the bracelet is drawn as a full one.
- The serial number engraved on the rehaut at 6 o'clock and the tiny coronet etched in the crystal are left out.

## Prices

`site/data/watch-prices.json` has an entry for each reference, US list prices. rolex.com refuses plain programs: the 124270's is from an
archived copy of Rolex's page, the 124273's from an authorized dealer, because Rolex's newest archived page for it is from February and shows
the older price.
