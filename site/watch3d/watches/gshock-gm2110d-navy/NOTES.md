# Casio G-Shock GM-2110D-2B: build notes

Sources, scales and every measured figure: `research/watch3d/gshock-gm2110d-navy.md`. Marks in the code: [M] the maker's, [P] press,
[R] read off a picture, [E] estimate; "NOT IN DIMS" is a figure a part file measured for itself.

## Which watch

Casio G-Shock GM-2110D-2B, the "CasiOak" with a navy dial: 49.3 x 44.4 x 11.8 mm, a steel cover with an octagon ring over a black
glass-fibre resin case, steel back, brushed steel bracelet with a folding clasp, quartz module 5611. Casio's product pages answer
403 to our tools, so the page named in the task was never read; Casio's own front picture, its manual for module 5611 and Casio
Europe's press release were. The side, back, bracelet and clasp come from press and dealers' pictures, some of a sibling in another
dial colour with the same case and bracelet.

## What differs from the task

- There is no display back and no movement to build: the back is a plain engraved steel plate over a quartz module.
- There is no seconds hand. The minute hand steps every 20 seconds and the display counts the seconds.
- The display's upper row is the date (month.day) until START is pressed; it is not the time.
- It is sold on this bracelet only, so there is no strap switch.

## How it was built

| Part | File | Who |
|---|---|---|
| Sizes, bracelet curve, lettering, module's logic, finishes, assembly | `dims.js`, `band.js`, `letters.js`, `module5611.js`, `finish.js`, `index.js` | lead, Claude Opus 5.6 |
| Octagon ring and glass, display, hands, day dial | `bezel.js`, `lcd.js`, `hands.js`, `subdial.js` | lead |
| Steel cover, buttons, resin case | `case.js` | builder, Claude Opus 5.6; resin under the lugs refitted by the lead |
| Dial, flange, markers | `dial.js` | builder, Claude Opus 5.6 |
| End links, links, clasp links | `bracelet.js` | builder, Claude Opus 5.6 |
| Steel back | `back.js` | builder, Claude Opus 5.6 |
| Clasp | `clasp.js` | builder, Claude Opus 5.6 |

Searches ran on Claude Haiku. Started 12:00 on 22 December 2026; foundation committed 12:31, last part in at 13:22.

## What is modelled

- Ring: hairline face, lettering cut into it with leaning polished walls, mirror flanks. Cover: skirt, lugs, ribs, guards, four round
  buttons that move, a hexagon screw in each lug. Resin case under it, with the tongues that fill the end links.
- Dial: sunray field, ring of fine steps, sloped flange with minute grooves, twelve bent-bar markers, twelve pale blocks, the sandy
  window of the LED between 4 and 5, the frame round the display. Day dial with its half ring and faceted hand.
- Display: a dot-matrix row and a seven-segment row drawn segment by segment, the marks beside the printed words, a shadow under them.
- Bracelet: 12 side an end link, six links and a clasp link; 6 side an end link, five links and a clasp link. Each link has a notch
  and a tab, and past the tab the slot is open right through, as on the real one: that is daylight by design, not a gap.
- Clasp: hollow cover, two pushers in slots, spring-bar holes, two ribbed blades folded under it.
- Back: plate, raised round, engraving cut as geometry, four screws.

## Wording on the watch

| Where | Words | Read off |
|---|---|---|
| Ring | G-SHOCK, PROTECTION, ADJUST, LIGHT, MODE, START | Casio's front picture |
| Dial | G-SHOCK, CASIO, WR 20BAR, DST, HND, MUTE, ALM, SIG; SU M T W T F S | Casio's front picture |
| Back | CASED IN CHINA, WATER RESIST 20BAR, 5611 (framed), GM-2110D, ST.STEEL BACK, JAPAN MOV'T EL, CASIO, script G, SHOCK RESIST, SHOCK ABSORBING STRUCTURE | Webchronos and aBlogtoWatch |
| End links, inside | S-1520DV | the same two |
| Links, inside | an arrow in each removable link | the same two |
| Clasp cover | G-SHOCK, tops towards 6 | aBlogtoWatch |

Left plain because it could not be read: small text on the clasp's blades. Left off: the unit codes on two photographed backs, which
belong to one watch each.

## Behaviour

- Hands and display keep the reader's time; the day hand shows the day. The minute hand moves in 20 second steps [M].
- Buttons, from Casio's manual: LIGHT (2) lights dial and display for 1.5 s in every mode; MODE (8) goes round time, world time,
  stopwatch, timer, alarm, and held for 2 s goes back to the time; START (4) switches date and time, steps the city, starts and stops;
  ADJUST (10) shows the home city, splits or clears, switches the alarm. The alarm does not sound. Setting the watch, and moving the
  hands out of the way (two buttons at once), are not built.
- The home city is the module's city for the reader's time zone.
- Flat dial: the picture under the hands is baked once a day, so it shows the date, and the seconds are 14 live pieces the page switches
  by the clock (`userData.shown`, from the Casio A1000D-7).

## Lume

| Part | Material | Colour | Source |
|---|---|---|---|
| Twelve blocks on the flange; inlays of the hour and minute hands | `F.lume` | green-white | G-Central lists Neobrite without saying where; these are the only parts in its colour on Casio's picture. The glow's colour is inferred: no picture of it glowing was found |

Nothing else glows. The LED is not lume: it lights only when LIGHT is pressed.

## Tricks, stated

