// Dimensions of the Oyster Perpetual 41 (first built as ref. 124300, green dial 124300-0005), mm. Where each figure comes
// from, and which are estimates: research/watch3d/oyster-perpetual-41-opus56.md.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 39.8 across the case at 9 to 3 (measured; the maker's nominal is 41), 11.7 from the back to the top of the
// flat crystal, 47.4 from lug tip to lug tip, 21.0 between the lugs.
//
// The part files (site/watch3d/families/oyster-perpetual/) are the family's and read their sizes from here, so that parts built
// separately meet. Each group names the file that owns it; where two parts meet, the figure on the seam is here and neither part
// invents its own. A figure that stands in a part file itself is this size's too: another size gives its own there (size.js).
import { sizeOf } from '../../families/oyster-perpetual/size.js';

const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 19.9,          // flank at 3 and 9 o'clock; the plan outline is flankX() of size.js...
  flankBend: 0.41557, flankFrom: 7,   // ...caseR - bend * (hypot(y, from) - from) ^ 0.99, fitted to the maker's front picture within 0.03 mm:
                        // 19.9 at 3 and 9 o'clock, 18.35 at |y| 8.2, 15.2 at 17.2, 13.5 at 21.8 and 12.9 at the tip
  caseTop: 6.0,         // top of the mid-case, where the bezel sits; the lug tops fall away from it
  lugGap: 21,           // between the lugs' inner faces, x = +-10.5
  wallY: 16.3,          // the flat case wall between the lugs; it stays hidden under the bezel's edge
  lugTipY: 23.7,        // lug tip at its inner corner; 47.4 tip to tip
  lugTipOuterY: 23.25,  // and at its outer corner: the tip is cut slightly slanted
  lugRootY: 14.4,       // the lug top starts to fall from the case top here (the bezel's edge crosses the lug)
  lugDrop: 4.3,         // how far the lug top has fallen at the tip: 1.7 there
  lugUnderY: 15.5,      // the underside is level with the case's to here, then falls...
  lugTipUnder: -1.6,    // ...to this at the lug's tip: the tip is 3.3 thick, a little more than a link (2.85)
  crownZ: 3.1,          // crown axis height; the crown points along +X. No crown guards
  crownR: 2.96,         // 5.92 across the flutes
  crownX0: 20.32,       // fluted body from here (a dark tube closes the gap to the flank)...
  crownX1: 22.53,       // ...to its end face, which carries the coronet and one bar
  crownFlutes: 24,      // counted from the front picture: one every 14.8 degrees
  // --- case back (back.js): everything below z = 0 inside backRingR. Radii measured on one dealer's photographs ---
  backRingR: 18.2,      // the flat brushed ring round the back; it covers the inner ends of the end links
  backR: 15.8,          // the opening in the mid-case's underside, hidden under that ring
  backFluteR1: 14.7,    // fluted ring, outer...
  backFluteR0: 14.0,    // ...and inner edge
  backFlatR: 11.4,      // flat centre
  backZ: -2.6,          // its lowest point (the flat centre)
  // --- bezel, crystal and gasket (bezel.js): everything above the case top ---
  bezelZ0: 6.04,        // its underside, 0.04 above the case top
  bezelBaseR: 19.6,     // at its underside
  bezelR: 19.72,        // widest, at bezelEdgeZ: 39.44 across
  bezelEdgeZ: 6.25,     // the dome springs from here: there is no upright band
  bezelCrestR: 17.95,   // where the dome has reached bezelTop
  bezelTop: 8.0,
  bezelInnerR: 17.32,   // inner wall, beside the crystal
  glassR: 17.25,
  glassTop: 9.1,        // flat; 1.1 proud of the bezel
  glassUnder: 7.62,
  glassChamfer: 0.28,   // the white ring seen from the front, r 16.97 to 17.25
  // --- dial, applied markers, rehaut and the steel ledge under the crystal's edge (dial.js) ---
  dialZ: 5.9,
  dialR: 15.52,         // where the green ends and the rehaut starts
  rehautR: 16.11,       // top of the rehaut, a thin bright line, at rehautZ
  rehautZ: 7.1,
  ledgeR: 17.28,        // bright steel ledge from the rehaut's top out to here, under the crystal's edge...
  ledgeZ: 7.52,         // ...where it has risen to this
  trackR0: 14.38,       // minute marks (printed, slightly raised), none at 29, 30, 31
  trackR1: 15.14,
  pipMid: 14.755,       // middle of the square pips at every hour but 6, 0.80 square
  batonR0: 9.69,        // single batons, 1.28 wide
  batonR1: 13.65,
  doubleR0: 9.39,       // double batons at 3, 6 and 9, 2.58 wide in all
  doubleR1: 13.78,
  markerTop: 6.27,      // top of the applied hour markers
  // --- hands (hands.js): heights of each hand's top face, in the order they are stacked ---
  hourZ: 6.55,
  minuteZ: 6.85,
  secondsZ: 7.07,
  capZ: 7.4,            // top of the centre cap, 0.22 under the crystal
  hourLen: 9.1, hourTail: 2.7,
  minuteLen: 13.97, minuteTail: 2.7,
  secondsLen: 14.65, secondsTail: 3.84,
};

/** This size, for the part files. over: what it measures over all, which the heights and radii above must add up to. */
export const size = sizeOf({ D, over: { thick: 11.7, lugToLug: 47.4, across: 39.8, ring: 0.1355, dome: 0.077, link: 2.85 } });
