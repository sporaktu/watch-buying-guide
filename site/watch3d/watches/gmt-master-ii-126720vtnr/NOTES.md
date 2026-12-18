# Rolex GMT-Master II "Sprite", ref. 126720VTNR: notes on the 3D model

A Gemini 4 Neon build on branch `sporaktu/gmt-sprite-neon`, branched from `main` at `5039ae2`. Built on 2026-12-17, started 18:19 EST. Research and every source: `research/watch3d/gmt-master-ii-126720vtnr.md`. Registered in `site/watches.js` as `Rolex GMT-Master II 126720VTNR` (`?dial=rolex-gmt-master-ii-126720vtnr&full=1`, flat face "Left-handed green-black GMT").

## Which watch

- **Rolex Oyster Perpetual GMT-Master II, ref. 126720VTNR (`m126720vtnr-0001`)**: 40 mm Oystersteel left-handed ("destro") GMT-Master II with glossy black lacquer dial, 9 o'clock date under a sapphire Cyclops lens, green-lacquered 24-hour GMT hand, bidirectional 24-click black-and-green Cerachrom ceramic bezel, on an Oystersteel three-piece link Oyster bracelet (polished centre links, brushed outer links) with a folding Oysterlock safety clasp and Easylink 5 mm comfort extension link.
- **Sources**: Official Rolex catalogue renders (`media.rolex.com/image/upload/v1/catalogue/2024/upright-c/m126720vtnr-0001.png` and `-0002.png`), 2022 Rolex press kit renders published by Revolution Watch and Monochrome Watches, and hands-on articles/photography from Monochrome Watches, Hodinkee, Fratello Watches, Time+Tide, Worn & Wound, Deployant, Swisswatches Magazine, and Quill & Pad.
- **What could not be fetched**: `www.rolex.com`, `newsroom.rolex.com`, and `assets.rolex.com` returned HTTP 403 Forbidden (AkamaiGHost bot protection).

## What differs from the task

