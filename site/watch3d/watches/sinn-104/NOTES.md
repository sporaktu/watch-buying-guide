# Sinn 104 I St Sa, white, on the H-link quick-adjust bracelet: notes on the 3D model

A Claude Opus 5.6 build on branch `sporaktu/sinn-104`, started 2026-12-21 20:33 EST. Research and every source:
`research/watch3d/sinn-104.md`. The dial it belongs to is "White pilot, countdown bezel"
(`?dial=white-pilot-countdown-bezel&full=1`).

## Which watch

- The dealer's listing SI-425 (WatchBuys), "Sinn 104 I St Sa White on H-Link Quick Adjust Bracelet". The maker calls the
  watch **104 St Sa I W, article 104.012**, and shows it on a leather strap; the bracelet is the dealer's SI-795A.
- 41 mm across the bezel, 11.9 thick, 20 between the lugs, 46.5 from lug tip to lug tip.

## What differs from the task

- **The bezel counts down.** From the triangle at 12 it reads 55, 50, 45 ... 5 clockwise, on the listing's own picture and
  on the maker's. It is not an ordinary rising minute scale.
- **The rotor is gold-coloured.** The maker's drawing-like picture of the back shows it in plain steel; every photograph of a
  real one, including one with this very clasp, shows it gold. The photographs were followed.
- **The case back wording is the current one** (EDELSTAHL, WASSERDICHT, 20 BAR, AUTOMATIK). Older watches read differently.
- The rest of the task line was right: polished steel, white dial, black syringe hands, day and date at 3, a captive pilot's
  bezel, a glass back over the Sellita SW220-1, and the quick-adjust clasp.

## How it was built

| Part | File | Who |
|---|---|---|
| Sizes, bracelet loop, finishes, traced scripts, assembly, dial, hands | `dims.js`, `band.js`, `finish.js`, `script.js`, `index.js`, `dial.js`, `hands.js` | the lead, Claude Opus 5.6 |
| Case with crown; bezel with crystal | `case.js`, `bezel.js` | a Claude Opus 5.6 builder |
| Bracelet; clasp | `bracelet.js`, `clasp.js` | a Claude Opus 5.6 builder |
| Case back; movement | `back.js`, `movement.js` | a Claude Opus 5.6 builder |
| Searches, picture gathering, the first baseline run | none | Claude Haiku runners |

Work stopped twice: a restart of the computer on 21 December, and a pause for heat until the early hours of the 22nd.

## What is modelled

- **Case:** polished mid-case hollow inside, four lugs with their cut tips and the steep facet between top and side, two
  flat-faced crown guards, the thin ring in the gap under the bezel, and the screwed crown with its 22 flutes and raised S.
- **Bezel:** teeth in groups between plain lands, three slotted screws 120 degrees apart, black insert, print as thin raised
  shapes, luminous triangle. It turns.
- **Dial and hands:** white dial, 240-tick track, 12 framed luminous indices, two bevelled openings with day and date behind
  them, the polished wall that mirrors the track, three black hands on one stepped hub.
- **Back and movement:** the engraved ring with six key dimples, a glass, and the SW220-1 behind it: bridges, wheels, jewels,
  blued screws, a swinging balance with spring and regulator, and the gold rotor, which hangs down and swings as the watch
  is turned.
