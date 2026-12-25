# Grand Seiko White Birch (2026): notes

Where each figure comes from: `research/watch3d/gs-birch.md`. The shared numbers: `dims.js` (the head) and `band.js` (the
bracelet). A figure a part measured better for itself is in that part's file, marked `NOT IN DIMS`.

## Which watch

The four watches of the Evolution 9 case renewed in June 2026 that wear the birch pattern, as four versions of one entry:
SLGB009 (Spring Drive U.F.A., the one shown first), SLGH031 (Hi-Beat, white), SLGH033 (Hi-Beat, green), SLGH029 (Hi-Beat, the
black "Night Birch", titanium). Facts and most pictures are the maker's; views from the side and of the clasp are from
Fratello, Time+Tide, Revolution and Monochrome.

## What differs from the task

- Asked for: SLGH005 and SLGA009. Both have been replaced, by SLGH031 and SLGB009, and "UFB" turned out to be U.F.A., Ultra
  Fine Accuracy, the name of the new Spring Drive. So the Spring Drive here is the 9RB2 with 72 hours, not the 9RA2 with
  five days.
- Added: the green and the black Birch.

## How it was built

A foundation first (sizes, bracelet loop, finishes, the frame that swaps versions), then one builder a part: case with bezel,
bracelet with clasp, dial, and a movement each. Hands and back were built with the frame.

## What changes with the version

| | SLGB009 | SLGH031 | SLGH033 | SLGH029 |
| --- | --- | --- | --- | --- |
| Metal | steel | steel | steel | titanium, warmer and darker |
| Lug to lug | 47.2 | 47.0 | 47.0 | 47.0 |
| Pressed pattern | fine lines | deep ridges | deep ridges, green | deep ridges, black |
| Seconds hand | blued, steel cap | blued, steel pin | steel | steel |
| Back ring | broad flat ring, engraved there | wider window, engraved on the slope | the same | the same, with TITANIUM |
| Movement | 9RB2 | 9SA5 | 9SA5 | 9SA5 |

A part is built again only when something it depends on changes (`KEY` in `index.js`).

## What is modelled

- Case with four faceted lugs, crown with its pocket, bezel, box crystal, and a back that is a different shape on the two calibres.
- Bracelet of seven links a half with a pin at every joint, end links, and the clasp with its folding blades, side buttons and
  three-step slide. It is shown closed.
- Two dial patterns, pressed: `birch.js` reads the lines of each off the maker's front picture and gives them a height.
- Both movements as parts. 9RB2: bridge, plate, coil block, glide wheel, barrel, reserve hand, rotor. 9SA5: balance with its hairspring
  and studs, double escapement as far as it shows, barrels, train, bridges, rotor.

## Wording on the watch

As read on the maker's pictures; the list is in the research file and in `looks.js`. What could not be read is left plain:
the boxed mark and case code on the green one's back, which no picture shows, and the engraving under the end links and inside
the clasp.

## Straps

None. The bracelet is the only thing Grand Seiko sells these on.

## Behaviour

- Spring Drive: the seconds hand glides. Hi-Beat: ten steps a second.
- The date is live. Pressing the back gives the rotor a push.

## Lume

None. Grand Seiko names none and none shows, so nothing glows at night.

## Tricks, stated

- The dials' tone is painted, and the site's light may move it only so far (`painted` in `dial.js`), because the studio's lamp would
  wash the white ones out and the display case would darken them.
- Markers and hands mirror a drawn window (`windowed` in `finish.js`); the site's own room gives these small faces one flat grey.
- The case, bezel, links and clasp mirror three rooms of the watch's own (`rooms.js`), read off the maker's front and three-quarter
  pictures with the model laid under the maker's cameras: one for the Zaratsu faces, one for the links, one for the brushed case. They
  are the kit's own steels with settings: `M.polished`, `M.brushed`, and `M.brushedAO` where a part carries painted shade. `calm` from
  the Datejust takes four fifths of the stage's hard lamps off them.
