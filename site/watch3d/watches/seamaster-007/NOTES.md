# Omega Seamaster Diver 300M 007 Edition, ref. 210.90.42.20.01.001: notes on the 3D model

A Claude Opus 5.6 build on branch `sporaktu/omega-nttd`, started 2026-12-21 20:30 EST. Research and every source:
`research/watch3d/seamaster-007.md`. The dial it belongs to is "Tropical brown diver"
(`?dial=tropical-brown-diver&full=1`).

## Which watch

- **210.90.42.20.01.001**, the titanium 007 Edition made for *No Time To Die*, on the titanium mesh. The same head on the
  striped NATO strap is 210.92.42.20.01.001. Omega's own page was open and gives the reference, the sizes and the metals.
- It is not a limited edition, and it has no date and no waves on the dial, unlike the standard Diver 300M.

## What differs from the task

- The task had the watch right: reference, 42 mm grade 2 titanium, brown aluminium dial and bezel ring, broad arrow,
  domed sapphire, helium valve at 10, no date, closed titanium back, mesh with its own adjustable clasp.
- More exact than the task: Omega gives 13.48 thick (reviews say 13), 49.6 from lug to lug and 20 between the lugs. The
  lume glows in two colours, blue with a green minute hand and bezel pip.
- The back is closed, so no movement is built.

## How it was built

- The lead (Claude Opus 5.6) wrote the research file, `dims.js` (every shared size), `band.js` (the mesh as numbers),
  `finish.js` (this watch's materials), `index.js` and `logo.js` (the Omega sign, traced on Omega's dial print), and built
  the mesh in `bracelet.js` and the clasp in `clasp.js`. Three agents on the same model built the rest at the same time:
  `case.js`; `dial.js` with `hands.js`; `bezel.js` with `back.js`. Cheaper agents did the searches and the pictures' index.
- The work stopped from 20:49 to 00:03 because the computer overheated.
- Nothing in `site/watch3d/kit/` or `tools/` was changed.

## The mesh, and what it costs

- A Milanese mesh is a row of flattened wire spirals, each screwed into the last and then ground flat on both faces. The
  ovals one sees are the cuts. The model does the same: `coilGeo()` in `bracelet.js` makes one spiral as a tube and cuts it
  with the two grinding planes where they meet it, so the ovals, their lean and their half-step offset come from the weave
  and are not drawn. There is no picture of mesh anywhere.
- `band.js` hangs 134 coils, each a rigid row 1.22 long, on the drape. The kit's loop check sees every coil as a link.
- What keeps it affordable: all coils are one shape, drawn by instancing (three more shapes go round the eyelets), narrowed
  across as the band tapers, with every other coil turned half a turn. Only the visible part of the wire is made, about
  1,970 triangles a coil. A black core in the middle of the weave stops daylight and casts the shadow for all of them, so
  the wire is not drawn a second time for the shadow. The whole bracelet is 273,400 triangles.
- The two halves are solved one by one, because the long 6 o'clock half runs in under the clasp's cover nearer the wrist.
  Its free end lies against the wrist inside the folding blade, as in the photographs.

## Straps

Only the titanium mesh. The NATO version is another reference and is not built.