Nothing. The task asked to confirm ref. 126720VTNR and pick the bracelet it is best known on. Ref. `126720VTNR` is confirmed (`VTNR` = French *Vert / Noir*, green and black), and the watch is built on its primary `-0001` Oyster bracelet (the hero launch configuration throughout Rolex's 2022 press kit and catalogue showcase; the `-0002` Jubilee ref. 69200 variant is documented in the research file).

## How it was built

- **Lead (Gemini 4 Neon, High effort)**: read the playbook, kit contract, and `explorer` reference folder; calibrated and measured the official Rolex renders and press photographs; wrote `research/watch3d/gmt-master-ii-126720vtnr.md`, `dims.js`, `band.js`, `coronet.js`, `finish.js`, `index.js`, all 7 placeholder files, and the `site/watches.js` + `site/dials.js` registration; verified STOP B (including intentional `dims:` and `segments=3` failure runs); briefed all 7 builders; committed each part as it landed; reviewed Round 1 and Round 2 contact sheets and close-ups; folded `flankX` into `dims.js` and applied Round 2 visual polish; completed `NOTES.md`, release note, PR, and final report.
- **Builders (7 × Gemini 4 Neon, parallel)**: one builder per part file (`case.js`, `bezel.js`, `dial.js`, `hands.js`, `back.js`, `bracelet.js`, `clasp.js`), each re-measuring its part on the saved reference pictures and inspecting its own shots before reporting back.
- **Runners (Gemini Flash for research/image downloads; Gemini Flash-Lite for screenshots, loop checks, behaviour checks, flat still bake, and final evidence)**: handled all web searches, photo downloads, strict six-view/close-up/night runs, contact sheets, console checks, and flat-still baking.
- Total wall time: ~1 hour 05 minutes from start (18:19 EST) through 2 look-at-it rounds, flat-still bake, and final evidence.

## What is modelled

- **Case (`case.js`)**: 40 mm (39.3 mm mid-case flank under 40.0 mm bezel) left-handed Oystersteel case, 48.0 mm lug-to-lug, 20.0 mm between lugs; curved-normal mirror-polished flanks (`flankX`), brushed lug tops with curved grain and sharp flank edge, rolled lug ends, brushed undersides, satin lug inner faces, flat walls between lugs (`WALL_Y = 16.20`), hidden bezel-seating collar, satin spring bars; symmetric curved-normal polished **integral crown guards at 9 o'clock (`-X`)**; **9 o'clock Triplock screw-down crown** (6.9 mm diameter, 24 flutes with valley AO, satin end face with raised polished coronet over **three equal dots** upright toward `+Z`).
- **Bezel, crystal & Cyclops (`bezel.js`)**: bidirectional 24-click rotating assembly (`press` interactive) with **60 scalloped notches** (`M.polishedAO`), inner polished steel retaining lip, and monobloc **black (18–24–6) & green (6–12–18) Cerachrom ceramic insert** splitting horizontally across the exact middle of `6` and `18`, with recessed sandblasted platinum-PVD moulded numerals, inverted 24 triangle, and odd-hour dots (not tagged with lume); fixed flat sapphire crystal (`0.55 mm` proud of bezel), fixed **3D convex Cyclops lens dome at 9 o'clock** (`crystalCyclops`, `crystalCyclopsRim`), and black gasket.
- **Dial & 9 o'clock date (`dial.js`)**: gloss black lacquer dial plate (`4096x4096` colour + `2048x2048` surface canvas, `willReadFrequently`) with white printed coronet, custom serif `ROLEX`, `OYSTER PERPETUAL DATE`, white `GMT-MASTER II` (serifed `II`), `SUPERLATIVE CHRONOMETER`, `OFFICIALLY CERTIFIED`, 59-tick minute track (wider hour ticks), curved `SWISS [coronet] MADE` at 6; 11 applied 18k white-gold (`M.rhodium`) Chromalight (`M.lume`) markers (12 inverted triangle, 8 round dots, 3 & 6 batons; no marker at 9); real cutout beveled **9 o'clock date aperture** over a dynamic matte white date wheel updated in `tick(date)`; leaned-normal engraved rehaut (`[coronet]` at 12, `ROLEXROLEX...` aligned to minute marks, blank at 6).
- **Hands (`hands.js`)**: 4-hand stack bottom-to-top inside `hands` group: green-lacquered 24-hour GMT hand (`finish.gmtGreen`) with rhodium/lume triangle, Mercedes hour hand, sword minute hand, lollipop seconds hand with tail counterweight and recessed pinhole central cap (`M.polished` / `M.dark`), plus static cannon post.
- **Case back (`back.js`)**: solid Oystersteel screw-down fluted case back, plain exterior (no text): straight-brushed flat centre, mirror-polished conical bevel, **132 faceted V-cut flutes** (`M.polishedAO`), polished inner cove, circularly brushed wide outer flange, and chamfered rim tucked `0.25 mm` into the mid-case.
- **Oyster bracelet (`bracelet.js`, `band.js`)**: three-piece solid Oyster links (`5` per half, `10.4 mm` pitch, `3.3 mm` thick) tapering smoothly from `20.0 mm` at lugs to `15.6 mm` at clasp, **mirror-polished centre row (`M.polishedAO`)**, **satin-brushed outer rows (`M.brushedAO`)**, curved-normal polished outer flanks, slotted screw heads / plain stubs, solid end links hugging `lugTop`/`underLugTop` with polished centre tabs and brushed shoulders, and dark joint tongues/webs/washers preventing any daylight through seams.
- **Oysterlock clasp (`clasp.js`)**: one rigid body across `solveBand()`'s seam (`37.2 mm` pin-to-pin): cover (`25.4 × 17.2 mm`) with tall bowed polished walls, brushed outer strips, **mirror-polished raised centre band** and dished thumb scoop; safety catch at 6 o'clock (`y < 0`) with brushed sides, polished centre plate, and high-relief AO-shaded polished coronet + lifting lip; outer-row knuckles at both ends; wrist-side satin folding blades, three multi-knuckle polished hinges, Easylink 5 mm tie plate, side arms, and ball pins.

## Wording on the watch

- **Dial top**: `[Coronet]` / `ROLEX` / `OYSTER PERPETUAL DATE` (white)
- **Dial bottom**: `GMT-MASTER II` (white, serifed `II`) / `SUPERLATIVE CHRONOMETER` / `OFFICIALLY CERTIFIED` (white)
- **Dial bottom rim**: `SWISS` `[Coronet]` `MADE` (white, curved, tops inward)
- **Rehaut**: `[Coronet]` at 12 o'clock; `ROLEXROLEX...` clockwise aligned to minute marks `1..25` and `35..59`. Serial zone (`26..34`) left blank (no invented serial number).
- **Bezel insert**: `[Inverted Triangle]` `·` `2` `·` `4` `·` `6` `·` `8` `·` `10` `·` `12` `·` `14` `·` `16` `·` `18` `·` `20` `·` `22` `·`
- **Crown end**: `[Coronet]` over three equal dots (`• • •`)
- **Case back exterior**: none
- **Clasp exterior**: raised `[Coronet]` on safety catch; no exterior text (interior `STEELINOX` blade stamping omitted on closed clasp).

## Straps

Single bracelet: Oystersteel three-piece link Oyster bracelet (`m126720vtnr-0001`). `about.straps` is not used.

## Behaviour

- **Hour hand**: local 12-hour time including minutes (`304.25°` at 10:08:30).
- **Minute hand**: local 60-minute time (`51.0°` at 10:08:30).
- **Seconds hand**: steps at 8 beats/second (Calibre 3285, 28,800 vph; `180.0°` at 10:08:30).
- **24-hour GMT hand**: tracks UTC (`(getUTCHours() + getUTCMinutes()/60 + getUTCSeconds()/3600) * 15`, steady 24-hour rotation). In `Asia/Tokyo` (UTC+9) at `10:08:30`, UTC is `01:08:30` -> `17.125°`, cleanly distinct from all other hands and clear of the 9 o'clock date.
- **Date at 9 o'clock**: shows `date.getDate()` (`26` on frozen `2026-11-26`; live today's date when unfrozen).
- **Rotating bezel**: clicking the bezel turns it 1 click (`15°`, 24 clicks per revolution) smoothly while keeping the crystal and 9 o'clock Cyclops fixed; snaps immediately when `frozen === true`.
- **Custom views (`about.views`)**: `hero` (`dir: [-0.38, 0.41, 0.83], dist: 184, target: [0, 2, -10]`) and `side` (`dir: [-1, 0.06, 0.03], dist: 182, target: [0, 0, -19]`) mirror X so the left-handed 9 o'clock crown, crown guards, and Cyclops face the viewer with clean framing.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| 11 applied dial hour markers (12 triangle, 8 dots, 3 & 6 batons) | `M.lume` | `#12b8ff` | `1.0` | Sampled Chromalight blue from `ref/lume.jpg` (`quillandpad.com/.../Meteor_13.jpg`, median hue `#02c7ff`) |
| 24-hour GMT hand triangle | `M.lume` | `#12b8ff` | `1.0` | Verified on `ref/lume.jpg` |
| Mercedes hour hand (3 sectors, stem strip, tip triangle) | `M.lume` | `#12b8ff` | `1.0` | Verified on `ref/lume.jpg` |
| Minute hand lume strip | `M.lume` | `#12b8ff` | `1.0` | Verified on `ref/lume.jpg` |
| Seconds hand lollipop dot | `M.lume` | `#12b8ff` | `1.0` | Verified on `ref/lume.jpg` |
| Cerachrom bezel numerals/triangle | untagged | — | — | Confirmed unlit on `ref/lume.jpg` |

