# Cartier Santos de Cartier, medium, by default ref. WSSA0029

The second size of the Santos. The parts are the large's, made to this size's measurements: `site/watch3d/families/santos/`. How they are built,
their finish, wording, tricks and estimates are in the large's notes (`site/watch3d/watches/cartier-santos/NOTES.md`). This folder
holds the medium's measurements (`dims.js`) and versions (`models.js`). Sources: `research/watch3d/cartier-santos.md`.

## The versions

Six references, each with both of its bands: steel with the silvered opaline WSSA0029, graduated blue WSSA0063, graduated green WSSA0061 or patent
gray dial WSSA0107; steel with a yellow gold bezel W2SA0016; yellow gold WGSA0030. Left out: WGSA0028, the rose gold watch sold on straps only.

## What is this size's own

- **No date.** VI stands where the large has its window, and SWISS MADE runs in one line under it.
- **WSSA0107 has no numerals and no minute track:** a gray lacquered dial with only the name, in steel, and polished steel hands.
- **Twelve links a side** instead of eleven, 5.76 mm apart, with the screws nearer to the middle.
- **A straight back.** The large's is hollowed along its length.
- **Another buckle on the strap:** both halves turn around a bar and come back on the inside, with Cartier in script on the lower blade.
- The gold back reads 4073, the steel one 4075.

## Estimates

Besides the large's: the bracelet's width at the clasp (14.3 mm), how the first six links hang, the strap's thickness and holes. The back's parts are
the large's times 0.884.

## Known faults

The bezel's screws at 3 and 9 sit so near its edge that the rounding there is 0.12 mm instead of 0.35. They may stand 0.1 to 0.2 mm too
far out.

## Checks run

- Strict six views: no warnings, and the whole watch in every one. 387,825 triangles in 67 draw calls, 11 textures.
- `checkDims()` is empty and the loop check passes.
- `tools/wrist-depth.mjs` at 160, 193 and 215 mm, and on the feminine arm at 125 and 150 mm: nothing lies deeper than 0.27 mm
  (limit 0.29). `tools/held-depth.mjs` passes on the bracelet and on leather.
- `tools/webkit-options-check.mjs` (WebKit, iPhone 15 profile): each change of version shows in under 1 s.

## Not checked

Firefox, Safari on a Mac, a real phone, the frame rate.
