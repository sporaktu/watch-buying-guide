# Patek Philippe Calatrava 6119, ref. 6119R-001 and 6119G-001: notes on the 3D model

Built 23 December 2026 by Claude Opus 5.6. Sources, measurements and what could not be found are in `research/watch3d/patek-6119.md`; every
shared figure is in `dims.js`, `band.js` and `movement-parts.js` with its mark.

Open it with `?dial=patek-philippe-calatrava-6119&full=1`, the white gold version with `&ref=6119G-001`.

## Which watch

Ref. 6119R-001: rose gold, 39 mm across, 8.08 mm thick, 46.9 mm lug to lug, two rows of hobnails (Clous de Paris) round the bezel, a silvery
grained dial with faceted rose gold "obus" markers and dauphine hands, small seconds at 6, on a shiny chocolate brown alligator strap with a rose
gold prong buckle. Behind a sapphire back sits the hand-wound calibre 30-255 PS. The options panel also has ref. 6119G-001: white gold, a
charcoal dial brushed from top to bottom with a snailed seconds dial, a shiny black alligator strap. The model opens on the rose gold.

## What differs from the task

- Everything the task named was right: references, metals, 39 by 8.08 mm, the calibre's 31 by 2.55 mm, hobnails on the bezel and not the dial.
- It lacked the lug width and the length over the lugs. The maker's press release of April 2021 has both: 21 mm and 46.9 mm. It also says the
  watch is 8.43 mm from the crystal to the lugs' lowest point, 41.35 mm over the crown, and the movement 30.4 mm where it sits in the case.
- The maker calls the strap "shiny chocolate brown", and the buckle a prong buckle after Henri Stern's design for the American market.
- The task asked for gold chatons "where real". Only two jewels have gold round them: the escape wheel's, and the balance's shock setting. The
  others sit straight in polished countersinks, and that is how they are built.
- Prices: US$37,510 for either version, from the maker's own pages as saved by the Internet Archive on 5 September 2026. The live pages give no
  dollar figure to a plain request.

## How it was built

Begun 19:28 on 23 December 2026. Claude Opus 5.6 led it: tracing the movement, dimensions, lettering, strap path, dial, hands, strap, buckle,
the part contract, every review and the last corrections. Three builders on the same model worked side by side: case, crown, bezel and back;
the movement's bridges and their finishes; the movement's wheels, balance, jewels and screws. Runners on a smaller model fetched pictures, facts
and prices.

## What is modelled

- **Case**: an upright polished band that runs into four long curved lugs, spring bars with quick-release pips. **Bezel**: 144 four-sided
  pyramids in each of two rows, a plain polished rail, a box crystal. **Crown** with 22 teeth and the Calatrava cross.
- **Back**: a plain polished ring round the sapphire, as in the maker's picture.
- **Movement**: the calibre 30-255 PS from separate parts, traced from the maker's straight-on picture. Six bridges with rounded, mirror-polished
  bevels of varying width; Geneva stripes 3.02 mm apart that run on from bridge to bridge, with their fine curved scratches; perlage on the plate
  below; engravings filled with gold; polished, slotted screws in polished countersinks; two barrels whose sunburst ratchets show through two
  openings; the going train with circular-grained rims and bevelled spokes; the Gyromax balance with four slit weights on its arms; its spring.
- **Dial**: grained silver, or satin charcoal; the print stands on it, markers with a ridge and facets at both ends, twelve gold balls on the
  minute track, a gold ring round the seconds. **Hands**: dauphine with three facets each.
- **Strap and buckle**: see below.

## Wording on the watch

| Where | Text |
| --- | --- |
| Dial | PATEK PHILIPPE / GENEVE; SWISS under the ball at 6 |
| Crown | the Calatrava cross |
| Lugs, underneath | Au750; an assay mark; a hallmark in a hexagon; PPCo in an oval |
| Movement | PATEK PHILIPPE / GENEVE / SWISS and the Patek Philippe Seal; ADJUSTED TO HEAT COLD ISOCHRONISM / AND SIX 6 POSITIONS TWENTY-SEVEN 27 JEWELS; 30-255; 7205756; F, S and a G with arrows on the balance bridge |
| Strap's lining | the Calatrava cross, embossed |

Seen from behind with 12 up, the maker's name on the movement stands on its head. It does so in the maker's picture of this watch and in SJX's
photographs; in the maker's picture of the calibre by itself it stands upright, on the same bridges. The model follows the watch. The number is
the one in the maker's picture of the 6119R's back. The case back carries no words. No picture shows the buckle's face close enough for an
engraving, so it is plain.

