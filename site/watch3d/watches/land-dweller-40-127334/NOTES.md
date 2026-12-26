# Rolex Land-Dweller 40, three metals, by default ref. 127334-0001

The notes of the whole family: how both sizes are built, lit and checked. What is the 36's own stands in `site/watch3d/watches/land-dweller-36-127234/NOTES.md`.
Sources, prices and measurements: `research/watch3d/land-dweller.md`.

## Which watch

- 127334-0001 in steel with a white gold bezel, 127335-0001 in Everose gold, 127336-0001 in platinum with the ice-blue dial. Each metal is sold with one dial.
- The parts are in `site/watch3d/families/land-dweller/`; this folder holds the 40's measurements (`dims.js`) and its versions (`models.js`).
- rolex.com refuses plain programs, so its pages were read as saved copies; its picture host answers.
- Left out, by the owner's rule on stones: 127385TBR-0003 and 127386TBR-0001 here, 127285TBR-0002 and 127286TBR-0001 in 36 mm.

## What differs from the task

- The watch has a Cyclops over the date. Every front Rolex shows has it, and Rolex's page names it.
- What looks like a first link inside the case's shoulders is the case: one piece whose top breaks and runs down at 12 and at 6. Only the three middle rows run into it, in a notch.
- No words stand round the glass of the back, only a toothed ring. What can be read there is on the movement.
- The case is 47.9 mm from end to end in Rolex's own picture; the press gives 46.5. The model follows the picture.
- The inside of the rim is plain. No picture shows an engraving there; the dots on Rolex's fronts are the minute marks, mirrored.

## How it was built

In one evening, about three hours: first the measurements, the drape and the light, then the parts, each beside Rolex's picture of it. Nearly all of it was measured on Rolex's own
pictures through their solved cameras.

## What is modelled

- **Case** (`case.js`): one satin piece with a polished chamfer along its whole length, polished flanks that run in to the band, the notch with its three pieces, the pin ends underneath.
- **Bezel** (`bezel.js`): 60 flutes, two flat faces each, cut to a zigzag inside over a polished funnel.
- **Crystal** (`crystal.js`, `families/datejust/lens.js`): flat sapphire with its ground edge, the Cyclops, the coronet etched at 6.
- **Dial** (`dial.js`): 111 raised cells over turned grooves, two stepped plain fields for the print, eight lumed batons, the open 6 and 9, the applied coronet, a framed window with its disc.
- **Hands** (`hands.js`): the seconds hand is blue on the platinum watch.
- **Bracelet** (`bracelet.js`): the Flat Jubilee as one chain of 23 outer links and the three polished rows between them, on one pin at every half link. Screws and plain pin ends sit where Rolex has them.
- **Clasp** (`clasp.js`): the hidden Crownclasp: the coronet on its plate, hinge, two blades and the cover under the links.
- **Back** (`back.js`): the satin shoulder, a ring of 144 cut teeth, the glass with its bevel on a gray seat.
- **Movement** (`movement.js`, outlines in `movement-shapes.js`): calibre 7135 as separate parts at their own heights. Bridges and rim with straight Côtes de Genève (30.9 degrees, 2.48 mm a
  stripe), the gold rotor with its three spokes and two windows on a ball bearing, the gold ratchet wheel, three steel wheels, the red reversing wheel, jewels in gold settings, the balance with its
  bridge, the Syloxi hairspring, and the Dynapulse escapement: two silicon distribution wheels, the transmission wheel and the lever. The two silicon wheels sit mostly under a bridge on the real
  watch too, so only a little of them shows.

## Wording on the watch

- Dial: ROLEX / OYSTER PERPETUAL / LAND-DWELLER; SUPERLATIVE CHRONOMETER / OFFICIALLY CERTIFIED; SWISS (coronet) MADE.
- Movement: PERPETUAL (coronet) CHRONOMETER on the rotor; ROLEX GENEVA SWISS, 7135 in its frame, THIRTY-NINE and 39 JEWELS on the bridge; SUPERLATIVE and ADJUSTED on the rim; SYLOXI on the hairspring.
- Crown: the coronet over one bar in steel, two dots in Everose, one dot in platinum.
- Left plain, because no picture confirms the words: the inside of the clasp, the inside of the rim, the hallmark on the gold and platinum cases. The numbers on the dealer's own watch are that watch's, not the model's.

## Straps

None. The bracelet is the only one Rolex sells on this watch.

## Behaviour

The seconds hand takes ten steps a second (5 Hz), the date changes at midnight. The balance swings, the escapement steps with it, and the rotor hangs down and swings when the watch is turned.
Nothing can be pressed.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Batons, 6, 9, hour and minute hands | `F.lume`, as the Datejust's | `#009ea7` | 0.5 | Rolex's own night layer: one flat colour, 0, 158, 167 |

