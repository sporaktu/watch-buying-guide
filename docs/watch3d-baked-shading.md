# Baked shading

Shade worked out ahead of time: how much of the room's light reaches each spot of a watch, dark between links, under the
bezel and where the crown meets the case. A program works it out once on a PC with a graphics card, the result is a few
files in the repo, and drawing it costs a phone next to nothing. Off unless the address says `?baked=1`; with it off
nothing of it is fetched and no picture changes.

## To bake a watch

    node tools/bake.mjs <watch id> ...      # or --all; on the shared PC through watch3d-render

Build the watch, look at it, bake it last, and commit what it writes: `site/watch3d/baked/<id>.json` and the folder beside
it (what the page loads) and `tools/bake/shapes/<id>.json` (what the check compares with). No network, no model. A watch
without a bake is shown as it always was.

- It refuses to run in software. It names the card it casts on, and stops when less than 4 GB of graphics memory is free.
- `--cpu` does the same sum in plain script: for a small part or a PC without a card, not for a whole watch.
- Leave the watch's files and the kit alone while it runs: a watch whose scripts changed meanwhile fails and is not written.
- `--dry` writes nothing, `--loud` says what it is at, `--only "<ref>|<strap>"` does one version and writes nothing,
  `--rays N` sets the rays for each corner (2,048).

`node tools/data.mjs --check` fails when a watch's shapes are no longer those of its bake, and names the command to run.
A hash of the watch's own scripts settles it at once when nothing was edited. When something was, the watch is built in
plain node (`tools/bake/node-page.mjs`), as it was when the bake was made, and each part's corners, area, middle and
spread are compared, so a new color or a comment asks for nothing. An edit of a kit file that every watch uses makes it build them all once, some minutes on a small
machine; `node tools/bake.mjs --check` does the same whenever you like.

## How it works

1. `tools/bake/page.js` builds each version in a headless browser with the watch's own `build()`, as the page does, and
   finds out what moves by trying: other hours and dates, and every part that can be pressed.
2. `tools/bake/tree.js` puts the triangles in a tree of boxes, and `tools/bake/rays.js` casts from eight spots round each
   corner with a WebGPU compute shader. A hit within 4 mm counts in full, and fades to nothing at 14 mm.
3. Where the shade along an edge is not what its two ends say, the edge is cut and the new corner is cast too, up to eight
   times over. The file says which edges, and the viewer makes the same cuts.
4. `site/watch3d/kit/baked.js` puts a number on each corner and dims the room's
   light and its reflection by it. A lamp's own light and highlights are never dimmed. Light that pale and golden
   surfaces throw back into their own corners is given back by a formula.

## Choices, and why

- **A number for each corner, not a picture for each part.** Many parts have no surface coordinates, and an unwrap would
  split corners along its seams, waste most of each picture and need a texture slot in every material. Cutting edges gives
  the fineness only where shade changes. A part that must keep its corners (coils, straps with a straight twin, copies
  of one link) is not cut.
- **Moving parts.** A hand, a rotor, a loose stone or a case that flips takes shade but casts none on what stands still:
  a hand's shade would stay behind on the dial. A bezel, crown or button that moves in its own place still casts.
- **Straps and bracelets** are baked in the loop they are modelled in. The wrist and hand views measure and bend the plain parts,
  as they do without it, and the cuts and numbers go on after (`off()` and `on()` in `kit/baked.js`). Each corner keeps its number: right where links meet each other, slightly off where the bend opens or closes a gap. The arm casts no shade.
- **Versions.** One bake for each shape, not for each version, and a part that many versions share is stored once.
- **With the sharper look** and with parts whose corners are painted dark already (`polishedAO`, `brushedAO`), the darker
  of the two counts, not both.
- **A part that does not fit is left plain.** Parts are known by name, counts, sums over their corners and place, never by
  order. Browsers round differently, so now and then a part comes out joined another way. It is then shaded by its own
  corners if it had few cuts, else shown without. `handle.baked` lists those in `without`. Over all 442 shapes Chromium lost none of some 23,400 parts and Firefox 216.
- **The files' format has a number** (`FORMAT` in `kit/baked-shape.js`). Raise it when the cutting or the file changes: the
  page then ignores older bakes, and the check asks for new ones.
- **A part a watch redraws as it runs** (hands that light themselves, a display) is not cut, so that it goes on changing.

## Limits

- Polished steel shows little of it: what one sees there is reflection, and only the reflection of the room is dimmed.
- Not in the compare view or the cards on Picks.
- It adds triangles, up to 140,000 corners a watch: the GMT-Master II draws 1.27 million a frame with it and 0.74 without, counting its shadow. On the PC that is 0.1 ms; no real phone has been measured.
- The least light that can be told apart is one step in 63; shade finer than about a quarter of a millimetre is not caught.
