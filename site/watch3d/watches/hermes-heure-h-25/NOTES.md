# Hermès Heure H Small, eight versions, by default ref. W403486WW00

One size of the Heure H family (Mini 21, Small 25, Medium 30, Large 34). The part files are shared and stand in `site/watch3d/families/heure-h/`;
each watch folder holds its own measurements (`dims.js`) and versions (`models.js`). Where every figure comes from is in
`research/watch3d/hermes-heure-h.md`.

## Which watch

The current quartz Heure H without stones: 23 watches in four sizes, and three double tour straps that Hermès sells apart from the watch.
The maker's shop pages did not open. The facts come from archived copies of them, the maker's own front pictures, dealers and search text.

## What differs from the task

- No complete watch on a double tour strap was found, so the double tours are the maker's separate straps, each under its own reference.
- The maker calls the Small 25 mm "lug to lug" and 21 mm wide. On its own front picture a 21 mm body stands about 29 mm tall and the feet span
  about 24 mm, and dealers who measured one agree. The model follows the picture.

## What is modelled

| Unit | Parts | Changes with |
|---|---|---|
| once | back, crystal | never |
| shell | case, crown | metal |
| face | dial, raised line, numerals | metal |
| hands | hands | metal, and the pin's color on the bracelet |
| band | strap and buckle, or bracelet and clasp | strap, metal |

- The strap is wider than the gap between the feet of the H, so it passes behind them: each foot is cut away underneath.
- The double tour is one long piece. It goes once round, passes the case on the 9 o'clock side and crosses itself once under the wrist.
- The bracelet has three columns of polished cushions, 29 links on the Small and 36 on the Mini.

## Wording on the watch

Dial: HERMÈS, PARIS, SWISS MADE. Buckle: HERMÈS on the front rail. The case back is plain, because no picture of it could be found; two sources
describe an engraving in words, and they do not agree.

## Behaviour

Hours and minutes; the Large also has a seconds hand. Nothing glows at night, so nothing is tagged as lume.

## Tricks, stated

- The front plate mirrors a drawn room (`rooms.js`) with one soft grey band, so that a flat polished face never goes black.
- The leather's grain is a drawn tile that repeats every 22 mm: soft cushions in sloping rows for the pressed leather, fine noise for the smooth one.
- The lines of print are drawn a little heavier than their outlines, so that they carry as much ink as on the maker's pictures.
- The crystal reflects about a third of what the kit's does (0.07 and 0.025). A flat glass mirrors one direction across its whole face, and at
  the kit's strength that veiled the white dial and its print in some tipped views.
- The flat picture is cut to the letter H (`about.flat.outline`).
- The long piece of a double tour also says how it lies laid out straight (`userData.straight`), which is what hangs in the open hand.

## Light

`about.light` unchanged. In the display case the front plate takes 1.35 times the light of the room in steel and 1.9 times in gold.

## Estimates

- All heights. One published thickness was found, 7 mm for the Medium; the other sizes follow from it.
- The case back, the lining, the hidden bar the short piece folds round, the way the second turn passes the case.
- The bracelet's number of links and its clasp: no picture shows either.

## Measures

1,260 lines in the family and its four folders. Small: 190,954 triangles and 54 draw calls on leather, 405,410 and 39 on the bracelet,
311,674 and 54 on the double tour. No warnings.

## Checks

- Shapes, strap path, numerals, buckle and bracelet: node checks on all sizes, each seen to fail on wrong figures.
- On the wrist, in node: nine bands on both arms, 125 to 215 mm. Nothing deeper than 0.28 mm in the skin (limit 0.29).
- In the open hand and on the wrist, in the browser: every kind of band, both arms, 125 to 215 mm, all within the limits.
- Sleeves: 400 fits over the four sizes, none touching, nearest 0.37 mm.
- The front plate's darkest tone is 134 to 135 where the maker's is 147, at the same height.

## Known faults

- A double tour holds the back 0.7 to 0.9 mm off the skin, because the second turn lies under it.
- In the studio light the leather above the case looks paler and pinker than on the maker's pictures. In the display case it does not.
- Seen from well below in the studio light, the dial still pales a little.
- On a 125 mm wrist the straps are drawn at about six tenths of their length, so the stitches stand closer together.
