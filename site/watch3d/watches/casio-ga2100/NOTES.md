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
| panels of the hour and minute hands | `#8df0b0` | 0.35 | inferred: no picture of the glow was found. G-Central: some lume, weaker than Neobrite [P] |

Nothing else glows. The display's light is a lamp, on only while LIGHT is pressed and 1.5 seconds after.

## Tricks, stated

- The light on the dial is a picture laid over it, not a real lamp: bright on the panel between 4 and 5, next to nothing elsewhere, after Casio's picture.
- The back's lettering is thin sloped strips a hundredth of a millimetre over the steel, not cut into it.
- On the flat dial the day hand is seven still hands, one switched on each day, and the display's running digits are pieces switched by the clock. World time and
  the other modes are only on the 3D watch.
