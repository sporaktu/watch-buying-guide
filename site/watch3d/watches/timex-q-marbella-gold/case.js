// The Marbella's mid-case and crown. The case is one angular body without lugs, made as the real one is: a block with the
// outline of flankX(), then cut by true planes. One quarter (3 o'clock towards 12) is cut and mirrored to all four, so the
// ends and the sides are alike by construction.
//
// Every cut gives back its own face from the points where the plane met the block, so neighbours share their corners and no
// seam can open. In order: the slope, the small chamfers round the end, the end face, and last the polished corner, whose
// edges therefore stay crisp. The notch for the bracelet's first centre piece is then taken out of those faces and gets
// walls of its own, shaded by hand (the grey `color`), because no lamp of the studio reaches down there.
//
// Marks: [M] maker, [R] read off a picture, [E] estimate, as in dims.js.
import * as THREE from '../../vendor/three.module.js';
import { DEG, BRUSH_TILE, arc, lathe, merge, roundPoly, insetPoly, polyNormals, bevelPlate } from '../../kit/geo.js';
import { D, flankX, topZ, endFace } from './dims.js';
import { Q, Q_W } from './wordmark.js';

const EDGE = 0.1;             // [E] radius of the flank's soft edges, top and bottom
const CHAMFER = 0.08;         // [E] the small chamfers round the end face
const LIP = 0.07;             // [E] the chamfer round the notch: a light line in w8.png
const FLOOR_Z = 4.2;          // [E] the dark floor that closes the bore, under the dial
const UNDER_FLOOR_Z = 0.5;    // [E] and the one over the back, whose wall ends at 0.4
const COLLAR_R = 16.6;        // [E] dark wall in the slit under the bezel, just inside its foot (16.75 at the facets)
const NOTCH_LIT = 0.8, NOTCH_DEEP = 0.35;   // [R] shade of the notch's walls at the slope, and far down
const PAST = 22.5;            // the block runs on to here before its ends are cut off

const COS = Math.cos(D.slope * DEG), SIN = Math.sin(D.slope * DEG);
const [LOW_Y, LOW_Z] = endFace(D.endT), FALL = -LOW_Z / (LOW_Y - D.underY);   // the underside falls this much a mm past underY
const under = (y) => -FALL * Math.max(0, y - D.underY);
const lerp = (a, b, t) => a + (b - a) * t;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const plus = (a, b, s = 1) => [a[0] + s * b[0], a[1] + s * b[1], a[2] + s * b[2]];
const unit = (v) => { const l = Math.hypot(...v); return v.map(c => c / l); };

function part(geo, mat, name, cast = false) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = true;
  return m;
}

// ---- faces as lists of triangles; a corner is [x, y, z, nx, ny, nz, u, v, grey], u and v in mm, u along the grain

/** Adds a triangle, wound to face its own normals. */
function tri(out, a, b, c) {
  const n = cross(sub(b, a), sub(c, a));
  if (Math.hypot(...n) < 1e-9) return;
  if (dot(n, [0, 1, 2].map(k => a[k + 3] + b[k + 3] + c[k + 3])) > 0) out.push([a, b, c]); else out.push([a, c, b]);
}
/** The surface between rows of corners. */
function strip(rows, out = []) {
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) {
    tri(out, rows[i][j], rows[i + 1][j], rows[i + 1][j + 1]); tri(out, rows[i][j], rows[i + 1][j + 1], rows[i][j + 1]);
  }
  return out;
}
/** A flat face inside an outline of [x, y, z], with one normal. */
function sheet(outline, flat, n, uv, grey = () => 1) {
  const out = [], full = outline.map(p => [...p, ...n, ...uv(p), grey(p)]);
  for (const f of THREE.ShapeUtils.triangulateShape(outline.map(p => new THREE.Vector2(...flat(p))), [])) tri(out, ...f.map(i => full[i]));
  return out;
}

