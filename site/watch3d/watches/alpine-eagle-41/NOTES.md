# Chopard Alpine Eagle 41, reference 298600-3001: how this model was made

## Which watch

The steel one with the blue dial: 41 mm Lucent Steel, "Aletsch Blue" dial, Calibre 01.01-C behind sapphire, on its
bracelet. Facts, sources, scales and samples are in `research/watch3d/alpine-eagle-41.md`. Everything was measured on
Chopard's own front, back, side and clasp pictures (3307 px wide). Not to be had: Hodinkee's pictures, the inside of the
clasp, the lume in full dark, the 9 o'clock side straight on.

## What differs from the task

- **The bracelet is not three rows.** Each link is one block the full width of the band with a raised polished cap across
  its middle (Chopard: "a single ingot-shaped link, topped by a raised central cap").
- **No stripes on the movement.** Chopard says snailed bridges and a circular-grained plate, and its picture shows that.
- **41 mm is across the two flank blocks**, 9 to 3. The round bezel is 39.7.
- "Aletsch Blue" is Chopard's catalogue name (2023); its product page only says blue.
- The standard for "one smooth band" is Chopard's side picture, not an Oyster's: these links are flat blocks, and each
  joint bends twice, a few degrees at each pin.

## How it was built

Claude Opus 5.6 led and built the foundation, hands, back ring, bracelet, clasp and light. Three Opus 5.6 builders made
the case and bezel, the dial and markers, and the movement. Haiku runners fetched pages and pictures.

## What is modelled

- **Case** (`case.js`): brushed barrel and lugs, polished chamfers, four polished flank blocks, the polished cap between
  each pair of lugs, a nine-fluted crown with the compass rose in relief on a blasted field.
- **Bezel** (`bezel.js`): brushed 12 to 6, polished bevel, eight slotted screws, the crystal.
- **Dial** (`dial.js`): one height field of stamped furrows drives the normals, so the rays catch the light
  as the watch turns. The colour map also darkens the furrow floors and the dial just round the markers.
- **Markers, hands** (`markers.js`, `hands.js`): applied numerals and batons with lume; the seconds hand has the feather.
- **Back** (`back.js`): the ring's lettering is cut into it; eight screws, sapphire.
- **Movement** (`movement.js`, `movement-parts.js`): bridges, wheels, jewels, screws, balance and a rotor that turns.
- **Bracelet** (`band.js`, `links.js`, `bracelet.js`): eleven links a half and the clasp's, two pins a link, each pair
  joined by a figure-8 connector. `band.js` has its own solver, because the kit's bends once a link.
- **Clasp** (`clasp.js`): the two links that meet at the seam under one long cap cut with CHOPARD; two arms, the bow, the
  housing and a pusher at each flank.

## Wording on the watch

Dial: CHOPARD, CHRONOMETER, SWISS, MADE. Back ring: ALPINE, EAGLE, a compass rose, the script Chopard. Clasp cap: CHOPARD.
Movement: CHOPARD, THIRTY-ONE (31) JEWELS, CAL. 01.01-C on the bridge; GENEVE, CHOPARD, SWISS on the rotor. All read off
Chopard's pictures. Left out: the "8600" and serial number that Deployant's own watch has on the back ring, and the serial
on the press picture of the bare movement, because each belongs to one watch.

## Straps

None. The bracelet is part of the case.

## Behaviour

Hands and date follow the reader's clock; the seconds hand steps eight times a second (4 Hz). A press on the back or the
movement pushes the rotor round, one way and then the other. Nothing moves by itself when the clock is pinned.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Numerals, batons, hour and minute hand | `F.lume` | #62e0cf | 1 | Super-LumiNova X1 (Chopard); colour from a copy of Chopard's dim studio picture (Horobox) |
| Twelve squares of the minute ring | `F.lumeRing` | #62e0cf | 0.85 | the same |

The seconds hand has none.

## Tricks, stated

