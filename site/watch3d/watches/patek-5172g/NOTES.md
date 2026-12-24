# Patek Philippe 5172G: how this model was made

## Which watch

White gold chronograph, 41 mm, hand-wound calibre CH 29-535 PS behind glass, in the two versions the maker sells: **5172G-001** (varnished
blue dial, navy calfskin with a nubuck finish) and, under Configure, **5172G-010** (rose-gilt opaline dial, charcoal numerals and hands, shiny
brown alligator). Facts, sources, scales and samples: `research/watch3d/patek-5172g.md`. Almost everything was measured on the maker's own
pictures (3,840 px wide), the calibre on its straight picture of the bare movement, its macro of the cased one and an angled close-up; how the
levers move comes from Patek's own patents. Not to be had: a picture of the lume glowing, the clasp open, the movement below its bridges.

## What differs from the task

- Right as given: both references, 41 by 11.45 mm, calibre 29.6 by 5.35 mm, column wheel, horizontal clutch, box crystal.
- Found: US$97,150 before tax for each; 20 mm between the lugs, 49.3 mm lug to lug (both measured, neither is in print); a white gold
  fold-over clasp with the Calatrava cross; white gold numerals and hands with luminous paste.
- The 010 is more than a salmon dial: hands, numerals, print, snailed sub-dials, lume, strap and thread differ, it has a luminous dot at 4 and
  at 8, and its seconds scale leaves out 20 and 40 there.

## How it was built

Claude Opus 5.6 led and built the foundation, the hands, bezel, crystal, glass back and the whole calibre. Three Opus 5.6 builders made the case
with crown and pushers, both dials, and both straps with the clasp. Haiku runners fetched pages and pictures. 23 December 2026, from 19:28.

## What is modelled

- **Calibre** (`movement*.js`, `chronoworks.js`), all real parts at the places read off the maker's pictures:
  - the pearled main plate with its gilt recesses; striped bridges and cocks with rounded, polished bevels; polished sinks, screws and steady
    pins; rubies, four of them in gold chatons; the wide black-polished cap of the column wheel; straight-grained steel levers;
  - the going train to the escape wheel, with pallets, a balance with four Gyromax weights and its spring, beating eight times a second;
  - the stopwatch works: column wheel, clutch lever with its wheel, blocking lever, hammers, heart and snail, minute rocker, minute counter with
    its jumper, bolt, springs and the pushers' levers.
- **The pushers run it.** `chrono.js` is the one state both the dial's hands and the levers read. Upper pusher: the column wheel turns one tooth,
  the clutch drops in, the blocker lifts; again, and it all stops. Lower pusher: the hammers fall on the hearts. Turn the watch over to see it.
- **Case** (`case.js`): band with bevels, three-tier lugs, wells for crown and pushers, spring bars, hallmarks under the lugs. **Crown and
  pushers** (`crown.js`): 22 flutes, the cross in relief; guilloche of 30 rays on each pusher.
- **Bezel and box crystal** (`bezel.js`), **cover and back glass** (`back.js`), **hands** (`hands.js`).
- **Dial** (`dial.js`, `numerals.js`): sunk sub-dials, all print as outlines traced from the maker's pictures, applied numerals with rims and paste.
- **Straps** (`band.js`, `strap.js`): two leathers from one path, twisted thread as real geometry, pale lining with the stamped cross, holes, two
  loops. **Clasp** (`clasp.js`): the pierced cross in its ring, ears and pin, two folded blades.

## Wording on the watch

Every line is listed in the research file. Three things to know:
- The serial number **7234712** is the one on the maker's own public picture of this watch. The bare calibre in another of its pictures has a
  different one, as every movement does.
- Left off because no picture shows them clearly: three tiny hallmarks on the clasp's blade. The lozenge mark under the 11 o'clock lug has only
  the strokes that can be seen.
- PATEK PHILIPPE / GENEVE on the clasp's blade is set in the site's Jost font. The wordmark on the dial and all engraving on the calibre are
  drawn by hand, not set in a font.

## Straps

One for each version, changed with it. Neither is offered on the other.

## Behaviour

- Hour, minute and small seconds follow the reader's clock; the small seconds step eight times a second.
- The stopwatch: start, stop, start again from there, and zero only when stopped (the lower pusher goes in a quarter of the way while it runs). Its
  minute hand jumps once a minute.
- The balance, escape wheel and train always run. With the clock pinned nothing moves.

## Lume

| Part | Version | Colour | Strength | Source |
|---|---|---|---|---|
| Numerals, hour and minute hands | 001 | `#58f0a0` | 0.75 | which parts: [M]; colour inferred from the pale green paste |
| Numerals, hour and minute hands, two dots | 010 | `#7fd8ff` | 0.6 | which parts: [M]; colour inferred from the white paste |

