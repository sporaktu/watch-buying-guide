# Citizen Tsuyosa Automatic, NJ0151-53M: how this model was made

## Which watch

The **Citizen Tsuyosa Automatic, reference NJ0151-53M**: 40 x 12.1 mm steel, turquoise sunray dial (Citizen calls it sky blue), polished
bezel, crown at 4 o'clock, date under a lens on the flat sapphire, Citizen's calibre 8210 behind a glass back, on its three-row steel
bracelet with a fold-over clasp. $495 on Citizen's US site on 22 December 2026. Facts, pages, scales and colour samples are in
`research/watch3d/citizen-tsuyosa.md`.

The Configure panel changes the dial. All seven are Citizen's own references on this case and bracelet, each at $495:

| Dial | Reference | Print |
|---|---|---|
| Turquoise (default) | NJ0151-53M | black |
| Yellow | NJ0150-56Z | black |
| Green | NJ0150-56X | white |
| Blue | NJ0150-56L | white |
| Black | NJ0150-56E | white |
| White | NJ0150-56A | black |
| Burgundy | NJ0150-56W, sold out that day | white |

## What differs from the task

- **The price is $495, not about $450.** $450 was the launch price; the page showed $396 under a promotion.
- **The turquoise watch is an NJ0151, not an NJ0150.** Case, bracelet and movement are the same.
- **The movement is signed Citizen, not Miyota.** Miyota is Citizen's movement maker and sells the same family; the engraving on this one
  reads JAPAN / CITIZEN / WATCH CO.
- **Ruled out:** NJ0151-53W, -53X and -53Z (sold out), NJ0152-51X (gold tone), NJ0156 (Disney dials), NJ0157-81L (leather), NJ0200 (37 mm).

## Wording on the watch

| Where | Words | Read off |
|---|---|---|
| Dial | CITIZEN in the maker's serif letters; AUTOMATIC | the maker's front picture |
| Back ring | CITIZEN, W.R.5BAR, JAPAN MOV'T, 8210-S126967, 123456789, SAPPHIRE, ST.STEEL | the maker's back picture; places and sizes off a square-on press photograph |
| Rotor | JAPAN / CITIZEN / WATCH CO., 8210, TWENTY-ONE 21 JEWELS, an arrow | the same two |
| Clasp cover | CITIZEN | the maker's back picture |
| Crown | nothing: its end is plain | a press macro |

`123456789` stands on the maker's own picture where a sold watch has its serial number, so it stands here. No picture shows the inside of
the clasp's blades closely enough to read, so they are plain.

## How it was built

| Part | File | Who |
|---|---|---|
| Sizes, bracelet loop, finishes, options, assembly, case, crown, bezel, crystal, back | `dims.js`, `band.js`, `finish.js`, `models.js`, `index.js`, `case.js`, `crown.js`, `bezel.js`, `crystal.js`, `back.js` | the lead, Claude Opus 5.6 |
| Dial in seven colours, date disc, hands, date lens | `dial.js`, `faces.js`, `hands.js`, `lens.js` | a Claude Opus 5.6 builder |
| Bracelet, end links, clasp | `bracelet.js`, `links.js`, `endlink.js`, `clasp.js` | a Claude Opus 5.6 builder |
| Calibre 8210 | `movement.js`, `movement-parts.js` | a Claude Opus 5.6 builder |
| Searches, prices and picture downloads | none | Claude Haiku runners, three starts |

Started 15:42 on 22 December 2026.

## What is modelled

- **Dial:** a sunray plate, fourteen applied bars with white lume, twelve printed lume squares, 48 minute strokes, the bevelled date window
  with the disc under it, and the steel wall round the dial that mirrors the print.
- **Hands:** roofed hour and minute hands with a lume slot let into the ridge, a needle for the seconds, each on its own hub and pipe.
- **Crystal:** a flat sapphire with a bevelled edge and the date lens standing on it. The lens magnifies: what lies under it is drawn again,
  larger, and shifts as the watch turns.