/** What lies behind a plane (dot(n, p) <= d) of a list of triangles, and the points where the plane met it. */
function cut(tris, [n, d]) {
  const keep = [], met = [];
  for (const t of tris) {
    const s = t.map(p => { const v = dot(n, p) - d; return Math.abs(v) < 1e-7 ? 0 : v; });
    if (s.every(v => v >= 0)) continue;
    const poly = [];
    for (let i = 0; i < 3; i++) {
      const a = t[i], b = t[(i + 1) % 3], sa = s[i], sb = s[(i + 1) % 3];
      if (sa <= 0) poly.push(a);
      if (sa === 0) met.push(a);
      if (sa * sb < 0) { const p = a.map((v, k) => lerp(v, b[k], sa / (sa - sb))); poly.push(p); met.push(p); }
    }
    for (let i = 1; i + 1 < poly.length; i++) keep.push([poly[0], poly[i], poly[i + 1]]);
  }
  return { keep, met };
}
const behind = (tris, ...planes) => planes.reduce((t, p) => cut(t, p).keep, tris);
const facing = ([n, d]) => [n.map(v => -v), -d];             // the same plane, keeping the other side
const plane = (n, p) => { const m = unit(n); return [m, dot(m, p)]; };

/** The face a cut leaves: the points the plane met, in order round their middle (every section here is convex). */
function capOf(met, n, uv, grey) {
  const pts = [];
  for (const p of met) if (!pts.some(q => Math.hypot(...sub(p, q)) < 1e-6)) pts.push(p.slice(0, 3));
  if (pts.length < 3) throw new Error('case: a cut met nothing');
  const mid = pts.reduce((s, p) => plus(s, p, 1 / pts.length), [0, 0, 0]);
  const e = unit(cross(n, Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), f = cross(n, e);
  const turn = (p) => Math.atan2(dot(sub(p, mid), f), dot(sub(p, mid), e));
  pts.sort((a, b) => turn(a) - turn(b));
  const full = (p) => [...p, ...n, ...uv(p), grey ? grey(p) : 1], out = [];
  pts.forEach((p, i) => tri(out, full(mid), full(p), full(pts[(i + 1) % pts.length])));
  return out;
}

// Grain: u is the way along the case, so the lines run over the crease and round the lower edge without a break.
const alongTop = (p) => [p[1] <= D.creaseY ? p[1] : D.creaseY + (p[1] - D.creaseY) / COS, p[0]];
const alongUnder = (p) => [p[1] <= D.underY ? p[1] : D.underY + (p[1] - D.underY) * Math.hypot(1, FALL), p[0]];
const END_TOP = [0, D.endY, topZ(D.endY)], END_LOW = [0, LOW_Y, LOW_Z];
const SLOPE_N = [0, SIN, COS], END_N = [0, COS, -SIN], UNDER_N = unit([0, -FALL, -1]), DOWN = [0, 0, -1];
const depth = (p) => -dot(sub(p, END_TOP), SLOPE_N);         // below the slope's plane
const alongEnd = (p) => [depth(p), p[0]];

/** The edge between faces with normals a and b, broken by w: where the chamfer starts on each, and its plane. */
function broken(a, b, p, w = CHAMFER) {
  const c = dot(a, b), s = w / Math.sqrt(1 - c * c), onA = plus(p, plus(b, a, -c), -s), onB = plus(p, plus(a, b, -c), -s);
  return { onA, onB, n: unit(plus(a, b)), plane: plane(plus(a, b), onA) };
}

const flankN = (y) => { const h = 1e-4; return unit([1, -(flankX(y + h) - flankX(y - h)) / (2 * h), 0]); };

// The polished corner is one flat plane through three of the four corners in dims.js.
// NOT IN DIMS: the fourth follows from it, 0.73 below the slope where cutFlankDrop reads 0.8; a mirror face has to be flat.
const cornerA = [D.cutTopX, D.cutTopY, D.caseTop], cornerB = [D.cutEndX, D.endY, topZ(D.endY)];
const cornerC = [flankX(D.cutFlankY), D.cutFlankY, D.caseTop];
const CORNER = plane(cross(sub(cornerC, cornerA), sub(cornerB, cornerA)), cornerA);

// The notch's inner wall is square to the slope and comes out through the flat underside.
const backY = D.endY - D.notchDeep * COS, backZ = topZ(backY), backLen = backZ / COS;
const onBack = (t) => [backY - SIN * t, backZ - COS * t];    // [y, z] on it, t below the slope
/** Shade of a wall t below the slope, `all` deep: a little light comes in again from beneath. */
const shade = (t, all) => Math.max(lerp(NOTCH_LIT, NOTCH_DEEP, Math.min(1, Math.max(0, t) / 1.3)), lerp(0.6, NOTCH_DEEP, Math.min(1, Math.max(0, all - t) / 0.8)));

/** One quarter of the body, as triangles: { brushed, polished }. */
function quarter() {
  // The outline's rows: close together on the round, then only where something changes.
  const round = D.flankR * Math.sin(Math.atan(D.flankK));
  const ROWS = [...Array.from({ length: 29 }, (_, i) => round * i / 28), 9, 11, 13, 15, D.underY, 19, PAST];
  const inset = (y, d) => flankX(y) - d / flankN(y)[0];
  const holed = (r, z, y1) => [
    ...ROWS.filter(y => y <= y1).map(y => [inset(y, EDGE), y, z]), [0, y1, z],
    ...arc(0, 0, r, Math.PI / 2, 0, 72).map(([x, y]) => [Math.max(0, x), Math.max(0, y), z]),
  ];
  const xy = (p) => [p[0], p[1]];
  const at = (x, y, n) => { const p = [x, y, under(y)]; return [...p, ...n, ...alongUnder(p), 1]; };

  // the flat runs on past the crease until it is cut, so its grain must not turn there: a bent uv shows as streaks
  let body = sheet(holed(D.boreR, D.caseTop, PAST), xy, [0, 0, 1], p => [p[1], p[0]]);
  const STEPS = 4;
  for (const [y0, y1, down] of [[0, D.underY, DOWN], [D.underY, PAST, UNDER_N]]) {   // apart, where the underside turns down
    strip(ROWS.filter(y => y >= y0 && y <= y1).map((y) => {
      const n = flankN(y), row = [];
      const put = (d, z, m) => row.push([inset(y, d), y, z, ...m, y, z, 1]);
      for (let i = 0; i <= STEPS; i++) {
        const a = Math.PI / 2 * (1 - i / STEPS), c = Math.cos(a), s = Math.sin(a);
        put(EDGE * (1 - c), D.caseTop - EDGE * (1 - s), [n[0] * c, n[1] * c, s]);
      }
      for (let i = 0; i <= STEPS; i++) {
        const a = Math.PI / 2 * i / STEPS, c = Math.cos(a), s = Math.sin(a);
        put(EDGE * (1 - c), under(y) + EDGE * (1 - s), unit(plus(n.map(v => v * c), down, s)));
      }
      return row;
    }), body);
  }
  // a lid on the far end, so the cuts find a closed block; none of it is left afterwards
  const px = inset(PAST, EDGE), lid = (x, z) => [x, PAST, z, 0, 1, 0, 0, 0, 1];
  strip([[lid(0, under(PAST)), lid(px, under(PAST))], [lid(0, D.caseTop), lid(px, D.caseTop)]], body);
  const faces = {
    flat: sheet(holed(D.openR + 0.06, 0, D.underY), xy, DOWN, alongUnder),
    incline: strip([[at(0, D.underY, UNDER_N), at(inset(D.underY, EDGE), D.underY, UNDER_N)], [at(0, PAST, UNDER_N), at(px, PAST, UNDER_N)]]),
  };

  const slice = (name, pl, uv, grey) => {
    const r = cut(body, pl), met = r.met;
    body = r.keep;
    for (const k in faces) { const f = cut(faces[k], pl); faces[k] = f.keep; met.push(...f.met); }
    faces[name] = capOf(met, pl[0], uv, grey);
  };
  const topEdge = broken(SLOPE_N, END_N, END_TOP), lowEdge = broken(END_N, UNDER_N, END_LOW);
  slice('slope', plane(SLOPE_N, END_TOP), alongTop);
  slice('topEdge', topEdge.plane, alongTop);
  slice('lowEdge', lowEdge.plane, alongUnder);
  slice('sideEdge', broken(flankN(D.endY), END_N, [flankX(D.endY), D.endY, END_TOP[2]]).plane, alongEnd);
  // the first links lie 0.3 mm from the end face, which is in their shade
  slice('end', plane(END_N, END_TOP), alongEnd, p => 0.6 + 0.32 * Math.min(1, Math.abs(2 * depth(p) / D.endT - 1)));
  slice('corner', CORNER, p => [p[1], p[0]]);

  // the notch: its mouth is wider than its walls by the lip all round
  const X = D.notchHalf + LIP, mouthTop = backY - LIP * COS, mouthLow = onBack(backLen)[0] - LIP, lipLen = backLen - LIP / COS;
  const beside = [[-1, 0, 0], -X], toward = (y) => [[0, 1, 0], y];
  const brushed = [...body];
  for (const k of ['topEdge', 'lowEdge', 'sideEdge', 'end', 'incline']) brushed.push(...behind(faces[k], beside));
  for (const [k, y] of [['slope', mouthTop], ['flat', mouthLow]]) brushed.push(...behind(faces[k], toward(y)), ...behind(faces[k], facing(toward(y)), beside));

  const [yt, zt] = onBack(LIP), [yl, zl] = onBack(lipLen);
  strip([0, 0.1, 0.22, 0.36, 0.55, 0.75, 0.9, 1].map((f) => {
    const t = lerp(LIP, lipLen, f), [y, z] = onBack(t);
    return [0, D.notchHalf].map(x => [x, y, z, ...END_N, t, x, shade(t, backLen)]);
  }), brushed);
  const lip = (y, z, w, n, uv, g) => [0, w].map(x => [x, y, z, ...n, ...uv([x, y, z]), g]);
  const nTop = topEdge.n, nLow = unit(plus(END_N, DOWN));
  strip([lip(mouthTop, topZ(mouthTop), X, nTop, alongTop, 1), lip(yt, zt, D.notchHalf, nTop, alongTop, 0.95)], brushed);
  strip([lip(mouthLow, 0, X, nLow, alongUnder, 0.9), lip(yl, zl, D.notchHalf, nLow, alongUnder, 0.8)], brushed);

  // the side wall: its outline at the mouth, and the same drawn in by the lip except where it meets the inner wall
  const yz = (p) => [0, p[1], p[2]];
  const mouth = [[0, mouthTop, topZ(mouthTop)], yz(topEdge.onA), yz(topEdge.onB), yz(lowEdge.onA), yz(lowEdge.onB), [0, D.underY, 0], [0, mouthLow, 0]];
  const sides = [SLOPE_N, topEdge.n, END_N, lowEdge.n, UNDER_N, DOWN];
  const inner = mouth.map((p, i) => {
    if (!i) return [0, yt, zt];
    if (i === mouth.length - 1) return [0, yl, zl];
    const a = sides[i - 1], b = sides[i];
    return plus(p, plus(a, b), -LIP / (1 + dot(a, b)));
  });
  sides.forEach((s, i) => {
    const n = unit(plus(s, [-1, 0, 0])), row = (o, x) => [o[i], o[i + 1]].map(p => [x, p[1], p[2], ...n, p[1], x, i ? 0.85 : 1]);
    strip([row(mouth, X), row(inner, D.notchHalf)], brushed);
  });
  let rest = sheet(inner.map(p => [D.notchHalf, p[1], p[2]]), p => [p[1], p[2]], [-1, 0, 0], p => [p[1], p[2]]);
  const wall = [];
  for (const t of [0.2, 0.45, 0.8, 1.3, 2, 2.7]) {           // in slices, so that the shade can change on the way down
    const pl = plane(SLOPE_N, plus(END_TOP, SLOPE_N, -t));
    wall.push(...behind(rest, facing(pl))); rest = behind(rest, pl);
  }
  brushed.push(...[...wall, ...rest].map(t => t.map(p => [...p.slice(0, 8), shade(depth(p), 3.4)])));
  return { brushed, polished: faces.corner };
}

/** All four quarters of a list of triangles, as one geometry. */
function mirrored(tris, shaded) {
  const P = [], N = [], U = [], C = [];
  for (const sx of [1, -1]) for (const sy of [1, -1]) for (const t of tris) for (const p of sx * sy > 0 ? t : [t[0], t[2], t[1]]) {
    P.push(p[0] * sx, p[1] * sy, p[2]); N.push(p[3] * sx, p[4] * sy, p[5]);
    U.push(p[6] * sy / BRUSH_TILE, p[7] * sx / BRUSH_TILE); C.push(p[8], p[8], p[8]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  if (shaded) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}

// ---- the crown, built along +Z with its page upright and then laid along +X: page right is 12 o'clock, page up is +Z
const TURN = 30 * DEG;        // [R] the cone that is turned over both ends of the nut
const FACE_R = 2.3;           // [R] ...starting just inside the flats (2.375), so the cut shows all the way round
const NUT_EDGE = 0.07;        // [E] radius of the six long edges
const STEM_R = 1.35;          // [E]
const SHOULDER = 0.2;         // [R] the round end's soft shoulder: the one bright band round it in w3.png, r 1.67 to 1.87
const RIM_R = 1.64;           // [R] inner edge of the narrow rim it leaves...
const RIM_X = D.crownEndX - 0.06, WELL_X = RIM_X - 0.07;     // [E] ...its height, and the face inside it
const Q_H = 2.15, Q_X = -0.08;   // [R] height of the Q, and its middle: a little to the left, to make room for the tail
const Q_BEVEL = 0.04;         // [E]

/** The six-sided nut: flats, long edges and the two turned ends. */
function nut() {
  const R = D.crownFlat / Math.sqrt(3), hex = Array.from({ length: 6 }, (_, k) => [R * Math.cos((90 + 60 * k) * DEG), R * Math.sin((90 + 60 * k) * DEG)]);
  const line = roundPoly(hex, NUT_EDGE, 4), ring = [];
  line.forEach((p, i) => {                                   // more points along each flat, for the curve at its ends
    const q = line[(i + 1) % line.length], n = Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.5 ? 14 : 1;
    const a = Math.floor(i / 5) * 60 + 90, m = (e) => [Math.cos(e * DEG), Math.sin(e * DEG)];
    const turn = (j) => a - 30 + 60 * (j % 5) / 4;           // the normal goes round each corner in four steps
    for (let k = 0; k < n; k++) ring.push({ p: [lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)], n: m(n > 1 ? a + 30 : turn(i)) });
  });
  ring.push(ring[0]);
  const back = (p) => Math.max(0, Math.hypot(...p) - FACE_R) * Math.tan(TURN);
  const corner = (x, y, z, n) => [x, y, z, ...n, 0, 0, 1], out = [];
  strip([D.crownX0, D.crownX1].map((x, i) => ring.map(({ p, n }) => corner(p[0], p[1], x + (i ? -1 : 1) * back(p), [n[0], n[1], 0]))), out);
  for (const [x, s] of [[D.crownX0, -1], [D.crownX1, 1]]) {
    const cone = ({ p }, f) => {
      const r = Math.hypot(...p), c = p.map(v => v / r), q = lerp(r, FACE_R, f);
      return corner(c[0] * q, c[1] * q, x - s * (q - FACE_R) * Math.tan(TURN), [c[0] * Math.sin(TURN), c[1] * Math.sin(TURN), s * Math.cos(TURN)]);
    };
    strip([0, 0.5, 1].map(f => ring.map(o => cone(o, f))), out);
    strip([FACE_R, 1].map(r => ring.map(({ p }) => { const l = Math.hypot(...p); return corner(p[0] / l * r, p[1] / l * r, x, [0, 0, s]); })), out);
  }
  return bare(out);
}
/** Triangles as a geometry of the kit's kind, uv and all, so it merges with a lathe's. */
function bare(tris) {
  const g = new THREE.BufferGeometry(), take = (a, b) => new THREE.Float32BufferAttribute(tris.flatMap(t => t.flatMap(p => p.slice(a, b))), b - a);
  g.setAttribute('position', take(0, 3)); g.setAttribute('normal', take(3, 6)); g.setAttribute('uv', take(6, 8));
  return g;
}

/** The raised Q: the ring as a band with broken edges, and the bar laid over it a hair higher. */
function raisedQ() {
  const put = ([x, y]) => [(x - Q_W / 2) * Q_H + Q_X, (y - 0.5) * Q_H], foot = WELL_X - 0.02, top = D.crownEndX - 0.012;
  const out = Q.outer.map(put), inn = Q.inner.map(put), no = polyNormals(out), ni = polyNormals(inn).map(n => n.map(v => -v));
  const outIn = insetPoly(out, Q_BEVEL), innOut = insetPoly(inn, -Q_BEVEL), tris = [];
  const close = (a) => [...a, a[0]], row = (o, z, n) => close(o.map((p, i) => [p[0], p[1], z, ...n(i), 0, 0, 1]));
  for (const [edge, bevel, n] of [[out, outIn, no], [inn, innOut, ni]]) {
    const side = (i) => [n[i][0], n[i][1], 0], slant = (i) => unit([n[i][0], n[i][1], 1]);
    strip([row(edge, foot, side), row(edge, top - Q_BEVEL, side)], tris);
    strip([row(edge, top - Q_BEVEL, slant), row(bevel, top, slant)], tris);
  }
  strip([row(outIn, top, () => [0, 0, 1]), row(innOut, top, () => [0, 0, 1])], tris);
  return merge([bare(tris), bevelPlate(Q.bar.map(put), foot, D.crownEndX, Q_BEVEL)]);
}

function crown() {
  const R = D.crownEndR, e = SHOULDER, round = arc(R - e, RIM_X - e, e, 0, Math.PI / 2, 8);
  const end = lathe([
    [[STEM_R, 16.6], [STEM_R, D.crownX0 + 0.05]],                        // the stem, from inside the flank
    [[R, D.crownX1 - 0.05], [R, RIM_X - e], ...round.slice(1)],          // the round end and its soft edge
    [[R - e, RIM_X], [RIM_R + 0.03, RIM_X]],
    [[RIM_R + 0.03, RIM_X], [RIM_R, WELL_X]],                            // down to the face with the Q
    [[RIM_R, WELL_X], [0.001, WELL_X]],
  ], { segs: 96 });
  const g = merge([nut(), end.toNonIndexed(), raisedQ()]);
  return g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)).setPosition(0, 0, D.crownZ));
}

