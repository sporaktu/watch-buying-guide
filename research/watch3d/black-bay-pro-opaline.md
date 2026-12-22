# Tudor Black Bay Pro, opaline dial, ref. M79470-0004: research for the 3D model

Researched 2026-12-22 by two passes of a search runner; the pictures were measured by the lead. Marks: **[M]** the maker, **[P]** named
press, **[R]** read off a named picture at a stated scale, **[E]** estimate.

## Access

- Tudor's product page answers 403 to plain requests and was read in a headless browser. The maker's pictures on media.tudorwatch.com load
  directly: the front with shadow 1800 x 2400, the full-length front 2316 x 2316, the bracelet laid flat 2400 x 2400, the opaline dial
  close-up 3840 x 3840, the head from low down (bezel feature picture) 1920 x 1920.
- Opened press: Monochrome (2022 review of the black dial; 2025 hands-on of the opaline, pictures 1 to 12), Fratello (opaline), Worn & Wound
  (opaline launch; owner's review of the black dial), Teddy Baldassarre (opaline), Oracle of Time (opaline), Gear Patrol (black dial).
- Not opened: Hodinkee (refused), Time+Tide, aBlogtoWatch, SJX, Revolution.

## Which watch

Tudor Black Bay Pro, ref. **M79470-0004**: opaline domed dial with black print and black-edged markers, yellow 24-hour hand, fixed satin
steel bezel with a 24-hour scale, on the riveted steel three-row bracelet with the T-fit clasp **[M]** (page title "39mm steel case, Opaline
dial - m79470-0004"; still listed on 2026-12-22).

The other references, each from its own Tudor page **[M]**: 0001 black dial on this bracelet; 0002 black dial on black fabric with a yellow
band; 0003 black dial on the rubber and leather strap; 0005 opaline on fabric; 0006 opaline on rubber and leather. 0007 does not exist. So the
straps are separate references, not options of 0004. The opaline dial was launched in 2025 [P].

Case, bezel, bracelet, clasp and back are the same on 0001 and 0004 (Tudor's two specification blocks differ only in the dial), so pictures of
the black version were used for metal parts, never for the dial.

## Figures

| Figure | Value | Source |
|---|---|---|
| Diameter | 39 mm, across the bezel | [M] |
| Thickness | 14.6 mm | [M] |
| Lug to lug | 47 mm (one owner's review measures 47.2) | [P] Worn & Wound, Monochrome |
| Between the lugs | 20 mm | [M] |
| Crystal | domed sapphire | [M] |
| Water resistance | 200 m (660 ft) | [M] |
| Bezel | fixed, 24-hour graduated, satin-brushed steel | [M]; engraved and filled black [P] Monochrome |
| Crown | screwed, steel, Tudor rose in relief | [M] |
| Case | 316L steel [P], "polished and satin finish" | [M] |
| Movement | MT5652, automatic, about 70 hours, COSC | [M]; 28,800 an hour, 28 jewels, 31.8 x 7.52 mm [P] Monochrome |
| Bracelet | "riveted steel bracelet with polished and satin finish", T-fit clasp | [M]; adjusts by up to 8 mm [P] |

## Measured on the pictures

All in the model's millimetres; `dims.js` and `band.js` carry the rest line by line.

- **Maker's front with shadow**, 27.44 px/mm from the bezel's outer edge (39 mm), dial centre at pixel (899.70, 1253.27) from a circle
  fitted to the minute ring (637 of 720 rays within 1.2 px). Everything on the dial, the hands and the bezel's face. Dial readings are
  multiplied by 1.01 and hands by 1.005, because they lie deeper than the bezel's edge.
- **Maker's full-length front**, 19.08 px/mm (same ring): the case outline from the transparent edge; the lug gap reads 19.34 to 19.5 where it
  is 20, so lug readings are multiplied by 1.012 at the bezel to 1.033 at the tips. Link seams every 9.82 and 9.87 (true 10.15 to 10.2);
  widths of the links nearest the case 18.7, 16.8, 15.2 (true 19.25, 17.4, 15.9 to 16.05); centre row 8.76 (true 9.05).
- **Maker's flat bracelet**, 27.5 px/mm (centre row 249 px): pitch 284 px (10.3), links by the clasp 444 px (16.15), clasp 503 px wide (18.3),
  1037 px long (37.7) with its slide out.
- **Monochrome opaline picture 6** (`mono25_6`: the head side-on from 9 o'clock, no crown), 26.89 px/mm from lug tip to lug tip (47 mm),
  levelled by 20.96 degrees. Perspective was taken out with a camera at 195 mm (from how far the bezel's edge and the back's teeth sag at their
  ends) and 1.2 degrees of tilt. It gives the height stack: flank 7.05 tall, bezel wall from 7.73 to 8.87, face rising to 9.6, crystal's
  shoulder 10.6, top 11.4 to 11.6, back 3.1 to 3.35 below the case's underside. The sum came out at 14.75 and was set to the maker's 14.6.
  The tan and white patches on the flank are reflections, not colour.
- **Bezel's slope**: the maker's steep view, solved for the camera from 16 ends of hour strokes: the face rises 0.63 over 2.32 mm (15 degrees).
  The same solve cannot give the dial's depth, because the crystal bends the light: `dialZ` is an estimate held between the movement
  below it and the hands above it, both checked in `checkDims()`.
- **Round markers**, on two photographs, each flattened by a homography: Monochrome's opaline picture 7 gives a black frame 1.14 to 1.17 in radius and
  luminous ceramic 1.00 to 1.04; the maker's dial close-up gives 1.11 to 1.14 for the frame's top and 0.99 to 1.03. Modelled 1.12 and 1.00. The maker's
  front picture shows a smaller disc (0.82) in a thicker ring (to 1.02): it is sharpened hard, so it was not followed.
- **Lugs near their tips**: half widths of 14.6, 13.8, 13.0 and 12.5 apparent at 16, 18, 20 and 21 from the middle on the maker's front; the Worn &
  Wound picture also puts the edge 0.15 to 0.2 further in than the first model had it, so the tip went from 12.27 to 12.1.
- **Monochrome 2022 picture 10** (closed bracelet from the side): **7 links on the 12 o'clock half, 6 on the other**, counted; seen from 9 o'clock
  the left is 12, and the clasp's catch end is on the right. From the case, links 1 to 3 show two rivet domes; the next ones show a slotted
  screw (12 half) or a flat pin (6 half) at the end nearer the case and a dome at the other: these are the removable ones. A link is 3.0 to
  3.25 thick, its rivets 7.0 apart, the domes 1.8 to 2.0 across.
- **Monochrome opaline picture 8** (the back), unwrapped along an ellipse fitted to its fine circle: fine circle 11.7, lettered ring to 14.25, teeth
  16.0 to 17.5 (they lie deeper, so read small). The teeth were counted by phase along the clear three quarters of the ring: 144 fits best, 142 to
  146 nearly as well.

## Colours

Dial 228 228 226 on the maker's front, 223 224 226 on its close-up. Yellow hand, medians: 216 173 33, 210 166 1 and 223 188 41 on the maker's
three pictures, 203 167 28 on Worn & Wound's, 208 173 57 and 198 160 51 on Monochrome's (hue 44 to 48). Print and hands blue-black,
about 24 26 30. Lume by day a little lighter and greener than the dial (232 236 228).

## Wording

- Dial: shield, TUDOR, GENEVE; 200m:660ft (the units in italics, a small colon-like mark between), CHRONOMETER, OFFICIALLY CERTIFIED; SWISS and
  MADE either side of 6 o'clock, outside the minute ring. Date in black on white.
- Bezel: 24, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, a stroke at each odd hour. 18 through 24 to 6 read with their feet to the dial, 8 to 16 with
  their feet outward.
- Crown: the Tudor rose. Clasp: the shield on the catch.
- Back: CALIBRE MANUFACTURE, shield, TUDOR GENEVE, shield, twice round.
- Inside the first link on the 12 o'clock half: 72540 (the bracelet's number, legible). The opposite piece reads like RP11: not certain, and a
  batch code, so it is left off. Under the lug at 12 on the crown side the press watch carries its own serial number: left off, because it
  belongs to that one watch. No reference number was seen under a lug, so none is drawn. The "0000" some see inside the clasp is the row of four
  adjustment slots, not text.

## Behaviour

28,800 an hour: the seconds hand steps 8 times a second. The yellow hand goes round once in 24 hours and is read on the bezel; the hour hand jumps in
one-hour steps and carries the date [M]. The bezel does not turn. Nothing to press.

## Lume

Markers are "monobloc luminous ceramic" [P]; the hands and the yellow hand's lozenge are filled. Glow: 63 229 133, read off Gear Patrol's close-up
of the **black-dial** version in the dark, so for the opaline it is an inference. The minute track and the print do not glow.

## Not found

The lume's grade for the opaline; a picture of it in the dark; bracelet and clasp widths in print; any drawing of the crystal or the dial's depth.