- **Case:** brushed top and lug slopes, polished flanks and bezel, a scoop for the crown, the turned underside of the lugs, a brushed drum.
- **Back:** the engraved polished ring with six slots, the sapphire with its pale edge.
- **Bracelet:** half-moon links in three rows, brushed outer rows and polished centres, 9 links on the 12 o'clock half and 8 on the other,
  end links with their spring bars, pins and slotted screws in the flank where the maker's side picture shows them.
- **Clasp:** the arched cover with three spring-bar holes, two push buttons, the two folded blades with their rolled hinge, the box at their end.
- **Movement:** main plate, train bridge on three levels, balance bridge with its regulator, shock setting, wheels, jewels, screws, the
  swinging balance with its spring, the rotor with its sunk lettering.

## Straps

One: the steel bracelet, with all its links as sold. The wrist view takes links out to suit the wrist.

## Behaviour

- The hands follow the reader's clock. The 8210 makes 21,600 beats an hour, so the seconds hand steps six times a second.
- The date disc turns at midnight. The date is read through the lens.
- The balance swings and the rotor hangs, turning as the watch is turned. A press on the back glass spins the rotor.
- The Configure panel changes dial, hands and lens; case, bracelet and movement stay as they are.
- With the clock pinned (`&time=`) nothing moves, and the rotor is held to the lower left so that the balance shows.

## Lume

| Part | Material | Source |
|---|---|---|
| Fourteen bars, hour and minute hands | `F.lume`, `F.lumeHand` | 12&60's picture in the dark: green with a little blue |
| Twelve printed squares | `F.lumePrint`, three quarters as strong | the same |

The seconds hand, the minute strokes and the names do not glow. The faint green outside the squares is their reflection in the wall
round the dial.

## Tricks, stated

- **The sunray is worked out in the shader** from the eye and the lamp, in the colours sampled off the maker's pictures, so the dial keeps its
  colour as the watch turns instead of washing out.
- **The wall round the dial looks up the print in its mirror line** by arithmetic; it is not a real reflection.
- **The lens is a thin lens by calculation**, not refracting glass. Seen steeply from the side, a real dome holds the date a little longer.
- **Polished steel has its own small room to reflect** (`finish.js`), so no broad face turns black against the page.
- **The hands and the bars mirror one bright window more than the room has**, high on the left, as on the maker's pictures. It is off on the wrist.
- **The flat ends of the links and the clasp's walls mirror the same room with its dark window bars faint.** A flat face shows only a few
  degrees of the room, so one bar filled a whole end and turned it black. The real ends are pale all over.
- **Both sapphires are thin additive shells** whose own reflection is turned down, as a coated crystal's is.
- **Dark strips close the gaps behind the links**, so no daylight shows through the band.

## Light

The watch keeps the site's light and sets none of its own. The checks were run in the shot tools' original light and in the display case.

## Estimates

- The thickness of both sapphires, of the dial plate and of the hands; the depth of the date disc under the dial.
- The heights of the movement's smaller parts, and the depth of the main plate's lower level. The rotor, the train bridge and the main plate are Miyota's drawing of the 8215, a sister calibre.
- The width of the clasp's upper blade, and the shape of the opening over the barrel where the rotor hides it.
- Pins on the side of the bracelet away from the crown: no picture shows it, so it is plain.

## Known faults

- In the wrist view the clasp's cover ripples a little along its edge. The kit bends every corner to the bracelet's inside line, and on
  this watch the folded blades' hinge stands further in than the links beside it, as on the real clasp. A clasp moved as one stiff piece
  would cure it; that is a change to the kit, so it is not made here.
- No photograph shows the movement under the heavy side of the rotor, from about 11 to 1 o'clock seen from behind. Bridge and plate run on
  plainly there, and that ground shows when the rotor hangs.
