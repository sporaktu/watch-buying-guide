# Omega Seamaster Diver 300M 007 Edition, ref. 210.90.42.20.01.001: notes on the 3D model

A Claude Opus 5.6 build on branch `sporaktu/omega-nttd`, started 2026-12-21 20:30 EST. Research and every source:
`research/watch3d/seamaster-007.md`. The dial it belongs to is "Tropical brown diver"
(`?dial=tropical-brown-diver&full=1`).

## Which watch

- **210.90.42.20.01.001**, the titanium 007 Edition made for *No Time To Die*, on the titanium mesh. The same head on the
  striped NATO strap is 210.92.42.20.01.001. Omega's own page was open and gives the reference, the sizes and the metals.
- It is not a limited edition, and it has no date and no waves on the dial, unlike the standard Diver 300M.

## What differs from the task

- The task had the watch right: reference, 42 mm grade 2 titanium, brown aluminium dial and bezel ring, broad arrow,
  domed sapphire, helium valve at 10, no date, closed titanium back, mesh with its own adjustable clasp.
- More exact than the task: Omega gives 13.48 thick (reviews say 13), 49.6 from lug to lug and 20 between the lugs. The
  lume glows in two colours, blue with a green minute hand and bezel pip.
- The back is closed, so no movement is built.

## How it was built

- The lead (Claude Opus 5.6) wrote the research file, `dims.js` (every shared size), `band.js` (the mesh as numbers),
  `finish.js` (this watch's materials), `index.js` and `logo.js` (the Omega sign, traced on Omega's dial print), and built
  the mesh in `bracelet.js` and the clasp in `clasp.js`. Three agents on the same model built the rest at the same time:
  `case.js`; `dial.js` with `hands.js`; `bezel.js` with `back.js`. Cheaper agents did the searches and the pictures' index.
- The work stopped from 20:49 to 00:03 because the computer overheated.
- Nothing in `site/watch3d/kit/` or `tools/` was changed.

## What is modelled

- **Case** (`case.js`): the mid-case with its crown guards and flanks, four lugs with the twisted lyre facet, the crown with
  its flutes and the raised Omega sign, and the fluted, conical helium valve with `He` on its end. The valve does not turn.
- **Bezel** (`bezel.js`): the titanium ring with twelve scooped hollows, the brown aluminium insert with its scale filled with
  lume, the pip in its ring, the gasket, and the domed crystal.
- **Dial and hands** (`dial.js`, `script.js`, `hands.js`): matt brown aluminium, framed markers sunk with lume, the broad
  arrow, the red *Seamaster* script drawn as curves, the three skeleton hands with a ridge and a centre pin.
- **Back** (`back.js`, `back-marks.js`): blasted ground, scalloped brushed ring, text ring and brushed disc, every mark cut
  into the metal.
- **Mesh** (`bracelet.js`) and **clasp** (`clasp.js`): next section, and the cover with its peaked edge and arms, the
  push-pieces, the base, the folding blade with its hinge, and the engraved Omega sign.

## The mesh, and what it costs

- A Milanese mesh is a row of flattened wire spirals, each screwed into the last and then ground flat on both faces. The
  ovals one sees are the cuts. The model does the same: `coilGeo()` in `bracelet.js` makes one spiral as a tube and cuts it
  with the two grinding planes where they meet it, so the ovals, their lean and their half-step offset come from the weave
  and are not drawn. There is no picture of mesh anywhere.
- The two cut edges are not alike, as on the real strip. Along one the wire closes on itself: round cells with a slanted
  slit. Along the other each end hooks into the next, and the seam runs on as a chain of S's.
- `band.js` hangs 133 coils, each a rigid row 1.22 long, on the drape. The kit's loop check sees every coil as a link.
- What keeps it affordable: nearly all coils are two shapes (one for each kind of end), set down again and again, narrowed across
  as the band tapers, with every other coil turned half a turn. Six more shapes of the same coil leave room for the eyelets.
  Only the visible part of the wire is made, about 1,740 triangles a coil. A black core in the middle of the weave stops
  daylight and casts the shadow for all of them, so the wire is not drawn a second time for the shadow. The whole bracelet
  is 243,980 triangles, against some 1.3 million for whole round wire of twelve sides, drawn again for its shadow.
- The coils are joined into two meshes, one for each half, and not drawn as instanced copies, which would have saved some
  memory. The wrist view bends a mesh corner by corner, but it moves copies whole, and the coils parted.
- Each half is also tied into one piece by triangles without area (`tied` in `bracelet.js`). The wrist view tells a strap of
  two halves by its pieces: tied, the free end slides through the clasp as on the real watch. Loose, it slid the wrong way,
  and on a 193 mm wrist the mesh was drawn out to 2.1 times its length; it is 1.1 now, and 1.0 up to about 180 mm.
- The clasp's black inner blocks and its pivot pins are tied to its larger parts in the same way (`held` in `clasp.js`): on
  their own they are small enough for the wrist view to slide them off with the free end.
- The loop hangs deep enough (`peak` in `band.js`) that no eyelet lies above the middle of the largest wrist, 230 mm round.
  An eyelet that did was taken for a part beside the dial, and the free end was then pulled out of the clasp.
