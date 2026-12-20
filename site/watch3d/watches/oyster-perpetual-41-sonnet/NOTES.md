# Rolex Oyster Perpetual 41, ref. 124300-0005 (green): notes on the 3D model

A Claude Sonnet 5.5 build on branch `sporaktu/op-green-sonnet`, pull request 69, built on 2026-12-20. The dial it
belongs to is "Green lacquer baton dial (Sonnet build)" (`?dial=green-lacquer-baton-dial-sonnet&full=1`), picker name
"Rolex Oyster Perpetual 41 (Sonnet build)". Research and every source: `research/watch3d/oyster-perpetual-41-sonnet.md`.
A second build of the same watch (by another model, `oyster-perpetual-124300`) sits beside it on the site; I did not read
it and every shape and number here is this watch's own.

## Which watch

- **Rolex Oyster Perpetual 41, reference 124300, green dial: m124300-0005.** The maker's own page (read through the
  Internet Archive, because rolex.com and its asset servers answer HTTP 403 to curl and to the web-fetch tool) names it
  "Rolex Oyster Perpetual 41 watch: Oystersteel - m124300-0005", dial line "Green". Launched in 2020, replaced by the
  134300 in 2025.
- Sources: the maker's archived page and catalogue pictures (marked [M] in the research file); Monochrome, aBlogtoWatch,
  Fratello, a Time+Tide owner review and three dealer pages ([P]); sizes and colours read off those pictures by me ([R]);
  everything else an estimate ([E]). Every figure in `dims.js` and `band.js` carries its mark.
- **Could not be fetched or found:** every rolex.com and assets.rolex.com address (HTTP 403); a maker picture of the
  watch from the side, the back or the clasp; the rehaut's exact lettering beyond what the front pictures show; the
  case back's markings; the clasp's engraving; the crown's diameter; the clasp's length and width; the link count; the
  weight; no Hodinkee, WatchTime or Revolution article was opened.

## What differs from the task

- **"Green sunray dial" is wrong for this watch.** The maker's page describes the colours of the range as a lacquer
  ("layer upon layer of lacquer, six in all ... varnishing and polishing") and uses "sunray" only for the black -0002.
  The press says "forest green" and "lacquered". So the dial here is a **smooth glossy lacquer** with a soft darkening
  to the rim and no sunray brushing.
