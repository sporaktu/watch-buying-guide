# GMT-Master II, ref. 126710BLRO: notes on the 3D model

The Fable 5.2 entry in the model comparison, on branch `sporaktu/gmt-fable`, cut from `48ab489`. Built on
2026-12-10, started 14:01 EST. Research and every source: `research/watch3d/gmt-master-ii-126710blro.md`.

## How it was built

- I wrote the research file, `dims.js` (every shared size and the seams between parts), `band.js` (the bracelet as
  numbers), `coronet.js` (the emblem) and `index.js` (assembly and behaviour) first.
- Five agents on the same model then built one part each, at the same time, from those files: `case.js`,
  `bezel.js`, `dial.js` with `hands.js`, `bracelet.js`, and `clasp.js` with `back.js`. I looked at their pictures,
  sent corrections, assembled the watch and checked the seams.
- **Fairness.** Before this job I reviewed two other builders' GMT heads, so I had seen their code and their
  mistakes. I did not open those branches or my review folder during this build, and the agents were barred from
  them. What I carried over is in my own lessons and review habits: the things to check, and two readings of the
  press pictures that I had got wrong before (the dial's edge and the crown's size).
- Nothing in `site/watch3d/kit/` was changed, so the Navitimer is untouched.

## What is modelled

- **Case:** one outline a side from lug tip to lug tip, swelling into the crown guards; polished flanks rounded in
  section; brushed tops with the grain along the lugs; lugs that hook down and thin to their tips.
- **Crown:** fluted, on a tube, with the emblem and three dots in relief on its end.
- **Bezel:** 60 teeth; a two-colour gloss ceramic insert, blue above and red below, with sunk, platinum-coloured
  numerals, dots and triangle. It turns.
- **Crystal:** flat, with a chamfer, standing proud of the insert; the date lens as a dome on top.
- **Dial:** black lacquer; printed minute track and wording; applied markers with lume; the emblem; the engraved
  rehaut; a date aperture with depth.
- **Hands:** Mercedes hour hand, minute hand, seconds hand with its dot, red 24-hour hand with a triangular tip.
- **Case back:** solid, with a polished bevel, 138 flutes and a brushed domed centre.
- **Bracelet:** five rows of separate links on pins, brushed outer rows and polished centre rows, tapering from 20
  to 16 mm by the outer rows only, with fitted end links, draped in a closed loop.
- **Clasp:** one body across the seam: a curved cover, a fold-over catch with the emblem, two blades, an extension
  link, four hinges.

## Behaviour

- Hour, minute and seconds hands show the reader's time; the seconds hand moves in 8 steps a second.
- The 24-hour hand shows UTC against the bezel.
- The date shows today's date.
- **The bezel turns both ways in 24 clicks**, and only its toothed edge is taken hold of, so a drag that starts on
  the insert or the dial still turns the watch.
  - A press on the edge turns it one click: clockwise on the 3 o'clock side of the watch, back on the 9 o'clock side.
  - A drag that starts on the edge turns the bezel with the pointer, click by click, from the front or the side.
  - The edge is narrow from straight in front (about 8 pixels in the masthead); it is easier with the watch tilted.
  - The stage tells a watch only that a part was pressed, not where the pointer is, so `index.js` listens for the
    pointer itself while the edge is held and drops its listeners when the watch is freed.
- At the frozen time used for pictures (10:08:30 in Tokyo, 26 November 2026) the hands stand at 304.25, 51, 180 and
  17.125 degrees (hour, minute, seconds, 24-hour).

## Tricks, stated

- **The date under the lens.** The kit's glass does not bend light. The date window is drawn at the size it is
  seen through the lens (4.85 mm wide, numerals 2.3 tall), centred at x 9.1.
- **The rehaut's shine.** Mirroring the kit's studio, the rehaut read grey to black. It mirrors a small light tent
  of its own (`dial.js`, `tentMap`), and its shading normals are leaned back. This is the one place a part does not
  mirror the kit's studio. The scene's studio, lamps and exposure are unchanged, and there is no `about.light`.
- **The lens and the crystal's edge** have a faint glass body so that they show against the pale page; the kit's
  glass alone only adds reflections and is invisible there.
- **The bezel's sunk numerals** are a normal map from a blurred height field with a painted cavity line, not cut
  geometry.
- **Canvases are drawn in software** (`willReadFrequently`): on this machine, with the graphics card nearly full, a
  large canvas drawn on the card came back blank without a message.
