# Sinn 556: notes on the 3D model

Two versions of one watch, chosen under Configure: the 556 I and the 556 A RS. The 556 I was built first, by Claude Opus 5.6 on
branch `sporaktu/sinn-556`; the 556 A RS, and the bracelet and clasp both now wear, by Claude Opus 5.6 on `sporaktu/sinn-556-a-rs`,
23 December 2026. Research, every source and every figure's mark: `research/watch3d/sinn-556-i.md`. The numbers the parts use:
`dims.js` (head), `band.js` (bracelet), `faces.js` (all that tells the versions apart).

## Which watch

- **556 I, ref. 556.010**: glossy black dial, white bars, AUTOMATIK, date at 3, white seconds hand.
- **556 A RS, ref. 556.0141**: matte black dial, numerals at 12, 3, 6 and 9, no AUTOMATIK, a small date between 4 and 5, a
  seconds hand red beyond its black middle.
- Both: 38.5 mm satinised steel, glass back, on Sinn's solid H-link bracelet BMT356.001.004 with the Quick Adjust clasp.
- sinn.de turns plain requests away with a bot check; its pages and pictures were read in Orca's built-in browser.
- Case, crystal, back, movement, bracelet and clasp are the same objects on both. Sinn's side and back pictures of the two are
  the same files byte for byte, and its two front pictures laid over each other differ only inside the dial.

## What differs from the task

For the 556 A RS:

- The task asked for a family. A family here (`WBMFamilies`) is one model in several *sizes*: its first choice is called Size and
  `tools/data.mjs` wants each member named by its diameter. Both versions are 38.5 mm, so the watch uses `about.options`, as the
  other one-size watches with several references do: one list entry, "Sinn 556", and Version under Configure.
- So the folder and address stay `sinn-556-i` (old links work), the A RS is `?ref=556.0141`, and there is no
  `/watch/sinn-556-a-rs/`. The entry opens on the 556 I.
- The numerals are only at 12, 3, 6 and 9. The task said "Arabic numerals".

For the 556 I: the task said a matt dial, Sinn says "Glossy black dial". Sinn's page now says SW200-2, while its own picture of the
back shows a movement marked SW200-1; the model follows the picture.

## How it was built

- The lead wrote every part of both builds; a cheap runner fetched the pages and pictures.
- For the 556 A RS the folder was first changed to build either version, and the 556 I shown to come out the same to the pixel in
  five repeats. Then its dial, then the bracelet and clasp, which were measured again on pictures the first build did not have.
- Nothing in `site/watch3d/kit/` was changed.

## What is modelled

- **Case:** flank, lugs with their sloping tops and drilled holes, crown guards with the pocket cut for the crown, the
  stepped lower ring. Satin all over.
- **Bezel:** fixed; a flat ring and an outer slope, both satin round the watch.
- **Crown:** 24 pointed teeth, a satin domed end with Sinn's raised S, traced from Sinn's side picture.
- **Dial, 556 I:** gloss black, 60 minute marks, 12 hour blocks (the one at 3 shortened), a bevelled date window with a black disc.
- **Dial, 556 A RS:** matte black, raised luminous numerals at 12, 3, 6 and 9 drawn as outlines from Sinn's picture (`numerals.js`),
  short blocks beside them, and an upright date between 4 and 5.
- **Hands:** white hour and minute hands with black shafts and hubs; a seconds hand with a black tail, white on the 556 I and red on the A RS.
- **Back:** domed satin ring, six key slots, engraved lettering cut as grooves, sapphire window.
- **Movement:** real parts: main plate, sunray plates, balance cock, regulator and stud, shock setting, gilt three-arm
  balance with its spring, self-winding bridge with both reversing wheels, blued screws, ball bearing, and Sinn's rotor
  with Geneva stripes, black script and heavy brushed rim.
- **Bracelet:** end links, six H links and seven domed centre pieces in each half as sold, hex-socket screws in the sides, 19.85 mm
  at the lugs and 17.8 from the third link on. Every link is one solid shape with its edges rolled over.
- **Clasp:** closed, its adjustment drawn right in; a bowed cover with side walls and Sinn's script cut into it, a round button and
  four pin ends in each side, and folded under it the two blades, the toothed rack and the block that locks it.

## Wording on the watch

