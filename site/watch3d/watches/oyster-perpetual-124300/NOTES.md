# Rolex Oyster Perpetual 41, ref. 124300-0005: notes on the 3D model

A Gemini Helium build on branch `sporaktu/op-green-helium`, cut from `813bbe0` (merged up to `origin/main` at
`813bbe0`). Built on 2026-12-20, started 12:01 EST. Research and every source:
`research/watch3d/oyster-perpetual-124300.md`. Slug: `?dial=rolex-oyster-perpetual-41&full=1`
(face: `Green lacquer double-baton`, `?dial=green-lacquer-double-baton&full=1`).

## Which watch

- Rolex Oyster Perpetual 41, ref. **`124300-0005`** (`M124300-0005`): glossy green lacquer dial, smooth domed
  polished Oystersteel bezel, no date, all-brushed three-piece solid-link Oyster bracelet in Oystersteel with a
  folding Oysterclasp and 5 mm Easylink comfort extension link, calibre 3230.
- Sources opened (HTTP 200) and URLs blocked (HTTP 403 on `rolex.com` and official Rolex brochure PDFs; `rolexforums.com`
  HTTP 403 not cited as opened) are listed in `research/watch3d/oyster-perpetual-124300.md`.
- Registered in `site/watches.js` with `builtBy: 'Gemini Helium'` (marked lower-quality render on the site) and
  `site/dials.js` as the new top entry `'Green lacquer double-baton'`.

## What differs from the task

- **Dial finish is glossy green lacquer, not sunray.** The task line asked for a "green sunray dial". Official Rolex
  copy (verbatim on official authorized retailers Bucherer and Gassan for `M124300-0005`) states six layers of lacquer
  on a brass base, varnished and polished. In the 2020 `124300` lineup only silver (`-0001`), bright black (`-0002`),
  and bright blue (`-0003`) are sunray; green (`-0005`), yellow (`-0004`), turquoise blue (`-0006`), and coral red
  (`-0007`) are solid glossy lacquer.
- **Exact suffix confirmed as `-0005` (`M124300-0005`).** At Watches & Wonders 2025 Rolex updated OP 41 to `134300`
  (larger Twinlock crown, slightly slimmer lugs/bezel/clasp, text shifted slightly higher above 6), offering
  `M134300-0004` (green) and `M134300-0006` (pistachio matte lacquer). Because the task line explicitly named
  `124300`, this build models `124300-0005` (including the raised/embossed clasp coronet rather than the 2025+
  CNC-etched coronet).

## How it was built

- **Lead (Gemini Helium, XHigh):** verified reference and catalogue discrepancy; measured official photos in Python
  (`bucherer_124300_0005_dial.png`, `gassan_124300_0005_upright.png`, `bucherer_124300_0005_material.png`,
  `crop_pw_dial.png`, `crop_crown.png`, `back_flutes_ruler.png`); wrote research file, `dims.js`, `band.js`,
  `finish.js`, `coronet.js`, `index.js`, placeholder files, and registration; committed foundation after STOP B
  (`937525b`); committed each builder's part as it landed; folded `hands.js`'s `HOUR_LEN = 9.20` into `dims.js`;
  judged four look-at-it rounds; fixed green lacquer tone, full-length hand lume strips, planar crown satin UVs,
  clasp longitudinal creases, and embossed clasp coronet geometry; updated `NOTES.md`, `README.md`, release note, PR.
- **Builders (7× Gemini Helium, Medium, launched in one parallel burst):** `case.js`, `bezel.js`, `dial.js`,
  `hands.js`, `back.js`, `bracelet.js`, `clasp.js`. None edited `dims.js`, kit files, or committed git.
- **Runners (`flash` for web research + downloads, `flash_lite` for screenshots, console/live checks, and bake):**
  2 research runner starts + 7 shot/bake runner starts. Every browser tool was serialized with `flock`.
- **Wall-clock time:** ~1 h 05 min (started 12:01 EST).
- Nothing in `site/watch3d/kit/`, `tools/`, `site/watch3d.js`, `site/watch3d/flat.js`, or any other watch's folder
  was modified.

## What is modelled

- **Mid-case, lugs & crown (`case.js`):** continuous smooth `gridGeo` flanks rolling under to the underside along
  `flankX(y)`, brushed lug/case tops (grain along Y), brushed undersides (grain along X), satin lug inner faces at
  `±10.5 mm`, flat brushed walls between lugs at 12 & 6, stepped spring bars, and a 24-flute Twinlock crown (`+X`,
  `6.0 mm` dia., sharp triangular flutes, scalloped cone, planar-UV satin end face, raised polished 5-point coronet
  with hollow oval aperture above one horizontal bar `—`).
