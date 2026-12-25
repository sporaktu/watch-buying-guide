# Hermès Cape Cod, Small 31 mm: the main notes of the range

Four sizes, one line in the list. The part files are shared and stand in `site/watch3d/families/cape-cod/`; each size's folder holds its own
measurements (`dims.js`) and versions (`models.js`). What is here about shapes and finish goes for all sizes; the notes of the Mini
(`cape-cod-27`), the Large (`cape-cod-37`) and the 41 mm (`cape-cod-41`) say what is theirs. Every figure's source is in
`research/watch3d/cape-cod.md`.

## Which watch

The Small model in steel with the opaline silvered dial, quartz, 31 mm by Hermès's count and 23 mm wide. By default W040243WW00, on the long
double tour strap in orange Swift calfskin. Fourteen versions:

| Reference | Dial | Strap |
|---|---|---|
| W040243WW00, W040246WW00, W040233WW00 | silvered | double tour: orange Swift, étoupe Swift, natural Barenia |
| W400554WW00, W056582WW00, W055623WW00 | silvered | double tour: gold Epsom, black, navy |
| W059608WW00 | pink lacquer stamped with the anchor chain, no numerals | double tour, glycine Athena calfskin |
| W040242WW00, W040245WW00, W040232WW00, W040231WW00 | silvered | single tour: orange Swift, étoupe Swift, natural Barenia, black Epsom |
| W403297WW00 | lined silver with four raised numerals | single tour, rose sakura Swift |
| W403520WW00 | silvered | steel bracelet |
| W060115WW00 | silvered with gold numerals | steel and gold bracelet, gold crown |

## What differs from the task

- The task has small and large sizes. Hermès sells four now: Mini 27, Small 31, Large 37 and 41 mm. All four are here.
- Hermès calls the Small 31 mm "lug to lug". On its own pictures, scaled by its 23 mm width, it is 33.1 mm from tip to tip. The model follows
  the pictures.
- hermes.com refused to be read. Its facts come from copies of its pages in the Internet Archive.

## How it was built

Every shape is made from numbers in code; no picture is laid on the model. The case was measured on Hermès's front picture (27.68 px a mm),
and its heights by solving the camera of two more, a side and a three-quarter back.

| Unit | Parts | Changes with |
|---|---|---|
| case | case, crown | the metal |
| back | back, or window and movement | the metal, quartz or automatic |
| crystal | crystal | quartz or automatic, whose cases differ in height |
| face | dial | the dial |
| hands | hands | the dial |
| band | strap and buckle, folding clasp, or bracelet and clasp | the strap, once or twice round, the clasp |

## What is modelled

- **Case.** Two round rails from lug tip to lug tip, arched along the watch, with a square body between them, as a link of anchor chain. The
  lugs grow out of the body under the rails. A flank bulges out below each rail. Two faceted stubs reach over the strap's ends, and a steel bar
  crosses between each pair of lugs. The crown is ribbed all round, with an H on its domed end.
- **Dial.** The outlines of the twelve numerals, traced from Hermès's picture, with a thin plate of brushed gray metal in each. A polished wall
  goes up to the crystal and mirrors the dial's edge, as in the picture. No date and no seconds hand: the Small has neither.
- **Hands.** Polished batons with a flat top and sloping flanks, on a thin neck.
- **Back.** A brushed plate with four slotted screws. In it, sunk, the round emblem with its relief: a carriage, horse and groom on a rope bar,
  an H in a round frame, winged staffs and scrolls inside a ribbed border.
- **Strap.** Two pieces of padded leather over a tan lining with painted edges, real holes, and every stitch as a body of its own on both faces.
  The leather has its own grain: fine Swift, smooth Barenia with its uneven tone, pressed Epsom, goatskin, alligator.
- **Double tour.** The long piece hangs from the bar at 6. It goes under the wrist, up the 12 o'clock side, over the top beside the case on the
  9 o'clock side, down the 6 o'clock side and into the buckle on the short piece. It really goes round twice, as one path.
- **Buckle.** A bent frame with a tongue, a pin and two leather keepers.
- **Bracelet.** Five rows of rounded links, the rows between them half a link further on.

- **Pink lacquer dial (W059608WW00).** Horizontal ridges over the whole field and the anchor chain's two links in ridges that follow their
  outline, one over the other, drawn from Hermès's straight front. HERMÈS PARIS stands at upper left, SWISS MADE at lower left. The hands are
  plain steel without a fill.

## Wording on the watch

| Where | Text | Read from |
|---|---|---|
| Dial | HERMÈS, PARIS, SWISS MADE | Hermès's front pictures |
| Crown | H | Hermès's side and back pictures |
| Back | the emblem with its H, no words | Hermès's pictures of the back |
| Buckle | HERMÈS | Hermès's picture of the double tour |

