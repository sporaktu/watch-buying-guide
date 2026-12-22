# Chopard Alpine Eagle 41, reference 298600-3001: how this model was made

**Paused 2026-12-21 20:53 (the PC was overheating).** All nine parts are built, main (985531e) is merged, and the strict six views passed by day (before the merge), by night and in the display case (after it); next: look at those three sets of pictures, shoot the close-ups, check the live clock and the press on the back, bake the still, make the share pages, compare the GMT-Master II, fill in the @@ gaps in this file, then mark pull request 85 ready.

## Which watch

The steel one with the blue dial: 41 mm Lucent Steel, "Aletsch Blue" dial, Calibre 01.01-C behind sapphire, on its
bracelet. Facts, sources, scales and samples are in `research/watch3d/alpine-eagle-41.md`. Everything was measured on
Chopard's own front, back, side and clasp pictures (3307 px wide). Not to be had: Hodinkee's pictures, the inside of the
clasp, the lume in full dark, the 9 o'clock side straight on.

## What differs from the task

- **The bracelet is not three rows.** Each link is one block the full width of the band with a raised polished cap across
  its middle (Chopard: "a single ingot-shaped link, topped by a raised central cap").
- **No stripes on the movement.** Chopard says snailed bridges and a circular-grained plate, and its picture shows that.
- **41 mm is across the two flank blocks**, 9 to 3. The round bezel is 39.7.
- "Aletsch Blue" is Chopard's catalogue name (2023); its product page only says blue.
- The standard for "one smooth band" is Chopard's side picture, not an Oyster's: these links are flat blocks, and each
  joint bends twice, a few degrees at each pin.

## How it was built

Claude Opus 5.6 led and built the foundation, hands, back ring, bracelet, clasp and light. Three Opus 5.6 builders made
the case and bezel, the dial and markers, and the movement. Haiku runners fetched pages and pictures.

## What is modelled

- **Case** (`case.js`): brushed barrel and lugs, polished chamfers, four polished flank blocks, the polished cap between
  each pair of lugs, a nine-fluted crown with the compass rose in relief on a blasted field.
- **Bezel** (`bezel.js`): brushed 12 to 6, polished bevel, eight slotted screws, the crystal.
- **Dial** (`dial.js`): one height field of stamped furrows drives the normals; nothing about the light is painted.
- **Markers, hands** (`markers.js`, `hands.js`): applied numerals and batons with lume; the seconds hand has the feather.
- **Back** (`back.js`): the ring's lettering is cut into it; eight screws, sapphire.
- **Movement** (`movement.js`, `movement-parts.js`): bridges, wheels, jewels, screws, balance and a rotor that turns.
- **Bracelet** (`band.js`, `links.js`, `bracelet.js`): eleven links a half and the clasp's, two pins a link, each pair
  joined by a figure-8 connector. `band.js` has its own solver, because the kit's bends once a link.
- **Clasp** (`clasp.js`): the two links that meet at the seam under one long cap cut with CHOPARD; two arms, the bow, the
  housing and a pusher at each flank.

## Wording on the watch

Dial: CHOPARD, CHRONOMETER, SWISS, MADE. Back ring: ALPINE, EAGLE, a compass rose, the script Chopard. Clasp cap: CHOPARD.
Movement: CHOPARD, THIRTY-ONE (31) JEWELS, CAL. 01.01-C on the bridge; GENEVE, CHOPARD, SWISS on the rotor. All read off
Chopard's pictures. Left out: the "8600" and serial number that Deployant's own watch has on the back ring, and the serial
on the press picture of the bare movement, because each belongs to one watch.

## Straps

None. The bracelet is part of the case.

## Behaviour

Hands and date follow the reader's clock; the seconds hand steps eight times a second (4 Hz). A press on the back or the
movement pushes the rotor round, one way and then the other. Nothing moves by itself when the clock is pinned.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Numerals, batons, hour and minute hand | `F.lume` | #62e0cf | 1 | Super-LumiNova X1 (Chopard); colour from a copy of Chopard's dim studio picture (Horobox) |
| Twelve squares of the minute ring | `F.lumeRing` | #62e0cf | 0.85 | the same |

The seconds hand has none.

## Tricks, stated

- The steel mirrors a room drawn for this watch (`room.js`), not the site's studio.
- The crystal's flat faces reflect about a fiftieth of what the kit's do; at the kit's strength they whited out the dial
  from low angles.
- The grooves beside the caps, the slots and the pin holes have dark floors, not computed shadows. Link ends carry a baked
  darkening.
- The date disc is a patch behind the window, redrawn when the day changes.
- The inside of the clasp is closed shapes: the pushers do not press and the clasp does not open.

## Light

`about.light` is unchanged. The steel has its own light room because in the kit's studio the brushed bezel read 25 to 40
levels (of 255) darker than in Chopard's front picture and its polished bevel was dark on the diagonals, where the maker's
is nearly white. Hands and numerals keep the kit's studio: in the bright room they lost their facets.
@@TONES@@

## Estimates

@@EST@@

## Known faults

@@FAULTS@@

## Not done

- The clasp does not open. No engraving inside it, because no picture shows it.

## Measures

@@MEASURES@@

## Checks run on the finished watch

@@CHECKS@@

## Not checked

Firefox, Safari, a phone.