- **The dial's lacquer is not real lacquer's.** Face on it mirrors under 2 per cent of the room, so it reads black
  where a true gloss read slate grey. At a glancing angle it stops at a 15 per cent mirror, because under a flat
  crystal the studio's overhead light otherwise whited the whole dial out from about 60 degrees down.
- **This watch's sapphire reflects less than the kit's** (`specularIntensity` 0.07 against 0.2, set on this build's
  own copy of the material in `case.js`), for the same reason.
- **Dark bars under the bracelet's valleys and washers on its pins** shut slits the page showed through.

## Estimates

Every figure marked [E] in the research file is an estimate. The ones that shape the model most:

- All heights: no picture is a true profile. Mid-case 5.3, bezel 5.36 to 8.5, crystal top 9.9, back to -2.1.
- The lug profile: top from 5.3 to 1.2 at the tip, underside to -1.5 (2.7 thick at the tip, so the end link does not hang below it).
- The crown: 6.9 across from one picture, where another reads nearer 6.4; 24 flutes.
- The crown guards' shape beyond their reach of 22.15.
- The flank's section: widest at 42 per cent of its height, leaning in 0.70 at the top edge and 0.37 at the bottom.
- The bezel's teeth: valleys cut by a round cutter of radius 0.8 to a floor at radius 19.2, so they run out through
  the rim's lip; the teeth's lower face leans in to a foot at 19.2. `dims.js` still gives the first guess, 19.45.
- The bezel's numerals are 2.76 tall over all, with a 0.46 stroke; the triangle is 5.4 by 2.7.
- The bracelet: 16 mm at the clasp, 3.0 thick, pitch 2.9, taper spent in 20 mm. The outer links' grain runs along
  the bracelet, as the press picture shows. The links are round about their pins on the wrist side, where the
  photograph shows a flatter D.
- The clasp: 32 long between its pins, 4.9 deep, its layout taken from one photograph. Its cover has a polished
  centre band and the catch brushed outer bands, as that photograph shows.
- The case back: radius 17.4, 138 flutes (the photograph gives 135 to 139). Its centre is brushed in circles; the
  photograph's grain looks straight.
- The order of the hour and 24-hour hands in the stack.
- Colours, matched to one press picture. Lume is `0xd4d6d2`.
- The date numerals are Jost semi-bold, not the maker's own figures.
- The serial on the rehaut at 6 is left blank; none is invented.

## Known faults

- From straight in front the dial is not pure black: the flat crystal mirrors the studio faintly (about 3, 10, 20).
- The dial reads down to about 60 degrees from face on; at 70 it is under a heavy veil and from 75 it is white.
- The bezel's valleys show three or four light and dark bars at a glancing angle, where the press picture shows one
  of each.
- Seen square from the side the flank is dark above and light below, the reverse of the low press picture; from
  three-quarter views it matches.
- Sharp-cornered white patches on the crown guards are the studio's overhead light mirrored in their slope. They
  move with the view; they are not creases.
- The date lens does not magnify, and its glass shows as a slightly lighter plate over the dial from the front.
- The bezel's edge is a narrow target from straight in front.
- The upper lug tops are pale in the front view and come close to the page's colour at their far ends, as the real
  ones do in the press picture.
- The watch draws about twice the Navitimer's triangles.

## Not done

- No release note in `site/releases.js`, no README change and no `docs/watch3d-kit.md` guide.
- No full-screen button: the base commit has none (it is the plan's part 2, not merged at `48ab489`).
- Not checked on Safari or a real phone.

## Measures

- Started 14:01 EST, finished 15:50 EST on 2026-12-10: 1 hour 49 minutes, with five part-building agents in parallel
  for about an hour of it and cheaper agents for the lookups and checks.
- Lines in this folder: 2,717 of JavaScript in 11 files (case 439, bezel 410, dial 460, hands 177, back 104,
  bracelet 350, clasp 355, band 106, dims 137, coronet 53, index 126), plus this file. Research file: 171 lines.
- Lines added to or changed in `site/watch3d/kit/`: none. The kit is used as it stands.
- Drawn each frame: 823,217 triangles in 285 draw calls, 109 geometries, 13 textures (the Navitimer: 394,401, 311,
  132 and 21). 60 frames a second in the masthead on this machine's graphics card, at device scale 1 and 2.

## Checks run on the finished watch

- The six views with the kit's own tool, twice: no console message, no warning; the two sets differ by at most 29
  pixels and 1 level.
- The loop check on the watch's own `buildBracelet`: passes; fails with `segments=8`, so it can fail.
- Opening the GMT fetches nothing from `watches/navitimer/`.
- Switching between the two watches five times: one 3D canvas, and each watch's geometry and texture counts the same
  on every visit.
- Firefox 161, headless, on hardware WebGL: both watches draw, no console message, a mouse drag turns the GMT.
- Bezel: presses and drags on the live page from the front and from the side, and a drag from the insert.
- Live clock: the hands showed the machine's time (15:38) and the seconds hand moved.
- Not done: a screenshot in Orca's own browser (its page would not draw a frame) and a recording in Chrome (the
  extension was not connected). The drag proof is a recording of real mouse events in headless Chromium.