## Tricks, stated

- **Enlarged date aperture + additive 3D Cyclops shell**: Because three.js additive sapphire shells do not optically refract geometry behind them, the 9 o'clock date window (`4.60 × 3.55 mm`) and its numerals are built enlarged to match the magnified front appearance under a 2.5× Cyclops, while a real 3D convex Cyclops sapphire dome (`crystalCyclops` + feathered `crystalCyclopsRim`) provides curved highlights and silhouette depth without blurring the text.
- **Tempered gloss on black dial & Cerachrom bezel**: `dial.js` sets `specularIntensity: 0.55` on the black lacquer plate, and `bezel.js` sets `clearcoat: 0.45, specularIntensity: 0.55, envMapIntensity: 0.68` on the sloped Cerachrom insert so black ceramic and lacquer stay jet-black face-on instead of washing out to grey under the bright studio.
- **Additive flat sapphire tuning**: `M.crystal` and `M.crystalInner` are tuned (`edge: 0.038, face: 1.05, inner: 0.35`, plus faint `crystalEdgeBody`) so the flat crystal reads as glass at edges and oblique angles without veiling the black dial.
- **Leaned rehaut normals**: The rehaut's shading normals lean `56°..72°` back (geometry stays true) so the polished engraved ring reflects the bright studio rather than reading as a black slit.
- **Dark joint fillers & vertex-colour AO**: Dark tongues, webs, and washers close bracelet joint slits against background bleed; vertex-colour AO (`M.polishedAO`, `M.brushedAO`) darkens crown flutes, 60 bezel notches, 132 caseback flutes, bracelet valleys, clasp interior, and the clasp coronet's contact base so relief pops cleanly against polished steel.
- **Software canvases (`willReadFrequently: true`)**: Used for all procedural dial, date, rehaut, and Cerachrom canvases to prevent blank GPU readbacks.

