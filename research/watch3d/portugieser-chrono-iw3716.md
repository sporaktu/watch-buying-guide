# IWC Portugieser Chronograph, ref. IW371605: figures for the 3D model

Written 2026-12-10. Units are millimetres. Axes as in `site/watch3d/watches/portugieser-chrono/dims.js`: the dial
faces +Z, 12 o'clock is +Y, 3 o'clock is +X, and z = 0 is the underside of the caseband.

Every figure carries one of three marks:

- **[S]** stated on a page that was fetched and read (the page is named).
- **[P]** measured on a picture (the picture is named; how is under "How I measured").
- **[E]** an estimate: judged by eye from pictures, or chosen so that parts fit. These are the model's weak points.

iwc.com refused every fetch (403), so nothing here is from IWC's own pages. All lookups were done by Sonnet
subagents; the pictures were saved outside the repository and are listed by address.

## What is being modelled, and one mismatch

The task describes a steel Portugieser Chronograph with a silver dial, blue hands and numerals, sub-dials at 12 and
6, on a **brown alligator strap with a steel pin buckle**, "believed ref. IW371605 (41 mm)".

- IW371605 is the steel, silver-plated dial, blue hands and appliqués version of the 3716 generation (2020 on),
  with the in-house calibre 69355 and a sapphire back [S: 1, 2, 3].
- Every page read gives IW371605 a **blue** alligator strap (one says black) and most give it a **folding clasp**
  [S: 1, 2, 4, 5]; one retailer page says "pin buckle" [S: 3]. No page shows a factory steel model on brown alligator
  with a pin buckle. The brown strap exists on the gold IW371611, and the pin buckle belongs to the older 3714
  generation (IW371446, IW371417), which has a solid back and a different movement.
- **Decision:** the head is IW371605 (41.0 across, 13.1 thick, sapphire back); the strap and buckle are as the task
  describes them, a brown alligator strap with a steel pin buckle. This is the watch as an owner would wear it after
  a strap change, not a catalogue configuration.

## Sources

| # | Page | Gives |
|---|---|---|
| 1 | monochrome-watches.com/the-new-iwc-portugieser-chronograph-3716-with-in-house-movement-vs-the-old-3714/ | 41 mm, 13.1 mm, calibre, clasp, finishes |
| 2 | watchilove.com/2020/02/hands-on-iwc-portugieser-chronograph-iw3716xx-with-in-house-calibre/ | 13.1 mm, flange scale, strap, profile pictures |
| 3 | jurawatches.co.uk/blogs/watch-news/iwc-portugieser-chronograph-iw371605-review | dial wording, finishes, "pin buckle" |
| 4 | en.webchronos.net/news/43929/ | 41 mm, 13.1 mm, quarter-second scale, folding clasp |
| 5 | watchisit.com/iwc-portugieser-chronograph-watch-review/ | convex sapphire, anti-reflective both sides |
| 6 | ch24.pl/recenzja-iwc-portugieser-chronograph-zdjecia-live-dostepnosc-cena/ | 47 mm lug to lug (on IW371604), crown, lugs |
| 7 | cnswatchbands.com/blog/best-watch-straps-for-the-iwc-portugieser/ and prestigetime.com (IW371605 page) | 20 mm between the lugs |
| 8 | swisswatchexpo.com (IW371605 listing 42700) | the pictures measured below |
| 9 | watchbands.co.uk/original-iwc-steel-buckle-for-portugieser-and-portofino-18mm/jvw-IWA17440-P | the IWC steel pin buckle, part IWA17440, 18 mm, with two pictures |
| 10 | hailwoodpeters.com (IW371445 listing; pictures in the hailwood-watches bucket) | an IWC dark-brown alligator strap, front, back and edge |

## Pictures

