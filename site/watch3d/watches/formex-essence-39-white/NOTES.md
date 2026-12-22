# Formex Essence 39 Automatic Chronometer COSC, Alpine White, ref. 0339.1.6613.101: notes on the 3D model

A Claude Opus 5.6 build on branch `sporaktu/formex-essence-39-white`, started 2026-12-22 12:40 EST. Research and every source:
`research/watch3d/formex-essence-39-white.md`. The dial it belongs to is "Ribbed white dial, blue batons"
(`?dial=formex-essence-39-alpine-white&full=1`).

## Which watch

- The **Essence ThirtyNine Automatic COSC in Alpine White, ref. 0339.1.6613.101**, on its steel bracelet, as sold since 2026.
- Ruled out: the Essence FortyOne and the carbon Leggera (other cases), and the 39 of before 2026 (SW200-1, a crown that
  pushes in, an older clasp).

## What differs from the task

- The task's figures hold: 39 by 10, blued hands, steel bracelet. The two 2026 reviews say 10.5 thick; the maker's 10 is
  built, and a level side picture reads 9.8.
- **The movement is the SW200-2 Power+** (65 hours), not the SW200-1 of earlier Essences.
- The markers, the applied mark and the print are blue as well as the hands. The hands' blue is greener than the markers'.
- **The case suspension does not show or move.** Four springs sit between the upper and the lower case; from outside there are
  only the four socket screws and the dark line under the bezel, and both are built.

## How it was built

- The lead (Claude Opus 5.6) wrote the research file, `dims.js` (every shared size), `band.js` (the bracelet as numbers),
  `finish.js`, `letters.js` (the dial's squared capitals), `logo.js` and `index.js` first, with placeholder parts, and then
  built the bezel, the dial, the hands and the clasp.
- Three agents on the same model built the rest at the same time: `case.js` with the crown; `bracelet.js` with `link.js`;
  `back.js` with `movement.js`. A Claude Haiku agent did the searches and fetched the pictures.
- Nothing in `site/watch3d/kit/` or `tools/` was changed.

## What is modelled

- **Case:** brushed steel, 39 across, 45.5 from lug to lug, 10 thick with the glass. A level brushed shoulder runs round the
  bezel to a crease; outside it the lugs fall away as part of a cone. Polished bevels along the flanks.
- **Bezel:** brushed straight from 12 to 6, not in circles; a broad polished slope with four round pockets cut in it, and a
  socket screw standing in each, every hexagon turned as in the maker's front picture.
- **Crown:** ten broad teeth, the mark raised on its polished end.
- **Dial:** matt white, with **nineteen real grooves**, one every 1.37 mm; seven of them stop short round the mark, the name, the
  two lines of text and the date, each where it stops on the maker's close-ups. A raised minute ring; applied blue markers with
  cut facets, two at 12, a short one at 6; the applied mark; the date in its bevelled opening.
- **Hands:** blue, faceted, with a sunk bar of lume; a needle with a broad counterweight for the seconds.
- **Back:** an angular plate with four slotted screws and four pins, a lettered ring, and a sapphire window over the SW200-2,
  built as real parts under Formex's skeleton rotor.
- **Bracelet:** three rows of short links laid like bricks, **nine on each half**, brushed, with a polished bevel along each
  outer edge. A slotted screw in the flank of the four links next to the clasp and of the first link. The end links have the two
  quick-release slides and two screws on the wrist side.
- **Clasp:** a butterfly clasp, shut: two halves that meet under the wrist, the folded blades under them, a button on each side.

## Wording on the watch

- Dial: the mark (applied), FORMEX, ESSENCE, CHRONOMETER, SWISS MADE; the date.
- Crown: the mark. Clasp: FORMEX on the half towards 12, its feet towards 12; the mark on the half towards 6.
- Back ring: STAINLESS STEEL, ESSENCE, SAPPHIRE CRYSTAL, three waves and 100M, the mark. On the plate by the crown: 0339.1.6613.
- Rotor: SWISS MADE, the mark, BIEL / BIENNE.
- **Left plain:** the place opposite the crown where each watch has its own number (4894 on the press watch); the blades and the
  slide of the clasp, whose lettering, if any, no picture shows.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Bars in the twelve markers | `F.lume` | `#18c4f0` | 1 | Fratello's picture at dusk, (5, 226, 243) |
| Bars in the hour and minute hands | `F.lume` | `#18c4f0` | 1 | the same; the maker names BGW9 |

White by day. The mark, the print, the ticks, the date and the seconds hand do not glow. The tag holds a little less green than
the picture, because the page lays the glow's halo over the glow and fills the colour up.

## Tricks, stated

- **The shade in the grooves and round the date is painted** (vertex greys in `dial-shapes.js`, a soft edge on the date's disc in
  `dial.js`). The grooves are real, but the page's own shadow is too coarse for a slot 0.36 wide.
- **The dial's white is a little cool** (`#e5ebf2`), and so is the lume. The display-case light is warm and turned a neutral white
  to ivory; with this one the dial's middle reads (233, 234, 235) there and (242, 244, 248) in the original light.
- **Every link follows one smooth line through the screws** (`band.js`). The real links are flat, and drawn so they would step at
  each joint of a loop this tight.
- **A dark core fills every gap,** so the lines between links show dark metal and never the page behind.
- **The engravings on the clasp are real sunk surfaces,** with the grain of their floors turned across, so they answer the light
  where the plate does not.

## Behaviour

- The hands show the reader's time. The seconds move in eight steps a second (28,800 an hour, the maker's 4 Hz). The date is
  the reader's date.
- Behind the glass the balance swings at that rate and the rotor hangs as the watch is turned. At a frozen time, used for
  pictures, all of it holds one pose.
- One bracelet and no strap list. Formex also sells the watch on leather, nylon and rubber with a carbon clasp.
- `?parts=case-bezel-dial` builds only the parts named, for looking at one part.

