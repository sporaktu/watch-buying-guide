# The two lights of the watch-only view, for watch builders

The Scene menu has two lights by day: **Jewel box**, which opens first and is the display case described here, and **Real room**
(`?light=real`), described at the end.

The light every 3D watch is shown in, on every page, without doing anything: many small, very bright lamps in a dark
room, so polished facets flash as the watch turns. The studio's broad light that came before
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

## Under a domed crystal

The stage's own lamp, the one that throws the hands' shadows, goes through the crystal: a domed one leaves a soft grey crescent along the
side of the dial that faces the lamp, in both lights and in the comparison. It is the wrist's method (`docs/watch3d-wrist-view.md`, "The crystal as a lens"),
with one table for each watch, because that lamp never moves against it. The many small lamps and the room's windows add nothing: light that comes from all
sides fills in what each of them takes away. A flat crystal gets nothing, also one with a date magnifier. The classic light and the night have none, so the stills and the share pictures do not change.

The table is made after the first picture, in slices of five thousandths of a second, and the crescent fades in over half a second. With a pinned time it is there at once.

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
| nothing | The display case, called Jewel box in the Scene menu |
| `?light=real` | The real room, for every watch of the visit and for all the watches of a comparison. The page writes it when the reader chooses it |
| `?light=classic` | The studio's light, for as long as that page is open. The addresses the page writes, and its Copy link button, keep it when the watch, view, strap or night changes. The Benchmarks page takes it too |
| `?display=1` | Nothing. It asked for the case while the case was a choice, and old links have it |
| `?display=low` | The case without its glare, for a weak machine. The page also drops the glare by itself when most frames take longer than 28 ms |

A page that mounts the stage itself passes `light: 'classic'` or `light: 'real'` to `mount()`, and changes between the case and the real room with `handle.setLight('case' | 'real')`.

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

## The real room

One room for every watch: 4.4 by 6 by 2.4 m, with windows on two sides, a glazed door, rows of ceiling panels, a table, dark doors and a
floor. It is drawn in `site/watch3d/kit/real-room.js`. It is there for comparing: two watches in it differ by shape and finish, and by
nothing else. So a watch's own light on its case, bracelet, hands and markers comes off while it is in use, by one rule (`plain()`):

- Light written into a metal's shader, glow, floors, a room of its own, `about.light` and the strength in `userData.sparkle` are left out.
- Steel takes the kit's colour, also where a watch has it paler. Platinum and white gold keep theirs: they say so with `userData.alloy`.
  Hands and markers keep theirs too, because rhodium is paler than steel. Polished metal takes the kit's roughness. Brushed metal takes the kit's brushed
  steel with a narrower streak (0.4), so a lamp shows as a band across the grain.
- No metal gives back more light than reaches it, whatever strength it asks for.
- Kept: a colour that is painted by a shader (gold by its curve, blued hands), cut stones, lume, printing, dials and crystals.
- Fine ribs or grooves, where one flank mirrors the next, can say so with `userData.grooves` (0 to 1): that share of the room is evened out.
  The Tudor Royal's bezel ribs have 0.5, the only exception so far. A steel part inside the watch, which the rule leaves alone, asks for it with `userData.steel` (the Oyster
  Perpetual's inner wall).

A new watch needs nothing for it, if its metals are the kit's. Gold made with `golden()` is found by the numbers in its shader key. To
see it, open the watch with `?light=real` beside its photographs; to measure it, `node tools/light-survey.mjs <site-url> <out> <watch>
--views case,real`. On the wrist and at night neither light is used.
