# Omega Constellation 28 mm, fifteen versions, by default ref. 131.10.28.60.05.001

The first size of the Constellation family (28, 29 and 25 mm, 30 versions). The part files are shared and stand in `site/watch3d/families/constellation/`;
each size's folder holds its measurements (`dims.js`) and its versions (`models.js`). The notes on how the parts are built are here; the 29's and the
25's own points are in their folders. Every figure's source is in `research/watch3d/constellation-small.md`.

## Which watch

The current generation, every version Omega's US site lists in 25, 28 and 29 mm with a plain numeral bezel: 11 without stones and 19 whose only
stones are the hour markers. Omega lists 78; the other 48 have a bezel set with diamonds and were left out on purpose. Full gold comes only with such a
bezel, and none is sold on a strap.

## What differs from the task

- There is no plain all-steel 29 mm Co-Axial: both steel ones have diamond markers. There is no two-tone 25 mm without them either.
- The bars are gold on a two-tone watch, and so are bezel, claws and crown. Only the four steel watches in black, silver (28 and 25) and peacock blue are polished
  all over; the rest have a brushed bezel, case top and links with polished bars, claws and flanks.
- The bezel has no III and no IX: the claws stand there. IIII has four strokes.

## How it is built

| Unit | Parts | Changes with |
|---|---|---|
| once | back, crystal; the 29's movement | never |
| case | case | finish (polished or brushed) |
| dial | dial with its wall and date | dial, its gold, metal |
| markers | omega, star, batons or stones | markers, their gold |
| hands | hands | their gold |
| ring | bezel | metal, finish, colour of the numerals |
| grip | claws, crown | metal |
| band | bracelet, clasp | metal, finish |

- `size.js`: the case's surfaces. Its top is a cone round the dial's axis, and a flat facet cuts it at 12 and 6: the half-moon's curved line is where they meet.
- `bezel.js`: the numerals are cut into the ring with walls and a pitted floor. Two drawings, a broad one on brushed bezels and a fine one on polished ones. On the light blue, pink, green and
  purple watches they are filled in the dial's colour. The claws are parts of their own, two at each side, wrapped over the ring's edge and down the flank, with the middle piece of the ring between them.
- `band.js`, `bracelet.js`: seven links a side, a short one, and the clasp. Each link carries a tongue that runs under the polished bar into the next one. The bars run the whole width here and on the 25.
- `clasp.js`: a folding clasp with two pushers, both blades, and the omega over OMEGA on the cover.
- `markers.js`: batons, or round stones in gold holders, each a part of its own on the same dial. The stones are the kit's brilliant cut (`site/watch3d/kit/gems.js`), 57 facets and more, each turned its own way.
- `dial.js`: eight grounds, all drawn in the shader: lacquer, sunray (three patterns of fans, read off the pictures), mother-of-pearl, silk, frosted silver, and aventurine, which has three sheets of flakes at three depths that answer the light one by one.
- `rooms.js`, `finish.js`: polished and brushed metal each mirror a light room of their own in the studio. See Light.

## Wording on the watch

Dial: the applied omega, OMEGA, Constellation, a star, SWISS MADE. Back: Constellation, Stainless Steel, the omega in an orbit globe, and the observatory
with eight stars in relief. Clasp: the omega over OMEGA. Crown: the omega in relief. All read off Omega's own pictures. Nothing was found, or made up, for the inside of the clasp.

## Behaviour and night

Two hands, no seconds, no date. Nothing can be pressed. **Nothing glows**: Omega names no lume and Monochrome writes of a "lack of lume throughout".

## Tricks, stated

- The dials are drawn so that they show the colour in Omega's pictures, whatever the light: they do not mirror the room. The small gold parts take most of their light from a room written for them.
- In the display case the polish shows the case's lamps and, under them, this watch's own room at 0.4 of its strength.
- The links' tops are made for the turns of this loop, so that the band is smooth; a real bracelet's links are all alike.
- The crown's grooves have painted shade in the wall that looks down.

## Light

`about.light.rim` is 0.35: the kit's bluish side lamp burnt the claws at 3 to white, where the maker's pictures have them grey to black. The brushed metal returns 0.3 of the
stage's hard lamps, which turned the links by 12 a flat cream, and the polish 0.2 of them in the studio.

## Estimates

- No side view of any small size was found. Heights come from one three-quarter picture through its solved camera, good to about 0.1 mm at the case; the back's rings, the blades' thickness and the links' undersides are looser.
- The colours of the light rooms were fitted by hand to 24 places on the fronts. The average is within 5 of 255 in red and green on the five versions measured last (up to 9 in
  blue on yellow gold); single places are about 22 off on brushed and two-tone watches and 46 on the polished ones.
- The heights of the markers, stones and holders.

## Known faults

- Omega's polished steel has harder black lines along every edge than ours, and on its picture of the black 131.10.28.60.01.001 the claws at the upper right and lower left are
  nearly black (43 and 52 of 255) where ours are light (226 and 135). The same two are light on the brushed and two-tone pictures, so one room cannot give both.
- The pale dials (mother-of-pearl, silk, frosted silver) are a light grey in the display case and white in the studio light: less light falls on them there.
- The clasp's inside is plain: Omega's pictures show no lettering there that can be read.
- Omega sells it with 7 or 8 links a side; this one has 7.
