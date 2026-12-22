// Dimensions of the Yacht-Master 37 model, mm. Where each figure comes from, and which are estimates: research/watch3d/yacht-master-family.md.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 37.0 across the bezel's grip, 10.5 from the case back to the top of the flat crystal, 43.1 from lug tip to lug tip, 18 between the lugs.
// Read off Rolex's front and side views beside the 40's, so a figure here is as good as the 40's it was compared with.
import { sizeOf } from '../../families/yacht-master/size.js';

const D = {
  // --- mid-case, lugs, crown guards, crown (case.js). Polished all over, lug tops included (the 37 is never brushed). ---
  caseR: 18.15,   // flank at 3 and 9 o'clock, inside the bezel's grip; the plan outline is flankX()
  caseTop: 5.1,         // top of the mid-case; the bezel sits 0.06 above it
  lugGap: 18,   // between the lugs' inner faces
  lugTipY: 21.8,        // lug tip at its inner corner; 43.6 tip to tip
  lugTipX: 11.55,   // outer corner of the lug at its tip
  lugRootY: 12.3,       // the lug top starts to fall from the case top here
  lugCrown: 0.2,       // how far the middle of a lug top stands above its two edges: polished, so never flat
  crownZ: 2.4,          // crown axis height; the crown points along +X
  crownR: 2.9,   // over the flutes
  crownX0: 18.8,   // fluted body from here (0.3 outside the bezel's grip)...
  crownX1: 21.7,        // ...to its end face
  crownFlutes: 24,
  guardX: 20.2,         // how far out the crown guards reach
  guardY: 4.0,          // |y| of their furthest point
  guardInnerY: 3.2,    // their inner faces, 0.3 clear of the crown
  guardFootY: 9.6,     // where they have run back into the plain flank
  // --- case back (back.js): everything below z = 0 inside backR ---
  backR: 16.1,          // outer edge of the back's flat brushed flange
  backZ: -2.1,          // its lowest point, the plateau
  backFluteR1: 12.86,   // ring of fine flutes on the sloping wall, outer edge...
  backFluteR0: 11.93,    // ...and inner edge, at the plateau's height
  backFlutes: 144,
  backPlateauR: 10.9,   // where the smooth ring round the centre starts to rise
  // --- bezel (bezel.js): everything from bezelZ0 up, from bezelInnerR out to the grip. Platinum, Everose or, on the gold watch, a Cerachrom ring in a gold grip. ---
  bezelZ0: 5.16,        // its underside
  grips: 60,            // scallops round the edge, one to each minute
  gripR: 18.5,          // crests between the scallops: the widest part of the watch
  gripValleyR: 17.82,   // the deepest point of a scallop
  gripZ0: 6.05,          // the scallops are cut from here...
  gripZ1: 7.15,   // ...up to the shoulder
  rimR1: 17.6,   // polished outer rim round the scale...
  rimR0: 17.21,
  rimZ: 7.4,            // ...and its top
  groundR1: 17.21,       // sand-blasted ground of the scale: outer edge, low...
  groundZ1: 7.18,
  groundR0: 14.23,   // ...and inner edge, high
  groundZ0: 7.6,
  lipR0: 13.83,   // polished inner lip...
  lipZ: 7.82,           // ...and its top, the highest point of the bezel
  reliefH: 0.24,        // numerals, bars and triangle stand this far above the ground, flat-topped and polished
  scaleR0: 14.45,       // the scale's figures run from here...
  scaleR1: 17.01,   // ...to here; the single-minute bars of the first quarter stop at the next figure
  scaleMinuteR1: 15.67,
  bezelInnerR: 13.83,    // the bezel's inner wall, beside the crystal
  bezelClicks: 120,
  // --- crystal, date lens, crystal seat and gasket (case.js) ---
  glassR: 13.78,
  glassTop: 8.4,   // proud of the bezel's inner lip
  glassUnder: 7.4,
  glassChamfer: 0.4,   // the bright ring seen from the front
  lensX: 9.6,           // centre of the date lens, on the 3 o'clock axis
  lensHalfX: 2.95,   // half its width, 9 to 3...
  lensHalfY: 2.4,   // ...and half its height, 12 to 6; straight top and bottom, rounded ends
  lensRise: 0.85,
  seatR0: 13.33,   // polished ring under the crystal's chamfer
  seatZ: 7.35,
  gasketZ: 7.29,   // black ring between the rehaut's top and the seat
  // --- dial, rehaut, date (dial.js) ---
  dialZ: 5.9,
  dialR: 12.32,   // where the dial ends and the rehaut starts
  rehautR: 13.08,       // top of the rehaut, at rehautZ
  rehautZ: 7.25,
  trackR0: 11.7,        // minute marks
  trackR1: 12.29,
  plotR: 10.32,          // centre of the round hour plots
  plotD: 2.28,   // their diameter over the gold surround
  barR0: 7.91,          // the bars at 6 and 9 run from here...
  barR1: 11.69,   // ...to here
  barW: 1.5,
  triR0: 7.69,           // apex of the triangle at 12...
  triR1: 11.47,   // ...and its base
  triW: 2.97,
  markerTop: 6.26,      // top of the applied hour markers
  dateX: 9.57,           // centre of the date window as it is seen through the lens, on the 3 o'clock axis
  // --- hands (hands.js): heights of each hand's top face, in the order they are stacked ---
  hourZ: 6.46,
  minuteZ: 6.7,
  secondsZ: 6.94,
  capZ: 7.14,   // top of the centre cap
  hourLen: 6.87,
  minuteLen: 11.83,
  secondsLen: 12.1,
  secondsTail: 4.56,   // the centre of the counterweight, a small disc
  secondsDotR: 6.9,   // centre of the lume disc in its ring
};

