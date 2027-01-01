# Bulgari Serpenti Tubogas, 26 versions: notes on the 3D model

Built 24 and 25 December 2026 by Claude Opus 5.6. Sources, measurements and what could not be found are in
`research/watch3d/serpenti-tubogas.md`; every shared figure is in `dims.js` (the head) or `band.js` (the coil) with its mark.

Open it with `?dial=silver-drop-fine-rays&full=1`, another version with `&ref=<reference>`, such as `&ref=103149`.

## Which watch

It opens on 101817: steel, silver opaline dial, single spiral. The options panel has every other version Bulgari lists whose only stones, if
any, are the diamonds on the bezel: 5 with a plain bezel and 21 with diamonds, in steel, steel with rose or yellow gold, solid rose and solid
yellow gold, single or double spiral, with silver, black, white, green or brown dials. Two of them, 103903 and 103905, are automatic.

## What differs from the task

- The task said quartz; 103903 and 103905 are automatic (calibre BVS 100), with a window in the back.
- The task said steel, two-tone and gold. Without diamonds there are only steel and steel with rose gold.
- "35 mm" is the head's length. It is 26.8 mm wide, so `sizes.js` carries the true width and `called: 35`.
- 103818 and 103823 are 103433 and 102098 with the longer bracelet, so they are not versions of their own.
- 103434, 103819 and 103822 are linked by the maker, but no page of theirs was found: left out.
- Four versions have no current US price on a page of the maker's that could be read. 103524 and 103070 carry its euro price, unconverted;
  the two single steel ones carry an authorized dealer's.

## How it was built

Begun 19:30 on 24 December 2026, stopped from 20:20 to 23:40 when the program it ran in quit. The lead did the measuring, dimensions, coil,
wrist fit, bezel, crystal, metals, versions, prices and all reviews. Four builders on the same model made the dial and hands; the case, back
and crown; the diamond bezel; and the automatic's back, movement and crown. Runners on a smaller model looked for pages, pictures and prices.

## What is modelled

- **Case** (`case.js`): one polished skin, a drop that runs out into the neck the bracelet starts from. **Bezel** (`bezel.js`): a domed ring that
  follows the case's bow along its length, with the wall inside it. It is a part of its own.
- **Diamond bezel** (`bezel-diamonds.js`, `gems-bezel.js`): the same ring, really cut open along a crescent on each side. 19 brilliants a side on the
  quartz and 20 on the automatic, each with its own size read off the maker's pictures, 57 facets, four shared beads in every gap.
- **Crown** (`crown.js`): a cup with four split prongs that hold a cabochon; the automatic's (`crown-auto.js`) is fluted.
- **Dial** (`dial.js`, `dial-print.js`): 120 rays, applied XII, VI and ten batons, the name on a raised bar. **Hands** (`hands.js`).
- **Back** (`back.js`): a plate with a raised rim, three screws, and the neck's piece with two more. The automatic's (`back-auto.js`) bulges and has a
  round window (`window.js`) over the calibre BVS 100 (`movement.js`, `movement-parts.js`, `movement-print.js`), which stands in a room bored into
  the body behind it.
- **Bracelet** (`bracelet.js`, `band.js`): two strips wound side by side round a flattened tube, as on the real one, so each moves on two ribs
  a lap and every rib slants. 90 ribs on the single, 154 on the double, a steel or gold ring behind the neck and a rounded end.

## The coil on the wrist

The site fits a bracelet by adding or taking links and closing it at a clasp. A sprung coil has neither, so it has a path of its own in
`kit/coil.js` (with `kit/through.js`), used only by a watch whose bracelet carries `userData.coil`:

- Off the wrist the band lies as the maker's pictures show it: a true circle that shifts towards the elbow as it winds.
- On the wrist the same length of band is laid on the skin of the arm shown, forearm included, so it goes less far round a larger one.
- In the hand it stays a stiff coil: dial up it stands on the palm and carries the head, as the real one does. For the case back it is drawn open
  by 22 mm so the back can be seen.
