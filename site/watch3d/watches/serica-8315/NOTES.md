# Serica 8315-2 Travel Chronometer: notes on the 3D model

Built by Claude Opus 5.6 on branch `sporaktu/serica-8315`. Research, every source and every figure's mark:
`research/watch3d/serica-8315.md`. The numbers the parts use: `dims.js` (head) and `band.js` (bracelet).

## Which watch

- Serica Travel Chronometer, ref. 8315-2, "Sand Red": dark brown enamel dial, brown and ivory ceramic bezel, 39 mm,
  steel, on Serica's woven Expedition bracelet. The version is the one on the page the owner linked.
- The page's only choice is the crown's side: 3 o'clock or 9 o'clock. The page's title, first picture and first variant are
  the 3 o'clock one, so that is built. No dial or strap is offered.
- serica-watches.com turns plain requests away (HTTP 429); its pages were read in Orca's built-in browser.
- Most close-up press pictures show the 8315-3, the same watch in green and gold. They were used for shapes only. Every
  colour comes from the maker's pictures of the 8315-2.

## What differs from the task

- The bracelet is neither plain mesh nor a Bonklip: it is the Expedition, a woven steel mesh held between folded steel
  clips, whose two parts overlap under the wrist.
- The bezel has no 24-hour numbers. It is two twelve-hour halves, ANTE MERIDIEM on brown and POST MERIDIEM on ivory.
- The case back is solid steel, so there is no movement to build.

## How it was built

The lead (Claude Opus 5.6) gathered the pictures through two search runners (Claude Haiku), measured them, and wrote the
dimensions, the bracelet's loop, the colours and the contract. Three builders (Claude Opus 5.6) then made the parts at the
same time: case and back; bezel, dial and hands; bracelet and clasp. The lead looked at every round of pictures beside
the maker's and sent the corrections. Work began on 21 December 2026 at 20:49, stood still until 03:12 because the PC ran
hot, and stopped at a usage limit. A second session of the same model took it over that morning: it finished the mesh, the
polished steel, the checks and the pull request.

## What is modelled

- **Case**: brushed flanks and lug tops, one large polished facet on each lug, flat polished tips, the polished slope round
  the back, the crown with 24 teeth and its neck, the domed crystal and what it stands on.
- **Bezel**: 184 teeth, a thin polished rim, one sloping ceramic ring in two colours with its print engraved and filled.
- **Dial**: gloss enamel, white and gold print, raised lume with glittering gold edges, the polished steel wall round it.
- **Hands**: four, each with thickness and softened edges; lume set in the hour and minute hands.
- **Back**: solid steel with two circular grains, six key notches and the engraving.
- **Bracelet**: fluted end links, brushed bars, blocks with their screws, 61 folded clips. Every wire of the woven mesh on
  the outside is its own shape, not a picture of a weave.
- **Clasp**: the signed plate with the raised emblem, the carriage that slides along the band, the sleeve and its keeper.

## Wording on the watch

| Where | Words | Lettering |
|---|---|---|
| Dial, gold | 200m = 660ft, CHRONOMÈTRE | capitals and digits in the kit's lettering, the script m and ft in own outlines |
| Dial, white, either side of 6 | SERICA, SWISS, each with a small L mark at its outer end | small capitals |
| Bezel | ANTE MERIDIEM, 2 4 6 8 10; POST MERIDIEM, 2 4 6 8 10 | engraved and filled: white on brown, brown on ivory |
| Case back | MONTRES SERICA - FAB. SUISSE - CHRONOMÈTRE - 200m / 660ft; 8315; 09232/004 | engraved |
| Clasp | the maker's hexagon emblem, raised | own drawing |

09232/004 is the number on the watch in the maker's picture. The crown, the end links and the inside of the clasp carry no
mark in any picture found, so they are plain. There is no logo at 12 on the real dial either.

## Straps

One: the Expedition bracelet the watch comes on.

## Behaviour

- Hour, minute and seconds hands show local time at eight beats a second. The 24-hour hand shows UTC, as on the site's
  other GMT watches.
- The bezel turns both ways: press its toothed edge for one click, or drag the edge round.
- The clasp does not open and the crown does not turn.

## Lume

| Part | Material | Colour by day | Glow | Strength | Source |
|---|---|---|---|---|---|
| Bars, plots and the two pips | `M.lume` | warm cream | green | 0.3 | maker's lume picture |
| Hour and minute hands | `M.lume` | warm cream | green | 0.3 | maker's lume picture, "C3 green emission" |

The 24-hour hand, the seconds hand and the bezel stay dark, as in the maker's lume picture.

## Tricks, stated

