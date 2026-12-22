// Shared dimensions of the Timex Marlin 1965 Reissue Hand-Wound, ref. TW2R47900, in mm. Sources: research/watch3d/timex-marlin.md.
// [M] the maker's page; [R] read off a named picture at a stated scale; [P] press; [E] estimate.
//   front  the maker's straight front picture, 16.18 px a mm (the 34 mm case is 550.2 px)
//   dial   quillandpad-1, flattened by its 60 minute marks (1.1 px left over at 28.9 px a mm)
//   side   ablogtowatch-2022-5, the same case with another dial; its camera solved from the 34 mm girdle and the lugs (2.3 px left over at
//          about 42 px a mm): heights good to 0.15
//   back   quillandpad-10 and hewore-2, both of this very reference
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock (the crown) is +X; z = 0 is the underside of the mid-case, where the back meets it.
// Seen from behind with 12 up the crown is on the LEFT.
// No three.js here: node loads this file to run checkDims().

/** A smooth monotone curve through a table of [key, value] rows, held flat past both ends: for edges a reflection runs along. */
export function curve(table, k) {
  const n = table.length;
  if (k <= table[0][0]) return table[0][1];
  if (k >= table[n - 1][0]) return table[n - 1][1];
  let i = 0; while (k > table[i + 1][0]) i++;
  const slope = (j) => (table[j + 1][1] - table[j][1]) / (table[j + 1][0] - table[j][0]);
  const m = (j) => { if (j === 0) return slope(0); if (j === n - 1) return slope(n - 2); const a = slope(j - 1), b = slope(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = table[i + 1][0] - table[i][0], t = (k - table[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * table[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * table[i + 1][1] + (t3 - t2) * h * m(i + 1);
}

export const D = {
  caseD: 34, thick: 10, lugWidth: 18, lugToLug: 41,     // [M] [M] [M] [P: aBlogtoWatch, Hewore; front measures 41.0]
  // --- the mid-case, polished: a lower facet leaning in, a crease, an upright band, the girdle, then a broad flat slope up to the crystal. [R] side
  caseR: 17,
  footR: 15.6, footZ: 0,           // where the lower facet ends at the back
  creaseR: 16.88, creaseZ: 2.52,   // the soft crease between the lower facet and the upright band
  girdleR: 17, girdleZ: 3.82,      // the sharp edge under the slope, the widest line of the case
  lipR: 15.35, lipZ: 5.1,          // the slope's inner edge, against the crystal's foot. The slope is flat (a cone), 1.65 wide seen from above [R] front: 15.85 to 17 bright
  // --- the crystal: domed acrylic, one tall clear block standing free of the steel. [radius, height] from its foot over the shoulder to the middle. [R] side
  glass: [[15.32, 5.0], [15.32, 5.4], [15.2, 5.9], [15.0, 6.4], [14.65, 6.85], [14.1, 7.2], [13.3, 7.5], [12.3, 7.75], [10, 8.2], [7, 8.65], [4, 8.98], [0, 9.15]],
  glassTop: 9.15, glassR: 15.32,
  glassT: 1.15,                    // [E] acrylic of this kind; its wall shows as three or four grey rings between radius 13.95 and 15.3 [R] front, dial
  // --- the dial: flat in the middle, its rim rolled down. [R] dial: the light changes from radius 11.6 on
  dialR: 13.95, dialTop: 5.0,      // [R] dial; [E] the height: at the level of the slope's inner edge [R] side, B
  dialT: 0.4, rollR: 11.3, rollDrop: 0.42,              // [E] the roll: from this radius on it falls this much by the edge, slowly at first
  raise: 0.09, lip: 0.07,          // [E] how high the pressed numerals stand; [R] dial: their bright sloping edge, seen from above
  markIn: 9.36, markOut: 12.82, markW: 0.43,            // [R] dial and front: the six bars at 1, 3, 5, 7, 9 and 11, the black of them, round-ended
  tickIn: 13.05, tickOut: 13.56, tickW: 0.095,          // [R] front, dial: sixty minute marks, all alike
  nameX: -2.01, nameY: 6.355, nameCap: 0.73, nameW: 3.9, nameStroke: 0.1,   // [R] dial: TIMEX, its left end, middle height, cap height, width and stroke
  codeR: 13.72, codeCap: 0.215, codeStep: 2.22,         // [R] dial: 20242465, the digits' middles on this radius, tops towards the centre, this many degrees apart, centred on 6
  // --- hands: height of each one's underside over the dial's flat, its thickness; lengths from the pivot. All black, bevelled, with a pencil point
  hourUp: 0.35, minuteUp: 0.72, secondsUp: 1.05, handT: 0.16, secondsT: 0.1, pinTop: 1.4,      // [E] from the stacked hub in quillandpad-17
  hourLen: 8.0, hourW0: 0.4, hourW1: 0.8, hourPoint: 0.5,             // [R] dial: width at radius 1.4, width where the point begins, the point's length
  minuteLen: 12.2, minuteW0: 0.36, minuteW1: 0.85, minutePoint: 0.75,
  secondsLen: 12.25, secondsW0: 0.32, secondsW1: 0.15,
  tailLen: 4.35, tailW0: 0.4, tailW1: 0.69, tailPoint: 0.45,          // the seconds hand's counterweight, a small copy of the other hands
  hourHub: 1.17, minuteHub: 0.86, secondsHub: 0.59, pinR: 0.2,        // three discs, one on the other, and a small bright tube in the middle
  // --- lugs, one corner (x to 3 o'clock, y to 12); mirror for the rest
  lugIn: 9.03,                     // [R] front: the straight inner face
  lugOut: [[13, 11.35], [14, 11.18], [15, 10.97], [16, 10.85], [17, 10.67], [18, 10.48], [19, 10.29], [20, 10.06], [20.35, 9.95], [20.5, 9.75]],      // [R] front: the outer face, [y, x]
  lugTip: 20.5,
  lugTop: [[13.6, 3.62], [14.9, 3.39], [16.1, 3.0], [17.4, 2.55], [18.7, 2.04], [19.95, 1.4], [20.5, 0.98]],      // [R] side, both lugs' middle: the top's outer edge, [y, z]
  lugFoot: [[13.5, 1.56], [14.4, 1.36], [15.7, 1.01], [16.9, 0.57], [18.2, 0.06], [19.5, -0.53], [20.4, -0.96]],  // [R] side: its underside
  notch: 0.42,                     // [R] side: the V where the lug's top meets the girdle, how deep; front: a dark facet about 0.9 wide rises from it to the lug's top
  barY: 19.4, barZ: 0.54, barR: 0.75, barHole: 0.56,    // [R] side: the hole right through the lug; [E] the bar between the lugs
  // --- the crown, in a recess cut into the slope and band
  crownZ: 2.6, crownR: 2.47, crownX0: 16.45, crownX1: 18.4, crownCapR: 1.88,      // [R] side, front: teeth to 17.9, then a plain domed cap to 18.4. No mark on it
  recessW: 3.0,                    // [R] side: half the recess's width at its foot; its top edge lies about 2.5 over the crown's middle, its shoulders cut at 45 degrees
  // --- the back, a snap back. [R] back
  backR: 14.9, backZ: -0.85,       // its outer edge; its lowest point, which makes the maker's 10 mm with the crystal's top
  satinR: 9.95,                    // the turned satin disc in the middle; round it a mirror-polished ring that rises to the edge
  ringOut: 9.1, ringIn: 6.9,       // the two cut circles the four sentences stand between
};
D.wide = 2 * D.girdleR;
/** The crystal's outside at radius r, and its inside. */
const GLASS = [...D.glass].reverse();
D.glassOut = (r) => curve(GLASS, r);
D.glassIn = (r) => D.glassOut(Math.min(r / (1 - D.glassT / D.glassR), 14.9)) - D.glassT;
/** The dial's face at radius r. */
D.dialZ = (r) => { const t = Math.max(0, (r - D.rollR) / (D.dialR - D.rollR)); return D.dialTop - D.rollDrop * t * t; };
/** The mid-case's outside radius at height z, from foot to girdle. */
D.bodyR = (z) => (z <= D.creaseZ ? D.footR + (D.creaseR - D.footR) * Math.max(0, z / D.creaseZ) : D.creaseR + (D.girdleR - D.creaseR) * Math.min(1, (z - D.creaseZ) / (D.girdleZ - D.creaseZ)));
D.lugOutX = (y) => curve(D.lugOut, y);
D.lugTopZ = (y) => curve(D.lugTop, y);
D.lugFootZ = (y) => curve(D.lugFoot, y);
/** The back's outside at radius r: the satin disc flat, the polished ring a shallow curve up to a small upright edge. */
D.backFace = (r) => (r <= D.satinR ? D.backZ : D.backZ + 0.6 * ((r - D.satinR) / (D.backR - D.satinR)) ** 1.6);
D.hourZ = D.dialTop + D.hourUp; D.minuteZ = D.dialTop + D.minuteUp; D.secondsZ = D.dialTop + D.secondsUp;

/** Returns a list of failures, empty when every check holds. */
export function checkDims(d = D) {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (v, w, by, what) => need(Math.abs(v - w) <= by, `${what} is ${v.toFixed(2)}, not ${w}`);
  // the maker's figures
  near(d.glassTop - d.backZ, d.thick, 0.02, 'the thickness');
  near(2 * Math.max(d.girdleR, d.creaseR, d.footR), d.caseD, 0.02, 'the case across');
  near(2 * d.lugTip, d.lugToLug, 0.05, 'lug to lug');
  need(2 * d.lugIn - d.lugWidth >= 0.04 && 2 * d.lugIn - d.lugWidth < 0.3, 'the 18 mm strap does not fit between the lugs');
  // the stack: back, movement, dial, hands, crystal
  need(d.dialTop - d.rollDrop - d.dialT - d.backZ > 4.4, 'no room for the movement between back and dial');
  need(d.minuteUp - d.hourUp - d.handT >= 0.1, 'the hour and minute hands have no air between them');
  need(d.secondsUp - d.minuteUp - d.handT >= 0.1, 'the minute and seconds hands have no air between them');
  need(d.hourUp - d.raise >= 0.2, 'the hour hand touches the numerals');
  need(d.secondsUp + d.secondsT < d.pinTop, 'the pin does not come through the seconds hand');
  for (const [r, z, what] of [[d.minuteLen, d.dialTop + d.minuteUp + d.handT, 'minute'], [d.secondsLen, d.dialTop + d.secondsUp + d.secondsT, 'seconds'], [0, d.dialTop + d.pinTop, 'pin']]) need(d.glassIn(r) - z >= 0.2, `the ${what} hand is ${(d.glassIn(r) - z).toFixed(2)} under the crystal`);
  for (let r = 0; r < 15; r += 0.5) need(d.glassOut(r) > d.glassIn(r) + 0.4, `the crystal is thin at radius ${r}`);
  // the dial
  need(d.markOut < d.tickIn && d.tickIn < d.tickOut && d.tickOut < d.codeR && d.codeR + d.codeCap / 2 < d.dialR, 'the print is out of order');
  need(d.hourLen < d.markIn && d.minuteLen < d.markOut && d.secondsLen < d.tickIn, 'a hand is too long for its marks');
  need(d.dialR < d.glassR && d.glassR <= d.lipR && d.lipR < d.girdleR, 'the radii are out of order');
  // lugs, crown, back
  for (let y = 14; y < 20.4; y += 0.4) need(d.lugTopZ(y) - d.lugFootZ(y) > 1.5, `the lug is thin or inside out at y ${y.toFixed(1)}`);
  for (let y = 14; y < 20.4; y += 0.4) need(d.lugOutX(y) - d.lugIn > 0.7, `the lug is narrow at y ${y.toFixed(1)}`);
  need(d.barZ + d.barHole < d.lugTopZ(d.barY) - 0.3 && d.barZ - d.barHole > d.lugFootZ(d.barY) + 0.3, 'the spring bar is not inside the lug');
  need(d.crownZ + d.crownR < d.lipZ + 0.1 && d.crownZ - d.crownR > 0, 'the crown does not lie between the crystal and the back');
  need(d.satinR < d.backR && d.backR < d.footR && d.ringIn < d.ringOut && d.ringOut < d.satinR, "the back's radii are out of order");
  need(d.barY - d.barR > d.caseR + 1, 'no room for the strap between the bar and the case');
  return bad;
}
