# Audemars Piguet Royal Oak "Jumbo" Extra-Thin, ref. 16202ST.OO.1240ST.02

## Which watch
The steel 39 mm Royal Oak: blue "Petite Tapisserie" dial, calibre 7121 behind a glass back, integrated steel bracelet. Sources,
figures and how each was read are in `research/watch3d/royal-oak-jumbo.md`. Marks used here: [M] the maker's page, [P] press,
[R] read off a photograph, [E] estimated. The yellow gold 16202BA is the same build in another finish (`make.js`).

Ruled out: 16202ST.OO.1240ST.01, the 2022 anniversary version, the same watch with a "50 years" rotor; 15202ST, its
predecessor with calibre 2121; 15510ST, the 41 mm watch with a seconds hand.

Not found: a photograph of the back of a steel watch made since 2023, the lume glowing, the clasp's inside in close-up.

## What differs from the task
- Everything the task believed about this watch is right: reference, 39 by 8.1 mm, calibre 7121, glass back, Petite Tapisserie.
- The maker calls the dial colour "Bleu nuit, nuage 50".
- There is no seconds hand, so nothing on the front moves by the second.
- The slots of the bezel's screws lie square to the radius, not all one way: "aligned" means aligned with the bezel.
- The rotor is pink gold on the steel watch too. Since January 2023 every 16202 has the gold-coloured rotor with the AP
  monogram [P]; it was photographed on the titanium and white gold watches only.

## How it was built
Claude Opus 5.6 throughout. The lead measured the pictures, wrote `dims.js`, `band.js`, `finish.js` and `make.js`, and built
the dial, hands and back. Three helpers of the same model built the case with bezel and crown, the bracelet with its clasp,
and the movement. Cheaper helpers (Haiku) did the searches.

## What is modelled
- **Case:** the flat top that folds down into the lugs, brushed flanks with an upright edge under each side corner of the
  bezel, the polished bevel that widens towards the lugs, the notches for the bracelet's studs, the blasted underside, a
  slotted screw at each lug end, and the six-sided crown with AP on its boss.
- **Bezel:** the black gasket line, the octagon with shallow curved sides, eight mirror bevels, the brushed face, eight
  hexagonal white gold screws in their pockets, the flat crystal with its bright edge.
- **Dial:** 0.93 mm raised squares with fine rings turned on their tops and dots in the grooves between them, cut as real
  relief; applied batons and AP; print as outlines, not a picture; the sloped date frame; the mirror ring round the edge.
- **Hands:** two, each with a raised polished rim round a lume channel.
- **Back:** the brushed octagonal ring with a polished bevel, eight round screws, "Royal Oak" cut in, the glass.
- **Calibre 7121:** plate, striped bridge, jewels, winding wheels, barrel under its pink gold skeleton bridge, balance with
  hairspring and weights under its full bridge, and the openwork rotor. The dial side of the movement is not built.
- **Bracelet:** eight links on each half, counted on a side photograph, tapering from 25.5 to 15.6 mm, two studs at every
  joint, screws in the flanks of the last two links at 12 and the last one at 6, 1240 cut inside the first link.
- **Clasp:** two blocks meeting at a seam, the AP badge, two pushers, the frame and folded blades inside.

## Wording on the watch
- Dial: AUDEMARS PIGUET / AUTOMATIC printed, AP applied, SWISS and MADE either side of the baton at 6.
- Crown and clasp badge: AP. Inside of the bracelet's first link: 1240. Inside of the clasp's blade: AUDEMARS PIGUET.
- Case back: "Royal Oak" at 12. Movement: AUDEMARS PIGUET on the bridge and on the rotor, AP on the rotor, THIRTY-THREE (33)
  JEWELS, SWISS MADE, 7121.
