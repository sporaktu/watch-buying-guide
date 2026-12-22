# Longines HydroConquest (2026): notes on the 3D model

## Which watch

Longines HydroConquest of March 2026, reference L3.788.4.96.6: 42 mm steel case, blue ceramic bezel, blue lacquered
polished dial, calibre L888.5, on the new steel bracelet with H-shaped links and a double security folding clasp.
Sources, picture list and every measured figure: `research/watch3d/hydroconquest-2026.md`.

The task asked for "the HydroConquest that came out this year". Longines renewed the whole family on 26 March 2026
without naming one model as the headline, so the choice was made from the launch coverage: the blue one is the
link-bracelet watch that most articles show first. The others of 2026, any of which this model could be turned into:

- 42 mm (L3.788.4) and 39 mm (L3.779.4), each on the link bracelet in black (.56.6), blue (.96.6), green (.06.6) and
  ice blue with a dark blue bezel (.98.6);
- on the steel mesh bracelet: black with a bright blue bezel (.90.6), black with a grey bezel (.70.6), ice blue with a
  black bezel (.99.6);
- the Commonwealth Games edition in teal on rubber (.09.9), 7 May 2026.

The HydroConquest GMT (L3.790) is older and was not part of the 2026 change.

## What differs from the task

Nothing. The back is solid steel on every 2026 HydroConquest, so there is no movement to see and none was built.

## How it was built

