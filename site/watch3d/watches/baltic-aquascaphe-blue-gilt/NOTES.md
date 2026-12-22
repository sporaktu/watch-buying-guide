# Baltic Aquascaphe Classic Blue Gilt: notes on the 3D model

Built on 22 December 2026 by Claude Opus 5.6. The figures and where they come from are in
`research/watch3d/baltic-aquascaphe-blue-gilt.md`; the ones two parts share are in `dims.js`, each with its mark.

## Which watch

Baltic Aquascaphe Classic Blue Gilt, as Baltic sells it today: 38 mm steel case, 39 mm over the bezel, 47 mm lug to lug, 13 mm high,
sunray blue dial with gilt print, sapphire bezel, Miyota 9039, on the beads-of-rice bracelet with the double push-button
clasp. Baltic sells it by name and gives no reference number. Its near namesakes (the Bronze Blue Gilt, the Black Gilt, the MK2
Blue, the Dual-Crown Blue, the Titanium Blue) are ruled out in the research file.

## What differs from the task

- 39 mm is over the bezel. The case itself is 38 mm.
- The bracelet is one of three ways it is sold (rubber strap, beads of rice, flat links). It is not the first one listed.
- The back is closed steel with an engraved diver, so there is no movement to build.

## How it was built

The lead (Claude Opus 5.6, extra-high effort) chose and measured the pictures and wrote `dims.js`, `glyphs.js`, `diver.js`,
`room.js`, `finish.js` and `index.js`. Three builders (Claude Opus 5.6) wrote the parts: case and back; bezel, dial and hands;
bracelet and clasp. Runners (Claude Haiku) searched, downloaded and took the baseline pictures.
`shapes.js` comes from the Doxa Sub 300 in this repo, with its helpers unchanged. Every shape and size is this watch's own.

## Wording on the watch

- Dial: `BALTIC` (the C ends in a small hook), `12`, `AQUASCAPHE`, `200M`. The foot of the dial carries nothing.
- Bezel: a triangle, `15`, `30`, `45`. Crown: `B`. Clasp: `BALTIC`.
- Back, clockwise from the top: `BALTIC WATCHES` • `STAINLESS STEEL` • `20ATM` and a small fish • `SAPPHIRE CRYSTAL` •
  `AQUASCAPHE` • `ASSEMBLED IN FRANCE` •.
- Not readable in any picture, so left plain: anything on the inside of the clasp.

## Behaviour

- The seconds hand steps eight times a second, as the Miyota 9039 does at 28,800 per hour.
- A press on the bezel's toothed edge turns it one minute (two of its 120 clicks) anticlockwise. A drag that starts on the edge takes
  it along, anticlockwise only. A drag that starts anywhere else turns the watch.
- There is no date. The crown does nothing.

## What is modelled

- **Case** (`case.js`): lugs brushed at 45 degrees on top and along the flanks, a hair-thin bright break between them, lug holes
  drilled right through, the round step the bezel sits on, spring bars, and the crown: 31 pointed teeth, a polished ring and a raised B
  on a grained disc.
- **Back** (`back.js`): brushed ring with Baltic's text, a paler middle field with the diver among 61 wavy lines, a polished rolled
  edge with six key slots.
- **Bezel** (`bezel.js`): 90 teeth, brushed top ring, glossy navy insert with the triangle, eight dots and figures, their gilt
  reflections in the insert's two edges, the brushed crystal seat, the black inner wall, and the domed crystal.
- **Dial and hands** (`dial.js`, `hands.js`): sunray plate, printed minute ring and text, eight gilt cups with raised lume, 3, 6 and 9
  cut through the plate to a lume plate below, the lume 12; bevelled steel hands with sunk lume.
- **Bracelet** (`bracelet.js`): 10 brushed edge links on each side toward 12 and 8 toward 6, five columns of polished beads, end
  links with pads, tongues and stubs, dark cores and small posts behind the gaps, pin holes and arrows on the removable links,
  quick-release bars.
- **Clasp** (`clasp.js`): bowed cover with polished bevels and BALTIC cut in it, six adjusting holes, push-buttons, hinge piece,
  folded blades, barrel and catch.

## Straps

Only the beads-of-rice bracelet. Baltic also sells the watch on a rubber strap (black or blue) and a flat-link bracelet; neither is built.

## Lume

| Part | Material | Glow, as given to the kit | Strength | Source |
|---|---|---|---|---|
| 12, dots, 3/6/9, hands | `F.lume` | `#7fca79` | 0.36 | Baltic's night picture of this watch |
| Bezel triangle, dots, figures | `F.lumeBezel` | `#7fca79` | 0.36 | the same picture |

