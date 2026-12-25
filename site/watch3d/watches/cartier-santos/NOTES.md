# Cartier Santos de Cartier, large, by default ref. WSSA0018

The part files are shared by the two sizes of the Santos and stand in `site/watch3d/families/santos/`; this folder holds what is the
large's own: its measurements (`dims.js`) and its versions (`models.js`). These notes hold for both sizes; what is the medium's own is in
`site/watch3d/watches/cartier-santos-medium/NOTES.md`. Sources, prices and figures with their marks: `research/watch3d/cartier-santos.md`.
Marks: [M] the maker's page, [R] read off the maker's pictures, [E] estimate.

## The versions

Ten references, each with both bands it is sold with, so twenty versions. It opens as WSSA0018, steel with the silvered opaline dial on
its bracelet.

| Metal | Dials |
|---|---|
| Steel | silvered opaline WSSA0018, graduated blue WSSA0071, graduated green WSSA0062, black WSSA0096 |
| Steel, yellow gold bezel | silvered opaline W2SA0009, graduated gray W2SA0030 |
| Yellow gold; rose gold | silvered opaline WGSA0029; WGSA0018 |
| Steel, black coating | plain black, on molded rubber, WSSA0039 |
| Titanium, blasted | silvered opaline WSSA0089 |

| Unit | Parts | Changes with |
|---|---|---|
| once | crystal | never |
| body | case, crown, bezel, back | metal |
| face | dial | dial |
| hands | hands | the dial's kind of hands |
| band | bracelet and clasp, or strap and buckle | metal, band, strap |

A version whose name ends in `-strap` is the same watch on the second strap that comes in the box. Every shape that differs is built: the
bracelet with its clasp, the leather straps, the rubber strap in steps like links, two folding buckles, raised numerals against flat print,
hands with and without lume.

## Which watch

The current Santos de Cartier large. Left out: the watches with diamonds, the small quartz model, the chronographs, the dual time, the
skeletons, and WGSA0019, which is the rose gold watch sold on straps only.

## What differs from the task

- The medium has no date. Only the large has one, at 6.
- The blue stone is faceted on the Santos and a smooth, pointed cabochon on the Santos-Dumont. It is a synthetic spinel in steel, a
  sapphire in gold, and black on the coated and the titanium watch.
- On the steel and gold watch the bezel's screws are steel; the gold ones are on the bracelet.
- No version has a glass back, so no movement is built.
- The Santos-Dumont is an entry of its own (`site/watch3d/watches/cartier-santos-dumont/`): it shares no shape with this one, comes on
  leather only, has no date and no seconds hand, and is sold in other metals and dials, so its Configure choices would not line up.

## How it was built

Claude Opus 5.6 throughout. The lead measured the maker's pictures, wrote the measurements, the straps, the buckles, the metals and
the Santos-Dumont. Three helpers of the same model built the case, crown, bezel and back; the dials and hands; the bracelet and clasp.
Cheaper helpers (Haiku) did the picture searches.

## What is modeled

- **Case:** one bent body: brushed top and flanks, a wide polished bevel that runs over the crown guards, a notch for the crown.
- **Crown:** seven polished sides and a faceted stone.
- **Bezel:** bent with the case, eight slotted screws at the maker's angles, polished (brushed on the coated watch, blasted in titanium).
- **Dial:** seven faces. Print and numerals follow outlines traced from the maker's pictures. Raised steel numerals on the green, blue
  and gray dials. The date under its window shows today.
- **Bracelet:** an end link and eleven links a side, two slotted screws a link, each joint with its pin and tongue. The five links next to the
  clasp on each side are SmartLinks: a pin's round end on one flank, a long button on the inside.
- **Clasp:** closed: a cover of two half links with the double C on a plaque, two buttons, two pairs of folding blades with their hinges.
- **Back:** hollowed along its length on this size, eight screws, a raised panel with the engraving. The gray QuickSwitch bars lie above and
  below it, and each band has the steel end piece with the hooks they let go.
- **Straps and buckles:** calfskin, alligator, sanded alligator, rubber; two bars of thread around each edge; the large's folding buckle.

## Wording on the watch

- Dial: CARTIER, AUTOMATIC, SWISS MADE. A tiny CARTIER is the thin leg of the V in VII on the printed white and black dials.
- Back: Cartier / SWISS MADE / AUTOMATIC 000000XX / WATER RESISTANT 100m / STAINLESS STEEL 4072. Gold: hallmarks, Au 750 and 4071 in the
  last line. Titanium: TITANIUM 4683 and 000000##. The zeros are the maker's own, in place of a serial number.
- Clasp, inside: Cartier, STAINLESS STEEL. Cover: the double C.
- Left plain: the lower edge of the clasp's blades, where no picture is sharp enough. The three hallmarks on the gold back and two on the
  gold clasp are simple shapes: they cannot be read in any picture.

