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
- Fix round 1 (same day, from about 18:05 EST): the lead alone, no subagents, no outside review. Six review items:
  polished domed bezel, finer rehaut engraving, slimmer capsule links, white-gold hands, continuous polished flanks
  and lugs, the green arc in the crystal. Also lengthened the lugs (see Proportions checked).

## What is modelled

- Case: smooth lug-to-case profile, brushed tops, polished flanks and bevels, screw-down crown with 22 teeth and the
  coronet over one short bar.
- Bezel: a domed, mirror-polished ring, 0.136 of the dial diameter wide, and a sapphire crystal.
- Rehaut: polished steel with ROLEX repeated and the coronet at 12.
- Dial: gloss green lacquer, applied white-gold batons (doubled at 3, 6 and 9), applied coronet, printed minute track
  and wording.
- Hands: two polished white-gold batons with lume inserts and a needle seconds hand.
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

- Mirror-polished steel (bezel, hands, case flanks, bracelet flanks and screws, clasp knuckles) reflects the watch's
  own painted rooms (`tent.js`), not the site's studio: a studio tent of pale and dark bands, which is what gives the
  dealer's polished steel its look. The studio's walls are too dim for it. `brightSteel` (`finish.js`) still scales
  the studio's reflection on the crown face (2.1) and the rehaut (1.55).
- The bezel's lower-left black card is kept well off the dial's axis. Where it reached the axis, the three-quarter
  view mirrored it in the crest of the dome and drew a black ring between the bezel and the rehaut. The price: seen
  face on, the lower-left crescent is narrower and nearer the rim than on the maker's front.
- The case flanks' painted room fades from a bright line below the dark band to mid grey, so that the flank shades
  across its curve instead of reading as a white strip.
- The rehaut lettering is a canvas texture in frosted grey on polished steel, not cut geometry. The dial printing
  is a canvas texture.
- Each bracelet link's top is made for its own two joints, so the run reads as one curve.
- The crystal has a very faint glint on its chamfer to suggest the edge (`specularIntensity` 0.008; at higher values
  it read as a green arc over the dial).
- The outer bracelet links are drawn as capsules with both ends rounded, a small notch between them, and their sides
  reflect a soft room, so that the side view reads pale and even as the dealer's does.
- The dial lacquer reflects at a twenty-fifth of the physical strength (`specularIntensity: 0.04`, roughness raised
  2.5 times) and the crystal's flat faces at 0.012 and 0.008. Stronger, the studio's softbox turned the dial pale
  from the 6 o'clock side. At 21 headings along the slow turn the middle dial pixel stays between (0, 106, 56) and
  (9, 109, 61) of 255.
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
- Lug-to-lug 48.8 mm is derived from pictures; not published. About ±0.5 mm (the dealer front gives 48.7, the press
  photo 48.3; the first build had 47.9).
- Bracelet link thickness 2.8 mm, from the dealer's side picture.
- Bracelet taper to 16 mm, centre row width, clasp size 16.4 × 32.7 mm: estimated from pictures, about ±1 mm.
- Hand widths, crown size, screw head size: from pictures, about ±0.2 mm.

## Proportions checked

Our front, shot from 500 mm, against the dealer's front picture (an 800 px wide render), matched on the green dial's
diameter, edges found by the same rule on both:

- width across the crown: 0.6% under;
- bracelet above the case: level; below the case: 1.5% under;
- lug to lug over case width: 1.2 to 1.8% under (which edge threshold is used moves it);
- width across the lugs near their tips, at the same height from the dial's centre: 1.0% over above, 2.1% under
  below. The dealer's picture has its two pairs of lug tips about 6 px (0.7 mm) low of the dial's centre, which ours
  does not, so the lower row crosses our lug nearer its tip. The lugs are drawn about 0.4 mm a side wider near the
  tips than the fit to the press photo, to split that difference.
- Bezel ring over visible dial diameter as it reads in pictures: dealer 0.138, ours 0.141. `checkDims()` holds the
  drawn ratio to 0.136 ±0.004.

The first build's notes said "across the lug tips within 1.6%". With this edge rule its lug to lug was about 3% under.

## Known faults

- The reflections on the bezel and flanks come from painted rooms, so they are smoother and, seen close up from the
  side, show blobs and hard black that a photograph would not.
- At some headings of the slow turn the bezel still mirrors its black card as a broad black patch, with a dark line
  on the rehaut side. The page's three-quarter view does not show it.
- One side of the seconds hand reads near black from some close angles.
- The clasp coronet reads darker than the real one.
- Seen from the 6 o'clock side below (the benchmark's three-quarter view), the rehaut reads plain white with its
  lettering faint.
- The share preview does not bake the same every time: 2 of 6 bakes in fix round 2 drew the watch with parts
  missing (the rehaut once, parts of two hands once). The committed one was checked by eye. The preview committed
  in the first build and round 1 had the two hands broken.
- The inside of the clasp, seen through the bracelet in three-quarter views, reads as a pale cream ladder of flat
  bars with hard dark gaps, not as machined parts.
- The case back was built without a picture of the real one.
- Side on, scaled to the same lug to lug, the case back shows more below the case and the bezel reads lower than on
  the dealer's side photo (some of this may be our camera's perspective).

## Not done

The rehaut serial at 6 o'clock (not shown in any reference, so not invented). The clasp does not open.

## Measures

- 2,697 lines of code in 13 files.
- Over one budget: the rehaut's three lettering canvases are 8192 × 160, wider than the playbook's 4096. A device
  capped at 4096 would have three.js shrink them. 4096 was not tried.
- 298,512 triangles, 94 draw calls, 56 geometries, 14 textures by day (57 and 23 at night).
- By part: bracelet 67,324, clasp 21,856, case 18,580; bezel, dial, hands and back together 190,752 (they do not
  report their own counts).

## Checks run

Renderer: ANGLE (NVIDIA GeForce RTX 5090, OpenGL ES 3.2), 1440 × 900 window at scale 2, clock 10:08:30.

- `checkDims()`: all checks hold. Seen to fail on a changed bezel figure during the foundation.
- `tools/watch3d-loopcheck.mjs`: pass; seen to fail with `segments=3`.
- Six views by day and at night, and sixteen close-ups (dial, both wording blocks, coronet at 12, rehaut, hands,
  bezel edge, crystal edge, crown, lug root, profile, end link, clasp inside and front, case back, underside):
  no warnings.
- The benchmark's ten op41 views (`tools/benchmark.mjs`): no messages, loaded after 1.5 s in fix round 1 with other
  builds running on the machine (0.7 s in the first build, 1.3 s in fix round 2).
- `tools/watch3d-console.mjs`: pass with and without `&gl=0`, no messages, watch showing after about 1.6 s.
- Live clock against the machine clock: hands match.
- Under real mouse events: a drag turns the watch, and reset, both zoom buttons and night view respond, with no
  console messages. All six entries of the view list change the picture.
- Close-ups under the lower lugs: two grey squares under the end link were found this way and removed.
- GMT-Master II six views: 736,705 triangles and 253 draw calls, and the same pictures before and after.

## Not checked

A real phone, Safari, a low-end graphics card, frame rate, the reduced-motion setting, and printed wording against a
maker picture of 2000 px or more.
