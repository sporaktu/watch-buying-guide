# Cartier Tank 25.5 mm, all eleven versions, by default ref. WSTA0106

The Cartier Tank is one entry in the list with eleven sizes, named by the width of the case. The part files are shared and stand in
`site/watch3d/families/tank/`; each size's folder holds what is its own: its measurements (`dims.js`) and its versions (`models.js`). These notes
hold for all eleven; the other folders have a short one that says what differs. Every figure's source is in `research/watch3d/cartier-tank.md`.

## The versions

| Width | Tank | Versions |
|---|---|---|
| 15.2 | Américaine, mini | WSTA0116, WGTA0353 |
| 16.5 | Louis Cartier, mini | WGTA0352, WGTA0336 with either of its straps |
| 19.4 | Américaine, small | WSTA0117, WGTA0356, WGTA0340 |
| 21.2 | Française, small | WSTA0129, WGTA0344 |
| 22 | Must, small; Louis Cartier, small | WSTA0107, WSTA0135, WSTA0121, WSTA0137; WGTA0342, WGTA0010, WGTA0358 and WGTA0061 with either of their straps |
| 24.4 | Américaine, large; its skeleton | WSTA0083, WGTA0134, WGTA0300, WGTA0296, WGTA0371; WHTA0040, WHTA0041 with either strap |
| 25.5 | Must, large; Louis Cartier, medium | WSTA0106, WSTA0136, WSTA0108, WSTA0122, WSTA0138; WGTA0343, WGTA0011, WGTA0062 with either strap, WGTA0211, WGTA0303 |
| 27 | Française, medium | WSTA0105 |
| 27.75 | Louis Cartier, large | WGTA0346, WGTA0357, WGTA0373 |
| 30.5 | Française, large | WSTA0067 |
| 31 | Must, extra-large | WSTA0053, WSTA0141 |

Left out: every version set with stones, and the Tank Cintrée, Tank Normale and Tank à Guichets, which are other watches.

| Unit | Parts | Changes with |
|---|---|---|
| case | case, crystal | line, metal |
| crown | crown and its stone | line, metal, stone |
| back | case back | line, metal, engraving, case number |
| face | dial | dial (and metal on the skeleton) |
| hands | hands | line, dial |
| band | bracelet and clasp, or strap and buckle | line, metal, band, loops, release bars, buckle |

A line is a set of measures: `must`, `louis` (quartz), `wound` (hand-wound), `francaise`, `americaine`, `skeleton`. A change builds only the units it
touches (`site/watch3d/kit/versions.js`).

## What differs from the task

- The Tank Must in 25.5 and 22 mm is quartz or solar only. The automatic Must is the extra-large one, 31 x 41 mm.
- The Louis Cartier is sold in four sizes and two kinds: quartz (mini, small, medium) and hand-wound (small, medium). The large one is automatic.
- The Française comes in three sizes, the Américaine in three, and the Américaine also as a skeleton.
- Not every Tank has Roman numerals and a minute track: the sunray Louis Cartier has neither, and the burgundy Américaine has XII and VI only.
- The hands are blued on most, rhodium plated on the black, gray, eggshell and burgundy dials, gold on the golden one.

## What is modelled

- **Case, Must and Louis Cartier:** two polished brancards, their flanks brushed along the watch with two screws each, a brushed bar at 12 and 6, a polished
  frame round the crystal. The quartz Louis Cartier is thinner, with a cambered crystal and a joint low on its flank; the hand-wound one is rounded to the front
  and to the back.
- **Case, Française and Américaine:** bent from 12 to 6, so the front, the crystal, the dial's seat and the back are all curves of their own.
- **Crown:** a ring of beads and a cone with a pointed cabochon (Must, Louis Cartier), seven flat sides and a domed stone (Française), eight and a cut stone
  (Américaine). Blue, or red on the platinum ones.
- **Dials:** each painted twice, once for its colour and once for its surface; the raised numerals of the Française are solid.
- **Skeleton:** the calibre 1988 MC itself, front and back: bridges, wheels with their teeth counted from the pictures, jewels, mainspring, lever and balance.
- **Bracelets:** H-shaped links, a polished plate between them and the hidden folding clasp with its two blades and their words.
- **Straps:** the hide turned round its edge, a lining with the stamp, stitches as threads, holes, two loops, and the pin buckle or the folding one.
- **Backs:** eleven engravings on seven kinds of plate, each with its own screws.

