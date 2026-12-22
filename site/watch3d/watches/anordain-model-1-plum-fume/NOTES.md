# anOrdain Model 1 Plum Fumé, 41 mm: notes on the 3D model

A Claude Opus 5.6 build. Research and every source: `research/watch3d/anordain-model-1-plum-fume.md`. The dial it belongs to is "Plum
fumé enamel, gold numerals" (`?dial=anordain-model-1-plum-fume&full=1`). The case, back, strap, buckle and movement code is the
Model 1's shared code in `../anordain-model-1-porcelain/`, whose `NOTES.md` says how those parts are made and where they cheat. This
folder has only what is this watch's own: `large.js` (size and hands), `dial.js` and `plum-print.js` (enamel and print), `index.js`.

## Which watch

- **Model 1 Plum Fumé, Large (41 mm), hand-wound Sellita SW210, black shell cordovan**: what the maker's page names for
  `?variant=50379861360944`.

## What differs from the task

- The task asked for two watches sharing one case. They share the code, not the size: the page's variant is 41 mm with a 20 mm strap, the
  porcelain 38 mm with 18 mm.
- They do not share hands either. These are straw-coloured and shaped like compass needles.
- The back is solid with this movement ("Those fitted with an SW210 or G101 come with a solid case back", anordain.com, FAQs). The
  glass back and the A1 behind it are under Options and at `?ref=A1`.

## How it was built

- The lead (Claude Opus 5.6) wrote everything in this folder while three builders finished the shared parts. The numerals, minute
  figures and words were drawn as outlines of their own over the maker's line drawing of this size, then fitted to the page's front
  picture at 37 points, which left 1.2 pixels, or 0.05 mm. The hands were measured in the same picture.

## Wording on the watch

- **Dial:** anOrdain at 12, VITREOUS ENAMEL at 6, the numerals 12, 2, 4, 6, 8, 10 and the minute figures.
- **Crown, buckle and back:** as on the porcelain, with the same things left plain.

## Lume

None: no picture or text of the maker's names any.

## Tricks, stated

- **No gradient is painted.** The dial is a hammered silver mirror under coloured glass, 0.125 mm deep in the middle and 0.34 at the
  edge. The silver is given the pink that a first, even coat would lend it. The shader bends the line of sight into the glass, meets the silver, and lets the glass swallow red, green and blue on the way
  down and back. The fade from garnet to near black, and its shift as the watch turns, come from that.
- **The hammered silver** is a mosaic of small facets, each tilted its own way, so that a facet that finds a lamp lights up whole. It is
  13 mm square and repeats. The gold print is a height map on the glass, not separate solids.

## Estimates

- The glass's depth and how much of each colour it swallows. They were set so that the model meets the colours of the page's front picture.
- The heights of the case. The side view of this size's drawing is 12.1 mm thick and has a crown 7.1 across; the page says 11, and
  the page's photograph shows a crown 1.11 times the 38 mm one's. The model follows the page and the photograph.
- How far the facets lean, and the first coat's pink. The facets' size, about 0.3 by 0.12 mm, is read off the page's front picture.
