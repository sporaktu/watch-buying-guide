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
the maker's and sent the corrections.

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

## Light

Unchanged: the site's two lights, with no setting of this watch's own beyond each material's sparkle tag.

## Estimates

The bezel's 48 clicks (published nowhere), the end link's thickness and the depth of its ribs, the depth of the key notches,
the height of the lume. Each is marked [E] in `dims.js`.

## Known faults

- The drawn dial (shown where a browser has no 3D) uses the site's shared drawing: its bezel carries 24-hour numbers in one
  gold colour, its small markers are square and its 24-hour hand ends in an arrow. The real ones are twelve-hour numbers
  in two colours, round plots and an orange disc.

## Not done

The 9 o'clock crown, the 8315-1 (black) and 8315-3 (green and gold), an opening clasp.
