// Dimensions of the Explorer 40 (ref. 224270, Oystersteel), mm. Marks: [M] the maker's, [P] press, [R] read off a named picture,
// [E] estimate. Where each figure comes from: research/watch3d/explorer-124270.md.
// Pictures: F the maker's front of 224270-0001 (45.7 px a mm), S the side view a dealer shows of it (17.1 px a mm in the plane x = 0),
// N the maker's bare dial. All three were taken by the camera that took the Explorer 36's, so the two sizes were laid over each other.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case, where the back begins.
// Overall: 39.0 across the case at 9 to 3 (measured; the maker's nominal is 40), 11.8 from the back to the top of the flat crystal,
// 46.7 from lug tip to lug tip, 21 between the lugs.
import { explorerSize } from '../../families/explorer/size.js';
import { dial } from './dial-size.js';

const D = {
  // --- mid-case, lugs, crown (case.js, crown.js) ---
  caseR: 19.5,          // [R] F: the flank at 3 and 9 o'clock
  flankBend: 0.4025, flankFrom: 6.2,   // [R] F, within 0.04 mm at twelve heights: caseR - bend * (hypot(y, from) - from)
  caseTop: 6.05,        // [R] S: the top edge of the flank at 3 o'clock, 0.13 over the 36's
  seatR: 19.25,         // [E] inside this radius the case top is sunk...
  seatZ: 5.8,           // [E] ...to here
  lugGap: 21,           // [P], [R] F 21.05
  wallY: 16,          // [E] the flat case wall between the lugs; it stays hidden under the bezel's edge
  lugTipY: 23.35,       // [R] F: the lug's inner corner, 1.65 beyond the 36's
  lugTipOuterY: 23.05,  // [R] F: and its outer corner
  lugRootY: 14.7, lugDrop: 4.2, lugLean: 0.75, flankLow: 0.63, lugTipUnder: -1.4,   // [R] S
  crownZ: 3.33,         // [R] S
  crownR: 3.47,         // [R] F and S: 6.9 to 7.0 across the teeth, a size larger than the 36's
  crownX0: 19.76,       // [R] F
  crownX1: 22.65,       // [R] F
  // --- case back (back.js) ---
  backRingR: 17.8,      // [R] S: the brushed outer ring's edge, at z = 0...
  backRingR1: 15.3, backRingZ: -0.75,                       // [R] S: ...it slopes in and down to here
  backR: 15.6,          // [E]
  backFluteR1: 14.95, backFluteR0: 14.3, backFluteZ: -1.6,  // [R] S: the tool flutes' cone, as wide as the 36's
  backFlatR: 12.4,      // [R] S
  backZ: -2.4,          // [R] S
  // --- bezel (bezel.js) ---
  bezelZ0: 6.12, bezelBaseR: 19.17,                         // [R] S: the band's foot
  bezelR: 19.42, bezelEdgeZ: 6.74,                          // [R] F and S: its top edge
  bezelTurnR: 19.3, bezelTurnZ: 6.84,                       // [R] F and S: where the cone starts
  bezelCrestR: 17.16, bezelTop: 8.35,                       // [R] F and S
  bezelInnerR: 16.76,   // [R] F
  // --- crystal (crystal.js) ---
  glassR: 16.69,        // [R] F
  glassTop: 9.4,        // [R] S
  glassFlatR: 15.3, glassEdgeR: 16.3, glassEdgeZ: 8.7,      // [R] S
  glassUnder: 7.95,     // [E]
  // --- dial, rehaut and the ledge under the crystal's edge (dial.js) ---
  dialZ: 6.2,           // [E] as the 36's
  dialR: 15.25,         // [R] F
  rehautR: 15.87,       // [R] F
  rehautZ: 7.65,        // [E]
  ledgeR: 16.7, ledgeZ: 7.85,                               // [R] F, [E]
  trackR0: 13.86, trackR1: 14.935,      // minute marks (dial-size.js has the rest of the print)
  markerR1: 13.5,       // outer end of the batons, the numerals and the triangle's base
  markerTop: 6.62,      // [E]
  // --- hands (hands.js) ---
  hourZ: 6.93, minuteZ: 7.21, secondsZ: 7.45, capZ: 7.71,   // [E] as the 36's: the same movement
  hourLen: 8.9, minuteLen: 13.94, secondsLen: 14.49,   // [R] F
};

export const size = explorerSize({ D, over: { thick: 11.8, lugToLug: 46.7, across: 39 },
  case: { OUT: 13, SEAT_R: 19.1, HOLE_R: 15.6, RIM_R: 17.83 },
  bezel: { CREST_R: 17.16, LIP_R: 16.73, BEVEL_Z: 7.98, SLIT_R: 19.05, FOOT_Z: 5.9, ROUND: { edge: 0.04, turn: 0.03, crest: 0.035, foot: 0.03 }, BOW: 0.03,
    BEVEL: [249, 217, 170, 98, 31, 31, 31, 31, 31, 31, 39, 150, 190, 192, 151, 56, 42, 42, 41, 40, 37, 30, 122, 188, 226, 249, 232, 214, 222, 244, 224, 190, 166, 166, 205, 241] },   // [R] F: the tones of the inner bevel every ten degrees from 3 o'clock toward 12, one table for both sizes
  crown: { SCALE: 1.168, TEETH: 24 },
  crystal: {   // the 36's tones: the two fronts agree within 10 of 255
    RIM: [190, 190, 186, 189, 174, 187, 196, 215, 207, 205, 222, 253, 255, 250, 199, 196, 194, 183, 180, 179, 177, 180, 185, 186, 187, 187, 188, 189, 189, 188, 187, 187, 186, 188, 188, 189],
    WALL: [188, 186, 185, 185, 187, 192, 195, 199, 205, 215, 229, 243, 243, 242, 232, 208, 193, 186, 182, 180, 179, 180, 183, 185, 185, 187, 189, 189, 189, 189, 188, 186, 190, 192, 190, 189],
    RIM_R: 16.52, RIM_Z: 8.31, LINE_R: 16.18 },
  band: { BAND: {
    head: 17.5,                          // [R] half the Oysterlock's 35 mm from pin to pin: its cover and catch need that on two photographs
    widthLug: 20.94, widthClasp: 16.3,   // [R] F: it tapers less than the Datejust 41's: 20.65 at the first link, 16.85 at the lowest one seen
    rowCentre: 8.95,                     // [R] F
    pinBaseY: 25.06, pin0: [23.8555, -1.1043],   // the pin hung from the lug top at pinBaseY
    heading0: -46.95 * Math.PI / 180, minTurn: 15 * Math.PI / 180,
  } },
  bracelet: { LINK_W0: 20.6, LINK_TAPER: 0.134, TAPER_TO: 30, SLOT: { x: 8.1, y0: 19.0, y1: 20.25 } },
  ...dial,
});
