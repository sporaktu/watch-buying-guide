# Rolex Datejust 41, all versions: notes on the 3D model

A tribute model for a site that makes no money. Every shape is drawn in code; no picture, font file or outline of the maker's
is in it. Sizes and their sources: `dims.js` and `research/watch3d/datejust-41-126300.md`. The part files are shared by the sizes of
the Datejust and stand in `site/watch3d/families/datejust/`; this folder holds what is the 41's own.

## Which watch

Every Datejust 41 on rolex.com on 2026-12-21: 114 references of the 126300, 126334, 126303, 126333, 126301 and 126331, listed in
`models.js`. It opens as 126300-0005: Oystersteel, smooth bezel, white dial, Oyster bracelet, calibre 3235, 100 m. The maker's own
pages were read, and its front pictures are the main source.

## What differs from the task

- The task's facts hold: 126300, all steel, smooth bezel, white dial, batons with Chromalight, date at 3, calibre 3235, Oyster.
- "41 mm" is the maker's nominal size. The case measures 39.8 mm across at 9 to 3 on the maker's pictures, and is built so.
- The dial also prints figures at every five minutes (5, 10, 15 ... 60), and at 6 it says SWISS, a small coronet, MADE. Earlier
  126300 dials carry a 30 there instead; the current page does not.
- The case back is solid, so the watch as worn shows no movement. Its calibre 3235 is there when the watch is taken apart (below).

## How a version is put together

`about.options` (site/watch3d/kit/options.js) holds the four axes and the references; `?ref=126334-0009` opens one. Case, back and
crystal are built once. The rest is three units, and a change builds only the units it touches and frees the old ones:

| Unit | Parts | Changes with |
|---|---|---|
| face | dial, hands, date lens | dial, gold colour |
| ring | bezel, crown | bezel, metal |
| band | bracelet, clasp | bracelet, gold colour |

- `faces.js` has a row of data for each of the 22 dials; `dial.js` draws the bars, `roman.js` the two Roman layouts, `diamonds.js` the
  set ones. A file is fetched only when a version needs it.
- Gold is the steel's own reflections taken through two colours, one for the shadows and one for the lights (`golden` in
  `finish.js`), fitted to Rolex's pictures of the same bezel in all three metals.
- The fluted bezel draws its own stripes: two tables of 144 tones, for the faces on either side of a ridge, read off Rolex's front
  picture. A face takes the tone of the direction it mirrors, so the stripes run through the flutes as the watch turns.
- The number between the lugs is that of the version.
- White gold is on the bezel only, as Rolex makes it: the crown and bracelet of that watch are steel.

## How it was built

The lead measured, wrote `dims.js`, `band.js`, the finishes, the rooms and the date lens, and judged every picture. Subagents
built the case and crown, the dial, the bracelet, the clasp, the hands, and the bezel, crystal and back; for the other versions the 22 dials and the Jubilee.

All files named here without a folder are in `site/watch3d/families/datejust/`.

- `build.js` puts the parts together and changes versions. Its header is the contract between the parts.
- `size.js` turns a watch's `dims.js` into the size the parts are made for. A figure of the 41 that stands in a part file is the default;
  another size gives its own under the same name (`size.own`).
- `finish.js` holds this watch's materials, `rooms.js` what its polished steel mirrors.
- `coronet.js` draws the coronet for the dial, crown, clasp and the small printed mark.
- `band.js` solves the bracelet's loop without drawing anything, so it can be checked in node.

## What is modelled

- **Case:** mid-case with four lugs, polished on top and at the sides, brushed underneath; slotted lug holes inside; the reference
  and ORIG. ROLEX DESIGN engraved between the lugs, as on the watch, where the end links hide them.
- **Crown:** 22 teeth (counted by fitting the front picture), domed end, coronet over one bar for the Twinlock seal, over two dots on
  the gold crowns.
