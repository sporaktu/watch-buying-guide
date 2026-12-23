// Dimensions of the Explorer 36 (ref. 124270 in steel, 124273 in steel and yellow gold: one case), mm. Marks: [M] the maker's,
// [P] press, [R] read off a named picture, [E] estimate. Where each figure comes from: research/watch3d/explorer-124270.md.
// Pictures: F the maker's front of 124270-0001 (45.7 px a mm; a camera fitted to its minute marks stood a metre or more away and 7
// degrees below square), S the side view a dealer shows of it (17.1 px a mm in the plane x = 0), N the maker's bare dial.
// S laid over the Datejust 36's side view, taken by the same camera, is the same case, crown and back line for line; those figures
// are the Datejust 36's, and what differs was measured again.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case, where the back begins.
// Overall: 35.5 across the case at 9 to 3 (measured; the maker's nominal is 36), 11.8 from the back to the top of the flat crystal,
// 43.3 from lug tip to lug tip, 19 between the lugs.
import { explorerSize } from '../../families/explorer/size.js';
import { dial } from './dial-size.js';

const D = {
  // --- mid-case, lugs, crown (case.js, crown.js) ---
  caseR: 17.75,         // [R] F: the flank at 3 and 9 o'clock
  flankBend: 0.432, flankFrom: 7.2,   // [R] F, within 0.03 mm at ten heights: caseR - bend * (hypot(y, from) - from)
  caseTop: 5.92,        // [R] S: the top edge of the flank at 3 o'clock; the lug tops fall away from it
  seatR: 17.6,          // [E] inside this radius the case top is sunk...
  seatZ: 5.67,          // [E] ...to here
  lugGap: 19,           // [P] between the lugs' inner faces, [R] F 19.0
  wallY: 14.3,          // [E] the flat case wall between the lugs; it stays hidden under the bezel's edge
  lugTipY: 21.67,       // [R] F: the lug's inner corner, 0.07 short of the Datejust 36's
  lugTipOuterY: 21.38,  // [R] F: and its outer corner
  lugRootY: 13.2, lugDrop: 4.1, lugLean: 0.75, flankLow: 0.63, lugTipUnder: -1.5,   // [R] S: the Datejust 36's
  crownZ: 3.28, crownR: 2.97, crownX0: 18.03, crownX1: 20.33,                       // [R] S and F: the Datejust 36's crown, in its place
  // --- case back (back.js): the Datejust 36's [R] S ---
  backRingR: 16.45, backRingR1: 15.24, backRingZ: -0.15, backR: 15.4,
  backFluteR1: 14.9, backFluteR0: 14.2, backFluteZ: -1.28, backFlatR: 11.15, backZ: -2.4,
  // --- bezel (bezel.js): a band that leans out, dark from the side, and a straight cone ---
  bezelZ0: 5.94,        // [R] S: the band's foot, just over the case's rim...
  bezelBaseR: 17.4,     // [R] S
  bezelR: 17.65,        // [R] F and S: ...its top edge, the widest line of the bezel...
  bezelEdgeZ: 6.6,      // [R] S
  bezelTurnR: 17.55,    // [R] F: ...where the cone starts...
  bezelTurnZ: 6.7,      // [R] S
  bezelCrestR: 15.72,   // [R] F: ...and rises straight to its crest
  bezelTop: 8.35,       // [R] S
  bezelInnerR: 15.44,   // [R] F: inner wall, beside the crystal
  // --- crystal (crystal.js) ---
  glassR: 15.37, glassTop: 9.4, glassFlatR: 13.9, glassEdgeR: 14.95, glassEdgeZ: 8.7, glassUnder: 7.95,   // [R] F and S: the Datejust 36's
  // --- dial, rehaut and the ledge under the crystal's edge (dial.js) ---
  dialZ: 6.2,           // [R] F, as the Datejust 36's: from how far bezel and hands stand off it in the tilted picture
  dialR: 13.83,         // [R] F: where the black ends and the rehaut starts
  rehautR: 14.47,       // [R] F: top of the rehaut, at rehautZ
  rehautZ: 7.65,        // [E]
  ledgeR: 15.38,        // [R] F: pale ring from the rehaut's top out to here, under the crystal's edge...
  ledgeZ: 7.85,         // [E] ...where it has risen to this
  trackR0: 12.635, trackR1: 13.665,      // minute marks (dial-size.js has the rest of the print)
  markerR1: 12.1,       // outer end of the batons, the numerals and the triangle's base
  markerTop: 6.62,      // [E] top of the applied hour markers and the coronet
  // --- hands (hands.js): heights of each hand's top, in the order they are stacked ---
  hourZ: 6.93, minuteZ: 7.21, secondsZ: 7.45, capZ: 7.71,             // [R] F, as the Datejust 36's
  hourLen: 7.8, minuteLen: 12.11, secondsLen: 12.51,   // [R] F
};

export const size = explorerSize({ D, over: { thick: 11.8, lugToLug: 43.34, across: 35.5 },
  case: { OUT: 11.6, SEAT_R: 17.45, HOLE_R: 14.95, RIM_R: 16.48 },
  back: { DRUM: 14.4 },
  bezel: { CREST_R: 15.72, LIP_R: 15.41, BEVEL_Z: 8.03, SLIT_R: 17.25, FOOT_Z: 5.75, ROUND: { edge: 0.04, turn: 0.03, crest: 0.035, foot: 0.03 }, BOW: 0.03,
    BEVEL: [249, 217, 170, 98, 31, 31, 31, 31, 31, 31, 39, 150, 190, 192, 151, 56, 42, 42, 41, 40, 37, 30, 122, 188, 226, 249, 232, 214, 222, 244, 224, 190, 166, 166, 205, 241] },   // [R] F: the tones of the inner bevel every ten degrees from 3 o'clock toward 12, one table for both sizes
  crystal: {   // the Datejust 36's: the same glass
    RIM: [190, 190, 186, 189, 174, 187, 196, 215, 207, 205, 222, 253, 255, 250, 199, 196, 194, 183, 180, 179, 177, 180, 185, 186, 187, 187, 188, 189, 189, 188, 187, 187, 186, 188, 188, 189],
    WALL: [188, 186, 185, 185, 187, 192, 195, 199, 205, 215, 229, 243, 243, 242, 232, 208, 193, 186, 182, 180, 179, 180, 183, 185, 185, 187, 189, 189, 189, 189, 188, 186, 190, 192, 190, 189],
    RIM_R: 15.2, RIM_Z: 8.31, LINE_R: 14.83 },
  band: { BAND: {
    head: 17.5,                          // [R] half the Oysterlock's 35 mm from pin to pin: its cover and catch need that on two photographs
    widthLug: 18.94, widthClasp: 14.5,   // [R] F: 1.05 narrower than the Datejust 36's band all the way, 1.2 by the lowest link
    rowCentre: 7.8,                      // [R] F: 7.83 at the first links, 7.7 at the last
    pinBaseY: 23.38, pin0: [22.1772, -1.1305],   // the pin hung from the lug top at pinBaseY
    heading0: -46.85 * Math.PI / 180, minTurn: 15 * Math.PI / 180,
  } },
  bracelet: { LINK_W0: 18.5, LINK_TAPER: 0.135, TAPER_TO: 27, SLOT: { x: 7.1, y0: 17.35, y1: 18.6 } },
  ...dial,
});
