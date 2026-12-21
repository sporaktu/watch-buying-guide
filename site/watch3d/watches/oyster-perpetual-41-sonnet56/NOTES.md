# Rolex Oyster Perpetual 41, ref. 124300-0005 (Claude Sonnet 5.6 build)

Id `oyster-perpetual-41-sonnet56`, face slug `meadow-lacquer-baton`. Open with `?dial=meadow-lacquer-baton&full=1`.

## Which watch

Rolex Oyster Perpetual 41 in Oystersteel, green glossy lacquer dial, reference 124300-0005, confirmed on the
dealer's page for M124300-0005. In 2025 the line was renumbered to 134300 with a matte dark green dial and an
11.6 mm case; this build is the earlier 124300.

Sources and every figure with its mark are in `research/watch3d/oyster-perpetual-41-sonnet56.md`. rolex.com answered
HTTP 403, so no maker page was read: the facts come from an authorised dealer (Gassan) and the watch press
(Monochrome Watches, WatchReviewBlog). Not found or not fetched: a maker front picture of 2000 px or more, the case
back, a lume photograph, the clasp open or from above, a rehaut close-up, the lug-to-lug length, link sizes, clasp
size.

## What differs from the task

Nothing in the watch itself. In the process: after the first round of pictures the lead took the screenshots and
checks itself instead of handing each to a runner.

## How it was built

- Lead: Claude Sonnet 5.6, extra-high effort. Research review, dimensions, assembly, four look rounds, checks.
- Builders: seven Claude Sonnet 5.6 subagents at medium effort, run in parallel (case, bezel and crystal, dial,
  hands, case back, bracelet, clasp), 10 to 23 minutes each.
- Runners: three Claude Haiku 5.5 subagents (reference research, the GMT-Master II starting run, the first round
  of pictures).
- Outside help: the lead consulted a stronger reviewer model once, before the build (15:12 EST), and followed its
  measurement plan and its order for the first gates. The playbook does not mention it.
- Time: started 2026-12-21 15:09 EST. Parts committed about 16:04; pictures and checks after that.

## What is modelled

- Case: smooth lug-to-case profile, brushed tops, polished flanks and bevels, screw-down crown with 22 teeth and the
  coronet over one short bar.
- Bezel: a domed, mirror-polished ring, 0.136 of the dial diameter wide, and a sapphire crystal.
- Rehaut: polished steel with ROLEX repeated and the coronet at 12.
- Dial: gloss green lacquer, applied white-gold batons (doubled at 3, 6 and 9), applied coronet, printed minute track
  and wording.
- Hands: two white-gold batons with lume inserts and a needle seconds hand.
- Case back: plain brushed centre, fluted edge.
- Bracelet: Oyster three-row, ten links between the case and the clasp, curved tops, screws on the three removable
  links by the clasp, tapering from 21 to 16 mm.
- Clasp: Oysterclasp cover with an applied coronet, shown closed.

## Wording on the watch

Coronet at 12, ROLEX, OYSTER PERPETUAL, SUPERLATIVE CHRONOMETER, OFFICIALLY CERTIFIED, SWISS, coronet, MADE; on the
rehaut ROLEX repeated with the coronet at 12; a coronet on the crown and on the clasp. The back carries no wording.

## Straps

The Oyster bracelet only, as this reference is sold.

## Behaviour

Shows the reader's local time; the seconds hand moves in eight steps a second. No date, no extra hands, nothing to
press, the bezel does not turn.

## Lume

| Part | Material | Colour | Strength | Source |
| --- | --- | --- | --- | --- |
| Hour markers | `M.lume` (made neutral white by day) | `#3a8cff` | 1 | Chromalight blue, colour as the site's Explorer; no glow photograph of this watch found |
| Hour and minute hand inserts | `M.lume` | `#3a8cff` | 1 | as above |

The seconds hand and the coronets do not glow.

## Tricks, stated

- `brightSteel` (`finish.js`) scales the studio's reflection on some steel, because faces turned to the dim studio
  walls read near-black: case flanks, bevels and crown face 2.1, bracelet flanks and screws 1.9, bezel 1.6, rehaut
  1.55.
- The rehaut lettering is a canvas texture in frosted grey on polished steel, not cut geometry. The dial printing
  is a canvas texture.
