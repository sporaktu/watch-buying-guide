# The display-case light, for watch builders

A second light every 3D watch gets without doing anything: many small, very bright lamps in a dark room, so polished
facets flash as the watch turns. The four-pointed star button, the D key, or `?display=1`. The code is
`site/watch3d/kit/display.js`; why it is built as it is, with the measurements, is in `docs/watch3d-lessons.md`, section 4.

This belongs in `docs/watch3d-playbook.md`. It is here because the playbook is frozen with the benchmark's brief: move it
there when the next benchmark version is made.

## What to do

1. Tune your watch in the ordinary light, as before. The case changes nothing there.
2. Shoot the six views in the case: `tools/watch3d-shots.sh --scale 2 --query display=1 $BASE $SLUG "$OUT/case"`.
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

`?display=1` opens the case. `?display=low` opens it without the glare, for a weak machine. Night wins when both are
asked for. The page also drops the glare by itself when most frames take longer than 28 ms.
