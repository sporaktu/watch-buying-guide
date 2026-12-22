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
paused from 20:49 to 00:03 because the computer was overheating.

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
  the side they would mirror the page's background and look like frosted glass.
- The crystal is two thin additive shells, weaker than the kit's, without refraction. The date is not magnified on the
  real watch, nor here.
- The soft shadow at the foot of each applied marker is painted on the lacquer.
- The kit's brushed grain is used at half its width across the grain: Longines's satin is very fine.

## Light

Unchanged. The watch sets no `about.light`.
