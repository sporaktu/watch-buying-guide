# Rolex Explorer II (226570), white and black dial: build notes

## Which watch

Rolex Explorer II, reference 226570: 42 mm Oystersteel, calibre 3285, on its only bracelet, the three-row Oyster with the Oysterlock
clasp. Launched in April 2021 and still current. Rolex sells it in two versions, and both are here as choices under Configure:
M226570-0001 with the white dial ("Polar"), which the watch opens with, and M226570-0002 with the black one. Ruled out: 216570 (calibre 3187, glossy black hands and marker frames), 16570 and 16550 (40 mm).

Sources, what each gave and what could not be fetched are in `research/watch3d/explorer-ii-226570.md`. The maker's own site refused
direct requests (403); its product page was read through the Internet Archive's public copy.

## What differs from the task

Nothing in the task's description of the watch was wrong. Added from the sources: Twinlock crown, Easylink extension, matte black PVD over
white gold on hands and markers, a plain screwed back with no engraving, 22 mm between the lugs.

## How it was built

Lead: Claude Opus 5.6 at extra-high effort (research plan, measuring, `dims.js`, `band.js`, `finish.js`, `index.js`, `back.js`, the lug profile, every
review). Six builders on Claude Opus 5.6, three at a time: dial; bezel with crystal; case with crown; bracelet; hands with the date
lens; clasp. Claude Haiku runners did the searches, downloads and baseline pictures. Started 2026-12-21 18:24; stopped from 20:53 to 21:43 because the PC
overheated.

The black dial was added on 2026-12-22 by the lead alone (Claude Opus 5.6), from Rolex's own front, dial and night pictures of M226570-0002.

## The two dials

`models.js` has the two versions, `faces.js` what differs between them; case, bezel, crystal, bracelet, clasp and back are built once and
stay when the dial changes. Dial, hands and date lens are built again.

| | White, 0001 | Black, 0002 |
|---|---|---|
| Ground | white lacquer | black lacquer, 35 to 50 of 255 on Rolex's picture |
| Print and minute track | black | white |
| `EXPLORER II` | orange | orange, a little lighter |
| Marker frames, hour, minute and seconds hands | matte black over white gold | polished white gold |
| 24-hour hand, date disc, lume, inner ring's engraving | the same on both | |

On Rolex's picture the hour and minute hands of the black watch are white on the side toward 12 and black on the other, split along the middle.
A flat polished hand would mirror one thing all over, so that split is drawn by the hands' material (`whiteGold` in `hands.js`). In the
display-case light the lamps show in it as well, and the drawn light is only the least it may have.

## What is modelled

- `case.js`, `crown.js`: monobloc case with brushed lug tops, one tall polished flank, crown guards with their hollow, spring-bar slots; the
  crown with 24 sharp flutes, a polished end disc and a raised coronet with a bar under it.
- `bezel.js`: the fixed bezel, brushed outward from the centre, a polished ring inside and a polished wall outside; figures and triangles are
  cut 0.14 mm into the steel and filled black.
- `crystal.js`, `lens.js`: the sapphire with its edge and the Cyclops, which enlarges what is seen through it.
- `dial.js`, `coronet.js`: the dial with printed track and text, twelve o'clock triangle, rounds and batons standing in their frames, the
  sunk date window, and the engraved inner ring.
- `hands.js`: hour hand with the three-part disc, orange 24-hour hand, minute and seconds hands, each a separate solid with its lume.
- `bracelet.js`, `end-link.js`: three-row Oyster, six full links and a short one on the 12 side, five on the 6 side, solid end links, slotted
  screws in the removable links and plain pins in the others.
- `clasp.js`: the closed Oysterlock: main cover, safety catch with its inset block, raised coronet over a scooped hollow, the blade behind.
- `back.js`: the plain screwed back: brushed ring, 154 fine flutes, polished bevel, brushed flat centre.

## Wording on the watch

- Dial, top to bottom: coronet, `ROLEX`, `OYSTER PERPETUAL DATE`, `EXPLORER II` in orange; `SUPERLATIVE CHRONOMETER`,
  `OFFICIALLY CERTIFIED`; at 6 `SWISS`, a small coronet, `MADE`.
- Bezel: 24 at the top, then 2, 4 and so on to 22, a triangle at every odd hour. The figures from 8 to 16 have their tops toward the
  centre.
- Inner ring: `ROLEX` over and over, a letter to a minute, coronet at 12.
- Crown: coronet with a bar under it.
- Between the lugs at 12, hidden by the end link: `ORIG. ROLEX DESIGN` over `226570`.
- Clasp: a raised coronet outside. The real clasp also carries the coronet over `ROLEX` in a scrolled frame, `GENEVA` over `SWISS MADE` and
  `STEELINOX`, on the two faces that close onto each other: closed, as here, they cannot be seen, so they are not drawn. The wrist side is plain.
- Case back: plain, as on the real watch.

The sources are under "Wording" in the research file.

## Straps

One: the steel Oyster bracelet. The maker sells this watch on nothing else, so there is no strap switch.

