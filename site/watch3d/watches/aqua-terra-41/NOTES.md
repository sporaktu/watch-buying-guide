# Omega Seamaster Aqua Terra 41, ref. 220.10.41.21.02.005: notes on the 3D model

A tribute model for a site that makes no money. Every shape is drawn in code; no picture, font file or outline of the
maker's is in it. Research, with the source of every figure: `research/watch3d/aqua-terra-41.md`.

## Which watch

Omega Seamaster Aqua Terra 150M Co-Axial Master Chronometer 41 mm, reference **220.10.41.21.02.005**: steel, silvery dial
with horizontal "teak" grooves, blackened hands and hour markers, orange seconds hand, "Seamaster" and 15, 30, 45 and 60 in
orange, date at 6, calibre 8900 behind sapphire, on the steel bracelet with a folding clasp. The owner named it by Omega's
page: https://www.omegawatches.com/en-us/watch-omega-seamaster-aqua-terra-150m-co-axial-master-chronometer-41-mm-22010412102005

## What differs from the task

- The task expected a silvery-white dial, a steel bracelet and calibre 8900 behind glass: all right. It did not say that the
  hands and markers are **blackened** and that the seconds hand, the script and the quarter numerals are **orange**.
- The bracelet is the **new** one (rounder links, screws, 2 mm taper, a longer clasp with 2 mm of travel) that Omega gave the
  teak dials without announcing it. Most press pictures of the Aqua Terra show the older one.
- The black lacquer sister watch has a polished flank and a framed date. This one's flank is brushed and its date is cut into
  the dial.

## How it was built

Built on 2026-12-21 by Claude Opus 5.6 following `docs/watch3d-playbook.md`. A lead agent chose the reference, measured the
pictures and wrote the foundation (`dims.js`, `band.js`, `emblem.js`, `finish.js`, `index.js`), the hands, the bezel and
crystal, the case back, the bracelet and the clasp. Three builder agents on the same model wrote `case.js`, `dial.js` and
`movement.js`. Cheaper agents did the web searches and the baseline pictures.

## What is modelled

- Case with its twisted lugs: a brushed flank that runs into the outside of the lug, a polished inner facet that begins as a
  thin line near 3 and 9 o'clock and widens to the tip, a crease between them, a bevelled end. Polished bezel, domed sapphire,
  brushed rehaut, conical ten-lobed crown with a raised omega on a matt end.
- Dial: ten wide grooves and the hairlines between them, stopping short of the print; a separate minute ring; the omega and
  wordmark applied; eleven applied markers with bevelled sides, brushed tops and inlaid lume; the date as a full disc that
  turns under the window.
- Hands with a brushed middle and polished bevels, lume inlaid; the seconds hand stepping seven times a second.
- Back: polished edge with sixteen matt scallops, brushed engraved ring, sapphire, and the calibre 8900 as separate parts:
  bridges with arabesque Geneva waves, blackened screws, jewels, two barrels, the balance under its full bridge, a hairspring,
  the co-axial escape wheel, the rotor on its bearing with red-filled engraving.
- Bracelet: seven links a half, each a capsule round at both ends about its screw, brushed outside and polished in the middle,
  with countersunk slotted screws on the links nearest the clasp; end links with a quick-release bar underneath.
- Clasp: brushed cover with sunk omega and OMEGA, a push button in each side, an end piece on each side of it, and underneath
  a short blade and a long ladder blade, hinged, with the post that locks them.

## Wording on the watch

- Dial: Ω, OMEGA, Seamaster, CO-AXIAL, MASTER CHRONOMETER, 60 05 10 15 20 25 30 35 40 45 50 55, SWISS MADE.
- Crown: Ω. Back ring: AQUA TERRA, 150m / 500ft. Lugs, underneath: Stainless Steel, and a round hallmark with an omega.
- Movement: Ω OMEGA MASTER CO-AXIAL 8900 on the rotor; SWISS, JEWELS, THIRTY-NINE, BARREL ONE, BARREL TWO, Si14 and OMEGA.
- Clasp: Ω and OMEGA on the cover; STAINLESS STEEL and an omega in a triangle over OMEGA on the short blade; L and S on the long
  blade (they face the short blade, so they are hidden when the clasp is shut, as on the watch).
- Left plain on purpose: serial numbers, the clasp's JIG and Z numbers (they belong to the one watch in the photograph), and a
  faint engraving under the balance that no picture shows whole.

## Straps

One: the steel bracelet it is sold on. Omega sells the same head on rubber and leather under other references.

## Behaviour

- Shows the reader's time and date. The seconds step at the movement's 25,200 beats an hour. The date changes at midnight.
- Seen from the back, the balance swings and the rotor hangs; pressing the back's glass spins the rotor. Only the glass takes a
  press, and only from outside with no link or clasp in front of it (`backGlass` in `index.js`). With the whole movement and back
  pressable, a drag begun on the dial went through it, spun the rotor and did not turn the watch.
