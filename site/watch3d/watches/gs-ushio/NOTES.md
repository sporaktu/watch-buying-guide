# Grand Seiko Ushio 300 Diver, SLGB023 and SLGB025: notes on the 3D model

Research, every source and every figure's mark: `research/watch3d/gs-ushio.md`. The numbers the parts use: `dims.js` (head)
and `band.js` (bracelet).

## Which watch

- Grand Seiko Evolution 9 Spring Drive U.F.A. Ushio 300 Diver: SLGB023 (blue, the default) and SLGB025 (green), 40.8 mm
  across, 12.9 thick, 48.5 lug to lug, High-Intensity Titanium, calibre 9RB1, on the titanium bracelet. Unveiled in April
  2026. Two versions of one watch, chosen under Configure.
- U.F.A. stands for Ultra Fine Accuracy, Grand Seiko's name for its Spring Drive calibres rated to 20 seconds a year. The
  dial says UFA.

## What differs from the task

- The task asked for the Ushio in Spring Drive and in mechanical form. **There is no mechanical Ushio.** The word appears on
  two of the maker's product pages, SLGB023 and SLGB025, and both are Spring Drive. So the two versions are the two colors.
- "UFB" is not a Grand Seiko term; it was read as U.F.A.
- The older, larger Ushio divers (SLGA015, SLGA023) are no longer on the maker's site and are not built.
- Not built: the blue and green 21 mm silicone straps one review mentions. The maker's strap page does not list them.

## What is modelled

- `dial.js` with `waves.js`: the sea-textured plate, sunk flange with its minute track, framed markers with lume beds,
  applied GS, raised print, power reserve gauge and its hand.
- `hands.js`: broad hour and minute hands with lume let in, the seconds hand with its round plot.
- `case.js`, `bezel.js`, `bracelet.js`, `clasp.js`: see the head of each file.
- `back.js` with `medal.js`: the solid screwed back, six notches, turned face with its engraving, the sunk medallion with the
  raised lion on a pebbled ground.
- The back is solid, so no movement is built.

### The sea

`waves.js` works out heights in mm from one seed: broad leaning swells, ledges folded across them, a fine crumple and a
weave. The color follows the height and fades to near black at the rim; a normal map from the same heights gives the light
something to catch. It is this model's own pattern, set beside the maker's front picture at the same scale. No photograph is
used as a texture.

## Wording on the watch

- Dial: GS (applied), Grand Seiko (raised print), SPRING DRIVE, UFA, DIVER'S 300m; at the foot JAPAN 9RB1 and -0AA0 T 2.
- Bezel: 10 20 30 40 50 and a triangle with a lume pip.
- Crown and clasp: a raised GS.
- Back: Grand Seiko with three stars round the lion; 000001; TITANIUM DIVER'S WATCH 300m; MADE IN JAPAN J 9RB1-0AA0; A0 in a
  box. 000001 is the number on the maker's own picture and on SJX's, so it is copied, not made up.
- Inside the links: 123 on the end link, A0EY·B·C on the first link.

## Behaviour

- Local time. The seconds hand glides: a Spring Drive has no beat.
- The bezel turns one way, counterclockwise, in 120 clicks. Click its edge or drag it around.
- The power reserve hand stands at full. The page has no way to know how wound a watch would be.

## Lume

| Part | Material | Color | Strength | Source |
|---|---|---|---|---|
| Hour markers, hour and minute hands, plot on the seconds hand | `F.lume` | #a0edb0 | 1 | sampled on a press picture of the watch in the dark |
| Pip on the bezel | `F.lumePip` | #acfdce | 1 | the same picture |

The bezel's triangle, numerals and bars are white paint and stay dark.

## Tricks, stated

- The dial's sea is a drawn height field. Its color and the way it takes light come from two canvases; the plate itself is flat.
- The dial mirrors only its own blue or green, so no tilt turns it gray or brown.
- The turned face of the back carries its own fan of light: three wedges that sweep as the watch turns, as turned metal does.
  The stage's key lamp only grazes that face, and its shadow map drew a crosshatch there, so the face takes no shadows.
