# Tudor Black Bay One 41 mm, refs. M79680 and M79683: notes on the 3D model

Built by Claude Opus 5.6 on 2026-12-22, branch `sporaktu/bb-one-41-blue`. Picker name "Tudor Black Bay One 41", address
`?dial=blue-sunray-snowflake-hand&full=1`. Every source and figure is in `research/watch3d/black-bay-one-41.md`; every
figure in `dims.js` and `band.js` carries its mark: [P] a dealer or the press, [R] read off a picture of this watch, [S] read off
a picture of its sibling, [E] estimated.

The other eleven versions were added later on 2026-12-22 (Claude Opus 5.6, branch `sporaktu/tudor-small-families-one`); they are under
"The twelve versions". What the rest of this file says of the blue watch holds for all of them unless that section says otherwise.

## The twelve versions

Read from Tudor's own pages (Internet Archive copies, January to September 2026). One bracelet, one clasp, no strap.

| Metal | Dial | Print and track | Hands and marker frames | Lume | Lume dots | Eight diamonds |
| --- | --- | --- | --- | --- | --- | --- |
| Steel (79680) | blue, the default | white | steel | white | -0002 | -0005 |
| Steel | anthracite | gilt | yellow gold | cream | -0001 | -0004 |
| Steel | light champagne | black | steel | white | -0003 | -0006 |
| Steel and yellow gold (79683) | black | gilt | yellow gold | cream | -0001 | -0006 |
| Steel and yellow gold | silver | black | yellow gold | cream | -0002 | -0007 |
| Steel and yellow gold | champagne | black | yellow gold | cream | -0005 | -0008 |

- **What is shared.** Case, back and crystal are built once; dial and hands, bezel and crown, bracelet and clasp are three units, built again only
  when a version needs another one. Every version has the same shapes. The blue plain watch is mesh for mesh what it was before.
- **Same places, proved.** Tudor's fronts lie on each other: all six of 79680 to 0.3 px of 18.9 a mm. On those of 79683 the dial lies 3 px (0.16 mm) nearer
  12 and is 0.4 to 0.8% larger, which is the picture's own (the two pictures of the black dial differ by half of that too). The bezel's inner edge is at radius 332.3 to
  332.9 px in gold and 332.6 in steel: one shape.
- **Dials.** A row each in `finish.js` (`DIALS`): the ends of the sunray, the print, the rehaut, the metal of the frames, the lume.
- **Steel.** `steel.js`, on the Tudors' shared `families/tudor/steel.js`: see "The steel".
- **Gold.** `families/datejust/finish.js` turns this watch's steel into gold (`twin`, `golden`), with a curve of Tudor's own, fitted on 225,000 pixels of bezel and
  links of M79683-0001 against M79680-0002. Gold are the bezel, the crown, rows 2 and 4 of the bracelet and end links with what lies in their valleys, and the
  shield on the catch, which is laid over the cut one. The wrist side of rows 2 and 4 stays satin steel: Tudor caps a steel core.
- **Diamonds.** `stones.js`: a round collet with four claws, the stone the Datejust's, at 1, 2, 4, 5, 7, 8, 10 and 11. The collet takes most of its
  light from a plain room painted for it, as the Datejust's settings do. Stones do not glow; at night only triangle, bars and hands do.
- **The blue is Tudor's front picture's**, a dark navy, like the other dials. The first version followed a launch photograph (its number 7) and was lighter and
  more violet than the watch: Tudor's front and upright pictures, its beauty shot and a dealer's photograph all have the navy.
- **Estimates.** Heights of collet, claws and stone (0.1 mm); the gold's darkest tones, made redder than the picture's; the cream lume's glow, taken as
  the white's.

## Which watch (the default)

- **Tudor Black Bay One 41 mm, M79680-0002**: blue sunray dial without stones, fixed polished steel bezel, five-row steel
  bracelet with the T-fit clasp, calibre MT5601. Named by Watches of Switzerland and Dickson Watch.
- **Tudor's own site refused every request (HTTP 403)**, so nothing here comes from the maker's page. The figures are from
  dealers and the press, and the proportions are measured on photographs.
