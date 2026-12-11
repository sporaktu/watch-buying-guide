# Farer Resolute III: notes on the 3D model

The Fable 5.2 build of this watch, on branch `sporaktu/farer-fable`, cut from `e408471` and merged up to main's
`7100452` (the night view). Built on 2026-12-11, started 00:35 EST. Research and every source:
`research/watch3d/farer-resolute-iii.md`.

## The watch

- Farer's Resolute III: the white-dial ("White Out") member of its 39 mm Three Hand Series III, launched October
  2025 and still the current generation. Farer gives it no reference number; the case back is engraved F3HD4-101.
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
  pictures, corrected the shared sizes where their measurements were better than mine, sent the movement and the
  strap back once each, assembled the watch and fixed what the assembled pictures showed.
- Cheaper agents did the web lookups, the picture downloads and the picture runs.
- Nothing in `site/watch3d/kit/` was changed. Outside this folder and the research file the branch adds one line to
  `site/watches.js` (this watch under the flat face "Stacked lume numerals", which was already drawn "after the
  Farer Resolute"), its flat-dial still in `site/watch3d/stills/`, and a release note.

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
- **Case back:** the polished plate with its bevel and shallow cone, four ears under the lug roots with four slotted
  screws, the engraving "F3HD4-101 • BRITISH DESIGN X SWISS MADE • SAPPHIRE GLASS • 316L ST/STL • 10ATM" read from
  the photograph of the white watch, and a sapphire window.
- **Movement (La Joux-Perret G101):** striped bridges, a frosted rim with steel screws, the gold balance with its
  spring, ruby and regulator, the winding wheel, the barrel and train under the rotor, and Farer's rotor: a half
  disc, radially brushed, with seven frosted patches and the copper print "FARER" and "24 TWENTY-FOUR JEWELS SWISS
  MADE".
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
the engraving and the movement are turned half a turn from Farer's picture, F3HD4-101 at lower left and the balance
in the lower half. With the watch held that way the rotor's heavy half falls over the balance and uncovers the half
of the movement Farer's picture hides. That half is built from The Naked Watchmaker's pictures of the G100, the
G101's sister, with its rotor off; its positions are good to about half a millimetre and its screws are plain
steel as Farer's are, not blued as the G100's.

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
- The back's cone and bevel, the depth of its window.
- The movement's heights, and every position in the half the rotor hides in Farer's picture.
- The strap: thickness (3.6 at the bars, 3.3, 2.3 at the tip), lengths (66 and 115), the holes' pitch, the keepers,
  the tip's shape, the size of the stamps.
- The buckle's profile seen from the side (the arms rise about 19° and the far bar falls 17°): the least certain
  figure on the watch.

## Sources

Farer's product, collection and strap pages; PynionTime, Monochrome, Fratello, Oracle of Time and Worn & Wound for
the launch, the thickness and the press pictures; The Naked Watchmaker for the G100. Addresses and what each gave
are in the research file.