| Name here | Address | Shows |
|---|---|---|
| front | cdn.swisswatchexpo.com/productphotos/4/27/iwc-portugieser-chrono-silver-dial-blue-hands-steel-mens-watch-iw371605-box-card-42700_05383.jpg | IW371605 square-on, 3339 px, at 10:10 |
| three-quarter | same listing, `..._20c7c.jpg` | dial, pushers, crown end, lugs from the 4 o'clock side |
| back | same listing, `..._263e1.jpg` | case back engraving and movement, tilted close-up |
| profile | i0.wp.com/watchilove.com/wp-content/uploads/2020/02/IWC_Portugieser_Chronograph-9.jpg | a 3716 from 3 o'clock, low wide-angle camera |
| brown strap | res.cloudinary.com/wc-photo/image/upload/v1754641578/product/0b76a8cfc2050c5e459aed2aec089cc8/2bd8fa3215bb1f904261311dcaa801f4.png | brown IWC alligator on a gold Portugieser Automatic 40 |
| buckle | watchbands.co.uk/thumbnail/15/f2/cf/1761808923/f86766302f5bf7a4538437900ff0bd28_E__1920x1920.jpg (top view) and `.../bd/09/8a/1761808923/f86766302f5bf7a4538437900ff0bd28_P__1920x1920.jpg` (from an angle) | the polished steel pin buckle |
| strap 2 | storage.googleapis.com/hailwood-watches/IWC%20Portugieser%20IW371445%20-4266.webp (also -4263, -4264, -4265, -42601) | IWC dark-brown alligator strap for a folding clasp: scales, stitching, lining |

## How I measured

- **front**: the case's outline fits a circle of radius 1413 px (it varies 1408 to 1415 round the circle, so the
  picture is square-on within 0.3%). With 41.0 across that is 68.92 px/mm. The dial's own centre sits 13 px lower
  than the outline's, and the hands' pivot 27 px higher than that, which is parallax: radii on the dial are good to
  about 0.2 mm, hand lengths to about 0.3 mm. Hand widths were read by counting blue pixels across each hand.
- **profile**: scaled on the bezel, 41.0 = 1187 px. The camera is low and close, so the lugs read 8% long and nothing
  below the caseband is in the picture. Heights from it are estimates and are marked [E].
- **back**: tilted, so only read for its wording and layout.

## Dimensions

| Part | Figure | Basis |
|---|---|---|
| Diameter across the bezel | 41.0 | [S: 1, 4] |
| Thickness, back to crystal top | 13.1 | [S: 1, 2, 4] (two retailers say 13.0 and 12.5) |
| Lug tip to lug tip | 47.0 | [S: 6]; front reads 46.5 to 47 [P] |
| Between the lugs | 20.0 | [S: 7]; front reads 20.1 [P] |
| Water resistance, movement | 3 bar; calibre 69355, 28,800 per hour, 46 h, 27 jewels | [S: 1, 2]; "27 jewels" and "C. 69355" also read on the back [P] |
| Bezel: polished top, in plan | r 19.5 to 20.5 | [P: front] |
| Crystal edge seen as a dark band | r 19.1 to 19.45 | [P: front] |
| Flange (sloped ring with the scale) | r 17.2 to 19.05 in plan | [P: front] |
| Dial edge | r 17.0, then a 0.2 shadow | [P: front] |
| Ring of blue beads | r 16.55; 0.32 across at minutes, 0.65 at hours | [P: front] |
| Sub-dials | centres 8.1 above and below the centre; sunk circle r 5.76, floor r 5.63 | [P: front] |
| Numerals | 2.3 to 2.45 tall; 12 and 6 centred on r 14.4, 3 and 9 on 14.6, the other eight on r 13.7 to 14.5, each where the picture has it | [P: front] |
| Crown | end face 23.6 from the centre; 5.8 across | [P: front for reach, profile for width] |
| Pushers | 30 degrees above and below 3 o'clock; cap face 22.9 from the centre | [P: front] |
| Pusher cap and stem | cap 5.0 across and 1.9 deep, stem 2.6 across | [E: profile and three-quarter] |
| Lug outer edge, x at y | 14.0 at 16.0; 13.7 at 17.2; 12.4 at 21.3; 11.9 at 22.45 | [P: front] |
| Heights: back 2.3, caseband 6.3, groove 0.9, bezel 1.3, crystal 2.3 | sum 13.1 | [E: profile, scaled to the stated 13.1] |
| Dial depth, hand heights, flange height | see dims.js | [E] |
| Spring bar position | 1.7 in from the lug tip | [E] |

## Case, bezel, crystal

- Round case with four slim lugs that stand out from the circle: seen from above the lug's outer edge leaves the
  case with an inside corner near |y| 14 and bows gently to the tip [P: front]. Seen from the side the lug's top
  falls from the top of the caseband in a convex curve and its tip is squared off, about 2 thick [P: profile].
- Caseband: satin, brushed round the case (horizontal grain). Lug flanks: the same satin. Lug tops, the bezel, the
  pusher caps and the chamfer under the caseband: polished [S: 1, 3, 6; P: profile, three-quarter].
- Bezel: very thin, polished, rounded, with a narrow concave groove between it and the caseband [P: profile].
- Crystal: convex sapphire with an arched edge, anti-reflective on both sides [S: 5]; it stands well clear of the
  bezel [P: profile]. How far (2.3) is an estimate.

