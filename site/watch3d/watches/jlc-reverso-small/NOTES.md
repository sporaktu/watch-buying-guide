# Jaeger-LeCoultre Reverso Classic Small Monoface: notes on the 3D model

Built 24 and 25 December 2026 by Claude Opus 5.6. Sources, measurements and what could not be found are in
`research/watch3d/jlc-reverso-small.md`; every shared figure is in `dims.js`, `flip.js`, `band.js` and `links.js` with its mark.

Open it with `?dial=jaeger-lecoultre-reverso-classic-small&full=1`; another version with `&ref=Q2608142`. `&flip=0.5` shows the case turned
half over, `&flip=1` seated with its plain back up.

## Which watch

The small Reverso Classic Monoface as the maker lists it in the United States at the end of 2026: 35.78 mm from lug to lug, 21 mm wide, 7.4 mm
thick, 3 bar. Five references: Q2608442 (steel, hand-wound, blue alligator strap, folding buckle), Q2608142 (steel, hand-wound, steel bracelet),
Q2618541 (steel, quartz, taupe alligator strap, pin buckle), Q2618141 (steel, quartz, steel bracelet), Q2602542 (pink gold, hand-wound, black
alligator strap, pin buckle). The maker also sells seven other straps for it; each is a version on the quartz Q2618541. Twelve versions in all.
The model opens on Q2608442.

## What differs from the task

- "Quartz or hand-wound": both are sold, and they do not look alike. The hand-wound watches have a centre of rays and an emblem set on the dial, the
  quartz ones a plain grained centre and a printed grey emblem. Their bracelets differ too: crisp cut corners against soft cushions.
- The small Duetto has a real second dial, but every current one carries diamonds, so none is here. There is no small Duoface.
- The maker lists a smaller Monoface Origin (32.5 by 16.3 mm, Q3878520 and Q3878120). It is another watch and is not here.
- The strap on the hand-wound steel watch closes with a folding buckle, the others with a pin buckle.

## What is modelled

- **The case that turns over** (`case.js`, `crown.js`, `crystal.js`): one body, alike front and back, with a round nose along a fine dark seam; three
  polished ridges and three sandblasted grooves at each end, running round over the sides; the window with its sandblasted slope; straight-brushed
  end faces with a sprung ball and two small holes; a plain mirror back; a 28-tooth crown with the raised emblem, sitting in a shallow round seat.
- **The carriage** (`carriage.js`): the plate with its rows of overlapping perlage, brushed bevels, the sandblasted end walls with the groove the case
  hangs in, the sloping lug blocks with the slot for the strap, and the brushed outside with its engravings.
- **The flip** (`flip.js`): the case slides 9.2 mm towards 3 o'clock, turns half a turn about a line on its 9 o'clock side with the crown rising, and
  slides home with the crown at 9. The hinge was found by laying a camera over two of the maker's pictures, 56 and 138 degrees into the turn.
- **The dial** (`dial.js`) and **hands** (`hands.js`): a field brushed from 12 to 6 inside a ribbon of small ribs, a sunk railway track whose strokes
  lie along their minute's ray, twelve numerals drawn from the maker's picture, 72 pairs of rays (or the grained centre), two blued lances with their hubs.
- **The straps** (`strap.js`, `buckle.js`): alligator in seven colours and ostrich with its quill bumps, two lengths, stitching, holes, loops; a
  folding buckle and a pin buckle.
- **The bracelet** (`bracelet.js`, `links.js`, `clasp.js`): five rows of polished bricks in two dresses and a folding clasp under the links.

## Behaviour

- Tap or click the case, or press V with the watch focused, and it slides out, turns over and seats itself. Again, and it turns back. Pressed while
  it is moving it stops where it is, so the carriage can be looked at; the next press sends it on. A drag still turns the watch.
- With reduced motion, or with the clock frozen, it jumps from one side to the other.
- Two hands and nothing else. The minute hand creeps; there is no seconds hand and no date.

## Lume

None on the real watch, none here.

## Tricks, stated

- The brushing, the rays and the grain of the dial are drawn in its shader, not cut into its surface. The ribs of its edge are built and also drawn.
- Bright light on the dial is held back so that it does not wash out as the watch turns, and a hand's shadow is made softer than the page's lamp gives.
- Polished faces are given a least light, so none goes black in the display case. Undersides and joints are darkened by vertex colours.
- The case hangs on nothing while it turns: the studs run in their groove only as far as the eye can see.
- The bracelet's links are each bent as the band is where they hang, so the band runs smooth; real links are alike.
- A dark sheet lies along the bracelet's pins, so no daylight shows between its rows.

## Light

Unchanged.