The kit's glow adds light and yellow to the colour it is given; `#7fca79` comes out near Baltic's own middle value (see Measures).
The printed gilt (BALTIC, AQUASCAPHE 200M, the minute ring) does not glow, on the watch or here.

## Tricks, stated

- The dial's and the insert's blue are lit by four lamps of their own in the shader (`drawnLight` in `dial.js`), with the room's
  reflections on them almost off. So the sunray swings as the watch turns, but the blue cannot wash out to grey. The lamps follow
  the site's light, the night view and the wrist view.
- The dial sits higher than on the real watch, where the thick crystal lifts it to the eye.
- Beads, bevels, link sides and hands mirror small pale rooms drawn in `room.js`, because the site's studio turns them black.
- The engraving of the back is a tinted sheet of steel 0.004 mm above the face, with a dark edge and a bright lip.
- The gilt reflections in the insert's edges are drawn shapes. The real insert really mirrors them.
- The bezel is pressed and dragged on an unseen ring over its teeth.
- **Beads in the display case**: that room is dark with small lamps, and a bead's round top mirrored mostly the dark between them. There
  only, the beads get a broad soft light from in front, written into their material (`TENT` in `bracelet.js`).

## Light

`about.light`: unchanged. Seen in both of the site's lights and in the wrist view: the dial and the insert keep their blue in all three.

## Estimates

- **Depths under the crystal**: the lume plate 0.38 mm under the dial's face, the height of the hands, the crystal's inner face.
- **Bracelet**: the heights of the beads, the shallow curve of their wrist side, and how each half drapes. From the front the 12 o'clock
  half reaches about 2.7 mm further out than on Baltic's picture. A drape that reaches less would not leave the clasp level.
- **Clasp**: its bow, the walls' thickness, and all of the inside (blades, barrel, catch). No picture shows it open.
- **Case**: the edge breaks' widths, and the seat behind the end links.
- **Which way round the bracelet goes**: here the 10-link half is at 12 and the clasp's BALTIC end toward 6, as on Baltic's own
  three-quarter picture. aBlogtoWatch photographed a watch, with the older clasp, whose BALTIC end is at 12. It has quick-release bars and fits both ways.

## Known faults

- Baltic's pictures have a broad white glare on the crystal above the 12. Here it is a faint grey arc.
- In the display case the beads on the 6 o'clock half are darker from the front than on Baltic's picture: its middle brightness is 96 of 255 against 234 there (173 against 209 on the 12 o'clock half).
- The dark ends of the beads are a little heavier than on Baltic's pictures when seen from low down.
- The clasp's polished bevels look nearly satin in the original light. In the display case they are bright.
- In the display case faint streaks from the lamps cross the dial near 3 and 9.
- The upper edges of the dial's two bright fans are up to 18 of 255 darker than Baltic's.
- From closer than about 30 mm the ends of the beads show straight facets, and one key slot of the back has a small bright patch.

## Not done

- The rubber strap and the flat-link bracelet.
- The clasp does not open, and the crown does not unscrew.

## Measures

Against Baltic's own pictures, each brought to one scale:

| What | How close the model comes |
| --- | --- |
| Front from 180 mm: half-widths at nine heights, crown included | within 3% |
| Crystal's outline below its top, 8 to 14 mm out (0.10 to 1.11 mm on the picture) | within 0.12 mm |
| Dial blue at 95 points, front, original light | 6 of 255 off in the middle case, 14 at nine in ten, 26 at most |
| Insert blue, the same way | 2, 8 and 9 of 255 |
| Night glow inside the shapes: Baltic's picture (129,224,115) | (129,223,116) |
| Counts: links on each half, bezel teeth, crown teeth | 10 and 8, 90, 31: the same |

The bracelet is 146.2 mm round. No joint bends more than 12.8 degrees.

## Checks run on the finished watch

On an NVIDIA RTX 5090 in Chromium without a window, 1440 by 900, the clock at 10:08:30, after merging `main`:

- The six views in the original light, in the display case and at night, strict: 666,320 triangles, 83 draw calls, no warnings.
- The GMT-Master II's six views: the same 736,705 triangles and 253 draw calls as before this watch.
- `checkDims()` and `tools/watch3d-loopcheck.mjs`: nothing fails. Both were seen to fail with a wrong figure.
- The bezel by real pointer events: seven of seven. The page's console and the flat dial's: clean.
- The wrist view from its stops and at dusk, and the W key.
- `node tools/data.mjs --check` and `node tools/embeds.mjs --check`.

## Not checked

- Frame rate, Firefox, Safari, a phone, and any other graphics card.
- The watch itself. Everything here comes from pictures.
