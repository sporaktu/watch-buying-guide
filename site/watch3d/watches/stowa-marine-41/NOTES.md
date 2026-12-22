# Stowa Marine Original 41, white dial, Arabic numerals: notes on the 3D model

Built 22 December 2026 on branch `sporaktu/stowa-marine-41`. Research, sources and every measurement:
`research/watch3d/stowa-marine-41.md`. Marks: [M] the maker states it, [P] the press or a photograph of the real watch, [R] read
off a named picture with a scale, [E] an estimate.

## Which watch

- STOWA **Marine Original arabic**, polished steel, white high-gloss lacquer dial, blued hands, small seconds at 6, hand-wound
  Unitas 6498-1 behind glass. The page prints no reference; its own data gives the stock number MAR04-2-10-N (N is the strap's
  length).
- Ruled out: the Roman dial (MAR09-2-10-N), the Bronze Vintage arabic, the version with a solid silver dial, the Marine Classic 40
  and 36, and the 2014 edition (brushed case, script logo on the dial, another crown).
- The maker's pictures are large renderings, not photographs. Shapes and print are measured on them; colours and finishes follow
  Monochrome's photographs of the real watch.

## What differs from the task

- Nothing in the figures: 41.0 mm across, 12.1 high, blued hands, small seconds and the movement behind glass are all as the
  maker states them. 12.1 is over the domed glass.
- **The bracelet.** The task wants the metal bracelet as the default where one is offered. The maker offers one with this watch,
  the "Milanaise metal strap", so the model wears it. Every picture found of this watch, the maker's and the press's, shows leather:
  the maker's own choice when the page opens is black leather with a folding clasp. The bracelet's shape comes from the maker's
  pictures of the bracelet alone and of the same bracelet on a 40 mm Flieger.

## How it was built

- The lead (Opus 5.6) wrote the research file, `dims.js` (every shared size, with a check that can fail), `band.js` (the bracelet
  as numbers: rows of wire, clasp bars and the closed curve they lie on), `finish.js`, `index.js`, `dial.js` and `hands.js`. The
  maker's straight front and three-quarter pictures were solved for their cameras together, which gives the heights.
- Three builders (Opus 5.6) wrote `case.js`, `crown.js`, `bezel.js` and `back.js`; `movement.js`; `bracelet.js` and `clasp.js`.
  Runners (Haiku) fetched the pictures and pages.
- Nothing in `site/watch3d/kit/` or `tools/` was changed.
