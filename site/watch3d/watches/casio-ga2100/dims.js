// Shared dimensions of the Casio G-Shock GA-2100-1A1, mm. Sources: research/watch3d/casio-ga2100.md.
// [M] maker; [D] read off Casio's own line drawing of this watch (GA-2100 catalogue, page 4), 14.1 pixels a mm, front and side,
// good to about 0.1; [R] read off a named photograph, good to about 0.3; [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the resin cover (the mid-case).
// The watch is the same left and right and top and bottom, but for the dial. No three.js here: node loads this to run checkDims().
export const D = {
  // --- the whole
  halfWidth: 22.7,      // [M] 45.4 across, at the flanks
  halfLength: 24.25,    // [M] 48.5 long, at the skirts the strap meets
  thickness: 11.8,      // [M]
  bezelTop: 10.57,      // [D] top face of the octagon
  backZ: -1.23,         // [M] with bezelTop, 11.8

  // --- the octagon (bezel.js): sharp corners of its foot, [x, y]; its edges bow out a little
  oct: [[9.85, 19.85], [20.2, 8.15]],   // [D] the two corners of one quarter
  octMidY: 20.55, octMidX: 20.6,        // [D] the middle of the edge at 12 and at 3
  octR: 2.1,            // [D] corners rounded in plan: the drawing marks where each arc begins and ends (9.05, 19.8; y = 8.4 and 7.3 from the side)
  octBow: 0.18,         // [D] the slanting edges bow out by this in their middle
  octFoot: 7.73,        // [D] the octagon's wall stands on the cover here
  octDraft: 0.28,       // [D] the wall leans in by this much up to the rounding
  octRound: 0.9,        // [D] the rounding of its top edge, in plan ...
  octRoundZ: 0.6,       // [D] ... and in height
  openR: 16.7,          // [D] the round opening, at the top face
  engrave: 0.35,        // [E] how deep the words are cut

  // --- the glass (bezel.js)
  glassTop: 10.12,      // [E] it lies under the bezel's face: the pictures show a dark step round it
  glassUnder: 8.95,     // [E]
  glassR: 16.45,        // [D]

  // --- the cover under the octagon (case.js): its outline from above, one quarter, from 12 o'clock to 3
  outline: [
    [13.05, 24.2], [13.3, 22.9], [13.9, 20.95], [14.35, 20.2], [15.36, 18.46],           // skirt, then the first guard's tip
    [13.94, 17.49], [13.82, 16.72], [14.59, 15.95], [15.36, 16.08],                       // first notch, round at its bottom
    [16.77, 16.92], [17.98, 15.64],                                                       // the rib between
    [16.36, 14.66], [16.28, 13.89], [17.0, 13.12], [18.03, 13.25],                        // second notch
    [19.36, 14.15], [20.47, 12.99], [20.2, 11.6],                                         // the block before the button
    [20.5, 9.9], [21.05, 7.25],                                                           // the button's well [D, its floor E]
    [22.45, 5.5], [22.7, 5.0], [22.7, 0],                                                 // the guard and the flank
  ],                    // [D]
  skirt: [[20.5, 7.73], [22.36, 6.24], [23.66, 4.68], [23.72, 3.83], [24.25, 2.84]],     // [D] [|y|, z] of the skirt's back, at 12 and 6
  joint: [[24.06, 2.71], [21.8, 0.38]],                                                  // [D] [|y|, z] the slanting face the strap's end lies against
  skirtHalf: 13.3,      // [D] half the skirt's width where the strap meets it
  button: { x: 21.0, y: 9.8, z: 3.4, turn: 21.5, faceR: 1.87, r: 2.23, holeR: 2.38, sunk: 0.27 },     // [D] turn: its axis, degrees from 3 towards 12; sunk: the face lies this much further in along it
  sideScrew: { x: 14.3, y: 20.2, z: 2.98, turn: 19, holeR: 1.4, r: 1.2 },                // [D, R] the four that hold the cover, cross heads; the drawing's ring, 1.54, is the edge of the hole's bevel

  // --- the back (back.js): a steel plate, four ears, four cross-head screws, the middle pressed out
  plateR: 17.9,         // [R] CATALOG back
  plateTop: -0.45, plateFace: -0.85,     // [D]
  ear: [13.0, 18.2],    // [R, D] the ears' corner
  backScrew: { x: 10.2, y: 16.0, r: 1.35 },   // [R]
  domeR: 15.1,          // [R] the pressed-out middle
  domeFace: -1.23,      // [M] the lowest point of the steel

  // --- the dial (dial.js). Measured from the hands' axis.
  dialZ: 5.9,           // [E] the plate the words are printed on
  dialR: 12.5,          // [D] its edge
  troughZ: 5.2,         // [E] the ring round it, one step down, out to ringFootR
  ringFootR: 13.75,     // [D] here the notched ring rises
  ringStepR: 14.95,     // [D] where its steeper part meets its flatter part
  ringR: 16.1,          // [D] its outer edge, under the glass
  ringStepZ: 7.55,      // [E]
  ringTopZ: 8.55,       // [E]
  markerTop: 7.15,      // [E] the hour blocks' level part
  markers: {            // [D] by the hour: inner end, outer end, width; notch: the cut in the plate round it
    12: { r0: 10.55, r1: 14.95, w: 2.55 }, 1: { r0: 11.15, r1: 14.95, w: 1.9 }, 2: { r0: 11.15, r1: 14.95, w: 1.9 },
    3: { r0: 11.1, r1: 15.0, w: 2.1 }, 4: { r0: 12.6, r1: 15.0, w: 1.9 }, 5: { r0: 12.3, r1: 15.0, w: 1.9 },
    6: { r0: 11.0, r1: 15.0, w: 2.1 }, 7: { r0: 11.15, r1: 14.95, w: 1.9 }, 8: { r0: 11.15, r1: 14.95, w: 1.9 },
    9: { r0: 12.65, r1: 15.05, w: 2.1 }, 10: { r0: 11.15, r1: 14.95, w: 1.9 }, 11: { r0: 11.15, r1: 14.95, w: 1.9 },
  },
  markerCrease: 13.3,   // [D] the blocks bend up towards the ring from here
  notchGap: 0.38,       // [D] air round a block in its cut
  day: { x: -9.04, y: 0, r: 3.66, r1: 5.4, r2: 6.3, floorZ: 5.35, ringZ: 5.45 },   // [D] the day dial: its disc, the lettered half ring out to r1, the bevel out to r2
  dayAngles: [18, 42, 66, 90, 114, 138, 162],   // [D, R] SU M T W T F S, degrees clockwise from its top
  // The display's window in the dial, clockwise from its upper left corner; the hands hide the upper left end in the drawing.
  lcd: [[4.05, -2.08], [10.07, -2.08], [10.07, -4.4], [5.65, -8.83], [-2.45, -8.83]],     // [D]
  lcdZ: 4.95,           // [E] the display's face, a millimetre under the dial's

  // --- the hands (hands.js), lengths from the axis. Outlines are [half width, distance]
  hour: { z: 6.95, t: 0.22, tip: 8.1, shoulder: 6.35, half: 1.17, tail: 4.85 },      // [D, R]
  minute: { z: 7.5, t: 0.22, tip: 12.17, shoulder: 10.85, half: 0.8, tail: 4.85 },   // [D, R]
  tailHalf: 1.4,        // [R] the broad tails
  capR: 1.12, capTop: 8.15,     // [D, E]
  dayHand: { z: 5.75, top: 6.55, tip: 3.3, tail: 2.85, tipHalf: 0.45, tailHalf: 1.6 },   // [D]

  // --- where the strap begins (band.js, strap.js)
  barY: 22.6, barZ: 1.9,        // [E] the pin that holds it, inside the skirt
  strapHalf: 13.2,      // [D] half its width at the joint
  tabTip: [17.4, -2.2], // [D] [|y|, z] the end of the tongue under the case (drawn at -2.34)
};

