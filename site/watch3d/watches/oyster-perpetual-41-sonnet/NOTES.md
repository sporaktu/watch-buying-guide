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
  widened with a bright and a near-black facet, bracelet links reshaped). The bracelet was the last thing to settle and
  has a note under Known faults.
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
  black gasket under its edge.
- **Dial** (`dial.js`, 4,692 triangles in four meshes): lacquer plate with a vignette painted into its colour map;
  printed wording and 57 minute-track marks; applied coronet at 12 (no baton there); eight applied single batons
  (1.45 mm wide) and three double batons at 3, 6 and 9, each a steel rim round a lume inlay; sloped rehaut engraved
  ROLEX twelve times round. Textures: colour 4096, surface 2048, rehaut 8192 by 160, painted in 76 ms.
- **Hands** (`hands.js`, under 1,000 triangles, 6 draws): hour 9.7 long and 1.8 wide, minute 14.3 long and 1.7 wide,
  each a two-faceted prism with a bright and a near-black facet and a Chromalight inlay; a thin seconds hand
  15.2 to the tip with a 4.0 tail and no lume; a centre cap with a screw.
- **Case back** (`back.js`, 13,760, 4 draws): plain screw-down back with a ring of 120 fine flutes; no window, no
  engraving.
- **Bracelet** (`bracelet.js`, 68,076, 3 draws): the three-piece solid-link Oyster bracelet, an end link and five links
  each side of the clasp, 12 pins, 142 mm long, 21 wide at the lugs tapering to 16 at the clasp, solved by `band.js`
  with a largest turn of 30.9 degrees per pin and a closing seam at [0, -40.08].
- **Clasp** (`clasp.js`): the Oysterclasp drawn closed across the seam: brushed cover with a polished chamfer, the
  catch cap with a raised coronet, the knuckles that hold the screws, hinge barrels, folded blades with the Easylink piece,
  ROLEX on the inner blade.

## Wording on the watch

- **Dial, printed white:** ROLEX (bold serif caps) and OYSTER PERPETUAL above the centre; SUPERLATIVE CHRONOMETER /
  OFFICIALLY CERTIFIED below it; SWISS, a small coronet, MADE on the track at 6. The coronet at 12 is applied steel.
- **Rehaut:** ROLEX repeated twelve times round, a short tick at each hour position, the coronet at 12. The serial
  number the real rehaut carries at 6 is personal to a watch and is not shown on any catalogue picture, so it is not built.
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
| Hour markers (eight batons, three double batons; none at 12) | `M.lume` inlays | `#2e9bff` Chromalight blue | 1 | [M] "long-lasting blue luminescence", colour read off the maker's glow render [R] |
| Hour and minute hands | `M.lume` inlay strips | same | 1 | [M]/[P] |
| Seconds hand, dial print, minute track, rehaut, coronet | none | none | none | the real watch does not glow there [P Time+Tide]; the maker's glow render does light the rehaut ring and the coronet at 12, which this model does not do |

The tag is set once, in `finish.js`; no part sets it.

## Tricks, stated

