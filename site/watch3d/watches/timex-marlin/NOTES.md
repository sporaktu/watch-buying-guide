# Timex Marlin 1965 Reissue Hand-Wound, ref. TW2R47900: notes on the 3D model

Built 22 December 2026 by Claude Opus 5.6. Sources, measurements and what could not be found are in
`research/watch3d/timex-marlin.md`; every shared figure is in `dims.js` with its mark.

Open it with `?dial=timex-marlin-hand-wound&full=1`.

## Which watch

Ref. TW2R47900: polished steel, 34 mm across, 10 mm high, 41 mm lug to lug, silver sunray dial with six tall pressed numerals and six bars, black
hands, domed acrylic crystal, closed steel back, on a glossy black 18 mm strap. The maker lists it at $259 and had it out of stock on the
day of the build. The research file names the other hand-wound 34 mm Marlins and why they were ruled out.

## What differs from the task

- The price is $259. The task's $209 is what the press gave in 2017 and 2018.
- One dial colour is sold on this reference, so there is no options panel. The black-dial sister (TW2T18200) is no longer listed.
- The maker calls the strap's pattern crocodile. Its pictures show the small scales in long rows that reviewers call lizard, and the model has those.

## What is modelled

- **Case**: a mid-case of three polished facets with a flat slope up to the crystal, four slim lugs with bored spring-bar holes, the notch where
  each lug meets the case's edge, a shallow round recess that hugs the crown, the spring bars. **Crown** with straight teeth and a plain domed cap.
- **Crystal**: a high acrylic dome with nearly upright walls and a round shoulder, thick enough to be seen as a clear block from the side; under
  its edge the steel rings one sees through it.
- **Back**: a snap back with a polished ring round a turned satin disc, and its stamped words.
- **Dial**: sunray brushing, a rim that rolls down, numerals and bars standing 0.09 mm proud with a bright sloping edge and glossy black
  tops, sixty minute marks. **Hands**: bevelled black hands that widen to a pencil point, a seconds hand with a counterweight of the same
  shape, three stacked hubs and a steel tube.
- **Strap and buckle**: see below.

## Front, against the maker's picture

The maker's straight front and ours from 400 mm, measured by the same code at one scale, set by the 34 mm case (maker, ours, in mm):

| What | Maker | Ours | | What | Maker | Ours |
| --- | --- | --- | --- | --- | --- | --- |
| Lug to lug | 40.78 | 40.42 | | TIMEX, width | 3.86 | 3.84 |
| Over both lugs | 20.68 | 20.44 | | TIMEX, middle above the centre | 6.22 | 6.36 |
| Strap just past the lugs | 17.64 | 17.72 | | 10, height | 3.38 | 3.46 |
| Crown, end from the centre | 18.30 | 18.36 | | 4, width and height | 1.28, 3.40 | 1.28, 3.34 |
| Crown's teeth, across | 4.82 | 4.96 | | 8, width and height | 1.08, 3.44 | 1.06, 3.46 |
| Hour bars, from and to | 9.47, 12.74 | 9.40, 12.73 | | 6, width and height | 1.28, 3.90 | 1.28, 3.88 |
| Hour hand, tip | 7.48 | 7.68 | | | | |

All of these are within 3%. Three small ones are not, by one or two of the maker's pixels (0.06 mm each): the height of TIMEX (0.72, 0.80), the width
of the 10 (1.68, 1.76) and the crown's cap (3.72, 3.84).

## Wording on the watch

| Where | Text |
| --- | --- |
| Dial | TIMEX; 20242465 on the rim at 6 |
| Back | TIMEX / TW2R47900 / 46; HAND WINDING MOVEMENT, CIRCA 2017, STAINLESS STEEL CASE, WR 30METERS |
| Buckle | TIMEX |
| Strap, inside | TIMEX on the long piece, GENUINE LEATHER on the short one |

The 46 differs from watch to watch; this is the one in Quill & Pad's picture. The stamp on the short piece begins with a word of which only the
last letters, ED, are in any picture, so it is left out. All letters are drawn from their own outlines in `lettering.js`. The crown carries no mark.

