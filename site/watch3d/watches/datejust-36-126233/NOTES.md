# Rolex Datejust 36, 126233-0017

How this watch was built, what is measured and what is not. The figures and their sources are in
`research/watch3d/datejust-36-126233.md`; every measured number is in `dims.js`.

## Which watch

The Datejust 36 in Oystersteel and yellow gold, reference 126233-0017: fluted bezel, champagne dial set with ten
diamonds, Jubilee bracelet. The maker's own page confirms the reference. Built by Claude Opus 5.6 in December 2026,
from nothing: the site's other model of this watch, `datejust-126233`, was not opened.

## What differs from the task

- **No lume.** The task asked for Chromalight. The maker lists it for the baton dial, 126233-0015, and not for this one,
  and the maker's picture shows solid gold hands and no luminous plots. So nothing on this dial glows.
- **Lug to lug is 43.4 mm, not 44.0.** The 44.0 has one source, 43.3 has most, and the maker's picture gives 42.9 seen a
  little aslant.

## How it was built

Claude Opus 5.6 led: the research, `dims.js`, `band.js`, the coronet, the gold and the date lens. Eight helpers built one
file each at the same time: case, bezel, dial, stones, bracelet and clasp on Opus 5.6, the hands and the winding crown with
the back on Sonnet 5.6. The lead looked at every part beside the maker's picture and sent changes back.

## What is modelled

- **Case** (`case.js`): polished flanks, lugs that roll down to a small rounded foot, a thin bright line along each lug, a
  round wall between the lugs, the crown's tube, the crystal and its seat.
- **Bezel** (`bezel.js`): 76 flutes, each two flat facets.
- **Winding crown** (`crown.js`): 24 pointed ridges, a domed polished ring, a satin end face, a raised coronet with two dots.
- **Dial** (`dial.js`): brushed sunray, black printing, minute track, applied coronet, date window with a disc of 31 days,
  the engraved ring round the dial.
- **Stones** (`gems.js`): ten round brilliants in gold frames with four claws each.
- **Hands** (`hands.js`): ridged gold batons, a seconds hand with its tail, a stepped cap.
- **Date lens** (`lens.js`). **Back** (`back.js`): plain, with fine teeth. **Bracelet** (`bracelet.js`, `band.js`): five
  rows, 34 links of two half-steps. **Clasp** (`clasp.js`): a cover in two parts, blades and engraving inside.

## Wording on the watch

Dial: ROLEX, OYSTER PERPETUAL, DATEJUST, SUPERLATIVE CHRONOMETER, OFFICIALLY CERTIFIED, SWISS (coronet) MADE. Ring round the
dial: ROLEX repeated, with a coronet at 12. Inside the clasp: the coronet, ROLEX, STEELINOX, 750. The back carries nothing.

## Straps

Only the Jubilee it is sold with.

## Behaviour

The seconds hand moves in eight steps a second. The date is the visitor's own and changes at midnight. The crown and the
clasp do not open.

## Lume

| Part | Glows |
|---|---|
| Hands, markers, printing, date | no |

## Tricks, stated

- **The Cyclops** draws the dial, the stones and the hands a second time, moved as a thin lens would move them, and only
  inside its own outline. It enlarges the window 1.57 times and the date 1.71 times, against 1.57 and 1.68 measured.
  Seen aslant, the enlarged image sits less deep than a true thin lens would put it (`lensDeep`), so that the date stays
  in the outline about 30 degrees off, as in the photographs. On the flat dial the hands are left whole, because each is
  drawn once and then turned. Everything beside the lens is drawn 0.7 mm nearer than it is
  built, as it looks through 1.6 mm of flat sapphire; without that the date showed twice from the side.
- **Gold** is the kit's steel recoloured, with a steeper curve over the light it sends back (`finish.js`). The studio is made
  for steel, and its mid greys turned plain gold olive; the real metal jumps from a red-brown near black to cream. The
  bracelet's and the clasp's gold has a gentler curve (`goldBand`), because in photographs it stays yellow where the
  flutes go black.
- **The bezel's flutes** see slanting pale and black cards hung in the room, besides the studio (`bezel.js`). The studio's
  lamps are wide, and without the cards up to 28 facets in a row showed one tone. The cards were placed by tracing the
  facets, not read from a picture. They dim with the room at night.
