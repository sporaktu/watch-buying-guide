// The mid-case with its four lugs, and the crown with its H.
//
// The case is a side profile swept across each side of the watch: along the lug's top, round its end and back underneath.
// The profile's outer line lies on the brushed flank and its inner line on the lug's inner face at x = 11, so the polished
// top grows from nothing beside the crown to the lug's whole width, and the line between brushed and polished is the S that
// q-lug.png shows. Heights and outline come from dims.js.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, lathe, gridGeo, merge, faceted, insetPoly, xform } from '../../kit/geo.js';
import { D, flankX, lugOut, lugTop, lugUnder } from './dims.js';
import { emblem } from './emblem.js';

const IN_X = D.lugGap / 2, FLOOR = D.tipZ - D.tipR;
const EDGE = 0.05;             // [E] the fine round between brushed and polished
const DOME = 0.1;              // [E] how far the lug's top rises over a straight line across it
const COLLAR_R = 19.7;         // [E] the round wall under the bezel, which the lugs' tops run into; it stops at the lugs' inner faces
const UNDER_R = 18.9;          // the underside runs in under the back's edge
const WALL_Y = 16.7;           // the walls between the lugs, inside the end links' inner ends (|y| 16.9)

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const slope = (f, y) => (f(y + 1e-3) - f(y - 1e-3)) / 2e-3;

/**
 * The round of a lug's end in side view for one of its two lines: it touches the line above, the underside and the tip.
 * NOT IN DIMS: tangent to both, its radius comes to 0.89 outside and 1.23 inside; D.tipR (0.8) would leave a corner on top.
 */
function endRound(line, tip) {
  let r = D.tipR, a = Math.PI / 4;
  for (let i = 0; i < 60; i++) {
    const y = tip - r + r * Math.cos(a);
    a = Math.atan2(1, -slope(line, y));
    r += (line(y) - (FLOOR + r + r * Math.sin(a))) * 0.5;
  }
  return { r, a, y: tip - r, z: FLOOR + r, top: tip - r + r * Math.cos(a) };
}
const OUTER = { line: lugOut, ...endRound(lugOut, D.lugTipOuterY) }, INNER = { line: lugTop, ...endRound(lugTop, D.lugTipY) };

/** A point [y, z] of a line's profile with its normal: along the top or underneath at y, or on the end's round at an angle. */
const onLine = (f, y, up) => { const m = slope(f, y), l = Math.hypot(m, 1) * up; return { y, z: f(y), n: [-m / l, 1 / l] }; };
const onRound = (e, a) => ({ y: e.y + e.r * Math.cos(a), z: e.z + e.r * Math.sin(a), n: [Math.cos(a), Math.sin(a)] });
/** The inner line's y beside the outer line's: the same by the bezel, drawn out to the longer inner corner at the tip. */
const beside = (y, yo, yi) => y + (yi - yo) * clamp((y - 16) / (yo - 16)) ** 2;

const BODY = 120, ROUND = 18;
const HALF = Array.from({ length: BODY + 1 }, (_, i) => i / BODY);
const ARC = Array.from({ length: ROUND }, (_, i) => (i + 1) / ROUND);
/** Pairs of points, outer and inner, from the middle of the case out: over the top and round the end; and underneath. */
const TOP = [
  ...HALF.map((s) => { const y = s * OUTER.top; return [onLine(lugOut, y, 1), onLine(lugTop, beside(y, OUTER.top, INNER.top), 1)]; }),
  ...ARC.map(t => [OUTER, INNER].map(e => onRound(e, lerp(e.a, -Math.PI / 2, t)))),
];
const UNDER = HALF.map((s) => { const y = s * OUTER.y; return [onLine(lugUnder, y, -1), onLine(lugUnder, beside(y, OUTER.y, INNER.y), -1)]; });
/** The flank's upper and lower edge, meeting on the tip. */
const TIP = -0.35;                                     // the angle on the end's round where they meet
const SIDE = [
  ...HALF.map(s => [onLine(lugOut, s * OUTER.top, 1), onLine(lugUnder, s * OUTER.y, -1)]),
  ...ARC.map(t => [onRound(OUTER, lerp(OUTER.a, TIP, t)), onRound(OUTER, lerp(-Math.PI / 2, TIP, t))]),
];

