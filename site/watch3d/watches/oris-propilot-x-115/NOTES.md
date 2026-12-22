# Oris Big Crown ProPilot X Calibre 115: notes

## Which watch

Oris Big Crown ProPilot X Calibre 115, ref. **01 115 7759 7153-Set7 22 01TLC**: 44 mm multi-piece titanium, grey openworked
dial, ten-day hand-wound calibre 115, titanium bracelet with the LIFT clasp. Launched 2019, still on the maker's pages.
Ruled out: 01 115 7759 7153-Set5 22 04TLC (the same head on black leather), 7115 (UAE 50th), 7117 (Year of the Snake, 88
pieces), 7180 (Gonzo), and the ProPilot X Calibre 400 and Kermit, which are other watches. Sources, figures and every
measurement: `research/watch3d/oris-propilot-x-115.md`.

## What differs from the task

Nothing the task said was wrong. Added from the maker's page: 12.5 thick (press), 22 between the lugs, 100 m, small seconds at
half past seven, a power reserve with uneven steps at 3, sapphire domed on both sides.

## How it was built

Lead: Claude Opus 5.6 (research reading, all measuring, case, bezel, crown, bracelet, clasp, joining). Builders: three Claude
Opus 5.6 subagents (dial and hands; the calibre's dial side; its bridge side and the back). Runner: one Claude Haiku start
for pictures and figures, then resumed once. 2026-12-22, started 13:11.

No straight side view or bracelet laid flat was found. So the photographs were solved as cameras: five of the front at
once from the 60 minute strokes and shared landmarks, four of the back at once. A point seen in two or more of them has a
place in space, good to about 0.2 mm ([R3] in `dims.js`). The plan of the clasp was solved the same way from two pictures.

## What is modelled

- Case: round body, four lugs cut from flat facets, two crown guards of four facets each with a round recess for the crown,
  crown with 20 grooves and ORIS raised in a sunk field. Its fluted bezel has 120 leaning grooves with bright edges.
- Flange with 60 slots that slope down to the dial. Front crystal domed inside and out.
- Bracelet: facetted end links, a U-shaped first link round the first middle bar, nine pairs of outer bars and nine middle
  bars a half, slotted screws in the sides of the first and the last four. Outer bars slope down to the outside.
- End links: on the inside the slot for the spring bar at each side, with the bar in it, and 7759 stamped twice.
- Clasp, closed: the LIFT cover, two bevelled rails, the cross piece, the long blade with its window and its arch.

## Bracelet

`checkLoop` and the band's own checks pass; the build also measures the room between neighbouring bars of a row
(`polyGap`) and warns under 0.05 mm. Ratios read on the maker's packshot and on aBlogtoWatch's picture from the side:
pitch to width at the lugs 0.35, middle row 0.62 of the width there and 0.59 at the clasp, thickness to pitch 0.40.

## Behaviour

Press and hold the crown to wind: the crown turns, the power reserve hand climbs from where it stands to 10, and the spring
closes. The spring runs down at the real rate. The small seconds runs in six steps a second (21,600 an hour).

## Wording on the watch

| Where | Text |
|---|---|
| Dial | ORIS at 12; BIG CROWN / PROPILOT X over the 6; SWISS and MADE either side of the 6 |
| Power reserve | 10 9 8 7 6 5 4 3 2 1 0 and 10 DAYS |
| Crown | ORIS |
| Bridges | ORIS CAL. 115 / THIRTY-EIGHT (38) JEWELS; POWER RESERVE 10 DAYS; SWISS MADE; PAT. CH702847; SN. 0524 |
| Back ring | ORIS · SWISS; 7759; TITANIUM; WR 10BAR/100M; SAPPHIRE CRYSTAL |
| End links, inside | 7759, twice on each |
| Clasp | LIFT |

SN. 0524 is the calibre on the maker's own picture. That watch's number on the back ring can't be read, so its place stays
empty. Part of a number shows on the clasp's blade in one picture and does not fit the reference, so the blade is plain.

## Straps

Titanium bracelet only. The same head is sold on black perforated leather (Set5). It is not built: no picture shows that
strap's clasp or its inside, and both would have to be made up.

## Tricks, stated

- `shade.js`: the stage lights a surface as if it stood free, so wheels 6 mm down came out as bright as the dial. After all
  parts are built, two height maps of the calibre (front and back) give each surface the share of light that reaches it. It
  is worked out once, when the watch loads; turning wheels take the mean over a turn. The hands throw no shade in it.
- `solid.js`: the normals of flat brushed facets lean outward by up to 3 degrees, so a sheen runs across them.
- The slots in the end links are dark patches with a round bar just showing, not holes.
- Behind the seams of the bracelet lies a thin dark core.
- The spring bars, the inside of the crown tube and the case wall behind the calibre are not modelled beyond what shows.

## Lume

| Part | Material | Colour by day | Glow | Source |
|---|---|---|---|---|
| Hour blocks, with the double 12 | `F.lume` | 0xeef0ec | #12dcf2 | maker's night picture |
| Hour and minute hands | `F.lume` | 0xeef0ec | #12dcf2 | the same |
| Small seconds hand | `F.lume` | 0xeef0ec | #12dcf2 | the same |

Dark at night: all print, the power reserve's hand, its white sector and the box round the 10, and the whole back. The maker
gives no code for the lume; the colour is sampled from the night picture (about 0, 226, 244).

## Light

Unchanged: no `about.light`. The pictures in the tools' original light come out a little cooler than in the display case.

## Estimates

Everything marked [E] in `dims.js`: the thickness of the dial plate (0.45) and how far it runs under the flange, the inside of
the front crystal, and the heights of the hour and minute hands (their lengths are read off pictures). Thickness, 12.5, is the
press's figure. Lug to lug is 51.6 here: the press says 50 and 51.6, and the pictures gave 52.0.
