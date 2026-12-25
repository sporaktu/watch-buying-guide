# Cartier Santos-Dumont, large, by default ref. WSSA0085

Sources, prices and figures with their marks: `research/watch3d/cartier-santos-dumont.md`. Marks: [M] the maker's page, [D] a dealer's photograph,
[R] read off the maker's pictures, [E] estimate. The parts are this watch's own; from the Santos (`site/watch3d/families/santos/`) come only the
tools for sweeping surfaces, print, straps and metals.

## The versions

Seven references of the large size. It opens as WSSA0085.

| Metal | Dials |
|---|---|
| Steel | silver sunray WSSA0085 (quartz) |
| Steel, yellow gold bezel | silver sunray W2SA0046, gray sunray W2SA0036 (quartz) |
| Steel and black lacquer | black with cut squares WSSA0046 (hand-wound) |
| Yellow gold | blue sunray WGSA0115 (quartz), silver sunray WGSA0139 (hand-wound) |
| Rose gold | silver sunray WGSA0116 (quartz) |

| Unit | Parts | Changes with |
|---|---|---|
| once | crystal | never |
| body | case, crown, bezel | metal |
| back | back | metal and movement |
| face | dial | dial |
| hands | hands | dial |
| band | strap, buckle | strap and metal |

## Which watch

The current Santos-Dumont in its large size, 43.5 by 31.4 mm. Left out: the small and the extra-large, and limited pieces no longer sold.

## What differs from the task

- It is thinner and on leather, as believed, but an entry of its own and not a version of the Santos: no part has the same shape, the
  crown has a pointed cabochon, and there is no date, seconds hand, bracelet or QuickSwitch.
- Most of them are quartz. Only the lacquered one and one gold one are wound by hand (430 MC).
- It resists water to 3 bar, not 10.

## How it was built

Claude Opus 5.6 throughout; cheaper helpers (Haiku) did the picture searches.

## What is modeled

- **Case:** one slim bent body, brushed, with a narrow polished bevel; on WSSA0046 its top is black lacquer between thin steel lines.
- **Crown:** a ring of 16 beads and a smooth, pointed stone.
- **Bezel:** a polished frame that falls away outward and bends with the watch, eight slotted screws, steel rings around them in the lacquer.
- **Dial:** four faces. Silver with flat black numerals and two squares pressed in as fine gray lines; gray and blue with raised gold numerals and a sunk square of 180 rays; black with
  raised steel numerals and thirteen squares cut one inside the other.
- **Back:** four slopes to a square panel, four screws, engraved by metal and movement.
- **Strap:** alligator with large square scales, beige lining, two loops, a pin buckle like a C with a point, and at each lug a
  gray end piece with the small ball that draws the spring bar back.

## Wording on the watch

- Dial: CARTIER; SWISS and MADE inside the minute track. A tiny CARTIER in the V of VII on the silver dials.
- Back, quartz: Cartier, a double-C monogram, STAINLESS STEEL, SWISS MADE, WATER RESISTANT, 000000XX and 4228 (steel), 4240 (steel and gold,
  with a gold hallmark plate) or 4227 (gold). The maker shows the steel and gold back; the other two follow dealers' photographs of the
  versions before [D].
- Back, hand-wound: Cartier, Santos-Dumont's signature (WSSA0046) or the monogram (WGSA0139), mécanique, 4298 or 4297; WATER RESISTANT and
  SWISS MADE on the two slopes.
- Left plain: the buckle. No lettering can be seen on it in any picture. The hallmarks are simple shapes: they are too small to read.

## Straps

One strap a reference, as sold.

## Behavior

Hour and minute hand from the clock. No seconds hand and no date. Nothing can be pressed or turned.

## Lume

None. At night the watch is dark, as the real one is.

## Tricks, stated

- The two rooms the metal mirrors, its least light, the gold's colors, the dials' colors and the clear crystal are the Santos's: see its notes.
- **The 180 rays and the black dial's grooves are drawn as light and shade** on their flanks, not cut. The sunk square and the
  plate with the name are cut.

## Light

No light of its own. Two of the page's six views (hero and back) are set aside a little: its own cut off the strap.

## Estimates

- The heights inside the thickness [M], the depth of the sunk square (0.09 mm) and of the engraving (0.05 mm).
- The strap's width at the buckle (14.8 mm), its holes and which one is in use.
- The steel and the gold quartz backs' lettering places, from the versions before.

## Known faults

- Cartier does not name the quartz caliber, so nothing here does.
- On wrists of 193 mm and more the back stands 0.5 to 1.3 mm off the skin: the strap carries it.

## Not done

The buckle does not open and the spring bars do not move. The movement is not built: every back is closed.

## Checks run

- Strict six views: no warnings, and the whole watch in every one. 317,029 triangles in 87 draw calls, 15 textures.
- `checkDims()` and the strap's own check are empty; the first seen to fail when broken on purpose.
- `tools/wrist-depth.mjs` at 160, 193 and 215 mm, and on the feminine arm at 125 and 150 mm: under the limit of 0.29 mm.
  `tools/held-depth.mjs` passes. `tools/cloth-check.mjs`: no sleeve cuts the watch.
- All seven versions looked at from the front, at an angle and from behind.
- `tools/webkit-options-check.mjs` (WebKit, iPhone 15 profile): each change of version shows in under 1 s.

## Not checked

Firefox, Safari on a Mac, a real phone, the frame rate.
