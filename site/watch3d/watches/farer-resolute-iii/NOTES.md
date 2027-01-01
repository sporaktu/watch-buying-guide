# Farer Resolute III: notes on the 3D model

The Fable 5.2 build of this watch, on branch `sporaktu/farer-fable`, cut from `e408471` and merged up to main's
`8406236` (the night view and the Farer Pembroke III). Built on 2026-12-11, started 00:35 EST. Research and every source:
`research/watch3d/farer-resolute-iii.md`.

## The watch

- Farer's Resolute III: the white-dial ("White Out") member of its 39 mm Three Hand Series III, launched October
  2025 and still the current generation. Farer gives it no reference number; the case back is
  engraved F3HD2- and the watch's own number (see the case back below).
- **White is its only dial**, so that is the dial built. The one variant, the 25-piece Subway Edition with a mosaic
  dial, is not built. The Alert (red), Venture (blue), Aurora (copper) and Cross II (teal) share the case but are
  other watches.
- 39 mm across, 45 mm lug to lug, 20 mm between the lugs, 11.8 mm thick over the crystal, 100 m. Farer's spec table
  says 10.9 mm and its own text 11.8; four reviews say 11.8, so 11.8 is the height built.
- **Strap:** Farer sells it on sixteen. The model wears the Octane Petrol granolo leather of Farer's own first
  picture, on Farer's steel pin buckle. Three more are in the viewer's Strap list: black granolo, grey suede (the
  strap of the press pictures) and brown suede (the strap of Farer's side and back pictures). Not built: the three
  rubber straps, the Milanese bracelet, the other colours.

## How it was built

- I wrote the research file, `dims.js` (every shared size, the seams between parts and a check that can fail),
  `band.js` (the strap as numbers, with its own check), `finish.js` (the lacquer, the blacks, the lume, the orange,
  the bronze, the leathers) and `index.js` (assembly and behaviour) first, and committed them.
- Eight agents on the same model then built one part file each, at the same time, from those files: `case.js`,
  `dial.js`, `numerals.js`, `hands.js`, `back.js`, `movement.js`, `strap.js`, `buckle.js`. I looked at their
  pictures, corrected the shared sizes where their measurements were better than mine, sent the movement back
  once and the strap twice, assembled the watch and fixed what the assembled pictures showed.
- Cheaper agents did the web lookups, the picture downloads and the picture runs.
- Nothing in `site/watch3d/kit/` was changed. Outside this folder and the research file the branch adds one line to
  `site/watches.js` (this watch under the flat face "Stacked lume numerals", which was already drawn "after the
  Farer Resolute"), its flat-dial still in `site/watch3d/stills/` (the still and one entry in `data.js`; the other watches' stills
  are untouched), a release note, and the count of 3D watches in `README.md`.

## What is modelled

- **Case:** the mid-case and its four lugs as one polished body, the flank bulging from 18.6 mm at the foot to
  19.5 at a third of its height and in again to the lip, running into the lugs' outer faces without a corner;
  brushed lug tops with the grain along the lug, meeting the polished flank at a crisp edge; squared tips; satin
  inner faces; a brushed underside.
- **Bezel:** fixed, polished, in two rounded tiers.
- **Crystal:** a box sapphire: an upright wall, a rounded shoulder and a low dome, 2.5 mm over the bezel, on a pale
  seat ring so that the wall reads from the front as the pale ring of Farer's picture.
- **Crown:** a barrel with 70 fine teeth, a polished shoulder, and the solid bronze cap, satin and slightly domed,
  with Farer's A raised on it, pointing to 12 o'clock as in Farer's side picture.
- **Dial:** gloss white lacquer, flat. Printed: the A arrow, FARER, UNIVERSAL, sixty round-ended dashes with a
  bullet-shaped pip at each hour, and SWISS MADE lying on the track either side of the 6 o'clock pip. Every letter
  is drawn from the picture (Farer's E, F, L and U are wider than the page font's, and its A has a low peaked bar).
- **Numerals:** all twelve, each a block of ice-blue lume standing 0.45 mm on the dial with a black cap printed on
  top, 0.11 mm inside the block's edge, so that a fine pale rim shows straight on and the pale walls show from an
  angle. Each numeral's outline and place are traced from Farer's front picture.
- **Hands:** gloss black pencil hands with bevelled edges and a pale lume strip; a burnt-orange seconds needle with
  a round hub and Farer's A in black at its tip.
- **Case back:** the polished plate, one low dome from its bevel to the window, four ears under the lug roots with four slotted
  screws, the engraving "F3HD2-101 • BRITISH DESIGN X SWISS MADE • SAPPHIRE GLASS • 316L ST/STL • 10ATM" (the code's 2 is the
  Resolute's, from owners' photographs; 101 is the stand-in number of Farer's own pictures, since the real one is each watch's own), and a sapphire window a millimetre thick in a polished steel wall that runs
  down to the movement.
- **Movement (La Joux-Perret G101):** at its real depth, 2.9 mm from the rotor's face to the floor of the balance's
  well. Farer's rotor with the section of the maker's drawing: a plate of 0.48 mm, a hub of 0.58 and a rim 1.58 deep
  that hangs down round the bridges; radially brushed, with seven frosted patches and the copper print "FARER" and
  "24 TWENTY-FOUR JEWELS SWISS MADE", on a ball bearing with three slotted screws. Under it the striped bridges with
  bevelled edges, the winding wheel sunk in its opening, the barrel and train at their own levels, the gold balance
  with its spring, ruby and regulator in a well, and a frosted ring with steel screws lying in bays.
- **Strap:** two pieces on quick-release spring bars, 20 mm at the lugs and 18 at the buckle; real stitches in
  pressed grooves with a pair of cross stitches at each lug end; seven real holes; a sewn and a sliding keeper; a
  tan lining blind-stamped FARER UNIVERSAL and LEATHER; draped in a closed loop round a wrist. Granolo is a painted
  pebble grain; suede a painted nap.
- **Buckle:** Farer's brushed steel pin buckle with its broad far bar carrying the A raised and polished, a
  polished tang through the fourth hole, and the pivot bar the short piece folds round.

## Straps

`about.straps` lists four: `petrol` (first, worn by default), `black`, `grey`, `suede`. `setStrap(id)` builds the
other strap whole before taking the worn one off, and frees what the old one made (never the kit's materials). In
the address: `&strap=grey`. For pictures: `tools/watch3d-shots.sh --query strap=grey ...`. The buckle is the same
for all four.

## Behaviour

- The hands show the reader's time. The hour hand includes the minutes, the minute hand the seconds, and the
  seconds hand steps eight times a second (28,800 an hour). Frozen at 10:08:30 they stand at 304.25°, 51° and 180°.
- No date, as on the watch.
- Through the back the balance swings at 4 Hz and the rotor hangs, a damped pendulum, with its heavy half toward
  the ground. **The back is the one thing to press:** a press pushes the rotor round (once one way, next the other)
  and it settles in eight or nine seconds, showing the balance on the way.
- Frozen (the picture tools), nothing moves.

## Which way up the back is

Farer photographs the back with 6 o'clock at the top (the crown is on the right in its back pictures and the text
is not mirrored). The model is true to the watch, not to the picture: seen in the stage's back view, 12 o'clock up,
the engraving and the movement are turned half a turn from Farer's picture, the code at lower left and the balance
in the lower half. With the watch held that way the rotor's heavy half falls over the balance and uncovers the half
of the movement Farer's picture hides. That half's jewels, gilt wheels, bushes and studs are measured on an owner's photograph of a Series III back with the
rotor hanging the other way, laid on Farer's straight picture by five points known on both (good to about 0.1 mm);
the barrel, the rim and what that photograph hides are from The Naked Watchmaker's pictures of the G100, the G101's
sister, with its rotor off (good to about half a millimetre). Its screws are plain steel as Farer's are.

The finishes follow owners' photographs, not Farer's evenly lit picture: Geneva stripes as hollow bands running from
light to dark, one pale frosted metal for ring and plate, a dull disc in the bearing, a rotor rim of the same brushed
metal as its plate, and a winding wheel of 44 teeth (counted on two pictures): one flat disc with five round-ended windows,
the dark between its teeth, and two curled clicks on the pinion in its middle. The whole wheel lies in a round pocket, and the jewel beside it lies low in a bay of
its own that opens into that pocket, so the teeth pass over the stone (the teardown's photographs and an owner's).

## The movement's heights

In mm toward the dial from the rotor's face, which lies 1.44 under the outer face of the back's glass. S: from a drawing
or document of La Joux-Perret's; M: measured on a picture; E: estimate, by eye on Farer's slanted picture of the back.

| Part | Height | Ground |
| --- | --- | --- |
| The movement, rotor to dial seat | 4.45 | S, the G100's published height |
| Rotor: radius, plate, hub, rim | 12.7; 0.48; 0.58; 1.58 | S, the drawing of the G100's oscillating mass (Farer's rotor has its outline) |
| Air between the glass and the rotor | 0.44 | S asks for 0.40 at least; M, from the slanted picture with its camera solved, given a glass 1.0 thick |
| Bridges | 0.64 | E, bounded by the plate above them |
| Barrel's lid | 2.05 | E |
| Frosted ring, its screws' heads | 1.70, 1.95 | E, bounded by the rotor's rim, which passes over them |
| Main plate, balance's rim | 1.98, 1.80 | E |
| Floor of the balance's well | 2.95 | E |