/** A point of the drawing or a figure of D mirrored into the four quarters, clockwise from 12: the cover's whole outline. */
export function wholeOutline(quarter = D.outline) {
  const q1 = quarter, q4 = quarter.slice().reverse().map(([x, y]) => [x, -y]), q3 = quarter.map(([x, y]) => [-x, -y]), q2 = q4.map(([x, y]) => [-x, -y]);
  const all = [...q1, ...q4, ...q3, ...q2];
  return all.filter((p, i) => { const b = all[(i + 1) % all.length]; return Math.hypot(p[0] - b[0], p[1] - b[1]) > 1e-6; });
}

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs(D.bezelTop - D.backZ - D.thickness) < 0.05, `thickness is ${(D.bezelTop - D.backZ).toFixed(2)}, not ${D.thickness}`);
  need(Math.abs(Math.max(...D.outline.map(p => p[0])) - D.halfWidth) < 0.01, 'the outline is not as wide as the watch');
  need(Math.abs(Math.max(...D.outline.map(p => p[1]), ...D.skirt.map(p => p[0])) - D.halfLength) < 0.06, 'the outline is not as long as the watch');
  need(D.domeFace === D.backZ, 'the back does not end where the watch does');
  const up = [D.backZ, D.plateFace, D.plateTop, 0, D.lcdZ, D.troughZ, D.dialZ, D.hour.z, D.hour.z + D.hour.t, D.minute.z, D.minute.z + D.minute.t, D.capTop, D.glassUnder, D.glassTop, D.bezelTop];
  up.forEach((z, i) => i && need(z > up[i - 1], `height ${i} (${z}) is not over the one before it (${up[i - 1]})`));
  need(D.minute.z - D.hour.z - D.hour.t >= 0.1, 'the hour and minute hands touch');
  need(D.glassUnder - D.capTop >= 0.2, 'the cap touches the glass');
  need(D.hour.z - D.dayHand.top >= 0.1, 'the hour hand sweeps through the day hand');
  need(D.markerTop <= D.minute.z - 0.1, 'the minute hand sweeps through the hour blocks');
  need(D.markers[12].r0 > D.hour.tip, 'the hour hand reaches the blocks');
  need(D.glassUnder - D.ringTopZ >= 0.1, 'the notched ring touches the glass');
  const rs = [D.dialR, D.ringFootR, D.ringStepR, D.ringR, D.glassR, D.openR];
  rs.forEach((r, i) => i && need(r > rs[i - 1], `radius ${i} (${r}) is not outside the one before it (${rs[i - 1]})`));
  need(D.openR < Math.min(D.octMidX, D.octMidY) - D.octRound - 2, 'the bezel has no face');
  need(Math.abs(D.day.x) + D.day.r2 <= D.ringFootR + 1.7 && D.day.r1 > D.day.r, 'the day dial does not fit');
  need(D.lcd.every(([x, y]) => Math.hypot(x, y) < D.ringFootR), 'the display runs under the ring');
  need(D.tabTip[1] > D.backZ - 1.05, 'the strap\'s tongue hangs too far under the back');
  return bad;
}
