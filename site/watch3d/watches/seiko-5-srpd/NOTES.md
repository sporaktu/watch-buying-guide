# Seiko 5 Sports SRPD: notes on the 3D model

Built by Claude Opus 5.6 on branch `sporaktu/seiko-5-srpd`, started 2026-12-22 15:44 EST. Every figure, its source and what
could not be found: `research/watch3d/seiko-5-srpd.md`. The flat dial it belongs to is "Blue sunray, big round plots".

## Which watch

- **SRPD51**, the blue one on the steel bracelet, is what the watch opens as. Seiko's US site lists it at $350 (read 2026-12-22).
- The options panel has the four sisters that site lists on the same case and bracelet at the same price: **SRPD53** (blue
  dial, blue and red bezel), **SRPD55** (black), **SRPD59** (orange, black and yellow bezel, gold hands) and **SRPD63**
  (green, rose metal). Only colours differ between them (`models.js`).
- Left out: SRPD65 (hard coated, $395), SRPD79 and the other versions on nylon, mesh or leather; the 38 mm SRPK; the GMT.

## What differs from the task

- The price is **$350**, not about $295.
- The maker calls the clasp "three-fold clasp with secure lock, push button release", and gives 10 bar and 170 g.
- The crown pushes in; it does not screw down (Worn & Wound, Centreseconds; one other site says it does).

## How it was built

- The lead wrote the research file, `dims.js`, `band.js`, `finish.js`, `models.js`, `index.js`, then the hands, the bezel and
  the clasp. Builders on the same model made the case, the dial, the bracelet, and the back with its movement.
- Outlines were traced from the maker's front picture with a millimetre grid laid over it, corrected for the picture being
  taken about 4 degrees off square (from 2.1 degrees left and 3.7 below).
- Nothing in `site/watch3d/kit/` was changed.

## Wording on the watch

- **Dial:** SEIKO and the 5 (applied), Automatic (printed script), MOV'T JAPAN and 4R36-07E4 R5 2 along the lower edge. The
  last digit of 07E4 is read off the maker's own picture of the SRPD51; one reviewer's watch looks like 07E6 or 07E8.
- **Bezel:** 10 to 50, tops outward.
- **Glass back:** SEIKO, WATER RESISTANT 10BAR, STAINLESS STEEL, 4R36-07G0, A0 in a box, MOVEMENT JAPAN and the small horseshoe
  mark. A screwed back stops where it stops, so real ones stand at any angle; here SEIKO is upright at 12.
- **Rotor:** TWENTY-FOUR JEWELS, 4R36A SEIKO TIME CORP JAPAN, SEIKO and the 5.
- **Left plain because no picture shows it well enough:** a part code of about seven characters under the second centre
  link of each half (it starts M0VW), the serial number on the back's steel ring (each watch has its own). No lettering can
  be seen on the clasp or the crown in any picture, and both reviewers call the crown unsigned.

## Behaviour

- The seconds hand moves in 6 steps a second (21,600 an hour).
- The day and date follow the reader's calendar. The day is in English; Sunday is red and Saturday blue.
- **The bezel turns one way**, anticlockwise, in 120 clicks: drag it, or press it for two clicks (one minute). A drag back
  does nothing, as on the watch.
- The rotor swings and the balance beats behind the glass. With a pinned time nothing moves by itself.
- The crown does nothing and the clasp does not open.

## Lume

| Part | Glows | Colour | Source |
|---|---|---|---|
| Hour and minute hands | yes | green | Seiko: "LumiBrite on hands and index(es)" |
| Hour plots | yes | green | the same |
| Disc on the seconds hand's tail | yes | green | Worn & Wound |
| Triangle and scale on the bezel | no | | both reviews miss a lume pip there |

No photograph of this watch glowing was found, so the green is an estimate from LumiBrite on other Seikos.

## Tricks, stated

- The crystal reflects less than real Hardlex, so that the dial does not wash out.
- The bracelet's outer flanks are brushed with polished edges. One reviewer calls the sides polished; the dealer's side
  view shows fine streaks along them, and polished ones went black in the display case.
- The clasp's sides are smooth but not a mirror, for the same reason.
- **Polished steel has a brighter studio of its own behind the watch** (`room.js`, plain light only): with the kit's, the
  case's underside, the back's ring and the clasp's ends mirrored bare dark walls. The display case and the wrist view
  put their own rooms in its place.
- **The case's underside takes the display case's soft lamps**: one flat mirror there showed a single dark patch of the room.
- The wall round the dial shows what lies under it on the dial, computed for each point, because the studio's reflections
  know nothing of the dial. A lamp's glint on it is never brighter than the light on the dial allows, or it shone blue at night.