- The crystal does not bend light. The dial and hands stand at the height where they appear in the maker's tilted picture,
  not where they really are (see the research file, "How deep the dial lies").
- The clasp's overlap is sized for the site's own wrist, so ten clips overlap where one photographed watch, on a smaller
  loop, shows eighteen. The real bracelet slides from 14.5 to 22 cm.
- The steel wall round the dial does not mirror the room. It shows the dial's print faintly from the front and a quiet dark
  grey at a tilt, as the maker's pictures do; a true mirror there turned into bright patches.
- The mesh itself casts no shadow; a plain slab under it does.
- The broad polished faces (lug facets, the slope round the back, crown dome, end links, clasp plate, and the clips at a
  lower strength) add a pale room of their own to what they mirror (`paleSteel` in `finish.js`). A true mirror there showed
  one dark patch of the site's room and went black, where the maker's pictures are pale. It fades out at night and is off
  in the wrist view.
- The dark between the wires is painted on by depth, and fades as the wires become a few pixels wide.

## Light

Unchanged: the site's two lights, with no setting of this watch's own beyond each material's sparkle tag.

## Estimates

The bezel's 48 clicks (published nowhere), the end link's thickness and the depth of its ribs, the depth of the key notches,
the height of the lume. Each is marked [E] in `dims.js`.

## Known faults

- In the classic light the crown's teeth, some clips and the mesh are darker than in the maker's pictures. In the display
  case, the site's default, they are close.
- The lug tips are up to 0.35 mm narrower than in the maker's front picture (see Measures).
- In the classic light part of the engraving on the back is faint from an angle, where the brushing takes the same grey. In
  the display case all of it reads.
- The drawn dial in `site/dials.js` has the real bezel scale, but its small markers are square and its 24-hour hand ends in
  an arrow; the real ones are round plots and an orange disc. Readers seldom see it: the still, baked from this model, takes
  its place with or without 3D, unless its picture fails to load or takes longer than 0.4 s.

## Not done

The 9 o'clock crown, the 8315-1 (black) and 8315-3 (green and gold), an opening clasp.

## Measures

- 2,528 lines in 11 files. 558,050 triangles in the hero view, shadow pass counted; 95 draw calls; 16 textures by day.
- Triangles by part, without shadows: bracelet 223,490; case 91,756; bezel 53,472; dial 32,424; clasp 11,776; hands 8,540;
  back 8,088.
- On screen 1.4 s after the page opened, on an RTX 5090.
- Front proportions, head alone from 520 mm beside the maker's square-on picture, both scaled to the 39 mm bezel: insert
  edges, white circle, crown and left edge within 2.0%. Lug widths within 2.1% up to 20 mm from the middle. Nearer the tips
  they read 3.4 to 4.9% narrow on the bezel's scale, and at most 2.7% on the scale of the lugs' own height, which is lower
  and so further from the camera.

## Checks run

On an RTX 5090, window 1440 x 900 at scale 2, clock 10:08:30, zone Asia/Tokyo:

- Strict six views in the classic light, the display case and at night: exit 0, no warnings, no console messages.
- `checkDims()` empty, and seen to fail with a wrong case height. `tools/watch3d-loopcheck.mjs`: PASS, 63 pins, 61 links,
  163.1 mm, largest turn 16.4 degrees, and seen to fail with a lower limit.
- A real pointer on the bezel: a press at 3 and at 9 o'clock, a drag of 60 degrees and back, a press on the dial that
  leaves it alone. Hands: running, 23:59:59, 00:00:01, 09:30 and 21:00, with the 24-hour hand on UTC.
- Wrist view: wearer, above, side and dusk, no warnings.
- Flat dial with its still, and the page without 3D: clean console. The still was baked in software, in Asia/Tokyo.
- `tools/data.mjs --check` and `tools/embeds.mjs --check` pass. No change in the kit, the tools or another watch. The
  GMT-Master II's strict run exits 0 at 736,705 triangles and 253 draw calls.

Close-up cameras (azimuth, elevation, distance, target x, y, z): dial 0,0,60,0,0,6; bezel -30,35,60,-8,12,6; crown
62,12,48,20,0,4; lugs 35,25,70,8,18,2; end link 20,-45,62,0,-22,2; mesh 0,-60,45,0,-30,-22; clasp inside 0,18,70,0,0,-55;
joint 20,-50,32,4,-36,-18; back 180,0,72,0,0,0; back wording 180,0,34,0,13,0; flank 90,2,95,0,0,-2; low from the left
-60,5,80,0,0,4.

## Not checked

Frame rate, Firefox, Safari, a phone, touch on the bezel, and any graphics card but the one above.