const turned = (v) => ({ y: -v.y, z: v.z, n: [-v.n[0], v.n[1]] });
/** Half a list of pairs carried on through the middle of the case to the other lug. */
const whole = (half) => [...half.slice(1).reverse().map(p => p.map(turned)), ...half];

/** The polished surface between a list's two lines, on side s (1 or -1). It stops at radius `stop` round the middle. */
function skin(pairs, s, stop, dome, flip) {
  const cols = 15;
  return gridGeo(pairs.length, cols, (i, j, o) => {
    const [a, b] = pairs[i], x0 = flankX(a.y) - EDGE, reach = Math.sqrt(Math.max(IN_X ** 2, stop ** 2 - a.y ** 2));
    const v = j / (cols - 1) * Math.min(1, (x0 - reach) / (x0 - IN_X)), h = dome * 4 * v * (1 - v);
    o[0] = s * lerp(x0, IN_X, v);
    o[1] = lerp(a.y, b.y, v) + h * lerp(a.n[0], b.n[0], v);
    o[2] = lerp(a.z, b.z, v) + h * lerp(a.n[1], b.n[1], v);
  }, null, { flip: flip !== (s < 0) });
}
/** The fine round along the flank's edge. */
function edge(pairs, s, flip) {
  return gridGeo(pairs.length, 5, (i, j, o) => {
    const a = pairs[i][0], b = j / 4 * Math.PI / 2;
    o[0] = s * (flankX(a.y) - EDGE + EDGE * Math.cos(b)); o[1] = a.y - EDGE * (1 - Math.sin(b)) * a.n[0]; o[2] = a.z - EDGE * (1 - Math.sin(b)) * a.n[1];
  }, null, { flip: flip !== (s < 0) });
}

function flank(s) {
  const rows = whole(SIDE), cols = 9, at = (e) => [e.y - EDGE * e.n[0], e.z - EDGE * e.n[1]];
  const run = [0];
  for (let i = 1; i < rows.length; i++) { const p = rows[i - 1][0].y, q = rows[i][0].y; run.push(run[i - 1] + Math.hypot(q - p, flankX(q) - flankX(p))); }
  const g = gridGeo(rows.length, cols, (i, j, o) => {
    const a = at(rows[i][0]), b = at(rows[i][1]), t = j / (cols - 1);
    o[1] = lerp(a[0], b[0], t); o[2] = lerp(a[1], b[1], t); o[0] = s * flankX(o[1]);
  }, (i, j, o) => { o[0] = run[i] / BRUSH_TILE; o[1] = 4.6 * j / (cols - 1) / BRUSH_TILE; }, { flip: s > 0 });
  // the flank is upright: its normals are the outline's own
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const m = slope(flankX, p.getY(i)), l = Math.hypot(1, m); n.setXYZ(i, s / l, -m / l, 0); }
  return g;
}

