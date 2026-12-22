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
| Back ring | ORIS - SWISS (a short dash); 7759; TITANIUM; WR 10BAR/100M; SAPPHIRE CRYSTAL |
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
the front crystal, and the heights of the hour and minute hands (their lengths are read off pictures), the depth of the grooves in the small seconds, the size of the blasted grain and the
pipes under the two long hands. Thickness, 12.5, is the
press's figure. Lug to lug is 51.6 here: the press says 50 and 51.6, and the pictures gave 52.0.

The outer links' screws are placed on the first link and the last four, where pictures show slots; the others' sides are plain.
In the calibre's dial side: tooth counts are good to two or three teeth; the gearing of the power reserve and the barrel's one
turn in 15 hours are estimates, and so is all that lies hidden under the dial's struts. The bearing near (9.5, -5.3) was seen on
one picture only.
The clasp's blade is seen on two pictures only, half open: its length and curve are fitted to the bracelet's loop.

## Known faults

- In the display-case light the titanium is a darker, more even grey from straight in front than on the photographs, which are
  lit from big white panels.
- The flat dial looks straight down, so the page shows through between the coils of the spring. On the real watch, and in the
  3D view, they are seen a little from the side and read grey.
- In the power reserve's train the third wheel is crisp and bright where the photograph shows only dim gilt, and a dark toothed
  wheel behind it is missing. The levers and the fork spring at 5 are mid grey; on the photograph they are nearly white.
- The second, third and low gilt wheels seen from the back and the power reserve's wheels stand still; the fourth wheel, the
  escape wheel, the fork and the balance run.
- The regulator over the balance can flare white where one reviewer's picture has it dark.
- Lug to lug and thickness rest on the press; no picture taken square from the side was found.

## Not done

- The leather strap (Set5): no picture shows its clasp or its inside.
- The case back's serial number is left out: on the maker's picture it cannot be read, and any number would be invented.
- The clasp does not open.

## Measures

Compared with the maker's three front pictures from the same place (render against photo): markers -1.1 to 0.0 %, small seconds
down -1.6 to -0.4 %, power reserve down -1.3 to -1.0 %, ORIS to BIG CROWN -0.7 to -0.5 %, bezel -1.4 to +1.9 %, lugs -2.2 to
+1.2 %, crown to the far side of the bezel +0.7 to +1.6 %. The outlines of the calibre's back lie on four photographs.

417,504 triangles, 179 draw calls, 125 geometries, 17 textures on the page in the original light. Bracelet: 20 pins, 18 links,
169.4 mm round, 21.4 mm wide at the lugs and 17.8 at the clasp.

## Checks run on the finished watch

- `node tools/watch3d-loopcheck.mjs . oris-propilot-x-115`: PASS; the same with `segments=3` fails, as it should.
- `checkDims()`: empty; with the crystal 0.4 higher and the minute hand 2 mm longer it names both.
- `tools/watch3d-shots.sh`, strict: all views exit 0 with no warnings, in the original light, in the display case and at night.
- The flat dial: `tools/flat-stills.mjs` finds three hands (once a minute, 12 hours, an hour); it draws with and without WebGL.
- Holding the crown was watched on the page: it turns, the coils close up, the reserve hand climbs, and it eases back upright.
- The wrist view (W) was looked at from the front and the side.
- `node tools/data.mjs --check` and `node tools/embeds.mjs --check`.

Close-up cameras (name=az,el,distance,x,y,z), for `tools/watch3d-shots.sh`: dial=0,0,40,0,0,7.7 oris=0,-12,32,0,9,7.7
reserve=12,-14,34,8,1,7.7 seconds=-14,-18,32,-6,-5,7.7 words=0,-22,32,0,-11,7.7 barrel=-8,22,34,0,6,6
bezel=35,-20,36,14,-14,8 ledge=0,0,45,0,21,6 crown=62,8,36,20,0,4 links=20,-75,60,0,-32,-15 clasp=180,8,58,0,2,-58
lift=200,-30,50,0,-14,-60 tip=60,20,40,4,2,7.7 low=0,-55,60,0,-20,2. Behind (the bracelet stands in the way unless it is
hidden): rear=180,0,62,0,0,0 balance=172,-20,34,-1,-10,0 ratchet=186,14,36,2,6,0 ring=170,-40,60,0,-14,1.

## Not checked

Firefox, Safari, a phone, and the frame rate on another machine.
