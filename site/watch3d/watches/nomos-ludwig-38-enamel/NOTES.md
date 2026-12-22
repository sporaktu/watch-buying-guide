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

## How it was built

In an hour and a half on 22 December 2026, 12:46 to about 14:25. Claude Opus 5.6 led it: research figures, dimensions, lettering, the part
contract, dial, hands, every review and the last corrections to all parts. Three builders on the same model worked side by side: strap and buckle
(45 minutes), case, crown, bezel and backs (28), movement (50). Runners on a smaller model fetched the pictures and looked up the beat.

## What is modelled

- **Case**: a bowl-shaped mid-case, four slab lugs curving down with their spring-bar holes bored through, a round boss under the crown, the
  spring bars. **Crown** with 22 teeth and NOMOS across its domed face. **Bezel**: one smooth polished shoulder, the lip that mirrors the minute
  track, the speckled seat and the sapphire standing a little proud.
- **Back**: closed and slightly domed with its engravings (236), or a ring round a sapphire (237).
- **Movement** (237): the DUW 4001 from separate parts, laid out from the maker's straight-on picture of it: ribbed bridge and balance cock with
  polished bevels, ratchet and crown wheel with the click, blue screws, set jewels, gold lettering, and a beating balance with its blue hairspring.
- **Dial**: flat gloss white with a sunk seconds dial over a soft step, black print standing a hair above it. **Hands**: thin blue bars with a
  ridge along the middle, stepped hubs and a steel pin.
- **Strap and buckle**: see below.

## Wording on the watch

| Where | Text |
| --- | --- |
| Dial | NOMOS / GLASHÜTTE; MADE IN GERMANY under the minute track |
| Crown | NOMOS |
| Back, 236 | NOMOS / GLASHÜTTE; LUDWIG 5027 |
| Back, 237 | LUDWIG 7295 |
| Movement | 17 RUBINE; DUW 4001 / Nº 17394 / NOMOS GLASHÜTTE / DEUTSCHE UHRENWERKE; MADE IN GERMANY |
| Buckle | NOMOS |

The numbers are those of the watches in the maker's pictures. All letters are drawn from their own outlines in `lettering.js`. The strap's
lining is stamped, but the maker's two back pictures show only an N and pieces of other letters, so the lining is plain.

## Strap

Brown shell cordovan, 19 mm at the lugs and 16.4 at the buckle, in two pieces, with one row of brown thread, six punched holes, two loops and a
polished pin buckle, NOMOS on its front bar with the tops of the letters away from the strap. Where it runs, how thick it is and where everything
sits is `band.js`, which checks itself (the case, the loops, the tip, the hole in use, and that the strap stays within 0.2 mm of the rigid
buckle; the last was seen to fail with a frame made too long). The leather is `strap.js`, the buckle `buckle.js`.

Most figures are read off the maker's picture of this strap lying flat. That one is the 18 mm strap, so its buckle's figures are scaled by 1.033.
The folds at the lugs come from the side-on picture, and the hole in use, the first, from a press picture of the watch on a wrist. There the hole
sits 2.5 mm from the front bar; in the model it is 3.6. The lining's reddish brown is
sampled from the back pictures of both 236 and 237. The leather's crackle, scales about 0.15 mm across, is in the maker's close-up and shows
only from near by.

## Behaviour

The hands follow the reader's clock. The small seconds hand makes six steps a second, the beat press articles give for the DUW 4001 (21,600 an
hour; the maker states none). On ref. 237 the balance swings at that rate. There is no date and nothing on the watch can be pressed. The options panel swaps the backs; what the
old back used is freed.

## Lume

None. Nothing on the watch glows, so the night view shows only its outline.

## Tricks, stated

- **Polished steel** mirrors a mostly empty room, and faces turned from every lamp would go black. Their darkest reflections are lifted to a grey
  (`lifted()` in `finish.js`); brighter ones are untouched. The two backs are nearly flat mirrors that show one spot of the room, so theirs are
  lifted further, towards the bright backs in the maker's pictures.
