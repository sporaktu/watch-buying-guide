# Oris Big Crown Pointer Date Calibre 473, ref. 01 473 7786 4065

## Which watch

The 38 mm steel Pointer Date with the lagoon blue dial and the hand-wound calibre 473 behind glass. Oris sells the same head two ways:
on the steel H-link bracelet (01 473 7786 4065-07 8 19 06), built as the default, and on brown deer leather
(01 473 7786 4065-07 5 19 22FC), built as the second choice. Figures and sources: `research/watch3d/oris-pointer-date-473.md`. The
maker's pages gave the sizes, the calibre and the functions; the maker's angled pictures gave everything measured. Hodinkee refused and
Wristwatch Review timed out. No side-on picture of the case was found anywhere.

## What differs from the task

- The task's reference is the leather version. The bracelet is the default because the task asks for steel where it is sold.
- Thickness (12.7 mm) and lug to lug (45.5 mm) are from Time+Tide; the maker gives neither.

## How it was built

22 December 2026. Claude Opus 5.6 led and built the shared files, the bracelet, both clasps and the strap. Three Opus 5.6 builders made
the case and bezel, the dial and hands, and the movement and back. Haiku runners fetched pages and pictures and shot the baseline.

## What is modelled

- **Case** (`case.js`): round mid-case, four long lugs with brushed tops and flanks and a polished bevel, the fluted crown with its
  raised disc.
- **Bezel** (`bezel.js`): polished sloping ring with its fine groove, the sapphire domed on both sides.
- **Dial** (`dial.js`): matte blue with a fine grain, brushed flange, raised hour figures, the 60-minute rail with twelve lume wedges, the
  1 to 31 date ring, small seconds with twelve strokes, all print as raised outlines.
- **Hands** (`hands.js`): sword hands with lume in a slot, the slim date hand with the red arrow, small seconds.
- **Back** (`back.js`): polished ring with six key notches and its engraving, flat sapphire.
- **Movement** (`movement.js`): brushed bridges with polished edges, the dark seams between them, the power reserve's blue hand and scale
  over the toothed ring and spiral, the click window, jewels in polished sinks, screws, the balance with hairspring and regulator,
  the violet escape wheel and lever, the barrels' teeth in the cut-outs.
- **Bracelet** (`band.js`, `links.js`, `bracelet.js`): seven H-links a half with polished plates across the joints, solid end links.
- **Clasps** (`clasp.js`, `strapclasp.js`): the bracelet's butterfly with the ORIS plate and two push-buttons; the strap's with the faceted
  ORIS cover, stepped flanks and long blade.
- **Strap** (`strapband.js`, `strap.js`): deer leather with pores in rows, burnished edges, two loops, the cream V stitch, quick-release pins.

## Wording on the watch

Dial: ORIS, BIG CROWN, 5 DAYS, SWISS, MADE. Crown: ORIS. Back ring: ORIS HÖLSTEIN, 7786 40, STAINLESS ST., SAPPHIRE CRYST., WR 5
BAR/50M, 40 30802. Movement: ORIS, SWISS MADE, CAL. 473-2, SN.00234, the scale 0 to 120. The two serial numbers are those of the watch
in the maker's picture. End links: 7776, 7786. Clasps: ORIS on both covers; ORIS 07 8 19 06, STAINLESS STEEL inside the bracelet's. Strap:
CERVO VOLANTE, HIRSCHLEDER and the stag beetle.

The last two figures of the clasp's number are blurred on the picture, a 0 and a round figure; 06 is the bracelet's own reference. The
strap clasp's arm shows only "ORI", so it is left plain.

## Straps

`steel` (default) and `leather`, through the kit's strap switch. The leather is measured for a closed loop of 144 mm and has no holes: none
shows on any picture.

## Behaviour

Hands follow the reader's clock; the small seconds step eight times a second (4 Hz) and the balance swings at the same rate. The date hand
jumps at midnight and goes from the month's last day to 1. The power reserve hand stands at half wound and does not run down. Nothing is
pressed.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Hour and minute hands | `F.panel` | #25dc62 | 0.6 | the maker's picture in the dark |
| Twelve wedges in the rail | `F.wedge` | #2fd07c | 0.1 | same |
| Hour figures | `F.numeral` | #2fd07c | 0.035 | same: they glow faintly |