- The movement is a little cleaner than the real one: the main plate's casting has softer grain and neater edges than on the macros, and the
  bridges' fine brushing fades from about 100 mm away.
- Off the wrist, the closed bracelet stands a little rounder and wider than on Citizen's profile picture.
- The tiny square code on the balance bridge cannot be read on any picture and is left out.
- The two numbers on the back are those of the maker's own picture; every watch sold has its own.

## Not done

- The clasp does not open and the crown does not pull out.
- The 37 mm Tsuyosa and the two-tone versions are other cases and are not among the options.

## Measures

| What | Real watch | Model |
|---|---|---|
| Case, 3 to 9 o'clock | 40 mm (Citizen) | 40.0 mm |
| Thickness | 12.1 mm (Citizen) | 12.1 mm to the flat crystal; the date lens stands above it |
| Lug to lug | 45 mm (press) | 45.0 mm |
| Links | 9 on the 12 o'clock half, 8 on the other (Citizen's profile picture) | the same |
| Bracelet width | 22.3 mm at the lugs, 18 at the clasp (read off pictures) | the same |
| Bracelet, once round | not published | 194 mm |
| Turquoise, mean round the dial | 146, 189, 196 (Citizen's front picture) | 145, 190, 196 |

**The front against Citizen's own front picture**, laid one on the other at 60 pixels to the millimetre: case outline, bezel, crystal, bars,
minute strokes, print, hands and lens fall within a line's width. Case width row by row, seen from 500 mm as Citizen's camera saw it: within
1.2% from the centre to 21 mm above it, 2.3 to 3.0% narrower at the lower lugs. The rows with the crown differ by up to 4.7%, because the
crown is seen from a slightly different angle. From nearer the lugs look narrower still, as they would on the real watch.

**The seven dials**, mean colour round the dial against Citizen's catalogue pictures: typically 5 to 12 levels of 255 apart, burgundy the
most, because it is kept a little lighter than Citizen's nearly black lower rim.

**Size:** 294,798 triangles, 94 draw calls, 15 textures, on screen after 1.7 seconds.

## Checks run

- Six views in the studio light, in the display case and at night, and 16 close-ups: exit 0, no warnings.
- `checkDims()` empty and `tools/watch3d-loopcheck.mjs` passes; both were seen to fail on a copy broken on purpose.
- Openings in case and crown: drawn from 84 sides, no pixel shows the inner side of a face. Before the last round the case's top and its side
  bevel stood up to 0.17 mm apart at the lugs, and the crown's scoop had two openings of 0.2 mm at its feet; both are closed.
- From low angles a line of background shows between each lug and the first link. That gap is on the real watch too (tbz_4, square on from
  behind).
- Dark faces: the script's strict verdict is FAIL in both lights. Under 1% of the steel is darker than 60 of 255 in the studio light and at
  most 2.3% in the display case: the centre links' curves, the back's rim, thin parts of the bezel and the case side. Looked at in all six
  views, no whole face goes black.
- Live clock at six steps a second, a press on the back glass, the W key and the console: pass.
- All seven dials put on twice round: about 140 ms each, no growth in memory.
- Flat dial and flat still, running and at 23:59:58: pass, and no piece of dial is left in the hands' cut-outs.
- `tools/data.mjs --check` and `tools/embeds.mjs --check` pass; `tools/stamp.mjs` runs clean on a copy.
- The GMT-Master II is unchanged: 736,705 triangles, 253 draw calls, six identical pictures.
- On wrists of 160, 193 and 215 mm the deepest point in the skin is 0.25 mm (the glass back); the bracelet and clasp rest on it. The four
  wrist cameras: pass.
- Compare view beside and over the Alpine Eagle 41, and with bracelets hidden: pass. Random pick and both watch lists: pass.
- Phone quality level on a PC: six views, no warnings.

## Not checked

- Safari, Firefox and a real phone. The phone quality level was looked at on a PC.
- The watch in the hand: every figure is Citizen's own, the press's, or read off a picture.
