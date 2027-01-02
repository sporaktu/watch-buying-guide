# Tudor Royal 40 mm, all six versions, by default ref. M2840D1A3-0002

The part files are shared by the sizes of the Royal and stand in `site/watch3d/families/tudor-royal/`; this folder holds what is the 40's own:
its measurements (`dims.js`) and its versions (`models.js`). The notes from "Which watch" on were written for the first build, the steel and gold
watch with the champagne dial, and hold for all six unless the table below says otherwise.

## The versions

Tudor sells the 40 mm in six versions, and all six are here (`research/watch3d/tudor-royal.md`). It opens as M2840D1A3-0002, which draws as it
did before the others were added: the same thirteen views before and after differ in at most 0.001 per cent of their pixels.

| Unit | Parts | Changes with |
|---|---|---|
| once | case, back, crystal | never |
| face | dial | dial |
| hands | hands | the dial's metal and lume |
| ring | bezel, crown | metal |
| band | bracelet, clasp | metal |

- A change builds only the units it touches and frees the old ones (`site/watch3d/kit/versions.js`): 1.2 to 1.4 s for a new dial, since the
  dial's canvas is 4096 pixels a side.
- `faces.js` has a row of data for each dial, `roman.js` the numerals and their track, `finish.js` the two metals.
- The steel bezel, crown, slim rows and clasp mirror the light room the steel ring already had. The bezel's flats have a grey floor of their own,
  or two in three would show the studio's dark side.
- Pale print is drawn finer than black, as Tudor prints it.
- The clasp's shield and the crown follow the metal: gold on the gold watch, steel on the steel one.

What is not exact: the darkest quarters of every dial are lighter than in the maker's picture, and the steel bezel's flats run from 192 to 253
where the maker's run from 208 to 237.

On the wrist `tools/wrist-depth.mjs` passes at 160, 193 and 215 mm: nothing lies deeper than 0.25 mm in the skin (limit 0.29).

## The four reimagined versions

Not Tudor's (docs/watch3d-reimagined.md): the steel watch with the silver dial, M2840D1A0-0004, as it would look plated all over in 20 microns of
yellow gold, `reimagined-plated-18k` and `reimagined-plated-24k`; and the steel and gold watch with the champagne dial, M2840D1A3-0002, plated
the same way, `reimagined-plated-18k-champagne` and `reimagined-plated-24k-champagne`. No shape is new.

- Gold: case, end facets, slots, bezel and the ring inside it, crown and its tube, every link, pins, clasp inside and out, case back and its engraving.
  The ring inside the bezel is gilded because a plater takes the crystal and the movement out and dips the rest.
- As on the watch it is a take on: dial, print, windows, discs, rehaut, crystal, lume, and the hands and markers, which on both references are yellow gold already [M].
- `finish.js`: the bezel, crown, slim rows and shield wear the trim of the steel and gold watch (for 24 kt the same with its three golds moved); all other steel wears a
  coat, its own material with a gold for each brightness, so the grain, the light room and the floors stay. The grain keeps 85% of its depth [E].
- 18 kt is fitted to Tudor's picture, bezel against bezel; 24 kt is that times the measured difference between fine gold and 18 kt 3N. Both are explained at `COAT`.
- `case.js` and `back.js` are built once for all versions: `wearer()` changes their metal.

## Which watch
The 2026 Royal in its 40 mm size: steel case and five-row bracelet, solid yellow gold bezel, champagne sunray dial with
applied gold sticks, day at 12, date at 3, calibre MT5633. Sources, figures and their marks are in
`research/watch3d/tudor-royal-gold.md`. The maker's page and its large pictures were measured; two press articles
gave the thickness, the lug to lug and the side, crown and case-back photographs. Marks used here: [M] the maker's page,
[P] press, [R] read off a photograph, [E] estimated.

Ruled out as the first build: the 40 mm's other five versions (built since), the 36 and 30 mm, and the 2020 41 mm M28603 it replaced.

Not found: a straight-on photograph of the 2026 case back, any back of the 40 mm two-tone, the lume glowing.

