# The display-case light, for watch builders

The light every 3D watch is shown in, on every page, without doing anything: many small, very bright lamps in a dark
room, so polished facets flash as the watch turns. There is no control for it. The studio's broad light that came before
is reached only by address, with `?light=classic`. The code is `site/watch3d/kit/display.js`; why it is built as it is,
with the measurements, is in `docs/watch3d-lessons.md`, section 4.

This belongs in `docs/watch3d-playbook.md`. It is here because the playbook is frozen with the benchmark's brief: move it
there when the next benchmark version is made.

## What to do

1. Tune your watch in the classic light, as the playbook says. Its commands need no change: the tools ask for that light
   themselves (see below).
2. Then shoot the six views in the case, which is what readers will see:
   `tools/watch3d-shots.sh --scale 2 --query light=case $BASE $SLUG "$OUT/case"`.
3. Look for a dial you cannot read, a faceted hand or marker that stays grey, and a stone that does not glint. The tag
   below mends the last two.

## The sparkle tag

The stage gives material below roughness 0.2 the sharp lamps, which flash, and everything rougher a blurred copy, so
brushed faces stay calm. Tag a material only where that rule picks wrongly, and before cloning it:

| `material.userData.sparkle` | For |
|---|---|
| `{ room: 'sharp' }` | Faceted hands and markers made at roughness 0.2 or more |
| `{ room: 'soft' }` | A part that glitters and should not |
| `{ strength: 1 }` | How much of the lamps' light it reflects: polished metal is 1, brushed 0.56, lacquer and ceramic 0.55, clear crystal 0.04 |
| `{ gem: true }` | A cut stone: glints and colour from inside it. A mesh named `diamond` or `diamonds` needs no tag |

A watch with a reflection room of its own (`envMap`) needs nothing: the case replaces it and puts it back.

## Watches that would gain from a tag

None has been changed.

| Watch | Tag | What it does |
|---|---|---|
| `jlc-master-control-chronometre-date` | `room: 'sharp'` on "applied rhodium" and "hand rhodium" (roughness 0.25 and 0.20) | The faceted markers and hands flash instead of staying grey. Tried in the browser: a clear gain |
| `oyster-perpetual-41-sonnet` | `room: 'sharp'` on the "hour steel" material (0.22) | The hands' bevels flash. Tried in the browser: a clear gain |

## Address

| In the address | What it does |
|---|---|
| nothing | The display case |
| `?light=classic` | The studio's light, for as long as that page is open. The addresses the page writes, and its Copy link button, keep it when the watch, view, strap or night changes. The Benchmarks page takes it too |
| `?display=1` | Nothing. It asked for the case while the case was a choice, and old links have it |
| `?display=low` | The case without its glare, for a weak machine. The page also drops the glare by itself when most frames take longer than 28 ms |

A page that mounts the stage itself passes `light: 'classic'` to `mount()`.

## Night

Night looks the same whichever light the day has: it is the studio gone dark. From the case, the lamps fade out over a
second and the rooms change over at full dark; in the morning the case comes back the same way.

## Which light the tools use

Every picture, benchmark run and share picture before 21 December 2026 was made and judged in the classic light. So that new
ones can be compared with them, these ask for it themselves:

| Tool | How |
|---|---|
| `tools/watch3d-shots.sh`, and so the strict runs and the comparison with the GMT-Master II | adds `light=classic` to every address |
| `tools/watch3d-closeup.mjs`, `tools/watch3d-console.mjs` | add `light=classic` to the address given |
| `tools/benchmark.mjs shots` | the address and `mount()` |
| `tools/embeds.mjs`, the share pictures | `mount()` |

The first three leave an address alone that names a light: `light=case` shoots what readers see. The flat dial and its
stills (`tools/flat-stills.mjs`) have a copy of the studio of their own, in `site/watch3d/flat.js`, and never had the case.
