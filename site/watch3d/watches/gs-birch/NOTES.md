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
- Zaratsu faces, narrow edges and brushed steel keep a least light of their own (`withRoom` in `finish.js`), so that none goes black.
  Both drawn lights go out at night and are off on the wrist.
- Ground that the hands and print cover in every picture is filled in with pieces of the same pattern from elsewhere on that dial.
- The three Hi-Beats share one pressing. The real ones differ a little from watch to watch.
- Shade in the bracelet's joints, on the movements' plates and round the markers is painted.
- The movements' fine lettering is painted shade, except the words on the rotors and the 9SA5's gold.

## Light

`about.light` is unchanged.

## Estimates

Marked `[E]` in the code. The ones that matter most: heights inside the movements (good to about 0.15 mm), the wheels seen through
holes, the inside of the clasp, the rear face of the bracelet's end links, and the crystal's inner face.