Lead: Claude Opus 5.6 (research, dimensions, the bracelet's loop, lettering, finishes, assembly, all fixes). Part
files: three Claude Opus 5.6 builders. Searches and downloads: Claude Haiku runners. Started 21 December 2026 at 20:31,
paused from 20:49 to 00:03 because the computer was overheating. A second lead, also Claude Opus 5.6, took over on
22 December: the polished sides in the display case, the grain's own textures, the wrist view, the merge and last checks.

## What is modelled

- **Case** (`case.js`): mid-case, four lugs, both crown guards with the scooped corner where the flank ends, the round
  recess for the crown, the fluted crown with LONGINES and the emblem in relief, its tube.
- **Bezel** (`bezel.js`): 40 polished lands with satin scoops, the glossy blue ceramic insert with its sunk print, the
  ringed capsule at 12, the flat sapphire and its gasket.
- **Dial** (`dial.js`): lacquer, print, the applied emblem, twelve o'clock's triangle, eight batons, two round markers,
  the date in its sloped opening, the plain satin rehaut.
- **Hands** (`hands.js`): three, each a real solid with bevels, lume set in.
- **Back** (`back.js`): solid, with its six key notches, engraved ring and raised medallion.
- **Bracelet** (`bracelet.js`, `band.js`): both end links, 13 H-links and 15 centre pieces, screws, arrows inside.
- **Clasp** (`clasp.js`): cover, push pieces, hinge pieces, fork, folding blade, plate with two studs, micro-adjust slide.

## Wording on the watch

- Dial: LONGINES, HYDROCONQUEST, AUTOMATIC, 30bar (300meter), SWISS, MADE. The winged hourglass is an applied plate.
- Bezel: 10, 20, 30, 40, 50.
- Crown: LONGINES on an arc over the winged hourglass, upright toward the crystal.
- Back, clockwise from the top: HYDROCONQUEST, 58304592, 30bar (300meter), MAGNETIC RESISTANT, STAINLESS STEEL, L3.788.4;
  in the middle LONGINES, the globe, the winged hourglass. The serial number is the one on Longines's own picture of
  this reference.
- Clasp: the winged hourglass on the cover. Left plain: a hinge piece's three letters (AEK on a photographed 39 mm watch),
  because nothing shows them on the 42 mm.
- `lettering.js` holds every letter as outlines. LONGINES is drawn from the brand's own logo file, thinned to the dial's
  weight. The square type is Michroma (SIL Open Font License), which matches the dial's almost letter for letter.

## Straps

One: the steel link bracelet this reference is sold on.

## Behaviour

- Local time; the seconds hand steps seven times a second, as the calibre does at 25,200 an hour. The date is today's.
- The bezel turns anticlockwise only, in 120 clicks. A press on its toothed edge turns it two clicks, one minute of the
  scale; a drag along the edge turns it with the pointer. Turned back, it stays where it is.

## Lume

| Part | Colour | Source |
| --- | --- | --- |
| The eleven markers, hour hand, dot of the seconds hand | green `#78fbc9` | sampled from Horbiter's night photograph |
| Minute hand, capsule on the bezel | blue `#16e4f4` | the same photograph |

Nothing else glows: the bezel's print does not on that photograph.

## Tricks, stated

- The hour and minute hands keep their true shape, but their polished halves are shaded as if cut steeper. At their true
  slope of about 8 degrees both halves mirror one wall of the studio and the hand reads as flat grey.
- Lacquer and ceramic sit under a clear coat whose glint is held down and tinted blue (`finish.js`, `holdSheen`; `dial.js`),
  so the blue stays blue as the watch turns. The lamps' glint on satin steel is turned down for the same reason.
- Polished flanks of links and clasp mirror a small light room of their own (`finish.js`, `flankRoom`), because seen from
  the side they would mirror the page's background and look like frosted glass. Soft darker bands run across that room, so
  a flank shows a slow change of tone.
- The display case, the light readers see, puts its own room in place of that one, and it is nearly black between its
  lamps: the lower links' sides went black. There the flanks keep 0.62 of their own room's light, and the small facets on
  crown and bezel 0.35 (`flankSteel`). It fades with the lamps at night and is off on the wrist.
- The crystal is two thin additive shells, weaker than the kit's, without refraction. The date is not magnified on the
  real watch, nor here.
- The soft shadow at the foot of each applied marker is painted on the lacquer.
- The kit's brushed grain is used at half its width across the grain: Longines's satin is very fine. It is set on copies
  of the kit's textures, which every watch shares; set on the kit's own, the next watch shown would get it too.
- The dial's applied emblem is named 'winged emblem', not 'hourglass': the flat dial (`flat.js`) hides every part with
  "glass" in its name as the crystal, and showed only the emblem's shadow.

## Light

Unchanged. The watch sets no `about.light`.

## Estimates

Every figure in `dims.js` and `band.js` is marked: [M] Longines states it, [P] the press states it, [R] read off a
picture, [E] an estimate. The estimates a reader could see:

- **Number of links**: seven Hs above the clasp and six below. No photograph shows a whole half laid out; the count is the
  one that closes round an ordinary wrist at the measured link length. It could be one more or one less on each side.
- **Removable links**: four above and three below carry a screw. Photographs show the screws, not how many.
- **Bracelet taper**: 20.9 mm at the lugs (measured) to 17.4 mm at the clasp (scaled from one photograph taken at an angle).
- **Clasp**: 19.2 mm wide and about 36 mm long, scaled the same way. The bevel at its ends, 0.45 mm.
- **Heights inside the head**: rehaut, applied markers, hands and their thickness, date disc. Within about 0.2 mm.
- **The case's lower edges**: the round under the crown guards, 1.4 mm; the engraving's depth on the back, 0.055 mm.

## Known faults

- The links' tops are a little flatter than the real ones. The kit's check on the band's outer line (`checkBand`, ripple
  under 0.10 mm) stops at a crown of 0.5 mm; the photographs suggest 0.55 to 0.85.
- `checkBand`'s limit for two neighbours that do not line up is raised from 0.04 to 0.16 for this bracelet, because its
  centre pieces really do stand above the bars they bridge.
- The fork, blade and slide under the clasp's cover are simplified. The clasp does not open.
- Seen from the lower right in the classic light, the seconds hand's flat tail goes mid-grey.
- Seen from low down, the dial lightens behind the crystal, about as much as in Longines's own low picture.

