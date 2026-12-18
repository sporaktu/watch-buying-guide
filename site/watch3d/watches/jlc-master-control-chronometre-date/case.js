// The head's steel and glass: the barrel-shaped mid-case with its two broad shoulders and the notch in each end, the
// round polished bezel, the flat sapphire with the sloping rehaut and the dark seat under its edge, and the crown.
//
// The mid-case has no lugs. Each quarter of it is built from ONE plan outline (dims.js, caseEdgeX) and the same list
// of stations along it, so every surface shares its edge points with its neighbours: the brushed top and underside are
// height fields cut to the outline, the flank is the outline swept upright with its own true normals, and the polished
// bevels are strips of their own between them, so the lines between brushed and polished are crisp and closed.
// The end of the case leans (dims.js, caseEnd): the last station of every surface lies in that plane, where the first
// outer link butts against it. The notch for the first centre link is cut right through the end.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D, caseTopAt, caseTopSlope, caseUnderAt, caseEdgeX, caseEnd } from './dims.js';
import { emblemOutline } from './emblem.js';

// --- Figures of this file's own ---------------------------------------------------------------------------------
const JOIN_Y = 9.5;            // dims.js: the outline is the 38 mm circle to here
const STEP = 0.2;              // spacing of the stations along the case
const TOP_IN_R = D.bezelFootR - 0.3;   // the brushed top is carried this far in under the bezel's foot
const UNDER_IN_R = D.backR - 0.4;      // the underside reaches in over the edge of the case back
const BORE_R = D.backR - 0.2;  // the dark bore that closes the inside of the case
// The case's own figure: dims.js gives one bevel, 0.3. Both side pictures show it growing towards the ends of the case (to nearly 1 mm
// on JLC's own), and the first link carries on from it with band.js's edgeBevel, 0.45. Here it grows from caseBevel
// at the round part to END_BEVEL at the end, so the bright line runs on into the link's.
const END_BEVEL = 0.45;
// The bevel is that wide seen from the front and falls this share of its width: shallower than 45 degrees, so that it
// faces the light from the front and reads as the bright line every picture shows.
const BEVEL_DROP = 0.55;
// The case's own figure, estimated: the side pictures show a second polished bevel along the flank's lower edge, as wide as the upper one at the
// crown. dims.js has none. With it the brushed flank is 3.29 high (measured 3.0 to 3.3).
const UNDER_BEVEL = 0.25;
// The notch. JLC's front picture (73 px/mm) shows what Hodinkee calls "a facet cut into the case": across the back of
// the notch a polished facet slopes down from a straight ridge to the notch's wall, and at each side it runs on past
// the notch into the shoulder as a pointed tip, as the bracelet's prisms do into the outer links. A narrow polished
// chamfer runs from each tip along the notch's side wall to the end of the case.
// The case's own figures; none of these is in dims.js. Measured on the front picture: ridge 18.3 to 18.45 from the centre, tips 7.2 from
// the centre line, side chamfer 0.4 to 0.5 wide. The drop is an estimate.
const RIDGE_Y = 18.4;          // the facet's ridge, level with the shoulder's top there
const TIP_X = D.notchHalfX + 2.0;      // how far each tip reaches
const NOTCH_CHAMFER = 0.45;    // the side chamfer, in plan...
const NOTCH_DROP = END_BEVEL * BEVEL_DROP;  // ...and how far the facet and the chamfers reach down the notch's walls
// The bezel, by eye from the pictures: an upright foot, a hollow ramp to the waist, an upright band 1.05 high (the
// side pictures' bright band, 1.06) with a small round onto a broad flat top. JLC's front picture shows the top near-white right across, which only a top that
// faces the eye gives; a top rounded over half its width read as a grey band beside a narrow pale ring.
const BEZEL = { foot: 0.1, hollow: 0.12, roundR: 0.25, lip: 0.08, skirtZ: 1.9 };
const SEGS = 360;              // round the bezel and the crystal: fine enough that a highlight does not bead along the segments
// The crown, measured on JLC's front picture (the crown at 72.7 px/mm) and its side picture. dims.js has the fluted
// body from crownX0 to crownX1 and 22 flutes; the rest is this file's.
// The case's own figures, measured: both side pictures show a
// plain polished cap 4.6 across with a domed polished face 4.3 across inside a fine groove, and the emblem 3.4 wide,
// SUNK into that face with a frosted floor, its two halves (the J and the L) parted by a fine polished ridge.
const CROWN = {
  tubeR: 1.45,                 // the stem that shows between the flank and the crown; small enough to stay inside the flank
  backR: 2.35,                 // the body's inner face is flat to here, then a chamfer out to the flutes
  flute0: 0.3, flute1: 1.52,   // the flutes are at full height between these (mm out from crownX0)
  capZ: 1.78, capR: 2.3,       // the plain cap starts here, at this radius
  capRound: 0.2,               // the round between the cap's side and the face
  faceR: 2.08,                 // the face inside the groove
  grooveDepth: 0.2, grooveShare: 0.8,   // each flute: a rounded groove this deep and this share of the pitch; the rest a land
  emblemW: 3.4, emblemDepth: 0.1, emblemLine: 0.1,
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/** Points of part of an ellipse about (cr, cz), from angle a0 to a1; without the first. */
function sweep(cr, cz, ar, az, a0, a1, n) {
  const out = [];
  for (let k = 1; k <= n; k++) { const a = a0 + (a1 - a0) * (k / n); out.push([cr + ar * Math.cos(a), cz + az * Math.sin(a)]); }
  return out;
}

/** Points from a to b, without a. */
function line(a, b, n) {
  const out = [];
  for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * (k / n), a[1] + (b[1] - a[1]) * (k / n)]);
  return out;
}