- **Bezel, crystal & gasket (`bezel.js`):** mirror-polished fixed smooth convex domed bezel (`39.30 mm` outer,
  `DOME_SAG = 0.22`, skirt overlapping case top, `roughness: 0.035`) with a watch-local studio light-tent `envMap`
  (`BEZEL_TENT_SIZE = 512`, disposed on unload, dimmed automatically at night by `kit/night.js` line 63) shaped by
  reflection elevation (`Rz`) so true convex dome normals show a bright mid-dome band with sliding highlights, a soft
  darker slate band near the inner crystal edge, and a thin dark outer line where the dome turns down to the case;
  flat sapphire crystal standing `1.00 mm` proud with `0.35 mm` 45° chamfer (two additive shells + `glassBody` edge
  tint, low reflection tuned for OP 41 underside AR coating), black gasket ring overlapping rehaut top.
- **Dial & rehaut (`dial.js`):** glossy deep green lacquer (`#054c2b`, rendering `#026039` vs Gassan `#006337`,
  two-pass 4096 colour / 2048 roughness soft canvases, NOT sunray), white pad-printed wording and minute track (46 ticks
  + 11 crisp white square hour plots, no square at 6, flanking framing ticks at 28m and 32m), applied rhodium 5-point
  coronet at 12 with hollow oval aperture, double applied batons at 3, 6 & 9 (two separate white-gold surrounds with
  `0.18 mm` green channel between), 8 single batons, recessed Chromalight `M.lume` fills, and steep steel rehaut
  engraved repeating `ROLEX` + coronet at 12 (6 o'clock serial span intentionally blank).
- **Hands (`hands.js`):** wide straight parallel-sided baton hour (`9.20 × 1.44 mm`) and minute (`14.30 × 1.24 mm`)
  hands in a cloned rhodium finish (`#f2f4f7`, roughness `0.16`) with softened top normals so they gleam bright from
  every angle (including `hero`), short tails (`0.72` / `0.65 mm`) hidden inside the `1.05` / `0.92 mm` hubs (no
  X-cross), and broad Chromalight `M.lume` strips (`1.75–8.45 mm` hour, `1.80–13.65 mm` minute); slender tapered
  polished seconds hand (`14.75 mm`, short `2.85 mm` counterweight tail, **NO lume**); hubs, domed cap, dark post.
- **Case back (`back.js`):** blank solid screw-down Oystersteel case back: diagonal straight-brushed flat centre
  (`14°` slant), mirror-polished bevel cone, **144** faceted V-groove wrench flutes with valley AO, circular-brushed
  satin outer slope tucked `0.2 mm` into case underside.
- **Bracelet (`bracelet.js`):** 12 solid 3-piece Oyster links (6 per half) + 2 solid end links, slim `2.84 mm` thick
  (`thicknessUp = thicknessDown = 1.42`, `2.84 / 10.2 = 0.278` vs Bucherer macro `~0.279`), continuous convex outer arch
  (`LONG_CROWN = 0.38`) and gentle concave inner bow (`INNER_ARCH = 0.14`), full semicircular rounded ends
  (`ROLL_TOP = ROLL_UNDER = 1.36`, tight `endGap = 0.30` for thin curved joint shadows), pillowed all-brushed top and
  underside (`braceletBrushedAO` clone: roughness `0.42`, `envMapIntensity: 0.80`, `normalScale: 0.95`), multi-segment
  curved outer shoulders (`EDGE_OUT = 0.36`, 6 arc steps) placed seamlessly in mirror-polished `M.polishedAO` with shared
  continuous normals into the curved pill flanks (zero brushed halo around the side or screw heads), small slotted side
  screws (`HEAD_R = 0.48`, `0.96 mm` dia. = ~34% of `2.84 mm` height) on links 5–6 nearest the clasp only, dark
  washers, webs, and joint tongue fillers shutting every slit (min bar clearance `0.30 mm`, `endLinkTabBelowLugs: 0.15 mm`).
  Merged by material into **3 draw calls** with pure `Matrix4.makeRotationZ(Math.PI)`.
- **Clasp (`clasp.js`):** folding Oysterclasp (NO Oysterlock flip-lock safety catch) across the seam at `[0, -44.44]`,
  `17.6 mm` wide: gently arched brushed cover with soft satin longitudinal creases framing a subtly raised centre band,
  polished bowed outer walls, convex curved crescent front lip meeting a flush concave brushed end-cap block across a
  dark `0.28 mm` seam, upright embossed 5-point Rolex coronet matching the dial's exact outline (`coronetShapes` +
  `coronetAperture`, `w/h = 0.94`, oval base near crescent lip, 5 tapering prongs with ball tips pointing UP),
  outer-row pin knuckles and small terminal screws (`headR = 0.56 * k`), inner folding middle/inner blades (`M.satin`,
  left plain), three-knuckle hinges, Easylink 5 mm side arms & ball pin, and 3 micro-adjust dimples inside each wall.

