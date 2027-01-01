// The H08's shared sizes, each with its source. No three.js, so node can check them (checkDims).
// Millimetres. The dial faces +z, 12 o'clock is +y, 3 o'clock is +x, z = 0 is the flank's lower edge at 3 o'clock.
// [M] the maker, [P] press, [R] read off a named picture, [E] estimate; research/watch3d/hermes-h08.md has the pictures and scales.
// Heights [R] come from the maker's side picture (049430WW00_side_105, 36 px/mm): its camera was solved from the front view's
// outlines (7 degrees above, 14 round to 6 o'clock), then every line was read through it. Good to about 0.15.
export const DEG = Math.PI / 180;

export const D = {
  // whole watch
  wide: 39.0,           // [P] Monochrome, and an old address on hermes.com
  withCrown: 42.0,      // [M] the "42 mm" of the maker's label
  tipToTip: 45.4,       // [R] front picture, 40.03 px/mm
  thick: 10.6,          // [P]
  // case
  halfX: 19.5,          // [P] straight side at 3 and 9 o'clock...
  straight: 8,          // [R] ...for |y| under this
  lugIn: 10.4,          // [R] inner side of a lug: 20.8 between them
  lugY: 22.7,           // [R] a lug's tip
  endY: 19.06,          // [R] the case's end wall between the lugs
  // bezel
  bezX: 18.6, bezY: 18.2,   // [R] its outline at 3 and at 12 o'clock
  wall: 1.3,            // [R] its polished side, the same height all round
  bezTop0: 7.44,        // [R] its brushed top's edge at 3 o'clock; the top is a shallow cone, so the edge waves (bezelTop)
  bezCone: 0.2,         // [R] how much the top falls for each mm outward
  bevelOut: 18.0, bevelIn: 17.15,   // [R] the polished ring round the crystal
  bevelZ: 7.5,          // [R] its inner edge
  // crystal
  glassR: 17.05, glassEdgeZ: 8.05, glassTopR: 16.45,   // [R] its side leans in from 17.05 to 16.45
  glassZ: 9.75,         // [R] the dome's top (10.0 read), set by [P] 10.6 over all
  shoulderZ: 0.5, shoulderR: 1.3,   // [R] the last of that height is a rounded shoulder: fitted to the maker's level side view, 0.02 mm off along the edge
  glassThick: 1.3,      // [E]
  // dial
  dialR: 16.0,          // [R] edge seen inside the crystal's edge
  bowlR: 14.95,         // [R] outside this the dial curves up like a bowl...
  bowlZ: 6.55,          // [E] ...to this height at dialR
  dialZ: 5.45,          // [E] its face, middle and outer field alike
  ringDrop: 0.08,       // [E] the ring between them lies this much lower
  dialThick: 0.4,       // [E]
  ring0: 8.07, ring1: 10.48,        // [R] the ring
  bar0: 8.6, bar1: 9.9, barW: 0.39, // [R] hour bars, round ends
  min0: 7.46, min1: 7.97, markW: 0.13, fiveW: 0.22,    // [R] minute track
  num0: 11.48, num1: 14.05,         // [R] numerals, foot and head, read at 12, 3, 6 and 9 o'clock
  numFrame: 0.12, numUp: 0.35,      // [R] bright frame's width; [E] height off the dial
  dateAt: 135, date0: 9.05, date1: 11.5, dateW: 2.0, dateCorner: 0.35,   // [R] window: angle, inner and outer end, width
  // hands: [R] outlines, [E] heights
  hourL: 8.5, hourW: 1.4, hourLume: [2.2, 8.25, 0.55], hourZ: 6.05,      // lume: from, to, width; z is the underside
  minL: 12.5, minW: 1.2, minLume: [8.7, 12.3, 0.45], minSlot: [2.25, 8.25, 0.48], minZ: 6.55,
  secL: 8.0, secTri: [6.4, 1.6], secTail: 8.05, secRing: [6.6, 1.5], secZ: 7.05,
  handT: 0.25, secT: 0.16, hourHub: 1.3, minHub: 1.3, secHub: 1.0, pivotR: 0.24, pivotZ: 7.42,
  // crown
  crownZ: 2.35, crownR: 2.85, crownX0: 19.75, crownX1: 22.5,             // [R]; its face at 22.5 makes the 42.0
  crownScallops: 12,    // [R] counted on the side picture and mirrored
  // back, seen from behind on Time+Tide's picture squared up at 40 px/mm
  plateX: 18.3, plateY: 18.2, plateZ: -0.65,     // [R] the screwed plate
  fieldX: 14.6, fieldY: 14.5, backZ: -0.85,      // [R] the raised field round the window; [R], [P] its height
  windowR: 13.1,        // [R]
  screws: [[0, 16.3], [0, -16.3], [15.4, 10.4], [15.4, -10.4], [-15.4, 10.4], [-15.4, -10.4]],   // [R]
  backGlassIn: 0.3,     // [E] the back crystal's inner face
  // calibre H1837
  mvR: 12.8, plateMvR: 11.65, mvZ0: 1.1, mvZ1: 4.8,                      // [P] 25.6 the rotor, 23.3 the plate, 3.7 thick; [E] where it lies
  beats: 8,             // [P] a second: 28,800 an hour
};

