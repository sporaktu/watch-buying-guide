// The Datejust 36's own figures for its Jubilee bracelet and clasp (jubilee.js, jubilee-clasp.js of
// site/watch3d/families/datejust/): only where they differ from the 41's, which stand in those files.
const DEG = Math.PI / 180;
export const jubilee = {
  jubilee: {
    JUB: {
      widthLug: 19.94, half0: 10.0, endRound: [19.0, 0.9],
      taper: 0.065,          // [R] front of 126234-0015: 20.0 wide at the lugs, 19.0 some 9 mm on; [E] 15.5 by 35 mm
      heading0: -30 * DEG,   // [R] side view of 126284RBR-0011: the first links lie flatter than the 41's
    },
    SECOND: [14.6, 3.2], BETWEEN: [16.75, 2.8], SLOT: { x: 7.6, y0: 17.4, y1: 18.65 },
  },
  // [E] the cover is 17.0 across (our older notes, 16 to 17) and its coronet about 4 tall
  'jubilee-clasp': { COVER: { half: 8.5 }, CORONET: { h: 4.0, ball: 1.11 } },
};