## Strap

Alligator with large square scales, 21 mm at the lugs and 17 at the buckle, in two pieces, with one row of twisted thread sunk in a groove, six
holes, two loops and a pointed prong buckle. `band.js` holds its path and checks itself. The maker gives no strap length and shows no strap
lying flat, so the lengths and the holes are estimates. The scales' creases are painted relief with pale skin in the folds.

## Behaviour

The hands follow the reader's clock. The small seconds hand makes eight steps a second (28,800 an hour), the balance swings at that beat, and the
wheels turn at the rates their teeth give. There is no date and nothing on the watch can be pressed.

## Lume

None. Nothing on the watch glows, so the night view shows only its outline.

## Tricks, stated

- **Polished gold** mirrors a mostly empty room, and faces turned from every lamp would go black. Their darkest reflections are lifted
  (`lifted()` in `finish.js`), and the hobnails and lugs carry a little light of their own by the way they face (`roomy()` in `case.js`).
- **The movement's finishes** get much of their light from five lamps computed about the reader's eye (`movement-finish.js`), because the page's
  own light is too even to bring out a bevel or a stripe. They move as the watch turns. Which end of a stripe is light depends on the lamp:
  the maker's two pictures of this movement disagree, and the model follows the one of the calibre by itself when seen straight on.
- **The silver dial** has a soft ceiling on its brightness and the crystal a limit on the light it may add. Without them a lamp mirrored in the
  glass turned the tipped dial pure white.
- **The black print** is kept black when seen from afar. Strokes thinner than a pixel would otherwise fade to grey.
- **The strap** gets some scattered light of its own (`scattered()` in `finish.js`), and its lift goes out at night, as the gold's does.
- **The charcoal dial** has one colour correction for the studio light, which is bluish, and one for the display case, which is not.
- **Shadows on the dial** are drawn at four tenths of the page's strength. Its one lamp threw a hard dark copy of each hand beside it, where the
  maker's picture shows only a faint shade.
- **The hobnails** do not mirror the page's room. Each of a point's four faces takes the brightness the same face has on the maker's straight
  fronts, looked up by the direction it mirrors (`SEEN` in `bezel.js`), so the faces part into light and dark as on the pictures and change as the
  watch turns. The two versions' pictures agree on that light to 0.997. The darkest faces are kept a little lighter than the maker's, for the
  site's rule that no polished face goes black.
- **The wall round the dial** carries rings of tone by radius, read off the same pictures (`WALLS` in `bezel.js`): on the rose gold the dial's own
  tone up to a fine gold line, then a cream ring; on the white a grey with two dark lines. The silver dial grows slightly warmer towards it.
- **The balls** on the minute track are a little less glossy than the real ones; a perfect mirror that small showed rings.
- **Engravings** are drawn into the metal's surface by a picture of their depth, not cut out of the solid.

## Light

Unchanged: no `about.light`. Hero, back and clasp views stand a little further off or are aimed lower than the kit's, so that the whole strap is
in each picture.

## Estimates

Not measurable in any picture, so estimated: the crystals' thickness, the dial's and the hands' heights inside the case (each within about 0.2 mm),
the markers' height (0.42), the hobnails' (0.12). The side picture shows the watch 7.46 mm thick where the maker states 8.08, so every
height read off it was stretched by 1.083. Strap: lengths, thickness towards the buckle, holes, loops, and most of the buckle's thicknesses. In
the movement: all heights, 62 ratchet teeth, the pinions' leaves, the pallet lever's swing (9 degrees), and the parts under the bridges, which
are only as deep as they can be seen. Tooth counts read off the pictures: barrels 106, second wheel 75, third 88, fourth 96, winding wheel 40.

## Known faults

- The wheels' gold is still less deep in its darkest places than in the maker's picture (143, 105, 41 against 112, 70, 27); its middle and light
  tones agree within 14 in red and green. The balance spring shows little more than its outer coil.
- The hands' facets each keep one tone along their length; on the maker's, light and dark run along them. The two dark lines
  in the white gold's wall are fainter than the maker's (161 against 138).
