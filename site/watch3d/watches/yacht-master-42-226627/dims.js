// Dimensions of the Yacht-Master 42 model, mm. Where each figure comes from, and which are estimates: research/watch3d/yacht-master-family.md.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 42.0 across the bezel's grip, 11.8 from the case back to the top of the flat crystal, 49.7 from lug tip to lug tip, 21 between the lugs.
// Read off Rolex's front and side views beside the 40's, so a figure here is as good as the 40's it was compared with.
import { sizeOf } from '../../families/yacht-master/size.js';

const D = {
  // --- mid-case, lugs, crown guards, crown (case.js). Polished in gold; in titanium brushed, with a fine satin chamfer. ---
  caseR: 20.65,   // flank at 3 and 9 o'clock, inside the bezel's grip; the plan outline is flankX()
  caseTop: 5.3,         // top of the mid-case; the bezel sits 0.06 above it
  lugGap: 21,   // between the lugs' inner faces
  lugTipY: 24.85,       // lug tip at its inner corner; 49.7 tip to tip
  lugTipX: 13.0,   // outer corner of the lug at its tip
  lugRootY: 13.5,       // the lug top starts to fall from the case top here
  lugCrown: 0.22,       // how far the middle of a lug top stands above its two edges: polished, so never flat
  crownZ: 2.9,          // crown axis height; the crown points along +X
  crownR: 3.4,   // over the flutes
  crownX0: 21.3,   // fluted body from here (0.3 outside the bezel's grip)...
  crownX1: 24.95,        // ...to its end face
  crownFlutes: 24,
  guardX: 22.8,         // how far out the crown guards reach
  guardY: 4.5,          // |y| of their furthest point
  guardInnerY: 3.7,    // their inner faces, 0.3 clear of the crown
  guardFootY: 11,     // where they have run back into the plain flank
  // --- case back (back.js): everything below z = 0 inside backR ---
  backR: 18.3,          // outer edge of the back's flat brushed flange
  backZ: -2.1,          // its lowest point, the plateau
  backFluteR1: 13.9,   // ring of fine flutes on the sloping wall, outer edge...
  backFluteR0: 12.9,    // ...and inner edge, at the plateau's height
  backFlutes: 144,
  backPlateauR: 11.8,   // where the smooth ring round the centre starts to rise
  // --- bezel (bezel.js): everything from bezelZ0 up, from bezelInnerR out to the grip. A Cerachrom ring in a grip of the case's metal. ---
  bezelZ0: 5.56,        // its underside
  grips: 60,            // scallops round the edge, one to each minute
  gripR: 21.0,          // crests between the scallops: the widest part of the watch
  gripValleyR: 20.3,   // the deepest point of a scallop
  gripZ0: 6.5,          // the scallops are cut from here...
  gripZ1: 7.95,   // ...up to the shoulder
  rimR1: 20.12,   // polished outer rim round the scale...
  rimR0: 19.73,
  rimZ: 8.2,            // ...and its top
  groundR1: 19.73,       // sand-blasted ground of the scale: outer edge, low...
  groundZ1: 7.98,
  groundR0: 16.78,   // ...and inner edge, high
  groundZ0: 8.4,
  lipR0: 16.39,   // polished inner lip...
  lipZ: 8.62,           // ...and its top, the highest point of the bezel
  reliefH: 0.24,        // numerals, bars and triangle stand this far above the ground, flat-topped and polished
  scaleR0: 17.0,       // the scale's figures run from here...
  scaleR1: 19.53,   // ...to here; the single-minute bars of the first quarter stop at the next figure
  scaleMinuteR1: 18.2,
  bezelInnerR: 16.39,    // the bezel's inner wall, beside the crystal
  bezelClicks: 120,
  // --- crystal, date lens, crystal seat and gasket (case.js) ---
  glassR: 16.34,
  glassTop: 9.7,   // proud of the bezel's inner lip
  glassUnder: 8.55,
  glassChamfer: 0.4,   // the bright ring seen from the front
  lensX: 10.02,           // centre of the date lens, on the 3 o'clock axis
  lensHalfX: 3.5,   // half its width, 9 to 3...
  lensHalfY: 2.95,   // ...and half its height, 12 to 6; straight top and bottom, rounded ends
  lensRise: 0.9,
  seatR0: 15.9,   // polished ring under the crystal's chamfer
  seatZ: 8.5,
  gasketZ: 8.44,   // black ring between the rehaut's top and the seat
  // --- dial, rehaut, date (dial.js) ---
  dialZ: 7.0,
  dialR: 14.47,   // where the dial ends and the rehaut starts
  rehautR: 15.65,       // top of the rehaut, at rehautZ
  rehautZ: 8.4,
  trackR0: 13.65,        // minute marks
  trackR1: 14.34,
  plotR: 12.01,          // centre of the round hour plots
  plotD: 2.8,   // their diameter over the gold surround
  barR0: 9.06,          // the bars at 6 and 9 run from here...
  barR1: 13.5,   // ...to here
  barW: 1.74,
  triR0: 9.06,           // apex of the triangle at 12...
  triR1: 13.44,   // ...and its base
  triW: 3.74,
  markerTop: 7.36,      // top of the applied hour markers
  dateX: 9.83,           // centre of the date window as it is seen through the lens, on the 3 o'clock axis
  // --- hands (hands.js): heights of each hand's top face, in the order they are stacked ---
  hourZ: 7.56,
  minuteZ: 7.8,
  secondsZ: 8.04,
  capZ: 8.24,   // top of the centre cap
  hourLen: 9.09,
  minuteLen: 13.5,
  secondsLen: 13.8,
  secondsTail: 5.2,   // the centre of the counterweight, a small disc
  secondsDotR: 8.05,   // centre of the lume disc in its ring
};

