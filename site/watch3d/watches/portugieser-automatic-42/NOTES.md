# IWC Portugieser Automatic 42, reference IW501702: how this model was made

## Which watch

The 2024 steel one with the silver dial ("Silver Moon"), 42.4 mm by 13 mm, blue hands and numerals, on a blue alligator strap
with a steel folding clasp. The options panel also offers IW501701: the same watch with gold-plated hands and numerals on a black
strap. Calibre 52011 shows through the back: seven days, two barrels, Pellaton winding with ceramic parts.

Facts, sources, picture scales and samples are in `research/watch3d/portugieser-automatic-42.md`. Nearly everything was measured on
IWC's own front and back press pictures, 8000 px wide (81.75 px a millimetre). SJX's macros and Watch Advice's photographs of
steel watches gave what a straight-on picture cannot: heights, the lug's side, the crown's end, the back ring's lettering, the
clasp. IWC's shop pages refused every request, so the maker's words are those of its press data sheet.

## What differs from the task

- Nothing in the references: both are as the task had them.
- **No metal bracelet.** IWC sells neither silver reference on one. The steel bracelet belongs to IW501704, with a blue dial.
- **The switch changes the whole reference**, hands, numerals and strap together (`about.options`), because that is how it is sold.
- Lug to lug is built at 52.0 mm, as the maker's pictures give it. Watch Advice prints 48.

## How it was built

Claude Opus 5.6 led: research, `dims.js`, `calibre.js` (the movement's heights and places), `band.js`, `models.js`, `finish.js`,
`index.js`. Opus 5.6 builders made the part files, at most three at once. Haiku runners fetched pictures and pages.

## What is modelled

- **Case** (`case.js`): one brushed skin round the band and along the lugs' flanks to a point at the tip; polished lug tops, tips and
  inner walls; the two-step polished bezel over its hairline gap; box glass; spring bars.
- **Crown** (`crown.js`): 26 teeth, and IWC's emblem in relief on the domed end.
- **Dial** (`dial.js`): blasted plate, all print, two sunk ringed sub-dials, the date window with its polished sloped frame, a
  printed disc of 31 days, the polished ring round it all.
- **Numerals and blocks** (`applied.js`): solid, rounded, with open counters; the outlines are traced from the maker's front.
- **Hands** (`hands.js`): long leaves on round feet, the small seconds, the power reserve hand, the cap with its steel pin.
- **Back** (`back.js`): the sloped ring with four ears and slotted screws, its engraving, the domed sapphire.
- **Movement** (`works.js`): plate, barrels, train, bridges, lever, escape wheel, balance with a wound spring, jewels, screws,
  keyless parts at the crown. Ringed stripes centred on the rotor, perlage, polished bevels, gold-filled engraving.
- **Rotor and winding** (`rotor.js`): the open-worked weight with raised letters in sunk panels, the gold medallion, the black
  ceramic wheel, its two pawls and the steel carrier.
- **Strap** (`strap.js`): two padded pieces of alligator on one solved path (`band.js`), large scales with thin lengthways grooves and
  wrinkled bands across, rope stitching in the leather's own colour, a lining stamped IWC, seven holes, a sewn keeper and a sliding one. The piece with the keepers is
  on the 6 o'clock lugs, as on Watch Advice's and SJX's photographs.
- **Clasp** (`clasp.js`): the D-shaped brushed cover with its polished facets and rounded slot, the medallion, two domed push buttons,
  the folded blades, their hinges, the bar and the pin. The long piece runs between the blades and the cover and over the bar.

## Wording on the watch

| Where | Text |
|---|---|
| Dial | IWC, SCHAFFHAUSEN, AUTOMATIC, SWISS, MADE; 60 10 20 30 40 50; DAYS, 1 to 7; the date |
| Crown | PROBUS, IWC, SCAFUSIA |
| Back ring | INTERNATIONAL WATCH CO. PORTUGIESER; a fish, a dot, 5 BAR |
| Bridges | INTERNATIONAL WATCH CO., THIRTY-ONE (31) JEWELS, ADJ. TO FIVE (5) POS., SWISS MADE; the seal PROBUS IWC SCAFUSIA; C.52011 on the plate |
| Rotor | IWC SCHAFFHAUSEN, 7 DAYS POWER RESERVE; medallion PROBUS IWC SCAFUSIA; ceramic wheel CERAMIC TECHNOLOGY |
| Clasp | PROBUS IWC SCAFUSIA |
| Strap lining | IWC |

Left out: the case's serial number (IWC's picture shows 2345678, press pictures one owner's number) and the movement number after
C.52011.

## Behaviour

- Hour, minute and small seconds show the reader's time; the small seconds steps eight times a second, as 28,800 an hour does.
- The date disc shows the day of the month. The power reserve hand stands at full: the page has no way to know.
- Behind, the balance swings, the escape wheel and fourth wheel follow it, and the rotor hangs by gravity as the watch is turned,
  the ceramic wheel stepping with it. With the time pinned the rotor rests where the maker's picture has it.
- Nothing can be pressed.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| none | - | - | - | No picture shows any and no source names any; inferred |

## Tricks, stated

- **The dial keeps the light's brightness and drops its tint**, and strong light on it is held back, so it is neutral in the warm studio and
  in the display case, as on every picture of the maker's.
- The ring round the dial works out in its shader which part of the dial it mirrors, and shows that tone, not the print.
- The date frame's four walls and the shade on the disc below are baked, and so are the soft shadows under the numerals.
- The blue is half paint, half metal: bare metal in front of a dial mirrors a dark room and goes black.
- The gold is lifted by 1.42, for the same reason.
- Polished steel has a small floor of its own light (`neverBlack`), so that no face goes black.
- The rotor's bevels are rounded and slightly soft, so some of each always finds a light.
- The movement has soft painted shade under its bridges: the page's lamps cast shadows from the front only.
- The rotor's medallion is drawn 0.32 mm lower on the maker's picture than its axis allows; here it runs true, as on real photographs.

## Light

Unchanged.

## Estimates

All heights in the movement, and those of the hands, numerals and frame above the dial. The slope of the back ring (40 degrees, fitted
to how foreshortened its letters are). The bezel's and glass's section. How hard the dial is grained. The strap's length and the
clasp's inside. The hub's steps. Anything marked [E] in the files.

## Known faults

FAULTS

## Not done

- The clasp does not open, and the crown does not pull out.
- The stem's wheels do not turn.

## Measures

Proportions, my front from 400 mm away against IWC's front picture, as shares of the height of the ring of hour marks:

| | IWC | Model |
|---|---|---|
| width of the ring | 1.0292 | 1.0284 |
| case centre to its left edge | 0.6028 | 0.6047 |
| lug tip to lug tip | 1.4132 | 1.4134 |

Laid over each other the two pictures agree everywhere but in the small seconds and the date, which stand elsewhere.

MEASURES

## Checks run on the finished watch

CHECKS

## Not checked

Firefox, Safari, a phone.