## Night view: the lume (2026-12-11)

Tag in `index.js`: `M.lume.userData.lume = { color: '#3a8cff', strength: 1 }`. Rolex's Chromalight: white by day
(the model's `0xd4d6d2`), a long-lasting blue glow in the dark (about 460 nm).

- Glowing: `marker lume` (the dots, batons and the triangle at 12), `hour hand lume`, `minute hand lume`,
  `seconds hand lume` (the lollipop) and `24-hour hand lume` (the arrow's triangle).
- Not glowing: the bezel. The GMT-Master II's bezel triangle has no lume (unlike a Submariner's pip).
- Sources: https://assets.rolex.com/api/brochure/en/gmt-master-ii/m126710blnr-0002.pdf (Chromalight, "long-lasting
  blue glow") ; https://www.bobswatches.com/rolex-blog/rolex-news/rolex-126710-gmt-master-ii-ultimate-buying-guide.html ;
  https://www.rolexforums.com/showthread.php?t=650774 (no lume pip on the GMT bezel) ;
  https://www.betteridge.com/Rolex/GMT+Master-II-M126710BLRO+0001/p/17303780

## Jubilee link shape (2026-12-20)

The owner's note: "the jubilee bracelets are slightly off too". The bracelet is now built by the kit
(`kit/jubilee.js`, with `JUBILEE` in `kit/link.js`; `docs/watch3d-playbook.md` section 4.1 has the measured ratios
and their sources), and `bracelet.js` here is a thin wrapper that hands it this watch's `band.js`, loop, lugs and
materials. Seen from the side every piece is a half-moon: a flat wrist side with small round corners and one arc
over the top with no flat in it, so the valley between two links is a deep V. A visible link is 5.6 long and 2.55
thick (2.2 to 1; the photographs give 2.0 to 2.5). The pins sit low (1.0 above the wrist side, 1.55 below the
crown), which is what lets the lower corners of two links clear each other as the loop bends. The three centre
pieces are rounded across as well. Where an earlier section of this file describes the links or gives the counts,
this section replaces it.

What was wrong before, against the photographs:
- the links were pills, not half-moons: the pin at mid-thickness, the wrist side rounded about each pin, the top a
  flat curve; 5.68 long and 3.0 thick, a little thick;
- two grey pin-end discs stood proud on every outer flank, on both sides. The real flanks are clean.
Rows (5.5 / 3.0 / 3.0 / 3.0 / 5.5), finishes, the 20 to 16 taper, the brick offset and the end link's five-row
face were right and are kept.

- Changed figures: `band.js` `thicknessDown` 1.45 to 1.0 and `endGap` 0.12 to 0.2. `thicknessUp` stays 1.55, so
  the pin line, the loop and the clasp's seat are where they were. `clasp.js`: only its wrist-side check changed
  (`wristMax: 1.95` in place of `thicknessDown + 0.5`).
- No pins or washers are drawn (they would always be inside steel). A dark sheet in each segment, level with the
  links' end faces, shuts the hairlines between the rows and the slit between two links from straight above: a
  trick, stated.
- Slotted screw heads on the last four links of each half only, on the 9 o'clock side.
- Measures: 736,705 triangles in 253 draw calls (before: 823,217 in 285); bracelet 131,248 triangles;
  `bracelet.js` 39 lines (was 350).
- Checks, graphics card (ANGLE, NVIDIA RTX 5090), strict six views and two link close-ups
  (`links-side=90,0,36,0,31.5,-12`, `links-top=0,75,36,0,31.5,-12`): exit 0, 0 warnings. Loop check: passes (36
  pins, 34 links, 130.6 mm, largest joint turn 12.1 degrees). The builder's own check: least room between two
  links of a row at the loop's angles 0.054; the end link 0.146 and 0.142 from the first links. That check was
  seen to fail (0.019 on the Datejust with a smaller corner radius).
- Before and after: `~/Pictures/watch3d/oyster-bracelet/gmt-master-ii-before-after.jpg`.