// What else is this size's own: a table for each part file, over the 40's (families/yacht-master/size.js, own()).
const DEG = Math.PI / 180;
const tables = {
  case: {
    LUG_DROP: 4.7, LUG_POWER: 3.6, UNDER: { from: 15.7, drop: 2.42 },   // the lug tops fall in a round curve, and the tips come down to the depth of the case back
    FLANK: { soft: 9, fall: 0.6698, power: 0.86 },
    TIP_R: 1.0, TIP_BOW: 0, TIP_SLANT: 0.3, BULGE_TOP: 0.5, GUARD_DROP: 0.3, GUARD_WALL_X: 20.45, WALL_R: 20.4, TOP_IN_R: 19.2, LUG_FACE_Y0: 17.1,
  },
  back: { BACK: { flangeR0: 14.6 } },
  bezel: { G: { endRun: 0.37, groundIn: 16.59, cutR: 0.84, barLong: 1.05, barMinute: 0.52, triBase: 6.25, digitW: 3.4, oneW: 2.0, digitGap: 0.64, midR: 18.25 } },
  band: { BAND: { pinAt: [25.1, -1.7], pin0: [25.1, -1.7], heading0: -40 * DEG, base: 0.2, peak: 0.2, spread: 0.6, second: 0, endLinkY: 26.7, widthLug: 21, widthClasp: 18 } },
  bracelet: { WALL_R: 20.4, END_IN_T: 18.6, END_IN_S: 16.75 },
  clasp: { CLASP: { width: 18.4 } },
  dial: {
    HALF: 16.0,
    DATE: { w: 4.85, h: 3.2, numeral: 2.25 },
    CORONET: { h: 2.01, y: 6.87, top: 0.22 },
    SWISS_R: 14.12, SWISS_CAP: 0.35,
    PRINTED: { rolex: [5.05, 1.21, 7.4], oyster: [3.82, 0.54, 13.0], name: [-4.55, 0.857, 9.35], chronometer: [-5.63, 0.5, 10.1], certified: [-6.59, 0.5, 7.8] },
  },
  hands: {
    HOUR: { stem: 0.5, ringY: 5.56, ringR: 1.52, rim: 0.19, bar: 0.11, tipY: 6.67, tipHalf: 0.8 },
    MINUTE: { half: 0.72, neck: 0.47, taper: 10.7 },
    SECONDS: { dotR: 0.67, ringR: 0.88, weightR: 0.6 },
  },
  oysterflex: { END_Y: 19.4, WIDTH: 17.8 },
};

/** This size, for the part files. over: what it measures over all, which the heights and radii above must add up to. */
export const size = sizeOf({ D, over: { thick: 11.8, lugToLug: 49.7, across: 42 }, ...tables });
