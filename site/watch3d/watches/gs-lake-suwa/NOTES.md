# Grand Seiko Lake Suwa SLGA021: notes on the 3D model

Built by Claude Opus 5.6 on branch `sporaktu/gs-lake-suwa`. Every source: `research/watch3d/gs-lake-suwa.md`. The numbers the
parts use, each marked with how it was got: `dims.js` (head) and `band.js` (bracelet).

## Which watch

- Grand Seiko Evolution 9 Collection, Spring Drive 5 Days "Lake Suwa", ref. SLGA021 (US order code SLGA021G): steel, 40.0 x
  11.8 mm, dark blue rippled dial, calibre 9RA2 behind a sapphire back, steel bracelet.
- The maker's live product pages for it answer 404, so the figures come from archived copies of those pages. It may be out of
  production; no page says so outright.
- Ruled out: SLGA007 (limited, brighter blue, gold seconds hand), SLGA019 (titanium), SLGA009 (white birch dial), SLGA025
  (titanium, green dial).

## What differs from the task

- Nothing in the task's wording was wrong.
- The sources disagree twice. Lug to lug is 47.9 mm on the product page (used) and 47.6 on the maker's story page. Monochrome's
  table gives the clasp gold letters; its own text and Time+Tide say the watch has no gold. The clasp is built with steel ones.

## How it was built

The lead (Claude Opus 5.6) gathered the pictures through four search runners (Claude Haiku), measured them, wrote the dimensions,
the bracelet's loop, the brand marks and the skeleton, and made the dial and the hands. Three builders (Claude Opus 5.6) made
the rest at the same time: case and bezel; movement and back; bracelet and clasp. Work began on 22 December 2026 at 11:42.

## What is modelled

- **Case:** mid-case with four lugs, each with a brushed top, a polished outer facet, a polished inner facet beside the end link,
  and cut, polished ends; drilled lug holes; fluted crown with a raised GS; domed crystal.
- **Bezel:** brushed flat ring with straight 12-to-6 grain, as on the photographs; polished outer slope; dark groove under it.
- **Dial:** pressed ripple with a fine level fibre, painted and embossed; sloping flange with the minute track; faceted markers
  with ruled tops and a V groove, the 12 double; framed date; applied GS; all print.
- **Hands:** faceted hour and minute hands with brushed tops and polished slopes; a thin seconds hand with its counterweight.
- **Movement (9RA2):** one-piece blasted bridge with polished edges, blued screws, jewels, two gold-set shock jewels, ratchet
  screw, wheels showing through the holes, the ribbed power-reserve fan with its blue hand, and the three-armed rotor on its
  ball bearing.
- **Back:** screwed ring with six notches and its engraving; sapphire with the faint white lion.
- **Bracelet:** three rows, seven links a half, one pivot a link, engraved lines on the middle row, pins and screws, end links.
- **Clasp:** curved cover with a raised GS in a frame, U-shaped end pieces, two push buttons, three-fold blades with a stud.

## Wording on the watch

- **Dial:** GS; Grand Seiko; SPRING DRIVE; 5 DAYS; JAPAN 9RA2; -0AA0 T 1.
- **Back ring:** WATER RESISTANT 10BAR; STAINLESS STEEL; MADE IN JAPAN J; 9RA2-0AB0; A4 in a box; an arch mark over a bar; and
  000000, which is what the maker's own pictures show in place of a serial number.
- **Back crystal:** Grand Seiko round the lion. **Bridge:** GS, Grand Seiko, 5 DAYS. **Crown and clasp:** GS.
  **End links:** 117.
- **Movement's outer plate:** SEIKO TIME CORP., filled with blue, seen past the back's ring from the side.
- **Left plain:** the inside of the clasp blades, which no picture shows. The movement's outer plate carries two more lines across
  from the crown. The maker's macro shows only their beginnings, "THIRTY E" and "9RA2A J"; no picture has the rest, so they are
  not drawn. Back ring and rotor cover the place.

## Straps

One: the steel bracelet. The maker lists no other.

## Behaviour

- The hands and the date follow the reader's clock. The seconds hand moves without steps, straight from the milliseconds.
- The rotor hangs as the watch is turned. Pressing it through the back sends it round.
- With a frozen clock (`?time=`) the rotor rests as in the maker's pictures, its windows over "5 DAYS" and the reserve fan.

## Lume

None. No source mentions luminous material and none shows on any picture. In the night view the watch is dark. This is inferred:
no page says "no lume" in so many words.

## Tricks, stated

- The dial's ripple is a colour picture and a surface picture made in code from noise, not a copy of the real pressing. It has
  the real one's grain, direction and scale, not its exact waves.
- The fine cut lines on the markers are a surface picture: as real edges they broke up into dots.
- The polished steel keeps a least amount of pale room in its reflection, so no polished face goes black. The links' flanks and
  the clasp's sides have a room of their own with broad light and shade: they all face one way and would show one flat tone.
- The date is painted on one disc face that is redrawn at midnight.
- The reserve hand stands still.

## Light

`about.light` is unchanged.

## Estimates

- From sister watches with the same case and bracelet: the side profile (SLGA025), link length, clasp and its GS plaque
  (SLGH005, SLGA025). No photograph of this watch's own clasp was found, so its steel letters are not confirmed.
