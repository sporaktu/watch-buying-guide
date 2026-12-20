# Jaeger-LeCoultre Master Control Chronometre Date in 3D: notes

Built on 17 December 2026 by Claude Fable 5.2 with the shared kit (`site/watch3d/kit/`), which this watch does not
change. The research, with the source of every figure, is in
`research/watch3d/jlc-master-control-chronometre-date.md`.

## Which watch

Jaeger-LeCoultre Master Control Chronometre Date, reference **Q4158120**: 38 mm stainless steel, 8.4 mm thick, a
blue-grey sunray dial with applied numerals at 12, 6 and 9 and a date at 3, dauphine hands, an integrated three-row
steel bracelet with a hidden butterfly clasp, and Calibre 899 behind a sapphire back. The owner named the reference
by its page: https://www.jaeger-lecoultre.com/us-en/watches/master-control/master-control-chronometre-date-q4158120

Sources: that page and JLC's press release for the stated figures and wording; JLC's press pictures (front and back
renders, 6500 px, straight on) for everything measured; Monochrome, Hodinkee, Time+Tide, SJX and aBlogtoWatch for
the bracelet, the clasp and what JLC leaves unsaid. JLC's page refused a plain fetch (403); the research agent read
it with `curl` and a browser's user-agent line, so its text was read first-hand. Not obtained: a true 12 or 6
o'clock profile, an orthographic side view, any square-on picture of the clasp, a lug or bracelet width in writing.

## What differs from the task

The task was written before the reference was known and described a steel watch with a silver sector dial on a
leather strap with a pin buckle or folding clasp, and asked for the strap contract. Q4158120 is none of that:

- The dial is blue-grey sunray, not a silver sector dial.
- It comes on an integrated steel bracelet only. JLC's page offers no strap and reviewers say there is no quick
  change, so the model has no `about.straps` and no strap switch.
- The clasp is a butterfly hidden under the links, not a pin buckle.
- It has no lume at all (Monochrome, SJX), so nothing glows at night.
- The folder is `jlc-master-control-chronometre-date`, the confirmed name, not the task's working slug.
- Port 8870 was held by another worktree's server, which was left alone; this build used 8875.

## How it was built

