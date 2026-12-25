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
- `rooms.js`, `finish.js`: the metals. They are the kit's polished and satin steel with other settings, and mirror three rooms of this watch's own. See Light.

## Wording on the watch

Dial: the applied omega, OMEGA, Constellation, a star, SWISS MADE. Back: Constellation, Stainless Steel, the omega in an orbit globe, and the observatory
with eight stars in relief. Clasp: the omega over OMEGA. Crown: the omega in relief. All read off Omega's own pictures. Nothing was found, or made up, for the inside of the clasp.

## Behaviour and night

Two hands, no seconds, no date. Nothing can be pressed. **Nothing glows**: Omega names no lume and Monochrome writes of a "lack of lume throughout".

## Tricks, stated

- The dials are drawn so that they show the colour in Omega's pictures, whatever the light: they do not mirror the room. The small gold parts take most of their light from a room written for them.
- In the display case the metal shows the case's lamps and, under them, a dim copy of this watch's own rooms (`site/watch3d/families/datejust/caselight.js`). The polish uses a copy with its dark bars lifted (`POLISH_IN_CASE`): at their own depth, whole link flanks on the all-polished versions went as black as the page.
- The links' tops are made for the turns of this loop, so that the band is smooth; a real bracelet's links are all alike.
- The crown's grooves have painted shade in the wall that looks down.
- The brushed bezel is painted a little darker by the glass and lighter toward its outer edge, as much as in Omega's pictures at eight hours. The even room does not give that.

## Light

`about.light.rim` is 0.35: the kit's bluish side lamp burnt the claws at 3 to white, where the maker's pictures have them grey to black. The metals give back 0.3 of the
stage's hard lamps, which laid one white sheet over the brushed faces.

The metal has no shader text of its own. It is the kit's satin and polished steel with a room, a shorter streak and a coarser lay of the kit's own scratches, plus three
helpers the GMT-Master II and the Datejust use: `calm` (lamps), `golden` (gold) and `keepLight` (display case). The Santos solves the same fault with the same means,
rooms of its own, fewer lamps, visible lines and a color for every brightness, but writes them into its own shader.

- **Three rooms:** `POLISH` has dark bars that come up slowly and end in a crisp edge; `SATIN`, for case top and bezel, runs from dark over the dial to light at the sides of the ring; `BAND`, for the links, is one soft box after another, as far apart as the links are, so each link falls from light to dark.
- **They were worked out without the render queue:** the built shapes were drawn into a table of normals in node, the brightness of Omega's front picture was read off for every direction, and a preview drew the rooms on the shapes in seconds.
- **Gold is steel with a color for every brightness.** Omega's steel, Sedna and yellow fronts are the same picture but for the metal, so the colors could be read one against the other: brown in the dark, pale in the light, on average within 2.5 of 255.

## Estimates

- No side view of any small size was found. Heights come from one three-quarter picture through its solved camera, good to about 0.1 mm at the case; the back's rings, the blades' thickness and the links' undersides are looser.
- The rooms are fitted to the front pictures only. In the middle, brushed links and case top are 4 to 13 of 255 darker than on Omega's front and the brushed bezel 22; on the polished versions links and case top are 5 to 9 lighter and the bezel 39 darker. How they look from other sides is by eye.
- The heights of the markers, stones and holders.

## Known faults

- The rounded ends of two claws, upper right and lower left, are nearly black on every version. Omega's picture of the polished black watch has them so; on its brushed and two-tone pictures they are light. One room serves all.
- In the studio light a small bluish glint of the side lamp stands in the dark end of the claw at the upper right. On the polished versions it reads 177 where Omega's is 43; the claw at the lower left is right (37 for 52).
- Close up, the grain on the bezel runs in longer arcs than on Omega's.
- The pale dials (mother-of-pearl, silk, frosted silver) are a light grey in the display case and white in the studio light: less light falls on them there.
- The clasp's inside is plain: Omega's pictures show no lettering there that can be read.
- Omega sells it with 7 or 8 links a side; this one has 7.
- The hallmarks inside the first links are left out: no picture shows them sharply enough to read.
- On the 29, 16 sliver faces in the bracelet's notches are wound the wrong way. They are too thin to show.
- Which way up the clasp's OMEGA stands on the wrist is inferred, not read off a picture: upright for the wearer who turns the wrist over.

## Measures

About 518,000 triangles and 80 draw calls for the 28 and the 25, 586,000 and 114 for the 29 with its movement; the versions with diamond markers have about 20,000 more triangles. On screen in 1.4 to 1.8 seconds on a graphics card.
Laid half over Omega's front at one scale, case, bezel, claws, numerals, dial, markers, hands and print of the 28 and the 29 meet within a line's width.

## Checks

- The figures (`dims.js`), the loop and the surface of the band: no failure in any size, and each check was seen to fail with a figure broken on purpose.
- Six views of each size, by day and at night, strict: no warning. All 30 versions were looked at beside Omega's fronts, and in the display case.
- Going through every version three times brings geometry and texture counts back to the same numbers.
- Wrist: 125 to 200 mm on the feminine arm, 160 to 215 on the other, nothing deeper than 0.25 mm. In the hand and from the back: clear. Sleeves: 675 tried, none touches.
- No polished face goes black in the six views, in the studio light or the display case. The only patches under 55 of 255 are the slots round the link pins and the ring round each pin, which are dark on the real watch.
- At night nothing glows, stones and aventurine included; polished edges and hands catch the moonlight of the night view.
- Phone levels light and lightest, the flat dial, and WebKit with an iPhone profile: clean.
- Close-up cameras: dial 0,0,45,0,0,5; hands 35,12,34,0,0,5; star 0,-20,30,0,-5,5; numerals 0,20,32,0,12,5; claws 60,25,40,12,0,3; crown 80,18,40,15,0,2; links 70,40,50,4,20,-3; links from the side 90,3,42,0,20,-6; clasp 180,0,60,0,0,-36; the 29's movement 165,25,34,2,2,-3.
- Not checked: a real phone, Firefox, the frame rate.