## Wording on the watch

It is listed line by line in the research file, with the picture each was read from. Left plain, because no picture shows them: the case numbers of the plain
quartz Must, of WGTA0343, WGTA0342, WGTA0358, WGTA0061 and WGTA0062, of the small and medium Française and of the steel ones and the rose gold ones of the
Américaine. Serial numbers are the maker's own stand-ins (000000##). The insides of the assay marks are drawn as far as they can be read.

## Behaviour

The hands show the time, and the hour hand moves between the hours. The Tanks with a date show today's. The skeleton's balance swings and its escape wheel steps
at the movement's 28,800 beats an hour. Nothing on any Tank glows, so at night only a little light is left on it.

## Tricks, stated

- Gold is deeper in its shade and paler in its light than a renderer makes it. `finish.js` changes the tint with the brightness, from the maker's pictures.
- A polished face that mirrors nothing but the dark room is lifted to a deep tone of its own metal, so that none goes black.
- Dark fillers stand behind the joints of the bracelets, where the real links overlap and no daylight passes.
- The words on the backs are a layer 0.02 mm above the plate.

## Estimates

- The heights inside every case (dial, hands), which no picture shows.
- The backs of the versions named under Wording: the plate is that of the nearest version whose back is shown.
- Every height inside the skeleton's movement; the places of its parts, front and back, are read off two pictures.
- The clasp's screws on the side away from the crown, and the way the hinges are held.
- The creases of the alligator straps beyond the first two rows.
- How high the Française's numerals stand, how deep its date window is, and every figure of its date but 1 and 8.
- On the largest Must, every figure of the date but those in the maker's pictures.

## Light

In the studio the metal mirrors rooms of its own (`site/watch3d/families/tank/rooms.js`): a brightness for every direction, read off the maker's fronts at
places whose reflected direction was worked out on the built shape. The kit's studio, a dark room with a few lamps, showed the long straight sides as hard
stripes. Across the left side of WSTA0106 the maker has 155, 207, 236, 244, 242, 226, 187 and 172, this watch 170, 206, 236, 243, 242, 226, 190 and 172.
Gold takes its colour from its brightness, brown in the dark and pale in the light, measured on five of the maker's gold fronts (`HUES` in
`site/watch3d/families/tank/finish.js`). The brushing is a tile of streaks 0.05 to 0.15 mm wide on top of the kit's finer scratches: up and down by 10 per
cent of the light on WSTA0106 (maker 10), 7 on WSTA0105 (6) and 15 on WSTA0083 (19).

The straps have a softer room of the same kind. The studio's lamps stand above 12, which laid a grey haze over the leather there and left the half below 6
nearly black: 49 and 11 on the black calf where the maker's front has 41 and 33. Now it is 47 and 41, the brown alligator 74 and 67 (76 and 52), the tan one
136 and 130 (158 and 167). How much of the room each hide mirrors (`gleam` in `site/watch3d/families/tank/leather.js`) was matched to the maker's fronts.

The Américaine's crown has one too: seen from the front its lower sides are light, as on the maker's front, and from beside or below they go grey. The shade
painted on them for the other lights is left out there, because it counted twice and turned them nearly black.

The display case, the wrist and the night view put their own rooms in the place of these, and there the metal is as the kit makes it. One thing is changed
there: the case's broad warm panel lay as a brown veil over the three shiny alligators, so in the display case they keep the bright reflections and drop the dim
ones (`DEEP` in `site/watch3d/families/tank/leather.js`).

## Known faults

- The brushed sides of the steel Française are a little even: 196 on the left and 180 on the right, where the maker has 230 and 165.
- In the maker's pictures a thin near-black line runs along the inner edge of each polished side; here it is grey.
- On the smallest Française the IX is a little too light (189 against 166) and the raised print a little faint.
- The shade inside the Française's date window is weaker than the maker's.
- STAINLESS STEEL on the Must's folding clasp is hard to read in the studio's light; in the display case it reads well.
- On the wrist the curved cases stand clear of the skin at their middle: the smallest Française by 0.63 mm, the large steel Américaine by 0.28 to 0.55.
- The creases of a leather strap are the same on every width of the same hide.