- **The sibling:** the Black Bay 41 Monochrome (7941A1A0) wears the same style of bracelet and clasp. It stands in only where
  no picture of the 79680 was found: the case's side outline, the clasp, the glow. Its links are NOT the 79680's: see "The links".

## What differs from the task

- **The back is solid steel**, so there is no movement to show. A reviewer who handled a 79680 calls the back "vertically brushed and
  predominantly sterile".
- The size, the thickness, the polished bezel and the blue dial in 41 mm were as the task believed. Dickson says "polished and
  satin finish" of the bezel; on every picture its slope is a plain mirror.

## How it was built

One lead and three builders, all Claude Opus 5.6; searches by runners on Haiku. The lead measured the photographs, wrote `dims.js`,
`band.js`, `finish.js`, `emblem.js` and the contract in `index.js`, and judged every round of pictures; the builders wrote case, bezel
and back, then bracelet and clasp, then dial and hands. The builders started before the strict six-view run on the placeholder had
come through the queue; both that run and the one that must fail came back as they should a few minutes later.

## What is modelled

- **Case:** round middle with domed polished flanks, four lugs with satin tops brushed at a slant, a polished bevel between the two, a
  straight-brushed underside, and the screw-down crown with 22 teeth and the rose in relief.
- **Bezel:** fixed, one polished slope, the wall under it, the seat of the crystal; a flat sapphire crystal in two shells.
- **Dial:** the blue sunray, white print with a trace of relief, markers with polished surrounds, and the polished rehaut.
- **Hands:** snowflake hour hand, pointed minute hand, seconds hand with its lume dot.
- **Bracelet:** 26 rigid pieces round the wrist, laid like bricks in five rows: satin outer rows, polished inner rows, end links, and behind
  every slit the short cross-piece seen in the photographs.
- **Back:** solid, straight-brushed, with the notched ring it is screwed in by.

## The links

Rebuilt on 28 December 2026 (branch `sporaktu/black-bay-one-41-bracelet`), after the owner saw white hatching between the links and said they are not the real watch's.

- **The section is a half-moon:** flat on the wrist, domed on top, 6.75 long and 3.75 thick, the pins 0.3 of the height up (`LINK` in `band.js`, for links and clasp
  alike). It is measured on Tudor's own picture of the 79680 and on a dealer's photographs of its 36 mm sister, the 79640. The first version had the oval
  link of the sibling 7941, whose bracelet looks the same from above and is another one from the side.
- **How sure:** straightened by the camera their dials give, the end faces read 1.5 to 1.8 long to 1 high. 1.8 is built, and it lies on the dealer's photograph from the same camera. The
  thickness could be off by 0.4 mm. No picture of the inside of a 79680's bracelet was found; the 79640's shows flat backs.
- **Between the links** is a slit of 0.35 where the chain runs straight, 0.14 at its tightest joint (13 degrees), and still 0.1 at 18 degrees. The cross-piece lies on its outer side. A thin dark sheet at the slit's narrowest line stands in for what one would see through it.
- **The hatching** was the cross-piece's foot and the old dark sheet's floor lying at the same height, 0.95 under the pins, so the graphics card drew now one and now the other.
- **Side faces between the rows** are polished above the pins' line and satin below it, as on the sibling's inside pictures; polished all over they flashed white.

## Wording on the watch

| Where | What | Seen on |
| --- | --- | --- |
| Dial | shield, TUDOR, GENEVE, CHRONOMETER, OFFICIALLY CERTIFIED, SWISS MADE | the dealer's front picture and Tudor's launch photograph |
| Crown | the rose in relief | The Calibrated Wrist's close-up of a 79680 |
| Clasp catch | the shield | Beans & Bezels, on the sibling |

- **Left plain because no picture of it could be opened:** the case back. The real one may carry small wording.

## Straps

One: the bracelet the watch is sold on, in steel or in steel and gold.

## Behaviour

- The hands follow the reader's clock. The seconds hand moves in eighths of a second (28,800 beats an hour); the hour and
  minute hands creep. Nothing else on this watch moves or can be pressed.

## Lume