- All of it is drawn for this model (`ap-letters.js`, `movement-glyphs.js`, `engraving.js`), from photographs of the watch. An
  earlier version, still in this branch's history, took the name and the AP from a downloaded logo file and the small dial
  lines from a font; the playbook allows neither, so both were drawn again.
- Left plain: the serial number engraved on the back at 6 and the one on the movement. Each belongs to one owner's watch, and
  any number here would be invented.

## Straps
Sold on this bracelet only; no strap list.

## Behaviour
Hour and minute hands from the clock; the date at 3 shows today. The bezel and the crown are fixed: nothing can be pressed.
Behind the glass the balance swings at 4 Hz [M] and the rotor sways.

## Lume
| Part | Material | Colour by day | By night | Strength | Source |
|---|---|---|---|---|---|
| Hour and minute hands, a channel in each | Super-LumiNova | white #f2f3ee | green #8dffa8 | 0.8 | material [P], day colour [R], night colour [E] |
| Twelve applied batons (a pair at 12, none at 3) | the same | the same | the same | 0.8 | the same |

Nothing else glows: not the print, the monogram, the date or the minute marks.

## Tricks, stated
- **Polished metal mirrors a light room of its own** (`ROOM` in `finish.js`), written so that the bezel's bevels towards 12,
  3, 6 and 9 are white and the four between them dark, as in the maker's front picture. The room stands still while the
  watch turns, so the bevels change over.
- **A third of that room stays in every light** (`SHARE` in `finish.js`). In the site's display-case light, small lamps in
  a dark case, a whole bevel went black between two lamps. The share is put out at night.
- **The dial has a light room of its own too** (`dial.js`), so its two light wedges lie where the maker's picture has them.
- **The dial, its print and the date take under a third of the lamps' direct glare** (`calm` in `dial.js`). At one tipped
  angle the key lamp whitened the whole dial, names and date too.
- **The sapphire throws back a fifth of what the kit's does** (`GLASS` in `bezel.js`, 0.04 against 0.2). The real one is
  glareproofed [M]; at the kit's figure this flat glass mirrored a whole lamp over the dial at that same angle.
- **The brushing is drawn 1.7 times closer than the kit's, and half as deep** (`finish.js`). At the kit's size it showed hard
  black and white lines from near, where the maker's is a close, soft satin.
- **The batons and the AP throw a painted shadow** on the dial, falling towards half past four, and the AP's flat face is
  shaded as if slightly crowned (`appliedShade` in `dial.js`). Without both, the gold watch's AP could not be told from the
  gold behind it. The shadow does not move with the light.
- **The ghost of the minute marks in the ring round the dial is drawn**, not reflected.
- **The studs bend.** On the real watch they are stiff and stand about 0.25 mm proud where the band curves. Here they follow
  the two links they join, so the band reads as one smooth sheet.
- **The bezel's sides and bevels are built from flat pieces with a curved face's shading**; no shading crosses an edge.
- **Shadows inside the movement are painted.** No lamp throws any there, and without them the bridges float.
- **The engraving on the back is a drawn groove**, not cut into the ring's shape.
- **The balance and hairspring are clean shapes that swing**; the escapement does not drive them.

## Light
No `about.light`. `about.views` moves the Side view 2 mm lower.

## Estimates
- **Heights inside the head.** 8.1 mm over all [M] and the 3.2 mm movement [M] are held; dial, hands and glass thickness
  are fitted between them. The outer heights are read off the maker's side picture of the gold watch.
- **The bracelet's width at the clasp** (15.6), and how the bracelet hangs: 62 wide and 47 high over all, no joint turning
  more than 18 degrees.
- **Heights of the movement's parts**, from how they shade and cover each other in slanted pictures.
- **The clasp's inside:** depth of the badge's letters, the blades' thickness.
- **The angles of the case back's and lugs' screw slots**, which are chance on the real watch.
- **1240 inside the first link:** read on a photograph of the gold watch only.
- **The night colour,** as above.

