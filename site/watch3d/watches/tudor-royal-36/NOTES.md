# Tudor Royal 36 mm, all nine versions, by default ref. M2836C1A0-0104

One size of the Tudor Royal family. The part files are shared by the sizes and stand in `site/watch3d/families/tudor-royal/`; this folder holds
what is the 36's own: its measurements (`dims.js`; the dial, print, numerals and hands in `face.js`) and its versions (`models.js`). How the parts
are built, their wording and their finish are in the 40's notes (`site/watch3d/watches/tudor-royal-gold/NOTES.md`). Every figure's source is in
`research/watch3d/tudor-royal.md`.

## The versions

All nine that Tudor sells, by default M2836C1A0-0104, steel with the silver dial and gold Roman numerals. Black, silver, salmon and champagne with Roman numerals; blue, green, light blue and brown with bars; ivory with Roman numerals and diamonds.

| Unit | Parts | Changes with |
|---|---|---|
| once | case, back, crystal | never |
| face | dial | dial |
| hands | hands | the dial's metal and lume |
| ring | bezel, crown | bezel, metal |
| band | bracelet, clasp | metal |

Two bezels: the notched one, and in steel a smooth one set with 62 round diamonds (`gem-bezel.js`). The dials with diamonds have eight square
settings turned to the centre (`diamonds.js`). The stones and their light are the kit's (`site/watch3d/kit/gems.js`), shared with the Datejust.

## What is this size's own

The maker's fronts of this size are at 28.04 px a mm; the three sizes are not drawn at one scale.

- Date at 3 and no day. With bars the date takes the bar's place and only the lume dot is left; with numerals it takes the III's.
- Case, bezel, bracelet and clasp are read off the maker's pictures of this size, not scaled from the 40. The bracelet is nearly as wide at the
  clasp as the 40's (15.85 mm) and its shield on the clasp is a quarter bigger.
- The case back is the one of the three that has been photographed: the back of the steel 36.

## What is estimated

- The heights are the 40's times 9.7 / 11.4. No picture of this size is sharp enough to split the thickness anew.
- The number of links: no picture shows the whole bracelet, so it has the 40's 8 steel links above the case and 6 below.

## On the wrist

`tools/wrist-depth.mjs` passes at 160, 193 and 215 mm: nothing lies deeper than 0.25 mm in the skin (limit 0.29). From 193 mm up the bracelet
carries the watch and the back begins to lift.

## The stones

- Bezel: 62 stones with one at 12, counted on all three of Tudor's fronts with diamond bezels. Centres on a circle of 16.73 mm, each stone
  0.71 mm in radius. Dial: eight settings 1.47 mm wide, 11.735 mm from the middle. Heights and the depth of the channel are estimated.
- Beside Tudor's pictures the channel's floor is dark grey where theirs is black, and small gaps are left between the stones. In the studio
  light the dial's settings look dark when they are seen at an angle; in the display case they sparkle.