- `tools/lie-same.mjs` in the pictures folder showed that watches without a coil lie exactly as they did on main.
- `tools/wrist-depth.mjs` and `tools/held-depth.mjs` learned about it: no clasp is asked of a coil, a turn on the forearm is measured against the
  forearm, and in the hand the coil may carry the head.
- The double ends about 51 mm up the arm, higher than any watch before it, so a cuff may now be pulled back to 60 mm (`kit/wrist.js`, `kit/wrist-over.js`).

## Wording on the watch

Dial: BVLGARI, SWISS, MADE; AUTOMATIC as well on the automatic. Back of the quartz: BVLGARI, FABRIQUE EN SUISSE, and SP 35 S on steel only, read off
Sotheby's photograph of a steel one of about 2010. Back of the automatic: Au 750 18K, BVLGARI, SUISSE, three hallmarks as far as they can be
read, and a data matrix whose squares follow the maker's picture; what it says was not read. Numbers that belong to one watch are left out.

## Straps

None: every version is on the coil.

## Behavior

Hours and minutes; no seconds, no date. The hour hand moves with the minutes. The automatic's balance swings and its rotor turns; frozen
(`?time=`), nothing moves.

## Lume

None. No picture shows any, so in the night view nothing on the watch glows, the diamonds included.

## Tricks, stated

- **Metal** (`finish.js`): ninety small mirrors in the stage's dark room read as gunmetal, so each polished face takes part of its light from a
  drawn room, measured off the ribs in the maker's own front pictures: pale walls and one dark band a little below the eye. It stands still as the
  watch turns, and is off at night. Gold is deeper where it mirrors shade.
- **Yellow gold** also gets its color by brightness, measured on the maker's fronts of 101923 and 103648: nearly orange in the shade, pale in the
  light. In one tone all through it read as khaki.
- **Diamonds**: the shader follows each ray through the stone's facets into a painted room.
- **Markers**: their dark ends, where they mirror the bezel's wall, are worked out in the shader.
- **Crystal**: two thin glass skins, with less reflection than the kit's own glass.
- **Grooves** of the coil are darkened by vertex colors.

## Light

`about.light` is unchanged.

## Estimates

The thickness (the maker gives none; 13.4 mm over the crystal is read off its side picture), heights inside the head, the slope of the rays, the
heights of markers, name bar and hands, depth and height of the stones and their setting, and what is marked [E] among the movement's heights below.

## The movement's heights