- **Bezels:** one smooth turned ring, or the fluted one: 74 flutes (counted on Rolex's front picture) with straight ridges and flat
  faces, a plain ring inside them and a plain skirt under them.
- **Crystal:** flat sapphire with a wide rounded edge, 0.95 mm proud; the Cyclops on top.
- **Dials:** 22, in four layouts. All have the four blocks of text, the applied coronet, a bevelled date window with a printed disc and the
  engraved rehaut. Bars: ten applied batons with sunk lume, minute track and figures. Roman: applied metal numerals inside a railroad
  track. Green Roman: black numerals with a green rim, minute figures and one lumed bar at 9. Diamonds: ten round
  stones, each in an eight-sided gold setting, inside a track with small Roman figures. Grounds: lacquer, sunray, and the green one that runs to black at the edge.
- **Hands:** hour and minute batons, each a roof with a pale and a dark face, with a lume strip on the dials that glow; plain seconds needle with a bar tail.
- **Oyster:** 6 links above and 5 below, brushed outside rows, polished centre row, polished sides, screws at the last three
  joints of the lower half and pins at the last three of the upper.
- **Jubilee:** 11 links above and 8 below, each five pieces in two sets that sit half a link apart, every piece the same half round
  seen from the side; brushed outside rows, three polished rows between them, screws and pins at the last links before the clasp.
- **Clasp:** Oysterclasp, closed, on both bracelets: cover in two pieces parted by the curved split, raised polished centre strip, coronet, folding
  blades and hinges inside.
- **Back:** screwed, solid, plain: a brushed ring, the ring of tool flutes, a polished cone and a flat brushed disc.

## Wording on the watch

- Dial: ROLEX / OYSTER PERPETUAL / DATEJUST; SUPERLATIVE CHRONOMETER / OFFICIALLY CERTIFIED; SWISS (coronet) MADE.
- Rehaut: ROLEX repeated, with a coronet at 12.
- Between the lugs: the reference at 12 and ORIG. ROLEX DESIGN (read off a dealer's photograph of a 126300).
- Case back: plain, as photographed. The clasp's inside is left plain: no photograph of its engravings on this reference was
  found, and nothing was invented. The serial number on the rehaut at 6 is left out for the same reason.

## Straps

None apart from the options: the Oyster and the Jubilee are one of their axes.

## Behaviour

Hours, minutes, a seconds hand that beats eight times a second, and the date, which changes at midnight. The Cyclops enlarges
what lies under it, hands included, as they pass.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| The ten bars, and the bar at 9 of the green numerals | `F.lume` | #009ea7 | 0.5 | the maker's night picture, one flat colour |
| Hour and minute hand strips of those dials | `F.lume` | #009ea7 | 0.5 | the same |

Nothing else glows: not the seconds hand, the coronet, the date or the print, and nothing at all on the Roman and the diamond dials, whose
hands carry no lume on Rolex's pictures. Half strength, because the kit adds a halo to the glow
and at full strength the two clip to plain cyan. Gold parts and the champagne dial stay a little more visible at night than steel (about 19 of
255 against 1): the site's tone curve darkens greys more than colours. They do not glow.

## Tricks, stated

- **The lens is worked out, not refracted.** Each mesh of the dial and hands is drawn twice, outside the lens and, enlarged, inside it.
- **The lens's edge** is a thin veil of black: its own clear skins can only add light, which a white dial does not show.
- **Polished steel mirrors small painted rooms** (`rooms.js`), one for each kind of surface, not the studio. They put the black
  bands where the maker's front and side pictures have them, and they stand still as the watch turns.
- **The hands' two faces** are kept one pale and one dark whatever the hour, as in the maker's picture.
- **The bezel's thin inner bevel and the crystal's rim** carry a grey that goes round the dial, read off the front picture.
- **The bracelet's brushed rows** mirror a room painted along the streaks a scratch draws, so that a link is bright in its body and dark
  where its ends roll away, as on Rolex's front picture. The kit's own steel alone left the links below the dial dark and blue in the studio light.
- **The fluted bezel's 148 faces** take their tones from two tables read off Rolex's front picture, by the direction each face mirrors.
- **Gold is steel, coloured by how bright it is**: nearly grey in the blackest places, full gold in the middle, pale in the highlights. The
  curve comes from Rolex's renders, which are the same picture in every metal.
- **Numerals, settings and stones** take most of their tone from small painted rooms of their own in the studio light.

## Light

White lacquer on a pale page needs its edges: the grey rehaut, the black lines inside the bezel and the markers' dark faces carry
the picture. The dial reads 247 to 248 of 255 from three angles; the maker's picture has 252.

In the display case, the page's light by day, the kit's lamps take over from the painted rooms. The drawn light on numerals and settings
fades out there, so that the metal flashes, and the stones carry the kit's gem tag, which adds glints and fire.

That room is nearly black between its lamps. The tall flat flank beside the crown mirrored only that (32 of 255 below the crown), and so did the
sides of the links and the clasp. There, and only there, these two steels keep a dim copy of the room they mirror in the studio, under the
lamps (`site/watch3d/families/datejust/caselight.js`). They are steel in every metal the watch is sold in; the gold is as it was. The 36 and
the Explorers wear the same.

## Taken apart

[docs/watch3d-apart.md](../../../../docs/watch3d-apart.md) tells how the three views work. `site/watch3d/families/datejust/apart.js` has the watch's own parts, `look-3235.js` beside it the calibre's finishes, its
rotor and its kits, `site/watch3d/calibres/3235.js` the shapes. Sources: `research/watch3d/datejust-41-126300.md`.

- **As photographed:** perlage on the plate, on both faces of the calendar plate and on the bridges' lower fields, its spots set in rings about the middle (in the barrel's pocket about the barrel), each ring over the next one out; gilt engraving (THIRTY-ONE, 31 JEWELS, ADJ., 5 POS.+TEMP., 3235, ROLEX GENEVA
  SWISS); two reversing wheels with wine-red rings; gilt wheels on steel pinions; blued screws on the dial side and plain ones behind; rotor with a dark heavy rim and a gilt coronet.
- **Date ring:** all 31 dates in the watch's own figures, on its own white ground, in the order photographed.
- **Train:** barrel 98 teeth; centre wheel 80 on a pinion of 12; third wheel 99 on 12; seconds wheel 84 on 11; escape wheel 20 on 7: one turn of the centre wheel an hour, 28,800 half swings an hour. The teeth of
  the barrel, third wheel and escape wheel were counted; those of the centre and seconds wheels and of the pinions follow from these.
- **Date jumper:** a lever with its own thin spring, behind the calendar plate in a channel of the main plate. Its nose, a round stud with two flats, stands through the plate between two teeth of the date ring. Its outline is
  read from a photograph of the calendar plate's back, to about 0.1 mm; its heights are estimates. The small bar beside it is riveted to the calendar plate and stays on it.
- **Winding by the rotor:** its gear of 54 teeth (counted on a film frame that shows it from below, good to one tooth) drives a small gold wheel of 23 (22 or 23 fit the photograph). The rotor's underside, a thick
  outer band and a step in to the thin plate, follows the same frame; its heights are estimates.
- **Estimates:** the case's bore (r 15.55) and thread, the seals' sections, the spring bars, the crown tube, and that the dial has no feet (none was seen). With the stem on the crown's axis there are 0.9 mm between the dial and its
  seat on the calibre, because the height of the stem is only good to 0.4 mm. Nothing shows it.

## Estimates

Marked [E] in `dims.js`, `band.js` and the part files. The larger ones: height of the dial's parts under the crystal, the lens's focal
length (from how much it enlarges), the shape of the date figures other than 2 and 8, lume depth, tooth depth of the crown, the
clasp's blades and hinges, the underside of the end links.

## Known faults

- Jubilee: the used watch it was counted on has 12 links above the case; one is left out here, so that the band lies as close as the
  Oyster. The light and dark bands on its polished rows are a little busier than on Rolex's pictures, its outside rows a little too even.
- The fluted bezel's stripes are fitted from the front. From other sides they are what that table gives, not checked against a picture.
- The rehaut's lettering is a little stronger along the bottom than on Rolex's picture, where it almost fades out.
- Seen from far to one side the date slides out of its lens. A real lens does this too; how far out it does is worked out, not checked.
- The links bow a little less across the wrist than on the maker's side view: more bow fails the kit's band check. The first link
  above the case sits about half a millimetre high at its far end.
- The prongs of the coronet at 12 show small steps at their edges from closer than about 25 mm.
- The words between the lugs are set in the site's own type, not the engraver's.
- The clasp's blades, hinges and the inside of its cover are estimates: no picture of an open one of this size was found.
- Now and then one frame comes out wrong soon after a change of version. Seven frames after 185 changes differed from the rest in 195
  to 1,122 pixels, each a single frame, at most 22 frames after its change; the largest lacked the hour hand's metal, what the other six
  lacked is not known. A second run of 89 changes had none, and neither had 11,800 frames of a watch nobody changed. The cause is not
  found. It is not this watch's alone: just after opening, other watches have lost a part the same way (pull request 86).

## Not done

No gem-set bezel: Rolex lists none for the 41. No fluted-motif or palm dials either: they are not in its list for this size today. The
clasp is shown closed.

## Measures

The steel 126300-0005: 727,164 triangles, 113 draw calls, no warnings. Over all 114 versions: 640,365 (126334-0038) to 769,604 (126303-0005) triangles, 94 to 119 draw calls. Changing the version takes
about 0.4 s (0.3 to 0.85) and leaves no more geometries or textures behind than the first time each was shown. Dial canvas 4096 for colour, 2048 for
its surface.

Against Rolex's front picture (square on, from 440 mm, scale fitted): widths within 0.5% from the lower lugs to 17 mm above the middle,
crown reach within 0.5%, tip to tip of the lugs 46.5 mm against 47.0. The fluted bezel's 148 faces lie within 30 of 255 of Rolex's tones
(5 on average), the 22 dials' grounds within 3.6 to 8.7 on average. The case back is shaped after one dealer's photograph.

## Checks run on the finished watch

- All 114 versions, one after another: each shows its own reference, no warning, clean console.
- A version put on by a change is the same picture as the same one opened from its address, in the display case and at night (four
  versions; the kit's two-strap watches Portugieser and Pelagos 39 too). Seen to fail with the stage's undressed copies switched off.
- On the wrist (the kit's wrist view), by day and at dusk: a version put on there is the same picture as the same one opened there and
  then put on, and 27 changes there leave geometries and textures as after three.
- Six views, strict, at double scale, of 126300-0005 and 126333-0010: no message in the console, no warning, no failed request.
- `checkDims()` finds nothing and has been seen to fail; the band check passes for both bracelets and has been seen to fail with a wrong
  number of links.
- The GMT-Master II draws the same 736,705 triangles in 253 calls as before.
- On the page: opens in 1.7 s, a version from its address in 1.4 s; the white dial loads no other version's files; the options change
  the address and the caption together; 1440 x 900, 390 x 844, 844 x 390 and 740 x 360, on the page and in full screen (RTX 5090).
- 3,420 choices tried in node: each lands on a version Rolex sells.
- `node tools/data.mjs --check` and `node tools/embeds.mjs --check` pass.

## Not checked

Firefox, Safari and a real phone; the speed on a slow computer; the fluted bezel and the sunray dials from other sides than Rolex's pictures
show; the back's plain finish beyond one dealer's photographs.
