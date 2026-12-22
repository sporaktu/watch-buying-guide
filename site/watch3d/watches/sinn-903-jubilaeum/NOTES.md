# Sinn 903 Ti II Jubiläum, ref. 903.100: notes on the 3D model

A Claude Opus 5.6 build on branch `sporaktu/sinn-903-jubilaeum`, started 2026-12-21 21:57 EST. Research and every source:
`research/watch3d/sinn-903-jubilaeum.md`. The dial it belongs to is "Blue sunburst slide rule, silver sub-dials"
(`?dial=sinn-903-ti-ii-jubilaeum&full=1`).

## Which watch

- The **Sinn 903 Ti II Anniversary, product number 903.100**, limited to 500, which Sinn's importer sells as the "Sinn 903
  Column-Wheel Ti II Jubiläum Limited Edition". 41 mm, grade 5 titanium, dark blue sunburst dial, La Joux-Perret L112.
- `sinn.de` refuses automated readers (403), so the maker's page and its pictures were read from the Internet Archive's copy.
- The steel 903 St II and St BE II share the case, so their photographs were used for shape only (the flank, the lugs, the
  crown). Their dials, lume and print are different and were not used.

## What differs from the task

- The task asked whether the back is glass. It is, so the movement is built as parts.
- The slide-rule ring has no crown of its own: the scalloped bezel carries it round.
- The brushed and blasted titanium are the kit's `makeTitanium(M)`. Its colour and sheen are set for matt grade 2. This watch
  is grade 5, whose satin is paler and brighter in Sinn's pictures, so `finish.js` sets those two on what the kit returns, and
  draws it with the kit's `BrushedMaterial`, which mirrors the room softly across the grain. Each version was rendered beside
  the one before in both lights. The kit has no polished titanium, so that finish is this watch's own.
  All of the titanium mirrors a pale, colourless room of its own in the studio light (`tent` in `finish.js`), as Sinn photographs
  it: in the kit's studio, dark between its lamps, the polished lugs went black. The crown and pushers are the exception. Sinn's
  picture shows strong dark bands on them, so they mirror the kit's studio, lifted so that the darkest band is about 92 of 255 (Sinn's go down to 5 to 24).

## Wording on the watch

- **Dial:** Sinn (applied script); MPH in its open-topped box; KM in red; NAUT.; STAT.; the two scales and the sub-dials' numbers.
  There is no "Made in Germany" and no "automatic" on it, as on the real one.
- **Slide-rule ring:** 10 to 25, 30, 35 to 95; the 10, the 60 and the triangle at 36 in red.
- **Crown:** the raised S. **Strap buckle:** Sinn in script, as on Sinn's picture of the box.
- **Case back:** Sinn; NAVIGATIONSUHR; TITAN / GRADE 5; MADE IN GERMANY; WD 20 BAR; 903.21247. The last is a serial number.
  It is the one on the watch in Sinn's own picture.
- **Rotor:** 500, Sinn, 500, in black.
- **Left plain:** the bracelet's folding clasp. No photograph of this watch's clasp could be found.

## Straps

- **`bracelet`**, the titanium bracelet, the default: Sinn sells the watch on it.
- **`cordovan`**, the brown shell cordovan strap that comes in the box, with its titanium pin buckle. Built from one maker's
  picture of the open box, so its lengths are estimates.

## How it was built

By a lead (Claude Opus 5.6) with three builder agents on the same model: case and bezel; dial and hands; bracelet and
clasp. The lead did the research, the shared dimensions, the case back, the movement, the strap and its buckle. The
pictures were searched for by Haiku agents. Kinds of figure in the code: [M] maker's, [P] press, [R] read off a picture,
[E] estimate.

| File | What it holds |
|---|---|
| `dims.js` | every size two parts share, and `checkDims()` |
| `finish.js` | the watch's materials: the kit's titanium set for this watch, polished titanium, the blue plate, silver, lume, blued steel |
| `figures.js`, `emblem.js` | the scales' figures as strokes; Sinn's script as outlines |
| `chrono.js` | the stopwatch as numbers |
| `case.js`, `bezel.js` | mid-case, lugs, crown, pushers; turning bezel, slide-rule ring, crystal |
| `dial.js`, `hands.js` | plate, print, sub-dials, lume blocks; seven hands |
| `back.js`, `movement.js` | engraved ring and window; the La Joux-Perret L112 |
| `band.js`, `bracelet.js`, `clasp.js` | the bracelet as numbers; links and end links; the folding clasp |
| `strapband.js`, `strap.js`, `buckle.js` | the strap as numbers; the leather; the pin buckle |

## What is modelled

- **Case:** satin flank running into four lugs with two polished faces each, polished cove, 24-tooth crown with the raised
  S, two pushers, spring bars.