| Part | Material | Colour at night | Strength | Source |
| --- | --- | --- | --- | --- |
| Markers | white lume in polished surrounds | `#55edb0`, green | 1 | the sibling's lume picture; Tudor's own of the Ranger is the same mint |
| Hour and minute hand | the same | the same | 1 | the same |
| Dot on the seconds hand | the same | the same | 1 | the same |

Nothing else glows. No lume picture of a 79680 was found, so the colour is inferred.

## Tricks, stated

- **The sunray is worked out, not lit.** The dial's shader places the bright wedges from the real directions of the eye and the
  main lamp, and paints them between three blues (shade 6 21 39, wedge 46 72 103, as seen on screen in Tudor's front picture; flare 98
  128 162, by eye). A plain metal would wash out or go black as the watch turns.
- **The rehaut mirrors the dial by sums.** Each point of the polished ring follows its mirror line down to the dial and shows the
  print it meets, so the minute marks slide as on the real ring. It does not mirror the hands or the markers.
- **The crystal lightens and never adds.** Real glass adds the light it mirrors; here each of its two shells moves
  what is behind it towards white, by at most a tenth and a twenty-fifth. A lamp met head on is then a veil the dial reads through.
- **The shade** in corners, under the hands' hubs and between links is baked into the parts; real shadows fall on the dial and between
  the larger parts.
- **The polished sides take no cast shadows**, because a mirror shows its surroundings and not a shadow.
- The T-fit clasp is drawn closed and in one of its five positions. It does not open.
- **The case back is flat but lit as if very slightly domed** (6 degrees at its edge), so that light rolls across the brushing.
- **Unseen solids cast the shadows** of the links and the clasp. Those under the links are tied together in pairs, which is what lets
  the wrist view find a whole link: the visible rows are laid like bricks, half a link apart.
- **The steel mirrors rooms that are not there.** See "The steel".

## The steel

Until 22 December 2026 the watch wore the kit's steel unchanged, and read as titanium. The metal's numbers were not at fault; what it mirrored was. Most of what
one sees of this watch is mirror polish (flanks, bevels, bezel, crown, rows 2 to 4, the sides of links and clasp), and a mirror shows one patch of the room: dark
blue-grey in the studio, nearly black between the lamps of the display case. Brushed steel gathers light from all round, so the mostly brushed Ranger did not suffer.

- **Every kind of polish has a small room of its own**, painted by direction (`families/tudor/steel.js`): panes of light to either side for the flanks, white falling
  to grey and a hard black band three times round for the links. The bezel's is in `steel.js`: the 144 greys of Tudor's front picture, round the clock, so
  that seen from the front its black wedge stands from 1.10 to 2.20 and its dark side from 8 to 9.10, as there. The rooms stand still while the camera goes
  round, so the bands run over the metal as the watch turns.
- **In the display case the polish keeps a share of that room** under the case's lamps (`keepRoom`). On the wrist it mirrors the wrist's room and nothing else.
- **Brushed steel** is lighter and neutral (`#d4d7db`), in a room painted for it.
- **The hands and the frames on the dial keep the kit's polish**, which was right on the dial.
- Compared with Tudor's front and upright pictures and with photographs of used watches by The Calibrated Wrist, Bare Watches, Solent Watches and Bob's Watches.

## Light

`about.light` is unchanged. The dial asks for the whole of the display case's room (`sparkle`, soft, strength 1), as matt parts get
only half of it and the blue would be darker there than in daylight. No kit material was changed: the watch clones those it adjusts.

## Estimates

What a reader could see, with how far off it might be. The rest is marked [E] in the code.

| What | Value | Could be off by |
| --- | --- | --- |
| Heights inside the head: dial, rehaut, crystal, hands | dial 6.2, glass 8.05 to 9.5 mm above the case's underside | 0.3 mm |
| Bezel slope | rises 1.6 mm over 2.7 mm of width | 3 degrees |
| Height of the markers | 0.35 mm | 0.1 mm |
| Links a side | 13 half links, a wrist of about 18 cm | the dealer's pictures do not show the whole loop |
| Bracelet's width at the clasp | 17.0 mm | 0.7 mm |
| Inside of the clasp | after the sibling's picture | 0.5 mm; the hidden parts more |
| Glow colour | `#55edb0` | a shade |

