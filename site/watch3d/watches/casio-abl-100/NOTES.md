# Casio Vintage ABL-100: notes

Research, sources and every measured figure: `research/watch3d/casio-abl-100.md`.

## Which watch

Casio Vintage ABL-100WEG-9A (US: ABL100WEG-9AVT), August 2024: gold-tone resin case, gold plate, gray display with dark figures, gold ion plated
steel bracelet with a sliding clasp, module 3565. Five sisters on a metal bracelet are versions of the same entry: ABL-100WE-1A, WE-1B, WE-2A,
WE-7A and WEGG-1B.

## What differs from the task

- The front of the watch at rest is the date screen. The number of steps and the step graph are on a second screen, which ADJUST calls up, so
  they are not both on the home screen. What the home screen does show of the steps is the bar from 0 to 100.
- The Bluetooth sign shows only while a phone is connected. It is not on at rest; hold MODE for three seconds to call the phone.
- "Six levels, last seven hours" is Casio's wording [M]. The manual's drawing has eight columns, seven past hours and the present one, and
  heights from nothing to five blocks: six levels with nothing counted as one.
- The clasp is not a folding clasp. It is a slider: one half of the bracelet runs through it, and the cover locks it at any link.
- There is a US list price from Casio, in archived copies: $99.95 (June 2025). Press gave $94.95 in 2026.
- On the silver versions the plastic case is the shiny part, a chrome plating, and the steel bracelet is the brushed one.
- 37.9 mm is the width over the guards. Over the buttons it is 39.8 mm [R].

## How it was built

Lead: sizes, bracelet as numbers, colors, finishes, rooms, segments, module, display, index. Three builders: case and bezel; bracelet and
clasp; dial and back.

- One module runs behind all versions, so a stopwatch runs on when the version is changed.
- `segments.js` is the one table of what can light up. The live display is one mesh; its index picks the lit pieces. The flat dial has its own
  pieces in the group `hands`, because that page can only switch things by the clock.
- The logo is `../casio-a1000d/logo.js` and the square capitals are `../casio-ga2100/letters.js`: the same maker's lettering. Everything else is
  this watch's own.

## Straps

None. All six versions wear the same bracelet, in gold, steel or black.

## Behaviour

- The time, the day and the date are the reader's; the seconds change each second. The 12-hour clock has a P after noon, no sign before it [M].
- ADJUST: date or steps; in the stopwatch lap and reset. LIGHT: the amber light, 1.5 seconds. MODE: stopwatch, timer, second time zone, alarm; held
  one second, back to the time; held three, the phone. SEARCH: start and stop; in the alarm the next one. All from the manual [M].
- The steps are a fixed 8,000 of 10,000, as in Casio's own picture of that screen; the graph is the manual's.
- The step screen's last column and the bar's next segment flash, as the manual says.

## What is modelled

- `case.js`, `case-shape.js`: the eight-sided case, plated resin: two strips falling to each end of the lugs, the inner one finely lined; walls, button
  guards, four buttons, spring bars. One quarter is drawn and mirrored.
