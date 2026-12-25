# Grand Seiko Ushio 300 Diver, SLGB023 and SLGB025: notes on the 3D model

Research, every source and every figure's mark: `research/watch3d/gs-ushio.md`. The numbers the parts use: `dims.js` (head)
and `band.js` (bracelet).

## Which watch

- Grand Seiko Evolution 9 Spring Drive U.F.A. Ushio 300 Diver: SLGB023 (blue, the default) and SLGB025 (green), 40.8 mm
  across, 12.9 thick, 48.5 lug to lug, High-Intensity Titanium, calibre 9RB1, on the titanium bracelet. Unveiled in April
  2026. Two versions of one watch, chosen under Configure.
- U.F.A. stands for Ultra Fine Accuracy, Grand Seiko's name for its Spring Drive calibres rated to 20 seconds a year. The
  dial says UFA.

## What differs from the task

- The task asked for the Ushio in Spring Drive and in mechanical form. **There is no mechanical Ushio.** The word appears on
  two of the maker's product pages, SLGB023 and SLGB025, and both are Spring Drive. So the two versions are the two colors.
- "UFB" is not a Grand Seiko term; it was read as U.F.A.
- The older, larger Ushio divers (SLGA015, SLGA023) are no longer on the maker's site and are not built.
- Not built: the blue and green 21 mm silicone straps one review mentions. The maker's strap page does not list them.

## What is modelled

- `dial.js` with `waves.js`: the sea-textured plate, sunk flange with its minute track, framed markers with lume beds,
  applied GS, raised print, power reserve gauge and its hand.
- `hands.js`: broad hour and minute hands with lume let in, the seconds hand with its round plot.
- `case.js`, `bezel.js`, `bracelet.js`, `clasp.js`: see the head of each file.
- `back.js` with `medal.js`: the solid screwed back, six notches, turned face with its engraving, the sunk medallion with the
  raised lion on a pebbled ground.
- The back is solid, so no movement is built.

### The sea

`waves.js` works out heights in mm from one seed: broad leaning swells, ledges folded across them, a fine crumple and a
weave. The color follows the height and fades to near black at the rim; a normal map from the same heights gives the light
something to catch. It is this model's own pattern, set beside the maker's front picture at the same scale. No photograph is
used as a texture.

## Wording on the watch

- Dial: GS (applied), Grand Seiko (raised print), SPRING DRIVE, UFA, DIVER'S 300m; at the foot JAPAN 9RB1 and -0AA0 T 2.
- Bezel: 10 20 30 40 50 and a triangle with a lume pip.
- Crown and clasp: a raised GS.
- Back: Grand Seiko with three stars round the lion; 000001; TITANIUM DIVER'S WATCH 300m; MADE IN JAPAN J 9RB1-0AA0; A0 in a
  box. 000001 is the number on the maker's own picture and on SJX's, so it is copied, not made up.
- Inside the links: 123 on the end link, A0EY·B·C on the first link.

## Behaviour

- Local time. The seconds hand glides: a Spring Drive has no beat.
- The bezel turns one way, counterclockwise, in 120 clicks. Click its edge or drag it around.
- The power reserve hand stands at full. The page has no way to know how wound a watch would be.

## Lume

| Part | Material | Color | Strength | Source |
|---|---|---|---|---|
| Hour markers, hour and minute hands, plot on the seconds hand | `F.lume` | #a0edb0 | 1 | sampled on a press picture of the watch in the dark |
| Pip on the bezel | `F.lumePip` | #acfdce | 1 | the same picture |

The bezel's triangle, numerals and bars are white paint and stay dark.