## Crown and pushers

- Crown at 3, not screw-down; a short toothed wheel, about 18 teeth with rounded tips [P: profile; count E]. Its end
  carries the IWC emblem in relief: a raised rim, inside it the words PROBUS (left arc) and SCAFUSIA (right arc)
  round a pointed oval that holds the letters IWC [P: profile, three-quarter].
- Pushers at 2 and 4 on radial axes: a short plain stem and a wide, polished, gently domed mushroom cap with a
  rounded edge [P]. Upper pusher starts and stops, lower resets [S: 2].

## Dial

- Silver-plated, matt, cool white-silver [S: 1; P: median grey 232]. Sub-dials are sunk, with fine concentric
  grooves over the whole floor and a narrow bright bevel round the edge; they read a shade darker (grey 219) [P].
- **Numerals:** all twelve are present, applied, blue, upright (not turned to the centre). The 12 and the 6 are cut
  off by the sub-dials: only the upper two-thirds of the 12 and the lower two-thirds of the 6 show [P: front]. The
  face is a rounded classical one with some stroke contrast: the 1 is a plain stick 0.39 wide with no flag or foot
  (so 11 is two sticks 1.49 apart and 10 a stick and an oval), the 4 is closed, the 7 has a gently curved stem, the 2
  has a flat foot, the 3 a round top [P: front]. The foot of the 2 is hidden by the minute hand in every picture
  found, so its shape is inferred from the 2 of the 12.
- **Beads:** 60 round blue beads on r 16.55, larger at each hour, all twelve hours included [P].
- **Flange:** printed black. Four marks to the second (240 in all): short marks at the quarters, longer ones at each
  whole second, a short thick block at each five seconds with the figures 5, 10 ... 60 outside it, 60 at the top. The
  figures stand with their tops outward, about 1.0 tall [P: front; S: 2, 4 for "quarter-second"].
- **30-minute counter (12):** 30 marks, the ones at 5, 10, 20 and 25 thick; figures 30 (top), 5, 10, 15 (bottom), 20,
  25, tops outward, centred on r 3.6, 0.7 tall; marks from r 4.65 to 5.2 (thick ones from 4.4) [P].
- **Small seconds (6):** 12 thin marks, one each five seconds, r 4.3 to 5.2; figures 60 (top), 15, 30 (bottom), 45,
  tops outward, centred on r 3.75 [P].
- **Wording, black print [P: front, positions from the dial's centre]:**
  - CHRONOGRAPH over AUTOMATIC, sans capitals 0.7 tall, both lines x -12.1 to -4.4 (AUTOMATIC is letter-spaced to
    the same width), centres at y +0.65 and -0.55.
  - IWC in serif capitals 1.45 tall, x +6.4 to +10.4, centre y +0.9; under it SCHAFFHAUSEN in sans capitals 0.4
    tall, x +5.0 to +11.8, centre y -0.7.
  - SWISS (x -3.5 to -1.4) and MADE (x +1.4 to +3.4), capitals 0.35 tall, at y -15.45, either side of the 6.

## Hands

All blue. Measured on front unless marked.

| Hand | Length | Shape |
|---|---|---|
| Hour | 11.8 | leaf: 0.45 wide at r 2, widest 0.95 at r 5.5, to a point; no tail |
| Minute | 16.3 (reaches the beads) | leaf: 0.55 at r 2, widest 0.8 at r 6.5, to a point; no tail |
| Chronograph seconds (centre) | 17.2 (to the foot of the flange) | needle 0.2 wide at the hub thinning to 0.13; tail 4.2 long, 0.23 wide, widening to 0.37 over its last 1.3 |
| 30-minute counter and small seconds | 4.6 | needle 0.42 at the hub to 0.16 at r 3.2 and a fine point; straight tail 2.1 long, 0.44 wide, square end; hub 1.15 across with a steel pin |
| Centre hub | | stacked blue discs 2.9 and 2.2 across, a ring 1.26, a steel pin 0.77 |

The leaves have a ridge along the middle, so one half catches the light [P: three-quarter]. Hour-hand width was read
on a clipped strip and is good to about 0.1.

## Case back

Sapphire window in a steel ring held by four screws near the lugs [S: 1; P: back]. Engraved round the ring, reading
clockwise with the back towards you, each phrase separated by a small dot [P: back, read letter by letter]:

`INTL. WATCH CO.` (9 o'clock side) · `IWC PORTUGIESER` (top) · `CHRONOGRAPH` (3 o'clock side) · the serial number,
which begins `620` and is blanked out in the picture · `3 BAR` with a small fish outline to its left (bottom).

Movement as seen [P: back]: a large silver rotor with three spokes and two long openings, engraved MADE IN
SWITZERLAND in a rounded frame along its rim, a PROBUS SCAFUSIA roundel with IWC, and IWC SCHAFFHAUSEN in a frame;
bridges with stripes carrying C. 69355, TWENTY-SEVEN (27) JEWELS, ADJUSTED TO FIVE (5) POS. and INTL. WATCH CO.;
plain steel slotted screws; the column wheel visible at one side.

## Strap and buckle

**Strap.** From **brown strap** (a different watch, same maker and lug width) unless marked: 20 at the lugs narrowing
to about 18.8 lower down [P]; large squarish scales, one spanning about 65% of the width at the middle, about three
across near the lug [P: strap 2], smaller rounder scales along the edges; stitching about 2 in from each edge,
tone-on-tone on brown strap and a lighter tan on strap 2; padded, with a dark edge; brown sampled at (92, 64, 53)
in shade and (166, 140, 130) in highlight; lining smooth mid-brown leather [P: strap 2]. Lengths, thickness,
keepers, holes and the shape of the tip: [E], set in band.js; strap 2 is the folding-clasp kind and shows none of
them.

**Buckle.** IWC's steel pin buckle for the Portugieser, part IWA17440, 18 mm [S: 9, the seller's description].
Measured on **buckle** (top view) with the 18 inner width as the scale [P]:

