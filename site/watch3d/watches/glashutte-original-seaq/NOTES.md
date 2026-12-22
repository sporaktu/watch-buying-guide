# Glashütte Original SeaQ, 39.5 mm, blue dial, on the steel bracelet: notes

What is modelled, what is a trick and what is a guess. Marks as in `research/watch3d/glashutte-original-seaq.md`:
[M] the maker, [P] press, [R] read or measured on a picture, [E] my estimate.

## Which watch

Ref. 1-39-11-09-61-70: 39.5 mm steel case, blue sunray dial with the date at 3, blue ceramic bezel, sapphire case back over
calibre 39-11, three-row steel bracelet. It is the maker's current page. Sources and the list of the other blue references
are in the research file. The maker's site could only be read through a page fetcher.

The first version of this model was 81-70, the same watch with the closed, engraved back. The owner then chose the glass
back. The engraved one is kept in `back.js` and `back-glyphs.js`; nothing loads it. To see it, point the `back` line of
PARTS in `index.js` at `./back.js`.

## What differs from the task

- The task named 81-70 and an engraved trident back; the owner later asked for the glass back of 61-70, which this is. That
  81 means the closed back and 61 the glass one is my reading; no source says so in words.
- The owner's note asked for blued screws "if the calibre shows them". It does not: in every picture of the sapphire back the
  screws are polished steel, and so are the model's. One third-party page speaks of blued ones.
- The steel bracelet is offered with the blue dial, as the task hoped. Fabric and rubber versions exist; they are not built.

## How it was built

By Claude Opus 5.6 as lead (which watch, measuring, bracelet solver, dimensions, case back, assembly, flat dial, all
looking) with three Opus 5.6 builders (case and bezel; dial and hands; bracelet and clasp) and Haiku runners for the
searches and pictures. A restart of the workspace stopped the builders once; they went on from their files.

The glass back and calibre 39-11 came in the first fix round, by the lead alone. The first submission had the closed back
of reference 81-70, with the raised trident; its code is kept in `back.js` and `back-glyphs.js` and nothing loads it.

## What is modelled

- **Head** (`case.js`, `bezel.js`): flank brushed upright, lug tops turned, polished bevel, polished band underneath,
  case number between the lugs, crown with 15 flutes and the raised double-G on a grained face; bezel of 120 grained
  hollows with polished ridges; ceramic insert with its scale as thin geometry; box crystal with a round shoulder.
- **Dial and hands** (`dial.js`, `dial-shapes.js`, `hands.js`): sunray whose light and dark wedges travel as the watch
  turns; the script wordmark and every line of print traced from pictures; applied numerals and bars, polished rims
  round a white filling; date window with bevelled sides over a turning disc; the grey ring round the dial with the
  dial's blue and the five-minute marks mirrored at its foot; three hands.
- **Case back** (`glass-back.js`): brushed ring sloping outward, six key notches, sunk lettering, grey gasket, sapphire.
- **Calibre 39-11** (`movement.js`, `movement-shapes.js`, `movement-glyphs.js`), all real parts at their own heights: the
  three-quarter plate and balance cock with stripes, polished bevels and sunk gilt lettering; the swan-neck regulator with
  its index, scale, fine-adjustment screw and stud; the balance with its smooth rim, hairspring and shock-setting jewel;
  the barrel, ratchet wheel, gilt fourth wheel, escape wheel and pallet bridge seen past the plates; the winding wheel in its
  gold chaton; jewels, pins and slotted screws; the plates round the rim with their fine rings; the skeletonised rotor with
  the two gilt Gs, its four slotted screws, its heavy rim and its ball bearing.
- **Bracelet and clasp** (`band.js`, `bracelet.js`, `clasp.js`): end links, seven outer links a half with two slotted
  screws each underneath (the first has one), polished centre links that are satin on the wrist side; folding clasp with
  the double-G plaque, a pusher on each side, and inside it blade, latch, eight-step rack and screwed corner plates.

## Wording on the watch