- The two halves are solved one by one, because the long 6 o'clock half runs in under the clasp's cover nearer the wrist.
  Its free end lies against the wrist inside the folding blade, as in the photographs.

## Wording on the watch

Read off Omega's own pictures; the full list with places is in the research file.

- **Dial:** the Omega sign, `OMEGA`, `Seamaster` (red), `PROFESSIONAL`; `CO-AXIAL`, `MASTER CHRONOMETER`, `300m / 1000ft`; the
  broad arrow; `SWISS MADE`.
- **Bezel:** `10 20 30 40 50`. **Crown:** the Omega sign. **Valve:** `He`. **Clasp:** the Omega sign.
- **Back:** `DIVER 300M`, `300m / 1000ft`, `NAIAD LOCK` with its arrow, the 007 gun logo; the broad arrow, `0552 / 923`, `7697`,
  `A / 007 / 62`. On the backs of the lugs: `Titanium` and a round emblem with the Omega sign inside orbit lines.
- **Under both end bars:** `TIZ015660 HIA 59`.
- **Left plain:** the inside of the clasp and the folding blade. No open clasp was found in any picture, so nothing is
  invented there.

## Straps

Only the titanium mesh. The NATO version is another reference and is not built.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| The 12 dial markers, hour hand, disc of the seconds hand | `F.lume` | `#5fc4ff` blue | 1 | three reviews; Gear Patrol's night photograph |
| Bezel scale: numerals, bars, dots, triangle | `F.lumeRing` | `#5fc4ff` blue | 0.8 | the same |
| Minute hand | `F.lumeGreen` | `#6dffa4` green | 1 | the same |
| Pip on the bezel | `F.lumePip` | `#6dffa4` green | 1 | the same |

The print, the minute ticks, the broad arrow and the red tip do not glow, though the print has the colour of the lume by day.

## Behaviour

- The seconds hand moves 7 steps a second (25,200 an hour, Omega's figure).
- The bezel follows the pointer, anticlockwise only, and settles on one of 120 clicks. Pulled clockwise it gives no more
  than the way back to the last click, as a pawl does. A plain press on the edge turns it one click. Only the scalloped
  edge answers, as on the site's other turning bezels: a drag anywhere else, the numerals included, turns the watch.
- The clasp's two push-pieces give a little when pressed. The clasp does not open.

## Tricks, stated

- The coils cast no shadow of their own: the black core casts it. The wire facing into the weave is left out.
- The shoulders of the wire are darkened in the vertex colours, standing in for the light the neighbours take away.
- The kit's brushed titanium draws its highlight out along the grain, whose direction comes from the surface coordinates. On
  small end faces and bevels that direction is lost and the highlight clipped to white dashes. `satinFix` in `finish.js`
  makes such places plain satin, and lets the glancing reflection fade where the vertex colours are dark.
- The dial print is there twice, raised and painted under itself, so that it still reads from far away.
- The dial's own reflection is held down so that the brown does not wash out as the watch turns.
- The dial lies a little higher than the real one, which the real crystal's refraction does for the eye.
- The crystal's reflection is weak on purpose: Omega's glass is coated on the inside.

## Estimates

- Heights inside the watch (dial, markers, hands, underside of the crystal, step under the bezel) are not published.
- Eight eyelets. The pictures show the first one and the step between them, never the last.
- Mesh 2.74 thick and 17 wide at the clasp: a reviewer's figures (3 and 17) checked against photographs.
- Easing of the case's edges, depth of the crown's and the valve's flutes, how dark the engravings are. On the real watch the Ω of
  the crown and the `He` of the valve stand at any angle; here both have their tops to the dial.
- The height of the crown's axis and the valve's; depths of the engravings (0.09 to 0.13); the marker ticks beside `SWISS MADE`.
- The length round the wrist is 126.6 on the inside; the kit's stand asks for 127.

## Light and colour

Tuned in the page's original studio light (`?light=classic`, which the repo's tools ask for) and looked at in the display case,
which is what readers see. No part carries a sparkle tag. The watch has no stones, and its only polished parts are
the ring round the bezel's pip and the end of the centre pin, which are smooth enough for the sharp lamps without one.

The colours lean on Time+Tide's macro and three wrist photographs, which agree with one another, and not on Omega's own front
picture, a studio composite with a much more orange lume. As sRGB:

| Where | Time+Tide's macro | Omega's front picture | First version | Now, studio light |
|---|---|---|---|---|
| Lume of the round markers | (193,168,145) | (200,141,92) | (240,185,142) | (232,200,167) |
| Bezel scale | (170,142,121) | (195,148,110) | not measured | (234,200,174) |
| Middle of the dial | (68,59,53) | (48,45,45) | (60,49,43) | (51,47,44) |

What was matched is the hue, since every picture has its own exposure: red over green of the lume is 1.15 to 1.21 in the
photographs, 1.42 in Omega's picture and 1.16 here.

