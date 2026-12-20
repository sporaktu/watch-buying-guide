# Rolex GMT-Master II "Sprite", ref. 126720VTNR: notes on the 3D model

A Gemini 4 Neon build originally landed via PR #60 (`sporaktu/gmt-sprite-neon`), refined in PR #61 (`sporaktu/gmt-sprite-fixes`), and further refined in Fix Round 2 (`sporaktu/gmt-sprite-fixes-2`, from `origin/main` at `859cfa9`) for bold Rolex Cerachrom numeral proportions and true concave scalloped bezel hollows. Research and every source: `research/watch3d/gmt-master-ii-126720vtnr.md`. Registered in `site/watches.js` as `Rolex GMT-Master II 126720VTNR` (`?dial=rolex-gmt-master-ii-126720vtnr&full=1`, flat face "Left-handed green-black GMT").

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

- **Case (`case.js`)**: 40 mm (39.3 mm mid-case flank under 40.0 mm bezel) left-handed Oystersteel case, 48.0 mm lug-to-lug, 20.0 mm between lugs; curved-normal mirror-polished flanks (`flankX`, refined 2.83 mm lug tip taper matching `front.png`), brushed lug tops with curved grain and sharp flank edge, rolled lug ends, brushed undersides, satin lug inner faces, flat walls between lugs (`WALL_Y = 16.20`), hidden bezel-seating collar, satin spring bars; **seamless single-surface integral crown guards at 9 o'clock (`-X`)** sculpted directly into the `-X` flank `gridGeo` via a C2-smooth quintic blend (zero overlapping shell seam); **9 o'clock Triplock screw-down crown** (6.9 mm diameter, 24 flutes with valley AO, satin end face with raised polished coronet over **three equal dots** upright toward `+Z`).
- **Bezel, crystal & Cyclops (`bezel.js`)**: bidirectional 24-click rotating assembly (`press` interactive) with **60 analytical concave thumb-shaped scallops** (`M.polishedAO`: tilted cylindrical mill intersection `R = 0.96 mm` carving wide concave hollows up to 83% of pitch separated by narrow gleaming polished ridges, arching smoothly into a wavy upper collar and continuous bottom rim), inner polished steel retaining lip, and monobloc **black (18–24–6) & green (6–12–18) Cerachrom ceramic insert** (`R = 15.02..18.55 mm`) splitting horizontally across the exact middle of `6` and `18`, with bold Rolex calligraphic platinum-PVD moulded numerals (`2.72 mm` radial height, `0.45 mm` horizontal / `0.56 mm` vertical strokes -> ~19.5% of height, wide two-digit spans matching `ref/front.png` within 0.2–3.2%, open-bowl `2`s with flat foot, soft matte frosted grey-white `#bcc1c8` fill with slightly raised rounded 3D edge; not tagged with lume); fixed flat sapphire crystal (`0.55 mm` proud of bezel), fixed **crystal-clear 3D convex Cyclops lens dome at 9 o'clock** (`6.00 × 4.75 mm`, pure additive razor-thin rim glint, zero dark halo), and black gasket.
- **Dial & 9 o'clock date (`dial.js`)**: gloss black lacquer dial plate (`D.dialR = 13.48 mm`, `4096x4096` colour + `2048x2048` surface canvas, `willReadFrequently`) with white printed coronet, custom serif `ROLEX`, `OYSTER PERPETUAL DATE`, white `GMT-MASTER II` (serifed `II`), `SUPERLATIVE CHRONOMETER`, `OFFICIALLY CERTIFIED`, 59-tick minute track (wider hour ticks), curved `SWISS [coronet] MADE` at 6; 11 applied 18k white-gold (`M.rhodium`) Chromalight (`M.lume`) markers (12 inverted triangle, 8 round dots, 3 & 6 batons; no marker at 9); real cutout beveled **9 o'clock date aperture (`4.75 × 3.65 mm` at `x = -9.25 mm`)** over a bright dynamic matte white date wheel with bold numerals filling the Cyclops cleanly, updated in `tick(date)`; leaned-normal engraved rehaut (`13.48..14.55 mm`, `[coronet]` at 12, `ROLEXROLEX...` aligned to minute marks, blank at 6).
- **Hands (`hands.js`)**: 4-hand stack bottom-to-top inside `hands` group locked to `D.dialR = 13.48`: green-lacquered 24-hour GMT hand (`13.00 mm`, `finish.gmtGreen`) with rhodium/lume triangle, Mercedes hour hand (`8.05 mm`, matching `front.png`), sword minute hand (`12.75 mm`), lollipop seconds hand (`13.20 mm`) with tail counterweight and recessed pinhole central cap (`M.polished` / `M.dark`), plus static cannon post.
- **Case back (`back.js`)**: solid Oystersteel screw-down fluted case back, plain exterior (no text): straight-brushed flat centre, mirror-polished conical bevel, **132 faceted V-cut flutes** (`M.polishedAO`), polished inner cove, circularly brushed wide outer flange, and chamfered rim tucked `0.25 mm` into the mid-case.
- **Oyster bracelet (`bracelet.js`, `band.js`)**: sleek continuous three-piece solid Oyster links (`6` per half, `9.0 mm` pitch, `3.00 mm` thick, `0.18 mm` end gap, max joint turn `28.9°`) tapering smoothly from `20.0 mm` at lugs to `15.6 mm` at clasp, **mirror-polished centre row tops & rounded ends (`M.polishedAO`) with satin-brushed wrist-facing undersides (`M.brushedAO`)**, **satin-brushed outer rows (`M.brushedAO`)**, curved-normal polished outer flanks, slotted screw heads / plain stubs, solid end links hugging `lugTop`/`underLugTop` (polished centre-tab top, brushed centre-tab underside & outer shoulders), and dark joint tongues/webs/washers preventing any daylight through seams.
- **Oysterlock clasp (`clasp.js`)**: one rigid body across `solveBand()`'s seam (`36.4 mm` pin-to-pin): cover (`25.4 × 17.2 mm`) with tall bowed polished walls, brushed outer strips, **mirror-polished raised centre band** and dished thumb scoop; safety catch at 6 o'clock (`y < 0`) with brushed sides, polished centre plate, and high-relief AO-shaded polished coronet + lifting lip; outer-row knuckles at both ends; wrist-side satin folding blades, three multi-knuckle polished hinges, Easylink 5 mm tie plate, side arms, and ball pins.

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