The seconds hand and the coronet do not glow.

## Tricks, stated

- The Cyclops draws the dial a second time, enlarged and lifted. At a slant it moves the rim's inner wall outward by about 1 mm, so the bezel's hidden wall stands 1 mm further out than a real one, and a pale lining stands behind the rim.
- Rolex's side view adds up to 10.04 mm; its heights are scaled to the published 9.7.
- The flutes' tones, and the light the polished flanks and rows keep in the display case, are worked out by direction and by place on the watch. They are not reflections of that room.
- Behind every joint of the three rows stands a dark bar, so that no light comes through from the wrist's side.
- The band's first pin stands inside the case, half a link up its slope from the place where case and first link meet: the case's end counts as half a link. Every link has the same outline; the kit's `FOLLOW` is not used.

## Light

`about.light` is unchanged. The metals are the kit's `M.polished` and `M.satin` with rooms of this watch's own (`rooms.js`, `finish.js`) and the Datejust family's helpers. The flutes
carry this watch's own tone tables (`flutes.js`), read face by face on Rolex's front. Gold and platinum are fitted to the 127335's and 127336's fronts, which are the 127334's picture in another metal.

The date disc and the lume take the plate's light (`dial-light.js`): how much falls on them, never its colour. Lit as plain paint they went tan and cream under the wrist view's warm lamp, beside a dial that stayed white. The date lens mirrors its room without colour for the same reason. In the display case a white dial is lifted to the studio's light by day; there its cells read 246 of 255, where Rolex's picture has 246 to 247.

The brushing is the kit's own map of scratches, laid finer (a row is 0.011 mm) and with its darkest and palest lines held back.

The wrist view finds the case's end by itself: the case runs down past 18 mm from the middle, so no `userData.caseEnd` is set. The hand view needs nothing either.

## Estimates

The depth of the dial's cut (0.09), the height of the window's frame, the thickness of the hands, the date figures other than 2 and 8, how wide the clasp's inner blade is, how far the coronet stands off its plate, the depths below the movement's bridges, and how far the escapement's wheels turn at each beat.

## Known faults

- With the whole watch in view the brushing is fainter than on Rolex's picture: its lines differ by some 5 levels of 255 there, Rolex's by 16. Close up it is fine and even. `GRAIN` and `DEEPEST` in `finish.js` set it.
- The pale fans in the ice-blue dial's grooves are weaker than Rolex's.
- The etched coronet at 6 can hardly be seen.
- The small pin holes beside the clasp's coronet are not built.
- Seen straight from behind, the lamps of the display case turn the clasp's coronet a warm gold on the steel watch.
- The case's lower end, seen from the side in the display case, is about a third darker than on Rolex's picture.
- The balance bridge is pale, as in Rolex's still picture; in Rolex's film it is dark gray.

## Not done

The versions with diamonds, by the owner's rule. No engraving was made up where no picture shows one.

## Measures

| | 40 | 36 |
|---|---|---|
| Triangles, by version | 490,057 to 492,613 | 485,301 to 489,517 |
| Draw calls | 129 | 130 |
| Of these, the movement | 78,972 in 34 | 78,972 in 34 |
| Bracelet and clasp | about 155,000 in 11 | about 155,000 in 11 |
| Dial and hands, with the lens | about 36,000 in 30 | about 38,000 in 31 |

Textures: 34. First showing with an empty shader cache: 4.8 s; 60 frames a second at 1440 x 900 x 2. The dial's canvas (4096) paints in 1.1 to 1.7 s.

## Checks run on the finished watch

All on the graphics card (ANGLE on an NVIDIA RTX 5090), in the display case unless said.

- Six views of all six versions with the strict tool: no warnings, no message in the console, the whole watch in every picture.
- Loop check: pass on both sizes. It was seen to fail with a wrong pitch.
- Wrist depth, all six versions, 160, 193 and 215 mm on the masculine arm, 125 and 150 mm on the feminine: at most 0.25 mm (the limit is 0.29).
- In the hand and case back views, all six versions: pass, the head at most 0.01 mm in, the band 0.05 mm; the skin gives 0.95 mm at most (the limit is 2).
- Changing the metal twice round on both sizes: the same picture and the same counts as a fresh load.
- Live for three seconds: balance, escapement, rotor and hands move as described.
- Flat dial, menus at 29 window sizes, the random choice, the Picks card in 3D, the data and share-page checks: pass.

## Not checked

Safari and phones. A graphics card weaker than the one above.