The titanium is `makeTitanium(M)` from `kit/materials.js`. The hands and the marker frames are the kit's brushed steel with
their own darker colour. The case, the clasp's cover and the wire of the mesh are the kit's satin titanium with one
addition, `satinFix` (see Tricks): its mirror at grazing angles is taken down where the vertex colour says a face lies deep, in
the weave, in the clasp's slot or in the gap under the bezel, and small faces where the brushing has no direction are plain
satin. Without it every coil ended in a white spark, and the clasp and the gaps showed white dashes.

## Known faults

- At low angles a few pale specks run along the outer edge of the insert: bevels thinner than a pixel, not gaps.
- The bracelet is made for the stand, so on wrists over about 180 mm the wrist view draws the mesh out: 1.1 times at 193 mm,
  1.3 at 220 and 1.4 at 230, where the ovals look a little long underneath. On the real watch another size would be worn.
- Seen square-on, the disc of the case back is darker than in Omega's picture of it.
- From behind, a small bright glint breaks up into streaks where the crown guard meets the lug: a lamp met at a glancing angle
  on a face seen almost edge-on. Its place is right, its sparkle is harsher than metal's.
- The lugs may be about 0.4 mm long: the square picture of the back suggests less than the 24.8 used here, which keeps Omega's
  own 49.60 from tip to tip.

## Not done

- The inside of the clasp is plain. No photograph of it open was found, so nothing is engraved there and it does not open.
- The crown does not unscrew and the helium valve does not turn.
- No NATO strap. It belongs to reference 210.92.42.20.01.001.
- No movement: the back is closed titanium.

## Front proportions

Outline of the model seen from 300 mm, almost without perspective, against Omega's front picture. Millimetres across.

| Height | Omega | Model | Difference |
|---|---|---|---|
| lugs at 6, 21 below the centre | 27.40 | 27.15 | -0.9 % |
| 15 below | 31.48 | 31.44 | -0.1 % |
| 9 below | 38.24 | 38.66 | 1.1 % |
| 3 below, with the crown | 44.81 | 44.85 | 0.1 % |
| 3 above, with the crown | 43.35 | 44.67 | 3.1 % |
| 15 above | 31.25 | 31.27 | 0.1 % |
| lugs at 12, 18 above | 28.94 | 28.87 | -0.3 % |

The row 3 above the centre is not a fault of the crown. Omega's camera looks slightly from below, so the crown, which lies
deeper than the dial, appears 0.32 lower: its top edge stands 2.83 above the centre there and the line at 3 passes over it,
while ours cuts it. Its height is 6.3 in both.

## Measures

14 files, 2,939 lines. On the page: 523,988 triangles and 72 draw calls with the shadow pass, 0 warnings; 51 geometries and
17 textures in the studio light, 52 and 24 in the display case.

| Part | Triangles | Allowed |
|---|---|---|
| Mesh, end bars, eyelets | 243,980 | none set |
| Bezel and crystal | 60,710 | 90,000 |
| Case, crown, valve | 45,796 | 90,000 |
| Dial | 39,480 | 60,000 |
| Case back | 29,937 | 60,000 |
| Hands | 4,220 | 25,000 |
| Clasp and folding blade | 3,988 | none set |

The table counts each part once. The page's count adds the shadow pass, where the black core stands in for the mesh.

## Checks run on the finished watch

Renderer for every picture and page check but the flat still and the share pictures: the graphics card (ANGLE, NVIDIA GeForce
RTX 5090, OpenGL ES 3.2).

- `checkDims()`: nothing wrong; seen to fail with the minute hand 0.1 mm too close to the hour hand.
- `node tools/watch3d-loopcheck.mjs . seamaster-007`: PASS; seen to fail with `segments=3`.
- Every shape of the mesh and the clasp in node: no bad numbers, no triangle wound against its normal.
- The bezel under a real pointer: 60° anticlockwise turns it 60°; 70° clockwise moves nothing; 11.5° anticlockwise settles on
  three clicks (9°); a plain press gives one click (3°); the same drag on the numerals turns the watch and not the ring.
- The live clock: hands right against the time of the computer in two pictures four seconds apart.
- Six strict views at twice the size in the studio light, in the display-case light and by night: exit 0 each, no warnings.
- Eleven named close-ups in the studio light and in the display-case light: exit 0.
- The wrist view from its cameras and at dusk, with a 193 mm wrist, and from the side at 130, 160, 220 and 230 mm: exit 0,
  the weave holds together and the clasp stays whole. In node, on eight wrists from 130 to 230 mm, no part of the clasp
  leaves its cover.
- `tools/watch3d-console.mjs`: no console message, no failed request.
- Ready 2.1 s after the page is asked for, and 60 frames a second while it is turned in the display-case light, the most the
  display gives, on the same card with other builds at work.
- The flat dial with WebGL and without it: shows, no messages.
- The GMT-Master II beside it: 736,705 triangles and 253 draw calls, as before this watch.
- `node tools/data.mjs --check` and `node tools/embeds.mjs --check`: pass. Nothing changed in the kit, the tools or the page.

## Not checked

- Firefox, Safari, a phone, a touch screen. Every picture is from headless Chromium.
- The real watch: everything here was read from photographs and from Omega's own page.
- The clasp open, the number of eyelets, and what stands on the clasp's inside: no photograph found.