- The wall round the dial and the crystal's seat are darker seen from straight ahead than from low down. The maker's front
  picture shows them nearly black and its low picture shows them bright.
- The titanium has a studio of its own to mirror and its own tone, a little warm. The studio was read off the maker's front and
  low pictures: the model was laid under their cameras, which says where each polished pixel looks, and the pictures say how
  bright it is there. It is white to the sides and towards 12, gray in front and dark towards 6, so a polished face comes out
  white or dark and the brushed one beside it gray. The brushed faces see the same light, mostly filled in.
- In the display case, whose room is nearly black, polished faces keep a least brightness, so none goes black.
- A link's top looks rounder to the light than it is, 8 degrees more at each end. On the front pictures every link runs from light
  to dark along its length; this smooth band alone would not show it.
- The long polished facet on the case is painted a little: part of its sweep from light to dark is in the vertex colors.
- Brushed metal sees soft bands of light that shift with the place on the watch and sweep as it turns. A photographer's lamps
  stand close and do this to every flat link; the page's room is far away and gave each flat one matt tone.
- The bezel insert carries one soft gleam at the upper left, as on the maker's front pictures. It slides round as the watch
  turns, and it is off at night and on the wrist.
- The bezel's notches, the outlines of its blocks and the insert's rim have painted shading.
- The scale on the insert is really cut in, 0.11 mm deep.
- Each link's top is made for its own two joints, so the band is one smooth curve. A real bracelet's links are all alike.
- The dark in the seams is painted into the links' ends, with satin metal behind it.

## Light

`about.light` is not set: the page's lamps are unchanged.

## Estimates

- How the 12.9 mm splits into back, case, bezel and crystal: read off a side-on picture, good to about 0.15 mm.
- The bezel scale's depth (0.11), the crystal's bevel (0.3), the metal lip inside it and the pip's dome (0.05).
- The depth of the back's medallion (0.38), the slope round the back and the notches' floor.
- On the 9 o'clock side, the polished facet's width where the bezel covers it. The case's hollow underside.
- Thickness of the hands and markers, and how high the dial sits under the crystal.
- The loop measures 207 mm inside; the maker gives the band as 195 mm round. The shape follows a side-on press picture.

## Known faults

- The polished strips between the links are thinner than the real ones, and their dark halves are dark gray where the maker's are
  black: the real links roll over further before they meet.
- From straight in front, the bracelet at 6 o'clock is a shade darker than in the maker's picture.
- The GS on the clasp stands out less in the plain studio light than in the display case.
- The cover of the clasp is 18.9 mm wide; the pictures read 18.45 to 18.65.
- Small stamped arrows on the inside of the links beside the clasp are not built.
- The bezel insert shows less of the room at a low angle than the real one, whose far side goes pale.
- The movement behind the solid back is not built, so there is nothing to see with the back off.

## Measures

573,214 triangles in the three-quarter view, shadows included, 105 draw calls.

## Checks run on the finished watch

- `checkDims()` and the loop check: no failures. Both were seen to fail with a wrong figure, the first through the strict
  picture run as well.
- Strict six views in both colors, at night and in the display case: no console message, no warning (graphics card).
- Wrist fit at 160, 193 and 215 mm and on the slimmer arm at 125 and 150 mm: at most 0.26 mm into the skin, limit 0.29. In the
  hand and Case back views: pass on both arms.
- With a real pointer: a press on the bezel turns it two clicks, a drag of 60 degrees turns it 20, a drag clockwise does nothing,
  a press on the dial leaves it alone. The hands agree with the computer's clock.
- The two colors, three times each way: the same number of shapes, materials and textures each time, and the bezel stays put.
- Close-up cameras: dial 0,0,62,0,0,8; name 0,-12,32,0,6,8; gauge -12,-14,32,-5,-4,8; pip 0,28,36,0,17,10;
  notches 60,-35,42,14,-10,8; crown 70,14,46,21,0,4; lug 42,38,55,13,-18,3; low 62,-30,110,0,0,3; links 90,0,52,10,32,-22;
  lever 180,0,44,0,-14,-58; clasp side 95,-4,60,9,-10,-56; end link 25,45,48,4,23,2.

## Not checked

- Frame rate, Firefox, a real phone.