// --- The plan outline ----------------------------------------------------------------------------------------------
// dims.js draws the outline past the circle as a spline through measured points; its slope wavers a little, which
// the polished bevel would show as ripples. Here the same curve is fitted (least squares) by one quartic that leaves
// the circle at JOIN_Y with the circle's own slope (the Resolute's way). `fitMiss` is the most it differs from dims.js.
let fitMiss = 0;
const planFit = (() => {
  const y0 = JOIN_Y, x0 = Math.sqrt(D.caseR * D.caseR - y0 * y0), s0 = -y0 / x0, span = D.caseEndY - y0;
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], B = [0, 0, 0];
  for (let y = y0 + 0.25; y <= D.caseEndY + 1e-9; y += 0.25) {
    const t = y - y0, u = t / span, f = [u * u, u * u * u, u * u * u * u], r = caseEdgeX(y) - (x0 + s0 * t);
    for (let i = 0; i < 3; i++) { B[i] += f[i] * r; for (let j = 0; j < 3; j++) A[i][j] += f[i] * f[j]; }
  }
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
    + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const d = det(A), c = [0, 1, 2].map(k => det(A.map((row, i) => row.map((v, j) => (j === k ? B[i] : v)))) / d);
  const fit = (y) => { const t = y - y0, u = t / span; return x0 + s0 * t + u * u * (c[0] + u * (c[1] + u * c[2])); };
  for (let y = y0; y <= D.caseEndY + 1e-9; y += 0.1) fitMiss = Math.max(fitMiss, Math.abs(fit(y) - caseEdgeX(y)));
  return fit;
})();
/** The outline's half-width at |y| (it runs on past the end along the same curve). */
function planX(y) {
  const a = Math.abs(y);
  return a <= JOIN_Y ? Math.sqrt(D.caseR * D.caseR - a * a) : planFit(a);
}
/** Its slope dx/d|y|. */
const planSlope = (y) => { const a = Math.abs(y), h = 0.01; return (planX(a + h) - planX(Math.max(0, a - h))) / (a < h ? a + h : 2 * h); };
/** How much of the outline's outward normal points along x: a bevel b wide is b / planNx inside the outline along x. */
const planNx = (y) => 1 / Math.hypot(1, planSlope(y));

// Length along the outline from 3 o'clock, and along the top of the case from its middle: the brushed grain's U on the
// flank and on the shoulders, so that neither is stretched.
const tableOf = (step) => { const t = [0]; for (let i = 1; i <= 230; i++) t.push(t[i - 1] + 0.1 * step(i * 0.1 - 0.05)); return t; };
const read = (t, y) => { const a = Math.min(22.99, Math.abs(y)) * 10, i = Math.floor(a); return Math.sign(y) * (t[i] + (t[i + 1] - t[i]) * (a - i)); };
const OUTLINE_LEN = tableOf((y) => Math.hypot(1, planSlope(y))), TOP_LEN = tableOf((y) => Math.hypot(1, caseTopSlope(y)));
const alongOutline = (y) => read(OUTLINE_LEN, y), alongTop = (y) => read(TOP_LEN, y);

/** The polished bevel's width at |y|. */
const bevelAt = (y) => D.caseBevel + (END_BEVEL - D.caseBevel) * smooth((Math.abs(y) - JOIN_Y) / (D.caseEndY - JOIN_Y));
const underSlope = (y) => (caseUnderAt(Math.abs(y) + 0.005) - caseUnderAt(Math.abs(y) - 0.005)) / 0.01;

// --- The end of the case -------------------------------------------------------------------------------------------
// A plane square to the top's slope (dims.js). Each edge that runs along the case (the top's, the flank's upper and
// lower, the underside's) ends in it at its own height, so each has its own y there; from underY on, the stations are
// spread evenly towards that end.
const END = caseEnd();
const endY = (z) => END.top[0] - (END.top[1] - z) * END.normal[0] / END.normal[1];
const END_Y1 = endY(END.top[1] - END_BEVEL * BEVEL_DROP);                 // the flank's upper edge
const END_Y2 = (() => { let y = END.under[0]; for (let i = 0; i < 40; i++) y = endY(caseUnderAt(y) + UNDER_BEVEL); return y; })();   // its lower edge
const END_Y3 = END.under[0];                                 // the underside's edge
const spread = (yEnd, from = D.underY) => (y) => (y <= from ? y : from + (y - from) * (yEnd - from) / (D.caseEndY - from));
const spreadBack = (yEnd, from = D.underY) => (y) => (y <= from ? y : from + (y - from) * (D.caseEndY - from) / (yEnd - from));
const toY1 = spread(END_Y1), toY2 = spread(END_Y2), toY3 = spread(END_Y3);