## Wording on the watch

- **Dial (white pad print):** `ROLEX` (drawn serif outlines) / `OYSTER PERPETUAL` (Jost 550); `SUPERLATIVE CHRONOMETER`
  / `OFFICIALLY CERTIFIED` (Jost 500); `SWISS` [printed white 5-point coronet] `MADE` along bottom edge (tops inward).
- **Rehaut:** repeating engraved `ROLEX` aligned to minute ticks down both sides (`X` before 12, `R` after 12),
  engraved 5-point coronet at 12. **6 o'clock serial span left blank** (no invented serial number).
- **Crown:** raised 5-point coronet over one horizontal Twinlock bar `—`, no text.
- **Case back:** blank / unadorned (no text).
- **Clasp cover:** raised 5-point coronet near crescent lip (no text).
- **Clasp inner blades:** left plain (no macro of `124300` inner blade codes was available; no invented codes).

## Straps

None — Rolex sells the `124300` solely on the 21 mm Oystersteel Oyster bracelet.

## Behaviour

- Hour, minute, and seconds hands read local time (`tick(now)` uses `Date` only; zero `dt` state). Seconds hand steps at
  **8 beats/second** (calibre 3230, 28,800 vph).
- Fixed bezel, screwed-down Twinlock crown, closed clasp, no date: `press` is `[]`.
- Frozen clock (`?time=10:08:30`) holds hour `304.25°`, minute `51°`, seconds `180°`.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| 11 applied baton marker fills (double at 3, 6, 9) | `M.lume` | `#35c4e0` | `1.0` | Sampled midpoint of `mono_124300_silver_4.jpg` (`#00bfb4`) & `timeandtide_124300_lume_macro.jpg` (`#7abfca`) |
| Hour hand lume strip (`2.55–8.20 mm`) | `M.lume` | `#35c4e0` | `1.0` | Same |
| Minute hand lume strip (`2.65–13.25 mm`) | `M.lume` | `#35c4e0` | `1.0` | Same |

The seconds hand, 11 printed white square hour plots, dial wording, and applied coronet have **no lume**.

## Tricks, stated

- **Watch-local bezel light-tent `envMap` (`bezel.js`):** studio light tent (`BEZEL_TENT_SIZE = 512`, `roughness:
  0.035`) shaped by reflection elevation (`Rz`) with darker inner crystal cone, bright asymmetric mid-dome softboxes,
  and thin dark horizon lip; dimmed automatically at night by `kit/night.js` line 63 and disposed on unload via
  `buildBezel().dispose()`. Keeps exact measured profile/width and true dome normals.
- **Bright hand rhodium clone (`hands.js`):** cloned `M.rhodium` (`#f2f4f7`, roughness `0.16`) with softened top normals
  so broad flat hand faces reflect bright studio silver in both `front` and `hero` instead of hitting `env.js`'s black flag.
- **Bracelet brushed clone (`bracelet.js`):** cloned `M.brushedAO` (`roughness: 0.42`, `envMapIntensity: 0.80`,
  `normalScale: 0.95`) so the 12 o'clock link reflecting `env.js`'s overhead bank retains crisp brushed grain.