- **Enlarged date aperture + additive 3D Cyclops shell**: Because three.js additive sapphire shells do not optically refract geometry behind them, the 9 o'clock date window (`4.75 × 3.65 mm`) and its bold numerals (`2.74 mm`) are built enlarged to match the magnified front appearance under a 2.5× Cyclops, while a crystal-clear 3D convex Cyclops sapphire dome (`6.00 × 4.75 mm`, pure additive razor-thin perimeter glint `crystalCyclopsRim` with zero grey floor) provides curved highlights and silhouette depth without darkening or blurring the date.
- **Tempered gloss on black dial & Cerachrom bezel**: `dial.js` sets `specularIntensity: 0.55` on the black lacquer plate, and `bezel.js` sets `clearcoat: 0.45, specularIntensity: 0.55, envMapIntensity: 0.68` on the sloped Cerachrom insert so black ceramic and lacquer stay jet-black face-on instead of washing out to grey under the bright studio.
- **Additive flat sapphire tuning**: `M.crystal` and `M.crystalInner` are tuned (`edge: 0.038, face: 1.05, inner: 0.35`, plus faint `crystalEdgeBody`) so the flat crystal reads as glass at edges and oblique angles without veiling the black dial.
- **Leaned rehaut normals**: The rehaut's shading normals lean `56°..72°` back (geometry stays true) so the polished engraved ring reflects the bright studio rather than reading as a black slit.
- **Dark joint fillers & vertex-colour AO**: Dark tongues, webs, and washers close bracelet joint slits against background bleed; vertex-colour AO (`M.polishedAO`, `M.brushedAO`) darkens crown flutes, 60 bezel notches, 132 caseback flutes, bracelet valleys, clasp interior, and the clasp coronet's contact base so relief pops cleanly against polished steel.
- **Software canvases (`willReadFrequently: true`)**: Used for all procedural dial, date, rehaut, and Cerachrom canvases to prevent blank GPU readbacks.

## Light

`about.light` is unchanged (kit studio, lamps, and exposure left at defaults).

## Estimates

- **Vertical thickness split** (total `12.00 mm` [P]): back `2.00 mm` (`-2.0..0`, ±0.3 mm), mid-case `6.30 mm` (`0..6.3`, ±0.3 mm), rotating bezel `3.10 mm` (`6.35..9.45`, ±0.3 mm), sapphire proud of bezel `0.55 mm` (`9.45..10.0`, ±0.15 mm), Cyclops rise `0.65 mm` (±0.15 mm), crystal thickness `1.35 mm`, rehaut height `2.00 mm`, and internal dial/marker/hand stack heights.
- **Lug curve & tip**: `lugDrop = 4.3`, `lugTipUnder = -1.4` (`3.4 mm` tip thickness, ±0.4 mm), `END_ROLL = 1.65 mm`, integral crown guard C2-smooth vertical/longitudinal blend (`GUARD_BLEND_Y = 12.2 mm`).
- **Bracelet & clasp**: Oyster link pitch `9.0 mm` (±0.4 mm), link thickness `3.00 mm` (±0.2 mm), `6` links per half, clasp pin-to-pin `36.4 mm` (±1.5 mm), cover `25.4 × 17.2 mm` (±0.5 mm), catch `10.5 mm`, and wrist-side folding blades/hinges/Easylink arms proportioned from `clasp-open.jpg` and `side.jpg`.
- **Typography**: `ROLEX`, Roman `II`, and Cerachrom 24-hour block numerals are bespoke geometric outlines modelled from `front.png` and `crown.jpg`; secondary dial text uses bundled `Jost`; date numerals are custom smooth strokes modelled on `front.png` and `lume.jpg`.

