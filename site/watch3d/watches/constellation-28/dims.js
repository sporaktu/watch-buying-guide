// Shared dimensions of the Constellation 28 mm (quartz), mm. Sources: research/watch3d/constellation-small.md.
// [M] maker, [R] read off the maker's own pictures at a stated scale, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Heights marked [R3] come from the maker's three-quarter picture of 131.10.28.60.01.001: its camera was solved from 18 points of the
// dial (2.5 px off on average, 0.05 mm), which gives heights to about 0.2 mm. No three.js here: node loads this file.
import { sizeOf } from '../../families/constellation/size.js';

export const D = {
  // the case from above
  clawX: 14.0,        // [M] 28 across, at the claws' outer faces beside the middle piece
  endY: 15.25,        // [M] 30.50 from end to end
  flankR: 13.9,       // [R] the flank's foot at 9 o'clock, round...
  flankY: 5.39,       // [R] ...to here, then straight in to 8.66 at the ends
  edgeIn: 0.55,       // [R] the top's edge lies this far inside the flank's foot
  // the case's heights
  coneR: 13.2, caseTop: 5.0, coneSlope: 0.55,   // [R3] the top: 5.0 beside the bezel, 2.9 at the four corners
  endZ: 2.9,          // [R3] the straight upper edge of each end...
  endRound: 0.3,      // [R3] ...which is rounded over this much
  facetSlope: 1.4,    // [R3] the half-moon's fall, 54 degrees
  footZ: 1.6,         // [R3] the flank's foot, where the lower bevel starts
  // the bezel
  bezelR: 13.4,       // [R] outer edge
  bezelIn: 10.7, bezelLipZ: 6.35,          // [R3] the lip at the crystal
  bezelCrestR: 11.5, bezelCrestZ: 6.45,    // [R3]
  bezelShoulderR: 13.15, bezelShoulderZ: 6.2, bezelEdgeZ: 5.9,   // [R3] the shoulder, rounded into the wall
  bezelFootZ: 4.6,    // the wall runs into the case down to here
  // the claws: two each side, straight across, wrapped over the edge and down the flank
  clawY0: 1.45, clawY1: 3.9,   // [R] from the middle piece outward
  clawUp: 0.06,       // [R] their tops stand a hair over the bezel
  clawFootZ: 1.1,     // [R3] their lower ends
  // crystal, rehaut, dial
  glassR: 10.6, glassEdgeZ: 6.0, glassThick: 0.6, glassTop: 6.95,   // [E] a low dome over the lip; its top closes the maker's 8.48
  rehautTopR: 10.5, rehautTopZ: 5.95,      // [R]
  dialR: 10.06, dialZ: 4.0,                // [R], [R3]
  // markers and hands
  markerR0: 6.95, markerR1: 9.5, markerH: 0.3,     // [R], height [E]
  gemR: 8.55, gemSeat: 0.6,                // [R] middle of a diamond marker, radius of its holder: read again by whoever builds it
  hourLen: 6.2, minuteLen: 9.1,            // [R]
  hourZ: 4.55, minuteZ: 4.8, capZ: 5.0,    // [R3] middles of the hands' plates; the pin's top
  // crown
  crownX0: 13.95, crownX1: 15.55, crownR: 2.1, crownZ: 2.0,         // [R], height [R3]
  // back
  backZ: -1.53,       // [M] 8.48 thick over all
  backR: 12.4,        // [R] the polished ring's edge
};
export const size = sizeOf({ D, over: { across: 28, thick: 8.48, lugToLug: 30.5 } });
export const checkDims = size.checkDims;
