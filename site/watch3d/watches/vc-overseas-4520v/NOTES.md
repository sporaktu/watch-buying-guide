# Vacheron Constantin Overseas, ref. 4520V/210A-B128: notes on the 3D model

A Claude Opus 5.6 build on branch `sporaktu/vc-overseas-blue`, started 2026-12-21 at 19:46 EST. Research and every
source: `research/watch3d/vc-overseas-4520v.md`. The dial it belongs to is "Blue sunburst, notched bezel"
(`?dial=blue-sunburst-notched-bezel&full=1`).

## Which watch

- The steel Overseas self-winding, 41 mm, blue lacquered dial, **4520V/210A-B128**, as on the maker's own page. The live
  page refuses automated reading, so its words and pictures were taken from the Internet Archive's copy.
- Where the maker's pictures of this reference do not show a part, press photographs of the older 4500V were used for its
  shape only. The two share case, bracelet and calibre; the 4520V is thinner (10.69 against 11 mm). Every word engraved
  on the model was read off a steel 4520V.

## What differs from the task

The page confirms what the task expected (41 mm steel, blue lacquered dial, date at 3, steel bracelet, glass back over calibre
5100 with a 22k gold rotor, rubber and leather straps in the box). It adds or refines this:

- The thickness is 10.69 mm, and the leather strap is grained calfskin. Both straps are dark blue.
- The calibre's plate reads **5100/1** on the maker's picture of the steel watch.
- The hour and minute hands glow as well as the markers; the seconds hand does not.
- The "half-Maltese-cross links" are single solid links: a tab on each link sits in a recess of the one before, and the
  half cross is cut into the link's near end. There are no separate centre links.

## How it was built

- The lead (Claude Opus 5.6, extra-high effort) measured the pictures and wrote the figures (`dims.js`, `band.js`), the shared
  cross and lettering (`emblem.js`, `engrave.js`), the finishes, and the bezel, dial, hands, back ring and steel clasp.
- Three builders (Claude Opus 5.6) made the case and crown, the movement, and the bracelet; the last then made the two straps.
- Runners (Claude Haiku and Sonnet) found the pictures and facts. No model but Claude was used.
- The work was stopped twice, for about fifty minutes and for a few minutes, because the computer was overheating.

## Wording on the watch

- **Dial:** VACHERON CONSTANTIN / GENEVE under an applied Maltese cross; SWISS MADE either side of the 30; seconds 5 to 60.
- **Back ring:** VACHERON, CONSTANTIN, STAINLESS STEEL, the cross, SWISS MADE, the Geneva hallmark with GENEVE, 4520V, and
  150M over ANTIMAGNETIC.
- **Movement:** VACHERON (cross) CONSTANTIN / GENEVE / 5100/1 in a box, the Geneva hallmark, SWISS, ADJUSTED FIVE (5)
  POSITIONS, THIRTY-SEVEN (37) JEWELS (the last three mostly under the rotor), and on the rotor VACHERON (cross)
  CONSTANTIN and 22K.
- **Bracelet:** BRACELET SWISS MADE inside the third link of the 6 o'clock half. **Clasp:** the Maltese cross.
- **Left plain on purpose:** the case number and the movement number (they belong to one watch), and the letters on the
  clasp's blades, which differ from watch to watch in the photographs.

## What is modelled

- **Case:** one tonneau outline 41.0 across and 48.0 over the lugs, brushed top, polished bevel and flanks, slotted lugs; a
  crown with V-shaped flutes and the cross standing up on its end.
- **Bezel:** a polished ring with six notches, the brushed base ring showing in them, a pale gasket and a flat sapphire.
- **Dial:** blue sunburst centre, a sunken minutes track brushed in circles, a matt sloping flange with 300 seconds marks,
  eleven applied markers with sunk lume, the applied cross, the framed date over a disc with all thirty-one figures.
- **Hands:** roof-shaped hour and minute hands with a sunk lume channel; the seconds hand with its arrow point and leaf tail.
- **Back:** a brushed ring with seven key pockets and its wording, a flat sapphire, and calibre 5100 behind it: four striped
  bridges with polished edges, the snailed ratchet wheel, jewels, steel screws, the balance under its cock, and
  the 22k gold rotor carved as a compass rose.
- **Bracelet:** nine solid links a side, screwed at the flanks, 23.2 wide at the case and 17.6 at the clasp, with the levers
  of the quick change under the first links.
- **Clasp:** two brushed covers meeting in the middle of a frosted cross, two push-buttons, and the folding blades inside.

## Straps

`about.straps`, the first being the one the watch ships on; `?strap=<id>` opens it on another. Bracelet and clasp, or strap
and clasp, are one set (`WORN` in `index.js`): the new set is built before the old one is taken off and freed.