Rebuilt 2027-01-01 at their real depth; before, the whole calibre was a relief 1.2 mm deep. In mm over the bridge's top, positive toward the glass. [R]:
three pictures (a magazine's with the rotor off, another's nearly square, and the maker's macro), their cameras solved together from about 100 readings
of screws, pins and stones; good to about 0.15. The unit is the model's, as the watch's own picture gives it: 1.07 to 1.09 of the movement's true mm,
so the published 3.9 mm is 4.17 here.

| Part | Height | |
|---|---|---|
| Rotor's hub with its three screws | 1.28 | [R] |
| Rotor's face; its plate's thickness; its rim's | 1.08; 0.48; 1.49 | [E] level with the hub's disc within 0.2; [R] 0.47; [R] 1.42 |
| Bearing's boss; the round recess it stands in | 0.05; -0.30 | [R] |
| Gold winding wheel: middle; teeth | 0.03; -0.50 | [R] |
| Steel winding wheel | -0.50 | [R] its screw -0.39 |
| Big gold wheel; its pocket | -0.05; -0.35 | [R] its screw 0.0; [E] |
| Balance's bridge; its two studs | -0.05; -0.42 | [R]; [R] -0.41 and -0.64 |
| Balance's stone; its rim | -0.74; -1.50 | [R] -0.8; [R] -1.5 to -1.7, good to 0.3 |
| Barrel; centre wheel | -0.90; -1.02 | [R] -0.7 to -0.9; [E] |
| Feet and screws round the edge | -1.30 | [R] |
| Floor under the balance | -2.20 | [R] |
| Plate's far side | -2.62 | [E] -2.8 from the published height |

The rotor is wider than the window: its rim runs on behind the lip, to 9.95. `tools/movement-depth.mjs --check` compares the built shapes with these. The
shade under the rotor and in the pockets is `site/watch3d/kit/movement-shade.js`, and it follows the rotor round.

**With the rotor off** its bearing goes too: three screws hold both, and the magazine's picture shows the boss with its three threaded holes round a red
stone. The half under the rotor is drawn from that picture: the balance with its bridge, the big gold wheel, BVS 100 and the feet round the edge.

## Known faults

- The movement's train shows only where a hole in the bridge lets it be seen; what lies under the bridge is not built.

- The stones nearest 12 are a little darker than on the maker's picture, and the beads rounder and tidier.
- The automatic's case is the quartz one's. The maker's is about 1 mm deeper at the side, with a round pocket behind the crown.
- The white dial reads slightly warmer than the maker's.
- In plain light the steel is a little paler than on the maker's pictures, which have more dark in the ribs.
- In the display case, seen from the side, a quarter of the small tail end lies in the metal's dark band.
- With arm hair at its longest on a 160 mm wrist, one hair ends 0.49 mm short of the double's tail; the cuff check asks for 0.50.
- In the hand, dial up, the head stands about 4 cm over the palm, on its coil.

## Not done

The longer bracelet (145 mm), which the maker sells under the same number or a second one.

## Measures

- 2,276 lines: 2,103 in 21 files here, 173 in the kit's `coil.js` and `through.js`.
- On the page, by version: 101817 255,452 triangles in 35 draw calls; a diamond double 390,084 in 36; the automatic double 103905, the heaviest,
  475,339 in 91 (440,207 in 71 before its movement had its real depth). Four or five textures by day.
- Of these the coil has 109,768 (single) or 180,480 (double), the case 36,556, the diamond bezel 86,800 or 88,172 (automatic), the crown 28,800, the
  back 27,500, the automatic's movement 66,265.
- On screen after 1.6 s in Chromium and 1.1 s in WebKit; another version within 1.3 s.

## Checks run on the finished watch

Chromium on an NVIDIA GeForce RTX 5090 (ANGLE, OpenGL ES 3.2) unless said otherwise.

- Six views with `tools/watch3d-shots.sh`: 101817, 103149, 101923 and 103905, 101817 also in the display case, 101817 and 103905 also at night: no
  warning, no message. All 26 versions shot from the front.
- `checkDims()` is empty, and speaks up when the bezel, dial, hands or crown is moved in a copy.
- `tools/wrist-depth.mjs` for 101817, 101911, 103903 and 103905, at 125, 150 and 200 mm on the feminine arm and 160, 193 and 215 mm on the
  masculine: at most 0.28 mm into the skin (limit 0.29).
- `tools/held-depth.mjs` for the same four, both arms, dial up and case back up: passes.
- `tools/cloth-check.mjs` for 101817 and 101911: passes but for the one hair named under Known faults.
- Every button of Configure with a real mouse, `tools/random-pick-check.mjs`, `tools/watch3d-console.mjs`, the flat dial with and without WebGL:
  no message. `tools/webkit-options-check.mjs` passes in WebKit with an iPhone 15 profile.
- Black faces: every polished part in the six views, steel in both lights, rose gold and the automatic in the display case. None passes a quarter
  of its area but the tail end named under Known faults (27 per cent).
- Close-ups (az,el,dist,x,y,z): 0,0,45,0,0,8; 0,-10,34,0,4,8; 72,18,40,15,0,4; 30,-35,40,8,-12,9; 20,-50,48,0,-20,5; -15,10,45,-19,0,8;
  60,0,50,0,-28,-14; 90,5,60,14,0,5; 165,10,70,-1,0,0; 165,-5,42,-1,-9,0; 195,20,60,-24,-10,-36; and on 103903 0,0,40,11,0,9;
  20,-30,34,9,-8,9; 165,10,42,0,0,-1; 150,4,130,-6,-4,-8.

## Not checked

Frame rate; Firefox; a real phone or Safari. The six views were not shot for all 26 versions.