## Behaviour

- Local time on all four hands. The seconds hand moves eight times a second, as the real calibre does at 28,800 beats an hour.
- The orange 24-hour hand shows the visitor's local time too (local hours x 15 degrees), read against the fixed 24-hour bezel, as in the
  maker's picture. On the real watch the 12-hour hand can be set apart from it to show a second time zone; that is not modelled.
- The date is the visitor's local date.
- Nothing can be pressed or turned: the bezel is fixed on the real watch.

## Lume

Chromalight, blue `#35c4e0` at night, neutral white by day. Read off a picture of this watch in the dark.

| Glows | Stays dark |
|---|---|
| triangle at 12, eight rounds, batons at 6 and 9 | bezel, date, print, inner ring |
| hour hand: ring, bar and tip | the black frames and spokes of the hands |
| minute hand: bar | |
| seconds hand: disc | |
| 24-hour hand: the white inside the arrow | the orange frame and stem |

## Tricks, stated

- The sapphire is two faint reflecting shells and does not bend light. The dial and hands stand about 0.8 mm higher than on the real watch,
  at the height they appear to have through the real sapphire.
- The Cyclops does not bend light either: the dial and hands under it are drawn a second time, enlarged, and shown only inside its outline
  (`lens.js`). The date outside it is drawn at its true, small size. From the front the picture is the maker's; as the watch tips, the date slides
  out from under the lens and shrinks, as in the photographs.
- The stage is lit by a warm lamp and a blue sky. On this watch's steel the reflections keep their brightness and lose their tint (`grey()` in
  `finish.js`), because the maker's pictures show neutral grey steel.
- Most of the steel does not mirror the shared studio but small rooms painted for it (`makeRoom()`): one for the brushed steel, even toward
  12 and toward 6; one each for the bezel's face and its polished rings; one for the polished sides; others for the crown, the inner
  ring and the clasp. All are freed in `dispose`.
- The black print and the orange are painted darker than they look, because the stage's light pales them; the whites are balanced against the
  warm lamp.
- The reflections of the minute ticks in the inner ring are painted on it.
- The gasket round the sapphire is grey, not black, because the maker's picture shows no dark ring there.

## Light

The site's own stage, unchanged. The rooms above were tuned until the front, tipped 6.7 degrees as the maker's picture is, had about the
maker's brightness at the same places: `steelcmp.sh` in the picture folder prints both side by side.

## Estimates

- Every height. No true side-on picture of this watch was found; heights are tied to the 12.5 mm total and to two tilted photographs.
- Case: how far the polished flank leans out (0.5 mm) and the bend under the lugs, read from tilted photographs.
- The step under the bezel's wall in section, the fall of the Cyclops's dome, the depth of the gasket, the small bevels of case and crown.
- Date figures: pictures show only 2, 8 and 9; the rest are drawn to match them.
- The Cyclops: it enlarges the date 1.81 times, from one photograph; how far the date slides as the watch turns comes from four photographs taken 15
  to 24 degrees off, whose readings scatter from 1.0 to 1.65; past that it is a guess.

## Known faults

- Near their tips the lug tops stay pale where the maker's front picture turns dark grey.
- In the studio light the polished flank and crown guards are a soft grey; the maker's picture has hard black and white reflections there. The
  display-case light shows them much closer to that.
- The brushed steel is lit by a painted room, so it does not change with the display-case light as strongly as the polished steel does.
- Under the Cyclops: the real lens bends the picture toward its rim and shows a dark crescent at some angles; ours does neither. At night the soft
  halo of a hand passing under it stays at the hand's real place, not its enlarged one.
- The blacks of the hands are a little darker than in the maker's picture.
- The crown guards may stand 0.15 to 0.2 mm too close to the case: the maker's picture has perspective in it.
- The dial drawn by the site's shared code, seen only until the still has loaded, turns the orange hand by UTC and has dots at the odd hours. That code
  serves every watch and was not changed.
- With 3D off (`&gl=0`) the still stays, and its date is the one it was baked with, 26, whatever the day. That is how the site's stills work for
  every watch with a date.
- The flat dial's still: `tools/flat-stills.mjs` takes every hand that turns once a day for a UTC hand. This one shows local time, so its entry in
  `site/watch3d/stills/data.js` has `utc: 0`, set by a private copy of the tool. Baking all stills again with the tool sets it back to 1 and
  the still then shows the wrong hour, for the moment until the model replaces it, to readers whose clock is not at UTC. The tool needs a fix.

## Not done

- The laser-etched coronet at 6 o'clock in the sapphire: no picture of this watch shows it.
- The serial number on the inner ring at 6 and between the lugs at 6: each watch has its own, so both places are plain.
- The oval stamp and short code inside the clasp: not readable in the picture found.

## Measures (white dial)

Our front, tipped 6.7 degrees as the maker's picture is, and the maker's front, measured by one script at the same tone, with the bezel 42.0 wide on
both. The page draws the watch at 13.8 pixels a millimetre, so one pixel is 0.07 mm, or 3% of a 2 mm feature: small features were measured again on
a close-up at 58 pixels a millimetre.