- **The dial's shine** is held back at low angles. A real gloss lacquer turns into a mirror there, and in this light that hid the print, which the
  maker's own low pictures still show. The print mirrors far less than the lacquer it lies on, so a lamp in the dial does not grey it.
- **The strap** gets some scattered light of its own (`scattered()` in `finish.js`), because the page's lamps left its lower half nearly black
  where the maker's is an even brown. It goes out at night, as the steel's lift does.
- **The movement's ribs** get much of their light and dark from fixed tones; the relief alone was too weak to read. In the display case its metal
  is lit a little more than the rest of the watch, as the maker's pictures have it bright.
- **The bezel's inner wall** mirrors the minute track. The strokes in the narrow lip above it are painted, so they do not move with the view.
- **The engraved letters** are thin floors with a tone of their own, not cut into the steel.

## Light

Unchanged: no `about.light`. The dial stays white in the studio light and in the display case.

## Estimates

Read off pictures of the watch: 22 crown teeth, the bezel's rings from 16.92 to 17.46 mm, the back's seam at 15.62 and 15.48 mm, the crown boss,
and the size and place of every engraving. Not measurable in any picture, so estimated: how far the lugs' faces swell (0.02 mm), the radius of
the crown teeth's crests (0.18), how deep the spring bars' ends sit, and the depth of the glass back's inner wall. The lugs' profile is read
from the maker's side-on picture of refs 234 and 235, which have the same case. In the movement: the depth of the wells, the height of the
hairspring and of the two case screws, and the tooth counts of the ratchet (56) and the crown wheel (42), each within one.

## Known faults

- From the front in the studio light, the strap's lining shows between the case and the strap at 6 paler than in the maker's picture (140 against
  47 in red, the same hue), and narrower: the strap hangs in a wide loop here, and one sees its far side with a lamp on it.
- From a three-quarter angle in the studio light the hands' hubs mirror a lamp and look pale blue, where the maker's stay dark.
- The stitches on the strap's lining have no holes, and a few stitch holes on the outside have a small pale glint beside them.
- The plain drawn dial, which shows only where neither the 3D model nor its still picture can, says IV at 4 where the watch has IIII, and has a
  line at 6 where the watch has none. Both come from drawing code all the site's dials share, which a watch's pull request may not change.

## Not done

- The maker's steel bracelet (see "What differs from the task") and the other straps it sells.
- The stamp on the strap's lining.

## Measures

2,275 lines in 16 files, 205 KB. In triangles and draw calls: ref. 236 624,750 and 63, ref. 237 729,578 and 101 (budget 850,000 and 300). Those
are totals for a drawn frame, shadows included. The parts themselves: case 76,832, crown 8,432, bezel 48,768, steel back 30,976, strap 119,396,
buckle 27,644, movement 93,372. Textures: 22 to 31, the largest the dial's at 4,096 pixels (120 a millimetre).

## Checks run on the finished watch

On ANGLE, NVIDIA GeForce RTX 5090, OpenGL ES 3.2, clock at 10:08:30 on 26 November 2026.

- The six views in the studio light, the display case, at night and with ref. 237, strict: no warnings, no console messages, no failed requests.
- `checkDims` and the strap's own checks for both references: nothing. Both were seen to fail when a figure was spoiled on purpose.
- Front view against the maker's straight front picture: 12 lengths within 2.1 per cent. The three that differ on purpose are named above.
- Hands against the clock, six steps a second counted on screen, three swaps to ref. 237 and back with nothing left in memory, and the balance
  swinging 270 degrees each way, six passes a second.
- Polished parts in all six views: none goes black.
- Wrist view: wearer, above, side and low light.
- Close-ups: dial, words, seconds dial, crown, lug, strap, buckle; the movement straight on and from two tipped angles in both lights.

## Not checked

Frame rate; Firefox, Safari and phones.