- Dial: Sinn (script), AUTOMATIK, Made in, Germany. Crown: S. Rotor: Sinn (script).
- Back: Sinn (script), EDELSTAHL, WASSERDICHT, 20 BAR, AUTOMATIK, 556.25000 (the number on Sinn's own picture).
  Sinn's side picture shows a back engraved in another order (20 BAR stands next to the crown, on the 6 o'clock side). The
  model follows the back picture, the only one that shows the whole ring.
- Movement, beside the balance: SW200-1 and, in gold, DM18.2/166. The balance hides the tops of that line's last two
  figures on the only picture, so either could be an 8.
- 556 A RS dial: Sinn (script), Made in, Germany.
- Clasp cover: Sinn (script), its tops toward the end with the buttons, which is toward 12.

## Straps

One: the H-link bracelet the owner asked for. Sinn's page shows the watch on black cowhide first and offers a five-row fine
link bracelet (BMT356.001.002) and 37 straps; none of those is built.

## Behaviour

- Local time, eight beats a second, the day of the month in the window.
- The balance beats and the rotor hangs toward the ground as the watch is turned. Pressing the back or the movement gives
  the rotor a push.
- The bezel is fixed and the clasp does not open.

## Lume

| Part | Material | Colour | Strength | Source |
| --- | --- | --- | --- | --- |
| Hour markers, and the 556 A RS's numerals | F.lume | green, `#1fd88f` | 0.42 | Sinn's night picture, Teddy Baldassarre's |
| Hour and minute hands | F.lume | the same | 0.42 | the same |

Minute marks, lettering, date and seconds hand do not glow, on either version (Sinn's night picture of each). The strength is under a half because at 1 the glow and its halo
clip on the screen and the green turns cyan.

## Tricks, stated

- The steel ring round the dial has the marks' reflections painted on it, and short white bars stand for the hour markers
  seen in the crystal's edge.
- Dark sheets inside the bracelet's joints stop daylight showing between links.
- The case back's engraving is a thin skin over the ring whose surface is tilted to look cut; the ring itself is smooth.
- The half of the movement under the rotor is plain plate.
- Satin steel (`F.steel` in `finish.js`) is the kit's `BrushedMaterial` with this watch's own finer lines and a slightly
  warmer grey. The kit's own grain looked too coarse beside photographs of the real watch.
- The gaps round the centre pieces are darkened by hand: the lamps do not know that they are a quarter of a millimetre wide.
- The room's reflection in the crystal (`coated` in `finish.js`, front and back) and in the dial's lacquer (`F.dial`) is
  turned down by hand, so the dial stays black as the watch turns.

## Light

Unchanged. No sparkle tag: in the display-case light the default choice (sharp room for the smooth parts) looks right.

## Estimates

- Every height inside the case, in the movement and in the clasp.
- That the button end of the clasp is the one toward 12: no photograph shows the clasp and the head together. Sinn's picture of the
  band from behind has the same frame as its picture of the case back, which has 12 at the top, and there the script stands upright.
- How deep the script is cut into the clasp (0.09 mm).
- The slope at which the bracelet leaves the lugs (28 degrees). The first centre piece turns about the spring bar, as in
  Sinn's side picture.
- The matte dial's grey: photographs give 23 to 30 of 255, Sinn's own drawing 43. Built to the photographs.
- The red: Sinn's drawing (192, 12, 48), photographs (164, 25, 53) and (202, 29, 36). The model shows (206, 9, 49) in the studio light
  and (174, 3, 33) in the display case.

## Known faults

- The last two figures of the gold movement number are a reading of half-hidden digits.
- The clasp's buttons are bright polished steel on Sinn's picture and satin here: polished, they went black in the studio.
- The end link's cut-out follows real photographs (about 4 mm deep). Sinn's own front picture shows it far shallower.
- The marks' reflections on the steel ring are painted, so they do not shift as the watch turns.
- The numeral outlines are read off one picture at 23 px/mm: right to about 0.05 mm.

## Not done

Other 556 versions (the 556 A without the red hand is the nearest), other straps, an opening clasp, its adjustment let out, the
setting positions of the crown.

## Measures

- Bracelet as sold: 202.6 mm round along its pins, six links and seven centre pieces a half, two joints a pitch (3.0 and 6.9 mm
  apart), largest turn 10.2 degrees, clasp level under the wrist. On a wrist the page takes links out.
- 556 A RS dial against Sinn's own front picture (`556.0141`), width and height of the ink:

| What | Width | Height | Middle, mm |
| --- | --- | --- | --- |
| 12 | -0.7% | -0.3% | within 0.02 |
| 3 | +0.8% | -1.0% | within 0.03 |
| 9 | -0.5% | 0.0% | within 0.01 |
| Sinn script | 0.0% | +1.9% | within 0.03 |
| Hour blocks: length, inner end | | 0.0 to 1.1% | within 0.05 |
| Date figures | | 0.03 mm | within 0.03 |

- 556 I front view against Sinn's own front picture, each length as a share of the 12-to-6 marker span:

| What | Off by |
| --- | --- |
| Hour markers at 12, 1 and 10: length | 0.2 to 1.6% |
| Hour markers at 1, 3 and 10: inner end | 0.3 to 0.6% |
| Minute mark: length, inner end | 1.4%, 0.6% |
| Sinn script: width, height, foot | 0.1%, 2.3%, 0.1% |
| AUTOMATIK: width, distance from the centre | 1.2%, 1.0% |
| AUTOMATIK: letter height | 4.8%, under one pixel of Sinn's picture |
| Case and lugs, half width at 11 heights, 6 to 20 mm off centre | 0.1 to 1.2% |

## Checks run

Renderer ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5090/PCIe/SSE2, OpenGL ES 3.2); window 1440 x 900 at scale 2; clock 10:08:30 on
26 November 2026. 556 A RS 446,828 triangles, 105 draw calls, 17 textures; 556 I 433,100, 103 and 17. The strict sets of the A
RS were shot with a copy of `tools/watch3d-shots.sh` that lets a full stop through in `--query ref=556.0141`; the tool itself refuses it.