Fable 5.2 (the lead, high effort) wrote the research file from the research agent's report, measured JLC's press
pictures, and wrote `dims.js` (the head), `band.js` (the bracelet as a solved loop), `finish.js`, `emblem.js` (the
JL emblem's outline, used by the dial, the crown, the rotor and the clasp), `index.js` and the registration, and
committed them before any part existed. Six Fable 5.2 builders at medium effort then wrote one part each in
parallel: the case; the dial; the numerals and hands; the case back; the movement; the bracelet and clasp. Two
Sonnet agents did the web research and fetched and indexed the reference pictures; Sonnet runners shot the
whole-watch review sets. The lead looked at every set and wrote the fix lists.

Four look-at-it rounds: first build; a second round to all five head builders (dial colour and sunray, the ring
under the crystal, the applied metal's brightness, the centre, the date frame, the crown, the back's lettering and
ring, the rotor's colour and hatching); a third, small round (the ring's paint, the back's frosted grounds); and a fourth for one fault found on the
final pictures (the lettering at 6 on the back was too faint to read).

One rule of the brief was not kept in full: picture runs were to go to Sonnet or Haiku agents, but the builders
mostly ran the shot tool themselves while fixing their own parts. The whole-watch review sets and the final
evidence were shot by Sonnet runners.

## What is modelled

- **Case** (`case.js`): the barrel-shaped mid-case with no lugs, from one plan outline traced on the front picture,
  brushed along 12 to 6 on top and round the flanks, with a polished bevel that widens towards the ends, a second
  bevel along the flank's lower edge, and the notch in each end with its polished facet whose tips run into the
  shoulders as the bracelet's prisms do. The round polished bezel (upright foot, hollow ramp, upright band, flat
  top), the flat sapphire standing 0.7 proud, the sloping ring under it and the dark seat. The push-pull crown,
  22 flutes, with the emblem sunk in a frosted face.
- **Dial** (`dial.js`): one plate with the date window cut through it and sloping walls; the blue-grey gradient and
  the sunray; all print traced from the press picture as outlines (the signature with its underline swash,
  CHRONOMETRE, SWISS and MADE either side of 6); the chapter ring with its minute ticks, quarter-second ticks and
  inner dashes; the date disc with all 31 numerals, 0.75 mm below the dial.
- **Applied metal** (`numerals.js`): the 12, 9 and 6 traced from the picture (the 6 is the 9 turned), eight
  roof-faceted indices, twelve domed pearls on the track, the JL emblem with its ridge, the mitred date frame.
- **Hands** (`hands.js`): faceted dauphine hour and minute hands that run through the centre as kites, the needle
  seconds hand with its long counterweight, the centre post. No cap: the real watch has none.
- **Case back** (`back.js`): one height field with the four runs between the screws: raised polished lettering on a
  frosted ground at 12 and 6, engraved lettering on satin panels at the sides, the HPG disc beside the crown, four
  slotted screws, the rounded ring round the glass, the sapphire.
- **Calibre 899** (`movement.js`): five bridges and the balance cock's blade traced from JLC's movement picture, with
  stripes, polished bevels, sunk jewels, screws, the perlage of the mainplate, the barrel and winding wheels, a gilt
  train wheel, the violet silicon escape wheel and fork, the free-sprung balance with four weights and its
  hairspring, and the open-worked pink gold rotor on its steel bearing. Pink gold filled lettering.
- **Bracelet** (`bracelet.js`, from `band.js`): 22 links in two halves, three rows, tapering 24.4 to 18.0 mm. Each
  outer link is brushed with a polished bevel, a polished triangular facet and a chamfered V notch; each centre
  position alternates a brushed block and a polished prism whose points reach into the outer rows. Underneath: the
  retention plate and two screws under every prism, the flank screws of the removable links, and the end pieces
  screwed to the case.
- **Clasp** (`clasp.js`): the butterfly clasp, closed: the centre block on the seam with the emblem engraved in it,
  the bridge and catch, two folding blades with hinge knuckles and pins, the carriers, and a push button on each
  flank.

## Wording on the watch

Every word is taken from the press pictures; nothing is invented.

| Where | Wording |
|---|---|
| Dial | the JL emblem (applied); `JAEGER-LECOULTRE` (small capitals with larger J, L, C, over the underline swash); `CHRONOMETRE`; `SWISS` and `MADE` either side of 6; the date |
| Crown | the JL emblem |
| Case back, at 12 | `JAEGER-LECOULTRE` (the wordmark), raised |
| Case back, at 6 | `MASTER CONTROL CHRONOMETRE`, raised |
| Case back, crown side | `SWISS MADE`; the `HPG` disc; `5 bar`; the fish mark |
| Case back, other side | `818.8.J0.S`; `3840729` |
| Movement | `JAEGER-LECOULTRE`; `THIRTY-TWO (32) JEWELS`; `899` in a box; `SWISS` |
| Clasp | the JL emblem on the seam's centre block |

`3840729` is the serial of the watch in JLC's press picture and `818.8.J0.S` its case reference as it reads there
(the fourth-from-last character is a 0 or an O; the picture does not settle it). They are copied, not made up; a
real watch carries its own serial. The plate's edge on the real movement also carries "5035266" and "899AA" in
small figures, half hidden; they are not reproduced. Lettering on the back is built facing out in a group turned
half a turn, so it reads the right way round from behind, with the crown on the left, as on the real watch.

## Straps

None. The watch is sold on its integrated bracelet only, so there is no strap choice and `build()` returns no
`setStrap`.

## Behaviour

- The hands show the time of the `Date` the stage passes: the reader's local time, or the pinned time with
  `?time=`. The hour hand moves with the minutes. The seconds hand steps eight times a second (28,800 an hour).
- The date window shows the day of the month and jumps at midnight (the real one changes over some minutes).
- A press on the case back or the movement gives the rotor a push; it swings and settles heavy side down, and it
  hangs towards the ground as the watch is turned. The balance beats at 4 Hz with its hairspring breathing.
- With the clock pinned (`frozen`), the balance and the rotor stand still.
- The crown cannot be pulled, the clasp does not open, and the bracelet does not flex.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| none | - | - | - | Monochrome: "none at all"; SJX: no lume; JLC's pictures show polished metal only |

No material carries `userData.lume`, so the night view goes dark.

## Tricks, stated

- **Crystal**: the kit's two additive reflection shells, plus a faint body on the proud edge so the edge can be
  seen against a pale page. No refraction.
- **The ring under the crystal** (rehaut) is a mirror on the real watch and shows the dial's minute track turned
  over. The stage has no reflections of the watch in itself, and a true mirror there showed only the studio's dark
  floor as a wide blue band. It is painted instead: a matt, non-metal ring whose colour map carries the dark line,
  the mirrored ticks and the pale step, with its normals set as if it lay flat and no shadow drawn on it.
- **Applied numerals, emblem and date frame**: the geometry is flat-topped as on the watch, but the tops' normals
  are tipped 16.5 degrees towards 6 and 5 towards 3 with a slight pillow, and their rhodium is a clone at roughness
  0.25, so that from the front they catch the studio's low fill and read as pale polished metal rather than the
  dim wall behind the camera. The hands use a clone of the kit's rhodium at roughness 0.2 for the same reason.
- **Dial**: the sunray is a painted gradient plus a radial anisotropy map and a fine bump, not cut grooves. The
  dial is taken flat; the real one is very slightly domed.
- **Date**: a whole disc of 31 numerals turns under the window; it jumps rather than creeps.
- **Rotor**: the alternating diagonal hatch of its bands and the frosted lines are painted into the colour map, not
  relief.
- **Case back**: the lettering's relief (0.07 mm, an estimate) comes from one height field and its maps. The
  frosted grounds and the side panels are made partly matt (metalness 0.3 and 0.55) so the lamps light them, and
  the ground of the run at 6 is tinted lighter than the run at 12, and its raised letters are mostly matt (metalness
  0.08) where those at 12 are polished, because that run faces away from the studio's one lamp behind the watch and
  its letters, as mirrors, showed only the dark floor: corrections for this studio, not something on the watch. The ring round the glass, a mirror on
  the watch, is a bright satin, since as a mirror it showed the dark between the studio's lights.
- **Bracelet**: hidden steel inside the links (a pin at each joint, a spine along the centre row, a web in each gap
  between rows), painted near black, so no daylight shows through a hairline. The loop is solved once and rigid.
- **Jewels**: the rubies carry a faint glow of their own colour (emissive 0x2c0e18) so they do not go black where
  they face a dark part of the studio. It is not lume and is too weak to show at night.
- **Movement**: every height is an estimate between the bridges' face and the rotor; what the rotor hides is
  simplified; wheels do not turn.

## Light

Unchanged. `about.light` is not set, and the kit's steels, lamps, studio and exposure are used as they are.

## Estimates

Stated by JLC and used as given: 38 mm, 8.4 mm thick, the calibre's 26.6 mm (the rotor and bridges are scaled from
the picture). Measured on the press pictures at 73 px/mm (front) and 70 px/mm (back): the case's outline and its
41.8 mm length, the bezel's rings, the dial's radii, every numeral, index, pearl and piece of print, the date frame
(4.04 by 3.34 outside, 3.18 by 2.59 opening), the hands' widths and tails, the crown (5.5 across, 2.8 out), the
bracelet's pitch (6.4) and rows, the back's rings, runs and screws, the movement's layout.

