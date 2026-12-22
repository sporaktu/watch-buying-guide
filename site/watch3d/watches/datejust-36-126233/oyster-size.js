// The Datejust 36's own figures for its Oyster bracelet and clasp (band.js, bracelet.js, clasp.js of
// site/watch3d/families/datejust/): only where they differ from the 41's, which stand in those files.
export const oyster = {
  band: {
    BAND: {
      widthLug: 19.94, pinBaseY: 23.45,
      pin0: [22.252, -1.101],   // the pin hung from the lug top at pinBaseY
      heading0: -46.7 * Math.PI / 180,   // [E] along the line of the lug top (46.6 deg down): any flatter and the end link's top steps
      minTurn: 15 * Math.PI / 180,   // [E] the last joint kept at 15: at 13.7 a row stepped 0.001 over the limit at its seam
    },
  },
  bracelet: {
    LINK_W0: 19.55, SLOT: { x: 7.6, y0: 17.4, y1: 18.65 },
    LINK_TAPER: 0.132,   // [R] front of 126200-0002: 19.5 wide at the first seam, 18.1 to 18.35 one link on
    TAPER_TO: 27,        // [E] eased into the clasp's 15.6 by 33 mm from pin 0
  },
  // [E] the cover is 17.0 across (our older notes, 16 to 17) and its coronet about 4 tall
  clasp: { COVER: { half: 8.5 }, CORONET: { h: 4.0, ball: 1.11 } },
};
