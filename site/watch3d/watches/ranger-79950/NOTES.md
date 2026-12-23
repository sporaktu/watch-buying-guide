# Tudor Ranger 39 mm, ref. 79950: notes on the 3D model

Built by Claude Opus 5.6 on 2026-12-21, branch `sporaktu/tudor-ranger-39`. Picker name "Tudor Ranger 39", address
`?dial=tudor-ranger-39&full=1`. Every source and figure is in `research/watch3d/ranger-79950.md`; every figure in
`dims.js` and the family's `band.js` carries its mark: [M] Tudor, [P] the press, [R] read off a picture, [E] estimated.

Since 22 December 2026 this watch is the 39 mm of the **Tudor Ranger** family, with the 36 mm (`../ranger-36-79930/`). The
parts are shared: `../../families/ranger/` (case, bezel, dial, hands, back, bracelet, clasp) and `../../families/tudor/`
(the fabric strap and its buckle). This folder holds what is the 39's own: `dims.js`, and the versions in `models.js`. The
notes below were written for the "Dune white" dial, which stays the default; the black dial has its own section.

## Which watch

- **Tudor Ranger 39 mm, M79950-0008**: matt "Dune white" dial, satin steel case, smooth satin bezel, steel bracelet
  with the T-fit clasp, calibre MT5402. Named on Tudor's own page. The same dial on the green fabric strap is
  M79950-0011.
- Tudor's pages refuse plain requests (HTTP 403) and were read in a browser.
- **Could not be fetched:** hodinkee.com and Gear Patrol refused; the WatchTime page came back empty.
- **Not found:** a labelled press photograph of the beige 39 mm (the press shots of the beige dial are of the 36 mm, or
  unlabelled); a Tudor picture of this watch from the side, the back or with the clasp open; the clasp's size; the link
  count in words; the crown's diameter; the lume's colour in words.

## What differs from the task

- **No polished bevels.** The task expected a satin case with polished bevels. Tudor calls the case "satin finish" and
  the bracelet "entirely satin-brushed", and its pictures show satin bevels on the lugs. The one polished surface is
  the narrow rounded edge under the bezel's satin slope.
- **The numerals and hour bars do not glow.** Tudor calls them painted. The hands, the lozenge on the seconds hand and
  the twelve small dots at the edge do.
- The reference, the size, the dial's name, the calibre and the clasp were as the task believed.

## How it was built

- **The lead (Claude Opus 5.6, extra-high effort)** named the watch, measured the pictures, wrote `dims.js`, `band.js`,
  `finish.js`, `emblem.js` and `index.js`, judged every round's pictures and made every commit.
- **Eight builder subagents:** Opus 5.6 for the case, bezel and crystal, dial, bracelet, clasp, and the fabric strap with
  its buckle; Sonnet 5.6 for the hands and the case back. Haiku runners did the searches and downloads.