## Light

`about.light` is unchanged (kit studio, lamps, and exposure left at defaults).

## Estimates

- **Vertical thickness split** (total `12.00 mm` [P]): back `2.00 mm` (`-2.0..0`, ±0.3 mm), mid-case `6.30 mm` (`0..6.3`, ±0.3 mm), rotating bezel `3.10 mm` (`6.35..9.45`, ±0.3 mm), sapphire proud of bezel `0.55 mm` (`9.45..10.0`, ±0.15 mm), Cyclops rise `0.65 mm` (±0.15 mm), crystal thickness `1.35 mm`, rehaut height `2.00 mm`, and internal dial/marker/hand stack heights.
- **Lug curve & tip**: `lugDrop = 4.0`, `lugTipUnder = -1.3` (`3.6 mm` tip thickness, ±0.4 mm), `END_ROLL = 1.65 mm`, crown guard nose heights (`GUARD_TOP_NOSE = 4.26`, `GUARD_BOT_NOSE = 1.46`, ±0.3 mm).
- **Bracelet & clasp**: Oyster link pitch `10.4 mm` (±0.4 mm), link thickness `3.30 mm` (±0.2 mm), `5` links per half, clasp pin-to-pin `37.2 mm` (±1.5 mm), cover `25.4 × 17.2 mm` (±0.5 mm), catch `11.0 mm`, and wrist-side folding blades/hinges/Easylink arms proportioned from `clasp-open.jpg` and `side.jpg`.
- **Typography**: `ROLEX`, Roman `II`, and Cerachrom 24-hour block numerals are bespoke geometric outlines modelled from `front.png` and `crown.jpg`; secondary dial text uses bundled `Jost`; date numerals are custom smooth strokes modelled on `front.png` and `lume.jpg`.

## Known faults

- **Dial-to-bezel inner radius slightly wide (~3.5–4% vs `front.png` raw)**: `D.dialR = 13.95` and `D.bezelInsertR0 = 15.00` align cleanly with the `15.00 mm` green ceramic inner ring measured on `front.png` (`+0.2%`), though the visible black dial radius reads ~0.4–0.5 mm larger than `front.png`'s inner rehaut edge due to perspective foreshortening of the recessed dial.
- **Hour hand length**: `D.hourLen = 8.55 mm` reads ~0.4 mm longer than `front.png`'s perspective-adjusted `8.09 mm` (still cleanly clear of the 10 o'clock dot and 9 o'clock Cyclops).
- **Crown-guard blend crease in extreme macro**: At 70 mm straight-on 9 o'clock macro (`side9`), a subtle reflection transition is visible around `|y| ≈ 10 mm` where the overlapping curved crown-guard shells cross behind the main `-X` flank. Clean at all standard views.
- **Clasp coronet face-on contrast**: Directly face-on in `clasp-top`, the flat polished prong tops reflect the same studio panel as the mirror-polished centre catch plate beneath them; at any slight oblique angle (`clasp`, `back`) the coronet pops in bright 3D relief.
- **Bracelet centre-link underside & end-link slots**: The centre bar uses `M.polishedAO` all round (on the real watch the wrist-facing underside of the centre links is brushed), and the end-link underside omits spring-bar access cutouts.
- **No optical Cyclops magnification**: Magnified appearance is achieved via the enlarged date aperture + 3D additive Cyclops dome rather than refracted raytracing.

## Not done

- The Jubilee bracelet variant (`m126720vtnr-0002`, ref. 69200) is not built (single Oyster bracelet per task line).
- The Oysterlock clasp does not open, the Easylink does not extend, the crown does not unscrew, and the local hour hand does not jump independently.
- Not checked on Firefox, Safari, a real phone, or a live GPU frame-rate counter.

## Measures

- **Code size**: `4,990` lines of JavaScript across `12` files (`dial.js` 951, `bezel.js` 892, `bracelet.js` 753, `clasp.js` 695, `case.js` 668, `hands.js` 346, `back.js` 196, `dims.js` 158, `band.js` 122, `index.js` 103, `coronet.js` 68, `finish.js` 38), plus `132` lines in `research/watch3d/gmt-master-ii-126720vtnr.md`.
- **Kit/tools touched**: `0` lines.
- **Per-frame render counts (stage hero view, shadow pass included)**: **`501,384` triangles**, **`177` draw calls**, **`79` geometries**, **`13` textures** (night view: `80` geometries, `22` textures).
  - Geometry breakdown by part: `bracelet` 85,840 · `case` 66,910 · `bezel` 49,728 · `clasp` 21,169 · `back` 19,056 · `dial` 12,216 · `hands` 5,632 (260,551 geometry triangles × ~2 with shadow pass = 501,384 rendered triangles).