/** What faces the end links: the lugs' inner faces, the walls between them and the floor by the back's edge. All polished. */
function inside() {
  const out = [], first = TOP.findIndex(p => p[1].y > 15.4);
  const below = (y) => (y > INNER.y ? onRound(INNER, -Math.acos((y - INNER.y) / INNER.r)) : { y, z: lugUnder(y) });   // the lower edge: the underside, then the end's round
  for (const s of [1, -1]) for (const q of [1, -1]) {
    const rows = [];
    for (let i = first; i <= BODY; i++) rows.push([TOP[i][1], below(TOP[i][1].y)]);
    for (let i = 1; i <= ROUND / 2; i++) { const a = lerp(INNER.a, 0, i / (ROUND / 2)); rows.push([onRound(INNER, a), onRound(INNER, -a)]); }
    out.push(gridGeo(rows.length, 5, (i, j, o) => { const [a, b] = rows[i]; o[0] = s * IN_X; o[1] = q * lerp(a.y, b.y, j / 4); o[2] = lerp(a.z, b.z, j / 4); }, null, { flip: s * q < 0 }));
    const x0 = Math.sqrt(UNDER_R ** 2 - WALL_Y ** 2);
    out.push(gridGeo(8, 4, (i, j, o) => {
      const x = lerp(x0, IN_X + 0.1, i / 7), y = lerp(Math.sqrt(UNDER_R ** 2 - x * x), WALL_Y, j / 3);
      o[0] = s * x; o[1] = q * y; o[2] = lugUnder(y);
    }, null, { flip: s * q > 0 }));
  }
  // between the lugs the end links run up under the bezel. Behind them stands a wall as high as their tops, then a shelf in to
  // the bezel's own round, a wall up from there and a ceiling; the bezel is rounder than the first wall, so its corners stand out
  const w = IN_X + 0.1, top = D.caseTop - 0.01, shelf = lugTop(WALL_Y) - 0.1, back = (x) => Math.min(WALL_Y, Math.sqrt((COLLAR_R - 0.15) ** 2 - x * x));
  // a floor from the first wall out to the back's edge, just under its top: the end links hide it, and without it the case is
  // open there when the compare view takes the bracelet off
  const FLOOR_R = 19.32, FLOOR_Z = 0.17, half = Math.sqrt(FLOOR_R ** 2 - WALL_Y ** 2);
  for (const q of [1, -1]) {
    out.push(gridGeo(49, 2, (i, j, o) => { const x = lerp(-half, half, i / 48); o[0] = x; o[1] = q * (j ? WALL_Y : Math.sqrt(FLOOR_R ** 2 - x * x)); o[2] = FLOOR_Z; }, null, { flip: q > 0 }));
    const line = (x) => [[WALL_Y, lugUnder(WALL_Y)], [WALL_Y, shelf], [back(x), shelf], [back(x), top], [Math.max(back(x), Math.sqrt(18.5 ** 2 - x * x)), top]];
    for (let k = 0; k < 4; k++) out.push(gridGeo(49, 2, (i, j, o) => { const x = lerp(-w, w, i / 48), p = line(x)[k + j]; o[0] = x; o[1] = q * p[0]; o[2] = p[1]; }, null, { flip: q > 0 }));
  }
  return out;
}

// ---- crown, built along +Z (z here is the watch's x) and laid along +X with its own +y left at 12 o'clock ----

const TEETH_X = [20.07, 20.7, 22.2, 22.77];            // [R] z-crown.png, 186 px/mm: chamfer, the teeth's full height, chamfer
const ROOT = 2.55;                                     // [E] the grooves' floor, a little under the collar in front of them (S, Q)
const DEEP = 0.16;                                     // [E] shade on the grooves' floor: on Q they are near black
const TOP_HALF = 7.3 * DEG, FOOT_HALF = 12.8 * DEG;    // [R] half a tooth at its top and at its foot, f-crown.png
const PHASE = 5 * DEG;                                 // [R] F: the groove that faces the dial's side stands this far toward 12
const SHOULDER_R = 2.68, SHOULDER_X = 23.05;           // [R] the smooth collar in front of the teeth, and where its bevel starts
const TUBE_R = 2.3;                                    // [E]
const H_CAP = 2.92;                                    // [R] Q laid flat on the crown's end: 438 px at 150 px/mm

/** White vertex colours, for a part that shares the shaded crown's material. */
function unshaded(g) {
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
  return g;
}

function crownSteel() {
  const heights = [SHOULDER_R, D.crownR, D.crownR, SHOULDER_R], columns = [];
  for (let k = 0; k < D.crownTeeth; k++) for (const c of [-1, -0.5, 0.5, 1]) columns.push([k, c]);
  // after the half turn that lays the crown down, local -x is the dial's side; the teeth stand half a pitch from the groove there
  const teeth = faceted(gridGeo(4, columns.length, (i, j, o) => {
    const [k, c] = columns[j], tip = Math.abs(c) < 1, h = (heights[i] - ROOT) / (D.crownR - ROOT);
    const half = tip ? lerp(FOOT_HALF, TOP_HALF, h) : FOOT_HALF, r = tip ? heights[i] : ROOT;
    const a = Math.PI - PHASE + (k + 0.5) * TAU / D.crownTeeth + Math.sign(c) * half;
    o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = TEETH_X[i];
  }, null, { closedJ: true, flip: true, color: (i, j, o) => { o.fill(Math.abs(columns[j][1]) < 1 ? 1 : DEEP); } }));
  teeth.setIndex([...Array(teeth.attributes.position.count).keys()]);
  const rest = lathe([
    [[TUBE_R, 19.2], [TUBE_R, TEETH_X[0] + 0.05]],
    [[TUBE_R - 0.1, TEETH_X[0]], [SHOULDER_R, TEETH_X[0]]],
    [[SHOULDER_R, TEETH_X[3]], [SHOULDER_R, SHOULDER_X]],
    [[ROOT - 0.05, TEETH_X[3]], [SHOULDER_R, TEETH_X[3]]],
    [[SHOULDER_R, SHOULDER_X], [D.crownFaceR + 0.02, D.crownX1 - 0.01], [D.crownFaceR, D.crownX1]],
  ], { segs: 144 });
  return merge([teeth, unshaded(rest)]);
}