## Not done

- The clasps and buckles do not open.
- The calibres 1917 MC and 1899 MC are not modelled: their backs are closed.
- Versions set with stones, and the Tank Cintrée, Tank Normale and Tank à Guichets, which are watches of their own.

## Measures

- Started 19:23 on 2026-12-24, with a stop of about three hours that evening; the first commit at 20:02.
- About 6,700 lines of JavaScript in 70 files: the family in `site/watch3d/families/tank/` and eleven watch folders with measurements and versions only.
  Nothing added to or changed in `site/watch3d/kit/` here (two small changes went in by pull requests of their own: a case may say where it ends,
  `caseEnd`, 261, and the short note under a choice that changes more than three other parts, 262); in `tools/` one line in the list the complications page is
  made from.
- Drawn each frame, shadow pass included: 256,922 triangles in 68 draw calls for WSTA0106. The others lie between 176,648 (WSTA0116) and 285,088
  (WGTA0346), but for the skeleton with its movement: 419,000 in 266 (WHTA0040). The GMT-Master II before this watch: 736,705 and 253.
- Triangles by part, without the shadow pass: bracelet 66,480; crown 27,984; clasp 13,342; case 12,670; hands 5,262; back 1,980; crystal 500;
  dial 212. On leather the strap has 61,428 and the buckle 8,880.
- A change of version takes at most 1.2 s the first time, on the skeleton.
- Six of the 41 references are sold with a second strap. Each strap is a version of its own at the same price, which makes 47.

## Checks run on the finished watch

On an NVIDIA RTX 5090 in headless Chromium, window 1440 by 900 at scale 2, clock 10:08:30 on 26 November 2026, except where another is named.

- Strict six views: all eleven sizes, and WSTA0136, WGTA0011, WSTA0141, WGTA0344 and WHTA0040; at night four versions; in the display case eight. All exit 0
  with no warnings, the whole watch in every view. Pictures of the bracelet versions were shot one commit before the straps got their light.
- The straight front of all 47 versions, in the studio and in the display case, each laid beside the maker's. Close-ups of 13, twelve case backs and twelve
  clasps and buckles (each shot with only its own parts loaded, `parts=`, because the stage keeps the camera out of the band's loop). Close-up cameras (az, el, distance, x, y, z): dial 0,0,45,0,0,3;
  crown 35,-20,45,14.5,0,2; clasp 0,78,100,0,2,-48; link 30,40,95,0,18,1; strap 0,25,95,0,22,0; buckle 0,80,95,0,1,-53; lining 200,30,130,0,20,-15.
- Numerals against the maker's close-ups, largest offset in mm: 0.011 (25.5 Must), 0.012 (22), 0.008 (24.4), 0.017 (19.4), 0.015 (15.2). Outlines only: 0.019
  or less (solar, Louis Cartier, 27.75), 0.038 (16.5), 0.049 (31).
- On the wrist: every size and each kind of band on the feminine arm at 125, 150 and 200 mm and the masculine at 160, 193 and 215: nothing deeper than
  0.28 mm in the skin. In the hand and from the back: nothing through a finger. The shirt cuff keeps 0.33 mm or more.
- `checkDims()` is empty for every size, the loop of links and the path of the strap among its checks.
- Every version put on twice leaves the same number of parts; the hands agree with the clock; the skeleton's balance passes its middle eight times a second.
- Dark faces: none in the studio (fifteen versions) nor in the display case (eight).
- The page: clean console on all eleven; the flat dial with and without WebGL; the panel on a phone, a tablet and a wide window, in full screen and side by
  side (these need pull request 262); pick cards, loading dial and random pick; four sizes in WebKit with an iPhone profile.
- `tools/guide-check.mjs` and `tools/lab-check.mjs` fail, and fail the same way on main without this watch: one counts 108 recommended brands where the
  site has 109, the other reads a sentence about the moon phase.

## Not checked

Firefox, a real phone, the frame rate, and `tools/watch3d-loopcheck.mjs`, which looks for a bracelet file in the watch's own folder and finds none in a family.