- **Rounds of looking:** after the parts met, the steel was retuned (ours was bluer, streakier and darker than Tudor's),
  the crystal's glare was capped, the case back was kept from blanking out, the lug tips, the underside and the inside
  of the clasp were cleaned, the ring under the crystal went from black to dark grey, and the hands got undersides so
  that they cast whole shadows.

## What is modelled

- Case with diagonal satin on the lug tops, lengthwise satin on the flanks, satin bevels; screw-down crown with flat lands and the Tudor rose in relief; no crown guards.
- Satin bezel with a polished edge; tall box crystal with a domed top; the pale ring and dark ring seen through its foot.
- Domed matt dial with raised black numerals and bars and domed hour dots; brushed rehaut.
- Three hands and their stacked hubs; a red needle on the seconds hand.
- Solid case back with 150 flat teeth and its engraved text (solid on the real watch too, so there is no movement to show).
- Three-link bracelet of single bars, each with a round about its screw, screw heads on the 6 o'clock side of the links.
- T-fit clasp: cover, catch plate, folding blades, cross plate, the sliding block with its coil spring.

## Wording on the watch

| Where | What | Seen on |
| --- | --- | --- |
| Dial | shield, TUDOR, GENEVE, RANGER, SWISS MADE | Tudor's front picture |
| Crown | the rose in relief | aBlogtoWatch's crown close-up of the 39 mm |
| Case back | shield TUDOR GENEVE shield CALIBRE MANUFACTURE, twice round | the 36 mm (Fratello); part of the same text on the 39 mm (Worn & Wound) |
| Clasp catch plate | TUDOR | Tudor's clasp picture |

- **Left plain because I could not read it:** the serial and reference numbers under the lugs, and anything on the
  inside of the clasp. The clasp cover really is plain: there is no shield on it.

## Versions

Four, chosen under Configure; all on Tudor's own pages in 2026 (Internet Archive copies, January to December):

| Reference | Dial | Band |
| --- | --- | --- |
| M79950-0008 (default) | Dune white | steel bracelet, T-fit clasp |
| M79950-0011 | Dune white | green fabric strap |
| M79950-0001 | black | steel bracelet |
| M79950-0003 | black | green fabric strap |

- **Not built:** M79950-0002, the black dial on the hybrid rubber and leather strap. Tudor's list no longer had it by
  December 2025.
- **Old addresses:** `?strap=steel` and `?strap=fabric`, from when the watch had a list of straps, still open the first two.
- `build.js` of the family makes two units, the face (dial and hands) and the band, and builds one again only when a choice
  changes it. The new unit is built whole before the old one is taken off and freed.
- **`fabric`:** one length of cloth that runs behind the case, a satin frame buckle with a shield-like edge, a tongue, two
  bar keepers. Read off Tudor's pictures: the widths, the stripe, the holes, the outlines of the buckle and the keepers.
  **Estimated:** the cloth's thickness (1.2 mm), every height and side view, the spring bars and the tongue. No marking is
  visible on the buckle in Tudor's pictures, so it is plain.

## The black dial

A row of `DIALS` in the family's `dial.js`, read off Tudor's upright fronts (at the Dune dial's scale) and the press's macros:

- **Plate:** near-black, matt, with a fine grain painted into the colour (`mottle`), light specks as strong as dark ones.
- **Print:** the Dune dial's outlines with a pen 0.87 as wide (`pen`), minute marks 0.09 mm against 0.17: pale print on black looks
  heavier than it is, and Tudor's is thinner.
- **Numerals and bars are cream lume, and glow.** On the Dune dial they are black paint and do not. The print (shield, words,
  minute marks) is pale cream and does not glow.
- **At the hours the track has a short wider bar, not a dot**, printed like the rest: in the press's night pictures it stays dark.
- **RANGER stands 0.28 mm higher** than on the Dune dial of this size. Everything else is at the same place.
- **Hands:** the same outlines in satin steel with cream lume, steel hubs, and a dark red needle.

## Behaviour

- The hands follow the reader's clock. The seconds hand moves in eighths of a second (the MT5402 beats 28,800 times an
  hour); the hour and minute hands creep. Nothing else on this watch moves or can be pressed.

## Lume

| Part | Material | Colour | Strength | Source |
| --- | --- | --- | --- | --- |
| Hour and minute hand fills, seconds lozenge | `M.lume`, tagged in `finish.js` | `#4cf0b0` | 1 | Tudor's lume picture of the Ranger dial |
| Twelve dots at the hours | the dial's own dot paint, tagged with `lumeTag` | `#4cf0b0` | see `finish.js` | the same picture |
| Numerals and hour bars, Dune dial | black paint | does not glow | 0 | the same picture |
| Numerals and hour bars, black dial | cream lume | `#4cf0b0` | 1 | Fratello's and Teddy Baldassarre's night pictures |

## Tricks, stated

- **The bracelet's links all share the turn of the loop** (`linkBends` with `FOLLOW = 1`): each bar is bent to the curve
  it lies on, so the band reads as one smooth line. Real links are rigid.
- **The crystal is two see-through layers added over the picture**, not real refraction. The minute marks repeated in its
  foot are painted. Its glare is capped (`CRYSTAL.glare` in `finish.js`, `capGlare` in `bezel.js`): without the cap the
  key lamp wiped the dial and RANGER out to white at one three-quarter angle.
- **The dial's paint is not the colour you would sample.** It is set from rendered pixels, so that the dial comes out as
  Tudor's pictures show it.
- The rehaut's warm tone, its blurred reflected marks and the darkening at the dial's edge are painted.
- The steel's lamp highlights are turned down to 0.48 to 0.53 of the kit's (`satinLight` in `finish.js`), to match Tudor's even grey. The room's blue and pink are taken 0.85 of
  the way to grey. The satin mirrors 1.25 times the room (the bezel's slope 1.36 times), rolled off at the top so that no
  flank goes blank white (`SATIN`). So this watch's steel is a little lighter and more neutral than on the site's other
  watches. The materials are this watch's own copies; the brush textures
  in them belong to every watch, so `applySteel` copies those before it changes the grain.
- The ring under the crystal is dark grey, not the kit's near-black gasket, as Tudor's front picture shows it.
- The hands have undersides that nobody sees: without them only their outlines cast a shadow.

## Light

Unchanged: `about.light` is not used.

## Estimates

- Thickness of the hands (0.13 mm), the relief of the dots (0.17 mm), the depth of every engraving.
- The crystal's underside, the case's underside between the lugs, the spring-bar place.
- The clasp's height (cover face 1.95 mm above the band's middle), its walls and tray. Its inside comes from a
  photograph of the **36 mm** Ranger's clasp, scaled.
- The case back's lettering comes from the same 36 mm stand-in.
- **Six links a half.** The unshortened press watch shows six to seven a half; I could not count them all in one picture.
  Six closes round a wrist of about 19.5 cm. Five, the first try, closed round 17.5 cm but bent each joint 27 degrees.

## Known faults

- Black numerals and hands show a fainter highlight along one edge than Tudor's retouched pictures.
- The case back's teeth are darker from the side than in the photograph.
- The band is closed as if worn, so it curls under a little sooner than on Tudor's side view, where it hangs open. Each
  joint bends about 24 degrees.
- The rose's inner star is a little smoother than on the real crown.
- Close to, the crystal's wall has softer bright lines than the photographs.
- From the front the 12 o'clock lugs measure 3 to 12 percent wider than in Tudor's picture near their tips, while the 6
  o'clock lugs are within half a percent. Tudor's picture is not square on (its own two halves differ by up to 2.8 mm
  in width), so I kept both ends alike.

- **Fabric strap:** the cloth on the 6 o'clock side is darker than Tudor's from the front (median [42 41 19] against
  [78 75 51]); at 40 mm the stitches look too regular; the buckle is a little greyer than Tudor's, and its bar fills one hole
  where Tudor's leaves a slit.

## Not done

- The T-fit clasp does not slide or open, and the crown does not unscrew.

## Measures

- **Size:** 619,636 triangles in 86 draw calls on steel, 472,908 in 78 on the fabric strap; 14 and 16 textures; about
  3,800 lines in 15 files.
- **Speed:** shows in 2 to 3 s; 60 frames a second at 2880 x 1800 while turning, slowest frame 16.8 ms (RTX 5090).
- **Dial colour as rendered**, against [241 224 201] in Tudor's three-quarter picture: front [241 224 199], tipped 40 degrees
  and turned 40 degrees [241 221 194], at the key lamp's mirror angle [255 236 208]. All within 6 percent a channel.
  That is the classic light. In the display case, which readers see, it is [241 220 192] at seven angles, within 5 percent.
- **The `sparkle` tag on the dial and the hour dots:** `{ room: 'soft', strength: 1 }`. The case gives a matt part 0.56 of its
  room, which left the dial [213 193 166], a tan 12 to 17 percent too dark, beside hands of [241 221 195].
- **Front outline** against Tudor's picture: widths within 2.2 percent from the 6 o'clock lug tips up to y 13, then as told
  under Known faults. Dial print and markers within 0.11 mm.
- **Bracelet:** largest joint turn 23.8 degrees, 160 mm round the pins, width 19.9 to 16.0 mm.

## Checks run on the finished watch

In Chromium at 1440 x 900, scale 2, on an NVIDIA RTX 5090 through ANGLE, clock at 10:08:30 unless told otherwise.

- Six views by day, by night and in the display-case light on both straps, strict: exit 0, 0 warnings. 15 close-ups on steel and 9 on fabric: 0 warnings.
- `checkDims`, the bracelet loop and the strap's own check pass, and each was seen to fail with a spoiled figure.
- The strap list switched steel, fabric, steel, three times round: every count returns to what it was and equals a fresh
  load. The same with the night view or the display case on, where the picture matches a fresh page to within 2 levels.
- The live clock on three loads: hands drawn less than half a second before the reading.
- Console clean on both straps; flat dial clean with and without WebGL.
- **Nothing leaks into other watches:** the GMT-Master II and the Black Bay Chrono, chosen from the list after this watch,
  match a fresh page to within 2 levels of 255 with the same counts. The first version did leak (it changed the shared brush
  textures), and the same test caught it.
- GMT-Master II and Black Bay Chrono six views match their pictures from before this branch to within 1 level
  (compared before main brought the display-case button; since then, the same counts).
- `tools/random-pick-check.mjs`, `tools/data.mjs --check`, `tools/embeds.mjs --check`.
- Again on 22 December 2026, after the kit's new brushed steel, the display case as the default light and the wrist view:
  six views and close-ups in both lights, the fabric strap in the case, both straps on the wrist: 0 warnings, same counts.

Close-up cameras (`az,el,dist[,x,y,z]`): face 0,0,75; face-tip 0,40,75; face-turn 40,15,75; glare 30,-35,75; crown
70,15,45,20,0,3; lug-top 25,40,55,12,20,3; lug-side 80,8,60,14,18,2; drape 90,0,190; drape-left -90,0,190; links-top
0,50,70,0,34,-8; links-six 15,-45,75,0,-34,-8; catch 180,-20,60,0,-14,-46; clasp-in 40,12,60,0,0,-44; back-text
215,5,75,0,0,-2; back-teeth 235,-12,60,0,0,-1.

**The family, 22 December 2026** (same browser and card):

- The two versions that were here before match `main` in 18 pictures (six views, night, display case) to within 1 level of
  255. So does the default after switching 0008, 0003, 0011, 0001, 0008.
- All eight versions rendered with 0 warnings and compared with Tudor's fronts at one scale. Black dial, ours against Tudor's:
  plate 31 against 32, numerals 242 237 205 against 247 244 214, hands' fill 243 228 204 against 242 232 208.
- Wrist view at 160, 193 and 215 mm for both sizes on both bands; night; `?quality=light`; Configure, old `?strap=` and compare
  addresses, compare with two and four watches, a 390 px screen.
- The bracelet's and the strap's loop checks for both sizes.

## Not checked

- Phones and tablets, Safari and Firefox. Only Chromium on this machine was used.
- The real watch: everything comes from photographs.