- Frozen (`?time=`), nothing moves on its own.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Eleven hour markers, hour hand, minute arrow, seconds dart | `F.lume` | #18b4ee | 0.9 | Omega's dark picture of the sister 220.10.41.21.03.005 (2,152,207) and Fratello's of the black dial (1,210,230) |

The numerals, print, date and logo do not glow.

## Tricks, stated

- **The rotor's rest.** A real rotor hangs toward 6 and hides the balance. This one rests toward 1 o'clock (seen from the back)
  so that the balance and its bridge show.
- **The links are all a little different**: each is made for the turns of its own two joints, so the band is smooth. A real
  bracelet's links are alike.
- **Polished steel parts mirror small painted rooms** (`finish.js`): the case's and links' flanks a pale tent, the centre
  links and the clasp's blades a bright room with dark lines, the clasp's buttons a darker shop, the lugs a white ceiling
  with a dark place beside the viewer (the black reflection by the collar on Omega's front picture). In the kit's studio
  alone they went slate grey or black.
- **The clasp's blades are never burnt out** (`eased` in `finish.js`): they are wide flat mirrors, and in the display case a lamp
  filled them with plain white and hid the engraving.
- **Polished steel never goes black in the display case** (`cased` in `finish.js`). That light hangs its own dark room on every
  material, and a face turned from all its lamps went black from edge to edge: the centre links below 6 o'clock read 33 to 40
  of 255, the lugs' ends and undersides 33 to 51. The centre links, the links' flanks and the lugs now keep a floor of light
  there, on the centre links in the pattern of Omega's pictures (pale, one dark line near a seam). The same links now read about
  105 to 120. It switches on only in the display case: the classic light and the wrist view came out pixel for pixel as before.
- **The dial's lamps are held down** (`calm` in `finish.js`), so it keeps its silver as the watch turns.
- **The blackened hands and markers cannot mirror a lamp's box at full strength** (`ceiling` in `finish.js`): without that, the slope
  facing the lamp went white against the silver dial and the minute hand looked half as wide. They are also only about half
  metal, so their shaded sides stay the dark grey of Omega's picture and do not fall to pure black.
- The orange figures at 60, 15, 30 and 45 are drawn 0.108 thick, a little heavier than the black ones (0.088), to keep their colour at
  the Front view's distance.
- A plain dark ring stands where the real case holds the movement, so that nothing shows through round it.
- **The fine print is read one step sharper than the graphics card would choose** (`crisp`): from the Front view the script had
  gone salmon and the black lines grey.
- Crystal: two thin additive shells, no refraction.
- The rehaut's light is partly painted: darker at the dial and under 12, lighter at its top edge, as on Omega's front picture.
- The crystal throws back about a sixth of what the kit's does, for its two-sided coating: at the kit's strength it veiled the
  pale dial when tipped.
- The minute track, print, brushing and the movement's waves are painted textures; grooves, markers, logo, bridges, screws and
  engraved letters on the clasp cover are geometry.

## Light and views

`about.light` unchanged. The opening view is this watch's own (14 degrees round, 11 up): the kit's looks through the loop at the
wrist side of the closed clasp. The share picture is taken from one camera for every watch, 28 degrees round, and still shows it.

## Estimates

Every figure is marked in `dims.js`, `band.js` and the part files. These are the ones a reader could see, with how far off
they might be:

- How the 13.26 mm of thickness is shared between back, mid-case, bezel and crystal: read off two near side-on photographs
  of the older watch, within about 0.3 mm. The crystal's edge stands 0.3 proud of the bezel; its dome is a guess.
- The slope of the lugs' ends: 50 degrees, within about 5.
- **Links on each half: seven.** This is a bracelet sized to a wrist of about 17.5 cm, not one as sold: seven and seven
  closes the loop with the clasp level. No picture shows a whole half of the 41 mm bracelet. Omega's open-clasp picture
  shows six links with screws beyond the clasp's end piece before it is cut off, so a new one is longer. That the four
  nearest the case have no screws is taken from Fratello's photograph of the smaller size, whose links are shorter (its
  rotor reads 8800), so its count of 11 to 13 a half does not carry over.
- The links' thickness, 3.5 mm: worked out on Omega's open-clasp picture from the directions of a link's three edges (3.5 to 3.8),
  so perhaps 0.3 too thin.
- The clasp under its cover: both blades' lengths, heights and hinges when folded. No picture shows a closed clasp from the
  wrist side.
- The depth of the dial's grooves (0.065), the date disc (0.5 below the dial) and the applied logo's height (0.3).
- The movement: the step heights between bridges, the balance's radius (5.1) and four arms, the escape wheel's eight teeth, and
  everything near the rim on the balance side, which was drawn from a slanted picture.
- The collar between bezel and lugs (radius 20.0), the softness of the lugs' crease and the rounding of their edges.
- The date disc's figures: only the 26 was compared with a picture.

## Known faults

- In the studio light (`?light=classic`) the brushed outer links below the case go slate grey in the Front view, where Omega's
  picture shows them pale. It is how the kit's brushed steel mirrors the studio there, and it was not tuned around. In the
  display case, which is what readers see, they are pale.