- **Low crystal reflection (`bezel.js`):** `GLASS = { edge: 0.032, face: 1.05, inner: 0.30 }` on this build's copies
  of `M.crystal` / `M.crystalInner` (supported by Rolex's underside AR coating on `124300`) so the green lacquer stays
  deep instead of veiling grey at glancing angles.
- **Crystal edge tint (`bezel.js`):** custom `glassBody` shader on the exposed crystal rim above the bezel crest so
  the sapphire stands visibly proud of the light page.
- **Lacquer specular tuning (`dial.js`):** `specularIntensity: 0.44` with darkened base `#054c2b` so under the kit's
  studio the dial renders `#026039` (matching Gassan `#006337`).
- **Leaned rehaut normals (`dial.js`):** normals leaned back `58°–74°` (geometry unchanged) so the steel flange mirrors
  the bright studio instead of reading as a black gap.
- **Soft canvases (`dial.js`):** `getContext('2d', { willReadFrequently: true })` for reliable 4096/2048 canvas drawing.
- **Dark joint occlusion (`bracelet.js`):** dark washers, webs, and joint tongue fillers behind bar gaps prevent page
  colour showing through between links.
- **Valley AO (`case.js`, `back.js`, `bracelet.js`, `clasp.js`):** vertex-colour shading inside flutes, joint valleys,
  and inner clasp channel walls.
- **Flat-UV crown end face (`case.js`):** planar UVs on the satin crown end eliminate concentric swirl artifacts.

## Light

Unchanged (`about.light` not set; kit lamps, exposure, studio, and six default views used as shipped).

## Estimates

Marked `[E]` in `research/watch3d/oyster-perpetual-124300.md` and `dims.js`:
- **Thickness split** (`backZ: -2.25`, `caseTop: 5.45`, `bezelTop: 8.45`, `glassTop: 9.45`, `glassUnder: 7.55`, total
  `11.70 mm` `[P]`): proportioned off `bucherer_124300_0005_material.png` (~±0.2–0.4 mm).
- **Lug curve & tip underside** (`lugRootY: 14.8`, `lugDrop: 3.95`, `lugTipUnder: -1.9`, `END_ROLL: 1.85`): ~±0.3 mm.
- **Mid-case width vs bezel** (`caseR: 19.75` / `39.50 mm`, `bezelR: 19.55` / `39.10 mm`): Gassan scaled by 21 mm lug
  gap gives `39.26 mm` mid-case; caliper reports `39.08–39.1 mm` across bezel (~±0.3 mm).
- **Crown profile & flutes:** diameter `6.0 mm` `[R]` (`5.92 mm` measured), `24` flutes `[R]`; internal cone/lip
  radii and `CROWN_RELIEF = 0.11` estimated.
- **Rehaut height & interior stack** (`dialZ: 6.00`, `rehautZ: 7.45`, `markerTop: 6.42`, hand heights `6.62–7.32`):
  estimated with >= 0.10 mm hand air gaps and 0.23 mm under crystal.
- **Bracelet & clasp:** pitch `10.2 mm`, taper `21.0 -> 16.2 mm` (clasp cover `17.6 mm`), pin-to-pin clasp `33.0 mm`
  (`head: 16.5`), loop drape (`turns: [15.4, 23.5, 30.2, 30.2, 23.5, 15.4]°`, seam `[0, -44.44]`), link crowns,
  screw sizes, and entire inner clasp blades / Easylink geometry estimated.
- **Wording typeface:** `ROLEX` is drawn serif outlines; `OYSTER PERPETUAL`, `SUPERLATIVE CHRONOMETER`,
  `OFFICIALLY CERTIFIED`, and `SWISS MADE` use Jost, not Rolex's proprietary dial font.

## Known faults

- **Rehaut serial & inner clasp blade codes intentionally blank** (no invented serial or clasp reference codes).
- **Flat-backed bracelet drape (`side` view):** with 6 rigid 10.2 mm links per half and a 33 mm rigid clasp, the loop
  reads slightly flatter across the clasp side than a supple photographed bracelet resting on a cushion.
- **Slight `r2/claspface` seam gap visibility:** the crescent hairline gap (`0.28 mm`) is crisp and slightly bolder at
  extreme macro zoom than on the real watch's razor-tight snap fit.
- **Applied dial coronet lower jewel step (`r2/twelve`):** the small lower oval sits `0.04 mm` below the band ring to
  avoid coplanar z-fighting, visible only at macro distance.
- **Clasp coronet prong silhouette at macro (`r4/claspface`):** rounded tubular prongs read gleaming and well-anchored,
  slightly narrower near the tips than the flat stamped facet look of the real `124300` embossed emblem.
- **End link centre tab drop (`0.713 mm` below lug tips):** link 0 leaves at `-42°` so the centre tab and link 0's
  outer bars (`0.877 mm`) drop slightly below the lug tips underneath.
- **Steel side tone:** seen square from the side, the polished case flank mirrors the studio's dark mid-band above
  and bright floor below (same kit-studio characteristic as the Explorer and GMT-Master II).

## Not done

- Clasp does not open; Easylink 5 mm link does not extend.
- Laser-etched coronet in the sapphire crystal at 6 o'clock omitted.
- Inner lug engraving between the lugs (reference & serial numbers) omitted.
- Not tested on Firefox, Safari, mobile browsers, or a frame-rate profiler.

## Measures

- **Files:** 12 JS files (**3,636 lines**: `clasp.js` 747, `bracelet.js` 706, `dial.js` 615, `case.js` 492, `bezel.js`
  290, `hands.js` 205, `back.js` 156, `dims.js` 133, `band.js` 112, `index.js` 85, `coronet.js` 71, `finish.js` 24)
  + `research/watch3d/oyster-perpetual-124300.md` (155 lines) + this file.
- **By part (triangles):** `bracelet` 177,852 (3 draw calls) · `case` 61,704 · `bezel` 55,320 · `back` 20,736 ·
  `clasp` 16,792 (11 draw calls) · `dial` 11,783 · `hands` 2,104.
- **Total rendered (stage first frame, shadow pass included):** **680,066 triangles**, **88 draw calls**, **49
  geometries**, **10 textures** (night: 50 geometries, 19 textures).
- **Note on stale report strings:** `clasp.js` report field `coronetOrientation` still reads `"prongs toward 6 o'clock
  crescent seam (y < 0)"` (actual mesh is upright, prongs pointing UP away from the seam, verified in `fix1/claspface.png`),
  and `dial.js` report field `finish` still reads `specularIntensity 0.48` (material uses `0.44`).
- **Load time:** `0.7 s` on RTX 5090 (`tools/watch3d-console.mjs`, budget `6.0 s`).
- **Review round 2 (`fix2`):** bezel tent upgraded (`BEZEL_TENT_SIZE = 512`, `roughness = 0.035`) with darker inner
  crystal cone (`Rz > 0.72`), bright mid-dome band with asymmetric softboxes (`Rz 0.18–0.68`), and thin dark outer lip
  (`Rz ~ 0–0.12`), keeping measured profile/width (`outerD/dialD = 1.2885`, `ringW/dialD = 0.1443`). Crown coronet rebuilt
  with `ensureCCW` + `insetPoly` filled five-prong outline matching dial & clasp, hollow dark oval eyelet (no detached
  lower jewel on `crop_crown.png`), dark base shadow skirt, bright cloned `#f0f2f5` relief, and clean rounded Twinlock
  capsule bar `—`. `tools/random-pick-check.mjs` PASS (`300` Randomize, `300` arrival, `25` fresh loads: `0`
  lower-quality; loads by name).
- **Owner bracelet curve pass (`bracelet-fix`):** slimmed links to `2.84 mm` (`thicknessUp/Down = 1.42`, clasp
  thickness `4.33 mm`, `pin0 = [23.343, -0.191]`, `seam = [0, -44.5886]`, `maxTurnDeg = 29.5`), added continuous convex
  outer arch (`LONG_CROWN = 0.38`) + concave inner bow (`INNER_ARCH = 0.14`), full semicircular ends (`ROLL_TOP =
  ROLL_UNDER = 1.36`, `endGap = 0.30`), and seamless 6-segment mirror-polished rounded outer shoulders (`EDGE_OUT =
  0.36`, shared continuous normals into `M.polishedAO` flanks). Loopcheck PASS; `barClearanceMin = 0.30 mm`.

## Checks run on the finished watch

Renderer (hardware checks): `ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5090/PCIe/SSE2, OpenGL ES 3.2)`; window
`1440 x 900` (`--scale 2` for shots); zone `Asia/Tokyo`; clock `10:08:30` (26 Nov 2026).

- `node --check` on every file, `site/watches.js`, `site/dials.js`: passed.
- `dims.js checkDims()`: PASS (also seen to fail on purpose when `glassTop` raised to `9.95`, making strict shot run
  exit 1 with `dims: thickness is 12.20, not 11.70`).
- `tools/watch3d-loopcheck.mjs . oyster-perpetual-124300`: PASS (`14 pins, 12 links, 155.4 mm, 30.2 deg max turn,
  21 -> 16.2 mm, 0.35 mm min bar clearance, all 12 joints shut`); failed on purpose with `segments=3`.
- Round 1–4 strict six-view & close-up runs: exit 0, 0 warnings on final build (Round 4: `508,814` triangles, `86` draw
  calls).
- Permanent close-up camera list (all `dist >= 30 mm`, no underscores, no reserved names):
  `dial=0,0,46,0,0,6.5`, `twelve=0,12,30,0,10.5,6.6`, `six=0,-20,30,0,-10.5,6.5`, `three=0,0,32,11.5,0,6.5`,
  `rehaut=0,-38,34,0,12,7`, `hands=0,0,36,0,0,6.8`, `stack=50,-38,31,0,0,6.8`, `crystal=85,12,38,16,0,8.5`,
  `bezelside=90,4,54,0,0,6.5`, `crown=90,5,32,20,0,2.75`, `lug=38,38,44,12,-18,2`, `endlink=45,28,48,0,22,0`,
  `screws=92,-12,56,0,26,-32`, `claspface=180,-42,56,0,0,-44`, `claspunder=95,62,48,0,0,-44`,
  `claspang=145,-35,42,0,4,-44`, `flutes=135,-30,45,0,0,-1`, `underside=120,-60,65,0,16,-2`.
- Night view (`--query night=1`): exit 0, 0 warnings; only 11 baton fills + hour/minute hand strips glow `#35c4e0`.
- `tools/watch3d-console.mjs`: PASS (`watch showing: yes after 0.7 s`, zero console messages).
- Live clock & drag check (`live-check.mjs`): PASS (`live diff bytes: 1`, `drag diff bytes: -1`, `0` messages).
- Flat still bake (`TZ=Asia/Tokyo WATCH3D_RENDERER=software node tools/flat-stills.mjs`): exit 0; created
  `oyster-perpetual-124300.webp` and appended `Green lacquer double-baton` in `data.js`. (`datejust-126233.webp` also
  changed size `80518 -> 83994` on the software bake and was restored without staging.)
- Flat dial console checks (`flat-check.mjs`, software): `?dial=rolex-oyster-perpetual-41&time=10:08:30` PASS,
  `&gl=0` PASS.
- `node tools/data.mjs --check`: exit 0.
- `git diff --stat origin/main -- site/watch3d/kit tools site/watch3d.js site/watch3d/flat.js`: empty.
- GMT-Master II baseline (`two-tone-gmt`): exit 0, `823,217` triangles, `285` draw calls, `0` warnings.

## Not checked

- Frame rate on a graphics card (not profiled).
- Firefox, Safari, iOS/Android mobile browsers, software renderer six-view shots.
- Automated pixel comparison of GMT-Master II (proved unchanged via empty `git diff --stat` and matching counts).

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
  `FOLLOW = 0` builds that, and on this loop it fails the band check (tops wander 0.158 of the thickness, step
  0.105), because the loop's turns run from a few degrees to its largest.

This watch's links had gone the other way in its own "bracelet curve pass": pill-shaped links with strongly rolled
ends, which read as a string of bumps (the band check scores that build 0.375, 0.31 and 0.117 against the limits
0.10, 0.05 and 0.04).

- Changed figures: `band.js` `endGap` 0.30 to 0.16 and `barsOf` (the layout above), both as the reviewer's proof
  build. Pitch 10.2, 2.84 thick (0.28 of the pitch) and 21 to 16.2 mm are unchanged.
- All links brushed, polished sides.
- Measures: 489,010 triangles in 88 draw calls (before: 680,066 in 88); bracelet 82,360 triangles in 3 meshes;
  `bracelet.js` 652 lines.
- Checks, graphics card (ANGLE, NVIDIA RTX 5090), strict six views and two link close-ups
  (`links-side=90,0,60,0,33,-12`, `links-top=0,65,60,0,33,-12`): exit 0, 0 warnings. Loop check: passes (14 pins,
  12 links, 155.4 mm, largest joint turn 29.5 degrees). Band check: tops wander 0.025 of the thickness, step 0.017,
  rows differ 0.014. Least room between bars 0.16; the end link's centre tab no longer hangs below the lugs.
- The flat still was baked again with the playbook's exact command (software renderer, zone Asia/Tokyo). The dial
  is unchanged; the committed still differed from an exact bake by about 1,900 pixels.
- Before and after: `~/Pictures/watch3d/oyster-bracelet/oyster-perpetual-124300-before-after.jpg`.
