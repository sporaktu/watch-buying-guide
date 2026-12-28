# Horage Supersede Dual Time: notes

Built on 27 December 2026. The full research, with addresses, is in `research/watch3d/horage-supersede-dual-time.md`.

## Which watch

The Supersede Dual Time with the blue "Denim Blue" dial, polished center links first and brushed ones as a version. Horage gives no reference or stock number for either, so `polished-links` and `brushed-links` in `index.js` are our own names. Sources: Horage's shop page, product page, line drawing and manual, and press photographs of other Supersedes for the case, the bracelet and the K2. No review of this watch could be found, so no press picture shows it.

## What differs from the task

- The disc jumps, not the hour hand. The manual: first notch of the crown, one way sets the date, the other way moves the second time zone's disc forward an hour at a time. The shop's "Centre Jump Set Hour" fits the Date, not this watch.
- The bezel is fixed, but it is toothed: the maker's picture shows both rows of teeth. Only the ring inside them is plain and brushed.
- The shop lists one dial color, so there are two versions, not more.
- Thickness 9.85 mm: shop page, product page (twice) and drawing agree. The Date's page says 10.28 in its text and 9.85 in its list, so the Date keeps 10.28.

## How it was built

One lead, two research runs. The case, crown, clasp, markers, case back and movement are the Date's own part files. The Date's end links, case and glass took settings whose defaults leave the Date as it was: 24 pictures before and after, none more than 1 level of 255 apart. The steel is shared: `site/watch3d/families/supersede/`.

## What is modelled

Its own: bezel ring, glass dome, dial, window and disc, seconds hand, finishes. The bracelet's joints and the light on the hands and the movement began here and are the Date's too now. Two rows of 60 teeth; a dial brushed straight down with 240 seconds marks; the 24-hour disc in a window at 9; a big date; red needle seconds; eight links a half with screws; the HMAC clasp closed; the K2 with its micro-rotor, wheels, balance and silicon escapement.

## Wording on the watch

Dial: HORAGE, K2-DUAL TIME, CHRONOMETER, OFFICIALLY CERTIFIED, BIEL, BIENNE. Back ring: HORAGE, SWITZERLAND, an arrow, 904L, 200m/660ft, SG0000, SUPERSEDE. Movement: HORAGE, CALIBRE K2, TWENTY-FIVE (25) JEWELS - SWISS MADE. The maker's drawing says TWENTY-THREE (23) and 950 PLATINUM; every photograph of a real K2 in steel says 25, so 25 is built. The ring screws in, so where its words stand differs from watch to watch; here as in the maker's picture.

## Straps

Steel bracelet only. Horage sells rubber straps separately, in six colors; not built.

## Behaviour

- The disc shows UTC to begin with, like the 24-hour hand of the site's other two-zone watches. It runs on with the time and turns once a day.
- A press on the crown moves it on by one hour, as the real crown does in its first notch. It cannot go back, as on the real watch: 23 more presses bring it round.
- A press on the case back spins the rotor.

## Lume

| Part | Material | Color | Strength | Source |
|---|---|---|---|---|
| 12 markers, hour and minute hands | `F.lume` | green | 1 | shop: "Super LumiNova that glows green" |

Seconds hand, date and disc do not glow.

## Tricks, stated

- The steel mirrors light rooms written for it (`families/supersede/rooms.js`), not the room the page draws. Kit materials: `M.polished` with `kit/facet.js`, and `M.satin`.
- Polished edges average eight looks a dot, or their reflections draw as stitches.
- The dial picks its blue by how squarely the threads lie to each lamp, so no angle washes it out.
- The second zone's window has a painted shade under its edge.
- The disc is set by a press on an unseen sleeve round the crown; the crown does not pull out. The sleeve reaches no lower than the crown, since the wrist view rests a watch on its lowest point, seen or not. Until 27 December 2026 it did, and held the watch 0.5 mm off the skin.

## Light

`about.light` unchanged. `about.views.back` stands further out: the stage's own cut the bracelet's lower bend.

## Estimates

Where the 0.43 mm less than the Date goes (all in the dome of the glass), how deep the disc lies (0.3 mm), the numeral at midnight (24: no picture shows it), the look of the numerals other than 16, 18 and 20.

## Known faults

- A soft bend stays in the reflection on the first center link when the watch is seen almost straight on.
- The brushed steel is a little darker than the GMT-Master II's beside it.
- The movement's bridges are a little lighter than on photographs.
- The page says "Reference polished-links", because the kit always writes "Reference" before a version's name.
- Inherited from the Date: the clasp's slide has no plus mark and short toothed rails.

## Not done

Rubber straps. The clasp does not open. The crown does not pull out, and the date is not set by hand.

## Measures

596 lines in 10 files with the shared steel; 244,199 triangles, 103 draw calls, 19 textures. First build 2.3 s on an RTX 5090, the next 1.6 s.

## Checks run

In headless Chromium on an NVIDIA RTX 5090 unless it says node.

- Sizes and bracelet loop (node): pass, no warnings.
- Six views, eight close-ups, display case and studio light: no warnings; nothing cut off. Close-ups: links 20,15,60,0,-30,-4; linkside 80,8,70,0,28,-8; link34 -38,22,60,2,29,-8; joinside 62,18,58,10,20,0; bezel 15,25,60,8,12,6; zone -12,14,40,-6,1,3; date 12,12,40,8,0,3; crownside 80,5,70,18,2,2.
- `tools/wrist-depth.mjs` at 160, 193, 215 mm and 125, 150 mm: deepest 0.01 mm. `tools/held-depth.mjs`: head 0.03, band 0.07.
- Clicks on the live watch: crown, dial, case back.
- Versions put on after one another against fresh ones: at most 1 level apart, nothing left behind.
- `tools/data.mjs --check`, `tools/embeds.mjs --check`, `tools/bake.mjs --check`.

## Not checked

Firefox, Safari, a phone, a slow graphics card. The dial against a real one in daylight.