## What differs from the task
- A 40 mm Royal exists, and the 28, 34, 38 and 41 mm are gone: the 2026 family is 30, 36 and 40 mm. So the 40 is built.
- The champagne 40 has applied gold sticks, not Roman numerals. The Roman numerals are on the brown one.
- The movement is the MT5633, a COSC chronometer with about 70 hours, not the T603 of the 2020 watches.
- Day and date are there, as believed. The gold on the bracelet is two slim rows between three steel ones, not a centre link.

## How it was built
Claude Opus 5.6 throughout. The lead measured the maker's pictures, wrote `dims.js` and `band.js`, and built the bracelet,
clasp, hands, back and shield. Three helpers of the same model built the case and crown, the bezel with its ring and
crystal, and the dial. Cheaper helpers (Haiku) did the picture searches.

## What is modelled
- **Case:** one integrated body, satin top falling from the bezel as a cone, a flat satin facet across each end with two
  square slots where the gold rows run in, one-piece polished flanks, a gold screw-down crown with 22 pointed flutes and
  the shield in relief.
- **Bezel:** 24 polished flats on the hours and half hours, 24 ribbed sections between them, a polished steel ring inside.
- **Dial:** sunray plate, black print, eleven two-facet sticks, twelve lume dots, 46 minute strokes, two sunk windows with
  their discs, and a rehaut that mirrors the minute strokes and SWISS MADE.