- By eye: depth of the ripple; the inner facet of the lugs; crown chamfer; heights of hands and markers above the dial; everything
  inside the clasp; the hidden depths inside the movement (next section).


## The movement's heights

Rebuilt 2026-12-31 at their real depth. In mm against the raised middle of the bridge, plus toward the glass. [R]: measured on the
maker's low view of the bare 9RA5, the same movement without the reserve display, its camera solved from the bridge's bores (0.6 to
1.0 pixels at 34 to 37 to the millimetre), good to about 0.1. SJX and Time+Tide show two crops of that one picture, so it is one view
and not two. The maker's macro of the 9RA5 (`movement-9ra5-04`), from the other side and solved more coarsely (5 pixels), agrees on the
bearing and the rotor within 0.2. Check: from the bearing's top to the movement's lower edge it gives 4.98; the maker says 5.0.

| Part | Height | |
|---|---|---|
| Bearing: toothed ring; still middle | +1.03; +0.87 | [R] |
| Rotor's weight: face; foot | +0.86; -0.47 | [R] 1.33 thick, its outer edge cut off at 45 degrees, 0.41 deep |
| Rotor's arms: face; underside | +0.47; +0.14 | [R] |
| Bridge: raised middle; underside | 0; -1.05 | [R] |
| Bridge's lower rim | -0.25 | [R], weak: the two views disagree (-0.40 and +0.1); an error of 0.35 in four traced places would explain both, with the rim here |
| Floor of the reserve display | -0.50 | [E] |
| Drum on the crown's side, teeth's top | -1.35 | [R] to 0.3 |
| Big barrel, teeth's top; its lid | -2.26; -1.25 | [R] to 0.25; [E] |
| Main plate | -2.60 | [R] |
| Glass over the bearing | 1.57 | [E] |

`tools/movement-depth.mjs --check` compares the built shapes with these. The shade under the rotor and down the bores is
`site/watch3d/kit/movement-shade.js`, and it follows the rotor round.

**With the rotor off** the bearing's still middle stays on the bridge with its three holes and hollow screw. No picture of the calibre
without its rotor was found, so the turned shoulder round its foot is [E]. The dark ring with the balls in it belongs to the running
bearing and goes with the rotor. The bores that the rotor covers were traced from the other pictures of the plan.
## Known faults

- On the back ring, "STAINLESS STEEL" and "9RA2-0AB0" fade when the ring catches the light square-on.
- The lion on the back crystal is faint from straight behind and clearer from a low angle.
- The bridge goes a plain mid-grey at steep tilts.
- The crown's teeth are darker in their valleys than on the photographs, in the classic light most of all.
- The "117" on the end links reads as dark print rather than a stamping.
- In the display case the dial is a little darker than on the press photographs; in the classic light it matches them.
- The solid part of the clasp's end piece is 1.7 mm long; one photograph of a sister watch reads nearer 2.6.
- 84 very small triangles in the movement face against their normals. They do not show.

## Not done

- The clasp does not open and the crown does not turn.

## Measures

- 2,477 lines in 16 files. 492,444 triangles in the hero view, shadow pass counted; 98 draw calls; 20 textures by day.
- Triangles by part, without shadows: bracelet 104,520; movement 64,160; clasp 32,768; back 19,192.
- On screen 2.2 s after the page opened, on an RTX 5090 that other builds were using at the same time.
- Front proportions, taken from 520 mm away and set beside the maker's cutout and its square-on picture on the scale of the dial
  opening: 16 figures, all within 3%; the furthest off is the crown's reach, 2.6% long.
- Dial blue in the classic light: mean 30, 43, 72 and saturation 0.58, against 30, 40, 67 and 0.56 on Monochrome's front picture
  and 34, 40, 62 and 0.45 on Time+Tide's. In the display case: 20, 30, 52 and 0.61.
- Bracelet: 14 links, 21.3 mm wide at the lugs and 20 at the clasp, 141.4 mm round, largest turn between two links 26 degrees,
  at least 0.138 mm between neighbouring links.

## Checks run on the finished watch

On an RTX 5090, window 1440 x 900 at scale 2, clock 10:08:30, zone Asia/Tokyo:

- Strict six views in the classic light, the display case and at night: exit 0, no warnings, no console messages.
- `checkDims()` empty, and seen to fail with a crystal 0.2 mm too high. `tools/watch3d-loopcheck.mjs`: PASS, and seen to fail
  with a clasp too short to reach.
- No polished face goes black: every 10 x 10 px block that lies wholly on polished steel, in all six views and both lights. The
  darkest are a few blocks in the valleys of the crown's teeth, at 54 of 255.
- Hands right at 23:59:59, 00:00:01, 06:15:45, 09:30:00 and 10:08:30; the date right over midnight and month ends; the seconds hand
  moved in each of 59 frames, by 0.12 degrees at most (a tick is 6).
- A real pointer: a press on the rotor from the Back view swings it a full turn; a drag on the dial turns the watch.
- Wrist view: wearer, above, side and dusk, no warnings; the W key turns it on and off.
- Flat dial with its still, and the page without 3D: clean console, this watch showing.
- `tools/data.mjs --check` and `tools/embeds.mjs --check` pass. No change in the kit, the tools or another watch. The
  GMT-Master II's strict run is the same as before this work: 736,705 triangles, 253 draw calls, no warnings.

## Not checked

- Firefox, Safari and a phone. Frame rate on a slow graphics card.
