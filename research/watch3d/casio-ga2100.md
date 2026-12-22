# Casio G-Shock GA-2100-1A1: research for the 3D model

Collected 22 December 2026 by runner agents (Haiku); measured by the lead (Claude Opus 5.6). Pictures and manuals are kept outside the
repo, in `~/Pictures/watch3d/casio-ga2100/ref/`. Marks: **[M]** maker, **[P]** press, **[R]** read off a named picture, **[D]** read off
Casio's own line drawing of this watch (a kind of [R]), **[E]** estimate.

## Access

- casio.com and gshock.casio.com refused every product page (403) to plain requests. Three things of Casio's were read all the same: the
  GA-2100 catalogue (PDF, `gshock.casio.com/content/dam/casio/global/watch/g_shock/catalog/ENG_GA-2100_catalog.pdf`), Operation Guide 5611
  (PDF, casio.com support) and the US product page as the Wayback Machine saved it on 1 April 2026.
- The guide and two first probes were fetched with a browser-style name. The guide was fetched again plainly: the same file, byte for byte.
- StockX, Chrono24, Hodinkee and the Watch Vault refused or did not answer.

## Which watch

**Casio G-Shock GA-2100-1A1** (US part number GA-2100-1A1CR; -1A1ER, -1A1DR and so on elsewhere), black dial, black octagonal resin bezel,
hands with pale green panels, reversed (light on dark) display, on its black resin strap with a steel pin buckle [M catalogue line-up, archived US page].

- US price **$110** [M, archived page of 1 April 2026: `"priceCurrency":"USD","price":"110.0"`]; G-Central and REEDS say $110 too. Macy's had it at
  $94 in September 2026 [P, Gear Patrol]. The task said "about $100".
- Ruled out: **GA-2100-1A** (same case; white hands, grey blocks [P, Time+Tide]); **-1A2, -1A3, -1A4** (-1A1 with blue, green or orange accents [P,
  G-Central]); **GA-B2100-1A1** (solar and Bluetooth, module 5689, 11.9 mm, about $50 more, another day dial [P, G-Central]); GA-2110 and GM-2100
  (two-tone resin; steel bezel: the site has the GM-2110D).
- One dial colour under this reference, so no options panel.

## Figures

| figure | value | source |
|---|---|---|
| length, width, height | 48.5 x 45.4 x 11.8 mm | [M] catalogue, Casio's UK blog |
| weight | 51 g | [P] G-Central |
| module | 5611; two SR726W cells, about 3 years; 15 s a month | [M] guide |
| glass | mineral, flat | [M] |
| case, bezel, strap | carbon-filled resin case, resin cover and strap | [M] |
| back | steel, four cross-head screws ("ST.STEEL BACK") | [R] catalogue back picture |
| water | 200 m, "20BAR" | [M] |
| strap | a slide lever on the pin at each end | [M] |
| buckle | steel, uncoated: "The two black models have a metal buckle" | [P] Directness; seen on a -1A1ER in MTR's outdoor picture |
| hands | hour and minute step every 20 seconds; no seconds hand | [M] guide E-46 |

## Measured

**Casio's line drawing** (catalogue page 4, `catalog/im-017.png`, 2275 x 1612, front and side). Axis of the hands at pixel 1139.6, 775.2; 14.1 pixels a mm.
Check: it gives 45.3 wide, 48.5 long, 11.9 thick against the published 45.4, 48.5, 11.8. So it is the ruler for the outline, the octagon, the
rings, the blocks, the strap's steps and the heights. Figures marked [D] in `dims.js` and `band.js`; good to about 0.1 mm.

**Casio's front picture** (G-Central, `ga-2100-1a1-front-gcentral-2048.jpg`). Not square on: the glass ring fits a centre at 1010, 740, the dial's plate one at
1016-1018, 748, and the hands' cap one at 1014, 732. So it was used for detail (lettering, digits, hands) and not as the ruler. The plate's edge
gives 32.7 pixels a mm at the dial. The display's digits stand about 0.5 mm lower in it than in the drawing; the picture was followed.

**Side** (Feldmar, a navy GA-2100 side-on; the catalogue's `im-019`) agree with the drawing's side view: the band leaves at 66 degrees, the wall of the strap is
a zigzag. **Back**: catalogue `im-023` and Directness, 14.9 pixels a mm. **Buckle and loop**: Directness, about 12.7 pixels a mm, in perspective: good to 0.5 mm.

Colours, sampled on Casio's front picture on white (Feldmar's copy): bezel 38-69 grey-blue (45 49 61 on the ribs), plate 56 56 68, blocks 34 38 53,
print 109 112 125, DST and MUTE 90 93 107, digits 177 175 184, panels of the hands 137 143 152, hands' frames 7 7 9.

## Wording

- Bezel, cut in: `G-SHOCK` (12), `PROTECTION` (6), `ADJUST` (10), `LIGHT` (2), `START` (4), `MODE` (8).
- Dial: `G-SHOCK`, `CASIO`, `WR 20BAR`, `DST`, `HND`, `MUTE`, `ALM`, `SIG`; the days `SU M T W T F S`.
- Back: `CASIO` / `5611` in a frame, `GA-2100` / `WATER RESIST 20BAR` / the CG emblem, `CARBON CORE GUARD` / `JAPAN MOV'T ED` / `CASED IN THAILAND` / `ST.STEEL BACK`
  (read on both the catalogue's and Directness's picture). Directness's watch has a faint `96EWG2` under it, a stamp of that one watch: Casio's picture has none, and it is left off.
- Buckle, loop, strap's outside: no words seen. The strap's inside was not on any picture: left plain.

## Behaviour (Operation Guide 5611)

- Buttons: A upper left (ADJUST), B upper right (LIGHT), C lower left (MODE), D lower right (START).
- C goes through Timekeeping, World Time, Stopwatch, Countdown Timer, Alarm; each shows its name first (TIME, WT, STW, TMR, ALM). Held two seconds it goes back to Timekeeping.
- Timekeeping: D swaps month.day and hour:minute in the upper row; the lower row is the seconds; A shows the home city. P for the afternoon in 12-hour time.
- B lights the display and the dial for 1.5 seconds (or 3), white-blue [M, light picture].
- The day hand at 9 points to one of seven days on a half circle, SU at the top.
- Lume: G-Central quotes Casio that the full black -1A1 does not have Neobrite; it found "some sort of lume" on its hands, "not as bright". Casio's blog lists Neobrite
  for the GA-2100 in general. Taken: weak lume on the two hands' panels, nothing else.

## Not found

The maker's live price page; a picture of the lume glowing; the strap's inside; the open buckle; the thickness of the glass; the depth of the dial; how deep the bezel's words are cut.