- In the display case the same steels keep a dim copy of their room (`keepRoom` in `rooms.js`). It is the Datejust's `keepLight` with a
  lower floor: 0.12 for 0.4, because 0.4 turned the dark sweeps grey.
- The ring inside the crystal and the movements' cut bevels keep a drawn least light (`withRoom` in `finish.js`).
  All drawn lights go out at night and are off on the wrist.
- The green and black dials go darker as they tip (`tipped` in `dial.js`), as in the maker's three-quarter pictures.
- Ground that the hands and print cover in every picture is filled in with pieces of the same pattern from elsewhere on that dial.
- The three Hi-Beats share one pressing. The real ones differ a little from watch to watch.
- Shade in the bracelet's joints, on the movements' plates and round the markers is painted.
- The movements' fine lettering is painted shade, except the words on the rotors and the 9SA5's gold.

## Light

`about.light` is unchanged.

## Estimates

Marked `[E]` in the code. The ones that matter most: heights inside the movements (good to about 0.15 mm), the wheels seen through
holes, the inside of the clasp, the rear face of the bracelet's end links, and the crystal's inner face.

## Known faults

- From three-quarter the dark sweep under the bezel is narrower and paler than in the maker's picture, and each link goes from pale to
  dark more softly. The brushed ring on the bezel is more even than the real one.
- In the display case the lamps lay small bright points on the bezel, which the maker's pictures don't have.
- From three-quarter the Spring Drive's bark shows as fine upright streaks; the maker's shows pale curved ridges.
- 9SA5: the balance rim is lit too evenly, and the hairspring shows about four turns of seven.
- 9RB2: the bridge is brighter right of the rotor's hub than in the maker's picture, the jewels are a flatter pink, and the setting
  works at the lower left of the crown's side are simplified.
- A picture now and then lacks one large mesh (the hand, the bracelet, the room). With `tools/held-depth.mjs` as it is: 8 of 148 pictures
  of this watch, none of 116 of the Lake Suwa and the Sinn 556. With other scripts at the same views: none of 912. No graphics error was
  reported and the cause is not known. Look at every picture, and shoot again if a part is missing.

## Not done

- The clasp does not open, and its three steps are fixed at one place.
- The crown does not pull out.
- Other dials of the same case (Lake Suwa, Atera Valley, Genbi Valley and Mt. Iwate) are not Birch patterns and are not here.

## Measures

17 files of code, 3,770 lines. In the hero view: SLGB009 403,039 triangles and 103 draw calls; SLGH031 413,601 and 109; SLGH033 and
SLGH029 413,777 and 107. 23 textures (21 on the Hi-Beats). Movements: 9RB2 91,802 triangles in 22 draw calls, 9SA5 103,028 in 30. Dial
2,853 in 12. Load 1.7 to 2.3 s and 61 frames a second on an RTX 5090, at twice the pixels.

## Checks run

Chromium on an RTX 5090 unless said otherwise; every one passed.

- Six views of each version, the Spring Drive and the Night Birch at night, and the display case: no warnings.
- Sixteen close-ups on each movement's version: dial, numerals, logo, date, handstack, bezel-edge, crystal-edge, crown, lug, flank,
  end-link, links, clasp-out, clasp-side, movement, movement-low.
- `checkDims()` for both lug lengths and `checkBand`, each first seen to fail on a wrong number.
- Wrist depth at 160, 193 and 215 mm, and at 125 and 150 mm on the feminine arm: at most 0.28 mm (limit 0.29). In the hand and case
  back up, both calibres: at most 0.10 mm. Cuffs on both arms: none cuts in.
- Versions changed round four times with the same counts of geometries and textures; an unknown reference refused; the last of three quick
  wishes wins; glide and ten steps a second measured; the date over midnight and month end; a mouse press on the back.
- Flat still, and the flat dial with and without WebGL. The GMT-Master II's six views unchanged.

## Not checked

Firefox, a real phone, and frame rate on a slower graphics card.