## Known faults

1. When a lamp is met head on (seen from about 30 degrees right and 32 below, in the display case) the flat hub and the root of the
   hour hand flash plain white, and a little of the glow reaches GENEVE.
2. In the display case the bezel is a little darker from the front than in Tudor's picture, as the case's own lamps lie over its room.
3. The upright walls of the round markers show short light and dark blocks when the watch is tipped steeply.
4. The lugs' undersides go pale and nearly even when tipped in the studio light.
5. The marks mirrored in the rehaut stretch into long lines at the top and bottom of the dial when the watch is tipped, and a white
   crescent shows in it at some angles.
6. The case back carries no wording, because no picture of the real one could be found.
7. On some wrist sizes the wrist view squeezes the links under the wrist by up to a sixth (at 185 mm), where nobody sees them.

## Not done

- The clasp does not open, and its five positions cannot be chosen.
- The crown does not unscrew or pull.
- The movement is not built: the back is solid.
- The stones are cut in fewer and larger facets than Tudor's.

## Measures

2,962 lines in 12 files. The stage counts 659,825 triangles and 47 draw calls with the shadow pass, 32 geometries and 8 textures.

| Part | Triangles | Meshes |
|---|---|---|
| Bracelet and end links | 225,826, with the unseen solids that cast its shadow | 7 |
| Case and crown | 61,552 | 4 |
| Bezel and crystal | 55,840 | 5 |
| Clasp | 48,982 | 3 |
| Dial and markers | 34,147 | 4 |
| Case back | 14,340 | 2 |
| Hands | 14,224 | 7 |

## Checks run on the finished watch

All on ANGLE (NVIDIA GeForce RTX 5090, OpenGL ES 3.2), window 1440 by 900 at two pixels a point, 22 December 2026, with the shared kit of main at that
time. The last merge after it only added two other watches.

| Check | Result |
|---|---|
| Six views in the studio light, strict | exit 0, no warnings, clean console |
| Six views in the display case's light, strict | exit 0, no warnings |
| Six views at night, strict | exit 0, no warnings; only the lume glows |
| Ten close-ups, strict | exit 0, no warnings |
| Wrist view: four cameras at 193 mm, the side at 130, 160, 185 and 215 mm | no warnings; by eye every link whole and no gaps |
| Wrist refit in node, ten sizes from 130 to 230 mm | every row even |
| `checkDims()` and the bracelet loop | hold; both also seen to fail on a broken copy (thickness 12.6; loop that cannot close) |
| Behaviour | on screen after 2.8 s; hands on the clock, seconds hand in eighths and never back; drag and six views work |
| GMT-Master II | the same 736,705 triangles and 253 draw calls as before the work, exit 0 |
| Flat dial | clean console |
| `node tools/embeds.mjs --check`, data check, syntax | pass |

After the new steel and the navy dial (22 December 2026, the same evening):

| Check | Result |
|---|---|
| All twelve versions, display case and classic light | no warnings; every one reads as steel, or steel and gold, by eye |
| Dial and hands against main, all twelve from the front | equal to within 1 of 255, but for the plate of the two blue ones and 0.02 % of single edge pixels beside it |
| Levels, before and after, display case / classic light | polished flank, lower half 21 to 165 / 36 to 211; its upper half 128 to 193 / 251 to 215; satin link top 152 to 188 / 101 to 171; lug top 214 to 212 / 223 to 208 |
| Bezel's slope from the front, classic light | median 182; Tudor's front picture 182, its upright one 202 |
| A version reached by switching in the display case | the same picture as a fresh load (a few single pixels on the gold) |
| Night | the lume is unchanged; the polished steel is a little dimmer than before (90th percentile 25 of 255, was 30) |
| Wrist at 160, 193 and 215 mm | no warnings; the steel mirrors the wrist's room, not its own |

Close-up cameras: dial, text, hub, snow (the snowflake), crown, lug, endlink, side3 (the links from the side), clasp-top, back2.

## Not checked

- Firefox, Safari, a phone, a weak graphics card.
- The real watch in the hand: everything is from pictures and published figures.
