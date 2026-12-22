// Shared dimensions of the Vacheron Constantin Overseas 4520V/210A-B128, mm. Sources: research/watch3d/vc-overseas-4520v.md.
// [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Angles on the dial and bezel are degrees clockwise from 12 seen from the front; angles in BACK and MOVE are degrees
// clockwise from 12 SEEN FROM THE BACK, where the crown is on the left (270). Parts of the back are built facing +Z in
// that view and turned half a turn about Y.
// No three.js here: node loads this file to run checkDims().
const DEG = Math.PI / 180;

export const D = {
  // over all
  caseW: 41.0,        // [M] 41 across, 9 to 3, without the crown
  thick: 10.69,       // [M] over all, back to crystal
  backZ: -1.30,       // [R] the back's lowest face: it stands 1.3 proud of the mid-case
  glassTop: 9.39,     // [M] backZ + 10.69
  lugY: 24.0,         // [R] tip of a lug from the centre line (48.0 over the lugs)
  // the mid-case, seen from the front: half width x at |y| (OUTLINE below)
  caseTop: 5.4,       // [R] the flat brushed top, round the bezel
  creaseY: 20.2,      // [R] where the flat top breaks and the lug falls away, a straight crease across the case
  lugTipTop: 2.0,     // [R] z of the falling top at the tip
  lugTipUnderY: 21.4, // [R] the end face runs from (24.0, 2.0) down and in to here ...
  lugTipUnderZ: -0.4, // [R] ... at this height, the case's lowest point
  underFlatY: 15.5,   // [R] the underside is flat (z 0) to here, then curves down to the lug's underside tip
  slotW: 7.0,         // [R] the slot in each lug end that takes the bracelet's tab
  slotTopY: 21.75,    // [R] how far in the slot cuts the top face
  slotBackY: 19.2,    // [R] how far in it cuts the underside (the quick-release lever sits there)
  boreR: 15.6,        // [E] the case's bore, hidden: dial above, movement below
  // bezel
  bezelRingR: 20.45,  // [R] the brushed base ring
  bezelRingTop: 6.15, // [R] its flat top, the floor of the six notches
  tabR: 20.05,        // [R] outer edge of the six polished tabs
  tabEdgeZ: 6.75,     // [R] top of that outer edge
  notchR: 18.35,      // [R] back wall of a notch
  notches: 6,         // centred on 0, 60, 120 ... from 12
  notchHalfOut: 15.8, // [R] half angle at r 20
  notchHalfIn: 16.3,  // [R] half angle at r 18.5
  notchCorner: 0.25,  // [R] corner radius
  bezelInR: 17.05,    // [R] inner edge, against the crystal
  bezelInZ: 8.75,     // [R] top there: the polished face falls 2.0 from here to the tab's edge, very slightly domed
  // crystal
  glassR: 17.0, glassEdgeTop: 9.05, glassUnder: 7.88, glassFlatR: 16.3, // [R] a polished bevel, then a nearly flat top
  // flange and dial
  flangeR: 16.25, flangeZ: 7.55, flangeInR: 14.45, flangeInZ: 6.05, // [R]/[E] matte blue slope that carries the seconds
  dialZ: 5.80,        // [E] the sunburst's surface
  dialR: 14.5,        // [R] seen edge of the dial, under the flange's polished foot
  trackIn: 12.22, trackOut: 13.75, trackDrop: 0.06, // [R] the sunken circular-satin minutes track
  // applied markers
  markIn: 9.45, markOut: 14.05, markTop: 0.62,   // [R]; heights over dialZ [E]
  barW: 0.90, barLumeW: 0.36,                     // [R] the eight batons (1 2 4 5 7 8 10 11)
  wedgeOut: 1.98, wedgeIn: 1.26, wedgeLumeOut: 1.32, wedgeLumeIn: 0.66, // [R] 12, 6 and 9
  dateX0: 9.79, dateX1: 13.87, dateH: 3.10, winX0: 10.25, winX1: 13.43, winH: 2.05, // [R]
  dateDigit: 1.52,    // [R] height of the date's figures
  crossY: 7.35, crossSpan: 1.95,                  // [R] the applied cross under 12
  nameY: 4.91, nameCap: 0.87, nameW: 11.98,       // [R] VACHERON CONSTANTIN
  geneveY: 3.61, geneveCap: 0.71, geneveW: 3.25,  // [R] GENEVE
  // hands: z of the underside and the crest (undersides 0.12 or more apart)
  hourZ: 6.55, hourTop: 6.84, minuteZ: 6.97, minuteTop: 7.22, secondZ: 7.34, secondTop: 7.46, postTop: 7.62, // [E]
  hourTip: 9.97, hourShoulder: 7.85, hourW: 1.18, minuteTip: 13.5, minuteShoulder: 11.5, minuteW: 1.12,      // [R]
  secondTip: 15.5, secondTail: 7.47,              // [R] the tip reaches the seconds scale on the flange
  // crown
  crownZ: 2.7, crownX0: 20.44, crownX1: 22.83, crownR: 3.0, capX1: 23.3, capR: 2.38, flutes: 20, // [R]
};