/** The stations along one quarter of the case, from 3 o'clock to the end: even, with the places where a boundary turns. */
function stations() {
  const marks = [TOP_IN_R, RIDGE_Y, D.notchY, D.shoulderY, spreadBack(END_Y3)(D.notchY), spreadBack(END_Y3)(UNDER_IN_R), D.caseEndY];
  const out = [];
  for (let y = 0; y < D.caseEndY - STEP / 2; y += STEP) if (!marks.some(m => Math.abs(m - y) < STEP * 0.3)) out.push(y);
  for (const m of marks) if (m > 0 && m <= D.caseEndY && !out.some(y => Math.abs(y - m) < 1e-9)) out.push(m);
  return out.sort((a, b) => a - b);
}

// --- Surfaces ------------------------------------------------------------------------------------------------------
/** A surface from rows of points [x, y, z]; uv(p, out) gives each point's texture coordinate. */
function sheet(rows, uv) {
  return gridGeo(rows.length, rows[0].length, (i, j, out) => { const p = rows[i][j]; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
    (i, j, out) => { if (uv) uv(rows[i][j], out); else { out[0] = 0; out[1] = 0; } });
}

/** Flat triangles, each a list of three points. */
function flatTris(list) {
  const P = [], idx = [];
  for (const t of list) for (const p of t) { idx.push(P.length / 3); P.push(p[0], p[1], p[2]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Turn a surface to face the way it should, whichever quarter it was built for: ref(x, y, z, out) is any direction on
 * its outer side. Triangles wound the other way are rewound. normal(x, y, z, out), when given, is the surface's true
 * normal and replaces the one found from the grid; otherwise the grid's is kept and only turned.
 */
function face(g, ref, normal = null) {
  const P = g.attributes.position, N = g.attributes.normal, I = g.index.array, r = [0, 0, 0];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let k = 0; k < I.length; k += 3) {
    a.fromBufferAttribute(P, I[k]); b.fromBufferAttribute(P, I[k + 1]); c.fromBufferAttribute(P, I[k + 2]);
    n.subVectors(b, a).cross(c.clone().sub(a));
    ref((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3, r);
    if (n.x * r[0] + n.y * r[1] + n.z * r[2] < 0) { const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; }
  }
  for (let k = 0; k < P.count; k++) {
    if (normal) { normal(P.getX(k), P.getY(k), P.getZ(k), r); N.setXYZ(k, r[0], r[1], r[2]); continue; }
    ref(P.getX(k), P.getY(k), P.getZ(k), r);
    if (N.getX(k) * r[0] + N.getY(k) * r[1] + N.getZ(k) * r[2] < 0) N.setXYZ(k, -N.getX(k), -N.getY(k), -N.getZ(k));
  }
  return g;
}

const UP = (x, y, z, out) => { out[0] = 0; out[1] = 0; out[2] = 1; };
const DOWN = (x, y, z, out) => { out[0] = 0; out[1] = 0; out[2] = -1; };
const OUT = (x, y, z, out) => { out[0] = x; out[1] = y * 0.3; out[2] = 0; };
const topNormal = (x, y, z, out) => { const s = caseTopSlope(y) * Math.sign(y), l = Math.hypot(1, s); out[0] = 0; out[1] = -s / l; out[2] = 1 / l; };
const underNormal = (x, y, z, out) => { const s = underSlope(y) * Math.sign(y), l = Math.hypot(1, s); out[0] = 0; out[1] = s / l; out[2] = -1 / l; };
const flankNormal = (x, y, z, out) => { const s = planSlope(y), l = Math.hypot(1, s); out[0] = Math.sign(x) / l; out[1] = -Math.sign(y) * s / l; out[2] = 0; };

/**
 * One quarter of the mid-case: sx is +1 for the crown's side, sy +1 for the 12 o'clock end. Geometries by finish.
 * Everything is worked out for the quarter with x and y positive and then set in its place.
 */
function quarter(sx, sy, S) {
  const at = (p) => [sx * p[0], sy * p[1], p[2]];
  const xN = D.notchHalfX, yN = D.notchY, yE = D.caseEndY;
  const zRidge = caseTopAt(RIDGE_Y), zWall = caseTopAt(yN) - NOTCH_DROP;   // the facet: from its ridge down to the notch's back wall
  const facetZ = (y) => zRidge + (zWall - zRidge) * (y - RIDGE_Y) / (yN - RIDGE_Y);

  // The four edges that run along the case, at each station.
  const edge = S.map((y) => {
    const b = bevelAt(y), y1 = toY1(y), y2 = toY2(y), y3 = toY3(y);
    return {
      y,
      a: [planX(y) - b / planNx(y), y, caseTopAt(y)],                       // the brushed top's edge
      b: [planX(y1), y1, caseTopAt(y) - b * BEVEL_DROP],                                 // the flank's upper edge
      c: [planX(y2), y2, caseUnderAt(y2) + UNDER_BEVEL],                    // its lower edge
      d: [planX(y3) - UNDER_BEVEL / planNx(y3), y3, caseUnderAt(y3)],       // the underside's edge
    };
  });
  const last = edge[edge.length - 1];

  // Where the brushed top stops on its inner side: under the bezel's foot; at the middle line between the bezel and
  // the facet's ridge; then along the tip's edge and the notch's chamfer.
  const topIn = (y) => (y < TOP_IN_R ? Math.sqrt(TOP_IN_R * TOP_IN_R - y * y) : y < RIDGE_Y ? 0
    : y < yN ? TIP_X - (TIP_X - xN - NOTCH_CHAMFER) * (y - RIDGE_Y) / (yN - RIDGE_Y) : xN + NOTCH_CHAMFER);
  const across = (x0, p, z, K) => Array.from({ length: K }, (_, k) => (k === K - 1 ? at(p) : at([x0 + (p[0] - x0) * (k / (K - 1)), p[1], z])));
  const topRows = [];
  for (const e of edge) {
    if (e.y === RIDGE_Y) topRows.push(across(0, e.a, e.a[2], 10));   // the ridge itself, from the middle line
    topRows.push(across(topIn(e.y), e.a, e.a[2], 10));
  }
  const top = face(sheet(topRows, (p, out) => { out[0] = alongTop(p[1]) / BRUSH_TILE; out[1] = p[0] / BRUSH_TILE; }), UP, topNormal);

  // The underside: in to the edge of the case back, across the middle between the back and the notch, and beside the notch.
  const underRows = [];
  for (const e of edge) {
    const y = e.d[1], z = e.d[2];
    if (y < UNDER_IN_R - 1e-9) underRows.push(across(Math.sqrt(UNDER_IN_R * UNDER_IN_R - y * y), e.d, z, 7));
    else if (y < yN - 1e-9) underRows.push(across(0, e.d, z, 7));
    else { if (Math.abs(y - yN) < 1e-9) underRows.push(across(0, e.d, z, 7)); underRows.push(across(xN, e.d, z, 7)); }
  }
  // Past underY the underside falls below z = 0, where the case back's flat ends: a short wall stands on the
  // underside's inner edge there and runs up into the case, so nothing shows between the two.
  const lipRows = edge.filter(e => e.d[1] < UNDER_IN_R - 1e-9 && e.d[1] >= D.underY - STEP).map((e) => {
    const y = e.d[1], x = Math.sqrt(UNDER_IN_R * UNDER_IN_R - y * y);
    return [at([x, y, e.d[2]]), at([x, y, 0.2])];
  });
  const lip = face(sheet(lipRows), (x, y, z, out) => { out[0] = -x; out[1] = -y; out[2] = 0; });
  const under = face(sheet(underRows, (p, out) => { out[0] = p[1] / BRUSH_TILE; out[1] = p[0] / BRUSH_TILE; }), DOWN, underNormal);

  // The flank: upright, the outline's own normal at every point, grain along the case.
  const V = 5;
  const flankRows = edge.map((e) => Array.from({ length: V }, (_, j) => {
    const v = j / (V - 1), y = e.c[1] + (e.b[1] - e.c[1]) * v;
    return j === 0 ? at(e.c) : j === V - 1 ? at(e.b) : at([planX(y), y, e.c[2] + (e.b[2] - e.c[2]) * v]);
  }));
  const flank = face(sheet(flankRows, (p, out) => { out[0] = Math.sign(p[0]) * alongOutline(p[1]) / BRUSH_TILE; out[1] = p[2] / BRUSH_TILE; }), OUT, flankNormal);

  // The two polished bevels, each a strip of its own.
  const bevel = face(sheet(edge.map(e => [at(e.b), at(e.a)])), OUT);
  const underBevel = face(sheet(edge.map(e => [at(e.d), at(e.c)])), OUT);

  // The notch's side wall and its chamfer end in the end plane too.
  const fromN = edge.filter(e => e.y >= yN), toWall = spread(END_Y1, yN), toFoot = spread(END_Y3, yN);
  const wallTop = (e) => [xN, toWall(e.y), caseTopAt(e.y) - NOTCH_DROP];
  const wallFoot = (e) => { const y = toFoot(e.y); return [xN, y, caseUnderAt(y)]; };
  const sideWall = face(sheet(fromN.map(e => [at(wallFoot(e)), at(wallTop(e))])), (x, y, z, out) => { out[0] = -sx; out[1] = 0; out[2] = 0; });
  const backWall = face(sheet([[at([0, yN, caseUnderAt(yN)]), at([0, yN, zWall])], [at([xN, yN, caseUnderAt(yN)]), at([xN, yN, zWall])]]),
    (x, y, z, out) => { out[0] = 0; out[1] = sy; out[2] = 0; });

  // The facet across the back of the notch with its tip, the tip's other face, and the chamfer along the side wall.
  const facet = face(flatTris([
    [at([0, RIDGE_Y, zRidge]), at([xN, RIDGE_Y, zRidge]), at([xN, yN, zWall])],
    [at([0, RIDGE_Y, zRidge]), at([xN, yN, zWall]), at([0, yN, zWall])],
    [at([xN, RIDGE_Y, zRidge]), at([TIP_X, RIDGE_Y, zRidge]), at([xN, yN, zWall])],
  ]), UP);
  const tipRows = edge.filter(e => e.y >= RIDGE_Y && e.y <= yN).map((e) => {
    const t = (e.y - RIDGE_Y) / (yN - RIDGE_Y);
    return [at([TIP_X - (TIP_X - xN) * t, e.y, facetZ(e.y)]), at([topIn(e.y), e.y, e.a[2]])];
  });
  const tip = face(sheet(tipRows), UP);
  const chamfer = face(sheet(fromN.map(e => [at(wallTop(e)), at([xN + NOTCH_CHAMFER, e.y, e.a[2]])])), UP);

  // The end face, between the notch and the flank: one plane.
  const endFace = face(sheet([
    [at([xN + NOTCH_CHAMFER, yE, last.a[2]]), at(last.a)],
    [at(wallTop(last)), at(last.b)],
    [at([xN, last.c[1], last.c[2]]), at(last.c)],
    [at(wallFoot(last)), at(last.d)],
  ], (p, out) => { out[0] = p[0] / BRUSH_TILE; out[1] = p[2] / BRUSH_TILE; }), (x, y, z, out) => { out[0] = 0; out[1] = sy; out[2] = 0; });

  return { top, under, flank, polished: [bevel, underBevel, facet, tip, chamfer], satin: [endFace, lip], notch: [sideWall, backWall] };
}

function body(M, F, report) {
  const S = stations(), Q = [];
  for (const sx of [1, -1]) for (const sy of [1, -1]) Q.push(quarter(sx, sy, S));
  // The dark bore that closes the inside of the case from the underside up to the dial, and its ceiling under the
  // dial's edge. (Nothing lies across the middle: the date disc and the movement are there.)
  const zc = D.dialZ - 0.2;
  const bore = lathe([[[BORE_R, zc], [BORE_R, 0]], [[BORE_R, zc], [D.rehautR0 - 0.2, zc]]], { segs: 96 });

  report.caseBody = {
    outlineFitMiss: +fitMiss.toFixed(3), stations: S.length, flankHeight: +(D.caseTop - D.caseBevel * BEVEL_DROP - UNDER_BEVEL).toFixed(2),
    endFlankTopY: +END_Y1.toFixed(2), endUndersideY: +END_Y3.toFixed(2), facetRidgeZ: +caseTopAt(RIDGE_Y).toFixed(2),
  };
  if (fitMiss > 0.1) report.warnings.push(`case: the smoothed outline is ${fitMiss.toFixed(2)} mm from dims.js at its worst`);
  if (!(END_Y3 > D.notchY + 0.05)) report.warnings.push('case: the end face meets the underside inside the notch\'s back wall');
  if (!(RIDGE_Y > Math.sqrt(D.bezelFootR ** 2 - TIP_X ** 2) + 0.2 && RIDGE_Y < D.notchY - 0.3)) report.warnings.push('case: the notch\'s facet does not lie between the bezel and the notch');
  if (!(caseTopAt(D.bezelFootR) - 0.2 > BEZEL.skirtZ)) report.warnings.push('case: the bezel\'s skirt does not reach down to the shoulders at 12 and 6');
  return [
    part(merge(Q.map(q => q.flank)), M.brushed, 'case flanks'),
    part(merge(Q.map(q => q.top)), M.brushed, 'case shoulders'),
    part(merge(Q.map(q => q.under)), M.brushed, 'case underside'),
    part(merge(Q.flatMap(q => q.polished)), M.polished, 'case bevels and notch facets'),
    part(merge(Q.flatMap(q => q.satin)), M.satin, 'case ends'),
    part(merge(Q.flatMap(q => q.notch)), F.shadow, 'notch walls'),
    part(bore, M.dark, 'case inside', { cast: false }),
  ];
}

/**
 * The bezel: one polished ring. Its upright foot stands on the case's top and runs on down as a skirt, which shows
 * at 12 and at 6 where the shoulders have fallen away under it (dims.js); then the hollow ramp to the waist, the
 * upright band rounded over to the top, and the inner wall down beside the crystal.
 */
function bezel(M) {
  const Rf = D.bezelFootR, Rw = D.bezelWaistR, Ri = D.bezelInnerR, zw = D.bezelWaistZ, zt = D.bezelTop, B = BEZEL;
  const z0 = D.caseTop + B.foot;
  const skirt = [[Rf, B.skirtZ], [Rf, D.caseTop - 0.2], [Rf, z0]];
  const ramp = [[Rf, z0]];
  for (let k = 1; k <= 8; k++) {
    const t = k / 8, h = B.hollow * Math.sin(Math.PI * t), l = Math.hypot(Rf - Rw, zw - z0);
    ramp.push([Rf + (Rw - Rf) * t - h * (zw - z0) / l, z0 + (zw - z0) * t - h * (Rf - Rw) / l]);
  }
  const zs = zt, zr = zs - B.roundR, cr = Rw - B.roundR;
  const upper = [[Rw, zw], [Rw, zr], ...sweep(cr, zr, B.roundR, B.roundR, 0, Math.PI / 2, 10), ...line([cr, zs], [Ri + B.lip, zt], 4),
    ...sweep(Ri + B.lip, zt - B.lip, B.lip, B.lip, Math.PI / 2, Math.PI, 6), ...line([Ri, zt - B.lip], [Ri, D.rehautZ - 0.25], 2)];
  return part(lathe([skirt, ramp, upper], { segs: SEGS }), M.polished, 'bezel');
}

// The kit's glass only adds reflections, so against a pale page the crystal's proud edge cannot be seen. This gives
// the glass a faint body (the Resolute's): a grey-blue tint, `floor` of it on the upright edge whatever the angle and
// `gain` of it where a surface turns away from the eye, none where it faces it, so the dial is not veiled.
function glassBody(floor, gain) {
  return new THREE.ShaderMaterial({
    name: 'glassBody',
    uniforms: { tint: { value: new THREE.Color(0x76838c) }, floor: { value: floor }, gain: { value: gain } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vUp;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; vUp = normal.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; uniform float floor; uniform float gain; varying vec3 vN; varying vec3 vV; varying float vUp;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float wall = 1.0 - clamp(vUp * vUp, 0.0, 1.0);
        gl_FragColor = vec4(tint, floor * wall * wall + gain * f * f * f);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
}

/**
 * The flat sapphire, 0.7 proud of the bezel: its outside (edge, chamfer, top) and its underside as the kit's two
 * reflecting shells, and the edge and chamfer again as the glass's faint body.
 */
function crystal(M) {
  const R = D.glassR - 0.02, c = D.glassChamfer, zt = D.glassTop;   // just inside the bezel's inner wall, not on it
  const edge = [[[R, D.glassUnder - 0.05], [R, zt - c]], [[R, zt - c], [R - c, zt]]];
  const flat = [[R - c, zt], ...line([R - c, zt], [0.2, zt], 6), [0, zt]];
  const under = [[0, D.glassUnder], [0.2, D.glassUnder], ...line([0.2, D.glassUnder], [R - 0.03, D.glassUnder], 6)];
  const g = new THREE.Group();
  g.name = 'crystal';
  const opt = { cast: false, receive: false };
  const a = part(lathe([...edge, flat], { segs: SEGS }), M.crystal, 'crystal', opt);
  const b = part(lathe([under], { segs: SEGS / 2 }), M.crystalInner, 'crystal underside', opt);
  const e = part(lathe(edge, { segs: SEGS }), glassBody(0.2, 0.4), 'crystal body', opt);
  a.renderOrder = 20; b.renderOrder = 19; e.renderOrder = 18;
  g.add(a, b, e);
  return g;
}

// The rehaut on the real watch is a mirror that stands at about 60 degrees, and what it shows from the front is the
// dial's edge and minute track turned over: a neutral grey ring with the track's ticks faintly paler in it, a
// near-black line where it meets the dial and lighter steps towards the bezel. This stage has no reflections of the
// dial, so a true mirror there has only the studio's dark floor to show and reads as a wide blue band. The trick,
// stated: the ring is painted instead. Its material is mostly matt and not a metal, so it holds one grey from the
// front and from turned views, and its colour map carries what the mirror would show. A mirror at 60 degrees shows
// the dial point d inside its foot at d / 2 out from the foot, so the fine ticks (dims.js: trackFineR0 to
// trackFineR1, 0.07 wide, the minute's 0.17 wide) land between 0.33 and 0.61 mm out. One minute is painted (four
// ticks) and repeated sixty times round.
const REHAUT = {
  // The paints are darker than the greys wanted: the stage lights a matt grey about 1.3 times brighter in the
  // picture and a little cooler. A warm paint (#706e6a) came out a neutral #8e8e8e from the front, as JLC's front
  // picture has it, but in turned views, where the ring's far side stands wide beside the dial, that read as a
  // beige band. These are a step darker and neutral, so the ring comes out a cool grey nearer to what the mirror
  // shows there, the dial; from the front it is still inside the picture's range (#767676 to #a5a5a7).
  grey: '#66686b', tick: '#737578',      // the ring, and the mirrored ticks only a little lighter
  line: '#2a2b2d', lineTo: 0.07,         // the near-black line at the dial, as a share of the ring's width
  stepAt: 0.7, step: '#7a7c7f', stepTo: 0.79, band: '#6f7174',   // the pale step and the band beyond it, towards the bezel
};
function rehautMaterial() {
  const W = 256, H = 256, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d'), width = D.rehautR1 - D.rehautR0;
  const yOf = (v) => H * (1 - v);   // v = 0 at the dial, at the canvas's bottom
  const bar = (v0, v1, colour, x0 = 0, x1 = W) => { g.fillStyle = colour; g.fillRect(x0, yOf(v1), x1 - x0, yOf(v0) - yOf(v1)); };
  bar(0, 1, REHAUT.grey);
  bar(REHAUT.stepTo, 1, REHAUT.band);
  bar(REHAUT.stepAt, REHAUT.stepTo, REHAUT.step);
  bar(0, REHAUT.lineTo, REHAUT.line);
  const v0 = (D.dialR - D.trackFineR1) / 2 / width, v1 = (D.dialR - D.trackFineR0) / 2 / width;
  const pitch = TAU * 15 / 60;      // one minute along the track, in mm
  for (let k = 0; k < 4; k++) {
    const w = (k === 0 ? 0.17 : 0.07) / pitch * W, x = (k / 4) * W;
    bar(v0, v1, REHAUT.tick, x - w / 2, x + w / 2);
    if (k === 0) bar(v0, v1, REHAUT.tick, W - w / 2, W);   // the minute's tick lies across the seam
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ name: 'rehautPainted', map, metalness: 0, roughness: 0.7, envMapIntensity: 0.6 });
}
// The seat above the ring: a matt dark grey with no blue in it (the kit's dark is a half-metal and picks up the
// studio's colour through the crystal's edge).
const seatMaterial = () => new THREE.MeshStandardMaterial({ name: 'seatGrey', color: 0x3a3a3b, metalness: 0, roughness: 0.85 });

/**
 * Under the crystal's edge: the rehaut, a sloping mirror-like ring from the dial's edge up and out, which from the
 * front shows the minute track again; and the dark seat that closes the gap between its top and the crystal.
 */
function inside(M) {
  // The ring's texture runs once round each minute (u) and from the dial up to the crystal (v).
  const N = 240, V = 6;
  const ring = gridGeo(V, N, (i, j, out) => {
    const t = i / (V - 1), r = D.rehautR0 + (D.rehautR1 - D.rehautR0) * t, phi = TAU * (j / N);
    out[0] = r * Math.cos(phi); out[1] = r * Math.sin(phi); out[2] = D.dialZ + (D.rehautZ - D.dialZ) * t;
  }, (i, j, out) => { out[0] = 60 * j / N; out[1] = i / (V - 1); }, { closedJ: true });
  // The ring is lit as if it lay flat, like the dial beside it, so the key lamp does not make it pale at 6 and dark
  // at 12; for the same reason the bezel's shadow is not drawn on it.
  face(ring, UP, UP);
  const foot = lathe([[[D.rehautR0, D.dialZ], [D.rehautR0, D.dialZ - 0.2]]], { segs: SEGS });
  const seat = lathe([[[D.bezelInnerR + 0.25, D.rehautZ], [D.rehautR1, D.rehautZ]]], { segs: SEGS });
  return [part(ring, rehautMaterial(), 'rehaut', { cast: false, receive: false }), part(foot, M.dark, 'rehaut foot', { cast: false }),
    part(seat, seatMaterial(), 'seat', { cast: false })];
}

// --- Crown ---------------------------------------------------------------------------------------------------------
// One flute of the coin edge: 0 on the land, 1 at the bottom of the rounded groove between two lands.
function fluteCut(phi) {
  const d = Math.abs(((phi * D.crownFlutes / TAU) % 1 + 1) % 1 * 2 - 1);   // 0 in the middle of a groove, 1 in the middle of a land
  return d >= CROWN.grooveShare ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * d / CROWN.grooveShare);
}

/** The two halves of the emblem (the J and the L), each a closed outline, parted by the fine ridge down the stem. */
function emblemHalves() {
  const pts = emblemOutline(CROWN.emblemW, 8), half = [], g = CROWN.emblemLine / 2;
  for (const p of pts) { if (p[0] < -1e-9) break; half.push([Math.max(g, p[0]), p[1]]); }
  return [half, half.map(p => [-p[0], p[1]]).reverse()];
}

/** The emblem sunk in the crown's face: the face with the emblem cut out of it, and the emblem's walls and floor. */
function crownFace(zFace) {
  const halves = emblemHalves(), depth = CROWN.emblemDepth;
  const disc = new THREE.Shape();
  disc.absarc(0, 0, CROWN.faceR, 0, TAU, false);
  for (const h of halves) disc.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1]))));
  const face = new THREE.ShapeGeometry(disc, 48);
  face.translate(0, 0, zFace);
  // The real face is slightly domed. The dome is too shallow to model against the emblem's flat floor, so the face
  // keeps its plane and only its normals lean outwards (7 degrees at the rim), which gives it the dome's gradient.
  const N = face.attributes.normal, P = face.attributes.position;
  for (let k = 0; k < P.count; k++) { const x = P.getX(k) * 0.06, y = P.getY(k) * 0.06, l = Math.hypot(x, y, 1); N.setXYZ(k, x / l, y / l, 1 / l); }
  const sunk = [];
  for (const h of halves) {
    const floor = new THREE.ShapeGeometry(new THREE.Shape(h.map(p => new THREE.Vector2(p[0], p[1]))));
    floor.translate(0, 0, zFace - depth);
    sunk.push(floor);
    // the walls face into the recess: the outline runs anticlockwise, so the inside is on its left
    const P = [], N = [], idx = [];
    for (let i = 0; i < h.length; i++) {
      const a = h[i], b = h[(i + 1) % h.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 1e-6) continue;
      const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, k = P.length / 3;
      P.push(a[0], a[1], zFace, b[0], b[1], zFace, b[0], b[1], zFace - depth, a[0], a[1], zFace - depth);
      for (let j = 0; j < 4; j++) N.push(nx, ny, 0);
      idx.push(k, k + 2, k + 1, k, k + 3, k + 2);
    }
    const walls = new THREE.BufferGeometry();
    walls.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
    walls.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3));
    walls.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
    walls.setIndex(idx);
    sunk.push(walls);
  }
  return { face, sunk: merge(sunk) };
}