Print, date figures, small seconds and the date hand stay dark.

## Tricks, stated

- Print is real geometry 0.022 mm high; small letters are overlapping strokes. The lettering is drawn from the maker's picture, not Jost,
  which was visibly wrong. The movement's and back's engraving is Jost.
- The crystal is two reflecting shells and a faint veil at the edge. It does not bend light, so the dial's edge is not doubled in it as
  on the real watch.
- `mirrorSteel` in `finish.js` gives polished steel a least light in the studio and the display case, so no flat polished face goes
  black. It is off on the wrist and goes down at night.
- `studioLight` in `finish.js` takes the dial and the bridges down in the studio light only. The white room there made the lagoon blue
  baby blue and the bridges white.

## Light

`about.light` is unchanged. Dial colour, red/green/blue: maker 110/155/171, studio 107/155/173, display case 108/156/172.

## Estimates

- The case's section: solved from two angled pictures. The blend between case and lug, the flutes' depth (0.28 mm).
- Heights in the movement, tooth counts, and that the copper wheel beside the balance is the fourth wheel.
- Print and figure heights on the dial, hub thicknesses, the notches' depth (0.55 mm) in the back.
- The bracelet's thickness, its joints underneath, and 15 links in all: the maker's pictures show part of each half only.
- The strap's length.

## Known faults

- Lug to lug comes out 45.42 mm instead of 45.5.
- The date hand lies about 0.09 mm lower than on the picture; the hour hand's hub leaves no more room.
- The hands are nearly pure white in the display case.
- The dial's grain looks slightly leathery from 30 mm.
- The gold shock spring on the balance is looser than the real one; the regulator is simplified.
- In the studio light a lamp's reflection covers part of the power reserve scale from one angle.
- A small dark corner shows between end link and lug beside the bezel.

## Not done

The clasps do not open. The third wheel is not built: no picture shows it. The crown does not pull or wind.

## Measures

17 script files, 3,250 lines. On the bracelet the page counts 497,452 triangles and 95 draw calls, shadow pass included, with 70 geometries
and 16 textures. The parts alone come to 324,367 on the bracelet and 285,661 on the leather:

| Part | Triangles | Meshes |
|---|---|---|
| Bracelet and its clasp | 78,819 | 14 |
| Dial | 77,894 | 6 |
| Back ring and movement | 71,203 | 26 |
| Case and crown | 47,913 | 7 |
| Leather strap and its clasp | 40,113 | 14 |
| Bezel and crystal | 38,720 | 7 |
| Hands and date hand | 9,818 | 10 |

## Checks run on the finished watch

NVIDIA GeForce RTX 5090 through ANGLE, window 1440 x 900 at 2 device pixels, clock 10:08:30 on 26 November 2026, unless said otherwise.

- Baseline, the GMT-Master II: 736,705 triangles, 253 draw calls, exit 0.
- Strict six views in the studio, in the display case, on leather and at night: exit 0, 0 warnings each. With the date hand lowered to 3.72 in
  a copy of the site: exit 1, "the date hand meets the small seconds hand as it passes 16 and 17".
- Loop check of the bracelet: pass, 15 links, 144.6 mm, largest turn 19.9 degrees. It fails with 3 segments a half and with rounder links.
- Behaviour: hands run; the date hand points right on the 22nd, 23rd, 28th, 1st and 31st, across midnights and month ends; strap switch there
  and back; night on and off; no console messages. Asked for a wrong date on purpose, it fails.
- Console on the full page: none. Flat dial: clean, the still shows. Wrist view from all stops and at dusk: 0 warnings.
- Movement: 11,928 test rays through the window found no gap.
- Close-ups, display case: dial 0,0,60; arrow -25,-25,36; small seconds 0,-25,30; hands 62,-20,46; crown 55,14,52; lug 35,22,60; end link
  -28,-38,60; flank 90,2,95; movement 170,14,62; balance 172,10,32; clasp 155,-8,80; rail 0,18,50. Leather: top, clasp, flank, tip.

## Not checked

Firefox, Safari, a phone, frame rate. The case from the side against the real watch, since no picture shows it.
