# Hermès H08, ref. W049427WW00 and 18 more: notes on the 3D model

Built 24 and 25 December 2026. Sources, measurements and what could not be found are in `research/watch3d/hermes-h08.md`; every shared figure is
in `dims.js`, `band.js`, `strapband.js`, `faces.js` and `models.js` with its mark ([M] the maker, [P] press, [R] read off a picture, [E] estimate).

Open it with `?dial=hermes-h08&full=1`, another version with `&ref=W408396WW00`.

## Which watch

Hermès H08, ref. W049427WW00: a cushion-shaped case and bezel of satin titanium, 39 mm across (42.0 with the crown), 10.6 mm thick, a black
grained dial with rounded applied numerals, an orange-tipped seconds hand and the date between 4 and 5, on a titanium bracelet with a folding
clasp. The automatic caliber H1837 shows through the back. The options panel has 19 versions, one for each reference the maker's lists showed that
looks different; the table is in the research file.

## What differs from the task

- **Size.** The maker's label says "42 mm". That is the case with its crown; the case alone is 39 mm, as the press and an older hermes.com
  address say. The press's "42 mm lug to lug" does not fit the maker's own front picture, which gives 45.4 mm; Time+Tide says 46.
- **Materials.** Besides titanium: black DLC titanium, blue PVD titanium, a graphene-filled composite, rose gold, and two glass-fiber composites.
- **Bands.** Rubber in eleven colors, one blue webbing, one titanium bracelet.
- **Prices.** hermes.com refused every product page, so prices come from its list pages. Four versions are on the Australian list and one on the
  Canadian one but not on the US one; those carry the maker's own A$ and CA$ prices.
- The Chronographe and the Squelette carry the H08 name but have other calibers and cases. They are other watches and are not here.

## How it was built

Begun 19:26 on 24 December 2026; the machine was down from about 20:22 to 23:39. A lead (research, scale, dimensions, bracelet and strap as numbers,
finishes, versions, bezel, crystal, back plate, straps, buckle, every review) and four builders (case and crown; dial and hands; bracelet and its
clasp; movement).

## What is modelled

- **Case**: one outline from `dims.js` for the flank, the slope of the top, the four lugs with hollowed undersides, the spring-bar bores.
- **Bezel**: a shallow cone, so its polished side waves; the top brushed outward, a polished slope and a ring at the crystal, which is a colored
  line on the four fiber versions. **Crown** with 12 flutes and the maker's H cut into its face.
- **Dial**: field, sunken ring and center on three levels, a rim that curves up like a bowl, twelve numerals as solids with a bright frame and
  lume inside, hour bars, minute track. The date is a printed disc behind a cut window. Four kinds of ring, three of grain, two of window frame.
- **Hands**: lume channels, an open slot in the minute hand, a triangle and a pierced ring on the seconds hand.
- **Bracelet**: six full links and a short one on each side of the clasp link, with polished pillow-shaped pieces let into the notches between
  them. Screws on the crown side. **Clasp**: the engraved link, two push-buttons, a long blade, two hinged arms.
- **Rubber strap**: molded canvas in relief, square holes, a double keeper, and the maker's H brickwork inside. **Webbing strap**: plump woven
  center, twill edges, two rows of thread, two sewn keepers. **Buckle**: a frame engraved HERMÈS that turns on the big push-buttons, a tongue, a small
  pair of buttons, two folding blades.
- **Back**: a plate on six slotted screws and the sapphire. **Movement**: the H1837 from separate parts: three bridges with the H pattern, the
  rotor, gold wheels, jewels, screws, click spring, balance with hairspring and shock setting, perlage on the plate.

## Wording

