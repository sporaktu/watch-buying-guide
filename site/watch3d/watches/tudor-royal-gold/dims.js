// The measurements of the Tudor Royal 40 mm (read off ref. M2840D1A3-0002), mm. The parts made from them are shared by the sizes:
// site/watch3d/families/tudor-royal/.
// Sources: research/watch3d/tudor-royal-gold.md. [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 40.0 across the bezel [M], 11.4 from the back to the top of the crystal [P], 47 from lug end to lug end [P].
// Where two parts meet, the figure on the seam is here and neither part invents its own. No three.js: node loads this.
//
// The case is one integrated body: no separate lugs. Seen from above it is a circle that runs into straight flanks
// closing towards 12 and 6. Its top falls away from the bezel as a cone; the end of the case is cut by one sloping
// flat facet the whole width of the bracelet, with two square slots where the bracelet's gold rows run in.

import { sizeOf } from '../../families/tudor-royal/size.js';

const D = {
  // --- mid-case and crown (case.js) ---
  caseR: 20.1,          // [R] the flank at 9 o'clock; flankX() is the whole outline
  flankY: 7.54,         // [R] the round flank becomes a straight one here
  caseTop: 5.3,         // [E] top of the case under the bezel; topZ() is the cone that falls from it
  coneSlope: 0.41,      // [R] fall of the top per mm outward (side picture, levelled)
  facetY: 20.56,        // [R] where the end facet starts on the 12-6 line...
  facetZ: 5.07,         // [E] ...at the height the cone has there
  facetSlope: 1.75,     // [R] about 60 degrees down; its crossing with the cone is the curved border seen from the front
  endY: 23.4,           // [R] end of the case, 46.8 end to end (47 published)
  endZ: 0.5,            // [E] the facet stops here and the nose rounds under
  noseY: 22.37,         // [E] the nose's lowest point...
  noseZ: -1.2,          // [R] ...hangs this far below the case's underside
  underY: 17.4,         // [R] the underside is flat (z 0) out to here, the back's own edge, then falls to the nose
  slotX: 3.43,          // [R] centre of the two slots, and of the gold rows
  slotW: 2.34,          // [R] the slot is a hair wider than the gold (2.2)
  slotY: 21.36,         // [R] the slots are open from here outward...
  slotUnderY: 20.95,    // [E] ...and from here on the underside
  crownZ: 2.65,         // [E] mid-flank
  crownR: 3.35,         // [R] 6.7 across the teeth
  crownX0: 20.25,       // [R] teeth start here, screwed down...
  crownX1: 22.65,       // [R] ...and the raised rim of the end face is here
  crownTeeth: 22,       // [R] pointed-end flutes: 0.86 mm from valley to valley in the front picture, and a side picture unrolled
  // --- case back (back.js): everything below z = 0 inside backR ---
  backR: 17.4,          // [R] foot of the back, where it meets the flat underside
  backCoinR: 15.5,      // [R] outer edge of the ring of pointed teeth: two photographs of a 40's back, straightened by its foot
  backCoinR0: 14.75,    // [R] its inner edge
  backTextR: 11.65,     // [R] middle of the engraved ring
  backZ: -3.2,          // [E] its flat centre, the lowest point: what the thickness leaves under case, bezel and crystal
  // --- bezel, inner steel ring, crystal (bezel.js): everything above the case top ---
  bezelZ0: 5.34,        // [E] underside, 0.04 above the case top
  bezelR: 20.0,         // [M] 40.0 across
  bezelBandZ: 6.6,      // [R] top of the plain upright band
  bezelFaceR1: 19.8,    // [R] the notched face runs from here, at bezelFaceZ1...
  bezelFaceZ1: 6.9,     // [E]
  bezelFaceR0: 17.8,    // [R] ...up to here, at bezelTop
  bezelTop: 8.0,        // [E]
  bezelBevelR: 17.03,   // [R] foot of the bevel that falls inward from r 17.6
  bezelFlats: 24,       // [R] polished flats, centred on every hour and half hour, with a ribbed section between each two
  bezelRibs: 5,         // [R] sharp V ridges in each ribbed section
  bezelRibPitch: 1.5,   // [R] degrees between ridges, so a ribbed section is 7.5 degrees and a flat 7.5
  glassR: 16.95,        // [R]
  glassTop: 8.2,        // [R] a flat sapphire, level with the bezel's inner edge but for 0.2; 11.4 above the back
  glassEdgeZ: 8.2,      // [R] its upper edge
  glassUnder: 7.35,     // [E]
  ringR1: 16.9,         // [R] polished steel ring under the crystal's edge...
  ringR0: 16.0,         // [R]
  ringZ: 7.3,           // [E]
  // --- dial, day and date, rehaut (dial.js) ---
  dialZ: 5.2,           // [E]
  dialR: 15.1,          // [R]
  rehautR: 15.9,        // [R] top of the rehaut at rehautZ, meeting the steel ring
  rehautZ: 7.25,        // [E]
  trackR0: 14.1,        // [R] minute strokes
  trackR1: 14.84,       // [R]
  lumeDotR: 14.55,      // [R] centre of the twelve round lume dots
  lumeDotD: 0.5,        // [R]
  markerR0: 10.1,       // [R] rounded inner end of the sticks
  markerR1: 14.1,       // [R] square outer end
  markerW: 1.12,        // [R]
  marker3R0: 12.6,      // [R] the short square one at 3
  markerTop: 5.75,      // [E]
  dateX0: 9.78, dateX1: 11.94, dateH: 1.8,          // [R] opening of the date window
  dateFrameX0: 9.44, dateFrameX1: 12.28, dateFrameH: 2.5, // [R] outer edge of its bevel
  dayR0: 12.18, dayR1: 13.68, dayHalf: 23,          // [R] opening of the day window, radii and half angle in degrees
  dayFrameR0: 11.88, dayFrameR1: 14.0, dayFrameHalf: 24.5, // [R]
  dayTextR: 12.3,       // [R] baseline of the day's letters, 1.2 high
  discZ: 4.95,          // [E] top of the day and date discs, sunk under the dial
  // --- hands (hands.js): height of each hand's top ---
  hourZ: 6.1, minuteZ: 6.45, secondsZ: 6.75, capZ: 7.0,  // [E]
  hourLen: 8.47, hourTail: 3.03, hourW: 1.5,        // [R]
  minuteLen: 14.2, minuteTail: 2.98, minuteW: 1.1,  // [R]
  secondsLen: 14.0, secondsTail: 3.15, secondsW: 0.28, // [R]
};

export const size = sizeOf({ D, over: { across: 40, thick: 11.4, lugToLug: 47, band: 23.8 },
  // [R] the same photographs; the heights from how far each ring is shifted by the camera's tilt. 143 and 144 teeth were counted
  back: { K: 1, FLAT_R: 12.78, FOOT_H: 1.0, PEAK_H: 1.5, VALLEY_H: 2.1, TEETH: 144 } });
