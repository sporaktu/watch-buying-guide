# Tudor Royal 30 mm, all eight versions, by default ref. M2830A1A0-0002

One size of the Tudor Royal family. The part files are shared by the sizes and stand in `site/watch3d/families/tudor-royal/`; this folder holds
what is the 30's own: its measurements (`dims.js`; the dial, print, numerals and hands in `face.js`) and its versions (`models.js`). How the parts
are built, their wording and their finish are in the 40's notes (`site/watch3d/watches/tudor-royal-gold/NOTES.md`). Every figure's source is in
`research/watch3d/tudor-royal.md`.

## The versions

All eight that Tudor sells, by default M2830A1A0-0002, steel with the silver dial and gold bars. Silver, salmon and ivory with bars; light blue with Roman numerals; blue, brown, mother-of-pearl and burgundy with Roman numerals and diamonds.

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

The maker's fronts of this size are at 28.99 px a mm; the three sizes are not drawn at one scale.

- No date: a bar or a numeral at every hour, and nothing cut into the dial.
- Case, bezel, bracelet and clasp are read off the maker's pictures of this size. The bracelet goes from 17.85 to 11.55 mm and has 9 steel links
  above and 7 below the case, as in the maker's picture of the open watch.

## What is estimated

- The heights are the 40's times 8.7 / 11.4, and so are the back's rings: no picture of this size's back or side was found.
- 35.8 mm from end to end is one magazine's figure; the maker gives none. The model is within half a millimetre of it.

## On the wrist

`tools/wrist-depth.mjs` passes at 160, 193 and 215 mm: nothing lies deeper than 0.25 mm in the skin (limit 0.29). The bracelet carries the watch,
and the back stands clear of the skin by 0.2 mm at 160 mm and 1.5 mm at 215 mm.

## The stones

- Bezel: 62 stones with one at 12, counted on all three of Tudor's fronts with diamond bezels. Centres on a circle of 14.01 mm, each stone
  0.592 mm in radius. Dial: eight settings 1.22 mm wide, 9.76 mm from the middle. Heights and the depth of the channel are estimated.
- Beside Tudor's pictures the channel's floor is dark grey where theirs is black, and small gaps are left between the stones. In the studio
  light the dial's settings look dark when they are seen at an angle; in the display case they sparkle.
