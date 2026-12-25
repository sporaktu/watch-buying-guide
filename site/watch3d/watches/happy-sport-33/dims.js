// Shared measurements of the Chopard Happy Sport 33 mm, ref. 278608-3002, mm. Sources and scales: research/watch3d/happy-sport-33.md.
// [M] maker, [P] press, [R] read off the maker's pictures, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock (the crown) is +X; z = 0 is the underside of the mid-case.
// No three.js here: node loads this file to run checkDims().

/** Linear between the points of a table [[a, b], ...] with a rising; held at both ends. */
export function curve(table, a) {
  if (a <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) if (a <= table[i][0]) { const [p, q] = table[i - 1], [r, s] = table[i]; return q + (s - q) * (a - p) / (r - p); }
  return table[table.length - 1][1];
}

export const D = {
  caseD: 33, thick: 10.84,      // [M] across the case's flank, 9 to 3; over both crystals
  lugToLug: 38.5, lugGap: 16.0, // [R] front of three versions, back and side
  // --- mid-case: a round polished band, with four lugs that sweep out of it (case.js) ---
  caseR: 16.5,                  // [M]
  caseTop: 5.35,                // [R] side: where the bezel sits down
  flankTop: 4.5,                // [R] side: the ridge between the flank and the top's outer slope, at 45 degrees; it dips to 3.5 beside the crown
  flankLow: 0.88,               // [R] side: under it the flank turns in, over a dark chamfer, to z 0 at underR
  underR: 15.0,                 // [E] the back starts inside this
  // the outline from above, [y, x] of the 12 to 3 quarter: the circle of caseR up to y 10.6, then into the lug's straight outer side
  outline: [[10.6, 12.64], [11.1, 12.21], [12.2, 11.64], [13.26, 11.19], [14.55, 10.85], [16.06, 10.64], [17.2, 10.55], [18.25, 10.46]],   // [R] front, both sides
  lugIn: 8.0,                   // [R] the lug's inner face, straight along y
  lugCutR: 15.35,               // [R] front of 278608-3001 and -3012, back of -3012: between the lugs the case is an upright round wall of this radius, under the bezel's edge
  lugTopX: 9.78,                // [R] front: the ridge between the lug's top and its outer bevel; from there the bevel falls to the outline
  lugEndY: 19.24,               // [R] half of lugToLug
  studY: 16.4, studZ: 1.78,     // [R] side: the middle of the lug's round end, and of the stud through it (the band's bar)
  lugEndR: 2.84,                // [R] side: that round
  lugTop: [[14.75, 5.3], [15.76, 5.02], [16.78, 4.67], [17.8, 4.09], [18.78, 3.21], [19.16, 2.33], [19.22, 1.78]],          // [R] side: the crest, [y, z]
  lugUnder: [[12.51, 0], [13.73, -0.18], [15.05, -0.81], [16.4, -1], [17.7, -0.7], [18.71, 0.2], [19.22, 1.78]],          // [R] side: the underside, [y, z]
  studR: 1.42, studX0: 10.5, studX1: 11.75, studFlats: 8,          // [R] front and side: the stud's nut, outside the lug; flats counted on the side picture (case.js counts them again)
  // --- crown (crown.js) ---
  crownZ: 1.25, crownR: 2.65, crownX0: 16.35, crownX1: 18.95, crownFlats: 10,    // [R] front, side
  crownStoneR: 1.5,             // [R] side: the stone in view
  crownWellR: 3.05,             // [R] front, side: the case is scooped out round the crown to this
  // --- bezel (bezel.js): smooth and domed, one piece ---
  bezelR: 15.4,                 // [R] front 722.5 px; side 15.3
  bezelTable: [[15.4, 5.3], [15.4, 6.0], [15.25, 6.3], [15.0, 6.58], [14.36, 6.98], [13.7, 7.42], [13.42, 7.62], [13.36, 7.7], [13.3, 7.62]],   // [R] side: the outline, [r, z], upright band first
  bezelIn: 13.3,                // [R] front 635 px
  // --- the two crystals and the wall between them (bezel.js) ---
  glassR: 13.25, glassTop: 8.22, glassEdge: 7.86, glassUnder: 7.4,   // [M] with the back; [R]; [E]
  floorR: 12.44, floorTop: 5.82, floorUnder: 5.42,                    // [E] the lower crystal: the stones' floor, over the hands
  wall: [[12.42, 2.9], [12.42, 5.42], [12.5, 5.5], [12.85, 7.4]],     // [R] front: the bright wall round the dial, [r, z]; it mirrors the numerals
  // --- the loose stones (stones.js) ---
  roomR: 12.66,                 // [R] the wall at the height of the settings' widest edge: their middles come to 11.29
  seatR: 1.37, seatRimR: 1.12, seatH: 1.42, seatGirdle: 0.92,        // [R] front: half the way from stone to stone where they touch, and the rim's edge; the polished flank between them is 0.5 high, by how much more of it shows below than above. [E] the height of the rest
  stoneR: 1.18, stoneShowR: 1.05,                                     // 0.05 ct is 2.4 across [M] by weight; [R] in view inside the rim
  // [R] 278608-3012, both hearts and both their halves averaged: a heart's setting is 7.0 wide and 5.65 tall; its rim from the middle, every
  // 5 degrees from the notch (12 o'clock) round to the point; then the width of the flat rim round the shell
  heart: [2.63, 2.66, 2.73, 2.82, 2.93, 3.07, 3.18, 3.3, 3.42, 3.51, 3.61, 3.66, 3.69, 3.7, 3.67, 3.62, 3.55, 3.45, 3.33, 3.21, 3.09, 2.97, 2.86, 2.77, 2.69, 2.63, 2.59, 2.56, 2.55, 2.55, 2.57, 2.6, 2.64, 2.69, 2.74, 2.79, 2.81],
  heartRim: 0.5,
  // --- dial (dial.js) ---
  dialZ: 2.9, dialR: 12.42, dialUnder: 2.5,                           // [R]; [E] thickness
  discR: 7.5,                   // [R] the guilloche disc
  trackR: 11.75,                // [R] the minute line; the minute strokes and squares stand outside it
  markTop: 3.22,                // [E] applied numerals
  // --- hands (hands.js), each the middle of the hand's thickness ---
  hourZ: 3.68, minuteZ: 4.16, secondsZ: 4.62, postTop: 4.78,          // [R] front, from their shift: 3.65 and 5.3; [E]
  hourLen: 8.25, minuteLen: 11.18, secondsLen: 12.2, secondsTail: 5.2,    // [R] front (hands.js measures again)
  // --- back and movement (back.js, movement.js) ---
  backR: 14.9, backZ: -2.62,    // [R] side
  backCone: [[14.6, -1.5], [12.0, -2.5]],                             // [R] side, back: the sloping ring that carries the engraving, [r, z]
  backGlassR: 11.4, backGlassLow: -2.62, backGlassUp: -2.02,          // [R] back; [E] 0.12 proud of the ring, and its thickness
  backRingR: 9.88, backRingZ: -1.92,                                  // [R] the brushed ring under the glass's edge: its opening; [E]
  moveR: 10.6, moveTop: 2.45, moveLow: -1.2,                          // [M] 3.65 thick; [E] where it lies
  screwR: 14.1, screws: 6,      // [R] back: slotted screws, the first at 12
};