// ---- shared curves. All take |x| or |y|, the watch being the same in its four quarters.
/** Through a table without overshoot (monotone cubic). */
export function curve(T) {
  const n = T.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((T[i + 1][1] - T[i][1]) / (T[i + 1][0] - T[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (x) => {
    const v = Math.min(T[n - 1][0], Math.max(T[0][0], x)); let i = 0; while (i < n - 2 && v > T[i + 1][0]) i++;
    const w = T[i + 1][0] - T[i][0], t = (v - T[i][0]) / w, a = t * t * (3 - 2 * t), b = t * t * t;
    return T[i][1] * (1 - a) + T[i + 1][1] * a + w * (m[i] * (b - 2 * t * t + t) + m[i + 1] * (b - t * t));
  };
}
/** The case's outline as half width at |y|, up to where the lug's tip turns in (21.7). [R] front picture. */
export const caseHalf = (() => { const f = curve([[8, 19.5], [9.4, 19.2], [10.8, 18.75], [12.3, 18.15], [13.8, 17.45], [15.3, 16.7], [16.8, 15.9], [18.3, 15.1], [19.8, 14.3], [20.8, 13.75], [21.7, 13.2]]); return (y) => f(Math.abs(y)); })();
/** Height of the crease between the case's top and its flank, at |y|. [R] */
export const creaseZ = (() => { const f = curve([[0, 6.08], [3, 6.05], [5.5, 5.93], [8, 5.72], [10.5, 5.5], [13, 5.32], [15.2, 5.1], [17.5, 4.73], [18.6, 4.5], [19.8, 4.18], [21, 3.8], [22, 3.25], [22.7, 2.75]]); return (y) => f(Math.abs(y)); })();
/** The flank's lower edge at |y|: level, hollowed out before the lug, then hanging at its tip. [R] on the 6 o'clock side */
export const flankLowZ = (() => { const f = curve([[0, 0], [6, 0.05], [10, 0.4], [13, 0.68], [15.2, 0.78], [17.5, 0.74], [18.6, 0.6], [19.8, 0.35], [21, -0.1], [22, -0.5], [22.7, -0.85]]); return (y) => f(Math.abs(y)); })();
/** The lug's underside along its inner side (x = lugIn), at |y| from 14 on: it slopes down and in from flankLowZ. [R], about 0.3 */
export const lugLowZ = (() => { const f = curve([[14, -0.6], [16.5, -0.95], [19, -1.1], [21.3, -1.25], [22.1, -1.15], [22.7, -0.9]]); return (y) => f(Math.abs(y)); })();
/** How much the top rises for each mm in from the crease, at |y|. [R] from the lug's inner edge */
const deckK = curve([[0, 0.06], [6, 0.1], [10, 0.17], [13, 0.23], [16, 0.25], [21, 0.27], [22.7, 0.2]]);
/** The bezel's lower edge, at a point of its outline. */
export const bezelTop = (x, y) => D.bezTop0 - D.bezCone * (Math.hypot(x, y) - D.bezX);
export const bezelFoot = (x, y) => bezelTop(x, y) - D.wall;
/** The case's top face, at a point outside the bezel: a slope up from the crease, no higher than the bezel's foot. */
export const deckZ = (x, y) => {
  const a = Math.abs(y), up = creaseZ(a) + deckK(a) * Math.max(0, caseHalf(Math.min(a, 21.7)) - Math.abs(x)), foot = bezelFoot(x, y), d = up - foot;
  return d < -0.15 ? up : d > 0.15 ? foot : foot - (0.15 - d) ** 2 / 0.6;     // eased where the two meet
};
/** The bezel's outline, a quarter from 3 o'clock to 12, [x, y]. [R] front picture */
export const BEZEL_Q = [[18.6, 0], [18.6, 4], [18.6, 8], [18.45, 9.6], [18.0, 11.2], [17.25, 12.75], [16.25, 14.0], [15.08, 15.08], [13.9, 16.0], [12.6, 16.8], [11.1, 17.5], [9.5, 17.97], [8, 18.17], [4, 18.2], [0, 18.2]];
/** The case's outline, a quarter from 3 o'clock to a lug's inner corner. [R] */
export const CASE_Q = [[19.5, 0], [19.5, 4], [19.5, 8], [19.2, 9.4], [18.75, 10.8], [18.15, 12.3], [17.45, 13.8], [16.7, 15.3], [15.9, 16.8], [15.1, 18.3], [14.3, 19.8], [13.75, 20.8], [13.2, 21.7], [12.6, 22.15], [11.8, 22.45], [11.1, 22.62], [10.4, 22.7]];
/** A quarter's points as a smooth line: n points, evenly spaced, each { x, y, nx, ny, s } with its normal outward and the length so far. */
export function smoothQuarter(Q, n = 60, passes = 6) {
  const at = (P, s) => { let i = 0; while (i < P.length - 2 && s > P[i + 1][2]) i++; const a = P[i], b = P[i + 1], t = (s - a[2]) / (b[2] - a[2]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const run = (P) => { let s = 0; return P.map((p, i) => { if (i) s += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); return [p[0], p[1], s]; }); };
  let P = run(Q), M = 240;
  P = run(Array.from({ length: M + 1 }, (_, i) => at(P, P[P.length - 1][2] * i / M)));
  for (let k = 0; k < passes * 8; k++) P = run(P.map((p, i) => (i && i < M ? [(P[i - 1][0] + 2 * p[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * p[1] + P[i + 1][1]) / 4] : p)));
  const L = P[M][2];
  return Array.from({ length: n + 1 }, (_, i) => {
    const s = L * i / n, a = at(P, Math.max(0, s - 0.15)), b = at(P, Math.min(L, s + 0.15)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), [x, y] = at(P, s);
    return { x, y, nx: (b[1] - a[1]) / l, ny: -(b[0] - a[0]) / l, s };
  });
}
/** Four quarters of a closed outline (the bezel's), 4n points anticlockwise from 3 o'clock. */
export function ringOf(Q, n = 60, passes = 6) {
  const q = smoothQuarter(Q, n, passes), L = q[n].s, out = [];
  for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) {
    const p = k % 2 ? q[n - i] : q[i], sx = k === 1 || k === 2 ? -1 : 1, sy = k > 1 ? -1 : 1;
    out.push({ x: sx * p.x, y: sy * p.y, nx: sx * p.nx, ny: sy * p.ny, s: k * L + (k % 2 ? L - p.s : p.s) });
  }
  return out;
}
/** The crystal's outer and inner dome: height at r. */
const dome = (top, edge, R) => { const h = top - edge, S = (R * R + h * h) / (2 * h); return (r) => top - S + Math.sqrt(S * S - r * r); };
const crown = dome(D.glassZ, D.glassEdgeZ + D.shoulderZ, D.glassTopR);
/** The shoulder: a quarter round, wider than it is high, that the crown stands on. */
export const glassZ = (r) => crown(r) - D.shoulderZ * (1 - Math.sqrt(1 - Math.max(0, 1 - (D.glassTopR - r) / D.shoulderR) ** 2));
export const glassInZ = (r) => crown(r) - D.glassThick;
/** The dial's face at r: flat, the ring sunk, then the bowl. */
export const dialZ = (r) => (r <= D.bowlR ? D.dialZ - (r > D.ring0 && r < D.ring1 ? D.ringDrop : 0)
  : D.dialZ + (D.bowlZ - D.dialZ) * (1 - Math.sqrt(Math.max(0, 1 - Math.min(1, (r - D.bowlR) / (D.dialR - D.bowlR)) ** 2))));
/** The kind side of the lug: where a band's top runs between the lugs (just under their inner edge). */
export const lugTopZ = (y) => deckZ(D.lugIn, y);

/** Everything the parts rely on. Returns a list of failures. */
export function checkDims(d = D) {
  const bad = [], need = (ok, t) => { if (!ok) bad.push(t); }, near = (a, b, e, t) => need(Math.abs(a - b) <= e, `${t}: ${a.toFixed(2)}, not ${b}`);
  near(2 * d.halfX, d.wide, 0.02, 'case width');
  near(d.halfX + d.crownX1, d.withCrown, 0.02, 'width with the crown');
  near(2 * d.lugY, d.tipToTip, 0.02, 'lug tip to lug tip');
  near(d.glassZ - d.backZ, d.thick, 0.02, 'thickness');
  near(d.mvZ1 - d.mvZ0, 3.7, 0.02, 'movement thickness');
  const up = (names) => names.reduce((a, b) => { need(d[a] < d[b], `${a} (${d[a]}) is not under ${b} (${d[b]})`); return b; });
  up(['backZ', 'plateZ', 'backGlassIn', 'mvZ0', 'mvZ1', 'dialZ', 'hourZ', 'minZ', 'secZ', 'pivotZ', 'glassZ']);
  up(['min0', 'min1', 'ring0', 'bar0', 'bar1', 'ring1', 'num0', 'num1', 'bowlR', 'dialR', 'glassTopR', 'glassR', 'bevelIn', 'bevelOut', 'bezY', 'bezX', 'halfX']);
  need(d.dialZ - d.dialThick > d.mvZ1 + 0.1, 'the dial lies on the movement');
  need(d.hourZ - d.dialZ - d.numUp > 0.1, 'the hour hand touches the numerals\' height');
  need(d.minZ - d.hourZ - d.handT > 0.1, 'the minute hand touches the hour hand');
  need(d.secZ - d.minZ - d.handT > 0.1, 'the seconds hand touches the minute hand');
  const g = (r) => glassInZ(r);
  need(g(d.pivotR) - d.pivotZ > 0.2, 'the crystal touches the pivot');
  need(g(d.minL) - d.minZ - d.handT > 0.2, 'the crystal touches the minute hand');
  need(g(d.secL) - d.secZ - d.secT > 0.2, 'the crystal touches the seconds hand');
  need(g(d.dialR) > d.bowlZ - 0.05, `the crystal (${g(d.dialR).toFixed(2)}) lies on the dial's rim (${d.bowlZ})`);
  need(d.crownZ - d.crownR > flankLowZ(0) - 0.75 && d.crownZ + d.crownR < creaseZ(0), 'the crown stands off the flank');
  need(d.windowR > d.mvR, 'the window is smaller than the rotor');
  for (const [x, y] of BEZEL_Q) need(Math.abs(y) > 17.5 || caseHalf(y) - x > 0.5, `the bezel hangs over the case at y ${y}`);
  for (let y = 0; y <= 22.6; y += 0.5) { need(creaseZ(y) - flankLowZ(y) > 3, `the flank is thin at y ${y}`); need(creaseZ(y) <= creaseZ(Math.max(0, y - 0.5)) + 1e-9, `the crease climbs at y ${y}`); }
  for (const p of smoothQuarter(BEZEL_Q, 40)) { const z = deckZ(p.x, p.y); need(z <= bezelFoot(p.x, p.y) + 0.02 && z > bezelFoot(p.x, p.y) - 0.45, `the bezel's foot is ${(bezelFoot(p.x, p.y) - z).toFixed(2)} off the case at (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`); }
  return bad;
}
