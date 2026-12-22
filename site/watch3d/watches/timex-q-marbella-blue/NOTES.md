# Q Timex Marbella 40.5 mm, blue dial, ref. TW2Y81400: notes on the 3D model

A Claude Opus 5.6 build on branch `sporaktu/timex-q-falcon-eye`, started 2026-12-22 15:40 EST. Research and every source:
`research/watch3d/timex-q-marbella-blue.md`. Its flat dial is "Blue grooved dial, four-bolt bezel"
(`?dial=q-timex-marbella-blue&full=1`).

## Which watch

- **Q Timex Marbella 40.5 mm, TW2Y81400**: steel, blue grooved dial, four bolts in the bezel, integrated steel bracelet. $219 on
  timex.com, sold out there on the day and open to back orders.
- The owner asked for "the steel and blue timex that look kind of like the royal oak or nautilus", then "the timex q". This is the one Q
  Timex with bolts in a faceted bezel, a grooved blue dial and a bracelet that grows out of the case.
- Ruled out: the Q Timex Falcon Eye (TW2W62400: brown dial, woven bracelet), its chronograph (TW2W33700: no bolts), the other Marbellas
  (TW2Y81500 two-tone with a black dial; the 34 mm models), the Timex Legacy.
- Timex's product pages refused every request (429). Name, reference, price, text and pictures come from its own shop feed;
  thickness, lug to lug, crystal and movement from press and two retailers.

## What differs from the task

- The task guessed the Falcon Eye, 38 mm, $199. It is brown and no longer in the US shop.
- **No battery hatch**: the back is one engraved plate, a globe under lettering, and that is what is built.
- 40.5 mm, no day and no date.
- **The links are flat blocks with bevelled ends,** as on the real watch. The owner's standing note asks for links "slim and rounded on
  the outside, not squared-off blocks", and says to compare with a real side-on photo: Timex's own side picture shows flat outer
  faces with a 45 degree bevel 0.78 wide at each end. The bevels and the short pin steps keep the draped band smooth.

## Straps

One: the steel bracelet, the only one this reference is sold on. No `about.straps`.

## Behaviour

- The hands show the reader's time. The seconds hand steps once a second, as a quartz watch's does; no source states it.
- No date. The bezel is fixed and its bolts are decoration. Nothing can be pressed.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| Bars in the twelve markers (two at 12) | `F.lume` | `GLOW` in `finish.js` | 0.7 | **inferred**: no picture of it glowing exists |
| Bars in the hour, minute and seconds hands | `F.lume` | the same | 0.7 | the same |

Timex says only "Luminant" on hands and markers. By day the lume is a pale yellow green, which is the usual look of
green-glowing lume, so green is built.

## Light

`about.light` is not set: the kit's lamps, exposure and room are used as they are.