/** Crown: built along +Z from crownX0, then laid along +X with the emblem upright when 12 o'clock is up. */
function crown(M, F, report) {
  const C = CROWN, R = D.crownR, len = D.crownX1 - D.crownX0;
  const zFace = len, zCap = len - C.capRound;
  // The blank the flutes are cut in: the flat inner face, a chamfer out to the flutes, the body, a chamfer in to the
  // cap (which the lands end on, slanted), the plain cap, its round, and the rim of the face with a fine groove.
  const run = [[C.tubeR - 0.05, 0], [C.backR, 0], ...line([C.backR, 0], [R, C.flute0], 6), ...line([R, C.flute0], [R, C.flute1], 4),
    ...line([R, C.flute1], [C.capR, C.capZ], 7), ...line([C.capR, C.capZ], [C.capR, zCap], 2),
    ...sweep(C.capR - C.capRound, zCap, C.capRound, C.capRound, 0, Math.PI / 2, 8),
    [C.faceR + 0.06, zFace], [C.faceR + 0.03, zFace - 0.04], [C.faceR - 0.02, zFace - 0.04]];
  const cutR = (phi) => R - C.grooveDepth * fluteCut(phi);
  const barrel = lathe([run], {
    segs: D.crownFlutes * 16,
    mod: (r, z, phi) => [Math.min(r, cutR(phi)), z],
    shade: (r, z, phi) => 1 - 0.45 * fluteCut(phi) * clamp01((r - (R - C.grooveDepth)) / C.grooveDepth),
  });
  // The stem between the flank and the crown, sunk 0.3 into the case.
  const sunkTo = D.caseR - 0.3 - D.crownX0;
  const stem = lathe([[[C.tubeR, sunkTo], [C.tubeR, 0.05]]], { segs: 48 });
  const { face, sunk } = crownFace(zFace);

  const g = new THREE.Group();
  g.name = 'crown';
  // The face is a light satin, which holds its tone as the watch turns (a mirror face went from pale to black); the
  // emblem's floor and walls are a darker matt grey of the crown's own, so the recess reads from straight on as
  // it does in JLC's side picture.
  const recess = new THREE.MeshStandardMaterial({ name: 'crownRecess', color: 0x55585d, metalness: 0.3, roughness: 0.85 });
  g.add(part(barrel, M.polishedAO, 'crown flutes'), part(stem, M.polished, 'crown stem'), part(face, F.frost, 'crown face'),
    part(sunk, recess, 'crown emblem'));
  // The crown's own z lies along the watch's x, and its y (the emblem's top) along the watch's y.
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)));
  g.position.set(D.crownX0, 0, D.crownZ);

  // The emblem must lie inside the face, and the stem inside the flank's height.
  let reach = 0;
  for (const p of emblemOutline(C.emblemW, 8)) reach = Math.max(reach, Math.hypot(p[0], p[1]));
  report.caseCrown = { end: +(D.crownX0 + zFace).toFixed(2), flutes: D.crownFlutes, face: +(2 * C.faceR).toFixed(2), emblemReach: +reach.toFixed(2) };
  if (!(reach < C.faceR - 0.1)) report.warnings.push('case: the crown\'s emblem does not fit its face');
  if (!(D.crownZ - C.tubeR > 0.05 && D.crownZ + C.tubeR < D.caseTop - D.caseBevel * BEVEL_DROP)) report.warnings.push('case: the crown\'s stem hangs out of the flank');
  if (Math.abs(D.crownX0 + zFace - D.crownX1) > 0.01) report.warnings.push('case: the crown does not end at crownX1');
  return g;
}

function check(report, group) {
  let triangles = 0, meshes = 0;
  group.traverse((o) => { if (o.isMesh) { meshes++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  report.case = { triangles: Math.round(triangles), meshes };
  if (triangles > 150000) report.warnings.push(`case: ${Math.round(triangles)} triangles, over its budget of 150000`);
  if (D.glassUnder - D.capZ < 0.3 - 1e-6) report.warnings.push('case: the crystal\'s underside is under 0.3 mm from the hands\' cap');
}

export async function buildCase({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  group.add(...body(M, F, report), bezel(M), ...inside(M), crown(M, F, report), crystal(M));
  check(report, group);
  void renderer; void frozen;
  // The stage frees the meshes; the painted ring's picture is this file's own.
  const dispose = () => group.traverse((o) => { if (o.isMesh && o.material.map && o.material.name === 'rehautPainted') o.material.map.dispose(); });
  return { group, dispose };
}