Nothing else glows. No picture of either in the dark was found.

## Tricks, stated

- **The white gold mirrors a dim room under the lamps** (`finish.js`, `RoomGold`). Both of the site's lights are nearly black between their lamps, and
  the polished case went black there. It follows the light, is gone at night and is off on the wrist.
- **The calibre has its own shade** (`movement-shade.js`): a map worked out from all its outlines darkens what lies low beside something high. A lamp's
  shadow cannot darken polished metal. It is drawn for the stopwatch at zero and does not move with the levers.
- The stripes are Patek's one-sided slope, drawn by a shader as one field over all bridges; pearling and grain are shaders too.
- The crystals reflect far less than real sapphire, so dial and movement stay readable.
- The brown alligator holds back the brightest reflections and nearly all of its shine at a glancing angle (`strap.js`): flat sides of the loops went as
  white as metal under a studio lamp.
- The movement, the back and the crown cast no shadows: the one lamp that casts them stands before the dial.
- The clasp is folded for good. Between the calibre and the dial there is nothing.

## Light

`about.light` is not set: the stage's lights are unchanged.

## Estimates

- Every height inside the calibre: worked out from two pictures, good to about 0.2 mm. How far each lever turns, and the balance's swing.
- Tooth counts are counted on the picture for the wheels that are seen (80 driving, 73 clutch, 160 stopwatch, 75 second, 66 third, to
  about 2 teeth); 72 on the fourth and 20 on the escape wheel are estimates. What the bridges hide is left out.
- Depths in the head: dial level, hands' stack, crystal 1.2 thick, numerals 0.32 high, sub-dials 0.16 deep.
- The lugs' undersides at the root, the spring bars' place, the wells round the pushers, the height of the cross on the crown.
- The clasp's blades: all sizes and heights. How long the leather takes to climb over them. Lume colours at night.

## Known faults

- **001 dial:** up to 19% too bright at the bottom in the studio light and about 20% too dark at the top in the display case. The maker's picture
  fades more from top to bottom.
- The calibre's steel levers are about a third darker than on the maker's picture, which is lit flat; the bridges are within about 7%.
- On a 160 mm wrist the leather rises over the clasp's end close to the 6 o'clock lugs.
- The upper pusher sits 0.15 mm too far out, the lugs' second groove is up to 0.1 mm off.
- Sub-dial rings are up to 0.056 mm off: they stay on the hands' pivots, while the pictures put them a hair higher.
- The 010's numeral rims lack the thin bright inner line, the 001's look a little flat in the display case.
- The pallets' fork reads faintly.

## Not done

- Setting and winding: the crown does not pull out or turn. The 5172 on any strap but its own.

## Measures

25 files of code, 3,224 lines. 962,075 triangles for the 001 and 981,555 for the 010 with shadows, 197 draw calls, 166 geometries,
15 textures as the shot tool counts them.
**Over the 850,000 of the playbook, under its limit of 1,250,000, because of the calibre:** its 189,000 triangles are the point of this watch. Next
largest: case 119,000, strap 141,000 to 155,000 (the thread).

## Checks run on the finished watch

All on an NVIDIA RTX 5090, window 1440 by 900 at scale 2, clock 10:08:30, zone Asia/Tokyo, unless said otherwise. Tools and logs are kept outside the
repository.

- Strict six views (`tools/watch3d-shots.sh`): both versions by day and at night, the 001 also in the display case: exit 0, no warnings.
- Close-ups in the display case: dial, crown, lug, pusher, whole calibre, bridges, balance, works, Seal, clasp, strap.
- A real mouse on the running page: both pushers (14 checks: travel, hands, column wheel, clutch, block, stop, restart, zero) and three switches of
  version each way with the same counts every time; the hands follow the machine's clock.
- `tools/wrist-depth.mjs` at 160, 193 and 215 mm, both versions: deepest 0.26 mm (limit 0.29).
- Dark polished faces: none under a brightness of 60 in the six views, in either light.
- Calibre in node: nothing cuts into anything else in seven states of the stopwatch, but for wheels in mesh, tips on their columns and springs in their feet.
- `checkDims()`, `checkCalibre()` and the strap's own check are empty, and each was seen to fail with a wrong figure.
- Flat dial with and without WebGL on the software renderer: console clean. `tools/data.mjs --check` and `tools/embeds.mjs --check` pass.
- GMT-Master II unchanged: 736,705 triangles, 253 draw calls.

## Not checked

Frame rate, Firefox, Safari, a phone.