- **Bezel:** 60 half-cone flutes, polished in a satin wall, three slotted screws; the slide-rule ring; a domed crystal.
- **Dial:** both printed scales, three sunk sub-dials with turned grooves, applied script, eight solid bars and the 12.
- **Movement:** automatic bridge and rotor with Geneva stripes, perlage, column wheel with seven pillars, balance with its
  spring, regulator and shock spring, escape and fourth wheels, levers, jewels, blued screws.
- **Bracelet:** five rows laid like bricks, seven polished and eight satin link rows a half, end links, clasp.
- **Strap:** padded leather with real holes, sewn thread, two keepers, pin buckle with its tang.

## Behaviour

- Seconds step eight times a second. Small seconds at 9, 30-minute counter at 3, 12-hour counter at 6.
- **Upper pusher** starts, stops and starts again. **Lower pusher** sets to zero, and does nothing while the stopwatch runs.
- **Bezel:** press and hold its right side or its left side to turn the slide rule one way or the other.
- **Behind the glass:** the balance beats, the escape and fourth wheels go round with the time, the rotor hangs towards the
  bottom of the screen and the column wheel moves one ratchet tooth at each press of the upper pusher.
- With the time pinned (`&time=`) nothing moves by itself.

## Lume

| Part | By day | At night |
|---|---|---|
| the 12, eight bars, hour and minute hands | off-white solid ceramic | blue-green, `#5fdcec` |
| everything else | | does not glow |

The night colour was taken from Sinn's own night pictures.

## Tricks, stated

- Each bracelet link's top is made for its own joints: a piece bends with the smooth line through the bracelet, by up to
  about 18 degrees over its 9.9 mm. Sinn's links are rigid and all alike.
- The flutes, lugs and links are real shapes. The satin and perlage grains, the turned sub-dial grooves and the back's
  engraving are relief in the surface, not cut geometry.
- The dial's sunburst is a direction map that spreads the room's reflection across the brushing. It is not painted on.
- The crystal is two thin shells that only add light. Real sapphire would also bend the view a little at its edge.
- The dark slot beside each lug on the end link's back is laid on, not cut in: a dark sheet 0.02 mm off the metal with the
  spring bar's lit side as a strip on it. It stands 0.7 mm nearer the case than on Sinn's picture.
- The bezel and pushers answer to unseen shapes slightly larger than they are, so that a finger can find them.

## Light

`about.light` is unchanged. Colours were set beside Sinn's pictures under both lights, the studio's and the display case's,
with more weight on the display case's. The dial's median in front view is (57, 78, 113) in the studio light, against (56, 76, 109)
in Sinn's studio picture. The titanium was set beside the site's steel GMT-Master II and its titanium Pelagos 39 in the same
light: the steel reads bluer than grey, the titanium warmer.

In the studio light the titanium takes its reflections from `tent`, not from the kit's room, and `neutral` takes most of the key
lamp's warm tint off the satin parts. Medians in front view, ours against Sinn's studio picture: lugs towards 12 (214, 210, 205)
and (243, 240, 235), lugs towards 6 (205, 201, 195) and (227, 224, 219), satin links (177, 174, 166) and (153, 145, 135), scale
ring at 5 o'clock (235, 230, 220) and (242, 235, 227). The display-case light puts its own room in place of the tent. There the
polished titanium carries a `sparkle` strength of 1.8 and the satin one of 0.8, and `lifted` keeps a polished face that is turned
away from every lamp grey instead of black.

## Estimates

- **The bracelet's folding clasp.** No picture of this watch's own clasp could be found. Its outside follows the clasp of
  Sinn's sister five-row bracelet; its blades are a usual butterfly clasp's. The sister clasp is engraved Sinn. This one is
  left plain because that is not confirmed here.
- **The number of links,** 7 polished and 8 satin rows a half, was counted on Sinn's sister bracelet lying flat. Every picture of
  the 903's own bracelet cuts it off before the clasp. The links' layout, length and thickness are read off this watch.
- **Heights inside the case:** dial, hands, slide-rule ring, crystal's dome and every level of the movement. They add up to
  the maker's 14.5 mm and to La Joux-Perret's 7.9 mm.
- **The half of the movement under the rotor** follows La Joux-Perret's drawing of the bare calibre.
- **The strap's** lengths, thicknesses and hole spacing.
- **The third bezel screw** (two are in the pictures), and that the 30-minute counter jumps instead of creeping.

## Known faults

- In the display-case light the lugs' faces towards 6 are a darker grey seen straight on, (96, 93, 89), where Sinn's studio picture has
  them pale: no lamp stands where they look.
- Satin and polished links differ less than Sinn's: satin (177, 174, 166) against (153, 145, 135), polished end links (241, 238, 231)
  against (216, 213, 207).
- The sub-dials' darkest sectors are lighter than Sinn's, (130, 129, 127) against (109, 105, 102). The crystal's edge is slightly bluer,
  and the red slightly brighter in the studio light.
