# Farer Pembroke III: research for the 3D model

Gathered 2026-12-11 for `site/watch3d/watches/farer-pembroke-iii/`. Marks: **[M]** the maker (Farer's shop data or an
excerpt of its product page), **[P]** press, **[R]** read or measured on the maker's renders, **[E]** an estimate.

## Access

- The reference is <https://farer.com/products/pembroke-iii>. Its page, and `/products/pembroke-iii.json`, answered
  429 and then a Cloudflare challenge (403). It was not worked round, so **the maker's specification table was not
  read directly**. Maker figures below come from the excerpt a search tool returned for that page, and from the
  shop's own collection data, which is open: `https://farer.com/collections/field/products.json?limit=250`.
- Pictures: the twelve product renders, 2048 px square, transparent, from the shop's CDN
  (`https://cdn.shopify.com/s/files/1/1004/6504/files/<name>.png`): `01-PEMBOKE-sail-blue` (the hero: ivory dial on
  navy sailcloth), `02-PEMBOKE-lume` (the same lit only by its lume), and ten of the same head on other straps
  (`03-…-GRANO-navy`, `04-…-GRANO-tan`, `05-…-MESH`, `06-…-RUBBER-navy`, `07-…-STV-navy`, `08-…-STV-tan`,
  `09-…-SUEDE-brown`, `10-…-SUEDE-denim`, `11-…-SUEDE-grey`, `12-…-SUEDE-tan`). **All twelve are straight-on front
  views.** What the maker's set does not show is listed under "Not found".
- Press, all launch coverage of November 2026 (no hands-on review of Series III existed on the day):
  <https://timeandtidewatches.com/farer-field-watch-series-iii-introducing-2/>,
  <https://oracleoftime.com/farer-field-watch-series-iii/>,
  <https://www.itsabouttime.email/farer-rebuilds-its-field-watch-around-a-new-movement-and-its-better-than-ever/>.

## Which watch

- **Farer Pembroke III**, of Farer's Field Watch Series III, launched 19 November 2026 [M: shop data, published
  2026-11-19]. "III" is the generation, not a variant. Siblings in the same case: Lomond III, Lomond Midnight and
  Pembroke Midnight (the Midnights in navy PVD).
- **One dial**: fully luminous ivory with navy printing, in a plain steel case [M]. There is nothing to choose
  between, so this is the one built. The Pembroke Midnight (orange dial, navy case) is a separate product.
- Price £1,050 [M]; eight SKUs `W-PEM-NSV`, `-TSV`, `-PBG`, `-DES`, `-GYS`, `-BRS`, `-NAR`, `-MIL`, one for each
  second strap [M].
- **Strap**: every watch ships on a **navy sailcloth strap**, and with a second strap of the buyer's choice [M: "a
  genuine sailcloth strap and a second strap of your choice"]. The second straps [M]: Navy St. Venere leather, Tan
  St. Venere leather, Pilot Blue Granolo leather, Denim suede, Grey suede, Brown suede, Navy rubber, Milanese
  bracelet (+£20). The model wears the sailcloth by default and offers the tan St. Venere leather as a second strap.
- Earlier Pembrokes (38.5 mm, 44.5 mm lug to lug, 12 mm; 41-hour movement; dial not fully lumed) are not this watch.
  Two stale tags in the shop data (`case-diameters-38-5mm`, `wr-200m`) are left over from them and are ignored.

## Figures

| | | |
|---|---|---|
| Diameter | 40 mm | M, P |
| Thickness | 11.7 mm | M, P |
| Lug to lug | 44 mm | M, P; 43.9 measured on the hero render |
| Between the lugs | 20 mm | P; 19.8 strap measured |
| "Pin to pin" | 43 mm | M excerpt. Not adopted: a spring bar 0.5 mm from the lug's tip cannot be. See dims.js |
| Case | 316L steel, monobloc; barrel-shaped flanks brushed vertically; polished chamfers on the lugs; thin bezel with a diamond-knurled edge | M, P |
| Crystal | flat sapphire, six anti-reflective layers on its underside | M, P |
| Back | solid | P (Oracle of Time) |
| Crown | screw-down, steel, with a bronze cap carrying an embossed "A" | M |
| Water resistance | 150 m | M, P; the dial says "150m 492ft" |
| Movement | Sellita SW221-2 Power+, automatic, 28,800 an hour, hacking, pointer date, 65 h | M, P |
| Lume | dial: Super-LumiNova grade X1 over its whole face; seconds hand's disc: BGW9 | P |
| Buckle | pin buckle | P (Time+Tide) |