| Id | What | Clasp |
|---|---|---|
| `steel` | steel bracelet | folding clasp with the frosted cross |
| `rubber` | dark blue rubber, rows of small half crosses in relief | steel folding clasp, its cover three arms of a Maltese cross with the strap as the fourth |
| `leather` | dark blue grained calfskin, pale stitching | the same |

## Behaviour

- Hour, minute and seconds hands show the reader's time; the seconds hand moves in 8 steps a second (28,800 an hour).
- The date is the reader's date and changes over in the last four minutes before midnight.
- The balance swings and the rotor hangs to the low side as the watch is turned. Both stand still in pictures.
- At the frozen time used for pictures (10:08:30, the 26th) the hands stand at 304.25, 51 and 180 degrees.
- The crown, the clasp and the levers do not move. `press` is empty.

## Tricks, stated

- **The sunburst is a shader, not a groove map.** In place of one reflection it adds up a fan of them across the grooves and
  picks a blue from three tones by how bright that is, so the dial goes from royal blue to near black as it turns and does
  not wash out (`LACQUER` in `dial.js`).
- **The crystal reflects less than the kit's glass**, front and back, so the dial and the movement keep their colour.
- **The bezel does not mirror one black flag.** The kit's studio hangs a small black card above the lens, and this wide cone
  mirrored it whole, as a square that looked like a chip. Near that one direction its reflection is blurred (`mirror()` in
  `bezel.js`).
- **The date ring has no teeth**, and nothing drives the hands, wheels or rotor but the page's clock and the camera.
- **Dark fillers** stand behind the bracelet's joints and in the lug slots.
- **The rubber's light and shade are baked.** The maker's picture is lit hard from one side and the studio is not, so each
  facet of the rubber's relief carries its own tone (`TONE` in `strap.js`). Both straps also give off a trace of light, so that
  they stay navy, not black, under the wrist.

## Lume

| Part | Material | Colour by night | Strength | Source |
|---|---|---|---|---|
| Eleven markers | `M.lume` | `#20d0c8`, blue-green | 0.8 | a dealer's picture of a 4520V in the dark, published by Fratello |
| Hour hand, minute hand | `M.lume` | the same | 0.8 | the same picture |

The seconds hand, the prints, the cross and the date do not glow, in the picture or here. By day the inlays are plain white.

## Light

`about.light` is not set: the stage's own light is unchanged. White gold (`F.whiteGold`) carries the display case's
`sparkle` tag, because it is rougher than the case's own limit for sharp lamps and its facets should still flash there.

The display case is nearly black between its lamps, so flat mirrors went black in it: the links' flanks, the case's sides, the
crown's cap and the low half of the bezel. `mirrorSteel` in `finish.js` gives this watch's polished steel a least light there,
brighter above than below, with less of it on the bezel, whose dark side is what shows its notches. The parts get this steel in
place of the kit's (`index.js`). It is off in the plain light, at night and on the wrist. In the six views the
darkest polished faces measured there are now the bezel's foot and its notch walls, 61 to 66 of 255 on a ground of 11. The calfskin and
its stitching take more of the case's room than the kit gives matt parts, or they sank into the ground.

## On the wrist

Nothing was added for the wrist view (the W key, `?wrist=1`); it was checked at all four stops. On a wrist of 193 mm the steel
bracelet takes two more links and each is drawn 1.047 of its length, within the kit's 0.92 to 1.07; on 160 mm it gives up two
(1.033). The rubber and calfskin straps slide 17.6 and 17.5 mm through their keepers. Leaving the wrist gives back the same
triangles and draw calls every time.

## Estimates

What a reader could see, with how far off each might be:

- Heights inside the head: the dial's surface, the flange's slope, the hands' levels, the markers' 0.62 mm. No picture shows
  a section; they were fitted into the known 10.69 mm. Within about 0.3 mm.
- The depth of the seven key pockets (0.62 mm) and the height of the clasp's push-buttons. Within about 0.3 mm.
- The case's edges: the depth of the lug slots, the step between a pair of lugs, the crown's flutes and the height of its
  cross. The lug tips' lower corner may sit up to 0.4 mm lower on the real watch.
- The bezel's slight dome and its 0.07 mm chamfer, judged by how its reflections bend.
- The bracelet's thickness between the links and the wrist's shape. Worn, a real one closes to the wearer's size.
- The straps' thickness, padding and depth of relief, their clasp's blades and the height of its cover, and the hole in use
  (fifth on the rubber, third on the calfskin). The widths, lengths, holes and keepers were read off the maker's pictures.
- Everything under the rotor and in the movement's gaps that no picture shows: plain dark steel stands there.

## The front beside the maker's picture

Read the same way in the maker's front picture and in the Front view, both scaled to a 41.0 mm case. The Front view has
perspective, so what stands nearer the lens reads a little large.

