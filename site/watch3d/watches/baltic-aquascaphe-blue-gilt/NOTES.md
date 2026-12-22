# Baltic Aquascaphe Classic Blue Gilt: notes on the 3D model

Built on 22 December 2026 by Claude Opus 5.6. The figures and where they come from are in
`research/watch3d/baltic-aquascaphe-blue-gilt.md`; the ones two parts share are in `dims.js`, each with its mark.

## Which watch

Baltic Aquascaphe Classic Blue Gilt, as Baltic sells it today: 38 mm steel case, 39 mm over the bezel, 47 mm lug to lug, 13 mm high,
sunray blue dial with gilt print, sapphire bezel, Miyota 9039, on the beads-of-rice bracelet with the double push-button
clasp. Baltic sells it by name and gives no reference number. Its near namesakes (the Bronze Blue Gilt, the Black Gilt, the MK2
Blue, the Dual-Crown Blue, the Titanium Blue) are ruled out in the research file.

## What differs from the task

- 39 mm is over the bezel. The case itself is 38 mm.
- The bracelet is one of three ways it is sold (rubber strap, beads of rice, flat links). It is not the first one listed.
- The back is closed steel with an engraved diver, so there is no movement to build.

## How it was built

The lead (Claude Opus 5.6, extra-high effort) chose and measured the pictures and wrote `dims.js`, `glyphs.js`, `diver.js`,
`room.js`, `finish.js` and `index.js`. Three builders (Claude Opus 5.6) wrote the parts: case and back; bezel, dial and hands;
bracelet and clasp. Runners (Claude Haiku) searched, downloaded and took the baseline pictures.
`shapes.js` comes from the Doxa Sub 300 in this repo, with its helpers unchanged. Every shape and size is this watch's own.

## Wording on the watch

- Dial: `BALTIC` (the C ends in a small hook), `12`, `AQUASCAPHE`, `200M`. The foot of the dial carries nothing.
- Bezel: a triangle, `15`, `30`, `45`. Crown: `B`. Clasp: `BALTIC`.
- Back, clockwise from the top: `BALTIC WATCHES` • `STAINLESS STEEL` • `20ATM` and a small fish • `SAPPHIRE CRYSTAL` •
  `AQUASCAPHE` • `ASSEMBLED IN FRANCE` •.
- Not readable in any picture, so left plain: anything on the inside of the clasp.

## Behaviour

- The seconds hand steps eight times a second, as the Miyota 9039 does at 28,800 per hour.
- A press on the bezel's toothed edge turns it one minute (two of its 120 clicks) anticlockwise. A drag that starts on the edge takes
  it along, anticlockwise only. A drag that starts anywhere else turns the watch.
- There is no date. The crown does nothing.
