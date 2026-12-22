# Oris ProPilot X Kermit Edition: notes on the 3D model

## Which watch

Oris ProPilot X Kermit Edition, ref. 01 400 7778 7157-Set: 39 mm titanium, green dial, date at 6, see-through back with
calibre 400, titanium bracelet with the LIFT folding clasp. Sources and measurements are in
`research/watch3d/oris-propilot-x-kermit.md`.

## What differs from the real watch

- **The 1st of the month shows a plain 1.** On the real watch that day shows a picture of Kermit in the date window. The
  character is copyrighted artwork and is not reproduced. Every other day is a numeral on both.
- The bracelet has 9 links toward 12 o'clock and 7 toward 6, as on the watch Worn & Wound photographed side-on, which
  had been sized for a wrist. As delivered it has 10 and 9.

## What differs from the task

- The reference, size, metal, dial and movement in the task were right.
- The task gave no thickness or lug-to-lug figure, and the maker publishes neither. 11.8 mm and 47 mm come from reviews.
- The maker lists 20 mm rubber straps as fitting this watch, but it ships only on the bracelet, so only that is built.

## How it was built

Lead: Claude Opus 5.6 (research decisions, `dims.js`, `band.js`, `finish.js`, `index.js`, the back, its engraving and the
movement). Three builders, Claude Opus 5.6: dial and hands; case, crown and bezel; bracelet and clasp. Runners on Haiku
fetched the maker's page and pictures. Started 2026-12-22 12:26.

## What is modelled

- Case, crown with raised ORIS, bezel with 114 slanting teeth over a brushed ring, domed crystal, green rehaut.
- Green dial with raised print, the date disc turning behind its window, three hands.
- Case back with its toothed ring, six open key notches, engraving and window.
- Calibre 400 behind the glass: two bridges with the S-shaped gap between them, both barrel wheels, the balance with its
  spring, lever and escape wheel, jewels, screws, the winding wheel, and the skeleton rotor with the Oris shield.
- Bracelet link by link, end links with their quick-release levers, and the LIFT folding clasp, closed.

## Wording on the watch

- Dial: ORIS / PROPILOT X / 5 DAYS / SWISS MADE.
- Case back: SAPPHIRE CRYST. / WR 100M / 7778 / 12 34567 / ©Disney / ORIS HÖLSTEIN / KERMIT EDITION / TITANIUM CASE.
- Movement: ORIS / SWISS MADE / POWER RESERVE 5 DAYS / CAL.400-2 / SN.020771 / TWENTY-ONE (21) JEWELS / FIVE (5) POSITIONS.
  The last row starts under the rotor on every picture found, so its first words are left off.
- Rotor: ORIS on the shield. Crown: ORIS. Clasp: LIFT. End links, underneath: 7778.
 "12 34567" on the back and "SN.020771" on the movement are the numbers on the maker's own picture.

## Behaviour

The hands show the reader's time and the seconds hand steps eight times a second. The date disc turns to the day of the
month at midnight. The balance beats at 4 Hz, and the rotor hangs and swings as the watch is turned. With the clock
frozen the rotor stands where the maker's back picture shows it. Nothing can be pressed.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Hour and minute hands | `F.lume` | #3df08a | 1 | maker's night picture |
| Outer blocks at the hours, the pair at 12, the square at 6 | `F.lumeDim` | #3df08a | 0.6 | the same: fainter than the hands |

The long hour bars, the seconds hand and the lettering do not glow.

## Tricks, stated

- Every link's top is made for its own two joints, so the band is exactly smooth. A real bracelet's links are all alike.
- The crystal's reflection is turned down to 0.035, below the playbook's 0.07, because it whited out this bright dial.
- The kit's titanium is used with a lighter colour, matched to the maker's pictures.
- The engraving on the back is a relief map a hundredth of a millimetre above the face, not cut geometry.
- Behind the bridges there is a dark floor where the real watch has more wheels.

## Light

Unchanged.

## Estimates

Every line marked [E] in `dims.js` and `band.js`. The ones a reader could notice: the depth of the dial under the
crystal, the bracelet's width at the clasp, the thickness split between back and mid-case, every height in the movement,
and every date numeral except 1 and 0, which are the only two on the pictures.

## Known faults

- The movement is simpler than the real one below its bridges: one winding wheel shows where the maker's picture shows
  several, and the regulator has no engraved plus and minus scale.
- The lug tips are 47 mm apart, as two reviews say. The maker's front picture suggests about 45.
- In the original light the dial is brighter than on the maker's pictures; in the display case it matches them.
- Two lamp spots can show in the crystal from low angles.
- Seen exactly side on, a thin gap shows between the clasp's long blade and its rails.
- The links are 2.7 mm thick. The side picture suggests about 3.5 with the facet.
- The clasp does not open.

## Close-up cameras

Kept from round to round, as `name=azimuth,elevation,distance,x,y,z`: front 0,0,130,0,0,0; dial 0,0,60,0,0,5;
datewin 0,-12,31,0,-11,5; logo 0,10,30,0,5,5; hands 30,25,45,0,3,5; tip -55,20,70,0,0,5; bezel -40,30,55,-12,12,6;
crown 62,12,48,20,0,3; crownend 90,0,40,22,0,2.4; lugs 35,25,70,8,18,2; endlink 20,-45,62,0,-21,2; flank 90,2,110,0,0,-2;
band 0,-60,80,0,-30,-10; movement 180,0,72; back pair 205,25,90,0,0,-3; clasp cover 205,-28,62,0,-6,-44.

## Not done

Rubber straps.

## Measures

2,364 lines in 14 files. 515,226 triangles, 123 draw calls, 71 geometries, 13 textures in the original light. By part, about:
case 14,000, bezel 40,000, dial and hands 28,000, back and movement 94,000, clasp 8,000, bracelet the rest.

## Checks run on the finished watch

All on ANGLE, NVIDIA GeForce RTX 5090, window 1440 x 900 at scale 2, clock 10:08:30, zone Asia/Tokyo.

- Strict six views in the original light, the display case and at night: pass, 0 warnings.
- `checkDims`, shown to fail when the glass is raised by 1 mm; `node tools/watch3d-loopcheck.mjs . oris-propilot-x-kermit`: pass.
- Hands at 10:08:30, still while pinned, running when live; date today, over midnight, 28 February, 1 March, 31 December: pass.
- Console, flat dial, wrist view from four places: clean.
- Dial colour: (165, 185, 70) in the display case; (164, 185, 74) on the maker's front picture.
- Green ring seen from far away: 14.9 to 16.35 mm; 15.05 to 16.4 on the maker's front picture.
- Dark polished faces: nothing to measure. The only polished parts are hairline bevels and the balance's shock setting.
- GMT-Master II unchanged: 736,705 triangles, 253 draw calls.
- `node tools/data.mjs --check`, `node tools/embeds.mjs --check`: pass.

## Not checked

Frame rate, Firefox, Safari, a phone.