| Radius or size, mm | Maker | Here | Off by |
|---|---|---|---|
| Edge of the sunburst | 12.3 | 12.25 | 0.4% |
| Outer edge of the minutes track | 13.85 | 13.85 | 0 |
| Foot of the flange | 14.5 | 14.5 | 0 |
| Outer edge of the seconds scale | 16.0 | 15.9 | 0.6% |
| Inner edge of the polished bezel | 17.05 | 17.4 | 2.0% |
| Floor of the notches | 18.4 | 18.6 | 1.1% |
| Outer edge of the tabs | 20.1 | 20.1 | 0 |

Laid over each other at half strength, the case outline, the six notches, the markers, the wording, the date frame and the
crown fall on top of the maker's.

## Not done

- The clasp and the levers do not open, and the crown does not pull out or turn.
- The extra half link that one dealer's watch has beside its clasp is not there; the maker's pictures do not show it.
- The other dials, the gold versions and the smaller sizes of the Overseas.

## Known faults

- In the plain light, seen from the front, the brushed steel below 6 o'clock is darker and bluer than in the maker's picture (123
  against 194, of 255). Above 12 o'clock it is close (226 against 218). The parts use the kit's steel unchanged.
- The calfskin's pale glints are thinner than the maker's, so the leather looks a little flatter. In the plain light it is
  darker from below than it should be.
- Tipped by 25 degrees or more, the movement's bridges go nearly white and their stripes lose contrast.
- The Geneva hallmark on the back and on the movement is a simplified drawing: a shield, an eagle's half and a key.
- The maker's rotor hub has a darker centre than any jewel here, and the seconds hand covers the C of CONSTANTIN in the frozen
  pictures, because their clock is fixed at 10:08:30.

## Measures

- 18 script files, about 3,900 lines.
- On the steel bracelet: 308,135 triangles, 124 draw calls, 20 textures. Rubber strap: 267,549 triangles, 101 draw calls.
  Calfskin strap: 366,415 triangles, 103 draw calls. The budget is 850,000 triangles and 300 draw calls.
- Triangles by part (steel): case and crown 34,502, bezel and crystal 25,200, dial 9,006, hands 2,343, back and movement 76,017,
  bracelet 43,230, clasp 9,092. The page draws some of them twice for shadows, so its total is higher than their sum.

## Checks run on the finished watch

All on the graphics card (ANGLE, NVIDIA RTX 5090) unless a line says otherwise, with the clock fixed at 10:08:30 on 26 November
2026 and any warning counted as a failure.

- Six standard views on the steel bracelet, in the plain light, in the display-case light and at night: exit 0, 0 warnings each.
- The same six views on the rubber strap and on the calfskin strap: exit 0, 0 warnings each.
- Fourteen close-ups: exit 0, 0 warnings. The cameras (name = azimuth, elevation, distance, aim x, y, z):
  `twelve=0,0,30,0,8,6` `date=0,0,30,9,0,6` `bezel=22,22,40,6,12,6` `low=70,0,60,0,0,6` `crown=82,8,34,22,0,2`
  `side-crown=90,0,75,0,0,2` `lug=-28,35,42,-10,22,2` `underlug=25,-55,60,0,-24,-6` `clasp-top=0,-75,45,0,0,-52`
  `clasp-side=90,-15,70,0,0,-45` `links=-35,45,60,0,30,-8` `inside=143,12,50,0,-28,-28` `back-tip=155,14,42,0,0,0`
  `back-low=205,-18,42,0,0,0`
- On the wrist, one page load for each strap: all four stops at 193 mm, and the steel bracelet at 160 mm too. No messages.
- On the real page it was ready in 5.2 seconds in one run and 6.2 in another, and drew 60 frames a second at 900 by 900 and a
  scale of 2 (longest frame 17 ms), on a computer that other builds were using too. The straps stay dark in the night view.
- Console: no messages. The flat dial: no messages, with and without WebGL.
- In a real page with the clock running: the time and date are the reader's own, the watch turns when dragged, the night view
  goes on and off, and each strap was put on three times with the same counts every time, so nothing is left behind.
- Without a browser: the bracelet loop closes (largest turn 16.4 degrees); hands right at six times and the date on eight days,
  the ends of 28, 29, 30 and 31 day months included; no part has a bad number, no surface faces the wrong way.
- These checks were made to fail on purpose first: thickness, the bracelet's segment count, the case's outline, width, lugs,
  crown and triangle limit, and the straps' own checks.
- The Rolex GMT-Master II, as a check that nothing shared changed: 736,705 triangles and 253 draw calls, the same as before.
- The flat dial's still was drawn in software, as `tools/flat-stills.mjs` advises, by the same code limited to this one watch.

## Not checked

- Phones and tablets, Safari and Firefox, and a slow graphics card.
- No one has compared the colours with a real watch, only with pictures.
- The case's draw-call limit and the kit's own loop check on the straps have not been seen to fail.