/** The case from above: half its width at y, outside. */
D.outlineX = (y) => { const a = Math.abs(y); return a <= D.outline[0][0] ? Math.sqrt(D.caseR ** 2 - a * a) : curve(D.outline, a); };
D.lugTopZ = (y) => curve(D.lugTop, Math.abs(y));
D.lugUnderZ = (y) => curve(D.lugUnder, Math.abs(y));
/** The wall's radius at a height. */
D.wallR = (z) => curve(D.wall.map(([r, h]) => [h, r]), z);

/** A list of failures, empty when everything holds. */
export function checkDims(d = D) {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); }, near = (a, b, e, what) => need(Math.abs(a - b) <= e, `${what} is ${a.toFixed(2)}, not ${b}`);
  near(2 * d.caseR, d.caseD, 0.01, 'the diameter');
  near(d.glassTop - d.backZ, d.thick, 0.01, 'the thickness');
  near(2 * d.lugEndY, d.lugToLug, 0.1, 'lug to lug');
  near(2 * d.lugIn, d.lugGap, 0.01, 'the gap between the lugs');
  const rise = (list, what) => { for (let i = 1; i < list.length; i++) if (!(list[i] > list[i - 1])) { bad.push(`${what} are out of order at ${list[i]}`); break; } };
  near(d.backGlassLow, d.backZ, 0.001, 'the lowest point');
  rise([d.backGlassLow, d.backGlassUp, d.backRingZ, d.moveLow, d.dialUnder, d.dialZ, d.markTop, d.hourZ, d.minuteZ, d.secondsZ, d.postTop, d.floorUnder, d.floorTop, d.glassUnder, d.glassEdge, d.glassTop], 'the heights');
  need(d.moveTop <= d.dialUnder, 'the movement reaches into the dial');
  near(d.moveTop - d.moveLow, 3.65, 0.01, 'the movement');
  rise([d.backRingR, d.moveR, d.backGlassR, d.backCone[1][0], d.screwR, d.backCone[0][0], d.backR, d.underR], 'the radii of the back');
  rise([d.discR, d.trackR, d.dialR, d.wallR(d.glassUnder), d.glassR, d.bezelR, d.caseR], 'the radii');
  // the hands: 0.1 of air between them with 0.2 thick hands, over the numerals and under the floor
  need(d.hourZ - 0.1 - d.markTop >= 0.1, 'the hour hand does not clear the numerals');
  need(d.minuteZ - d.hourZ >= 0.3 && d.secondsZ - d.minuteZ >= 0.3, 'two hands are too close');
  // never through the hands: the stones' whole room lies over the lower crystal, and that over the hands
  need(d.floorUnder - d.postTop >= 0.2, 'the lower crystal is less than 0.2 over the hands');
  const air = d.glassUnder - d.floorTop - d.seatH; need(air >= 0.08 && air < 0.5, `the settings have ${air.toFixed(2)} of air between the crystals`);
  need(d.wallR(d.floorTop + d.seatGirdle) >= d.roomR - 0.06, 'the stones reach into the wall');
  need(d.minuteLen < d.wallR(d.minuteZ) - 0.3 && d.secondsLen < d.wallR(d.secondsZ) - 0.2, 'a hand reaches the wall');
  need(d.crownX0 < d.caseR && d.crownX1 > d.caseR + 1.5, 'the crown is not at the flank');
  need(d.crownZ - d.crownR > d.backZ + 1, 'the crown reaches the skin');
  near(d.lugTopZ(d.lugEndY), d.studZ, 0.01, 'the lug crest at its end'); near(d.lugUnderZ(d.lugEndY), d.studZ, 0.01, 'the lug underside at its end');
  need(d.studY - d.studR > d.bezelR - 1 && d.outlineX(d.studY) - d.lugIn > 2, 'the lug is too small for its stud');
  return bad;
}
