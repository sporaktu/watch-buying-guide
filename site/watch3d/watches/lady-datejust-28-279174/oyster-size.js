// The Lady-Datejust 28's own figures for its Oyster bracelet and clasp (band.js, bracelet.js, clasp.js of
// site/watch3d/families/datejust/): only where they differ from the 41's, which stand in those files.
// Pictures: F the maker's fronts of 279160-0002 and 279173-0002, S its side views of 279171-0028 and 279174-0020 (the shape of the
// loop beside the case is theirs; on F the bracelet is laid flatter), R two dealer photographs of a 279160's bracelet on a ruler, K the
// same watch from behind with its clasp closed. Six links above the clasp and five below, counted on R and K, as on the larger sizes.
const DEG = Math.PI / 180;

export const oyster = {
  band: {
    BAND: {
      pitch: 9.9,             // [R] S: 9.6 to 10.0 between the rounds of neighbouring links; R: 1.66 of the centre row's width
      head: 15.6,             // [R] R and K: 31 to 31.5 from screw to screw
      pinBaseY: 17.5, pinAt: [17.15, -1.6], pin0: [17.15, -1.6],   // [R] S: the middle of the first link's round, both sides
      heading0: -34.5 * DEG, heading0Lower: -34.5 * DEG,   // [R] S: 34 to 36 degrees down...
      firstTurn: 26 * DEG,    // [R] S: ...and the second link 60 to 63
      maxTurn: 37 * DEG,      // [E] five links bring the lower half round from there to the clasp, so they bend more than the larger sizes' 33
      claspLean: 2.9 * DEG,
      thicknessUp: 1.34, thicknessDown: 1.34,        // [R] S: 2.68 thick with the bright edges of its side
      widthLug: 13.94, widthClasp: 11.7,             // [R] F; R, by ratio to the centre row
      rowCentre: 6.0,         // [R] F
      rowGap: 0.05,
      topGap: 0.05,
    },
    TAPER: [0.81, 0.86],      // [R] R: 11.7 of 14. The slimmest band narrows least
  },
  bracelet: {
    LINK_W0: 13.7, LINK_TAPER: 0.057, TAPER_TO: 25,   // [R] F, set against the centre row's 6.0 there: 13.6 at the first screw, 13.2 at the second, 12.6 at the third, 12.2 half a link on
    LIP_TOP: 1.13, LIP_UNDER: 1.2,                     // [R] S: a link's far end is all but as round as its near one
    PIN_R: 0.16, PINS: [[1.6, 0.42], [1.69, -0.42]],
    HEAD_R: 0.87, PIN_END_R: 0.58, SLOT_HALF: 0.15,    // [R] K: against the end they sit in, as on the 41
    TAB: { top: 6.22, drop: 0.3378, root: 5, power: 3.75, steep: 50, dark: [7.2, 8.2] },   // [R] S: 17 points on each side, within 0.06
    CENTRE_GAP: 0.65, HAIR: 0.06, HAIR_CENTRE: 0.07,
    SOLID_ROW: true,          // [R] S of 279171-0028: the row is Everose on the wrist side too
    CROWN_TURN: 3,            // [E] the joints turn up to 37 degrees here, and more bow would step at them
    TAB_BLEND: 3.4,
    SHOULDER_LIP: 1.05,
    SHOULDER_Y: 16.2,         // [R] F: the first seam of the outer rows, 16.1 from its place above the case and 16.3 from below
    BAND_FROM: 1,             // the end link dives at 60 degrees and the first link leaves at 35 [S], so the band has a hollow at pin 0
    SLOT: { x: 4.7, y0: 13.9, y1: 15.2, deep: 0.7, barR: 0.3, collarR: 0.42, collar: [5.7, 6.0] },   // [R] K
  },
  clasp: {
    // [R] R and K: 27.2 long, 22 of it the long piece, and 13.6 wide, 1.12 of the links; the strip as wide as the centre row
    COVER: { half: 6.8, strip: 3.02, top: 1.93, step: 0.22, rim: [-1.65, -1.75], ceiling: 1.42, wall: 0.8, end12: 12.05, end6: -15.15, bow6: [0.3, 0.6],
      splitLong: -10.05, splitShort: -10.4, swingLong: 0.8, swingShort: 0.72, swingDeep: 1.9 },
    CORONET: { h: 4.2, at: -7.1, up: 0.34, ball: 1.35, grow: 0.07 },   // [R] R and K
    BLADE: { half: 4.95, rail: 0.55, u0: -13.6, u1: 19.6, h: -2.1, high: -1.55, low: -2.6, hinge: 0.68 },   // [R] K: where the hinge stands out; the rest [E]
    STUB_IN: 11.1,
    INSIDE: { sill: { h: 1.68, low: -1.55, u: [-12.3, -9.35, -10.3] }, core: [4.7, -12.2, 6.6, -1.5, 1.15],
      easy: [5.3, 7.3, 10.7, -1.2, 0.95], easyPins: [8.35, 9.7], easyHalf: 5.5, easyR: 0.42, middle: 2.05, tongue: 2.0, pinR: 0.56 },
  },
};