## Known faults

- **Clasp coronet face-on contrast**: Directly face-on in `clasp-top`, the flat polished prong tops reflect the same studio panel as the mirror-polished centre catch plate beneath them; at any slight oblique angle (`clasp`, `back`) the coronet pops in bright 3D relief.
- **End-link spring-bar access cutouts**: The wrist-facing underside of the solid end links omits the tiny rectangular spring-bar tool slots (centre-link and end-link centre-tab undersides are now satin-brushed matching `ref/back.jpg`).
- **No optical Cyclops magnification**: Magnified appearance is achieved via the enlarged date aperture + crystal-clear 3D additive Cyclops dome rather than refracted raytracing.

*(Fixed in `sporaktu/gmt-sprite-fixes`: redrew all bezel `2`s and other bezel numerals from `ref/front.png` with unified recessed frosted platinum-PVD shading; rebuilt 60-notch coin edge with hard-creased concave scallops; removed Cyclops head-on dark halo; corrected head-on dial/rehaut/lug proportions and `8.05 mm` hour hand length; integrated crown guards into the `-X` flank as one C2-smooth surface with zero reflection crease; brushed all centre-link and end-link centre-tab undersides; tightened the Oyster bracelet to 6 sleek `3.00 mm` links/half for continuous side drape.)*

## Not done

- The Jubilee bracelet variant (`m126720vtnr-0002`, ref. 69200) is not built (single Oyster bracelet per task line).
- The Oysterlock clasp does not open, the Easylink does not extend, the crown does not unscrew, and the local hour hand does not jump independently.
- Not checked on Firefox, Safari, a real phone, or a live GPU frame-rate counter.

## Measures

- **Code size**: `5,063` lines of JavaScript across `12` files (`bezel.js` 1,060, `dial.js` 951, `bracelet.js` 795, `clasp.js` 695, `case.js` 534, `hands.js` 342, `back.js` 196, `dims.js` 158, `band.js` 123, `index.js` 103, `coronet.js` 68, `finish.js` 38), plus `132` lines in `research/watch3d/gmt-master-ii-126720vtnr.md`.
- **Kit/tools touched**: `0` lines.
- **Per-frame render counts (stage front/hero view, shadow pass included)**: **`578,640` triangles**, **`187` draw calls**, **`81` geometries**, **`13` textures**.
  - Geometry breakdown by part: `bracelet` 101,588 · `case` 74,214 · `bezel` 65,184 · `clasp` 21,109 · `back` 19,056 · `dial` 12,192 · `hands` 5,632 (298,975 geometry triangles).
- **Head-on proportion ratios vs `ref/front.png` (bezel outer `R = 20.00 mm`)**:
  - Cerachrom insert outer/bezel: `0.9275` vs `0.9290` (`-0.16%`)
  - Cerachrom insert inner/bezel: `0.7510` vs `0.7505` (`+0.07%`)
  - Dial radius/bezel: `0.6740` vs `0.6730` perspective-adjusted (`+0.15%`)
  - Date centre/bezel: `-0.4625` vs `-0.4680` (`-1.1%`)
  - Hour hand length/bezel: `0.4025` vs `0.4025` (`0.00%`)

## Checks run on the finished watch

All browser runs on `ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5090/PCIe/SSE2, OpenGL ES 3.2)` unless noted as `software` (`SwiftShader`). Window `1440 × 900`, frozen clock `10:08:30` on `2026-11-26` (`Asia/Tokyo`).