## Measured on the hero render [R]

Scale: the case is 1024 px across, so 25.6 px to the millimetre; the dial's centre is at (1022, 1012).

**Seen from the front, radii in mm**

- 20.0 the mid-case's flank; 19.45 the bezel's tooth tips, 19.1 their valleys; **120 teeth** (frequency count on
  five arcs: 120 to 122).
- 18.05 to 19.1 the bezel's brushed top (brushed in circles); 17.1 to 18.05 a bright polished ring (the bezel's
  inner chamfer and the crystal's edge over its seat); 17.1 the dial opening.
- 14.2 to 17.1 the sloped ring carrying the date scale; 14.18 the edge of the flat dial.
- Lugs: tips at |y| 22.0; inner faces at x = ±10; outer edge at x 14.9 (|y| 14), 14.5 (15), 14.1 (16), 13.7 (17),
  13.35 (18), 13.0 (19), 12.65 (20), then a rounded corner into the tip. A lug is 4 mm wide at |y| 16 and 2.6 at
  20. Top brushed along its length, a broad polished chamfer down its outer edge, widest at the case.
- Crown at 3 o'clock, 6.95 across, its end at x = 23.75; fluted from about x 20.45 to 23.1 with about 20 deep
  round-bottomed flutes (9 or 10 seen across the half that shows), then a plain rounded rim; a glint of bronze at
  the very end. No crown guards, no pushers.
- Strap 19.8 wide where it leaves the lugs, seen right up against the bezel between them.

**The dial** (radii from the centre, mm)

- Flat face, matte ivory with a very fine grain, `#e6d6c1`. Everything on it is printed navy `#002842`, standing a
  little proud with soft edges. Nothing is applied.
- Hours: upright numerals **1, 2, 4, 5, 7, 8, 10, 11**, 3.1 tall, stroke 0.43, centred 10.8 out; a plain
  geometric sans with round bowls (the 1 a bar with a short flag, the 4 closed, the 7 plain). At **3 and 9** a
  bar 3.3 long and 0.75 thick lying along the radius (r 9.3 to 12.6). At **6** a bar the same size lying across
  (centred 11.7 below the centre). At **12** a solid triangle pointing at the centre, 2.6 wide and 3.5 tall
  (r 12.4 down to 8.9), corners slightly rounded.
- Under the triangle, 7.1 above the centre, Farer's arrow emblem (a chevron, 1.1 wide, 1.25 tall), tone on tone
  and raised; in the lume picture it shows darker and yellower than the dial.
- **FARER**, 5.4 above the centre: caps 0.9 tall, light weight, widely spaced, 7.4 wide over all.
- **UNIVERSAL**, 5.8 below the centre: caps 0.47 tall, widely spaced, 6.6 wide. Under it, 6.75 below the centre,
  **150m 492ft** in italics, 3.95 wide, about 0.5 tall.
- **SWISS MADE**, 12.8 below the centre, caps 0.47, in a straight line: SWISS from x -3.25 to -1.25, MADE from
  -0.4 to 1.7, with the 6 o'clock block of the minute track standing between the words. The dial does not say
  AUTOMATIC.
- Minute track: two fine circles at 13.32 and 13.95 with a cross stroke at every minute between them (a railway
  track); at every five minutes a block 0.55 wide from 12.85 to 14.1.
- Date scale on the sloped ring: numerals **1 to 31**, 1 at 12 o'clock, each `360/31` degrees on from the last,
  0.88 tall as seen from the front, centred 15.57 out; **1 to 8 and 24 to 31 stand with their feet towards the
  centre, 9 to 23 with their heads towards it** (read on a polar unwrapping of the picture). 1 to 27 blue
  `#01508d` (they read darker, near the navy, on the right-hand side of the render: the same ink in other light),
  **28 to 31 red** `#bd0103`. Between each pair, a fine pale sunk stroke from r 14.95 to 16.0.
