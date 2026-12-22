// Shared dimensions of the anOrdain Model 1, in mm. Sources: research/watch3d/anordain-model-1-porcelain.md.
// [M] the maker's page, or its line drawing of the watch (front and side at one scale, 34.01 px a mm from the 38.0 bezel);
// [R] read off a named picture; [P] press; [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// The Model 1 is sold in more than one size, each with its own drawing, so nothing here is a constant other files import:
// makeDims(table) turns one size's readings into the D that index.js hands to every part. MEDIUM is the 38 mm case.
// No three.js here: node loads this file to run checkDims().

/** Straight-line reading of a table of [key, value] rows, held flat past both ends. */
export function read(table, k) {
  const n = table.length;
  if (k <= table[0][0]) return table[0][1];
  for (let i = 1; i < n; i++) if (k <= table[i][0]) {
    const [a, u] = table[i - 1], [b, v] = table[i];
    return u + (v - u) * (k - a) / (b - a);
  }
  return table[n - 1][1];
}

/** The same with a smooth (monotone cubic) curve through the rows: what the lugs' edges are drawn from. */
export function curve(table, k) {
  const n = table.length;
  if (k <= table[0][0]) return table[0][1];
  if (k >= table[n - 1][0]) return table[n - 1][1];
  let i = 0; while (k > table[i + 1][0]) i++;
  const d = (j) => (table[j + 1][1] - table[j][1]) / (table[j + 1][0] - table[j][0]);
  const m = (j) => { if (j === 0) return d(0); if (j === n - 1) return d(n - 2); const a = d(j - 1), b = d(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = table[i + 1][0] - table[i][0], t = (k - table[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * table[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * table[i + 1][1] + (t3 - t2) * h * m(i + 1);
}

// Heights in the drawing are from the back's plane; this many mm lower than z = 0.
const BACK = 1.94;
const z = (h) => +(h - BACK).toFixed(3);

export const MEDIUM = {
  size: 'medium', caseD: 38, lugToLug: 46, thick: 11, lugWidth: 18,     // [M] the page's own four figures
  bezelR: 19.0,          // [M] 38.0 across
  bandR: 18.95,          // [M] the case between the lugs, level with the bezel in the side drawing
  glassR: 17.10,         // [M] the crystal's edge
  dialR: 16.50,          // [M] the opening the dial shows through
  // heights
  backZ: z(0), underZ: 0, flankTop: z(7.11), bezelFoot: z(7.37), bezelTop: z(9.43), glassEdge: z(9.62), glassTop: z(11.11),   // [M]
  // The lugs, for one corner (x to 3 o'clock, y to 12); mirror them for the rest. Keyed by y.
  lugIn: 9.0,            // [M] the inside faces, 18.0 apart
  lugTip: 23.1,          // [M] 46.2 tip to tip on the drawing, 46 in the text
  ridgeX: [[9.5, 16.35], [11.1, 15.0], [12.5, 14.0], [13.9, 13.2], [15.3, 12.5], [16.7, 11.95], [18.1, 11.45], [19.5, 11.0], [20.9, 10.61], [22.3, 10.28], [23.1, 10.1]],        // [M] front view, the line between the polished top and the polished bevel
  ridgeZ: [[10, z(7.11)], [11, z(7.08)], [12, z(7.01)], [13, z(6.90)], [14, z(6.73)], [15, z(6.52)], [16, z(6.23)], [17, z(5.87)], [18, z(5.41)], [19, z(4.88)], [20, z(4.14)], [21, z(3.31)], [22, z(2.35)], [22.5, z(1.82)], [23.1, z(1.02)]],                           // [M] side view, the outer line
  edgeX: [[8, 17.25], [9, 16.74], [10.4, 15.9], [11.8, 15.07], [13.2, 14.34], [14.6, 13.67], [16, 13.09], [17.4, 12.56], [18.8, 12.11], [20.2, 11.72], [21.6, 11.39], [22.3, 11.25]],                                          // [M] front view, the outline: where the bevel meets the brushed flank
  edgeZ: [[10, z(7.11)], [11, z(7.02)], [12, z(6.85)], [13, z(6.62)], [14, z(6.31)], [15, z(5.93)], [16, z(5.48)], [17, z(4.95)], [18, z(4.36)], [19, z(3.65)], [20, z(2.86)], [21, z(1.96)], [22, z(0.88)], [22.6, z(0.26)]],                                             // [M] side view, the inner line
  underEdge: [[10, z(1.94)], [11, z(1.93)], [12, z(1.86)], [13, z(1.73)], [14, z(1.55)], [15, z(1.31)], [16, z(1.0)], [17, z(0.6)], [17.5, z(0.34)], [17.8, z(0.23)], [22.6, z(0.23)]],                                                                        // [M] side view, the flank's foot
  lugFoot: z(0.23),      // [M] the lugs' flat undersides stand this far above the back's plane
  rootY: 18.0,           // [M] where the inside face ends in the facetted corner...
  root: [[9.0, 18.0], [7.75, 17.35], [11.75, 15.05]],   // [M] ...a small facet with these corners in the front view
  // the crown and the two pointed shoulders it sits between
  guard: [[2.6, 20.0], [3.32, 19.6], [3.9, 19.25], [4.52, 18.9], [5.17, 18.55], [5.66, 18.2], [6.51, 17.85], [7.4, 17.45]],   // [M] front view: the shoulder's outline, y then x
  guardTop: [[2.6, z(5.80)], [4, z(6.05)], [6, z(6.85)], [7.3, z(7.11)]],      // [M] side view: the flank's upper edge there
  guardFoot: [[2.6, z(3.24)], [4, z(2.95)], [6, z(2.2)], [7.3, z(1.94)]],      // [M] and its lower edge
  crownR: 2.68,          // [M] 5.4 across the teeth (the text of a review says 5.4 too)
  crownX0: 19.2, crownX1: 21.55,   // [M] from the bezel's side to its outer face
  crownZ: z(4.54),       // [M] its centre: half way up the flank
  crownTeeth: 40,        // [R] counted on mainspring-crown-side.jpg
  // the dial and what stands on it
  dialTop: z(6.60),       // [E] the glaze's face. The stack from the back up: glass 1.1, air 0.2, movement 4.45, dial 0.85
  dialT: 0.85,           // [R] the loose dial's thickness beside its radius
  centreHole: 1.05,      // [R] the same picture
  // hands: height of each one's underside above the dial's face, and its thickness
  hourUp: 0.45, hourT: 0.17, minuteUp: 0.95, minuteT: 0.15, secondUp: 1.42, secondT: 0.10, postTop: 1.75,    // [E]
  hourLen: 10.05, minuteLen: 14.35, secondLen: 15.45,     // [M]
  // the crystal: a shallow dome on a short upright edge
  glassT: 1.5,           // [E]
  // the movement and the back
  moveR: 12.8, moveT: 4.45,        // [M] La Joux-Perret's page: 25.6 across, 4.45 high
  moveTop: z(5.75),      // [E] its dial side; its rotor's face is moveT lower
  backR: 18.7,           // [R] the screwed back's edge, on both photographs of the back once their scale is set by the movement's 25.6
  backFlatR: 12.4, backBend: 17.6,   // [M] the back is flat inside the first and bends round this radius outside it (15.34 at 0.3 up, 16.78 at 0.6)
  backGlassR: 12.15,     // [R] the window, at the same scale
  backGlassT: 1.0,       // [E]
  // spring bars
  barY: 20.35, barZ: z(2.05), barR: 0.75,       // [R] the bar's hole on the maker's front picture's lugs; [E] height
};

/** D for one size: the table and what follows from it. */
export function makeDims(t) {
  const D = { ...t };
  D.lugGap = 2 * t.lugIn;
  D.ridge = (y) => [curve(t.ridgeX, y), curve(t.ridgeZ, y)];
  D.edge = (y) => [curve(t.edgeX, y), curve(t.edgeZ, y)];
  D.foot = (y) => curve(t.underEdge, y);
  /** The hands' own planes, from the case's zero. */
  D.hourZ = t.dialTop + t.hourUp; D.minuteZ = t.dialTop + t.minuteUp; D.secondZ = t.dialTop + t.secondUp;
  /** The crystal's outer and inner faces at a distance r from the middle: arcs of one rise. */
  const dome = (rise, R) => { const S = (R * R + rise * rise) / (2 * rise); return (r) => Math.sqrt(Math.max(0, S * S - r * r)) - (S - rise); };
  const over = dome(t.glassTop - t.glassEdge, t.glassR), under = dome(t.glassTop - t.glassEdge - 0.25, t.glassR - 0.3);
  D.glassOut = (r) => t.glassEdge + over(r);
  D.glassIn = (r) => t.glassEdge - t.glassT + 0.25 + under(r);
  D.moveBottom = t.moveTop - t.moveT;
  /** The back's outside at radius r. */
  D.backFace = (r) => t.backZ + Math.max(0, r - t.backFlatR) ** 2 / (2 * t.backBend);
  D.backGlassIn = t.backZ + 0.1 + t.backGlassT;
  return D;
}

/** Returns a list of failures, empty when every check holds. */
export function checkDims(D = makeDims(MEDIUM)) {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (v, w, by, what) => need(Math.abs(v - w) <= by, `${what} is ${v.toFixed(2)}, not ${w}`);
  // the maker's four figures
  near(D.glassTop - D.backZ, D.thick, 0.15, 'thickness over the crystal');
  near(2 * D.bezelR, D.caseD, 0.05, 'the bezel');
  near(2 * D.lugTip, D.lugToLug, 0.3, 'lug to lug');
  near(D.lugGap, D.lugWidth, 0.05, 'the gap between the lugs');
  // the stack: movement on the back's glass, dial on the movement, hands under the crystal
  need(D.moveBottom - D.backGlassIn >= 0.1, `the movement touches the back's glass (${(D.moveBottom - D.backGlassIn).toFixed(2)})`);
  near(D.dialTop - D.dialT, D.moveTop, 0.2, "the dial's underside against the movement's face");
  need(D.minuteUp - D.hourUp - D.hourT >= 0.1, 'the hour and minute hands have no air between them');
  need(D.secondUp - D.minuteUp - D.minuteT >= 0.1, 'the minute and seconds hands have no air between them');
  need(D.hourUp >= 0.25, 'the hour hand touches the dial');
  need(D.glassIn(0) - (D.dialTop + D.postTop) >= 0.2, 'the hands touch the crystal');
  need(D.glassIn(D.minuteLen) - (D.minuteZ + D.minuteT) >= 0.2, "the minute hand's tip touches the crystal");
  need(D.secondLen < D.dialR && D.minuteLen < D.secondLen && D.hourLen < D.minuteLen, 'the hands are out of order');
  // heights and radii in order
  const up = [D.backZ, D.underZ, D.dialTop, D.flankTop, D.bezelFoot, D.bezelTop, D.glassEdge, D.glassTop];
  need(up.every((v, i) => i === 0 || v > up[i - 1]), 'the heights of the case are out of order');
  need(D.dialR < D.glassR && D.glassR < D.bezelR && D.backGlassR < D.backFlatR && D.backFlatR < D.backR && D.backR < D.bandR, 'the radii are out of order');
  need(D.moveR < D.backR && D.backGlassR < D.moveR, 'the movement does not fit the back');
  // the lug's lines, the crown and the bars
  for (let y = 11; y <= D.lugTip - 0.6; y += 0.5) {
    const [rx, rz] = D.ridge(y), [ex, ez] = D.edge(y);
    need(ex > rx + 0.2 && rz >= ez, `the lug's bevel is inside out at y ${y}`);
    need(ez >= D.foot(y) - 0.05, `the lug's flank is upside down at y ${y}`);
  }
  need(D.crownZ + D.crownR < D.bezelFoot + 0.1 && D.crownZ - D.crownR > D.backZ, 'the crown does not fit between bezel and back');
  need(D.barZ - D.barR > D.lugFoot && D.barZ + D.barR < D.ridge(D.barY)[1], 'the spring bar is not inside the lug');
  need(D.barY - D.bandR > 1.2, 'no room for the strap between the bar and the case');
  return bad;
}
