# Sinn 556 I: notes on the 3D model

Built by Claude Opus 5.6 on branch `sporaktu/sinn-556`. Research, every source and every figure's mark:
`research/watch3d/sinn-556-i.md`. The numbers the parts use: `dims.js` (head) and `band.js` (bracelet).

## Which watch

- Sinn 556 I, ref. 556.010: glossy black dial, white batons, date at 3, 38.5 mm satinised steel, glass back, on Sinn's
  solid H-link bracelet BMT356.001.004 with the Quick Adjust folding clasp.
- sinn.de turns plain requests away with a bot check; its pages and pictures were read in Orca's built-in browser.

## What differs from the task

- The task said a matt dial. Sinn says "Glossy black dial"; the matt one is the 556 A's. Built glossy.
- The task said SW200-1. Sinn's page now says SW200-2, while Sinn's own picture of the back shows a movement marked
  SW200-1. The model follows the picture.

## How it was built

- One model did all of it after a pause for an overheating PC: the second dispatch asked for no helpers. Before the pause
  cheap runners did the web searches and picture downloads.
- Shapes were checked with a small previewer that needs no browser, and laid over Sinn's front, side and back pictures.
- Nothing in `site/watch3d/kit/` was changed.

## What is modelled

- **Case:** flank, lugs with their sloping tops and drilled holes, crown guards with the pocket cut for the crown, the
  stepped lower ring. Satin all over.
- **Bezel:** fixed; a flat ring and an outer slope, both satin round the watch.
- **Crown:** 24 pointed teeth, a satin domed end with Sinn's raised S, traced from Sinn's side picture.
- **Dial:** gloss black, 60 minute marks, 12 hour blocks (the one at 3 shortened), a bevelled date window with a black disc.
- **Hands:** white hour and minute hands with black shafts and hubs; a white seconds hand with a black tail.
- **Back:** domed satin ring, six key slots, engraved lettering cut as grooves, sapphire window.
- **Movement:** real parts: main plate, sunray plates, balance cock, regulator and stud, shock setting, gilt three-arm
  balance with its spring, self-winding bridge with both reversing wheels, blued screws, ball bearing, and Sinn's rotor
  with Geneva stripes, black script and heavy brushed rim.
- **Bracelet:** end links, five H links and six domed centre pieces in each half, hex-socket screws in the sides, 20 mm
  at the lugs and 18 at the clasp. Every link is one solid shape with its edges rolled over.
- **Clasp:** closed; bowed cover with side walls, a round button on each side, and the blades and sliding rack folded
  under it.

## Wording on the watch

- Dial: Sinn (script), AUTOMATIK, Made in, Germany. Crown: S. Rotor: Sinn (script).
- Back: Sinn (script), EDELSTAHL, WASSERDICHT, 20 BAR, AUTOMATIK, 556.25000 (the number on Sinn's own picture).
  Sinn's side picture shows a back engraved in another order (20 BAR stands next to the crown, on the 6 o'clock side). The
  model follows the back picture, the only one that shows the whole ring.
- Movement, beside the balance: SW200-1 and, in gold, DM18.2/166. The balance hides the tops of that line's last two
  figures on the only picture, so either could be an 8.
- **Clasp cover: left plain.** Every picture found shows this clasp open. An older Sinn clasp says "Sinn" there.

## Straps

One: the H-link bracelet the owner asked for. Sinn's page shows the watch on black cowhide first and offers a five-row fine
link bracelet (BMT356.001.002) and 37 straps; none of those is built.

## Behaviour

- Local time, eight beats a second, the day of the month in the window.
- The balance beats and the rotor hangs toward the ground as the watch is turned. Pressing the back or the movement gives
  the rotor a push.
- The bezel is fixed and the clasp does not open.

## Lume

| Part | Material | Colour | Strength | Source |
| --- | --- | --- | --- | --- |
| Hour markers | F.lume | green, `#1fd88f` | 0.42 | Sinn's night picture, Teddy Baldassarre's |
| Hour and minute hands | F.lume | the same | 0.42 | the same |

Minute marks, lettering, date and seconds hand do not glow. The strength is under a half because at 1 the glow and its halo
clip on the screen and the green turns cyan.

## Tricks, stated

- The steel ring round the dial has the marks' reflections painted on it, and short white bars stand for the hour markers
  seen in the crystal's edge.
- Dark sheets inside the bracelet's joints stop daylight showing between links.
- The case back's engraving is a thin skin over the ring whose surface is tilted to look cut; the ring itself is smooth.
- The half of the movement under the rotor is plain plate.
- Satin steel (`F.steel` in `finish.js`) is the kit's `BrushedMaterial` with this watch's own finer lines and a slightly
  warmer grey. The kit's own grain looked too coarse beside photographs of the real watch.
- The gaps round the centre pieces are darkened by hand: the lamps do not know that they are a quarter of a millimetre wide.
- The room's reflection in the crystal (`coated` in `finish.js`, front and back) and in the dial's lacquer (`F.dial`) is
  turned down by hand, so the dial stays black as the watch turns.

## Light

Unchanged. No sparkle tag: in the display-case light the default choice (sharp room for the smooth parts) looks right.

## Estimates

- Every height inside the case and in the movement.
- Width at the clasp (18), the clasp's size (42 x 20.2 x 3.2) and its bow: proportions of a diagram, perhaps 1 mm out.
- Links in each half (5): counted on the clasp diagram, which may cut the bracelet short.
- The slope at which the bracelet leaves the lugs (28 degrees). The first centre piece turns about the spring bar, as in
  Sinn's side picture.

## Known faults

- The outside of the clasp cover is plain because no picture of it was found.
- The last two figures of the gold movement number are a reading of half-hidden digits.
- The end link's cut-out follows real photographs (about 4 mm deep). Sinn's own front picture shows it far shallower.
- The marks' reflections on the steel ring are painted, so they do not shift as the watch turns.

## Not done

Other 556 versions, other straps, an opening clasp, the setting positions of the crown.

## Measures

- Bracelet: 193 mm round, five links and six centre pieces a half, two joints a pitch (3.0 and 6.9 mm apart), largest turn
  12.7 degrees, clasp level under the wrist.
- Front view against Sinn's own front picture, each length as a share of the 12-to-6 marker span:

| What | Off by |
| --- | --- |
| Hour markers at 12, 1 and 10: length | 0.2 to 1.6% |
| Hour markers at 1, 3 and 10: inner end | 0.3 to 0.6% |
| Minute mark: length, inner end | 1.4%, 0.6% |
| Sinn script: width, height, foot | 0.1%, 2.3%, 0.1% |
| AUTOMATIK: width, distance from the centre | 1.2%, 1.0% |
| AUTOMATIK: letter height | 4.8%, under one pixel of Sinn's picture |
| Case and lugs, half width at 11 heights, 6 to 20 mm off centre | 0.1 to 1.2% |

## Checks run

CHECKS

## Not checked

A phone, Firefox and Safari; frame rate.