- Lume picture: the flat face glows green (`#02ac64` in the render); the sloped ring does not (it shows grey-beige),
  so the ring is paint, not lume. The print shows black. The hour and minute hands' panels and the seconds disc
  are brighter than the dial; the date hand's red tip is dark.

**The hands** (lengths from the centre)

- Hour and minute: navy frames with ivory lume panels. Each leaves the hub as a narrow stem (0.5 wide, 1.7 long),
  steps out by square shoulders with a small notch to its full width, runs parallel and ends in a point. Hour:
  1.43 wide, tip 8.9 out. Minute: 1.24 wide, tip 13.7 out (the middle of the minute track). The frame is about
  0.25 wide.
- Seconds: a navy needle to 13.65, its last 1.7 painted bright blue; a ring 1.4 across, centred 9.4 out, filled
  with a white lume disc 0.9 across; a counterweight 3.3 long that widens from the hub to a blunt end 0.75 wide.
- Date: a hair-thin needle in the dial's own ivory (it shows only by its shadow), ending in a red `#ce0207`
  letter A with its point towards the centre and its feet on the outer circle of the minute track (apex 11.9 out,
  feet 14.0 out, 2.2 wide, with its bar and a triangular counter), standing visibly thick.
- Centre: an ivory washer 2.9 across at the bottom (the date hand's), the navy hubs 1.95 across above it, a small
  dimpled pin on top. From the dial up: date, hour, minute, seconds.

**Straps** (median colours on the renders)

- Sailcloth: navy `#0f1721` in its shadows, `#1c2632` on its ribs; a coarse weave whose ribs run diagonally;
  tone-on-tone stitching a little lighter than the cloth, along both edges.
- Tan St. Venere leather `#97543c` with tan stitching; Navy St. Venere `#222939`; Pilot Blue Granolo `#233446`
  (pebbled); Denim suede `#566983`; Grey suede `#8e8579`; Brown suede `#674e39`; Navy rubber `#021929` (two rows
  of holes); the Milanese a steel mesh.

## Not found

- Any picture of the watch from the side, of its back, of the crown's end or of the buckle in the maker's set.
  The side profile, the case back, the buckle and the strap's underside are therefore **built from the written
  description and from the second search below**, and each is marked in `NOTES.md`.
- The crown's diameter, the crystal's height over the bezel, the strap's width at the buckle, its length and
  thickness, in writing.

## Second search: side, back, crown and buckle

A second cheaper-model agent looked for what the maker's set lacks. farer.com answered 429 throughout; the pictures
are the maker's own press shoot as carried by Time+Tide (timeandtidewatches.com/farer-field-watch-series-iii-introducing-2/),
It's About Time (itsabouttime.email), The Deep Track (thedeeptrack.com/introducing-farer-field-series-iii/) and
The Coolector. Fratello's article (fratellowatches.com/farer-reintroduces-its-field-collection/) shows the
**Series II** (38 mm, six-screw polished back) and was used only for how a Farer sailcloth strap is sewn. Every
side picture is oblique, so the heights below are estimates good to about a quarter.

**Side.** From the back up: a flat back standing 0.5 to 1 mm proud; a vertically brushed barrel mid-case 5.5 to 6 mm
tall, widest about 40% of the way down from the bezel; a fine polished step; the knurled band, **one row of small
pointed pyramid teeth** cut in the bezel's upright face, about 6.5 to every 10 mm (about 120 round, as counted from
the front); a plain brushed ring sloping in above them; the flat crystal standing 0.2 to 0.5 mm over it with a
chamfered edge. The bezel with its knurl is about 3 mm. These sum to less than the maker's 11.7 mm, so the model
keeps their proportions and stretches them to 11.7: back 1.2, mid-case 6.6, bezel 3.45, crystal 0.45 proud. The lugs
fall from the shoulder in one rounded sweep to flat-cut tips with a polished chamfer; their undersides end about
level with the back. The crown's axis is 40 to 45% of the mid-case's height up from the back, clear of the knurl.

