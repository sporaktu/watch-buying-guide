# Damasko DK36/2: notes on the 3D model

Built by Claude Opus 5.6 on branch `sporaktu/damasko-dk36`. Research, every source and every figure's mark:
`research/watch3d/damasko-dk36-2.md`. The numbers the parts use: `dims.js` (head), `band.js` (bracelet), `glyphs.js`
(outlines of the print).

## Which watch

- Damasko DK36/2, art. SW10263.6: matt black dial with raised white lume, day and date, 40 mm of ice-hardened steel, on
  Damasko's own ice-hardened steel bracelet (SW10158) with the 35 mm clasp that adjusts by 10 mm (SW10388).
- Built from Damasko's product page, brochure and pictures, with Gnomon's photographs beside them. The case's side comes
  from Damasko's side picture of the DA37, the same case with another dial.

## What differs from the task

- The back is solid steel, so there is no movement to show.
- The dial has a day and a date below 3 o'clock, which the task did not mention.
- "Ice-hardened" names the steel's treatment. Its surface is bead-blasted: an even grey frost without brush lines.

## Wording on the watch

- Dial: D in its frame, DAMASKO, Manufaktur, Automatik, Made in, Germany. Day and date in English, as pictured.
- Crown: a raised D. Clasp cover: DAMASKO.
- Back: EDELSTAHL 60 HRC • NICKELFREI • STOSS-SICHER • (m) 100 mT • WD 10 BAR/100M; SCHMIERSTOFFZELLE • SAPHIRGLAS; MADE IN
  GERMANY; the emblem; DK36.2.0008, the number on Damasko's own picture.
- Left plain: the undersides of the end links, which carry small marks no picture shows clearly, and the clasp's blades.

## Straps

One: the steel bracelet. Not built: the fixed butterfly clasp, the submarine-steel bracelet, the leather strap.

## How it was built

One lead (research plan, dimensions, bracelet solver, finishes, bezel, assembly, review) and three builders at once: dial
and hands; case, crown and back; bracelet and clasp. Two cheap runners gathered the sources and the GMT's baseline. Started
12:26 on 22 December 2026; the first full round of checks passed at 13:52 the same day.

## What is modelled

- Head: fixed bezel, flat sapphire, steel ring round the dial, case with drilled lugs and crown guards, screwed crown with
  its V teeth, solid back with six key slots and cut lettering.
- Dial: a raised middle that steps down to the sunken minute scale; raised lume blocks and numerals; bevelled windows.
- Hands: polished steel with raised lume, each on its own pipe.
- Bracelet: 6 outer and 5 centre bars on the half at 12 o'clock, 7 and 7 on the half at 6; two screws in each outer bar;
  end links between the lugs. Clasp: cover, two pushers, the slot with its notches, blades folded inside.

## Behaviour

- Local time. The seconds hand steps 8 times a second (28,800 an hour). Day and date follow the local date.
- Nothing can be pressed. The clasp stays closed.

## Lume

| Part | Colour by day | Glow | Strength | Source |
|---|---|---|---|---|
| Hour blocks, wedge, 3, 6, 9, hour and minute hands | white `#eff2f0` | `#35e29c` | 0.27 | night photograph, brochure page 25 |

The sources disagree: Damasko's drawn night picture is cyan, Gnomon's photograph green, the brochure's photograph between
them. Minute scale, print, seconds hand, day and date stay dark.

## Tricks, stated

- The dial's paint is lifted 1.7 to 2.1 times over the sampled colour, because the stage shows dark paint too black.
- The crystal's reflections are capped, so that neither the room nor a lamp washes out the dial.
- The polished hands and the dial ring never fall below a share of the room's light (0.2 and 0.9), so that they do not turn
  black at some angles.
- The blasted grain is coarser than real blasting, or it would vanish at 30 mm.

## Light

Unchanged.

## Estimates

- Case heights: read from the DA37's side picture and scaled to the published 12.3 mm.
- Lume height 0.28 mm, window depth, the hands' crown and edges, the hub.
- Bracelet pitch 8.4 mm (readings from 7.5 to 8.4), the clasp's bow, its 3 degree tilt on the wrist. Damasko's pictures of
  the bracelet fit its 22 mm version; widths were scaled to 20 mm.
- Bar thickness: the maker says 3.6 mm and the model follows; the pictures read nearer 3.0.
- The clasp's slot has five places 2.5 mm apart, for the published 10 mm of adjustment; one picture seems to show a sixth.
- No taper: the pictures show none.

## Known faults

- BAR/100M on the back sits on its circle; on Damasko's picture it is about 0.5 mm further in.
- The maker's back is turned about 4 degrees in its case; here the key slots stand at 12, 2, 4, 6, 8 and 10.
- From behind, a dark strip about 0.35 mm wide shows between each end link and the first outer bars.
- The emblem's D on the back is evenly dark; the picture shows a light floor with dark walls.
- In the classic light the dial is a little blue, (22, 23, 28) where the maker's is a neutral (22, 22, 22) to (28, 28, 28).
- Closer than about 30 mm the blasted grain starts to look like leather.
- The hour hand's neck shows a faint crease at 30 mm.
- The clasp is tilted 3 degrees under the wrist; level, the first joint behind it would bend the wrong way.

## Not done

The other bracelets and the strap; an opening clasp; the setting of the crown.

## Measures

- 410,170 triangles, 55 draw calls, 35 geometries, 19 textures. The page shows the watch after 1.7 s.
- By part, shadows included: case and back about 150,000, bracelet and clasp 157,000, dial and hands 46,000, bezel and glass 56,000.
- 2,057 lines in 12 files.
- Front proportions against Damasko's front picture, both measured by the same script and set equal at the dial's edge: hour
  bars, wedge, cross and minute strokes, the case's edge and the crown's end, 13 lengths, all within 0.8 %.

## Checks run

On an RTX 5090 through ANGLE; the flat dial in software drawing.

- Strict six views in the classic light, the display-case light and at night: exit 0, no warnings.
- `checkDims()` empty, and seen to fail with the flank at 20.6. Loop check passes, and seen to fail with the clasp's tilt at 2.
- Clock: the frozen time, eighths of a second, local time, day and date on five dates.
- Wrist view from three sides and at dusk, and the W key. Flat dial with and without WebGL, console clean.
- GMT-Master II unchanged: 736,705 triangles, 253 draw calls.
- Dark steel: the script, whose limit was set for polished faces on another watch, still prints FAIL. In the display-case light
  it finds patches under 60 of 255 on the bars' round ends where they turn down into a joint (darkest 44), in the screw sockets
  (42) and in the hollow under the case (7 to 33). Seen up close, these are shade. The dial ring failed too and was mended.
- Close-ups, name=az,el,dist,x,y,z: dial=0,0,60,0,0,6 dialtilt=25,-40,60,0,0,6 logo=0,0,30,0,7,6 six=0,-10,30,0,-12,6
  days=5,-5,30,7,-2,6 bezel=-40,30,55,-10,10,6 crown=62,12,48,20,0,3 crownend=90,5,34,23,0,3 lug=35,30,55,12,18,2
  endlink=20,-40,55,0,-22,2 links=0,-60,60,0,-34,-14 screws=80,-10,45,9,-30,-16 claspside=70,-20,80,0,0,-47
  cover=180,0,75,0,0,-50 backtip=215,20,80,0,0,0 backlink=140,-20,90,8,8,0

## Not checked

Frame rate, Firefox, Safari, a phone, dragging with a real pointer.