- Each bracelet link's top is made for its own two joints, so the run reads as one curve.
- The crystal has a faint glint on its chamfer to suggest the edge.
- The dial lacquer reflects at a fifth of the physical strength (`specularIntensity: 0.2`). At full strength the
  softbox turned the whole dial pale mint from one three-quarter angle.
- The rehaut's lettering canvases are kept in main memory (`willReadFrequently`). Without that, about one first
  frame in three showed no rehaut in headless Chrome, which left a hole in the share preview. The cause was not
  found; 16 first frames in 16 had the rehaut after the change.
- The fillers inside the bracelet joints are painted mid grey, lighter than a real gap's shadow, so that the run
  reads as one band of metal.
- The end link's inner end runs under the case rim, which hides it.
- The hand facets' normals are tilted more than the metal's real slope, so that one half of a hand always reads
  light and the other darker.

## Light

`about.light` unchanged.

## Estimates

- Case heights (back −2.8, mid-case −0.2 to 5.5, bezel 5.75 to 7.8, crystal top 8.9 mm): read off a perspective side
  picture, about ±0.5 mm. Total thickness is the published 11.7 mm.
- Lug-to-lug 47.9 mm is derived from a picture; not published. About ±0.5 mm.
- Bracelet taper to 16 mm, centre row width, clasp size 16.4 × 32.7 mm: estimated from pictures, about ±1 mm.
- Hand widths, crown size, screw head size: from pictures, about ±0.2 mm.

## Proportions checked

Our front, shot from 500 mm, against the dealer's front picture, matched on the green dial's diameter: width across
the crown within 0.5%, across the lug tips within 1.6%, bracelet above and below the case within 3.6% (some of that
is perspective, as the bracelet falls away from the camera). `checkDims()` holds the bezel ring ratio to 0.136 ±0.004.

## Known faults

- The case flanks read as a flatter grey than the pale and dark bands of the real polished flank.
- The rehaut lettering shows more strongly from the front than on the real watch, where it is barely visible.
- The bezel's dark reflection band is weaker than in the dealer pictures, and the line between bezel and case is faint.
- A faint teal arc shows in the crystal in the three-quarter view.
- The clasp coronet reads darker than the real one.
- Seen through the bracelet in a three-quarter view from below, the inside of the clasp reads as a pale cream
  ladder of bars.
- The case back was built without a picture of the real one.

## Not done

The rehaut serial at 6 o'clock (not shown in any reference, so not invented). The clasp does not open.

## Measures

- 2,521 lines of code in 12 files.
- Over one budget: the rehaut's three lettering canvases are 8192 × 160, wider than the playbook's 4096. A device
  capped at 4096 would have three.js shrink them. 4096 was not tried.
- 297,936 triangles, 92 draw calls, 55 geometries, 11 textures by day (56 and 20 at night).
- By part: bracelet 67,268, clasp 21,856, case 18,348; bezel, dial, hands and back together 190,464 (they do not
  report their own counts).

## Checks run

Renderer: ANGLE (NVIDIA GeForce RTX 5090, OpenGL ES 3.2), 1440 × 900 window at scale 2, clock 10:08:30.

- `checkDims()`: all checks hold. Seen to fail on a changed bezel figure during the foundation.
- `tools/watch3d-loopcheck.mjs`: pass; seen to fail with `segments=3`.
- Six views by day and at night, and sixteen close-ups (dial, both wording blocks, coronet at 12, rehaut, hands,
  bezel edge, crystal edge, crown, lug root, profile, end link, clasp inside and front, case back, underside):
  no warnings.
- The benchmark's ten op41 views (`tools/benchmark.mjs`): no messages, loaded after 0.7 s.
- `tools/watch3d-console.mjs`: pass, no messages, watch showing after about 1.1 s.
- Live clock against the machine clock: hands match.
- Under real mouse events: a drag turns the watch, and reset, both zoom buttons and night view respond, with no
  console messages. All six entries of the view list change the picture.
- Close-ups under the lower lugs: two grey squares under the end link were found this way and removed.
- GMT-Master II six views: 736,705 triangles and 253 draw calls, and the same pictures before and after.

## Not checked

A real phone, Safari, a low-end graphics card, frame rate, the reduced-motion setting, and printed wording against a
maker picture of 2000 px or more.
