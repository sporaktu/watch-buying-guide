# Rolex Oyster Perpetual, 41 and 36 mm (134300, 134303, 126000, 126003): what the 3D models are built from

Research for `site/watch3d/families/oyster-perpetual/` and its two sizes, `site/watch3d/watches/oyster-perpetual-41-opus56/`
and `site/watch3d/watches/oyster-perpetual-36/`. Written 2026-12-22. The first 41, the green 124300, has its own note:
`oyster-perpetual-41-opus56.md`. Figures are millimetres.
Marks: **[M]** the maker's, **[P]** press or a specialist dealer, **[R]** read off a named picture, **[E]** estimate.

## The range

Rolex's US list of the Oyster Perpetual, as the web archive kept it on 2026-07-20
(`https://web.archive.org/web/20260720164655/https://www.rolex.com/en-us/watches/oyster-perpetual/all-models`), names 62
versions in five sizes. The same 62 codes, and no other, have a picture in Rolex's 2026 catalogue. The 41 and the 36 are
built; the other 41 versions are listed at the end.

| Reference | Metal | Dials |
|---|---|---|
| 134300, 41 mm | steel | 0001 silver, 0004 green, 0006 pistachio, 0007 beige, 0008 black, 0009 blue, 0010 multicoloured letters, 0012 lavender, 0013 candy pink |
| 134303, 41 mm | steel, yellow gold bezel and crown | 0001 slate |
| 126000, 36 mm | steel | 0001 silver, 0005 green, 0006 turquoise, 0008 candy pink, 0011 pistachio, 0012 beige, 0013 lavender, 0014 black, 0015 blue, 0016 multicoloured letters |
| 126003, 36 mm | steel, yellow gold bezel and crown | 0001 slate |
| 124300, 41 mm | steel, discontinued | 0005 green |

- **Confirmed**, 17: an authorized dealer's priced page on 2026-12-22, or a page of Rolex's saved since 2026-09-01.
  **Probable**, 4: 134300-0007, 134300-0013, 126000-0008 and 126000-0013, on the July list and an older saved page.
- Both greens are current: on the July list, and priced by Ben Bridge on 2026-12-22. The gloss green 124300-0005 is not.
- The letters: Rolex calls the dial "Multicoloured, Jubilee motif": "displays the letters of the Rolex name in a contrasting
  interplay of no fewer than ten colours", "the colours are applied not all at once, but one after the other". Twelve by
  twelve squares, each a sixth of the dial's radius, the same on both sizes; read square by square off the bare dial.
- The slate dials of 134303 and 126003 mark a hundred years of the Oyster: ROLEX and the hour squares are green, and
  100 YEARS stands where SWISS MADE does. Their crown carries 100 in relief under the coronet, where a steel crown has a bar and
  a gold Datejust's two dots: read off the retailer's side view of the 41
  (https://hausmann-co.com/wp-content/uploads/rolex-bespoke-assets-2026/model_feature_assets_landscape/material_landscape/m134303-0001--060.webp).
  The same address for the 126003 has no picture, so the 36's 100 is taken from the 41's.
- Pistachio, beige and lavender are matt lacquer (Monochrome 2025); the green, black and blue of 2025 are matt too. The gloss
  green 124300 is not.
- Markers, coronet and hands: white metal; yellow gold in colour on the silver and the slate dials (read off the pictures).

## The 41 changed in 2025

Monochrome set the 134300 beside the 124300
(https://monochrome-watches.com/rolex-oyster-perpetual-41-ref-134300-pistachio-dial-new-reference-update-124300-lacquered-dial-new-case-review-price/):
lugs "a bit thinner, with a sharper angle at the tip", a bezel "marginally thinner", a larger crown, the lower print "a bit
higher", "a slimmer Oysterclasp". Rolex's own fronts of the two, taken by one camera at one scale, show all but the clasp:

| | 124300 | 134300 |
|---|---|---|
| Across at 9 to 3 | 39.8 | 39.3 |
| Lug tip to lug tip | 47.4 | 46.5 (46 with calipers [P]) |
| Crown across the teeth | 5.9 | 6.9 |
| Dial | 31.0 | 30.4 |
| Thickness [P] | 11.7 | 11.6 |
| Crystal | 34.5 (first build) | 33.6, in a white seat 0.4 wide |

So the 41 has two bodies (`dims.js` and `dims-134300.js`), and a version names the one it wears (`body` in `models.js`).

## The 36

35.8 across the case at 9 to 3 [R], 11.7 thick [P], 43.1 from lug tip to lug tip [R, P], 20 between the lugs [P]. The case is
the Datejust 36's to 0.1 mm wherever both were read, and the crown is the 124300's. The dial is not the 41's made smaller: the
lettering is larger against it, and the batons have mitred, bevelled frames where the 41's have flat, open ends.

## Pictures

- Fronts, 3840 px, 45.81 px a mm, one camera for every size: `https://media.rolex.com/image/upload/q_auto:best/f_png/c_limit,w_3840/v1/a677b2c664f6/catalogue/2026/upright-c/m<ref>`.
- Bare dials, 1500 px at most: the same with `raw-dial-constant-size-with-shadow`.
- Side views, 1080 px, one camera: `https://hausmann-co.com/wp-content/uploads/rolex-bespoke-assets-2026/model_feature_assets_landscape/material_landscape/m<ref>--060.webp`,
  for 134300-0004, 134300-0006, 126000-0001, 126000-0014 and 126000-0016.
- rolex.com answers 403 to plain programs and was not read directly.

## Not found

The open clasp and the clasp's inside for either size, any clasp thickness, and whether the 134300's clasp is narrower as well
as thinner. The clasp is the 124300's, fitted to each size's bracelet [E].

## Sold, and not built

41 versions: the 34 mm (7 in steel 124200; 124205 and 124208 in Everose and yellow gold, two each; 124245RBR and 124248RBR with
diamond bezels, two each), the 31 mm (10 in steel 277200, 277203-0001 in steel and gold) and the 28 mm (7 in steel 276200;
276205, 276208, 276245RBR and 276248RBR, two each).