- The black strap's folds are quieter than the maker's.
- The lugs' roots lack the darkest tones of the maker's picture, and the white gold lugs' tops are slightly bright.
- The assay mark under the upper right lug is only an outline; its device cannot be read in any picture.
- In the front view the strap's lining shows between the case and the strap, because the strap hangs in a wide loop.
- The plain drawn dial, which shows only where neither the 3D model nor its still can, has a full marker at 6 behind the seconds dial. That
  comes from drawing code all the site's dials share.

## Not done

- The dial side of the movement, which cannot be seen, and the stop lever for the balance: pulling the crown is not modelled.

## Measures

3,163 lines in 19 files of code, 290 KB, and these notes. A drawn frame holds 686,026 triangles in 116 draw calls, shadows included, the same in both versions (budget
850,000 and 300). The parts themselves: case 38,492, crown 24,416, bezel 38,320, back 12,000, dial 14,552, hands 2,988, strap 101,160, buckle
5,344, movement 138,318. Textures: 16, the largest the dial's at 4,096 pixels (123 a millimetre); phones get 2,048. The leather takes 1.5 seconds
to paint and the dial 0.04, and the watch shows after about 3 seconds.

## Checks run on the finished watch

On ANGLE, NVIDIA GeForce RTX 5090, OpenGL ES 3.2, window 1440 by 900 at scale 2, clock at 10:08:30 on 26 November 2026.

- The six views of both versions in the studio light, in the display case and at night, and at the phone's quality: strict, exit 0, no warnings,
  no console messages, no failed requests. The 20 close-ups below, both versions: the same.
- `checkDims`, the strap's check and `checkMovement`: nothing. Each was seen to fail when a figure was spoiled on purpose.
- Front view against the maker's straight front picture, 16 lengths read the same way off both: 15 within 3 per cent, the letters of PATEK
  PHILIPPE 0.05 mm (4 per cent) shorter.
- The movement's tones against the maker's two pictures of it: the bridges' and plate's greys within 15 from the darkest tenth to the lightest; the
  gold as said under Known faults.
- The bezel against the maker's straight fronts, both versions: two rows on each, 144 points a ring on each (no drift all the way round), 0.82 mm
  from point to point, which is 0.36 of the bezel's width. The faces' brightness runs over 199 levels on the rose and 205 on the white (the maker's
  232 and 237; before the first review 161 and 180). The pale ring from its line to the rail: rose 0.74 mm, 2.3 per cent of the dial, against
  0.76 and 2.4; white 0.67 and 2.1 against 0.70 and 2.2.
- Hands against the clock, eight steps a second counted on screen, three changes to white gold and back with nothing left in memory, and the
  balance swinging 270 degrees each way, eight passes a second.
- Polished parts in all six views, both lights: none goes black; in the front view 4 of 1,350 small patches, all of hobnails, lie under the check's floor.
- Skin depth, both versions, at wrists of 160, 193 and 215 mm and, on the smaller arm, of 125, 150 and 200: the back lies 0.25 mm in (limit
  0.29), the buckle 0.01, the strap not at all. Lying in either hand, dial up or turned over, it goes 0.01 mm in at most.
- Looked at in the hand, dial up and turned over, both versions and both arms: the movement keeps its stripes and gold, nothing black or glowing.
- The random choice and both watch lists offer it (`tools/random-pick-check.mjs`), and its still matches its front view.
- WebKit with an iPhone 15's profile: loads and changes versions. Wrist view: wearer, above, side and low light.
- The flat dial with and without WebGL: clean console.

Close-up cameras (azimuth, elevation, distance, point looked at), strap on: dial 0,0,60,0,0,3; name 0,-10,34,0,5,3; seconds 12,-22,34,0,-8,3;
hands 20,30,34,0,1,4; markers -20,25,34,-4,11,3; bezel 30,-35,34,8,-15,4; edge 20,-70,60,0,0,4; crown 70,18,40,19,0,2; lug 35,30,42,12,18,1;
lug-side 92,4,60,14,14,1; stamps 190,-10,40,-12,-19,-1; strap 20,38,48,0,24,-4; buckle 180,-14,56,0,2,-50; lining 0,-40,60,0,30,-20. Movement,
with `&parts=movement-case-crown-back-bezel-dial` so that no strap stands before it: back-close 148,8,84,0,0,-1; bridges 165,25,32,1,4,-1;
balance 195,-25,30,-5.5,-8.5,-1; train 170,-30,32,3,-6,-1; words 185,20,31,-7,5,-1; screws 205,15,31,6,12,-1.

## Not checked

Frame rate; Firefox; a real phone or Safari.