- The steel mirrors two rooms drawn for this watch (`room.js`), not the site's studio: a fitted one for the bezel, the
  brushed steel and the crown, and a pale one for the broad polished faces (caps, wrist side of the links, flank blocks,
  clasp). In the display case, the light readers see, the pale faces keep 62% of their room under the lamps, or they go black there.
  That light is scaled by envMapIntensity, the only thing night dims on a metal; without it the caps stay lit through the fade.
  On the wrist it is off: that room is light all round, and at dusk the caps would shine by themselves.
- Those broad faces are flat in outline and bowed only in their normals, by 1.6 to 5 degrees at the edges.
- The dial never mirrors more light than it sees from straight in front: above that, its reflections are turned down together
  (`steady()` in `dial.js`), so the blue stays deep where the studio's lamps would wash it out.
- The crystals' flat faces reflect less than the kit's: about a tenth on the front, about a sixth on the back. At the
  kit's strength the front whited out the dial from low angles and the back veiled half the movement.
- The dial's relief is in its normals, not its outline: seen almost edge on, the furrows do not cut the surface.
- The grooves beside the caps, the slots and the pin holes have dark floors, not computed shadows. Link ends carry a baked
  darkening.
- The date disc is a patch behind the window, redrawn when the day changes.
- The inside of the clasp is closed shapes: the pushers do not press and the clasp does not open.

## Light

`about.light` is unchanged. What the kit's steel got wrong on this watch: its studio is a dark room with a few lamps, and
this watch is mostly wide flat steel facing the reader. The brushed bezel, one flat ring, mirrors the dim part of that room
from the front and read 25 to 40 levels (of 255) darker than in Chopard's front picture. The polished bevel went dark on its
diagonals, where the maker's is nearly white. So the steel is the kit's, copied, with only the room it mirrors changed.
Hands and numerals keep the kit's studio: in the bright room they lost their facets.

Tried again on 22 December 2026 with the kit's new brushed steel, which mirrors its surroundings. In the display case the two
look alike, the kit's about 8 levels darker, because the case swaps every steel's room for its own. In the classic light the
kit's bezel is 37 to 58 levels darker than Chopard's and nearly black from the side. Share pictures are made in that light, so
the room stays.

The broad polished faces have a second, pale room. A flat cap mirrors a patch of only a few degrees, so in the fitted room
any cap that met one of its dark cards became a black slab. Read off the pictures of the six views, 17 of these faces were
darker than mid-grey (128) before, the darkest 42.

Mean brightness (0 to 255) at the same places in our Front view from 118 mm, classic light, and in Chopard's front picture:

| Place | Ours | Chopard |
|---|---|---|
| Bezel's brushed face at 12, 3, 6, 9 | 189, 185, 174, 181 | 205, 199, 182, 176 |
| Bezel's brushed face at 45 and 225 degrees | 196, 180 | 211, 185 |
| Bezel's polished bevel at 12 and 6 | 244, 53 | 219, 72 |
| Bevel at 45, 135, 225, 315 degrees | 210, 200, 224, 238 | 252, 254, 250, 241 |
| Lug, top right and bottom left | 196, 167 | 205, 204 |

So the brushed bezel is within 16, the bevel is up to 54 too dark on its diagonals, and the lower left lug is 37 too dark.
From below left (-30,-28) the brushed bezel comes close to white.

## Estimates

No picture shows these, so they are judged by eye (`[E]` in the code). Heights could be 0.1 to 0.3 mm off.

- **Heights in the head** (`dims.js`): thickness of both sapphires, the dial, the date disc, the marker tops, the hands, the
  movement's place in the case and the rotor's lowest face.
- **Dial**: furrow depth, 0.03 to 0.095 mm; how far the lume lies under the marker tops, 0.09; six of the ten date
  figures' shapes; one table for the furrows' lean, used all the way round.