## Behaviour

The hands follow the reader's clock. The seconds hand makes six steps a second (21,600 an hour, from aBlogtoWatch; the maker gives no beat). There is
no date, and nothing on the watch can be pressed.

## Lume

None. Nothing on the watch glows, so the night view shows only its outline.

## Strap

Glossy black leather, 18 mm at the lugs and 16.4 at the buckle, in two thick padded pieces, embossed with long wavering rows of small scales
(eight rows between the stitch lines, each scale 0.7 to 0.95 mm long, larger beside the lugs). A pale tan lining, a row of black thread along
each edge, nine punched holes, two loops, the small steel knobs of the quick-release bars on the inside, and a polished pin buckle with a broad
bowed front bar. Where the strap runs, how thick it is and where everything sits is `band.js`, which checks itself: the case, the hole in use,
the loops, the tip, and that the strap stays within 0.25 mm of the rigid buckle.

The loop is as long as a 193 mm wrist needs, so the strap closes on its seventh hole. Seven holes can be counted in a picture; the last two and
the strap's length are worked out from the maker's range of wrists, 150 to 205 mm.

Figures kept in the parts, marked `NOT IN DIMS` there. `strap.js`: the black leather's turned end 6.9 from the bar, its end over the bar 15.9 from the
watch's middle, 0.25 clear of the case, TIMEX on the lining 14.5 by 3.0 and GENUINE LEATHER 18.9 by 1.68. `buckle.js`: arms 1.25 wide, their
ends 1.35 behind the pivot, corners 2.2 outside and 1.1 inside, tang 1.84, TIMEX 10.7 by 1.55; the bar's thickness, 1.85, is an estimate.

The word before GENUINE LEATHER on the lining ends in ED and is in no picture whole, so it is left out.

The mesh names matter: the wrist view slides the long half through the buckle to suit the wrist, and sorts small pieces by the first word of their
name. The loops' cut edges are therefore `strap-loops, edges`. As part of `strap-edges` they slid away and left the loops hollow.
The words stamped in the lining are `strap-long, stamp` and `strap-short, stamp` for the same reason: as one `strap-stamp`, TIMEX stayed behind
when its half slid.
On the wrist the strap lies at most 0.03 mm in the skin at 160 mm and 0.25 mm at 193 and 215 mm (the quick-release knob); the back 0.25 mm at 160.

## Tricks, stated

- **Polished steel** mirrors a mostly empty room here, and faces turned from every lamp would go black. Their darkest reflections are lifted to a
  room of white cloth, bright to the sides and darker towards the viewer, as in the maker's pictures (`lifted()` in `finish.js`). Brighter
  reflections are untouched, and at night the lift goes out.
- **The dial's sunray** is worked out in the shader between tones measured on the pictures, following the page's lamps and the eye, so it neither
  bleaches nor goes flat. The two fans therefore stand about 30 degrees from where the maker's lamps put them.
- **The grey ends of the 12, the 6 and the bars beside them**, where the real ones mirror the bright rim, are painted, so they do not move with the view.
- **The crystal** is two clear shells and a thin grey body, not a refracting block: the dial does not swell under it as it does on the real watch.
- **The strap** gets some scattered light of its own (`scattered()` in `finish.js`), without which the page's lamps leave its lower half nearly black.
- **The stamped letters** on the back are relief in the surface's light and shade, not cut into its outline.

## Light

Unchanged: no `about.light`. The dial keeps its silver in the studio light and in the display case. `about.views` moves the three-quarter, back and
clasp cameras out a little, because the strap is as long as a 193 mm wrist needs and the kit's own views cut it off.

## Estimates

Not measurable in any picture: the dial's height in the case, how far its rim rolls down (0.42 mm) and how high the numerals stand (0.09), the
hands' heights, the back's depth (0.85, which makes the maker's 10 mm), the crystal's thickness (1.15), the strap's length, and its thickness at
the buckle. The outline of the 2 is fitted: the minute hand covers half of it in both pictures. The case's heights are read from a side
picture of a sister watch with the same case, and are good to about 0.15.
