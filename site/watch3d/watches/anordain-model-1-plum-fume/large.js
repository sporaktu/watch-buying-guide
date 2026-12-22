// The 41 mm case of the Model 1 as a table for makeDims (the porcelain folder's dims.js says what each figure is).
// Widths and lengths [M]: the front view of the maker's line drawing of this size (plum-line-drawing-large.webp, 33.86 px a mm
// from its 41.0 bezel), and the page's 41 across, 50 lug to lug, 20 strap. Heights: NOT from that drawing's side view, which
// shows a watch 12.1 thick with a crown 7.1 across, where the page says 11 and the maker's photograph of this version shows a
// crown 1.11 times the 38 mm one's. They are the 38 mm's, whose drawing and page agree on 11, stretched along the lug.
import { MEDIUM } from '../anordain-model-1-porcelain/dims.js';

const LONG = 24.86 / 23.1, WIDE = 20.5 / 19;
const along = (table) => table.map(([y, v]) => [+(y * LONG).toFixed(2), v]);

export const LARGE = {
  ...MEDIUM,
  size: 'large', caseD: 41, lugToLug: 50, lugWidth: 20,
  bezelR: 20.5, bandR: 20.45, glassR: 18.5, dialR: 17.67,
  lugIn: 10.0, lugTip: 24.86,
  ridgeX: [[10.3, 17.6], [12, 16.2], [14, 15.07], [15, 14.55], [16, 13.99], [17, 13.49], [18, 13.04], [19, 12.62], [20, 12.24], [21, 11.89], [22, 11.6], [23, 11.34], [24, 11.12], [24.86, 10.95]],
  ridgeZ: along(MEDIUM.ridgeZ),
  edgeX: [[8.6, 18.6], [11, 17.27], [13, 16.15], [14, 15.61], [15, 15.11], [16, 14.66], [17, 14.24], [18, 13.84], [19, 13.49], [20, 13.17], [21, 12.87], [22, 12.6], [23, 12.36], [24, 12.16]],
  edgeZ: along(MEDIUM.edgeZ), underEdge: along(MEDIUM.underEdge),
  rootY: 19.4, root: [[10.0, 19.4], [8.62, 18.7], [12.68, 16.24]],
  guard: [[2.6, 22.11], [3, 21.52], [3.5, 21.2], [4, 20.9], [4.5, 20.6], [5, 20.31], [5.5, 20.07], [6, 19.8], [6.5, 19.5], [7.98, 18.83]],
  crownR: 2.9, crownX0: 20.7, crownX1: 23.25,
  hourLen: 9.85, minuteLen: 14.15, secondLen: 15.3,           // [R] M1-Large-Plum-Fume-black-cord.webp
  backR: 18.7 * WIDE, backFlatR: 12.4 * WIDE, backBend: 17.6 * WIDE,
  barY: 21.9,
};

// The hands: "resemble traditional compass needles" [M]. Half widths [R] from the same photograph, straightened: 26.7 px a mm.
export const COMPASS = {
  hour: { half: [[0, 0.5], [5.1, 0.5], [5.35, 0.485], [5.7, 0.4], [6.1, 0.285], [6.4, 0.23], [6.8, 0.215], [9.6, 0.2], [9.74, 0.17], [9.82, 0.1], [9.85, 0]], holes: [], hub: 1.4, round: 0.06 },
  minute: { half: [[0, 0.68], [6.7, 0.68], [6.95, 0.66], [7.4, 0.56], [8.0, 0.42], [8.5, 0.29], [8.8, 0.25], [9.2, 0.24], [13.9, 0.235], [14.04, 0.2], [14.12, 0.12], [14.15, 0]],
    holes: [{ open: [[1.17, 0.29], [1.2, 0.3], [6.5, 0.3], [6.8, 0.27], [7.3, 0.15], [7.7, 0.04], [7.78, 0]] }], hub: 1.08, round: 0.055 },
  seconds: { half: [[0, 0.21], [15.1, 0.18], [15.22, 0.14], [15.28, 0.08], [15.3, 0]], holes: [], hub: 0.74, round: 0.04 },
  post: 0.34,
};