// What else is this size's own: a table for each part file, over the 40's (families/yacht-master/size.js, own()).
const DEG = Math.PI / 180;
const tables = {
  case: {
    LUG_DROP: 4.65, LUG_POWER: 3.2, UNDER: { from: 13.7, drop: 1.35 },   // the lug tops fall in a round curve, and the tips come down to the depth of the case back
    FLANK: { soft: 9, fall: 0.7163, power: 0.84 },
    TIP_R: 0.35, TIP_BOW: 0, TIP_SLANT: 0.43, BULGE_TOP: 0.5, GUARD_DROP: 0.3, GUARD_WALL_X: 17.95, WALL_R: 17.9, TOP_IN_R: 16.75, LUG_FACE_Y0: 15.1,
  },
  back: { BACK: { flangeR0: 13.23, centreR: 9.25 } },
  bezel: { G: { endRun: 0.35, groundIn: 14.03, cutR: 0.74, barLong: 0.95, barMinute: 0.47, triBase: 5.4, digitW: 2.95, oneW: 1.75, digitGap: 0.55, midR: 15.72 } },
  band: { BAND: { pinAt: [22.2, -0.85], pin0: [22.2, -0.85], heading0: -39 * DEG, endLinkY: 23.8, widthLug: 18, widthClasp: 15 } },
  bracelet: { WALL_R: 17.9, END_IN_T: 16.2, END_IN_S: 14.7 },
  clasp: { CLASP: { width: 15.4 } },
  dial: {
    HALF: 13.43,
    DATE: { w: 4.18, h: 2.75, frameX: 0.37, frameY: 0.5, numeral: 2.0, onTrack: true },
    CORONET: { h: 1.67, y: 5.83, top: 0.18 },
    SWISS_R: 12.1, SWISS_CAP: 0.3,
    PRINTED: { rolex: [4.31, 1.05, 6.78], oyster: [3.23, 0.47, 11.1], name: [-3.96, 0.74, 8.07], chronometer: [-4.88, 0.44, 8.6], certified: [-5.66, 0.44, 6.65] },
  },
  hands: {
    HOUR: { stem: 0.44, ringY: 4.05, ringR: 1.25, rim: 0.17, bar: 0.095, tipY: 4.97, tipHalf: 0.67 },
    MINUTE: { half: 0.65, neck: 0.43, taper: 9.5 },
    SECONDS: { dotR: 0.58, ringR: 0.78 },
  },
  oysterflex: { END_Y: 17.0, WIDTH: 14.9, LETTER: 'C', CODE: '350557', MORE: { topZ: 4.31 } },
};

/** This size, for the part files. over: what it measures over all, which the heights and radii above must add up to. */
export const size = sizeOf({ D, over: { thick: 10.5, lugToLug: 43.6, across: 37 }, ...tables });