export async function buildCase({ M, gold }) {
  const group = new THREE.Group();
  group.name = 'case';
  const { brushed, polished } = quarter();
  group.add(part(mirrored(brushed, true), gold.brushed, 'case body', true));
  group.add(part(mirrored(polished, false), gold.polished, 'cut corners'));
  group.add(part(crown(), gold.polished, 'crown', true));

  // the wall of the opening round the back, a line of shade beside the back's polished ring
  group.add(part(lathe([[[D.openR, UNDER_FLOOR_Z], [D.openR, 0.06]], [[D.openR, 0.06], [D.openR + 0.06, 0]]], { segs: 192, shade: (r, z) => (z > 0.3 ? 0.3 : z > 0.01 ? 0.55 : 0.9) }), gold.brushed, 'back opening'));
  // dark floors, so that nobody looks through: one under the dial with the bore's wall, one over the back, and a collar in
  // the slit between case and bezel, which showed as a pale line from the side
  group.add(part(lathe([[[D.boreR + 0.02, FLOOR_Z], [0.001, FLOOR_Z]], [[D.boreR, D.caseTop], [D.boreR, FLOOR_Z]], [[0.001, UNDER_FLOOR_Z], [D.openR + 0.02, UNDER_FLOOR_Z]], [[COLLAR_R, D.caseTop - 0.05], [COLLAR_R, D.bezelZ0 + 0.03]]], { segs: 128 }), M.dark, 'case floors'));
  return { group };
}
