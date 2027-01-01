# Hermès Cape Cod, the whole range: research

Marks: [M] the maker, [P] press or a dealer, [R] read off the maker's pictures, [E] estimated.

## Access

- hermes.com refuses a plain request for its watch pages, its product list and its pictures (403). Everything marked [M] was read from copies
  of its pages in the Internet Archive, on 24 December 2026.
- A mistake, not to be repeated: two search runs sent eight requests to hermes.com under a browser's name ("Mozilla/5.0") instead of their own.
  All but the front page were refused, and no fact here comes from them. One of the two also opened press and dealer pages that way. From
  those comes only the dealers' wording for the bracelet's clasp ("hidden double folding clasp"); the three pictures it kept show an older
  bracelet with other links, and no shape or figure was taken from them.
- The copies used: the US list of timepieces of 21 November 2026 and of 5 and 19 October 2026, July 2026; the US pages of W040243WW00 (3 April 2026
  and 27 December 2025), W044344WW00 (26 November 2026), W408339WW00 (14 April 2026) and W057497WW00 (May 2024); the French lists of 11 August
  and 7 November 2026; the US women's list of March and May 2025. Each price in `site/data/watch-prices.json` links to the copy it came from.
- The maker's lists carry 40 watches to a page and only the first page was saved, so a version can be missing from them. Which versions are
  sold together was read from the color switches on the product pages.
- The pictures are the maker's own, from the same archive (up to 2200 px). They stay outside the repo.

## The range

Four sizes. The maker's "31 mm" and so on is what it calls lug to lug; the second figure is the case's width.

| Size | Maker's figures [M] | Tip to tip on the pictures [R] | Movement [M] |
|---|---|---|---|
| Mini | 27 mm, 21 mm wide | | quartz, hours and minutes |
| Small | 31 mm, 23 mm wide | 33.1 mm | quartz, hours and minutes |
| Large | 37 mm, 29 mm wide | 40.7 mm (a dealer measured 40.5 [P]) | quartz, hours, minutes, seconds and date |
| 41 mm | 41 mm, 33 mm wide | 46.3 mm (press 46.15 [P]) | quartz with seconds and date, or automatic |

The scale of every picture is the maker's case width across the two rails. With it the body between the lugs comes out square (23 x 23, 29 x 29)
and the space between the lugs 14.3 and 19.7 mm, against straps sold as 14 and 19 mm, so the width is right and the "lug to lug" is not the
distance from tip to tip. The model follows the pictures.

Water resistance 3 bar, sapphire crystal with an anti-glare treatment, interchangeable strap with a pin buckle [M]. The titanium watch is
rated to 10 bar and its numerals and hands are filled with Super-LumiNova, its color not given [P]. The maker gives no
thickness. Dealers list 6.5 and 6.8 mm for the Small [P]; the pictures give 6.75 mm to the top of the rails [R].

## The maker's words

- W040243WW00: "Steel watch, quartz movement, opaline silvered dial, long interchangeable strap in orange Swift calfskin"; "Long double tour
  strap in orange Swift calfskin, steel pin buckle".
- W044344WW00: "Steel watch, quartz movement, opaline silvered dial, long interchangeable strap in natural Barenia calfskin".
- Mini: "Sunburst silvered dial".
- "Born in 1991 from Henri d'Origny's freehand sketch, the Cape Cod watch reinterprets the Anchor Chain link to create a square silhouette within
  a rectangle." "In 1998, Martin Margiela revealed the full extent of its bold nature with the double tour strap."

## Measured on the Small [R]

Front: W040244WW00, 27.68 px a mm. Heights: a camera solve on two pictures of W044312WW00 (side and three-quarter back), good to 1 or 2 px.
Every figure is in `site/watch3d/watches/cape-cod-31/dims.js` with its mark.

- **Rails.** Tubes from lug tip to lug tip, arched along their length: top at 6.75 mm in the middle, 5.75 at y 10, 3.0 at y 15.3, 0.4 at the tip.
- **Numerals** 2.22 mm high, brushed gray metal with a thin black outline. The Small has all twelve and no date.
- **Back.** Brushed plate with four slotted screws and a sunk round emblem: ribbed border, a carriage and horse on a rope bar, an H in a round
  frame. The photograph shows the shapes; the smallest lines in it cannot be read and are drawn as shapes, not as text.
- **Double tour.** The piece at 6 is the long one and has the holes. It goes down, under the wrist and up the 12 o'clock side, passes over the
  top beside the case on the 9 o'clock side, goes down the 6 o'clock side and into the buckle, which is on the short piece from 12.
- **Buckle.** The front rail is engraved HERMÈS; older pictures show it without the accent.

## The versions built

48 references: 9 of the Mini, 14 of the Small, 12 of the Large, 13 of the 41 mm. They stand in `models.js` in each size's folder. A version counts as
current when a copy from 2025 or 2026 of the maker's own list, product page or product picture has it, or, for the titanium colors, when the 2026
press pages do. Three of the Large (W055497WW00, W043649WW00, W055785WW00) stand on the maker's product pages as search results of December 2026
summed them up; the pages themselves could not be opened.
Prices are the maker's US list prices where a copy shows one. Five are from its French list, in euros with 20% tax: W408302WW00, W055623WW00,
W055346WW00, W055453WW00 and W403851WW00. The three titanium watches on the 2026 rubber straps are priced from the press (Watchonista). Three
prices are dealers' own, read on 25 December 2026: W040245WW00 and W055436WW00 at Lepage in euros, W043649WW00 at Feldmar in dollars. The thirteen
marked "unknown" in `site/data/watch-prices.json` have no price that could be read.