- Dial: "Glashütte" (script), "ORIGINAL", "GLASHÜTTE I/SA" with a small raised I, "MADE IN", "GERMANY".
- Bezel: 10, 20, 30, 40, 50.
- Back's ring, clockwise: "GLASHÜTTE", "ORIGINAL", "DIN8306", "20 bar", "MADE IN GERMANY", "M1 6320".
- Calibre: "Glashütte" in script, "ORIGINAL", "№108486", "25 JEWELS", "MADE IN GERMANY", N and V beside the regulator's
  scale, "GO" over "39" beside the balance; the double-G on the rotor.
- Under a lug 132897. M1 6320 and №108486 are the numbers of the watch in the pictures of the sapphire back. 132897 is from
  the maker's picture of a closed-back watch: the case is the same, but on the glass-back watches a strap hides the place.
- Crown and clasp: the double-G.
- Left plain, because no picture is sharp enough to read: the small text under the end links ("W00505..." and more) and
  on the clasp's blade.

## Straps

One: the steel bracelet. No strap menu.

## Behaviour

- Hands and date from the visitor's clock; the seconds hand makes 8 steps a second (28,800 A/h).
- A press on the bezel's toothed edge turns it one minute (two clicks) anticlockwise; a drag on the edge takes it along
  click by click, anticlockwise only. A drag that starts anywhere else turns the watch.
- The balance beats at 4 Hz with its hairspring and escape wheel. The rotor hangs heavy side down and swings when the watch is
  turned or tilted, and the winding wheel turns with it. With the clock pinned for a picture they stand still.

## How the movement was measured

No picture shows the calibre straight on. Three pictures of the sapphire back were used: Europa Star's (the maker's own) and
WristReview's two. In each the rotor's axis and its four screws give the camera's tilt; each was straightened on them and
turned to 12 up by the crown. The same screw head then lies at slightly different places in the three, and how far apart
tells how deep it lies: solving for both gives plan and heights together, with a mean miss of 0.10 mm. The outlines in
`movement-shapes.js` were then drawn over the pictures and corrected. The scale is the rotor's radius, 12.75 [E].

## Lume

| Part | Material | Colour by night | Strength | Source |
|---|---|---|---|---|
| Numerals, bars, five-minute rectangles, hands' fillings, seconds disc, bezel triangle | `F.lume` | `#3b77d8`; with the kit's halo it reads (85, 188, 255) | 0.8 | a press picture in the dark, median (79, 190, 253) |

The insert's numerals, bars and dots, the minute marks, the date and all print stay dark, as in the same picture. White
by day; the maker does not name the lume.

## Tricks, stated

- The kit's bracelet solver takes links of one length with a seam at y = 0. This bracelet has two pins to a link, 3.5 and
  6.5 apart in turn, and its clasp sits 3.1 toward 12, so `band.js` has its own solver and its own checks of length,
  joint angles and the seam. The page's `BRACELET` is that chain.
- The dial has almost no clear lacquer, and the ceramic insert mirrors the lamps at well under a real ceramic's
  strength. At full strength the dial went grey and part of the insert white where they faced the main lamp.
- The plaque on the clasp is a soft polish, not a mirror: a mirror there shows the page's dark side and hides the letters.
- The crystal is drawn as thin layers added over the picture. It does not bend what lies behind it; the real box crystal
  distorts the edge of the dial strongly.
- The grey ring's normals lean toward the viewer, or it would mirror the empty foreground and go black from the front.
- The marks mirrored in the grey ring are painted.
- The plated parts of the movement keep only 0.16 of the lamps' own image (the kit's default is 0.45), or the plates went
  white where they faced the lamp behind the watch.
- The page's lamps throw no shadow inside the movement, so the darkness under the rotor and round the raised plates is laid
  on as thin see-through films.
- The gilt lettering is flat geometry just above the plate whose edges are lit as if it were sunk.
- The polished centre links have a pale reflection room of their own (`room.js`): a broad mirror that faces back or down
  finds only the dark walls of the kit's studio, and the links looked like black ceramic. The movement's screw heads and the
  floor under its balance use it too.
- `about.views` replaces the kit's side view, which stands 13 mm behind the head and looked into the case back.

## Light

`about.light` is unchanged.

## Estimates