- Dial: HERMÈS, PARIS, SWISS MADE. Crown: H. Clasp link and buckle frame: HERMÈS.
- Rotor: HERMÈS PARIS in a stepped frame; TWENTY - EIGHT (28) JEWELS ADJUSTED FIVE POSITIONS SWISS MADE. Bridge: H1837.
- Back plate, read on pictures: SP1.741a and TITANIUM (W049427, W049628, W049430, W049432); SP1.744 and TITANIUM (W056950); TITANIUM BACK (W408396, whose
  case number no picture shows sharply). Inferred, not seen: W049627 has the words of W049628, and W056988 those of W056950, because each pair
  is one watch on two straps. For those two only a front picture was found.
- Left plain because no picture shows the words: the backs of W408200, W408225, W408230, W408231, W057303, W060124, W402990 to W402993 and W408520. Left
  out on all: the serial number, the number on the main plate (each watch's own) and the figures on the balance bridge (not legible).

## Straps

Three kinds of band are built: the bracelet (`band.js`, `bracelet.js`, `clasp.js`), rubber and webbing (`strapband.js`, `strap.js`, `buckle.js`). Colors are
recolors; everything that differs in shape is built.

## Behavior

The seconds hand steps eight times a second. The date is the day's. The rotor hangs, and swings when the case back is clicked; with the clock
frozen it stands at 99.5 degrees, as in Time+Tide's picture. Changing a version swaps only the parts that differ.

## Lume table

| Part | Color | From |
|---|---|---|
| Numerals, hour hand, outer end of the minute hand | #24d6e4 | [R] sampled from the maker's night picture 049427WW00_front_wm_108 |
| Hour bars, minute track, seconds hand | none | the same picture |

Every version is given that color; only the first has a night picture.

## Tricks, stated

- The bracelet turns twice at every seam, once at each pin, and the pillow piece lies at the middle angle.
- Engravings on the clasp link and buckle are grooves laid 0.02 mm on the steel, not cut into it.
- Each half of a strap is held together by empty triangles. The wrist view moves whatever hangs together, and took loose hole walls for keepers.
- The grain of the rubber canvas and the webbing's filaments are normal maps over real stitches.
- Black rubber, black DLC, graphene and the satin black crown get more of the display case's room than the kit gives matt parts, or they sink
  into its ground.
- The titanium is a touch lighter and cooler than the kit's, to match the maker's pictures.
- Polished metal has a least reflection (`lift` in `finish.js`): where the room gives it nothing it still sees a dim gray sky, lighter upward. The
  bracelet's flat center pieces mirrored the dark side of the room and read 38 of 255; they now read 57 or more. It fades with the lamps at night and
  is off on the wrist. Black and dark metal has its own (`dark`), set by how light it should look: the maker's black buttons read 73 to 91 on their
  domes and its black crowns 67 to 104 on their faces. Ours read 50 to 84 at the middle and 25 at the darkest.
- The flat picture on the page is cut to the bezel's cushion (`about.flat`), not to a circle.

## Light

The kit's own light, unchanged (`about.light` is not used). `about.views` moves the kit's six views back so that the bracelet and either strap are whole
in each.

## Estimates

- Heights inside the case: dial, hands, crystal thickness, and how far the whole movement lies under its glass. Good to about 0.4 mm.
- Undersides of the lugs: about 0.3 mm.
- The clasps' insides: no picture shows either clasp open. The hidden halves of the blades, the arms' ends, the feet and the catch are guesses.
- The blade under the bracelet: its width, 17 mm, is good to 1 mm.
- Movement: the pattern's 0.07 mm depth, the train wheels under the bridges, and the heights marked [E] in the table below.
- Webbing: the length of the tail and the holes' spacing.

## Known faults

- The bezel's edge catches a thin light line in the studio where the maker's picture has a black one.
- The polished slope inside the bezel reads as thin lines from straight ahead; the maker's shows one broad black and white sweep.
- In the studio light the orange rubber turns salmon on its flat shoulders, and the rotor's pattern is fainter than in photographs.
- The rotor's rim lacks the darker ribbed band inside it.
- The coarse grain of the fiber versions' dials is a little rockier than the real one.

## The movement's heights

Rebuilt 2026-12-31 at their real depth. In mm from the bridges' tops, plus toward the back glass. [M]: measured on Revolution's slanted macro of the
bare H1837 and Beyond the Dial's picture of a cased one, their cameras solved together from jewels and screws (1.5 and 1.3 pixels at about 70 to the
millimetre); good to about 0.2, or to 0.3 where it says weak. [E]: an estimate.