- `bezel.js`: the crowned bezel, the slope at its sides, the rim (black, or steps in the plate's own paint on the gold and the gray version), the resin glass.
- `dial.js`, `dial-print.js`: the plate, gloss or sandy, with every word; the window, its cut edge, walls and shade.
- `display.js`, `segments.js`, `module.js`: the liquid crystal, 210 segments, and the module behind it.
- `bracelet.js`, `bracelet-shapes.js`, `band.js`: 33 links in seven rows, each bar a folded strip of its own, two end pieces, the tail.
- `clasp.js`: cover with raised CASIO, hinge, base, slider with STAINLESS STEEL and CHINA pressed in.
- `back.js`, `back-letters.js`: the steel back, four screws, the engraving. The back is closed: no movement.
- `rooms.js`, `finish.js`: the metals. They are the kit's `M.polished` and `M.satin` with settings, a light room of their own, and the Datejusts' helpers
  `calm`, `golden` and `keepLight`. No private shader.

## Wording on the watch

Plate, back, end pieces and clasp: every line is in the research file under Wording. One back is used for all six versions. The serial number is left off,
and so is nothing else that could be read.

## Lume

None on the real watch. At night the model holds its real backlight on.

| Part | Material | Color | Strength | Source |
|---|---|---|---|---|
| reflector (dark figures) | `lightGround` | `#ff9416` | 0.30 | Casio's picture of the light, `ABL-100WE-1A_LED.png` [R] |
| figures (light figures) | `darkDigit` | `#ff9416` | 0.42 | the same light behind the other display [E] |

The LED sits at the left edge, so the light is brightest there and falls off to the right, in the night view and with the LIGHT button.

The kit darkens every painted surface by night except those that glow, so the reflector and the light figures dim their own color with the night
(`unlit` in `finish.js`). Without that the display turned cream on the wrist at dusk. There it now reads 196, 109, 37, and Casio's picture 156, 88, 7:
the same amber, a little paler.

## Tricks, stated

- The links' tops are bent to the loop, each to its own two pins. Real links are all alike. The kit's `checkBand` runs in the build (`smooth` in
  `bracelet.js`): the tops wander 0.012 of the thickness about a smooth line, where 0.10 is allowed.
- The step screen, the second time zone (UTC) and the alarm (12:00) show made-up but plausible settings.
- The unlit segments come up only when the watch is seen from the side, and the lit ones lose a third there [P].
- The wrist view adds and removes links to fit; the real one slides its clasp along instead.
- Four boxes nobody sees stand round the buttons, so that a finger can hit them.

## Estimates

- Every height inside the 8.2 mm: the three solved cameras are good to 1 mm. No side-on photograph was found.
- The links' thickness (1.9 mm) and how round their ends are.
- The backs of the gold and of the other versions: taken to be the ABL-100WE-1A's, in bare steel. A photograph of the PAC-MAN version's back
  carries the same lines (3565, ABL-100WE, the same three radio numbers, R060, ED), so the text is not in much doubt. That back is black, so the
  color of the WEGG-1B's is. The black watch's clasp plate is taken to say the same as the steel one's.
- The letters no picture shows on the display (among them G, and the figures 6 to 9 in the small blocks), drawn to match the ones that do.

## Light

`about.light` is not used. The case mirrors its own room: in the kit's studio its flat faces showed one dark patch each. In Casio's pictures the flat
bezel falls from light to dark across its width, which a true flat mirror cannot do, so the normals of the faces that look out of the dial lean 0.6
degrees a mm to the sides (`leaned` in `case-shape.js`). No face moves.

Tones against Casio's two pictures, through Casio's own camera, red channel, ours over Casio's:

| Place | Gold, studio | Gold, display case | Chrome, studio | Chrome, display case |
|---|---|---|---|---|
| outer strip at 12 | 0.97 | 0.84 | 1.00 | 0.77 |
| inner strip at 12 | 0.97 | 0.99 | 1.00 | 1.04 |
| bezel over the glass | 1.07 | 0.86 | 0.96 | 0.70 |
| bezel under the glass | 0.93 | 0.79 | 0.98 | 0.82 |
| left slope | 0.99 | 0.87 | 0.93 | 0.73 |
| display's ground | 1.09 | 1.03 | 1.09 | 1.03 |
| links at 6 | 0.94 | 0.84 | 0.96 | 0.84 |

The display case is a darker room than Casio's white studio, so the metal is darker there on purpose.

In the display case the gold is deeper as well as darker: on the strips and the bezel its red is 0.79 to 0.99 of Casio's, its green 0.74 to 0.97 and
its blue 0.63 to 0.91. Tone for tone it is the same gold. Green and blue as shares of red, by how bright the red is:

| Red | 90 to 130 | 130 to 170 | 170 to 200 | 200 to 230 | 230 to 252 |
|---|---|---|---|---|---|
| Casio's picture | 0.64, 0.10 | 0.70, 0.23 | 0.81, 0.53 | 0.81, 0.53 | 0.84, 0.59 |
| ours, display case | 0.73, 0.27 | 0.80, 0.47 | 0.81, 0.49 | 0.80, 0.48 | 0.84, 0.56 |
| Serpenti 101924 here | 0.65, 0.31 | 0.74, 0.38 | 0.80, 0.46 | 0.86, 0.58 | 0.92, 0.73 |

So the darkest gold is paler than Casio's; nothing turns khaki. The Serpenti's solid gold pales more where it is bright.

Plated plastic against steel: the case is smooth, with soft-edged reflections and no grain but the lined strip's; the bracelet is finely brushed all over.
Their golds are one hue: the case's outer strip reads 206, 164, 98 and the wide link beside it 191, 148, 82.

## Known faults

- In the studio light the blue ring and the red print of the ABL-100WE-1A are brighter than Casio's. In the display case, which visitors see, they match.
- The gold plate's sand is a little softer than Casio's, and darker at the lower right in the studio light.
- The case's walls are paler than Casio's in the studio light, on gold more than on chrome.
- From the fourth link on, Casio's bracelet stands a little higher over the lugs than ours: it is laid out for its picture, ours hangs in a closed loop.
- Single letters on the back sit up to 0.15 mm from their place in the photograph.
- The guards' feet are 0.15 to 0.19 narrower on the right than in Casio's picture: matching them would break the 37.9 mm.

## Not done

- Settings, the lap memory's recall, the phone finder, sound. The step graph and count are fixed.
- MUTE is not lit, though it is in Casio's pictures; whether a watch shows it depends on its owner's settings.
- The PAC-MAN version, ABL-100WEPC-1B: a limited edition covered in another company's artwork, sold out at Casio US by August 2025.

## Close-up cameras

For `tools/watch3d-shots.sh`, slug `casio-vintage-abl-100`:

```
plate=0,0,58,0,0,6.3
display=0,0,32,0,-0.5,6
tilt=38,18,58,0,0,6
unlit=50,6,40,0,0,6
buttons=62,8,46,17,0,3
button=-70,10,32,-18,6,3
corner=28,38,42,9,17,4
edge=80,4,44,14,0,5
links=88,4,46,8,27,-10
endlink=6,24,42,0,20,2
cover=180,0,46,0,0,-49
slider=35,-62,120,0,0,-42
backface=146,8,100,0,0,0
low=-20,-50,46,0,0,6
```

Casio's own cameras (degrees, mm, a longer lens than the page has): three-quarter picture 8.6, -1.23, 713.6 about 0.74, -1.69, 6.35; front picture
0.33, -7.5, 1502 about -0.21, -4.9, 6.35. From 1.5 m the page's depth steps are coarser than the rim's, so flecks in the rim there are not on the
watch: a visitor stands 520 mm away at most.