- Seven outer links on the 12 o'clock half (at least six can be counted; with seven the clasp hangs level).
- The dial's height (4.6), the hands' heights, and a flat dial: the bent bright edge in pictures is taken to be the
  crystal's.
- 120 clicks for the bezel's 120 hollows.
- How the clasp's leaves lie when it is shut; the first link's 0.46 rise to the end link.
- Depth of the crown's flutes, width of the polished bevel, size and exact place of the case number.
- In the calibre: its size (from the rotor's radius), what lies under the rotor's weight in every picture (towards 4 o'clock
  seen from behind), the balance's four arms (two are seen), the depths of the train wheels, the counts of small teeth.
- The date's figures 0, 4, 7, 8 and 9, drawn to match the ones seen in pictures; the thickness of the hands.

## Known faults

- The crystal is clear and thin where the real one is a thick lens; from the side it looks lighter than in the photograph.
  Its radius (16.1) may be about 0.3 too large.
- A picture of the clasp shows a full-width brushed piece at the cover's 12 o'clock edge; the model has ordinary links.
- The centre links are polished on top, as in the maker's picture; one press picture of a blue one shows them satin.
- The inside of the clasp goes near white from some angles.
- The dial's dark wedges are weaker than in the maker's picture, where some are nearly black, and its blue is a little
  stronger. Facing the main lamp from below (az 40, el -35) the lamp shows as a round white spot in the crystal.
- Around az 45, el 20 the lower half of the minute hand goes dark.
- The end links follow `lugTop(y)` in `dims.js`, the lugs the case's own turned shape: the links sit up to 0.45 mm below
  the lug's inner edge near the bezel and up to 0.9 above it at the tip. No gap shows in close-ups.
- At night the polished edges still catch a faint line of light from the dimmed lamps.
- In the maker's picture the ring of the case back sits about 8 degrees further round against the movement than here. The
  two WristReview pictures were followed, where a key notch lies at the crown; it is a screwed ring, so it may differ by watch.
- The kit draws Geneva stripes with a fine curved grain; the real plates have a straight, slanting one.
- Some measured figures differ a little from `dims.js`; they are in the parts, marked NOT IN DIMS, with their picture.

## Not done

- The fabric and rubber straps. The small text named above.

## Measures

3,778 lines in 19 files, notes not counted, the two files of the closed back included. 497,240 triangles, 112 draw calls, 18
textures by day (27 by night). By part, without the shadow pass: case and crown 47,794; bezel and crystal 95,955; dial
22,824; hands 16,362; glass back 74,816, of which the movement 56,425; bracelet 84,944; clasp 11,662. Bracelet loop 213.6 mm round, largest turn at a pin 23 degrees, 20 wide at the lugs and 18
at the clasp.

## Checks run on the finished watch

Renderer NVIDIA GeForce RTX 5090 through ANGLE unless said; window 1440 by 900 at scale 2; clock 10:08:30 on 26
November 2026.

- Strict six views with ten close-ups, the six views at night and the six in the display case: no warning, no console
  message.
- GMT-Master II, before and after: 736,705 triangles and 253 draw calls both times.
- `checkDims()` holds; with a wrong thickness or crown position it fails, and the page reports it.
- `tools/watch3d-loopcheck.mjs` passes; with `segments=3` it fails.
- Loads in 3.4 to 3.6 s with a clean console. Flat still (software renderer) and flat dial with and without WebGL: clean.
- Bezel, with real mouse events: a press turns it 6 degrees anticlockwise, a 30 degree drag another 30, a clockwise drag
  nothing; a drag on the dial turns the watch.
- Live clock and today's date match the machine's.
- `tools/data.mjs --check` and `tools/embeds.mjs --check` pass.

Close-up cameras (az, el, dist, target): dial 0,0,45,0,0,6; date 15,-10,30,9,0,6; stack 40,-35,60,0,0,5; scale
0,0,32,12,12,6; teeth 30,-45,45,8,-15,4; crown 70,12,42,20,0,2; lug 0,45,34,9,19,2; claspout 170,10,85,0,4,-52;
claspend 150,-35,95,0,-14,-52; belly 0,-55,36,8,-20,1.

## Not checked

Frame rate, Firefox, Safari, a phone.