/** The mid-case seen from the front: [|y|, half width x], the mean of the picture's four quadrants. [R] */
export const OUTLINE = [
  [0, 20.50], [4, 20.12], [6, 19.63], [8, 18.94], [10, 18.30], [12, 17.61], [14, 16.88], [16, 16.09], [18, 15.27],
  [19, 14.87], [20, 14.36], [21, 13.76], [22, 13.13], [23, 12.47], [24, 11.86],
];
/** The mid-case's section and its lugs. */
export const CASE = {
  // The flank leans in towards the back by 1.85 to 1.9 over its height, on a gently bowed line: [R] the underside's half
  // width on the maker's back picture (12.7 at |y| 19.2, 13.6 at 17.5, 16.4 at 10.3) against OUTLINE.
  lean: 0.5813, leanBow: 0.04,
  under: [18.585, -17.8249, 15.7748, -5.5814],   // the underside's half width, powers 0, 2, 3, 4 of |y| / 24: a smooth
                                                 // curve fitted so that the widest line lies within 0.08 of OUTLINE
  drop0: 0.35, dropSlope: 0.0415,                // [R] the bevel's depth: 0.35 at 3 o'clock, 1.15 at the crease
  kneeY: 19.4,                                   // [R] its lower edge breaks 0.8 nearer the middle than its upper
  tipDrop: 0.3,                                  // [E] its depth at the lug's tip
  fallBow: 0.2,                                  // [R] the falling top is bowed up by this much, not straight
  bridgeStep: 0.1, bridgeRoll: 1.55, bridgeFrom: 18.6, // [E] between two lugs: lower than they are, rolling down to the slot; judged by eye
  slotFloor: [[21.62, 3.45], [20.75, 3.0], [20.1, 2.2], [19.8, 1.1]],   // [E] |y|, z
  holeR: 0.8,                                    // [R] the screw hole, in the two lugs on the 9 o'clock side only
};
/** Width of the polished bevel between the brushed top and the flank, seen from the front: [|y|, width]. [R] */
export const BEVEL = [[0, 0.35], [8, 0.75], [16, 1.05], [20.2, 1.30], [24, 0.38]];

const lerp = (T, v) => {
  for (let i = 1; i < T.length; i++) if (v <= T[i][0]) { const [a, x] = T[i - 1], [b, y] = T[i]; return x + (y - x) * (v - a) / (b - a); }
  return T[T.length - 1][1];
};
/** Half width of the mid-case at |y|, and the bevel's width there. */
export const halfWidth = (y) => lerp(OUTLINE, Math.abs(y));
export const bevelWidth = (y) => lerp(BEVEL, Math.abs(y));
/** z of the case's brushed top at |y|: flat to the crease, then a slightly bowed fall to the tip. */
export function topZ(y) {
  const a = Math.abs(y);
  if (a <= D.creaseY) return D.caseTop;
  const t = (a - D.creaseY) / (D.lugY - D.creaseY);
  return D.caseTop + (D.lugTipTop - D.caseTop) * t + CASE.fallBow * 4 * t * (1 - t);
}
/** z of the case's underside at |y|: flat, then an easy curve down to the tip's lower edge. */
export function underZ(y) {
  const t = Math.max(0, (Math.abs(y) - D.underFlatY) / (D.lugTipUnderY - D.underFlatY));
  return D.lugTipUnderZ * Math.min(1, t) ** 2;
}

// The case back's ring, angles as seen from the back. Letters that read with their tops towards the rim are
// `inward: false`; tops towards the centre, `inward: true`. The case number (127 deg) belongs to one watch and is left off.
export const BACK = {
  ringR: 18.6, ringFlatIn: 15.5, ringIn: 15.05, glassR: 15.05,  // [R]
  glassOut: -1.12, glassIn: -0.05,                              // [E] the sapphire's two faces
  notchAt: [0, 51.4, 102.9, 154.3, 205.7, 257.1, 308.6], notchIn: 16.3, notchOut: 18.2, notchDegOut: 7, notchDegIn: 6, // [R]
  words: [
    { text: 'VACHERON', at: 333.5, r: 17.15, cap: 0.95, span: 24, inward: false },
    { text: 'CONSTANTIN', at: 25, r: 17.2, cap: 1.0, span: 28, inward: false },
    { text: 'STAINLESS STEEL', at: 70.5, r: 17.0, cap: 0.68, span: 25, inward: false },
    { text: 'SWISS MADE', at: 180, r: 17.1, cap: 0.95, span: 22, inward: true },
    { text: '4520V', at: 234.5, r: 17.3, cap: 0.8, span: 10.5, inward: true },
    { text: '150M', at: 282, r: 17.55, cap: 0.7, span: 10, inward: false },
    { text: 'ANTIMAGNETIC', at: 282.5, r: 16.6, cap: 0.72, span: 29, inward: false },
  ],
  cross: { at: 90.7, r: 16.8, span: 1.25 },
  hallmark: { at: 223, r: 17.15, h: 1.3, inward: true },
};