- The bezel's print is drawn as bare metal with a coarse grain, as the maker's picture shows it, a little coarser than real
  so that it still reads at the size of the page.
- Each link's top is shaped for its own joints, so that the bracelet reads as one band. Real links are all alike.
- Dark blocks shut the hollows of the clasp, so that the page does not show through it.

- **All six views have their own framing** (`views` in `index.js`): the kit's cut the bracelet or the clasp off at the picture's
  edge. The directions are the kit's, but for the side view, which stands level with the case.

## Estimates

- The heights inside the crystal, the crystal's own thickness, the depth of the thumb notch in the clasp and everything on
  the clasp's wrist side beyond what the open-clasp picture shows.
- On the dial: the fine print's place and shapes and the day wheel's other letters rest on one reviewer's photograph; only M, O,
  N, S, U, F, R, I and the figures 1, 2, 3 and 6 were seen. The 5's height over the dial (0.14) is by eye.
- On the case: how far the flank is hollowed under the guards, the edge roundings, and the crown's ridge depth (0.21).
- The slotted and plain pin ends change sides between the two halves: seen on one side, inferred on the other.
- The colours of the sisters come from one maker's picture each.
- **Movement:** its scale rests on a rotor 27.2 mm across; the tooth counts (63 on the ratchet wheel, from the arc that shows),
  the balance's swing, the spring's turns and the layers' heights are by eye. The notches in the back's ring are 2.2 wide, by eye.

## Known faults

- The bracelet's round link ends are brushed; the maker's front picture shows a light, grainy band there.
- The small tool notches under the end links are left out, and so is the letter L under their centre piece.
- The links are solid. One reviewer says the real centre links are hollow; it cannot be seen with the bracelet closed.

- **Movement:** no pallet fork, escape wheel, click or winding lever; a plain brown floor lies under the balance, and the main
  plate is nearly flat where the real one is stepped. The bridges' broad bright edges look greyer straight on than in the
  photographs, and the rotor's left slot shows pale bridge where the photograph is dark.
- The small print on the back's glass and on the rotor is set in Jost, a little wider than the real letters. The places of
  `4R36-07G0`, `A0` and the horseshoe come from one slanted picture. WATER RESISTANT is hard to read at a slant.

- The flank's upper edge lies up to 0.7 mm below the measured line in the last millimetre before a lug tip, where it is steep:
  about 0.2 mm sideways. Hairline gaps of up to 0.04 mm run where the flank meets the slope under a tip.
- The lower crown guard's polished face goes nearly black between highlights in the display case, as polished steel there does.
- The fan of light on the dial is weaker in the display case than in the plain light.

## Not done

- The clasp does not open, the crown does not pull out, and the day is in English only (the real wheel has a second language).

## Measures

- Proportions against the maker's front picture, both seen from the same place at one fixed scale, read by one script; maker
  then ours, in mm: case across the lugs 20 above the middle 28.7, 28.6; 20 below 29.9, 29.4; at 14 above 34.2, 34.3; left
  edge at 9 from the middle 21.0, 21.1; crown's reach 23.4, 23.5; insert's outer edge 19.2, 19.3; round plots' centres 11.55,
  11.50; bar at 9 11.05, 11.13; triangle 11.41, 11.41; day and date 8.50, 8.55; bracelet 27.5 above 21.2, 20.8; its
  left edge 24.6 below the middle 10.3, 10.6. All within 3%. The plots' steel rims are too grey in the maker's picture for the
  script (it said 2.47 against 2.69); read by eye off one enlargement they are the same width, about 268 pixels each.
- 802,260 triangles, 106 draw calls, 20 textures in the plain light (27 in the display case, 29 at night); 18 code files, about 3,300 lines. The page
  shows the watch after 3.7 s on the graphics card.
- Built on 2026-12-22, started 15:45 EST.

## Checks run on the finished watch

- Sizes (`checkDims`) and the bracelet loop (`tools/watch3d-loopcheck.mjs`): pass; both were made to fail on purpose once.
- On the wrist at 160, 193 and 215 mm: the deepest point is 0.25 mm into the skin (the case back's ring), limit 0.29.
- Behaviour under a real pointer: a press turns the bezel 2 clicks, a drag of 60 degrees 20 clicks, only anticlockwise; the
  dial leaves it alone; the hands run; day and date follow the calendar.
- Switching between the five versions: the last wish wins, an unknown one is refused, nothing is left behind in memory.
- Polished faces in the plain light: no face goes black; only the hollows between the bezel's ribs are dark. In the display case,
  polished steel has black reflections between its highlights, as every polished watch there does.
- The GMT-Master II, shot from this branch: 736,705 triangles, 253 draw calls, the same as from another branch (at most 37 pixels a view differ, by one level).

## Not checked

- Frame rate, Firefox, Safari and a real phone.