Estimated, and how far off each might be:

- The split of the 8.4 mm into case back (2.0), mid-case (3.7), bezel (2.0) and crystal (0.7 proud): each could be
  0.3 mm out. The dial's and hands' heights inside it.
- The fall of the shoulders towards the ends, the underside's shape and the notch's depth: from two oblique
  pictures.
- The bracelet's thickness (2.7), its width at the clasp (18.0, perhaps 1 mm out), the link count (22) and the
  loop's size (140.8 mm of bracelet, a wrist of about 17 cm).
- The whole clasp: no picture shows it square on. Blade length (about 10), the bridge (2.6), every thickness, the
  knuckles, the catch and the buttons.
- The movement's heights, tooth counts, and everything under the rotor.
- The lettering's relief on the back (0.07) and the bevels' widths on the bracelet (0.45).
- Monochrome gives "approx. 45 mm" lug to lug; JLC's own front picture gives 41.8 for the case, which is what is
  built. The 45 would include the first links.

## Known faults

1. **The bezel is mid-grey from the front**, where JLC's studio picture shows it near white. Its flat polished top
   mirrors the dim wall behind the camera. Making it white would mean changing the shared light.
2. **The ring under the crystal is painted**, so in turned views its far side is an even grey band and does not
   show the dial's reflection moving in it. Its width (1.0 mm) may be 0.5 mm narrower than the real ring and steps.
3. **The case back is greyer and darker than JLC's picture**, which was lit all round. Seen straight on the two
   lettered runs are grey with lighter letters, but the run at 6 has less contrast than the run at 12 (letters about
   67 levels lighter than the ground against about 100). In the standard Back view the run at 6 is darker than the
   run at 12, part of the ring round the glass is dark, and the reference and serial are too small to read.
4. **The bridges read bluer and more even than the real Geneva stripes**, which alternate light and dark sharply;
   the kit's stripe finish makes every band the same trough.