- The crown's dome mirrors the stage's separate lamps where Sinn's picture shows one soft gradient.
- In the studio light the satin flank seen from 3 o'clock is mid-grey; Sinn's side picture is lit nearly white.

## Not done

- The bracelet clasp does not open, and the strap's buckle does not undo. The crown does not pull or screw.
- The quick-release bars are drawn as plain spring bars.

## Measures

3,832 lines of code in 18 files. On the bracelet the stage counts 696,874 triangles with the shadow pass, 152 draw calls and
17 textures; on the cordovan strap 473,450, 150 and 21.

| Part | Triangles, without the shadow pass | Meshes |
|---|---|---|
| Case, crown, pushers | 33,972 | 11 |
| Bezel, slide-rule ring, crystal | 71,390 | 24 |
| Dial | 8,792 | 6 |
| Hands | 5,561 | 23 |
| Movement | 51,246 | 30 |
| Case back | 21,032 | 6 |
| Bracelet | 175,592 | 6 |
| Clasp | 46,516 | 3 |
| Cordovan strap | 64,756 | 5 |
| Pin buckle | 32,824 | 2 |

**Proportions.** Front view from Sinn's own camera distance (520 mm, the furthest the stage allows) against Sinn's studio
photograph, both scaled by the bezel's 41.0 mm: bezel to crown -0.1%, crown's edge +0.2%, pushers -0.1 and -0.6%, case at
16 mm from the centre +1.8%, lugs +1.1 to +1.7%, bracelet at 27 mm -0.5 and -2.3%, at 32 mm -2.0%. From the page's nearer
front camera the outer parts look up to 7% narrower, which is perspective.

## Checks run on the finished watch

On commit 1395e8b3, 2026-12-22, with NVIDIA GeForce RTX 5090 (ANGLE, OpenGL ES 3.2), window 1440 x 900 at two pixels to one,
clock 10:08:30, in the studio's light (`light=classic`), as the repo's tools shoot it. Seven of the views were also taken in the
display-case light.

- Strict six views (`tools/watch3d-shots.sh`) on the bracelet, on the cordovan strap and at night: exit 0, no warnings. The same
  run on an earlier copy with the bezel 41.8 mm across: exit 1, "dims: the bezel is not 41.0 across".
- `checkDims()` empty. Loop check passes (largest turn at a joint 10.7 degrees); with 5 of the 15 segments a half it fails.
- The bracelet's own checks (room between links 0.42 mm, smoothness of the tops 0.02 of the thickness, clasp to last links 0.42 mm)
  pass, and each was seen to fail. The check that its pieces merge was never seen to fail.
- GMT-Master II: 736,705 triangles and 253 draw calls, as before this watch.
- Behaviour, by real pointer presses: live hands, small seconds on eighths of a second, start, stop, start again, no reset while
  running, reset when stopped, column wheel turning, bezel held on both sides, movement moving, straps changed four times each with
  the counts coming back the same.
- The stopwatch by numbers in node: 17 checks.
- Showing 2.2 to 2.3 s after the page is asked for. 60 frames a second while dragging, on both straps, in the display-case light
  (the screen's own rate).
- Flat still made by the software renderer. `?dial=sinn-903-ti-ii-jubilaeum` and `&gl=0` both load with a clean console.
- `node tools/data.mjs --check` and `node tools/embeds.mjs --check` pass.

Close-up cameras besides the page's six views, as azimuth, elevation, distance, then the point looked at (x, y, z):
dial 0,0,78,0,0,6 · the 12 0,0,30,0,11,6 · script 20,20,30,0,5.5,6 · hands' centre -25,-30,30,0,1,6 · small seconds
0,0,30,-8.3,0,6 · 12-hour counter 0,0,30,0,-8.07,6 · slide-rule ring 0,0,40,0,17,6 · flutes 90,5,40,20,6,7 · crown
90,0,40,20,0,3 · pusher 75,25,45,19,8,3 · lug 60,20,60,13,18,3 · end link 30,50,50,0,22,2 · links from the side
90,0,60,0,32,-12 · drape 90,0,150,0,0,-25 · clasp from outside 180,0,45,0,0,-55 · clasp from inside 0,0,45,0,0,-52
(`?parts=bracelet,clasp`) · strap from the side 90,0,150,0,0,-25 · strap's top 20,30,70,0,32,-8 · pin buckle 180,0,60,0,4,-45. With only the head built
(`?parts=case,bezel,dial,movement,back`): calibre 180,0,62,0,0,-4 · engraving 180,15,40,-12,14,-3 · column wheel
180,5,30,7,6,-3 · balance 180,5,30,-7,6,-3 · rotor 180,0,34,0,-7,-3.

## Not checked

Firefox, Safari and a phone.