What the later ones were read from [R], for lack of a description by the maker that could be opened:

- W059608WW00, Small, short double tour: "stamped dial with translucent glycine-tinted lacquer" and the anchor chain, by a search summary of the
  maker's page; its look is measured on the pictures of W059608WW00 and of W059607WW00, the same watch on another strap length.
- W056488WW00, Large: only the maker's picture of November 2025. A white dial with the chain in mother-of-pearl, no numerals, no date, no stones.
- W055725WW00, Large: only a close picture of July 2025. The strap is a smooth, waxed black leather, taken to be the black Barenia of the 41 mm [E].
- W056556WW00, Large: only a small picture of July 2025. A tan strap with the crossed grain of Epsom and white stitching, taken to be the gold Epsom of
  the Small [E].
- W056570WW00 on black Epsom, W055785WW00 and W055497WW00 on navy Swift, W043642WW00 and W043649WW00 on orange, W040242WW00 on orange, W055436WW00 on
  black alligator and W055461WW00 on matte abyss blue alligator: pictures or search summaries of the maker's pages, on parts already proven.

Left out because stones are set in them [M]: W403691WW00, W044221WW00, W403521WW00, W403522WW00, W408361WW00, W408354WW00, W408311WW00, W408305WW00,
W054726WW00, W059549WW00, W044225WW00, W044287WW00, W044294WW00, W044243WW00, W052160WW00, W052161WW00, W052162WW00, W056143WW00, W056193WW00,
W060168WW00, W060169WW00, W047276WW00, W052441WW00, W059548WW00, W048310WW00, W048311WW00, W408349WW00 and W054748WW00, whose dotted gold square is
a line of diamonds.

Left out because only the strap's length differs from one that is built: W043667WW00, W043669WW00, W043665WW00, W059607WW00, W055544WW00.

No longer sold, by the maker's pages or its dealers: W055248WW00, W041312WW00 and the cuff strap W044331WW00.

Still at a dealer (Lepage in France, Feldmar in the US, both read on 25 December 2026), but on no copy of the maker's own pages from 2025 or 2026, so not
built: W043662WW00, W044237WW00 (black coating), W047612WW00, W047636WW00 and W056583WW00 (Large, automatic), W055588WW00 (yellow strap),
W056515WW00, W056505WW00, W059605WW00 (pink dial on the steel bracelet), W055309WW00, W403288WW00.

Named somewhere, but with no picture or description that could be read, so not built: W403286WW00 (a Small tagged blue, US$3,800 in the
US list of May 2025), W052583WW00, W052587WW00, W055348WW00, W040234WW00, W040247WW00, W043643WW00, W059352WW00, W056578WW00, W403850WW00,
W408331WW00, W408373WW00, W408375WW00 and W408376WW00.

## Measured on the other sizes [R]

- **Large.** Front: W043640WW00, 20.03 px a mm. Heights: a camera solve on the side view of W044299WW00, good to 0.5 px. Eleven numerals 2.93 mm
  high, the date at 3 in a frame, a round minute track with raised dots at 12, 6 and 9, a thin seconds hand.
- **41 mm quartz.** Front: W044344WW00, 8.53 px a mm, so good to about 0.1 mm. The minute track is a square. Heights are the Large's, scaled [E].
- **41 mm automatic, steel.** Front: W055453WW00, 8.46 px a mm. Raised polished numerals without an outline, a sunk middle with small raised squares, the
  minute track on its white border, AUTOMATIC under the hands, the date at 6.
- **41 mm automatic, titanium.** Press photographs, three of them solved together. The top is one brushed surface with no crease between rails and body,
  arched from 12 to 6 and straight from side to side; the flanks are blasted. The dial is dark, brushed outside
  and grained in the middle. Back engraved TITANIUM and CC5.841 with a serial number round a sapphire window. 10.36 mm thick [P].
- **Mini.** Front: W408339WW00, 15.05 px a mm. Sunburst dial with four raised numerals, or none on the taupe, slate and burgundy dials. Heights
  are scaled from the Small [E]; a dealer gives 6 mm [P].
- **Bracelet of the Small.** Fronts of W060115WW00 (18.17 px a mm) and W403520WW00. Five rows, 13.9 mm wide, one link every 6.9 mm, the rows
  between half a link further on. On the watch in steel and gold only those two rows are gold.

## Movements

- Quartz: the maker says "Quartz movement, Swiss Made" and does not name it.
- Automatic: Hermès H1912, made by Vaucher, 23.8 mm across and 3.9 mm thick, 28 jewels, 28,800 vibrations an hour, 45 hours [P]. Its rim is
  marked "TWENTY-EIGHT (28) JEWELS ADJUSTED FIVE POSITIONS SWISS MADE" on a press photograph. Its heights were measured on two
  photographs on 2026-12-31: see `site/watch3d/watches/cape-cod-41/NOTES.md`, "The movement's heights". Other press gives 3.7 mm.

## Not found

- The quartz movement's name and the battery's size.
- The thickness of any size from the maker.
- What is under the crystal's edge: no picture shows the height of the crystal over the case, or of the dial below it.
- The clasp of the bracelet, open or closed. Dealers call it a hidden double folding clasp signed Hermès [P]. No picture shows the signature.
- The back of the automatic in steel. The maker's text gives it a sapphire case back.
- The color of the titanium watch's Super-LumiNova, and any name on its folding clasp. The clasp itself is on a photograph by Fratello: two blasted
  titanium blades, a push button on each side, and a pin buckle's frame with a steel tongue on the outside [P].
