// The Lady-Datejust 28's own figures for its Jubilee bracelet (president.js of site/watch3d/families/datejust/), and those it shares with
// the President: one chain, one pitch, one taper, one clasp.
// Pictures: S the maker's side views of 279173-0007 and 279160-0013 (17.19 px a mm in the plane x = 0), F the maker's fronts of
// 279173-0001 and 279178-0001 (45.81 px a mm), B the maker's 279160 and 279178 from behind, K a dealer's closed clasps and rulers.
export const chain = {
  pitch: 2.5,                // [R] S: pin to pin; a link is two of them: 5.0 (the centres of six side faces lie 5.06 to 5.11 apart on the bend). On K's rulers a stretched link takes 5.3 to 5.5
  slack: { from: 18, to: 28, by: 0.12 },   // [R] K: over the blades the links stand apart, by some 0.3 a link
  links: 23,                 // outer links between the two end links. [R] K's rulers show 25 on a President. OUR CHOICE: two fewer, so that it measures some 151 mm round the inside, for a wrist of 150
  start: { at: [20.92, -2.64], heading: -36.6 },   // [R] S: the middle of the first outer link's side face, and how it lies
  heading0: -30.2,           // [R] S: the first piece of the rows between
  turns: [6.4, 5.9, 6.2, 7.3, 7.5, 8.6, 8.8, 8.6, 7.8, 7.0, 6.4, 5.9, 5.5, 5.2, 5.0, 4.8, 4.6, 4.5, 4.4, 4.3, 4.2, 4.2, 4.2],   // [R] S as far as the seventh joint; [E] beyond: the shape is ours, eased to close
  low: 0.965,                // [R] S: the flat underside, below the middle of a side face...
  pin: 0.45,                 // [E] ...and the pins: 0.515 above it. So the middles of the side faces come 5.09 apart at S's bends, as measured
  half: [6.97, 7.10, 0.024, 6.15],  // [R] F: half the width at the end links; then a - b * mm along the band, the inner rows (2.92 at F's lower end, 3.0 at the case) showing the distance.
                             // [R] K, 279178 on its ruler: from about the seventh link of either end it keeps one width, 0.89 of the end link's: 12.3 mm. 279173 on its ruler: half of it 7.0 at the ends, 6.0 to 6.1 in the middle
  inner: 3.0, gap: 0.04,     // [R] F: the polished rows together reach to here, all the way; [E] clearance between rows
  slot: { x: 4.3, y0: 14.2, y1: 15.4, deep: 0.8, bar: 0.36 },   // [R] B: the opening for the spring bar's shoulder, from here out to the lug
  coronet: 28,               // the piece that carries the coronet, counted from 12 o'clock: nine links from 6, six over the blades, eight to 12
};
// The polished half round of the inner rows and of the whole President: a circle of this radius about a point this far under the middle of a side face. [R] S, eight arcs
export const ROUND = { r: 2.455, at: -0.65, corner: 0.17 };
export const jubilee = {
  'jubilee-28': {
    CHAIN: chain, ROUND,
    ROWS: [-1, -1 / 3, 1 / 3, 1],       // the seams between the rows, as shares of `inner`
    // [R] S: half of an outer piece's side face, from the middle of its underside round its end to its crest: [along, up]
    LOAF: [[0, -0.965], [1.9, -0.965], [2.17, -0.93], [2.34, -0.81], [2.43, -0.62], [2.462, -0.36], [2.44, -0.08], [2.36, 0.2], [2.22, 0.45], [2.02, 0.69], [1.8, 0.82], [1.6, 0.91], [1.2, 1.03], [0.8, 1.11], [0.4, 1.155], [0, 1.165]],
    // The end link, [|y|, z]. top: from inside the case out to the valley; bead: from there round the end to the underside. [R] S, F; [E] what the lugs and the bezel hide
    END: {
      outer: { top: [[11.2, 5.2], [12.4, 4.85], [13.4, 4.25], [14.3, 3.55], [14.88, 3.0]],
        bead: [[14.88, 3.0], [15.3, 2.78], [15.9, 2.4], [16.4, 2.06], [17.02, 1.65], [17.6, 1.13], [18.11, 0.67], [18.45, 0.21], [18.74, -0.26], [18.85, -0.62], [18.76, -1.04], [18.58, -1.38], [18.35, -1.68], [18.05, -1.88], [17.75, -1.82]] },
      middle: { top: [[11.2, 5.25], [12.6, 5.3], [13.4, 5.25], [13.9, 5.04], [14.2, 4.79], [14.5, 4.5], [14.8, 4.1], [14.95, 3.7], [15.0, 3.3]],
        bead: [[15.0, 3.3], [15.5, 2.98], [16.0, 2.6], [16.6, 2.12], [17.2, 1.72], [17.8, 1.2], [18.2, 0.76], [18.5, 0.3], [18.74, -0.26], [18.85, -0.62], [18.76, -1.04], [18.58, -1.38], [18.35, -1.68], [18.05, -1.88], [17.75, -1.82]] },
      between: { top: [[11.2, 5.25], [12.6, 5.2], [13.3, 5.0], [13.8, 4.62]],
        bead: [[13.8, 4.62], [14.3, 4.42], [14.8, 4.12], [15.1, 3.88], [15.4, 3.68], [15.7, 3.46], [16.0, 3.18], [16.3, 2.76], [16.53, 2.2], [16.59, 1.6], [16.55, 0.8], [16.47, 0], [16.2, -0.6], [15.95, -0.84], [15.7, -0.76]] },
      floor: [[17.5, -1.67], [16.85, -1.24], [16, -0.86], [15.4, -0.63], [14.2, -0.24], [13.2, 0.0], [12.2, 0.12], [11.2, 0.12]],
    },
    // [R] F, 279160-0009: what the polished rows mirror, in the 12 o'clock half and in the other: [from, to, brightness], degrees; [R] K: behind, one pale crest a piece
    TONES: {
      12: [[-180, -104, 1.15], [-96, -62, 0.45], [-62, -8, 0.95], [-8, 84, 1.35], [106, 126, 0.95], [133, 180, 1.15]],
      'end 12': [[-180, -104, 1.15], [-96, -62, 0.45], [-62, -8, 0.95], [-8, 112, 1.3], [118, 126, 0.95], [133, 180, 1.15]],   // the end links' own: their crests are pale as they lie there
      'end 6': [[-180, -104, 1.15], [-96, -74, 0.4], [-74, 100, 1.25], [112, 140, 0.9], [146, 180, 1.15]],
      // The brushed outer rows, as a line through [direction, brightness]. [R] F, 279160-0009: a face that leans 10 to 37 degrees toward 12 is pale in the 12 o'clock half,
      // one from 10 toward 12 to 40 toward 6 in the other, and the rest falls to a dark grey. [E] behind
      'outer 12': [[-180, 0.95], [-155, 0.8], [-125, 0.3], [-30, 0.22], [-8, 0.35], [14, 1.95], [74, 1.95], [100, 0.35], [130, 0.3], [155, 0.8], [180, 0.95]],
      'outer 6': [[-180, 0.95], [-155, 0.8], [-125, 0.3], [-60, 0.2], [-38, 0.3], [-14, 1.95], [48, 1.85], [96, 0.5], [120, 0.25], [135, 0.3], [155, 0.8], [180, 0.95]],
      6: [[-180, -104, 1.15], [-96, -74, 0.4], [-74, 44, 1.35], [58, 96, 0.36], [112, 140, 0.9], [146, 180, 1.15]],
    },
    HEADS: { loose: [29, 31], over: [17, 27], slot: 0.6, plain: 0.43 },    // [R] K: slotted heads on the 3 o'clock side toward 6; over the blades plain ends there and slotted heads at 9
  },
};
