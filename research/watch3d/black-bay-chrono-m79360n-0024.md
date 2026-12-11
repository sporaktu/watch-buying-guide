# Tudor Black Bay Chrono "Flamingo Blue", ref. M79360N-0024, on the five-link bracelet: research for the 3D model

Written 2026-12-10, before modelling. The model follows this file; `site/watch3d/watches/black-bay-chrono/dims.js` and
`band.js` hold the same figures as code. Units are millimetres. Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock
is +X, and z = 0 is the underside of the mid-case.

Each figure is marked:

- **[S]** stated on a page that a research agent fetched and read (address given);
- **[P]** measured by me on a picture (which one, and how, below);
- **[E]** my estimate, with its reason. Every [E] is repeated in the model's `NOTES.md`.

## What the watch is

- Reference **M79360N-0024** [S 1, 2, 3]. Launched in mid-January 2025 [S 2, 4], not 2024 as the task said: the 2024
  watch is the pink-dial sibling. Not a limited edition [S 1, 2]. One page calls it a boutique exclusive [S 4]; the
  others do not say so.
- **It is sold only on the five-link steel bracelet** [S 1, 2, 3, 5]. No page gives a reference for this dial on the
  three-link riveted bracelet, leather or fabric. So the model is on the five-link bracelet with the T-fit clasp.
- Tudor's own product page refused the fetcher (403). Tudor's press kit for the 79360N family was read [S 6], but it
  is not specific to this dial.

## Sources