- The polished steel mirrors a room of its own, painted in `finish.js` (a pale tent with dark gaps; wide bars for the bracelet), because
  the kit's studio is dark at the sides, where most of this mirror faces. In the display case it keeps a dim copy of that room, so that
  no polished face goes black.
- The ring's hairline face spreads two pale walls, at 3 and 9, across its scratches (`spread()` in `bezel.js`). The kit's `grain` reads the
  room once, straight ahead, and gave the flat ring one tone. The fans follow the eye.
- In the classic light the brushed parts mirror four soft bars painted round the bracelet, for the same reason.
- The two facets of a hand are lit as if 2.4 times steeper: there is 0.3 mm of height for a hand, and lit truly both came out as one tone.
- A lamp's glint on the hands' steel is held to a share of that lamp (`GLINT` in `hands.js`), so that a tail does not shine among
  the lume at night: the hour hand's tail falls from 184 to 95 of 255 there, the lume is at 230.
- The brushed lines on the bracelet are twice the kit's strength, after press close-ups.
- A press is taken on an unseen ball round each button's face, larger than the button.
- The LED's light on the dial is painted light, not a lamp.

## Light

`about.light` is unchanged.

## Estimates

All heights inside the case (glass thickness 1.3, field 0.2 over the step ring, display 0.65 under the dial); the engravings' depths
(ring 0.17, clasp 0.15, back 0.06); the back's dome height 0.33 and plate thickness; the clasp's skin 0.7 and blades 0.5; chamfers
throughout; the button's travel 0.4. Read off pictures and good to about 0.3 mm: everything marked [R].

## Known faults

- The end link at 6 is 5% (0.6 mm a side) narrower than on Casio's picture where it leaves the case, over the playbook's 3%. The picture itself
  shows the two end links 0.3 mm apart, so part of that is how the watch hangs in it.
- The dial's print sits about 0.4 mm left of Casio's when seen from 14 degrees: the dial may lie deeper than built.
- In the classic light the ring's face at 9 is 14% darker than on Casio's picture; elsewhere, and in the display-case light, it is within 10%.
- In the classic light the lume and the hands' inlays are about 20% too pale. In the display-case light, the default, they are within 10%.
- The flange at 2 o'clock is about 23% paler than on Casio's picture, which has it in shadow.
- The back's outer ring of words is faint from some angles in the display-case light.
- The triangle under RESIST is plain. On Webchronos's picture it is duller than the plate, perhaps hatched.
- Without WebGL the flat dial's still shows 26 November, the day it was baked, as on the site's other watches with a date.
- At night some steel facets (markers near 1, 2 and 8, the hands' tails) still catch the moonlight dimly, up to 95 of 255.
- On the wrist the end link above 12 mirrors the sky and reads as a flat pale blue patch.
- The Side, Back and Bracelet buttons cut the loop off at the frame's edge.
- The black resin is hard to tell from the dark ground of the display-case light.

## Not done

Alarm sound; setting the time; hands-shift; the oval hole and the small pale window in the clasp's blades.

## Measures

305,983 triangles, 77 draw calls, 67 geometries, 12 textures (19 in the display-case light), 2,720 lines in 15 files.

Front, from the watch's axis to its left edge, against Casio's picture from the same 14.3 degrees (the right edge has the far half of the
bracelet behind it): guards -0.4%, buttons +1.5% and +1.5%, ribs +1.9% and +1.0%, lugs +1.6% and +1.0%, end link -2.4% at 12 and
**-5.0% at 6**. Laid over the picture, the ring, opening, markers, hands, day dial and display fall on Casio's.

Colours at 18 places against the same picture: all within 10% in the display-case light but the flange at 2 (23%) and the day disc (14%).

## Checks run on the finished watch

Graphics card (ANGLE, NVIDIA GeForce RTX 5090), window 1440 x 900 at 2, clock 10:08:30 on 26 November 2026, Asia/Tokyo.

- Strict six views: exit 0 in the original light, in the display-case light and at night. The twelve close-ups below: exit 0 in both lights.
- `checkDims()` and the bracelet's check: empty. Seen to fail: a thickness of 12.4 gave a warning and exit 1; four links in place of six
  gave ten failures and exit 1. Bracelet 225.3 mm round, largest turn at a joint 21.8 degrees.
- Module's logic, 25 checks in node. The four buttons under a real pointer, 17 checks: date, seconds, hour and minute, light on and off, home
  city, the five modes, stopwatch run, stop and clear, alarm on and off.
- Flat dial, baked and without WebGL, and the full view: clean console; the display's seconds run in both. Wrist view from four sides and at night: clean.
- GMT-Master II before and after: 736,705 triangles, 253 draw calls, exit 0 both times.
- `node tools/data.mjs --check` and `node tools/embeds.mjs --check`: exit 0. No file of the kit, the tools or another watch is changed.
- The still was baked with a copy of `tools/flat-stills.mjs` that leaves every other watch's alone: the whole bake was stopped by the
  heat guard, and rewrote 30 other stills by a few bytes, which were put back.

Close-up cameras (`az,el,dist,x,y,z`): dial 0,0,60,0,0,4; lcd 0,0,34,5,-3,4; tilt 38,18,60,0,0,4; guards 62,8,48,17,0,2;
button -70,10,34,-18,6,2; lug 28,38,42,9,17,1; links 88,4,46,8,27,-10; profile 90,4,80,0,0,-4; cover 180,0,78,0,-12,-60;
blades 20,-40,110,0,-10,-50; backface 146,8,110,0,0,-2; underside 200,-20,60,0,12,-2.

## Not checked

Firefox, Safari, a phone, the frame rate.
