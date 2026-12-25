// The Lady-Datejust 28's own figures for its President bracelet and for the hidden Crownclasp (president.js, crownclasp.js of
// site/watch3d/families/datejust/). Pictures: see jubilee-size.js, whose chain it shares.
import { chain, ROUND } from './jubilee-size.js';
export const president = {
  'president-28': {
    CHAIN: chain, ROUND,
    ROWS: [-1, 1],
    // The end link, [|y|, z]. [R] F: the valleys at y -14.9 on the outer rows and -14 on the polished one; [R] B: the end; [E] the heights
    END: {
      outer: { top: [[11.2, 5.2], [12.4, 4.85], [13.4, 4.25], [14.3, 3.62], [14.88, 3.2]],
        bead: [[14.88, 3.2], [15.3, 3.12], [15.9, 2.85], [16.5, 2.45], [17.1, 1.92], [17.7, 1.28], [18.2, 0.62], [18.55, 0.02], [18.76, -0.5], [18.83, -0.9], [18.74, -1.25], [18.5, -1.55], [18.2, -1.77], [17.95, -1.82], [17.75, -1.8]] },
      middle: { top: [[11.2, 5.25], [12.6, 5.2], [13.3, 5.0], [13.8, 4.62]],
        bead: [[13.8, 4.62], [14.3, 4.42], [14.8, 4.12], [15.1, 3.88], [15.4, 3.68], [15.7, 3.46], [16.0, 3.18], [16.3, 2.76], [16.53, 2.2], [16.59, 1.6], [16.55, 0.8], [16.47, 0], [16.2, -0.6], [15.95, -0.84], [15.7, -0.76]] },
      floor: [[17.5, -1.67], [16.85, -1.24], [16, -0.86], [15.4, -0.63], [14.2, -0.24], [13.2, 0.0], [12.2, 0.12], [11.2, 0.12]],
    },
    HEADS: { loose: [29, 31], over: [17, 27], slot: 0.6, plain: 0 },      // [R] K: as on the Jubilee, but no plain ends to be seen
  },
  crownclasp: {
    // [R] K, against the rows' widths and the links' length: the coronet is a lever of its own shape, not the dial's
    CORONET: { long: 4.25, foot: 0.95, wide: 1.9, ball: 0.36, thick: 0.9, from: 0 },
    // [R] K: the blades lie under six links, from the seam after the coronet's link to the hinge, whose pin has a domed head; [E] how wide and how thick
    BLADE: { from: 29.4, to: 16.35, half: 5.7, head: 0.8 },
  },
};