- **Bracelet and clasp:** two end links, 13 links (7 on the 12 o'clock half, 6 on the other), 15 pads, hex screws, and the
  quick-adjust clasp with its slide, bridge, press piece, frame, blade, catches and both push buttons.

## Wording on the watch

- Dial: Sinn and Automatik, both traced from a 6000 pixel photograph of this dial; Made in and Germany either side of 6; the
  day in English and the date. The real day disc also carries German; the English side is shown, as on the listing.
- Bezel: 55 50 45 40 35 30 25 20 15 10 5.
- Case back, 12 up, clockwise: Sinn, EDELSTAHL, WASSERDICHT, 20 BAR, AUTOMATIK, 104.18700. That number is the one in the
  maker's own picture, not any owner's watch.
- Crown: the S. Clasp: Sinn, across the band. Rotor: Sinn.

## Behaviour

- The hands show the reader's time. The seconds hand moves in 8 steps a second (28,800 an hour). Day and date follow the
  calendar and change at midnight.
- The bezel turns both ways, 60 clicks round: press its toothed edge for one click, or drag the edge round.
- At the frozen time used for pictures (10:08:30, 26 November 2026) the window reads THU 26.
- `?parts=case,back` builds only the parts named, for looking at one part.

## Lume

| Part | Material | Colour | Strength | Source |
|---|---|---|---|---|
| The 12 hour indices, the short one at 3 among them | `F.lume` | `#26e08a` | 0.3 | the maker's night picture; a night photograph |
| Hour hand, minute hand, the diamond of the seconds hand | `F.lume` | `#26e08a` | 0.3 | the same |
| Bezel triangle | `F.lume` | `#26e08a` | 0.3 | the same |

Nothing else glows: not the bezel's numerals and ticks, the print, or the day and date.
At strength 0.9 the green clipped to turquoise on the page; 0.3 draws it green, as both night pictures show it.

## Straps

One: the H-link bracelet of the listing. The maker also sells the watch on leather, which is not built.

## Tricks, stated

- **The case, the bezel's steel and the pads mirror rooms painted for them** (`LIGHTS` in `finish.js`). In the
  kit's studio, dark to left and right, this watch's broad flat lug sides and its flank went black, where every photograph
  has them pale with soft dark bands. For the lug tops and the steep facets round them the room is turned again
  (`case.js`). The display-case light puts its own room in place of these.
- **Each bracelet joint has two pins,** 3.4 mm apart, as on the real one, where a screw goes through each link and the pad
  sits between. The kit's check for bracelets with one pin a joint does not fit that, so `band.js` carries its own.
- **The bevel round the day and date openings and the soft shade along their upper edge are painted,** not cut.
- **The bevel of the back's glass is a thin grey veil:** glass in this kit does not bend light.
- **The clasp's engraving is shaded as if its walls leaned back,** so that they catch light.
- **The movement's glass reflects about a third of what the front crystal does,** so that the movement can be read.

## Light

Tuned in the classic light, then looked at in the display-case light, which is what readers see.

STATED TRICK: no polished face goes black in the display case. The case takes a watch's own reflection room away and brings one
that is nearly black between its lamps, and there whole pads and the lower lug tops fell to about 50 of 255 on a page of 14. The
polished steels (`CaseSteel` in `finish.js`) keep a dim copy of their own room under the lamps, which still flash far over it. It
is off in the classic light, at full night and on the wrist, fades with the case as night falls, and is multiplied by the painted
shade, so seams stay dark: the darkest left are the shadow in the crown's recess and the underside of the bezel's teeth. The seat
of the back's window is made of the same steel. It is a class so that the lugs' own copies of the steel keep it. The rooms are
written once, as shader text, for the baked map and for this. The steels also carry the sparkle tag at strength 1.6 in the sharp
room.

The dial and the day and date discs carry their own smaller copies (`smaller` in `dial.js`): left to the graphics card, thin
black print on bright white turned grey at the page's size.

## Estimates

- **How the bracelet hangs.** Link and pad sizes, widths and counts were read off photographs. The shape of the closed loop is
  solved: the clasp leans 2 degrees, and no joint turns more than 27 degrees.
- **Every height inside the watch:** dial, hands, date discs and all of the movement. The total, 11.9, is the maker's, and the
  split between back, case, bezel and crystal was read off the maker's side pictures.
- **What the rotor covers** of the movement comes from Sellita's tilted drawings, good to about 0.4 mm, and is built plainly.
- **Depths inside the closed clasp,** the length of its frame (scaled to fit inside the cover), and the groove depth of every
  engraving.
- **The gaps:** 0.1 between two links and 0.2 along a pad's sides, tighter than the first reading in `band.js`; the side
  photograph shows the ends all but touching.
- **A third screwed link on the 6 o'clock half.** The pictures show two.
- **The rounding of the links' long edges** and the crown of the pads.

## Known faults

- **The clasp does not open and the quick adjustment does not slide.** The parts are there, closed and at the short end.
- **The crystal does not bend light,** so the dial's edge does not swell or double at a slant as on the real domed sapphire.
- **The dealer's own page says nothing of the rotor's colour.** If a rhodium one is ever delivered, the maker's render was right.
- **In the classic light the lugs and the bezel's teeth come close to the pale page behind them.**
- **Small glints on the lip of the crown's recess,** seen only from very near.
- **The bezel's block at 45 is centred;** on the maker's picture it sits about 0.1 mm to one side.
- **The first joint may sit up to 0.7 mm too near the case.** One photograph suggests y 24.2 against the 23.45 built.
- **The rotor's stripes are fainter than on the maker's picture.**
- **The code stamped beside the balance is left off:** the maker's picture shows "DM11" and digits that cannot be read.

## Not done

- No unscrewing crown, no hand setting, no German day disc.
- The end links' undersides are plain; the real ones have slots for the spring bars.
- The Allen screws show on the links where the photographs show them; the pins on the other side are plain.

## Measures

Front view from 520 mm away against the maker's front picture, both divided by the insert's outer radius (R):

| Measure | Maker | Ours | Off |
|---|---|---|---|
| Insert, inner edge | 0.776 | 0.779 | +0.3% |
| Bezel width at 0.55 R up | 0.897 | 0.899 | +0.2% |
| Crown reaches | 1.248 | 1.234 | -1.1% |
| Left edge at 9 o'clock | 1.048 | 1.060 | +1.2% |
| Lugs, outer width at 1.08 R | 0.683 | 0.679 | -0.7% |
| Lugs, outer width at 1.12 R | 0.662 | 0.653 | -1.3% |
| Slanting lug tip, height at half width 0.60 R | 1.155 | 1.148 | -0.6% |

The lugs lie about 6.7 mm deeper than the insert, so 1.3% is taken out of our figures for them. The maker's picture is taken
as having no perspective.

Size: 724,490 triangles and 107 draw calls in the front view, 11 textures. Bracelet loop: first pin [22.139, 1.056], seam
[-2.874, -57.274], length 179.8 mm, largest joint turn 26.9 degrees, 19.9 wide at the lugs and 17.8 at the clasp.

How much ink the page shows at its own size, front view, as a share of a box round each print (photograph: Teddy Baldassarre 7;
that one is sharpened, so it flatters the small print):

| Print | Before `smaller` | Now | Photograph |
|---|---|---|---|
| Sinn | 0.103 | 0.166 | 0.173 |
| Automatik | 0.061 | 0.131 | 0.209 |
| Day and date | 0.072 | 0.166 | 0.207 |
| Minute track | 0.071 | 0.172 | 0.241 |

## Checks run on the finished watch

On 22 December 2026, on the graphics card (RTX 5090), window 1440 x 900 at scale 2, clock 10:08:30 on 26 November 2026, unless
said.

- Strict six views in the classic light, in the display-case light and at night: exit 0, no warnings, no console messages.
- Polished faces in the display case, all six views, every polished part found by an ID picture: no patch under 55 of 255 bigger than
  1.3 square mm. With the steel's own floor switched off the same check fails, on the pads, a lower lug and the flank.
- Front proportions against the maker's picture: all within 1.3% (above). `checkDims` passes, and fails when the thickness is wrong.
- Loop check: PASS; with 9 segments it fails, as it should.
- Real pointer events on the page: a press on either side turns the bezel one click, a drag of 60 degrees turns it 10, dragging back
  returns it, a press on the dial leaves it alone. The hands run. Day and date are right over midnight, at a month's end, and at a
  year's end.
- On the wrist (the W key, `&wrist=1`, `&from=above`, `&from=side`, `&night=1`) at 193 mm: the
  bracelet follows the arm as one smooth band, no warning. Its links underneath are drawn out to meet, as the wrist view does with every bracelet.
- Console check of the full page, and the flat dial's page: no messages.
- The GMT-Master II, shot before and after this work: 736,705 triangles and 253 draw calls both times, no warnings.
- `node tools/data.mjs --check` and `node tools/embeds.mjs --check`: pass.

## Not checked

- Firefox, Safari, and a phone.
