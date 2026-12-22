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
- **Left plain:** the inside of the clasp blades, which no picture shows. The movement's outer plate ("SEIKO TIME CORP." and
  more) is hidden by the back ring, so its text is not drawn.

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
  inside the clasp; depths inside the movement.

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

@@MEASURES@@

## Checks run on the finished watch

@@CHECKS@@

## Not checked

- Firefox, Safari and a phone. Frame rate on a slow graphics card.