- **Bracelet:** 8 steel links on the 12 o'clock half and 6 on the 6 o'clock half, as on Tudor's picture of the open watch: a bracelet sized to
  a wrist. As sold it has 11 and 8, ten of them removable (four dealers' photographs), two slim gold rows half a link out of
  step, dark gaps with their pins, a taper from 23.7 to 15.9 mm.
- **Clasp:** closed, off centre and level under the wrist: end piece, polished flip-up bar, catch plate with the gold
  shield, long cover, two blades and their hinge. The adjusting links have slotted screws on one side and pin ends on the other.
- **Back:** closed steel, brushed: a raised middle with the engraved ring, a cone falling from it to 144 pointed teeth, a flat band outside
  them, and the reference stamped in the case beside it. Measured on two photographs of a 40's back. The hollows at each end where the bracelet
  hooks on to its spring bars are not made.

## Wording on the watch
- Dial: Tudor shield / TUDOR / GENEVE; CHRONOMETER / OFFICIALLY CERTIFIED; SWISS and MADE either side of the dot at 6.
- Crown and clasp: the Tudor shield, no letters.
- Back, read clockwise, tops outward, twice round: shield, TUDOR GENEVE, shield, MANUFACTURE. Read off the 36 mm steel
  watch, the only 2026 back photographed; its clasp hides half of it, and of MANUFACTURE the last five letters show.
- Left plain: the place before MANUFACTURE. Tudor's other backs read CALIBRE MANUFACTURE and the ring's spacing fits that
  word, but no photograph shows it on this watch (`UNREAD` in `back.js` holds it back).
- Left plain: the underside of the case, which carries the reference and a serial number on the real watch (not seen on
  this size, and a serial would be invented). The clasp's wide blade is engraved shield / TUDOR / GENEVE on the face that
  lies against the cover; with the clasp shut it cannot be seen, so it is not drawn.
- The day is in English. Which languages the real disc comes in was not found.

## Straps
Sold on this bracelet only; no strap list.

## Behaviour
Hour, minute and seconds hands from the clock; the seconds hand moves in 8 steps a second (4 Hz [P]). The day at 12 and
the date at 3 show today. The bezel is fixed and the crown is screwed down, so nothing can be pressed or turned.

## Lume
| Part | Material | Colour by day | By night | Strength | Source |
|---|---|---|---|---|---|
| Hour and minute hands, bar in each | Grade A Swiss Super-LumiNova | pale cream #f3ead2 | green #9dff5a | 0.8 | material [M], day colour [R], night colour [E] |
| Twelve dots outside the sticks | the same | the same | the same | 0.8 | the same |

Nothing else glows: not the seconds hand, the sticks, the windows or the bezel.

## Tricks, stated
- **The gold returns more light than metal would and has a faint warm floor** (`finish.js`). In the kit's mostly dark
  studio a plain gold mirror goes olive where the maker's darkest gold is a deep warm brown. The floor is put out at night.
- **The satin steel has a floor under its dark side** (`litSteel` in `finish.js`), a faint light of its own that carries the
  grain and is put out at night. The kit's studio is dark below, so the case and links towards 6 came out at half the
  brightness they have in the maker's picture, where both ends are the same light grey. This departs from the playbook's
  rule to leave the kit's steel alone: the kit is untouched, but this watch's satin is a little lighter than its neighbours'.
- **The bezel's flats, the hands and the sticks use a softer, paler gold** than the polished parts, so each facet shows as a
  lit face and not as a lamp or a black room. The ribs carry painted shade in their grooves.
- **The crystal reflects much less than real sapphire** (3.5 per cent of the kit's), so the dial does not wash out when tipped.
- **The rehaut's reflection of the strokes and SWISS MADE is painted**, not a real mirror.
- **The polished steel mirrors a light room of its own** (`rooms.js`, handed out by `brightSteel` in `finish.js`): the case
  flanks, the clasp's middle and walls, the links' sides and the ring inside the bezel. In the kit's studio, which is mostly
  dark, they turned near black at many headings, where photographs show light steel with one soft dark reflection. The
  room's shades are set by eye against those photographs. It is a touch rough, because a true mirror showed a lamp's edge
  as a row of steps. Gold and satin steel keep the kit's studio; night dims the room, and the display-case light replaces it.
  In that light the links' flat sides and the clasp's walls went black (a flat mirror in a dark room finds no lamp), so they
  are tagged for its soft lamps (`EVEN` in `finish.js`).
  The parts one looks straight at, the case's sides, the clasp's cover and the slim rows, keep the sharp lamps and stand on a grey
  floor there (`CASE_FLOOR`), which the shader leaves out in the studio.
- **The steel ring's dark edges are painted**, light in the middle, with a thin dark joint against the gold, after the
  brightness across it in the maker's front picture.
- **The dial's brushing is drawn 102 degrees off the true radius** (`SUNRAY.turn` in `dial.js`). A real sunray lights up
  where the lamps say, and the studio's lamps would put the bright fans at 2 and 8 o'clock. Turned, they stand at 11 and
  5, as in the maker's picture. They still sweep round as the watch turns.
- **Dark fillers** shut the gaps between the bracelet's rows and under the slots.
- **Polished clasp pieces are satin inside**, which the real one may not be everywhere.

## Light
No `about.light`. `about.views` moves two views, Side and Clasp, 3 and 5 mm lower and a little farther off: the clasp hangs
towards 6, and from the stage's own cameras the bottom of the bracelet sat behind the buttons.

## Estimates
- **All heights but the total.** The thickness (11.4 [P]) is held; the split between back, case, bezel and crystal is read
  off levelled side photographs of the 36 mm watch. The crystal is flat: its top runs in one straight line with
  the bezel's in every side picture found, of the 2020 watch and of the 2026 one.
- **The back's sizes** come from the 36 mm back, photographed at an angle, unrolled and scaled.
- **The bezel's inner end:** groove depth 0.36 and crest drop 0.18 there; the outer ends were measured on the silhouette.
- **The clasp's arc, wall height, cover thickness and blades.** Length, width, plate positions and shield were measured.
- **The day names other than MONDAY** are drawn in the same hand; only MONDAY was seen.
- **The slots' depth, the flanks' slight bow, the nose of the case, the crown's relief** (0.13).
- **On the wrist** links are added on the 6 o'clock half, where the bracelet still narrows. Until 22 December 2026 the wrist view
  copied that narrowing link as it was, so on wrists from about 170 mm the outer edge stepped out by 0.4 to 0.5 mm at each copy, like
  a saw. The bracelet itself was right: off the wrist its edge is one line, to 0.05 mm. `kit/wrist.js` now makes the copies straight.
- **How the bracelet hangs:** the largest turn at one joint is 17.9 degrees. The clasp sits 7.5 mm towards 6 from the middle,
  level, and curved by about 16 degrees at each end (read off angled photographs). With eight links above, six below and two
  long rigid parts, no rounder loop closes.
- **The night colour,** as above.

## Known faults
- The engraved ring on the back has a blank stretch before each MANUFACTURE, where a word could not be confirmed.
- The dial's darkest quarters are lighter than the maker's: about 150 in brightness against 115 to 130.
- The light and dark sides of the date's frame are swapped against the maker's picture, because of where the studio's lamps are.
- The satin steel is lighter than the maker's above the dial (about 220 against 170 on the case) and, on the links below
  it, darker: the studio's lamps stand above 12.
- The bezel's flats are a little darker than the maker's in some places, and the ribbed sections vary more round the ring.
- The rehaut is about a quarter too light between 4 and 5 o'clock.
- Seen from low down the inner wall of the slots catches light where photographs show a darker line.
- The shield on the crown has small kinks in its reflections at the closest zoom.
- The gold shield on the clasp is satin; the real one looks brighter in some photographs.

## Not done
- The clasp does not open and the T-fit adjustment does not slide.
- The movement is only in the views of the watch taken apart (`../../../../docs/watch3d-apart.md`): the back is closed.
- The works that move the day, and the numbers of the parts: no source was found.

## Taken apart
The MT5633 follows a photographed strip-down of its sister, the MT5652, and Tudor's picture of the MT5633's back. 71 parts in 89 pieces, 243,440 triangles; the watch's own are 22 more. The balance, the
rotor's ball bearing, the slanted cuts and the engraving were set beside Tudor's picture at close range. The height of the rotor is an estimate, set so that it clears the
inside of the case back, another estimate. All ten versions come apart.

## Measures
- Started 18:25 EST on 2026-12-21, first submitted at about 20:08 EST; review round 1 the same evening.
- 2,483 lines of JavaScript in 13 files. Nothing added to or changed in `site/watch3d/kit/` or `tools/`.
- Drawn each frame, shadow pass included: 500,105 triangles in 76 draw calls, 15 textures. The GMT-Master II in the same
  run: 736,705 and 253, as before this watch.
- Triangles by part, without the shadow pass: bracelet 139,498; bezel, ring and crystal 57,360; case and crown 32,698;
  clasp about 21,000; back 6,356; dial 5,707; hands 1,772.

## Checks run on the finished watch
On an NVIDIA RTX 5090 in headless Chromium, window 1440 by 900 at scale 2, clock 10:08:30 on 26 November 2026.
- Strict six views by day and by night, and the close-ups: exit 0, no warnings. Close-up cameras (az, el, distance, x, y, z):
  dial 0,0,45,0,0,8; crown 78,6,45,20,0,2; lug 40,35,50,14,18,3; slot 10,55,60,0,24,2; shield 180,-8,45,0,-14,-38;
  low 20,-40,110,0,-8,0.
- `checkDims()` empty and the loop check passes; both seen to fail when broken on purpose.
- All seven day names and the dates 1, 2, 10, 18, 26, 27 and 28 looked at in their windows.
- The flat dial, with and without WebGL (software renderer): clean console, right hands.
- The share picture was made on the graphics card with the corrected `tools/embeds.mjs` (pull request 86), which waits for
  the whole watch to be drawn, and was looked at.
- Front view against the maker's front picture, both set to a bezel of 40.0 mm: half width of the case at 15.4, 18 and 20.3
  above and below the centre (within 1.1 per cent, 3.1 at the far end above, where the case lies lower and so looks
  smaller), reach of the crown (1.2), widths of the shield (1.9), TUDOR (1.3), GENEVE (0.3), CHRONOMETER (0.7), OFFICIALLY
  CERTIFIED (0.5), radius of the lume dots (0.2). The reading at 18 above failed: the pale steel there is too close to the
  page's colour. Weight of the print: 91 to 97 per cent of the maker's.

## Not checked
Firefox, Safari, a real phone, the frame rate, the day in another language.