## Not done

The crown does not unscrew or pull out, and the clasp does not open. The bracelet hangs in one fixed loop.

## Measures

- 3,232 lines in 12 `.js` files, 250 KB as written (47 KB of it the letters' outlines).
- 436,796 triangles and 56 draw calls in the three-quarter view, shadows included. By part, as modelled: case and crown
  89,220, bracelet 84,764, bezel and crystal 51,104, back 32,952, clasp 16,304, dial 13,580, hands 2,959.
- 24 textures at most, 47 geometries. Dial canvas 4096 for colour and 2048 for the surface; the bezel's print 2861 by 1724;
  the back's engraved ring one strip of 8192 by 294.

## Cameras for the close-ups

For `?cam=` (azimuth, elevation, distance, then the point looked at), classic light, 1440 by 900 at a scale of 2:

| Name | Camera | Name | Camera |
|---|---|---|---|
| dial | `0,0,45,0,0,8` | lug | `40,35,50,14,-18,3` |
| print | `0,0,40,0,-6,4.5` | side | `90,5,60,20,0,3` |
| date | `18,0,36,11,0,4.5` | links | `62,30,60,8,33,-6` |
| hands | `35,20,42,0,0,5` | linkside | `90,0,60,8,34,-10` |
| crown | `75,25,40,20,0,3` | backlogo | `149,-18,45,0,1,-3` |
| crownface | `90,0,48,22,0,0` | claspc | `180,0,80,0,-5,-46` |

## On the wrist

| Wrist | Links | Drawn at |
|---|---|---|
| 160 mm | two out | 1.068 of its true length |
| 193 mm (the page's own) | two in | 0.955 |
| 220 mm | five in | 1.012 |

The view finds the 7.68 mm pitch itself and moves whole links; none is loose and none slides over another.

## Checks run on the finished watch

Front view against Longines's own front picture (black 42 mm, the same head), after taking out the 1.3 % its perspective
adds to everything above the dial: LONGINES +0.8 %, HYDROCONQUEST 0.0, 30bar line +0.5, date frame -2.4, triangle -0.7,
marker at 9 +1.9, lug to lug +0.3, head with crown +0.1. All inside 3 %.

| Run (22 December 2026) | Result |
|---|---|
| `tools/watch3d-shots.sh`, six views, graphics card (RTX 5090), classic light | exit 0, no warnings |
| The same at night, and in the display case | exit 0 each, no warnings |
| The same on a copy with one figure broken (`tickR1` 15.4) | exit 1, "dims: the minute track runs off the dial" |
| Twelve close-ups with `tools/watch3d-shot.mjs`, strict | exit 0 each |
| `checkDims()` in node: four figures broken in turn, then restored | each fails with its own message; passes as written |
| `tools/watch3d-loopcheck.mjs`, then with `linksUpper=9` | exit 0, then exit 1 (joints 22.8 and 24.8 degrees, halves 5.2 mm apart) |
| Live clock, seven steps a second, bezel press and drag, clockwise drag, drag on the dial, built and freed twice | all pass, console clean |
| Flat dial in the masthead, software renderer, with 3D and with `gl=0` | pass |
| `tools/watch3d-console.mjs` | clean |
| Wrist view at 193 mm by day (four stops) and at dusk (two), and at 160 and 220 mm by day | pass, no warnings |
| GMT-Master II alone, then after this watch in the same viewer | the same picture, 0 pixels changed |
| GMT-Master II, six views | exit 0, 736,705 triangles, 253 draw calls, as other builds measured it on main |
| `tools/data.mjs --check`, `tools/embeds.mjs --check` | pass |

The flat still was baked with a copy of `tools/flat-stills.mjs` that skips every other watch and keeps their entries in
`data.js` as they were: baking all 28 was stopped by the heat guard.

## Not checked

Firefox, Safari, a phone, the frame rate, and how the watch loads on a slow connection.