| | Maker | Ours |
|---|---|---|
| Triangle at 12, width | 4.10 | 4.00 |
| Baton at 9, length by height | 4.67 x 1.83 | 4.67 x 1.83 |
| Rounds at 8, 10 and 11, width | 2.73, 2.90, 2.73 | 2.73, 2.93, 2.70 |
| Rounds at 11 and 1, across their outer edges | 15.20 | 15.00 |
| Rounds at 10 and 8, across their outer edges | 15.17 | 15.07 |
| `ROLEX`, width | 6.97 | 6.87 |
| Coronet on the dial, height by width (close-up) | 2.23 x 1.84 | 2.24 x 1.82 |
| `SUPERLATIVE CHRONOMETER`, width | 9.57 | 9.57 |
| 24 and 12 on the bezel, width | 5.53, 4.30 | 5.47, 4.40 |
| 18 on the bezel, length along the ring | 4.37 | 4.43 |
| 24 on the bezel, height | 2.10 | 1.90 |
| Head's outline 12 to 20 mm above the middle, half width | 17.73 to 14.65 | 17.15 to 13.81 |
| Head's outline 12 to 23 mm below the middle, half width | 18.31 to 14.24 | 17.66 to 13.66 |

Two rows are outside 3%: the 24's height, and the lugs, whose outline in our picture is 3 to 4% narrow, and 6% at the upper tips. That is the page's
camera, which stands 130 to 180 mm away where the maker's stood far off, so whatever lies lower than the bezel looks smaller. Checked in numbers: the
model's own outline seen from 700 mm is within 0.4% of the maker's above and 0.5 to 1.5% (2% at the very tips) below, and seen from the page's camera
it is our picture within 0.2 mm. The bezel's slope makes the 24 look shorter from close by for the same reason: worked out from afar the
model's 24 and 12 are 1.99 and 2.23 high, against 2.06 and 2.26 on the maker's picture. The height of the triangle at 12 was not measured: at this size its point runs into the coronet.

Looked at again when the black dial was added, and left as it is. A second shot from half a metre, laid over Rolex's front of the black
watch, has the lugs within 1% of its width at every height, so what makes them look narrow is the page's near camera, not the shape. And
the case is 42.6 mm across at its foot because the flank leans out below the bezel: on Rolex's front it shows, a tenth of a millimetre
wide, outside the bezel at 9 o'clock.

Size: 765,121 triangles as the page counts them (shadow passes included), 95 draw calls, 22 textures; 766,867 to 768,067 and 97 when the minute
hand passes under the lens. The code is 3,956 lines in 16 files. The watch showed 2.0 seconds after the page was opened,
on an RTX 5090.

## Checks run on the finished watch

All on an RTX 5090 through ANGLE (OpenGL ES 3.2), window 1440 x 900 at scale 2, clock frozen at 10:08:30 unless said otherwise, night of 21 to 22 December 2026. The six views, the night, the console and the pointer test ran on commit `18d7255a`, with main merged in; main's pull request 91, merged in after that, changed nothing this watch uses but the shared lists. The other rows with pictures ran an hour earlier on the same code of this watch, before main's pull requests 82, 87 and 83 were merged in; of what this watch shares, those changed only `materials.js` in the kit, which gained a titanium material.

| Check | Result |
|---|---|
| Strict six views and the preview by day, `tools/watch3d-shots.sh --scale 2` | exit 0, no warnings, 765,121 triangles, 95 draw calls |
| The same with `--query night=1` | exit 0, no warnings, the same counts |
| The same with `--query display=1`, and three more views | ten pictures, no warnings |
| 19 close-ups from 30 to 190 mm | all exit 0, looked at beside the photographs |
| Console, `tools/watch3d-console.mjs` | exit 0, no messages; the watch showed after 2.0 seconds |
| A real pointer: drag, wheel, the six views, the night and light buttons | pass: every step changed the picture, no messages |
| No frozen clock or date | at 23:38:29 local time all four hands and the date, 21, were right; the orange hand stood just before 24 |
| GMT-Master II's six views | exit 0, 736,705 triangles and 253 draw calls, as before this work |
| Flat dial with 3D on the way and with `&gl=0` | both pass, no messages |
| `checkDims()` and the bracelet solver | pass; both were seen to fail on purpose |
| `node tools/watch3d-loopcheck.mjs . explorer-ii-226570` | exit 0; exit 1 with the wrong number of links |
| `node tools/data.mjs --check`, `node tools/embeds.mjs --check` | exit 0 |
| `git diff origin/main` on `site/watch3d/kit`, `tools`, `site/watch3d.js`, `site/watch3d/flat.js` | empty |

## Not checked

- Firefox, Safari and a real phone.
- Frame rate.
- The lens past 24 degrees of tilt against a photograph: none was found that shows it untouched.
- The height of anything against a true side-on photograph of this watch: none was found.