/** Room for the movement: calibre 5100, 30.6 across and 4.7 thick over all, dial side to the rotor's face. */
export const MOVE = { R: 15.3, thick: 4.7, dialSide: 5.35, backSide: 0.65 }; // [M] sizes, [E] its place in the case

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (a, b, t) => Math.abs(a - b) <= t;
  need(near(D.glassTop - D.backZ, D.thick, 0.02), `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not ${D.thick}`);
  need(near(2 * halfWidth(0), D.caseW, 0.05), `the case is ${(2 * halfWidth(0)).toFixed(2)} across, not ${D.caseW}`);
  need(OUTLINE.every((p, i) => !i || (p[0] > OUTLINE[i - 1][0] && p[1] < OUTLINE[i - 1][1])), 'the outline does not narrow all the way to the lug tip');
  need(near(OUTLINE[OUTLINE.length - 1][0], D.lugY, 1e-9), 'the outline does not end at the lug tip');
  need(near(topZ(D.lugY), D.lugTipTop, 1e-9), 'the falling top misses the tip');
  need(D.crownZ + D.crownR < D.bezelRingTop && D.crownZ - D.crownR > D.backZ, 'the crown is taller than the case');
  need(D.crownX0 < halfWidth(0) && D.capX1 > D.crownX1, 'the crown does not meet the case');
  // bezel and crystal nest
  need(D.bezelRingR < halfWidth(0) && D.tabR < D.bezelRingR && D.notchR < D.tabR && D.bezelInR < D.notchR, 'the bezel radii are out of order');
  need(D.caseTop < D.bezelRingTop && D.bezelRingTop < D.tabEdgeZ && D.tabEdgeZ < D.bezelInZ && D.bezelInZ < D.glassEdgeTop, 'the bezel heights are out of order');
  need(D.glassR < D.bezelInR && D.glassEdgeTop < D.glassTop && D.glassUnder < D.glassEdgeTop, 'the crystal does not fit the bezel');
  need(D.flangeR < D.glassR && D.flangeZ < D.glassUnder - 0.2 && D.flangeInZ > D.dialZ && D.flangeInR < D.dialR, 'the flange does not fit between crystal and dial');
  // the stack over the dial
  need(D.dialZ + D.markTop + 0.1 < D.hourZ, 'the markers touch the hour hand');
  need(D.hourTop + 0.1 < D.minuteZ && D.minuteTop + 0.1 < D.secondZ && D.secondTop < D.postTop, 'the hands touch each other');
  need(D.postTop + 0.2 < D.glassUnder, 'the hands touch the crystal');
  need(D.secondTip < D.flangeR && D.secondZ > D.flangeInZ + (D.flangeZ - D.flangeInZ) * (D.secondTip - D.flangeInR) / (D.flangeR - D.flangeInR), 'the seconds hand cuts the flange');
  need(D.markOut < D.dialR && D.markIn > D.hourTip - 0.6, 'the markers are off the dial');
  need(D.dateX1 < D.dialR && D.winX0 > D.dateX0 && D.winX1 < D.dateX1 && D.winH < D.dateH, 'the date window does not fit its frame');
  // back and movement
  need(BACK.ringIn < BACK.notchIn && BACK.notchOut < BACK.ringR && BACK.ringR < halfWidth(16) + 3, 'the back ring radii are out of order');
  need(near(MOVE.dialSide - MOVE.backSide, MOVE.thick, 1e-9) && MOVE.dialSide < D.dialZ - 0.3 && MOVE.backSide > BACK.glassIn + 0.3, 'the movement does not fit between dial and back glass');
  need(MOVE.R < D.boreR, 'the movement is wider than the bore');
  // the lug's end face
  const face = Math.hypot(D.lugY - D.lugTipUnderY, D.lugTipTop - D.lugTipUnderZ);
  need(face > 3.2 && face < 3.8, `the lug's end face is ${face.toFixed(2)} deep, not about a link's 3.4`);
  return bad;
}
export { DEG };