/** The H's twelve blocks as shallow pits: a dark floor, and walls that lean toward it. */
function crownMark() {
  const P = [], N = [], U = [], idx = [], z = D.crownX1 + 0.012;
  for (const block of emblem(H_CAP)) {
    const floor = insetPoly(block, 0.045), n = block.length, base = P.length / 3, mid = [0, 1].map(k => block.reduce((s, p) => s + p[k], 0) / n);
    const put = (p, tilt) => { const dx = mid[0] - p[0], dy = mid[1] - p[1], l = Math.hypot(dx, dy), m = Math.hypot(tilt, 1); P.push(p[0], p[1], z); N.push(dx / l * tilt / m, dy / l * tilt / m, 1 / m); U.push(p[0], p[1]); };
    block.forEach(p => put(p, 1.6)); floor.forEach(p => put(p, 1.6)); floor.forEach(p => put(p, 0));
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(base + i, base + j, base + n + j, base + i, base + n + j, base + n + i); }
    for (let i = 1; i < n - 1; i++) idx.push(base + 2 * n, base + 2 * n + i, base + 2 * n + i + 1);
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.setIndex(idx);
  return g;
}

const laid = (g) => xform(g, { ry: Math.PI / 2, t: [0, 0, D.crownZ] });

export async function buildCase({ M, F, report }) {
  const group = new THREE.Group();
  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const top = whole(TOP), under = whole(UNDER);
  const half = Math.acos(IN_X / COLLAR_R), rim = D.caseTop - 0.01;
  const collar = [0, Math.PI].map(a => lathe([[[COLLAR_R, 3.3], [COLLAR_R, rim - 0.04]], [[COLLAR_R, rim - 0.04], [COLLAR_R - 0.04, rim]], [[COLLAR_R - 0.04, rim], [17.2, rim]]], { segs: 96, phi0: a - half, phiLen: 2 * half }));
  add(merge([flank(1), flank(-1)]), M.brushed, 'case flank');
  add(merge([
    ...[1, -1].flatMap(s => [skin(top, s, COLLAR_R - 0.3, DOME, false), edge(top, s, false), skin(under, s, UNDER_R, 0, true), edge(under, s, true)]),
    ...inside(), ...collar,
  ].map(unshaded).concat(laid(crownSteel()))), F.mirrorAO, 'case polished parts and crown');

  // the crown's end: satin without a grain, pale as in Q. It looks into the head's room with the ceiling straight out from it
  const face = M.polished.clone();
  Object.assign(face, { roughness: 0.4, envMap: F.mirror.envMap, envMapIntensity: 1.35 });
  face.envMapRotation.set(0, Math.PI / 2, 0);
  add(laid(lathe([[[D.crownFaceR, D.crownX1], [1.2, D.crownX1], [0, D.crownX1]]], { segs: 96 })), face, 'crown end');
  add(laid(crownMark()), F.cut, 'crown H').castShadow = false;

  const box = new THREE.Box3().setFromObject(group.children[0]), tips = new THREE.Box3().setFromObject(group), triangles = group.children.reduce((s, m) => s + m.geometry.index.count / 3, 0);
  report.case = { across: +(box.max.x - box.min.x).toFixed(3), tipToTip: +(tips.max.y - tips.min.y).toFixed(3), triangles, draws: group.children.length };
  if (Math.abs(report.case.across - 2 * D.caseR) > 0.02) report.warnings.push(`case: it is ${report.case.across} across`);
  if (Math.abs(report.case.tipToTip - D.lugToLug) > 0.02) report.warnings.push(`case: the lugs are ${report.case.tipToTip} tip to tip`);
  return { group, dispose: () => face.dispose() };
}