`node tools/movement-depth.mjs --check farer-resolute-iii` measures the built shapes against these.

## Lume

Farer says Super-LumiNova Grade X2, ice blue. Tagged for the night view (`userData.lume`):

- the hour and minute hands' strips: `#62dcf8`, strength 1;
- the numerals' blocks: `#45d0f0`, strength 0.85. Their black caps are not lume, so at night each numeral glows as
  an outline with glowing walls, as in Farer's own lume picture.

Nothing else glows: not the seconds hand, the track or the print (Farer's picture). The colours are read from
Farer's lume picture and a press picture, both of which are renders or heavily worked photographs, so the hue is
good and the strength is an estimate.

## Tricks, stated

- **Crystal:** two additive shells (kit materials, cloned) with the dome's reflection turned down to 0.065 so the
  white dial is not veiled, the wall's kept at 0.3, a faint glass body and a line where the wall meets the seat.
- **Numerals:** the black cap is a second plate 0.025 above the block, not a texture.
- **Dial:** one painter draws the print in millimetres on a 4096 canvas (120 pixels a millimetre) and again for the
  gloss, so the ink is a little less glossy than the lacquer.
- **Engraving:** colour and depth maps on the plate's own height field; no cut geometry.
- **Movement:** finishes are the kit's per-pixel ones (`kit/finishes.js`); the rotor's print is on its colour map.
- **Shade in the movement:** the stage's shadow lamp stands before the dial, so nothing behind the watch gets a shadow
  from it. `kit/movement-shade.js` makes a map of the parts' own heights once, and the materials dim their light by it:
  the wells and the edges of the bridges, and the rotor's shadow, which turns with the rotor and is softer and further
  off the deeper it falls. No draw calls and no lamp are added.
- **Leather:** one painted height field per strap gives colour, relief and shadow; the stitches are real tubes.
- **Lug outline:** a smooth curve fitted to the measured points, within 0.07 mm of them.

## Light

`about.light` is not used: the watch is lit by the kit's studio unchanged.

## Estimates

Farer states 39, 45, 43 (bar to bar), 20 and the thickness. Everything else is measured on pictures or estimated.

- **Every height but the total.** No flat side picture exists. The stack (back 1.6 below the mid-case, mid-case
  6.4, bezel 1.3, crystal 2.5) is read from one three-quarter picture and made to sum to 11.8.
- The flank's bulge, the lug's fall and the height of its tip.
- The crown: 6 mm across and 3.4 long, from the front picture.
- The dial's and hands' heights, the numerals' 0.45 mm, the thickness of the hands.
- The back's dome and bevel. The window's glass is taken as 1.0 mm thick.
- The movement's heights below the rotor (table under "The movement's heights"), and in the half the rotor hides in Farer's picture
  the barrel, the rim and what lies under the rotor's hub.
- The strap: thickness (3.6 at the bars, 3.3, 2.3 at the tip), lengths (66 and 115), the holes' pitch, the keepers,
  the tip's shape, the size of the stamps.
- The buckle's profile seen from the side (the arms rise about 19° and the far bar falls 17°): the least certain
  figure on the watch.

## Sources

Farer's product, collection and strap pages; PynionTime, Monochrome, Fratello, Oracle of Time and Worn & Wound for
the launch, the thickness and the press pictures; The Naked Watchmaker for the G100. Addresses and what each gave
are in the research file.

## Shortfalls

- **Heights.** Only the total is Farer's; a caliper or a flat side picture would move the split between mid-case,
  bezel and crystal by a few tenths.
- **Brushed steel** on the lug tops and the underside renders very bright in the kit's studio. The kit's material
  and lamps are left as they are, so it is as the other watches' brushed steel is.
- **Crystal:** from very low angles the dome lays a pale veil over the dial. The bezel, the crystal's wall and its
  seat read as several fine rings where Farer's picture shows one pale band.
- **Case:** the lugs' inner edges are not rounded; the crown's A is the cap's own tone, where Farer's is brighter.
- **Dial:** the lacquer renders 247/249/250 under the crystal against the picture's 244/251/254: a breath warmer.
  The dial passes the rehaut by only 0.05 mm.
- **Numerals:** the 2 is placed from its foot, because the minute hand covers it in Farer's picture. The pale rim is
  about a pixel and a half wide in the standard front view, and widens to 0.29 mm in sharp inside corners.
- **Hands:** the hub's hole is matt black; the picture's is a dark red-brown pin end. At the frozen 10:08:30 the
  seconds hand's A lies over the 6.
- **Back:** the page font is narrower than Farer's, so the engraving is tracked wider to fill the same arcs;
  "316L ST/STL" is faint in the small back view.
- **Movement:** in the half under the rotor the barrel and the rim are built from the G100 and are good to about
  half a millimetre. The Geneva stripes' coarse scratches are finer and calmer than on the real bridges. The G100's oblong slot is left out (Farer's picture shows unbroken plate there). The MJP
  mark beside the balance is there; a second small mark on the balance's other side cannot be read in any picture found
  and is left out.
- **Buckle:** its side profile is the least certain figure. The far bar's inner wall clips near white seen from the
  pivot side, the A reads dark straight on from below, and the tang arches about 0.5 mm above the crest.
- **Granolo:** in shade it is 10 to 20% lighter than Farer's picture; lit and mid tones hold within 10%. The cells
  are irregular pebbles, where Farer's grain is a little more regular, and at front distance the valleys are
  fainter than Farer's.
- **Suede:** reads as a smooth matt leather with faint mottling and a fine fibre; Farer's renders are far shaggier.
  The fibre's relief is 0.012 mm, because more read as crinkle.
- **Lining stamps:** FARER / UNIVERSAL on the short piece and LEATHER on the long one, as the photographs show;
  Farer's own render of the blue watch shows the reverse.
- **Not built:** the Milanese bracelet, the rubber straps, the other eleven leather colours, the Subway Edition.
- The strap's fibre tile (a 1 MB array, not a texture) is kept for the page's life, not freed with a strap.

## Taken apart

`apart.js` says what each part is and wears, [`docs/watch3d-apart.md`](../../../../docs/watch3d-apart.md) how it is opened and made. The movement's 59 parts in 80 pieces follow
the maker's list for the G100, less what belongs to its date and its 24 hour hand (22.4 to 22.9 and 23); that the black holding plate 24.1 stays in the G101 is assumed.
The rotor weight is this watch's own, with Farer's print; only there the step under it starts at 10.125 mm from the middle instead of 9.875, or it would graze the
maker's bridge. The screws are plain steel, as on Farer's pictures. Recesses whose depth no drawing gives are cut so that what sits in them has 0.02 mm of air.
The shock setting's spring and stone, the reduction wheel's sunk pinion of 20 teeth and the bearing's groove with its seven balls are placed from photographs of the
calibre; their depths are estimates. The stones' holes were half as wide as drawn until the Pembroke III was taken apart; they are right now.

## Checks and counts

Run on 2026-12-11 on the graphics card (ANGLE, NVIDIA GeForce RTX 5090), clock frozen at 10:08:30.

- **Six views:** `tools/watch3d-shots.sh http://127.0.0.1:8860/site/ stacked-lume-numerals <dir>` exits 0 with no
  console line, page error or failed request, for each of the four straps.
- **Counts:** 492,971 triangles and 145 draw calls on the petrol strap since the movement has its real depth and its rotor comes off
  (478,489 and 137 before), 0 warnings of the page. (The GMT draws 823,217 triangles in 285 calls.)
- **Own checks that can fail** (each pushes to `report.warnings`, which fails the run): the sizes Farer states and
  the seams between parts (`dims.js`), the strap's loop (`band.js`), the hands' air and their room under the
  crystal, numerals reaching the track or the hour hand, the movement's room under the rotor and the glass, the
  strap against the case and its holes in the leather, the buckle against the strap. A part that fails to load is a
  warning too.
- **Other watches unchanged:** nothing in `site/watch3d/kit/`, another watch's folder, `site/watch3d.js`,
  `site/watch3d/flat.js` or `tools/` differs from main. The GMT's six views still exit 0 with its usual counts, and
  so do the Pembroke's.
- **Flat dials:** the still was baked with `tools/flat-stills.mjs` (3 hands, rates 43200 s, 3600 s, 60 s); the flat
  view shows this watch's own dial and hands under "Farer Resolute III".
- **Night:** with `&night=1` the numerals glow as outlines and the two strips glow; nothing else does.
- **Live:** the hands run on the reader's clock; a press on the back turns the rotor and uncovers the balance.
- **Size:** 5,149 lines in twelve files; `strap.js` is the largest at 1,291. One strap paints in 1.1 to 1.6 s.
- **Time:** about three hours and twenty minutes, 00:35 to 03:55 EST.

