# Universal Genève Polerouter Date, ref. UGPO002

## Which watch

The 39 mm steel Polerouter Date with the blue dial, on the steel four-row bracelet. Figures and their sources:
`research/watch3d/ug-polerouter.md`. The maker's page gave the sizes, the calibre and the wording of the finishes; press
pictures gave the movement's layout and the bracelet's rows. No side-on photograph, no closed clasp, no case-back ring and no
lume photograph was found.

## What differs from the task

- The task expected a silver or black dial on the steel bracelet. No such watch is sold: the only steel Polerouter on a
  bracelet has the blue dial, and the coordinator chose it.
- The back is glass, so the movement is built.
- The real 6 o'clock half has 20 rows of bricks. The model has 15 hinged rows and two on the clasp a half, so that the loop
  closes at the size the site's other watches are worn at.

## Tricks, stated

- Light: each kind of steel mirrors a small painted room of its own (`rooms.js`) instead of the studio, which is too dark for
  broad polish. The rooms stand still while the camera moves.
- The lamps' glints on this watch's steel are cut by day (`finish.js`).

## Estimates

- How the 9.5 mm of height is split between back, case, bezel and crystal.
- The bracelet's thickness (2.4 mm) and the seam between two rows.
- The colour the lume glows.

## Checks so far

- Baseline, the GMT-Master II: 736,705 triangles, 253 draw calls, exit 0 (NVIDIA RTX 5090).
- Stand-in parts, strict six views: exit 0, 0 warnings. The same with the thickness broken on purpose: exit 1.
- Loop check: pass as written; fails with 3 segments a half.
- Steel from the front, median of 255, maker against model: links at 12, 200 against 204; links at 6, 193 against 175.
