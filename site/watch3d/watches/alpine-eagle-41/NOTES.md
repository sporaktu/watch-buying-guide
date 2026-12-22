# Chopard Alpine Eagle 41, reference 298600-3001: how this model was made

**In progress, 2026-12-21 22:15.** Built, main (af23bcaa) merged, close-ups looked at; next: the live clock and press test, tones after softening the light room, main's new default light, the strict six views again, the flat still, the share pages, the GMT-Master II comparison, the @@ gaps in this file, then pull request 85 ready.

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
- **Dial** (`dial.js`): one height field of stamped furrows drives the normals, so the rays catch the light
  as the watch turns. The colour map also darkens the furrow floors and the dial just round the markers.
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
- The crystals' flat faces reflect less than the kit's: about a tenth on the front, about a sixth on the back. At the
  kit's strength the front whited out the dial from low angles and the back veiled half the movement.
- The dial's relief is in its normals, not its outline: seen almost edge on, the furrows do not cut the surface.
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

No picture shows these, so they are judged by eye (`[E]` in the code). Heights could be 0.1 to 0.3 mm off.

- **Heights in the head** (`dims.js`): thickness of both sapphires, the dial, the date disc, the marker tops, the hands, the
  movement's place in the case and the rotor's lowest face.
- **Dial**: furrow depth, 0.03 to 0.095 mm; how far the lume lies under the marker tops, 0.09; six of the ten date
  figures' shapes; one table for the furrows' lean, used all the way round.
- **Movement**: every height but its 4.95 thickness (Chopard) and the outer plates' step of 0.87 below the bridges
  (measured); the parts under the rotor at the lower left; tooth counts; the balance's centre, where two pictures
  disagree by 0.35 mm.
- **Clasp**: half widths of the arms, bow and housing; every depth of cut lettering.
- **Case and bezel**: slot depth, the steps inside the bezel, the relief height of the crown's rose.

## Known faults

- The furrows are a little smoother and wavier than Chopard's, with less beading, and their lightest tones fall short.
- From low angles the dial turns a lighter blue than the real one, which goes nearly navy.
- The minute ring is one even tone; Chopard's runs from dark at the top to lighter at the bottom.
- The balance is a flat pink, and the bridges come close to white from some angles.
- The small foot and cut-outs round the crown are simplified to a plain collar.
- The clasp cap's CHOPARD is hard to read when the cap mirrors something dark, because it is dark on dark then.

## Not done

- The clasp does not open. No engraving inside it, because no picture shows it.

## Measures

@@MEASURES@@

## Checks run on the finished watch

@@CHECKS@@

## Not checked

Firefox, Safari, a phone. The date changing at midnight while the page is open.