- **Strict six views + 10 bezel/edge close-ups** (`tools/watch3d-shots.sh --scale 2`): exit 0, `578,640` triangles, `187` draw calls, `0` warnings.
- **Strict night view** (`--scale 2 --night --only front`): exit 0, `0` warnings; only Chromalight markers and 4 hands' lume glow blue (`#12b8ff`); bezel stays dark.
- **`checkDims()`**: `PASS` (exit 0).
- **Bracelet loop check** (`node tools/watch3d-loopcheck.mjs . gmt-master-ii-126720vtnr`): `PASS` (14 pins, 12 links, `144.4 mm`, max turn `28.9°`, `0` failures, min bar clearance `0.119 mm`).
- **Console & load time** (`tools/watch3d-console.mjs`): `PASS`, `0` messages.
- **Behaviour** (real CDP pointer events + live clock): live hands & live date verified; bezel click turns 15° per click with fixed Cyclops; drag orbits cleanly; `0` console messages.
- **Flat still rebake** (`TZ=Asia/Tokyo WATCH3D_RENDERER=software node tools/flat-stills.mjs`): exit 0; `git status --short site/watch3d/stills/` showed only `gmt-master-ii-126720vtnr.webp`.
- **Flat dial checks** (`WATCH3D_RENDERER=software`, `?dial=rolex-gmt-master-ii-126720vtnr&time=10:08:30`, normal and `&gl=0`): both `PASS`, `0` console messages, dial and hands verified visually.
- **GMT-Master II unchanged** (`rolex-gmt-master-ii-126713grnr`): exit 0, `823,217` triangles, `285` draw calls, `0` warnings; `git diff --stat origin/main -- site/watch3d/kit tools site/watch3d.js site/watch3d/flat.js` empty.
- **Data check** (`node tools/data.mjs --check`): exit 0 (68 picks, 439 brands, 384 model lines, 722 photos).

## Not checked

- Live frame rate (FPS) measurement on GPU.
- Firefox, Safari, and real phone/mobile touch testing.
- Strap switching (not applicable; watch ships on a single Oyster bracelet).

## Bracelet link shape (2026-12-20)

The owner's note on every Oyster on the site: "The links have more of a curve on the outside to prevent that
squared off look ... The real one is more elegant and sleek." A separate review (measured on photographs of real
bracelets) found the cause: every bar ran a quarter of a pitch past its screws, so its end swung out of the band as
the joint turned and the rows shingled, and the tops were not tangent to the ends. The bracelet is now laid out as
the real one is (`kit/knuckle.js`; `docs/watch3d-playbook.md` section 4.1 has the measured ratios and their
sources): one screw a link; the two outer bars end in a round about the link's own screw and stop crisp a gap short
of the next link's round; the centre bar is the mirror image, with its round about the next link's screw. A round
turns inside itself, so nothing leaves the band at any angle, and each link's top and underside are curves tangent
to both rounds: the outside of the bracelet is one smooth band crossed by seams, the rows' seams staggered by a
thickness and a gap (about 0.3 of the pitch, where they were half a pitch apart). The screw sits in the middle of
the round end. The brushing's grain runs on from link to link. `checkBand` runs in every build and fails it when
the tops wander more than 0.10 of the thickness about a smooth band, step more than 0.05 at a seam, or differ by
more than 0.04 between rows. Where an earlier section of this file describes the links' shape, their layout or
gives the counts, this section replaces it.

- **Trick, stated:** each link's top is made for the two turns its own joints have in this loop (`FOLLOW = 1`), so
  the band is exactly smooth. A real bracelet's links are all alike, made for one turn of about 20 degrees;
  `FOLLOW = 0` builds that, and on this loop it fails the band check (tops wander 0.116 of the thickness, step
  0.076), because the loop's turns run from a few degrees to its largest.
- Changed figures: `band.js` `endGap` 0.28 to 0.16, and `barsOf` (the layout above). Pitch 9.0, 3.0 thick, 20 to
  15.6 mm are unchanged. The thickness is 0.33 of the pitch, heavier than the 0.28 measured on the Oyster
  Perpetual's bracelet; it stays, because the clasp and the end link are fitted to it and no measured figure for
  this reference was found.
- Brushed outer links, polished centre links (satin on the wrist side, through the kit's `satinUnder`), polished
  sides. The polished centre row is all but flat across now (0.025), where it was a 0.09 pillow.
- Measures: 538,832 triangles in 187 draw calls (before: 578,640 in 187); bracelet 81,756 triangles;
  `bracelet.js` 689 lines (was 795).
- Checks, graphics card (ANGLE, NVIDIA RTX 5090), strict six views and two link close-ups
  (`links-side=90,0,58,0,32.5,-10`, `links-top=0,62,58,0,32.5,-10`): exit 0, 0 warnings. Loop check: passes (14
  pins, 12 links, 144.4 mm, largest joint turn 28.9 degrees). Band check: tops wander 0.025 of the thickness, step
  0.017, rows differ 0.014. Least room between bars 0.161.
- Before and after: `~/Pictures/watch3d/oyster-bracelet/gmt-master-ii-126720vtnr-before-after.jpg`.
