# Tudor Black Bay 58 GMT: notes on the 3D model

## Which watch

Tudor Black Bay 58 GMT, reference M7939G1A0NRU-0001: 39 mm steel case, black and burgundy 24-hour bezel, black dial
with gilt print and markers, calibre MT5450-U, on the three-row steel bracelet with rivets and the "T-fit" clasp.
Sources, picture list and every measured figure: `research/watch3d/black-bay-58-gmt-m7939g1a0nru.md`. The figures come
from the maker's own product page and from its transparent product pictures (59.08 pixels to the millimetre), the side
heights and the link shapes from a side-on press photograph.

The same head is also sold on a rubber strap (-0002) and on a five-row bracelet (-0003). The 41 mm Black Bay GMT
(M79830RB, blue and burgundy bezel) is another watch.

## What differs from the task

Nothing in the reference: every detail the task gave was right.

- The two halves of the bracelet are not the same: seven links on the 12 o'clock side, six on the 6 o'clock side,
  counted on a side-on photograph. The clasp therefore sits off-centre, towards 6 o'clock, and level.
- The clasp is 18 mm wide, a little wider than the 16 mm links that run into it.

## How it was built

Lead: Claude Opus 5.6 (research, dimensions, the bracelet's loop, finishes, emblems, assembly, all fixes). Part files:
Claude Opus 5.6 builders, no more than three at a time. Searches and downloads: Claude Haiku runners.

## Straps

One: the riveted steel bracelet it is sold on. The rubber strap and the five-row bracelet are not built.

## Behaviour

- The hands show the reader's own time. The seconds hand steps eight times a second (28,800 beats an hour).
- The 24-hour hand shows Coordinated Universal Time (UTC) against the bezel at rest, so in most time zones it stands
  apart from the hour hand. The real watch shows whichever second zone its owner has set.
- The bezel turns both ways in 48 clicks a turn. Press its toothed edge for one click, or drag the edge round. The
  figure 48 comes from one review; the maker does not state it.
- The date is today's.

## Wording on the watch

Checked letter by letter against the maker's pictures (dial, bezel) and press close-ups (crown, back, clasp, lugs).

| Where | Text or emblem |
|---|---|
| Dial, top | shield, "TUDOR", "GENEVE" |
| Dial, below the hands | "GMT", "MASTER CHRONOMETER" |
| Dial, bottom edge | "SWISS MADE" |
| Bezel | gilt triangle at 24, even numerals 2 to 22, a gilt dot at each odd hour |
| Crown | the TUDOR rose in low relief |
| Case back ring | "CALIBRE MANUFACTURE", shield, "TUDOR GENEVE", shield, all of it twice |
| Under a lug at 12 o'clock | "7939G1A0" |
| Clasp | shield in relief on the safety catch; shield, "TUDOR", "GENEVE" on the inner blade |

Left plain because no picture shows them clearly: the serial number under the other lug at 12 o'clock and the small
stamps inside the clasp.

## Lume

| Part | By day | At night |
|---|---|---|
| Hour markers (triangle, dots, batons) | cream | mint green |
| Hour, minute and 24-hour hands, seconds disc | cream | mint green |
| Bezel, dial print, date | gilt, black on cream | dark |

The night colour (#2be494) is sampled from a press photograph of the watch glowing in the dark.

## Estimates

No source gives these; they were chosen to look right against the pictures. In the code they carry the mark [E].

- Heights inside the watch: the dial (7.2 above the case's underside line), its dome (0.25), the rehaut's top, the rise
  of the markers (0.36), the depth of the date (0.42), the hands' heights and thickness (0.13), the crystal's thickness.
- The case: the slope of the polished bevel, the thin polished edge under the flank, the round on the crystal's shoulder.
- The bracelet: the angle at which it leaves the case (30 degrees down), the share of the clasp on each side of the
  centre (chosen so the two unequal halves meet level), the gaps between links and rows.