## Straps

Both bands of every reference are in Configure, under "Bracelet or strap". The kit's own strap list is not used, since a watch may have that or
versions, not both. Colors and thread are read off the maker's pictures of each strap.

## Behavior

Hour, minute and seconds hands from the clock, the seconds in 8 steps a second [E]. The date at 6 is today's. The bezel is screwed down
and nothing can be pressed or turned.

## Lume

| Part | Dials | Color by day | By night | Strength | Source |
|---|---|---|---|---|---|
| Hour and minute hand | green, blue, black, plain black | off-white #f4f5f1 | green #5dffa0 | 0.75 | that they glow [M], day color [R], night color and strength [E] |

Nothing else glows, and nothing at all on the silvered and gray dials. No picture of a Santos glowing was found.

## Tricks, stated

- **The metal mirrors two rooms of its own** (`rooms.js`). Polished metal sees a light one with a slanting soft edge and a gray band where
  the bezel bends away to 12 and to 6; brushed metal sees soft boxes 52 degrees apart, so every link runs from light to dark. The
  rooms stand still, so their lights move over the watch as it turns. In the display case, whose small lamps leave a long bezel and wide links in one
  tone, a share of the same rooms is drawn in the shader. On the wrist the page's own room is mirrored.
- **The flat picture shows the whole square head**, with its lugs and crown (`flat` in `families/santos/build.js`), and is not cut to a circle.
- **What the crown mirrors from above and below is darkened** in its shader, so that its upper and lower facets are graphite, as in the maker's pictures.
- **The stage's three lamps count for a quarter on brushed metal and half on polished.** They lay on it as a white sheet.
- **The brushing is drawn twice:** the kit's fine scratches, and light lines 0.05 to 0.15 mm apart that still show when the whole watch is in the picture.
- **Gold takes its color from a table by brightness** (`RAMP` in `finish.js`), read off the maker's pictures: brown in the dark, pale in the light.
- **Brushed and polished metal have a least light** (`lifted()` in `finish.js`), so no face goes black when it finds no lamp. Night puts it out.
- **The dials are painted in the colors read off the pictures** and worked back through the page's tone curve, so the white does not
  burn out and the black does not go gray. The silvered dial's satin sheen moves with the view, but never goes above its own tone.
- **The crystal reflects less than sapphire and has no blue tint** (`glasses()` in `bezel.js`), or the dial would fade when tipped.
- **Dark fillers** close the joints between links and the space behind the end link.
- **The coated back is lighter than the coating**, or its engraving could not be read.

## Light

No light of its own. Four of the page's six views are set a little farther off or aside (`views` in `build.js`): its own cut off
the bracelet.

## Estimates

- The heights inside the thickness [M]: dial, hands, crystal.
- The depth of the engraving (0.05 mm) and of the slots under the lugs; all rounded edges of 0.12 mm and less.
- How the end link slopes, and the radius of its face.
- The covers of the folding buckles, seen from outside in no picture: brushed with a polished rim. Which hole is in use.
- The beat of the movement: 28,800 an hour is not on the maker's page.

## Known faults

- The engraving on the back uses the reader's own sans-serif type, so its letters differ a little from one device to the next.
- The steel and gold watch's ring at the dial is steel; one maker's picture of the medium could be read as pale gold there.

## Not done

- The clasp and the buckles do not open, and the QuickSwitch bar and SmartLink buttons do not move.
- The movement: every back is closed.

## Measures

- Started 19:20 EST on 2026-12-24.
- Drawn each frame, shadow pass included: 405,152 triangles in 68 draw calls, 14 textures. The GMT-Master II in the same run: 736,705 in 253.
- Nothing changed in `site/watch3d/kit/`. In `tools/` two files changed: the date list in `complications.json`, and `superlatives-check.mjs`, whose
  rule for "the only square watch" went out with that claim.

## Checks run on the finished watch

On an NVIDIA RTX 5090 in headless Chromium, window 1440 by 900 at scale 2, clock 10:08:30 on 26 November 2026.
- Strict six views: no warnings, and the whole watch in every one.
- `checkDims()` is empty and the loop check passes; both seen to fail when broken on purpose.
- `tools/wrist-depth.mjs` at 160, 193 and 215 mm on the bracelet, the leather and the rubber: nothing lies deeper than 0.27 mm (limit
  0.29). `tools/held-depth.mjs` passes for the bracelet, the leather, the rubber and the titanium. `tools/cloth-check.mjs`: no sleeve cuts the watch.
- Every reference looked at from the front and at an angle, and every kind of second strap, in the studio light. All six metals also in the display case, and six versions at night.
- `tools/webkit-options-check.mjs` (WebKit, iPhone 15 profile): each change of version shows in under 1 s.

## Not checked

Firefox, Safari on a Mac, a real phone, the frame rate.