- **Movement**: every height but its 4.95 thickness (Chopard) and the outer plates' step of 0.87 below the bridges
  (measured); the parts under the rotor at the lower left; tooth counts; the balance's centre, where two pictures
  disagree by 0.35 mm.
- **Clasp**: half widths of the arms, bow and housing; every depth of cut lettering.
- **Case and bezel**: slot depth, the steps inside the bezel, the relief height of the crown's rose.

## Known faults

- The furrows are a little smoother and wavier than Chopard's, with less beading, and their lightest tones fall short.
- The minute ring is one even tone; Chopard's runs from dark at the top to lighter at the bottom.
- The balance is a flat pink, and from some angles the bridges, and the bezel seen from below left, come close to white.
- The small foot and cut-outs round the crown are simplified to a plain collar.
- In a browser without WebGL the flat dial always shows the 26th, the day its still was made for.

## Not done

- The clasp does not open. No engraving inside it, because no picture shows it.

## Measures

212,597 triangles, 96 draw calls, 80 geometries, 11 textures, no warnings (NVIDIA RTX 5090 through ANGLE, window 1440 x 900 at
2 device pixels). Case 11,968 triangles, bezel 13,574, movement 63,382. The dial's two canvases take about 0.53 s to paint.
Bracelet: 24 links on 46 pins, 161.9 mm round, 23.9 mm wide at the case and 20.9 at the clasp; no joint turns more than
7.3 degrees; the clasp's arms clear the links by 0.59 mm.

## Front proportions beside Chopard's picture

Our strict Front view against Chopard's front picture (46.4 pixels a mm), both scaled to the circle of the eight screws. Our
camera stands about 160 mm above the bezel, so lower parts look up to 3% smaller; the figures are corrected for that.

| Measured | Ours, mm | Chopard, mm | Difference |
|---|---|---|---|
| Screws, half angle from the quarter | 12.33 degrees | 12.34 degrees | -0.1% |
| Circle of the twelve lume squares | 28.3 | 28.4 | -0.4% |
| Across the flank blocks | 41.2 | 41.0 | +0.5% |
| Left edge to the crown's end | 43.7 | 43.75 | -0.2% |
| Lugs, 21 mm above the middle | 24.9 | 25.2 | -1.0% |
| Bracelet, 25 to 29.5 mm below the middle | 23.9 to 23.1 | 23.6 to 22.8 | +1.1 to +1.6% |
| Bracelet, 25 to 29.5 mm above the middle | 23.9 to 23.1 | 22.8 to 21.5 | +4.8 to +7.3% |
| Bracelet on Chopard's back picture, both halves | 23.9 to 23.1 | 23.9 to 22.9 | -1.6 to +2.3% |

One row is over 3%: the bracelet's upper half on the front picture. On the back picture both halves are within 2.3%, so that
row comes from how the front picture was taken, not from the bracelet.

The hands' widths along their length are within 0.04 mm of Chopard's front picture for the hour hand and, where the feather
does not lie over it, 0.08 for the minute hand. The step that picture shows in the minute hand is the feather lying on it.

## Checks run on the finished watch

On 2026-12-22, Chromium 1440 x 900 at 2 device pixels, NVIDIA RTX 5090 (OpenGL ES 3.2 through ANGLE), clock 10:08:30:

- Strict six views in the classic light, at night and in the display case: exit 0, no warnings. Sixteen close-ups from 30 to 62 mm.
- Live clock: the hands and date follow it. A real pointer press on the back spins the rotor, it settles within 9 s, and a second
  press sends it the other way. The console stays empty.
- On screen after 2.0 s; 60 frames a second at that window size (the browser's own limit).
- Flat dial with and without WebGL: clean console.
- `checkDims()` empty and the loop check passes; both were seen to fail on wrong numbers.
- The GMT-Master II draws the same as before this watch was added: 736,705 triangles, 253 draw calls.
- `tools/data.mjs --check` and `tools/embeds.mjs --check` pass.

## Not checked

Firefox, Safari, a phone. The date changing at midnight while the page is open.