5. **The hour hand's shaded facet and two indices' shaded facets (5 and 10) are darker** than in the picture
   (about #5c6471 against #9a9a9a).
6. **The sunray's light and dark wedges are gentler than the picture's**: dark wedges 13 to 26 levels lighter, lit
   ones 5 to 16 darker. Mid tones and hue match.
7. The rotor's rim is darker than JLC's seen straight on; the jewels are a little more saturated.
8. In views turned to the left the applied numerals and the indices on the far side go mid-grey and lose their
   sparkle (the 9 in the Hero view).
9. The 9 sits 0.11 mm above the 9 to 3 line on the picture and the date frame 0.08 below; both are built on it.
10. The pearl's dark seat is painted flat; it may be a raised ring.

## Not done

- The clasp opening, and its "winter/summer" fine adjustment (no picture shows how it works).
- The crown pulling out, setting the time or the date.
- The date creeping over midnight.
- The other three watches of the family (pink gold Q415216J, Date Power Reserve Q4168120, Perpetual Calendar
  Q4178180).
- The dial's slight dome.

## Measures

| | This watch | Budget |
|---|---|---|
| Triangles (the stage's count, shadow pass included, hero view) | 322,429 | 850,000 |
| Draw calls | 87 | 300 |
| Geometries, textures | 63, 16 (25 in the night view) | - |
| Time to show the watch | 3.1 to 3.4 s | 6 s |
| Largest texture | 4096 colour, 2048 surface | 4096, 2048 |
| Code | 4,132 lines in 13 files | - |

The head alone (case, back and movement) is 263,541 triangles in 61 draw calls. For scale, on the same machine the
GMT-Master II is 823,217 triangles in 285 draw calls and the Portugieser 765,795 in 130.

Time taken: about three hours from the task to the finished pull request, 17 December 2026.

## Checks run on the finished watch

Run on commit `6df68c5`. `378e38e` is the last commit that changes anything the page draws; what follows it only
edits these notes. The pull request carries that run's own log lines. Renderer: `ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5090/PCIe/SSE2, OpenGL ES 3.2)`, headless
Chromium, window 1440 x 900 at scale 2, zone Asia/Tokyo, clock pinned at 10:08:30 on the 26th unless said.

| Check | Result |
|---|---|
| `checkDims()` in node | no failures |
| `node tools/watch3d-loopcheck.mjs . jlc-master-control-chronometre-date` | PASS: 22 links, largest joint turn 18.4 degrees, width 24.4 to 18 mm, seam on the centre line |
| the same with `segments=3` | fails, as it must |
| `node tools/data.mjs --check` | passes |
| `git diff --stat origin/main -- site/watch3d/kit tools site/watch3d.js site/watch3d/flat.js` | prints nothing |
| `tools/watch3d-console.mjs` on the page | PASS, no messages, watch showing after 3.1 to 3.4 s over three runs |
| Six views, strict (`tools/watch3d-shots.sh --scale 2`) | exit 0, 0 warnings |
| Six views at night (`--query night=1`), strict | exit 0, 0 warnings; the watch goes dark, nothing glows |
| Fourteen close-ups, strict | exit 0, 0 warnings |
| Case back alone (`--query only=case-back-movement`), strict | exit 0, 0 warnings |
| GMT-Master II six views (`two-tone-gmt`) | exit 0; 823,217 triangles, 285 draw calls, as the playbook expects |
| Portugieser six views (`silver-portugieser`) | exit 0, 0 warnings |
| Live clock (no `time=` in the address), one picture a run | on the first run the hands read 10:11 and 37 seconds and the date 18, and the machine's clock at the picture was 10:11:37 on the 18th (Asia/Tokyo); the later runs agreed with their clocks to the minute |
| Flat still baked (`tools/flat-stills.mjs`, software renderer) | 4 hands, rates 43200 s, 3600 s, 60 s, still; only this watch's still and `data.js` changed; a second bake after the last merge of main changed nothing |
| Flat dial, with WebGL and with `gl=0` (software renderer) | PASS both, no messages |
| Rotor after a press on the back (live page, a real pointer press) | swung off its rest and nine seconds later hung heavy side down (the movement's builder, on an earlier commit) |

Looked at by the lead: the six views, the close-ups, the night set, and three pairs beside JLC's pictures (front,
three-quarter, back) and beside the Portugieser.

## Not checked

- No phone, no Firefox, no Safari, no real low-end graphics card. The software renderer was used for the flat still
  and the flat dial only; the 3D pictures are all from one graphics card.
- The balance's beat was seen only as two frames 130 ms apart with the arms at different angles, while the camera
  was turning: probable, not proven. The rotor hanging towards the ground as the watch is turned was not measured.
- The date's jump at midnight and the live clock over a minute's change were not watched; the live clock was read
  from one picture.
- The press on the back was tried by one builder before the last two rounds of fixes, not again on the last commit.
- Proportions were compared with JLC's front and back pictures by overlaying crops and by sampled colours, not by
  the 3% rule measured view by view; there is no side picture to measure the profile against.
- The first load over a slow connection, and memory after many switches between watches, were not measured.
- The bracelet's end pieces against the back's side panels were looked at in the standard Back view only.