| Check | Result |
| --- | --- |
| Six views, strict: A RS in the studio, in the display case and at night; 556 I in the studio | exit 0, no warnings, the whole watch in every view |
| Bracelet loop (`tools/watch3d-loopcheck.mjs`), and with `spanH=8.5` | passes; the wrong length fails |
| On the wrist at 160, 193 and 215 mm, both versions | deepest part 0.25 mm (the glass back), bracelet and clasp 0.00 at most |
| In the hand, both arms, both ways up, both versions | clear of the skin |
| Configure, pressed with a real mouse three times each way | the version, address, reference and price follow; triangles, geometries and textures come back |
| The same in WebKit, iPhone 15 profile (`tools/webkit-options-check.mjs sinn-556-i`), and at the phone's quality level | passes; the change takes 123 ms |
| Watch lists and random pick (`tools/random-pick-check.mjs`, COUNT=100 LOADS=8), both versions in the compare view | pass |
| Clock running | hands and date follow the machine's clock |
| Page console by day, at night, and at the full, tablet and light levels | clean. At the lightest the browser halves one small movement label itself and says so |
| Flat dial, with and without WebGL | clean |
| Flat still | baked for this watch alone (`tools/flat-stills.mjs ... only=sinn-556-i`); only its steel changed, with the kit's |
| GMT-Master II | 736,705 triangles, 253 draw calls, as before |
| `tools/data.mjs --check`, `tools/embeds.mjs --check` | pass |
| Kit, tools and other watches | no change against main |

A busy graphics card can lose a part from a single frame: one of eight pictures in the hand showed the bracelet black, and the
same code drew it rightly in the next three. Shoot again before looking for a fault.

Close-up cameras (azimuth, elevation, distance, x, y, z):
`dial=0,0,45,0,0,4`
`dial-tilt=25,-45,60,0,0,4`
`date=8,8,32,10,0,4`
`crown=90,5,40,20,0,2`
`crown-front=20,15,45,18,0,2`
`lug=35,35,50,14,-17,2`
`link=0,0,50,0,-28,-3`
`link-low=30,-25,60,0,-28,-3`
`end-on=90,0,120,0,0,-20`
`clasp-side=70,-20,80,0,0,-47`
`clasp-cover=180,0,75,0,0,-50`
`back-ring=200,15,55,0,4,-3`
`movement=200,13,42,0,1,-3`
`movement-low=205,-20,45,0,0,-3`
`inside=160,40,110,0,0,-20`

## Not checked

A phone, Firefox and Safari; frame rate.