## Known faults
- **On the tapered links the band's outer line has a ripple of 0.15 mm** (`checkBand` allows 0.10). The same links at one
  even thickness pass, so this is the taper and not a step.
- **The first link stands 0.03 mm from the lug's end.** The two do not touch.
- **Parts hidden under the bridges are left out,** so 33 jewels cannot be counted.

## Not done
- The clasp does not open and the crown does not pull out.

## Front proportions
Half widths of the outline, mm from the middle, read off the maker's front picture (`steel-front-ap-2.jpg`, 18.65 pixels
per mm) and off this model's Front view (21.28). "Up" is towards 12.

| Height | Maker, left and right | Model, left and right | Widest difference |
|---|---|---|---|
| 0 (right: end of the crown) | 19.56, 23.06 | 19.55, 22.79 | 1.2% |
| 9 up | 18.06, 18.08 | 17.86, 17.81 | 1.5% |
| 15 up | 15.70, 15.66 | 15.65, 15.60 | 0.4% |
| 22 up (lugs) | 13.40, 13.31 | 13.30, 13.25 | 0.7% |
| 9 down | 18.22, 18.24 | 17.95, 17.90 | 1.9% |
| 15 down | 15.86, 15.88 | 15.70, 15.70 | 1.1% |
| 22 down (lugs) | 13.77, 13.79 | 13.39, 13.35 | 3.2% |

The maker's watch is wider at the bottom than at the top, by up to 0.4 mm: its camera stood a little below the middle.
Against the mean of the two ends the model is within 2% everywhere. The model is the same at both ends.
Brushed bezel, middle tone: maker 205, model 207 in the display-case light and 166 in the classic studio.

## Measures
22 source files, about 3,200 lines. 335,579 triangles and 104 draw calls with the shadow pass, 77 geometries, 19 textures.
Triangles by part, before the shadow pass:

| Part | Triangles | Part | Triangles |
|---|---|---|---|
| dial | 76,237 | bezel | 10,608 |
| movement and rotor | 76,642 | clasp | 9,310 |
| bracelet | 50,498 | back | 5,266 |
| case and crown | 12,694 | hands | 2,600 |

## Checks run on the finished watch
On the graphics card (GeForce RTX 5090) in the original light, unless it says otherwise.

| Check | Result |
|---|---|
| Six views, strict | exit 0, no warnings; no polished face is black |
| The same at night | exit 0, no warnings; only hands and batons glow |
| Close-ups (cameras below) | exit 0, no warnings |
| Display-case light, the light readers see: six views, strict | exit 0, no warnings; bevels flash, no polished face is black |
| On the wrist: the four camera stops, a 160 mm wrist, and dusk | looked at; no messages; the links in sight keep their length, and only hands and batons glow |
| GMT-Master II, six views | unchanged: 736,705 triangles, 253 draw calls |
| `checkDims()` | no failures, and seen to fail: 37 of the 109 figures trip a check when moved 0.6 mm |
| `tools/watch3d-loopcheck.mjs` | PASS; with three links a half it fails, as it should |
| `tools/data.mjs --check`, `tools/embeds.mjs --check` | both pass |
| Live page, worked with real pointer events in the display-case light | opens in 1.4 s; clock and date right; the six views, a drag, zoom, night and the wrist view all answer; no console messages |
| Flat still | baked on the software renderer, this watch only |

Close-up cameras (`az,el,dist,x,y,z`): dial `0,0,45,0,3,4`; bezel `28,25,55,11,11,6`; crown `70,8,50,20,0,3`; lug
`35,35,55,12,-20,2`; links `15,-50,62,0,-27,-8`; tilted `35,-35,55,3,-3,4`; movement `208,18,62,0,0,0`; rotor
`205,-20,52,2,-6,0`; badge `180,-8,48,0,0,-38`.

## Not checked
- Frame rate, a phone, and any browser but Chromium.
- The real watch: everything here is from pictures.