**Case back.** Solid, brushed, no screws: it screws in by **eight rectangular notches** in its edge (the count is
read off an oblique picture; Farer's straight view shows six). Round the ring, read on that view (`FIELD-back.png`, found
2026-12-31): `FD3.1-042 • BRITISH DESIGN • SWISS MADE  SAPPHIRE GLASS • 316L ST/STL • 15ATM`. A reviewer's own photograph of
the Midnight (Fratello) reads `FD3.3-042`. Nothing is filled with colour: the cuts are bare frosted steel, and the picture is
solid mountain and sea with the shaded faces, FARER and some thirteen wave lines standing in them. The plate's edge
is 1.86 to 1.91 times the circle's radius on three pictures (Farer's straight and slanted views, Fratello's Midnight), so about
19.3 mm with the circle at 10.27. No owner's photograph of a steel Series III back was found. As first read, in the middle, a frosted disc a little under 0.6 of the back's width inside a fine line: `ON LAND AND
WATER` in an arc at the top, a snow-capped mountain ridge, `FARER` in spaced capitals across its foot, and six or
seven wave lines stacked below, longer towards the bottom.

**Crown.** Steel, deeply fluted with rounded flutes; a frosted bronze cap set inside a polished steel rim, with a
raised open letter A (no crossbar reaching the legs' feet: a chevron with a bar); no guards; a short neck.

**Strap.** Navy sailcloth with tone-on-tone stitching about 1.5 mm in from each edge; quick-release spring bars
with a small lever; a black-navy pebbled lining, about 1 mm narrower than the cloth each side, with a debossed
stamp that could not be read (left blank on the model). On the Series II strap each hole sits in a stitched oval
patch. **No picture shows the buckle**, the keepers, the number of holes or the tail: the press says only "pin
buckle". The model's buckle is therefore a plain brushed steel pin buckle of Farer's usual shape with no
engraving, 18 mm wide, which is an estimate.

**Hand stack.** Sellita's sheet for the SW221-1 puts the hands' seats 0.41 (date), 1.00 (hour), 1.40 (minute) and
1.80 mm (seconds) above the dial seat: the date hand is lowest, as the close-up pictures show.

**Still unknown.** The buckle's shape, finish and engraving; keepers, holes, the strap's width at the buckle and
its thickness; the lining's stamp; the steel watch's own number on the back; true side heights.

## The calibre, for the watch taken apart

Read on 1 January 2027.

| What | Address |
|---|---|
| Technical document of the SW221-1, revision 04 of 6 September 2017: parts list, every part from above, assembly page by page, dial and hands | https://www.sellita.ch/scripts/calibres/images/Brochure_technique-SW221-1_19.pdf |
| The same of the SW200-2, revision 06 of 2 February 2026: the newer generation, without the date hand | https://www.sellita.ch/scripts/calibres/images/DocTec_SW200-2.pdf |
| Sellita's information sheet no. 33, what changed from the SW200-1 to the SW200-2: colours of the train, shock settings, regulator, the plate's marking | https://www.sellita.ch/scripts/calibres/images/IS%2033_Evolution%20SW200-1%20%C3%A0%20SW200-2_3.pdf |
| The number on an SW220-1's plate | https://www.swissmade-watches.com/ebay/movements/SELLITA/SW-220-1/SW220-1-TOP-GR-main-REV.jpg |
| An SW200-1 taken apart, photographs (finishes, colours) | https://thewatchprofessional.co.uk/2021/11/28/watch-service-oris-aquis-date-cal-sellita-sw200-1/ |

- Sellita has no document for the SW221-2. The two above were put together: parts 1 to 31 from the SW200-2, 32 to 47 from the SW221-1.
- The parts are drawn life size from above, the assembly pages at a slant: outlines and places are good to about 0.05 mm, heights read from the
  slanted ones to about 0.1 mm. Where a height could not be read it was set so that the parts mesh and nothing touches.
- Not found: a picture of the number engraved on an SW221-2 or an SW220-2.
- Not found: a photograph of the movement in any Pembroke III, so not whether its rotor weight carries Farer's name.