| Part | Measured | Built | |
|---|---|---|---|
| Rotor's face | +0.5 | +0.65 | [M] 0.3 to 0.7 by which points are used |
| Bearing's hub | +0.6 | +0.65 | [M] |
| Rotor: plate, and weight at its rim | | 0.3 and 1.0 thick | [E] from a teardown of Vaucher's VMF 3002, the same maker's sister calibre; the plate's cut edge shows at least 0.22 here |
| Cock's jewel | -0.45 | -0.26 | [M] weak |
| Balance's rim | -1.4, or 0.95 under the jewel | -1.2 | [M] |
| Outer plate, by its screws | -1.0 | -1.0 | [M] weak |
| Main plate | | -1.9 | [E] |

Where built and measured differ, the built one lies between this calibre's own figure and that of its sister, the H1912, whose pictures are steadier: its
rotor is at +0.8 and its cock's jewel at -0.17 (`../cape-cod-41/NOTES.md`). `tools/movement-depth.mjs --check` compares the built shapes with these. The shade is
`site/watch3d/kit/movement-shade.js`: it follows the rotor round.

**With the rotor off** its bearing goes too. What is left is on a photograph of the bare H1837 bridge: a shallow sink with a grey-green grain, and in
it a polished boss with three threaded holes round a jewel. The black ring that was drawn there does not exist. The small wheel's 20 teeth are counted.

## Not done

W049433, W408395 and W408201 are listed by the maker but look the same as W057303, W408396 and W408231 in its pictures, so they have no version of their
own. No stones: no list showed any.

## Measures

The stage's own count on an NVIDIA GeForce RTX 5090: bracelet 406,641 triangles in 104 draw calls and rubber 523,670 in 114 since the movement has its
real depth; before it, in the hero view, 416,826 in 105, 533,855 in 115, and webbing 624,423 in 119. 74 to 78 geometries, 9 to 12 textures (more in the display case and at night, which are the kit's). On screen after about 2 s.
Front view against the maker's own front picture (W049628WW00, 40 px/mm): case, lugs, bezel, dial, numerals, bars, words, date and hands lie within
about 1%.

## Checks run

`checkDims()`, the bracelet loop and both straps pass and were each seen to fail. Strict six views pass on the bracelet, rubber and webbing, in the studio,
in the display case, at night and with `quality=light`. Wrist view at 160, 193 and 215 mm and on the feminine arm at 125 and 150 mm: deepest
0.25 mm (limit 0.29). In the hand: both arms pass on all three bands. Clock, seconds steps, balance, three tours of six versions, a click on the case
back, the flat dial with and without WebGL, and switching versions in WebKit on an iPhone profile all pass.

## Not checked

Frame rate as a number, Firefox, and a real phone.

## Close-up cameras

`--scale 2`, on W049427WW00, W049628WW00, W049432WW00: dial=0,0,95,0,0,5 numerals=-15,25,38,-4,12,5 words=0,0,34,0,5,5 window=10,-20,34,9,-9,5
hands=25,30,42,0,0,6 bezel=30,35,44,13,13,6 glass=-60,8,60,-8,0,7 crown=70,15,40,21,0,2.5 lug=40,40,48,12,19,4 profile=90,0,75,19,0,3 lugs=0,50,52,0,24,2
band=20,75,60,0,34,-16 clasp=170,-10,62,0,0,-60 balance=172,8,36,5,-6,0 rotor=188,5,40,-6,0,0 beneath=150,-25,75,0,-12,-2