- **The stones** do not use the studio's reflections. Their own shader follows the view ray inside the cut stone from facet
  to facet, and looks up a small set of lamps written into it, fixed in the room, so the flashes move as the watch turns.

## Light

The site's shared studio, unchanged. The case, crown, dial and hands use the kit's steel, or the gold made from it. The
stones and the bezel add something of their own, as described above and in `bezel.js`.

## Checked against the maker's front picture

Outline widths, ours seen from 300 mm away and 7 degrees up, the angle that fits the maker's picture best:

| Height above the dial's centre, mm | Maker, mm | Ours, mm | Difference |
|---|---|---|---|
| 18 | 26.38 | 26.13 | -0.9% |
| 12 | 30.67 | 30.64 | -0.1% |
| 6 | 34.53 | 34.46 | -0.2% |
| 3, with the crown | 37.34 | 37.59 | +0.7% |
| -3 | 35.54 | 35.33 | -0.6% |
| -6 | 34.27 | 34.03 | -0.7% |
| -12 | 30.19 | 30.12 | -0.2% |
| -18 | 25.67 | 25.87 | +0.8% |
| Lug tip to lug tip | 42.8 | 42.3 | -1.2% |

The dial, bezel, lettering, stones, date and crown were also laid over the maker's picture in stripes and line up by eye.

## Estimates

Measured figures are marked in `dims.js`. These are not in it, or are guesses:

- **Case:** the bow of the flank (0.8), the flat under the crown, the round wall's radius (17.65), the crown tube's teeth.
  The case top, 5.7, is read from a square-on photograph of the 126234, which shares the case.
- **Bezel:** the widths of its bevels. The facets' slopes, 0.76 and 0.77, come from the pictures.
- **Winding crown and back:** the grip's 24 ridges are 0.32 deep. The two dots under the coronet are the mark dealers' guides
  give for a gold Twinlock crown; no photograph found shows them on this watch. The back has 144 teeth, counted on the 41 mm model, and its depths are guessed.
- **Dial:** the date figures 0, 3, 4, 5 and 9 are drawn to match the others, which were copied; the way the disc turns.
- **Stones:** the bevel's tilt, the claws' rise, the opening's radius, and every lamp in the shader. The claws are a little
  larger than measured, so that they show from the front.
- **Hands:** thickness 0.13 to 0.18, with 0.04 to 0.05 of air between them. This is less than the playbook's 0.1.
- **Bracelet:** the rods in the gold valleys, the hidden sheets, the end link's plate and its slot, and how far the end link
  rises. The four screw heads a side are in no picture found.
- **Clasp:** the inside is laid out from photographs of the 126333: blade sizes, hinge, and the lettering, of which 750 is
  the least certain. The coronet's relief (0.5) and the cover's thickness are guesses. No clasp code is given.

## Known faults

- The sunray's bright and dark sectors are not quite where the maker's picture has them.
- The ring round the dial is evenly pale; the maker's darkens near 12.
- The maker's stones are a little whiter, with softer glints. The gold of the frames goes from pale to very dark with less
  mid-brown than in the picture.
- The lug tops look darker than in the maker's picture, and the line along the lug breaks up near the tip.
- The underside of the mid-case is about 0.4 mm lower than in the photograph.
- From steep angles the date lens's edge cuts through the date, large inside and small outside. Photographs that steep
  were not found.
- From the right, a run of 6 to 14 facets near 7 o'clock on the bezel still shows one tone. The bezel's plain wall is
  0.93 mm tall where the photograph gives 0.79.
- The bracelet curls down sooner than in the maker's picture, because it is closed as if worn: by the fourth link the joints
  are 4 mm nearer the case, seen from the front. The end link stands 0.6 to 1.1 mm above the line of the lugs near the bezel.
- The joints at 6 o'clock show a black line about 0.2 mm wide close up. The gold's valleys are paler than in the picture.
- The clasp's side walls are 3.4 mm tall where a photograph suggests about 4.1; the outer prongs of its coronet are thin.
- The bezel and case do not mirror the winding crown, as they do in photographs.