- The case flank's brushing is a little coarser than Omega's.
- The shaded edges of the dial's grooves and the sides of the markers are darker and bluer than in Omega's picture.
- The movement: the waves have less contrast seen straight on, the jewels are flatter, the escape wheel shows more
  gold and the shock spring is thinner than on the real one. The rim lettering is Jost squeezed to width.
- In the frozen pictures the seconds hand stands over the date, so the 26 is half hidden.
- The dial's colour was matched to one picture of this reference; its changes with angle follow photographs of the watch in
  other light, so they are judged by eye.

## Not done

- The strap versions, the other dial colours and the 38 mm.
- The clasp does not open, the crown does not pull out, and the bracelet's quick release is modelled but does not work.
- The serial number on the movement's outer ring, the faint engraving under the balance, and the makers' marks inside the clasp
  other than STAINLESS STEEL and the triangle. No picture shows them clearly, or they belong to one single watch.

## Measures

- 558,559 triangles and 113 draw calls in the hero view (shadow pass included), 82 geometries, 28 textures. Shown 2.2 s
  after the page opened, on a GeForce RTX 5090.
- Front view against Omega's front picture, at one scale and from the same angle (7 degrees below straight on), measured by
  matching small patches of edges: the dial's scale is 1.002 across and 0.993 up. Logo, wordmark, print, date window and nine
  markers then sit within 0.15 mm of Omega's. The bezel's left and right edges are within 0.1 mm. The lugs' tips read 2.9%
  short, of which our nearer camera accounts for about 2.2% (the tips lie 6 mm lower than the dial).
- 41.00 across, 47.91 lug to lug, 13.26 thick, 20 between the lugs (`checkDims()` holds the model to Omega's four figures).

## Checks run on the finished watch

Window 1440 by 900 at scale 2, clock 10:08:30 on 26 November 2026, graphics card renderer unless said.

- `tools/watch3d-shots.sh`, strict: the six views, the same at night (`--query night=1`) and in the display case that readers
  see (`--query light=case`): exit 0, no warnings. The close-ups below: exit 0 each, no warnings, taken one at a time with
  `tools/watch3d-shot.mjs`, the program that script calls.
- All of these, the GMT-Master II and the page checks were run again on commit 4e19d435, after the display-case fix, the fix to
  what a press reaches, and the merge that brought the Snowflake and the Doxa. The next merge (HydroConquest, Navitimer) changed
  nothing in this watch, the kit, the tools or the page's own code.
- On the wrist (second round of that view): from the wearer's eye, 35 cm, above and the side, at dusk, and at 160 and 220 mm:
  looked at, no console messages. The W key puts it on and takes it off, and N there gives dusk, pressed on the real page.
- `checkDims()` holds; the loop check passes. Each was seen to fail (glass 0.5 too high; `segments=3`).
- The head and the clasp cut by planes in node: no part passes through another.
- Every surface drawn from 25 directions in node with both sides shown: nowhere does a face turned the wrong way lie outermost
  (it had found three: the clasp's engraved plate, the crown's neck and the gap round the movement).
- The flat still: `tools/flat-stills.mjs`, unchanged, zone Asia/Tokyo, software renderer, run on a scratch copy of the site
  that listed this watch and two controls (the Explorer and the Datejust 41), because a bake of every watch passed the machine's
  heat limit three times. Both controls came out byte for byte as committed. It was baked before the kit's brushed steel
  changed (pull request 92).
- The flat dial, with and without `gl=0`, software renderer: clean console, hands at 10:08:30.
- With a real pointer, judged by the camera's and the rotor's own positions, live and frozen: a press on the dial leaves the
  rotor alone; a drag from the dial or from the clasp's cover turns the watch and not the rotor; a press on the back's glass
  spins it, and does nothing when frozen. The live clock matched the machine's. An earlier line here said a drag had been seen
  to work; it had not, and it did not.
- The GMT-Master II's six views: exit 0, the same triangles and draw calls as before.

Close-up cameras (name=az,el,dist,x,y,z):

```
dial=0,0,45,0,0,6.5
logo=-10,15,30,0,5,6.5
date=10,-15,30,0,-11.5,6.5
minute-tip=20,20,30,9,8,7
hub=-15,20,30,0,0,7
rehaut-12=0,14,30,0,15,6.5
crystal-edge=80,10,60,5,0,8
crown-end=78,14,34,21,0,3
lug-34=48,30,42,14,-18,3
lug-top=25,20,45,15,18,3
flank=90,3,70,18,0,3
endlink-12=0,35,38,0,21,3
three-links=90,0,78,9,29.5,-34
band-top=0,50,60,0,34,-8
clasp-out=180,0,60,0,1.2,-50
clasp-side=90,0,55,0,-1,-48
clasp-in=40,3,95,0,-1,-46
movement=150,18,95,0,0,-1
balance=125,-8,48,0,-7,-1
scallop=238,8,42,-14,10,-2
```

## Not checked

Firefox, Safari, a phone, the frame rate on a slower graphics card, and the model against a watch in the hand.