- **The crystal is two additive shells** (the kit's pattern), not a real refracting glass; it carries the gasket's black
  edge but no anti-reflective coating.
- **The dial's print, vignette and minute track are painted into one colour texture and one roughness map**, not
  modelled as raised ink. The applied markers, coronet and the rehaut's steel are real geometry; the ROLEX engraving
  on the rehaut is a texture.
- **Each bracelet link carries a dark slab** a little thicker than its hairline gaps and the end gaps, so no daylight
  shows through a joint; the slab is a plain dark mesh.
- **Bracelet links are baked into world space and merged by material:** three draw calls for 68,076 triangles. It is not a hinged chain; it is one
  fixed loop solved once, so it cannot move.
- **Screw heads and the rods through the pins** are drawn as rounded discs in the flank, not threaded.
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
  (no picture of the open or underside of the clasp was found).
- Case back: 120 flutes, depth 0.12, flute heights; a plain, brushed centre: [E].
- Bracelet: link pitch 10.4 (projected 9.6 on a picture at about 22 degrees), thickness 3.1 (1.7 up, 1.4 down, not checked
  against a side picture), link count, end-link shape, taper, hairline gap 0.1, the roll radii: [E].
- Hands: thickness 0.12, facet fall 0.07, the hour and minute tails 3.0 (the maker's picture does not show them well
  enough to read; the seconds tail 4.0 is read [R]), the half-widths 0.9 and 0.85 (from the coordinator's figures).
- Dial: the marker heights (rim top 6.44, inlay 6.46), lacquer roughness and clearcoat; all [E].
- Lacquer colour: base `#0f6a3e`, painted to `#0c5c28` at mid-radius and `#084720` at the edge: read off the maker's raw
  and press pictures but then darkened by eye so the model, under the kit's lights and a crystal, reads like the maker's
  front picture [R/E].

## Known faults

- **The bracelet is not yet right.** In the hero, front and bracelet views its links read as flat rectangular brushed
  bricks with dark joints and, in the side view, small dark wedges where neighbouring links meet on the outer flank.
  The real Oyster links are domed along their length with a soft edge and rounded ends, and the loop reads as one
  continuous smooth band. There are also small spikes at some rod heads, the flank is a flat plate with a screw disc, and
  the 6 o'clock end link was not re-inspected after the last change.
- The hour and minute hands are straight prisms: no tapered or angled tail ends as on the maker's.
- Seen at 40 degrees the dark facet of the hands goes almost black and the seconds hand's polished side goes grey.
- The rehaut's pale ring is a texture; the maker's glow render also lights it, which is not modelled.
- The crown's flutes are coarser than the real ones (30 across the circumference, depth 0.2).
- The case back has no engraving and no hallmarks, and the flutes are even all round.
- No picture of the real clasp from the inside; the Easylink, blades and hinge are by eye.

## Not done

- The Easylink and the Oysterclasp do not open; no loose pins or removable links.
- No serial number or model engraving on the rehaut or case back; no hallmarks.
- No second strap; no second bezel; no date.
- The other Oyster Perpetual sizes (26, 28, 31, 34, 36 mm) and the other six dial colours of the 41: not modelled.

## Measures

- Whole watch, as the renderer counts it at the Front view: **423,794 triangles, 66 draw calls, 37 geometries, 10
  textures**, 0 warnings, on a graphics card (ANGLE NVIDIA RTX 5090). At night: 38 geometries and 19 textures.
  Budgets in the playbook: 850,000 triangles, 300 draw calls.
- By part, as the parts report them: case 91,796; bezel with crystal 57,408; dial 4,692 (plate 160, steel 2,056, lume
  1,036, rehaut 1,440); back 13,760 in 4 draws; bracelet 68,076 in 3 draws; hands under 1,000 in 6 draws. The clasp and the
  hands do not report a count of their own; the whole-watch figure is what the renderer drew, which includes the
  crystal's two shells and the lights' passes, so the by-part figures do not add up to it.
- Lines: `bracelet.js` 367, `clasp.js` 306, `dial.js` 305, `case.js` 294, `hands.js` 154, `dims.js` 135, `band.js` 119,
  `emblem.js` 94, `bezel.js` 81, `back.js` 79, `index.js` 68, `finish.js` 35: 2,037 lines of JavaScript.
- The flat still `site/watch3d/stills/green-lacquer-baton-dial-sonnet.webp` and its entry in `data.js`.

## Checks run on the finished watch

(To be completed with the final commit: renderer, window size and clock for each.)

## Not checked

- The watch on a phone or in a browser other than Chromium; the software renderer was used only for the flat still.
- The real watch beside the model at the same scale; the maker's front picture was laid over my Front view, not a photograph
  of the bracelet from the side.
- The bracelet's thickness against a side photograph, the rehaut's exact letter shapes, and any figure marked [E].