Pages, fetched on 2026-12-10 by a research agent (quotes are the pages' own wording as the fetch tool returned them).

| # | Page | What it gives |
|---|---|---|
| 1 | https://www.fratellowatches.com/tudor-black-bay-chrono-flamingo-blue/ | reference; 41 mm; 14.4 thick; 50.1 lug to lug; "Turquoise with two black sub-dials"; "black anodized aluminum tachymeter bezel insert with silver markings"; "Double-domed sapphire"; "Stainless steel five-row bracelet (22/18mm) with polished and satin-brushed finishes, Tudor T-fit rapid-adjustment clasp"; solid screw-in back; 200 m |
| 2 | https://monochrome-watches.com/tudor-black-bay-chrono-flamingo-blue-introducing-specs-price/ | reference; dated 17/01/2025; "14.2mm height"; 49.9 lug to lug; "Flamingo blue matte dial - black counters"; black printing; "The date is done in white"; "all markers and hands are rhodium-plated and filled with white Super-Luminova"; "5-link stainless steel bracelet, jubilee-style, brushed outer links, polished inner links"; case "brushed with polished chamfers and casebands"; crystal "ultra-domed", "box-shaped" |
| 3 | https://www.ablogtowatch.com/hands-on-tudor-black-bay-chrono-flamingo-blue-watch/ | reference; "The thick 14.1mm polished steel case"; "box-style AR-coated sapphire"; "a five-link Jubilee-style steel bracelet" |
| 4 | https://timeandtidewatches.com/tudor-black-bay-chrono-flamingo-blue-introducing/ | dated 18.01.25; 14.2 thick; 49.9 lug to lug; "Tiffany blue with black counters"; "Domed sapphire" |
| 5 | https://www.watchadvice.com.au/41752/the-tudor-black-bay-flamingo-blue-a-new-hype-watch/ | 14.4 thick; "black sunken sub-dial"; "5-link 316L stainless-steel bracelet ... with TUDOR 'T-fit' rapid adjustment clasp"; Snowflake hour hand |
| 6 | https://media.tudorwatch.com/image/upload/fl_attachment/v1/tudorwatch/pressroom/products/black-bay-chrono/2025/pdf/T25RP_Black-Bay-Chrono_en.pdf (Tudor's press kit, the 79360N family) | "matt black anodised aluminium insert and tachymetric scale with silver markings"; "316L stainless steel screw-down winding crown with the TUDOR rose in relief"; "316L stainless steel screw-down pushers at 2 o'clock and 4 o'clock"; domed dial; "polished and satin-brushed finishes"; T-fit: "five positions ... an adjustment window of 8mm"; calibre MT5813: 28,800 beats an hour, about 70 hours, 45-minute counter at 3, small seconds at 9, "instantaneous date at 6 o'clock" |
| 7 | https://www.watchtime.com/brands/reviews/easy-rider-reviewing-the-tudor-black-bay-chrono (the standard dial) | measured 41.58 across, 14.44 thick, "22mm between the lugs"; the chronograph seconds hand's red tip |

Pictures, looked at and measured but not saved in the repository. All show this reference on the five-link bracelet.

| | Picture | Shows |
|---|---|---|
| P1 | Tudor's press picture in Monochrome's article, `https://monochrome-watches.com/wp-content/uploads/2025/01/TUDOR_NP25_Black_Bay_Flamingo_Blue_upright-black.jpg`, 1500 by 1500 | the whole watch from the front on black |
| P2 | aBlogtoWatch, `https://www.ablogtowatch.com/wp-content/uploads/2025/02/Tudor-Black-Bay-Chrono-Blue-Flamingo-watch-222.jpg`, 2000 by 2500 | the head square-on in the hand: the sharpest reading of the dial and bezel text |
| P3 | Fratello, `https://www.fratellowatches.com/wp-content/uploads/2025/02/Tudor-Black-Bay-Chrono-Flamingo-Blue-12.jpg` | the crown side from below: crown with its rose, both pushers, the flank, the back's toothed edge, the links end-on |
| P4 | Fratello, same address ending `-13.jpg` | a lug, the end link and the first links, close |
| P5 | Fratello, ending `-17.jpg` | the case back |
| P6 | aBlogtoWatch, ending `watch-1.jpg` and `watch-7.jpg` | three-quarter view with the clasp open; the clasp closed on a wrist |
| P7 | Fratello, ending `-9.jpg` and `-11.jpg` | dial close-ups: the date, the text, the hands |

How I measured.

- **P1** is scaled at the bezel: its outer edge at 9 o'clock is 347 pixels from the dial's centre (found from the
  dial's edge on three lines), taken as 20.5 mm, so 16.9 pixels a millimetre. Radii on the dial and bezel are read
  from run lengths of colour along rows and columns through the picture, not by eye.
- P1 is a perspective picture. Parts below the bezel come out small: the end link, 22.0 mm, measures 21.5; the lug
  tips measure 46.3 apart, not the 49.9 to 50.1 that two pages state. I have kept the stated 50.0 and stretched the
  lugs I measured to it, so the lugs' plan is the least certain part of the case.
- Heights come from P3, which is taken from below and at an angle, so every height is [E], shared out to make 14.4.

## Dimensions

| Part | Figure | Basis |
|---|---|---|
| Diameter | 41.0 across the case; the bezel the same | [S] all; the bezel [P] P1 (no case shows beyond it at 9 o'clock) |
| Thickness, back to the top of the crystal | 14.4 | [S] 1, 5, 7. Pages 2 and 4 say 14.2 and page 3 says 14.1; none says what is included |
| Lug tip to lug tip | 50.0 | [S] 1 (50.1), 2 and 4 (49.9) |
| Between the lugs | 22.0 | [S] 1, 7 |
| Case outline in plan | round, radius 20.5, to about \|y\| 11.5; then each lug's straight outer edge to x 13.5 at the tip | [P] P1 for where the lug leaves the round and its direction; stretched to the stated length |
| Lug top | level with the case top to \|y\| 16, falling 5.3 to the tip; tip 3.1 thick | [E] from P3 and P4 |
| Polished bevel along each lug's outer top edge | 0.35 wide at the bezel, 1.3 at the tip | [E] from P4 |
| Height stack | back to -2.0; mid-case 0 to 7.4; bezel 7.44 to 9.85 at its rim; insert 9.83 (outer) to 10.3 (inner); crystal wall to 11.35, dome to 12.4 | [E]: the flank is a little taller than the crown is wide in P3; the rest shared out to make 14.4 |
| Bezel insert | r 17.1 to 20.0 | [P] P1 (289 and 341 pixels) |
| Crystal | box-shaped and domed: upright wall at r 17.0, 1.05 proud of the insert, dome 1.05 higher | [S] 1, 2, 3 for the shape; sizes [E] from P4 |
| Dial | r 15.6 to the rehaut; domed, 0.25 lower at the edge | [P] P1 (264 pixels); domed [S] 6, by how much [E] |
| Sub-dials | centres 7.7 either side, radius 4.5, sunk 0.3 | [P] P1 and P2 (130 and 75 pixels); sunk [S] 5, depth [E] |
| Hour markers | eight dots at r 12.0, 2.4 across with their surrounds; triangle at 12 from r 10.0 to 13.0, 2.6 wide | [P] P1, P2 |
| Date window | white opening 2.0 wide and 2.75 high inside a bevel 2.7 by 3.55 over all, centre 10.6 below the dial's centre | [P] P1 and P2 |
| Minute track | a thin ring line with its outer edge at r 14.4; marks hang inward to 13.32 (minutes), 13.9 (quarter-second marks, 240 round the dial) and 13.25 (hours); SWISS MADE outside the ring at r 14.7 to 15.0 | [P] P1 |
| Hands | hour 9.4, minute 14.0, chronograph seconds 14.2 with a 4.6 tail, sub-dial hands 3.7 | [P] P1 and P2 |
| Crown | 6.8 across, its end 24.1 from the centre, on a bare tube 0.7 long; 40 flutes | [P] P1 for the reach; [E] across and flutes, from P3 |
| Pushers | at 30 degrees either side of the crown, on radial axes; collar 4.3 across, button 3.3, the button's end 24.5 from the centre | [P] P1 (31.8 and 26 degrees read, 30 taken); sizes [E] from P3 |
| Case back | 35 across, 2.0 deep | [E] from P5 |
| Bracelet | 22 at the lugs, 18 at the clasp; five rows, the outer two 6.2 at the lugs and the inner three 3.2 each | [S] 1 for 22/18; rows [P] P1 |
| Link | 5.6 long (pitch 2.8), 3.3 thick | [E] from P1 and P3 |
| Clasp | 42 long, pin to pin | [E] from P6: about 2.3 times its width. Not found on any page |

## Colours and finishes

- **Dial**: matt pale turquoise [S 1, 2]. Sampled: P1 (167, 204, 207), pale and grey, as press pictures are; Fratello's
  close-up P7 (124, 191, 199) to (109, 185, 193); P2 in hard light is stronger, near (95, 205, 210). The model aims
  between the last two.
- **Sub-dials**: black [S 1, 2], sampled (44, 45, 46) to (47, 52, 57), with a fine circular grain [P] P7. White
  printing.
- **Printing**: black [S 2], except "200 m:660 ft", which is red [P] P1, P2, P7 (no page says so).
- **Date**: white disc [S 2], black numerals [P] P2; the window's bevelled frame is dial colour, with no metal
  surround [P] P7.
- **Bezel insert**: matt black anodised aluminium, silver markings [S 1, 6].
- **Hands and markers**: rhodium-plated, white Super-LumiNova [S 2]. The chronograph seconds hand has a small red
  arrow tip and a round counterweight [P] P2; [S] 7 for the standard dial.
- **Case**: lug tops and the top of the case satin-brushed; flanks and the lugs' bevels polished [S 2, 6], [P] P4.
  Bezel wall, crown, pusher collars and buttons polished [P] P3.
- **Case back**: satin, with a toothed edge [P] P5.
- **Bracelet**: outer rows satin, inner three rows polished [S 2], [P] P1. Clasp cover satin with a polished centre
  panel and a shield on the safety catch [P] P6.

## Text, as printed

- **Dial**, under 12: the shield, "TUDOR", "GENEVE" (the first E carries an acute accent). Above 6: "200 m:660 ft"
  in red italics, "CHRONOMETER", "OFFICIALLY CERTIFIED". At the foot, either side of the 6 o'clock mark: "SWISS" and
  "MADE" [P] P1, P2.
- **Sub-dial at 9** (running seconds): 60, 15, 30, 45 at its 12, 3, 6 and 9. **Sub-dial at 3** (45-minute counter):
  45 at its 12, 15 at its 4 o'clock, 30 at its 8 o'clock [P] P1, P2.
- **Bezel**: there is no word "TACHYMETER". Clockwise from 12: 60, "UNITS PER HOUR" on two lines, 500, 400, 300, 240,
  200, 180, 160, 150, 140, 130, 120, 110, 100, 90, 85, 80, 75, 70, 65. A dot stands beside each number on the inner
  edge, and fine marks fill the scale from 100 round to 60 [P] P1, P2.
- **Case back**, round a ring: shield, "TUDOR GENEVE", shield, "CALIBRE MANUFACTURE", twice. The centre is plain
  brushed steel. "79360" is engraved under one lug and a serial under the other [P] P5.

## The movement, for behaviour

Calibre MT5813 [S 2, 6]: 28,800 beats an hour, so the hands that run step eight times a second; column wheel and
vertical clutch; 45-minute counter at 3, running seconds at 9, date at 6 that changes at once at midnight.

- Whether the chronograph seconds hand shows eight steps a second: no reliable page says so. It follows from the beat
  rate, and the model does it.
- Whether the minute counter jumps or creeps: not found. The model's counter creeps, as a vertical-clutch calibre of
  this family (the Breitling B01, from which the MT5813 comes) does. [E]
- How the screw-down pushers look unscrewed: not found. The model's collar turns and stands 0.8 further out, with
  the button, when unscrewed. [E]

## Not found

Tudor's product page (403); crown and pusher sizes; the clasp's length; a true side view for the height stack; which
thickness includes the crystal; whether the fine marks of the dial's outer track are fifths of a second.
