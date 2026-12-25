// The Lady-Datejust 28's own figures for its President bracelet and for the hidden Crownclasp (president.js, crownclasp.js of
// site/watch3d/families/datejust/). Pictures: see jubilee-size.js, whose chain it shares.
import { chain, ROUND } from './jubilee-size.js';
// Its band starts 0.22 nearer the case. [R] F, 279178-0001 against 279160-0009: the first joints of the brushed rows lie 0.24 (12 o'clock) and 0.33 (6 o'clock) further in
const start = { at: [20.74, -2.51], heading: -36.6 };
export const president = {
  'president-28': {
    CHAIN: { ...chain, start }, ROUND,
    ROWS: [-1, 1],
    // The end link, [|y|, z]. [R] F: the valleys at y -14.9 on the outer rows and -14 on the polished one; [R] B: the end; [E] the heights
    END: {
      outer: { top: [[11.2, 5.2], [12.4, 4.85], [13.4, 4.25], [14.3, 3.62], [14.88, 3.2]],
        bead: [[14.88, 3.2], [15.3, 3.12], [15.81, 2.92], [16.32, 2.58], [16.92, 2.05], [17.52, 1.41], [18.02, 0.75], [18.37, 0.15], [18.58, -0.37], [18.65, -0.77], [18.56, -1.12], [18.32, -1.42], [18.02, -1.64], [17.77, -1.69], [17.57, -1.67]] },
      middle: { top: [[11.2, 5.25], [12.6, 5.2], [13.3, 5.0], [13.8, 4.62]],
        bead: [[13.8, 4.62], [14.3, 4.42], [14.8, 4.12], [15.1, 3.88], [15.4, 3.68], [15.65, 3.5], [15.89, 3.26], [16.14, 2.88], [16.35, 2.33], [16.41, 1.73], [16.37, 0.93], [16.29, 0.13], [16.06, -0.5], [15.85, -0.77], [15.65, -0.72]] },
      floor: [[17.5, -1.67], [16.85, -1.24], [16, -0.86], [15.4, -0.63], [14.2, -0.24], [13.2, 0.0], [12.2, 0.12], [11.2, 0.12]],
    },
    HEADS: { loose: [29, 31], over: [17, 27], slot: 0.6, plain: 0 },      // [R] K: as on the Jubilee, but no plain ends to be seen
  },
  crownclasp: {
    // [R] K, against the rows' widths and the links' length: the coronet is a lever of its own shape, not the dial's
    CORONET: { long: 4.25, foot: 0.95, wide: 1.9, ball: 0.36, thick: 0.9, from: 0 },
    // [R] K: the blades lie under six links, from the seam after the coronet's link to the hinge, whose pin has a domed head; [E] how wide and how thick
    BLADE: { from: 29.4, to: 16.35, half: 5.35, head: 0.8 },
  },
};