Left plain, because no picture can be read: the pressed square and a faint line of print on the strap's lining, the smallest lines in the
back's emblem, and the bracelet clasp's signature, which dealers mention and nobody shows. Older watches have reference and serial numbers on
the back; Hermès's present pictures show none.

## Straps

Colors are read off Hermès's pictures of each reference, off the lit middle of the leather, and stand in
`site/watch3d/families/cape-cod/leathers.js`. Barenia, étoupe and gold Epsom have pale thread; the others are sewn in their own color.

## Behaviour

The hands show the time; there is nothing to press. Versions change under Configure without loading the page again.

## Lume

None. Hermès names no luminous material on this size, and the watch stays dark at night.

## Tricks, stated

- The black outlines and the words are painted on the dial's plate. The numerals' gray is a separate thin plate, so that it catches light.
- The mirror image of the dial's edge in the wall round it is painted.
- The strap's holes are real holes, not dark spots.
- The crystal only adds what it mirrors, so it cannot veil the dial.

## Light

The case is all polished steel. In the kit's studio, a dark room with a few lamps, it came out nearly black, while Hermès's pictures show it
light with thin dark lines. So the polished parts mirror a light room of their own (`rooms.js`). In the display case, which is dark between its
lamps, they keep a gray floor and mirror a soft window straight ahead (`finish.js`).

## Estimates

- Everything marked [E] in `dims.js`: the crystal's height over the case, the dial's depth under it, the thickness of the leather, the
  bracelet's thickness.
- How deep the emblem's relief is. Its shapes are traced, its smallest figures simplified.
- The crown has 36 ribs, from their spacing in the front pictures.

## Known faults

- The bracelet turns away from the case a little early: its second joint stands 25.5 mm from the middle, against 25.9 above and 27.7 below on
  Hermès's picture. A little of the bar shows beside the lugs, which it does not there.
- Hermès's pictures show the back's emblem with finer lines than are modelled.

## Not done

- The buckle and the clasp do not open, and the strap cannot be changed by hand: Configure does that.
- The quartz movement is not modelled. The back is closed and nobody shows it.

## Measures

The front beside Hermès's W040244WW00 at 27.68 px a mm, both seen from far off: case edges within 0.3 mm (2.5%), lug height and crown within
the width of the line, numerals' widths within 1.9%. The print and the hub stand 0.3 mm lower on Hermès's picture, all by the same amount,
because its camera looks slightly down.

| Version | Triangles | Draw calls |
|---|---|---|
| Double tour (W040243WW00) | 677,530 | 62 |
| Single tour (W040232WW00) | 496,666 | 62 |
| Pink lacquer dial, double tour (W059608WW00) | 753,859 | 62 |
| Steel bracelet (W403520WW00) | 759,454 | 34 |

## Checks run on the finished watch

On an NVIDIA RTX 5090 in headless Chromium, window 1440 by 900 at scale 2, clock 10:08:30 on 26 November 2026, for all four sizes together.

- Strict six views, exit 0 and no warnings: W408339WW00, W408330WW00, W040243WW00, W040232WW00, W403520WW00, W043640WW00, W043651WW00,
  W044344WW00, W055453WW00, W408275WW00, W059608WW00, W056488WW00, W055461WW00. In the display case: W040243WW00, W043640WW00, W044344WW00,
  W408307WW00, W060115WW00, W408276WW00, W059608WW00, W056488WW00. At night: W040243WW00, W408275WW00, W056488WW00.
- Every one of the 48 versions was drawn from the front and at an angle and looked at, beside Hermès's own front picture where there is one.
- All 48 versions built in Node: no warning, nothing broken, `checkDims()` empty in all four sizes; the checks were seen to fail when a figure
  was changed on purpose.
- Every version put on in turn and back again, twice, two at once, and thrown away: right version each time, nothing left in memory.
- On the wrist (`tools/wrist-depth.mjs`): the feminine arm at 125 and 150 mm, the masculine one at 160, 193 and 215 mm. The deepest part of any
  strap, bracelet, buckle or back lies 0.27 mm in the skin; the limit is 0.29.
- In the hand (`tools/held-depth.mjs`), both views: passes for both tours, the bracelet, the folding clasps and the rubber; deepest 0.17 mm.
- Sleeves (`tools/cloth-check.mjs`): 550 over the four sizes, none through a watch.
- Phone mode (`quality=light`): six views of W040243WW00, W408275WW00, W059608WW00 and W056488WW00, exit 0 and no warnings. In WebKit with an iPhone 15 profile, a change
  of every choice in all four sizes (`tools/webkit-options-check.mjs`): passes.
- The flat dial of each size, and the still without WebGL: no message in the console.
- The GMT-Master II, for comparison: 736,705 triangles and 253 draw calls, as before this watch was built.

## Not checked

Firefox, a real phone, the frame rate, the date in another time zone. The model has not been held beside a real Cape Cod: everything rests on
photographs.
