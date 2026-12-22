# Casio G-Shock GA-2100-1A1: build notes

Marks: **[M]** maker, **[D]** read off Casio's line drawing, **[R]** read off a named photograph, **[P]** press, **[E]** estimate.
Sources, measurements and what could not be fetched: `research/watch3d/casio-ga2100.md`.

## Which watch

Casio G-Shock GA-2100-1A1 (US part number GA-2100-1A1CR), the all-black "CasiOak": black resin, black dial, black hands with pale green panels,
light-on-dark display, black resin strap, steel pin buckle. US price $110 [M, Casio's US page as archived on 1 April 2026].

## What differs from the task

- The price is $110, not "about $100".
- The steel back is a plate held by four screws, not one that screws in as a whole.
- The buckle is plain, uncoated steel.
- One dial colour under this reference, so no options panel.

## How it was built

Lead: Claude Opus 5.6 (dimensions, strap path, module logic, hands, display, back, assembly, checks). Builders: three on Claude Opus 5.6 (case and bezel; dial;
strap and buckle). Runners on Haiku for research.

| file | what |
|---|---|
| `dims.js` | every size, with its source; `checkDims()` |
| `band.js` | the strap as numbers: its loop on a 193 mm wrist, steps, holes, buckle; `solveStrap()` |
| `finish.js` | the watch's own resin, paint and lume |
| `letters.js` | the watch's alphabets as outlines |
| `module.js` | what module 5611 does: modes, cities, light. No drawing; node can test it |
| `lcd.js` | the display and its light |
| `hands.js` | hour, minute and day hands |
| `back.js` | the steel back |
| `case.js`, `bezel.js`, `dial.js`, `strap.js`, `buckle.js` | the rest |

## Wording on the watch

- Bezel, cut in: G-SHOCK, PROTECTION, ADJUST, LIGHT, START, MODE.
- Dial: G-SHOCK, CASIO, WR 20BAR, DST, HND, MUTE, ALM, SIG, the days SU M T W T F S.
- Back: CASIO; 5611 in a frame; GA-2100; WATER RESIST 20BAR; the CG emblem with CARBON CORE GUARD; JAPAN MOV'T ED; CASED IN THAILAND; ST.STEEL BACK.
- Left off: the faint stamp 96EWG2 on Directness's watch. Casio's own picture of the back has none, so it is taken for that one watch's.
- Buckle, loop and the strap's outside: no words seen. The strap's inside was on no picture: plain.

## Behaviour

- Hour and minute hands step every 20 seconds, as the guide says; there is no seconds hand. The day hand points to the day.
- LIGHT (upper right) lights the display for 1.5 seconds. START (lower right) swaps hour:minute and month.day. MODE (lower left) goes through world time (48
  cities), stopwatch, timer (10 minutes) and alarm; held two seconds it goes back to the time. ADJUST (upper left) shows the home city, and resets or splits in the other modes.
- The home city is guessed from the reader's own clock: the best known city of the guide's table at that offset.
- Left out: setting anything (holding ADJUST), moving the hands out of the display's way, all sound.
- The display opens on hour:minute; Casio's pictures show the date. MUTE, ALM and SIG are lit as in Casio's pictures.

## Lume

| part | colour | strength | source |
|---|---|---|---|
| panels of the hour and minute hands | `#8df0b0` | 0.18 | inferred: no picture of the glow was found. G-Central: some lume, weaker than Neobrite [P] |

Nothing else glows. The display's light is a lamp, on only while LIGHT is pressed and 1.5 seconds after.

## Tricks, stated

- The light on the dial is a picture laid over it, not a real lamp: bright on the panel between 4 and 5, next to nothing elsewhere, after Casio's picture.
- Polished steel (buttons, buckle edges, pin knobs) sees a pale wall that is not in the kit's room, or the nearly flat button faces would go black
  between the lamps. It dims with the night view and is off on the wrist.
- The back's lettering is thin sloped strips a hundredth of a millimetre over the steel, not cut into it.
- On the flat dial the day hand is seven still hands, one switched on each day, and the display's running digits are pieces switched by the clock. World time and
  the other modes are only on the 3D watch.

## Estimates a reader could see

- Heights inside the dial (blocks 7.15 to 8.04 mm, ring wall 6.8, light panel 7.0 to 7.2): Casio's drawing gives no section. One tilted photograph hints that the
  blocks sit up to a millimetre lower.
- Size and place of the dial's print: from Casio's front picture, which is not quite square on; the drawing shows no words.
- The buttons' faces: a dish 0.09 mm deep, so that they catch the light as in the pictures.
- The strap's wrist side: only the panel at the slide pin was seen; the rest is plain.
- How bright and how green the hands glow at night.

## Proportions checked

Outline, bezel, hour blocks, hands and display were laid over Casio's line drawing, which is square on: they fall on it within about a line's width.
Against Casio's front picture only widths are fair, because the watch in it leans: its lower half is nearer the camera. Each is a share of the case's
width, read by eye off both pictures at one scale, good to about half a per cent of the case.

| what | Casio | here | off by |
|---|---|---|---|
| glass opening | 0.751 | 0.749 | -0.3% |
| G-SHOCK on the bezel | 0.373 | 0.376 | +0.9% |
| PROTECTION on the bezel | 0.406 | 0.393 | -3.2% |
| G-SHOCK on the dial | 0.197 | 0.199 | +0.9% |
| CASIO on the dial | 0.104 | 0.107 | +2.5% |
| WR 20BAR | 0.127 | 0.128 | +0.6% |
| MUTE ALM SIG | 0.168 | 0.169 | +0.8% |
| minute hand, cap to tip | 0.260 | 0.263 | +1.1% |
| hour hand, cap to tip | 0.168 | 0.170 | +1.2% |

PROTECTION is just over the 3% aimed at, and that is the lean: it makes the lower word larger in Casio's picture and the upper one smaller. On Casio's line
drawing, which has the bezel's words, both lie on the drawn ones.

## Known faults

- From low on the left in the studio light a lamp shows in the flat glass as a white flare near 5 o'clock. Real glass does this too; the flare here is harder.
- The hour hand covers part of the day ring about 10 o'clock, and the hands cover the display twice an hour, as on the real watch. The real one can move its hands
  aside; this one cannot.
- Cut words on the bezel are darkened to read as deep; on the real watch it is only shadow.
- On a 215 mm wrist the band passes over the buckle's far bar instead of under it, and on a 160 mm wrist the long piece lies in the short one beside the loop.
  The wrist view slides the long piece as one, with its climb over the buckle; the Pembroke III does the same. The cure belongs in the kit.
- In the display case, seen from low on the left or from below, the bezel's wall and the lower skirt fall close to black: black resin turned away from every lamp.