- **Reference suffix:** the task said "believed 124300, confirm the suffix": confirmed as -0005 (one dealer snippet said
  -0004; the maker's page settles it).
- Everything else in the task line matches the maker: Oystersteel, smooth domed polished bezel, Oyster three-piece
  bracelet, Oysterclasp with 5 mm Easylink, calibre 3230, no date, blue Chromalight.
- **Lume on the seconds hand:** the maker's pictures show an unlumed seconds hand, so it is not lit at night.

## How it was built

- **Me (the lead, Claude Sonnet 5.5, extra-high effort):** read the playbook, named the watch, measured the pictures,
  wrote the research file, `dims.js`, `band.js`, `finish.js`, `emblem.js` (my own drawing of the coronet) and `index.js`
  with placeholder parts, made the loop check pass and fail on purpose, then judged every round's pictures and
  decided what to change. Only I committed.
- **Seven builder subagents (Sonnet)** each owned their files: bezel (with crystal and gasket), case back, clasp, case,
  hands, dial, bracelet. Every builder was told the part contract, the "NOT IN DIMS" rule and to share the one browser
  with `flock`. A builder's pictures went to a folder of its own; none touched git.
- **Runner subagents (Haiku)** did the web searches and downloads, ran the six views, close-ups, night views, console
  checks, contact sheets and the GMT-Master II baseline.
- **Rounds:** round 1 after the first assembly (dial too light, rehaut lettering too large, hands dull, bracelet joints
  black, lug tips sharp, crown coarse); round 2 (case, hands, dial); round 3 (dial markers wider, hour and minute hands
  widened with a bright and a near-black facet, bracelet links reshaped); round 4, the last allowed, for the bracelet
  alone (see below). The bracelet was the last thing to settle and has a note under Known faults.
- **Fix round 1 (Devy's review of the pull request), done by me alone, no subagents:** (1) the bezel read dark grey: it
  now has tones painted into its dome and its own bright studio to reflect; (2) the rehaut is polished steel engraved
  ROLEX all round, the coronet at 12 and a serial at 6; (3) the hour and minute hands lost their long tails, the dark
  facet and walls are lighter, and the lume (hands and markers) is white by day; (4) the shards at the lug tips and the
  open gap at the end link came from folded link outlines in `bracelet.js` and are cleaned; (5) the bright outline round
  every bracelet link is gone. Point 6, the shape of the links, waited for the kit's bracelet helpers (next bullet).
- **The bracelet's round 4 was done without the Fable reviewer's report.** The coordinator relayed two owner messages
  (links curved, not square; the whole loop one continuous smooth band) and said a Fable reviewer was writing a
  prescription at `/home/gray/Pictures/watch3d/oyster-bracelet-review/report.md`. I waited about 25 minutes, the file
  never appeared and no message came, so I wrote my own prescription for the bracelet builder: tiny roll at the top of a
  bar into the joint (0.3, was 0.85), no lowered bar ends, one shared smooth shading across a joint, two shallow domed
  screw heads (no spike) in place of the rod ends, hairline joints. It is a modest gain, not a cure.
- **Fix round 2 (point 6, the shape of the links), done by me alone:** main's PR #70 added `kit/knuckle.js`,
  `kit/link.js` and `kit/jubilee.js`, and the coordinator asked for the bracelet to be rebuilt on them: no more
  hand-shaped links. I merged main, laid the links out in `band.js` with `knuckleBars` and rewrote `bracelet.js` so that
  every link is `knuckleLink` (three bars, one screw, a round about the screw at one end of every bar, tops tangent to
  those rounds). The end links, the taper, the clasp's shape and every figure stay my own; the old bar-ends that ran a
  quarter pitch past the screw and the half-pitch stagger between rows are gone. I read `explorer/bracelet.js` for the
  pattern of calls only. `checkBand` and the loop check pass (below).
- **Fix round 3 (Devy's review again), done by me alone:** (1) the bezel looked like white plastic: `room.js` now has
  `makeStudio`, a room with edged soft boxes and dark flags in a small shader, so the dome's highlights have a shape and
  slide round it as the watch turns (shot at three headings, `fix3-bezel-turn.jpg`); (2) the rehaut ring is polished steel
  with dark engraved ROLEX letters, lit lip below the cut, where it had white letters on grey; (3) the coronet on the
  clasp's catch was turned half a turn (prongs hanging down); it now takes the dial's own five-prong outline from
  `emblem.js`, upright, in satin so it does not mirror the dark room and go black; (4) the glare: `finish.js` adds
  `F.flank` and `F.flankAO`, the kit's polished steel at roughness 0.14 and 20 percent darker, for the case flanks, the
  bracelet's polished sides and the clasp's polished caps; (5) the clasp's inner-blade ROLEX is cut from 2.7 mm capitals
  to 1.1 mm so it reads as a stamping, not a logo; (6) the share page and its preview were made again after the last
  visual change.
- **Fix round 4 (Devy's review, two points), done by me alone:** (1) a thick black ring showed between the bezel's inner
  edge and the rehaut. I found it by hiding parts one at a time with a temporary switch (bezel, crystal, gasket, each
  off in turn; the switch is gone again): the crystal and the gasket were not the cause, it was the bezel's own inner
  wall. That wall was the last run of the dome's mirror-polished lathe, so it reflected the dark flags of the studio and
  read as pure black seen through the crystal's edge. It is now its own mesh (`bezel.js` `wall()`, one more draw call) in
  the kit's shaded steel lifted to a light grey (`wallSteel`: colour `#c4c9cc`, metalness 0.55, roughness 0.42), and the
  dome's tone branch for the wall is gone. The gap beside the crystal now shows light steel with only the gasket's thin
  line under it; (2) the rehaut was white with near-black letters, like a printed chapter ring. The ring is now a mid-grey
  steel with a little of the dial's green (`dial.js` `paintRehaut` base `#9aa5a1`, was `#c6cac9`; environment light 0.85,
  was 1.2), and the engraved ROLEX is a shade darker than the metal (ink `#7d8a85`, was `#363f3d`) at weight 400, not 500,
  with a shade lighter lower lip (`#b4bdb9`). You have to look for it, as on the maker's macro picture
  (`ref/monochrome-macro-rehaut-yellow-124300.jpg`); (3) with the wall fixed the hero and the bezel close-up still showed
  a thick pure-black crescent outside the dome along its far, upper edge. I checked what it was by painting the bezel in
  a normal-colour material for one shot (not kept): it is the dome's steep outer slope, whose normal points almost
  straight at 12 o'clock, and from a camera looking down at 35 to 45 degrees a mirror there reflects the floor and the back
  of the room, which `makeStudio` had as near black. The floor is now a pale table (`room.js`: the room's base mixed from
  0.46 to 0.62, was 0.05 to 0.62, and the fade at the back is 30 percent over the last of the sphere, was 60 percent from
  the horizon), so that slope reads as a soft grey gradient with the AO tone's thin darker line at the very edge.
- **How long:** research started about 12:30; the foundation commit was at 13:04; the first full set of parts was
  committed 13:10 to 13:18; round 2 ran 13:28 to 13:37; I merged main at 13:45 and opened the pull request at 13:49
  (all 2026-12-20, machine time, Eastern).
- Nothing in `site/watch3d/kit/`, `tools/`, `site/watch3d.js` or `site/watch3d/flat.js` was changed.
- Outside this folder and the research file, the changes are: one row in `site/watches.js`, one entry in
  `site/dials.js`, the flat still in `site/watch3d/stills/`, the release note and the three files `node tools/data.mjs`
  rewrites, and the README counts.

## What is modelled

- **Case** (`case.js`, 91,796 triangles): monobloc mid-case, two rails with polished flanks swept along one outline,
  brushed tops that follow the lugs and roll over their ends, drilled spring-bar holes at the bracelet's first pin, a
  flat wall closing the case between the lugs at 12 and 6; the Twinlock crown with 30 flutes and the coronet in relief
  on its end, no crown guards.
- **Bezel and crystal** (`bezel.js`, 57,408): smooth domed polished bezel in one curved run (an upright band, a
  quarter-ellipse to the crest, a small round to the inner edge); flat sapphire crystal with a small chamfer; the
  black gasket under its edge; the inner wall beside the crystal is a separate light-steel mesh. The bezel's brightness is set by tones painted into its vertices (an upright band, a
  soft darker band at the inner edge, a darker outermost sixth) and by its own bright studio room (`room.js`).
- **Dial** (`dial.js`, 4,692 triangles in four meshes): lacquer plate with a vignette painted into its colour map;
  printed wording and 57 minute-track marks; applied coronet at 12 (no baton there); eight applied single batons
  (1.45 mm wide) and three double batons at 3, 6 and 9, each a steel rim round a lume inlay; sloped rehaut in
  satin steel, engraved ROLEX twelve times round (a word every 26 degrees, six each side of 12), the coronet at 12 and
  a serial at 6. Textures: colour 4096, surface 2048, rehaut 8192 by 160.
- **Hands** (`hands.js`, under 1,000 triangles, 6 draws): hour 9.7 long and 1.8 wide, minute 14.3 long and 1.7 wide,
  each a two-faceted prism with a bright and a lighter dark facet and a Chromalight inlay, with a 1.2 mm tail past the
  centre (hidden under the cap); a thin seconds hand 15.2 to the tip with a 2.6 counterweight and no lume; a centre cap
  with a screw.
- **Case back** (`back.js`, 13,760, 4 draws): plain screw-down back with a ring of 120 fine flutes; no window, no
  engraving.
- **Bracelet** (`bracelet.js`, 3 draws): the three-piece solid-link Oyster bracelet, an end link and five links
  each side of the clasp, 12 pins, 142 mm round, 21 wide at the lugs tapering to 16 at the clasp, laid out by `band.js`
  with the kit's `knuckleBars` (pitch 10.4, a round of radius 1.5 about every screw, links 3.0 thick, a hairline 0.17
  between a bar's crisp end and the next link's round), largest turn 30.4 degrees, closing seam at [0, -40.04]. Each
  link is one rigid piece of three bars made by `knuckleLink`: the two outer bars end in a round about the link's own
  screw and stop a hairline short of the next link's round; the centre bar starts a hairline past the round before it
  and ends in a round about the next screw; a link's top and underside are each one curve tangent to both rounds, so a
  link turns about its screw without a step. At every pin a domed screw head with a dark slot shows on one flank and a
  plain dome on the other (link 0's screw lies between the lugs and shows nothing). The end link is one solid piece between the
  lugs, shown as two outer shoulders and a centre tab that runs on past the lug tips to a round about screw 0.
- **Clasp** (`clasp.js`): the Oysterclasp drawn closed across the seam: brushed cover with a polished chamfer, the
  catch cap with a raised coronet, the knuckles that hold the screws, hinge barrels, folded blades with the Easylink piece,
  ROLEX on the inner blade.

## Wording on the watch

- **Dial, printed white:** ROLEX (bold serif caps) and OYSTER PERPETUAL above the centre; SUPERLATIVE CHRONOMETER /
  OFFICIALLY CERTIFIED below it; SWISS, a small coronet, MADE on the track at 6. The coronet at 12 is applied steel.
- **Rehaut:** ROLEX repeated twelve times round, the coronet at 12, and a serial at 6. **The serial `2A7K9R4D` is
  invented:** a real rehaut carries a number personal to each watch that no catalogue picture shows, so I wrote an
  eight-character one in the real style. It is not any watch's number. The hour ticks I had on the rehaut in rounds 1
  to 4 are gone: no reference picture shows them.
- **Crown:** the coronet in relief on its end. **Clasp:** the coronet on the catch cap, ROLEX on the inner blade.
- **Case back:** nothing; a Rolex back of this kind has only the fluted ring.

## Straps

- One only: the Oyster bracelet. The watch has no `about.straps` list, so there is nothing to switch.

## Behaviour

- Nothing is pressed or turned by the reader: no date, no rotating bezel, the crown is screwed down.
- The hands follow the visitor's clock; the seconds hand steps eight times a second (calibre 3230, 28,800 vph). At the
  frozen 10:08:30 the hour, minute and seconds hands stand at 304.25, 51 and 180 degrees.
- Checked live: at machine time 13:54:11 (America/New_York) the hands read hour about 57 degrees, minute about
  324, seconds about 66, as that clock gives; no console messages.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Hour markers (eight batons, three double batons; none at 12) | `M.lume` inlays | `#2e9bff` Chromalight blue | 1 | [M] "long-lasting blue luminescence", colour read off the maker's glow render [R]; by day the inlay colour is white `#fbfcf9` (was cream) |
| Hour and minute hands | `M.lume` inlay strips | same | 1 | [M]/[P] |
| Seconds hand, dial print, minute track, rehaut, coronet | none | none | none | the real watch does not glow there [P Time+Tide]; the maker's glow render does light the rehaut ring and the coronet at 12, which this model does not do |

The tag is set once, in `finish.js`; no part sets it. The day colour of `M.lume` is also set there (`COL.lumeDay`); the
material is a per-watch clone, so no other watch is touched.

## Tricks, stated

- **Three parts carry their own studio room** (`room.js`): the bezel, the rehaut ring and the hands each reflect a
  small bright room of their own (a sphere drawn once and prefiltered to a 256 pixel environment) instead of the kit's
  dim studio, whose front is dark and made the polished dome reflect grey. The bezel's room (`makeStudio`, fix round 3)
  is not a flat bright sphere any more but a few soft boxes with soft edges and dark flags between them, with a pale
  floor and only the very back of the room faded (fix round 4: a dark floor mirrored as a black crescent on the dome's far
  slope), so the mirror dome shows shaped highlights that move as the watch turns. At night each part's `envMapIntensity` is
  scaled by the kit as for any material, so the rooms dim with the rest. It is a lighting trick: the rooms are not in the
  picker's light list and `about.light` is still unset.
- **Softened polished steel** (`finish.js`, `F.flank`, `F.flankAO`): the kit's `M.polished` clone at roughness 0.14
  and colour multiplied by 0.8, used for the case flanks, the polished sides of the bracelet and the clasp's caps, so the
  long flat faces do not clip to white. The kit is untouched.
- **The clasp's coronet is in satin, not polished steel**: seen from outside, a mirror coronet reflects the dark under
  the wrist and comes out black; satin keeps it a pale emblem like the maker's picture.
- **The crystal is two additive shells** (the kit's pattern), not a real refracting glass; it carries the gasket's black
  edge but no anti-reflective coating.
- **The dial's print, vignette and minute track are painted into one colour texture and one roughness map**, not
  modelled as raised ink. The applied markers, coronet and the rehaut's steel are real geometry; the ROLEX engraving
  on the rehaut is a texture.
- **Dark fillers shut the seams.** Seen square on, a hairline between two bars would show the page behind it. At each
  joint a thin dark plate (0.4 mm thick) crosses the slit where the two bar ends come closest, buried in both bars; a
  dark disc sits in each hairline between two rows about the screw; and a dark web inside every link shuts the two
  hairlines between its rows. `bracelet.js` checks that both ends of every plate are inside steel (`shut` in the report).
- **Bracelet links are baked into world space and merged by material:** three draw calls. It is not a hinged chain; it
  is one fixed loop solved once, so it cannot move.
- **Screw heads** are a domed head with a slot on one flank and a plain dome on the other, 1.6 across and 0.12 proud, not
  threaded and not a rod through the band; the slot's angle changes from pin to pin, so the heads are not all alike.
- **Each link's top is made for its own two joints** (`FOLLOW = 1` in `bracelet.js`, `linkBends` in the kit). A real
  bracelet's links are all alike, ground for one turn of about 20 degrees; here the loop turns 2.1 to 30.4 degrees at
  its pins, so each link is made for the turns at its own two ends and the top stays one smooth curve. The first link
  is the flattest (crown 0.29 mm against 0.61 to 0.69 for the others) because it leaves the end link at only 2.1 degrees.
- **The bar ends are the kit's pattern, not a measured one:** crisp ends against a round about the screw, as the maker's
  pictures show, but the radius (1.5, half the thickness) and the hairline (0.17) are estimates.
- **The clasp is drawn shut and is one rigid part;** the flap, the blades and the Easylink do not move.
- **The brush grain** on the steel is the kit's tiled texture, not simulated.
- **The 120 flutes of the case back and the 30 of the crown** are real notches in the geometry; their depth and
  count are estimates (below).

## Light

- Unchanged. `about.light` is not set; the kit's studio is used as it is.

## Estimates

Every figure with no source is marked [E] in `dims.js`, `band.js` or the part file ("NOT IN DIMS" for a figure that
had not yet been folded into `dims.js`; I folded those in at commit 58381c4 except the ones below, which stay local
to their part file because only that file uses them). The ones that matter most:

- Crown: 6.3 tall measured [R]; its diameter, flute count (30), flute depth (0.2) and coronet height (2.8) [E].
- Clasp: cover 16.2 wide, 22.9 long, 2.0 thick; catch cap, blades 0.7 thick, Easylink and hinge positions: all [E]
  (no picture of the open or underside of the clasp was found). The ROLEX on the inner blade (1.1 mm capitals, low
  contrast) is [E] for both size and wording: a search found no photograph of that engraving on a 124300 clasp, and the
  one clasp picture (`ref/ablogtowatch-clasp-wrist-124300.jpg`) is of the closed clasp. The coronet on the cover is 6.0 mm
  high [E, the brief].
- Case back: 120 flutes, depth 0.12, flute heights; a plain, brushed centre: [E].
- Bracelet: link pitch 10.4 (projected 9.6 on a picture at about 22 degrees), thickness 3.0 (a round of radius 1.5 about
  each screw; not checked against a side picture), link count, end-link shape, taper, hairline gap 0.17, the crown and
  edge sizes (the kit's `OYSTER` ratios at this pitch): [E].
- Hands: thickness 0.12, facet fall 0.07, the half-widths 0.9 and 0.85 (from the coordinator's figures). **The hour and
  minute tails are 1.2 mm because Devy asked for almost no tail past the centre; the maker's picture shows stubs about
  3.0 mm long** (measured [R] in round 1), so a longer stub would match the picture better. The seconds counterweight is
  2.6 mm (the maker's picture reads 4.0 [R]), short by request.
- Dial: the marker heights (rim top 6.44, inlay 6.46), lacquer roughness and clearcoat; all [E].
- Lacquer colour: base `#0f6a3e`, painted to `#0c5c28` at mid-radius and `#084720` at the edge: read off the maker's raw
  and press pictures but then darkened by eye so the model, under the kit's lights and a crystal, reads like the maker's
  front picture [R/E].

## Known faults

- **Bracelet (after point 6):** built on the kit's knuckle links it now reads as rounded, domed links with hairline
  seams across one smooth loop: `checkBand` finds the outer silhouette's ripple at 0.027 mm, the step at a joint 0.017 mm
  and the mismatch between neighbouring tops 0.015 mm, and the side view (`fix2/six/side.png`) is one clean curve. What is
  still not right: the thickness (3.0 mm) has not been checked against a side photograph; every link is the same ground
  shape, so the brushed tops and polished outer flanks repeat link after link; the first link is flatter
  than the others (crown 0.29 against 0.6 to 0.7); the joints between the outer bars are hairline dark lines filled by
  plates, so at a very low grazing angle a plate's edge could show; and there is still no hinged chain: the loop cannot
  move.
- The bezel now reads as mirror steel with highlights that move when the watch turns (fix round 3). It is still a lit
  room of my own, not a photograph: the highlights are my soft boxes, so they are tidier than the maker's streaky
  reflections; its width as a ring is the geometry of round 1 (see Measures), not widened.
- The polished flanks, bracelet sides and clasp caps are softened (roughness 0.14); at a few angles they still go very
  pale (side view, the case flank facing the lamp), but the white is no longer clipped across whole faces.
- The hour and minute hands are straight prisms with a 1.2 mm tail: the maker's picture shows stubs about 3 mm long,
  which Devy asked to be almost nothing, and there are no tapered or angled tail ends.
- Seen at 40 degrees the dark facet of the hands is dark grey and the seconds hand's polished side goes grey.
- The rehaut's engraved ring is a texture on a steel ring lit by a small studio room of its own; the engraving is not
  cut into the geometry (letters a shade darker than the metal with a shade lighter lower lip stand in for the cut). The
  serial at 6 is invented. The letters are faint on purpose; at the front view at one-to-one they are hard to read.
- The gap between the crystal and the bezel (0.15 mm) and the wall behind it show light steel with the gasket's thin
  black line under the crystal's edge; at a steep angle (the `bezel3q` close-up, 40 degrees up) a thin dark line is
  still seen along the inner edge and a soft darker grey along the dome's far slope, which are the gasket and the
  dome's shade, no longer a black ring or crescent. No photograph I have shows the real wall at that angle.
- In the pure side view (azimuth 90) the case flank under the bezel reads dark grey to near black: the polished flank
  mirrors the kit's dark ground there. It was so in rounds 3 and 4 (`fix4/six/side.png` is a little lighter than
  `fix3/six/side.png`), Devy did not ask about it, and I did not change it.
- The crown's flutes are coarser than the real ones (30 across the circumference, depth 0.2).
- The case back has no engraving and no hallmarks, and the flutes are even all round.
- No picture of the real clasp from the inside; the Easylink, blades and hinge are by eye, and so is the ROLEX stamped
  on the inner blade (small, low contrast, [E]).

## Not done

- The Easylink and the Oysterclasp do not open; no loose pins or removable links.
- No model engraving on the case back and no hallmarks; the serial on the rehaut is invented (see Rehaut).
- No second strap; no second bezel; no date.
- The other Oyster Perpetual sizes (26, 28, 31, 34, 36 mm) and the other six dial colours of the 41: not modelled.

## Measures

- Whole watch, as the renderer counts it at the Front view, on the final commit: **452,282 triangles, 67 draw calls, 38
  geometries, 14 textures**, 0 warnings, on a graphics card (ANGLE NVIDIA RTX 5090). At night: 39 geometries and 23
  textures. Budgets in the playbook: 850,000 triangles, 300 draw calls. (After round 4 it was 433,234 with 10 textures;
  fix round 1 took it to 420,306 and added four render-target textures for the three studio rooms; the knuckle links of
  point 6 make the bracelet 81,904 triangles in 3 draws, up from 66,332.)
- By part, as the parts report them: case 91,796; bezel with crystal 57,408; dial 4,692 (plate 160, steel 2,056, lume
  1,036, rehaut 1,440); back 13,760 in 4 draws; bracelet 81,904 in 3 draws; hands under 1,000 in 6 draws. The clasp and the
  hands do not report a count of their own; the whole-watch figure is what the renderer drew, which includes the
  crystal's two shells and the lights' passes, so the by-part figures do not add up to it.
- Lines: `bracelet.js` 517, `clasp.js` 316, `dial.js` 324, `case.js` 294, `hands.js` 159, `dims.js` 135, `bezel.js` 126,
  `band.js` 121, `emblem.js` 94, `room.js` 81, `back.js` 79, `index.js` 68, `finish.js` 44: 2,358 lines of JavaScript.
- **Bracelet figures (fix round 2):** pitch 10.4, round 1.5, 3.0 thick, hairline 0.17; the smallest gap between two bars
  of one row at any joint is 0.170 (at joint 0, centre row) and all ten joints' slits are shut; link tops' crowns 0.29,
  0.61, 0.68, 0.69, 0.63 mm; the end link's top lies 0.12 to 0.134 under the lug tops, its shoulders and centre tab hang
  0 below the lugs, link 0's outer bars hang 0.42 and stand 0.56 under the lug top beside them.
- The flat still `site/watch3d/stills/oyster-perpetual-41-sonnet.webp` (68,894 bytes) and its entry in `data.js`.
- **Bezel ratio (fix round 1):** the bezel alone, from its inner edge (r 17.15) to its outer edge (r about 20.2), is
  about 0.099 of the dial diameter (31.7 mm). Counting the steel rehaut as part of the ring, from the dial's edge to the
  bezel's outer edge it is about 0.137 to 0.149, which is where the 0.136 to 0.138 Devy measured on the maker's upright
  picture lies. I did not widen the geometry: the problem in the pull request was the shading, not the width.

## Checks run on the finished watch

**Fix round 4 (the latest):** every figure in this paragraph was taken on the last commit of the round (`60ef610` bezel wall,
`3efed7e` rehaut, `e60b6be` studio floor, on top of `9d0ca60`; the flat still, the share page and these notes were
committed after it and change no shape). Strict six views exit 0: id `oyster-perpetual-41-sonnet`, 452,282 triangles, 67
draw calls, 38 geometries, 14 textures, 0 warnings (the bezel is still 57,408; the wall adds one draw call and one
geometry); night exit 0, 39 geometries, 23 textures, 0 warnings; the 32 close-up cameras exit 0, among them `rehaut`
`0,30,35,0,12,8`, `bezel` `20,45,45,0,14,8`, `bezel3q` `35,40,60,0,0,8` and the bezel at three headings; the GMT-Master II
beside it is unchanged at `gmt-master-ii, 736705 triangles, 253 draw calls, 137 geometries, 13 textures, 0 warnings`.
Pictures: `fix4-beside-reference.jpg` (front, hero, rehaut, bezel and bezel 3/4 beside the maker's and the press pictures),
`fix4-six-views.jpg`, `fix4-close-ups.jpg`, `fix4-night.png`, raw shots in `fix4/six`, `fix4/night`, `fix4/close`,
`fix4/gmt`. The flat still was baked again and `flat-check.mjs` passes with and without `&gl=0`; the share page and its
preview were made again (`node tools/embeds.mjs --check` exits 0).

**Fix round 3 (earlier):** every figure below was taken again after the last change of the round (commits `e1e4a9d`
bezel, `5d90ece` rehaut, `026af3c` clasp coronet, `21cbca0` clasp lettering, `f57c999` glare, on top of main at
`fc5048d` merged in as `90edf30`), and none moved. Strict six views exit 0 with 452,282 triangles, 66 draw calls, 37
geometries, 14 textures, 0 warnings; night exit 0 with 38 geometries and 23 textures, 0 warnings; the 25 close-up cameras, among
them the bezel at three headings (`bezelm45`, `bezel0`, `bezelp45`, azimuth -45, 0 and +45 at `35,95,0,0,8`), `claspback`
`180,30,80,0,-22,-18` and `claspcoronet` `180,10,45,0,-22,-18`, exit 0; the GMT-Master II beside it is still
`gmt-master-ii, 736705 triangles, 253 draw calls, 0 warnings`; the share page and its preview were made again after the
last visual change (`node tools/embeds.mjs --check` exits 0); the flat still was baked again and `flat-check.mjs` passes
with and without `&gl=0`. The pictures are `fix3-six-views.jpg`, `fix3-bezel-turn.jpg`, `fix3-close-ups.jpg`,
`fix3-night.png` and `fix3-flat.jpg`, raw shots in `fix3/six`, `fix3/night`, `fix3/close`, `fix3/gmt`. The notes below were
written for the earlier rounds and still hold except for the pictures and the commit names.

The earlier checks were all on the merged commit before the fix round 2 note (`8a9dbd4` for the bracelet, `88f44b6` for
the share page, and main at `2716e07` merged in), in Chromium at a window of
1440 by 900, pictures at device scale 2 (2880 by 1800), the clock frozen at 2026-11-26 10:08:30 Asia/Tokyo unless stated.
Graphics: the ANGLE NVIDIA RTX 5090 card, except the flat still and its check, which used the software renderer
(SwiftShader), as the playbook says.

- **Six views, strict** (`tools/watch3d-shots.sh`, face slug `green-lacquer-baton-dial-sonnet`): exit 0, the tool printed
  id `oyster-perpetual-41-sonnet`, 452,282 triangles, 67 draw calls, 38 geometries, 14 textures, 0 warnings (also run
  again after the second merge of main, same figures).
- **Night** (`--query night=1`): exit 0, same id, 39 geometries and 23 textures, 0 warnings; eleven batons and the hour and
  minute hands glow blue, nothing at 12 and nothing on the seconds hand.
- **Close-ups:** dial `0,0,45,0,0,8`, handstack `0,0,32,0,0,8`, marker3 `0,0,32,10,0,8`, rehaut `0,30,35,0,12,8`, cap
  `30,35,35,0,0,8`, crown `75,25,40,20,0,3`, lugtop `40,35,50,14,-18,3`, lugbottom `40,-35,50,14,-18,0`, sideclose
  `90,5,60,20,0,3`, glassedge `270,3,35,-10,0,8`, bezel `20,45,45,0,14,8`, endlink `30,35,45,0,-24,0`, backclose
  `180,30,45,0,0,-2`, bezel3q `35,40,60,0,0,8`, and for the bracelet sidebr `90,5,45,0,-26,-30`, sideloop `90,5,80,0,-20,-15`, threeqb
  `50,30,110,0,-22,-20`, topthree `50,30,50,0,-20,-20` (az, el, distance, then the point looked at). The tool refused none of them.
  Two of the close-ups did not show what their name says: `sideclose` shows the crown and case, not the bracelet, and
  `endlink` shows the bezel and rehaut at 6 o'clock, not the end link; the bracelet ones (`sidebr`, `sideloop`,
  `threeqb`, `topthree`) are the true side and top views, laid beside the maker's side picture in
  `bracelet-close-ups.jpg`.
- **Loop check:** `node tools/watch3d-loopcheck.mjs <checkout> oyster-perpetual-41-sonnet` passes (exit 0: first pin
  [23.411, -0.192], seam [0, -40.036], 12 pins, 10 links, length 142, largest turn 30.4 degrees, failures none); with
  `segments` 3 it fails ("bracelet loop cannot close: seam y is 5.28 to 6.36"), as the playbook wants.
- **checkBand** (kit `checkBand`, run by the page and printed in the shot's report json under `bracelet.band`): ripple
  0.027 mm (outer 0.017, centre 0.027), step 0.017, mismatch 0.015, `failures` empty, `shapeWarnings` empty, the strict
  six views printed no bracelet warning.
- **dims check, failing on purpose:** with `glassTop` at 9.9 the strict six views exited 1 with `dims: thickness is 11.95,
  not 11.7`; restored by hand.
- **Console checks** (`tools/watch3d-console.mjs`) on `?dial=green-lacquer-baton-dial-sonnet&full=1` and with
  `&time=10:08:30`: PASS both, no console messages, the watch showing after 0.8 and 1.0 s, graphics card.
- **Live clock** at machine time 13:54:11 (America/New_York): hour about 57, minute about 324, seconds about 66 degrees.
  Checked in round 3 and not repeated in fix round 1, which changed the hands' tails and finish but not their rotation
  code; the two console checks above ran again and show no messages.
- **Flat still:** baked after fix round 1 and again after the bracelet rebuild (that bake changed nothing, as the flat
  still has no bracelet) with `TZ=Asia/Tokyo WATCH3D_RENDERER=software node
  tools/flat-stills.mjs`; only my entry in `site/watch3d/stills/data.js` differs from the commit before (checked face by
  face; the bake also rewrote two other watches' stills, which I discarded); `flat-check.mjs` passes with and without `&gl=0`, no
  console messages.
- **GMT-Master II beside it:** now `gmt-master-ii, 736705 triangles, 253 draw calls, 137 geometries, 13 textures, 0
  warnings`, not the 823217 triangles and 285 draw calls I measured before I started: main's PR #70 rebuilt the
  bracelets of the existing watches on the kit, and `git diff origin/main` shows I changed nothing outside my folder, so
  the difference comes from main, not from this watch. It still shoots with 0 warnings, exit 0.
- **Share page and preview (new CI check from PR #71):** `node tools/embeds.mjs --watches oyster-perpetual-41-sonnet`
  made `site/watch/oyster-perpetual-41-sonnet/index.html` and `site/og/watch/oyster-perpetual-41-sonnet.webp`;
  `node tools/embeds.mjs --check` exits 0 (13 watches, 439 brands).
- **Nothing outside the allowed files changed:** `git diff --stat origin/main -- site/watch3d/kit tools site/watch3d.js
  site/watch3d/flat.js` printed nothing.
- **Front within 3% of the maker's picture:** bezel to dial 1.28 against the maker's 1.274, measured on the round 1 front
  view; the bezel and dial radii have not changed since.
- **Pictures (fix round 2):** `fix2-six-views.jpg`, `fix2-close-ups.jpg`, `fix2-bracelet-close-ups.jpg` (the maker's
  side picture, my side, bracelet, links-side and links-top views, and the clasp, in one sheet), `fix2-night.png` and
  `fix2-og-preview.png` in the same folder, raw shots in `fix2/six`, `fix2/night`, `fix2/close`, `fix2/gmt`.
- **Pictures:** `six-views.jpg`, `close-ups.jpg`, `bracelet-close-ups.jpg`, `beside-reference.jpg`, `beside-gmt.jpg` and
  `night.png` in `/home/gray/Pictures/watch3d/op-green-sonnet/` (the final round 4 evidence); the fix round 1 sheets are
  `fix1-six-views.jpg`, `fix1-close-ups.jpg`, `fix1-beside-reference.jpg`, `fix1-bracelet-close-ups.jpg` and
  `fix1-night.png` in the same folder, with the raw shots in `fix1/six`, `fix1/night`, `fix1/close`; earlier rounds are
  in `r1/`, `r2/`, `r3/`.

## Not checked

- The watch on a phone or in a browser other than Chromium; the software renderer was used only for the flat still.
- The real watch beside the model at the same scale; the maker's front picture was laid over my Front view, not a photograph
  of the bracelet from the side.
- The bracelet's thickness against a side photograph, the rehaut's exact letter shapes, and any figure marked [E].
