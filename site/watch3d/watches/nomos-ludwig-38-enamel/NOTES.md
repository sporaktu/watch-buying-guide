# NOMOS Glashütte Ludwig 38 enamel white, ref. 236: notes on the 3D model

Built 22 December 2026 by Claude Opus 5.6. Sources, measurements and what could not be found are in
`research/watch3d/nomos-ludwig-38-enamel.md`; every shared figure is in `dims.js` with its mark.

Open it with `?dial=nomos-glashutte-ludwig-38-enamel-white&full=1`, the glass back with `&ref=237`.

## Which watch

Ref. 236: polished steel, 37.5 mm across, 6.7 mm thick, 47.5 mm lug to lug, glossy white dial, tempered blue hands, hand-wound DUW 4001,
closed steel back, on the brown 19 mm Horween Shell Cordovan strap. The options panel also has ref. 237, the same watch with a sapphire back
(6.8 mm), where the movement is built as separate parts. The model opens on 236.

## What differs from the task

- "Enamel" is the maker's colour name. Time and Watches describes the dial in this colour as a high-gloss lacquer; NOMOS does not say it is fired
  enamel. The dial is modelled as a deep white lacquer.
- Ref. 236 has a closed steel back, so its movement cannot be seen. The glass back is ref. 237, offered as the second choice.
- The maker also sells the watch on a steel bracelet. Its only picture is 150 pixels wide, so no link could be measured, and it was not built.
- The maker's own pictures of the watch disagree about the seconds dial by 0.57 mm. The model follows the pictures that agree with a worn watch
  and with the movement's fourth wheel, not the straight front picture (the research file has the figures).

## Wording on the watch

| Where | Text |
| --- | --- |
| Dial | NOMOS / GLASHÜTTE; MADE IN GERMANY under the minute track |
| Crown | NOMOS |
| Back, 236 | NOMOS / GLASHÜTTE; LUDWIG 5027 |
| Back, 237 | LUDWIG 7295 |
| Movement | 17 RUBINE; DUW 4001 / Nº 17394 / NOMOS GLASHÜTTE / DEUTSCHE UHRENWERKE; MADE IN GERMANY |
| Buckle | NOMOS |

The numbers are those of the watches in the maker's pictures. All letters are drawn from their own outlines in `lettering.js`. The strap's inner
stamp shows only in part in one picture and cannot be read, so the lining is plain.

## Strap

Brown shell cordovan, 19 mm at the lugs and 16.4 at the buckle, in two pieces, with one row of brown thread, six punched holes, two loops and a
polished pin buckle, NOMOS on its front bar with the tops of the letters away from the strap. Where it runs, how thick it is and where everything
sits is `band.js`, which checks itself (the case, the loops, the tip, the hole in use, and that the strap stays within 0.2 mm of the rigid
buckle; the last was seen to fail with a frame made too long). The leather is `strap.js`, the buckle `buckle.js`.

Most figures are read off the maker's picture of this strap lying flat. That one is the 18 mm strap, so its buckle's figures are scaled by 1.033.
The folds at the lugs come from the side-on picture, and the hole in use, the first, from a press picture of the watch on a wrist. There the hole
sits 2.5 mm from the front bar; in the model it is 3.6. The leather's crackle, scales about 0.15 mm across, is in the maker's close-up and shows
only from near by.

## Lume

None. Nothing on the watch glows, so the night view shows only its outline.

## Tricks, stated

- **Polished steel** mirrors a mostly empty room, and faces turned from every lamp would go black. Their darkest reflections are lifted to a grey
  (`lifted()` in `finish.js`); brighter ones are untouched. The two backs are nearly flat mirrors that show one spot of the room, so theirs are
  lifted further, towards the bright backs in the maker's pictures.
- **The dial's shine** is held back at low angles. A real gloss lacquer turns into a mirror there, and in this light that hid the print, which the
  maker's own low pictures still show.
- **The bezel's inner wall** mirrors the minute track. The strokes in the narrow lip above it are painted, so they do not move with the view.
- **The engraved letters** are thin floors with a tone of their own, not cut into the steel.

## Estimates

Read off pictures of the watch: 22 crown teeth, the bezel's rings from 16.92 to 17.46 mm, the back's seam at 15.62 and 15.48 mm, the crown boss,
and the size and place of every engraving. Not measurable in any picture, so estimated: how far the lugs' faces swell (0.02 mm), the radius of
the crown teeth's crests (0.18), how deep the spring bars' ends sit, and the depth of the glass back's inner wall. The lugs' profile is read
from the maker's side-on picture of refs 234 and 235, which have the same case.

## Known faults

- The stitches on the strap's lining have no holes, and a few stitch holes on the outside have a small pale glint beside them.
- The plain drawn dial, which shows only where neither the 3D model nor its still picture can, says IV at 4 where the watch has IIII, and has a
  line at 6 where the watch has none. Both come from drawing code all the site's dials share, which a watch's pull request may not change.