- **Load time**: **`0.9 s`** on `ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5090/PCIe/SSE2, OpenGL ES 3.2)` (`tools/watch3d-console.mjs`).
- **Front-view proportion checks (`r2-six/front.png` vs `ref/front.png`, calibrated to 40.0 mm across bezel)**:
  - Bezel outer diameter: `40.00 mm` vs `40.00 mm` (`0.0%`)
  - Cerachrom inner radius: `15.03 mm` vs `15.00 mm` (`+0.2%`)
  - Cerachrom outer radius: `18.49 mm` vs `18.58 mm` (`-0.5%`)
  - 9 o'clock crown reach: `23.25 mm` vs `23.82 mm` (`-2.4%`)
  - Lug-to-lug at `x = +11.5 mm`: `45.40 mm` vs `45.80 mm` (`-0.9%`)

## Checks run on the finished watch

All browser runs on `ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5090/PCIe/SSE2, OpenGL ES 3.2)` unless noted as `software` (`SwiftShader`). Window `1440 × 900`, frozen clock `10:08:30` on `2026-11-26` (`Asia/Tokyo`).

- **Strict six views** (`tools/watch3d-shots.sh --scale 2`): exit 0, `501,384` triangles, `177` draw calls, `0` warnings.
- **Strict night view** (`--scale 2 --query night=1`): exit 0, `0` warnings; only Chromalight markers and 4 hands' lume glow blue (`#12b8ff`); bezel stays dark.
- **14 named close-ups** (`--scale 2`, exit 0, `0` warnings):
  `dial=0,0,46,0,0,7`, `date=0,0,34,-9.6,0,8`, `cyclops=-42,18,42,-9.6,0,9`, `hands=-55,18,34,0,0,7.8`, `bezel18=-65,22,42,-16.8,0,8.5`, `bezel6=65,22,42,16.8,0,8.5`, `crown=-90,8,40,-21.5,0,2.8`, `side9=-90,4,70,-15,0,2`, `lug=-38,32,52,-13,20,2`, `endlink=0,38,52,0,22,1`, `clasp-top=175,-12,68,0,0,-38`, `clasp-side=-90,-4,68,0,0,-38`, `back-detail=165,8,62,0,0,-2`, `underside=-135,-25,65,0,18,-2`.
- **`checkDims()`**: `dims: all checks hold` (exit 0); verified to fail (exit 1, `dims: thickness is 13.50, not 12.0`) on both Node and strict six-view run when `glassTop` was broken.
- **Bracelet loop check** (`node tools/watch3d-loopcheck.mjs . gmt-master-ii-126720vtnr`): `PASS` (12 pins, 10 links, `141.2 mm`, max turn `35°`, `0` failures); fails with `segments=3` (exit 1).
- **Console & load time** (`tools/watch3d-console.mjs`): `PASS`, watch showing after `0.9 s`, `0` messages.
- **Behaviour** (real CDP pointer events + live clock): live hands match system clock and advance across 2.5 s (`3.77%` pixel diff); live date matches system day (`17`); real pointer clicks on 12 o'clock bezel rotate it by 15° per click (`1.42%` full-window diff after 3 clicks) while keeping the Cyclops fixed; real pointer drag orbits smoothly (`0` console messages).
- **Flat still bake** (`TZ=Asia/Tokyo WATCH3D_RENDERER=software node tools/flat-stills.mjs`): exit 0; `git status --short site/watch3d/stills/` showed only `gmt-master-ii-126720vtnr.webp` and `data.js`.
- **Flat dial checks** (`WATCH3D_RENDERER=software`, `?dial=rolex-gmt-master-ii-126720vtnr&time=10:08:30`, normal and `&gl=0`): both `PASS`, `0` console messages, dial and hands verified visually.
- **GMT-Master II unchanged** (`two-tone-gmt`, strict six views on final commit): exit 0, `823,217` triangles, `285` draw calls, `0` warnings; `git diff --stat origin/main -- site/watch3d/kit tools site/watch3d.js site/watch3d/flat.js` empty.
- **Data check** (`node tools/data.mjs --check`): exit 0.

## Not checked

- Live frame rate (FPS) measurement on GPU.
- Firefox, Safari, and real phone/mobile touch testing.
- Strap switching (not applicable; watch ships on a single Oyster bracelet).