| Part | Figure |
|---|---|
| Across the two side arms, outside | 21.1 |
| Across the rounded end-blocks at the pivot end | 24.1 |
| Length, far bar to end-blocks | 14.2 |
| Side arm, width in plan | 1.5 |
| Far bar, depth in plan | about 2.9 |
| Tang, thickness | 1.7, round section |

A rounded-rectangle frame, polished all over. The far bar is bowed and domed, highest in the middle. `IWC` in serif
capitals is engraved, dark, centred on the far bar's outer face; no other marking was seen (the underside was not
shown). The tang rises in a curve from the pivot bar and rests its tip on the far bar. There is no true side view,
so the bars' thickness is an estimate.

## The strap as numbers

`band.js` solves the loop with the kit's chain solver. Output of its check (2026-12-10): half-loop 68.0, widest
63.2 across, bottom of the wrist at z -40.9, largest turn between 1 mm steps 4.2 degrees, no failures.

## Not confirmed

- The serial number on the back (blanked in the picture): the model leaves it off rather than invent one.
- The exact lettering style of the back engraving and its angular positions.
- That the buckle pictured (part IWA17440) is the one fitted to this watch: that is the seller's statement. Its
  thickness and underside were not seen.
- Crown tooth count, pusher cap size, all heights other than the total, the crystal's dome.
- Anything about the strap beyond its width, pattern and colour.

## Added 2026-12-10: the factory strap and folding clasp

The owner asked for the watch's own strap as the default, with the brown strap kept as a choice.

- **Strap:** IW371605 is sold on a dark navy alligator strap: glossy scales, tone-on-tone navy edge stitching,
  near-black navy edge paint, a black lining. Colours sampled from a lit studio picture: (44, 48, 60) lit, (20, 23,
  32) in shade, lining about (22, 22, 25). Sources: a retailer's (Mayors) six-picture set of IW371605, front, side
  and back; IWC's press pictures of IW371605. The maker (Santoni is often said) was not confirmed.
- **Clasp:** IWC's steel triple folding clasp. Measured on a 1920 px top-view macro (Watch I Love) at 34.8 px per mm,
  taking the strap as 18 mm there: brushed D-shaped cover 21.3 by 13.0 mm (curve radius about 12, corners 3.2,
  polished bevels 0.25 to 0.5); a rounded slot 18.1 by 3.6 mm, 3.65 mm below the straight edge (corner radius 0.8);
  a round medallion 5.6 mm across, centre 8.5 mm below the edge, engraved ring 4.6 mm, PROBUS / IWC / SCAFUSIA,
  cutting about 2.4 mm into the slot's lower edge; two posts at the strap's edges 0.7 mm above the cover's straight
  edge, flush with its sides; strap holes 7.2 mm apart, 1.2 mm across, one showing through the slot 4.6 mm below the
  edge.
- **Not seen:** the clasp from the side (blade thickness and stack are estimates), its release mechanism, the
  lining's maker's mark in detail.
